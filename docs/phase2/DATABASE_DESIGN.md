# Enterprise Management Portal – Database Design Document

**Version:** 1.0  
**Database:** `enterprise_management`  
**Engine:** MySQL 8.0 InnoDB  
**Character Set:** utf8mb4  
**Collation:** utf8mb4_unicode_ci

---

## 1. Design Principles

1. **Soft deletes everywhere** — `deleted_at DATETIME NULL` on users and departments. All standard queries append `WHERE deleted_at IS NULL`.
2. **Timestamps on every table** — `created_at` defaults to `NOW()`, `updated_at` auto-updates via `ON UPDATE CURRENT_TIMESTAMP`.
3. **Parameterized queries only** — No string concatenation into SQL. mysql2 `?` placeholders exclusively.
4. **Connection pooling** — Pool size 10, `waitForConnections: true`, `queueLimit: 0`.
5. **Transactions** — Any operation spanning multiple tables (create user + log + notification) runs inside `BEGIN / COMMIT / ROLLBACK`.
6. **Indexes on FK columns and common WHERE columns** — prevents full-table scans on joins and filters.
7. **Unsigned integers for PKs and FKs** — no negative IDs; slightly larger range.

---

## 2. Complete Table Definitions

### Table: `roles`
```sql
CREATE TABLE roles (
  id             INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  name           VARCHAR(50)     NOT NULL,
  description    TEXT            NULL,
  is_system_role TINYINT(1)      NOT NULL DEFAULT 0,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Seed rows (is_system_role = 1 — cannot be deleted via API):**
| id | name     | description               |
|----|----------|---------------------------|
| 1  | ADMIN    | Full system access        |
| 2  | MANAGER  | Department-level access   |
| 3  | EMPLOYEE | Own profile access only   |

---

### Table: `permissions`
```sql
CREATE TABLE permissions (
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
```

**Permission catalogue:**

| id | name                    | module      | action  |
|----|-------------------------|-------------|---------|
| 1  | users:read              | users       | read    |
| 2  | users:write             | users       | write   |
| 3  | users:delete            | users       | delete  |
| 4  | users:restore           | users       | restore |
| 5  | departments:read        | departments | read    |
| 6  | departments:write       | departments | write   |
| 7  | departments:delete      | departments | delete  |
| 8  | roles:read              | roles       | read    |
| 9  | roles:write             | roles       | write   |
| 10 | roles:delete            | roles       | delete  |
| 11 | dashboard:read          | dashboard   | read    |
| 12 | reports:read            | reports     | read    |
| 13 | reports:export          | reports     | export  |
| 14 | activity_logs:read      | activity    | read    |
| 15 | notifications:read      | notif       | read    |
| 16 | notifications:write     | notif       | write   |

---

### Table: `role_permissions`
```sql
CREATE TABLE role_permissions (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id       INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_role_permission (role_id, permission_id),
  KEY idx_rp_role_id (role_id),
  KEY idx_rp_permission_id (permission_id),
  CONSTRAINT fk_rp_role
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_permission
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Default role-permission assignments:**

| Role     | Permissions                                                                   |
|----------|-------------------------------------------------------------------------------|
| ADMIN    | ALL (1–16)                                                                    |
| MANAGER  | users:read(1), departments:read(5), departments:write(6), dashboard:read(11), reports:read(12), reports:export(13), notifications:read(15) |
| EMPLOYEE | notifications:read(15), notifications:write(16)                               |

---

### Table: `departments`
```sql
CREATE TABLE departments (
  id          INT UNSIGNED         NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)         NOT NULL,
  code        VARCHAR(20)          NOT NULL,
  description TEXT                 NULL,
  manager_id  INT UNSIGNED         NULL,
  status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at  DATETIME             NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME             NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at  DATETIME             NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code),
  KEY idx_departments_manager_id (manager_id),
  KEY idx_departments_deleted_at (deleted_at)
  -- FK to manager_id added after users table is created (see migration 005)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Note on circular dependency:** `departments.manager_id` → `users.id`, and `users.department_id` → `departments.id`. MySQL requires the FK to be added via `ALTER TABLE` after both tables exist. This is handled in migration `005_add_department_manager_fk.sql`.

**Seed departments:**
| id | name                  | code | manager_id | status |
|----|-----------------------|------|------------|--------|
| 1  | Human Resources       | HR   | NULL       | active |
| 2  | Information Technology| IT   | NULL       | active |
| 3  | Finance               | FIN  | NULL       | active |
| 4  | Operations            | OPS  | NULL       | active |
| 5  | Marketing             | MKT  | NULL       | active |

---

### Table: `users`
```sql
CREATE TABLE users (
  id             INT UNSIGNED                       NOT NULL AUTO_INCREMENT,
  employee_id    VARCHAR(20)                        NOT NULL,
  name           VARCHAR(150)                       NOT NULL,
  email          VARCHAR(255)                       NOT NULL,
  phone          VARCHAR(20)                        NULL,
  password_hash  VARCHAR(255)                       NOT NULL,
  department_id  INT UNSIGNED                       NULL,
  role_id        INT UNSIGNED                       NOT NULL,
  profile_image  VARCHAR(500)                       NULL,
  status         ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  created_at     DATETIME                           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME                           NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME                           NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_employee_id (employee_id),
  KEY idx_users_department_id (department_id),
  KEY idx_users_role_id (role_id),
  KEY idx_users_status (status),
  KEY idx_users_deleted_at (deleted_at),
  CONSTRAINT fk_users_department
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Employee ID generation (application layer):**
```javascript
// After INSERT, use insertId to build employee_id
const employeeId = `EMP-${String(insertId).padStart(5, '0')}`;
await db.query('UPDATE users SET employee_id = ? WHERE id = ?', [employeeId, insertId]);
```

**Seed users (passwords are bcrypt hashes of shown plain-text):**
| id | employee_id | name            | email                   | role_id | dept_id | status | password       |
|----|-------------|-----------------|-------------------------|---------|---------|--------|----------------|
| 1  | EMP-00001   | System Admin    | admin@enterprise.com    | 1       | NULL    | active | Admin@1234     |
| 2  | EMP-00002   | HR Manager      | hr.manager@enterprise.com | 2     | 1       | active | Manager@1234   |
| 3  | EMP-00003   | IT Manager      | it.manager@enterprise.com | 2     | 2       | active | Manager@1234   |
| 4  | EMP-00004   | Alice Employee  | alice@enterprise.com    | 3       | 1       | active | Employee@1234  |
| 5  | EMP-00005   | Bob Employee    | bob@enterprise.com      | 3       | 2       | active | Employee@1234  |
| 6  | EMP-00006   | Carol Employee  | carol@enterprise.com    | 3       | 3       | active | Employee@1234  |
| 7  | EMP-00007   | David Employee  | david@enterprise.com    | 3       | 4       | inactive | Employee@1234 |
| 8  | EMP-00008   | Eve Employee    | eve@enterprise.com      | 3       | 5       | active | Employee@1234  |

After seed, update departments.manager_id: HR→user 2, IT→user 3.

---

### Table: `refresh_tokens`
```sql
CREATE TABLE refresh_tokens (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(500) NOT NULL,
  expires_at DATETIME     NOT NULL,
  is_revoked TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_token (token(255)),
  KEY idx_refresh_user_id (user_id),
  KEY idx_refresh_expires (expires_at),
  CONSTRAINT fk_refresh_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Token storage:** The raw refresh token UUID is stored in the HTTP-only cookie. The database stores a SHA-256 hash of that token, preventing DB exposure from leaking usable tokens.

---

### Table: `password_resets`
```sql
CREATE TABLE password_resets (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(255) NOT NULL,
  expires_at DATETIME     NOT NULL,
  used_at    DATETIME     NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token (token),
  KEY idx_reset_user_id (user_id),
  CONSTRAINT fk_reset_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Token flow:** `crypto.randomBytes(32).toString('hex')` → sent in email URL → SHA-256 hashed before DB storage → on reset, hash incoming token and compare.

---

### Table: `notifications`
```sql
CREATE TABLE notifications (
  id         INT UNSIGNED                             NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED                             NOT NULL,
  title      VARCHAR(255)                             NOT NULL,
  message    TEXT                                     NOT NULL,
  type       ENUM('info','success','warning','error') NOT NULL DEFAULT 'info',
  is_read    TINYINT(1)                               NOT NULL DEFAULT 0,
  created_at DATETIME                                 NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user_id (user_id),
  KEY idx_notif_is_read (is_read),
  KEY idx_notif_created_at (created_at),
  CONSTRAINT fk_notif_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Auto-notification triggers (application layer, not MySQL triggers):**
| Event                  | Recipient    | Type    | Title                     |
|------------------------|--------------|---------|---------------------------|
| User account created   | New user     | success | "Welcome to Enterprise Portal" |
| User status changed    | Affected user| info    | "Your account status changed" |
| Role assigned/changed  | Affected user| info    | "Your role has been updated" |
| Department changed     | Affected user| info    | "Your department changed"  |
| Password reset sent    | User         | warning | "Password reset requested" |
| Password reset success | User         | success | "Password changed successfully" |

---

### Table: `activity_logs`
```sql
CREATE TABLE activity_logs (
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
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_activity_affected
    FOREIGN KEY (affected_user) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Action constants (backend `utils/activityActions.js`):**
```javascript
module.exports = {
  CREATE_USER:        'CREATE_USER',
  UPDATE_USER:        'UPDATE_USER',
  DELETE_USER:        'DELETE_USER',
  RESTORE_USER:       'RESTORE_USER',
  CHANGE_USER_STATUS: 'CHANGE_USER_STATUS',
  CHANGE_USER_ROLE:   'CHANGE_USER_ROLE',
  CREATE_DEPARTMENT:  'CREATE_DEPARTMENT',
  UPDATE_DEPARTMENT:  'UPDATE_DEPARTMENT',
  DELETE_DEPARTMENT:  'DELETE_DEPARTMENT',
  CREATE_ROLE:        'CREATE_ROLE',
  UPDATE_ROLE:        'UPDATE_ROLE',
  DELETE_ROLE:        'DELETE_ROLE',
  USER_LOGIN:         'USER_LOGIN',
  USER_LOGOUT:        'USER_LOGOUT',
  PASSWORD_RESET:     'PASSWORD_RESET',
};
```

---

## 3. Full Foreign Key Map

```
users.department_id  → departments.id  (ON DELETE SET NULL)
users.role_id        → roles.id        (ON DELETE RESTRICT)
departments.manager_id → users.id      (no cascade — application manages)
role_permissions.role_id → roles.id    (ON DELETE CASCADE)
role_permissions.permission_id → permissions.id (ON DELETE CASCADE)
refresh_tokens.user_id → users.id      (ON DELETE CASCADE)
password_resets.user_id → users.id     (ON DELETE CASCADE)
notifications.user_id → users.id       (ON DELETE CASCADE)
activity_logs.performed_by → users.id  (ON DELETE RESTRICT)
activity_logs.affected_user → users.id (ON DELETE SET NULL)
```

---

## 4. Migration File Plan

| File                                       | Description                                  |
|--------------------------------------------|----------------------------------------------|
| `001_create_roles.sql`                     | roles table                                  |
| `002_create_permissions.sql`               | permissions table                            |
| `003_create_role_permissions.sql`          | role_permissions table + FKs                 |
| `004_create_departments.sql`               | departments table (no manager FK yet)        |
| `005_create_users.sql`                     | users table + FK to departments and roles    |
| `006_add_department_manager_fk.sql`        | ALTER departments ADD FK manager_id→users.id |
| `007_create_refresh_tokens.sql`            | refresh_tokens table + FK                    |
| `008_create_password_resets.sql`           | password_resets table + FK                   |
| `009_create_notifications.sql`             | notifications table + FK                     |
| `010_create_activity_logs.sql`             | activity_logs table + FKs                    |

---

## 5. Query Patterns

### Paginated user list with filters
```sql
SELECT
  u.id, u.employee_id, u.name, u.email, u.phone,
  u.department_id, d.name AS department,
  u.role_id, r.name AS role,
  u.profile_image, u.status, u.created_at, u.deleted_at
FROM users u
LEFT JOIN departments d ON u.department_id = d.id AND d.deleted_at IS NULL
LEFT JOIN roles r ON u.role_id = r.id
WHERE u.deleted_at IS NULL
  AND (u.name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)
  AND (? IS NULL OR u.department_id = ?)
  AND (? IS NULL OR u.role_id = ?)
  AND (? IS NULL OR u.status = ?)
ORDER BY u.created_at DESC
LIMIT ? OFFSET ?;
```

### Dashboard statistics
```sql
SELECT
  COUNT(*) AS total_users,
  SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users,
  SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) AS inactive_users,
  SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users
FROM users
WHERE deleted_at IS NULL;

SELECT COUNT(*) AS total_departments FROM departments WHERE deleted_at IS NULL;

SELECT COUNT(*) AS total_managers FROM users
WHERE role_id = (SELECT id FROM roles WHERE name = 'MANAGER')
AND deleted_at IS NULL AND status = 'active';
```

### Monthly user growth (last 6 months)
```sql
SELECT
  DATE_FORMAT(created_at, '%b %Y') AS month,
  COUNT(*) AS count
FROM users
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
  AND deleted_at IS NULL
GROUP BY YEAR(created_at), MONTH(created_at)
ORDER BY YEAR(created_at), MONTH(created_at);
```

### Department employee distribution
```sql
SELECT d.code AS department, COUNT(u.id) AS employee_count
FROM departments d
LEFT JOIN users u ON u.department_id = d.id AND u.deleted_at IS NULL AND u.status = 'active'
WHERE d.deleted_at IS NULL
GROUP BY d.id, d.code
ORDER BY d.name;
```

### Transaction: create user
```sql
START TRANSACTION;

INSERT INTO users (employee_id, name, email, phone, password_hash, department_id, role_id, status)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);

SET @new_id = LAST_INSERT_ID();
UPDATE users SET employee_id = CONCAT('EMP-', LPAD(@new_id, 5, '0')) WHERE id = @new_id;

INSERT INTO notifications (user_id, title, message, type)
VALUES (@new_id, 'Welcome!', 'Your account has been created.', 'success');

INSERT INTO activity_logs (performed_by, affected_user, action, module, description, ip_address)
VALUES (?, @new_id, 'CREATE_USER', 'users', ?, ?);

COMMIT;
```
*(In Node.js this is done via `connection.beginTransaction()` from the pool, running each query on the same connection handle.)*

---

## 6. Connection Pool Configuration

```javascript
// backend/config/db.js
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST,
  port:               process.env.DB_PORT || 3306,
  user:               process.env.DB_USER,
  password:           process.env.DB_PASSWORD,
  database:           process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit:    parseInt(process.env.DB_POOL_SIZE) || 10,
  queueLimit:         0,
  enableKeepAlive:    true,
  keepAliveInitialDelay: 0,
  timezone:           'Z',              // UTC
  dateStrings:        false             // return Date objects
});

// Test on startup
pool.getConnection()
  .then(conn => { console.log('✅ MySQL connected'); conn.release(); })
  .catch(err => { console.error('❌ MySQL connection failed:', err.message); process.exit(1); });

module.exports = pool;
```

---

## 7. Indexing Summary

| Table          | Index Name                   | Columns              | Type   |
|----------------|------------------------------|----------------------|--------|
| roles          | uq_roles_name                | name                 | UNIQUE |
| permissions    | uq_permissions_name          | name                 | UNIQUE |
| permissions    | idx_permissions_module       | module               | INDEX  |
| role_permissions | uq_role_permission         | role_id, permission_id | UNIQUE |
| departments    | uq_departments_code          | code                 | UNIQUE |
| departments    | idx_departments_manager_id   | manager_id           | INDEX  |
| departments    | idx_departments_deleted_at   | deleted_at           | INDEX  |
| users          | uq_users_email               | email                | UNIQUE |
| users          | uq_users_employee_id         | employee_id          | UNIQUE |
| users          | idx_users_department_id      | department_id        | INDEX  |
| users          | idx_users_role_id            | role_id              | INDEX  |
| users          | idx_users_status             | status               | INDEX  |
| users          | idx_users_deleted_at         | deleted_at           | INDEX  |
| refresh_tokens | uq_refresh_token             | token(255)           | UNIQUE |
| refresh_tokens | idx_refresh_user_id          | user_id              | INDEX  |
| refresh_tokens | idx_refresh_expires          | expires_at           | INDEX  |
| password_resets| uq_reset_token               | token                | UNIQUE |
| password_resets| idx_reset_user_id            | user_id              | INDEX  |
| notifications  | idx_notif_user_id            | user_id              | INDEX  |
| notifications  | idx_notif_is_read            | is_read              | INDEX  |
| notifications  | idx_notif_created_at         | created_at           | INDEX  |
| activity_logs  | idx_activity_performed_by    | performed_by         | INDEX  |
| activity_logs  | idx_activity_affected_user   | affected_user        | INDEX  |
| activity_logs  | idx_activity_module          | module               | INDEX  |
| activity_logs  | idx_activity_action          | action               | INDEX  |
| activity_logs  | idx_activity_created_at      | created_at           | INDEX  |
