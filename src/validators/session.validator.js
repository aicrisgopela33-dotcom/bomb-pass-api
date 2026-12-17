const { body, param, query } = require('express-validator');

const sessionIdParam = [
  param('id')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('id must be a positive integer.')
    .toInt(),
];

const listQuery = [
  query('status')
    .optional()
    .isIn(['waiting', 'playing', 'ended'])
    .withMessage('status must be one of: waiting, playing, ended.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100.')
    .toInt(),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('offset must be a non-negative integer.')
    .toInt(),
];

const createRules = [
  body('question_set_id')
    .exists({ checkFalsy: true })
    .withMessage('question_set_id is required.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('question_set_id must be a positive integer.')
    .toInt(),
  body('duration_limit_minutes')
    .optional()
    .isInt({ min: 5, max: 15 })
    .withMessage('duration_limit_minutes must be between 5 and 15.')
    .toInt(),
  body('bomb_time_limit_seconds')
    .optional()
    .isInt({ min: 20, max: 60 })
    .withMessage('bomb_time_limit_seconds must be between 20 and 60.')
    .toInt(),
];

const endRules = [
  ...sessionIdParam,
  body('session_end_reason')
    .optional()
    .isIn(['last_player', 'duration_limit', 'host_ended'])
    .withMessage(
      'session_end_reason must be one of: last_player, duration_limit, host_ended.'
    ),
];

const positiveId = (key) => body(key).isInt({ min: 1, max: 2147483647 }).toInt();
const changeRules = [
  ...sessionIdParam,
  body('status').optional().isIn(['playing', 'ended']),
  positiveId('current_position').optional(),
  positiveId('current_cycle_number').optional(),
  body().custom((data) => {
    if (data?.status && data.current_position === undefined && data.current_cycle_number === undefined) return true;
    if (!data?.status && data?.current_position !== undefined) return true;
    throw new Error('Send a status change or a next question position.');
  }),
];

const answerRules = [
  ...sessionIdParam,
  positiveId('question_id'),
  positiveId('choice_id'),
  body().custom((data) => Object.keys(data ?? {}).every((key) => ['question_id', 'choice_id'].includes(key)))
    .withMessage('Send only question_id and choice_id.'),
];

module.exports = {
  changeRules,
  answerRules,
  positiveId,
  sessionIdParam,
  listQuery,
  createRules,
  endRules,
};
