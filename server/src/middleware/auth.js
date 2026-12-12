const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Giris yapmaniz gerekiyor' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, role } bilgisini sonraki adimlara aktar
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Gecersiz veya suresi dolmus token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Bu islem icin yonetici yetkisi gerekli' });
  }
  next();
}

module.exports = { authenticate, requireAdmin };