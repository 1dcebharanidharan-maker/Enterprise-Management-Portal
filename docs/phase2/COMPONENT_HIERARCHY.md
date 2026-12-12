# Enterprise Management Portal – Frontend Component Hierarchy

**Version:** 1.0  
**Framework:** React 18 + Vite + Tailwind CSS

---

## 1. Entry Points

```
main.jsx
 └── <React.StrictMode>
      └── <ThemeProvider>          ← ThemeContext: dark/light state + toggle fn
           └── <AuthProvider>      ← AuthContext: user, tokens, login(), logout()
                └── <Toaster />    ← react-hot-toast global container
                     └── <App />
                          └── <AppRouter />
```

---

## 2. Router Structure

```
AppRouter.jsx
 │
 ├── PUBLIC ROUTES (no auth required)
 │   ├── /login                   → <LoginPage />
 │   ├── /register                → <RegisterPage />
 │   ├── /forgot-password         → <ForgotPasswordPage />
 │   └── /reset-password          → <ResetPasswordPage />
 │
 ├── PROTECTED ROUTES             → wrapped in <ProtectedRoute />
 │   └── <AppLayout />            ← Sidebar + Navbar + <Outlet />
 │        │
 │        ├── /dashboard          → <DashboardPage />
 │        │
 │        ├── /users              → <RoleRoute roles={['ADMIN']} />
 │        │   │                        └── <UserListPage />
 │        │   ├── /users/new           └── <UserFormPage mode="create" />
 │        │   ├── /users/:id           └── <UserDetailPage />
 │        │   └── /users/:id/edit      └── <UserFormPage mode="edit" />
 │        │
 │        ├── /profile            → <UserProfilePage />  (all roles)
 │        │
 │        ├── /departments        → <RoleRoute roles={['ADMIN','MANAGER']} />
 │        │   │                        └── <DepartmentListPage />
 │        │   ├── /departments/new     └── <DepartmentFormPage mode="create" />
 │        │   ├── /departments/:id     └── <DepartmentDetailPage />
 │        │   └── /departments/:id/edit └── <DepartmentFormPage mode="edit" />
 │        │
 │        ├── /roles              → <RoleRoute roles={['ADMIN']} />
 │        │   │                        └── <RoleListPage />
 │        │   ├── /roles/new           └── <RoleFormPage mode="create" />
 │        │   └── /roles/:id/edit      └── <RoleFormPage mode="edit" />
 │        │
 │        ├── /reports            → <RoleRoute roles={['ADMIN','MANAGER']} />
 │        │                            └── <ReportsPage />
 │        │
 │        ├── /notifications      → <NotificationsPage />  (all roles)
 │        │
 │        ├── /activity-logs      → <RoleRoute roles={['ADMIN']} />
 │        │                            └── <ActivityLogsPage />
 │        │
 │        └── /settings           → <SettingsPage />  (all roles)
 │
 ├── /unauthorized                → <UnauthorizedPage />
 └── *                            → <NotFoundPage />
```

---

## 3. Layout Components

### AppLayout.jsx
```
<div class="flex h-screen bg-gray-50 dark:bg-gray-900">
  <Sidebar />                     ← fixed left panel (w-64)
  <div class="flex-1 flex flex-col overflow-hidden">
    <Navbar />                    ← top bar (h-16)
    <main class="flex-1 overflow-y-auto p-6">
      <Outlet />                  ← page content renders here
    </main>
  </div>
</div>
```

### Sidebar.jsx
```
Props: none (reads from AuthContext)
State: collapsed (boolean)

<aside>
  ├── Logo + App Name
  ├── <NavItem icon=<FaTachometerAlt> to="/dashboard" label="Dashboard" />
  ├── <NavItem icon=<FaUsers> to="/users" label="Users" roles={['ADMIN']} />
  ├── <NavItem icon=<FaBuilding> to="/departments" label="Departments" roles={['ADMIN','MANAGER']} />
  ├── <NavItem icon=<FaShield> to="/roles" label="Roles & Permissions" roles={['ADMIN']} />
  ├── <NavItem icon=<FaChartBar> to="/reports" label="Reports" roles={['ADMIN','MANAGER']} />
  ├── <NavItem icon=<FaBell> to="/notifications" label="Notifications" badge={unreadCount} />
  ├── <NavItem icon=<FaHistory> to="/activity-logs" label="Activity Logs" roles={['ADMIN']} />
  ├── <NavItem icon=<FaCog> to="/settings" label="Settings" />
  └── <LogoutButton />
</aside>
```

### Navbar.jsx
```
Props: none (reads from AuthContext)

<header>
  ├── <HamburgerButton />         ← toggles sidebar collapse
  ├── <PageTitle />               ← current route name
  ├── <div class="ml-auto flex items-center gap-4">
  │     ├── <ThemeToggle />       ← sun/moon icon
  │     ├── <NotificationBell unreadCount={n} />  ← links to /notifications
  │     └── <UserMenu />          ← avatar + dropdown: Profile, Settings, Logout
  └── </div>
```

---

## 4. Common Components

### Button.jsx
```
Props:
  variant: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'
  size:    'sm' | 'md' | 'lg'
  loading: boolean
  disabled: boolean
  icon:    ReactNode (optional, renders before label)
  onClick: fn
  type:    'button' | 'submit' | 'reset'

Renders: <button> with Tailwind class map per variant + loading spinner
```

### Input.jsx
```
Props:
  label:       string
  name:        string
  type:        'text' | 'email' | 'password' | 'tel' | 'number' | 'date'
  placeholder: string
  error:       string | undefined  ← from react-hook-form fieldState.error
  register:    fn  ← from react-hook-form
  disabled:    boolean
  required:    boolean

Renders: <label> + <input> + <p class="text-red-500"> for error
```

### Select.jsx
```
Props:
  label:   string
  name:    string
  options: Array<{ value: string|number, label: string }>
  error:   string | undefined
  register: fn
  disabled: boolean

Renders: <label> + <select> + <option> per item + error message
```

### Modal.jsx
```
Props:
  isOpen:   boolean
  onClose:  fn
  title:    string
  size:     'sm' | 'md' | 'lg' | 'xl'
  children: ReactNode

Renders: backdrop + centered dialog + header + scrollable body + footer slot
Uses: React portal (ReactDOM.createPortal)
Accessibility: role="dialog", aria-modal, focus trap, Escape key close
```

### ConfirmDialog.jsx
```
Props:
  isOpen:        boolean
  onClose:       fn
  onConfirm:     fn
  title:         string
  message:       string
  confirmLabel:  string (default "Confirm")
  variant:       'danger' | 'warning' (default 'danger')
  loading:       boolean

Renders: <Modal> with two-button footer (Cancel + Confirm)
```

### Badge.jsx
```
Props:
  value: string
  type:  'status' | 'role' | 'type'

Color map:
  status: active→green, inactive→gray, suspended→red
  role:   ADMIN→purple, MANAGER→blue, EMPLOYEE→teal
  type:   info→blue, success→green, warning→yellow, error→red
```

### Pagination.jsx
```
Props:
  page:         number
  totalPages:   number
  total:        number
  limit:        number
  onPageChange: fn(newPage)
  onLimitChange: fn(newLimit)

Renders: Prev / [1] [2] ... [n] / Next + "Showing X-Y of Z records"
```

### DataTable.jsx
```
Props:
  columns: Array<{
    key:       string,
    header:    string,
    sortable:  boolean,
    render:    fn(row) → ReactNode  (optional custom cell renderer)
    width:     string (optional)
  }>
  data:          Array<object>
  loading:       boolean
  selectable:    boolean
  onSort:        fn(column, direction)
  sortBy:        string
  sortOrder:     'asc' | 'desc'
  selectedIds:   Array<number>
  onSelectChange: fn(ids)
  emptyMessage:  string

Renders:
  ├── <thead> with sortable column headers + select-all checkbox
  ├── <tbody> with rows + per-row checkbox + custom cell renderers
  ├── Loading skeleton rows when loading=true
  └── <EmptyState> when data=[] and loading=false
```

### SearchInput.jsx
```
Props:
  value:       string
  onChange:    fn(value)
  placeholder: string
  debounceMs:  number (default 400)

Internally uses useDebounce hook before calling onChange.
```

### Skeleton.jsx
```
Props:
  lines:  number (default 1)
  height: string (Tailwind class, default "h-4")
  width:  string (Tailwind class, default "w-full")

Renders: animated pulse gray bars
```

### Avatar.jsx
```
Props:
  src:  string | null
  name: string
  size: 'xs' | 'sm' | 'md' | 'lg'

Renders: <img> if src set, else colored circle with initials from name
```

### EmptyState.jsx
```
Props:
  icon:    ReactNode
  title:   string
  message: string
  action:  { label: string, onClick: fn } (optional)

Renders: centered icon + heading + subtext + optional call-to-action button
```

---

## 5. Form Components

### UserForm.jsx
```
Props:
  mode:          'create' | 'edit'
  initialValues: object | null
  onSubmit:      fn(formData)
  loading:       boolean
  departments:   Array<{id, name}>
  roles:         Array<{id, name}>

Fields:
  ├── name (Input)
  ├── email (Input type=email)
  ├── phone (Input type=tel)
  ├── password (Input type=password) — required only on create
  ├── confirmPassword (Input) — required only on create
  ├── department_id (Select)
  ├── role_id (Select) — hidden for non-admin
  ├── status (Select) — hidden for non-admin
  └── profile_image (file input with preview)

Validation: Zod schema via @hookform/resolvers/zod
```

### DepartmentForm.jsx
```
Props: mode, initialValues, onSubmit, loading, managers (array of users with MANAGER role)

Fields:
  ├── name (Input)
  ├── code (Input — uppercase enforced)
  ├── description (Textarea)
  ├── manager_id (Select — optional)
  └── status (Select)
```

### RoleForm.jsx
```
Props: mode, initialValues, onSubmit, loading, permissions (grouped by module)

Fields:
  ├── name (Input)
  ├── description (Textarea)
  └── permissions (checkbox grid grouped by module)
      e.g. USERS module: [users:read] [users:write] [users:delete]
           DEPARTMENTS: [departments:read] [departments:write] ...
```

---

## 6. Page Components

### DashboardPage.jsx
```
State: stats, userGrowth, deptStats, recentActivities, loading flags

Layout:
  ├── <StatsGrid>                     ← 6 stat cards in a 3-col grid
  │    ├── StatCard: Total Users
  │    ├── StatCard: Active Users
  │    ├── StatCard: Inactive Users
  │    ├── StatCard: Total Departments
  │    ├── StatCard: Total Managers
  │    └── StatCard: New This Month
  │
  ├── <div class="grid grid-cols-2 gap-6 mt-6">
  │    ├── UserGrowthChart          ← Recharts LineChart (6-month registration trend)
  │    └── StatusPieChart           ← Recharts PieChart (active/inactive/suspended)
  │
  ├── <div class="grid grid-cols-2 gap-6 mt-6">
  │    ├── DepartmentBarChart       ← Recharts BarChart (employees per dept)
  │    └── RecentActivityFeed       ← scrollable list of last 10 activity logs
  └── </div>
```

### UserListPage.jsx
```
State: users, pagination, filters, selectedIds, loading

Layout:
  ├── Page Header: "Users" title + "Add User" button
  ├── Filter Bar:
  │    ├── <SearchInput placeholder="Search name, email, ID..." />
  │    ├── <Select: Department filter />
  │    ├── <Select: Role filter />
  │    ├── <Select: Status filter />
  │    └── <Button: Clear Filters />
  │
  ├── Bulk Action Bar (visible when selectedIds.length > 0):
  │    ├── "X users selected"
  │    ├── <Button: Set Active />
  │    ├── <Button: Set Inactive />
  │    └── <Button: Deselect All />
  │
  ├── Export Bar:
  │    ├── <Button: Export CSV />
  │    ├── <Button: Export Excel />
  │    └── <Button: Export PDF />
  │
  ├── <UserTable
  │      columns: [checkbox, employee_id, name, email, department, role, status, created_at, actions]
  │      data: users
  │      loading: loading
  │      selectable: true
  │      onSort: handleSort
  │   />
  │
  └── <Pagination ... />
```

### UserDetailPage.jsx
```
State: user, loading

Layout:
  ├── Breadcrumb: Dashboard > Users > {user.name}
  ├── Profile Header: avatar, name, employee_id, role badge, status badge
  ├── Info Grid (2 columns):
  │    ├── Email, Phone
  │    ├── Department, Role
  │    ├── Status, Created At
  │    └── Last Updated
  ├── Action Buttons (admin only): Edit, Change Status, Delete
  └── Activity History (last 5 logs involving this user)
```

### UserFormPage.jsx
```
State: loading, departments, roles

On mount: fetch departments + roles lists (for selects)
On edit mode: fetch user by :id, pre-populate form

Layout:
  ├── Breadcrumb
  ├── Page title: "Add User" | "Edit User"
  └── <Card>
       └── <UserForm ... />
```

### DepartmentListPage.jsx
```
Layout mirrors UserListPage:
  ├── Search + Status filter
  ├── <DepartmentTable columns: [name, code, manager, employee_count, status, created_at, actions] />
  └── <Pagination />
```

### RoleListPage.jsx
```
Layout:
  ├── Page Header: "Roles & Permissions" + "Add Role" button
  └── Role Cards Grid (3 per row):
       └── RoleCard:
            ├── Role name + system badge
            ├── Description
            ├── Permission tags (grouped by module)
            ├── User count
            └── Edit / Delete buttons (delete disabled for system roles)
```

### ReportsPage.jsx
```
Layout (tabbed interface):
  ├── Tab: User Report
  │    ├── Filter panel: same as UserList filters + date range
  │    ├── Summary stats
  │    ├── Preview table (first 20 rows)
  │    └── Export buttons: CSV, Excel, PDF
  │
  ├── Tab: Department Report
  │    ├── Summary table (all departments)
  │    └── Export buttons
  │
  └── Tab: Activity Report
       ├── Filter: module, action, date range
       ├── Activity log table
       └── Export buttons
```

### NotificationsPage.jsx
```
Layout:
  ├── Page Header + "Mark All Read" button
  └── Notification list:
       └── NotificationItem:
            ├── Type icon (colored by type)
            ├── Title + Message
            ├── Timestamp
            └── Unread dot indicator
```

### SettingsPage.jsx
```
Layout (tabbed):
  ├── Tab: Profile Settings
  │    └── <UserForm mode="edit" restricted fields />
  └── Tab: Security
       ├── Change Password form
       └── Active sessions info
```

### ActivityLogsPage.jsx
```
Layout:
  ├── Filter Bar: module select, action select, date range, search
  ├── <DataTable columns: [performer, action, module, description, ip, timestamp] />
  └── <Pagination />
```

---

## 7. Axios Service Layer

### axiosInstance.js
```javascript
// Base config
baseURL: import.meta.env.VITE_API_BASE_URL
withCredentials: true  // sends cookies with every request

// Request interceptor: attach accessToken from memory
// Response interceptor:
//   on 401: call /api/auth/refresh, update accessToken, retry original request
//   on other errors: reject with error
```

### Service Functions (all return response.data)
```
authService.js
  login(email, password)       → POST /api/auth/login
  register(data)               → POST /api/auth/register
  logout()                     → POST /api/auth/logout
  refresh()                    → POST /api/auth/refresh
  forgotPassword(email)        → POST /api/auth/forgot-password
  resetPassword(token, pw, cpw)→ POST /api/auth/reset-password

userService.js
  getUsers(params)             → GET  /api/users?...
  getUserById(id)              → GET  /api/users/:id
  createUser(formData)         → POST /api/users  (multipart)
  updateUser(id, formData)     → PUT  /api/users/:id
  deleteUser(id)               → DELETE /api/users/:id
  updateStatus(id, status)     → PATCH /api/users/:id/status
  restoreUser(id)              → PATCH /api/users/:id/restore
  bulkUpdateStatus(ids, status)→ PATCH /api/users/bulk-status
  exportUsers(params, format)  → GET  /api/reports/users?format=csv|excel|pdf

departmentService.js
  getDepartments(params)       → GET  /api/departments?...
  getDepartmentById(id)        → GET  /api/departments/:id
  createDepartment(data)       → POST /api/departments
  updateDepartment(id, data)   → PUT  /api/departments/:id
  deleteDepartment(id)         → DELETE /api/departments/:id

roleService.js
  getRoles()                   → GET  /api/roles
  getRoleById(id)              → GET  /api/roles/:id
  createRole(data)             → POST /api/roles
  updateRole(id, data)         → PUT  /api/roles/:id
  deleteRole(id)               → DELETE /api/roles/:id

dashboardService.js
  getStatistics()              → GET /api/dashboard/statistics
  getUserGrowth(months)        → GET /api/dashboard/user-growth
  getDepartmentStats()         → GET /api/dashboard/department-statistics
  getRecentActivities(limit)   → GET /api/dashboard/recent-activities

notificationService.js
  getNotifications(params)     → GET /api/notifications
  markRead(id)                 → PATCH /api/notifications/:id/read
  markAllRead()                → PATCH /api/notifications/read-all
```

---

## 8. State Management Strategy

| Data type        | Where stored          | Why                                              |
|------------------|-----------------------|--------------------------------------------------|
| Authenticated user | AuthContext         | Needed across the entire app                     |
| Access token     | Closure variable (module-level in axiosInstance) | Not in localStorage; not in state tree |
| Theme preference | ThemeContext + localStorage | Persist across reloads                   |
| Page data (users list, etc.) | Local component state (useState) | Server is source of truth — no stale cache |
| Form state       | react-hook-form      | Optimized for forms                              |
| Toast messages   | react-hot-toast      | Global, ephemeral                                |

No Redux or Zustand — the app complexity is well-served by Context + local state.

---

## 9. Custom Hooks

```
useAuth()
  Returns: { user, login, logout, loading }
  Source: AuthContext

useTheme()
  Returns: { theme, toggleTheme }
  Source: ThemeContext

useDebounce(value, delay = 400)
  Returns: debouncedValue
  Used by: SearchInput, UserListPage

usePagination(initialPage = 1, initialLimit = 10)
  Returns: { page, limit, setPage, setLimit, resetPage }
  Used by: all list pages

usePermission(roles)
  Returns: boolean — true if current user's role is in the roles array
  Used by: conditional rendering of action buttons

useConfirm()
  Returns: { isOpen, message, confirm, cancel, openConfirm(msg, onConfirm) }
  Used by: delete / restore / status-change actions
```

---

## 10. Validation Schemas (Zod — shared shape, used on FE)

```javascript
// loginSchema
{ email: z.string().email(), password: z.string().min(1) }

// registerSchema
{
  name: z.string().min(2).max(150),
  email: z.string().email(),
  phone: z.string().regex(/^\+?[\d\s\-().]{7,20}$/).optional(),
  password: z.string()
    .min(8)
    .regex(/[A-Z]/, "one uppercase")
    .regex(/[a-z]/, "one lowercase")
    .regex(/\d/, "one digit")
    .regex(/[^A-Za-z0-9]/, "one special char"),
  confirmPassword: z.string()
}.refine(d => d.password === d.confirmPassword, {
  message: "Passwords do not match", path: ["confirmPassword"]
})

// createUserSchema extends registerSchema + department_id, role_id, status

// departmentSchema
{
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(20).toUpperCase(),
  description: z.string().optional(),
  manager_id: z.number().int().positive().optional(),
  status: z.enum(["active","inactive"])
}

// roleSchema
{
  name: z.string().min(2).max(50),
  description: z.string().optional(),
  permission_ids: z.array(z.number().int().positive())
}
```
