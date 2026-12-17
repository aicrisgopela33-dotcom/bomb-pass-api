const request = require('supertest');
const app = require('../../src/app');
const client = request(app);
const { base, expectError, sequelize } = require('../setup/helpers');
const env = require('../../src/config/env');

afterAll(() => sequelize.close());

test('health and game-info work without a token, unknown routes return 404', async () => {
  const health = await client.get(base + '/health').expect(200);
  expect(health.body.database).toBe('up');
  await client.get(base + '/game-info').expect(200);
  await client.get(base + '/missing').expect(404);
});

test('Hub results require a key and validate since', async () => {
  expectError(await client.get(base + '/results').expect(401), 'HUB_KEY_REQUIRED');
  expectError(await client.get(base + '/results?since=invalid').set('X-Hub-Key', env.hubApiKey).expect(400), 'INVALID_SINCE');
  const latest = await client.get(base + '/results?since=' + new Date().toISOString()).set('X-Hub-Key', env.hubApiKey).expect(200);
  expect(latest.body.results).toEqual([]);
});

test('CORS preflight respects the allow-list and Helmet adds headers', async () => {
  const allowedOrigin = env.corsOrigins[0];
  expect(allowedOrigin).toBeTruthy();
  const preflight = (origin) => client.options(base + '/health').set('Origin', origin).set('Access-Control-Request-Method', 'GET');
  const allowed = await preflight(allowedOrigin).expect(204);
  expect(allowed.headers['access-control-allow-origin']).toBe(allowedOrigin);
  const blocked = await preflight('https://unlisted.example');
  expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  expect(blocked.headers['x-content-type-options']).toBe('nosniff');
});
