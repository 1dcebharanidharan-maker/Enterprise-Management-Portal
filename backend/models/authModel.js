'use strict';

const { query } = require('../config/db');

async function saveRefreshToken({ userId, hashedToken, expiresAt }) {
  await query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)`,
    [userId, hashedToken, expiresAt]
  );
}

async function findRefreshToken(hashedToken) {
  const [rows] = await query(
    `SELECT id, user_id, expires_at, is_revoked FROM refresh_tokens
     WHERE token = ? AND is_revoked = 0 AND expires_at > NOW()`,
    [hashedToken]
  );
  return rows[0] || null;
}

async function revokeRefreshToken(hashedToken) {
  await query(`UPDATE refresh_tokens SET is_revoked = 1 WHERE token = ?`, [hashedToken]);
}

async function revokeAllUserTokens(userId) {
  await query(`UPDATE refresh_tokens SET is_revoked = 1 WHERE user_id = ?`, [userId]);
}

async function savePasswordReset({ userId, hashedToken, expiresAt }) {
  // Invalidate any previous unused tokens for this user
  await query(
    `UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL`,
    [userId]
  );
  await query(
    `INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)`,
    [userId, hashedToken, expiresAt]
  );
}

async function findPasswordReset(hashedToken) {
  const [rows] = await query(
    `SELECT id, user_id, expires_at, used_at FROM password_resets
     WHERE token = ? AND used_at IS NULL AND expires_at > NOW()`,
    [hashedToken]
  );
  return rows[0] || null;
}

async function markPasswordResetUsed(id) {
  await query(`UPDATE password_resets SET used_at = NOW() WHERE id = ?`, [id]);
}

module.exports = {
  saveRefreshToken, findRefreshToken, revokeRefreshToken, revokeAllUserTokens,
  savePasswordReset, findPasswordReset, markPasswordResetUsed,
};
