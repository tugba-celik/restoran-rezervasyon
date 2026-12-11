const sequelize = require('../config/database');
const User = require('./user');
const Table = require('./table');
const Reservation = require('./reservation');
const MenuItem = require('./menu-item');

// Iliskiler (Foreign Key)
User.hasMany(Reservation, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Reservation.belongsTo(User, { foreignKey: 'user_id' });

Table.hasMany(Reservation, { foreignKey: 'table_id', onDelete: 'CASCADE' });
Reservation.belongsTo(Table, { foreignKey: 'table_id' });

module.exports = {
  sequelize,
  User,
  Table,
  Reservation,
  MenuItem
};