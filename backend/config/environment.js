'use strict';

/**
 * Validates all required environment variables on application startup.
 * Exits the process with a clear error message if any are missing.
 */
function validateEnvironment() {
  const required = {
    // Server
    PORT: 'Express server port (e.g. 5000)',
    // Database
    DB_HOST:     'MySQL host (e.g. localhost)',
    DB_USER:     'MySQL username',
    DB_PASSWORD: 'MySQL password',
    DB_NAME:     'MySQL database name (enterprise_management)',
    // JWT
    JWT_ACCESS_SECRET:  '64-character random secret for signing access tokens',
    JWT_REFRESH_SECRET: '64-character random secret for signing refresh tokens',
    // Frontend
    FRONTEND_URL: 'Allowed CORS origin (e.g. http://localhost:5173)',
  };

  const missing = Object.keys(required).filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('\n❌  Missing required environment variables:\n');
    missing.forEach((key) => {
      console.error(`   ${key.padEnd(22)} — ${required[key]}`);
    });
    console.error('\nCopy backend/.env.example to backend/.env and fill in all values.\n');
    process.exit(1);
  }

  // Warn about optional but recommended variables
  const optional = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];
  const missingOptional = optional.filter((key) => !process.env[key]);
  if (missingOptional.length > 0) {
    console.warn(
      `⚠️   Optional SMTP variables not set (${missingOptional.join(', ')}). ` +
      'Forgot-password emails will not be sent.'
    );
  }

  console.log('✅  Environment variables validated');
}

module.exports = { validateEnvironment };
