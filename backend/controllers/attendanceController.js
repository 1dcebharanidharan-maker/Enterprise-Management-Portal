'use strict';

const svc = require('../services/attendanceService');
const { success, paginationMeta } = require('../utils/responseHelper');
const { BadRequestError } = require('../utils/AppError');
const { z } = require('zod');

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date (YYYY-MM-DD)');

const checkInSchema  = z.object({ notes: z.string().optional() });
const markSchema    = z.object({
  userId:    z.coerce.number().int().positive(),
  workDate:  dateStr,
  status:    z.enum(['present','late','half_day','absent','leave','holiday']),
  notes:     z.string().optional(),
});
const leaveReqSchema = z.object({
  leave_type: z.enum(['annual','sick','casual','unpaid','maternity','paternity','other']),
  start_date: dateStr,
  end_date:   dateStr,
  reason:     z.string().min(5, 'Reason must be at least 5 characters').max(1000),
});
const reviewSchema  = z.object({
  decision:   z.enum(['approved','rejected']),
  reviewNote: z.string().optional(),
});

function parse(schema, body) {
  const r = schema.safeParse(body);
  if (!r.success) {
    const err = new (require('../utils/AppError').ValidationError)(
      'Validation failed',
      r.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
    );
    throw err;
  }
  return r.data;
}

// ── ATTENDANCE ──────────────────────────────────────────────────────────────

async function checkIn(req, res, next) {
  try {
    const data = parse(checkInSchema, req.body);
    const result = await svc.checkIn({ userId: req.user.id, ip: req.ip, notes: data.notes });
    success(res, { message: 'Checked in successfully', data: result, statusCode: 201 });
  } catch (err) { next(err); }
}

async function checkOut(req, res, next) {
  try {
    const result = await svc.checkOut({ userId: req.user.id, ip: req.ip });
    success(res, { message: 'Checked out successfully', data: result });
  } catch (err) { next(err); }
}

async function today(req, res, next) {
  try {
    const t = await svc.getToday(req.user.id);
    success(res, { message: 'Today\'s attendance', data: t });
  } catch (err) { next(err); }
}

async function myAttendance(req, res, next) {
  try {
    const { rows, total } = await svc.getMyAttendance(req.user.id, {
      from: req.query.from, to: req.query.to,
      page: +req.query.page || 1, limit: +req.query.limit || 31,
    });
    success(res, { message: 'Attendance history', data: rows,
      meta: paginationMeta(+req.query.page || 1, +req.query.limit || 31, total) });
  } catch (err) { next(err); }
}

async function allAttendance(req, res, next) {
  try {
    const { rows, total } = await svc.getAllAttendance({
      search: req.query.search || '', status: req.query.status,
      from: req.query.from, to: req.query.to,
      page: +req.query.page || 1, limit: +req.query.limit || 20,
    }, req.user);
    success(res, { message: 'Attendance records', data: rows,
      meta: paginationMeta(+req.query.page || 1, +req.query.limit || 20, total) });
  } catch (err) { next(err); }
}

async function summary(req, res, next) {
  try {
    const data = await svc.getSummary(req.query.from, req.query.to, req.user);
    success(res, { message: 'Attendance summary', data });
  } catch (err) { next(err); }
}

async function mark(req, res, next) {
  try {
    const d = parse(markSchema, req.body);
    const result = await svc.markStatus(d, req.user, req.ip);
    success(res, { message: 'Attendance marked', data: result });
  } catch (err) { next(err); }
}

// ── LEAVE ───────────────────────────────────────────────────────────────────

async function createLeave(req, res, next) {
  try {
    const d = parse(leaveReqSchema, req.body);
    const result = await svc.requestLeave({ userId: req.user.id, ...d });
    success(res, { message: `Leave request submitted (${result.days} working day(s))`, data: result, statusCode: 201 });
  } catch (err) { next(err); }
}

async function myLeaves(req, res, next) {
  try {
    const { rows, total } = await svc.getMyLeaves(req.user.id, {
      status: req.query.status,
      page: +req.query.page || 1, limit: +req.query.limit || 10,
    });
    success(res, { message: 'Your leave requests', data: rows,
      meta: paginationMeta(+req.query.page || 1, +req.query.limit || 10, total) });
  } catch (err) { next(err); }
}

async function allLeaves(req, res, next) {
  try {
    const { rows, total } = await svc.getAllLeaves({
      search: req.query.search || '', status: req.query.status,
      from: req.query.from, to: req.query.to,
      page: +req.query.page || 1, limit: +req.query.limit || 10,
    }, req.user);
    success(res, { message: 'Leave requests', data: rows,
      meta: paginationMeta(+req.query.page || 1, +req.query.limit || 10, total) });
  } catch (err) { next(err); }
}

async function leaveById(req, res, next) {
  try {
    const data = await svc.getLeaveById(+req.params.id, req.user);
    success(res, { message: 'Leave request', data });
  } catch (err) { next(err); }
}

async function review(req, res, next) {
  try {
    const d = parse(reviewSchema, req.body);
    const result = await svc.reviewLeave({ id: +req.params.id, ...d }, req.user, req.ip);
    success(res, { message: `Leave ${d.decision}`, data: result });
  } catch (err) { next(err); }
}

async function cancel(req, res, next) {
  try {
    const result = await svc.cancelLeave(+req.params.id, req.user.id);
    success(res, { message: 'Leave request cancelled', data: result });
  } catch (err) { next(err); }
}

async function pendingForMe(req, res, next) {
  try {
    const data = await svc.getPendingForMe(req.user);
    success(res, { message: 'Pending leave requests', data });
  } catch (err) { next(err); }
}

module.exports = {
  checkIn, checkOut, today, myAttendance, allAttendance, summary, mark,
  createLeave, myLeaves, allLeaves, leaveById, review, cancel, pendingForMe,
};
