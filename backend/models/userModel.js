'use strict';

const { query, getConnection } = require('../config/db');

const SAFE_FIELDS = `
  u.id, u.employee_id, u.name, u.email, u.phone,
  u.department_id, d.name AS department, d.code AS department_code,
  d.manager_id AS manager_id, mgr.name AS manager_name,
  u.role_id, r.name AS role,
  u.profile_image, u.email_verified, u.email_verified_at, u.two_factor_enabled,
  u.status, u.created_at, u.updated_at, u.deleted_at
`;

async function findAll({ search = '', department, role, status, from, to,
                          sortBy = 'created_at', order = 'desc',
                          page = 1, limit = 10, include_deleted = false,
                          managerDeptIds = null }) {
  const offset = (page - 1) * limit;
  const like   = `%${search}%`;
  const params = [like, like, like];
  let where    = `(u.name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)`;

  if (Array.isArray(managerDeptIds)) {
    if (managerDeptIds.length === 0) {
      where += ` AND (u.department_id IS NULL AND r.name = 'EMPLOYEE')`;
    } else {
      const placeholders = managerDeptIds.map(() => '?').join(',');
      where += ` AND (u.department_id IN (${placeholders}) OR (u.department_id IS NULL AND r.name = 'EMPLOYEE'))`;
      params.push(...managerDeptIds);
    }
  }

  if (!include_deleted) { where += ` AND u.deleted_at IS NULL`; }
  if (department) { where += ` AND u.department_id = ?`; params.push(department); }
  if (role)       { where += ` AND u.role_id = ?`;       params.push(role); }
  if (status)     { where += ` AND u.status = ?`;        params.push(status); }
  if (from)       { where += ` AND u.created_at >= ?`;   params.push(from); }
  if (to)         { where += ` AND u.created_at <= ?`;   params.push(to + ' 23:59:59'); }

  const allowedSort = ['name','email','created_at','status','employee_id'];
  const safeSort    = allowedSort.includes(sortBy) ? sortBy : 'created_at';
  const safeOrder   = order === 'asc' ? 'ASC' : 'DESC';

  const [rows] = await query(
    `SELECT ${SAFE_FIELDS}
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     LEFT JOIN users mgr ON d.manager_id = mgr.id AND mgr.deleted_at IS NULL
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE ${where}
     ORDER BY u.${safeSort} ${safeOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE ${where}`,
    params
  );

  return { rows, total };
}

async function findById(id, includeDeleted = false) {
  const deletedClause = includeDeleted ? '' : 'AND u.deleted_at IS NULL';
  const [rows] = await query(
    `SELECT ${SAFE_FIELDS}
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id AND d.deleted_at IS NULL
     LEFT JOIN users mgr ON d.manager_id = mgr.id AND mgr.deleted_at IS NULL
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.id = ? ${deletedClause}`,
    [id]
  );
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await query(
    `SELECT u.*, r.name AS role FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.email = ? AND u.deleted_at IS NULL`,
    [email]
  );
  return rows[0] || null;
}

async function create({ name, email, phone, password_hash, department_id, role_id, status, profile_image }) {
  const conn = await getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.execute(
      `INSERT INTO users (employee_id, name, email, phone, password_hash, department_id, role_id, status, profile_image)
       VALUES ('TEMP', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, phone ?? null, password_hash, department_id ?? null, role_id, status || 'active', profile_image || null]
    );

    const newId      = result.insertId;
    const employeeId = `EMP-${String(newId).padStart(5, '0')}`;
    await conn.execute('UPDATE users SET employee_id = ? WHERE id = ?', [employeeId, newId]);

    await conn.commit();
    return newId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function update(id, fields) {
  const allowed = ['name','email','phone','password_hash','department_id','role_id','status','profile_image'];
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
    `UPDATE users SET ${setClauses.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
    values
  );
  return result.affectedRows;
}

async function softDelete(id) {
  const [result] = await query(
    `UPDATE users SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
    [id]
  );
  return result.affectedRows;
}

async function hardDelete(id) {
  const [result] = await query(`DELETE FROM users WHERE id = ?`, [id]);
  return result.affectedRows;
}

async function restore(id) {
  const [result] = await query(
    `UPDATE users SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL`,
    [id]
  );
  return result.affectedRows;
}

async function updateStatus(id, status) {
  const [result] = await query(
    `UPDATE users SET status = ? WHERE id = ? AND deleted_at IS NULL`,
    [status, id]
  );
  return result.affectedRows;
}

async function bulkUpdateStatus(ids, status) {
  if (!ids.length) return 0;
  const placeholders = ids.map(() => '?').join(',');
  const [result] = await query(
    `UPDATE users SET status = ? WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
    [status, ...ids]
  );
  return result.affectedRows;
}

module.exports = { findAll, findById, findByEmail, create, update, softDelete, hardDelete, restore, updateStatus, bulkUpdateStatus };
