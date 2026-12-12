'use strict';

const { query } = require('../config/db');

// ── ATTENDANCE ───────────────────────────────────────────────────────────────

async function findToday(userId) {
  const [rows] = await query(
    `SELECT * FROM attendance_records
     WHERE user_id = ? AND work_date = CURDATE()`,
    [userId]
  );
  return rows[0] || null;
}

async function checkIn({ userId, ip, status, notes }) {
  const [result] = await query(
    `INSERT INTO attendance_records (user_id, work_date, check_in, check_in_ip, status, notes)
     VALUES (?, CURDATE(), NOW(), ?, ?, ?)
     ON DUPLICATE KEY UPDATE check_in = NOW(), check_in_ip = ?`,
    [userId, ip, status, notes || null, ip]
  );
  return result.insertId;
}

async function checkOut({ userId, ip }) {
  const [result] = await query(
    `UPDATE attendance_records
     SET check_out = NOW(), check_out_ip = ?
     WHERE user_id = ? AND work_date = CURDATE() AND check_in IS NOT NULL`,
    [ip, userId]
  );
  return result.affectedRows;
}

async function listForUser(userId, { from, to, page = 1, limit = 31 }) {
  const offset = (page - 1) * limit;
  const params  = [userId];
  let where    = `user_id = ?`;
  if (from) { where += ` AND work_date >= ?`; params.push(from); }
  if (to)   { where += ` AND work_date <= ?`; params.push(to); }

  const [rows] = await query(
    `SELECT * FROM attendance_records WHERE ${where}
     ORDER BY work_date DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total FROM attendance_records WHERE ${where}`, params
  );
  return { rows, total };
}

async function listAll({ search = '', status, from, to, page = 1, limit = 20, managerDeptIds = null }) {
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

  if (status) { where += ` AND a.status = ?`;  params.push(status); }
  if (from)   { where += ` AND a.work_date >= ?`; params.push(from); }
  if (to)     { where += ` AND a.work_date <= ?`; params.push(to); }

  const [rows] = await query(
    `SELECT a.id, a.user_id, u.name, u.employee_id, d.name AS department,
            a.work_date, a.check_in, a.check_out, a.status, a.notes
     FROM attendance_records a
     INNER JOIN users u ON a.user_id = u.id
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE ${where}
     ORDER BY a.work_date DESC, u.name ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total
     FROM attendance_records a INNER JOIN users u ON a.user_id = u.id
     WHERE ${where}`, params
  );
  return { rows, total };
}

async function getSummary({ from, to, managerDeptIds = null }) {
  const params = [from, to];
  let deptWhere = '';
  if (Array.isArray(managerDeptIds)) {
    if (managerDeptIds.length === 0) {
      return { total_records: 0, present: 0, late: 0, absent: 0, on_leave: 0, currently_in: 0 };
    }
    const placeholders = managerDeptIds.map(() => '?').join(',');
    deptWhere = ` AND u.department_id IN (${placeholders})`;
    params.push(...managerDeptIds);
  }

  const [[s]] = await query(
    `SELECT
       COUNT(*)                                                    AS total_records,
       SUM(CASE WHEN a.status = 'present'  THEN 1 ELSE 0 END)      AS present,
       SUM(CASE WHEN a.status = 'late'     THEN 1 ELSE 0 END)      AS late,
       SUM(CASE WHEN a.status = 'absent'   THEN 1 ELSE 0 END)      AS absent,
       SUM(CASE WHEN a.status = 'leave'    THEN 1 ELSE 0 END)      AS on_leave,
       SUM(CASE WHEN a.check_in IS NOT NULL AND a.check_out IS NULL
                AND a.work_date = CURDATE() THEN 1 ELSE 0 END)      AS currently_in
     FROM attendance_records a
     INNER JOIN users u ON a.user_id = u.id AND u.deleted_at IS NULL
     WHERE a.work_date BETWEEN ? AND ?${deptWhere}`,
    params
  );
  return s;
}

async function markStatus({ userId, workDate, status, notes }) {
  const [result] = await query(
    `INSERT INTO attendance_records (user_id, work_date, status, notes)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = ?, notes = ?`,
    [userId, workDate, status, notes || null, status, notes || null]
  );
  return result.insertId;
}

module.exports = { findToday, checkIn, checkOut, listForUser, listAll, getSummary, markStatus };
