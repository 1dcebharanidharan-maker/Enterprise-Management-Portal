import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiDownload } from 'react-icons/fi';
import { getUsers, deleteUser, updateUserStatus, restoreUser, bulkUpdateStatus } from '../../services/userService';
import { getDepartments } from '../../services/departmentService';
import { getRoles }       from '../../services/roleService';
import DataTable     from '../../components/tables/DataTable';
import Pagination    from '../../components/common/Pagination';
import SearchInput   from '../../components/common/SearchInput';
import Badge         from '../../components/common/Badge';
import Avatar        from '../../components/common/Avatar';
import Button        from '../../components/common/Button';
import Select        from '../../components/common/Select';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import usePagination from '../../hooks/usePagination';
import { formatDate } from '../../utils/formatters';
import { exportToCSV, exportToExcel, exportToPDF } from '../../utils/exportUtils';
import { USER_STATUS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function UserListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin  = user?.role === 'ADMIN';
  const { page, limit, setPage, setLimit, resetPage } = usePagination(1, 20);

  const [users,       setUsers]       = useState([]);
  const [meta,        setMeta]        = useState({});
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [deptFilter,  setDeptFilter]  = useState('');
  const [roleFilter,  setRoleFilter]  = useState('');
  const [statusFilter,setStatusFilter]= useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [sortBy,      setSortBy]      = useState('created_at');
  const [order,       setOrder]       = useState('desc');
  const [selectedIds, setSelectedIds] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles,       setRoles]       = useState([]);
  const [confirm,     setConfirm]     = useState({ open: false, type: '', userId: null, msg: '' });
  const [actionLoading, setActionLoading] = useState(false);

  const loadFilters = useCallback(async () => {
    try {
      const d = await getDepartments({ limit: 100 });
      setDepartments(d.data || []);
      if (isAdmin) {
        const r = await getRoles();
        setRoles(r.data || []);
      }
    } catch { /* ignore */ }
  }, [isAdmin]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUsers({
        page, limit, search, department: deptFilter || undefined,
        role: roleFilter || undefined, status: statusFilter || undefined,
        include_deleted: isAdmin && showDeleted ? 'true' : undefined,
        sortBy, order,
      });
      setUsers(res.data || []);
      setMeta(res.meta || {});
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [page, limit, search, deptFilter, roleFilter, statusFilter, isAdmin, showDeleted, sortBy, order]);

  useEffect(() => { loadFilters(); }, [loadFilters]);
  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleSort = (col) => {
    if (sortBy === col) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setOrder('asc'); }
    resetPage();
  };

  const handleSearch = (v) => { setSearch(v); resetPage(); };

  const openConfirm = (type, userId, msg) => setConfirm({ open: true, type, userId, msg });
  const closeConfirm = () => setConfirm({ open: false, type: '', userId: null, msg: '' });

  const handleConfirmAction = async () => {
    setActionLoading(true);
    try {
      const { type, userId } = confirm;
      if (type === 'delete')    { await deleteUser(userId, false);        toast.success('User deleted'); }
      if (type === 'permanent') { await deleteUser(userId, true);         toast.success('User permanently deleted'); }
      if (type === 'restore')   { await restoreUser(userId);              toast.success('User restored'); }
      if (type === 'inactive') { await updateUserStatus(userId,'inactive'); toast.success('Status updated'); }
      if (type === 'suspend')  { await updateUserStatus(userId,'suspended');toast.success('Status updated'); }
      loadUsers();
    } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    finally { setActionLoading(false); closeConfirm(); }
  };

  const handleBulk = async (status) => {
    if (!selectedIds.length) return;
    try {
      await bulkUpdateStatus(selectedIds, status);
      toast.success(`${selectedIds.length} users updated`);
      setSelectedIds([]);
      loadUsers();
    } catch (err) { toast.error(err.response?.data?.message || 'Bulk update failed'); }
  };

  const handleExportCSV   = () => exportToCSV(users.map(u => ({ ID: u.employee_id, Name: u.name, Email: u.email, Department: u.department||'', Role: u.role, Status: u.status, Joined: formatDate(u.created_at) })), 'users.csv');
  const handleExportExcel = () => exportToExcel(users.map(u => ({ ID: u.employee_id, Name: u.name, Email: u.email, Department: u.department||'', Role: u.role, Status: u.status, Joined: formatDate(u.created_at) })), 'users.xlsx');
  const handleExportPDF   = () => exportToPDF(
    [{ key:'employee_id',header:'ID'},{key:'name',header:'Name'},{key:'email',header:'Email'},{key:'department',header:'Dept'},{key:'role',header:'Role'},{key:'status',header:'Status'}],
    users, 'Users Report', 'users.pdf'
  );

  const deptOptions   = departments.map(d => ({ value: d.id, label: d.name }));
  const roleOptions   = roles.map(r => ({ value: r.id, label: r.name }));
  const statusOptions = USER_STATUS.map(s => ({ value: s, label: s.charAt(0).toUpperCase()+s.slice(1) }));

  const columns = [
    { key: 'employee_id', header: 'ID',         sortable: true,  width: '100px' },
    { key: 'name',        header: 'Name',        sortable: true,  render: row => (
      <div className="flex items-center gap-3">
        <Avatar src={row.profile_image} name={row.name} size="sm" />
        <div><p className="font-medium text-gray-900 dark:text-gray-100">{row.name}</p><p className="text-xs text-gray-500">{row.email}</p></div>
      </div>
    )},
    { key: 'department', header: 'Department',  sortable: false, render: row => row.department || <span className="text-gray-400">—</span> },
    { key: 'manager_name', header: 'Manager',   sortable: false, render: row => row.manager_name || <span className="text-gray-400">—</span> },
    { key: 'role',       header: 'Role',         sortable: false, render: row => <Badge value={row.role} type="role" /> },
    { key: 'status',     header: 'Status',       sortable: true,  render: row => <Badge value={row.status} type="status" /> },
    { key: 'created_at', header: 'Joined',       sortable: true,  render: row => formatDate(row.created_at) },
    { key: 'actions',    header: 'Actions',      sortable: false, render: row => (
      <div className="flex items-center gap-1">
        <button onClick={() => navigate(`/users/${row.id}`)}      className="px-2 py-1 text-xs text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded">View</button>
        {isAdmin && (
          <>
            <button onClick={() => navigate(`/users/${row.id}/edit`)} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">Edit</button>
            {!row.deleted_at ? (
              <button onClick={() => openConfirm('delete', row.id, `Delete ${row.name}? They can be restored later.`)} className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded">Delete</button>
            ) : (
              <>
                <button onClick={() => openConfirm('restore', row.id, `Restore ${row.name}?`)} className="px-2 py-1 text-xs text-green-600 hover:bg-green-50 rounded">Restore</button>
                <button onClick={() => openConfirm('permanent', row.id, `Permanently delete ${row.name}? This cannot be undone.`)} className="px-2 py-1 text-xs text-red-700 hover:bg-red-50 rounded">Purge</button>
              </>
            )}
          </>
        )}
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Users</h1>
        {isAdmin && <Button icon={<FiPlus size={16}/>} onClick={() => navigate('/users/new')}>Add User</Button>}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={handleSearch} placeholder="Search name, email, ID..." />
        <Select name="dept"   options={deptOptions}   value={deptFilter}   onChange={e => { setDeptFilter(e.target.value);   resetPage(); }} placeholder="All Departments" className="w-44" />
        {isAdmin && <Select name="role"   options={roleOptions}   value={roleFilter}   onChange={e => { setRoleFilter(e.target.value);   resetPage(); }} placeholder="All Roles" className="w-36" />}
        <Select name="status" options={statusOptions} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); resetPage(); }} placeholder="All Statuses" className="w-36" />
        {isAdmin && (
          <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
            <input type="checkbox" checked={showDeleted} onChange={e => { setShowDeleted(e.target.checked); resetPage(); }} className="rounded" />
            Show Deleted
          </label>
        )}
        {(search || deptFilter || roleFilter || statusFilter || showDeleted) && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setDeptFilter(''); setRoleFilter(''); setStatusFilter(''); setShowDeleted(false); resetPage(); }}>Clear</Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={handleExportCSV}>CSV</Button>
          <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={handleExportExcel}>Excel</Button>
          <Button variant="outline" size="sm" icon={<FiDownload size={14}/>} onClick={handleExportPDF}>PDF</Button>
        </div>
      </div>

      {/* Bulk bar */}
      {isAdmin && selectedIds.length > 0 && (
        <div className="card p-3 flex flex-wrap items-center gap-3 bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-700">
          <span className="text-sm font-medium text-primary-700 dark:text-primary-400">{selectedIds.length} selected</span>
          <Button variant="secondary" size="sm" onClick={() => handleBulk('active')}>Set Active</Button>
          <Button variant="secondary" size="sm" onClick={() => handleBulk('inactive')}>Set Inactive</Button>
          <Button variant="secondary" size="sm" onClick={() => handleBulk('suspended')}>Suspend</Button>
          <Button variant="ghost"     size="sm" onClick={() => setSelectedIds([])}>Deselect All</Button>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <DataTable
          columns={columns} data={users} loading={loading}
          selectable={isAdmin} selectedIds={selectedIds} onSelectChange={setSelectedIds}
          sortBy={sortBy} sortOrder={order} onSort={handleSort}
          emptyMessage="No users found"
        />
        <div className="border-t border-gray-200 dark:border-gray-700 px-4">
          <Pagination page={page} totalPages={meta.totalPages || 1} total={meta.total || 0}
            limit={limit} onPageChange={setPage} onLimitChange={setLimit} />
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirm.open} onClose={closeConfirm} onConfirm={handleConfirmAction}
        title="Confirm Action" message={confirm.msg} loading={actionLoading}
        confirmLabel={confirm.type === 'restore' ? 'Restore' : 'Confirm'}
        variant={confirm.type === 'delete' || confirm.type === 'permanent' ? 'danger' : 'warning'}
      />
    </div>
  );
}
