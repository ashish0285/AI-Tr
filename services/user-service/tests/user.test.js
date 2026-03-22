const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { User } = require('../src/models/user.model');

process.env.JWT_SECRET = 'test-secret';

const makeToken = (payload) => jwt.sign(payload, 'test-secret');

let adminToken, buyerToken, adminId, buyerId;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('password123', 10);

  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', password_hash: hash, role: 'admin' });
  const buyer = await User.create({ name: 'Buyer', email: 'buyer@test.com', password_hash: hash, role: 'buyer' });

  adminId = admin.id;
  buyerId = buyer.id;
  adminToken = makeToken({ id: admin.id, role: 'admin', email: admin.email });
  buyerToken = makeToken({ id: buyer.id, role: 'buyer', email: buyer.email });
});

afterAll(async () => { await sequelize.close(); });

describe('GET /api/users/profile', () => {
  it('returns profile for authenticated user', async () => {
    const res = await request(app).get('/api/users/profile').set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('buyer@test.com');
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  it('401 without token', async () => {
    const res = await request(app).get('/api/users/profile');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/users (admin)', () => {
  it('admin can list users', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users.length).toBeGreaterThanOrEqual(2);
  });

  it('buyer cannot list users', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/users/:id/role', () => {
  it('admin can update role', async () => {
    const res = await request(app)
      .put(`/api/users/${buyerId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'seller' });
    expect(res.status).toBe(200);
  });
});
