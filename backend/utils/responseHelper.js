'use strict';

/**
 * Send a standard success response.
 */
function success(res, { message = 'Success', data = null, meta = null, statusCode = 200 } = {}) {
  const body = { success: true, message };
  if (data !== null) body.data = data;
  if (meta !== null) body.meta = meta;
  return res.status(statusCode).json(body);
}

/**
 * Send a standard error response (use sparingly — prefer throwing AppError subclasses).
 */
function error(res, { message = 'Error', statusCode = 400, errors = null } = {}) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

/**
 * Build pagination meta object.
 */
function paginationMeta(page, limit, total) {
  return {
    page:       Number(page),
    limit:      Number(limit),
    total:      Number(total),
    totalPages: Math.ceil(total / limit),
  };
}

module.exports = { success, error, paginationMeta };
