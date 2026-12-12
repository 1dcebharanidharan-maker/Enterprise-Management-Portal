'use strict';

const svc = require('../services/taskService');
const { success, paginationMeta } = require('../utils/responseHelper');
const { ValidationError } = require('../utils/AppError');
const { z } = require('zod');

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date (YYYY-MM-DD)');

const createSchema = z.object({
  title:        z.string().min(3, 'Title must be at least 3 characters').max(255),
  description:  z.string().optional(),
  assigned_to:  z.coerce.number().int().positive('Assignee is required'),
  priority:     z.enum(['low','medium','high','urgent']).default('medium'),
  status:       z.enum(['todo','in_progress','review','done','cancelled']).default('todo'),
  due_date:     dateStr.optional().nullable(),
});

const updateSchema = z.object({
  title:        z.string().min(3).max(255).optional(),
  description:  z.string().optional(),
  assigned_to:  z.coerce.number().int().positive().optional(),
  priority:     z.enum(['low','medium','high','urgent']).optional(),
  status:       z.enum(['todo','in_progress','review','done','cancelled']).optional(),
  due_date:     dateStr.optional().nullable(),
});

function parse(schema, body) {
  const r = schema.safeParse(body);
  if (!r.success) {
    throw new ValidationError('Validation failed',
      r.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
  }
  return r.data;
}

async function list(req, res, next) {
  try {
    const { rows, total } = await svc.list(req.user, {
      search:   req.query.search || '',
      status:   req.query.status,
      priority: req.query.priority,
      from:     req.query.from,
      to:       req.query.to,
      page:     +req.query.page || 1,
      limit:    +req.query.limit || 10,
    });
    success(res, {
      message: 'Tasks retrieved',
      data: rows,
      meta: paginationMeta(+req.query.page || 1, +req.query.limit || 10, total),
    });
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const data = await svc.getById(+req.params.id, req.user);
    success(res, { message: 'Task retrieved', data });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const d = parse(createSchema, req.body);
    const task = await svc.create(d, req.user, req.ip);
    success(res, { message: 'Task created and assigned', data: task, statusCode: 201 });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const d = parse(updateSchema, req.body);
    const task = await svc.update(+req.params.id, d, req.user, req.ip);
    success(res, { message: 'Task updated', data: task });
  } catch (err) { next(err); }
}

async function updateStatus(req, res, next) {
  try {
    const schema = z.object({
      status: z.enum(['todo','in_progress','review','done','cancelled']),
    });
    const d = parse(schema, req.body);
    const task = await svc.update(+req.params.id, d, req.user, req.ip);
    success(res, { message: 'Task status updated', data: task });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await svc.remove(+req.params.id, req.user, req.ip);
    success(res, { message: 'Task deleted', data: null });
  } catch (err) { next(err); }
}

async function stats(req, res, next) {
  try {
    const data = await svc.getStats(req.user);
    success(res, { message: 'Task statistics', data });
  } catch (err) { next(err); }
}

module.exports = { list, getById, create, update, updateStatus, remove, stats };
