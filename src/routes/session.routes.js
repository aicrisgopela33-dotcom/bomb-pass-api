const { query } = require('express-validator');
const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/session.validator');
const controller = require('../controllers/session.controller');

const router = Router();

router.get('/', rules.listQuery, validate, controller.list);
router.get('/:id', rules.sessionIdParam, validate, controller.getOne);

router.post(
  '/',
  requireUser('HOST', 'ADMIN'),
  rules.createRules,
  validate,
  controller.create
);

router.post(
  '/:id/start',
  requireUser('HOST', 'ADMIN'),
  rules.sessionIdParam,
  validate,
  controller.start
);

router.post(
  '/:id/end',
  requireUser('HOST', 'ADMIN'),
  rules.endRules,
  validate,
  controller.end
);

router.patch('/:id', requireUser('HOST', 'ADMIN'), rules.changeRules, validate, controller.change);
router.get(['/:id/question', '/:id/questions/current'], rules.sessionIdParam, validate, controller.current);
router.get('/:id/results', requireUser('HOST', 'ADMIN'), rules.sessionIdParam, validate, controller.results);
router.post('/:id/answers', requireUser(), rules.answerRules, validate, controller.submit);
router.post('/:id/bomb-passes', requireUser(), rules.sessionIdParam, rules.positiveId('target_player_id'), validate, controller.passBomb);
router.get('/:id/leaderboard', rules.sessionIdParam, query('limit').optional().isInt({ min: 1, max: 100 }).toInt(), validate, controller.leaderboard);

router.post('/:id/rejoin', requireUser(), rules.sessionIdParam, validate, require('../controllers/player.controller').rejoin);

module.exports = router;
