import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute  from './ProtectedRoute';
import RoleRoute       from './RoleRoute';
import AppLayout       from '../components/layout/AppLayout';

// Auth pages
import LoginPage          from '../pages/auth/LoginPage';
import RegisterPage       from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage  from '../pages/auth/ResetPasswordPage';
import VerifyEmailPage    from '../pages/auth/VerifyEmailPage';

// App pages
import DashboardPage       from '../pages/dashboard/DashboardPage';
import UserListPage        from '../pages/users/UserListPage';
import UserDetailPage      from '../pages/users/UserDetailPage';
import UserFormPage        from '../pages/users/UserFormPage';
import UserProfilePage     from '../pages/users/UserProfilePage';
import DepartmentListPage  from '../pages/departments/DepartmentListPage';
import DepartmentFormPage  from '../pages/departments/DepartmentFormPage';
import RoleListPage        from '../pages/roles/RoleListPage';
import RoleFormPage        from '../pages/roles/RoleFormPage';
import ReportsPage         from '../pages/reports/ReportsPage';
import AttendancePage      from '../pages/attendance/AttendancePage';
import LeavePage           from '../pages/attendance/LeavePage';
import TasksPage           from '../pages/tasks/TasksPage';
import OrgChartPage        from '../pages/organization/OrgChartPage';
import NotificationsPage   from '../pages/notifications/NotificationsPage';
import SettingsPage        from '../pages/settings/SettingsPage';
import ActivityLogsPage    from '../pages/activity-logs/ActivityLogsPage';
import UnauthorizedPage    from '../pages/UnauthorizedPage';
import NotFoundPage        from '../pages/NotFoundPage';

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/register"        element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password"  element={<ResetPasswordPage />} />
      <Route path="/verify-email"    element={<VerifyEmailPage />} />

      {/* Protected */}
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />

        <Route path="dashboard" element={<DashboardPage />} />

        {/* Users — ADMIN & MANAGER (backend scopes MANAGER to own department) */}
        <Route path="users" element={<RoleRoute roles={['ADMIN','MANAGER']}><UserListPage /></RoleRoute>} />
        <Route path="users/new" element={<RoleRoute roles={['ADMIN']}><UserFormPage mode="create" /></RoleRoute>} />
        <Route path="users/:id" element={<RoleRoute roles={['ADMIN','MANAGER','EMPLOYEE']}><UserDetailPage /></RoleRoute>} />
        <Route path="users/:id/edit" element={<RoleRoute roles={['ADMIN']}><UserFormPage mode="edit" /></RoleRoute>} />

        {/* Own profile — all roles */}
        <Route path="profile" element={<UserProfilePage />} />

        {/* Departments */}
        <Route path="departments" element={<RoleRoute roles={['ADMIN','MANAGER']}><DepartmentListPage /></RoleRoute>} />
        <Route path="departments/new" element={<RoleRoute roles={['ADMIN']}><DepartmentFormPage mode="create" /></RoleRoute>} />
        <Route path="departments/:id/edit" element={<RoleRoute roles={['ADMIN']}><DepartmentFormPage mode="edit" /></RoleRoute>} />

        {/* Roles */}
        <Route path="roles" element={<RoleRoute roles={['ADMIN']}><RoleListPage /></RoleRoute>} />
        <Route path="roles/new" element={<RoleRoute roles={['ADMIN']}><RoleFormPage mode="create" /></RoleRoute>} />
        <Route path="roles/:id/edit" element={<RoleRoute roles={['ADMIN']}><RoleFormPage mode="edit" /></RoleRoute>} />

        {/* Reports */}
        <Route path="reports" element={<RoleRoute roles={['ADMIN','MANAGER']}><ReportsPage /></RoleRoute>} />

        {/* Notifications — all roles */}
        <Route path="notifications" element={<NotificationsPage />} />

        {/* Attendance — all roles */}
        <Route path="attendance" element={<AttendancePage />} />

        {/* Leave — all roles (approval actions role-gated in page) */}
        <Route path="leave" element={<LeavePage />} />

        {/* Tasks — all roles (assignment gated in page/API) */}
        <Route path="tasks" element={<TasksPage />} />

        {/* Org chart — ADMIN/MANAGER */}
        <Route path="organization" element={<RoleRoute roles={['ADMIN','MANAGER']}><OrgChartPage /></RoleRoute>} />

        {/* Activity Logs — ADMIN only */}
        <Route path="activity-logs" element={<RoleRoute roles={['ADMIN']}><ActivityLogsPage /></RoleRoute>} />

        {/* Settings — all roles */}
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*"             element={<NotFoundPage />} />
    </Routes>
  );
}
