import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getDepartmentById, createDepartment, updateDepartment } from '../../services/departmentService';
import { getUsers } from '../../services/userService';
import DepartmentForm from '../../components/forms/DepartmentForm';
import Skeleton from '../../components/common/Skeleton';
import toast    from 'react-hot-toast';

export default function DepartmentFormPage({ mode = 'create' }) {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const [loading,  setLoading]  = useState(false);
  const [fetching, setFetching] = useState(mode === 'edit');
  const [initial,  setInitial]  = useState(null);
  const [managers, setManagers] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const mgrs = await getUsers({ limit: 100, status: 'active' });
        setManagers((mgrs.data || []).filter(u => u.role === 'MANAGER' || u.role === 'ADMIN'));
        if (mode === 'edit') {
          const d = await getDepartmentById(id);
          setInitial(d.data);
        }
      } catch { toast.error('Failed to load form data'); }
      finally { setFetching(false); }
    };
    load();
  }, [id, mode]);

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      if (mode === 'create') { await createDepartment(data);    toast.success('Department created'); }
      else                   { await updateDepartment(id, data); toast.success('Department updated'); }
      navigate('/departments');
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setLoading(false); }
  };

  if (fetching) return <div className="card p-8"><Skeleton lines={8} height="h-8" /></div>;

  return (
    <div className="max-w-xl space-y-5">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/departments" className="hover:text-primary-600">Departments</Link> /
        <span className="text-gray-900 dark:text-gray-100">{mode === 'create' ? 'New' : 'Edit'}</span>
      </div>
      <div className="card p-6">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-5">
          {mode === 'create' ? 'Add Department' : 'Edit Department'}
        </h1>
        <DepartmentForm mode={mode} initialValues={initial} onSubmit={handleSubmit} loading={loading} managers={managers} />
      </div>
    </div>
  );
}
