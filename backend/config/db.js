'use strict';

const mysql = require('mysql2/promise');

// Validate required environment variables before creating the pool
const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`[DB] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const pool = mysql.createPool({
  host:               process.env.DB_HOST,
  port:               parseInt(process.env.DB_PORT, 10) || 3306,
  user:               process.env.DB_USER,
  password:           process.env.DB_PASSWORD,
  database:           process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit:    parseInt(process.env.DB_POOL_SIZE, 10) || 10,
  queueLimit:         0,
  enableKeepAlive:    true,
  keepAliveInitialDelay: 0,
  timezone:           'Z',       // Store/retrieve datetimes as UTC
  dateStrings:        false,     // Return JavaScript Date objects
  multipleStatements: false,     // Prevent multi-statement injection
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1'].includes(process.env.DB_HOST),
});

/**
 * Test database connectivity at startup.
 * Logs success or exits the process on failure.
 */
async function testConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log(`✅  MySQL connected → ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`);
  } catch (err) {
    console.error('❌  MySQL connection failed:', err.message);
    process.exit(1);
  } finally {
    if (conn) conn.release();
  }
}

/**
 * Execute a query using the pool.
 * @param {string} sql   - Parameterized SQL string
 * @param {Array}  params - Bound parameter values
 * @returns {Promise<[rows, fields]>}
 */
async function query(sql, params = []) {
  return pool.execute(sql, params);
}

/**
 * Obtain a raw connection from the pool for transaction use.
 * Caller is responsible for conn.release().
 * @returns {Promise<mysql.PoolConnection>}
 */
async function getConnection() {
  return pool.getConnection();
}

module.exports = { pool, query, getConnection, testConnection };
