'use strict';

const nodemailer = require('nodemailer');

function createTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null; // Email not configured
  }

  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendPasswordResetEmail({ toEmail, toName, resetUrl }) {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('[Email] SMTP not configured. Reset URL:', resetUrl);
    return;
  }

  await transporter.sendMail({
    from:    `"Enterprise Portal" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to:      toEmail,
    subject: 'Password Reset Request – Enterprise Management Portal',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2 style="color: #1d4ed8;">Password Reset Request</h2>
        <p>Hello <strong>${toName}</strong>,</p>
        <p>We received a request to reset your password. Click the button below to set a new password.
           This link expires in <strong>1 hour</strong>.</p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}"
             style="background:#1d4ed8;color:#fff;padding:14px 28px;border-radius:6px;text-decoration:none;font-size:16px;">
            Reset My Password
          </a>
        </div>
        <p>If you did not request this, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #6b7280; font-size: 12px;">
          Enterprise Management Portal &nbsp;|&nbsp; This email was sent to ${toEmail}
        </p>
      </div>
    `,
  });
}

module.exports = { sendPasswordResetEmail };
