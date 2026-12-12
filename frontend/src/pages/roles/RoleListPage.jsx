import { useEffect, useState } from 'react';
import { useNavigate }  from 'react-router-dom';
import { FiPlus, FiEdit2, FiTrash2, FiLock } from 'react-icons/fi';
import { getRoles, deleteRole } from '../../services/roleService';
import Button        from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Skeleton      from '../../components/common/Skeleton';
import toast from 'react-hot-toast';

export default function RoleListPage() {
  const navigate   = useNavigate();
  const [roles,    setRoles]   = useState([]);
  const [loading,  setLoading] = useState(true);
  const [confirm,  setConfirm] = useState({ open: false, id: null, name: '' });
  const [deleting, setDeleting]= useState(false);

  const load = async () => {
    setLoading(true);
    try { const r = await getRoles(); setRoles(r.data || []); }
    catch { toast.error('Failed to load roles'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteRole(confirm.id);
      toast.success('Role deleted');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
    finally { setDeleting(false); setConfirm({ open: false, id: null, name: '' }); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Roles & Permissions</h1>
        <Button icon={<FiPlus size={16}/>} onClick={() => navigate('/roles/new')}>Add Role</Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="card p-5"><Skeleton lines={5} height="h-5" /></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map(role => (
            <div key={role.id} className="card p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{role.name}</h2>
                    {role.is_system_role ? <span className="badge bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">System</span> : null}
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">{role.description || 'No description'}</p>
                  <p className="text-xs text-gray-400 mt-1">{role.user_count} user{role.user_count !== 1 ? 's' : ''} assigned</p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => navigate(`/roles/${role.id}/edit`)} className="p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><FiEdit2 size={15}/></button>
                  {!role.is_system_role && (
                    <button onClick={() => setConfirm({ open: true, id: role.id, name: role.name })} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><FiTrash2 size={15}/></button>
                  )}
                  {role.is_system_role && <div className="p-1.5 text-gray-300"><FiLock size={15}/></div>}
                </div>
              </div>
              {/* Permission tags */}
              <div className="flex flex-wrap gap-1.5">
                {role.permissions?.slice(0, 6).map(p => (
                  <span key={p.id} className="badge bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">{p.name}</span>
                ))}
                {(role.permissions?.length || 0) > 6 && (
                  <span className="badge bg-gray-100 text-gray-500">+{role.permissions.length - 6} more</span>
                )}
                {!role.permissions?.length && <span className="text-xs text-gray-400">No permissions</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog isOpen={confirm.open} onClose={() => setConfirm({ open: false, id: null, name: '' })} onConfirm={handleDelete}
        title="Delete Role" message={`Delete role "${confirm.name}"? This cannot be undone.`} loading={deleting} />
    </div>
  );
}
