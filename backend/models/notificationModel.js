'use strict';

const { query } = require('../config/db');

async function findByUser(userId, { page = 1, limit = 20, unread_only = false } = {}) {
  const offset = (page - 1) * limit;
  let where    = `user_id = ?`;
  const params = [userId];

  if (unread_only) { where += ` AND is_read = 0`; }

  const [rows] = await query(
    `SELECT id, title, message, type, is_read, created_at
     FROM notifications
     WHERE ${where}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total FROM notifications WHERE ${where}`, params
  );

  const [[{ unread_count }]] = await query(
    `SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0`,
    [userId]
  );

  return { rows, total, unread_count: Number(unread_count) };
}

async function markRead(id, userId) {
  const [result] = await query(
    `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
    [id, userId]
  );
  return result.affectedRows;
}

async function markAllRead(userId) {
  const [result] = await query(
    `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return result.affectedRows;
}

module.exports = { findByUser, markRead, markAllRead };
