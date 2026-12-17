module.exports = (sequelize, DataTypes) => sequelize.define('User', {
  user_id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  school_id: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  full_name: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  role: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'PLAYER' },
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: sequelize.fn('now') },
  password_hash: { type: DataTypes.STRING(60), allowNull: true },
}, {
  tableName: 'users',
  timestamps: false,
  defaultScope: { attributes: { exclude: ['password_hash'] } },
  scopes: { withPassword: {} },
});
