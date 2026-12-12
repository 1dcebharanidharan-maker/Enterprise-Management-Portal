import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiUserCheck, FiUserX, FiBriefcase, FiShield, FiTrendingUp, FiClock, FiFileText, FiCheckSquare, FiBell, FiUser } from 'react-icons/fi';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { getStatistics, getUserGrowth, getDepartmentStatistics, getRecentActivities } from '../../services/dashboardService';
import Skeleton from '../../components/common/Skeleton';
import { formatTimeAgo } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import useSocket from '../../hooks/useSocket';

const PIE_COLORS = ['#22c55e','#6b7280','#ef4444'];

function StatCard({ icon: Icon, label, value, color, loading }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${color}`}><Icon size={22} /></div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        {loading ? <Skeleton height="h-7" width="w-16" className="mt-1" /> : <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value ?? 0}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user }     = useAuth();
  const isAdmin      = user?.role === 'ADMIN';
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [stats,    setStats]    = useState(null);
  const [growth,   setGrowth]   = useState([]);
  const [deptData, setDeptData] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading,  setLoading]  = useState(true);

  // Live activity feed via Socket.io (admin only)
  const handleActivityNew = useCallback((payload) => {
    setActivity(prev => [payload, ...prev].slice(0, 10));
    // Also refresh stats since a new action usually changes user/dept counts
    getStatistics().then(r => setStats(r.data)).catch(() => {});
  }, []);

  useSocket(isAdmin ? user : null, { onActivityNew: handleActivityNew });

  useEffect(() => {
    if (!isPrivileged) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const [sRes, gRes, dRes, aRes] = await Promise.allSettled([
          getStatistics(),
          getUserGrowth(6),
          getDepartmentStatistics(),
          isAdmin ? getRecentActivities(10) : Promise.resolve({ data: [] }),
        ]);

        if (sRes.status === 'fulfilled') setStats(sRes.value.data);
        if (gRes.status === 'fulfilled') setGrowth(gRes.value.data || []);
        if (dRes.status === 'fulfilled') setDeptData(dRes.value.data || []);
        if (aRes.status === 'fulfilled') setActivity(aRes.value.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAdmin, isPrivileged]);

  if (!isPrivileged) {
    const shortcuts = [
      { to: '/profile',       icon: FiUser,        title: 'My Profile',     desc: 'View and update your personal details', color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
      { to: '/attendance',    icon: FiClock,       title: 'Attendance',     desc: 'Check in, check out, and view logs',    color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' },
      { to: '/leave',         icon: FiFileText,    title: 'Leave Requests', desc: 'Apply for leave or track requests',     color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' },
      { to: '/tasks',         icon: FiCheckSquare, title: 'My Tasks',       desc: 'Manage assigned tasks and status',      color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
      { to: '/notifications', icon: FiBell,        title: 'Notifications',  desc: 'View recent alerts and updates',        color: 'bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400' },
    ];
    return (
      <div className="space-y-6">
        <div className="card p-6">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Welcome, {user?.name || user?.email}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Access your workspace tools below.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shortcuts.map(({ to, icon: Icon, title, desc, color }) => (
            <Link key={to} to={to} className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`p-3 rounded-xl ${color}`}><Icon size={22} /></div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">{title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const pieData = stats ? [
    { name: 'Active',    value: stats.active_users },
    { name: 'Inactive',  value: stats.inactive_users },
    { name: 'Suspended', value: stats.suspended_users },
  ].filter(item => item.value > 0) : [];

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={FiUsers}     label="Total Users"       value={stats?.total_users}         color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"   loading={loading} />
        <StatCard icon={FiUserCheck} label="Active Users"      value={stats?.active_users}        color="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" loading={loading} />
        <StatCard icon={FiUserX}     label="Inactive Users"    value={stats?.inactive_users}      color="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400"       loading={loading} />
        <StatCard icon={FiBriefcase} label="Total Departments" value={stats?.total_departments}   color="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" loading={loading} />
        <StatCard icon={FiShield}    label="Total Managers"    value={stats?.total_managers}      color="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" loading={loading} />
        <StatCard icon={FiTrendingUp} label="New This Month"   value={stats?.new_users_this_month} color="bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400"    loading={loading} />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">User Registration (Last 6 Months)</h2>
          {loading ? <Skeleton lines={8} height="h-6" /> : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={growth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} name="New Users" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Status Pie */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">User Status Distribution</h2>
          {loading ? <Skeleton lines={8} height="h-6" /> : pieData.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-20">No user status data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Bar */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Employees by Department</h2>
          {loading ? <Skeleton lines={8} height="h-6" /> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="employee_count" fill="#2563eb" radius={[4,4,0,0]} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Activity */}
        {isAdmin && (
          <div className="card p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Recent Activity</h2>
            {loading ? <Skeleton lines={8} height="h-5" /> : (
              <div className="space-y-3 max-h-56 overflow-y-auto">
                {activity.map(a => (
                  <div key={a.id} className="flex items-start gap-3">
                    <div className="h-2 w-2 rounded-full bg-primary-500 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 dark:text-gray-300 truncate">{a.description}</p>
                      <p className="text-xs text-gray-400">{a.performer_name} · {formatTimeAgo(a.created_at)}</p>
                    </div>
                  </div>
                ))}
                {activity.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No recent activity</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
