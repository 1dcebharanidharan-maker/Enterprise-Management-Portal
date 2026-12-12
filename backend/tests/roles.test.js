'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const request = require('supertest');
const app     = require('../app');

const BASE = '/api/roles';

let adminToken   = '';
let employeeToken= '';
let createdRoleId= null;

beforeAll(async () => {
  const a = await request(app).post('/api/auth/login').send({ email: 'admin@enterprise.com', password: 'Admin@1234' });
  const e = await request(app).post('/api/auth/login').send({ email: 'alice@enterprise.com', password: 'Employee@1234' });
  adminToken    = a.body.data?.accessToken;
  employeeToken = e.body.data?.accessToken;
});

describe('GET /api/roles', () => {
  it('returns roles list for admin', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('returns 403 for employee', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/roles/permissions', () => {
  it('returns all permissions', async () => {
    const res = await request(app)
      .get(`${BASE}/permissions`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(16);
  });
});

describe('POST /api/roles', () => {
  it('creates a new role with permissions', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `TESTROLE${Date.now()}`, description: 'Test role', permission_ids: [1, 5, 15] });
    expect(res.status).toBe(201);
    expect(res.body.data.permissions.length).toBe(3);
    createdRoleId = res.body.data.id;
  });

  it('returns 409 for duplicate role name', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ADMIN', description: 'Duplicate', permission_ids: [] });
    expect(res.status).toBe(409);
  });
});

describe('PUT /api/roles/:id', () => {
  it('updates a role and its permissions', async () => {
    if (!createdRoleId) return;
    const res = await request(app)
      .put(`${BASE}/${createdRoleId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated description', permission_ids: [1, 5] });
    expect(res.status).toBe(200);
    expect(res.body.data.permissions.length).toBe(2);
  });

  it('refuses to rename system role', async () => {
    const res = await request(app)
      .put(`${BASE}/1`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'SUPERADMIN' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/roles/:id', () => {
  it('deletes the created role', async () => {
    if (!createdRoleId) return;
    const res = await request(app)
      .delete(`${BASE}/${createdRoleId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('refuses to delete system role', async () => {
    const res = await request(app)
      .delete(`${BASE}/1`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});
