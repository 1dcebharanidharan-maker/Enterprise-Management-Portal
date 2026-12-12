'use strict';

const { query } = require('../config/db');

async function findAll({ search = '', status, sortBy = 'name', order = 'asc', page = 1, limit = 10 }) {
  const offset = (page - 1) * limit;
  const like   = `%${search}%`;
  const params = [like, like];
  let where    = `(d.name LIKE ? OR d.code LIKE ?) AND d.deleted_at IS NULL`;

  if (status) { where += ` AND d.status = ?`; params.push(status); }

  const allowedSort = ['name','code','created_at','status'];
  const safeSort    = allowedSort.includes(sortBy) ? sortBy : 'name';
  const safeOrder   = order === 'asc' ? 'ASC' : 'DESC';

  const [rows] = await query(
    `SELECT d.id, d.name, d.code, d.description, d.manager_id,
            u.name AS manager_name, u.email AS manager_email,
            d.status, d.created_at, d.updated_at,
            COUNT(emp.id) AS employee_count
     FROM departments d
     LEFT JOIN users u ON d.manager_id = u.id AND u.deleted_at IS NULL
     LEFT JOIN users emp ON emp.department_id = d.id AND emp.deleted_at IS NULL
     WHERE ${where}
     GROUP BY d.id
     ORDER BY d.${safeSort} ${safeOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total FROM departments d WHERE ${where}`,
    params
  );

  return { rows, total };
}

async function findById(id) {
  const [rows] = await query(
    `SELECT d.id, d.name, d.code, d.description, d.manager_id,
            u.name AS manager_name, u.email AS manager_email,
            d.status, d.created_at, d.updated_at,
            COUNT(emp.id) AS employee_count
     FROM departments d
     LEFT JOIN users u ON d.manager_id = u.id AND u.deleted_at IS NULL
     LEFT JOIN users emp ON emp.department_id = d.id AND emp.deleted_at IS NULL
     WHERE d.id = ? AND d.deleted_at IS NULL
     GROUP BY d.id`,
    [id]
  );
  return rows[0] || null;
}

async function findEmployees(id) {
  const [rows] = await query(
    `SELECT u.id, u.employee_id, u.name, u.email, u.phone,
            r.name AS role, u.status, u.created_at
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.department_id = ? AND u.deleted_at IS NULL
     ORDER BY u.name ASC`,
    [id]
  );
  return rows;
}

async function create({ name, code, description, manager_id, status }) {
  const [result] = await query(
    `INSERT INTO departments (name, code, description, manager_id, status) VALUES (?, ?, ?, ?, ?)`,
    [name, code, description, manager_id || null, status]
  );
  return result.insertId;
}

async function update(id, fields) {
  const allowed = ['name','code','description','manager_id','status'];
  const setClauses = [];
  const values     = [];

  for (const [k, v] of Object.entries(fields)) {
    if (allowed.includes(k)) {
      setClauses.push(`${k} = ?`);
      values.push(v);
    }
  }

  if (setClauses.length === 0) return 0;
  values.push(id);

  const [result] = await query(
    `UPDATE departments SET ${setClauses.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
    values
  );
  return result.affectedRows;
}

async function softDelete(id) {
  const [result] = await query(
    `UPDATE departments SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
    [id]
  );
  return result.affectedRows;
}

async function codeExists(code, excludeId = null) {
  const params = [code];
  let sql = `SELECT id FROM departments WHERE code = ? AND deleted_at IS NULL`;
  if (excludeId) { sql += ` AND id != ?`; params.push(excludeId); }
  const [rows] = await query(sql, params);
  return rows.length > 0;
}

async function getActiveEmployeeCount(id) {
  const [[{ cnt }]] = await query(
    `SELECT COUNT(*) AS cnt FROM users WHERE department_id = ? AND deleted_at IS NULL`,
    [id]
  );
  return cnt;
}

module.exports = { findAll, findById, findEmployees, create, update, softDelete, codeExists, getActiveEmployeeCount };
