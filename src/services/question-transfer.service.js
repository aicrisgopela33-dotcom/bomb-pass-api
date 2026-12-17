const AppError = require('../errors/app-error');
const { sequelize, QuestionSet, Question, Choice } = require('../models');
const { assertOwner, validateChoices } = require('./question-bank.service');
const sets = require('../repositories/question-set.repository');

function validText(value, max, min = 1) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

function exportQuestion(question) {
  const { text, type, correct_index, time_limit_seconds } = question;
  return { text, type, correct_index, time_limit_seconds, choices: question.choices.map((choice) => choice.text) };
}

async function exportSet(id, user) {
  const set = await sets.findWithQuestions(id);
  assertOwner(set, user);
  const { title, description, subject, grade_level } = set;
  return { title, description, subject, grade_level, questions: set.questions.map(exportQuestion) };
}

function checkSource(data) {
  if (!data || !validText(data.title, 120, 3) || !Array.isArray(data.questions) || data.questions.length > 100 ||
      (data.description != null && !validText(data.description, 5000, 0)) ||
      (data.subject != null && !validText(data.subject, 80, 0)) ||
      (data.grade_level != null && !validText(data.grade_level, 40, 0))) {
    throw AppError.badRequest('INVALID_IMPORT', 'Provide a set title and up to 100 valid questions.');
  }

  for (const question of data.questions) {
    if (!question || !validText(question.text, 1000) ||
        !['multiple_choice', 'true_false'].includes(question.type) ||
        !Number.isInteger(question.correct_index) ||
        !Number.isInteger(question.time_limit_seconds) || question.time_limit_seconds < 5 || question.time_limit_seconds > 30 ||
        !Array.isArray(question.choices) || question.choices.some((choice) => !validText(choice, 120))) {
      throw AppError.badRequest('INVALID_IMPORT', 'At least one question has invalid content.');
    }
    validateChoices(question.type, question.choices, question.correct_index);
  }
}

async function saveImportedSet(data, user) {
  checkSource(data);
  return sequelize.transaction(async (transaction) => {
    const { description, subject, grade_level } = data;
    const set = await QuestionSet.create({
      title: data.title.trim(), description, subject, grade_level, owner_user_id: user.user_id,
    }, { transaction });

    for (const entry of data.questions) {
      const { type, time_limit_seconds, correct_index } = entry;
      const question = await Question.create({
        text: entry.text.trim(), type, time_limit_seconds, correct_index, question_set_id: set.question_set_id,
      }, { transaction });
      await Choice.bulkCreate(entry.choices.map((text, choice_index) => ({
        choice_index, text: text.trim(), question_id: question.question_id,
      })), { transaction });
    }

    return set;
  });
}

async function copySet(id, user) {
  const data = await exportSet(id, user);
  return saveImportedSet({ ...data, title: data.title.slice(0, 113) + ' (copy)' }, user);
}

module.exports = { exportSet, saveImportedSet, copySet };
