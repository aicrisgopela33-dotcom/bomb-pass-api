const { body, param } = require('express-validator');

const sessionIdParam = [
  param('id')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('id must be a positive integer.')
    .toInt(),
];

const playerIdParam = [
  param('playerId')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('playerId must be a positive integer.')
    .toInt(),
];

const joinRules = [
  ...sessionIdParam,
  body('nickname')
    .optional()
    .bail()
    .isString()
    .withMessage('nickname must be a string.')
    .trim()
    .isLength({ min: 2, max: 24 })
    .withMessage('nickname must be 2 to 24 characters long.'),
];

const updateStatusRules = [
  ...playerIdParam,
  body('player_status')
    .optional()
    .isIn(['JOINED', 'ACTIVE', 'ELIMINATED', 'FORFEITED', 'FINISHED'])
    .withMessage(
      'player_status must be one of: JOINED, ACTIVE, ELIMINATED, FORFEITED, FINISHED.'
    ),
  body('connection_status')
    .optional()
    .isIn(['CONNECTED', 'DISCONNECTED'])
    .withMessage('connection_status must be CONNECTED or DISCONNECTED.'),
  body().custom((data) => {
    if (data?.score !== undefined || data?.final_rank !== undefined ||
        (data?.player_status !== undefined && data.player_status !== 'FORFEITED')) {
      throw new Error('The server controls scores, ranks, and gameplay status.');
    }
    return true;
  }),
];

module.exports = { sessionIdParam, playerIdParam, joinRules, updateStatusRules };
