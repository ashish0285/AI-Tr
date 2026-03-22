# Project Memory - E-Commerce Microservices

## Overview
Amazon-like e-commerce platform built with microservices architecture:
- 7 Node/Express backend services
- React frontend
- PostgreSQL (relational data)
- MongoDB (notifications, activity logs)
- Redis (caching, sessions)
- Nginx (API gateway + static frontend)

---

## Service Architecture

### Services & Ports
| Service | Port | Database | Redis | Responsibilities |
|---------|------|----------|-------|-----------------|
| auth-service | 3001 | PostgreSQL | ✓ | Registration, login, JWT, refresh tokens |
| user-service | 3002 | PostgreSQL | | User profiles, role management |
| product-service | 3003 | PostgreSQL | ✓ | Products, categories, search |
| order-service | 3004 | PostgreSQL | | Order lifecycle, tracking |
| cart-service | 3005 | | ✓ | Shopping cart (Redis-backed) |
| payment-service | 3006 | PostgreSQL | | Stripe payment intents |
| notification-service | 3007 | MongoDB | | Email notifications |

---

## Tech Stack

### Backend
- **Runtime**: Node.js 20 (Alpine)
- **Framework**: Express.js
- **ORM**: Sequelize (PostgreSQL), Mongoose (MongoDB)
- **Auth**: JWT (15m access, 7d refresh) + Redis
- **Validation**: Joi
- **Logging**: Winston (JSON in production)

### Frontend
- **Framework**: React (build-time)
- **Serving**: Nginx (static files)
- **Styling**: (as defined in frontend/package.json)

### Infrastructure
- **Containers**: Docker + Docker Compose
- **Gateway**: Nginx (port 80)
- **DB**: PostgreSQL 15, MongoDB 6, Redis 7
- **Env**: dotenv for config

---

## Project Structure

```
AI-tr/
├── docker-compose.yml          # Orchestrates all services
├── package.json                # Root npm scripts
├── .env                        # Environment variables (copy from .env.example)
├── nginx/
│   ├── nginx.conf              # API gateway + frontend routing
│   └── Dockerfile
├── frontend/
│   ├── Dockerfile
│   └── nginx-spa.conf          # React SPA config
├── shared/
│   ├── src/
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   └── logger.js
│   │   └── utils/
│   │       ├── redis.js
│   │       ├── validators.js
│   │       └── logger.js
│   └── package.json            @ecommerce/shared (local dependency)
├── services/
│   ├── auth-service/
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   ├── cart-service/
│   ├── payment-service/
│   └── notification-service/
└── database/
    ├── postgres/
    │   └── init.sql            # Schema + seed data
    └── mongo/
        └── init.js             # Collections + indexes
```

---

## Environment Variables (.env)

### Required (from .env.example)
```bash
NODE_ENV=development

# Database
DB_NAME=ecommerce
DB_USER=postgres
DB_PASSWORD=postgres

# JWT
JWT_SECRET=change_this_to_a_strong_secret
JWT_REFRESH_SECRET=change_this_to_another_strong_secret

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_key

# Email (SMTP)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_pass
```

**IMPORTANT**: Change all secrets for production!

---

## Development Commands

```bash
# Build all images
docker compose build

# Start (foreground)
docker compose up

# Start (background)
docker compose up -d

# Restart
docker compose restart

# Stop + remove everything
docker compose down -v

# View logs
docker compose logs -f [service-name]

# Check status
docker compose ps

# npm shortcuts (from root package.json)
npm run build-all    # docker compose build
npm run run          # docker compose up (foreground)
npm run stop         # docker compose down
npm run restart      # down + build + up
npm run logs         # docker compose logs -f
```

---

## Testing Locally

### Service Tests
```bash
cd services/auth-service && npm test
cd services/user-service && npm test
# ... repeat for each service
```

### API Health Checks
```bash
curl http://localhost/api/auth/health
curl http://localhost/api/users/health
curl http://localhost/api/products/health
```

---

## Database Schema

### PostgreSQL (init.sql)
- **users**: id, email, role (enum: admin, seller, buyer), is_active, email_verified
- **addresses**: User addresses
- **categories**: Product categories with parent-child hierarchy
- **products**: seller_id → users.id, category_id → categories.id
- **reviews**: product_id + user_id unique constraint
- **orders**: buyer_id, status (enum), payment_status (enum)
- **order_items**: order_id → orders.id, product_id → products.id, seller_id
- **payments**: order_id (unique), stripe_payment_intent_id
- **seller_profiles**: Extended seller info
- **wishlist**: user_id + product_id unique
- **coupons**: discount codes with type (percentage/fixed)

**Auto-seeded**: Admin user (password: Admin@123456)

### MongoDB
- **notifications**: User notifications with read status
- **activity_logs**: (if used)

---

## API Gateway (Nginx)

### Routes
- `/api/auth/*` → auth-service:3001
- `/api/users/*` → user-service:3002 (requires auth)
- `/api/products/*` → product-service:3003
- `/api/categories/*` → product-service:3003
- `/api/orders/*` → order-service:3004 (requires auth)
- `/api/cart/*` → cart-service:3005 (requires auth)
- `/api/payments/*` → payment-service:3006 (requires auth)
- `/api/notifications/*` → notification-service:3007 (internal only)
- `/` → React frontend (SPA)

---

## Common Issues & Fixes

### 502 Bad Gateway
- Frontend runs on port 80, not 3000. Nginx upstream `frontend` should point to `frontend:80`.

### DB Connection Refused
- PostgreSQL container must be healthy (wait ~10s after startup)
- Retry logic added (12 attempts, 10s delay)
- If persistent, check `.env` DB credentials match docker-compose

### Services crashing on startup
- Check logs: `docker compose logs [service-name]`
- Missing dependency? Verify `package.json` includes `dotenv`

---

## Code Conventions

### Error Handling
- Use `try/catch` in async handlers
- Consistent JSON error format: `{ status: 'error', message: '...' }`
- 4xx for client errors, 5xx for server errors

### Logging
- Use `logger` from shared (Winston)
- Include `service` field automatically
- JSON format in production, colorized in dev

### Authentication
- `Authorization: Bearer <access_token>` header
- `authenticate` middleware from shared/src/middleware/auth.js
- Role checks: `req.user.role`

### Database
- Sequelize models in `src/models/`
- Migrations not used (schema via `init.sql` + `sync({ alter })` was causing issues)
- **Important**: We now rely solely on `init.sql`. Sequelize only authenticates.

### Redis
- Used for:
  - Refresh token storage (auth-service)
  - Shopping cart (cart-service)
  - Rate limiting (optional)
- Connection via `getRedisClient()` from shared

---

## Adding a New Service

1. Create `services/new-service/` with:
   - `package.json` (include `dotenv`, shared local dependency)
   - `Dockerfile` (use Node 20 alpine)
   - `src/app.js`, `src/server.js`
   - `src/config/db.js` (if using PostgreSQL)
2. Add to `docker-compose.yml`:
   ```yaml
   new-service:
     build:
       context: .
       dockerfile: services/new-service/Dockerfile
     environment:
       - PORT=3008
       - DB_HOST=postgres
       # ... other env vars
     depends_on:
       - postgres
     networks:
       - app-network
   ```
3. Update `nginx/nginx.conf` with upstream and location block
4. Rebuild: `docker compose up --build`

---

## Security Notes

- **Never commit `.env`** - use `.env.example` template
- Rotate JWT secrets regularly
- Use strong SMTP credentials
- Validate all user input (Joi)
- Rate limiting on auth endpoints (20 req/min)
- Helmet.js for security headers
- CORS enabled (configure origins in production)

---

## Performance Tips

- Redis cache frequently accessed data (products, categories)
- Use Sequelize `findAll({ where: ..., attributes: [...] })` to limit fields
- Paginate all list endpoints (limit/offset)
- Index frequently queried columns (see init.sql)
- Keep Docker context small (use `.dockerignore`)

---

## Deployment Checklist

- [ ] Update `.env` with production secrets
- [ ] Set `NODE_ENV=production`
- [ ] Build images: `docker compose build --no-cache`
- [ ] Configure domain DNS to point to server
- [ ] Set up SSL (Let's Encrypt via Nginx)
- [ ] Enable CORS with specific origins
- [ ] Configure production SMTP (SendGrid, AWS SES, etc.)
- [ ] Set up monitoring (logs, metrics)
- [ ] Configure backups for PostgreSQL and MongoDB volumes
- [ ] Harden Nginx (security headers, rate limiting)

---

## Resources

- **Docker**: https://docs.docker.com/
- **Node.js**: https://nodejs.org/docs/
- **Express**: https://expressjs.com/
- **Sequelize**: https://sequelize.org/docs/
- **React**: https://react.dev/

---

Last Updated: 2026-03-22