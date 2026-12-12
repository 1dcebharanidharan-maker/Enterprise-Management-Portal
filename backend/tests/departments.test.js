'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const request = require('supertest');
const app     = require('../app');

const BASE = '/api/departments';

let adminToken   = '';
let managerToken = '';
let employeeToken= '';
let createdDeptId= null;

beforeAll(async () => {
  const a = await request(app).post('/api/auth/login').send({ email: 'admin@enterprise.com',      password: 'Admin@1234' });
  const m = await request(app).post('/api/auth/login').send({ email: 'hr.manager@enterprise.com', password: 'Manager@1234' });
  const e = await request(app).post('/api/auth/login').send({ email: 'alice@enterprise.com',       password: 'Employee@1234' });

  adminToken    = a.body.data?.accessToken;
  managerToken  = m.body.data?.accessToken;
  employeeToken = e.body.data?.accessToken;
});

describe('GET /api/departments', () => {
  it('returns 200 for admin', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty('total');
  });

  it('returns 200 for manager', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
  });

  it('returns 403 for employee', async () => {
    const res = await request(app).get(BASE).set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });

  it('supports search', async () => {
    const res = await request(app)
      .get(`${BASE}?search=IT`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});

describe('POST /api/departments', () => {
  it('creates a department', async () => {
    const payload = { name: 'Test Department', code: `TST${Date.now()}`.slice(0, 10), status: 'active' };
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe(payload.code.toUpperCase());
    createdDeptId = res.body.data.id;
  });

  it('returns 409 for duplicate code', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'HR Copy', code: 'HR', status: 'active' });
    expect(res.status).toBe(409);
  });

  it('returns 403 for manager', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'New Dept', code: 'XYZ', status: 'active' });
    expect(res.status).toBe(403);
  });

  it('returns 422 for missing name', async () => {
    const res = await request(app)
      .post(BASE)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'ABC', status: 'active' });
    expect(res.status).toBe(422);
  });
});

describe('GET /api/departments/:id', () => {
  it('returns department with employees', async () => {
    const res = await request(app)
      .get(`${BASE}/1`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('employees');
  });

  it('returns 404 for non-existent', async () => {
    const res = await request(app)
      .get(`${BASE}/99999`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/departments/:id', () => {
  it('updates a department', async () => {
    if (!createdDeptId) return;
    const res = await request(app)
      .put(`${BASE}/${createdDeptId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Test Department', status: 'inactive' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Updated Test Department');
  });
});

describe('DELETE /api/departments/:id', () => {
  it('soft-deletes a department with no employees', async () => {
    if (!createdDeptId) return;
    const res = await request(app)
      .delete(`${BASE}/${createdDeptId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('refuses to delete department with active employees', async () => {
    // Department 1 (HR) has employees
    const res = await request(app)
      .delete(`${BASE}/1`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});
