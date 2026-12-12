# Enterprise Management Portal – Database Design

**Database:** `enterprise_management`  
**Engine:** MySQL 8.0 InnoDB  
**Charset:** utf8mb4 / utf8mb4_unicode_ci

---

## Tables

| Table              | Purpose                                      | Rows at seed |
|--------------------|----------------------------------------------|--------------|
| `roles`            | RBAC roles (ADMIN, MANAGER, EMPLOYEE)        | 3            |
| `permissions`      | Discrete permission flags                    | 16           |
| `role_permissions` | Role ↔ Permission mapping                    | 26           |
| `departments`      | Organisational units                         | 5            |
| `users`            | Application users                            | 8            |
| `refresh_tokens`   | Server-side refresh token store              | 0            |
| `password_resets`  | Password reset token store                   | 0            |
| `notifications`    | Per-user in-app messages                     | 9            |
| `activity_logs`    | Audit trail                                  | 15           |

---

## Entity Relationships

```
roles ──< role_permissions >── permissions
roles ──< users
departments ──< users
users ──o departments (manager_id — nullable)
users ──< refresh_tokens
users ──< password_resets
users ──< notifications
users ──< activity_logs (performed_by)
users ──o< activity_logs (affected_user — nullable)
```

---

## Foreign Key Actions

| FK                             | ON DELETE    | ON UPDATE  |
|--------------------------------|--------------|------------|
| users → departments            | SET NULL     | CASCADE    |
| users → roles                  | RESTRICT     | CASCADE    |
| departments → users (manager)  | SET NULL     | CASCADE    |
| role_permissions → roles       | CASCADE      | CASCADE    |
| role_permissions → permissions | CASCADE      | CASCADE    |
| refresh_tokens → users         | CASCADE      | CASCADE    |
| password_resets → users        | CASCADE      | CASCADE    |
| notifications → users          | CASCADE      | CASCADE    |
| activity_logs → users (performer) | RESTRICT  | CASCADE    |
| activity_logs → users (affected)  | SET NULL   | CASCADE    |

---

## Soft Delete Pattern

`users` and `departments` have a `deleted_at DATETIME NULL` column.  
All standard SELECT queries include `WHERE deleted_at IS NULL`.  
Hard deletes are blocked at the application layer for users (admin-only permanent delete not exposed in current API).

---

## Default Permissions

| ID | Permission            | ADMIN | MANAGER | EMPLOYEE |
|----|-----------------------|:-----:|:-------:|:--------:|
| 1  | users:read            | ✅   | ✅      | ❌       |
| 2  | users:write           | ✅   | ❌      | ❌       |
| 3  | users:delete          | ✅   | ❌      | ❌       |
| 4  | users:restore         | ✅   | ❌      | ❌       |
| 5  | departments:read      | ✅   | ✅      | ❌       |
| 6  | departments:write     | ✅   | ✅      | ❌       |
| 7  | departments:delete    | ✅   | ❌      | ❌       |
| 8  | roles:read            | ✅   | ❌      | ❌       |
| 9  | roles:write           | ✅   | ❌      | ❌       |
| 10 | roles:delete          | ✅   | ❌      | ❌       |
| 11 | dashboard:read        | ✅   | ✅      | ❌       |
| 12 | reports:read          | ✅   | ✅      | ❌       |
| 13 | reports:export        | ✅   | ✅      | ❌       |
| 14 | activity_logs:read    | ✅   | ❌      | ❌       |
| 15 | notifications:read    | ✅   | ✅      | ✅       |
| 16 | notifications:write   | ✅   | ✅      | ✅       |

---

## Key Indexes

| Table          | Index                     | Purpose                         |
|----------------|---------------------------|---------------------------------|
| users          | uq_users_email            | Fast login lookup + uniqueness  |
| users          | idx_users_department_id   | Join/filter by department       |
| users          | idx_users_status          | Filter active/inactive          |
| users          | idx_users_deleted_at      | Exclude soft-deleted rows       |
| departments    | uq_departments_code       | Enforce unique dept codes       |
| activity_logs  | idx_activity_created_at   | Date-range log queries          |
| notifications  | idx_notif_user_id         | Per-user notification load      |
| refresh_tokens | uq_refresh_token          | Token lookup on refresh         |

---

## To run a fresh schema + seed

```bash
# Option A: Pure SQL (use placeholder hashes — not recommended for production)
mysql -u root -p < database/schema.sql
mysql -u root -p enterprise_management < database/seed.sql

# Option B: Node.js runner (real bcrypt hashes — recommended)
cd backend && npm run seed
```
