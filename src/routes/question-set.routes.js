const { query } = require('express-validator');
const cover = require('../middlewares/cover');
const { questionId, questionRules } = require('../validators/question.validator');
const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/question-set.validator');
const controller = require('../controllers/question-set.controller');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.idParam, query('include').optional().equals('questions'), validate, controller.getOne);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);

router.get('/:id/questions', rules.idParam, validate, controller.listQuestions);
router.post('/:id/questions', questionRules(false), validate, controller.storeQuestion);
router.patch('/:id/questions/:questionId', questionRules(true), validate, controller.storeQuestion);
router.delete('/:id/questions/:questionId', rules.idParam, questionId, validate, controller.removeQuestion);
router.put('/:id/cover', rules.idParam, validate, cover, controller.cover);

router.get('/:id/export', rules.idParam, validate, controller.exportSet);
router.post('/import', controller.importSet);
router.post('/:id/copy', rules.idParam, validate, controller.copy);

module.exports = router;
