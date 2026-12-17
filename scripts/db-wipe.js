// Empties the database completely: every table, and the two lists that
// remember which migrations and seeders have run. Used by "npm run db:reset"
// and by the isolated test setup.
// It works while the API is running, and whatever rows the API has created.
const { sequelize } = require('../src/models');
const env = require('../src/config/env');

const IDENTIFIER = /^[a-zA-Z][a-zA-Z0-9_]{0,56}$/;
const RESERVED_DATABASES = new Set(['postgres', 'template0', 'template1']);

async function main() {
  if (env.nodeEnv === 'production' || env.db.url) {
    throw new Error('db:reset is for development or the dedicated test database only.');
  }
  if (env.nodeEnv === 'test') {
    const baseName = process.env.DB_NAME;
    const expected = typeof baseName === 'string' && IDENTIFIER.test(baseName) &&
      !RESERVED_DATABASES.has(baseName.toLowerCase()) ? baseName + '_test' : null;
    if (!expected || env.db.name !== expected || !env.db.name.endsWith('_test')) {
      throw new Error('Refusing to wipe anything except the dedicated test database.');
    }
  }
  await sequelize.query('DROP SCHEMA public CASCADE');
  await sequelize.query('CREATE SCHEMA public');
  console.log(`Database ${env.db.name} is empty.`);
  await sequelize.close();
}

main().catch((error) => {
  console.error('DB WIPE FAILED:', error.message);
  process.exit(1);
});
