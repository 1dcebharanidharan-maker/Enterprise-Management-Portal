-- Migration 014: Add task management
-- Run order: 14 (depends on users)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS tasks (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT         NULL,
  assigned_to   INT UNSIGNED NOT NULL COMMENT 'Employee responsible',
  assigned_by   INT UNSIGNED NOT NULL COMMENT 'Creator (admin/manager)',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Work tasks with assignment and status workflow';

-- Task permissions
INSERT IGNORE INTO permissions (name, description, module, action) VALUES
  ('tasks:read',    'View tasks',                          'tasks', 'read'),
  ('tasks:write',   'Create and assign tasks',             'tasks', 'write'),
  ('tasks:delete',  'Delete tasks',                        'tasks', 'delete');

-- ADMIN: all three (only if roles are already seeded)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.module = 'tasks'
  WHERE r.name = 'ADMIN';

-- MANAGER: read + write (assign within own department)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.name IN ('tasks:read','tasks:write')
  WHERE r.name = 'MANAGER';

-- EMPLOYEE: read only (sees own tasks, updates status)
INSERT IGNORE INTO role_permissions (role_id, permission_id)
  SELECT r.id, p.id FROM roles r
  INNER JOIN permissions p ON p.name = 'tasks:read'
  WHERE r.name = 'EMPLOYEE';
