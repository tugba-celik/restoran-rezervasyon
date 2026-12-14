const express = require('express');
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');
const { Reservation, Table, User } = require('../models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Tum rezervasyon rotalari giris gerektirir
router.use(authenticate);

// GET /api/reservations - Liste (arama, durum/tarih filtresi ve sayfalama)
router.get('/', async (req, res) => {
  try {
    const { search = '', status = '', date = '', page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const where = {};

    // Musteri sadece kendi rezervasyonlarini gorur; admin hepsini gorur
    if (req.user.role !== 'admin') {
      where.user_id = req.user.id;
    }
    if (status.trim()) {
      where.status = status.trim();
    }
    if (date.trim()) {
      where.reservation_date = date.trim();
    }
    if (search.trim()) {
      const q = `%${search.trim()}%`;
      where[Op.or] = [
        { notes: { [Op.like]: q } },
        { '$Table.table_number$': { [Op.like]: q } },
        { '$User.name$': { [Op.like]: q } }
      ];
    }

    const { count, rows } = await Reservation.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: Table, attributes: ['id', 'table_number', 'capacity', 'location'] }
      ],
      limit: limitNum,
      offset,
      order: [['reservation_date', 'DESC'], ['time_slot', 'ASC']]
    });

    return res.status(200).json({
      items: rows,
      total: count,
      page: pageNum,
      totalPages: Math.ceil(count / limitNum)
    });
  } catch (error) {
    return res.status(500).json({ error: 'Rezervasyonlar listelenemedi' });
  }
});

// GET /api/reservations/:id - Tek rezervasyon detayi
router.get('/:id', async (req, res) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: Table, attributes: ['id', 'table_number', 'capacity', 'location'] }
      ]
    });

    if (!reservation) {
      return res.status(404).json({ error: 'Rezervasyon bulunamadı' });
    }
    if (req.user.role !== 'admin' && reservation.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Bu rezervasyonu görüntüleme yetkiniz yok' });
    }

    return res.status(200).json(reservation);
  } catch (error) {
    return res.status(500).json({ error: 'Rezervasyon detayı alınamadı' });
  }
});

// POST /api/reservations - Yeni rezervasyon olustur
router.post(
  '/',
  [
    body('table_id').isInt({ min: 1 }).withMessage('Geçerli bir masa seçiniz'),
    body('reservation_date').isISO8601().withMessage('Geçerli bir tarih giriniz (YYYY-MM-DD)'),
    body('time_slot').trim().notEmpty().withMessage('Saat dilimi zorunludur'),
    body('guest_count').isInt({ min: 1, max: 20 }).withMessage('Kişi sayısı en az 1 olmalıdır')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { table_id, reservation_date, time_slot, guest_count, notes } = req.body;

      const table = await Table.findByPk(table_id);
      if (!table) {
        return res.status(404).json({ error: 'Seçilen masa bulunamadı' });
      }
      if (!table.is_active) {
        return res.status(400).json({ error: 'Seçilen masa şu an aktif değil' });
      }
      if (guest_count > table.capacity) {
        return res.status(400).json({
          error: `Kişi sayısı masa kapasitesini (${table.capacity}) aşıyor`
        });
      }

      // Çakışma kontrolu
      const conflict = await Reservation.findOne({
        where: {
          table_id,
          reservation_date,
          time_slot,
          status: { [Op.ne]: 'cancelled' }
        }
      });

      if (conflict) {
        return res.status(400).json({
          error: 'Bu masa seçilen tarih ve saatte dolu'
        });
      }

      const reservation = await Reservation.create({
        user_id: req.user.id,
        table_id,
        reservation_date,
        time_slot,
        guest_count,
        notes: notes || null,
        status: 'pending'
      });

      return res.status(201).json(reservation);
    } catch (error) {
      return res.status(500).json({ error: 'Rezervasyon oluşturulamadı' });
    }
  }
);

// PUT /api/reservations/:id - Rezervasyon guncelle
router.put(
  '/:id',
  [
    body('table_id').optional().isInt({ min: 1 }),
    body('reservation_date').optional().isISO8601(),
    body('time_slot').optional().trim().notEmpty(),
    body('guest_count').optional().isInt({ min: 1, max: 20 }),
    body('status').optional().isIn(['pending', 'confirmed', 'cancelled'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const reservation = await Reservation.findByPk(req.params.id);
      if (!reservation) {
        return res.status(404).json({ error: 'Rezervasyon bulunamadı' });
      }
      if (req.user.role !== 'admin' && reservation.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Bu rezervasyonu düzenleme yetkiniz yok' });
      }

      const nextTableId = req.body.table_id ?? reservation.table_id;
      const nextDate = req.body.reservation_date ?? reservation.reservation_date;
      const nextTime = req.body.time_slot ?? reservation.time_slot;
      const nextGuests = req.body.guest_count ?? reservation.guest_count;
      let nextStatus = req.body.status ?? reservation.status;

      // Sadece admin onaylayabilir (confirmed)
      if (req.user.role !== 'admin' && req.body.status === 'confirmed') {
        return res.status(403).json({ error: 'Rezervasyon onaylama yetkisi sadece yöneticidedir' });
      }

      const table = await Table.findByPk(nextTableId);
      if (!table) {
        return res.status(404).json({ error: 'Seçilen masa bulunamadı' });
      }
      if (nextGuests > table.capacity) {
        return res.status(400).json({
          error: `Kişi sayısı masa kapasitesini (${table.capacity}) aşıyor`
        });
      }

      if (nextStatus !== 'cancelled') {
        const conflict = await Reservation.findOne({
          where: {
            id: { [Op.ne]: reservation.id },
            table_id: nextTableId,
            reservation_date: nextDate,
            time_slot: nextTime,
            status: { [Op.ne]: 'cancelled' }
          }
        });

        if (conflict) {
          return res.status(400).json({ error: 'Bu masa seçilen tarih ve saatte dolu' });
        }
      }

      await reservation.update({
        table_id: nextTableId,
        reservation_date: nextDate,
        time_slot: nextTime,
        guest_count: nextGuests,
        status: nextStatus,
        notes: req.body.notes !== undefined ? req.body.notes : reservation.notes
      });

      return res.status(200).json(reservation);
    } catch (error) {
      return res.status(500).json({ error: 'Rezervasyon güncellenemedi' });
    }
  }
);

// DELETE /api/reservations/:id - Rezervasyon sil
router.delete('/:id', async (req, res) => {
  try {
    const reservation = await Reservation.findByPk(req.params.id);
    if (!reservation) {
      return res.status(404).json({ error: 'Rezervasyon bulunamadı' });
    }
    if (req.user.role !== 'admin' && reservation.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Bu rezervasyonu silme yetkiniz yok' });
    }

    await reservation.destroy();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ error: 'Rezervasyon silinemedi' });
  }
});

module.exports = router;