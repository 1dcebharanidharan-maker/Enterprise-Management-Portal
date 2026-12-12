import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiUsers } from 'react-icons/fi';
import { getDepartments, getDepartmentById, deleteDepartment } from '../../services/departmentService';
import DataTable     from '../../components/tables/DataTable';
import Pagination    from '../../components/common/Pagination';
import SearchInput   from '../../components/common/SearchInput';
import Badge         from '../../components/common/Badge';
import Button        from '../../components/common/Button';
import Modal         from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import usePagination from '../../hooks/usePagination';
import { formatDate } from '../../utils/formatters';
import { useAuth }    from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function DepartmentListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin  = user?.role === 'ADMIN';
  const { page, limit, setPage, setLimit, resetPage } = usePagination();

  const [depts,   setDepts]   = useState([]);
  const [meta,    setMeta]    = useState({});
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [sortBy,  setSortBy]  = useState('name');
  const [order,   setOrder]   = useState('asc');
  const [confirm, setConfirm] = useState({ open: false, id: null, name: '' });
  const [deleting,setDeleting]= useState(false);
  const [teamModal, setTeamModal] = useState({ open: false, loading: false, dept: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDepartments({ page, limit, search, sortBy, order });
      setDepts(res.data || []);
      setMeta(res.meta || {});
    } catch { toast.error('Failed to load departments'); }
    finally { setLoading(false); }
  }, [page, limit, search, sortBy, order]);

  useEffect(() => { load(); }, [load]);

  const handleSort = (col) => {
    if (sortBy === col) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setOrder('asc'); }
    resetPage();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteDepartment(confirm.id);
      toast.success('Department deleted');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
    finally { setDeleting(false); setConfirm({ open: false, id: null, name: '' }); }
  };

  const openTeam = async (id) => {
    setTeamModal({ open: true, loading: true, dept: null });
    try {
      const res = await getDepartmentById(id);
      setTeamModal({ open: true, loading: false, dept: res.data });
    } catch {
      toast.error('Failed to load department members');
      setTeamModal({ open: false, loading: false, dept: null });
    }
  };

  const columns = [
    { key: 'name',           header: 'Department',     sortable: true,  render: row => <span className="font-medium">{row.name}</span> },
    { key: 'code',           header: 'Code',           sortable: true },
    { key: 'manager_name',   header: 'Manager',        sortable: false, render: row => row.manager_name || <span className="text-gray-400">Unassigned</span> },
    { key: 'employee_count', header: 'Employees',      sortable: false, render: row => <span className="font-medium">{row.employee_count}</span> },
    { key: 'status',         header: 'Status',         sortable: true,  render: row => <Badge value={row.status} type="status" /> },
    { key: 'created_at',     header: 'Created',        sortable: true,  render: row => formatDate(row.created_at) },
    { key: 'actions', header: 'Actions', sortable: false, render: row => (
      <div className="flex gap-1">
        <button onClick={() => openTeam(row.id)} className="px-2 py-1 text-xs text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded flex items-center gap-1">
          <FiUsers size={12} /> Team
        </button>
        {isAdmin && (
          <>
            <button onClick={() => navigate(`/departments/${row.id}/edit`)} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">Edit</button>
            <button onClick={() => setConfirm({ open: true, id: row.id, name: row.name })} className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded">Delete</button>
          </>
        )}
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Departments</h1>
        {isAdmin && <Button icon={<FiPlus size={16}/>} onClick={() => navigate('/departments/new')}>Add Department</Button>}
      </div>

      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={v => { setSearch(v); resetPage(); }} placeholder="Search departments..." />
      </div>

      <div className="card overflow-hidden">
        <DataTable columns={columns} data={depts} loading={loading} sortBy={sortBy} sortOrder={order} onSort={handleSort} emptyMessage="No departments found" />
        <div className="border-t border-gray-200 dark:border-gray-700 px-4">
          <Pagination page={page} totalPages={meta.totalPages || 1} total={meta.total || 0} limit={limit} onPageChange={setPage} onLimitChange={setLimit} />
        </div>
      </div>

      <ConfirmDialog isOpen={confirm.open} onClose={() => setConfirm({ open: false, id: null, name: '' })} onConfirm={handleDelete}
        title="Delete Department" message={`Delete "${confirm.name}"? This cannot be undone if employees are attached.`} loading={deleting} />

      <Modal isOpen={teamModal.open} onClose={() => setTeamModal({ open: false, loading: false, dept: null })}
        title={teamModal.dept ? `${teamModal.dept.name} (${teamModal.dept.code}) — Employees` : 'Department Team'} size="lg">
        {teamModal.loading ? (
          <p className="text-sm text-gray-500 py-6 text-center">Loading employees…</p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Manager: <span className="font-medium">{teamModal.dept?.manager_name || 'Unassigned'}</span>
            </p>
            {(teamModal.dept?.employees || []).length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No employees assigned to this department yet.</p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-80 overflow-y-auto">
                {teamModal.dept.employees.map(emp => (
                  <div key={emp.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{emp.name} <span className="text-xs text-gray-400">({emp.employee_id})</span></p>
                      <p className="text-xs text-gray-500">{emp.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge value={emp.role} type="role" />
                      <Badge value={emp.status} type="status" />
                      <button onClick={() => { setTeamModal({ open: false, loading: false, dept: null }); navigate(`/users/${emp.id}`); }}
                        className="text-xs text-primary-600 hover:underline">View</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
