# Quick Setup Guide

Get the e-commerce microservices platform running locally in 10 minutes.

---

## Prerequisites

- **Docker Desktop** (includes Docker Engine + Docker Compose)
- **Node.js 20+** (optional, for local service development without Docker)
- **Git** (to clone repository)
- **IDE** (VS Code recommended with Docker extension)

---

## 1. Clone & Navigate

```bash
git clone <your-repo-url>
cd AI-tr
```

---

## 2. Environment Configuration

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your preferred editor
# At minimum, change:
# - JWT_SECRET (use openssl rand -base64 32)
# - JWT_REFRESH_SECRET (different from JWT_SECRET)
# - STRIPE_SECRET_KEY (optional for dev)
# - SMTP_USER / SMTP_PASS (optional for dev, use mailtrap.io for testing)
```

**Generate strong secrets:**
```bash
openssl rand -base64 32  # for JWT_SECRET
openssl rand -base64 32  # for JWT_REFRESH_SECRET
```

---

## 3. Start Services

```bash
# First time – build all images and start containers
docker compose up --build

# Subsequent runs (faster)
docker compose up

# Run in background (detached mode)
docker compose up -d
```

---

## 4. Verify Everything is Running

```bash
docker compose ps
```

Expected output (all "Up"):
```
NAME                           STATUS          PORTS
auth-service                   Up 2 minutes    3001/tcp
user-service                   Up 2 minutes    3002/tcp
product-service                Up 2 minutes    3003/tcp
order-service                  Up 2 minutes    3004/tcp
cart-service                   Up 2 minutes    3005/tcp
payment-service                Up 2 minutes    3006/tcp
notification-service           Up 2 minutes    3007/tcp
postgres                       Up 2 minutes    5432/tcp
mongo                          Up 2 minutes    27017/tcp
redis                          Up 2 minutes    6379/tcp
nginx                          Up 2 minutes    80/tcp
frontend                       Up 2 minutes    80/tcp
```

---

## 5. Access the Application

**Frontend:** Open browser to **http://localhost**

**API Gateway:** **http://localhost/api/**

**Health checks:**
```bash
curl http://localhost/api/products/health
# Response: {"status":"ok","service":"product-service"}
```

---

## Common Commands

```bash
# View logs for all services
docker compose logs -f

# View logs for specific service
docker compose logs -f auth-service

# Restart a single service
docker compose restart auth-service

# Stop everything
docker compose down

# Stop + remove volumes (WARNING: deletes DB data)
docker compose down -v

# Rebuild a specific service (after code changes)
docker compose build auth-service
docker compose up -d auth-service

# Access database CLI
docker compose exec postgres psql -U postgres -d ecommerce
docker compose exec mongo mongosh
docker compose exec redis redis-cli
```

---

## Project Structure

```
AI-tr/
├── docker-compose.yml     # Main orchestration file
├── package.json           # Root npm scripts
├── .env                   # Your secrets (copy from .env.example)
├── nginx/                 # API gateway config
├── frontend/              # React app (built → Nginx)
├── shared/                # Shared middleware & utils
├── services/              # Backend microservices
│   ├── auth-service/
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   ├── cart-service/
│   ├── payment-service/
│   └── notification-service/
└── database/
    ├── postgres/init.sql
    └── mongo/init.js
```

---

## Development Workflow

### 1. Make Code Changes
Edit files in `services/[service-name]/src/`

### 2. Rebuild & Restart That Service
```bash
docker compose build [service-name]
docker compose up -d [service-name]
```

**Tip**: Use `docker compose up -d --no-deps [service]` to skip rebuilding dependencies if only service code changed (but `shared` package changes still require rebuild).

### 3. Watch Logs
```bash
docker compose logs -f [service-name]
```

---

## Testing

### Run Tests for a Service
```bash
cd services/auth-service
npm test
```

### Run Tests with Coverage
```bash
cd services/auth-service
npm run test:coverage
```

---

## Database Schema

The PostgreSQL schema is defined in `database/postgres/init.sql`. It runs automatically when the postgres container starts for the first time.

**Tables**: users, addresses, categories, products, reviews, orders, order_items, payments, seller_profiles, wishlist, coupons

**MongoDB Collections**: notifications, activity_logs (defined in `database/mongo/init.js`)

---

## Seeded Data

The `init.sql` automatically creates:
- **Admin user**: `admin@ecommerce.com` / password hash (login not enabled by default; use registration or create via user-service)
- **Categories**: 8 top-level categories (Electronics, Clothing, Home & Kitchen, Books, Sports, Beauty, Toys & Games, Grocery)

---

## Resetting Everything

```bash
# Stop + remove containers + delete volumes (all data lost)
docker compose down -v

# Rebuild fresh
docker compose up --build
```

Useful when:
- Changing database schema
- Testing fresh installation
- Debugging persistent issues

---

## Troubleshooting

### Port Already in Use
If port 80/5432/6379/27017 are in use:

**Option A**: Stop the other service
```bash
# On Mac: check what's using port 80
lsof -i :80
kill -9 <PID>
```

**Option B**: Change ports in `docker-compose.yml`
```yaml
nginx:
  ports:
    - '8080:80'   # Access via http://localhost:8080
postgres:
  ports:
    - '5433:5432' # Access via localhost:5433
```

### Services Keep Restarting
Check logs:
```bash
docker compose logs [service-name]
```

Common causes:
- Missing environment variable → check `.env`
- Database not ready → ensure postgres/mongo/redis are healthy first
- Port conflict → see above
- Out of memory → increase Docker Desktop resources

### "Connection refused" Errors
Services may start before PostgreSQL is ready. Wait ~20 seconds after `docker compose up` for DB initialization to complete, then check:
```bash
docker compose logs postgres
# Should see "database system is ready to accept connections"
```

The DB connection retry logic (12 attempts, 10s delay) should handle this automatically.

### 502 Bad Gateway (Fixed)
Caused by Nginx upstream pointing to wrong port. Fixed in commit: `frontend:80` not `frontend:3000`. If it recurs, check `nginx/nginx.conf` line 13.

---

## API Examples

### Register User
```bash
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "Password123!"
  }'
```

### Login
```bash
curl -X POST http://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "Password123!"
  }'
```

### Get Products (public)
```bash
curl http://localhost/api/products
```

### Get Profile (authenticated)
```bash
curl http://localhost/api/users/profile \
  -H "Authorization: Bearer <access_token>"
```

---

## VS Code Setup (Recommended Extensions)

- **Docker** – Dockerfile/Compose syntax highlighting
- **ESLint** – JavaScript linting
- **Prettier** – Code formatting
- **PostgreSQL** – SQL support
- **Jest** – Test runner UI
- **GitLens** – Enhanced Git
- **REST Client** – Test APIs directly in editor

---

## Next Steps

1. Explore the API with **Postman** or **Insomnia** (import from `postman-collection.json` if available)
2. Run tests: `cd services/[service] && npm test`
3. Read `ARCHITECTURE.md` for system design details
4. Read `CODING_STANDARDS.md` before contributing code
5. Set up Stripe test mode and SMTP (Mailtrap) for full functionality

---

## Getting Help

- **Check logs**: `docker compose logs -f [service]`
- **Read docs**: `CLAUDE.md`, `ARCHITECTURE.md`, `TESTING.md`
- **Open issue** on GitHub with:
  - What you expected
  - What happened (include logs)
  - Steps to reproduce
  - Environment details (OS, Docker version)

---

Ready to code! 🚀