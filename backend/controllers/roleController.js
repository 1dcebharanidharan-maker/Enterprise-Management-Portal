'use strict';

const roleService = require('../services/roleService');
const { success } = require('../utils/responseHelper');
const { BadRequestError } = require('../utils/AppError');

async function getRoles(req, res, next) {
  try {
    const roles = await roleService.getRoles();
    success(res, { message: 'Roles retrieved successfully', data: roles });
  } catch (err) { next(err); }
}

async function getAllPermissions(req, res, next) {
  try {
    const permissions = await roleService.getAllPermissions();
    success(res, { message: 'Permissions retrieved successfully', data: permissions });
  } catch (err) { next(err); }
}

async function getRoleById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const role = await roleService.getRoleById(id);
    success(res, { message: 'Role retrieved successfully', data: role });
  } catch (err) { next(err); }
}

async function createRole(req, res, next) {
  try {
    const role = await roleService.createRole(req.body, req.user.id, req.ip);
    success(res, { message: 'Role created successfully', data: role, statusCode: 201 });
  } catch (err) { next(err); }
}

async function updateRole(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const role = await roleService.updateRole(id, req.body, req.user.id, req.ip);
    success(res, { message: 'Role updated successfully', data: role });
  } catch (err) { next(err); }
}

async function deleteRole(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    await roleService.deleteRole(id, req.user.id, req.ip);
    success(res, { message: 'Role deleted successfully', data: null });
  } catch (err) { next(err); }
}

module.exports = { getRoles, getAllPermissions, getRoleById, createRole, updateRole, deleteRole };
