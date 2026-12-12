'use strict';

const { query } = require('../config/db');

async function getManagedDeptIds(user) {
  if (user?.role !== 'MANAGER') return null;
  const [depts] = await query(
    `SELECT id FROM departments WHERE manager_id = ? AND deleted_at IS NULL`,
    [user.id]
  );
  return depts.map(d => d.id);
}

async function getStatistics(user = null) {
  const deptIds = await getManagedDeptIds(user);
  if (Array.isArray(deptIds) && deptIds.length === 0) {
    return {
      total_users: 0, active_users: 0, inactive_users: 0, suspended_users: 0,
      total_departments: 0, total_managers: 0, pending_requests: 0, new_users_this_month: 0,
    };
  }

  const deptPlaceholders = Array.isArray(deptIds) ? deptIds.map(() => '?').join(',') : '';
  const userDeptClause = Array.isArray(deptIds) ? ` AND u.department_id IN (${deptPlaceholders})` : '';
  const userDeptParams = Array.isArray(deptIds) ? deptIds : [];

  const [[stats]] = await query(
    `SELECT
       COUNT(*) AS total_users,
       SUM(CASE WHEN u.status = 'active'    THEN 1 ELSE 0 END) AS active_users,
       SUM(CASE WHEN u.status = 'inactive'  THEN 1 ELSE 0 END) AS inactive_users,
       SUM(CASE WHEN u.status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users
     FROM users u
     WHERE u.deleted_at IS NULL${userDeptClause}`,
    userDeptParams
  );

  const [[{ total_departments }]] = Array.isArray(deptIds)
    ? await query(
        `SELECT COUNT(*) AS total_departments FROM departments WHERE deleted_at IS NULL AND id IN (${deptPlaceholders})`,
        deptIds
      )
    : await query(`SELECT COUNT(*) AS total_departments FROM departments WHERE deleted_at IS NULL`);

  const [[{ total_managers }]] = await query(
    `SELECT COUNT(*) AS total_managers FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     WHERE r.name = 'MANAGER' AND u.deleted_at IS NULL AND u.status = 'active'${userDeptClause}`,
    userDeptParams
  );

  const [[{ new_this_month }]] = await query(
    `SELECT COUNT(*) AS new_this_month FROM users u
     WHERE u.deleted_at IS NULL
       AND YEAR(u.created_at) = YEAR(NOW())
       AND MONTH(u.created_at) = MONTH(NOW())${userDeptClause}`,
    userDeptParams
  );

  const [[{ pending_requests }]] = Array.isArray(deptIds)
    ? await query(
        `SELECT COUNT(*) AS pending_requests
         FROM leave_requests lr
         INNER JOIN users u ON lr.user_id = u.id AND u.deleted_at IS NULL
         WHERE lr.status = 'pending' AND u.department_id IN (${deptPlaceholders})`,
        deptIds
      )
    : await query(`SELECT COUNT(*) AS pending_requests FROM leave_requests WHERE status = 'pending'`);

  return {
    total_users:        Number(stats.total_users),
    active_users:       Number(stats.active_users),
    inactive_users:     Number(stats.inactive_users),
    suspended_users:    Number(stats.suspended_users),
    total_departments:  Number(total_departments),
    total_managers:     Number(total_managers),
    pending_requests:   Number(pending_requests),
    new_users_this_month: Number(new_this_month),
  };
}

async function getUserGrowth(months = 6, user = null) {
  const deptIds = await getManagedDeptIds(user);
  if (Array.isArray(deptIds) && deptIds.length === 0) return [];

  const params = [months];
  let deptClause = '';
  if (Array.isArray(deptIds)) {
    deptClause = ` AND department_id IN (${deptIds.map(() => '?').join(',')})`;
    params.push(...deptIds);
  }

  const [rows] = await query(
    `SELECT DATE_FORMAT(MIN(created_at), '%b %Y') AS month,
            YEAR(created_at)  AS yr,
            MONTH(created_at) AS mo,
            COUNT(*) AS count
     FROM users
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? MONTH)
       AND deleted_at IS NULL${deptClause}
     GROUP BY YEAR(created_at), MONTH(created_at)
     ORDER BY yr ASC, mo ASC`,
    params
  );
  return rows.map(r => ({ month: r.month, count: Number(r.count) }));
}

async function getDepartmentStatistics(user = null) {
  const deptIds = await getManagedDeptIds(user);
  if (Array.isArray(deptIds) && deptIds.length === 0) return [];

  const params = [];
  let deptClause = '';
  if (Array.isArray(deptIds)) {
    deptClause = ` AND d.id IN (${deptIds.map(() => '?').join(',')})`;
    params.push(...deptIds);
  }

  const [rows] = await query(
    `SELECT d.name AS department, d.code,
            COUNT(u.id) AS employee_count
     FROM departments d
     LEFT JOIN users u ON u.department_id = d.id AND u.deleted_at IS NULL AND u.status = 'active'
     WHERE d.deleted_at IS NULL${deptClause}
     GROUP BY d.id
     ORDER BY d.name ASC`,
    params
  );
  return rows.map(r => ({ department: r.code, full_name: r.department, employee_count: Number(r.employee_count) }));
}

async function getRecentActivities(limit = 10) {
  const [rows] = await query(
    `SELECT al.id, al.performed_by, u.name AS performer_name,
            al.affected_user, au.name AS affected_name,
            al.action, al.module, al.description, al.ip_address, al.created_at
     FROM activity_logs al
     INNER JOIN users u ON al.performed_by = u.id
     LEFT JOIN users au ON al.affected_user = au.id
     ORDER BY al.created_at DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

module.exports = { getStatistics, getUserGrowth, getDepartmentStatistics, getRecentActivities };
