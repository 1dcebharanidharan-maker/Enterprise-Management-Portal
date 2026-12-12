# Enterprise Management Portal – Setup Guide

**Version:** 1.0  
**Estimated setup time:** 15–20 minutes

---

## Prerequisites

| Tool     | Minimum Version | Check command         |
|----------|-----------------|-----------------------|
| Node.js  | 18.x            | `node -v`             |
| npm      | 9.x             | `npm -v`              |
| MySQL    | 8.0             | `mysql --version`     |
| Git      | 2.x             | `git --version`       |

---

## Step 1 – Clone / Open the Project

If cloning from GitHub:
```bash
git clone <repository-url>
cd enterprise-management
```

If already in the workspace, the project is at:
```
d:\technical training\enterprise-management\
```

---

## Step 2 – Set Up the Database

### 2a. Create the database and run schema

Open a MySQL prompt (or MySQL Workbench) and run:

```sql
-- Option A: run the full schema (drops and recreates all tables)
source d:/technical training/enterprise-management/database/schema.sql
```

**Upgrading an existing database?** If you previously installed this project
before email verification was added, run migration 011 to add the new
columns and table without losing data:

```sql
source d:/technical training/enterprise-management/database/migrations/011_add_email_verification.sql
```
All existing users are automatically marked as verified by this migration.

### 2b. Seed the database with real bcrypt hashes

The seed runner hashes passwords at runtime (bcrypt cost 12). Run it **after** configuring `backend/.env` (Step 3):

```bash
cd "d:\technical training\enterprise-management\backend"
npm install
npm run seed
```

You should see:
```
✅  Connected
✅  Database ready
✅  Roles seeded
✅  Permissions seeded
✅  Role permissions seeded
✅  Departments seeded
✅  Users seeded with bcrypt hashes (cost=12)
✅  Department managers assigned
✅  Notifications seeded
✅  Activity logs seeded
🎉  Seed complete!
```

---

## Step 3 – Configure Backend Environment

```bash
cd "d:\technical training\enterprise-management\backend"
copy .env.example .env
```

Edit `backend/.env` and fill in every value:

```env
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=enterprise_management
DB_POOL_SIZE=10

# Generate with: node -e "require('crypto').randomBytes(64).toString('hex') |> console.log"
JWT_ACCESS_SECRET=GENERATE_64_CHAR_HEX
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_SECRET=GENERATE_ANOTHER_64_CHAR_HEX
JWT_REFRESH_EXPIRY=7d
COOKIE_SECRET=GENERATE_ANOTHER_64_CHAR_HEX

FRONTEND_URL=http://localhost:5173

# Optional — needed only for forgot-password emails
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=noreply@enterprise.com
```

**Generate secrets quickly:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Run that command three times — once per secret.

---

## Step 4 – Start the Backend

```bash
cd "d:\technical training\enterprise-management\backend"
npm run dev
```

Expected output:
```
✅  Environment variables validated
✅  MySQL connected → localhost:3306/enterprise_management
🚀  Server running on http://localhost:5000
📋  API base:  http://localhost:5000/api
🏥  Health:    http://localhost:5000/api/health
```

Test the health endpoint:
```bash
curl http://localhost:5000/api/health
# {"success":true,"message":"Enterprise Management API is running",...}
```

---

## Step 5 – Configure and Start the Frontend

```bash
cd "d:\technical training\enterprise-management\frontend"
npm install
```

The frontend `.env` is already configured:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the dev server:
```bash
npm run dev
```

Expected output:
```
  VITE v5.x.x  ready in 500ms
  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

Open **http://localhost:5173** in your browser.

---

## Step 6 – Log In

Default credentials after seeding:

| Role     | Email                        | Password       |
|----------|------------------------------|----------------|
| Admin    | admin@enterprise.com         | Admin@1234     |
| Manager  | hr.manager@enterprise.com    | Manager@1234   |
| Manager  | it.manager@enterprise.com    | Manager@1234   |
| Employee | alice@enterprise.com         | Employee@1234  |
| Employee | bob@enterprise.com           | Employee@1234  |

> **Change all passwords immediately in a real deployment.**

---

## Step 7 – Verify Everything Works

Run through this checklist after logging in as Admin:

- [ ] Dashboard loads with real statistics from MySQL
- [ ] User list loads with pagination
- [ ] Create a new user — verify row appears in `enterprise_management.users`
- [ ] Edit the user — verify changes saved in MySQL
- [ ] Delete (soft) a user — verify `deleted_at` is set
- [ ] Restore the user — verify `deleted_at` is NULL
- [ ] Create a department
- [ ] Create a role with permissions
- [ ] Log out and log back in as Employee — verify no access to Users menu
- [ ] Check Notifications page — welcome notification should be present
- [ ] Run a report and export to CSV

---

## Running Backend Tests

Requires MySQL to be running with the seeded database:

```bash
cd "d:\technical training\enterprise-management\backend"
npm test
```

Tests run against the development database. All test files are in `backend/tests/`.

---

## Production Deployment Notes

1. Set `NODE_ENV=production` in `backend/.env`
2. Set `JWT_ACCESS_EXPIRY` to a shorter window (e.g. `5m`) and `JWT_REFRESH_EXPIRY` to `30d`
3. Use HTTPS — set `secure: true` on the refresh token cookie
4. Run `npm run build` in the frontend directory, then serve `dist/` via nginx or a CDN
5. Use a MySQL connection string with SSL in production
6. Never commit `.env` files — they are in `.gitignore`
7. Use environment secrets management (AWS Secrets Manager, Vault, etc.) for the JWT secrets

---

## Project Structure Quick Reference

```
enterprise-management/
├── backend/        → Express API (port 5000)
│   ├── config/     → DB pool, env validator
│   ├── controllers/→ HTTP request handlers
│   ├── middleware/ → auth, authorize, validate, upload
│   ├── models/     → SQL query functions
│   ├── routes/     → API route definitions
│   ├── services/   → Business logic
│   ├── utils/      → Helpers (tokens, logger, email)
│   └── validators/ → Zod request schemas
├── frontend/       → React/Vite app (port 5173)
│   └── src/
│       ├── components/ → Reusable UI components
│       ├── context/    → Auth and Theme context
│       ├── pages/      → All page components
│       ├── routes/     → Router + guards
│       └── services/   → Axios API calls
├── database/       → SQL schema, seed, migrations
└── docs/           → Architecture and API docs
```

**Upgrading for 2FA?** Run migration 012 to add the two-factor columns:

```sql
source d:/technical training/enterprise-management/database/migrations/012_add_two_factor_auth.sql
```
All existing users default to 2FA disabled. Each user can enable it from Settings → Security.

**Upgrading for Attendance & Leave?** Run migration 013:

```sql
source d:/technical training/enterprise-management/database/migrations/013_add_attendance_leave.sql
```
Adds `attendance_records` and `leave_requests` tables plus 5 new permissions for all three roles.

**Upgrading for Tasks?** Run migration 014:

```sql
source d:/technical training/enterprise-management/database/migrations/014_add_tasks.sql
```
Adds the `tasks` table and 3 task permissions (ADMIN: full; MANAGER: assign in own department; EMPLOYEE: view + status updates on own tasks).
