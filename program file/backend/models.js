const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'database.sqlite'),
  logging: false
});

const Employee = sequelize.define('Employee', {
  name: { type: DataTypes.STRING, allowNull: false },
  employeeId: { type: DataTypes.STRING, allowNull: false, unique: true },
  photo: { type: DataTypes.TEXT }, // Base64 can be long, so TEXT
  faceDescriptor: {
    type: DataTypes.TEXT,
    allowNull: false,
    get() {
      const value = this.getDataValue('faceDescriptor');
      return value ? JSON.parse(value) : null;
    },
    set(value) {
      this.setDataValue('faceDescriptor', JSON.stringify(value));
    }
  }
});

const Attendance = sequelize.define('Attendance', {
  employeeId: { type: DataTypes.STRING, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  date: { type: DataTypes.STRING, allowNull: false }, // YYYY-MM-DD
  checkInTime: { type: DataTypes.STRING, allowNull: false }, // HH:mm:ss
});

module.exports = { sequelize, Employee, Attendance };
