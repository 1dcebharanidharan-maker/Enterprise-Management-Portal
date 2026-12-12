'use strict';

const tfService  = require('../services/twoFactorService');
const { success } = require('../utils/responseHelper');
const { z } = require('zod');
const { ValidationError, BadRequestError } = require('../utils/AppError');

const tokenSchema = z.object({
  token: z.string().regex(/^\d{6}$/, 'Token must be a 6-digit code'),
});

function parseOrThrow(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError('Validation failed',
      parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
  }
  return parsed.data;
}

/**
 * GET /api/auth/2fa/status
 * Authenticated. Returns whether 2FA is enabled for the current user.
 */
async function getStatus(req, res, next) {
  try {
    const enabled = await tfService.isEnabled(req.user.id);
    success(res, { message: '2FA status retrieved', data: { enabled } });
  } catch (err) { next(err); }
}

/**
 * POST /api/auth/2fa/setup
 * Authenticated. Generates secret + QR code. 2FA not yet active.
 */
async function setup(req, res, next) {
  try {
    const result = await tfService.beginEnrollment(req.user.id);
    success(res, { message: 'Scan the QR code with your authenticator app', data: result });
  } catch (err) { next(err); }
}

/**
 * POST /api/auth/2fa/confirm
 * Authenticated. Verifies first TOTP code and enables 2FA.
 */
async function confirm(req, res, next) {
  try {
    const { token } = parseOrThrow(tokenSchema, req.body);
    const result = await tfService.confirmEnrollment(req.user.id, token);
    success(res, { message: 'Two-factor authentication enabled', data: result });
  } catch (err) { next(err); }
}

/**
 * POST /api/auth/2fa/disable
 * Authenticated. Requires valid current TOTP token.
 */
async function disable(req, res, next) {
  try {
    const { token } = parseOrThrow(tokenSchema, req.body);
    const result = await tfService.disable(req.user.id, token);
    success(res, { message: 'Two-factor authentication disabled', data: result });
  } catch (err) { next(err); }
}

/**
 * POST /api/auth/2fa/verify
 * Public. Called during login when user has 2FA enabled.
 * Body: { userId, token }
 * On success, issues access + refresh tokens — same shape as /auth/login.
 */
async function verifyLogin(req, res, next) {
  try {
    const schema = z.object({
      userId: z.number().int().positive(),
      token:  z.string().regex(/^\d{6}$/, 'Token must be a 6-digit code'),
    });
    const { userId, token } = parseOrThrow(schema, req.body);

    const valid = await tfService.verifyLoginToken(userId, token);
    if (!valid) throw new BadRequestError('Invalid verification code');

    // Issue tokens — login complete
    const authService = require('../services/authService');
    const { accessToken, rawRefreshToken, user } = await authService.completeTwoFactorLogin({
      userId, ipAddress: req.ip,
    });

    const { verifyLogin: _unused, ...none } = {}; // keep controller shape clean
    const COOKIE_OPTIONS = {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      path:     '/api/auth/refresh',
      maxAge:   7 * 24 * 60 * 60 * 1000,
    };
    res.cookie('refreshToken', rawRefreshToken, COOKIE_OPTIONS);
    success(res, { message: 'Login successful (2FA)', data: { accessToken, user, verified: true } });
  } catch (err) { next(err); }
}

module.exports = { getStatus, setup, confirm, disable, verifyLogin };
