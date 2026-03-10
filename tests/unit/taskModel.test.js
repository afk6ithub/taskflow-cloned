/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  UNIT TESTS — Task Model                                    ║
 * ║                                                              ║
 * ║  These test the TaskModel class methods using an             ║
 * ║  IN-MEMORY SQLite database. This is still a unit test        ║
 * ║  because we test one isolated "unit" (the model) with a      ║
 * ║  lightweight test double (in-memory DB, not a real server).  ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const Database = require('better-sqlite3');
const TaskModel = require('../../src/models/taskModel');

let db;
let taskModel;
const TEST_USER_ID = 1;

beforeAll(() => {
  // Create an in-memory database for testing
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE tasks (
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

  // Insert a test user
  db.prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)").run(
    'testuser', 'test@example.com', 'hashed_password_placeholder'
  );

  taskModel = new TaskModel(db);
});

afterAll(() => {
  db.close();
});

// ─────────────────────────────────────────────────────────────
// Create
// ─────────────────────────────────────────────────────────────
describe('TaskModel.create', () => {
  test('should create a task with default values', () => {
    const task = taskModel.create({
      user_id: TEST_USER_ID,
      title: 'Learn TDD'
    });

    expect(task).toBeDefined();
    expect(task.id).toBeDefined();
    expect(task.title).toBe('Learn TDD');
    expect(task.priority).toBe('medium');
    expect(task.status).toBe('todo');
    expect(task.user_id).toBe(TEST_USER_ID);
  });

  test('should create a task with all fields', () => {
    const task = taskModel.create({
      user_id: TEST_USER_ID,
      title: 'Deploy app',
      description: 'Deploy to production server',
      priority: 'critical',
      status: 'in-progress',
      due_date: '2025-12-31'
    });

    expect(task.title).toBe('Deploy app');
    expect(task.description).toBe('Deploy to production server');
    expect(task.priority).toBe('critical');
    expect(task.status).toBe('in-progress');
    expect(task.due_date).toBe('2025-12-31');
  });

  test('should trim whitespace from title', () => {
    const task = taskModel.create({
      user_id: TEST_USER_ID,
      title: '  Trimmed title  '
    });
    expect(task.title).toBe('Trimmed title');
  });
});

// ─────────────────────────────────────────────────────────────
// Read
// ─────────────────────────────────────────────────────────────
describe('TaskModel.findByUser', () => {
  test('should return all tasks for a user', () => {
    const tasks = taskModel.findByUser(TEST_USER_ID);
    expect(tasks.length).toBeGreaterThanOrEqual(3);
  });

  test('should return empty array for user with no tasks', () => {
    const tasks = taskModel.findByUser(9999);
    expect(tasks).toEqual([]);
  });

  test('should filter tasks by status', () => {
    const tasks = taskModel.findByUser(TEST_USER_ID, { status: 'in-progress' });
    tasks.forEach(task => {
      expect(task.status).toBe('in-progress');
    });
  });

  test('should filter tasks by priority', () => {
    const tasks = taskModel.findByUser(TEST_USER_ID, { priority: 'critical' });
    tasks.forEach(task => {
      expect(task.priority).toBe('critical');
    });
  });

  test('should search tasks by title keyword', () => {
    const tasks = taskModel.findByUser(TEST_USER_ID, { search: 'TDD' });
    expect(tasks.length).toBeGreaterThanOrEqual(1);
    expect(tasks[0].title).toContain('TDD');
  });
});

describe('TaskModel.findById', () => {
  test('should find a task by its ID', () => {
    const created = taskModel.create({ user_id: TEST_USER_ID, title: 'Find me' });
    const found = taskModel.findById(created.id);
    expect(found).toBeDefined();
    expect(found.title).toBe('Find me');
  });

  test('should return undefined for non-existent ID', () => {
    const result = taskModel.findById(99999);
    expect(result).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
// Update
// ─────────────────────────────────────────────────────────────
describe('TaskModel.update', () => {
  test('should update task title', () => {
    const task = taskModel.create({ user_id: TEST_USER_ID, title: 'Old title' });
    const updated = taskModel.update(task.id, TEST_USER_ID, { title: 'New title' });
    expect(updated.title).toBe('New title');
  });

  test('should update task status', () => {
    const task = taskModel.create({ user_id: TEST_USER_ID, title: 'Status task' });
    const updated = taskModel.update(task.id, TEST_USER_ID, { status: 'done' });
    expect(updated.status).toBe('done');
  });

  test('should return null when updating non-existent task', () => {
    const result = taskModel.update(99999, TEST_USER_ID, { title: 'Ghost' });
    expect(result).toBeNull();
  });

  test('should return null when user does not own the task', () => {
    const task = taskModel.create({ user_id: TEST_USER_ID, title: 'Owned task' });
    const result = taskModel.update(task.id, 9999, { title: 'Hacked' });
    expect(result).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// Delete
// ─────────────────────────────────────────────────────────────
describe('TaskModel.delete', () => {
  test('should delete a task that exists', () => {
    const task = taskModel.create({ user_id: TEST_USER_ID, title: 'Delete me' });
    const deleted = taskModel.delete(task.id, TEST_USER_ID);
    expect(deleted).toBe(true);
    expect(taskModel.findById(task.id)).toBeUndefined();
  });

  test('should return false for non-existent task', () => {
    const deleted = taskModel.delete(99999, TEST_USER_ID);
    expect(deleted).toBe(false);
  });

  test('should not delete another user\'s task', () => {
    const task = taskModel.create({ user_id: TEST_USER_ID, title: 'Protected' });
    const deleted = taskModel.delete(task.id, 9999);
    expect(deleted).toBe(false);
    expect(taskModel.findById(task.id)).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// Stats
// ─────────────────────────────────────────────────────────────
describe('TaskModel.getStats', () => {
  test('should return stats with correct structure', () => {
    const stats = taskModel.getStats(TEST_USER_ID);
    expect(stats).toHaveProperty('todo');
    expect(stats).toHaveProperty('in-progress');
    expect(stats).toHaveProperty('done');
    expect(stats).toHaveProperty('total');
    expect(stats.total).toBe(stats.todo + stats['in-progress'] + stats.done);
  });

  test('should return zeroes for user with no tasks', () => {
    const stats = taskModel.getStats(9999);
    expect(stats.total).toBe(0);
  });
});

