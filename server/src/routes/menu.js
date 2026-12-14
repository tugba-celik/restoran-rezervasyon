const express = require('express');
const { Op } = require('sequelize');
const { body, validationResult } = require('express-validator');
const { MenuItem } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/menu/categories - Tum kategorileri listele
router.get('/categories', async (req, res) => {
  try {
    const items = await MenuItem.findAll({
      attributes: ['category'],
      group: ['category'],
      order: [['category', 'ASC']]
    });
    return res.status(200).json(items.map((i) => i.category));
  } catch (error) {
    return res.status(500).json({ error: 'Kategoriler alınamadı' });
  }
});

// GET /api/menu - Arama, kategori filtresi ve sayfalama ile menu listele
router.get('/', async (req, res) => {
  try {
    const { search = '', category = '', page = 1, limit = 12 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const where = {};
    if (search.trim()) {
      where.name = { [Op.like]: `%${search.trim()}%` };
    }
    if (category.trim()) {
      where.category = category.trim();
    }

    const { count, rows } = await MenuItem.findAndCountAll({
      where,
      limit: limitNum,
      offset,
      order: [['category', 'ASC'], ['name', 'ASC']]
    });

    return res.status(200).json({
      items: rows,
      total: count,
      page: pageNum,
      totalPages: Math.ceil(count / limitNum)
    });
  } catch (error) {
    return res.status(500).json({ error: 'Menü listelenemedi' });
  }
});

// GET /api/menu/:id - Tek menu ogesi detayi
router.get('/:id', async (req, res) => {
  try {
    const item = await MenuItem.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Menü öğesi bulunamadı' });
    }
    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ error: 'Menü öğesi alınamadı' });
  }
});

// POST /api/menu - Yeni menu ogesi ekle (Sadece admin)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty().withMessage('Yemek adı zorunludur'),
    body('category').trim().notEmpty().withMessage('Kategori zorunludur'),
    body('price').isFloat({ min: 0 }).withMessage('Fiyat geçerli bir sayı olmalıdır')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { name, category, price, description, image_url } = req.body;
      const item = await MenuItem.create({
        name,
        category,
        price,
        description: description || null,
        image_url: image_url || null
      });
      return res.status(201).json(item);
    } catch (error) {
      return res.status(500).json({ error: 'Menü öğesi eklenemedi' });
    }
  }
);

// PUT /api/menu/:id - Menü öğesi güncelle (Sadece admin)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    body('name').optional().trim().notEmpty(),
    body('category').optional().trim().notEmpty(),
    body('price').optional().isFloat({ min: 0 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const item = await MenuItem.findByPk(req.params.id);
      if (!item) {
        return res.status(404).json({ error: 'Menü öğesi bulunamadı' });
      }

      const { name, category, price, description, image_url } = req.body;
      await item.update({
        name: name ?? item.name,
        category: category ?? item.category,
        price: price ?? item.price,
        description: description !== undefined ? description : item.description,
        image_url: image_url !== undefined ? image_url : item.image_url
      });

      return res.status(200).json(item);
    } catch (error) {
      return res.status(500).json({ error: 'Menü öğesi güncellenemedi' });
    }
  }
);

// DELETE /api/menu/:id - Menü öğesi sil (Sadece admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const item = await MenuItem.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Menü öğesi bulunamadı' });
    }
    await item.destroy();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ error: 'Menü öğesi silinemedi' });
  }
});

module.exports = router;