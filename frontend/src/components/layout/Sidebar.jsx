import { NavLink, useNavigate } from 'react-router-dom';
import {
  FiGrid, FiUsers, FiBriefcase, FiShield, FiBarChart2,
  FiBell, FiActivity, FiSettings, FiLogOut, FiChevronLeft, FiClock, FiFileText, FiCheckSquare, FiGitBranch, FiUser,
} from 'react-icons/fi';

import { useAuth }  from '../../context/AuthContext';
import { logout as logoutService } from '../../services/authService';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/dashboard',      icon: FiGrid,      label: 'Dashboard',         roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/users',          icon: FiUsers,     label: 'Users',             roles: ['ADMIN','MANAGER'] },
  { to: '/departments',    icon: FiBriefcase, label: 'Departments',       roles: ['ADMIN','MANAGER'] },
  { to: '/organization',   icon: FiGitBranch, label: 'Org Chart',          roles: ['ADMIN','MANAGER'] },
  { to: '/roles',          icon: FiShield,    label: 'Roles & Permissions', roles: ['ADMIN'] },
  { to: '/attendance',     icon: FiClock,      label: 'Attendance',        roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/leave',          icon: FiFileText,  label: 'Leave',             roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/tasks',          icon: FiCheckSquare, label: 'Tasks',           roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/reports',        icon: FiBarChart2, label: 'Reports',           roles: ['ADMIN','MANAGER'] },
  { to: '/notifications',  icon: FiBell,      label: 'Notifications',     roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/activity-logs',  icon: FiActivity,  label: 'Activity Logs',     roles: ['ADMIN'] },
  { to: '/profile',        icon: FiUser,      label: 'My Profile',        roles: ['ADMIN','MANAGER','EMPLOYEE'] },
  { to: '/settings',       icon: FiSettings,  label: 'Settings',          roles: ['ADMIN','MANAGER','EMPLOYEE'] },
];

export default function Sidebar({ isOpen, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await logoutService(); } catch { /* ignore */ }
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const visible = NAV.filter(n => !user || n.roles.includes(user.role));

  return (
    <aside className={`${isOpen ? 'w-64' : 'w-16'} bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-all duration-300 flex-shrink-0`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-gray-200 dark:border-gray-800">
        <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center text-white font-bold flex-shrink-0">E</div>
        {isOpen && <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">Enterprise Portal</span>}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {visible.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${!isOpen ? 'justify-center' : ''}`}
            title={!isOpen ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {isOpen && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 dark:border-gray-800 p-2 space-y-1">
        <button
          onClick={handleLogout}
          className={`sidebar-link w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 ${!isOpen ? 'justify-center' : ''}`}
          title={!isOpen ? 'Logout' : undefined}
        >
          <FiLogOut size={18} className="flex-shrink-0" />
          {isOpen && <span>Logout</span>}
        </button>
        <button onClick={onToggle}
          className={`sidebar-link w-full ${!isOpen ? 'justify-center' : 'justify-end'}`}
        >
          <FiChevronLeft size={18} className={`flex-shrink-0 transition-transform ${!isOpen ? 'rotate-180' : ''}`} />
          {isOpen && <span className="text-xs text-gray-400">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
