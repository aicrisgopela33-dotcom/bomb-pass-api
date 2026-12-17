module.exports = (sequelize, DataTypes) => sequelize.define('Choice', {
  choice_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  question_id: DataTypes.INTEGER,
  choice_index: DataTypes.SMALLINT,
  text: DataTypes.STRING,
}, { tableName: 'choices', timestamps: false });
