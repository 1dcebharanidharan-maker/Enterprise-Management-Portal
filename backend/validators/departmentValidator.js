'use strict';

const { z } = require('zod');

const createDepartmentSchema = z.object({
  name:        z.string().min(2).max(100),
  code:        z.string().min(2).max(20).transform(v => v.toUpperCase()),
  description: z.string().optional().or(z.literal('')).transform(v => v || null),
  manager_id:  z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional().transform(v => (v === '' ? null : v)),
  status:      z.enum(['active', 'inactive']).default('active'),
});

const updateDepartmentSchema = z.object({
  name:        z.string().min(2).max(100).optional(),
  code:        z.string().min(2).max(20).transform(v => v.toUpperCase()).optional(),
  description: z.string().optional().or(z.literal('')).transform(v => v || null),
  manager_id:  z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional().transform(v => (v === '' ? null : v)),
  status:      z.enum(['active', 'inactive']).optional(),
});

const departmentQuerySchema = z.object({
  page:   z.coerce.number().int().positive().default(1),
  limit:  z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional().default(''),
  status: z.enum(['active', 'inactive']).optional(),
  sortBy: z.enum(['name', 'code', 'created_at', 'status']).default('name'),
  order:  z.enum(['asc', 'desc']).default('asc'),
});

module.exports = { createDepartmentSchema, updateDepartmentSchema, departmentQuerySchema };
