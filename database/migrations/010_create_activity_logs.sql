-- Migration 010: Create activity_logs table
-- Run order: 10 (depends on users)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS activity_logs (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  performed_by  INT UNSIGNED NOT NULL,
  affected_user INT UNSIGNED NULL,
  action        VARCHAR(100) NOT NULL,
  module        VARCHAR(50)  NOT NULL,
  description   TEXT         NOT NULL,
  ip_address    VARCHAR(45)  NULL,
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
