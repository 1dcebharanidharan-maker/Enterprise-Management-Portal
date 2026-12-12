-- =============================================================================
-- Enterprise Management Portal - Seed Data
-- Run AFTER schema.sql on the enterprise_management database
-- =============================================================================

USE enterprise_management;

SET FOREIGN_KEY_CHECKS = 0;

-- =============================================================================
-- ROLES
-- =============================================================================
INSERT INTO roles (id, name, description, is_system_role) VALUES
  (1, 'ADMIN',    'Full system access — all modules and operations', 1),
  (2, 'MANAGER',  'Department-level access — view department users, manage department records, view reports', 1),
  (3, 'EMPLOYEE', 'Own profile access — view own profile, update allowed fields, view own notifications', 1);

-- =============================================================================
-- PERMISSIONS
-- =============================================================================
INSERT INTO permissions (id, name, description, module, action) VALUES
  -- Users module
  (1,  'users:read',          'View user list and individual profiles',       'users',       'read'),
  (2,  'users:write',         'Create and update user records',               'users',       'write'),
  (3,  'users:delete',        'Soft-delete user accounts',                    'users',       'delete'),
  (4,  'users:restore',       'Restore soft-deleted users',                   'users',       'restore'),
  -- Departments module
  (5,  'departments:read',    'View department list and details',              'departments', 'read'),
  (6,  'departments:write',   'Create and update department records',          'departments', 'write'),
  (7,  'departments:delete',  'Soft-delete departments',                       'departments', 'delete'),
  -- Roles module
  (8,  'roles:read',          'View roles and permissions',                    'roles',       'read'),
  (9,  'roles:write',         'Create and update roles and permission sets',   'roles',       'write'),
  (10, 'roles:delete',        'Delete non-system roles',                       'roles',       'delete'),
  -- Dashboard module
  (11, 'dashboard:read',      'Access dashboard statistics and charts',        'dashboard',   'read'),
  -- Reports module
  (12, 'reports:read',        'View generated reports',                        'reports',     'read'),
  (13, 'reports:export',      'Export reports to CSV, Excel, PDF',             'reports',     'export'),
  -- Activity logs
  (14, 'activity_logs:read',  'View audit activity logs',                      'activity',    'read'),
  -- Notifications
  (15, 'notifications:read',  'View own notifications',                        'notifications', 'read'),
  (16, 'notifications:write', 'Mark notifications as read',                    'notifications', 'write');

-- =============================================================================
-- ROLE PERMISSIONS
-- ADMIN = all permissions (1-16)
-- MANAGER = users:read, departments:read+write, dashboard:read, reports:read+export, notifications:read+write
-- EMPLOYEE = notifications:read+write only
-- =============================================================================

-- ADMIN: all 16 permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
  (1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(1,7),(1,8),(1,9),(1,10),
  (1,11),(1,12),(1,13),(1,14),(1,15),(1,16);

-- MANAGER: 8 permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
  (2,1),   -- users:read
  (2,5),   -- departments:read
  (2,6),   -- departments:write
  (2,11),  -- dashboard:read
  (2,12),  -- reports:read
  (2,13),  -- reports:export
  (2,15),  -- notifications:read
  (2,16);  -- notifications:write

-- EMPLOYEE: 2 permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
  (3,15),  -- notifications:read
  (3,16);  -- notifications:write

-- =============================================================================
-- DEPARTMENTS (manager_id set after users are inserted)
-- =============================================================================
INSERT INTO departments (id, name, code, description, manager_id, status) VALUES
  (1, 'Human Resources',        'HR',  'Responsible for talent acquisition, employee relations, and HR policy',   NULL, 'active'),
  (2, 'Information Technology', 'IT',  'Manages technology infrastructure, software development, and IT support', NULL, 'active'),
  (3, 'Finance',                'FIN', 'Handles financial planning, accounting, budgeting, and compliance',       NULL, 'active'),
  (4, 'Operations',             'OPS', 'Oversees day-to-day operational workflows and process optimisation',      NULL, 'active'),
  (5, 'Marketing',              'MKT', 'Drives brand strategy, campaigns, digital marketing, and analytics',      NULL, 'active');

-- =============================================================================
-- USERS
-- Passwords are bcrypt hashes (cost factor 12):
--   Admin@1234    → stored hash below
--   Manager@1234  → stored hash below
--   Employee@1234 → stored hash below
--
-- NOTE: The hashes below are PLACEHOLDER comments.
-- The actual bcrypt hashes are generated by the seed runner script (npm run seed).
-- See database/runSeed.js which calls bcrypt.hash() and executes the INSERT.
-- For direct SQL import, replace the hash strings with real bcrypt output.
-- You can generate them with: node -e "const b=require('bcryptjs');b.hash('Admin@1234',12).then(console.log)"
-- =============================================================================

-- For direct SQL execution, use these pre-generated bcrypt hashes (cost 12):
-- Admin@1234    : $2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewEBIJN5aFpKvMPy  (example - regenerate!)
-- Manager@1234  : $2a$12$TvXUE7EFPLeBHFpZ1tBJkO8dD3f2b7QJHxlDz1sUEW/W3XUn8nxFy  (example - regenerate!)
-- Employee@1234 : $2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa  (example - regenerate!)

INSERT INTO users
  (id, employee_id, name, email, phone, password_hash, department_id, role_id, status)
VALUES
  (1, 'EMP-00001', 'System Admin',   'admin@enterprise.com',       NULL,            '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewEBIJN5aFpKvMPy', NULL, 1, 'active'),
  (2, 'EMP-00002', 'HR Manager',     'hr.manager@enterprise.com',  '+1-555-0102',   '$2a$12$TvXUE7EFPLeBHFpZ1tBJkO8dD3f2b7QJHxlDz1sUEW/W3XUn8nxFy', 1,    2, 'active'),
  (3, 'EMP-00003', 'IT Manager',     'it.manager@enterprise.com',  '+1-555-0103',   '$2a$12$TvXUE7EFPLeBHFpZ1tBJkO8dD3f2b7QJHxlDz1sUEW/W3XUn8nxFy', 2,    2, 'active'),
  (4, 'EMP-00004', 'Alice Johnson',  'alice@enterprise.com',       '+1-555-0104',   '$2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa', 1,    3, 'active'),
  (5, 'EMP-00005', 'Bob Williams',   'bob@enterprise.com',         '+1-555-0105',   '$2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa', 2,    3, 'active'),
  (6, 'EMP-00006', 'Carol Davis',    'carol@enterprise.com',       '+1-555-0106',   '$2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa', 3,    3, 'active'),
  (7, 'EMP-00007', 'David Martinez', 'david@enterprise.com',       '+1-555-0107',   '$2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa', 4,    3, 'inactive'),
  (8, 'EMP-00008', 'Eve Thompson',   'eve@enterprise.com',         '+1-555-0108',   '$2a$12$k4Z2sRvQHYH5bGq/kH6C7OxYOcX9pJhKjd7c9T8oN1VFZEnsMPKMa', 5,    3, 'active');

-- Update AUTO_INCREMENT counter to continue after seed data
ALTER TABLE users AUTO_INCREMENT = 9;

-- =============================================================================
-- Assign department managers
-- =============================================================================
UPDATE departments SET manager_id = 2 WHERE id = 1;  -- HR managed by HR Manager
UPDATE departments SET manager_id = 3 WHERE id = 2;  -- IT managed by IT Manager

-- =============================================================================
-- NOTIFICATIONS (welcome messages for seeded users)
-- =============================================================================
INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
  (1, 'Welcome, System Admin!',   'Your administrator account is ready. You have full access to all portal modules.',       'success', 1),
  (2, 'Welcome to the Portal!',   'Your manager account for Human Resources has been configured. You can now manage your department.', 'success', 0),
  (3, 'Welcome to the Portal!',   'Your manager account for Information Technology has been configured. You can now manage your department.', 'success', 0),
  (4, 'Account Created',          'Welcome, Alice! Your employee account has been created. You can view your profile and notifications.', 'success', 0),
  (5, 'Account Created',          'Welcome, Bob! Your employee account has been created. You can view your profile and notifications.',   'success', 0),
  (6, 'Account Created',          'Welcome, Carol! Your employee account has been created.',  'success', 0),
  (7, 'Account Created',          'Welcome, David! Your employee account has been created.',  'success', 0),
  (8, 'Account Created',          'Welcome, Eve! Your employee account has been created.',    'success', 0),
  (7, 'Account Status Changed',   'Your account has been set to inactive. Please contact HR for more information.', 'warning', 0);

-- =============================================================================
-- ACTIVITY LOGS (sample audit entries)
-- =============================================================================
INSERT INTO activity_logs (performed_by, affected_user, action, module, description, ip_address, created_at) VALUES
  (1, 2, 'CREATE_USER',         'users',       'Created user HR Manager (EMP-00002)',           '127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 3, 'CREATE_USER',         'users',       'Created user IT Manager (EMP-00003)',           '127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 4, 'CREATE_USER',         'users',       'Created user Alice Johnson (EMP-00004)',         '127.0.0.1', DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (1, 5, 'CREATE_USER',         'users',       'Created user Bob Williams (EMP-00005)',          '127.0.0.1', DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (1, 6, 'CREATE_USER',         'users',       'Created user Carol Davis (EMP-00006)',           '127.0.0.1', DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (1, 7, 'CREATE_USER',         'users',       'Created user David Martinez (EMP-00007)',        '127.0.0.1', DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (1, 8, 'CREATE_USER',         'users',       'Created user Eve Thompson (EMP-00008)',          '127.0.0.1', DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (1, NULL, 'CREATE_DEPARTMENT','departments', 'Created department: Human Resources (HR)',       '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (1, NULL, 'CREATE_DEPARTMENT','departments', 'Created department: Information Technology (IT)','127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (1, NULL, 'CREATE_DEPARTMENT','departments', 'Created department: Finance (FIN)',              '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (1, NULL, 'CREATE_DEPARTMENT','departments', 'Created department: Operations (OPS)',           '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (1, NULL, 'CREATE_DEPARTMENT','departments', 'Created department: Marketing (MKT)',            '127.0.0.1', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (1, 2,    'UPDATE_DEPARTMENT','departments', 'Assigned HR Manager as manager of Human Resources','127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 3,    'UPDATE_DEPARTMENT','departments', 'Assigned IT Manager as manager of Information Technology','127.0.0.1', DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 7,    'CHANGE_USER_STATUS','users',      'Changed David Martinez status from active to inactive','127.0.0.1', DATE_SUB(NOW(), INTERVAL 3 DAY));

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- Seed complete.
-- Default credentials:
--   Admin:    admin@enterprise.com    / Admin@1234
--   Manager:  hr.manager@enterprise.com / Manager@1234
--   Manager:  it.manager@enterprise.com / Manager@1234
--   Employee: alice@enterprise.com    / Employee@1234
-- IMPORTANT: Run the Node.js seed runner (npm run seed) for correct bcrypt hashes.
-- =============================================================================
