module.exports = (sequelize, DataTypes) => sequelize.define('Question', {
  question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  question_set_id: DataTypes.INTEGER,
  text: DataTypes.TEXT,
  type: DataTypes.STRING,
  correct_index: DataTypes.SMALLINT,
  time_limit_seconds: DataTypes.SMALLINT,
}, { tableName: 'questions', timestamps: false });
