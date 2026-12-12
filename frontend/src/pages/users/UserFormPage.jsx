import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getUserById, createUser, updateUser } from '../../services/userService';
import { getDepartments } from '../../services/departmentService';
import { getRoles }       from '../../services/roleService';
import UserForm from '../../components/forms/UserForm';
import Skeleton from '../../components/common/Skeleton';
import toast    from 'react-hot-toast';

export default function UserFormPage({ mode = 'create' }) {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(mode === 'edit');
  const [initial,  setInitial]  = useState(null);
  const [depts,    setDepts]    = useState([]);
  const [roles,    setRoles]    = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [d, r] = await Promise.all([getDepartments({ limit: 100 }), getRoles()]);
        setDepts(d.data || []);
        setRoles(r.data || []);
        if (mode === 'edit') {
          const u = await getUserById(id);
          setInitial(u.data);
        }
      } catch { toast.error('Failed to load form data'); }
      finally { setFetching(false); }
    };
    load();
  }, [id, mode]);

  const handleSubmit = async (formData) => {
    setLoading(true);
    try {
      if (mode === 'create') {
        await createUser(formData);
        toast.success('User created successfully');
        navigate('/users');
      } else {
        await updateUser(id, formData);
        toast.success('User updated successfully');
        navigate(`/users/${id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return (
    <div className="card p-8"><Skeleton lines={10} height="h-8" /></div>
  );

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-primary-600">Dashboard</Link> /
        <Link to="/users"     className="hover:text-primary-600">Users</Link> /
        <span className="text-gray-900 dark:text-gray-100">{mode === 'create' ? 'Add User' : 'Edit User'}</span>
      </div>

      <div className="card p-6">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-5">
          {mode === 'create' ? 'Add New User' : 'Edit User'}
        </h1>
        <UserForm
          mode={mode} initialValues={initial}
          onSubmit={handleSubmit} loading={loading}
          departments={depts} roles={roles}
        />
      </div>
    </div>
  );
}
