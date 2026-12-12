'use strict';

const rateLimit = require('express-rate-limit');

const isProd = process.env.NODE_ENV === 'production';

const globalLimiter = rateLimit({
  windowMs:        15 * 60 * 1000, // 15 minutes
  max:             isProd ? 200 : 1000,
  standardHeaders: true,
  legacyHeaders:   false,
  message:         { success: false, message: 'Too many requests. Please try again later.' },
});

const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             isProd ? 20 : 200,
  skip:            (req) => ['/refresh', '/logout', '/verification-status', '/2fa/status'].includes(req.path),
  standardHeaders: true,
  legacyHeaders:   false,
  message:         { success: false, message: 'Too many authentication attempts. Please wait 15 minutes.' },
});

module.exports = { globalLimiter, authLimiter };
