'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/roleController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const { validateBody } = require('../middleware/validateBody');
const { createRoleSchema, updateRoleSchema } = require('../validators/roleValidator');

router.use(authenticate);

router.get('/permissions', authorize('ADMIN'), ctrl.getAllPermissions);
router.get('/',            authorize('ADMIN'), ctrl.getRoles);
router.post('/',           authorize('ADMIN'), validateBody(createRoleSchema), ctrl.createRole);
router.get('/:id',         authorize('ADMIN'), ctrl.getRoleById);
router.put('/:id',         authorize('ADMIN'), validateBody(updateRoleSchema), ctrl.updateRole);
router.delete('/:id',      authorize('ADMIN'), ctrl.deleteRole);

module.exports = router;
