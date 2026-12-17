const env = require('./env');

const common = {
  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
  ...(env.db.ssl ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: true } } } : {}),
};

const settings = env.db.url ? { ...common, use_env_variable: 'DATABASE_URL' } : {
  ...common,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
};

module.exports = { development: settings, test: settings, production: settings };
