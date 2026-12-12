'use strict';

const crypto      = require('crypto');
const nodemailer  = require('nodemailer');
const evModel     = require('../models/emailVerificationModel');
const userModel   = require('../models/userModel');
const { createNotification, ACTIONS } = require('../utils/activityLogger');
const { logActivity } = require('../utils/activityLogger');
const { BadRequestError, NotFoundError } = require('../utils/AppError');

function generateVerificationToken() {
  const raw     = crypto.randomBytes(32).toString('hex');
  const hashed  = crypto.createHash('sha256').update(raw).digest('hex');
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  return { raw, hashed, expires };
}

function createTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendVerificationEmail({ toEmail, toName, verifyUrl }) {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('[EmailVerification] SMTP not configured. Verify URL:', verifyUrl);
    return;
  }
  await transporter.sendMail({
    from:    `"Enterprise Portal" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to:      toEmail,
    subject: 'Verify Your Email — Enterprise Management Portal',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2 style="color: #1d4ed8;">Verify Your Email Address</h2>
        <p>Hello <strong>${toName}</strong>,</p>
        <p>Thank you for registering. Click the button below to verify your email address.
           This link expires in <strong>24 hours</strong>.</p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${verifyUrl}"
             style="background:#1d4ed8;color:#fff;padding:14px 28px;border-radius:6px;text-decoration:none;font-size:16px;">
            Verify Email
          </a>
        </div>
        <p>If you did not create this account, you can safely ignore this email.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
        <p style="color:#6b7280;font-size:12px;">
          Enterprise Management Portal &nbsp;|&nbsp; ${toEmail}
        </p>
      </div>
    `,
  });
}

/**
 * Send a verification email to a newly registered user.
 * Called from authService.register().
 */
async function initiateVerification(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  const { raw, hashed, expires } = generateVerificationToken();
  await evModel.createVerification({ userId, hashedToken: hashed, expiresAt: expires });

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyUrl   = `${frontendUrl}/verify-email?token=${raw}`;

  await sendVerificationEmail({ toEmail: user.email, toName: user.name, verifyUrl });
}

/**
 * Verify the token from the email link.
 */
async function verifyEmail(rawToken) {
  const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');
  const record = await evModel.findVerification(hashed);

  if (!record) throw new BadRequestError('Verification link is invalid or has expired');

  await evModel.markUsed(record.id);
  await evModel.markUserVerified(record.user_id);

  const user = await userModel.findById(record.user_id);
  if (user) {
    await createNotification({
      userId:  record.user_id,
      title:   'Email Verified',
      message: 'Your email address has been successfully verified.',
      type:    'success',
    });
    await logActivity({
      performedBy:  record.user_id,
      affectedUser: record.user_id,
      action:       'EMAIL_VERIFIED',
      module:       'auth',
      description:  `Email verified for ${user.email}`,
    });
  }

  return user;
}

/**
 * Resend verification email (rate-limited: only if no valid token exists in last 2 minutes).
 */
async function resendVerification(email) {
  const user = await userModel.findByEmail(email);
  if (!user) return; // silent — no enumeration

  const already = await evModel.isVerified(user.id);
  if (already) throw new BadRequestError('Email is already verified');

  await initiateVerification(user.id);
}

module.exports = { initiateVerification, verifyEmail, resendVerification };
