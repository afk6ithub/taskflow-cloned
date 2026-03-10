/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  INTEGRATION TESTS — Auth API                                ║
 * ║                                                              ║
 * ║  These test MULTIPLE COMPONENTS working together:            ║
 * ║  HTTP layer + routing + validation + models + database.      ║
 * ║  We use Supertest to make real HTTP requests to an in-memory ║
 * ║  Express app, verifying the full request/response cycle.     ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const request = require('supertest');
const Database = require('better-sqlite3');
const createApp = require('../../src/app');
const { resetDb } = require('../../src/db');
const TEST_CREDENTIALS = require('../test-credentials');

let app;
let db;

beforeAll(() => {
  resetDb();
  // Use a unique temp DB for integration tests
  db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'todo',
      due_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Create app using our test DB
  const express = require('express');
  const cors = require('cors');

  const authRoutes = require('../../src/routes/authRoutes');
  const taskRoutes = require('../../src/routes/taskRoutes');

  app = express();
  app.set('db', db);
  app.use(cors());
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);
});

afterAll(() => {
  db.close();
});

// ─────────────────────────────────────────────────────────────
// Registration
// ─────────────────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  test('should register a new user and return token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'testuser',
        email: 'test@example.com',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('id');
    expect(res.body.user.username).toBe('testuser');
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.message).toBe('User registered successfully');
  });

  test('should reject duplicate email registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'anotheruser',
        email: 'test@example.com',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('already exists');
  });

  test('should reject registration with invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'newuser',
        email: 'not-an-email',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('email');
  });

  test('should reject registration with weak password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'newuser2',
        email: 'new2@example.com',
        password: TEST_CREDENTIALS.weakPassword
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('8 characters');
  });

  test('should reject registration with short username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'ab',
        email: 'short@example.com',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('3 characters');
  });
});

// ─────────────────────────────────────────────────────────────
// Login
// ─────────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  test('should login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.message).toBe('Login successful');
  });

  test('should reject login with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: TEST_CREDENTIALS.wrongPassword
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('Invalid email or password');
  });

  test('should reject login with non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'ghost@example.com',
        password: TEST_CREDENTIALS.defaultUser.password
      });

    expect(res.status).toBe(401);
  });

  test('should reject login without required fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('required');
  });
});

// ─────────────────────────────────────────────────────────────
// Get Current User
// ─────────────────────────────────────────────────────────────
describe('GET /api/auth/me', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: TEST_CREDENTIALS.defaultUser.password });
    token = res.body.token;
  });

  test('should return current user with valid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });

  test('should reject request without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('should reject request with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token-here');

    expect(res.status).toBe(401);
  });
});

