'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const request = require('supertest');
const app     = require('../app');

let adminToken   = '';
let employeeToken= '';

beforeAll(async () => {
  const a = await request(app).post('/api/auth/login').send({ email: 'admin@enterprise.com', password: 'Admin@1234' });
  const e = await request(app).post('/api/auth/login').send({ email: 'alice@enterprise.com', password: 'Employee@1234' });
  adminToken    = a.body.data?.accessToken;
  employeeToken = e.body.data?.accessToken;
});

describe('GET /api/dashboard/statistics', () => {
  it('returns statistics for admin', async () => {
    const res = await request(app)
      .get('/api/dashboard/statistics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('total_users');
    expect(res.body.data).toHaveProperty('active_users');
    expect(res.body.data).toHaveProperty('total_departments');
    expect(typeof res.body.data.total_users).toBe('number');
  });

  it('returns 403 for employee', async () => {
    const res = await request(app)
      .get('/api/dashboard/statistics')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/dashboard/user-growth', () => {
  it('returns growth data array', async () => {
    const res = await request(app)
      .get('/api/dashboard/user-growth?months=6')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('GET /api/dashboard/department-statistics', () => {
  it('returns department stats', async () => {
    const res = await request(app)
      .get('/api/dashboard/department-statistics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});

describe('GET /api/dashboard/recent-activities', () => {
  it('returns activity list for admin', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent-activities')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('returns 403 for employee', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent-activities')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
  });
});
