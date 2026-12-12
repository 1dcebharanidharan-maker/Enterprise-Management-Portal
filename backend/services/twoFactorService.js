'use strict';

const crypto   = require('crypto');
const QRCode   = require('qrcode');
const userModel = require('../models/userModel');
const { query }  = require('../config/db');
const { BadRequestError, NotFoundError } = require('../utils/AppError');
const { createNotification, logActivity, ACTIONS } = require('../utils/activityLogger');

// otplib v13 functional API
const { generateSecret, generateURI, verifySync } = require('otplib');

/**
 * Application-layer encryption of the TOTP secret before DB storage.
 * Key derived from JWT_REFRESH_SECRET so it is never stored separately.
 */
function getEncryptionKey() {
  const base = process.env.JWT_REFRESH_SECRET || 'fallback';
  return crypto.createHash('sha256').update(`2fa:${base}`).digest();
}

function encryptSecret(plain) {
  const iv    = crypto.randomBytes(12);
  const cipher= crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const enc   = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag   = cipher.getAuthTag();
  return `${iv.toString('hex')}:${enc.toString('hex')}:${tag.toString('hex')}`;
}

function decryptSecret(stored) {
  const [ivHex, encHex, tagHex] = stored.split(':');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const dec = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
  return dec.toString('utf8');
}

/**
 * STEP 1 of enrollment: generate a secret + QR code for the user to scan.
 * Marks the user as "pending" — 2FA is NOT active until first successful verify.
 */
async function beginEnrollment(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');
  if (user.two_factor_enabled) {
    throw new BadRequestError('Two-factor authentication is already enabled');
  }

  const secret = generateSecret({ length: 20 }); // base32, 160-bit
  const encrypted = encryptSecret(secret);

  await query(
    `UPDATE users SET two_factor_secret = ?, two_factor_pending = 1 WHERE id = ?`,
    [encrypted, userId]
  );

  // Build otpauth:// URI for the authenticator app (v13 API)
  const otpauthUrl  = generateURI({
    strategy: 'totp',
    secret,
    label:  user.email,
    issuer: 'Enterprise Portal',
  });

  // Generate QR code as data URL
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 300, margin: 2,
  });

  return { otpauthUrl, qrDataUrl, manualSecret: secret };
}

/**
 * STEP 2 of enrollment: verify the first TOTP code and activate 2FA.
 */
async function confirmEnrollment(userId, token) {
  const [[row]] = await query(
    `SELECT two_factor_secret, two_factor_pending, two_factor_enabled, email
     FROM users WHERE id = ? AND deleted_at IS NULL`,
    [userId]
  );
  if (!row) throw new NotFoundError('User not found');
  if (row.two_factor_enabled) throw new BadRequestError('Two-factor authentication is already enabled');
  if (!row.two_factor_pending) throw new BadRequestError('No pending enrollment. Start again.');
  if (!row.two_factor_secret) throw new BadRequestError('No secret found. Start again.');

  const secret = decryptSecret(row.two_factor_secret);
  const result = verifySync({ strategy: 'totp', secret, token: token.replace(/\s/g, '') });

  if (!result?.valid) throw new BadRequestError('Invalid verification code. Check your authenticator app and try again.');

  await query(
    `UPDATE users SET two_factor_enabled = 1, two_factor_pending = 0 WHERE id = ?`,
    [userId]
  );

  await createNotification({
    userId,
    title:   'Two-Factor Authentication Enabled',
    message: 'Two-factor authentication is now active on your account.',
    type:    'success',
  });
  await logActivity({
    performedBy: userId, action: 'ENABLE_2FA', module: 'auth',
    description: `2FA enabled for ${row.email}`,
  });

  return { enabled: true };
}

/**
 * Verify a TOTP token at login for a user with 2FA enabled.
 * Returns true/false — never throws for a wrong code.
 */
async function verifyLoginToken(userId, token) {
  const [[row]] = await query(
    `SELECT two_factor_secret FROM users
     WHERE id = ? AND two_factor_enabled = 1 AND deleted_at IS NULL`,
    [userId]
  );
  if (!row || !row.two_factor_secret) return false;

  const secret = decryptSecret(row.two_factor_secret);
  const result = verifySync({ strategy: 'totp', secret, token: token.replace(/\s/g, '') });
  return result?.valid === true;
}

/**
 * Disable 2FA — requires a valid current TOTP token.
 */
async function disable(userId, token) {
  const [[row]] = await query(
    `SELECT two_factor_enabled, two_factor_secret, email
     FROM users WHERE id = ? AND deleted_at IS NULL`,
    [userId]
  );
  if (!row) throw new NotFoundError('User not found');
  if (!row.two_factor_enabled) throw new BadRequestError('Two-factor authentication is not enabled');

  const secret   = decryptSecret(row.two_factor_secret);
  const result   = verifySync({ strategy: 'totp', secret, token: token.replace(/\s/g, '') });
  if (result?.valid !== true) throw new BadRequestError('Invalid verification code');

  await query(
    `UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL, two_factor_pending = 0
     WHERE id = ?`,
    [userId]
  );

  await createNotification({
    userId,
    title:   'Two-Factor Authentication Disabled',
    message: 'Two-factor authentication has been turned off on your account.',
    type:    'warning',
  });
  await logActivity({
    performedBy: userId, action: 'DISABLE_2FA', module: 'auth',
    description: `2FA disabled for ${row.email}`,
  });

  return { enabled: false };
}

/**
 * Check whether a user has 2FA enabled (used during login).
 */
async function isEnabled(userId) {
  const [[{ e }]] = await query(
    `SELECT two_factor_enabled AS e FROM users WHERE id = ?`, [userId]
  );
  return e === 1;
}

module.exports = { beginEnrollment, confirmEnrollment, verifyLoginToken, disable, isEnabled };
