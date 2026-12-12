'use strict';

const dashModel = require('../models/dashboardModel');
const { success } = require('../utils/responseHelper');

async function getStatistics(req, res, next) {
  try {
    const data = await dashModel.getStatistics();
    success(res, { message: 'Statistics retrieved', data });
  } catch (err) { next(err); }
}

async function getUserGrowth(req, res, next) {
  try {
    const months = Math.min(parseInt(req.query.months, 10) || 6, 12);
    const data   = await dashModel.getUserGrowth(months);
    success(res, { message: 'User growth data retrieved', data });
  } catch (err) { next(err); }
}

async function getDepartmentStatistics(req, res, next) {
  try {
    const data = await dashModel.getDepartmentStatistics();
    success(res, { message: 'Department statistics retrieved', data });
  } catch (err) { next(err); }
}

async function getRecentActivities(req, res, next) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 25);
    const data  = await dashModel.getRecentActivities(limit);
    success(res, { message: 'Recent activities retrieved', data });
  } catch (err) { next(err); }
}

module.exports = { getStatistics, getUserGrowth, getDepartmentStatistics, getRecentActivities };
