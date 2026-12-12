/**
 * Enterprise Management Portal - Node.js Seed Runner
 *
 * This script:
 *   1. Creates the database if it doesn't exist
 *   2. Runs all migration files in order
 *   3. Seeds all tables with correct bcrypt password hashes
 *
 * Usage (from project root):
 *   cd backend && npm install
 *   cd .. && node database/runSeed.js
 *
 * Prerequisites:
 *   - MySQL running and accessible
 *   - backend/.env configured with correct DB credentials
 */

'use strict';

const path   = require('path');
const fs     = require('fs');

function requireFromBackend(pkg) {
  return require(require.resolve(pkg, {
    paths: [__dirname, path.join(__dirname, '../backend')],
  }));
}

requireFromBackend('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const mysql  = requireFromBackend('mysql2/promise');
const bcrypt = requireFromBackend('bcryptjs');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const BCRYPT_ROUNDS  = 12;

// Credentials for the seed connection (without database selected initially)
const connConfig = {
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT, 10) || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1'].includes(process.env.DB_HOST || 'localhost'),
};

async function run() {
  let conn;

  try {
    // -------------------------------------------------------------------------
    // 1. Connect without selecting a database
    // -------------------------------------------------------------------------
    console.log('\n🔌  Connecting to MySQL...');
    conn = await mysql.createConnection(connConfig);
    console.log('✅  Connected');

    // -------------------------------------------------------------------------
    // 2. Create database
    // -------------------------------------------------------------------------
    const dbName = process.env.DB_NAME || 'enterprise_management';
    console.log(`\n📦  Creating database "${dbName}" if not exists...`);
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${dbName}\``);
    console.log('✅  Database ready');

    // -------------------------------------------------------------------------
    // 3. Run migrations in filename order
    // -------------------------------------------------------------------------
    console.log('\n📋  Running migrations...');
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();

    const IGNORABLE_DDL_ERRNOS = new Set([1050, 1060, 1061, 1826]);
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      // Strip USE statements and single-line comments, then run statement-by-statement
      // so re-running seed on an existing schema is idempotent.
      const cleaned = sql
        .replace(/^USE\s+\S+;\s*$/gim, '')
        .replace(/^\s*--.*$/gm, '');
      const statements = cleaned
        .split(/;\s*(?:\r?\n|$)/)
        .map(s => s.trim())
        .filter(Boolean);

      for (const stmt of statements) {
        try {
          await conn.query(stmt);
        } catch (err) {
          if (!IGNORABLE_DDL_ERRNOS.has(err.errno)) throw err;
        }
      }
      console.log(`   ✅  ${file}`);
    }

    // -------------------------------------------------------------------------
    // 4. Seed roles
    // -------------------------------------------------------------------------
    console.log('\n🌱  Seeding roles...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DELETE FROM tasks');
    await conn.query('DELETE FROM leave_requests');
    await conn.query('DELETE FROM attendance_records');
    await conn.query('DELETE FROM activity_logs');
    await conn.query('DELETE FROM notifications');
    await conn.query('DELETE FROM password_resets');
    await conn.query('DELETE FROM email_verifications');
    await conn.query('DELETE FROM refresh_tokens');
    await conn.query('DELETE FROM role_permissions');
    await conn.query('DELETE FROM users');
    await conn.query('DELETE FROM departments');
    await conn.query('DELETE FROM permissions');
    await conn.query('DELETE FROM roles');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // Reset auto-increment
    for (const table of ['roles','permissions','role_permissions','departments','users','notifications','activity_logs','email_verifications','attendance_records','leave_requests','tasks']) {
      await conn.query(`ALTER TABLE \`${table}\` AUTO_INCREMENT = 1`);
    }

    await conn.query(`
      INSERT INTO roles (id, name, description, is_system_role) VALUES
        (1, 'ADMIN',    'Full system access — all modules and operations',                                                    1),
        (2, 'MANAGER',  'Department-level access — view department users, manage department records, view reports',           1),
        (3, 'EMPLOYEE', 'Own profile access — view own profile, update allowed fields, view own notifications',               1)
    `);
    console.log('   ✅  Roles seeded');

    // -------------------------------------------------------------------------
    // 5. Seed permissions
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding permissions...');
    await conn.query(`
      INSERT INTO permissions (id, name, description, module, action) VALUES
        (1,  'users:read',         'View user list and individual profiles',     'users',         'read'),
        (2,  'users:write',        'Create and update user records',             'users',         'write'),
        (3,  'users:delete',       'Soft-delete user accounts',                  'users',         'delete'),
        (4,  'users:restore',      'Restore soft-deleted users',                 'users',         'restore'),
        (5,  'departments:read',   'View department list and details',           'departments',   'read'),
        (6,  'departments:write',  'Create and update department records',       'departments',   'write'),
        (7,  'departments:delete', 'Soft-delete departments',                    'departments',   'delete'),
        (8,  'roles:read',         'View roles and permissions',                 'roles',         'read'),
        (9,  'roles:write',        'Create and update roles',                    'roles',         'write'),
        (10, 'roles:delete',       'Delete non-system roles',                    'roles',         'delete'),
        (11, 'dashboard:read',     'Access dashboard statistics and charts',     'dashboard',     'read'),
        (12, 'reports:read',       'View generated reports',                     'reports',       'read'),
        (13, 'reports:export',     'Export reports to CSV, Excel, PDF',          'reports',       'export'),
        (14, 'activity_logs:read', 'View audit activity logs',                   'activity',      'read'),
        (15, 'notifications:read', 'View own notifications',                     'notifications', 'read'),
        (16, 'notifications:write','Mark notifications as read',                 'notifications', 'write'),
        (17, 'attendance:read',   'View attendance records',                     'attendance',    'read'),
        (18, 'attendance:write',  'Check in/out and edit attendance',           'attendance',    'write'),
        (19, 'leave:read',        'View leave requests',                        'leave',         'read'),
        (20, 'leave:write',       'Create and cancel own leave requests',        'leave',         'write'),
        (21, 'leave:approve',    'Approve or reject leave requests',            'leave',         'approve'),
        (22, 'tasks:read',       'View tasks',                                  'tasks',         'read'),
        (23, 'tasks:write',       'Create and assign tasks',                     'tasks',         'write'),
        (24, 'tasks:delete',      'Delete tasks',                                'tasks',         'delete')
    `);
    console.log('   ✅  Permissions seeded');

    // -------------------------------------------------------------------------
    // 6. Seed role_permissions
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding role_permissions...');
    // ADMIN: all 24
    const adminPerms = Array.from({length: 24}, (_, i) => `(1, ${i + 1})`).join(',');
    await conn.query(`INSERT INTO role_permissions (role_id, permission_id) VALUES ${adminPerms}`);
    // MANAGER: 1,5,6,11,12,13,15,16 + attendance/leave/tasks
    await conn.query(`INSERT INTO role_permissions (role_id, permission_id) VALUES (2,1),(2,5),(2,6),(2,11),(2,12),(2,13),(2,15),(2,16),(2,17),(2,18),(2,19),(2,20),(2,21),(2,22),(2,23)`);
    // EMPLOYEE: 15,16 + attendance/leave/tasks read
    await conn.query(`INSERT INTO role_permissions (role_id, permission_id) VALUES (3,15),(3,16),(3,17),(3,18),(3,19),(3,20),(3,22)`);
    console.log('   ✅  Role permissions seeded');

    // -------------------------------------------------------------------------
    // 7. Seed departments (manager_id NULL initially)
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding departments...');
    await conn.query(`
      INSERT INTO departments (id, name, code, description, manager_id, status) VALUES
        (1, 'Human Resources',        'HR',  'Responsible for talent acquisition, employee relations, and HR policy',   NULL, 'active'),
        (2, 'Information Technology', 'IT',  'Manages technology infrastructure, software development, and IT support', NULL, 'active'),
        (3, 'Finance',                'FIN', 'Handles financial planning, accounting, budgeting, and compliance',       NULL, 'active'),
        (4, 'Operations',             'OPS', 'Oversees day-to-day operational workflows and process optimisation',      NULL, 'active'),
        (5, 'Marketing',              'MKT', 'Drives brand strategy, campaigns, digital marketing, and analytics',      NULL, 'active')
    `);
    console.log('   ✅  Departments seeded');

    // -------------------------------------------------------------------------
    // 8. Seed users with real bcrypt hashes
    // -------------------------------------------------------------------------
    console.log('🌱  Hashing passwords and seeding users...');

    const adminHash    = await bcrypt.hash('Admin@1234',    BCRYPT_ROUNDS);
    const managerHash  = await bcrypt.hash('Manager@1234',  BCRYPT_ROUNDS);
    const employeeHash = await bcrypt.hash('Employee@1234', BCRYPT_ROUNDS);

    const users = [
      [1, 'EMP-00001', 'System Admin',   'admin@enterprise.com',         null,          adminHash,    null, 1, 'active'],
      [2, 'EMP-00002', 'HR Manager',     'hr.manager@enterprise.com',    '+1-555-0102', managerHash,  1,    2, 'active'],
      [3, 'EMP-00003', 'IT Manager',     'it.manager@enterprise.com',    '+1-555-0103', managerHash,  2,    2, 'active'],
      [4, 'EMP-00004', 'Alice Johnson',  'alice@enterprise.com',         '+1-555-0104', employeeHash, 1,    3, 'active'],
      [5, 'EMP-00005', 'Bob Williams',   'bob@enterprise.com',           '+1-555-0105', employeeHash, 2,    3, 'active'],
      [6, 'EMP-00006', 'Carol Davis',    'carol@enterprise.com',         '+1-555-0106', employeeHash, 3,    3, 'active'],
      [7, 'EMP-00007', 'David Martinez', 'david@enterprise.com',         '+1-555-0107', employeeHash, 4,    3, 'inactive'],
      [8, 'EMP-00008', 'Eve Thompson',   'eve@enterprise.com',           '+1-555-0108', employeeHash, 5,    3, 'active'],
    ];

    for (const u of users) {
      await conn.execute(
        `INSERT INTO users (id, employee_id, name, email, phone, password_hash, department_id, role_id, status, email_verified, email_verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
        u
      );
    }
    await conn.query('ALTER TABLE users AUTO_INCREMENT = 9');
    console.log('   ✅  Users seeded with bcrypt hashes (cost=12)');

    // -------------------------------------------------------------------------
    // 9. Assign department managers
    // -------------------------------------------------------------------------
    await conn.execute('UPDATE departments SET manager_id = 2 WHERE id = 1');
    await conn.execute('UPDATE departments SET manager_id = 3 WHERE id = 2');
    console.log('   ✅  Department managers assigned');

    // -------------------------------------------------------------------------
    // 10. Seed notifications
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding notifications...');
    await conn.query(`
      INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
        (1, 'Welcome, System Admin!',  'Your administrator account is ready. You have full access to all portal modules.', 'success', 1),
        (2, 'Welcome to the Portal!',  'Your manager account for Human Resources has been configured.', 'success', 0),
        (3, 'Welcome to the Portal!',  'Your manager account for Information Technology has been configured.', 'success', 0),
        (4, 'Account Created',         'Welcome, Alice! Your employee account has been created.', 'success', 0),
        (5, 'Account Created',         'Welcome, Bob! Your employee account has been created.',   'success', 0),
        (6, 'Account Created',         'Welcome, Carol! Your employee account has been created.', 'success', 0),
        (7, 'Account Created',         'Welcome, David! Your employee account has been created.', 'success', 0),
        (8, 'Account Created',         'Welcome, Eve! Your employee account has been created.',   'success', 0),
        (7, 'Account Status Changed',  'Your account has been set to inactive. Please contact HR for details.', 'warning', 0)
    `);
    console.log('   ✅  Notifications seeded');

    // -------------------------------------------------------------------------
    // 11. Seed activity logs
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding activity logs...');
    await conn.query(`
      INSERT INTO activity_logs (performed_by, affected_user, action, module, description, ip_address, created_at) VALUES
        (1, 2,    'CREATE_USER',         'users',       'Created user HR Manager (EMP-00002)',              '127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
        (1, 3,    'CREATE_USER',         'users',       'Created user IT Manager (EMP-00003)',              '127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
        (1, 4,    'CREATE_USER',         'users',       'Created user Alice Johnson (EMP-00004)',           '127.0.0.1', DATE_SUB(NOW(), INTERVAL 6 DAY)),
        (1, 5,    'CREATE_USER',         'users',       'Created user Bob Williams (EMP-00005)',            '127.0.0.1', DATE_SUB(NOW(), INTERVAL 6 DAY)),
        (1, 6,    'CREATE_USER',         'users',       'Created user Carol Davis (EMP-00006)',             '127.0.0.1', DATE_SUB(NOW(), INTERVAL 5 DAY)),
        (1, 7,    'CREATE_USER',         'users',       'Created user David Martinez (EMP-00007)',          '127.0.0.1', DATE_SUB(NOW(), INTERVAL 5 DAY)),
        (1, 8,    'CREATE_USER',         'users',       'Created user Eve Thompson (EMP-00008)',            '127.0.0.1', DATE_SUB(NOW(), INTERVAL 4 DAY)),
        (1, NULL, 'CREATE_DEPARTMENT',   'departments', 'Created department: Human Resources (HR)',         '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
        (1, NULL, 'CREATE_DEPARTMENT',   'departments', 'Created department: Information Technology (IT)', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
        (1, NULL, 'CREATE_DEPARTMENT',   'departments', 'Created department: Finance (FIN)',               '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
        (1, NULL, 'CREATE_DEPARTMENT',   'departments', 'Created department: Operations (OPS)',            '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
        (1, NULL, 'CREATE_DEPARTMENT',   'departments', 'Created department: Marketing (MKT)',             '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
        (1, 2,    'UPDATE_DEPARTMENT',   'departments', 'Assigned HR Manager as manager of Human Resources','127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
        (1, 3,    'UPDATE_DEPARTMENT',   'departments', 'Assigned IT Manager as manager of IT',            '127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
        (1, 7,    'CHANGE_USER_STATUS',  'users',       'Changed David Martinez status from active to inactive','127.0.0.1', DATE_SUB(NOW(), INTERVAL 3 DAY))
    `);
    console.log('   ✅  Activity logs seeded');

    // -------------------------------------------------------------------------
    // 12. Seed attendance records (last 5 workdays for each employee)
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding attendance records...');
    await conn.query(`
      INSERT INTO attendance_records (user_id, work_date, check_in, check_out, check_in_ip, status)
      SELECT u.id,
             DATE_SUB(CURDATE(), INTERVAL n.n DAY),
             TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL n.n DAY), MAKETIME(9, 0 + (u.id % 3) * 7, 0)),
             TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL n.n DAY), MAKETIME(17, 30, 0)),
             '127.0.0.1',
             CASE WHEN (u.id + n.n) % 7 = 0 THEN 'late' ELSE 'present' END
      FROM users u
      CROSS JOIN (SELECT 1 AS n UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) n
      WHERE u.deleted_at IS NULL AND u.role_id = 3
    `);
    console.log('   ✅  Attendance records seeded');

    // -------------------------------------------------------------------------
    // 13. Seed a leave request
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding leave requests...');
    await conn.query(`
      INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, days, reason, status, reviewed_by, reviewed_at)
      VALUES (4, 'annual', DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 5, 'Family vacation planned in advance.', 'pending', NULL, NULL),
             (5, 'sick',   DATE_SUB(CURDATE(), INTERVAL 7 DAY),  DATE_SUB(CURDATE(), INTERVAL 6 DAY),  2, 'Flu recovery.', 'approved', 3, NOW())
    `);
    console.log('   ✅  Leave requests seeded');

    // -------------------------------------------------------------------------
    // 14. Seed tasks
    // -------------------------------------------------------------------------
    console.log('🌱  Seeding tasks...');
    await conn.query(`
      INSERT INTO tasks (title, description, assigned_to, assigned_by, priority, status, due_date, completed_at)
      VALUES
        ('Prepare monthly HR report', 'Compile hiring and retention stats for the month.', 4, 2, 'high',   'in_progress', DATE_ADD(CURDATE(), INTERVAL 5 DAY),  NULL),
        ('Onboard new IT technician', 'Set up accounts, laptop, and orientation schedule.', 5, 3, 'medium', 'todo',         DATE_ADD(CURDATE(), INTERVAL 7 DAY),  NULL),
        ('Update security policy',    'Review and refresh the password and 2FA policy doc.', 6, 3, 'urgent', 'review',       DATE_ADD(CURDATE(), INTERVAL 2 DAY),  NULL),
        ('Archive Q3 invoices',       'Move scanned invoices into the archive system.',      6, 2, 'low',    'done',          DATE_SUB(CURDATE(), INTERVAL 3 DAY),  DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
        ('Plan team building event',  'Shortlist venues and draft the budget.',             4, 2, 'medium', 'todo',         DATE_ADD(CURDATE(), INTERVAL 14 DAY), NULL)
    `);
    console.log('   ✅  Tasks seeded');

    // -------------------------------------------------------------------------
    // Done
    // -------------------------------------------------------------------------
    console.log('\n🎉  Seed complete!\n');
    console.log('Default credentials:');
    console.log('  Admin:    admin@enterprise.com       / Admin@1234');
    console.log('  Manager:  hr.manager@enterprise.com  / Manager@1234');
    console.log('  Manager:  it.manager@enterprise.com  / Manager@1234');
    console.log('  Employee: alice@enterprise.com        / Employee@1234\n');

  } catch (err) {
    console.error('\n❌  Seed failed:', err.message);
    if (err.sql) console.error('SQL:', err.sql);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

run();
