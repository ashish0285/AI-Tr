# Contributing Guide

Thank you for contributing to the e-commerce microservices platform!

---

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Workflow](#development-workflow)
4. [Pull Request Process](#pull-request-process)
5. [Code Review Checklist](#code-review-checklist)
6. [Testing Requirements](#testing-requirements)
7. [Commit Messages](#commit-messages)
8. [Branching Strategy](#branching-strategy)

---

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them get started
- Focus on constructive feedback
- Accept responsibility and apologize for mistakes

---

## Getting Started

### 1. Fork & Clone
```bash
git clone https://github.com/your-username/AI-tr.git
cd AI-tr
```

### 2. Install Prerequisites
- Docker Desktop (latest)
- Node.js 20+ (if running services locally without Docker)

### 3. Setup Environment
```bash
cp .env.example .env
# Edit .env – add secrets, change defaults as needed
```

### 4. Start Development Environment
```bash
docker compose up --build
```

Wait for all services to be healthy, then access http://localhost

---

## Development Workflow

### Working on a Service

1. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feature/auth-login-otp
   ```

2. **Make changes** in the relevant service directory:
   ```
   services/auth-service/src/...
   ```

3. **Test locally**:
   ```bash
   cd services/auth-service
   npm test              # Run tests
   npm run dev           # If running without Docker
   ```

4. **Rebuild and restart the service**:
   ```bash
   # From project root
   docker compose build auth-service
   docker compose up -d auth-service
   ```

5. **Check logs**:
   ```bash
   docker compose logs -f auth-service
   ```

6. **Test API** through Nginx gateway:
   ```bash
   curl http://localhost/api/auth/...
   ```

---

## Pull Request Process

### 1. Update Main Branch
```bash
git checkout main
git pull origin main
git checkout your-branch
git rebase main   # or git merge main
```

### 2. Ensure Tests Pass
```bash
# Run tests for all affected services
cd services/auth-service && npm test
cd services/user-service && npm test
# ... etc
```

### 3. Lint & Format
```bash
# If ESLint/Prettier configured
npm run lint
npm run format
```

### 4. Commit with Conventional Commits
```bash
git add .
git commit -m "feat(auth): add OTP login flow"
```

See [Commit Messages](#commit-messages) for format.

### 5. Push & Open PR
```bash
git push -u origin feature/auth-login-otp
```

Then open PR on GitHub with:
- **Title**: Concise description (70 chars)
- **Description**: What, Why, How, Testing steps, Screenshots (if UI)
- **Linked issue**: `Closes #123` or `Fixes #123`
- **Checklist**: Mark completed items

---

## Code Review Checklist

### For All Changes
- [ ] Follows project [coding standards](CODING_STANDARDS.md)
- [ ] Passes all existing tests
- [ ] New tests added for new functionality
- [ ] No hard-coded secrets/keys
- [ ] Input validation with Joi
- [ ] Error handling with `next(err)`
- [ ] Uses shared logger, not `console.log`
- [ ] Database queries parameterized (SQL injection safe)
- [ ] No `sequelize.sync({ alter: true })` in production code
- [ ] Dockerfile follows project pattern
- [ ] Nginx config updated if new routes added
- [ ] `.env.example` updated if new env vars needed

### Security
- [ ] Authentication middleware applied where needed
- [ ] Authorization (`authorize(role)`) for protected routes
- [ ] Rate limiting on auth endpoints (consider for new auth routes)
- [ ] Sensitive data not logged
- [ ] No stack traces exposed to clients

### Performance
- [ ] Database queries use indexes (check `init.sql` for new indexes if needed)
- [ ] Pagination on list endpoints (`limit`, `offset`)
- [ ] No N+1 queries (use `include` for eager loading)
- [ ] Redis used for caching where appropriate

### Database Changes
If you need to modify the schema:
1. Update `database/postgres/init.sql` (or `mongo/init.js`)
2. Consider backward compatibility
3. Document migration in PR description
4. Do NOT use `sequelize.sync({ alter: true })` in production code
5. Create separate migration script if complex

---

## Testing Requirements

### Minimum Coverage
- **All new code** must have tests
- Aim for **80%+** coverage on new features
- At least one happy path + one error path test per endpoint

### Test Files
Location: `services/[service]/tests/` or `services/[service]/src/__tests__/`
Naming: `*.test.js` or `*.spec.js`

### Database Tests
- Use transactions with rollback
- Or test against `ecommerce_test` database
- Clean up test data in `afterEach`

### Mocking
- Mock external APIs (Stripe, SMTP)
- Mock Redis if testing service logic (not Redis ops themselves)
- Use `jest.mock()` for modules

---

## Commit Messages

We use **Conventional Commits**.

### Format
```
<type>(<scope>): <description>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting (no code change)
- `refactor`: Code restructuring
- `test`: Add/update tests
- `chore`: Build tool, config changes

### Examples

**Feature:**
```
feat(auth): implement refresh token rotation

- Store refresh tokens in Redis with 7-day TTL
- Rotate tokens on each use, invalidate old ones
- Add /api/auth/refresh endpoint

Closes #42
```

**Bug fix:**
```
fix(user-service): resolve role update validation error

Fix authorize middleware to use req.user.role instead of req.body.role.
Add test for role update by admin.

Fixes #56
```

**Documentation:**
```
docs: add testing guide

Create TESTING.md with examples for unit and integration tests.
```

---

## Branching Strategy

### Main Branches
- `main` – Production-ready code (protected)
- `develop` – (optional, we can use feature branches directly on main)

### Feature Branches
- Create from `main`
- Name: `feature/short-description` or `bugfix/issue-description`
- Examples:
  - `feat/product-search-filters`
  - `fix/auth-login-crash`
  - `chore/update-dependencies`

### Branch Cleanup
After PR merges, delete feature branch both remotely and locally:
```bash
git branch -d feature/auth-login-otp
git push origin --delete feature/auth-login-otp
```

---

## Docker Guidelines

### Dockerfile
- Use multi-stage builds when possible
- Keep image small (use `node:20-alpine`)
- Don't copy `node_modules` from host – let container install
- Use `.dockerignore` to exclude `node_modules`, `.git`, etc.
- Set `USER node` if possible (for security)

### Docker Compose
- Service names match upstream names in `nginx/nginx.conf`
- Use depends_on for ordering (DBs before services)
- Environment variables pull from `.env`
- Volumes for DB persistence (`postgres-data`, etc.)

---

## Frontend Development (React)

### Structure
Frontend is built as a static site and served by Nginx. Architecture:

```
frontend/
├── public/
├── src/
│   ├── components/   # Reusable UI
│   ├── pages/        # Page components
│   ├── services/     # API calls
│   ├── context/      # React context (auth, cart)
│   ├── hooks/        # Custom hooks
│   ├── utils/        # Helpers
│   └── App.js
├── package.json
└── nginx-spa.conf    # SPA fallback for client-side routing
```

### API Calls
Use the environment variable:
```javascript
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost/api';
```

Example:
```javascript
const response = await fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
```

---

## Naming Conventions

- **Files**: kebab-case (`user.controller.js`, `error-handler.js`)
- **Variables/Functions**: camelCase (`getUserById`, `isValidEmail`)
- **Classes**: PascalCase (`User`, `NotFoundError`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_UPLOAD_SIZE`, `DEFAULT_PAGE_LIMIT`)
- **Database tables**: snake_case (`users`, `order_items`)
- **API routes**: lowercase, kebab-style (`/api/product-categories`)

---

## Review Process

1. **Automated checks**: CI runs tests, linting (if configured)
2. **Maintainer review**: At least one maintainer must approve
3. **Address feedback**: Make requested changes and mark as "ready"
4. **Squash commits** (optional): Maintainer may squash before merge
5. **Merge**: Rebase and merge to `main` (keep linear history)
6. **Delete branch**

---

## Questions?

- **Documentation**: Check [CLAUDE.md](CLAUDE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [CODING_STANDARDS.md](CODING_STANDARDS.md), [TESTING.md](TESTING.md), [SETUP.md](SETUP.md)
- **Issues**: Search existing GitHub issues or open a new one
- **Chat**: Use Discord/Slack channel (if available)

---

Thank you for contributing! 🎉

---

Last Updated: 2026-03-22