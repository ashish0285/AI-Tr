# Developer Quick Reference

Handy commands and snippets for everyday development.

---

## 🚀 Quick Start

```bash
# Clone and run
git clone <repo>
cd AI-tr
cp .env.example .env
# Edit .env with your secrets
docker compose up --build
# → Open http://localhost
```

---

## 🔧 Common Commands

### Docker Compose
```bash
docker compose up              # Start all (foreground)
docker compose up -d           # Start all (background)
docker compose down            # Stop all
docker compose down -v         # Stop + delete volumes (nuclear)
docker compose ps              # List containers
docker compose ps -a           # Include stopped
docker compose logs -f         # All logs
docker compose logs -f auth-service  # Specific service
docker compose restart         # Restart all
docker compose restart auth-service  # Restart one
docker compose build           # Build all images
docker compose build --no-cache auth-service  # Rebuild without cache
docker compose exec auth-service sh  # Shell into container
docker compose down && docker compose up --build -d  # Full reset
```

### Docker (general)
```bash
docker images                 # List images
docker ps -a                  # List containers (all)
docker volume ls              # List volumes
docker system prune -a        # Cleanup (careful!)
docker stats                  # Resource usage
docker compose config         # Validate docker-compose.yml
```

### npm (root)
```bash
npm run build-all    # docker compose build
npm run run          # docker compose up (foreground)
npm run stop         # docker compose down
npm run restart      # Full restart
npm run logs         # docker compose logs -f
```

### npm (per service)
```bash
cd services/auth-service
npm test                     # Run tests
npm run test:coverage        # With coverage report
npm run dev                  # Run locally (without Docker)
npm run lint                 # If configured
```

---

## 🌐 Service Info

| Service | Port | Health Check | DB |
|---------|------|-------------|----|
| auth-service | 3001 | `GET /api/auth/health` | PostgreSQL + Redis |
| user-service | 3002 | `GET /api/users/health` | PostgreSQL |
| product-service | 3003 | `GET /api/products/health` | PostgreSQL + Redis |
| order-service | 3004 | `GET /api/orders/health` | PostgreSQL |
| cart-service | 3005 | `GET /api/cart/health` | Redis |
| payment-service | 3006 | `GET /api/payments/health` | PostgreSQL |
| notification-service | 3007 | `POST /api/notifications/send` | MongoDB |

---

## 🔌 API Endpoints Quick Reference

### Public (no auth)
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/verify/:token
GET    /api/products
GET    /api/products/:id
GET    /api/categories
```

### Authenticated (require `Authorization: Bearer <token>`)
```
GET    /api/auth/me
POST   /api/auth/refresh
GET    /api/users/profile
PUT    /api/users/profile
GET    /api/users                 (admin only)
POST   /api/products              (seller only)
PUT    /api/products/:id          (seller only)
DELETE /api/products/:id          (seller only)
POST   /api/reviews               (buyer only, one per product)
GET    /api/orders
POST   /api/orders
PUT    /api/orders/:id/status     (seller/admin)
POST   /api/cart/items
PUT    /api/cart/items/:id
DELETE /api/cart/items/:id
POST   /api/payments/intent
```

---

## 🧪 Testing Snippets

### Curl examples
```bash
# Register
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"Password123!"}'

# Login
curl -X POST http://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"Password123!"}'

# Get products (public)
curl http://localhost/api/products

# Get profile (auth required)
curl http://localhost/api/users/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Generate JWT token for testing (from auth-service container)
```bash
# Get into container
docker compose exec auth-service sh

# Run node to generate token
node -e "console.log(require('jsonwebtoken').sign({id:1,email:'test@example.com',role:'admin'}, process.env.JWT_SECRET, {expiresIn:'15m'}))"
```

---

## 🗄️ Database Access

### PostgreSQL
```bash
# CLI
docker compose exec postgres psql -U postgres -d ecommerce

# Inside psql
\dt                    # List tables
SELECT * FROM users;   # Query
\q                     # Quit
```

### MongoDB
```bash
docker compose exec mongo mongosh
# > show dbs
# > use ecommerce_notifications
# > db.notifications.find()
# > exit
```

### Redis
```bash
docker compose exec redis redis-cli
# > ping  # should return PONG
# > keys *
# > get refreshToken:abc123
# > exit
```

---

## 📁 File Locations

### Important config files
```
docker-compose.yml         # Orchestration
nginx/nginx.conf           # Gateway routing
database/postgres/init.sql  # DB schema + seed
shared/src/middleware/     # Shared auth, errorHandler
shared/src/utils/          # Shared logger, redis, validators
```

### Service-specific
```
services/[service]/src/app.js           # Express app
services/[service]/src/server.js       # Entry point
services/[service]/src/config/db.js    # DB connection
services/[service]/src/controllers/    # Handlers
services/[service]/src/routes/         # Routes
services/[service]/src/middleware/     # Service-specific middleware
services/[service]/Dockerfile          # Container build
services/[service]/tests/              # Tests
services/[service]/package.json        # Dependencies
```

---

## 🐛 Debugging

### Service not starting
```bash
docker compose logs [service] -f
docker compose ps  # Check status
docker compose up -d  # Try starting again
```

### DB connection refused
- Ensure postgres is healthy: `docker compose ps postgres`
- Check `docker compose logs postgres`
- Wait ~20s for DB init to complete

### 502 Bad Gateway
- Check Nginx upstream ports in `nginx/nginx.conf`
- Verify service is running: `docker compose ps [service]`
- Rebuild Nginx: `docker compose build nginx && docker compose up -d nginx`

### Port already in use
```bash
# Find culprit
lsof -i :80      # or :5432, :6379, etc.
# Kill or change port in docker-compose.yml
```

---

## 🔄 Common Development Tasks

### Add a new endpoint to a service

1. Add route in `services/[service]/src/routes/[service].routes.js`:
   ```javascript
   router.get('/new-endpoint', authenticate, ctrl.newEndpoint);
   ```

2. Add controller method in `services/[service]/src/controllers/[service].controller.js`:
   ```javascript
   exports.newEndpoint = async (req, res, next) => {
     try {
       const result = await someOperation();
       res.json({ status: 'ok', data: result });
     } catch (err) {
       next(err);
     }
   };
   ```

3. Add tests in `services/[service]/tests/`

4. Rebuild service:
   ```bash
   docker compose build [service]
   docker compose up -d [service]
   ```

### Add a new database column

1. Update `database/postgres/init.sql` with `ALTER TABLE` or new `CREATE TABLE`
2. Add field to Sequelize model in `services/[service]/src/models/[model].model.js`
3. Update any validators/controllers to use new field
4. **Note**: Existing data will not have this column. Use `allowNull: true` or provide default value in migration.
5. Rebuild all services that touch that table (or just restart after init.sql change requires volume wipe: `docker compose down -v && docker compose up --build`)

### Change environment variable

1. Update `.env` file
2. Rebuild service (if variable is used at build time) or restart (if runtime):
   ```bash
   docker compose up -d --no-deps [service]
   ```

### View environment of a container
```bash
docker compose exec [service] env
```

---

## 🧹 Cleanup

### Remove all containers, images, volumes
```bash
docker compose down -v
docker system prune -a --volumes  # CAREFUL: removes everything
```

### Clear unused Docker resources
```bash
docker image prune -a      # Remove unused images
docker volume prune       # Remove unused volumes
docker container prune    # Remove stopped containers
```

---

## 📚 Useful One-liners

```bash
# Show all container IPs
docker compose exec nginx cat /etc/hosts

# Test Nginx routing from inside Nginx container
docker compose exec nginx curl http://auth-service:3001/api/auth/health

# Stream all logs with timestamps
docker compose logs -f --tail=0 2>&1 | ts '%Y-%m-%d %H:%M:%S'

# Find which service a container belongs to
docker inspect ai-tr-auth-service-1 | grep -A5 "Labels"

# Copy file from container to host
docker compose cp auth-service:/app/src/server.js ./backup/

# Copy file from host to container
docker compose cp ./patch.js auth-service:/app/src/server.js
```

---

## 📊 Performance Tips

- **Database queries**: Always use indexes, check `EXPLAIN ANALYZE`
- **Redis**: Use connection pooling (`max: 10, min: 0` in Sequelize)
- **Pagination**: Always paginate lists (`limit` 20-50, offset or cursor)
- **Compression**: Enable gzip in Nginx (for API responses)
- **Static assets**: Nginx serves frontend build, already optimized

---

## 🚨 When Things Break

**Container keeps restarting:**
```bash
docker compose logs [service]  # Look for error stacktrace
docker compose exec [service] env  # Check env vars
```

**Changes not reflected:**
- Did you rebuild? `docker compose build [service]`
- Did you restart? `docker compose up -d [service]`
- Check if change is in mounted volume (development) vs copied in build

**Database connection issues:**
- Wait ~30s after `docker compose up` for DB init
- Check `docker compose logs postgres`
- Verify `.env` credentials

**Cannot connect from host:** Verify port is published:
```bash
docker compose port postgres 5432  # Should show 0.0.0.0:5432
```

---

## 📝 Quick Checklist (Before PR)

- [ ] Tests pass: `npm test`
- [ ] Lint: `npm run lint` (if configured)
- [ ] Format: `npm run format` (if configured)
- [ ] No console.log left (use logger)
- [ ] No hardcoded secrets
- [ ] Input validation present
- [ ] Error handling with `next(err)`
- [ ] Updated docs if API changed
- [ ] `.env.example` updated for new env vars
- [ ] Rebuilt container: `docker compose build [service] && docker compose up -d [service]`
- [ ] Tested in browser/API client

---

Last Updated: 2026-03-22