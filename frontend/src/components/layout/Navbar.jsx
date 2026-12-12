import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiSun, FiMoon, FiBell, FiUser, FiSettings, FiLogOut } from 'react-icons/fi';
import { useAuth }     from '../../context/AuthContext';
import { useTheme }    from '../../context/ThemeContext';
import { logout as logoutService } from '../../services/authService';
import { getNotifications }         from '../../services/notificationService';
import useSocket from '../../hooks/useSocket';
import Avatar   from '../common/Avatar';
import toast    from 'react-hot-toast';

const PATH_LABELS = {
  '/dashboard':     'Dashboard',
  '/users':         'Users',
  '/departments':   'Departments',
  '/organization':  'Org Chart',
  '/roles':         'Roles & Permissions',
  '/reports':       'Reports',
  '/notifications': 'Notifications',
  '/attendance':     'Attendance',
  '/leave':          'Leave',
  '/tasks':         'Tasks',
  '/activity-logs': 'Activity Logs',
  '/settings':      'Settings',
  '/profile':       'My Profile',
};

export default function Navbar({ onMenuClick }) {
  const { user, logout }           = useAuth();
  const { theme, toggleTheme }     = useTheme();
  const location                   = useLocation();
  const navigate                   = useNavigate();
  const [userMenu,  setUserMenu]   = useState(false);
  const [unread,    setUnread]     = useState(0);

  const pageTitle = PATH_LABELS[location.pathname] || 'Enterprise Portal';

  // ── Initial unread count load ──────────────────────────────────────────────
  useEffect(() => {
    getNotifications({ limit: 1 })
      .then(res => setUnread(res.meta?.unread_count || 0))
      .catch(() => {});
  }, [location.pathname]);

  // ── Live notification handler ──────────────────────────────────────────────
  const handleLiveNotification = useCallback((payload) => {
    setUnread(prev => prev + 1);
    toast(
      `🔔 ${payload.title}`,
      {
        duration:   5000,
        icon:       payload.type === 'success' ? '✅' : payload.type === 'warning' ? '⚠️' : 'ℹ️',
        style:      { maxWidth: '340px' },
      }
    );
  }, []);

  // Connect Socket.io — only when user is logged in
  useSocket(user, { onNotification: handleLiveNotification });

  // Reset unread count when user visits notifications page
  useEffect(() => {
    if (location.pathname === '/notifications') setUnread(0);
  }, [location.pathname]);

  const handleLogout = async () => {
    try { await logoutService(); } catch { /* ignore */ }
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  return (
    <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center px-4 gap-4 flex-shrink-0">
      <button onClick={onMenuClick} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
        <FiMenu size={20} />
      </button>

      <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex-1">{pageTitle}</h1>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
          {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
        </button>

        {/* Notification bell with live badge */}
        <Link to="/notifications" className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
          <FiBell size={18} />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>

        {/* User menu */}
        <div className="relative">
          <button onClick={() => setUserMenu(m => !m)} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <Avatar name={user?.name} size="sm" />
            {user && (
              <div className="hidden sm:flex flex-col items-start">
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-tight">{user.name}</span>
                <span className="text-xs text-gray-500">{user.role}</span>
              </div>
            )}
          </button>

          {userMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setUserMenu(false)} />
              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-20 py-1">
                <Link to="/profile" onClick={() => setUserMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <FiUser size={16} /> My Profile
                </Link>
                <Link to="/settings" onClick={() => setUserMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <FiSettings size={16} /> Settings
                </Link>
                <hr className="my-1 border-gray-200 dark:border-gray-700" />
                <button onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-full">
                  <FiLogOut size={16} /> Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
