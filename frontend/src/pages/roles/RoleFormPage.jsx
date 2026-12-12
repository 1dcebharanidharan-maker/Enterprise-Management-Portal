import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getRoleById, createRole, updateRole, getAllPermissions } from '../../services/roleService';
import RoleForm from '../../components/forms/RoleForm';
import Skeleton from '../../components/common/Skeleton';
import toast    from 'react-hot-toast';

export default function RoleFormPage({ mode = 'create' }) {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);
  const [initial,  setInitial]  = useState(null);
  const [permissions, setPermissions] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const p = await getAllPermissions();
        setPermissions(p.data || []);
        if (mode === 'edit') {
          const r = await getRoleById(id);
          const role = r.data;
          setInitial({ ...role, permission_ids: role.permissions?.map(p => p.id) || [] });
        }
      } catch { toast.error('Failed to load form data'); }
      finally { setFetching(false); }
    };
    load();
  }, [id, mode]);

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      if (mode === 'create') { await createRole(data);    toast.success('Role created'); }
      else                   { await updateRole(id, data); toast.success('Role updated'); }
      navigate('/roles');
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setLoading(false); }
  };

  if (fetching) return <div className="card p-8"><Skeleton lines={10} height="h-6" /></div>;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/roles" className="hover:text-primary-600">Roles</Link> /
        <span className="text-gray-900 dark:text-gray-100">{mode === 'create' ? 'New Role' : 'Edit Role'}</span>
      </div>
      <div className="card p-6">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-5">
          {mode === 'create' ? 'Create Role' : 'Edit Role'}
        </h1>
        <RoleForm mode={mode} initialValues={initial} onSubmit={handleSubmit} loading={loading} permissions={permissions} />
      </div>
    </div>
  );
}
