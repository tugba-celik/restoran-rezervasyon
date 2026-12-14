require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, User, Table } = require('../models');

async function seedDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    // 1. Ornek Admin ve Musteri hesaplari
    const adminPassword = await bcrypt.hash('admin123', 10);
    const customerPassword = await bcrypt.hash('musteri123', 10);

    await User.findOrCreate({
      where: { email: 'admin@hayatlokantasi.com' },
      defaults: {
        name: 'Restoran Yöneticisi',
        password: adminPassword,
        role: 'admin'
      }
    });

    await User.findOrCreate({
      where: { email: 'musteri@hayatlokantasi.com' },
      defaults: {
        name: 'Örnek Müşteri',
        password: customerPassword,
        role: 'customer'
      }
    });

    // 2. Ornek Masalar
    const sampleTables = [
      { table_number: '1', capacity: 2, location: 'İç Mekan' },
      { table_number: '2', capacity: 2, location: 'İç Mekan' },
      { table_number: '3', capacity: 4, location: 'İç Mekan' },
      { table_number: '4', capacity: 4, location: 'Pencere Kenari' },
      { table_number: '5', capacity: 6, location: 'İç Mekan' },
      { table_number: '6', capacity: 4, location: 'Teras' },
      { table_number: '7', capacity: 6, location: 'Teras' },
      { table_number: '8', capacity: 8, location: 'Bahçe' }
    ];

    for (const t of sampleTables) {
      await Table.findOrCreate({
        where: { table_number: t.table_number },
        defaults: t
      });
    }

    console.log('Baslangic verileri (admin, musteri ve masalar) basariyla eklendi.');
  } catch (error) {
    console.error('Seed hatasi:', error.message);
  } finally {
    await sequelize.close();
  }
}

seedDatabase();