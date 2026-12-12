# Enterprise Management Portal – API Contracts

**Version:** 1.0  
**Base URL:** `http://localhost:5000/api`  
**Content-Type:** `application/json`

All responses use the standard envelope:
```json
{ "success": true|false, "message": "...", "data": {}, "meta": {} }
```
`meta` is included only on paginated list responses.  
`errors` array is included only on validation failures (HTTP 422).

---

## AUTH ROUTES

### POST /api/auth/register
**Access:** Public  
**Rate limit:** 10 req / 15 min

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@enterprise.com",
  "phone": "+1-555-0100",
  "password": "Secret@123",
  "confirmPassword": "Secret@123"
}
```
**Validation:**
- `name`: string, 2–150 chars, required
- `email`: valid email, required, unique
- `phone`: optional, E.164 format
- `password`: min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char, required
- `confirmPassword`: must match password, required

**201 Created:**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "id": 12,
    "employee_id": "EMP-00012",
    "name": "Jane Doe",
    "email": "jane@enterprise.com",
    "role": "EMPLOYEE"
  }
}
```
**409 Conflict:** Email already registered  
**422 Unprocessable Entity:** Validation errors

---

### POST /api/auth/login
**Access:** Public  
**Rate limit:** 20 req / 15 min

**Request Body:**
```json
{
  "email": "admin@enterprise.com",
  "password": "Admin@1234"
}
```

**200 OK:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "<jwt>",
    "user": {
      "id": 1,
      "employee_id": "EMP-00001",
      "name": "System Admin",
      "email": "admin@enterprise.com",
      "role": "ADMIN",
      "role_id": 1,
      "department_id": null,
      "department": null,
      "profile_image": null,
      "status": "active"
    }
  }
}
```
Sets `Set-Cookie: refreshToken=<token>; HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh; Max-Age=604800`

**401 Unauthorized:** Invalid credentials  
**403 Forbidden:** Account suspended/inactive

---

### POST /api/auth/logout
**Access:** Authenticated  
**Headers:** `Authorization: Bearer <accessToken>`

**Request Body:** _(none)_

**200 OK:**
```json
{ "success": true, "message": "Logged out successfully", "data": null }
```
Clears `refreshToken` cookie, revokes token in DB.

---

### POST /api/auth/refresh
**Access:** Public (uses HTTP-only cookie)

**Request Body:** _(none — reads refreshToken cookie)_

**200 OK:**
```json
{
  "success": true,
  "message": "Token refreshed",
  "data": { "accessToken": "<new_jwt>" }
}
```
**401:** No cookie / expired cookie / revoked token

---

### POST /api/auth/forgot-password
**Access:** Public

**Request Body:**
```json
{ "email": "jane@enterprise.com" }
```

**200 OK:** _(always 200 to prevent email enumeration)_
```json
{ "success": true, "message": "If that email exists, a reset link has been sent", "data": null }
```

---

### POST /api/auth/reset-password
**Access:** Public

**Request Body:**
```json
{
  "token": "<reset_token_from_email>",
  "password": "NewSecret@456",
  "confirmPassword": "NewSecret@456"
}
```

**200 OK:**
```json
{ "success": true, "message": "Password reset successfully", "data": null }
```
**400 Bad Request:** Token expired or already used  
**404 Not Found:** Token not found

---

## USER ROUTES

### POST /api/users
**Access:** ADMIN  
**Headers:** `Authorization: Bearer <token>`

**Request Body (multipart/form-data):**
```
name:          "John Smith"
email:         "john@enterprise.com"
phone:         "+1-555-0101"
password:      "Welcome@123"
department_id: 2
role_id:       3
status:        "active"
profile_image: <file>   (optional, jpeg/png, max 2MB)
```

**Validation:**
- All fields same as register, plus:
- `department_id`: integer, optional, must exist
- `role_id`: integer, required, must exist
- `status`: enum `active|inactive|suspended`
- `profile_image`: jpeg/png/webp, max 2MB

**201 Created:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 13,
    "employee_id": "EMP-00013",
    "name": "John Smith",
    "email": "john@enterprise.com",
    "phone": "+1-555-0101",
    "department_id": 2,
    "department": "Information Technology",
    "role_id": 3,
    "role": "EMPLOYEE",
    "profile_image": "/uploads/profiles/uuid-filename.jpg",
    "status": "active",
    "created_at": "2026-12-09T14:30:00.000Z"
  }
}
```

---

### GET /api/users
**Access:** ADMIN  
**Query Parameters:**

| Param        | Type    | Default | Description                              |
|--------------|---------|---------|------------------------------------------|
| page         | integer | 1       | Page number                              |
| limit        | integer | 10      | Records per page (max 100)               |
| search       | string  | ""      | Search name, email, or employee_id       |
| department   | integer | –       | Filter by department ID                  |
| role         | integer | –       | Filter by role ID                        |
| status       | string  | –       | Filter: active, inactive, suspended      |
| from         | date    | –       | Created-at range start (YYYY-MM-DD)      |
| to           | date    | –       | Created-at range end (YYYY-MM-DD)        |
| sortBy       | string  | created_at | Column to sort by                     |
| order        | string  | desc    | asc or desc                              |
| include_deleted | boolean | false | Include soft-deleted users             |

**200 OK:**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [
    {
      "id": 1,
      "employee_id": "EMP-00001",
      "name": "System Admin",
      "email": "admin@enterprise.com",
      "phone": null,
      "department_id": null,
      "department": null,
      "role_id": 1,
      "role": "ADMIN",
      "profile_image": null,
      "status": "active",
      "created_at": "2026-12-01T00:00:00.000Z",
      "deleted_at": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 48,
    "totalPages": 5
  }
}
```

---

### GET /api/users/:id
**Access:** ADMIN, or MANAGER (own department only), or self (any role)

**200 OK:**
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": 5,
    "employee_id": "EMP-00005",
    "name": "Alice Johnson",
    "email": "alice@enterprise.com",
    "phone": "+1-555-0105",
    "department_id": 2,
    "department": "Information Technology",
    "department_code": "IT",
    "role_id": 2,
    "role": "MANAGER",
    "profile_image": "/uploads/profiles/alice.jpg",
    "status": "active",
    "created_at": "2026-12-01T00:00:00.000Z",
    "updated_at": "2026-12-05T00:00:00.000Z",
    "deleted_at": null
  }
}
```
**404 Not Found:** User does not exist or is deleted  
**403 Forbidden:** Manager requesting user outside their department

---

### PUT /api/users/:id
**Access:** ADMIN, or self (restricted fields)

**Request Body (multipart/form-data):**
```
name:          "Alice Johnson"
phone:         "+1-555-0106"
department_id: 3          (ADMIN only)
role_id:       2          (ADMIN only)
status:        "active"   (ADMIN only)
profile_image: <file>     (optional)
```

**200 OK:**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": { /* updated user object */ }
}
```
**403 Forbidden:** Employee trying to change role/department/status

---

### DELETE /api/users/:id
**Access:** ADMIN  
_(Soft delete — sets deleted_at)_

**200 OK:**
```json
{ "success": true, "message": "User deleted successfully", "data": null }
```
**404:** User not found  
**400:** Cannot delete your own account

---

### PATCH /api/users/:id/status
**Access:** ADMIN

**Request Body:**
```json
{ "status": "inactive" }
```

**200 OK:**
```json
{
  "success": true,
  "message": "User status updated",
  "data": { "id": 5, "status": "inactive" }
}
```

---

### PATCH /api/users/:id/restore
**Access:** ADMIN

**200 OK:**
```json
{ "success": true, "message": "User restored successfully", "data": { "id": 5 } }
```
**400:** User is not deleted

---

### PATCH /api/users/bulk-status
**Access:** ADMIN

**Request Body:**
```json
{
  "ids": [3, 5, 7, 11],
  "status": "inactive"
}
```

**200 OK:**
```json
{ "success": true, "message": "4 users updated", "data": { "affected": 4 } }
```

---

## DEPARTMENT ROUTES

### POST /api/departments
**Access:** ADMIN

**Request Body:**
```json
{
  "name": "Information Technology",
  "code": "IT",
  "description": "Handles all technology infrastructure",
  "manager_id": 5,
  "status": "active"
}
```

**Validation:**
- `name`: string, 2–100 chars, required
- `code`: string, 2–20 chars, uppercase, required, unique
- `description`: string, optional
- `manager_id`: integer, optional, must exist and have MANAGER role
- `status`: enum `active|inactive`, default active

**201 Created:**
```json
{
  "success": true,
  "message": "Department created successfully",
  "data": {
    "id": 2,
    "name": "Information Technology",
    "code": "IT",
    "description": "Handles all technology infrastructure",
    "manager_id": 5,
    "manager_name": "Alice Johnson",
    "status": "active",
    "employee_count": 0,
    "created_at": "2026-12-09T14:30:00.000Z"
  }
}
```

---

### GET /api/departments
**Access:** ADMIN, MANAGER

**Query Parameters:**

| Param  | Type    | Default | Description              |
|--------|---------|---------|--------------------------|
| page   | integer | 1       |                          |
| limit  | integer | 10      |                          |
| search | string  | ""      | Search name or code      |
| status | string  | –       | active or inactive       |
| sortBy | string  | name    |                          |
| order  | string  | asc     |                          |

**200 OK:**
```json
{
  "success": true,
  "message": "Departments retrieved successfully",
  "data": [
    {
      "id": 2,
      "name": "Information Technology",
      "code": "IT",
      "description": "...",
      "manager_id": 5,
      "manager_name": "Alice Johnson",
      "status": "active",
      "employee_count": 12,
      "created_at": "2026-12-01T00:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 5, "totalPages": 1 }
}
```

---

### GET /api/departments/:id
**Access:** ADMIN, MANAGER

**200 OK:**
```json
{
  "success": true,
  "message": "Department retrieved successfully",
  "data": {
    "id": 2,
    "name": "Information Technology",
    "code": "IT",
    "description": "...",
    "manager_id": 5,
    "manager_name": "Alice Johnson",
    "manager_email": "alice@enterprise.com",
    "status": "active",
    "employee_count": 12,
    "employees": [
      { "id": 7, "name": "Bob Lee", "email": "bob@enterprise.com", "role": "EMPLOYEE", "status": "active" }
    ],
    "created_at": "2026-12-01T00:00:00.000Z",
    "updated_at": "2026-12-05T00:00:00.000Z"
  }
}
```

---

### PUT /api/departments/:id
**Access:** ADMIN

**Request Body:** Same shape as POST (all fields optional for update)

**200 OK:**
```json
{ "success": true, "message": "Department updated successfully", "data": { /* updated dept */ } }
```
**409 Conflict:** Department code already in use  
**400:** manager_id user does not have MANAGER role

---

### DELETE /api/departments/:id
**Access:** ADMIN  
_(Soft delete)_

**200 OK:**
```json
{ "success": true, "message": "Department deleted successfully", "data": null }
```
**400:** Cannot delete department with active employees

---

## ROLE ROUTES

### POST /api/roles
**Access:** ADMIN

**Request Body:**
```json
{
  "name": "SUPERVISOR",
  "description": "Team lead with limited admin access",
  "permission_ids": [1, 2, 5, 8]
}
```

**201 Created:**
```json
{
  "success": true,
  "message": "Role created successfully",
  "data": {
    "id": 4,
    "name": "SUPERVISOR",
    "description": "...",
    "is_system_role": false,
    "permissions": [
      { "id": 1, "name": "users:read", "module": "users", "action": "read" },
      { "id": 2, "name": "users:write", "module": "users", "action": "write" }
    ],
    "created_at": "2026-12-09T14:30:00.000Z"
  }
}
```

---

### GET /api/roles
**Access:** ADMIN

**200 OK:**
```json
{
  "success": true,
  "message": "Roles retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "ADMIN",
      "description": "Full system access",
      "is_system_role": true,
      "user_count": 1,
      "permissions": [ /* permission objects */ ]
    }
  ]
}
```

---

### GET /api/roles/:id
**Access:** ADMIN

**200 OK:** Same as list item with full permissions array

---

### PUT /api/roles/:id
**Access:** ADMIN

**Request Body:**
```json
{
  "name": "SUPERVISOR",
  "description": "Updated description",
  "permission_ids": [1, 2, 3, 5, 8, 11]
}
```

**400:** Cannot modify system roles' name or is_system_role flag

---

### DELETE /api/roles/:id
**Access:** ADMIN

**200 OK:**
```json
{ "success": true, "message": "Role deleted successfully", "data": null }
```
**400:** Cannot delete system role  
**409:** Cannot delete role with assigned users

---

## DASHBOARD ROUTES

### GET /api/dashboard/statistics
**Access:** ADMIN, MANAGER

**200 OK:**
```json
{
  "success": true,
  "message": "Statistics retrieved",
  "data": {
    "total_users": 48,
    "active_users": 41,
    "inactive_users": 5,
    "suspended_users": 2,
    "total_departments": 5,
    "total_managers": 5,
    "pending_requests": 3,
    "new_users_this_month": 8
  }
}
```

---

### GET /api/dashboard/user-growth
**Access:** ADMIN, MANAGER  
**Query:** `?months=6` (default 6, max 12)

**200 OK:**
```json
{
  "success": true,
  "message": "User growth data retrieved",
  "data": [
    { "month": "Jul 2026", "count": 3 },
    { "month": "Aug 2026", "count": 7 },
    { "month": "Sep 2026", "count": 5 },
    { "month": "Oct 2026", "count": 12 },
    { "month": "Nov 2026", "count": 9 },
    { "month": "Dec 2026", "count": 8 }
  ]
}
```

---

### GET /api/dashboard/department-statistics
**Access:** ADMIN, MANAGER

**200 OK:**
```json
{
  "success": true,
  "message": "Department statistics retrieved",
  "data": [
    { "department": "IT", "employee_count": 12 },
    { "department": "HR", "employee_count": 8 },
    { "department": "Finance", "employee_count": 15 },
    { "department": "Operations", "employee_count": 7 },
    { "department": "Marketing", "employee_count": 6 }
  ]
}
```

---

### GET /api/dashboard/recent-activities
**Access:** ADMIN  
**Query:** `?limit=10` (default 10, max 25)

**200 OK:**
```json
{
  "success": true,
  "message": "Recent activities retrieved",
  "data": [
    {
      "id": 100,
      "performed_by": 1,
      "performer_name": "System Admin",
      "action": "CREATE_USER",
      "module": "users",
      "description": "Created user John Smith (EMP-00013)",
      "created_at": "2026-12-09T14:30:00.000Z"
    }
  ]
}
```

---

## NOTIFICATION ROUTES

### GET /api/notifications
**Access:** Authenticated (own notifications)  
**Query:** `?page=1&limit=20&unread_only=false`

**200 OK:**
```json
{
  "success": true,
  "message": "Notifications retrieved",
  "data": [
    {
      "id": 45,
      "title": "Account Created",
      "message": "Welcome to Enterprise Management Portal, Jane!",
      "type": "success",
      "is_read": false,
      "created_at": "2026-12-09T14:30:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "totalPages": 1,
    "unread_count": 2
  }
}
```

---

### PATCH /api/notifications/:id/read
**Access:** Authenticated (own notifications only)

**200 OK:**
```json
{ "success": true, "message": "Notification marked as read", "data": { "id": 45, "is_read": true } }
```

### PATCH /api/notifications/read-all
**Access:** Authenticated

**200 OK:**
```json
{ "success": true, "message": "All notifications marked as read", "data": { "affected": 2 } }
```

---

## REPORT ROUTES

### GET /api/reports/users
**Access:** ADMIN, MANAGER  
**Query:** Same filter params as GET /api/users, plus `format=json|csv|excel|pdf`

**200 OK (json):**
```json
{
  "success": true,
  "message": "User report generated",
  "data": {
    "generated_at": "2026-12-09T14:30:00.000Z",
    "total_records": 48,
    "filters_applied": { "status": "active", "department": 2 },
    "records": [ /* user objects */ ]
  }
}
```
For `format=csv|excel|pdf`: Returns binary file download with appropriate Content-Type header.

---

### GET /api/reports/departments
**Access:** ADMIN, MANAGER

**200 OK:**
```json
{
  "success": true,
  "message": "Department report generated",
  "data": {
    "generated_at": "2026-12-09T14:30:00.000Z",
    "records": [
      {
        "id": 2,
        "name": "IT",
        "code": "IT",
        "manager": "Alice Johnson",
        "employee_count": 12,
        "active_count": 11,
        "inactive_count": 1,
        "status": "active"
      }
    ]
  }
}
```

---

### GET /api/reports/activity
**Access:** ADMIN  
**Query:** `?from=2026-12-01&to=2026-12-09&module=users&action=CREATE_USER&page=1&limit=50`

**200 OK:**
```json
{
  "success": true,
  "message": "Activity report generated",
  "data": {
    "generated_at": "2026-12-09T14:30:00.000Z",
    "total_records": 24,
    "records": [ /* activity_log objects */ ]
  }
}
```

---

## HTTP Status Code Reference

| Code | Meaning                     | When Used                                        |
|------|-----------------------------|--------------------------------------------------|
| 200  | OK                          | Successful GET, PUT, PATCH, DELETE               |
| 201  | Created                     | Successful POST (new resource created)           |
| 400  | Bad Request                 | Business rule violation                          |
| 401  | Unauthorized                | Missing or invalid JWT                           |
| 403  | Forbidden                   | Valid JWT but insufficient role                  |
| 404  | Not Found                   | Resource does not exist                          |
| 409  | Conflict                    | Duplicate unique field (email, code)             |
| 422  | Unprocessable Entity        | Zod validation failure                           |
| 429  | Too Many Requests           | Rate limit exceeded                              |
| 500  | Internal Server Error       | Unhandled exception                              |

---

## Error Response Format

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Invalid email address" },
    { "field": "password", "message": "Password must be at least 8 characters" }
  ]
}
```
For non-validation errors, `errors` is omitted:
```json
{
  "success": false,
  "message": "User not found"
}
```
