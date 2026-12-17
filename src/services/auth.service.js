const users = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const AppError = require('../errors/app-error');
const env = require('../config/env');

function toJson(user) {
  const { user_id, school_id, full_name, email, role, created_at } = user;
  return { user_id, school_id, full_name, email, role, created_at };
}

async function register({ school_id, full_name, email, password: plain }) {
  const user = await users.create({
    school_id,
    full_name,
    email,
    role: 'PLAYER',
    password_hash: await password.hash(plain),
  });
  return toJson(user);
}

async function login({ school_id, password: plain }) {
  const user = await users.findForLogin(school_id);
  const withinBcryptLimit = Buffer.byteLength(plain, 'utf8') <= 72;
  const validPassword = await password.matches(plain, withinBcryptLimit ? user?.password_hash : null);
  if (!validPassword) {
    throw AppError.unauthorized('INVALID_CREDENTIALS', 'The school ID or password is incorrect.');
  }

  return {
    token: token.issue(user),
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    user: toJson(user),
  };
}

module.exports = { register, login, toJson };
