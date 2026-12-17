const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { Client } = require('pg');

require('dotenv').config({ quiet: true });

const IDENTIFIER = /^[a-zA-Z][a-zA-Z0-9_]{0,56}$/;
const RESERVED_DATABASES = new Set(['postgres', 'template0', 'template1']);

module.exports = async () => {
  if (process.env.NODE_ENV === 'production') throw new Error('Jest cannot run in production.');
  // The course scorecard starts in development before invoking Jest.
  process.env.NODE_ENV = 'test';
  const env = require('../../src/config/env');

  if (env.nodeEnv !== 'test') throw new Error('Test database setup requires NODE_ENV=test.');
  if (env.db.url) throw new Error('Tests require discrete DB settings, not DATABASE_URL.');

  const baseName = process.env.DB_NAME;
  if (typeof baseName !== 'string' || !IDENTIFIER.test(baseName) || RESERVED_DATABASES.has(baseName.toLowerCase())) {
    throw new Error('DB_NAME must be a short PostgreSQL identifier and not a reserved database name.');
  }

  const testName = baseName + '_test';
  if (env.db.name !== testName || !testName.endsWith('_test') || testName === baseName) {
    throw new Error('Refusing to prepare anything except the dedicated test database.');
  }

  console.log('Preparing dedicated test database: ' + testName);

  const client = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
    ...(env.db.ssl ? { ssl: { require: true, rejectUnauthorized: true } } : {}),
  });
  await client.connect();
  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [testName]);
    if (existing.rowCount === 0) {
      try {
        await client.query('CREATE DATABASE "' + testName + '"');
      } catch (error) {
        // Only a concurrent create of the exact expected test database is acceptable.
        if (error.code !== '42P04' || !String(error.message || '').includes(testName)) throw error;
      }
    }
  } finally {
    await client.end();
  }

  const cwd = path.resolve(__dirname, '../..');
  const cli = require.resolve('sequelize-cli/lib/sequelize');
  const childEnv = { ...process.env, NODE_ENV: 'test' };
  const node = (script, ...args) => execFileSync(process.execPath, [script, ...args], { cwd, env: childEnv });
  node('scripts/db-wipe.js');
  node(cli, 'db:migrate');
  node(cli, 'db:seed:all');
};
