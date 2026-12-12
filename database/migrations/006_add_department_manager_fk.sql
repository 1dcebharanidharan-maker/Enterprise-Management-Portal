-- Migration 006: Add FK departments.manager_id → users.id
-- Run order: 6 (depends on both departments and users)
-- Resolves the circular dependency between departments and users.

USE enterprise_management;

ALTER TABLE departments
  ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE;
