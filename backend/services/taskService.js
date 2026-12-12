'use strict';

const taskModel  = require('../models/taskModel');
const userModel  = require('../models/userModel');
const { query }  = require('../config/db');
const { createNotification, logActivity } = require('../utils/activityLogger');
const { NotFoundError, AuthorizationError, BadRequestError } = require('../utils/AppError');

async function list(user, params) {
  return taskModel.list({ user, ...params });
}

async function getById(id, user) {
  const task = await taskModel.findById(id);
  if (!task) throw new NotFoundError('Task not found');

  // Scoping: employees see only their own tasks
  if (user.role === 'EMPLOYEE' && task.assigned_to !== user.id) {
    throw new AuthorizationError('You can only view tasks assigned to you');
  }
  return task;
}

async function create(data, performedBy, ip) {
  const assignee = await userModel.findById(data.assigned_to);
  if (!assignee) throw new NotFoundError('Assignee user not found');
  if (assignee.status !== 'active') throw new BadRequestError('Assignee account is not active');

  const id = await taskModel.create({ ...data, assigned_by: performedBy.id });

  await createNotification({
    userId: data.assigned_to,
    title:  'New Task Assigned',
    message: `"${data.title}" was assigned to you (priority: ${data.priority || 'medium'}${data.due_date ? `, due ${data.due_date}` : ''}).`,
    type:   data.priority === 'urgent' ? 'warning' : 'info',
  });
  await logActivity({
    performedBy, affectedUser: data.assigned_to, action: 'CREATE_TASK', module: 'tasks',
    description: `Assigned task "${data.title}" to ${assignee.name}`, ipAddress: ip,
  });

  return taskModel.findById(id);
}

async function update(id, fields, performedBy, ip) {
  const task = await taskModel.findById(id);
  if (!task) throw new NotFoundError('Task not found');

  const isAssignee  = task.assigned_to === performedBy.id;
  const isAssigner  = task.assigned_by === performedBy.id;
  const isAdmin      = performedBy.role === 'ADMIN';

  // Employees may only change status of their own tasks
  if (performedBy.role === 'EMPLOYEE') {
    if (!isAssignee) throw new AuthorizationError('You can only update your own tasks');
    fields = { status: fields.status };
    if (!fields.status) throw new BadRequestError('Nothing to update');
  }

  // Notify on reassignment
  if (fields.assigned_to && fields.assigned_to !== task.assigned_to) {
    await createNotification({
      userId: fields.assigned_to,
      title:  'Task Reassigned to You',
      message: `"${fields.title || task.title}" was reassigned to you.`,
      type:   'info',
    });
  }

  // Notify on status change
  if (fields.status && fields.status !== task.status) {
    const statusLabel = fields.status.replace('_', ' ');
    if (task.assigned_to !== performedBy.id) {
      await createNotification({
        userId: task.assigned_to,
        title:  'Task Status Changed',
        message: `"${task.title}" was moved to ${statusLabel}.`,
        type:   fields.status === 'done' ? 'success' : 'info',
      });
    }
    if (fields.status === 'done' && task.assigned_to !== task.assigned_by) {
      await createNotification({
        userId: task.assigned_by,
        title:  'Task Completed',
        message: `${task.assignee_name} completed "${task.title}".`,
        type:   'success',
      });
    }
  }

  await taskModel.update(id, fields);
  await logActivity({
    performedBy, affectedUser: task.assigned_to, action: 'UPDATE_TASK', module: 'tasks',
    description: `Updated task "${task.title}"${fields.status ? ` → ${fields.status}` : ''}`, ipAddress: ip,
  });

  return taskModel.findById(id);
}

async function remove(id, performedBy, ip) {
  const task = await taskModel.findById(id);
  if (!task) throw new NotFoundError('Task not found');

  if (performedBy.role !== 'ADMIN' && task.assigned_by !== performedBy.id) {
    throw new AuthorizationError('Only the creator or an admin can delete this task');
  }

  await taskModel.remove(id);
  await createNotification({
    userId: task.assigned_to,
    title:  'Task Deleted',
    message: `"${task.title}" was removed by ${performedBy.role === 'ADMIN' ? 'an administrator' : 'the assigner'}.`,
    type:   'warning',
  });
  await logActivity({
    performedBy, affectedUser: task.assigned_to, action: 'DELETE_TASK', module: 'tasks',
    description: `Deleted task "${task.title}"`, ipAddress: ip,
  });
}

async function getStats(user) {
  const s = await taskModel.getStats(user);
  return {
    total:        Number(s.total        || 0),
    todo:          Number(s.todo        || 0),
    in_progress:   Number(s.in_progress || 0),
    review:        Number(s.review      || 0),
    done:          Number(s.done        || 0),
    cancelled:     Number(s.cancelled   || 0),
    overdue:       Number(s.overdue     || 0),
  };
}

module.exports = { list, getById, create, update, remove, getStats };
