'use strict';

const { verifyAccessToken } = require('../utils/tokenUtils');
const { AuthenticationError } = require('../utils/AppError');

/**
 * Verifies the JWT access token from the Authorization header.
 * Attaches req.user = { id, email, role, role_id } on success.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Access token is missing');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    req.user = {
      id:      decoded.id,
      email:   decoded.email,
      role:    decoded.role,
      role_id: decoded.role_id,
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = authenticate;
