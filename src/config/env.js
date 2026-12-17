require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const databaseUrl = process.env.DATABASE_URL || null;
const databaseKeys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const required = ['HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS', ...(databaseUrl ? [] : databaseKeys)];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error('Missing required .env keys: ' + missing.join(', '));

if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}
if (nodeEnv === 'test' && databaseUrl) throw new Error('Tests require discrete DB settings and a dedicated database.');
if (nodeEnv === 'test' && !/^[a-zA-Z][a-zA-Z0-9_]{0,56}$/.test(process.env.DB_NAME)) {
  throw new Error('DB_NAME must be a short PostgreSQL identifier for isolated tests.');
}
function portFor(value, key) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(key + ' must be a valid TCP port.');
  return port;
}

const name = nodeEnv === 'test' ? process.env.DB_NAME + '_test' : process.env.DB_NAME;

module.exports = {
  nodeEnv,
  port: portFor(process.env.PORT || 3001, 'PORT'),
  hubApiKey: process.env.HUB_API_KEY,
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  jwt: { secret: process.env.JWT_SECRET, expiresIn: process.env.JWT_EXPIRES_IN || '1h' },
  bcryptRounds: 10,
  db: {
    url: databaseUrl,
    ssl: process.env.DB_SSL === 'true',
    host: process.env.DB_HOST,
    port: databaseUrl ? undefined : portFor(process.env.DB_PORT, 'DB_PORT'),
    name,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
