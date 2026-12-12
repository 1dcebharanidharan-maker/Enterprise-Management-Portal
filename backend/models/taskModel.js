'use strict';

const { query } = require('../config/db');

const SELECT_FIELDS = `
  t.id, t.title, t.description, t.priority, t.status, t.due_date,
  t.completed_at, t.created_at, t.updated_at,
  t.assigned_to, au.name AS assignee_name, au.employee_id AS assignee_emp,
  au.department_id AS assignee_department_id,
  d.name AS assignee_department,
  t.assigned_by, bu.name AS assigner_name
`;

async function findById(id) {
  const [rows] = await query(
    `SELECT ${SELECT_FIELDS}
     FROM tasks t
     INNER JOIN users au ON t.assigned_to = au.id
     LEFT JOIN departments d ON au.department_id = d.id
     INNER JOIN users bu ON t.assigned_by = bu.id
     WHERE t.id = ?`,
    [id]
  );
  return rows[0] || null;
}

/**
 * List tasks.
 * - ADMIN: all tasks
 * - MANAGER: tasks they created + tasks assigned to them + tasks for their department members
 * - EMPLOYEE: tasks assigned to them
 */
async function list({ user, search = '', status, priority, from, to, page = 1, limit = 10 }) {
  const offset = (page - 1) * limit;
  const like   = `%${search}%`;
  const params = [];
  let where    = `au.deleted_at IS NULL`;

  // Scope by role
  if (user.role === 'EMPLOYEE') {
    where += ` AND t.assigned_to = ?`;
    params.push(user.id);
  }

  if (search)  { where += ` AND (t.title LIKE ? OR t.description LIKE ?)`; params.push(like, like); }
  if (status)   { where += ` AND t.status = ?`;  params.push(status); }
  if (priority) { where += ` AND t.priority = ?`; params.push(priority); }
  if (from)     { where += ` AND t.due_date >= ?`; params.push(from); }
  if (to)       { where += ` AND t.due_date <= ?`; params.push(to); }

  const [rows] = await query(
    `SELECT ${SELECT_FIELDS}
     FROM tasks t
     INNER JOIN users au ON t.assigned_to = au.id
     LEFT JOIN departments d ON au.department_id = d.id
     INNER JOIN users bu ON t.assigned_by = bu.id
     WHERE ${where}
     ORDER BY FIELD(t.priority,'urgent','high','medium','low'),
              FIELD(t.status,'todo','in_progress','review','done','cancelled'),
              t.due_date IS NULL, t.due_date ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await query(
    `SELECT COUNT(*) AS total
     FROM tasks t INNER JOIN users au ON t.assigned_to = au.id
     WHERE ${where}`,
    params
  );

  return { rows, total };
}

async function create({ title, description, assigned_to, assigned_by, priority, status, due_date }) {
  const [result] = await query(
    `INSERT INTO tasks (title, description, assigned_to, assigned_by, priority, status, due_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title, description || null, assigned_to, assigned_by, priority || 'medium', status || 'todo', due_date || null]
  );
  return result.insertId;
}

async function update(id, fields) {
  const allowed = ['title','description','priority','status','due_date','assigned_to'];
  const set = [], vals = [];
  for (const [k, v] of Object.entries(fields)) {
    if (allowed.includes(k)) { set.push(`${k} = ?`); vals.push(v); }
  }
  if (fields.status === 'done' && !set.includes('completed_at')) {
    set.push('completed_at = NOW()');
  }
  if (fields.status && fields.status !== 'done') {
    set.push('completed_at = NULL');
  }
  if (!set.length) return 0;
  vals.push(id);
  const [result] = await query(`UPDATE tasks SET ${set.join(', ')} WHERE id = ?`, vals);
  return result.affectedRows;
}

async function remove(id) {
  const [result] = await query(`DELETE FROM tasks WHERE id = ?`, [id]);
  return result.affectedRows;
}

async function getStats(user) {
  // Same scoping as list()
  const params = [];
  let where = `au.deleted_at IS NULL`;
  if (user.role === 'EMPLOYEE') {
    where += ` AND t.assigned_to = ?`; params.push(user.id);
  }

  const [[s]] = await query(
    `SELECT
       COUNT(*)                                                AS total,
       SUM(CASE WHEN t.status = 'todo'        THEN 1 ELSE 0 END) AS todo,
       SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
       SUM(CASE WHEN t.status = 'review'      THEN 1 ELSE 0 END) AS review,
       SUM(CASE WHEN t.status = 'done'        THEN 1 ELSE 0 END) AS done,
       SUM(CASE WHEN t.status = 'cancelled'   THEN 1 ELSE 0 END) AS cancelled,
       SUM(CASE WHEN t.status NOT IN ('done','cancelled')
                 AND t.due_date < CURDATE() THEN 1 ELSE 0 END)   AS overdue
     FROM tasks t INNER JOIN users au ON t.assigned_to = au.id
     WHERE ${where}`,
    params
  );
  return s;
}

module.exports = { findById, list, create, update, remove, getStats };
