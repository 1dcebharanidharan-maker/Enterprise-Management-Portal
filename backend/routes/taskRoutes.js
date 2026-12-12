'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/taskController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');

router.use(authenticate);

router.get('/',            ctrl.list);
router.get('/stats',       ctrl.stats);
router.post('/',           authorize('ADMIN', 'MANAGER'), ctrl.create);
router.get('/:id',         ctrl.getById);
router.put('/:id',         ctrl.update);
router.patch('/:id/status', ctrl.updateStatus);
router.delete('/:id',      authorize('ADMIN', 'MANAGER'), ctrl.remove);

module.exports = router;
