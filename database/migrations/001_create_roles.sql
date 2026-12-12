-- Migration 001: Create roles table
-- Run order: 1 (no dependencies)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS roles (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name           VARCHAR(50)   NOT NULL,
  description    TEXT          NULL,
  is_system_role TINYINT(1)    NOT NULL DEFAULT 0,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
