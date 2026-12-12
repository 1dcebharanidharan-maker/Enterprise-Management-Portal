import { useEffect, useState, useCallback } from 'react';
import { FiBell, FiCheck } from 'react-icons/fi';
import { getNotifications, markRead, markAllRead } from '../../services/notificationService';
import Button    from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import Badge     from '../../components/common/Badge';
import Skeleton  from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { formatTimeAgo } from '../../utils/formatters';
import usePagination from '../../hooks/usePagination';
import useSocket from '../../hooks/useSocket';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { page, limit, setPage, setLimit } = usePagination(1, 20);
  const [notifs,   setNotifs]   = useState([]);
  const [meta,     setMeta]     = useState({});
  const [loading,  setLoading]  = useState(true);
  const [marking,  setMarking]  = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getNotifications({ page, limit });
      setNotifs(res.data || []);
      setMeta(res.meta || {});
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live incoming notifications — prepend to list
  const handleLiveNotification = useCallback((payload) => {
    const newNotif = {
      id:         Date.now(), // temporary id until page refresh
      title:      payload.title,
      message:    payload.message,
      type:       payload.type,
      is_read:    false,
      created_at: payload.created_at,
    };
    setNotifs(prev => [newNotif, ...prev]);
    setMeta(prev => ({ ...prev, unread_count: (prev.unread_count || 0) + 1 }));
  }, []);

  useSocket(user, { onNotification: handleLiveNotification });

  const handleMarkRead = async (id) => {
    try {
      await markRead(id);
      setNotifs(n => n.map(x => x.id === id ? { ...x, is_read: true } : x));
    } catch { /* ignore */ }
  };

  const handleMarkAll = async () => {
    setMarking(true);
    try {
      await markAllRead();
      setNotifs(n => n.map(x => ({ ...x, is_read: true })));
      setMeta(m => ({ ...m, unread_count: 0 }));
      toast.success('All notifications marked as read');
    } catch { toast.error('Failed to mark all as read'); }
    finally { setMarking(false); }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Notifications</h1>
          {meta.unread_count > 0 && <p className="text-sm text-gray-500">{meta.unread_count} unread</p>}
        </div>
        {meta.unread_count > 0 && (
          <Button variant="outline" size="sm" icon={<FiCheck size={14}/>} loading={marking} onClick={handleMarkAll}>Mark all read</Button>
        )}
      </div>

      <div className="card divide-y divide-gray-100 dark:divide-gray-800">
        {loading ? (
          <div className="p-5"><Skeleton lines={6} height="h-10" /></div>
        ) : notifs.length === 0 ? (
          <EmptyState icon={<FiBell size={40}/>} title="All caught up" message="No notifications yet." />
        ) : (
          notifs.map(n => (
            <div key={n.id} onClick={() => !n.is_read && handleMarkRead(n.id)}
              className={`flex items-start gap-4 p-4 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${!n.is_read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}>
              <div className={`h-2 w-2 rounded-full mt-2 flex-shrink-0 ${!n.is_read ? 'bg-primary-500' : 'bg-transparent'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-medium ${!n.is_read ? 'text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>{n.title}</p>
                  <Badge value={n.type} type="notif" />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{formatTimeAgo(n.created_at)}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {!loading && notifs.length > 0 && (
        <Pagination page={page} totalPages={meta.totalPages || 1} total={meta.total || 0}
          limit={limit} onPageChange={setPage} onLimitChange={setLimit} />
      )}
    </div>
  );
}
