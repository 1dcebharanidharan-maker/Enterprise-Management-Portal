-- Migration 002: Create permissions table
-- Run order: 2 (no dependencies)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS permissions (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)  NOT NULL,
  description TEXT          NULL,
  module      VARCHAR(50)   NOT NULL,
  action      VARCHAR(50)   NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permissions_name (name),
  KEY idx_permissions_module (module)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
