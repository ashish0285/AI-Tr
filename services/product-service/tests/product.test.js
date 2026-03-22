const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { Category, Product } = require('../src/models/index');

process.env.JWT_SECRET = 'test-secret';

const makeToken = (role, id = 1) => jwt.sign({ id, role, email: 'test@test.com' }, 'test-secret');

let sellerToken, adminToken, buyerToken, categoryId;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  const cat = await Category.create({ name: 'Electronics', slug: 'electronics' });
  categoryId = cat.id;
  sellerToken = makeToken('seller', 10);
  adminToken = makeToken('admin', 20);
  buyerToken = makeToken('buyer', 30);
});

afterAll(async () => { await sequelize.close(); });

describe('GET /api/products', () => {
  it('lists products publicly', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.products)).toBe(true);
  });
});

describe('POST /api/products', () => {
  it('seller can create product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ name: 'Laptop Pro', price: 999.99, stock: 50, category_id: categoryId });
    expect(res.status).toBe(201);
    expect(res.body.data.product.name).toBe('Laptop Pro');
  });

  it('buyer cannot create product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ name: 'Test', price: 10, stock: 5, category_id: categoryId });
    expect(res.status).toBe(403);
  });

  it('unauthenticated cannot create product', async () => {
    const res = await request(app)
      .post('/api/products')
      .send({ name: 'Test', price: 10, stock: 5, category_id: categoryId });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/products/:id', () => {
  it('returns product details', async () => {
    const product = await Product.create({
      name: 'Headphones', slug: 'headphones', price: 49.99, stock: 100,
      category_id: categoryId, seller_id: 10,
    });
    const res = await request(app).get(`/api/products/${product.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.product.id).toBe(product.id);
  });

  it('returns 404 for missing product', async () => {
    const res = await request(app).get('/api/products/99999');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/categories', () => {
  it('returns categories list', async () => {
    const res = await request(app).get('/api/products/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.categories.length).toBeGreaterThan(0);
  });
});
