-- =============================================================================
-- Enterprise Management Portal - Complete Database Schema
-- Database: enterprise_management
-- Engine: MySQL 8.0 InnoDB
-- Charset: utf8mb4 / utf8mb4_unicode_ci
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- -----------------------------------------------------------------------------
-- Create and select database
-- -----------------------------------------------------------------------------
CREATE DATABASE IF NOT EXISTS enterprise_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE enterprise_management;

-- -----------------------------------------------------------------------------
-- Drop existing tables (reverse dependency order)
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS password_resets;
DROP TABLE IF EXISTS email_verifications;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS attendance_records;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS roles;

-- =============================================================================
-- TABLE: roles
-- =============================================================================
CREATE TABLE roles (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name           VARCHAR(50)   NOT NULL,
  description    TEXT          NULL,
  is_system_role TINYINT(1)    NOT NULL DEFAULT 0
                               COMMENT '1 = built-in role, cannot be deleted',
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='User roles for RBAC';

-- =============================================================================
-- TABLE: permissions
-- =============================================================================
CREATE TABLE permissions (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)  NOT NULL COMMENT 'Format: module:action e.g. users:read',
  description TEXT          NULL,
  module      VARCHAR(50)   NOT NULL,
  action      VARCHAR(50)   NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permissions_name (name),
  KEY idx_permissions_module (module)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Discrete permission flags assigned to roles';

-- =============================================================================
-- TABLE: role_permissions (join table)
-- =============================================================================
CREATE TABLE role_permissions (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id       INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_role_permission (role_id, permission_id),
  KEY idx_rp_role_id (role_id),
  KEY idx_rp_permission_id (permission_id),
  CONSTRAINT fk_rp_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permission
    FOREIGN KEY (permission_id) REFERENCES permissions (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Many-to-many mapping between roles and permissions';

-- =============================================================================
-- TABLE: departments
-- (manager_id FK to users is added after users table via ALTER TABLE)
-- =============================================================================
CREATE TABLE departments (
  id          INT UNSIGNED              NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)              NOT NULL,
  code        VARCHAR(20)               NOT NULL COMMENT 'Short uppercase code e.g. HR, IT',
  description TEXT                      NULL,
  manager_id  INT UNSIGNED              NULL     COMMENT 'FK added after users table',
  status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at  DATETIME                  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME                  NOT NULL DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP,
  deleted_at  DATETIME                  NULL     COMMENT 'Soft delete timestamp',
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code),
  KEY idx_departments_manager_id (manager_id),
  KEY idx_departments_status (status),
  KEY idx_departments_deleted_at (deleted_at)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Organisational departments';

-- =============================================================================
-- TABLE: users
-- =============================================================================
CREATE TABLE users (
  id             INT UNSIGNED                            NOT NULL AUTO_INCREMENT,
  employee_id    VARCHAR(20)                             NOT NULL
                 COMMENT 'Auto-generated: EMP-00001',
  name           VARCHAR(150)                            NOT NULL,
  email          VARCHAR(255)                            NOT NULL,
  phone          VARCHAR(20)                             NULL,
  password_hash  VARCHAR(255)                            NOT NULL COMMENT 'bcrypt hash',
  department_id  INT UNSIGNED                            NULL,
  role_id        INT UNSIGNED                            NOT NULL,
  profile_image  VARCHAR(500)                            NULL COMMENT 'Relative upload path',
  email_verified TINYINT(1)                              NOT NULL DEFAULT 0
                 COMMENT '1 = email address confirmed',
  email_verified_at DATETIME                             NULL,
  two_factor_enabled  TINYINT(1)                         NOT NULL DEFAULT 0
                 COMMENT '1 = TOTP 2FA active on login',
  two_factor_secret   VARCHAR(255)                       NULL
                 COMMENT 'Base32 TOTP secret',
  two_factor_pending  TINYINT(1)                         NOT NULL DEFAULT 0
                 COMMENT '1 = secret generated, awaiting first verification',
  status         ENUM('active','inactive','suspended')   NOT NULL DEFAULT 'active',
  created_at     DATETIME                                NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME                                NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME                                NULL COMMENT 'Soft delete timestamp',
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_employee_id (employee_id),
  KEY idx_users_department_id (department_id),
  KEY idx_users_role_id (role_id),
  KEY idx_users_status (status),
  KEY idx_users_deleted_at (deleted_at),
  KEY idx_users_created_at (created_at),
  KEY idx_users_two_factor (two_factor_enabled),
  CONSTRAINT fk_users_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Application users (employees, managers, admins)';

-- =============================================================================
-- ALTER departments: add FK manager_id → users.id
-- (done after users table exists to resolve circular dependency)
-- =============================================================================
ALTER TABLE departments
  ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================================================
-- TABLE: refresh_tokens
-- =============================================================================
CREATE TABLE refresh_tokens (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(500) NOT NULL COMMENT 'SHA-256 hash of the actual token',
  expires_at DATETIME     NOT NULL,
  is_revoked TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_token (token(255)),
  KEY idx_refresh_user_id (user_id),
  KEY idx_refresh_expires (expires_at),
  KEY idx_refresh_revoked (is_revoked),
  CONSTRAINT fk_refresh_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Server-side refresh token store for JWT rotation';

-- =============================================================================
-- TABLE: password_resets
-- =============================================================================
CREATE TABLE password_resets (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(255) NOT NULL COMMENT 'SHA-256 hash of the emailed token',
  expires_at DATETIME     NOT NULL COMMENT '1-hour TTL from creation',
  used_at    DATETIME     NULL     COMMENT 'Set when token is consumed',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token (token),
  KEY idx_reset_user_id (user_id),
  KEY idx_reset_expires (expires_at),
  CONSTRAINT fk_reset_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Password reset token store';

-- =============================================================================
-- TABLE: email_verifications
-- =============================================================================
CREATE TABLE email_verifications (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(255) NOT NULL COMMENT 'SHA-256 hash of the emailed token',
  expires_at DATETIME     NOT NULL COMMENT '24-hour TTL',
  used_at    DATETIME     NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_verification_token (token),
  KEY idx_verification_user_id (user_id),
  CONSTRAINT fk_verification_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Email verification token store';

-- =============================================================================
-- TABLE: notifications
-- =============================================================================
CREATE TABLE notifications (
  id         INT UNSIGNED                             NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED                             NOT NULL,
  title      VARCHAR(255)                             NOT NULL,
  message    TEXT                                     NOT NULL,
  type       ENUM('info','success','warning','error') NOT NULL DEFAULT 'info',
  is_read    TINYINT(1)                               NOT NULL DEFAULT 0,
  created_at DATETIME                                 NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user_id (user_id),
  KEY idx_notif_is_read (is_read),
  KEY idx_notif_created_at (created_at),
  CONSTRAINT fk_notif_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='In-app notifications per user';

-- =============================================================================
-- TABLE: activity_logs
-- =============================================================================
CREATE TABLE activity_logs (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  performed_by  INT UNSIGNED NOT NULL  COMMENT 'User who performed the action',
  affected_user INT UNSIGNED NULL      COMMENT 'User the action was performed on',
  action        VARCHAR(100) NOT NULL  COMMENT 'e.g. CREATE_USER, DELETE_DEPARTMENT',
  module        VARCHAR(50)  NOT NULL  COMMENT 'e.g. users, departments, roles',
  description   TEXT         NOT NULL  COMMENT 'Human-readable log entry',
  ip_address    VARCHAR(45)  NULL      COMMENT 'IPv4 or IPv6',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_performed_by (performed_by),
  KEY idx_activity_affected_user (affected_user),
  KEY idx_activity_module (module),
  KEY idx_activity_action (action),
  KEY idx_activity_created_at (created_at),
  CONSTRAINT fk_activity_performer
    FOREIGN KEY (performed_by) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_activity_affected
    FOREIGN KEY (affected_user) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Audit trail of all administrative actions';

-- =============================================================================
-- TABLE: attendance_records
-- =============================================================================
CREATE TABLE attendance_records (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  work_date   DATE         NOT NULL,
  check_in    DATETIME     NULL,
  check_out   DATETIME     NULL,
  check_in_ip VARCHAR(45)  NULL,
  check_out_ip VARCHAR(45) NULL,
  status      ENUM('present','late','half_day','absent','leave','holiday')
              NOT NULL DEFAULT 'present',
  notes       TEXT         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
              ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_user_date (user_id, work_date),
  KEY idx_attendance_user_id (user_id),
  KEY idx_attendance_date (work_date),
  KEY idx_attendance_status (status),
  CONSTRAINT fk_attendance_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Daily check-in/check-out records';

-- =============================================================================
-- TABLE: leave_requests
-- =============================================================================
CREATE TABLE leave_requests (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  leave_type  ENUM('annual','sick','casual','unpaid','maternity','paternity','other')
              NOT NULL DEFAULT 'annual',
  start_date  DATE         NOT NULL,
  end_date    DATE         NOT NULL,
  days        DECIMAL(4,1) NOT NULL,
  reason      TEXT         NOT NULL,
  status      ENUM('pending','approved','rejected','cancelled')
              NOT NULL DEFAULT 'pending',
  reviewed_by INT UNSIGNED NULL,
  review_note TEXT         NULL,
  reviewed_at DATETIME     NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
              ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_leave_user_id (user_id),
  KEY idx_leave_status (status),
  KEY idx_leave_dates (start_date, end_date),
  KEY idx_leave_reviewed_by (reviewed_by),
  CONSTRAINT fk_leave_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_leave_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_leave_range CHECK (end_date >= start_date)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Leave requests with approval workflow';

-- =============================================================================
-- TABLE: tasks
-- =============================================================================
CREATE TABLE tasks (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT         NULL,
  assigned_to   INT UNSIGNED NOT NULL,
  assigned_by   INT UNSIGNED NOT NULL,
  priority      ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  status        ENUM('todo','in_progress','review','done','cancelled')
                NOT NULL DEFAULT 'todo',
  due_date      DATE         NULL,
  completed_at  DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_assigned_to (assigned_to),
  KEY idx_tasks_assigned_by (assigned_by),
  KEY idx_tasks_status (status),
  KEY idx_tasks_priority (priority),
  KEY idx_tasks_due_date (due_date),
  CONSTRAINT fk_tasks_assignee
    FOREIGN KEY (assigned_to) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_assigner
    FOREIGN KEY (assigned_by) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Work tasks with assignment and status workflow';

-- Additional module permissions (also in migrations 013/014)
INSERT INTO permissions (name, description, module, action) VALUES
  ('attendance:read',   'View attendance records',                 'attendance', 'read'),
  ('attendance:write',  'Check in/out and edit attendance',        'attendance', 'write'),
  ('leave:read',        'View leave requests',                     'leave',      'read'),
  ('leave:write',       'Create and cancel own leave requests',    'leave',      'write'),
  ('leave:approve',    'Approve or reject leave requests',        'leave',      'approve'),
  ('tasks:read',        'View tasks',                              'tasks',      'read'),
  ('tasks:write',       'Create and assign tasks',                 'tasks',      'write'),
  ('tasks:delete',      'Delete tasks',                            'tasks',      'delete');

-- ADMIN: all new permissions
INSERT INTO role_permissions (role_id, permission_id)
  SELECT 1, id FROM permissions WHERE module IN ('attendance','leave','tasks');
-- MANAGER
INSERT INTO role_permissions (role_id, permission_id)
  SELECT 2, id FROM permissions WHERE name IN
    ('attendance:read','attendance:write','leave:read','leave:write','leave:approve','tasks:read','tasks:write');
-- EMPLOYEE
INSERT INTO role_permissions (role_id, permission_id)
  SELECT 3, id FROM permissions WHERE name IN
    ('attendance:read','attendance:write','leave:read','leave:write','tasks:read');

SET FOREIGN_KEY_CHECKS = 1;

-- Schema creation complete.
-- Run seed.sql next to populate initial data.
