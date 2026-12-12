-- Migration 012: Add two-factor authentication (TOTP) support
-- Run order: 12 (depends on users table from migration 005)

USE enterprise_management;

ALTER TABLE users
  ADD COLUMN two_factor_enabled  TINYINT(1)   NOT NULL DEFAULT 0
              COMMENT '1 = TOTP 2FA active on login'
              AFTER email_verified_at,
  ADD COLUMN two_factor_secret   VARCHAR(255) NULL
              COMMENT 'Base32 TOTP secret (encrypted at application layer)'
              AFTER two_factor_enabled,
  ADD COLUMN two_factor_pending  TINYINT(1)   NOT NULL DEFAULT 0
              COMMENT '1 = secret generated, awaiting first verification'
              AFTER two_factor_secret;

-- Add index for quickly finding enabled-2FA users
CREATE INDEX idx_users_two_factor ON users (two_factor_enabled);
