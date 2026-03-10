# TaskFlow — Test Suite Documentation

> Complete reference for every test in the project, organized by testing level.

---

## Table of Contents

- [Overview](#overview)
- [Test Pyramid Structure](#test-pyramid-structure)
- [1. Unit Tests](#1-unit-tests)
  - [1.1 Validators (`unit/validators.test.js`)](#11-validators)
  - [1.2 Task Model (`unit/taskModel.test.js`)](#12-task-model)
- [2. Integration Tests](#2-integration-tests)
  - [2.1 Auth API (`integration/auth.api.test.js`)](#21-auth-api)
  - [2.2 Tasks API (`integration/tasks.api.test.js`)](#22-tasks-api)
- [3. Functional / E2E Tests](#3-functional--e2e-tests)
  - [3.1 User Flow (`functional/userFlow.spec.js`)](#31-user-flow)
- [4. Manual Tests](#4-manual-tests)
- [Running the Tests](#running-the-tests)

---

## Overview

The TaskFlow test suite follows the **Testing Pyramid** pattern, with many fast unit tests at the base, fewer integration tests in the middle, and a small number of end-to-end browser tests at the top. A manual test plan supplements automated coverage for UX, visual, and security checks.

| Level | Framework | Files | Test Count |
|-------|-----------|-------|------------|
| Unit | Jest | 2 | 58 |
| Integration | Jest + Supertest | 2 | 29 |
| Functional / E2E | Playwright | 1 | 8 |
| Manual | — | 1 | 11 cases |

---

## Test Pyramid Structure

```
        ╱   E2E / Functional    ╲  ← Slow, realistic (Playwright)
       ╱─────────────────────────╲
      ╱    Integration Tests      ╲  ← HTTP + DB (Supertest)
     ╱─────────────────────────────╲
    ╱        Unit Tests             ╲  ← Fast, isolated (Jest)
   ╱─────────────────────────────────╲
```

---

## 1. Unit Tests

Unit tests validate **single modules in isolation** — no HTTP server, no real database. They are the fastest tests and form the foundation of the suite.

### 1.1 Validators

**File:** `unit/validators.test.js`
**Module under test:** `src/validators.js`
**Dependencies:** None (pure functions)

These tests exercise five validator/sanitizer functions without any external dependencies.

#### `validateEmail` — 8 tests

> **Regex:** Uses an RFC 5322–compliant pattern (`/^[a-zA-Z0-9.!#$%&'*+/=?^_{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/`) that is safe against ReDoS (catastrophic backtracking). Replaces the previous `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` pattern which was flagged by SonarQube (S5852).

| # | Test | Input | Expected |
|---|------|-------|----------|
| 1 | Accept valid email | `user@example.com` | `valid: true` |
| 2 | Accept email with subdomain | `user@mail.example.com` | `valid: true` |
| 3 | Reject empty string | `""` | `valid: false`, error "Email is required" |
| 4 | Reject null/undefined | `null`, `undefined` | `valid: false` |
| 5 | Reject email without `@` | `userexample.com` | `valid: false`, error "Invalid email format" |
| 6 | Reject email without domain | `user@` | `valid: false` |
| 7 | Reject email without TLD | `user@example` | `valid: false` |
| 8 | Reject email >254 chars | 250 `a`s + `@b.co` | `valid: false`, error "Email is too long" |

> **Note:** Test #8 also verifies trimming and lowercasing (e.g., `"  USER@Example.COM  "` is accepted).

#### `validatePassword` — 8 tests

| # | Test | Input | Expected |
|---|------|-------|----------|
| 1 | Accept strong password | `MyP@ssw0rd!` | `valid: true`, strength `"strong"` |
| 2 | Accept medium password | `Password1` | `valid: true`, strength `"medium"` |
| 3 | Accept weak but valid password | `abcdefgh1` | `valid: true`, strength `"weak"` |
| 4 | Reject < 8 characters | `Ab1!` | `valid: false`, error contains "at least 8 characters" |
| 5 | Reject > 128 characters | `"A1" + 128 "a"s` | `valid: false`, error contains "too long" |
| 6 | Reject single character type only | `abcdefghij` | `valid: false`, error contains "at least 2" |
| 7 | Reject null/undefined | `null`, `undefined` | `valid: false` |
| 8 | Reject empty string | `""` | `valid: false` |

#### `validateUsername` — 7 tests

| # | Test | Input | Expected |
|---|------|-------|----------|
| 1 | Accept valid username | `john_doe` | `valid: true` |
| 2 | Accept username with numbers | `user123` | `valid: true` |
| 3 | Reject < 3 characters | `ab` | `valid: false`, error contains "at least 3 characters" |
| 4 | Reject > 30 characters | 31 `a`s | `valid: false`, error contains "too long" |
| 5 | Reject special characters | `user@name` | `valid: false`, error contains "letters, numbers, and underscores" |
| 6 | Reject spaces | `user name` | `valid: false` |
| 7 | Reject null/undefined | `null`, `undefined` | `valid: false` |

#### `validateTask` — 10 tests

| # | Test | Input | Expected |
|---|------|-------|----------|
| 1 | Accept valid task (title only) | `{ title: "Buy groceries" }` | `valid: true`, 0 errors |
| 2 | Accept fully populated task | title + description + priority + status + due_date | `valid: true` |
| 3 | Reject missing title | `{ priority: "high" }` | `valid: false`, error "Task title is required" |
| 4 | Reject blank/whitespace title | `{ title: "   " }` | `valid: false` |
| 5 | Reject title > 200 chars | 201 `x`s | `valid: false`, error contains "too long" |
| 6 | Reject invalid priority | `priority: "urgent"` | `valid: false`, error contains "Invalid priority" |
| 7 | Reject invalid status | `status: "blocked"` | `valid: false`, error contains "Invalid status" |
| 8 | Reject invalid due date | `due_date: "not-a-date"` | `valid: false`, error contains "Invalid due date" |
| 9 | Reject description > 2000 chars | 2001 `x`s | `valid: false` |
| 10 | Collect multiple errors | missing title + bad priority + bad status | `≥ 3` errors |

> Additional edge case: null input returns `valid: false`.

#### `sanitizeString` — 4 tests

| # | Test | Input | Expected |
|---|------|-------|----------|
| 1 | Trim whitespace | `"  hello  "` | `"hello"` |
| 2 | Strip angle brackets (XSS) | `<script>alert("xss")</script>` | `scriptalert("xss")/script` |
| 3 | Return `""` for non-string input | `123`, `null`, `undefined` | `""` |
| 4 | Pass normal strings unchanged | `"Hello World"` | `"Hello World"` |

---

### 1.2 Task Model

**File:** `unit/taskModel.test.js`
**Module under test:** `src/models/taskModel.js`
**Dependencies:** `better-sqlite3` (in-memory DB)

These tests validate the `TaskModel` class's CRUD methods against an **in-memory SQLite** database. A `users` table and a `tasks` table are created in `beforeAll`, and a single test user (id = 1) is inserted.

#### `TaskModel.create` — 3 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Create with defaults | Task created with `priority: "medium"`, `status: "todo"` |
| 2 | Create with all fields | All fields (`title`, `description`, `priority`, `status`, `due_date`) persisted correctly |
| 3 | Trim whitespace from title | `"  Trimmed title  "` stored as `"Trimmed title"` |

#### `TaskModel.findByUser` — 5 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Return all tasks for a user | Returns ≥ 3 tasks for the test user |
| 2 | Return empty array for unknown user | User ID `9999` → `[]` |
| 3 | Filter by status | Only `"in-progress"` tasks returned |
| 4 | Filter by priority | Only `"critical"` tasks returned |
| 5 | Search by title keyword | Searching `"TDD"` finds ≥ 1 matching task |

#### `TaskModel.findById` — 2 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Find existing task by ID | Returns the correct task |
| 2 | Return undefined for non-existent ID | ID `99999` → `undefined` |

#### `TaskModel.update` — 4 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Update title | Title changed successfully |
| 2 | Update status | Status changed to `"done"` |
| 3 | Non-existent task | Returns `null` |
| 4 | User does not own task | Different user ID → returns `null` (ownership guard) |

#### `TaskModel.delete` — 3 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Delete existing task | Returns `true`, task no longer findable |
| 2 | Non-existent task | Returns `false` |
| 3 | Cannot delete another user's task | Different user ID → returns `false`, task remains |

#### `TaskModel.getStats` — 2 tests

| # | Test | What it verifies |
|---|------|------------------|
| 1 | Correct stat structure | Returns `todo`, `in-progress`, `done`, `total`; `total = sum of others` |
| 2 | Zeroes for user with no tasks | User `9999` → `total: 0` |

---

## 2. Integration Tests

Integration tests exercise **multiple components together** through HTTP. Each test file calls `createApp(':memory:')` from `src/app.js` in `beforeAll`, which creates a full Express application backed by an in-memory SQLite database via `getDb()` from `src/db.js`. This ensures that `app.js`, `db.js`, routes, and middleware all receive proper test coverage. Requests are made via **Supertest**.

### 2.1 Auth API

**File:** `integration/auth.api.test.js`
**Endpoints tested:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`

#### `POST /api/auth/register` — 5 tests

| # | Test | Request | Expected |
|---|------|---------|----------|
| 1 | Register new user | Valid username + email + password | `201`, returns `token`, `user.id`, `user.username` |
| 2 | Reject duplicate email | Same email as test #1 | `409`, error contains "already exists" |
| 3 | Reject invalid email | `not-an-email` | `400`, error contains "email" |
| 4 | Reject weak password | `abc` | `400`, error contains "8 characters" |
| 5 | Reject short username | `ab` | `400`, error contains "3 characters" |

#### `POST /api/auth/login` — 4 tests

| # | Test | Request | Expected |
|---|------|---------|----------|
| 1 | Login with valid credentials | Correct email + password | `200`, returns `token`, message "Login successful" |
| 2 | Reject wrong password | Correct email, wrong password | `401`, error "Invalid email or password" |
| 3 | Reject non-existent email | `ghost@example.com` | `401` |
| 4 | Reject missing fields | Empty body `{}` | `400`, error contains "required" |

#### `GET /api/auth/me` — 3 tests

| # | Test | Headers | Expected |
|---|------|---------|----------|
| 1 | Return current user | Valid Bearer token | `200`, returns `user.email` |
| 2 | Reject without token | No Authorization header | `401` |
| 3 | Reject invalid token | `Bearer invalid-token-here` | `401` |

---

### 2.2 Tasks API

**File:** `integration/tasks.api.test.js`
**Endpoints tested:** `POST /api/tasks`, `GET /api/tasks`, `GET /api/tasks/stats`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`
**Setup:** A user is registered and logged in during `beforeAll`; all requests use a Bearer token.

#### `POST /api/tasks` — 5 tests

| # | Test | Body | Expected |
|---|------|------|----------|
| 1 | Create a new task | `{ title, priority: "high" }` | `201`, task returned with `status: "todo"` |
| 2 | Create with all fields | title + description + priority + status + due_date | `201`, all fields persisted |
| 3 | Reject without title | `{ priority: "low" }` | `400`, error "Task title is required" |
| 4 | Reject invalid priority | `priority: "urgent"` | `400` |
| 5 | Reject unauthenticated | No auth header | `401` |

#### `GET /api/tasks` — 4 tests

| # | Test | Query Params | Expected |
|---|------|-------------|----------|
| 1 | Return task list | — | `200`, array with ≥ 2 tasks |
| 2 | Filter by status | `?status=in-progress` | `200`, all tasks have `status: "in-progress"` |
| 3 | Filter by priority | `?priority=high` | `200`, all tasks have `priority: "high"` |
| 4 | Search by keyword | `?search=unit` | `200`, ≥ 1 result |

#### `GET /api/tasks/stats` — 1 test

| # | Test | Expected |
|---|------|----------|
| 1 | Return task statistics | `200`, response has `total`, `todo`, `in-progress`, `done` |

#### `PUT /api/tasks/:id` — 4 tests

| # | Test | Body | Expected |
|---|------|------|----------|
| 1 | Update title | `{ title: "Updated title" }` | `200`, title changed |
| 2 | Update status to done | `{ status: "done" }` | `200`, status changed |
| 3 | Non-existent task | ID `99999` | `404` |
| 4 | Invalid task ID | ID `abc` | `400` |

#### `DELETE /api/tasks/:id` — 3 tests

| # | Test | Expected |
|---|------|----------|
| 1 | Delete existing task | `200`, message "Task deleted" |
| 2 | Delete already-deleted task | `404` |
| 3 | Non-existent task | `404` |

---

## 3. Functional / E2E Tests

**File:** `functional/userFlow.spec.js`
**Framework:** Playwright
**Scope:** Full user journeys in a **real browser** against a running server.

These tests sit at the top of the testing pyramid. They launch a browser, interact with the UI (click buttons, fill forms), and assert on visible page state. A unique user (timestamped username/email) is generated per test run to avoid conflicts.

### Helper: `setupAndLogin(page)`

Registers a user via the API (ignoring duplicates), logs in, stores the token in `localStorage`, and navigates to `/dashboard.html`.

### User Registration — 1 test

| # | Test | Steps | Assertions |
|---|------|-------|------------|
| 1 | Register and redirect to dashboard | Navigate → click Sign Up tab → fill form → submit | URL changes to `/dashboard.html`, greeting shows username |

### User Login — 2 tests

| # | Test | Steps | Assertions |
|---|------|-------|------------|
| 1 | Login with valid credentials | Fill email + password → click Sign In | Redirects to `/dashboard.html`, greeting shows username |
| 2 | Show error for invalid credentials | Fill wrong email + password → click Sign In | Stays on login, `#authMessage` visible with `error` class |

### Task Management — 4 tests

| # | Test | Steps | Assertions |
|---|------|-------|------------|
| 1 | Create a new task | Click "+ New Task" → fill title/description/priority → submit | Modal closes, `.task-card` visible, title "E2E Test Task" shown |
| 2 | Edit an existing task | Create task via API → click Edit → change title & status → submit | PUT response `200`, reloaded page shows new title |
| 3 | Delete a task | Create task via API → click Delete → accept confirm dialog | DELETE response `200`, task count decreases by 1 |
| 4 | Show stats on dashboard | (after login) | `#statTotal` visible, value ≥ 0 |

### Logout — 1 test

| # | Test | Steps | Assertions |
|---|------|-------|------------|
| 1 | Logout and redirect | Click `#logoutBtn` | URL returns to `/`, `#loginForm` visible |

---

## 4. Manual Tests

**File:** `manual/MANUAL_TEST_PLAN.md`

The manual test plan contains **11 test cases** intended for QA testers to execute hands-on. It covers areas that automated tests may miss:

| Case | Area | Key Checks |
|------|------|------------|
| 1 | Registration (happy path) | Full sign-up flow, personalized greeting |
| 2 | Registration (validation) | Invalid email, weak password, short username, duplicate email |
| 3 | Login (happy path) | Successful login, stats bar visible |
| 4 | Login (invalid credentials) | Error message displayed, empty field browser validation |
| 5 | Create Task | Modal UX, priority indicator, stats update |
| 6 | Edit Task | Pre-filled modal, status badge color, stats update |
| 7 | Delete Task | Confirmation dialog (cancel & confirm), stats update |
| 8 | Search and Filter | Real-time search (debounce), priority/status filters, clear filters |
| 9 | Logout | Redirect to login, direct URL blocked, localStorage cleared |
| 10 | Visual & UX Quality | Dark theme, animations, glassmorphism, hover effects, responsiveness |
| 11 | Security Checks | 401 without auth, user-scoped tasks, XSS sanitization |

Each test case includes step-by-step instructions with expected results and a pass/fail checkbox. A sign-off section is provided for QA, developer, and manager approvals.

---

## Running the Tests

```bash
# Unit + Integration tests (Jest)
npm test

# Run with coverage report (generates coverage/lcov.info for SonarCloud)
npx jest --coverage

# Functional / E2E tests (Playwright — requires running server)
npm start              # In terminal 1
npx playwright test    # In terminal 2

# Run only unit tests
npx jest tests/unit

# Run only integration tests
npx jest tests/integration
```

