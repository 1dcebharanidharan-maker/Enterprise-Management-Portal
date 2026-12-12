'use strict';

const { query } = require('../config/db');

async function createVerification({ userId, hashedToken, expiresAt }) {
  // Invalidate any previous unused tokens for this user
  await query(
    `UPDATE email_verifications SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL`,
    [userId]
  );
  await query(
    `INSERT INTO email_verifications (user_id, token, expires_at) VALUES (?, ?, ?)`,
    [userId, hashedToken, expiresAt]
  );
}

async function findVerification(hashedToken) {
  const [rows] = await query(
    `SELECT id, user_id, expires_at, used_at
     FROM email_verifications
     WHERE token = ? AND used_at IS NULL AND expires_at > NOW()`,
    [hashedToken]
  );
  return rows[0] || null;
}

async function markUsed(id) {
  await query(`UPDATE email_verifications SET used_at = NOW() WHERE id = ?`, [id]);
}

async function markUserVerified(userId) {
  await query(
    `UPDATE users SET email_verified = 1, email_verified_at = NOW() WHERE id = ?`,
    [userId]
  );
}

async function isVerified(userId) {
  const [[{ v }]] = await query(
    `SELECT email_verified AS v FROM users WHERE id = ?`, [userId]
  );
  return v === 1;
}

module.exports = { createVerification, findVerification, markUsed, markUserVerified, isVerified };
