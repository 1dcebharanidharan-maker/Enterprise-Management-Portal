'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/departmentController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const { validateBody, validateQuery } = require('../middleware/validateBody');
const {
  createDepartmentSchema, updateDepartmentSchema, departmentQuerySchema,
} = require('../validators/departmentValidator');

router.use(authenticate);

router.get('/',    authorize('ADMIN', 'MANAGER'), validateQuery(departmentQuerySchema), ctrl.getDepartments);
router.post('/',   authorize('ADMIN'),            validateBody(createDepartmentSchema), ctrl.createDepartment);
router.get('/:id', authorize('ADMIN', 'MANAGER'),                                      ctrl.getDepartmentById);
router.put('/:id', authorize('ADMIN'),            validateBody(updateDepartmentSchema), ctrl.updateDepartment);
router.delete('/:id', authorize('ADMIN'),                                              ctrl.deleteDepartment);

module.exports = router;
