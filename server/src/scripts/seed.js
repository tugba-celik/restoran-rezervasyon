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
      { table_number: '3', capacity: 2, location: 'Pencere Kenarı' },
      { table_number: '4', capacity: 2, location: 'Pencere Kenarı' },
      { table_number: '5', capacity: 4, location: 'İç Mekan' },
      { table_number: '6', capacity: 4, location: 'İç Mekan' },
      { table_number: '7', capacity: 4, location: 'Pencere Kenarı' },
      { table_number: '8', capacity: 4, location: 'Pencere Kenarı' },
      { table_number: '9', capacity: 4, location: 'Teras' },
      { table_number: '10', capacity: 4, location: 'Teras' },
      { table_number: '11', capacity: 4, location: 'Bahçe' },
      { table_number: '12', capacity: 4, location: 'Bahçe' },
      { table_number: '13', capacity: 6, location: 'İç Mekan' },
      { table_number: '14', capacity: 2, location: 'İç Mekan' },
      { table_number: '15', capacity: 6, location: 'Teras' },
      { table_number: '16', capacity: 6, location: 'Teras' },
      { table_number: '17', capacity: 2, location: 'Bahçe' },
      { table_number: '18', capacity: 8, location: 'İç Mekan' },
      { table_number: '19', capacity: 8, location: 'Teras' },
      { table_number: '20', capacity: 8, location: 'Bahçe' },
      { table_number: '21', capacity: 10, location: 'İç Mekan' },
      { table_number: '22', capacity: 6, location: 'İç Mekan' },
      { table_number: '23', capacity: 10, location: 'İç Mekan' },
      { table_number: '24', capacity: 10, location: 'Pencere Kenarı' },
      { table_number: '25', capacity: 2, location: 'İç Mekan' },
      { table_number: '26', capacity: 8, location: 'İç Mekan' },
      { table_number: '27', capacity: 8, location: 'Bahçe' },
      { table_number: '28', capacity: 6, location: 'Bahçe' },
    ];

    for (const t of sampleTables) {
      const [record, created] = await Table.findOrCreate({
        where: { table_number: t.table_number },
        defaults: t
      });
      if (!created) {
        await record.update(t);
      }
    }

    console.log('Baslangic verileri (admin, musteri ve masalar) basariyla eklendi.');
  } catch (error) {
    console.error('Seed hatasi:', error.message);
  } finally {
    await sequelize.close();
  }
}

seedDatabase();