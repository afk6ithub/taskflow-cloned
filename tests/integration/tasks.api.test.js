/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  INTEGRATION TESTS — Tasks API                               ║
 * ║                                                              ║
 * ║  These test the complete task CRUD lifecycle through HTTP.    ║
 * ║  Each test sends real HTTP requests, exercises auth           ║
 * ║  middleware, validation, model operations, and database.      ║
 * ║  This is the "middle" of the testing pyramid.                 ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const request = require('supertest');
const Database = require('better-sqlite3');
const { resetDb } = require('../../src/db');
const TEST_CREDENTIALS = require('../test-credentials');

let app;
let db;
let authToken;

beforeAll(async () => {
  resetDb();
  // Set up in-memory app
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

  // Register and login a test user
  await request(app)
    .post('/api/auth/register')
    .send({
      username: 'taskuser',
      email: 'taskuser@example.com',
      password: TEST_CREDENTIALS.taskUser.password
    });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'taskuser@example.com', password: TEST_CREDENTIALS.taskUser.password });

  authToken = loginRes.body.token;
});

afterAll(() => {
  db.close();
});

function authHeader() {
  return { Authorization: `Bearer ${authToken}` };
}

// ─────────────────────────────────────────────────────────────
// Create Task
// ─────────────────────────────────────────────────────────────
describe('POST /api/tasks', () => {
  test('should create a new task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({ title: 'Write unit tests', priority: 'high' });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('Write unit tests');
    expect(res.body.task.priority).toBe('high');
    expect(res.body.task.status).toBe('todo');
    expect(res.body.message).toBe('Task created');
  });

  test('should create task with all fields', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({
        title: 'Full task',
        description: 'A complete task',
        priority: 'critical',
        status: 'in-progress',
        due_date: '2025-06-15'
      });

    expect(res.status).toBe(201);
    expect(res.body.task.description).toBe('A complete task');
    expect(res.body.task.priority).toBe('critical');
  });

  test('should reject task without title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({ priority: 'low' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Task title is required');
  });

  test('should reject task with invalid priority', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({ title: 'Bad priority', priority: 'urgent' });

    expect(res.status).toBe(400);
  });

  test('should reject unauthenticated request', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Unauthorized' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// Get Tasks
// ─────────────────────────────────────────────────────────────
describe('GET /api/tasks', () => {
  test('should return list of tasks', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set(authHeader());

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.tasks)).toBe(true);
    expect(res.body.tasks.length).toBeGreaterThanOrEqual(2);
  });

  test('should filter tasks by status', async () => {
    const res = await request(app)
      .get('/api/tasks?status=in-progress')
      .set(authHeader());

    expect(res.status).toBe(200);
    res.body.tasks.forEach(task => {
      expect(task.status).toBe('in-progress');
    });
  });

  test('should filter tasks by priority', async () => {
    const res = await request(app)
      .get('/api/tasks?priority=high')
      .set(authHeader());

    expect(res.status).toBe(200);
    res.body.tasks.forEach(task => {
      expect(task.priority).toBe('high');
    });
  });

  test('should search tasks by keyword', async () => {
    const res = await request(app)
      .get('/api/tasks?search=unit')
      .set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.tasks.length).toBeGreaterThanOrEqual(1);
  });
});

// ─────────────────────────────────────────────────────────────
// Get Stats
// ─────────────────────────────────────────────────────────────
describe('GET /api/tasks/stats', () => {
  test('should return task statistics', async () => {
    const res = await request(app)
      .get('/api/tasks/stats')
      .set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.stats).toHaveProperty('total');
    expect(res.body.stats).toHaveProperty('todo');
    expect(res.body.stats).toHaveProperty('in-progress');
    expect(res.body.stats).toHaveProperty('done');
  });
});

// ─────────────────────────────────────────────────────────────
// Update Task
// ─────────────────────────────────────────────────────────────
describe('PUT /api/tasks/:id', () => {
  let taskId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({ title: 'To be updated' });
    taskId = res.body.task.id;
  });

  test('should update task title', async () => {
    const res = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(authHeader())
      .send({ title: 'Updated title' });

    expect(res.status).toBe(200);
    expect(res.body.task.title).toBe('Updated title');
  });

  test('should update task status to done', async () => {
    const res = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(authHeader())
      .send({ status: 'done' });

    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe('done');
  });

  test('should return 404 for non-existent task', async () => {
    const res = await request(app)
      .put('/api/tasks/99999')
      .set(authHeader())
      .send({ title: 'Ghost' });

    expect(res.status).toBe(404);
  });

  test('should reject invalid task ID', async () => {
    const res = await request(app)
      .put('/api/tasks/abc')
      .set(authHeader())
      .send({ title: 'Bad ID' });

    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────
// Delete Task
// ─────────────────────────────────────────────────────────────
describe('DELETE /api/tasks/:id', () => {
  let taskId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader())
      .send({ title: 'To be deleted' });
    taskId = res.body.task.id;
  });

  test('should delete an existing task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Task deleted');
  });

  test('should return 404 when deleting already deleted task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set(authHeader());

    expect(res.status).toBe(404);
  });

  test('should return 404 for non-existent task', async () => {
    const res = await request(app)
      .delete('/api/tasks/99999')
      .set(authHeader());

    expect(res.status).toBe(404);
  });
});

