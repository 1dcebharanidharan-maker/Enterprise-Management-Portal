-- Migration 004: Create departments table (without manager_id FK — added in 006)
-- Run order: 4 (no FK dependencies yet)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS departments (
  id          INT UNSIGNED              NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)              NOT NULL,
  code        VARCHAR(20)               NOT NULL,
  description TEXT                      NULL,
  manager_id  INT UNSIGNED              NULL,
  status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at  DATETIME                  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME                  NOT NULL DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP,
  deleted_at  DATETIME                  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code),
  KEY idx_departments_manager_id (manager_id),
  KEY idx_departments_status (status),
  KEY idx_departments_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
