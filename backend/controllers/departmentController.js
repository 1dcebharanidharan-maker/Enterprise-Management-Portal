'use strict';

const deptService = require('../services/departmentService');
const { success, paginationMeta } = require('../utils/responseHelper');
const { BadRequestError } = require('../utils/AppError');

async function getDepartments(req, res, next) {
  try {
    const { rows, total } = await deptService.getDepartments(req.query);
    success(res, {
      message: 'Departments retrieved successfully',
      data: rows,
      meta: paginationMeta(req.query.page, req.query.limit, total),
    });
  } catch (err) { next(err); }
}

async function getDepartmentById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const dept = await deptService.getDepartmentById(id);
    success(res, { message: 'Department retrieved successfully', data: dept });
  } catch (err) { next(err); }
}

async function createDepartment(req, res, next) {
  try {
    const dept = await deptService.createDepartment(req.body, req.user.id, req.ip);
    success(res, { message: 'Department created successfully', data: dept, statusCode: 201 });
  } catch (err) { next(err); }
}

async function updateDepartment(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const dept = await deptService.updateDepartment(id, req.body, req.user.id, req.ip);
    success(res, { message: 'Department updated successfully', data: dept });
  } catch (err) { next(err); }
}

async function deleteDepartment(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    await deptService.deleteDepartment(id, req.user.id, req.ip);
    success(res, { message: 'Department deleted successfully', data: null });
  } catch (err) { next(err); }
}

module.exports = { getDepartments, getDepartmentById, createDepartment, updateDepartment, deleteDepartment };
