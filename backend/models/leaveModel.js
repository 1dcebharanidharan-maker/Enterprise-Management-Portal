'use strict';

const { query } = require('../config/db');

async function create({ userId, leave_type, start_date, end_date, days, reason }) {
  const [result] = await query(
    `INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, days, reason)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, leave_type, start_date, end_date, days, reason]
  );
  return result.insertId;
}

async function findById(id) {
  const [rows] = await query(
    `SELECT lr.*, u.name AS user_name, u.employee_id, u.email, u.department_id,
            d.name AS department, rv.name AS reviewer_name
     FROM leave_requests lr
     INNER JOIN users u ON lr.user_id = u.id
     LEFT JOIN departments d ON u.department_id = d.id
     LEFT JOIN users rv ON lr.reviewed_by = rv.id
     WHERE lr.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function listForUser(userId, { status, page = 1, limit = 10 }) {
  const offset = (page - 1) * limit;
  const params = [userId];
  let where   = `lr.user_id = ?`;
  if (status) { where += ` AND lr.status = ?`; params.push(status); }

  const [rows] = await query(
    `SELECT lr.*, u.name AS user_name, u.employee_id
     FROM leave_requests lr INNER JOIN users u ON lr.user_id = u.id
     WHERE ${where} ORDER BY lr.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total FROM leave_requests lr WHERE ${where}`, params
  );
  return { rows, total };
}

async function listAll({ search = '', status, from, to, page = 1, limit = 10, managerDeptIds = null }) {
  const offset = (page - 1) * limit;
  const like   = `%${search}%`;
  const params = [like, like];
  let where    = `u.deleted_at IS NULL AND (u.name LIKE ? OR u.employee_id LIKE ?)`;
  if (Array.isArray(managerDeptIds)) {
    if (managerDeptIds.length === 0) return { rows: [], total: 0 };
    const placeholders = managerDeptIds.map(() => '?').join(',');
    where += ` AND u.department_id IN (${placeholders})`;
    params.push(...managerDeptIds);
  }
  if (status) { where += ` AND lr.status = ?`;  params.push(status); }
  if (from)   { where += ` AND lr.start_date >= ?`; params.push(from); }
  if (to)     { where += ` AND lr.end_date <= ?`;   params.push(to); }

  const [rows] = await query(
    `SELECT lr.*, u.name AS user_name, u.employee_id, d.name AS department,
            rv.name AS reviewer_name
     FROM leave_requests lr
     INNER JOIN users u ON lr.user_id = u.id
     LEFT JOIN departments d ON u.department_id = d.id
     LEFT JOIN users rv ON lr.reviewed_by = rv.id
     WHERE ${where}
     ORDER BY FIELD(lr.status,'pending','approved','rejected','cancelled'), lr.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total
     FROM leave_requests lr INNER JOIN users u ON lr.user_id = u.id
     WHERE ${where}`, params
  );
  return { rows, total };
}

async function hasOverlap(userId, start_date, end_date, excludeId = null) {
  const params = [userId, end_date, start_date, 'cancelled'];
  let sql = `SELECT id FROM leave_requests
     WHERE user_id = ?
       AND (start_date <= ? AND end_date >= ?)
       AND status != ?`;
  if (excludeId) { sql += ` AND id != ?`; params.push(excludeId); }
  const [rows] = await query(sql, params);
  return rows.length > 0;
}

async function review({ id, status, reviewedBy, reviewNote }) {
  const [result] = await query(
    `UPDATE leave_requests
     SET status = ?, reviewed_by = ?, review_note = ?, reviewed_at = NOW()
     WHERE id = ? AND status = 'pending'`,
    [status, reviewedBy, reviewNote || null, id]
  );
  return result.affectedRows;
}

async function cancel(id, userId) {
  const [result] = await query(
    `UPDATE leave_requests SET status = 'cancelled'
     WHERE id = ? AND user_id = ? AND status = 'pending'`,
    [id, userId]
  );
  return result.affectedRows;
}

async function pendingCount(managerDeptIds = null) {
  if (Array.isArray(managerDeptIds)) {
    if (managerDeptIds.length === 0) return 0;
    const placeholders = managerDeptIds.map(() => '?').join(',');
    const [[{ c }]] = await query(
      `SELECT COUNT(*) AS c
       FROM leave_requests lr
       INNER JOIN users u ON lr.user_id = u.id
       WHERE lr.status = 'pending' AND u.department_id IN (${placeholders})`,
      managerDeptIds
    );
    return c;
  }
  const [[{ c }]] = await query(
    `SELECT COUNT(*) AS c FROM leave_requests WHERE status = 'pending'`
  );
  return c;
}

async function pendingForApprover(userId) {
  const [rows] = await query(
    `SELECT lr.*, u.name AS user_name, u.employee_id, d.name AS department
     FROM leave_requests lr
     INNER JOIN users u ON lr.user_id = u.id
     INNER JOIN departments d ON u.department_id = d.id
     WHERE lr.status = 'pending' AND d.manager_id = ? AND d.deleted_at IS NULL
     ORDER BY lr.created_at ASC`,
    [userId]
  );
  return rows;
}

module.exports = { create, findById, listForUser, listAll, hasOverlap, review, cancel, pendingCount, pendingForApprover };
