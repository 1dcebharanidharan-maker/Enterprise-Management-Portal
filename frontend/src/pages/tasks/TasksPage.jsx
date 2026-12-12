import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FiPlus, FiTrash2, FiClock, FiAlertCircle } from 'react-icons/fi';
import {
  getTasks, getTaskStats, createTask, updateTaskStatus, deleteTask, getTaskById,
} from '../../services/taskService';
import { getUsers } from '../../services/userService';
import Modal          from '../../components/common/Modal';
import Button         from '../../components/common/Button';
import Input          from '../../components/common/Input';
import Select         from '../../components/common/Select';
import ConfirmDialog  from '../../components/common/ConfirmDialog';
import Skeleton       from '../../components/common/Skeleton';
import { formatDate } from '../../utils/formatters';
import { useAuth }    from '../../context/AuthContext';
import toast from 'react-hot-toast';

const STATUSES = ['todo', 'in_progress', 'review', 'done'];
const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done', cancelled: 'Cancelled' };

const PRIORITY_COLORS = {
  low:    'border-l-gray-400',
  medium: 'border-l-blue-500',
  high:   'border-l-orange-500',
  urgent: 'border-l-red-500',
};

const COLUMN_COLORS = {
  todo:        'bg-gray-100 dark:bg-gray-800',
  in_progress: 'bg-blue-50 dark:bg-blue-900/20',
  review:      'bg-yellow-50 dark:bg-yellow-900/20',
  done:        'bg-green-50 dark:bg-green-900/20',
};

const taskSchema = z.object({
  title:       z.string().min(3, 'Title must be at least 3 characters').max(255),
  description: z.string().optional(),
  assigned_to: z.coerce.number().int().positive('Select an assignee'),
  priority:    z.enum(['low','medium','high','urgent']).default('medium'),
  due_date:    z.string().optional(),
}).refine(d => !d.due_date || /^\d{4}-\d{2}-\d{2}$/.test(d.due_date), {
  message: 'Invalid date', path: ['due_date'],
});

export default function TasksPage() {
  const { user }    = useAuth();
  const canAssign   = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const [view, setView]       = useState('board');
  const [tasks, setTasks]     = useState([]);
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm]= useState(false);
  const [users, setUsers]     = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, id: null, title: '' });
  const [filterPriority, setFilterPriority] = useState('');

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: { priority: 'medium' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, sRes] = await Promise.allSettled([
        getTasks({ limit: 100, priority: filterPriority || undefined }),
        getTaskStats(),
      ]);
      if (tRes.status === 'fulfilled') {
        setTasks(tRes.value.data || []);
      } else {
        toast.error(tRes.reason?.response?.data?.message || 'Failed to load tasks');
      }
      if (sRes.status === 'fulfilled') {
        setStats(sRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  }, [filterPriority]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (canAssign) {
      getUsers({ limit: 1000, status: 'active' })
        .then(r => setUsers((r.data || []).filter(u => u.role !== 'ADMIN' || user?.role === 'ADMIN')))
        .catch(() => {});
    }
  }, [canAssign, user, showForm]);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await createTask(data);
      toast.success('Task assigned!');
      setShowForm(false);
      reset({ priority: 'medium' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally { setSubmitting(false); }
  };

  const moveTask = async (id, status) => {
    try {
      await updateTaskStatus(id, status);
      setTasks(prev => prev.map(t => t.id === id
        ? { ...t, status, completed_at: status === 'done' ? new Date().toISOString() : null }
        : t));
      const s = await getTaskStats();
      setStats(s.data);
      toast.success(`Moved to ${STATUS_LABELS[status]}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to move task');
    }
  };

  const handleDelete = async () => {
    const { id } = confirm;
    setConfirm(c => ({ ...c, open: false }));
    try {
      await deleteTask(id);
      toast.success('Task deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const isOverdue = (t) => t.due_date && t.status !== 'done' && t.status !== 'cancelled'
    && new Date(t.due_date) < new Date(new Date().toDateString());

  const TaskCard = ({ t }) => (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 border-l-4 ${PRIORITY_COLORS[t.priority]} p-3 mb-2 cursor-pointer hover:shadow-md transition-shadow group`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm font-medium ${t.status === 'done' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>
          {t.title}
        </p>
        {canAssign && (
          <button onClick={() => setConfirm({ open: true, id: t.id, title: t.title })}
            className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity">
            <FiTrash2 size={14} />
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500 mt-1">{t.assignee_name}</p>
      {t.due_date && (
        <p className={`text-xs mt-1.5 flex items-center gap-1 ${isOverdue(t) ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
          {isOverdue(t) ? <FiAlertCircle size={12}/> : <FiClock size={12}/>} {formatDate(t.due_date)}
        </p>
      )}
      {/* Status mover */}
      <select
        value={t.status}
        onChange={e => moveTask(t.id, e.target.value)}
        className="mt-2 w-full text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-transparent text-gray-600 dark:text-gray-300"
      >
        {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Tasks</h1>
        <div className="flex gap-2">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
            {['board','list'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize ${view === v ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-500'}`}>
                {v}
              </button>
            ))}
          </div>
          {canAssign && <Button icon={<FiPlus size={16}/>} onClick={() => setShowForm(true)}>New Task</Button>}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ['Total', stats.total, 'text-gray-900 dark:text-gray-100'],
            ['To Do', stats.todo, 'text-gray-500'],
            ['In Progress', stats.in_progress, 'text-blue-600'],
            ['Review', stats.review, 'text-yellow-600'],
            ['Done', stats.done, 'text-green-600'],
            ['Cancelled', stats.cancelled, 'text-gray-400'],
            ['Overdue', stats.overdue, 'text-red-600'],
          ].map(([label, val, cls]) => (
            <div key={label} className="card p-3 text-center">
              <p className="text-xs text-gray-500">{label}</p>
              <p className={`text-xl font-bold ${cls}`}>{val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Priority filter */}
      <div className="flex items-center gap-2">
        <Select name="prio" value={filterPriority}
          onChange={e => setFilterPriority(e.target.value)}
          options={[{value:'low',label:'Low'},{value:'medium',label:'Medium'},{value:'high',label:'High'},{value:'urgent',label:'Urgent'}]}
          placeholder="All Priorities" className="w-40" />
      </div>

      {/* Board view */}
      {view === 'board' ? (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {STATUSES.map(s => <div key={s} className="card p-4"><Skeleton lines={4} height="h-16" /></div>)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {STATUSES.map(status => (
              <div key={status} className={`rounded-xl p-3 ${COLUMN_COLORS[status]} min-h-[300px]`}>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{STATUS_LABELS[status]}</h3>
                  <span className="badge bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                    {tasks.filter(t => t.status === status).length}
                  </span>
                </div>
                {tasks.filter(t => t.status === status).map(t => <TaskCard key={t.id} t={t} />)}
                {tasks.filter(t => t.status === status).length === 0 && (
                  <p className="text-xs text-gray-400 text-center py-8">No tasks</p>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        /* List view */
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                {['Title','Assignee','Priority','Status','Due','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-gray-400">Loading…</td></tr>
              ) : tasks.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-400">No tasks yet.</td></tr>
              ) : tasks.map(t => (
                <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium max-w-[240px] truncate" title={t.title}>{t.title}</td>
                  <td className="px-4 py-3">{t.assignee_name}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${
                      t.priority === 'urgent' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                      t.priority === 'high'   ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                      t.priority === 'medium'? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                               'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                    }`}>{t.priority}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select value={t.status} onChange={e => moveTask(t.id, e.target.value)}
                      className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-transparent">
                      {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className={`px-4 py-3 ${isOverdue(t) ? 'text-red-500 font-medium' : ''}`}>{t.due_date ? formatDate(t.due_date) : '—'}</td>
                  <td className="px-4 py-3">
                    {canAssign && (
                      <button onClick={() => setConfirm({ open: true, id: t.id, title: t.title })}
                        className="text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1 rounded flex items-center gap-1">
                        <FiTrash2 size={12}/> Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create form */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Create Task">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Title" name="title" required register={register} error={errors.title?.message} placeholder="What needs to be done?" />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
            <textarea rows={3} {...register('description')} className="input-base mt-1 resize-none" placeholder="Optional details..."/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Select label="Assign To" name="assigned_to" required register={register} error={errors.assigned_to?.message}
                options={users.map(u => ({ value: u.id, label: `${u.name} (${u.role})` }))}
                placeholder="Select user" />
              {user?.role === 'MANAGER' && (
                <p className="text-[11px] text-gray-400 mt-1">Showing all active employees.</p>
              )}
            </div>
            <Select label="Priority" name="priority" register={register}
              options={[{value:'low',label:'Low'},{value:'medium',label:'Medium'},{value:'high',label:'High'},{value:'urgent',label:'Urgent'}]} />
          </div>
          <Input label="Due Date" name="due_date" type="date" register={register} error={errors.due_date?.message} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create & Assign</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm(c => ({ ...c, open: false }))}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete "${confirm.title}"? This cannot be undone.`}
      />
    </div>
  );
}
