'use strict';

const userService = require('../services/userService');
const { success, paginationMeta } = require('../utils/responseHelper');
const { BadRequestError } = require('../utils/AppError');
const path = require('path');

async function getUsers(req, res, next) {
  try {
    const { rows, total } = await userService.getUsers(req.query, req.user);
    success(res, {
      message: 'Users retrieved successfully',
      data: rows,
      meta: paginationMeta(req.query.page, req.query.limit, total),
    });
  } catch (err) { next(err); }
}

async function getUserById(req, res, next) {
  try {
    const id   = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID: must be a positive integer');
    const user = await userService.getUserById(id, req.user);
    success(res, { message: 'User retrieved successfully', data: user });
  } catch (err) { next(err); }
}

async function createUser(req, res, next) {
  try {
    // If file uploaded, attach relative path
    const profileImage = req.file
      ? `/uploads/profiles/${req.file.filename}`
      : null;

    const user = await userService.createUser(
      { ...req.body, profile_image: profileImage },
      req.user.id,
      req.ip
    );
    success(res, { message: 'User created successfully', data: user, statusCode: 201 });
  } catch (err) { next(err); }
}

async function updateUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');

    const fields = { ...req.body };
    if (req.file) {
      // Delete old image if present
      const existing = await require('../models/userModel').findById(id);
      if (existing?.profile_image) userService.deleteOldProfileImage(existing.profile_image);
      fields.profile_image = `/uploads/profiles/${req.file.filename}`;
    }

    const user = await userService.updateUser(id, fields, req.user, req.ip);
    success(res, { message: 'User updated successfully', data: user });
  } catch (err) { next(err); }
}

async function deleteUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const permanent = req.query.permanent === 'true';
    await userService.deleteUser(id, req.user, req.ip, permanent);
    success(res, { message: permanent ? 'User permanently deleted' : 'User deleted successfully', data: null });
  } catch (err) { next(err); }
}

async function updateStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    const result = await userService.updateStatus(id, req.body.status, req.user, req.ip);
    success(res, { message: 'User status updated', data: result });
  } catch (err) { next(err); }
}

async function restoreUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');
    await userService.restoreUser(id, req.user, req.ip);
    success(res, { message: 'User restored successfully', data: { id } });
  } catch (err) { next(err); }
}

async function bulkUpdateStatus(req, res, next) {
  try {
    const { ids, status } = req.body;
    const affected = await userService.bulkUpdateStatus(ids, status, req.user, req.ip);
    success(res, { message: `${affected} users updated`, data: { affected } });
  } catch (err) { next(err); }
}

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser, updateStatus, restoreUser, bulkUpdateStatus };
