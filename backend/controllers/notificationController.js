'use strict';

const notifModel = require('../models/notificationModel');
const { success, paginationMeta } = require('../utils/responseHelper');
const { NotFoundError, BadRequestError } = require('../utils/AppError');

async function getNotifications(req, res, next) {
  try {
    const page        = parseInt(req.query.page, 10)  || 1;
    const limit       = parseInt(req.query.limit, 10) || 20;
    const unread_only = req.query.unread_only === 'true';

    const { rows, total, unread_count } = await notifModel.findByUser(req.user.id, { page, limit, unread_only });

    success(res, {
      message: 'Notifications retrieved',
      data: rows,
      meta: { ...paginationMeta(page, limit, total), unread_count },
    });
  } catch (err) { next(err); }
}

async function markRead(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new BadRequestError('Invalid ID');

    const affected = await notifModel.markRead(id, req.user.id);
    if (!affected) throw new NotFoundError('Notification not found');

    success(res, { message: 'Notification marked as read', data: { id, is_read: true } });
  } catch (err) { next(err); }
}

async function markAllRead(req, res, next) {
  try {
    const affected = await notifModel.markAllRead(req.user.id);
    success(res, { message: 'All notifications marked as read', data: { affected } });
  } catch (err) { next(err); }
}

module.exports = { getNotifications, markRead, markAllRead };
