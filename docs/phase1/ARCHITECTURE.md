# Enterprise Management Portal – System Architecture

**Version:** 1.0  
**Date:** December 9, 2026

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT BROWSER                                 │
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │                    React.js / Vite (port 5173)                      │   │
│   │                                                                     │   │
│   │  AuthContext  ──►  React Router DOM  ──►  Pages  ──►  Components   │   │
│   │       │                                                     │       │   │
│   │  ThemeContext                                         Axios Services │   │
│   │                                                             │       │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                     │ HTTPS REST API                        │
└─────────────────────────────────────│───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                     Express.js API Server (port 5000)                       │
│                                                                             │
│   ┌──────────────┐  ┌──────────────┐  ┌────────────────────────────────┐   │
│   │  Middleware  │  │    Routes    │  │         Security Layer         │   │
│   │              │  │              │  │                                │   │
│   │ • helmet     │  │ /api/auth    │  │ • JWT verification             │   │
│   │ • cors       │  │ /api/users   │  │ • Role authorization           │   │
│   │ • rateLimit  │  │ /api/depts   │  │ • Input validation (Zod)       │   │
│   │ • morgan     │  │ /api/roles   │  │ • SQL parameterization         │   │
│   │ • cookieParser│ │ /api/dash    │  │ • Error handler middleware      │   │
│   │ • errorHandler│ │ /api/notif   │  │                                │   │
│   └──────────────┘  │ /api/reports │  └────────────────────────────────┘   │
│                     └──────────────┘                                        │
│                             │                                               │
│   ┌─────────────────────────▼──────────────────────────────────────────┐   │
│   │                    Controllers Layer                                │   │
│   │  authController  │  userController  │  departmentController  │ ... │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                             │                                               │
│   ┌─────────────────────────▼──────────────────────────────────────────┐   │
│   │                     Services Layer                                  │   │
│   │  authService  │  userService  │  departmentService  │  logService  │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                             │                                               │
│   ┌─────────────────────────▼──────────────────────────────────────────┐   │
│   │                      Models Layer                                   │   │
│   │  userModel  │  departmentModel  │  roleModel  │  notificationModel  │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                             │                                               │
└─────────────────────────────│───────────────────────────────────────────────┘
                              │ mysql2 connection pool
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        MySQL 8.0 (port 3306)                                │
│                                                                             │
│   enterprise_management database                                            │
│   users │ departments │ roles │ permissions │ role_permissions              │
│   refresh_tokens │ password_resets │ notifications │ activity_logs          │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Authentication Flow

```
 Client                           API Server                          Database
   │                                  │                                  │
   │  POST /api/auth/login            │                                  │
   │  { email, password }             │                                  │
   │─────────────────────────────────►│                                  │
   │                                  │  SELECT user WHERE email = ?     │
   │                                  │─────────────────────────────────►│
   │                                  │  ◄── user record                 │
   │                                  │                                  │
   │                                  │  bcrypt.compare(password, hash)  │
   │                                  │  ✅ match                        │
   │                                  │                                  │
   │                                  │  generateAccessToken(user)       │
   │                                  │  generateRefreshToken(user)      │
   │                                  │  INSERT refresh_tokens           │
   │                                  │─────────────────────────────────►│
   │                                  │                                  │
   │  200 OK                          │                                  │
   │  { accessToken }                 │                                  │
   │  Set-Cookie: refreshToken (HTTP-only)                               │
   │◄─────────────────────────────────│                                  │
   │                                  │                                  │
   │  GET /api/users                  │                                  │
   │  Authorization: Bearer <token>   │                                  │
   │─────────────────────────────────►│                                  │
   │                                  │  verifyAccessToken()             │
   │                                  │  checkRole(ADMIN)                │
   │                                  │  ✅ authorized                   │
   │                                  │                                  │
   │                                  │  SELECT users WHERE deleted_at IS NULL
   │                                  │─────────────────────────────────►│
   │                                  │  ◄── paginated results           │
   │  200 OK { success, data, meta }  │                                  │
   │◄─────────────────────────────────│                                  │
```

---

## 3. Frontend Component Architecture

```
App.jsx
 └── ThemeProvider
      └── AuthProvider
           └── Router
                ├── /login               → LoginPage
                ├── /register            → RegisterPage
                ├── /forgot-password     → ForgotPasswordPage
                ├── /reset-password      → ResetPasswordPage
                └── AppLayout (ProtectedRoute)
                     ├── Sidebar
                     ├── Navbar
                     └── <Outlet>
                          ├── /dashboard              → DashboardPage
                          │    ├── StatsCards
                          │    ├── UserGrowthChart (LineChart)
                          │    ├── DepartmentChart (BarChart)
                          │    ├── StatusPieChart (PieChart)
                          │    └── RecentActivityFeed
                          │
                          ├── /users                  → UserListPage
                          │    ├── SearchFilterBar
                          │    ├── UserTable (DataTable)
                          │    │    └── BulkActionBar
                          │    └── Pagination
                          │
                          ├── /users/:id              → UserDetailPage
                          │    └── UserProfileCard
                          │
                          ├── /users/new              → UserFormPage (Add)
                          │    └── UserForm
                          │
                          ├── /users/:id/edit         → UserFormPage (Edit)
                          │    └── UserForm
                          │
                          ├── /departments            → DepartmentListPage
                          │    ├── DepartmentTable
                          │    └── Pagination
                          │
                          ├── /departments/new        → DepartmentFormPage
                          ├── /departments/:id/edit   → DepartmentFormPage
                          │
                          ├── /roles                  → RoleListPage
                          │    └── RoleCard
                          │
                          ├── /roles/new              → RoleFormPage
                          ├── /roles/:id/edit         → RoleFormPage
                          │
                          ├── /reports                → ReportsPage
                          │    ├── UserReportPanel
                          │    ├── DepartmentReportPanel
                          │    └── ActivityReportPanel
                          │
                          ├── /notifications          → NotificationsPage
                          ├── /settings               → SettingsPage
                          └── /activity-logs          → ActivityLogsPage
```

---

## 4. Backend Layer Responsibilities

| Layer       | File Pattern              | Responsibility                                     |
|-------------|---------------------------|-----------------------------------------------------|
| Routes      | `routes/*.js`             | Define HTTP method + path, attach middleware chain  |
| Middleware  | `middleware/*.js`         | authenticate, authorize, validate, errorHandler     |
| Controllers | `controllers/*.js`        | Extract request data, call service, send response   |
| Services    | `services/*.js`           | Business logic, orchestrate model calls             |
| Models      | `models/*.js`             | Execute SQL queries, return raw DB results          |
| Validators  | `validators/*.js`         | Zod schemas for request body/params/query           |
| Utils       | `utils/*.js`              | Logging, email, token helpers, response formatter   |
| Config      | `config/*.js`             | DB pool setup, environment validation               |

**Data flow per request:**
```
HTTP Request
  → Routes (method + path match)
  → Middleware: rateLimiter → authenticate → authorize → validateBody
  → Controller: destructure req, call service
  → Service: apply business rules, call model(s), log activity
  → Model: execute parameterized SQL, return rows
  → Service: format data, return to controller
  → Controller: res.json({ success, message, data })
```

---

## 5. API Response Envelope

All API responses follow this standard structure:

**Success:**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 48,
    "totalPages": 5
  }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Invalid email address" }
  ]
}
```

---

## 6. Security Architecture

```
Request
  │
  ├─► Helmet: sets X-Content-Type-Options, X-Frame-Options, CSP, HSTS headers
  │
  ├─► CORS: validates Origin header against whitelist
  │
  ├─► Rate Limiter: 100 req/15 min per IP on /api/auth routes
  │                 200 req/15 min per IP on all other routes
  │
  ├─► authenticate middleware:
  │     reads Authorization: Bearer <token>
  │     verifies JWT signature and expiry
  │     attaches req.user = { id, role, email }
  │
  ├─► authorize(...roles) middleware:
  │     checks req.user.role against allowed roles
  │     returns 403 if unauthorized
  │
  ├─► validateBody(schema) middleware:
  │     runs Zod schema.parse(req.body)
  │     returns 422 with field errors if invalid
  │
  └─► Controller: safe to trust req.body and req.user
```

---

## 7. Environment Configuration

### Backend `.env`
```
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=enterprise_management
DB_POOL_SIZE=10

JWT_ACCESS_SECRET=<64-char random hex>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_SECRET=<64-char random hex>
JWT_REFRESH_EXPIRY=7d

COOKIE_SECRET=<64-char random hex>

FRONTEND_URL=http://localhost:5173

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=noreply@enterprise.com
```

### Frontend `.env`
```
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 8. Technology Decision Notes

| Decision                        | Choice            | Rationale                                                    |
|---------------------------------|-------------------|--------------------------------------------------------------|
| Access token storage            | Memory (JS var)   | Not in localStorage; reduces XSS risk                        |
| Refresh token storage           | HTTP-only cookie  | Inaccessible to JavaScript; prevents token theft             |
| Password hashing                | bcrypt (rounds=12)| Industry standard; computationally expensive against brute force |
| SQL query method                | mysql2 prepared statements | Parameterized; prevents SQL injection              |
| Validation library              | Zod               | TypeScript-first, composable, used on both FE and BE         |
| Form library                    | react-hook-form   | Minimal re-renders, integrates with Zod via resolver         |
| Chart library                   | Recharts          | React-native components, responsive, composable              |
| File upload                     | Multer            | Stream-based, configurable size/type limits                  |
| Excel export                    | xlsx (SheetJS)    | No server dependency, runs in browser                        |
| PDF export                      | jsPDF + autotable | Client-side PDF generation with table support                |
