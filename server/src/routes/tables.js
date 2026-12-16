const express = require('express');
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');
const { Table, Reservation } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/tables - Tum masalari listele
router.get('/', async (req, res) => {
  try {
    const tables = await Table.findAll({ order: [['table_number', 'ASC']] });
    return res.status(200).json(tables);
  } catch (error) {
    return res.status(500).json({ error: 'Masalar listelenemedi' });
  }
});

// GET /api/tables/occupied?date=2026-12-20&time_slot=19:30
router.get('/occupied', async (req, res) => {
  try {
    const { date, time_slot, excludeId } = req.query;
    if (!date || !time_slot) {
      return res.status(200).json([]);
    }

    const where = {
      reservation_date: date,
      time_slot,
      status: { [Op.ne]: 'cancelled' }
    };

    if (excludeId) {
      where.id = { [Op.ne]: parseInt(excludeId, 10) };
    }

    const reservations = await Reservation.findAll({
      where,
      attributes: ['table_id']
    });

    return res.status(200).json(reservations.map((r) => r.table_id));
  } catch (error) {
    return res.status(500).json({ error: 'Doluluk bilgisi alınamadı' });
  }
});

// GET /api/tables/:id - Tek masa detayi
router.get('/:id', async (req, res) => {
  try {
    const table = await Table.findByPk(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Masa bulunamadı' });
    }
    return res.status(200).json(table);
  } catch (error) {
    return res.status(500).json({ error: 'Masa detayi alınamadı' });
  }
});

// POST /api/tables - Yeni masa ekle (Sadece admin)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('table_number').trim().notEmpty().withMessage('Masa numarası zorunludur'),
    body('capacity').isInt({ min: 1, max: 20 }).withMessage('Kapasite 1 ile 20 arasında olmalıdır'),
    body('location').optional().trim().notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { table_number, capacity, location, is_active } = req.body;
      const existing = await Table.findOne({ where: { table_number } });
      if (existing) {
        return res.status(400).json({ error: 'Bu masa numarası zaten mevcut' });
      }

      const table = await Table.create({
        table_number,
        capacity,
        location: location || 'Ic Mekan',
        is_active: is_active !== undefined ? is_active : true
      });
      return res.status(201).json(table);
    } catch (error) {
      return res.status(500).json({ error: 'Masa eklenemedi' });
    }
  }
);

// PUT /api/tables/:id - Masa guncelle (Sadece admin)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    body('table_number').optional().trim().notEmpty(),
    body('capacity').optional().isInt({ min: 1, max: 20 }),
    body('location').optional().trim().notEmpty(),
    body('is_active').optional().isBoolean()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const table = await Table.findByPk(req.params.id);
      if (!table) {
        return res.status(404).json({ error: 'Masa bulunamadı' });
      }

      const { table_number, capacity, location, is_active } = req.body;
      await table.update({
        table_number: table_number ?? table.table_number,
        capacity: capacity ?? table.capacity,
        location: location ?? table.location,
        is_active: is_active ?? table.is_active
      });

      return res.status(200).json(table);
    } catch (error) {
      return res.status(500).json({ error: 'Masa güncellenemedi' });
    }
  }
);

// DELETE /api/tables/:id - Masa sil (Sadece admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const table = await Table.findByPk(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Masa bulunamadı' });
    }
    await table.destroy();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ error: 'Masa silinemedi' });
  }
});

module.exports = router;