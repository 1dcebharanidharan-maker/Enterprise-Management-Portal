# Enterprise Management Portal – Master Development Task Checklist

**Version:** 1.0  
**Last Updated:** December 9, 2026

Track every implementation task phase by phase. Mark `[x]` when complete.

---

## PHASE 1 – Requirements & Planning ✅

- [x] Analyze all requirements
- [x] Identify all entities (users, departments, roles, permissions, etc.)
- [x] Define functional requirements (FR-001 through FR-066)
- [x] Define non-functional requirements (NFR-001 through NFR-019)
- [x] Define role permissions matrix
- [x] Identify all npm dependencies (frontend + backend)
- [x] Create project directory structure plan
- [x] Create API endpoint inventory
- [x] Document constraints and assumptions
- [x] Create database ER diagram (all 9 tables with columns and relationships)
- [x] Create system architecture diagram (high-level, auth flow, component tree)
- [x] Create master task checklist (this document)

---

## PHASE 2 – System Design ⬜

- [ ] Finalize frontend component hierarchy diagram
- [ ] Finalize API contract (request/response shapes for every endpoint)
- [ ] Design database migration strategy
- [ ] Document middleware execution order
- [ ] Define error code catalogue
- [ ] Review and lock all design decisions before implementation

---

## PHASE 3 – Database ⬜

### Schema
- [ ] Create `enterprise_management` database
- [ ] Create `roles` table
- [ ] Create `permissions` table
- [ ] Create `role_permissions` table
- [ ] Create `departments` table
- [ ] Create `users` table
- [ ] Create `refresh_tokens` table
- [ ] Create `password_resets` table
- [ ] Create `notifications` table
- [ ] Create `activity_logs` table
- [ ] Add all foreign key constraints
- [ ] Add all indexes
- [ ] Write complete `schema.sql`

### Seed Data
- [ ] Seed 3 system roles: ADMIN, MANAGER, EMPLOYEE
- [ ] Seed all permissions (users:read, users:write, departments:read, etc.)
- [ ] Assign permissions to roles
- [ ] Seed 5 departments (HR, IT, Finance, Operations, Marketing)
- [ ] Seed 1 Admin user (admin@enterprise.com / Admin@1234)
- [ ] Seed 2 Manager users
- [ ] Seed 5 Employee users
- [ ] Seed sample notifications
- [ ] Seed sample activity logs
- [ ] Write complete `seed.sql`

### Migrations
- [ ] Write `001_create_roles.sql`
- [ ] Write `002_create_permissions.sql`
- [ ] Write `003_create_role_permissions.sql`
- [ ] Write `004_create_departments.sql`
- [ ] Write `005_create_users.sql`
- [ ] Write `006_create_refresh_tokens.sql`
- [ ] Write `007_create_password_resets.sql`
- [ ] Write `008_create_notifications.sql`
- [ ] Write `009_create_activity_logs.sql`

### Verification
- [ ] Test database connection from Node.js
- [ ] Verify all tables created correctly
- [ ] Verify foreign key relationships enforced
- [ ] Verify seed data readable

---

## PHASE 4 – Backend ⬜

### Project Setup
- [ ] Initialize Node.js project (`npm init`)
- [ ] Install all backend dependencies
- [ ] Create folder structure (config, controllers, services, models, routes, middleware, validators, utils)
- [ ] Create `.env` and `.env.example`
- [ ] Create `app.js` (Express app configuration)
- [ ] Create `server.js` (HTTP server entry point)

### Configuration
- [ ] `config/db.js` – MySQL connection pool with error handling
- [ ] `config/environment.js` – Validate required env vars on startup

### Middleware
- [ ] `middleware/authenticate.js` – JWT access token verification
- [ ] `middleware/authorize.js` – Role-based access guard
- [ ] `middleware/validateBody.js` – Zod schema request validation
- [ ] `middleware/errorHandler.js` – Centralized error response
- [ ] `middleware/upload.js` – Multer file upload configuration
- [ ] `middleware/rateLimiter.js` – express-rate-limit configurations

### Utils
- [ ] `utils/responseHelper.js` – Standard success/error response builders
- [ ] `utils/tokenUtils.js` – generateAccessToken, generateRefreshToken, verifyToken
- [ ] `utils/emailSender.js` – Nodemailer transporter + email templates
- [ ] `utils/logger.js` – Morgan-based request logger
- [ ] `utils/activityLogger.js` – Activity log insertion helper

### Authentication Module
- [ ] `validators/authValidator.js` – Register, login, forgotPw, resetPw schemas
- [ ] `models/authModel.js` – findUserByEmail, saveRefreshToken, revokeToken, savePasswordReset
- [ ] `services/authService.js` – register, login, logout, refresh, forgotPassword, resetPassword
- [ ] `controllers/authController.js` – HTTP handlers for auth routes
- [ ] `routes/authRoutes.js` – POST /register, /login, /logout, /refresh, /forgot-password, /reset-password

### Users Module
- [ ] `validators/userValidator.js` – Create, update, status, pagination query schemas
- [ ] `models/userModel.js` – findAll, findById, create, update, softDelete, restore, hardDelete, bulkUpdateStatus
- [ ] `services/userService.js` – Business logic for all user operations
- [ ] `controllers/userController.js` – HTTP handlers for user routes
- [ ] `routes/userRoutes.js` – All 7 user endpoints with auth/authorize middleware

### Departments Module
- [ ] `validators/departmentValidator.js`
- [ ] `models/departmentModel.js` – findAll, findById, create, update, softDelete, getEmployees
- [ ] `services/departmentService.js`
- [ ] `controllers/departmentController.js`
- [ ] `routes/departmentRoutes.js` – 5 department endpoints

### Roles Module
- [ ] `validators/roleValidator.js`
- [ ] `models/roleModel.js` – findAll, findById, create, update, delete, getPermissions, assignPermissions
- [ ] `services/roleService.js`
- [ ] `controllers/roleController.js`
- [ ] `routes/roleRoutes.js` – 5 role endpoints

### Dashboard Module
- [ ] `models/dashboardModel.js` – SQL queries for all 4 dashboard statistics
- [ ] `services/dashboardService.js`
- [ ] `controllers/dashboardController.js`
- [ ] `routes/dashboardRoutes.js` – 4 endpoints

### Notifications Module
- [ ] `models/notificationModel.js` – findByUser, markRead, create
- [ ] `services/notificationService.js`
- [ ] `controllers/notificationController.js`
- [ ] `routes/notificationRoutes.js`

### Reports Module
- [ ] `models/reportModel.js` – getUserReport, getDeptReport, getActivityReport
- [ ] `services/reportService.js`
- [ ] `controllers/reportController.js`
- [ ] `routes/reportRoutes.js`

### API Testing
- [ ] Test POST /api/auth/register
- [ ] Test POST /api/auth/login
- [ ] Test POST /api/auth/logout
- [ ] Test POST /api/auth/refresh
- [ ] Test all CRUD endpoints for users
- [ ] Test all CRUD endpoints for departments
- [ ] Test all CRUD endpoints for roles
- [ ] Test all dashboard endpoints
- [ ] Test pagination and filtering query parameters
- [ ] Test unauthorized access returns 401/403

---

## PHASE 5 – Frontend ⬜

### Project Setup
- [ ] Initialize Vite + React project
- [ ] Install all frontend dependencies
- [ ] Configure Tailwind CSS
- [ ] Configure absolute imports (`@/` alias in vite.config.js)
- [ ] Create folder structure

### Configuration
- [ ] `src/utils/constants.js` – API_BASE_URL, roles, status values
- [ ] `src/utils/axiosInstance.js` – Axios with interceptors for token refresh
- [ ] `src/utils/formatters.js` – formatDate, formatPhone, formatStatus

### Context
- [ ] `src/context/AuthContext.jsx` – user, login, logout, refreshToken state
- [ ] `src/context/ThemeContext.jsx` – dark/light mode toggle with localStorage

### Routing
- [ ] `src/routes/AppRouter.jsx` – Main router definition
- [ ] `src/routes/ProtectedRoute.jsx` – Redirect to /login if not authenticated
- [ ] `src/routes/RoleRoute.jsx` – Redirect to /unauthorized if role not allowed

### Common Components
- [ ] `components/common/Button.jsx` – variants: primary, secondary, danger, ghost
- [ ] `components/common/Input.jsx` – controlled, with error display
- [ ] `components/common/Select.jsx` – dropdown with label and error
- [ ] `components/common/Modal.jsx` – accessible dialog with backdrop
- [ ] `components/common/ConfirmDialog.jsx` – destructive action confirmation
- [ ] `components/common/Badge.jsx` – status/role color badges
- [ ] `components/common/Spinner.jsx` – loading indicator
- [ ] `components/common/Skeleton.jsx` – loading skeleton blocks
- [ ] `components/common/Toast.jsx` – react-hot-toast wrapper
- [ ] `components/common/EmptyState.jsx` – empty list/no results state
- [ ] `components/common/Pagination.jsx` – page navigation component
- [ ] `components/common/SearchInput.jsx` – debounced search input
- [ ] `components/common/Avatar.jsx` – profile image with fallback initials

### Layout Components
- [ ] `components/layout/AppLayout.jsx` – sidebar + navbar + outlet wrapper
- [ ] `components/layout/Sidebar.jsx` – navigation links with role-based visibility
- [ ] `components/layout/Navbar.jsx` – top bar with notification bell and user menu

### Table Components
- [ ] `components/tables/DataTable.jsx` – sortable, selectable generic table
- [ ] `components/tables/UserTable.jsx` – user-specific columns and actions
- [ ] `components/tables/DepartmentTable.jsx`
- [ ] `components/tables/RoleTable.jsx`

### Form Components
- [ ] `components/forms/UserForm.jsx` – add/edit user with react-hook-form + zod
- [ ] `components/forms/DepartmentForm.jsx`
- [ ] `components/forms/RoleForm.jsx` – includes permission checkboxes

### Axios Services
- [ ] `services/authService.js` – login, register, logout, forgotPw, resetPw, refresh
- [ ] `services/userService.js` – CRUD + search/filter/pagination + export
- [ ] `services/departmentService.js`
- [ ] `services/roleService.js`
- [ ] `services/dashboardService.js`
- [ ] `services/notificationService.js`
- [ ] `services/reportService.js`

### Custom Hooks
- [ ] `hooks/useAuth.js` – access AuthContext
- [ ] `hooks/useTheme.js` – access ThemeContext
- [ ] `hooks/useDebounce.js` – debounce search input
- [ ] `hooks/usePagination.js` – pagination state management
- [ ] `hooks/useToast.js` – react-hot-toast helpers

### Authentication Pages
- [ ] `pages/auth/LoginPage.jsx`
- [ ] `pages/auth/RegisterPage.jsx`
- [ ] `pages/auth/ForgotPasswordPage.jsx`
- [ ] `pages/auth/ResetPasswordPage.jsx`

### Dashboard Page
- [ ] `pages/dashboard/DashboardPage.jsx`
- [ ] Stats cards component (6 cards)
- [ ] User growth line chart
- [ ] Department bar chart
- [ ] Status pie chart
- [ ] Recent activity list

### User Pages
- [ ] `pages/users/UserListPage.jsx` – table with search, filter, pagination
- [ ] `pages/users/UserDetailPage.jsx` – full profile view
- [ ] `pages/users/UserFormPage.jsx` – add and edit mode
- [ ] `pages/users/UserProfilePage.jsx` – own profile for employee role

### Department Pages
- [ ] `pages/departments/DepartmentListPage.jsx`
- [ ] `pages/departments/DepartmentFormPage.jsx`

### Role Pages
- [ ] `pages/roles/RoleListPage.jsx`
- [ ] `pages/roles/RoleFormPage.jsx`

### Other Pages
- [ ] `pages/reports/ReportsPage.jsx`
- [ ] `pages/notifications/NotificationsPage.jsx`
- [ ] `pages/settings/SettingsPage.jsx`
- [ ] `pages/activity-logs/ActivityLogsPage.jsx`
- [ ] `pages/UnauthorizedPage.jsx`
- [ ] `pages/NotFoundPage.jsx`

---

## PHASE 6 – Integration ⬜

- [ ] Confirm frontend dev server proxies to backend (vite.config.js)
- [ ] Test login flow end-to-end (form → API → JWT → protected page)
- [ ] Test token refresh flow (access token expires → auto-refresh → continue)
- [ ] Test user CRUD end-to-end
- [ ] Test department CRUD end-to-end
- [ ] Test role CRUD and permission assignment
- [ ] Test dashboard statistics match MySQL counts
- [ ] Test file upload (profile image) and display
- [ ] Test all 403 unauthorized scenarios (employee accessing admin routes)
- [ ] Test soft delete and restore
- [ ] Verify all database changes reflected in UI

---

## PHASE 7 – Advanced Features ⬜

- [ ] Server-side pagination working on users, departments, activity logs
- [ ] Search working (name, email, employee ID)
- [ ] Multi-filter working (department + role + status together)
- [ ] Date-range filter working on activity logs and reports
- [ ] Multi-column sorting
- [ ] Bulk status update with checkbox selection
- [ ] Export to CSV (client-side)
- [ ] Export to Excel (SheetJS)
- [ ] Export to PDF (jsPDF + autotable)
- [ ] Notification system: auto-create on events, mark as read, unread count badge
- [ ] Activity logs auto-recorded on all admin actions
- [ ] Dark mode toggle persistent across page reloads
- [ ] Loading skeletons on all data-fetching pages
- [ ] Toast notifications on all CRUD success/error events

---

## PHASE 8 – Testing & Debugging ⬜

### Backend Tests
- [ ] Auth: register, login, logout, refresh, forgot/reset password
- [ ] Users: create, read, update, delete, restore, bulk-status
- [ ] Departments: CRUD
- [ ] Roles: CRUD + permission assignment
- [ ] Dashboard: all 4 stats endpoints return correct MySQL data
- [ ] Authorization: 401 on no token, 403 on wrong role
- [ ] Validation: 422 on bad input data
- [ ] Pagination: correct page/limit/total behaviour

### Frontend Tests
- [ ] Login form validation
- [ ] Protected route redirects
- [ ] User form create + edit
- [ ] Search and filter UI
- [ ] Pagination controls

### Manual Verification
- [ ] Register a new user via UI → verify in MySQL
- [ ] Login → receive access token → access protected page
- [ ] Create department → assign manager → verify in MySQL
- [ ] Add user to department → verify foreign key
- [ ] Soft-delete user → verify deleted_at set → restore → verify deleted_at null
- [ ] Export CSV → verify file contents match MySQL data
- [ ] Check no console errors in browser
- [ ] Check no uncaught exceptions in backend logs

---

## PHASE 9 – Final Delivery ⬜

- [ ] `docs/API_DOCUMENTATION.md` – All endpoints with request/response examples
- [ ] `docs/DATABASE_DESIGN.md` – Final ER diagram and table descriptions
- [ ] `docs/SETUP_GUIDE.md` – Step-by-step local setup instructions
- [ ] `README.md` – Project overview, features, quick start
- [ ] `.gitignore` – node_modules, .env, uploads, dist
- [ ] `backend/.env.example` – All env vars listed without values
- [ ] Verify `schema.sql` and `seed.sql` run cleanly on a fresh database
- [ ] Confirm both frontend and backend start without errors
- [ ] Final review of all items in this checklist

---

## Completion Criteria

The project is considered complete when ALL of the following are verified:

| # | Criterion                                             | Status |
|---|-------------------------------------------------------|--------|
| 1 | Frontend runs (`npm run dev` → localhost:5173)        | ⬜     |
| 2 | Backend runs (`npm run dev` → localhost:5000)         | ⬜     |
| 3 | MySQL connection successful                           | ⬜     |
| 4 | Registration and login work                           | ⬜     |
| 5 | JWT-protected routes work                             | ⬜     |
| 6 | Admin / Manager / Employee permissions enforced       | ⬜     |
| 7 | User CRUD operations work                             | ⬜     |
| 8 | Department CRUD operations work                       | ⬜     |
| 9 | Role management works                                 | ⬜     |
|10 | Search and filtering work                             | ⬜     |
|11 | Pagination works                                      | ⬜     |
|12 | Dashboard statistics sourced from MySQL               | ⬜     |
|13 | Reports export successfully                           | ⬜     |
|14 | Activity logs saved on admin actions                  | ⬜     |
|15 | No major console errors                               | ⬜     |
|16 | No broken API routes                                  | ⬜     |
|17 | No missing imports                                    | ⬜     |
|18 | All database relationships working                    | ⬜     |
