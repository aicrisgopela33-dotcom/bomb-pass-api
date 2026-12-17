// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = env.db.url
  ? new Sequelize(env.db.url, dbConfig)
  : new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);

QuestionSet.hasMany(Question, { as: 'questions', foreignKey: 'question_set_id' });
Question.hasMany(Choice, { as: 'choices', foreignKey: 'question_id' });

module.exports = { sequelize, Sequelize, DataTypes, User, QuestionSet, Question, Choice };
