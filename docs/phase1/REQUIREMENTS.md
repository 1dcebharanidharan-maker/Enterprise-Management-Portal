# Enterprise Management Portal – Requirements Document

**Version:** 1.0  
**Date:** December 9, 2026  
**Status:** Approved for Implementation

---

## 1. Project Overview

The Enterprise Management Portal is a full-stack web application that provides organizations with a centralized platform to manage users, departments, roles, permissions, notifications, and reports. It is designed with an enterprise-grade architecture separating frontend and backend concerns, connected through a RESTful API, backed by a relational MySQL database.

---

## 2. Functional Requirements

### 2.1 Authentication & Authorization

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-001 | Users can register with name, email, password, phone, department, and role  |
| FR-002 | Users can log in using email and password                                   |
| FR-003 | System issues JWT access tokens (short-lived, 15 minutes)                  |
| FR-004 | System issues HTTP-only refresh tokens (long-lived, 7 days)                |
| FR-005 | Users can refresh access tokens using valid refresh tokens                  |
| FR-006 | Users can log out; refresh token is invalidated server-side                 |
| FR-007 | Forgot password sends a reset link to registered email                      |
| FR-008 | Reset password validates token, hashes new password, invalidates token      |
| FR-009 | All sensitive routes require a valid JWT access token                       |
| FR-010 | Role-based access control (RBAC) enforced at the backend middleware level   |
| FR-011 | Three roles exist: ADMIN, MANAGER, EMPLOYEE                                 |
| FR-012 | Sessions expire automatically on token expiry                               |

### 2.2 User Management

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-013 | Admin can create a user with: name, email, phone, password, department, role, status, profile image |
| FR-014 | Admin can view a paginated, searchable, sortable list of all users           |
| FR-015 | Admin can view full individual user detail page                             |
| FR-016 | Admin can edit user information (all fields)                                |
| FR-017 | Admin can change a user's role                                              |
| FR-018 | Admin can change a user's department                                        |
| FR-019 | Admin can soft-delete a user (sets deleted_at timestamp)                    |
| FR-020 | Admin can restore a soft-deleted user                                       |
| FR-021 | Permanent deletion restricted to Admin only                                 |
| FR-022 | Admin can perform bulk status updates on selected users                     |
| FR-023 | Users can be searched by name, email, or employee ID                        |
| FR-024 | Users can be filtered by department, role, and status                       |
| FR-025 | User data can be exported to CSV and Excel                                  |
| FR-026 | Employee can view and update own profile (restricted fields only)           |
| FR-027 | Manager can view users belonging to their assigned department               |

### 2.3 Department Management

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-028 | Admin can create a department with: name, code, description, manager, status |
| FR-029 | Admin can view all departments with search                                  |
| FR-030 | Admin can edit any department's details                                     |
| FR-031 | Admin can delete a department (soft delete)                                 |
| FR-032 | Admin can assign or change a department's manager                           |
| FR-033 | Admin/Manager can view all employees belonging to a department              |
| FR-034 | Department codes must be unique                                             |

### 2.4 Role & Permission Management

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-035 | Admin can create custom roles with a name and description                   |
| FR-036 | Admin can assign permissions to roles from a predefined permission set      |
| FR-037 | Admin can update role name, description, and permission set                 |
| FR-038 | Admin can delete a role (only if no users are assigned to it)               |
| FR-039 | System always preserves ADMIN, MANAGER, and EMPLOYEE base roles             |
| FR-040 | Permissions checked via backend middleware on every protected route         |

### 2.5 Dashboard

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-041 | Dashboard shows: total users, active users, inactive users                  |
| FR-042 | Dashboard shows: total departments, total managers, pending requests        |
| FR-043 | Dashboard shows recent activity feed (latest 10 audit log entries)          |
| FR-044 | Dashboard shows monthly user registration chart (line/bar)                  |
| FR-045 | Dashboard shows department-wise employee distribution (bar chart)           |
| FR-046 | Dashboard shows user status distribution (pie chart)                        |
| FR-047 | All statistics sourced from MySQL via backend API                           |

### 2.6 Search, Filtering, and Pagination

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-048 | Server-side pagination with configurable page size (default 10)             |
| FR-049 | Multi-column sorting via query parameters                                   |
| FR-050 | Full-text search across name, email, employee ID                            |
| FR-051 | Filter by department, role, status                                          |
| FR-052 | Date-range filtering on created_at                                          |

### 2.7 Notifications

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-053 | Notifications created automatically on key events (user created, status changed, role assigned, etc.) |
| FR-054 | Users can view their own notifications                                      |
| FR-055 | Users can mark notifications as read                                        |
| FR-056 | Unread notification count displayed in top navigation bar                   |

### 2.8 Reports

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-057 | Admin can generate a user report (all users with filters)                   |
| FR-058 | Admin can generate a department report                                      |
| FR-059 | Admin can generate an activity log report with date-range filter            |
| FR-060 | Reports exportable as CSV, Excel, and PDF                                   |
| FR-061 | All report data sourced from MySQL                                          |

### 2.9 Activity Logs

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-062 | System records administrative actions: user, action, module, description, timestamp |
| FR-063 | Logs visible to Admin only                                                  |
| FR-064 | Logs searchable and filterable by module, action, and date range            |

### 2.10 Settings

| ID     | Requirement                                                                 |
|--------|-----------------------------------------------------------------------------|
| FR-065 | Users can update their own account settings (name, phone, password)         |
| FR-066 | Admin can configure global application settings                             |

---

## 3. Non-Functional Requirements

| ID      | Category       | Requirement                                                                 |
|---------|----------------|-----------------------------------------------------------------------------|
| NFR-001 | Security       | Passwords stored as bcrypt hashes (cost factor 12)                          |
| NFR-002 | Security       | JWT signed with HS256 and stored securely; refresh tokens in HTTP-only cookies |
| NFR-003 | Security       | All inputs validated and sanitized on the backend before database writes    |
| NFR-004 | Security       | SQL injection prevented via parameterized queries (mysql2 prepared statements) |
| NFR-005 | Security       | CORS restricted to configured allowed origins                               |
| NFR-006 | Security       | Helmet.js HTTP security headers on all responses                            |
| NFR-007 | Security       | Rate limiting: 100 requests per 15 minutes per IP on auth routes            |
| NFR-008 | Security       | Sensitive fields (password, token) never returned in API responses          |
| NFR-009 | Performance    | MySQL connection pooling (pool size: 10)                                    |
| NFR-010 | Performance    | Server-side pagination to avoid large dataset transfers                     |
| NFR-011 | Performance    | Database indexes on frequently queried columns                              |
| NFR-012 | Reliability    | Centralized error middleware with consistent JSON error responses            |
| NFR-013 | Reliability    | Database transactions for multi-step operations                             |
| NFR-014 | Reliability    | Soft deletes preserve data integrity and audit history                      |
| NFR-015 | Maintainability| Clean separation: routes → controllers → services → models                  |
| NFR-016 | Maintainability| Environment configuration via .env; no hardcoded credentials                |
| NFR-017 | Usability      | Responsive layout supporting desktop, tablet, and mobile                    |
| NFR-018 | Usability      | Light and dark mode support                                                 |
| NFR-019 | Usability      | Loading skeletons, toast notifications, and confirmation dialogs            |

---

## 4. Entities and Modules

### Core Entities
| Entity            | Description                                                       |
|-------------------|-------------------------------------------------------------------|
| User              | The primary actor; has a role, department, profile, and status    |
| Department        | Organizational unit; has a manager and many users                 |
| Role              | Defines access level; linked to permissions                       |
| Permission        | A discrete action that can be allowed or denied                   |
| RolePermission    | Join table linking roles to permissions                           |
| RefreshToken      | Stores server-side refresh token records per user                 |
| Notification      | Per-user event messages                                           |
| ActivityLog       | Audit trail of administrative actions                             |
| PasswordReset     | Tracks password reset tokens with expiry                          |

### Modules
| Module            | Pages / Components                                                |
|-------------------|-------------------------------------------------------------------|
| Authentication    | Login, Register, Forgot Password, Reset Password                  |
| Dashboard         | Stats cards, charts, activity feed                                |
| User Management   | User list, User detail, Add user, Edit user                       |
| Department Mgmt   | Department list, Add department, Edit department                  |
| Role Management   | Role list, Add role, Edit role, Permission assignment             |
| Reports           | User report, Department report, Activity report                   |
| Notifications     | Notification list, Mark read                                      |
| Activity Logs     | Log list with search/filter                                       |
| Settings          | Profile settings, App settings                                    |

---

## 5. Role Permissions Matrix

| Feature                       | ADMIN | MANAGER | EMPLOYEE |
|-------------------------------|:-----:|:-------:|:--------:|
| View dashboard statistics     |  ✅   |   ✅    |    ❌    |
| View all users                |  ✅   |   ❌    |    ❌    |
| View department users         |  ✅   |   ✅    |    ❌    |
| Create user                   |  ✅   |   ❌    |    ❌    |
| Edit any user                 |  ✅   |   ❌    |    ❌    |
| Edit own profile              |  ✅   |   ✅    |    ✅    |
| Delete user (soft)            |  ✅   |   ❌    |    ❌    |
| Delete user (permanent)       |  ✅   |   ❌    |    ❌    |
| Restore user                  |  ✅   |   ❌    |    ❌    |
| Manage departments            |  ✅   |   ⚠️*  |    ❌    |
| Manage roles                  |  ✅   |   ❌    |    ❌    |
| View reports                  |  ✅   |   ✅    |    ❌    |
| Export data                   |  ✅   |   ✅    |    ❌    |
| View activity logs            |  ✅   |   ❌    |    ❌    |
| View own notifications        |  ✅   |   ✅    |    ✅    |
| Manage global settings        |  ✅   |   ❌    |    ❌    |

*Manager can view and edit their own department's records only.

---

## 6. API Endpoint Inventory

### Authentication
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
```

### Users
```
POST   /api/users
GET    /api/users?page=&limit=&search=&department=&role=&status=&sortBy=&order=
GET    /api/users/:id
PUT    /api/users/:id
DELETE /api/users/:id
PATCH  /api/users/:id/status
PATCH  /api/users/:id/restore
```

### Departments
```
POST   /api/departments
GET    /api/departments?page=&limit=&search=
GET    /api/departments/:id
PUT    /api/departments/:id
DELETE /api/departments/:id
```

### Roles
```
POST   /api/roles
GET    /api/roles
GET    /api/roles/:id
PUT    /api/roles/:id
DELETE /api/roles/:id
```

### Dashboard
```
GET    /api/dashboard/statistics
GET    /api/dashboard/user-growth
GET    /api/dashboard/department-statistics
GET    /api/dashboard/recent-activities
```

### Notifications
```
GET    /api/notifications
PATCH  /api/notifications/:id/read
```

### Reports
```
GET    /api/reports/users
GET    /api/reports/departments
GET    /api/reports/activity
```

---

## 7. External Dependencies

### Backend (npm packages)
| Package              | Purpose                                   |
|----------------------|-------------------------------------------|
| express              | HTTP server and routing                   |
| mysql2               | MySQL client with prepared statements     |
| jsonwebtoken         | JWT generation and verification           |
| bcryptjs             | Password hashing                          |
| dotenv               | Environment variable loading              |
| cors                 | Cross-origin resource sharing             |
| helmet               | HTTP security headers                     |
| express-rate-limit   | Request rate limiting                     |
| zod                  | Input validation schemas                  |
| multer               | Multipart file upload handling            |
| nodemailer           | Email sending for password reset          |
| uuid                 | Unique token generation                   |
| cookie-parser        | HTTP-only cookie parsing                  |
| morgan               | HTTP request logging                      |

### Frontend (npm packages)
| Package              | Purpose                                   |
|----------------------|-------------------------------------------|
| react                | UI library                                |
| react-dom            | DOM rendering                             |
| react-router-dom     | Client-side routing                       |
| axios                | HTTP client for API calls                 |
| tailwindcss          | Utility-first CSS framework               |
| recharts             | Chart components                          |
| react-icons          | Icon library                              |
| react-hook-form      | Form state management                     |
| zod                  | Form validation schemas                   |
| @hookform/resolvers  | Zod resolver for react-hook-form          |
| react-hot-toast      | Toast notifications                       |
| xlsx                 | Excel export                              |
| jspdf                | PDF generation                            |
| jspdf-autotable      | PDF table plugin                          |

---

## 8. Constraints and Assumptions

- MySQL 8.0+ installed locally or accessible via connection string
- Node.js 18+ required
- Email sending uses a configured SMTP provider (Nodemailer)
- File uploads stored on the local filesystem under `/backend/uploads/`
- The application runs on localhost (frontend: 5173, backend: 5000)
- All API responses follow a standard envelope: `{ success, message, data }`
- Soft deletes use a `deleted_at` nullable timestamp column
- `created_at` and `updated_at` managed via MySQL DEFAULT and ON UPDATE

---

## 9. Project Directory Structure

```
enterprise-management/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── common/         # Button, Input, Modal, Badge, Spinner, etc.
│       │   ├── layout/         # Sidebar, Navbar, AppLayout
│       │   ├── forms/          # UserForm, DepartmentForm, RoleForm
│       │   └── tables/         # DataTable, UserTable, DepartmentTable
│       ├── pages/
│       │   ├── auth/           # Login, Register, ForgotPassword, ResetPassword
│       │   ├── dashboard/      # Dashboard
│       │   ├── users/          # UserList, UserDetail, UserProfile
│       │   ├── departments/    # DepartmentList, DepartmentDetail
│       │   ├── roles/          # RoleList, RoleDetail
│       │   ├── reports/        # Reports
│       │   ├── notifications/  # Notifications
│       │   └── settings/       # Settings
│       ├── services/           # authService, userService, departmentService, etc.
│       ├── hooks/              # useAuth, useDebounce, usePagination, etc.
│       ├── context/            # AuthContext, ThemeContext
│       ├── routes/             # AppRouter, ProtectedRoute, RoleRoute
│       ├── utils/              # formatDate, exportCSV, exportExcel, constants
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
│
├── backend/
│   ├── config/
│   │   ├── db.js               # MySQL connection pool
│   │   └── environment.js      # Env variable validation
│   ├── controllers/            # authController, userController, etc.
│   ├── services/               # authService, userService, etc.
│   ├── models/                 # userModel, departmentModel, etc.
│   ├── routes/                 # authRoutes, userRoutes, etc.
│   ├── middleware/             # authenticate, authorize, errorHandler, upload
│   ├── validators/             # authValidator, userValidator, etc.
│   ├── utils/                  # logger, emailSender, tokenUtils, responseHelper
│   ├── uploads/                # Profile image storage
│   ├── tests/                  # Jest + Supertest test files
│   ├── server.js               # HTTP server entry point
│   ├── app.js                  # Express app setup
│   ├── .env
│   └── .env.example
│
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   └── migrations/
│
├── docs/
│   ├── phase1/                 # This phase's documents
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   └── SETUP_GUIDE.md
│
├── .gitignore
└── README.md
```
