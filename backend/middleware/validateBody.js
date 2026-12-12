'use strict';

const { ValidationError } = require('../utils/AppError');

/**
 * Zod request body validation middleware factory.
 * Usage: validateBody(myZodSchema)
 *
 * @param {import('zod').ZodSchema} schema
 */
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        field:   e.path.join('.'),
        message: e.message,
      }));
      return next(new ValidationError('Validation failed', errors));
    }

    // Replace req.body with the coerced/stripped Zod output
    req.body = result.data;
    next();
  };
}

/**
 * Zod query parameter validation middleware factory.
 * Usage: validateQuery(myZodSchema)
 *
 * @param {import('zod').ZodSchema} schema
 */
function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        field:   e.path.join('.'),
        message: e.message,
      }));
      return next(new ValidationError('Invalid query parameters', errors));
    }

    req.query = result.data;
    next();
  };
}

module.exports = { validateBody, validateQuery };
