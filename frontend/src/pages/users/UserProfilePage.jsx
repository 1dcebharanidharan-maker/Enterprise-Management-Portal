import { useEffect, useState } from 'react';
import { useAuth }    from '../../context/AuthContext';
import { getUserById, updateUser } from '../../services/userService';
import UserForm  from '../../components/forms/UserForm';
import Skeleton  from '../../components/common/Skeleton';
import Badge     from '../../components/common/Badge';
import { getDepartments } from '../../services/departmentService';
import { getRoles }       from '../../services/roleService';
import toast from 'react-hot-toast';

export default function UserProfilePage() {
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === 'ADMIN';
  const [user,     setUser]     = useState(null);
  const [depts,    setDepts]    = useState([]);
  const [roles,    setRoles]    = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const u = await getUserById(authUser.id);
        setUser(u.data);

        if (isAdmin) {
          const [d, r] = await Promise.all([
            getDepartments({ limit: 100 }),
            getRoles(),
          ]);
          setDepts(d.data || []);
          setRoles(r.data || []);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load profile');
      } finally {
        setFetching(false);
      }
    };
    if (authUser?.id) load();
  }, [authUser, isAdmin]);

  const handleSubmit = async (formData) => {
    setLoading(true);
    try {
      await updateUser(authUser.id, formData);
      toast.success('Profile updated');
      const u = await getUserById(authUser.id);
      setUser(u.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setLoading(false); }
  };

  if (fetching) return <div className="card p-8"><Skeleton lines={8} height="h-8" /></div>;

  return (
    <div className="max-w-2xl space-y-4">
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">My Profile</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {user?.employee_id}
              {user?.department ? ` • ${user.department}` : ''}
              {user?.manager_name ? ` • Manager: ${user.manager_name}` : ''}
            </p>
          </div>
          <div className="flex gap-2">
            {user?.role && <Badge value={user.role} type="role" />}
            {user?.status && <Badge value={user.status} type="status" />}
          </div>
        </div>
        <UserForm
          mode="edit" initialValues={user}
          onSubmit={handleSubmit} loading={loading}
          departments={depts} roles={roles}
        />
      </div>
    </div>
  );
}
