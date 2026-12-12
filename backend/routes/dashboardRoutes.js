'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/dashboardController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');

router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER'));

router.get('/statistics',            ctrl.getStatistics);
router.get('/user-growth',           ctrl.getUserGrowth);
router.get('/department-statistics', ctrl.getDepartmentStatistics);
router.get('/recent-activities',     authorize('ADMIN'), ctrl.getRecentActivities);

module.exports = router;
