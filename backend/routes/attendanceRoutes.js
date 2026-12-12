'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/attendanceController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');

router.use(authenticate);

// ── Attendance ──────────────────────────────────────────────────────────────
router.post('/check-in',            ctrl.checkIn);
router.post('/check-out',           ctrl.checkOut);
router.get('/today',                ctrl.today);
router.get('/me',                   ctrl.myAttendance);
router.get('/summary',              authorize('ADMIN', 'MANAGER'), ctrl.summary);
router.get('/all',                  authorize('ADMIN', 'MANAGER'), ctrl.allAttendance);
router.post('/mark',                authorize('ADMIN', 'MANAGER'), ctrl.mark);

// ── Leave ──────────────────────────────────────────────────────────────────
router.post('/leave',               ctrl.createLeave);
router.get('/leave/me',             ctrl.myLeaves);
router.get('/leave/all',            authorize('ADMIN', 'MANAGER'), ctrl.allLeaves);
router.get('/leave/pending',        authorize('ADMIN', 'MANAGER'), ctrl.pendingForMe);
router.get('/leave/:id',            authorize('ADMIN', 'MANAGER'), ctrl.leaveById);
router.patch('/leave/:id/review',   authorize('ADMIN', 'MANAGER'), ctrl.review);
router.patch('/leave/:id/cancel',   ctrl.cancel);

module.exports = router;
