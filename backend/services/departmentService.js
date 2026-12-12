'use strict';

const deptModel = require('../models/departmentModel');
const userModel = require('../models/userModel');
const { logActivity, createNotification, ACTIONS } = require('../utils/activityLogger');
const { NotFoundError, ConflictError, BadRequestError } = require('../utils/AppError');

async function getDepartments(queryParams) {
  return deptModel.findAll(queryParams);
}

async function getDepartmentById(id) {
  const dept = await deptModel.findById(id);
  if (!dept) throw new NotFoundError('Department not found');
  dept.employees = await deptModel.findEmployees(id);
  return dept;
}

async function createDepartment(fields, performedBy, ipAddress) {
  if (await deptModel.codeExists(fields.code)) {
    throw new ConflictError('Department code is already in use');
  }

  if (fields.manager_id) {
    await validateManager(fields.manager_id);
  }

  const id = await deptModel.create(fields);
  await logActivity({ performedBy, action: ACTIONS.CREATE_DEPARTMENT, module: 'departments', description: `Created department: ${fields.name} (${fields.code})`, ipAddress });

  return deptModel.findById(id);
}

async function updateDepartment(id, fields, performedBy, ipAddress) {
  const existing = await deptModel.findById(id);
  if (!existing) throw new NotFoundError('Department not found');

  if (fields.code && fields.code !== existing.code) {
    if (await deptModel.codeExists(fields.code, id)) {
      throw new ConflictError('Department code is already in use');
    }
  }

  if (fields.manager_id !== undefined && fields.manager_id !== null) {
    await validateManager(fields.manager_id);
  }

  await deptModel.update(id, fields);

  if (fields.manager_id !== undefined && fields.manager_id !== existing.manager_id) {
    if (fields.manager_id) {
      await createNotification({ userId: fields.manager_id, title: 'Department Assignment', message: `You have been assigned as manager of ${existing.name}.`, type: 'info' });
      await logActivity({ performedBy, affectedUser: fields.manager_id, action: ACTIONS.UPDATE_DEPARTMENT, module: 'departments', description: `Assigned manager for department ${existing.name}`, ipAddress });
    }
  } else {
    await logActivity({ performedBy, action: ACTIONS.UPDATE_DEPARTMENT, module: 'departments', description: `Updated department: ${existing.name}`, ipAddress });
  }

  return deptModel.findById(id);
}

async function deleteDepartment(id, performedBy, ipAddress) {
  const existing = await deptModel.findById(id);
  if (!existing) throw new NotFoundError('Department not found');

  const empCount = await deptModel.getActiveEmployeeCount(id);
  if (empCount > 0) throw new BadRequestError('Cannot delete a department with active employees');

  await deptModel.softDelete(id);
  await logActivity({ performedBy, action: ACTIONS.DELETE_DEPARTMENT, module: 'departments', description: `Deleted department: ${existing.name}`, ipAddress });
}

async function validateManager(managerId) {
  const manager = await userModel.findById(managerId);
  if (!manager) throw new NotFoundError('Manager user not found');
  if (manager.role !== 'MANAGER' && manager.role !== 'ADMIN') {
    throw new BadRequestError('Manager must have the MANAGER role');
  }
}

module.exports = { getDepartments, getDepartmentById, createDepartment, updateDepartment, deleteDepartment };
