'use strict';

const { z } = require('zod');

const createRoleSchema = z.object({
  name:           z.string().min(2).max(50).transform(v => v.toUpperCase()),
  description:    z.string().optional().or(z.literal('')).transform(v => v || null),
  permission_ids: z.array(z.number().int().positive()).default([]),
});

const updateRoleSchema = z.object({
  name:           z.string().min(2).max(50).transform(v => v.toUpperCase()).optional(),
  description:    z.string().optional().or(z.literal('')).transform(v => v || null),
  permission_ids: z.array(z.number().int().positive()).optional(),
});

module.exports = { createRoleSchema, updateRoleSchema };
