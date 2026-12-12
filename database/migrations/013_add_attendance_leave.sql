-- Migration 013: Add attendance tracking and leave management
-- Run order: 13 (depends on users table)

USE enterprise_management;

-- ── Daily attendance records ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance_records (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  work_date   DATE         NOT NULL COMMENT 'The workday being recorded',
  check_in    DATETIME     NULL     COMMENT 'Timestamp of check-in',
  check_out   DATETIME     NULL     COMMENT 'Timestamp of check-out',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Daily check-in/check-out records';

-- ── Leave requests ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leave_requests (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL COMMENT 'Requesting employee',
  leave_type  ENUM('annual','sick','casual','unpaid','maternity','paternity','other')
              NOT NULL DEFAULT 'annual',
  start_date  DATE         NOT NULL,
  end_date    DATE         NOT NULL,
  days        DECIMAL(4,1) NOT NULL COMMENT 'Total working days requested',
  reason      TEXT         NOT NULL,
  status      ENUM('pending','approved','rejected','cancelled')
              NOT NULL DEFAULT 'pending',
  reviewed_by INT UNSIGNED NULL COMMENT 'Manager/admin who actioned it',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Leave requests with approval workflow';

-- ── New permissions for the modules ────────────────────────────────────────
INSERT IGNORE INTO permissions (name, description, module, action) VALUES
  ('attendance:read',    'View attendance records',            'attendance', 'read'),
  ('attendance:write',   'Check in, check out, and edit attendance', 'attendance', 'write'),
  ('leave:read',         'View leave requests',                'leave',      'read'),
  ('leave:write',        'Create and cancel own leave requests', 'leave',    'write'),
  ('leave:approve',      'Approve or reject leave requests',   'leave',      'approve');

-- ADMIN gets all new permissions (only if roles are already seeded)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.module IN ('attendance','leave')
  WHERE r.name = 'ADMIN';

-- MANAGER: read attendance, approve leave
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.name IN
    ('attendance:read','attendance:write','leave:read','leave:write','leave:approve')
  WHERE r.name = 'MANAGER';

-- EMPLOYEE: own attendance + leave requests
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.name IN
    ('attendance:read','attendance:write','leave:read','leave:write')
  WHERE r.name = 'EMPLOYEE';
