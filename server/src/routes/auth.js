const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register - Yeni kullanici kaydi
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Ad soyad zorunludur'),
    body('email').isEmail().withMessage('Gecerli bir e-posta giriniz').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Sifre en az 6 karakter olmalidir')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { name, email, password } = req.body;

      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'Bu e-posta zaten kayitli' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'customer'
      });

      return res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (error) {
      return res.status(500).json({ error: 'Kayit sirasinda hata olustu' });
    }
  }
);

// POST /api/auth/login - Giris yap ve JWT token al
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Geçerli bir e-posta giriniz').normalizeEmail(),
    body('password').notEmpty().withMessage('Şifre zorunludur')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { email, password } = req.body;

      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
      );

      return res.status(200).json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      return res.status(500).json({ error: 'Giriş sırasında hata oluştu' });
    }
  }
);

// GET /api/auth/me - Giris yapmis kullanicinin bilgisi
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role']
    });
    if (!user) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }
    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({ error: 'Kullanıcı bilgisi alınamadı' });
  }
});

module.exports = router;