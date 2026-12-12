'use strict';

const express      = require('express');
const router       = express.Router();
const ctrl         = require('../controllers/userController');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const upload       = require('../middleware/upload');
const { validateBody, validateQuery } = require('../middleware/validateBody');
const {
  createUserSchema, updateUserSchema, updateStatusSchema, bulkStatusSchema, userQuerySchema,
} = require('../validators/userValidator');

// All user routes require authentication
router.use(authenticate);

// Bulk status update (before /:id routes to avoid conflict)
router.patch('/bulk-status', authorize('ADMIN'), validateBody(bulkStatusSchema), ctrl.bulkUpdateStatus);

// List users
router.get('/',    authorize('ADMIN', 'MANAGER'), validateQuery(userQuerySchema), ctrl.getUsers);

// Create user
router.post('/',   authorize('ADMIN'), upload.single('profile_image'), validateBody(createUserSchema), ctrl.createUser);

// Get single user (admin, manager own-dept, or self)
router.get('/:id', ctrl.getUserById);

// Update user
router.put('/:id', upload.single('profile_image'), validateBody(updateUserSchema), ctrl.updateUser);

// Delete user (soft)
router.delete('/:id', authorize('ADMIN'), ctrl.deleteUser);

// Update status
router.patch('/:id/status',  authorize('ADMIN'), validateBody(updateStatusSchema), ctrl.updateStatus);

// Restore deleted user
router.patch('/:id/restore', authorize('ADMIN'), ctrl.restoreUser);

module.exports = router;
