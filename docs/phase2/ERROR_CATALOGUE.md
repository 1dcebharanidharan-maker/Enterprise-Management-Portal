# Enterprise Management Portal – Error Catalogue

**Version:** 1.0

All backend errors are caught by the centralized `errorHandler` middleware and returned in the standard envelope. This catalogue defines every named error class, its HTTP status, and the message the client will receive.

---

## 1. Error Class Hierarchy

```
AppError (base)
  ├── ValidationError       (422)
  ├── AuthenticationError   (401)
  ├── AuthorizationError    (403)
  ├── NotFoundError         (404)
  ├── ConflictError         (409)
  ├── BadRequestError       (400)
  └── RateLimitError        (429)
```

---

## 2. Error Class Definitions

### AppError (base)
```javascript
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;  // distinguishes from unexpected errors
  }
}
```

---

## 3. Error Catalogue by Module

### Authentication

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| AUTH_001   | 401  | "Invalid email or password"                         | bcrypt mismatch                            |
| AUTH_002   | 403  | "Your account is inactive. Contact an administrator"| status = inactive on login                |
| AUTH_003   | 403  | "Your account has been suspended"                   | status = suspended on login               |
| AUTH_004   | 401  | "Access token is missing"                           | No Authorization header                   |
| AUTH_005   | 401  | "Access token is invalid or expired"                | jwt.verify throws                         |
| AUTH_006   | 401  | "Refresh token is missing"                          | No refreshToken cookie on /refresh        |
| AUTH_007   | 401  | "Refresh token is invalid, expired, or revoked"     | Token not found or is_revoked=1           |
| AUTH_008   | 400  | "Reset token is invalid or has expired"             | Token not in DB or expires_at < NOW()     |
| AUTH_009   | 400  | "Reset token has already been used"                 | used_at IS NOT NULL                       |
| AUTH_010   | 409  | "An account with this email already exists"         | Duplicate email on register               |

### Users

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| USER_001   | 404  | "User not found"                                    | No row or deleted_at IS NOT NULL           |
| USER_002   | 400  | "Cannot delete your own account"                    | Admin tries to delete themselves           |
| USER_003   | 400  | "User is not deleted"                               | PATCH restore on active user               |
| USER_004   | 403  | "You are not authorized to change this user's role" | Non-admin attempts role change             |
| USER_005   | 403  | "You do not have permission to view this user"      | Manager requests user outside their dept   |
| USER_006   | 409  | "A user with this email already exists"             | Duplicate email on create/update           |
| USER_007   | 400  | "Invalid status value"                              | Status not in enum                         |
| USER_008   | 400  | "No user IDs provided for bulk operation"           | Empty ids array                            |
| USER_009   | 400  | "Profile image must be JPEG, PNG, or WebP"          | Wrong MIME type on upload                  |
| USER_010   | 400  | "Profile image exceeds maximum size of 2MB"         | File > 2MB                                 |

### Departments

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| DEPT_001   | 404  | "Department not found"                              | No row or deleted_at IS NOT NULL           |
| DEPT_002   | 409  | "Department code is already in use"                 | Duplicate code on create/update            |
| DEPT_003   | 400  | "Cannot delete a department with active employees"  | employee_count > 0 on delete               |
| DEPT_004   | 400  | "Manager must have the MANAGER role"                | manager_id user has wrong role             |
| DEPT_005   | 404  | "Manager user not found"                            | manager_id does not exist                  |

### Roles

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| ROLE_001   | 404  | "Role not found"                                    | No row for ID                              |
| ROLE_002   | 400  | "Cannot delete a system role"                       | is_system_role = 1                         |
| ROLE_003   | 409  | "Cannot delete a role that has assigned users"      | user_count > 0 on delete                   |
| ROLE_004   | 409  | "A role with this name already exists"              | Duplicate name on create/update            |
| ROLE_005   | 400  | "Cannot rename a system role"                       | Attempt to change ADMIN/MANAGER/EMPLOYEE name |
| ROLE_006   | 400  | "One or more permission IDs are invalid"            | permission_ids contains unknown ID         |

### Validation

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| VAL_001    | 422  | "Validation failed" + errors[]                      | Zod parse failure on request body          |
| VAL_002    | 422  | "Invalid query parameters" + errors[]               | Zod parse failure on query params          |
| VAL_003    | 400  | "Invalid ID: must be a positive integer"            | NaN or negative :id param                  |
| VAL_004    | 400  | "Date range is invalid: 'from' must be before 'to'" | Date range logic error                     |

### Reports

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| RPT_001    | 400  | "Invalid export format. Use: json, csv, excel, pdf" | format param not in allowed set            |

### Server

| Code       | HTTP | Message                                             | Trigger                                    |
|------------|------|-----------------------------------------------------|--------------------------------------------|
| SRV_001    | 500  | "An unexpected error occurred. Please try again later" | Unhandled exception                     |
| SRV_002    | 429  | "Too many requests. Please try again later"         | Rate limiter triggered                     |

---

## 4. Centralized Error Handler Middleware

```javascript
// backend/middleware/errorHandler.js
function errorHandler(err, req, res, next) {
  // Log all errors server-side (never expose stack to client)
  console.error(`[${new Date().toISOString()}] ${err.message}`, {
    path: req.path,
    method: req.method,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });

  // Operational errors (thrown intentionally by application code)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors })
    });
  }

  // MySQL duplicate entry
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with this value already exists'
    });
  }

  // MySQL FK violation
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist'
    });
  }

  // JWT errors (in case verify throws outside authenticate middleware)
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token expired' });
  }

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File too large. Maximum size is 2MB' });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ success: false, message: 'Unexpected file field' });
  }

  // Unknown errors — never expose internal details
  res.status(500).json({
    success: false,
    message: 'An unexpected error occurred. Please try again later'
  });
}

module.exports = errorHandler;
```

---

## 5. Frontend Error Handling Strategy

### Axios Interceptor (response)
```javascript
// On 401 and not on /auth/refresh:
//   → try POST /api/auth/refresh
//   → if success: retry original request with new token
//   → if failure: call logout() from AuthContext, redirect to /login

// On 403:
//   → show toast("You do not have permission to perform this action")

// On 422:
//   → pass errors[] to react-hook-form setError() per field
//   → toast("Please fix the highlighted errors")

// On 429:
//   → toast("Too many requests. Please slow down.")

// On 500:
//   → toast("Server error. Please try again later.")

// On network error (no response):
//   → toast("Cannot reach the server. Check your connection.")
```

### Form Error Display
- Field-level errors from `fieldState.error.message` shown below each `<Input>` in red text.
- API errors that do not map to a field shown as a form-level error banner above the submit button.
- Server errors that are unrecoverable shown as a full-page error state with retry button.

---

## 6. HTTP Status Code to Toast Message Map (Frontend)

| HTTP | Toast Type | Message                                            |
|------|------------|----------------------------------------------------|
| 400  | error      | From `response.data.message`                       |
| 401  | error      | "Session expired. Please log in again."            |
| 403  | error      | "You don't have permission for this action."       |
| 404  | error      | From `response.data.message`                       |
| 409  | error      | From `response.data.message`                       |
| 422  | error      | "Please fix the highlighted form errors."          |
| 429  | warning    | "Too many requests. Please slow down."             |
| 500  | error      | "Server error. Please try again later."            |
| 0    | error      | "Cannot reach the server. Check your connection."  |
