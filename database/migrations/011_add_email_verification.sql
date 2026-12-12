-- Migration 011: Add email verification support
-- Run order: 11 (depends on users table from migration 005)

USE enterprise_management;

-- Add email_verified flag to users
ALTER TABLE users
  ADD COLUMN email_verified    TINYINT(1) NOT NULL DEFAULT 0
              COMMENT '1 = email address confirmed'
              AFTER profile_image,
  ADD COLUMN email_verified_at DATETIME  NULL
              COMMENT 'Timestamp when email was verified'
              AFTER email_verified;

-- Mark all existing (seeded) users as already verified
-- so the feature doesn't break existing accounts
UPDATE users SET email_verified = 1, email_verified_at = created_at;

-- Create email_verifications table
CREATE TABLE IF NOT EXISTS email_verifications (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
