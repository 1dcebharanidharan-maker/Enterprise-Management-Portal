export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const ROLES = { ADMIN: 'ADMIN', MANAGER: 'MANAGER', EMPLOYEE: 'EMPLOYEE' };

export const USER_STATUS = ['active', 'inactive', 'suspended'];
export const DEPT_STATUS  = ['active', 'inactive'];

export const STATUS_COLORS = {
  active:    'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  inactive:  'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  suspended: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

export const ROLE_COLORS = {
  ADMIN:    'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  MANAGER:  'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  EMPLOYEE: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400',
};

export const NOTIF_COLORS = {
  info:    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  error:   'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};
