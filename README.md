# Enterprise Management Portal

A production-style full-stack enterprise web application built with React.js, Node.js/Express, and MySQL.

---

## Features

**Authentication & Security**
- JWT access tokens (15 min) + HTTP-only refresh tokens (7 days) with rotation
- bcrypt password hashing (cost 12)
- Role-based access control (Admin, Manager, Employee) enforced at the API layer
- Helmet, CORS, rate limiting, Zod input validation, parameterized SQL

**User Management**
- Full CRUD with soft delete and restore
- Profile image upload (JPEG/PNG/WebP, 2 MB max)
- Bulk status updates, search, multi-filter, server-side pagination
- Export to CSV, Excel, and PDF

**Department Management**
- Create, edit, delete departments with manager assignment
- View all employees per department

**Role & Permission Management**
- Create custom roles with granular permission assignment
- 16 discrete permissions across 7 modules
- System roles (ADMIN/MANAGER/EMPLOYEE) are protected from deletion

**Dashboard**
- Real-time statistics from MySQL (no hardcoded values)
- Line chart: monthly user registrations
- Bar chart: employees per department
- Pie chart: user status distribution
- Recent activity feed

**Advanced Features**
- Server-side search, filtering, pagination, and multi-column sorting
- In-app notifications (auto-created on user events)
- Audit activity logs for all administrative actions
- Date-range filtering on reports and logs
- Light/dark mode (persisted in localStorage)

---

## Tech Stack

| Layer    | Technology                                           |
|----------|------------------------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, Axios        |
| Backend  | Node.js, Express.js, JWT, bcrypt, Zod, Multer        |
| Database | MySQL 8.0, mysql2 connection pooling                 |
| Exports  | SheetJS (Excel), jsPDF + autotable (PDF)             |

---

## Quick Start

**Prerequisites:** Node.js 18+, MySQL 8.0+

```bash
# 1. Configure backend environment
cd backend
copy .env.example .env
# Edit .env — set DB credentials and generate 3 JWT secrets

# 2. Install backend dependencies and seed database
npm install
npm run seed

# 3. Start backend (new terminal)
npm run dev
# → Server on http://localhost:5000

# 4. Install frontend dependencies (new terminal)
cd ../frontend
npm install
npm run dev
# → App on http://localhost:5173
```

See [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md) for the complete step-by-step guide.

---

## Default Login Credentials

| Role     | Email                      | Password       |
|----------|----------------------------|----------------|
| Admin    | admin@enterprise.com       | Admin@1234     |
| Manager  | hr.manager@enterprise.com  | Manager@1234   |
| Employee | alice@enterprise.com       | Employee@1234  |

---

## Project Structure

```
enterprise-management/
├── backend/              # Node.js + Express REST API (port 5000)
│   ├── config/           # DB pool, env validator
│   ├── controllers/      # HTTP request handlers (7 modules)
│   ├── middleware/        # authenticate, authorize, validate, upload, rateLimit
│   ├── models/           # Parameterized SQL query functions
│   ├── routes/           # 7 route files
│   ├── services/         # Business logic layer
│   ├── utils/            # AppError, tokens, logger, email, response
│   ├── validators/       # Zod schemas for all endpoints
│   └── tests/            # Jest + Supertest API tests
│
├── frontend/             # React 18 + Vite app (port 5173)
│   └── src/
│       ├── components/   # 13 common, 3 layout, 3 form, 1 table components
│       ├── context/      # AuthContext (token-in-memory), ThemeContext
│       ├── hooks/        # useDebounce, usePagination, usePermission
│       ├── pages/        # 20 pages across all modules
│       ├── routes/       # AppRouter + ProtectedRoute + RoleRoute
│       └── services/     # 7 Axios service files
│
├── database/             # SQL scripts
│   ├── schema.sql        # Complete DDL (9 tables)
│   ├── seed.sql          # Reference seed (placeholder hashes)
│   ├── runSeed.js        # Node.js seed runner (real bcrypt hashes)
│   └── migrations/       # 10 individual migration files
│
└── docs/                 # Documentation
    ├── SETUP_GUIDE.md
    ├── API_DOCUMENTATION.md
    └── DATABASE_DESIGN.md
```

---

## API Endpoints Summary

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
POST   /api/auth/forgot-password
POST   /api/auth/reset-password

GET    /api/users                   (ADMIN, MANAGER)
POST   /api/users                   (ADMIN)
GET    /api/users/:id               (authenticated — role-scoped)
PUT    /api/users/:id               (ADMIN or self)
DELETE /api/users/:id               (ADMIN)
PATCH  /api/users/:id/status        (ADMIN)
PATCH  /api/users/:id/restore       (ADMIN)
PATCH  /api/users/bulk-status       (ADMIN)

GET/POST/GET/PUT/DELETE  /api/departments/:id  (ADMIN/MANAGER)
GET/POST/GET/PUT/DELETE  /api/roles/:id         (ADMIN)
GET                      /api/roles/permissions (ADMIN)

GET  /api/dashboard/statistics
GET  /api/dashboard/user-growth
GET  /api/dashboard/department-statistics
GET  /api/dashboard/recent-activities

GET  /api/notifications
PATCH /api/notifications/read-all
PATCH /api/notifications/:id/read

GET  /api/reports/users
GET  /api/reports/departments
GET  /api/reports/activity
```

Full request/response documentation: [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)

---

## Build Status

| Phase | Description            | Status      |
|-------|------------------------|-------------|
| 1     | Requirements           | ✅ Complete  |
| 2     | System Design          | ✅ Complete  |
| 3     | Database               | ✅ Complete  |
| 4     | Backend                | ✅ Complete  |
| 5     | Frontend               | ✅ Complete  |
| 6     | Integration            | ✅ Complete  |
| 7     | Advanced Features      | ✅ Complete  |
| 8     | Testing & Debugging    | ✅ Complete  |
| 9     | Final Delivery         | ✅ Complete  |
