const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

process.env.JWT_SECRET = 'test-secret';

// In-memory Redis mock
const store = {};
const redisMock = {
  get: jest.fn(async (key) => store[key] || null),
  setex: jest.fn(async (key, _ttl, val) => { store[key] = val; return 'OK'; }),
  del: jest.fn(async (key) => { delete store[key]; return 1; }),
};

jest.mock('../src/utils/redis', () => ({
  getRedisClient: () => redisMock,
}));

const makeToken = (id = 1) => jwt.sign({ id, role: 'buyer', email: 'test@test.com' }, 'test-secret');
const token = makeToken(42);

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  jest.clearAllMocks();
  redisMock.get.mockImplementation(async (key) => store[key] || null);
  redisMock.setex.mockImplementation(async (key, _ttl, val) => { store[key] = val; return 'OK'; });
  redisMock.del.mockImplementation(async (key) => { delete store[key]; return 1; });
});

describe('GET /api/cart', () => {
  it('returns empty cart for new user', async () => {
    const res = await request(app).get('/api/cart').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.cart.items).toHaveLength(0);
    expect(res.body.data.total).toBe('0.00');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/cart/items', () => {
  it('adds item to cart', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 1, quantity: 2, product_data: { name: 'Laptop', price: '999.99' } });
    expect(res.status).toBe(200);
    expect(res.body.data.cart.items).toHaveLength(1);
    expect(res.body.data.cart.items[0].quantity).toBe(2);
  });

  it('increments quantity for duplicate product', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 1, quantity: 1, product_data: { name: 'Laptop', price: '999.99' } });
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 1, quantity: 3, product_data: {} });
    expect(res.body.data.cart.items[0].quantity).toBe(4);
  });
});

describe('PUT /api/cart/items/:productId', () => {
  it('updates item quantity', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 5, quantity: 1, product_data: { price: '10.00' } });
    const res = await request(app)
      .put('/api/cart/items/5')
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 10 });
    expect(res.status).toBe(200);
    expect(res.body.data.cart.items[0].quantity).toBe(10);
  });
});

describe('DELETE /api/cart/items/:productId', () => {
  it('removes item from cart', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 7, quantity: 1, product_data: {} });
    const res = await request(app)
      .delete('/api/cart/items/7')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.cart.items).toHaveLength(0);
  });
});

describe('DELETE /api/cart', () => {
  it('clears entire cart', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ product_id: 8, quantity: 1, product_data: {} });
    const res = await request(app).delete('/api/cart').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.message || res.body.data).toBeDefined();
  });
});
