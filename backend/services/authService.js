'use strict';

const bcrypt   = require('bcryptjs');
const userModel = require('../models/userModel');
const authModel = require('../models/authModel');
const roleModel = require('../models/roleModel');
const { generateAccessToken, generateRefreshToken, hashToken, getRefreshTokenExpiry, generatePasswordResetToken } = require('../utils/tokenUtils');
const { sendPasswordResetEmail } = require('../utils/emailSender');
const { logActivity, createNotification, ACTIONS } = require('../utils/activityLogger');
const { query } = require('../config/db');
const { ConflictError, AuthenticationError, BadRequestError } = require('../utils/AppError');

async function register({ name, email, phone, department_id, password }) {
  const existing = await userModel.findByEmail(email);
  if (existing) throw new ConflictError('An account with this email already exists');

  // Default to EMPLOYEE role
  const [roles] = await query(`SELECT id FROM roles WHERE name = 'EMPLOYEE'`);
  const roleId = roles[0]?.id || 3;

  const hash   = await bcrypt.hash(password, 12);
  const userId = await userModel.create({ name, email, phone, department_id: department_id ?? null, password_hash: hash, role_id: roleId, status: 'active' });

  await createNotification({ userId, title: 'Welcome!', message: `Welcome to the Enterprise Management Portal, ${name}!`, type: 'success' });
  await logActivity({ performedBy: userId, affectedUser: userId, action: ACTIONS.CREATE_USER, module: 'users', description: `Self-registered: ${email}` });

  // Notify admins & managers of new registration
  const [supervisors] = await query(
    `SELECT u.id FROM users u INNER JOIN roles r ON u.role_id = r.id
     WHERE r.name IN ('ADMIN', 'MANAGER') AND u.deleted_at IS NULL AND u.status = 'active'`
  );
  for (const sup of supervisors) {
    await createNotification({
      userId: sup.id,
      title: 'New User Registered',
      message: `${name} (${email}) registered an account.`,
      type: 'info',
    });
  }

  // Send email verification link (silent if SMTP not configured)
  try {
    const { initiateVerification } = require('./emailVerificationService');
    await initiateVerification(userId);
  } catch (err) {
    console.warn('[Register] Verification email not sent:', err.message);
  }

  return userModel.findById(userId);
}

async function login({ email, password, ipAddress }) {
  const user = await userModel.findByEmail(email);
  if (!user) throw new AuthenticationError('Invalid email or password');

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match)  throw new AuthenticationError('Invalid email or password');

  if (user.status === 'inactive')  throw new AuthenticationError('Your account is inactive. Contact an administrator.');
  if (user.status === 'suspended') throw new AuthenticationError('Your account has been suspended.');

  // ── 2FA check ─────────────────────────────────────────────────────────────
  // If enabled, do NOT issue tokens yet — return a challenge instead.
  if (user.two_factor_enabled === 1) {
    return { requiresTwoFactor: true, userId: user.id, user: null, accessToken: null, rawRefreshToken: null };
  }

  const tokenPayload = { id: user.id, email: user.email, role: user.role, role_id: user.role_id };
  const accessToken  = generateAccessToken(tokenPayload);
  const rawRefresh   = generateRefreshToken();
  const hashedRefresh = hashToken(rawRefresh);
  const expiresAt    = getRefreshTokenExpiry();

  await authModel.saveRefreshToken({ userId: user.id, hashedToken: hashedRefresh, expiresAt });
  await logActivity({ performedBy: user.id, action: ACTIONS.USER_LOGIN, module: 'auth', description: `User logged in: ${email}`, ipAddress });

  const { password_hash, ...safeUser } = user;
  return { accessToken, rawRefreshToken: rawRefresh, user: safeUser };
}

/**
 * Complete a login after successful 2FA verification.
 * Called by the /auth/2fa/verify controller after the TOTP token checks out.
 */
async function completeTwoFactorLogin({ userId, ipAddress }) {
  const user = await userModel.findById(userId);
  if (!user) throw new AuthenticationError('User not found');
  if (user.status !== 'active') throw new AuthenticationError('Your account is not active.');

  const tokenPayload = { id: user.id, email: user.email, role: user.role, role_id: user.role_id };
  const accessToken  = generateAccessToken(tokenPayload);
  const rawRefresh   = generateRefreshToken();
  const hashedRefresh = hashToken(rawRefresh);
  const expiresAt    = getRefreshTokenExpiry();

  await authModel.saveRefreshToken({ userId: user.id, hashedToken: hashedRefresh, expiresAt });
  await logActivity({ performedBy: user.id, action: ACTIONS.USER_LOGIN, module: 'auth', description: `User logged in (2FA): ${user.email}`, ipAddress });

  const { password_hash, ...safeUser } = user;
  return { accessToken, rawRefreshToken: rawRefresh, user: safeUser };
}

async function logout({ rawRefreshToken, userId, ipAddress }) {
  if (rawRefreshToken) {
    await authModel.revokeRefreshToken(hashToken(rawRefreshToken));
  }
  if (userId) {
    await logActivity({ performedBy: userId, action: ACTIONS.USER_LOGOUT, module: 'auth', description: 'User logged out', ipAddress });
  }
}

async function refresh(rawRefreshToken) {
  if (!rawRefreshToken) throw new AuthenticationError('Refresh token is missing');

  const tokenRecord = await authModel.findRefreshToken(hashToken(rawRefreshToken));
  if (!tokenRecord) throw new AuthenticationError('Refresh token is invalid, expired, or revoked');

  const user = await userModel.findById(tokenRecord.user_id);
  if (!user || user.status !== 'active') throw new AuthenticationError('User account is not active');

  // Rotate: revoke old, issue new
  await authModel.revokeRefreshToken(hashToken(rawRefreshToken));
  const newRaw     = generateRefreshToken();
  const newHashed  = hashToken(newRaw);
  const expiresAt  = getRefreshTokenExpiry();
  await authModel.saveRefreshToken({ userId: user.id, hashedToken: newHashed, expiresAt });

  const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role, role_id: user.role_id });
  return { accessToken, rawRefreshToken: newRaw };
}

async function forgotPassword({ email }) {
  const user = await userModel.findByEmail(email);
  // Always return 200 to prevent email enumeration
  if (!user) return;

  const { raw, hashed, expires } = generatePasswordResetToken();
  await authModel.savePasswordReset({ userId: user.id, hashedToken: hashed, expiresAt: expires });

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetUrl    = `${frontendUrl}/reset-password?token=${raw}`;

  await sendPasswordResetEmail({ toEmail: user.email, toName: user.name, resetUrl });
  await createNotification({ userId: user.id, title: 'Password Reset Requested', message: 'A password reset link has been sent to your email.', type: 'warning' });
}

async function resetPassword({ token, password }) {
  const hashed = hashToken(token);
  const record = await authModel.findPasswordReset(hashed);

  if (!record) throw new BadRequestError('Reset token is invalid or has expired');

  const hash = await bcrypt.hash(password, 12);
  await userModel.update(record.user_id, { password_hash: hash });
  await authModel.markPasswordResetUsed(record.id);
  await authModel.revokeAllUserTokens(record.user_id);

  const user = await userModel.findById(record.user_id);
  if (user) {
    await createNotification({ userId: user.id, title: 'Password Changed', message: 'Your password was successfully reset.', type: 'success' });
    await logActivity({ performedBy: record.user_id, action: ACTIONS.PASSWORD_RESET, module: 'auth', description: 'Password reset successfully' });
  }
}

module.exports = { register, login, completeTwoFactorLogin, logout, refresh, forgotPassword, resetPassword };
