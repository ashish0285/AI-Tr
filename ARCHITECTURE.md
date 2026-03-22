# System Architecture

## Overview

This is a **microservices-based e-commerce platform** inspired by Amazon. The system follows a **API Gateway pattern** with Nginx as the reverse proxy and gateway router.

### Key Characteristics
- **12 services** (7 backend, 3 databases, 1 gateway, 1 frontend)
- **Service-to-service communication** over Docker network
- **Database per service** pattern (except cart uses Redis)
- **Shared libraries** for common middleware (auth, logging, Redis, validators)
- **JWT-based authentication** with Redis-backed refresh tokens

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         User / Browser                      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
                    ┌──────────────────┐
                    │    Nginx (80)    │ ← API Gateway + Frontend
                    │  (Gateway + SPA) │
                    └─────────┬────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
    ┌──────────┐      ┌──────────┐      ┌──────────┐
    │ /api/auth│      │/api/users│      │/api/prod │
    └────┬─────┘      └────┬─────┘      └────┬─────┘
         │                 │                 │
         ▼                 ▼                 ▼
┌────────────────┐ ┌────────────────┐ ┌────────────────┐
│  auth-service  │ │  user-service  │ │ product-service│
│   :3001        │ │   :3002        │ │   :3003        │
├────────────────┤ ├────────────────┤ ├────────────────┤
│ • Register     │ │ • Profile CRUD │ │ • CRUD         │
│ • Login        │ │ • Admin list   │ │ • Categories   │
│ • Verify email │ │ • Role update  │ │ • Search       │
│ • Refresh token│ │ • Auth guard   │ │ • Filters      │
└───────┬────────┘ └───────┬────────┘ └───────┬────────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                    ┌──────┴──────┐
                    ▼             ▼
            ┌────────────┐ ┌────────────┐
            │  postgres  │ │   Redis    │
            │   :5432    │ │   :6379    │
            └────────────┘ └────────────┘
```

(Other services follow similar pattern: order-service, cart-service, payment-service, notification-service)

---

## Service Breakdown

### 1. auth-service (3001)
**Responsibilities**:
- User registration with email verification
- Login (email + password)
- JWT access token (15 min) and refresh token (7 days)
- Refresh token rotation stored in Redis
- Password hashing with bcrypt

**Database**: PostgreSQL (users table)
**Redis**: Refresh token storage

**Endpoints**:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/verify/:token`
- `GET  /api/auth/me` (authenticated)

---

### 2. user-service (3002)
**Responsibilities**:
- User profile CRUD (read-only for non-admin)
- Admin-only: list all users, update roles
- Authorization via JWT role claims

**Database**: PostgreSQL (users table only - same table as auth but different access patterns)

**Endpoints**:
- `GET  /api/users/profile` (own profile)
- `PUT  /api/users/profile` (update own)
- `GET  /api/users` (admin only)
- `PUT  /api/users/:id/role` (admin only)

---

### 3. product-service (3003)
**Responsibilities**:
- Product CRUD (sellers create/edit, public read)
- Category management (hierarchical)
- Product search (by name, description, category)
- Price/stock filters
- Rating aggregation (auto-updated via trigger)

**Database**: PostgreSQL (products, categories, reviews tables)
**Redis**: Cache popular products/categories

**Endpoints**:
- `GET  /api/products` (list with filters, pagination)
- `GET  /api/products/:id`
- `POST /api/products` (seller only)
- `PUT  /api/products/:id`
- `DELETE /api/products/:id`
- `GET  /api/categories`
- `POST /api/reviews` (authenticated)

---

### 4. order-service (3004)
**Responsibilities**:
- Create orders from cart
- Order status lifecycle (pending → confirmed → processing → shipped → delivered)
- Cancel/refund orders
- Notify notification-service on status changes

**Database**: PostgreSQL (orders, order_items tables)

**Endpoints**:
- `GET  /api/orders` (user's orders)
- `GET  /api/orders/:id`
- `POST /api/orders` (create from cart)
- `PUT  /api/orders/:id/status` (seller/admin)
- `POST /api/orders/:id/cancel` (buyer)

---

### 5. cart-service (3005)
**Responsibilities**:
- Shopping cart operations (add, update, remove)
- Redis-backed storage with 7-day TTL
- Integrates with product-service for price/stock validation

**Database**: Redis (cart:userId → JSON)

**Endpoints**:
- `GET    /api/cart`
- `POST   /api/cart/items` (productId, quantity)
- `PUT    /api/cart/items/:itemId` (quantity)
- `DELETE /api/cart/items/:itemId`
- `DELETE /api/cart/clear`

---

### 6. payment-service (3006)
**Responsibilities**:
- Create Stripe PaymentIntents
- Handle Stripe webhooks (signature verification)
- Record payment status
- Trigger order confirmation on successful payment

**Database**: PostgreSQL (payments table)
**External**: Stripe API

**Endpoints**:
- `POST /api/payments/intent` (create intent)
- `POST /api/payments/webhook` (Stripe webhook - internal)
- `GET  /api/payments/order/:orderId`

---

### 7. notification-service (3007)
**Responsibilities**:
- Send email notifications (order confirmations, shipping updates, etc.)
- Store notification history in MongoDB
- Queue-based processing (could be extended with Bull/Redis)

**Database**: MongoDB (notifications collection)
**External**: SMTP (Nodemailer)

**Internal endpoints only** (called by other services):
- `POST /api/notifications/send`
- `GET  /api/notifications/user/:userId`

---

## Data Flow Examples

### User Registration
1. Client → `POST /api/auth/register` (auth-service)
2. Auth-service:
   - Hash password
   - Create user in PostgreSQL (default role: buyer)
   - Generate email verification token
   - Queue verification email via notification-service
3. Client receives success response

### Placing an Order
1. Client → `GET /api/cart` (cart-service)
2. Client → `POST /api/orders` (order-service)
   - Validates cart items with product-service
   - Creates order + order_items
   - Clears cart
3. Client → `POST /api/payments/intent` (payment-service)
   - Creates Stripe PaymentIntent
4. Client → Stripe checkout
5. Stripe → `POST /api/payments/webhook` (payment-service)
   - Verifies signature
   - Updates payment status
   - Updates order payment_status to "paid"
   - Calls notification-service for confirmation email
6. Order status → "confirmed"

---

## Communication Patterns

### Synchronous (HTTP)
- Client → Nginx → Service (REST API)
- Service → Service (e.g., order-service → product-service for validation)

### Asynchronous (Events - Future Enhancement)
- Currently using direct HTTP calls between services
- Could be enhanced with message queue (RabbitMQ, Kafka) for:
  - Order placed → notification
  - Payment succeeded → order fulfillment
  - Inventory updates

---

## Security

### Authentication
- JWT access tokens (15min) in `Authorization: Bearer` header
- Refresh tokens stored in Redis with userId mapping
- Middleware validates tokens and attaches `req.user`

### Authorization
- Role-based: `admin`, `seller`, `buyer`
- Role checks in route handlers or middleware
- Example: `if (req.user.role !== 'admin') return 403`

### Rate Limiting
- Auth endpoints: 20 req/min
- General API: 100 req/min
- Configured in Nginx (`limit_req_zone`)

---

## Scalability Considerations

### Vertical Scaling
- Increase Docker container resources (CPU/memory)
- Optimize DB queries, add indexes

### Horizontal Scaling
- Services stateless → can run multiple replicas
- Load balance via Nginx upstreams (could add multiple containers)
- Database: Read replicas (PostgreSQL), sharding (future)

### Caching Strategy
- Redis for:
  - Refresh tokens (short-lived anyway)
  - Shopping cart (per-user)
  - Frequently accessed products/categories (in product-service)
- Nginx caching (static assets, API responses)

---

## Monitoring & Observability (Future)

### Logs
- All services use Winston → JSON logs
- Centralized logging with ELK stack or Loki
- Docker Compose logs: `docker compose logs -f`

### Metrics
- Prometheus + Grafana for:
  - Request rates, latency, error rates
  - Container resource usage
  - Database connection pool stats

### Health Checks
- Each service has `/health` endpoint
- Docker healthcheck could be added to docker-compose.yml

---

## Database Design Philosophy

### PostgreSQL (Relational)
- Users, products, orders, payments (ACID needed)
- Foreign keys for data integrity
- Enums for constrained values (role, order_status, payment_status)
- Triggers for automatic calculations (product ratings)

### MongoDB (Document)
- Notifications (flexible schema, potentially large)
- Activity logs (time-series-like)

### Redis (In-Memory)
- Caching (product lists, categories)
- Shopping cart (ephemeral, TTL)
- Refresh tokens (short-lived, revocable)

---

## Technology Decisions

| Decision | Alternatives | Rationale |
|----------|--------------|-----------|
| Node.js + Express | Python/FastAPI, Go | Team familiarity, large ecosystem |
| PostgreSQL | MySQL | JSONB support, better concurrency |
| Sequelize | Prisma, TypeORM | Simple, works well with init.sql schema |
| Redis | Memcached | Persistence, data structures |
| Nginx gateway | Traefik, HAProxy | Simple config, widely used |
| Docker Compose | Kubernetes | Simpler for local/dev, can migrate later |
| Shared local package | NPM private registry | Simpler monorepo approach |

---

## Future Improvements

1. **API Versioning**: `/api/v1/...`
2. **GraphQL**: Option for flexible queries (product-service)
3. **Message Queue**: Decouple services (RabbitMQ/Kafka)
4. **Distributed Tracing**: OpenTelemetry/Jaeger
5. **CI/CD Pipeline**: GitHub Actions/GitLab CI
6. **Container Orchestration**: Kubernetes for production
7. **Feature Flags**: For gradual rollouts
8. **Caching Layer**: Redis more aggressively (product queries)
9. **Rate Limiting per User**: Not just IP-based
10. **Request ID**: Trace requests across services

---

Last Updated: 2026-03-22