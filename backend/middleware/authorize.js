'use strict';

const { AuthorizationError } = require('../utils/AppError');

/**
 * Role-based access control middleware factory.
 * Usage: authorize('ADMIN') or authorize('ADMIN', 'MANAGER')
 *
 * @param {...string} roles - Allowed role names
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AuthorizationError('Not authenticated'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AuthorizationError(
        `Access denied. Required role(s): ${roles.join(', ')}`
      ));
    }

    next();
  };
}

module.exports = authorize;
