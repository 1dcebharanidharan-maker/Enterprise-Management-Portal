# Enterprise Management Portal – E2E Testing Guide

End-to-end tests use **Playwright** and test the full application through a real browser.

---

## Prerequisites

Both the backend and frontend must be running before executing E2E tests.

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# → http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# → http://localhost:5173
```

The database must be seeded:
```bash
cd backend && npm run seed
```

---

## Install Playwright Browsers (one-time)

```bash
cd e2e
npm install
npm run install:browsers
```

This downloads Chromium and Firefox (~500 MB total).

---

## Running Tests

```bash
cd e2e

# Run all tests headlessly (fastest)
npm test

# Run only Chromium tests
npm run test:chromium

# Run with browser UI visible
npm run test:headed

# Open Playwright's interactive UI mode
npm run test:ui

# Debug a specific test
npm run test:debug

# View the HTML report from the last run
npm run report
```

---

## Test Structure

```
e2e/
├── playwright.config.js     ← Config: baseURL, timeouts, projects
├── fixtures/
│   └── users.js             ← Test credential constants
├── pages/                   ← Page Object Models
│   ├── LoginPage.js
│   ├── DashboardPage.js
│   ├── UsersPage.js
│   └── UserFormPage.js
└── tests/
    ├── 01-auth.spec.js          ← Login, logout, forgot/reset password, redirects
    ├── 02-dashboard.spec.js     ← Stats cards, charts, activity feed, role visibility
    ├── 03-users.spec.js         ← User CRUD, search, pagination, access control
    ├── 04-departments.spec.js   ← Department CRUD, manager assignment, access control
    ├── 05-roles.spec.js         ← Role CRUD, permission assignment, system role protection
    ├── 06-notifications.spec.js ← Notification display, mark read, mark all read
    ├── 07-reports.spec.js       ← Report generation, export buttons, role access
    ├── 08-activity-logs.spec.js ← Log display, module/action filter, access control
    ├── 09-settings.spec.js      ← Theme toggle, change password, profile form
    └── 10-navigation.spec.js    ← Sidebar, navbar, 404, unauthorized page, all routes
```

---

## Test Coverage Summary

| Area              | Tests | What is verified |
|-------------------|-------|-----------------|
| Authentication    | 10    | Login (3 roles), validation errors, logout, forgot/reset password, route guard |
| Dashboard         | 8     | All 6 stat cards, 3 charts, activity feed, role-based visibility |
| User Management   | 11    | Full CRUD, search, pagination, soft delete, access control |
| Departments       | 10    | Full CRUD, manager assignment, employee constraint on delete, role access |
| Roles             | 8     | Full CRUD, permission checkboxes, system role protection |
| Notifications     | 5     | Bell icon, page load, mark read, mark all read |
| Reports           | 9     | All 3 report types, export buttons, role access |
| Activity Logs     | 7     | Log display, module/action filters, pagination, role access |
| Settings          | 6     | Theme toggle, password change validation, profile pre-fill |
| Navigation        | 8     | Sidebar collapse, navbar title, 404, unauthorized, all 8 admin routes |
| **Total**         | **82**| |

---

## Configuration

`playwright.config.js` key settings:

| Setting          | Value                | Why |
|------------------|----------------------|-----|
| `fullyParallel`  | `false`              | Tests share the same database — sequential avoids state conflicts |
| `workers`        | `1`                  | Same reason |
| `retries`        | `2` on CI, `0` local | Flaky network retries on CI only |
| `baseURL`        | `http://localhost:5173` | Override with `BASE_URL` env var |
| `trace`          | `on-first-retry`     | Saves trace ZIP on first failure for debugging |
| `screenshot`     | `only-on-failure`    | Saves screenshot on failure |
| `video`          | `retain-on-failure`  | Records video on failure |

---

## Viewing Failure Evidence

After a test run with failures:

```bash
# Open HTML report in browser
npm run report

# Or open the trace viewer for a specific test
npx playwright show-trace test-results/<test-name>/trace.zip
```

---

## CI Integration

E2E tests run automatically in GitHub Actions (`ci.yml`) on every push and PR:

1. MySQL service container starts
2. Database is seeded
3. Backend starts in background
4. Frontend Vite server starts in background
5. Playwright runs `--project=chromium` (fastest for CI)
6. HTML report is uploaded as a CI artifact (14-day retention)
7. Screenshots and videos are uploaded on failure (7-day retention)

The Playwright report is downloadable from the GitHub Actions run summary page.

---

## Adding New Tests

1. Create a new spec file in `e2e/tests/` following the numbering convention
2. Add a Page Object in `e2e/pages/` if the page needs reuse across test files
3. Use `test.describe()` to group related assertions
4. Keep tests independent — avoid one test depending on another passing
5. Use `page.waitForLoadState('networkidle')` after navigation to avoid timing issues
6. Use `{ timeout: 5000 }` on `expect` for assertions that wait for API responses
