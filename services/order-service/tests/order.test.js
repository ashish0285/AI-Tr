const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { Order } = require('../src/models/index');

process.env.JWT_SECRET = 'test-secret';
const makeToken = (role, id = 1) => jwt.sign({ id, role, email: 'test@test.com' }, 'test-secret');

const buyerToken = makeToken('buyer', 1);
const sellerToken = makeToken('seller', 2);
const adminToken = makeToken('admin', 3);

const mockOrderPayload = {
  items: [{ product_id: 1, seller_id: 2, quantity: 2, unit_price: 29.99 }],
  shipping_address: { street: '123 Main St', city: 'Portland', state: 'OR', zip_code: '97201', country: 'US' },
};

beforeAll(async () => { await sequelize.sync({ force: true }); });
afterAll(async () => { await sequelize.close(); });
afterEach(async () => { await Order.destroy({ where: {}, truncate: true, cascade: true }); });

describe('POST /api/orders', () => {
  it('buyer can create order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(mockOrderPayload);
    expect(res.status).toBe(201);
    expect(res.body.data.order.status).toBe('pending');
    expect(res.body.data.order.buyer_id).toBe(1);
  });

  it('seller cannot create order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send(mockOrderPayload);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/orders', () => {
  it('buyer sees only their orders', async () => {
    await request(app).post('/api/orders').set('Authorization', `Bearer ${buyerToken}`).send(mockOrderPayload);
    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.orders.every((o) => o.buyer_id === 1)).toBe(true);
  });
});

describe('PUT /api/orders/:id/status', () => {
  it('seller can update order status', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(mockOrderPayload);
    const orderId = createRes.body.data.order.id;

    const res = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'confirmed' });
    expect(res.status).toBe(200);
    expect(res.body.data.order.status).toBe('confirmed');
  });
});

describe('PUT /api/orders/:id/cancel', () => {
  it('buyer can cancel pending order', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send(mockOrderPayload);
    const orderId = createRes.body.data.order.id;

    const res = await request(app)
      .put(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.order.status).toBe('cancelled');
  });
});
