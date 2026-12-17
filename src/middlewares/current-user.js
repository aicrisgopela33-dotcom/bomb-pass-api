const token = require('../security/token');
const users = require('../repositories/user.repository');
const AppError = require('../errors/app-error');

async function currentUser(req, res, next) {
  const header = req.get('Authorization');
  if (!header) return next();

  const bearer = /^Bearer ([^\s,]+)$/i.exec(header);
  if (!bearer) {
    throw AppError.unauthorized('INVALID_TOKEN', 'Use Authorization: Bearer <token>.');
  }

  let payload;
  try {
    payload = token.verify(bearer[1]);
  } catch {
    throw AppError.unauthorized('INVALID_TOKEN', 'This login token is invalid or expired.');
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId < 1 || userId > 2147483647) {
    throw AppError.unauthorized('INVALID_TOKEN', 'This login token has an invalid account ID.');
  }

  const account = await users.findById(userId);
  if (!account) {
    throw AppError.unauthorized('INVALID_TOKEN', 'This account no longer exists.');
  }

  req.user = account;
  return next();
}

module.exports = currentUser;
