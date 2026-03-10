# TaskFlow — TDD Demo Application Walkthrough

A full-stack Task Manager demonstrating **unit**, **integration**, **functional/E2E**, and **manual** testing with SonarCloud quality gate enforcement.

## Test Results Summary

| Test Type | Framework | Tests | Status |
|-----------|-----------|-------|--------|
| Unit | Jest | 58/58 | ✅ Passed |
| Integration | Jest + Supertest | 29/29 | ✅ Passed |
| Functional/E2E | Playwright | 8/8 | ✅ Passed |
| Manual | — | 11 test cases | 📋 Ready |
| **Code Coverage** | Jest + LCOV | **~91%** | ✅ Passed |

## Project Structure

```
tdd-devops/
├── src/                        # Backend
│   ├── db.js                   # SQLite database layer
│   ├── validators.js           # Pure validation functions (unit test targets)
│   ├── app.js                  # Express app factory
│   ├── server.js               # Entry point
│   ├── models/                 # Data models
│   │   ├── userModel.js
│   │   └── taskModel.js
│   ├── middleware/auth.js      # JWT authentication
│   └── routes/                 # API routes
│       ├── authRoutes.js
│       └── taskRoutes.js
├── public/                     # Frontend
│   ├── index.html              # Login/Register page
│   ├── dashboard.html          # Task dashboard
│   ├── css/style.css           # Dark glassmorphism theme
│   └── js/
│       ├── auth.js
│       └── tasks.js
├── tests/
│   ├── unit/                   # Jest unit tests
│   │   ├── validators.test.js  # 38 tests — pure function validation
│   │   └── taskModel.test.js   # 20 tests — model CRUD logic
│   ├── integration/            # Supertest integration tests
│   │   ├── auth.api.test.js    # 12 tests — auth API endpoints
│   │   └── tasks.api.test.js   # 17 tests — task API endpoints
│   ├── functional/             # Playwright E2E tests
│   │   └── userFlow.spec.js    # 8 tests — full user journey
│   └── manual/
│       └── MANUAL_TEST_PLAN.md # 11 step-by-step test cases
├── .env.sample                 # Environment variable template
├── Jenkinsfile                 # CI/CD pipeline with SonarCloud
```

## Environment Variables

Copy `.env.sample` to `.env` and configure:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: `3000`) |
| `NODE_ENV` | No | `development` or `production` |
| `JWT_SECRET` | **Yes (prod)** | Secret for signing JWT tokens. Auto-generated in dev. |
| `CORS_ORIGIN` | **Yes (prod)** | Allowed CORS origin (e.g. `https://example.com`). Open in dev. |

## How to Run

```bash
# Start the app
npm start                    # http://localhost:3000

# Run tests
npm run test:unit            # Unit tests only
npm run test:integration     # Integration tests only
npm run test:functional      # Playwright E2E tests
npm test                     # All Jest tests (unit + integration)

# Run tests with coverage report
npx jest --coverage          # Generates coverage/lcov.info
```

## What Each Test Layer Covers

### Unit Tests — `validators.test.js`, `taskModel.test.js`
Tests **isolated functions** with no external dependencies. Validates email/password/username rules, task data validation, and model CRUD operations using an in-memory database.

### Integration Tests — `auth.api.test.js`, `tasks.api.test.js`
Tests **API endpoints** via HTTP requests (Supertest). Uses `createApp(':memory:')` to exercise the full app factory (`app.js` → `db.js` → routes → middleware), ensuring high code coverage across all backend modules.

### Functional/E2E Tests — `userFlow.spec.js`
Tests the **complete user journey** in a real browser (Playwright): registration → login → task CRUD → stats → logout.

### Manual Test Plan — `MANUAL_TEST_PLAN.md`
11 documented test cases for human testers covering UI/UX quality, validation feedback, responsive design, and security basics.

## Security

- **JWT Secret**: Required via `JWT_SECRET` env var in production; random secret auto-generated in development
- **CORS**: Restricted to `CORS_ORIGIN` env var in production; open in development
- **Password Hashing**: bcrypt with cost factor 10
- **Input Sanitization**: XSS prevention via angle-bracket stripping
- **Email Validation**: RFC 5322-compliant regex (safe against ReDoS)
