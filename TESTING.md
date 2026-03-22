# Testing Guide

This project uses **Jest** and **Supertest** for testing Node.js services.

---

## Test Types

### Unit Tests
- Test individual functions, middleware, utilities
- Mock external dependencies (database, Redis, HTTP calls)
- Fast, isolated

### Integration Tests
- Test full request → response cycle
- Hit real database (PostgreSQL/MongoDB) in test environment
- Use test database or transactions with rollback

### E2E Tests (Future)
- Full user workflows across multiple services
- Could use Cypress or Playwright for frontend flows

---

## Running Tests

### Per Service
```bash
cd services/auth-service
npm test                # Run all tests
npm test -- --coverage  # With coverage
npm test -- -t "register"  # Single test suite
npm test -- --watch     # Watch mode (dev)
```

### All Services (script)
```bash
# From root (if we add a script) or manually:
for svc in services/*/; do
  echo "Testing ${svc}..."
  (cd "$svc" && npm test) || break
done
```

---

## Test Structure

```
service-name/
├── tests/
│   ├── auth.test.js
│   ├── user.test.js
│   └── __mocks__/      # Jest mocks (optional)
└── src/
    ├── controllers/
    ├── middleware/
    └── utils/
```

**Naming**: `*.test.js` or `*.spec.js`

---

## Example Test: Auth Service Registration

```javascript
// services/auth-service/tests/auth.test.js
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');

describe('Auth API', () => {
  beforeAll(async () => {
    // Ensure DB is connected and clean state
    await sequelize.sync({ force: true }); // WARNING: drops tables!
    // OR better: run specific SQL to clean test data only
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('POST /api/auth/register', () => {
    test('should register a new user with valid data', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        status: 'ok',
        data: expect.objectContaining({
          id: expect.any(Number),
          email: 'john@example.com',
          role: 'buyer',
          isActive: true,
          emailVerified: false,
        }),
      });
    });

    test('should reject duplicate email', async () => {
      // First registration
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'Password123!',
        });

      // Duplicate
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'john@example.com',
          password: 'Password456!',
        });

      expect(res.status).toBe(409); // Conflict
      expect(res.body.message).toMatch('already exists');
    });

    test('should reject weak password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: '123', // too short
        });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create user before each test
      await User.create({
        name: 'Test User',
        email: 'test@example.com',
        password_hash: await bcrypt.hash('Password123!', 12),
        role: 'buyer',
        is_active: true,
        email_verified: true,
      });
    });

    afterEach(async () => {
      await User.destroy({ where: { email: 'test@example.com' } });
    });

    test('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });

    test('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword',
        });

      expect(res.status).toBe(401);
    });
  });
});
```

---

## Database Testing Strategies

### Option 1: Separate Test Database
- Create `ecommerce_test` database
- Run `init.sql` against test DB before tests
- Use `NODE_ENV=test` to switch connection

**Pros**: Clean isolation, no risk to dev data
**Cons**: Requires DB setup, slower

### Option 2: Transaction Rollback (Recommended)
- Wrap each test in a transaction
- Rollback after test to restore DB state

```javascript
// In beforeAll or per test file
let transaction;

beforeEach(async () => {
  transaction = await sequelize.transaction();
});

afterEach(async () => {
  await transaction.rollback();
});

// All test queries inside transaction
await User.create({ ... }, { transaction });
```

**Pros**: Fast, consistent DB state
**Cons**: Requires wrapping every query

### Option 3: Use fixtures/seeds
- Load known fixtures before test suite
- Don't modify fixture data (tests are read-only)

---

## Mocking External Dependencies

### Redis Mock
```javascript
const redisMock = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue(null),
  del: jest.fn().mockResolvedValue(1),
  keys: jest.fn().mockResolvedValue([]),
};

jest.mock('../src/utils/redis', () => ({
  getRedisClient: () => redisMock,
}));
```

### Stripe Mock (payment-service)
```javascript
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    paymentIntents: {
      create: jest.fn().mockResolvedValue({ id: 'pi_test123' }),
    },
    webhooks: {
      constructEvent: jest.fn().mockReturnValue({ type: 'payment_intent.succeeded' }),
    },
  }));
});
```

---

## Environment for Tests

Create `.env.test` (never commit real secrets, only placeholders):

```bash
NODE_ENV=test
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce_test
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=test_secret
JWT_REFRESH_SECRET=test_refresh_secret
REDIS_URL=redis://localhost:6379
```

Jest config (`package.json` or `jest.config.js`):

```json
{
  "jest": {
    "testEnvironment": "node",
    "testMatch": ["**/tests/**/*.test.js"],
    "setupFilesAfterEnv": ["<rootDir>/tests/setup.js"],
    "verbose": true
  }
}
```

`tests/setup.js` – global test setup:

```javascript
// Set test env
process.env.NODE_ENV = 'test';

// Increase test timeout for async operations
jest.setTimeout(30000);
```

---

## Coverage

Enable coverage reporting:

```json
{
  "scripts": {
    "test:coverage": "jest --coverage --runInBand"
  },
  "jest": {
    "collectCoverageFrom": [
      "src/**/*.js",
      "!src/server.js"
    ],
    "coverageThreshold": {
      "global": {
        "branches": 70,
        "functions": 70,
        "lines": 70,
        "statements": 70
      }
    }
  }
}
```

Coverage reports generated in `coverage/` directory (HTML, lcov, etc.).

---

## API Integration Tests

Test the Nginx gateway and multiple services together:

```javascript
// tests/e2e/api.gateway.test.js
describe('API Gateway Routing', () => {
  test('routes /api/products to product-service', async () => {
    const res = await request('http://localhost')
      .get('/api/products')
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test('returns 404 for unknown route', async () => {
    const res = await request('http://localhost')
      .get('/api/unknown')
      .expect(404);
  });
});
```

---

## Service-Specific Testing Notes

### auth-service
- Test: registration, login, token refresh, token validation
- Use bcrypt to compare hashed passwords in tests
- Test Redis token storage/retrieval (mock Redis)
- Test authentication middleware

### user-service
- Test CRUD operations
- Test role-based access (admin endpoints)
- Test `authenticate` and `authorize('admin')` middlewares

### product-service
- Test category hierarchy (parent-child)
- Test product search/filters (pagination, price ranges)
- Test review creation and rating recalculation trigger
- Mock S3/image URLs if storing product images

### order-service
- Test order creation from cart (mocking cart-service responses)
- Test status transitions (only allowed transitions)
- Test that order_items are created with product snapshots
- Test notification-service webhook calls (mock HTTP)

### cart-service
- Test Redis operations (add, update, remove, clear)
- Test TTL behavior
- Mock product-service for price/stock validation
- Test expired cart cleanup (if implemented)

### payment-service
- Mock Stripe SDK thoroughly
- Test webhook signature verification
- Test PaymentIntent creation with different amounts
- Test idempotency (duplicate webhook handling)

### notification-service
- Mock nodemailer transport (don't send real emails)
- Test notification CRUD
- Test email template rendering
- Test MongoDB operations

---

## CI/CD Integration (Future)

Example GitHub Actions workflow:

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: ecommerce_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7-alpine
      mongo:
        image: mongo:6-jammy
    steps:
      - uses: actions/checkout@v3
      - name: Use Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run test:all  # script that runs all service tests
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v3
```

---

## Performance Testing (Future)

- **k6** or **artillery** for load testing
- Test scenarios:
  - 100 concurrent users browsing products
  - 50 concurrent order placements
  - API response time benchmarks (<200ms p95)
- Run against staging environment

---

## Common Test Pitfalls

1. **Tests affecting each other** – Use transactions/rollback or clean between tests
2. **Hard-coded IDs** – Use auto-increment or UUIDs; find by unique fields instead
3. **Time-based assertions** – Mock `Date.now()` if needed
4. **Async not awaited** – Always `await` async operations in tests
5. **Tests too slow** – Mock external API calls (Stripe, SMTP)
6. **Flaky tests** – Identify race conditions, use proper cleanup
7. **Test DB schema mismatch** – Run `init.sql` against test DB before tests

---

## Debugging Failing Tests

1. Run single test: `npm test -- -t "test name"`
2. Use `--verbose`: `npm test -- --verbose`
3. Check test DB connection (use `psql` or Studio 3T)
4. Examine logs: `docker compose logs [service]`
5. Add `console.log` temporarily (use `DEBUG` env var for conditional logging)
6. Use `--detectOpenHandles` to find hanging tests: `npm test -- --detectOpenHandles --forceExit`

---

## Best Practices

- **Test one thing per test** – Clear arrange/act/assert
- **Use descriptive test names** – `should return 401 when token is missing`
- **Test both happy and error paths**
- **Test boundary conditions** – Empty strings, nulls, max/min values
- **Avoid testing implementation details** – Test behavior/outputs, not internal state
- **Keep tests DRY** – Use `beforeEach` for common setup, utility functions
- **Mock external services** – Stripe, SMTP, other microservices
- **Clean up test data** – Delete created records or rollback transactions

---

## Sample Test Utilities

```javascript
// tests/helpers.js
const bcrypt = require('bcryptjs');

module.exports.createUser = async (overrides = {}) => {
  const passwordHash = await bcrypt.hash('TestPassword123!', 12);
  return User.create({
    name: 'Test User',
    email: 'test@example.com',
    password_hash: passwordHash,
    role: 'buyer',
    is_active: true,
    email_verified: true,
    ...overrides,
  });
};

module.exports.getAuthHeaders = async (user) => {
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
  return { Authorization: `Bearer ${token}` };
};
```

---

## Coverage Goals

| Service | Current | Target |
|---------|---------|--------|
| auth-service | (to be measured) | 80% |
| user-service | (to be measured) | 80% |
| product-service | (to be measured) | 80% |
| order-service | (to be measured) | 80% |
| cart-service | (to be measured) | 80% |
| payment-service | (to be measured) | 80% |
| notification-service | (to be measured) | 80% |

**Priority**: Critical paths first (auth flow, order placement, payment).

---

Last Updated: 2026-03-22