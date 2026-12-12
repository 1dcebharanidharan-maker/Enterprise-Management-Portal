'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const request = require('supertest');
const app     = require('../app');

const BASE = '/api/users';

let adminToken   = '';
let managerToken = '';
let employeeToken= '';
let createdUserId= null;

beforeAll(async () => {
  const a = await request(app).post('/api/auth/login').send({ email: 'admin@enterprise.com',      password: 'Admin@1234' });
  const m = await request(app).post('/api/auth/login').send({ email: 'hr.manager@enterprise.com', password: 'Manager@1234' });
  const e = await request(app).post('/api/auth/login').send({ email: 'alice@enterprise.com',       password: 'Employee@1234' });

  adminToken    = a.body.data?.accessToken;
  managerToken  = m.body.data?.accessToken;
  employeeToken = e.body.data?.accessToken;
});

describe('GET /api/users', () => {
  it('returns 200 for admin', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty('total');
  });

  it('returns 403 for employee', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get(BASE);
    expect(res.status).toBe(401);
  });

  it('supports search query param', async () => {
    const res = await request(app)
      .get(`${BASE}?search=admin`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('supports pagination', async () => {
    const res = await request(app)
      .get(`${BASE}?page=1&limit=2`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.meta.limit).toBe(2);
  });

  it('supports status filter', async () => {
    const res = await request(app)
      .get(`${BASE}?status=active`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    res.body.data.forEach(u => expect(u.status).toBe('active'));
  });
});

describe('POST /api/users', () => {
  const newUser = {
    name:          'API Test User',
    email:         `api.test.${Date.now()}@enterprise.com`,
    password:      'TestPass@123',
    role_id:       3,
    status:        'active',
  };

  it('creates a user and returns 201', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',     newUser.name)
      .field('email',    newUser.email)
      .field('password', newUser.password)
      .field('role_id',  newUser.role_id)
      .field('status',   newUser.status);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(newUser.email);
    expect(res.body.data).not.toHaveProperty('password_hash');
    createdUserId = res.body.data.id;
  });

  it('returns 403 for non-admin', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(newUser);
    expect(res.status).toBe(403);
  });

  it('returns 409 for duplicate email', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name',     newUser.name)
      .field('email',    newUser.email)
      .field('password', newUser.password)
      .field('role_id',  newUser.role_id);
    expect(res.status).toBe(409);
  });
});

describe('GET /api/users/:id', () => {
  it('returns user details for admin', async () => {
    const res = await request(app)
      .get(`${BASE}/1`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(1);
  });

  it('returns own profile for employee', async () => {
    // Alice is user 4
    const res = await request(app)
      .get(`${BASE}/4`)
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(200);
  });

  it('returns 404 for non-existent user', async () => {
    const res = await request(app)
      .get(`${BASE}/99999`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/users/:id/status', () => {
  it('updates user status', async () => {
    if (!createdUserId) return;
    const res = await request(app)
      .patch(`${BASE}/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'inactive' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('inactive');
  });

  it('returns 422 for invalid status', async () => {
    if (!createdUserId) return;
    const res = await request(app)
      .patch(`${BASE}/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'unknown' });
    expect(res.status).toBe(422);
  });
});

describe('DELETE /api/users/:id (soft)', () => {
  it('soft-deletes a user', async () => {
    if (!createdUserId) return;
    const res = await request(app)
      .delete(`${BASE}/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('returns 403 for non-admin', async () => {
    const res = await request(app)
      .delete(`${BASE}/1`)
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/users/:id/restore', () => {
  it('restores a soft-deleted user', async () => {
    if (!createdUserId) return;
    const res = await request(app)
      .patch(`${BASE}/${createdUserId}/restore`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});

describe('PATCH /api/users/bulk-status', () => {
  it('bulk-updates status of multiple users', async () => {
    const res = await request(app)
      .patch(`${BASE}/bulk-status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ids: [4, 5], status: 'active' });
    expect(res.status).toBe(200);
    expect(res.body.data.affected).toBeGreaterThanOrEqual(0);
  });
});
