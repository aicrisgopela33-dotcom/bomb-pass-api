const { body, param } = require('express-validator');

const registerRules = [
  body('school_id').isString().bail().trim().matches(/^\d{4}-\d{4}$/)
    .withMessage('Use a school ID in 0000-0000 format.'),
  body('full_name').isString().bail().trim().isLength({ min: 1, max: 120 }),
  body('email').isString().bail().trim().isLength({ max: 254 }).isEmail()
    .customSanitizer((email) => email.toLowerCase()),
  body('password').isString().bail().isLength({ min: 8 })
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).bail()
    .matches(/[a-z]/i).matches(/\d/)
    .withMessage('Use 8–72 bytes with a letter and a number.'),
];

const loginRules = [
  body('school_id').isString().bail().trim().notEmpty(),
  body('password').isString().bail().notEmpty(),
];

const roleRules = [
  param('id').isInt({ min: 1, max: 2147483647 }).toInt(),
  body('role').isString().bail().isIn(['PLAYER', 'HOST', 'ADMIN']),
];

module.exports = { registerRules, loginRules, roleRules };
