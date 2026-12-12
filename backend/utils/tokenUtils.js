'use strict';

const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { AuthenticationError } = require('./AppError');

function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, role_id: user.role_id },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
}

function generateRefreshToken() {
  // Raw token stored in the HTTP-only cookie
  return uuidv4();
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AuthenticationError('Access token is invalid or expired');
    }
    throw new AuthenticationError('Access token is invalid or expired');
  }
}

function getRefreshTokenExpiry() {
  const days = parseInt((process.env.JWT_REFRESH_EXPIRY || '7d').replace('d', ''), 10);
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function generatePasswordResetToken() {
  const raw = crypto.randomBytes(32).toString('hex');
  const hashed = hashToken(raw);
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return { raw, hashed, expires };
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyAccessToken,
  getRefreshTokenExpiry,
  generatePasswordResetToken,
};
