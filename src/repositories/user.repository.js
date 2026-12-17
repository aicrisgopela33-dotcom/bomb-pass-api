const { User } = require('../models');

function findForLogin(schoolId) {
  return User.scope('withPassword').findOne({ where: { school_id: schoolId } });
}

function findById(userId) {
  return User.findByPk(userId);
}

function list() {
  return User.findAll({ order: [['user_id', 'ASC']] });
}

function create(account) {
  return User.create(account);
}

module.exports = { findForLogin, findById, list, create };
