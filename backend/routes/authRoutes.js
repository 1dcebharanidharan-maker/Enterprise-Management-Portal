'use strict';

const express    = require('express');
const router     = express.Router();
const ctrl       = require('../controllers/authController');
const evCtrl     = require('../controllers/emailVerificationController');
const { validateBody } = require('../middleware/validateBody');
const authenticate     = require('../middleware/authenticate');
const {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
} = require('../validators/authValidator');

router.get('/departments',          ctrl.publicDepartments);
router.post('/register',            validateBody(registerSchema),       ctrl.register);
router.post('/login',               validateBody(loginSchema),          ctrl.login);
router.post('/logout',              authenticate,                       ctrl.logout);
router.post('/refresh',                                                 ctrl.refresh);
router.post('/forgot-password',    validateBody(forgotPasswordSchema), ctrl.forgotPassword);
router.post('/reset-password',      validateBody(resetPasswordSchema),  ctrl.resetPassword);

// Email verification
router.post('/verify-email',        evCtrl.verifyEmail);
router.post('/resend-verification', evCtrl.resendVerification);
router.get('/verification-status',  authenticate, evCtrl.verificationStatus);

// Two-factor authentication
const tfCtrl    = require('../controllers/twoFactorController');
router.get('/2fa/status',   authenticate, tfCtrl.getStatus);
router.post('/2fa/setup',   authenticate, tfCtrl.setup);
router.post('/2fa/confirm', authenticate, tfCtrl.confirm);
router.post('/2fa/disable', authenticate, tfCtrl.disable);
router.post('/2fa/verify',               tfCtrl.verifyLogin);

module.exports = router;
