import { useEffect, useState } from 'react';
import { FiUsers, FiUser, FiHome } from 'react-icons/fi';
import { getOrgChart } from '../../services/orgService';
import Avatar    from '../../components/common/Avatar';
import Badge     from '../../components/common/Badge';
import Skeleton  from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';

function PersonNode({ name, role, image, email, highlight }) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all
      ${highlight
        ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700'
        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}>
      <Avatar src={image} name={name} size="md" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{name}</p>
        {role && <p className="text-xs text-gray-500">{role}</p>}
        {email && <p className="text-xs text-gray-400 truncate">{email}</p>}
      </div>
    </div>
  );
}

function DeptCard({ dept, expanded, onToggle }) {
  return (
    <div className="card overflow-hidden flex flex-col">
      {/* Department header */}
      <button onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 p-4 bg-gray-50 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors text-left">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
            <FiHome size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{dept.name}</p>
            <p className="text-xs text-gray-500">{dept.code} • {dept.employees.length + (dept.manager ? 1 : 0)} people</p>
          </div>
        </div>
        <span className="text-xs text-gray-400">{expanded ? '−' : '+'}</span>
      </button>

      {expanded && (
        <div className="p-4 space-y-3">
          {dept.manager ? (
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Manager</p>
              <PersonNode name={dept.manager.name} role="Manager" email={dept.manager.email} image={dept.manager.profile_image} highlight />
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">No manager assigned</p>
          )}

          {dept.employees.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Team ({dept.employees.length})
              </p>
              <div className="space-y-2">
                {dept.employees.map(e => (
                  <PersonNode key={e.id} name={e.name} role={e.role} email={e.email} image={e.profile_image} />
                ))}
              </div>
            </div>
          )}

          {!dept.manager && dept.employees.length === 0 && (
            <p className="text-xs text-gray-400 italic text-center py-2">Empty department</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrgChartPage() {
  const [data,     setData]    = useState(null);
  const [loading,  setLoading] = useState(true);
  const [error,    setError]   = useState(null);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    getOrgChart()
      .then(res => {
        setData(res.data);
        // Expand first department by default
        if (res.data?.departments?.length) setExpanded({ [res.data.departments[0].id]: true });
      })
      .catch(err => setError(err.response?.data?.message || 'Failed to load org chart'))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));
  const expandAll = () => setExpanded(Object.fromEntries((data?.departments || []).map(d => [d.id, true])));
  const collapseAll = () => setExpanded({});

  const totalPeople = (data?.departments || []).reduce(
    (sum, d) => sum + d.employees.length + (d.manager ? 1 : 0), 0
  ) + (data?.unassigned || []).length;

  if (loading) return (
    <div className="space-y-4">
      <Skeleton lines={1} height="h-8" width="w-56" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1,2,3,4,5,6].map(i => <div key={i} className="card p-5"><Skeleton lines={3} height="h-6" /></div>)}
      </div>
    </div>
  );

  if (error) return (
    <EmptyState title="Could not load org chart" message={error} />
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Organization Chart</h1>
        <div className="flex gap-2">
          <button onClick={expandAll}  className="btn-secondary !py-1.5 !text-xs">Expand All</button>
          <button onClick={collapseAll} className="btn-secondary !py-1.5 !text-xs">Collapse All</button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4 text-center">
          <FiHome className="mx-auto text-primary-500 mb-1" size={20}/>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data?.departments.length}</p>
          <p className="text-xs text-gray-500">Departments</p>
        </div>
        <div className="card p-4 text-center">
          <FiUsers className="mx-auto text-blue-500 mb-1" size={20}/>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalPeople}</p>
          <p className="text-xs text-gray-500">Total People</p>
        </div>
        <div className="card p-4 text-center">
          <FiUser className="mx-auto text-green-500 mb-1" size={20}/>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {(data?.departments || []).filter(d => d.manager).length}
          </p>
          <p className="text-xs text-gray-500">Managers</p>
        </div>
        <div className="card p-4 text-center">
          <FiUser className="mx-auto text-orange-500 mb-1" size={20}/>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data?.unassigned.length}</p>
          <p className="text-xs text-gray-500">Unassigned</p>
        </div>
      </div>

      {/* Department cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.departments.map(d => (
          <DeptCard key={d.id} dept={d} expanded={!!expanded[d.id]} onToggle={() => toggle(d.id)} />
        ))}
      </div>

      {/* Unassigned users */}
      {data?.unassigned?.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
            Unassigned Users ({data.unassigned.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {data.unassigned.map(u => (
              <PersonNode key={u.id} name={u.name} role={u.role} email={u.email} image={u.profile_image} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
