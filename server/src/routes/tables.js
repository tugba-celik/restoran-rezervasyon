const express = require('express');
const { body, validationResult } = require('express-validator');
const { Table } = require('../models');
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

// GET /api/tables/:id - Tek masa detayi
router.get('/:id', async (req, res) => {
  try {
    const table = await Table.findByPk(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Masa bulunamadi' });
    }
    return res.status(200).json(table);
  } catch (error) {
    return res.status(500).json({ error: 'Masa detayi alinamadi' });
  }
});

// POST /api/tables - Yeni masa ekle (Sadece admin)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('table_number').trim().notEmpty().withMessage('Masa numarasi zorunludur'),
    body('capacity').isInt({ min: 1, max: 20 }).withMessage('Kapasite 1 ile 20 arasinda olmalidir'),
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
        return res.status(400).json({ error: 'Bu masa numarasi zaten mevcut' });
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
        return res.status(404).json({ error: 'Masa bulunamadi' });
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
      return res.status(500).json({ error: 'Masa guncellenemedi' });
    }
  }
);

// DELETE /api/tables/:id - Masa sil (Sadece admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const table = await Table.findByPk(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Masa bulunamadi' });
    }
    await table.destroy();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ error: 'Masa silinemedi' });
  }
});

module.exports = router;