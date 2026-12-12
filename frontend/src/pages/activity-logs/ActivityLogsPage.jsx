import { useEffect, useState, useCallback } from 'react';
import { getActivityReport } from '../../services/reportService';
import DataTable   from '../../components/tables/DataTable';
import Pagination  from '../../components/common/Pagination';
import SearchInput from '../../components/common/SearchInput';
import Select      from '../../components/common/Select';
import usePagination from '../../hooks/usePagination';
import { formatDateTime } from '../../utils/formatters';
import toast from 'react-hot-toast';

const MODULE_OPTIONS = [
  { value: 'users',       label: 'Users' },
  { value: 'departments', label: 'Departments' },
  { value: 'roles',       label: 'Roles' },
  { value: 'auth',        label: 'Auth' },
  { value: 'attendance',  label: 'Attendance' },
  { value: 'leave',       label: 'Leave' },
  { value: 'tasks',       label: 'Tasks' },
];

const ACTION_OPTIONS = [
  { value: 'CREATE_USER',        label: 'Create User' },
  { value: 'UPDATE_USER',        label: 'Update User' },
  { value: 'DELETE_USER',        label: 'Delete User' },
  { value: 'RESTORE_USER',       label: 'Restore User' },
  { value: 'CHANGE_USER_STATUS', label: 'Change Status' },
  { value: 'CREATE_DEPARTMENT',  label: 'Create Department' },
  { value: 'UPDATE_DEPARTMENT',  label: 'Update Department' },
  { value: 'DELETE_DEPARTMENT',  label: 'Delete Department' },
  { value: 'CREATE_ROLE',        label: 'Create Role' },
  { value: 'CHECK_IN',           label: 'Check In' },
  { value: 'CHECK_OUT',          label: 'Check Out' },
  { value: 'MARK_ATTENDANCE',    label: 'Mark Attendance' },
  { value: 'APPROVE_LEAVE',      label: 'Approve Leave' },
  { value: 'REJECT_LEAVE',       label: 'Reject Leave' },
  { value: 'CREATE_TASK',        label: 'Create Task' },
  { value: 'UPDATE_TASK',        label: 'Update Task' },
  { value: 'DELETE_TASK',        label: 'Delete Task' },
  { value: 'USER_LOGIN',         label: 'Login' },
  { value: 'USER_LOGOUT',        label: 'Logout' },
];

export default function ActivityLogsPage() {
  const { page, limit, setPage, setLimit, resetPage } = usePagination(1, 25);
  const [logs,    setLogs]    = useState([]);
  const [meta,    setMeta]    = useState({});
  const [loading, setLoading] = useState(true);
  const [module,  setModule]  = useState('');
  const [action,  setAction]  = useState('');
  const [from,    setFrom]    = useState('');
  const [to,      setTo]      = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getActivityReport({
        page, limit,
        module: module || undefined,
        action: action || undefined,
        from:   from   || undefined,
        to:     to     || undefined,
      });
      setLogs(res.data?.records || []);
      setMeta({ total: res.data?.total_records, totalPages: Math.ceil((res.data?.total_records || 0) / limit) });
    } catch { toast.error('Failed to load activity logs'); }
    finally { setLoading(false); }
  }, [page, limit, module, action, from, to]);

  useEffect(() => { load(); }, [load]);

  const columns = [
    { key: 'performer',    header: 'Performed By', sortable: false },
    { key: 'affected_user',header: 'Affected User',sortable: false, render: r => r.affected_user || '—' },
    { key: 'action',       header: 'Action',       sortable: false, render: r => (
      <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 font-mono text-xs">{r.action}</span>
    )},
    { key: 'module',       header: 'Module',       sortable: false },
    { key: 'description',  header: 'Description',  sortable: false, render: r => (
      <span className="max-w-xs block truncate" title={r.description}>{r.description}</span>
    )},
    { key: 'ip_address',   header: 'IP',           sortable: false, render: r => r.ip_address || '—' },
    { key: 'created_at',   header: 'Timestamp',    sortable: false, render: r => formatDateTime(r.created_at) },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Activity Logs</h1>

      <div className="card p-4 flex flex-wrap gap-3 items-end">
        <Select name="mod" options={MODULE_OPTIONS} value={module} onChange={e => { setModule(e.target.value); resetPage(); }} placeholder="All Modules" className="w-40" />
        <Select name="act" options={ACTION_OPTIONS} value={action} onChange={e => { setAction(e.target.value); resetPage(); }} placeholder="All Actions" className="w-44" />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-500">From</label>
          <input type="date" value={from} onChange={e => { setFrom(e.target.value); resetPage(); }} className="input-base w-36" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-500">To</label>
          <input type="date" value={to} onChange={e => { setTo(e.target.value); resetPage(); }} className="input-base w-36" />
        </div>
        {(module || action || from || to) && (
          <button onClick={() => { setModule(''); setAction(''); setFrom(''); setTo(''); resetPage(); }}
            className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Clear</button>
        )}
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} data={logs} loading={loading} emptyMessage="No activity logs found" />
        <div className="border-t border-gray-200 dark:border-gray-700 px-4">
          <Pagination page={page} totalPages={meta.totalPages || 1} total={meta.total || 0}
            limit={limit} onPageChange={setPage} onLimitChange={setLimit} />
        </div>
      </div>
    </div>
  );
}
