import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getUserById } from '../../services/userService';
import Avatar  from '../../components/common/Avatar';
import Badge   from '../../components/common/Badge';
import Button  from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { FiEdit2, FiArrowLeft } from 'react-icons/fi';

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{value || '—'}</span>
    </div>
  );
}

export default function UserDetailPage() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const { user: currentUser } = useAuth();
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    getUserById(id)
      .then(res => setUser(res.data))
      .catch(err => setError(err.response?.data?.message || 'Failed to load user'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="card p-8 space-y-4">
      <Skeleton lines={1} height="h-16" width="w-16" className="rounded-full" />
      <Skeleton lines={6} height="h-5" />
    </div>
  );

  if (error) return (
    <div className="card p-8 text-center">
      <p className="text-red-500">{error}</p>
      <Button variant="secondary" onClick={() => navigate(-1)} className="mt-4">Go Back</Button>
    </div>
  );

  const canEdit = currentUser?.role === 'ADMIN' || currentUser?.id === user?.id;

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/dashboard" className="hover:text-primary-600">Dashboard</Link> /
        <Link to="/users"     className="hover:text-primary-600">Users</Link> /
        <span className="text-gray-900 dark:text-gray-100">{user?.name}</span>
      </div>

      <div className="card p-6">
        {/* Profile header */}
        <div className="flex flex-wrap items-start gap-5 mb-6">
          <Avatar src={user?.profile_image} name={user?.name} size="lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{user?.name}</h1>
            <p className="text-sm text-gray-500">{user?.employee_id}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <Badge value={user?.status} type="status" />
              <Badge value={user?.role}   type="role"   />
            </div>
          </div>
          {canEdit && (
            <Button icon={<FiEdit2 size={15}/>} onClick={() => navigate(`/users/${id}/edit`)}>Edit</Button>
          )}
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-gray-200 dark:border-gray-700 pt-5">
          <InfoRow label="Email"      value={user?.email} />
          <InfoRow label="Phone"      value={user?.phone} />
          <InfoRow label="Department" value={user?.department} />
          <InfoRow label="Manager"    value={user?.manager_name} />
          <InfoRow label="Role"       value={user?.role} />
          <InfoRow label="Status"     value={user?.status} />
          <InfoRow label="Joined"     value={formatDate(user?.created_at)} />
          <InfoRow label="Last Updated" value={formatDateTime(user?.updated_at)} />
          {user?.deleted_at && <InfoRow label="Deleted At" value={formatDateTime(user?.deleted_at)} />}
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" icon={<FiArrowLeft size={15}/>} onClick={() => navigate(-1)}>Back</Button>
      </div>
    </div>
  );
}
