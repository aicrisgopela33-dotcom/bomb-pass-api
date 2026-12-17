const { matchedData } = require('express-validator');
const AppError = require('../errors/app-error');
const users = require('../repositories/user.repository');
const { toJson } = require('../services/auth.service');

async function list(req, res) {
  const accounts = await users.list();
  return res.json({ users: accounts.map(toJson) });
}

async function updateRole(req, res) {
  const { id, role } = matchedData(req);
  if (id === req.user.user_id) {
    throw AppError.conflict('SELF_ROLE_CHANGE', 'Administrators cannot change their own role.');
  }

  const user = await users.findById(id);
  if (!user) throw AppError.notFound('USER_NOT_FOUND', 'The account was not found.');

  await user.update({ role });
  return res.json({ user: toJson(user) });
}

module.exports = { list, updateRole };
