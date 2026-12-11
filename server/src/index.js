require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('MySQL baglantisi basarili');

    app.listen(PORT, () => {
      console.log(`Sunucu http://localhost:${PORT} adresinde calisiyor`);
    });
  } catch (error) {
    console.error('Veritabani baglanti hatasi:', error.message);
  }
}

startServer();