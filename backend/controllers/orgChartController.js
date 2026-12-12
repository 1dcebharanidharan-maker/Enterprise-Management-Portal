'use strict';

const { query } = require('../config/db');
const { success } = require('../utils/responseHelper');

/**
 * GET /api/organization/chart
 * ADMIN/MANAGER. Returns the full org tree:
 * top-level departments with managers, and each department's employees.
 */
async function getChart(req, res, next) {
  try {
    // Departments with managers
    const [departments] = await query(
      `SELECT d.id, d.name, d.code, d.status,
              d.manager_id, u.name AS manager_name, u.profile_image AS manager_image,
              u.email AS manager_email
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id AND u.deleted_at IS NULL
       WHERE d.deleted_at IS NULL
       ORDER BY d.name ASC`
    );

    // Employees grouped by department
    const [employees] = await query(
      `SELECT u.id, u.name, u.email, u.profile_image, u.employee_id,
              u.department_id, r.name AS role, u.status
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       WHERE u.deleted_at IS NULL AND u.role_id IN (2, 3)
       ORDER BY u.name ASC`
    );

    // Unassigned users (no department)
    const [unassigned] = await query(
      `SELECT u.id, u.name, u.email, u.profile_image, u.employee_id, r.name AS role
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       WHERE u.deleted_at IS NULL AND u.department_id IS NULL AND u.role_id != 1
       ORDER BY u.name ASC`
    );

    // Assemble tree
    const tree = departments.map(d => ({
      id:            d.id,
      name:          d.name,
      code:          d.code,
      status:        d.status,
      manager:       d.manager_id ? {
        id:            d.manager_id,
        name:          d.manager_name,
        email:         d.manager_email,
        profile_image: d.manager_image,
      } : null,
      employees: employees
        .filter(e => e.department_id === d.id && e.id !== d.manager_id)
        .map(e => ({
          id:            e.id,
          name:          e.name,
          email:         e.email,
          employee_id:   e.employee_id,
          role:          e.role,
          status:        e.status,
          profile_image: e.profile_image,
        })),
    }));

    success(res, {
      message: 'Organization chart retrieved',
      data: { departments: tree, unassigned },
    });
  } catch (err) { next(err); }
}

module.exports = { getChart };
