# Enterprise Management Portal – Database ER Diagram

**Database Name:** `enterprise_management`  
**Engine:** MySQL 8.0+  
**Version:** 1.0  

---

## 1. Entity Relationship Diagram (Text Notation)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        ENTERPRISE MANAGEMENT DATABASE                        │
└──────────────────────────────────────────────────────────────────────────────┘

┌───────────────┐         ┌───────────────────┐         ┌─────────────────────┐
│   departments │         │       users        │         │       roles         │
├───────────────┤         ├───────────────────┤         ├─────────────────────┤
│ PK id         │◄──┐     │ PK id             │    ┌───►│ PK id               │
│    name       │   │     │    employee_id     │    │    │    name             │
│    code (UQ)  │   │     │    name           │    │    │    description      │
│    description│   │     │    email (UQ)     │    │    │    is_system_role   │
│ FK manager_id │───┘ ┌──►│ FK department_id  │    │    │    created_at       │
│    status     │     │   │ FK role_id        │────┘    │    updated_at       │
│    created_at │     │   │    phone          │         └─────────────────────┘
│    updated_at │     │   │    password_hash  │                   │
│    deleted_at │     │   │    profile_image  │                   │
└───────────────┘     │   │    status         │         ┌─────────────────────┐
                      │   │    created_at     │         │   role_permissions  │
        ┌─────────────┘   │    updated_at     │         ├─────────────────────┤
        │                 │    deleted_at     │    ┌───►│ PK id               │
        │                 └───────────────────┘    │    │ FK role_id          │
        │                          │               │    │ FK permission_id    │
        │             ┌────────────┼───────────────┘    │    created_at       │
        │             │            │                     └─────────────────────┘
        │             │            │                               │
        │   ┌─────────▼──────┐     │                    ┌─────────▼───────────┐
        │   │ refresh_tokens │     │                    │     permissions     │
        │   ├────────────────┤     │                    ├─────────────────────┤
        │   │ PK id          │     │                    │ PK id               │
        │   │ FK user_id     │     │                    │    name             │
        │   │    token       │     │                    │    description      │
        │   │    expires_at  │     │                    │    module           │
        │   │    is_revoked  │     │                    │    action           │
        │   │    created_at  │     │                    │    created_at       │
        │   └────────────────┘     │                    └─────────────────────┘
        │                          │
        │   ┌────────────────┐     │   ┌─────────────────────────────────────┐
        │   │password_resets │     │   │            notifications            │
        │   ├────────────────┤     │   ├─────────────────────────────────────┤
        │   │ PK id          │     │   │ PK id                               │
        │   │ FK user_id     │     │   │ FK user_id                          │
        │   │    token       │     │   │    title                            │
        │   │    expires_at  │     │   │    message                          │
        │   │    used_at     │     │   │    type                             │
        │   │    created_at  │     │   │    is_read                          │
        │   └────────────────┘     │   │    created_at                       │
        │                          │   └─────────────────────────────────────┘
        │                          │
        │   ┌────────────────────────────────────────────────────────────────┐
        └───┤                    activity_logs                                │
            ├────────────────────────────────────────────────────────────────┤
            │ PK id                                                           │
            │ FK performed_by  (users.id)                                     │
            │ FK affected_user (users.id, nullable)                           │
            │    action                                                       │
            │    module                                                       │
            │    description                                                  │
            │    ip_address                                                   │
            │    created_at                                                   │
            └────────────────────────────────────────────────────────────────┘
```

---

## 2. Table Definitions

### 2.1 `roles`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              | Surrogate primary key         |
| name           | VARCHAR(50)     | NOT NULL, UNIQUE                | Role name (ADMIN, MANAGER...) |
| description    | TEXT            | NULL                            | Role description              |
| is_system_role | TINYINT(1)      | NOT NULL, DEFAULT 0             | Locks built-in roles          |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |
| updated_at     | DATETIME        | NOT NULL, DEFAULT/ON UPDATE NOW()|                              |

### 2.2 `permissions`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| name           | VARCHAR(100)    | NOT NULL, UNIQUE                | e.g. users:read               |
| description    | TEXT            | NULL                            |                               |
| module         | VARCHAR(50)     | NOT NULL                        | e.g. users, departments       |
| action         | VARCHAR(50)     | NOT NULL                        | e.g. read, write, delete      |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |

### 2.3 `role_permissions`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| role_id        | INT UNSIGNED    | NOT NULL, FK → roles.id         |                               |
| permission_id  | INT UNSIGNED    | NOT NULL, FK → permissions.id   |                               |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |
| UNIQUE         | (role_id, permission_id) |                        | Prevents duplicate assignment |

### 2.4 `departments`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| name           | VARCHAR(100)    | NOT NULL                        | Department display name       |
| code           | VARCHAR(20)     | NOT NULL, UNIQUE                | Short code e.g. HR, IT, FIN   |
| description    | TEXT            | NULL                            |                               |
| manager_id     | INT UNSIGNED    | NULL, FK → users.id             | Nullable until manager assigned|
| status         | ENUM(active,inactive) | NOT NULL, DEFAULT active  |                               |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |
| updated_at     | DATETIME        | NOT NULL, DEFAULT/ON UPDATE NOW()|                              |
| deleted_at     | DATETIME        | NULL                            | Soft delete                   |

### 2.5 `users`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| employee_id    | VARCHAR(20)     | NOT NULL, UNIQUE                | Auto-generated EMP-XXXXX      |
| name           | VARCHAR(150)    | NOT NULL                        |                               |
| email          | VARCHAR(255)    | NOT NULL, UNIQUE                |                               |
| phone          | VARCHAR(20)     | NULL                            |                               |
| password_hash  | VARCHAR(255)    | NOT NULL                        | bcrypt hash                   |
| department_id  | INT UNSIGNED    | NULL, FK → departments.id       | SET NULL on dept delete       |
| role_id        | INT UNSIGNED    | NOT NULL, FK → roles.id         |                               |
| profile_image  | VARCHAR(500)    | NULL                            | Relative path to upload       |
| status         | ENUM(active,inactive,suspended) | NOT NULL, DEFAULT active |            |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |
| updated_at     | DATETIME        | NOT NULL, DEFAULT/ON UPDATE NOW()|                              |
| deleted_at     | DATETIME        | NULL                            | Soft delete                   |

### 2.6 `refresh_tokens`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| user_id        | INT UNSIGNED    | NOT NULL, FK → users.id CASCADE |                               |
| token          | VARCHAR(500)    | NOT NULL, UNIQUE                | Hashed refresh token value    |
| expires_at     | DATETIME        | NOT NULL                        |                               |
| is_revoked     | TINYINT(1)      | NOT NULL, DEFAULT 0             |                               |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |

### 2.7 `password_resets`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| user_id        | INT UNSIGNED    | NOT NULL, FK → users.id CASCADE |                               |
| token          | VARCHAR(255)    | NOT NULL, UNIQUE                | SHA-256 hashed reset token    |
| expires_at     | DATETIME        | NOT NULL                        | 1-hour TTL                    |
| used_at        | DATETIME        | NULL                            | Set when token is consumed    |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |

### 2.8 `notifications`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| user_id        | INT UNSIGNED    | NOT NULL, FK → users.id CASCADE |                               |
| title          | VARCHAR(255)    | NOT NULL                        |                               |
| message        | TEXT            | NOT NULL                        |                               |
| type           | ENUM(info,success,warning,error) | NOT NULL, DEFAULT info |          |
| is_read        | TINYINT(1)      | NOT NULL, DEFAULT 0             |                               |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |

### 2.9 `activity_logs`
| Column         | Type            | Constraints                     | Description                   |
|----------------|-----------------|---------------------------------|-------------------------------|
| id             | INT UNSIGNED    | PK, AUTO_INCREMENT              |                               |
| performed_by   | INT UNSIGNED    | NOT NULL, FK → users.id         |                               |
| affected_user  | INT UNSIGNED    | NULL, FK → users.id             | Optional target user          |
| action         | VARCHAR(100)    | NOT NULL                        | e.g. CREATE_USER              |
| module         | VARCHAR(50)     | NOT NULL                        | e.g. users                    |
| description    | TEXT            | NOT NULL                        | Human-readable log message    |
| ip_address     | VARCHAR(45)     | NULL                            | IPv4/IPv6                     |
| created_at     | DATETIME        | NOT NULL, DEFAULT NOW()         |                               |

---

## 3. Relationship Summary

| Relationship                        | Type       | FK                                      |
|-------------------------------------|------------|-----------------------------------------|
| users → departments                 | Many-to-One| users.department_id → departments.id    |
| users → roles                       | Many-to-One| users.role_id → roles.id               |
| departments → users (manager)       | One-to-One | departments.manager_id → users.id       |
| roles ↔ permissions                 | Many-to-Many| role_permissions join table            |
| users → refresh_tokens              | One-to-Many| refresh_tokens.user_id → users.id       |
| users → password_resets             | One-to-Many| password_resets.user_id → users.id      |
| users → notifications               | One-to-Many| notifications.user_id → users.id        |
| users → activity_logs (performer)   | One-to-Many| activity_logs.performed_by → users.id   |
| users → activity_logs (affected)    | One-to-Many| activity_logs.affected_user → users.id  |

---

## 4. Index Strategy

| Table          | Index                      | Purpose                                  |
|----------------|----------------------------|------------------------------------------|
| users          | idx_users_email            | Fast login lookup                        |
| users          | idx_users_department_id    | Filter users by department               |
| users          | idx_users_role_id          | Filter users by role                     |
| users          | idx_users_status           | Filter by status                         |
| users          | idx_users_deleted_at       | Exclude soft-deleted records efficiently |
| users          | idx_users_employee_id      | Search by employee ID                    |
| departments    | idx_departments_code       | Unique code lookups                      |
| departments    | idx_departments_manager_id | Manager assignment queries               |
| activity_logs  | idx_activity_module        | Filter logs by module                    |
| activity_logs  | idx_activity_performed_by  | Filter logs by user                      |
| activity_logs  | idx_activity_created_at    | Date-range queries                       |
| notifications  | idx_notif_user_id          | Load user notifications                  |
| notifications  | idx_notif_is_read          | Filter unread notifications              |
| refresh_tokens | idx_refresh_user_id        | Lookup tokens by user                    |

---

## 5. Data Integrity Rules

1. **Cascade deletes on user removal:** refresh_tokens and password_resets rows are deleted when parent user row is hard-deleted.
2. **SET NULL on department removal:** users.department_id becomes NULL when a department is soft-deleted (application enforces, not FK CASCADE, since soft deletes do not trigger FK actions).
3. **Soft delete pattern:** `deleted_at IS NULL` added to all standard SELECT queries via model layer.
4. **Employee ID generation:** Auto-generated on INSERT as `EMP-` + zero-padded auto_increment id (e.g., EMP-00001).
5. **System role protection:** `is_system_role = 1` rows (ADMIN, MANAGER, EMPLOYEE) cannot be deleted via API.
6. **Unique email enforcement:** Handled both at DB constraint level and in application validator.
7. **Transaction use cases:** User creation (INSERT user + INSERT notification + INSERT activity_log), role deletion (check no users assigned first).
