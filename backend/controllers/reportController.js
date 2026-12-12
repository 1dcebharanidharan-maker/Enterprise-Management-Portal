'use strict';

const { query }  = require('../config/db');
const { success } = require('../utils/responseHelper');

async function getUserReport(req, res, next) {
  try {
    const { search = '', department, role, status, from, to } = req.query;
    const like   = `%${search}%`;
    const params = [like, like, like];
    let where    = `u.deleted_at IS NULL AND (u.name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)`;

    if (department) { where += ` AND u.department_id = ?`; params.push(department); }
    if (role)       { where += ` AND u.role_id = ?`;       params.push(role); }
    if (status)     { where += ` AND u.status = ?`;        params.push(status); }
    if (from)       { where += ` AND u.created_at >= ?`;   params.push(from); }
    if (to)         { where += ` AND u.created_at <= ?`;   params.push(to + ' 23:59:59'); }

    const [records] = await query(
      `SELECT u.id, u.employee_id, u.name, u.email, u.phone,
              d.name AS department, r.name AS role, u.status, u.created_at
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE ${where}
       ORDER BY u.created_at DESC`,
      params
    );

    success(res, {
      message: 'User report generated',
      data: {
        generated_at:    new Date().toISOString(),
        total_records:   records.length,
        filters_applied: { search, department, role, status, from, to },
        records,
      },
    });
  } catch (err) { next(err); }
}

async function getDepartmentReport(req, res, next) {
  try {
    const [records] = await query(
      `SELECT d.id, d.name, d.code, u.name AS manager,
              COUNT(CASE WHEN emp.status = 'active'   THEN 1 END) AS active_count,
              COUNT(CASE WHEN emp.status = 'inactive' THEN 1 END) AS inactive_count,
              COUNT(emp.id) AS employee_count,
              d.status, d.created_at
       FROM departments d
       LEFT JOIN users u   ON d.manager_id = u.id AND u.deleted_at IS NULL
       LEFT JOIN users emp ON emp.department_id = d.id AND emp.deleted_at IS NULL
       WHERE d.deleted_at IS NULL
       GROUP BY d.id
       ORDER BY d.name ASC`
    );

    success(res, {
      message: 'Department report generated',
      data: { generated_at: new Date().toISOString(), records },
    });
  } catch (err) { next(err); }
}

async function getActivityReport(req, res, next) {
  try {
    const { from, to, module: mod, action, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];
    let where    = '1=1';

    if (mod)    { where += ` AND al.module = ?`;  params.push(mod); }
    if (action) { where += ` AND al.action = ?`;  params.push(action); }
    if (from)   { where += ` AND al.created_at >= ?`; params.push(from); }
    if (to)     { where += ` AND al.created_at <= ?`; params.push(to + ' 23:59:59'); }

    const [records] = await query(
      `SELECT al.id, u.name AS performer, au.name AS affected_user,
              al.action, al.module, al.description, al.ip_address, al.created_at
       FROM activity_logs al
       INNER JOIN users u ON al.performed_by = u.id
       LEFT JOIN users au ON al.affected_user = au.id
       WHERE ${where}
       ORDER BY al.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [[{ total }]] = await query(
      `SELECT COUNT(*) AS total FROM activity_logs al WHERE ${where}`, params
    );

    success(res, {
      message: 'Activity report generated',
      data: { generated_at: new Date().toISOString(), total_records: Number(total), records },
    });
  } catch (err) { next(err); }
}

module.exports = { getUserReport, getDepartmentReport, getActivityReport };
