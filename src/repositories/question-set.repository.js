const { Op } = require('sequelize');
const { QuestionSet, Question, Choice } = require('../models');

const questionInclude = { model: Question, as: 'questions', include: [{ model: Choice, as: 'choices' }] };

function findPage(ownerId, { page, limit, q, sort, order }) {
  const where = {};
  if (ownerId) where.owner_user_id = ownerId;
  if (q) {
    const term = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    where[Op.or] = [{ title: { [Op.iLike]: term } }, { subject: { [Op.iLike]: term } }];
  }
  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order], ['question_set_id', 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });
}

function findById(id, options = {}) {
  return QuestionSet.findByPk(id, options);
}

function findWithQuestions(id) {
  return findById(id, {
    include: [questionInclude],
    order: [
      ['questions', 'question_id', 'ASC'],
      ['questions', 'choices', 'choice_index', 'ASC'],
    ],
  });
}

function create(data) {
  return QuestionSet.create(data);
}

module.exports = { QuestionSet, findPage, findById, findWithQuestions, create };
