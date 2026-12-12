'use strict';

const bcrypt     = require('bcryptjs');
const path       = require('path');
const fs         = require('fs');
const { query }  = require('../config/db');
const userModel  = require('../models/userModel');
const { logActivity, createNotification, ACTIONS } = require('../utils/activityLogger');
const { NotFoundError, ConflictError, BadRequestError, AuthorizationError } = require('../utils/AppError');

async function getManagedDepartmentIds(managerId) {
  const [depts] = await query(
    `SELECT id FROM departments WHERE manager_id = ? AND deleted_at IS NULL`,
    [managerId]
  );
  return depts.map(d => d.id);
}

async function getUsers(queryParams) {
  return userModel.findAll(queryParams);
}

async function getUserById(id, requestingUser) {
  const user = await userModel.findById(id);
  if (!user) throw new NotFoundError('User not found');

  // Employee can only see their own profile
  if (requestingUser.role === 'EMPLOYEE' && requestingUser.id !== user.id) {
    throw new AuthorizationError('You do not have permission to view this user');
  }

  return user;
}

async function createUser({ name, email, phone, password, department_id, role_id, status, profile_image }, performedBy, ipAddress) {
  const existing = await userModel.findByEmail(email);
  if (existing) throw new ConflictError('A user with this email already exists');

  const hash   = await bcrypt.hash(password, 12);
  const userId = await userModel.create({ name, email, phone, password_hash: hash, department_id, role_id, status, profile_image });

  await createNotification({ userId, title: 'Account Created', message: `Welcome, ${name}! Your account has been created.`, type: 'success' });
  await logActivity({ performedBy, affectedUser: userId, action: ACTIONS.CREATE_USER, module: 'users', description: `Created user ${name} (${email})`, ipAddress });

  return userModel.findById(userId);
}

async function updateUser(id, fields, requestingUser, ipAddress) {
  if (requestingUser.role !== 'ADMIN' && requestingUser.id !== id) {
    throw new AuthorizationError('You can only update your own profile');
  }

  const existing = await userModel.findById(id);
  if (!existing) throw new NotFoundError('User not found');

  // Non-admins cannot change role, department, status, or email
  if (requestingUser.role !== 'ADMIN') {
    delete fields.role_id;
    delete fields.department_id;
    delete fields.status;
    delete fields.email;
  }

  // Email uniqueness check
  if (fields.email && fields.email !== existing.email) {
    const dup = await userModel.findByEmail(fields.email);
    if (dup) throw new ConflictError('A user with this email already exists');
  }

  if (fields.password) {
    fields.password_hash = await bcrypt.hash(fields.password, 12);
    delete fields.password;
  }

  await userModel.update(id, fields);

  // Role change notification
  if (fields.role_id && fields.role_id !== existing.role_id) {
    await createNotification({ userId: id, title: 'Role Updated', message: 'Your role has been updated.', type: 'info' });
    await logActivity({ performedBy: requestingUser.id, affectedUser: id, action: ACTIONS.CHANGE_USER_ROLE, module: 'users', description: `Changed role for ${existing.name}`, ipAddress });
  }

  // Department change notification
  if (fields.department_id !== undefined && fields.department_id !== existing.department_id) {
    await createNotification({ userId: id, title: 'Department Changed', message: 'You have been moved to a new department.', type: 'info' });
  }

  await logActivity({ performedBy: requestingUser.id, affectedUser: id, action: ACTIONS.UPDATE_USER, module: 'users', description: `Updated user ${existing.name}`, ipAddress });

  return userModel.findById(id);
}

async function deleteUser(id, requestingUser, ipAddress, permanent = false) {
  if (id === requestingUser.id) throw new BadRequestError('Cannot delete your own account');

  const existing = await userModel.findById(id, permanent);
  if (!existing) throw new NotFoundError('User not found');

  if (permanent) {
    await logActivity({ performedBy: requestingUser.id, affectedUser: null, action: ACTIONS.DELETE_USER, module: 'users', description: `Permanently deleted user ${existing.name} (${existing.email})`, ipAddress });
    await userModel.hardDelete(id);
    return;
  }

  await userModel.softDelete(id);
  await logActivity({ performedBy: requestingUser.id, affectedUser: id, action: ACTIONS.DELETE_USER, module: 'users', description: `Soft-deleted user ${existing.name}`, ipAddress });
}

async function updateStatus(id, status, requestingUser, ipAddress) {
  const existing = await userModel.findById(id);
  if (!existing) throw new NotFoundError('User not found');

  await userModel.updateStatus(id, status);
  await createNotification({ userId: id, title: 'Account Status Changed', message: `Your account status has been changed to ${status}.`, type: 'info' });
  await logActivity({ performedBy: requestingUser.id, affectedUser: id, action: ACTIONS.CHANGE_USER_STATUS, module: 'users', description: `Changed status of ${existing.name} to ${status}`, ipAddress });

  return { id, status };
}

async function restoreUser(id, requestingUser, ipAddress) {
  const existing = await userModel.findById(id, true);
  if (!existing) throw new NotFoundError('User not found');
  if (!existing.deleted_at) throw new BadRequestError('User is not deleted');

  await userModel.restore(id);
  await logActivity({ performedBy: requestingUser.id, affectedUser: id, action: ACTIONS.RESTORE_USER, module: 'users', description: `Restored user ${existing.name}`, ipAddress });
}

async function bulkUpdateStatus(ids, status, requestingUser, ipAddress) {
  if (!ids.length) throw new BadRequestError('No user IDs provided');
  const affected = await userModel.bulkUpdateStatus(ids, status);
  await logActivity({ performedBy: requestingUser.id, action: ACTIONS.BULK_STATUS_UPDATE, module: 'users', description: `Bulk status update to '${status}' for ${affected} users`, ipAddress });
  return affected;
}

function deleteOldProfileImage(imagePath) {
  if (!imagePath) return;
  const fullPath = path.join(__dirname, '../', imagePath);
  fs.unlink(fullPath, () => {});
}

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser, updateStatus, restoreUser, bulkUpdateStatus, deleteOldProfileImage };
