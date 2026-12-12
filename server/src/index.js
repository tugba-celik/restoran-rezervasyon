require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const authRoutes = require('./routes/auth');
const tableRoutes = require('./routes/tables');
const menuRoutes = require('./routes/menu');
const reservationRoutes = require('./routes/reservations');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/reservations', reservationRoutes);

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('MySQL baglantisi basarili');

    await sequelize.sync();
    console.log('Tablolar senkronize edildi');

    app.listen(PORT, () => {
      console.log(`Sunucu http://localhost:${PORT} adresinde calisiyor`);
    });
  } catch (error) {
    console.error('Veritabani baglanti hatasi:', error.message);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;