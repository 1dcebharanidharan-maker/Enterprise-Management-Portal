# Enterprise Management Portal – API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** JWT Bearer token in `Authorization` header  
**Refresh Token:** HTTP-only cookie `refreshToken` (set automatically on login)  
**Content-Type:** `application/json` (use `multipart/form-data` for file uploads)

---

## Standard Response Envelope

```json
{
  "success": true,
  "message": "Human-readable status",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 48, "totalPages": 5 }
}
```
`meta` is included only on paginated list responses.

**Error response:**
```json
{
  "success": false,
  "message": "Description of what went wrong",
  "errors": [{ "field": "email", "message": "Invalid email address" }]
}
```
`errors` array is included only on 422 Validation Failed responses.

---

## HTTP Status Codes

| Code | Meaning                  |
|------|--------------------------|
| 200  | OK                       |
| 201  | Created                  |
| 400  | Bad Request (business rule violation) |
| 401  | Unauthorized (missing/invalid token)  |
| 403  | Forbidden (wrong role)   |
| 404  | Not Found                |
| 409  | Conflict (duplicate)     |
| 422  | Validation Failed        |
| 429  | Rate Limit Exceeded      |
| 500  | Internal Server Error    |

---

## AUTH ENDPOINTS

### POST /api/auth/register
Register a new user account (default role: EMPLOYEE).

**Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@enterprise.com",
  "phone": "+1-555-0100",
  "password": "Secret@123",
  "confirmPassword": "Secret@123"
}
```

**201 Response:**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": { "id": 9, "employee_id": "EMP-00009", "name": "Jane Doe", "email": "jane@enterprise.com", "role": "EMPLOYEE" }
}
```

---

### POST /api/auth/login
Authenticate and receive access + refresh tokens.

**Body:** `{ "email": "admin@enterprise.com", "password": "Admin@1234" }`

**200 Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "<jwt>",
    "user": { "id": 1, "employee_id": "EMP-00001", "name": "System Admin", "email": "admin@enterprise.com", "role": "ADMIN", "role_id": 1, "status": "active" }
  }
}
```
Sets `Set-Cookie: refreshToken=<token>; HttpOnly; SameSite=Lax; Path=/api/auth/refresh`

---

### POST /api/auth/logout
**Auth required.** Revokes refresh token and clears cookie.

**200 Response:** `{ "success": true, "message": "Logged out successfully", "data": null }`

---

### POST /api/auth/refresh
Silently refresh access token using HTTP-only cookie. No body needed.

**200 Response:** `{ "success": true, "message": "Token refreshed", "data": { "accessToken": "<new_jwt>" } }`

---

### POST /api/auth/forgot-password
Sends password reset email. Always returns 200 (no email enumeration).

**Body:** `{ "email": "jane@enterprise.com" }`

**200 Response:** `{ "success": true, "message": "If that email exists, a reset link has been sent.", "data": null }`

---

### POST /api/auth/reset-password
Complete a password reset using the token from the email.

**Body:** `{ "token": "<raw_token>", "password": "NewPass@123", "confirmPassword": "NewPass@123" }`

**200 Response:** `{ "success": true, "message": "Password reset successfully", "data": null }`

---

### POST /api/auth/verify-email
Completes email verification using the token from the registration email.

**Body:** `{ "token": "<raw_token_from_link>" }`

**200 Response:**
```json
{
  "success": true,
  "message": "Email verified successfully. You can now log in.",
  "data": { "email": "jane@enterprise.com", "name": "Jane Doe" }
}
```
**400 Bad Request:** Token invalid, expired, or already used

---

### POST /api/auth/resend-verification
Resends the verification email. Always returns 200 (no user enumeration).

**Body:** `{ "email": "jane@enterprise.com" }`

**200 Response:**
```json
{
  "success": true,
  "message": "If that email exists and is unverified, a new verification link has been sent.",
  "data": null
}
```
**400:** If email is already verified

---

### GET /api/auth/verification-status
**Auth required.** Returns the current user's verification flag.

**200 Response:**
```json
{ "success": true, "message": "Verification status retrieved", "data": { "email_verified": true } }
```

---

## USER ENDPOINTS

All user endpoints require `Authorization: Bearer <token>`.

### GET /api/users
**Roles:** ADMIN, MANAGER

| Query Param     | Type    | Default    | Description                              |
|-----------------|---------|------------|------------------------------------------|
| page            | integer | 1          | Page number                              |
| limit           | integer | 10         | Records per page (max 100)               |
| search          | string  | ""         | Search name, email, or employee_id       |
| department      | integer | —          | Filter by department ID                  |
| role            | integer | —          | Filter by role ID                        |
| status          | string  | —          | active \| inactive \| suspended          |
| from            | date    | —          | Created-at start (YYYY-MM-DD)            |
| to              | date    | —          | Created-at end (YYYY-MM-DD)              |
| sortBy          | string  | created_at | name \| email \| created_at \| status    |
| order           | string  | desc       | asc \| desc                              |
| include_deleted | boolean | false      | Include soft-deleted users               |

**200 Response:** Paginated user list with `meta`.

---

### POST /api/users
**Roles:** ADMIN — `multipart/form-data`

| Field         | Type   | Required | Description              |
|---------------|--------|----------|--------------------------|
| name          | string | Yes      |                          |
| email         | string | Yes      | Must be unique           |
| password      | string | Yes      | Min 8 chars, complex     |
| role_id       | number | Yes      | Must reference roles.id  |
| department_id | number | No       |                          |
| phone         | string | No       |                          |
| status        | string | No       | Default: active          |
| profile_image | file   | No       | JPEG/PNG/WebP, max 2 MB  |

**201 Response:** Created user object (no password_hash).

---

### GET /api/users/:id
**Roles:** ADMIN (any), MANAGER (own department only), any authenticated user (own id)

**200 Response:** Full user object with department and role names.

---

### PUT /api/users/:id
**Roles:** ADMIN (all fields), authenticated user (own profile, restricted fields)

Same fields as POST. All fields optional. `profile_image` file optional.

**200 Response:** Updated user object.

---

### DELETE /api/users/:id
**Roles:** ADMIN — Soft delete (sets `deleted_at`).

**200 Response:** `{ "success": true, "message": "User deleted successfully", "data": null }`

---

### PATCH /api/users/:id/status
**Roles:** ADMIN

**Body:** `{ "status": "inactive" }`  
**200 Response:** `{ "success": true, "data": { "id": 5, "status": "inactive" } }`

---

### PATCH /api/users/:id/restore
**Roles:** ADMIN — Restore a soft-deleted user.

**200 Response:** `{ "success": true, "message": "User restored successfully", "data": { "id": 5 } }`

---

### PATCH /api/users/bulk-status
**Roles:** ADMIN

**Body:** `{ "ids": [3, 5, 7], "status": "inactive" }`  
**200 Response:** `{ "success": true, "data": { "affected": 3 } }`

---

## DEPARTMENT ENDPOINTS

### GET /api/departments
**Roles:** ADMIN, MANAGER

| Query Param | Type    | Default | Description            |
|-------------|---------|---------|------------------------|
| page        | integer | 1       |                        |
| limit       | integer | 10      |                        |
| search      | string  | ""      | Search name or code    |
| status      | string  | —       | active \| inactive     |
| sortBy      | string  | name    |                        |
| order       | string  | asc     |                        |

---

### POST /api/departments
**Roles:** ADMIN

**Body:**
```json
{ "name": "Engineering", "code": "ENG", "description": "...", "manager_id": 3, "status": "active" }
```

---

### GET /api/departments/:id
**Roles:** ADMIN, MANAGER — Returns department with `employees` array.

---

### PUT /api/departments/:id
**Roles:** ADMIN — All fields optional.

---

### DELETE /api/departments/:id
**Roles:** ADMIN — Soft delete. Fails (400) if department has active employees.

---

## ROLE ENDPOINTS

### GET /api/roles/permissions
**Roles:** ADMIN — Returns all 16 available permissions grouped by module.

### GET /api/roles
**Roles:** ADMIN — Returns all roles with their permissions and user counts.

### POST /api/roles
**Roles:** ADMIN

**Body:** `{ "name": "SUPERVISOR", "description": "...", "permission_ids": [1, 5, 11] }`

### GET /api/roles/:id
**Roles:** ADMIN

### PUT /api/roles/:id
**Roles:** ADMIN — `permission_ids` replaces all existing permissions.

### DELETE /api/roles/:id
**Roles:** ADMIN — Fails (400) on system roles, (409) if users are assigned.

---

## DASHBOARD ENDPOINTS

All require ADMIN or MANAGER.

### GET /api/dashboard/statistics
Returns: `{ total_users, active_users, inactive_users, suspended_users, total_departments, total_managers, new_users_this_month }`

### GET /api/dashboard/user-growth
Query: `?months=6` (default 6, max 12)  
Returns: Array of `{ month: "Dec 2026", count: 8 }`

### GET /api/dashboard/department-statistics
Returns: Array of `{ department: "IT", employee_count: 12 }`

### GET /api/dashboard/recent-activities
**Roles:** ADMIN only  
Query: `?limit=10` (max 25)  
Returns: Last N activity log entries.

---

## NOTIFICATION ENDPOINTS

### GET /api/notifications
**Roles:** All authenticated

Query: `?page=1&limit=20&unread_only=false`

Returns: Notification list + `meta.unread_count`

### PATCH /api/notifications/read-all
**Roles:** All authenticated — Marks all as read.

### PATCH /api/notifications/:id/read
**Roles:** All authenticated — Marks one notification as read (own only).

---

## REPORT ENDPOINTS

### GET /api/reports/users
**Roles:** ADMIN, MANAGER

Accepts same filter params as `GET /api/users`. Returns full record list (no pagination) for export.

### GET /api/reports/departments
**Roles:** ADMIN, MANAGER — Returns all departments with employee counts.

### GET /api/reports/activity
**Roles:** ADMIN

| Query Param | Description               |
|-------------|---------------------------|
| module      | Filter by module name     |
| action      | Filter by action constant |
| from        | Date range start          |
| to          | Date range end            |
| page        | Default 1                 |
| limit       | Default 50                |

---

## Health Check

### GET /api/health
No auth required.

**200 Response:** `{ "success": true, "message": "Enterprise Management API is running", "timestamp": "2026-12-09T..." }`

---

## TWO-FACTOR AUTHENTICATION (TOTP) ENDPOINTS

### GET /api/auth/2fa/status
**Auth required.** Returns whether 2FA is enabled for the current user.

**200 Response:** `{ "success": true, "data": { "enabled": false } }`

---

### POST /api/auth/2fa/setup
**Auth required.** Generates a TOTP secret + QR code. 2FA is NOT active until confirmed.

**200 Response:**
```json
{
  "success": true,
  "message": "Scan the QR code with your authenticator app",
  "data": {
    "otpauthUrl": "otpauth://totp/Enterprise%20Portal:jane@enterprise.com?...",
    "qrDataUrl": "data:image/png;base64,...",
    "manualSecret": "JBSWY3DPEHPK3PXP..."
  }
}
```

---

### POST /api/auth/2fa/confirm
**Auth required.** Verifies the first TOTP code and activates 2FA.

**Body:** `{ "token": "123456" }` (6 digits)

**200 Response:** `{ "success": true, "message": "Two-factor authentication enabled", "data": { "enabled": true } }`

---

### POST /api/auth/2fa/disable
**Auth required.** Disables 2FA. Requires a valid current TOTP token.

**Body:** `{ "token": "123456" }`

**200 Response:** `{ "success": true, "data": { "enabled": false } }`

---

### POST /api/auth/2fa/verify
**Public.** Called during login when the user has 2FA enabled. Issues full tokens on success.

**Body:** `{ "userId": 5, "token": "123456" }`

**200 Response:** Same shape as `POST /auth/login`:
```json
{
  "success": true,
  "message": "Login successful (2FA)",
  "data": { "accessToken": "<jwt>", "user": {...}, "verified": true }
}
```

**Modified login flow:** When 2FA is enabled, `POST /auth/login` returns `{ "requiresTwoFactor": true, "userId": 5 }` instead of tokens. The client then calls `/auth/2fa/verify` with the TOTP code to complete login.

---

## ATTENDANCE & LEAVE ENDPOINTS

Base: `/api/attendance` — all require authentication.

### POST /api/attendance/check-in
One per user per day. After 09:15 the status is recorded as `late`.

**Body:** `{ "notes": "optional" }`  
**201:** `{ "data": { "status": "present", "checked_in_at": "..." } }`  
**409:** Already checked in

### POST /api/attendance/check-out
**200:** `{ "data": { "checked_out_at": "..." } }`  
**400:** Not checked in / **409:** Already checked out

### GET /api/attendance/today
Returns today's record (or null).

### GET /api/attendance/me?from=&to=&page=&limit=
Own attendance history.

### GET /api/attendance/summary?from=&to=
**ADMIN/MANAGER.** Present/late/absent/leave counts + currently-in + pending leave count.

### GET /api/attendance/all?search=&status=&from=&to=&page=&limit=
**ADMIN/MANAGER.** All users' records.

### POST /api/attendance/mark
**ADMIN/MANAGER.** Mark any user's day: `{ "userId": 5, "workDate": "2026-12-10", "status": "absent", "notes": "optional" }`

### POST /api/attendance/leave
Submit a leave request. Working days auto-calculated (weekends excluded); overlapping active requests rejected.

**Body:**
```json
{ "leave_type": "annual", "start_date": "2026-12-20", "end_date": "2026-12-24", "reason": "Family trip" }
```
**201:** `{ "data": { "id": 1, "days": 5 } }`

### GET /api/attendance/leave/me
Own requests. `?status=pending`

### GET /api/attendance/leave/all & /leave/pending
**ADMIN/MANAGER.** Pending = approver's department (MANAGER) or all (ADMIN).

### PATCH /api/attendance/leave/:id/review
**ADMIN/MANAGER.** `{ "decision": "approved" | "rejected", "reviewNote": "optional" }`  
On approval, attendance rows are auto-marked `leave` for every working day in the range. The requester is notified.

### PATCH /api/attendance/leave/:id/cancel
Owner-only, pending-only. Sets status to `cancelled`.

---

## TASK ENDPOINTS

Base: `/api/tasks` — all require authentication. Scoping: EMPLOYEE sees own tasks; MANAGER sees created/assigned/department; ADMIN sees all.

### GET /api/tasks?search=&status=&priority=&from=&to=&page=&limit=
Returns role-scoped task list with assignee/assigner names.

### GET /api/tasks/stats
Counts by status + overdue (due_date past, not done/cancelled).

### POST /api/tasks
**ADMIN/MANAGER.** Managers may only assign within their department.

**Body:**
```json
{ "title": "Prepare Q1 report", "description": "optional", "assigned_to": 5,
  "priority": "high", "due_date": "2026-12-20" }
```
**201:** Created task. Assignee is notified.

### GET /api/tasks/:id
Single task (scoping enforced).

### PUT /api/tasks/:id
**ADMIN/MANAGER** (all fields) or **EMPLOYEE** (own tasks, status only).

### PATCH /api/tasks/:id/status
Any role — employees limited to their own tasks.
**Body:** `{ "status": "in_progress" }` — one of `todo|in_progress|review|done|cancelled`. Setting `done` stamps `completed_at` and notifies the assigner.

### DELETE /api/tasks/:id
**ADMIN/MANAGER.** Only the creator or an admin.

---

## ORGANIZATION ENDPOINTS

### GET /api/organization/chart
**ADMIN/MANAGER.** Returns the full org tree in one call.

**200 Response:**
```json
{
  "success": true,
  "data": {
    "departments": [
      {
        "id": 2, "name": "Information Technology", "code": "IT", "status": "active",
        "manager": { "id": 3, "name": "IT Manager", "email": "..." },
        "employees": [ { "id": 5, "name": "Bob Williams", "role": "EMPLOYEE", ... } ]
      }
    ],
    "unassigned": [ { "id": 9, "name": "Jane Doe", "role": "EMPLOYEE", ... } ]
  }
}
```
