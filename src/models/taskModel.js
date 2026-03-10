class TaskModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new task
   */
  create({ user_id, title, description = '', priority = 'medium', status = 'todo', due_date = null }) {
    const stmt = this.db.prepare(`
      INSERT INTO tasks (user_id, title, description, priority, status, due_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(user_id, title.trim(), description.trim(), priority, status, due_date);
    return this.findById(result.lastInsertRowid);
  }

  /**
   * Find all tasks for a user, with optional filters
   */
  findByUser(user_id, { status, priority, search } = {}) {
    let query = 'SELECT * FROM tasks WHERE user_id = ?';
    const params = [user_id];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }
    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC';
    return this.db.prepare(query).all(...params);
  }

  /**
   * Find a task by ID
   */
  findById(id) {
    return this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  }

  /**
   * Update a task
   */
  update(id, user_id, updates) {
    const task = this.db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, user_id);
    if (!task) return null;

    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (['title', 'description', 'priority', 'status', 'due_date'].includes(key)) {
        fields.push(`${key} = ?`);
        values.push(typeof value === 'string' ? value.trim() : value);
      }
    }

    if (fields.length === 0) return task;

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id, user_id);

    this.db.prepare(
      `UPDATE tasks SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`
    ).run(...values);

    return this.findById(id);
  }

  /**
   * Delete a task
   */
  delete(id, user_id) {
    const result = this.db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(id, user_id);
    return result.changes > 0;
  }

  /**
   * Get task counts by status for a user
   */
  getStats(user_id) {
    const rows = this.db.prepare(
      'SELECT status, COUNT(*) as count FROM tasks WHERE user_id = ? GROUP BY status'
    ).all(user_id);

    const stats = { todo: 0, 'in-progress': 0, done: 0, total: 0 };
    for (const row of rows) {
      stats[row.status] = row.count;
      stats.total += row.count;
    }
    return stats;
  }
}

module.exports = TaskModel;

