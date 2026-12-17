const { execFileSync } = require('node:child_process');
const path = require('node:path');

module.exports = () => {
  if (process.env.NODE_ENV === 'production') throw new Error('Jest cannot run in production.');
  // The course scorecard starts in development before invoking Jest.
  process.env.NODE_ENV = 'test';
  const env = require('../../src/config/env');
  if (env.db.url || env.db.name === process.env.DB_NAME || !env.db.name.endsWith('_test')) {
    throw new Error('Refusing to prepare anything except the dedicated test database.');
  }

  const cwd = path.resolve(__dirname, '../..');
  const cli = require.resolve('sequelize-cli/lib/sequelize');
  const node = (script, ...args) => execFileSync(process.execPath, [script, ...args], { cwd });
  node(cli, 'db:create');
  node('scripts/db-wipe.js');
  node(cli, 'db:migrate');
  node(cli, 'db:seed:all');
};
