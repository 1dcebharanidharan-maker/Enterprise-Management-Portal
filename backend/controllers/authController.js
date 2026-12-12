'use strict';

const authService = require('../services/authService');
const { query } = require('../config/db');
const { success }  = require('../utils/responseHelper');
const { hashToken } = require('../utils/tokenUtils');

async function publicDepartments(req, res, next) {
  try {
    const [rows] = await query(
      `SELECT id, name, code FROM departments WHERE deleted_at IS NULL AND status = 'active' ORDER BY name ASC`
    );
    success(res, { message: 'Departments retrieved', data: rows });
  } catch (err) { next(err); }
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path:     '/api/auth/refresh',
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body);
    success(res, { message: 'Registration successful', data: user, statusCode: 201 });
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const { accessToken, rawRefreshToken, user, requiresTwoFactor, userId } =
      await authService.login({ ...req.body, ipAddress: req.ip });

    // 2FA challenge — password correct, but token required
    if (requiresTwoFactor) {
      return success(res, {
        message: 'Two-factor verification required',
        data: { requiresTwoFactor: true, userId },
      });
    }

    const COOKIE_OPTIONS = {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      path:     '/api/auth/refresh',
      maxAge:   7 * 24 * 60 * 60 * 1000,
    };
    res.cookie('refreshToken', rawRefreshToken, COOKIE_OPTIONS);
    success(res, { message: 'Login successful', data: { accessToken, user } });
  } catch (err) { next(err); }
}

async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
    await authService.logout({ rawRefreshToken, userId: req.user?.id, ipAddress: req.ip });
    res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
    success(res, { message: 'Logged out successfully', data: null });
  } catch (err) { next(err); }
}

async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
    const { accessToken, rawRefreshToken: newRaw } = await authService.refresh(rawRefreshToken);
    res.cookie('refreshToken', newRaw, COOKIE_OPTIONS);
    success(res, { message: 'Token refreshed', data: { accessToken } });
  } catch (err) { next(err); }
}

async function forgotPassword(req, res, next) {
  try {
    await authService.forgotPassword({ email: req.body.email });
    // Always 200 regardless of whether email exists (prevent enumeration)
    success(res, { message: 'If that email exists, a reset link has been sent.', data: null });
  } catch (err) { next(err); }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword({ token: req.body.token, password: req.body.password });
    res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
    success(res, { message: 'Password reset successfully', data: null });
  } catch (err) { next(err); }
}

module.exports = { register, login, logout, refresh, forgotPassword, resetPassword, publicDepartments };
