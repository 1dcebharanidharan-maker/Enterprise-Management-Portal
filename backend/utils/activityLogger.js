'use strict';

const { query } = require('../config/db');

/**
 * Insert an activity log entry.
 * Silently swallows errors so a logging failure never breaks the main request.
 */
async function logActivity({ performedBy, affectedUser = null, action, module, description, ipAddress = null }) {
  try {
    await query(
      `INSERT INTO activity_logs (performed_by, affected_user, action, module, description, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [performedBy, affectedUser, action, module, description, ipAddress]
    );

    // Broadcast live update to all connected admins
    try {
      const { broadcastToAdmins } = require('./socketManager');
      broadcastToAdmins('activity:new', {
        performed_by: performedBy,
        action,
        module,
        description,
        created_at: new Date().toISOString(),
      });
    } catch { /* socket not initialised yet — ignore */ }

  } catch (err) {
    console.error('[ActivityLogger] Failed to write log:', err.message);
  }
}

/**
 * Create a notification for a user.
 * Persists to DB and pushes live via Socket.io if connected.
 */
async function createNotification({ userId, title, message, type = 'info' }) {
  try {
    await query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)`,
      [userId, title, message, type]
    );

    // Push live to the user's socket room
    try {
      const { getIO } = require('./socketManager');
      const io = getIO();
      if (io) {
        io.to(`user:${userId}`).emit('notification:new', {
          title,
          message,
          type,
          created_at: new Date().toISOString(),
        });
      }
    } catch { /* socket not initialised yet — ignore */ }

  } catch (err) {
    console.error('[ActivityLogger] Failed to create notification:', err.message);
  }
}

// Action name constants
const ACTIONS = {
  CREATE_USER:         'CREATE_USER',
  UPDATE_USER:         'UPDATE_USER',
  DELETE_USER:         'DELETE_USER',
  RESTORE_USER:        'RESTORE_USER',
  CHANGE_USER_STATUS:  'CHANGE_USER_STATUS',
  CHANGE_USER_ROLE:    'CHANGE_USER_ROLE',
  CREATE_DEPARTMENT:   'CREATE_DEPARTMENT',
  UPDATE_DEPARTMENT:   'UPDATE_DEPARTMENT',
  DELETE_DEPARTMENT:   'DELETE_DEPARTMENT',
  CREATE_ROLE:         'CREATE_ROLE',
  UPDATE_ROLE:         'UPDATE_ROLE',
  DELETE_ROLE:         'DELETE_ROLE',
  USER_LOGIN:          'USER_LOGIN',
  USER_LOGOUT:         'USER_LOGOUT',
  PASSWORD_RESET:      'PASSWORD_RESET',
  BULK_STATUS_UPDATE:  'BULK_STATUS_UPDATE',
};

module.exports = { logActivity, createNotification, ACTIONS };
