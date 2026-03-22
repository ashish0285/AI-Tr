# Coding Standards

This document defines coding conventions and best practices for the e-commerce microservices project.

---

## General Principles

1. **Keep it simple** – Avoid over-engineering
2. **Consistency** – Follow existing patterns in the codebase
3. **Explicit over implicit** – Clear code beats clever code
4. **Error handling** – Never silently fail; log appropriately
5. **Security first** – Validate, sanitize, authenticate, authorize

---

## JavaScript/Node.js

### Style Guide
- Use **ES6+** syntax (const/let, arrow functions, destructuring, template literals)
- **2 spaces** for indentation (no tabs)
- **Semicolons** required (no ASI)
- **Single quotes** for strings (`'`), double quotes for JSON/double-quoted strings in HTML/JSX
- **Trailing commas** in objects and arrays when multi-line

### Example
```javascript
// ✅ Good
const getUser = (id) => {
  const user = await User.findByPk(id);
  return user ? user.toJSON() : null;
};

// ❌ Bad
const getUser=id=>{
  const user=await User.findByPk(id);
  if(user) return user.toJSON()
}
```

### Naming Conventions
- **camelCase** for variables, functions, methods
- **PascalCase** for classes (Sequelize models, Error classes)
- **UPPER_SNAKE_CASE** for constants
- **kebab-case** for file names (Dockerfiles, config files)
- **Descriptive names**: avoid abbreviations, use `userRepository` not `usrRepo`

---

## Project Structure (per service)

```
service-name/
├── Dockerfile
├── package.json
├── src/
│   ├── app.js              # Express app setup (routes, middleware)
│   ├── server.js           # Entry point (db connect, listen)
│   ├── config/
│   │   └── db.js           # Database connection
│   ├── controllers/        # Request handlers
│   │   └── user.controller.js
│   ├── routes/             # Route definitions
│   │   └── user.routes.js
│   ├── middleware/         # Custom middleware
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/             # Sequelize models (or Mongoose)
│   │   └── user.model.js
│   ├── services/           # Business logic (optional layer)
│   │   └── user.service.js
│   ├── utils/              # Helpers
│   │   ├── logger.js
│   │   └── validators.js
│   └── tests/              # Jest tests
│       └── user.test.js
└── tests/                  # Root-level tests (some services have here)
```

**Rule**: If a controller gets too big (>50 lines), move logic to a service layer.

---

## Express.js Patterns

### Route Definitions
```javascript
// In src/routes/user.routes.js
const router = require('express').Router();
const ctrl = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/profile', authenticate, ctrl.getProfile);
router.put('/profile', authenticate, ctrl.updateProfile);
router.get('/', authenticate, authorize('admin'), ctrl.listUsers); // admin only

module.exports = router;
```

### Controller Pattern
```javascript
// src/controllers/user.controller.js
const logger = require('../utils/logger');

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] }
    });
    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }
    res.json({ status: 'ok', data: user });
  } catch (err) {
    logger.error('Get profile failed', { error: err.message });
    next(err); // Pass to error handler
  }
};
```

---

## Error Handling

### Use Central Error Handler
All errors should be passed to `next(err)` to be handled by the shared error middleware.

**In app.js:**
```javascript
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);
```

**Error middleware format:**
```javascript
// src/middleware/errorHandler.js
module.exports = (err, req, res, next) => {
  logger.error(err);
  const status = err.status || 500;
  const message = status < 500 ? err.message : 'Internal server error';
  res.status(status).json({ status: 'error', message });
};
```

### Throw Errors with Status
```javascript
// Custom error with status
const NotFoundError = class extends Error {
  constructor(message) {
    super(message);
    this.status = 404;
  }
};

// Usage
if (!user) throw new NotFoundError('User not found');
```

---

## Database Access

### Sequelize (PostgreSQL)
```javascript
// models/user.model.js
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING, unique: true, allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'seller', 'buyer'), defaultValue: 'buyer' },
    // ... other fields
  }, {
    tableName: 'users',
    timestamps: true, // created_at, updated_at
  });

  return User;
};
```

**Important**: Schema is managed by `database/postgres/init.sql`. Do NOT use `sequelize.sync({ alter: true })` in production. It causes enum migration conflicts.

### Queries
- Use `findAll()` with `where`, `attributes`, `include`, `order`, `limit`, `offset`
- Always validate/sanitize user input before using in queries
- Use parameterized queries to avoid SQL injection (Sequelize does this automatically)

---

## Validation

### Joi Validation (shared/src/utils/validators.js)
```javascript
const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().valid('buyer', 'seller').optional(),
});

// In controller
exports.register = async (req, res, next) => {
  const { error } = registerSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ status: 'error', message: error.details[0].message });
  }
  // ... business logic
};
```

---

## Authentication & Authorization

### JWT Flow
1. User logs in → auth-service validates credentials
2. Generates:
   - **Access token** (15 min) – sent to client
   - **Refresh token** (7 days) – stored in Redis (key: `refreshToken:<token>`)
3. Client sends access token in `Authorization: Bearer <token>`
4. `authenticate` middleware verifies token, sets `req.user`
5. When access token expires, client uses refresh token to get new access token

### Middleware (shared/src/middleware/auth.js)
```javascript
const jwt = require('jsonwebtoken');

module.exports.authenticate = (req, res, next) => {
  const token = (req.headers['authorization'] || '').split(' ')[1];
  if (!token) return res.status(401).json({ status: 'error', message: 'Access token required' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
  }
};

module.exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'Insufficient permissions' });
    }
    next();
  };
};
```

---

## Logging

Use the shared logger (Winston-based):

```javascript
const logger = require('../utils/logger');

logger.info('User created', { userId: user.id });
logger.warn('High memory usage', { memory: process.memoryUsage() });
logger.error('Database error', { error: err.message, stack: err.stack });
```

**Levels**:
- `error` – failures requiring immediate attention
- `warn` – unusual but non-critical events
- `info` – normal operations (requests, successful actions)
- `debug` – detailed diagnostic info (dev only)

Configuration in `shared/src/utils/logger.js`:
- Development: colored console output
- Production: JSON logs

---

## Redis Usage

### Connection (shared/src/utils/redis.js)
```javascript
const Redis = require('ioredis');

let redisClient = null;

module.exports.getRedisClient = () => {
  if (!redisClient) {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      retryDelayOnFailover: 100,
    });
  }
  return redisClient;
};
```

### Patterns
```javascript
const redis = require('../utils/redis');

// Set with TTL (seconds)
await redis.setex(`refreshToken:${token}`, 7 * 24 * 60 * 60, userId);

// Get
const userId = await redis.get(`refreshToken:${token}`);

// Delete (logout)
await redis.del(`refreshToken:${token}`);

// Hash for cart
await redis.hset(`cart:${userId}`, productId, JSON.stringify(cartItem));
```

---

## Testing

### Framework: Jest + Supertest

**Test structure:**
```javascript
const request = require('supertest');
const app = require('../src/app');

describe('Auth API', () => {
  beforeAll(async () => {
    // Setup – ensure DB is seeded
  });

  afterAll(async () => {
    // Cleanup
  });

  test('POST /api/auth/register – creates new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123!',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body.data).toHaveProperty('id');
  });
});
```

**Run tests:**
```bash
npm test                 # All tests
npm test -- --coverage   # With coverage
npm test -- -t "register"  # Single test suite
```

---

## git Commit Conventions

We follow **Conventional Commits**:

```
type(scope): description

body (optional)

footer (optional, breaking change)
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, missing semicolons, etc.)
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `test`: Add or update tests
- `chore`: Build process, tooling, etc.

**Examples**:
```
feat(auth): add password reset endpoint
fix(user): correct role update validation
docs(readme): add deployment instructions
test(product): add pagination tests
```

---

## Docker & Microservices

### Dockerfile Pattern (Node.js service)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production  # or without --only for devDependencies
COPY . .
RUN npm run build  # optional, if frontend-style build needed

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app ./
EXPOSE 3001
CMD ["node", "src/server.js"]
```

### Docker Compose
- Build context should be root (`.`) when service needs `shared/`
- Use `depends_on` for ordering (DBs before services)
- Environment variables from `.env` automatically injected

---

## Security Checklist

- [ ] All API endpoints validate input with Joi
- [ ] Passwords hashed with bcrypt (min rounds 10)
- [ ] JWT secret strong and in `.env` (never hard-coded)
- [ ] Rate limiting on auth endpoints
- [ ] CORS configured (currently `*` – restrict in prod)
- [ ] Helmet.js middleware enabled
- [ ] No secrets in logs (mask sensitive fields)
- [ ] SQL injection prevented (use Sequelize parameterized queries)
- [ ] No stack traces sent to client (only generic error message)

---

## Performance Guidelines

### Database
- Add indexes for frequently queried columns (see `init.sql`)
- Use `SELECT` only needed columns (`attributes` in Sequelize)
- Paginate all list endpoints (default limit 20-50)
- Avoid N+1 queries – use `include` for eager loading

### Redis
- Keep cart items small (quantity, product snapshot)
- Set appropriate TTL (7 days for cart)
- Use Redis for high-read, low-write data

### API
- Implement caching headers where appropriate
- Compress responses (nginx handles gzip)
- Use streaming for large file uploads (future)

---

## Code Review Checklist

- [ ] Follows project structure and naming conventions
- [ ] Input validation present on all user-supplied data
- [ ] Error handling uses `next(err)` or proper HTTP status
- [ ] No `console.log` statements (use `logger`)
- [ ] No hard-coded strings/numbers (use env vars or constants)
- [ ] Database queries use parameterized inputs
- [ ] Authentication middleware applied where needed
- [ ] Authorization checks for role-protected routes
- [ ] Tests added/updated for new functionality
- [ ] No sensitive data in logs
- [ ] Dockerfile follows pattern (multi-stage if needed)
- [ ] Nginx config update if new routes added

---

## Useful VS Code Extensions

- **ESLint** – JavaScript linting
- **Prettier** – Code formatting
- **Docker** – Dockerfile/Compose syntax
- **PostgreSQL** – SQL support
- **Jest** – Test runner integration
- **GitLens** – Git history

---

## Troubleshooting

### "Cannot find module 'dotenv'"
- Ensure `dotenv` is in `dependencies` (not `devDependencies`) of service `package.json`

### "Connection refused" to PostgreSQL
- Check PostgreSQL container is healthy: `docker compose ps postgres`
- Wait 10-20 seconds after starting before services connect (retry logic helps)
- Verify `.env` DB credentials match those in `docker-compose.yml`

### 502 Bad Gateway
- Check which port the target container actually exposes (`frontend:80` not `:3000`)
- Run `docker compose logs nginx` to see upstream errors
- Verify container names in Nginx upstream match service names in `docker-compose.yml`

---

Last Updated: 2026-03-22