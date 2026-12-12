-- Migration 005: Create users table
-- Run order: 5 (depends on departments, roles)

USE enterprise_management;

CREATE TABLE IF NOT EXISTS users (
  id             INT UNSIGNED                            NOT NULL AUTO_INCREMENT,
  employee_id    VARCHAR(20)                             NOT NULL,
  name           VARCHAR(150)                            NOT NULL,
  email          VARCHAR(255)                            NOT NULL,
  phone          VARCHAR(20)                             NULL,
  password_hash  VARCHAR(255)                            NOT NULL,
  department_id  INT UNSIGNED                            NULL,
  role_id        INT UNSIGNED                            NOT NULL,
  profile_image  VARCHAR(500)                            NULL,
  status         ENUM('active','inactive','suspended')   NOT NULL DEFAULT 'active',
  created_at     DATETIME                                NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME                                NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME                                NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_employee_id (employee_id),
  KEY idx_users_department_id (department_id),
  KEY idx_users_role_id (role_id),
  KEY idx_users_status (status),
  KEY idx_users_deleted_at (deleted_at),
  KEY idx_users_created_at (created_at),
  CONSTRAINT fk_users_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
