import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FiPlus, FiX, FiCheck, FiFileText } from 'react-icons/fi';
import {
  getMyLeaves, getAllLeaves, requestLeave, reviewLeave, cancelLeave, getPendingLeaves,
} from '../../services/attendanceService';
import Modal        from '../../components/common/Modal';
import Button       from '../../components/common/Button';
import Input        from '../../components/common/Input';
import Select       from '../../components/common/Select';
import Badge        from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import usePagination from '../../hooks/usePagination';
import { formatDate } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const LEAVE_TYPES = [
  { value: 'annual',     label: 'Annual' },
  { value: 'sick',       label: 'Sick' },
  { value: 'casual',     label: 'Casual' },
  { value: 'unpaid',     label: 'Unpaid' },
  { value: 'maternity',  label: 'Maternity' },
  { value: 'paternity',  label: 'Paternity' },
  { value: 'other',      label: 'Other' },
];

const LEAVE_STATUS_COLORS = {
  pending:   'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  approved:  'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  rejected:  'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  cancelled: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

const reqSchema = z.object({
  leave_type: z.enum(['annual','sick','casual','unpaid','maternity','paternity','other']),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a start date'),
  end_date:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick an end date'),
  reason:     z.string().min(5, 'Reason must be at least 5 characters').max(1000),
}).refine(d => d.start_date <= d.end_date, {
  message: 'End date must be after start date', path: ['end_date'],
});

export default function LeavePage() {
  const { user }   = useAuth();
  const isApprover = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [tab, setTab] = useState(isApprover ? 'pending' : 'mine');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending]       = useState([]);
  const [mine, setMine]             = useState([]);
  const [all, setAll]               = useState([]);
  const [loading, setLoading]       = useState(true);
  const [confirm, setConfirm]       = useState({ open: false, type: '', id: null });

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(reqSchema),
    defaultValues: { leave_type: 'annual' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const mineRes = await getMyLeaves({ limit: 50 });
      setMine(mineRes.data || []);
      if (isApprover) {
        const [pendRes, allRes] = await Promise.all([
          getPendingLeaves(),
          getAllLeaves({ limit: 200 }),
        ]);
        setPending(pendRes.data || []);
        setAll(allRes.data || []);
      }
    } catch { toast.error('Failed to load leave data'); }
    finally { setLoading(false); }
  }, [isApprover]);

  useEffect(() => { load(); }, [load]);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await requestLeave(data);
      toast.success(res.message);
      setShowForm(false);
      reset({ leave_type: 'annual' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally { setSubmitting(false); }
  };

  const doAction = async () => {
    const { type, id } = confirm;
    setConfirm(c => ({ ...c, open: false }));
    try {
      if (type === 'cancel') {
        await cancelLeave(id);
        toast.success('Request cancelled');
      } else {
        const note = type === 'rejected' ? window.prompt('Reason for rejection (optional):') || '' : '';
        await reviewLeave(id, type, note);
        toast.success(`Leave ${type}`);
      }
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const Row = ({ r, mine: isMine }) => (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
      {!isMine && <td className="px-4 py-3 font-medium">{r.user_name} <span className="text-xs text-gray-400">({r.employee_id})</span></td>}
      <td className="px-4 py-3 capitalize">{r.leave_type}</td>
      <td className="px-4 py-3">{formatDate(r.start_date)}</td>
      <td className="px-4 py-3">{formatDate(r.end_date)}</td>
      <td className="px-4 py-3 font-medium">{r.days}</td>
      <td className="px-4 py-3"><span className={`badge ${LEAVE_STATUS_COLORS[r.status]}`}>{r.status}</span></td>
      <td className="px-4 py-3 max-w-[220px] truncate" title={r.reason}>{r.reason}</td>
      {isMine && r.status === 'pending' && (
        <td className="px-4 py-3">
          <button onClick={() => setConfirm({ open: true, type: 'cancel', id: r.id })}
            className="text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1 rounded">Cancel</button>
        </td>
      )}
      {!isMine && r.status === 'pending' && (
        <td className="px-4 py-3">
          <div className="flex gap-1">
            <button onClick={() => setConfirm({ open: true, type: 'approved', id: r.id })}
              className="text-xs text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 px-2 py-1 rounded flex items-center gap-1"><FiCheck size={12}/>Approve</button>
            <button onClick={() => setConfirm({ open: true, type: 'rejected', id: r.id })}
              className="text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1 rounded flex items-center gap-1"><FiX size={12}/>Reject</button>
          </div>
        </td>
      )}
    </tr>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Leave Management</h1>
        <Button icon={<FiPlus size={16}/>} onClick={() => setShowForm(true)}>Request Leave</Button>
      </div>

      {/* Tabs (approvers see pending + all; everyone sees own) */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {isApprover && (
          <button onClick={() => setTab('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'pending' ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-500'}`}>
            Pending {pending.length > 0 && <span className="ml-1 badge bg-yellow-100 text-yellow-800">{pending.length}</span>}
          </button>
        )}
        {isApprover && (
          <button onClick={() => setTab('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'all' ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-500'}`}>
            All Requests
          </button>
        )}
        <button onClick={() => setTab('mine')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'mine' ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-500'}`}>
          My Requests
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              {(tab !== 'mine') && <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>}
              {['Type','Start','End','Days','Status','Reason'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
              ))}
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-gray-400">Loading…</td></tr>
            ) : tab === 'pending' && pending.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-gray-400">No pending requests 🎉</td></tr>
            ) : tab === 'mine' && mine.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-gray-400">You have no leave requests yet.</td></tr>
            ) : tab === 'pending' ? pending.map(r => <Row key={r.id} r={r} />)
            : tab === 'mine'     ? mine.map(r => <Row key={r.id} r={r} mine />)
            : all.map(r => <Row key={r.id} r={r} />)}
          </tbody>
        </table>
      </div>

      {/* Request form modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Request Leave">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Select label="Leave Type" name="leave_type" options={LEAVE_TYPES} required register={register} error={errors.leave_type?.message} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date" name="start_date" type="date" required register={register} error={errors.start_date?.message} />
            <Input label="End Date" name="end_date" type="date" required register={register} error={errors.end_date?.message} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Reason</label>
            <textarea rows={3} {...register('reason')} className="input-base mt-1 resize-none" placeholder="Why do you need this leave?"/>
            {errors.reason && <p className="text-xs text-red-500">{errors.reason.message}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" loading={submitting} icon={<FiFileText size={15}/>}>Submit Request</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm(c => ({ ...c, open: false }))}
        onConfirm={doAction}
        title={confirm.type === 'approved' ? 'Approve Leave' : confirm.type === 'rejected' ? 'Reject Leave' : 'Cancel Request'}
        message={confirm.type === 'approved'
          ? 'Approve this leave request? Attendance will be marked as leave for the approved days.'
          : confirm.type === 'rejected'
          ? 'Reject this leave request?'
          : 'Cancel this leave request?'}
        variant={confirm.type === 'approved' ? 'primary' : 'danger'}
      />
    </div>
  );
}
