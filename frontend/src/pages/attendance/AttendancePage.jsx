import { useEffect, useState, useCallback } from 'react';
import { FiClock, FiLogIn, FiLogOut, FiCalendar, FiCheckCircle, FiAlertTriangle, FiUsers, FiEdit3 } from 'react-icons/fi';
import {
  getToday, checkIn, checkOut, getMyAttendance, getAllAttendance, getSummary, markAttendance,
} from '../../services/attendanceService';
import { getUsers } from '../../services/userService';
import Button     from '../../components/common/Button';
import Modal      from '../../components/common/Modal';
import Select     from '../../components/common/Select';
import SearchInput from '../../components/common/SearchInput';
import EmptyState from '../../components/common/EmptyState';
import usePagination from '../../hooks/usePagination';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ATTD_STATUS_COLORS = {
  present:  'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  late:     'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  half_day: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  absent:   'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  leave:    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  holiday:  'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
};

const ATTD_STATUS_OPTIONS = [
  { value: 'present',  label: 'Present' },
  { value: 'late',     label: 'Late' },
  { value: 'half_day', label: 'Half Day' },
  { value: 'absent',   label: 'Absent' },
  { value: 'leave',    label: 'Leave' },
  { value: 'holiday',  label: 'Holiday' },
];

export default function AttendancePage() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [tab, setTab] = useState(isSupervisor ? 'team' : 'mine');

  // My attendance state
  const { page, limit, setPage } = usePagination(1, 15);
  const [today,       setToday]       = useState(null);
  const [records,     setRecords]     = useState([]);
  const [meta,        setMeta]        = useState({});
  const [loading,     setLoading]     = useState(true);
  const [acting,      setActing]      = useState(false);
  const [todayLoaded, setTodayLoaded] = useState(false);

  // Team attendance state (ADMIN & MANAGER)
  const teamPag = usePagination(1, 20);
  const [teamRecords, setTeamRecords] = useState([]);
  const [teamMeta,    setTeamMeta]    = useState({});
  const [teamLoading, setTeamLoading] = useState(false);
  const [summary,     setSummary]     = useState(null);
  const [search,      setSearch]      = useState('');
  const [statusFilter,setStatusFilter]= useState('');
  const [fromDate,    setFromDate]    = useState('');
  const [toDate,      setToDate]      = useState('');

  // Mark attendance modal state
  const [showMark,   setShowMark]   = useState(false);
  const [teamUsers,  setTeamUsers]  = useState([]);
  const [markForm,   setMarkForm]   = useState({
    userId: '',
    workDate: new Date().toISOString().slice(0, 10),
    status: 'present',
    notes: '',
  });
  const [marking, setMarking] = useState(false);

  const loadToday = useCallback(async () => {
    try {
      const res = await getToday();
      setToday(res.data);
    } catch { /* ignore */ }
    finally { setTodayLoaded(true); }
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyAttendance({ page, limit });
      setRecords(res.data || []);
      setMeta(res.meta || {});
    } catch { toast.error('Failed to load attendance history'); }
    finally { setLoading(false); }
  }, [page, limit]);

  const loadTeam = useCallback(async () => {
    if (!isSupervisor) return;
    setTeamLoading(true);
    try {
      const [allRes, sumRes] = await Promise.all([
        getAllAttendance({
          page: teamPag.page,
          limit: teamPag.limit,
          search: search || undefined,
          status: statusFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        }),
        getSummary(fromDate || undefined, toDate || undefined),
      ]);
      setTeamRecords(allRes.data || []);
      setTeamMeta(allRes.meta || {});
      setSummary(sumRes.data || null);
    } catch {
      toast.error('Failed to load team attendance');
    } finally {
      setTeamLoading(false);
    }
  }, [isSupervisor, teamPag.page, teamPag.limit, search, statusFilter, fromDate, toDate]);

  useEffect(() => { loadToday(); }, [loadToday]);
  useEffect(() => { loadHistory(); }, [loadHistory]);
  useEffect(() => {
    if (isSupervisor && tab === 'team') {
      loadTeam();
    }
  }, [isSupervisor, tab, loadTeam]);

  useEffect(() => {
    if (isSupervisor) {
      getUsers({ limit: 1000, status: 'active' })
        .then(r => setTeamUsers(r.data || []))
        .catch(() => {});
    }
  }, [isSupervisor]);

  const handleCheckIn = async () => {
    setActing(true);
    try {
      const res = await checkIn();
      toast.success(`Checked in${res.data.status === 'late' ? ' (marked late)' : ''}!`);
      await loadToday();
      await loadHistory();
      if (isSupervisor) loadTeam();
    } catch (err) { toast.error(err.response?.data?.message || 'Check-in failed'); }
    finally { setActing(false); }
  };

  const handleCheckOut = async () => {
    setActing(true);
    try {
      await checkOut();
      toast.success('Checked out. Have a good evening!');
      await loadToday();
      await loadHistory();
      if (isSupervisor) loadTeam();
    } catch (err) { toast.error(err.response?.data?.message || 'Check-out failed'); }
    finally { setActing(false); }
  };

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    if (!markForm.userId) {
      toast.error('Select an employee');
      return;
    }
    setMarking(true);
    try {
      await markAttendance({
        userId: Number(markForm.userId),
        workDate: markForm.workDate,
        status: markForm.status,
        notes: markForm.notes || undefined,
      });
      toast.success('Attendance marked');
      setShowMark(false);
      setMarkForm(f => ({ ...f, notes: '' }));
      loadTeam();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const canCheckIn  = todayLoaded && (!today || !today.check_in);
  const canCheckOut = todayLoaded && today?.check_in && !today.check_out;
  const workedSeconds = today?.check_in
    ? Math.max(0, ((today.check_out ? new Date(today.check_out) : new Date()) - new Date(today.check_in)) / 1000)
    : 0;
  const workedHrs = Math.floor(workedSeconds / 3600);
  const workedMin = Math.floor((workedSeconds % 3600) / 60);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Attendance</h1>
        {isSupervisor && tab === 'team' && (
          <Button icon={<FiEdit3 size={15} />} onClick={() => setShowMark(true)}>
            Mark Attendance
          </Button>
        )}
      </div>

      {isSupervisor && (
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
          <button onClick={() => setTab('team')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 ${tab === 'team' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-gray-100' : 'text-gray-500'}`}>
            <FiUsers size={15} /> Team Attendance
          </button>
          <button onClick={() => setTab('mine')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 ${tab === 'mine' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-gray-100' : 'text-gray-500'}`}>
            <FiClock size={15} /> My Attendance
          </button>
        </div>
      )}

      {isSupervisor && tab === 'team' ? (
        <div className="space-y-5">
          {summary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                ['Present', summary.present, 'text-green-600'],
                ['Late', summary.late, 'text-yellow-600'],
                ['Absent', summary.absent, 'text-red-600'],
                ['On Leave', summary.on_leave, 'text-blue-600'],
                ['Currently In', summary.currently_in, 'text-teal-600'],
                ['Pending Leaves', summary.pending_leave_requests, 'text-purple-600'],
              ].map(([label, val, cls]) => (
                <div key={label} className="card p-4 text-center">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className={`text-2xl font-bold mt-1 ${cls}`}>{val ?? 0}</p>
                </div>
              ))}
            </div>
          )}

          <div className="card p-4 flex flex-wrap items-end gap-3">
            <SearchInput value={search} onChange={v => { setSearch(v); teamPag.resetPage(); }} placeholder="Search employee..." />
            <Select name="attStatus" options={ATTD_STATUS_OPTIONS} value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); teamPag.resetPage(); }} placeholder="All Statuses" className="w-36" />
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">From</label>
              <input type="date" value={fromDate} onChange={e => { setFromDate(e.target.value); teamPag.resetPage(); }} className="input-base w-40" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-gray-500">To</label>
              <input type="date" value={toDate} onChange={e => { setToDate(e.target.value); teamPag.resetPage(); }} className="input-base w-40" />
            </div>
            {(search || statusFilter || fromDate || toDate) && (
              <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setStatusFilter(''); setFromDate(''); setToDate(''); teamPag.resetPage(); }}>
                Clear
              </Button>
            )}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  {['Employee', 'Department', 'Date', 'Status', 'Check In', 'Check Out', 'Notes'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {teamLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" /></td>
                    ))}</tr>
                  ))
                ) : teamRecords.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState title="No attendance records" message="No matching employee attendance records found." /></td></tr>
                ) : teamRecords.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 font-medium">
                      {r.name} <span className="text-xs text-gray-400">({r.employee_id})</span>
                    </td>
                    <td className="px-4 py-3">{r.department || '—'}</td>
                    <td className="px-4 py-3">{formatDate(r.work_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${ATTD_STATUS_COLORS[r.status] || ''}`}>{r.status.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3">{r.check_in ? formatDateTime(r.check_in).split(', ')[1] : '—'}</td>
                    <td className="px-4 py-3">{r.check_out ? formatDateTime(r.check_out).split(', ')[1] : '—'}</td>
                    <td className="px-4 py-3 max-w-[180px] truncate" title={r.notes || ''}>{r.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-2 text-xs text-gray-500 flex items-center justify-between">
              <span>Page {teamMeta.page || 1} of {teamMeta.totalPages || 1} • {teamMeta.total || 0} records</span>
              {(teamMeta.totalPages || 1) > 1 && (
                <div className="flex gap-2">
                  <button disabled={teamPag.page <= 1} onClick={() => teamPag.setPage(teamPag.page - 1)} className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-40">Prev</button>
                  <button disabled={teamPag.page >= (teamMeta.totalPages || 1)} onClick={() => teamPag.setPage(teamPag.page + 1)} className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-40">Next</button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Today card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
                  <FiCalendar size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Today — {formatDate(new Date().toISOString())}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {today?.status
                      ? <span className="capitalize">{today.status}</span>
                      : 'Not checked in yet'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex gap-6">
                  <div className="text-center">
                    <p className="text-xs text-gray-400 flex items-center gap-1 justify-center"><FiLogIn size={12}/> In</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {today?.check_in ? formatDateTime(today.check_in).split(', ')[1] : '—'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-400 flex items-center gap-1 justify-center"><FiLogOut size={12}/> Out</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {today?.check_out ? formatDateTime(today.check_out).split(', ')[1] : '—'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-400 flex items-center gap-1 justify-center"><FiClock size={12}/> Worked</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {workedHrs}h {workedMin}m
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  {canCheckIn && (
                    <Button icon={<FiLogIn size={16}/>} loading={acting} onClick={handleCheckIn}>
                      Check In
                    </Button>
                  )}
                  {canCheckOut && (
                    <Button icon={<FiLogOut size={16}/>} loading={acting} onClick={handleCheckOut}>
                      Check Out
                    </Button>
                  )}
                  {today?.check_out && (
                    <span className="badge bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                      <FiCheckCircle size={12} className="mr-1"/> Day complete
                    </span>
                  )}
                </div>
              </div>
            </div>

            {today?.status === 'late' && (
              <div className="mt-4 flex items-center gap-2 text-sm text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                <FiAlertTriangle size={16} /> You checked in after 09:15 — marked as late.
              </div>
            )}
          </div>

          {/* History table */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Recent Records</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  {['Date','Status','Check In','Check Out','Hours','Notes'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  Array.from({length: 6}).map((_, i) => (
                    <tr key={i}>{Array.from({length: 6}).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"/></td>
                    ))}</tr>
                  ))
                ) : records.length === 0 ? (
                  <tr><td colSpan={6}><EmptyState title="No attendance records" message="Check in to create your first record."/></td></tr>
                ) : records.map(r => {
                  const secs = r.check_in && r.check_out
                    ? (new Date(r.check_out) - new Date(r.check_in)) / 1000 : 0;
                  return (
                    <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3 font-medium">{formatDate(r.work_date)}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${ATTD_STATUS_COLORS[r.status] || ''}`}>{r.status.replace('_',' ')}</span>
                      </td>
                      <td className="px-4 py-3">{r.check_in ? formatDateTime(r.check_in).split(', ')[1] : '—'}</td>
                      <td className="px-4 py-3">{r.check_out ? formatDateTime(r.check_out).split(', ')[1] : '—'}</td>
                      <td className="px-4 py-3">{secs ? `${Math.floor(secs/3600)}h ${Math.floor((secs%3600)/60)}m` : '—'}</td>
                      <td className="px-4 py-3 max-w-[200px] truncate" title={r.notes || ''}>{r.notes || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-2 text-xs text-gray-500">
              Page {meta.page || 1} of {meta.totalPages || 1} • {meta.total || 0} records
              {(meta.totalPages || 1) > 1 && (
                <div className="flex gap-2 mt-2">
                  <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-40">Prev</button>
                  <button disabled={page >= (meta.totalPages || 1)} onClick={() => setPage(page + 1)} className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-40">Next</button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Mark attendance modal */}
      <Modal isOpen={showMark} onClose={() => setShowMark(false)} title="Mark Employee Attendance">
        <form onSubmit={handleMarkSubmit} className="space-y-4">
          <Select label="Employee" name="userId" required
            value={markForm.userId}
            onChange={e => setMarkForm(f => ({ ...f, userId: e.target.value }))}
            options={teamUsers.map(u => ({ value: u.id, label: `${u.name} (${u.employee_id})` }))}
            placeholder="Select employee" />
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Date *</label>
              <input type="date" required value={markForm.workDate}
                onChange={e => setMarkForm(f => ({ ...f, workDate: e.target.value }))}
                className="input-base" />
            </div>
            <Select label="Status" name="markStatus" required
              value={markForm.status}
              onChange={e => setMarkForm(f => ({ ...f, status: e.target.value }))}
              options={ATTD_STATUS_OPTIONS} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
            <input type="text" value={markForm.notes}
              onChange={e => setMarkForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Optional note..." className="input-base mt-1" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowMark(false)}>Cancel</Button>
            <Button type="submit" loading={marking}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
