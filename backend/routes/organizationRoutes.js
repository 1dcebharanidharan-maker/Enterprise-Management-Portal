'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/orgChartController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');

router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER'));

router.get('/chart', ctrl.getChart);

module.exports = router;
