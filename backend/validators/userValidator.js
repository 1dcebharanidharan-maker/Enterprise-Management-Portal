'use strict';

const { z } = require('zod');
const { passwordSchema } = require('./authValidator');

const createUserSchema = z.object({
  name:          z.string().min(2).max(150),
  email:         z.string().email('Invalid email address'),
  phone:         z.string().regex(/^\+?[\d\s\-(). ]{7,20}$/).optional().or(z.literal('')).transform(v => v || null),
  password:      passwordSchema,
  department_id: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()])
                   .optional()
                   .transform(v => (v === '' ? null : v)),
  role_id:       z.coerce.number().int().positive({ message: 'Role is required' }),
  status:        z.enum(['active', 'inactive', 'suspended']).default('active'),
});

const updateUserSchema = z.object({
  name:          z.string().min(2).max(150).optional(),
  email:         z.string().email('Invalid email address').optional(),
  phone:         z.string().regex(/^\+?[\d\s\-(). ]{7,20}$/).optional().or(z.literal('')).transform(v => v || null),
  password:      passwordSchema.optional().or(z.literal('')).transform(v => v || undefined),
  department_id: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()])
                   .optional()
                   .transform(v => (v === '' ? null : v)),
  role_id:       z.coerce.number().int().positive().optional(),
  status:        z.enum(['active', 'inactive', 'suspended']).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['active', 'inactive', 'suspended'], { required_error: 'Status is required' }),
});

const bulkStatusSchema = z.object({
  ids:    z.array(z.number().int().positive()).min(1, 'At least one user ID is required'),
  status: z.enum(['active', 'inactive', 'suspended']),
});

const userQuerySchema = z.object({
  page:            z.coerce.number().int().positive().default(1),
  limit:           z.coerce.number().int().min(1).max(1000).default(10),
  search:          z.string().optional().default(''),
  department:      z.coerce.number().int().positive().optional(),
  role:            z.coerce.number().int().positive().optional(),
  status:          z.enum(['active', 'inactive', 'suspended']).optional(),
  from:            z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to:              z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sortBy:          z.enum(['name', 'email', 'created_at', 'status', 'employee_id']).default('created_at'),
  order:           z.enum(['asc', 'desc']).default('desc'),
  include_deleted: z.union([z.boolean(), z.string()]).optional().transform(v => v === true || v === 'true'),
});

module.exports = { createUserSchema, updateUserSchema, updateStatusSchema, bulkStatusSchema, userQuerySchema };
