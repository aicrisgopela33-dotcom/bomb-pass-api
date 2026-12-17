const AppError = require('../errors/app-error');
const { sequelize, Question, Choice } = require('../models');
const sets = require('../repositories/question-set.repository');
const { GameSession } = require('../repositories/session.repository');

function assertOwner(set, user, adminAllowed = false) {
  if (!set) throw AppError.notFound('QUESTION_SET_NOT_FOUND', 'The question set does not exist.');
  if (set.owner_user_id !== user.user_id && !(adminAllowed && user.role === 'ADMIN')) {
    throw AppError.forbidden('FORBIDDEN', 'This question set belongs to another host.');
  }
}

async function editableSet(id, user, change, adminAllowed = false) {
  return sequelize.transaction(async (transaction) => {
    const set = await sets.findById(id, { transaction, lock: transaction.LOCK.UPDATE });
    assertOwner(set, user, adminAllowed);
    if (await GameSession.count({ where: { question_set_id: id }, transaction })) {
      throw AppError.conflict('QUESTION_SET_FROZEN', 'A game already uses this question set.');
    }
    return change(set, transaction);
  });
}

function validateChoices(type, choices, index) {
  const validCount = choices.length >= 2 && choices.length <= 4 &&
    (type !== 'true_false' || choices.length === 2);
  if (!validCount || index < 0 || index >= choices.length) {
    throw AppError.badRequest('INVALID_CHOICES', 'Provide valid choices and exactly one correct choice index.');
  }
}

async function list(id, user) {
  const set = await sets.findWithQuestions(id);
  assertOwner(set, user);
  return set.questions;
}

async function store(id, questionId, data, user) {
  return editableSet(id, user, async (set, transaction) => {
    const existing = questionId ? await Question.findOne({
      where: { question_id: questionId, question_set_id: id },
      include: [{ model: Choice, as: 'choices' }],
      transaction,
    }) : null;
    if (questionId && !existing) throw AppError.notFound('QUESTION_NOT_FOUND', 'The question does not exist in this set.');

    const { choices, ...fields } = data;
    const priorChoices = existing?.choices.slice().sort((a, b) => a.choice_index - b.choice_index);
    const texts = choices ?? priorChoices?.map((choice) => choice.text);
    const type = data.type ?? existing?.type ?? 'multiple_choice';
    const correctIndex = data.correct_index ?? existing?.correct_index;
    validateChoices(type, texts, correctIndex);

    const question = existing
      ? await existing.update(fields, { transaction })
      : await Question.create({ ...fields, type, time_limit_seconds: data.time_limit_seconds ?? 15, question_set_id: id }, { transaction });
    if (choices) {
      await Choice.destroy({ where: { question_id: question.question_id }, transaction });
      question.setDataValue('choices', await Choice.bulkCreate(choices.map((text, index) => ({
        question_id: question.question_id, choice_index: index, text,
      })), { transaction }));
    } else {
      question.setDataValue('choices', priorChoices);
    }
    return question;
  });
}

async function remove(id, questionId, user) {
  return editableSet(id, user, async (set, transaction) => {
    const deleted = await Question.destroy({ where: { question_set_id: id, question_id: questionId }, transaction });
    if (!deleted) throw AppError.notFound('QUESTION_NOT_FOUND', 'The question does not exist in this set.');
  });
}

module.exports = { assertOwner, editableSet, list, store, remove, validateChoices };
