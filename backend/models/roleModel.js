'use strict';

const { query } = require('../config/db');

async function findAll() {
  const [roles] = await query(
    `SELECT r.id, r.name, r.description, r.is_system_role, r.created_at,
            COUNT(DISTINCT u.id) AS user_count
     FROM roles r
     LEFT JOIN users u ON u.role_id = r.id AND u.deleted_at IS NULL
     GROUP BY r.id
     ORDER BY r.id ASC`
  );

  for (const role of roles) {
    role.permissions = await getPermissions(role.id);
  }
  return roles;
}

async function findById(id) {
  const [rows] = await query(
    `SELECT r.id, r.name, r.description, r.is_system_role, r.created_at, r.updated_at,
            COUNT(DISTINCT u.id) AS user_count
     FROM roles r
     LEFT JOIN users u ON u.role_id = r.id AND u.deleted_at IS NULL
     WHERE r.id = ?
     GROUP BY r.id`,
    [id]
  );
  if (!rows[0]) return null;
  rows[0].permissions = await getPermissions(id);
  return rows[0];
}

async function getPermissions(roleId) {
  const [rows] = await query(
    `SELECT p.id, p.name, p.description, p.module, p.action
     FROM permissions p
     INNER JOIN role_permissions rp ON rp.permission_id = p.id
     WHERE rp.role_id = ?
     ORDER BY p.module, p.action`,
    [roleId]
  );
  return rows;
}

async function getAllPermissions() {
  const [rows] = await query(
    `SELECT id, name, description, module, action FROM permissions ORDER BY module, action`
  );
  return rows;
}

async function create({ name, description }) {
  const [result] = await query(
    `INSERT INTO roles (name, description) VALUES (?, ?)`,
    [name, description]
  );
  return result.insertId;
}

async function assignPermissions(roleId, permissionIds) {
  // Remove all existing, re-insert selected
  await query(`DELETE FROM role_permissions WHERE role_id = ?`, [roleId]);
  if (!permissionIds.length) return;

  const values = permissionIds.map(pid => `(${roleId}, ${pid})`).join(',');
  await query(`INSERT INTO role_permissions (role_id, permission_id) VALUES ${values}`);
}

async function update(id, fields) {
  const allowed = ['name','description'];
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
    `UPDATE roles SET ${setClauses.join(', ')} WHERE id = ?`,
    values
  );
  return result.affectedRows;
}

async function remove(id) {
  const [result] = await query(`DELETE FROM roles WHERE id = ?`, [id]);
  return result.affectedRows;
}

async function nameExists(name, excludeId = null) {
  const params = [name];
  let sql = `SELECT id FROM roles WHERE name = ?`;
  if (excludeId) { sql += ` AND id != ?`; params.push(excludeId); }
  const [rows] = await query(sql, params);
  return rows.length > 0;
}

async function getUserCount(id) {
  const [[{ cnt }]] = await query(
    `SELECT COUNT(*) AS cnt FROM users WHERE role_id = ? AND deleted_at IS NULL`,
    [id]
  );
  return cnt;
}

async function permissionIdsExist(ids) {
  if (!ids.length) return true;
  const placeholders = ids.map(() => '?').join(',');
  const [rows] = await query(`SELECT id FROM permissions WHERE id IN (${placeholders})`, ids);
  return rows.length === ids.length;
}

module.exports = { findAll, findById, getPermissions, getAllPermissions, create, assignPermissions, update, remove, nameExists, getUserCount, permissionIdsExist };
