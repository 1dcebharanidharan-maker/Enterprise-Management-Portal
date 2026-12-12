'use strict';

const evService  = require('../services/emailVerificationService');
const { success } = require('../utils/responseHelper');
const { z } = require('zod');
const { ValidationError } = require('../utils/AppError');

// Inline validators
const verifySchema  = z.object({ token: z.string().min(1, 'Token is required') });
const resendSchema  = z.object({ email: z.string().email('Invalid email address') });

/**
 * POST /api/auth/verify-email
 * Body: { token: "<raw_token_from_link>" }
 * Public route.
 */
async function verifyEmail(req, res, next) {
  try {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError('Validation failed',
        parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
    }

    const user = await evService.verifyEmail(parsed.data.token);
    success(res, {
      message: 'Email verified successfully. You can now log in.',
      data: { email: user?.email, name: user?.name },
    });
  } catch (err) { next(err); }
}

/**
 * POST /api/auth/resend-verification
 * Body: { email: "..." }
 * Public route. Always returns 200 (no user enumeration).
 */
async function resendVerification(req, res, next) {
  try {
    const parsed = resendSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError('Validation failed',
        parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
    }

    await evService.resendVerification(parsed.data.email);
    success(res, { message: 'If that email exists and is unverified, a new verification link has been sent.', data: null });
  } catch (err) {
    // Bad request means "already verified" — surface it, everything else silent
    if (err.statusCode === 400) return next(err);
    success(res, { message: 'If that email exists and is unverified, a new verification link has been sent.', data: null });
  }
}

/**
 * GET /api/auth/verification-status
 * Authenticated. Returns current user's email_verified flag.
 */
async function verificationStatus(req, res, next) {
  try {
    const evModel = require('../models/emailVerificationModel');
    const verified = await evModel.isVerified(req.user.id);
    success(res, { message: 'Verification status retrieved', data: { email_verified: verified } });
  } catch (err) { next(err); }
}

module.exports = { verifyEmail, resendVerification, verificationStatus };
