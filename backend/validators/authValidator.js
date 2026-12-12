'use strict';

const { z } = require('zod');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/,    'Password must contain at least one digit')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

const registerSchema = z.object({
  name:            z.string().min(2, 'Name must be at least 2 characters').max(150),
  email:           z.string().email('Invalid email address'),
  phone:           z.string().regex(/^\+?[\d\s\-(). ]{7,20}$/, 'Invalid phone number').optional().or(z.literal('')).transform(v => v || null),
  department_id:   z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional().transform(v => (v === '' ? null : v)),
  password:        passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm password is required'),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path:    ['confirmPassword'],
});

const loginSchema = z.object({
  email:    z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token:           z.string().min(1, 'Token is required'),
  password:        passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm password is required'),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path:    ['confirmPassword'],
});

module.exports = { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, passwordSchema };
