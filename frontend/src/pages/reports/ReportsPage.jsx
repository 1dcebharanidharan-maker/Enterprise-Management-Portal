import { useEffect, useState } from 'react';
import { FiDownload, FiRefreshCw } from 'react-icons/fi';
import { getUserReport, getDepartmentReport, getActivityReport } from '../../services/reportService';
import { getDepartments } from '../../services/departmentService';
import { getRoles }       from '../../services/roleService';
import Button      from '../../components/common/Button';
import SearchInput from '../../components/common/SearchInput';
import Select      from '../../components/common/Select';
import DataTable   from '../../components/tables/DataTable';
import Badge       from '../../components/common/Badge';
import Skeleton    from '../../components/common/Skeleton';
import { exportToCSV, exportToExcel, exportToPDF } from '../../utils/exportUtils';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { USER_STATUS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const TABS = ['Users', 'Departments', 'Activity'];

export default function ReportsPage() {
  const { user }    = useAuth();
  const isAdmin     = user?.role === 'ADMIN';
  const [tab,       setTab]       = useState('Users');
  const [records,   setRecords]   = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [search,    setSearch]    = useState('');
  const [status,    setStatus]    = useState('');
  const [depts,     setDepts]     = useState([]);
  const [roles,     setRoles]     = useState([]);
  const [deptFilt,  setDeptFilt]  = useState('');
  const [roleFilt,  setRoleFilt]  = useState('');
  const [from,      setFrom]      = useState('');
  const [to,        setTo]        = useState('');
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    getDepartments({ limit: 100 }).then(r => setDepts(r.data || [])).catch(() => {});
    if (isAdmin) {
      getRoles().then(r => setRoles(r.data || [])).catch(() => {});
    }
  }, [isAdmin]);

  const statusOptions = USER_STATUS.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
  const deptOptions   = depts.map(d => ({ value: d.id, label: d.name }));
  const roleOptions   = roles.map(r => ({ value: r.id, label: r.name }));

  const generate = async () => {
    setLoading(true);
    try {
      let res;
      if (tab === 'Users') {
        res = await getUserReport({ search, status: status || undefined, department: deptFilt || undefined, role: roleFilt || undefined, from: from || undefined, to: to || undefined });
      } else if (tab === 'Departments') {
        res = await getDepartmentReport();
      } else {
        res = await getActivityReport({ from: from || undefined, to: to || undefined });
      }
      setRecords(res.data?.records || []);
      setGenerated(true);
      toast.success(`${res.data?.total_records ?? (res.data?.records?.length ?? 0)} records generated`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  // ── Column definitions ────────────────────────────────────────────────────
  const userCols = [
    { key: 'employee_id', header: 'ID',         sortable: false },
    { key: 'name',        header: 'Name',        sortable: false },
    { key: 'email',       header: 'Email',       sortable: false },
    { key: 'department',  header: 'Department',  sortable: false, render: r => r.department || '—' },
    { key: 'role',        header: 'Role',        sortable: false, render: r => <Badge value={r.role} type="role" /> },
    { key: 'status',      header: 'Status',      sortable: false, render: r => <Badge value={r.status} type="status" /> },
    { key: 'created_at',  header: 'Joined',      sortable: false, render: r => formatDate(r.created_at) },
  ];

  const deptCols = [
    { key: 'name',           header: 'Department',  sortable: false },
    { key: 'code',           header: 'Code',        sortable: false },
    { key: 'manager',        header: 'Manager',     sortable: false, render: r => r.manager || '—' },
    { key: 'employee_count', header: 'Total',       sortable: false },
    { key: 'active_count',   header: 'Active',      sortable: false },
    { key: 'inactive_count', header: 'Inactive',    sortable: false },
    { key: 'status',         header: 'Status',      sortable: false, render: r => <Badge value={r.status} type="status" /> },
  ];

  const actCols = [
    { key: 'performer',    header: 'Performed By', sortable: false },
    { key: 'action',       header: 'Action',       sortable: false },
    { key: 'module',       header: 'Module',       sortable: false },
    { key: 'description',  header: 'Description',  sortable: false },
    { key: 'created_at',   header: 'Date',         sortable: false, render: r => formatDateTime(r.created_at) },
  ];

  const activeCols = tab === 'Users' ? userCols : tab === 'Departments' ? deptCols : actCols;

  // ── Export helpers ─────────────────────────────────────────────────────────
  const flattenRecord = (r) => {
    if (tab === 'Users')       return { ID: r.employee_id, Name: r.name, Email: r.email, Department: r.department || '', Role: r.role, Status: r.status, Joined: formatDate(r.created_at) };
    if (tab === 'Departments') return { Department: r.name, Code: r.code, Manager: r.manager || '', Total: r.employee_count, Active: r.active_count, Inactive: r.inactive_count, Status: r.status };
    return { Performer: r.performer, Action: r.action, Module: r.module, Description: r.description, Date: formatDateTime(r.created_at) };
  };

  const fname = `${tab.toLowerCase()}-report`;
  const title = `${tab} Report — ${new Date().toLocaleDateString()}`;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Reports</h1>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {TABS.filter(t => t !== 'Activity' || isAdmin).map(t => (
          <button key={t} onClick={() => { setTab(t); setRecords([]); setGenerated(false); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-end">
        {tab === 'Users' && (
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search users..." />
            {isAdmin && (
              <>
                <Select name="deptF" options={deptOptions} value={deptFilt} onChange={e => setDeptFilt(e.target.value)} placeholder="All Departments" className="w-44" />
                <Select name="roleF" options={roleOptions} value={roleFilt} onChange={e => setRoleFilt(e.target.value)} placeholder="All Roles"       className="w-36" />
              </>
            )}
            <Select name="statusF" options={statusOptions} value={status}    onChange={e => setStatus(e.target.value)}    placeholder="All Statuses"    className="w-36" />
          </>
        )}
        {tab !== 'Departments' && (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">From</label>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)}
                className="input-base w-40" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">To</label>
              <input type="date" value={to} onChange={e => setTo(e.target.value)}
                className="input-base w-40" />
            </div>
          </>
        )}
        <Button icon={<FiRefreshCw size={14}/>} onClick={generate} loading={loading}>Generate Report</Button>
      </div>

      {/* Results */}
      {loading ? (
        <div className="card p-6"><Skeleton lines={8} height="h-6" /></div>
      ) : generated ? (
        <>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-gray-500">{records.length} records</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={() => exportToCSV(records.map(flattenRecord),   `${fname}.csv`)}>CSV</Button>
              <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={() => exportToExcel(records.map(flattenRecord), `${fname}.xlsx`)}>Excel</Button>
              <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={() => exportToPDF(activeCols, records, title,   `${fname}.pdf`)}>PDF</Button>
            </div>
          </div>
          <div className="card overflow-hidden">
            <DataTable columns={activeCols} data={records} loading={false} emptyMessage="No records match the selected filters" />
          </div>
        </>
      ) : (
        <div className="card p-10 text-center">
          <p className="text-gray-400">Configure filters above and click <strong>Generate Report</strong> to view data.</p>
        </div>
      )}
    </div>
  );
}
