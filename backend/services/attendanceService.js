'use strict';

const attModel  = require('../models/attendanceModel');
const leaveModel = require('../models/leaveModel');
const userModel = require('../models/userModel');
const { createNotification, logActivity } = require('../utils/activityLogger');
const { BadRequestError, NotFoundError, ConflictError, AuthorizationError } = require('../utils/AppError');

// ── LATE THRESHOLD: check-in after 09:15 counts as late ─────────────────────
const LATE_HOUR = 9, LATE_MINUTE = 15;

function computeStatusForNow() {
  const now = new Date();
  if (now.getHours() > LATE_HOUR || (now.getHours() === LATE_HOUR && now.getMinutes() > LATE_MINUTE)) {
    return 'late';
  }
  return 'present';
}

function workingDaysBetween(start, end) {
  const d1 = new Date(start), d2 = new Date(end);
  let days = 0;
  for (let d = new Date(d1); d <= d2; d.setDate(d.getDate() + 1)) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) days++; // exclude Sat/Sun
  }
  return days;
}

// ═════════════════════════════════════════════════════════════════════════════
// ATTENDANCE
// ═════════════════════════════════════════════════════════════════════════════

async function checkIn({ userId, ip, notes }) {
  const existing = await attModel.findToday(userId);
  if (existing?.check_in) throw new ConflictError('You have already checked in today');

  const status = computeStatusForNow();
  await attModel.checkIn({ userId, ip, status, notes });
  await logActivity({
    performedBy: userId, action: 'CHECK_IN', module: 'attendance',
    description: `Checked in (${status})`, ipAddress: ip,
  });
  return { status, checked_in_at: new Date().toISOString() };
}

async function checkOut({ userId, ip }) {
  const existing = await attModel.findToday(userId);
  if (!existing?.check_in) throw new BadRequestError('You have not checked in today');
  if (existing.check_out) throw new ConflictError('You have already checked out today');

  await attModel.checkOut({ userId, ip });
  await logActivity({
    performedBy: userId, action: 'CHECK_OUT', module: 'attendance',
    description: 'Checked out', ipAddress: ip,
  });
  return { checked_out_at: new Date().toISOString() };
}

async function getToday(userId) {
  return attModel.findToday(userId);
}

async function getMyAttendance(userId, params) {
  return attModel.listForUser(userId, params);
}

async function getAllAttendance(params) {
  return attModel.listAll(params);
}

async function getSummary(from, to) {
  if (!from) { from = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10); }
  if (!to)   { to   = new Date().toISOString().slice(0, 10); }
  const s = await attModel.getSummary({ from, to });
  const pending = await leaveModel.pendingCount();
  return {
    from, to,
    total_records: Number(s.total_records || 0),
    present:  Number(s.present  || 0),
    late:     Number(s.late     || 0),
    absent:   Number(s.absent   || 0),
    on_leave: Number(s.on_leave || 0),
    currently_in: Number(s.currently_in || 0),
    pending_leave_requests: Number(pending),
  };
}

async function markStatus({ userId, workDate, status, notes }, requestingUser, ip) {
  const target = await userModel.findById(userId);
  if (!target) throw new NotFoundError('User not found');

  await attModel.markStatus({ userId, workDate, status, notes });
  await logActivity({
    performedBy: requestingUser.id, affectedUser: userId, action: 'MARK_ATTENDANCE', module: 'attendance',
    description: `Marked ${target.name} as ${status} on ${workDate}`, ipAddress: ip,
  });
  return { userId, work_date: workDate, status };
}

// ═════════════════════════════════════════════════════════════════════════════
// LEAVE
// ═════════════════════════════════════════════════════════════════════════════

async function requestLeave({ userId, leave_type, start_date, end_date, reason }) {
  if (new Date(start_date) > new Date(end_date)) {
    throw new BadRequestError('Start date must be before end date');
  }
  if (new Date(start_date) < new Date(new Date().toDateString())) {
    throw new BadRequestError('Start date cannot be in the past');
  }

  const days = workingDaysBetween(start_date, end_date);
  if (days === 0) throw new BadRequestError('Selected range contains no working days (weekend only)');

  const overlap = await leaveModel.hasOverlap(userId, start_date, end_date);
  if (overlap) throw new ConflictError('You already have a leave request overlapping these dates');

  const id = await leaveModel.create({ userId, leave_type, start_date, end_date, days, reason });

  await createNotification({
    userId, title: 'Leave Request Submitted',
    message: `Your ${leave_type} leave request (${days} day${days !== 1 ? 's' : ''}) has been submitted for approval.`,
    type: 'info',
  });

  // Notify the department manager (if assigned) and admins
  const user = await userModel.findById(userId);
  const notifiedIds = new Set();
  if (user?.department_id) {
    const [mgrs] = await require('../config/db').query(
      `SELECT manager_id FROM departments WHERE id = ? AND deleted_at IS NULL`,
      [user.department_id]
    );
    if (mgrs[0]?.manager_id && mgrs[0].manager_id !== userId) {
      notifiedIds.add(mgrs[0].manager_id);
      await createNotification({
        userId: mgrs[0].manager_id,
        title: 'New Leave Request',
        message: `${user.name} requested ${days} day(s) of ${leave_type} leave.`,
        type: 'info',
      });
    }
  }
  const [supervisors] = await require('../config/db').query(
    `SELECT u.id FROM users u INNER JOIN roles r ON u.role_id = r.id
     WHERE r.name IN ('ADMIN', 'MANAGER') AND u.deleted_at IS NULL AND u.status = 'active' AND u.id != ?`,
    [userId]
  );
  for (const sup of supervisors) {
    if (!notifiedIds.has(sup.id)) {
      await createNotification({
        userId: sup.id,
        title: 'New Leave Request',
        message: `${user?.name || 'An employee'} requested ${days} day(s) of ${leave_type} leave.`,
        type: 'info',
      });
    }
  }

  return { id, days };
}

async function getMyLeaves(userId, params) {
  return leaveModel.listForUser(userId, params);
}

async function getAllLeaves(params) {
  return leaveModel.listAll(params);
}

async function reviewLeave({ id, decision, reviewNote }, reviewer, ip) {
  if (!['approved', 'rejected'].includes(decision)) {
    throw new BadRequestError('Decision must be approved or rejected');
  }
  const request = await leaveModel.findById(id);
  if (!request) throw new NotFoundError('Leave request not found');
  if (request.status !== 'pending') throw new BadRequestError('Request has already been reviewed');

  await leaveModel.review({ id, status: decision, reviewedBy: reviewer.id, reviewNote });

  // Reflect on attendance when approved
  if (decision === 'approved') {
    let d = new Date(request.start_date);
    const end = new Date(request.end_date);
    while (d <= end) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) {
        await attModel.markStatus({
          userId: request.user_id,
          workDate: d.toISOString().slice(0, 10),
          status: 'leave',
          notes: `${request.leave_type} leave (request #${id})`,
        });
      }
      d.setDate(d.getDate() + 1);
    }
  }

  await createNotification({
    userId:  request.user_id,
    title:   `Leave ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
    message: decision === 'approved'
      ? `Your ${request.leave_type} leave (${request.start_date} → ${request.end_date}) was approved.`
      : `Your leave request was rejected. Note: ${reviewNote || '—'}`,
    type: decision === 'approved' ? 'success' : 'error',
  });
  await logActivity({
    performedBy: reviewer.id, affectedUser: request.user_id,
    action: decision === 'approved' ? 'APPROVE_LEAVE' : 'REJECT_LEAVE',
    module: 'leave',
    description: `${decision} leave request #${id} for ${request.user_name}`,
    ipAddress: ip,
  });

  return { id, status: decision };
}

async function cancelLeave(id, userId) {
  const request = await leaveModel.findById(id);
  if (!request) throw new NotFoundError('Leave request not found');
  if (request.user_id !== userId) throw new AuthorizationError('You can only cancel your own requests');
  if (request.status !== 'pending') throw new BadRequestError('Only pending requests can be cancelled');

  await leaveModel.cancel(id, userId);
  return { id, status: 'cancelled' };
}

async function getLeaveById(id) {
  const r = await leaveModel.findById(id);
  if (!r) throw new NotFoundError('Leave request not found');
  return r;
}

async function getPendingForMe() {
  const all = await leaveModel.listAll({ status: 'pending', limit: 100 });
  return all.rows;
}

module.exports = {
  checkIn, checkOut, getToday, getMyAttendance, getAllAttendance, getSummary, markStatus,
  requestLeave, getMyLeaves, getAllLeaves, reviewLeave, cancelLeave, getLeaveById, getPendingForMe,
  workingDaysBetween,
};
