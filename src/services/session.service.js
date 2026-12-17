const { randomInt } = require('node:crypto');
const AppError = require('../errors/app-error');
const { sequelize, User } = require('../models');
const sessions = require('../repositories/session.repository');
const sets = require('../repositories/question-set.repository');
const gameplay = require('./gameplay.service');

async function create(data, user) {
  return sequelize.transaction(async (transaction) => {
    await User.findByPk(user.user_id, { transaction, lock: transaction.LOCK.UPDATE });
    const set = await sets.findById(data.question_set_id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!set) throw AppError.notFound('QUESTION_SET_NOT_FOUND', 'The question set does not exist.');
    if (set.owner_user_id !== user.user_id && user.role !== 'ADMIN') {
      throw AppError.forbidden('FORBIDDEN', 'This question set belongs to another host.');
    }

    if (await sessions.findOpenByHost(user.user_id, { transaction })) {
      throw AppError.conflict('ACTIVE_SESSION_EXISTS', 'You already have an active or waiting game session.');
    }

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = String(randomInt(100000, 1000000));
      if (await sessions.GameSession.count({ where: { join_code: code }, transaction })) continue;
      return sessions.create({
        host_user_id: user.user_id,
        question_set_id: data.question_set_id,
        join_code: code,
        status: 'waiting',
        duration_limit_minutes: data.duration_limit_minutes ?? 10,
        bomb_time_limit_seconds: data.bomb_time_limit_seconds ?? 30,
        current_cycle_number: 1,
        created_at: new Date(),
      }, { transaction });
    }
    throw AppError.conflict('JOIN_CODE_GENERATION_FAILED', 'Could not generate a join code. Try again.');
  });
}

function list(query) {
  return sessions.findAll(query);
}

function getOne(value) {
  return gameplay.inSession(value, (session) => session);
}

module.exports = { create, list, getOne };
