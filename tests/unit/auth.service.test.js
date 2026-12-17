jest.mock('../../src/repositories/user.repository', () => ({ findForLogin: jest.fn(), create: jest.fn() }));
jest.mock('../../src/security/password', () => ({ matches: jest.fn(), hash: jest.fn() }));
jest.mock('../../src/security/token', () => ({ issue: jest.fn() }));

const auth = require('../../src/services/auth.service');
const users = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');

test('wrong password and unknown account produce identical login errors', async () => {
  users.findForLogin.mockResolvedValueOnce({ password_hash: 'stored-hash' }).mockResolvedValueOnce(null);
  password.matches.mockResolvedValue(false);
  const login = { school_id: '2099-1001', password: 'DoesNotMatch2026' };
  const results = await Promise.allSettled([auth.login(login), auth.login(login)]);
  expect(results[0].reason).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  expect(results[1].reason.message).toBe(results[0].reason.message);
  expect(password.matches).toHaveBeenCalledWith(login.password, undefined);
});
