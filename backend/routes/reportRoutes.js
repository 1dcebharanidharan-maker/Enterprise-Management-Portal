'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/reportController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');

router.use(authenticate);

router.get('/users',       authorize('ADMIN', 'MANAGER'), ctrl.getUserReport);
router.get('/departments', authorize('ADMIN', 'MANAGER'), ctrl.getDepartmentReport);
router.get('/activity',    authorize('ADMIN'),             ctrl.getActivityReport);

module.exports = router;
