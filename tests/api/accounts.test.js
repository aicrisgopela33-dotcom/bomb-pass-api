const { client, base, login, expectError, sequelize } = require('../setup/helpers');

afterAll(() => sequelize.close());

const account = {
  school_id: '2098-9001', full_name: 'Test Account', email: 'week14.account@example.test',
  password: 'TestPassword2026',
};

test('registers a player, stores a bcrypt hash, and rejects duplicates', async () => {
  const created = await client.post(base + '/auth/register').send({ ...account, role: 'ADMIN' }).expect(201);
  expect(created.body.user).toMatchObject({ role: 'PLAYER', school_id: account.school_id });
  expect(created.body.user).not.toHaveProperty('password_hash');

  const [[row]] = await sequelize.query('SELECT password_hash FROM users WHERE school_id = :id', {
    replacements: { id: account.school_id },
  });
  expect(row.password_hash).toMatch(/^\$2[aby]\$/);
  const duplicate = await client.post(base + '/auth/register').send(account).expect(409);
  expectError(duplicate, 'SCHOOL_ID_TAKEN');
});

test('validates payloads and missing or forged tokens', async () => {
  expectError(await client.post(base + '/auth/register').send({}).expect(400), 'VALIDATION_FAILED');
  expectError(await client.get(base + '/auth/me').set('X-Demo-User', '1').expect(401), 'AUTH_REQUIRED');
  expectError(await client.get(base + '/auth/me').set('Authorization', 'Bearer invalid').expect(401), 'INVALID_TOKEN');
});

test('enforces role updates and reads the new role with an existing JWT', async () => {
  const player = await login(account.school_id, account.password);
  const admin = await login('2099-0002');
  expectError(await client.get(base + '/users').set('Authorization', player.token).expect(403), 'FORBIDDEN');
  const list = await client.get(base + '/users').set('Authorization', admin.token).expect(200);
  expect(list.body.users.some((user) => user.user_id === player.account.user_id)).toBe(true);
  const promote = (id) => client.patch(base + '/users/' + id + '/role').set('Authorization', admin.token).send({ role: 'HOST' });
  expectError(await promote(admin.account.user_id).expect(409), 'SELF_ROLE_CHANGE');
  expectError(await promote(2147483647).expect(404), 'USER_NOT_FOUND');
  await promote(player.account.user_id).expect(200);
  const me = await client.get(base + '/auth/me').set('Authorization', player.token).expect(200);
  expect(me.body.user.role).toBe('HOST');
});
