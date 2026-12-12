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
      where: { email: 'admin@restoran.com' },
      defaults: {
        name: 'Restoran Yoneticisi',
        password: adminPassword,
        role: 'admin'
      }
    });

    await User.findOrCreate({
      where: { email: 'musteri@restoran.com' },
      defaults: {
        name: 'Ornek Musteri',
        password: customerPassword,
        role: 'customer'
      }
    });

    // 2. Ornek Masalar
    const sampleTables = [
      { table_number: 'M1', capacity: 2, location: 'Ic Mekan' },
      { table_number: 'M2', capacity: 2, location: 'Ic Mekan' },
      { table_number: 'M3', capacity: 4, location: 'Ic Mekan' },
      { table_number: 'M4', capacity: 4, location: 'Pencere Kenari' },
      { table_number: 'M5', capacity: 6, location: 'Ic Mekan' },
      { table_number: 'M6', capacity: 4, location: 'Teras' },
      { table_number: 'M7', capacity: 6, location: 'Teras' },
      { table_number: 'M8', capacity: 8, location: 'Bahce' }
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