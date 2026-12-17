const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');
const demoPassword = 'GopelaLocalDemo2026';
const client = request(app);
const base = '/api/v1';

function bearer(token) {
  return 'Bearer ' + token;
}

async function login(schoolId, password = demoPassword) {
  const res = await client.post(base + '/auth/login').send({ school_id: schoolId, password }).expect(200);
  return { token: bearer(res.body.token), account: res.body.user };
}

function expectError(res, code) {
  expect(res.body.error.code).toBe(code);
}

module.exports = { client, base, bearer, login, expectError, sequelize };
