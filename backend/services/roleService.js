'use strict';

const roleModel = require('../models/roleModel');
const { logActivity, ACTIONS } = require('../utils/activityLogger');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/AppError');

async function getRoles() {
  return roleModel.findAll();
}

async function getAllPermissions() {
  return roleModel.getAllPermissions();
}

async function getRoleById(id) {
  const role = await roleModel.findById(id);
  if (!role) throw new NotFoundError('Role not found');
  return role;
}

async function createRole({ name, description, permission_ids }, performedBy, ipAddress) {
  if (await roleModel.nameExists(name)) throw new ConflictError('A role with this name already exists');

  if (permission_ids.length && !(await roleModel.permissionIdsExist(permission_ids))) {
    throw new BadRequestError('One or more permission IDs are invalid');
  }

  const id = await roleModel.create({ name, description });
  await roleModel.assignPermissions(id, permission_ids);
  await logActivity({ performedBy, action: ACTIONS.CREATE_ROLE, module: 'roles', description: `Created role: ${name}`, ipAddress });

  return roleModel.findById(id);
}

async function updateRole(id, { name, description, permission_ids }, performedBy, ipAddress) {
  const existing = await roleModel.findById(id);
  if (!existing) throw new NotFoundError('Role not found');

  if (name && name !== existing.name) {
    if (existing.is_system_role) throw new BadRequestError('Cannot rename a system role');
    if (await roleModel.nameExists(name, id)) throw new ConflictError('A role with this name already exists');
  }

  if (name || description !== undefined) {
    await roleModel.update(id, { ...(name && { name }), ...(description !== undefined && { description }) });
  }

  if (permission_ids !== undefined) {
    if (permission_ids.length && !(await roleModel.permissionIdsExist(permission_ids))) {
      throw new BadRequestError('One or more permission IDs are invalid');
    }
    await roleModel.assignPermissions(id, permission_ids);
  }

  await logActivity({ performedBy, action: ACTIONS.UPDATE_ROLE, module: 'roles', description: `Updated role: ${existing.name}`, ipAddress });
  return roleModel.findById(id);
}

async function deleteRole(id, performedBy, ipAddress) {
  const existing = await roleModel.findById(id);
  if (!existing) throw new NotFoundError('Role not found');
  if (existing.is_system_role) throw new BadRequestError('Cannot delete a system role');

  const userCount = await roleModel.getUserCount(id);
  if (userCount > 0) throw new ConflictError('Cannot delete a role that has assigned users');

  await roleModel.remove(id);
  await logActivity({ performedBy, action: ACTIONS.DELETE_ROLE, module: 'roles', description: `Deleted role: ${existing.name}`, ipAddress });
}

module.exports = { getRoles, getAllPermissions, getRoleById, createRole, updateRole, deleteRole };
