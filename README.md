# E-Commerce Microservices Platform

![Status](https://img.shields.io/badge/status-ready-brightgreen)
![Docker](https://img.shields.io/badge/Docker-Compose-blue)
![Node.js](https://img.shields.io/badge/Node.js-20-green)
![React](https://img.shields.io/badge/React-18.2-blue)

Amazon-like e-commerce platform built with microservices architecture.

---

## 🚀 Quick Start

```bash
# Clone and run
git clone <repo-url>
cd AI-tr
cp .env.example .env
# Edit .env with your secrets (JWT_SECRET, etc.)
docker compose up --build

# Open http://localhost
```

**Access:**
- Frontend: http://localhost
- API: http://localhost/api/
- DB (PostgreSQL): localhost:5432
- DB (MongoDB): localhost:27017
- Cache (Redis): localhost:6379

---

## 📦 What's Included

| Component | Technology | Port |
|-----------|------------|------|
| **API Gateway** | Nginx | 80 |
| **Frontend** | React + Nginx | 80 |
| **Auth Service** | Node.js + Express | 3001 |
| **User Service** | Node.js + Express | 3002 |
| **Product Service** | Node.js + Express | 3003 |
| **Order Service** | Node.js + Express | 3004 |
| **Cart Service** | Node.js + Express | 3005 |
| **Payment Service** | Node.js + Express + Stripe | 3006 |
| **Notification Service** | Node.js + Express + MongoDB | 3007 |
| **PostgreSQL** | Database | 5432 |
| **MongoDB** | Database | 27017 |
| **Redis** | Cache/Session | 6379 |

---

## 🎯 Features

- **User Roles**: Buyer, Seller, Admin
- **Authentication**: JWT (15min) + Refresh tokens (7d) in Redis
- **Products**: CRUD, categories, search, filters, reviews, ratings
- **Shopping Cart**: Redis-backed with 7-day TTL
- **Orders**: Full lifecycle, address management, status tracking
- **Payments**: Stripe PaymentIntents, webhook handling
- **Notifications**: Email via Nodemailer + MongoDB storage
- **API Gateway**: Nginx routes `/api/*` to appropriate services
- **Docker**: All services containerized with Docker Compose

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| [**SETUP.md**](SETUP.md) | Quick start guide – get running in 10 minutes |
| [**USER_GUIDE.md**](USER_GUIDE.md) | End-user documentation – how to use the platform (buyer, seller, admin) |
| [**ARCHITECTURE.md**](ARCHITECTURE.md) | System design, service breakdown, data flow diagrams |
| [**CODING_STANDARDS.md**](CODING_STANDARDS.md) | Code style, patterns, best practices for contributors |
| [**TESTING.md**](TESTING.md) | Jest + Supertest guide, mocking strategies, coverage |
| [**CONTRIBUTING.md**](CONTRIBUTING.md) | Git workflow, PR process, code review checklist |
| [**DEVELOPMENT.md**](DEVELOPMENT.md) | Developer cheat sheet – commands, debugging, tips |
| [**CLAUDE.md**](CLAUDE.md) | Project memory – quick reference for Claude Code |

---

## 🏗️ Project Structure

```
AI-tr/
├── docker-compose.yml          # Orchestration
├── package.json                # Root npm scripts
├── .env                        # Environment variables
├── .env.example                # Template
├── nginx/                      # API gateway config
├── frontend/                   # React app
├── shared/                     # Shared middleware (auth, logger, redis, validators)
├── services/                   # Backend microservices
│   ├── auth-service/
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   ├── cart-service/
│   ├── payment-service/
│   └── notification-service/
└── database/                   # DB schemas
    ├── postgres/init.sql
    └── mongo/init.js
```

---

## 🔧 Common Commands

```bash
# Start everything
docker compose up --build

# Start in background
docker compose up -d

# View logs
docker compose logs -f

# Restart a service
docker compose restart auth-service

# Stop everything
docker compose down

# Full reset (all data lost)
docker compose down -v && docker compose up --build

# Test a service
cd services/auth-service && npm test

# npm shortcuts (from root)
npm run build-all    # docker compose build
npm run run          # docker compose up
npm run stop         # docker compose down
```

---

## 🧪 Testing

```bash
# Per service
cd services/auth-service
npm test                    # Run tests
npm run test:coverage       # With coverage report

# Health checks
curl http://localhost/api/products/health
# → {"status":"ok","service":"product-service"}
```

---

## 🔐 Default Accounts & Test Data

**Pre-seeded** (from `database/postgres/init.sql`):
- **Admin user**: `admin@ecommerce.com` / Password: `Admin@123456`
- **Categories**: 8 top-level categories (Electronics, Clothing, Home & Kitchen, Books, Sports, Beauty, Toys & Games, Grocery)

**Stripe Test Cards**:
- Success: `4242 4242 4242 4242` (any future expiry, any CVC)
- Declined: `4000 0000 0000 0002`

---

## 🛠️ Tech Stack

**Backend**: Node.js 20, Express.js, Sequelize (PostgreSQL), Mongoose (MongoDB), Redis, JWT, Winston
**Frontend**: React 18, Nginx
**Infrastructure**: Docker, Docker Compose
**Payment**: Stripe
**Email**: Nodemailer (SMTP)

---

## 📖 Read the Docs

- **New to the project?** → Start with [SETUP.md](SETUP.md)
- **Want to use the platform?** → Read [USER_GUIDE.md](USER_GUIDE.md)
- **Adding a feature?** → Check [CODING_STANDARDS.md](CODING_STANDARDS.md) and [TESTING.md](TESTING.md)
- **Architecture questions?** → See [ARCHITECTURE.md](ARCHITECTURE.md)
- **Contributing?** → Follow [CONTRIBUTING.md](CONTRIBUTING.md)

---

## 🐛 Issues & Support

- **Check logs**: `docker compose logs -f [service-name]`
- **Search issues**: [GitHub Issues](../../issues)
- **Report bug**: Use issue template (bug report)
- **Security issues**: Email maintainers privately (do not open public issue)

---

## 📄 License

[Add your license here – e.g., MIT, Apache 2.0, etc.]

---

## 🙏 Acknowledgments

Built with [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), [Docker](https://www.docker.com/), and [Stripe](https://stripe.com/).

---

**Status**: ✅ All services running | **Version**: 1.0.0 | **Last Updated**: 2026-03-22