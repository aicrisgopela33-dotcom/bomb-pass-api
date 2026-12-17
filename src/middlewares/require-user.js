const AppError = require('../errors/app-error');

function requireUser(...roles) {
  return function guard(req, res, next) {
    if (!req.user) {
      return next(
        AppError.unauthorized(
          'AUTH_REQUIRED',
          'Log in and send your Bearer token.'
        )
      );
    }

    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          'FORBIDDEN',
          `Only these roles may do this: ${roles.join(', ')}.`
        )
      );
    }

    return next();
  };
}

module.exports = requireUser;
