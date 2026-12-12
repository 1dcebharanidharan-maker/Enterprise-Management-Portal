'use strict';

/**
 * Authentication API Tests
 * Run: npm test (from backend/)
 *
 * Requires a running MySQL instance with the enterprise_management
 * database seeded. Set TEST_DB_* env vars or use the same .env.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const request = require('supertest');
const app     = require('../app');

const BASE = '/api/auth';

describe('POST /api/auth/register', () => {
  const validUser = {
    name:            'Test User',
    email:           `test.${Date.now()}@enterprise.com`,
    password:        'Secret@123',
    confirmPassword: 'Secret@123',
  };

  it('registers a new user and returns 201', async () => {
    const res = await request(app).post(`${BASE}/register`).send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(validUser.email);
    expect(res.body.data).not.toHaveProperty('password_hash');
  });

  it('returns 422 for invalid email', async () => {
    const res = await request(app).post(`${BASE}/register`).send({ ...validUser, email: 'not-an-email' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it('returns 422 when passwords do not match', async () => {
    const res = await request(app).post(`${BASE}/register`).send({ ...validUser, confirmPassword: 'Different@1' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for weak password', async () => {
    const res = await request(app).post(`${BASE}/register`).send({ ...validUser, password: 'weak', confirmPassword: 'weak' });
    expect(res.status).toBe(422);
  });

  it('returns 409 when email already exists', async () => {
    // Register the same user twice
    await request(app).post(`${BASE}/register`).send(validUser);
    const res = await request(app).post(`${BASE}/register`).send(validUser);
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with valid admin credentials', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    'admin@enterprise.com',
      password: 'Admin@1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.role).toBe('ADMIN');
    expect(res.body.data.user).not.toHaveProperty('password_hash');
  });

  it('returns 401 for wrong password', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    'admin@enterprise.com',
      password: 'WrongPassword@1',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 for non-existent email', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    'nobody@enterprise.com',
      password: 'Admin@1234',
    });
    expect(res.status).toBe(401);
  });

  it('returns 422 for missing fields', async () => {
    const res = await request(app).post(`${BASE}/login`).send({ email: 'admin@enterprise.com' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/logout', () => {
  it('requires authentication', async () => {
    const res = await request(app).post(`${BASE}/logout`);
    expect(res.status).toBe(401);
  });

  it('logs out authenticated user', async () => {
    const loginRes = await request(app).post(`${BASE}/login`).send({
      email: 'admin@enterprise.com', password: 'Admin@1234',
    });
    const token = loginRes.body.data.accessToken;

    const res = await request(app)
      .post(`${BASE}/logout`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('always returns 200 regardless of email existence', async () => {
    const res1 = await request(app).post(`${BASE}/forgot-password`).send({ email: 'admin@enterprise.com' });
    expect(res1.status).toBe(200);

    const res2 = await request(app).post(`${BASE}/forgot-password`).send({ email: 'nobody@example.com' });
    expect(res2.status).toBe(200);
  });

  it('returns 422 for invalid email', async () => {
    const res = await request(app).post(`${BASE}/forgot-password`).send({ email: 'not-email' });
    expect(res.status).toBe(422);
  });
});
