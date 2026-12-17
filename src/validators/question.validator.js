const { body, param } = require('express-validator');
const { idParam } = require('./question-set.validator');

const questionId = param('questionId').isInt({ min: 1, max: 2147483647 }).toInt();

function questionRules(isUpdate) {
  const fields = [
    body('text').isString().bail().trim().isLength({ min: 1, max: 1000 }),
    body('type').isIn(['multiple_choice', 'true_false']),
    body('choices').isArray({ min: 2, max: 4 }),
    body('correct_index').isInt({ min: 0, max: 3 }).toInt(),
    body('time_limit_seconds').isInt({ min: 5, max: 30 }).toInt(),
  ];
  if (isUpdate) fields.forEach((field) => field.optional());
  else {
    fields[1].optional();
    fields[4].optional();
  }
  return [
    ...idParam,
    ...(isUpdate ? [questionId] : []),
    ...fields,
    body('choices.*').isString().bail().trim().isLength({ min: 1, max: 120 }),
  ];
}

module.exports = { questionId, questionRules };
