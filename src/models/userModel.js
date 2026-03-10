const bcrypt = require('bcryptjs');

class UserModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new user
   * @param {{ username: string, email: string, password: string }} userData
   * @returns {Promise<{ id: number, username: string, email: string }>}
   */
  async create({ username, email, password }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = this.db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    );
    const result = stmt.run(username.trim(), email.trim().toLowerCase(), hashedPassword);
    return {
      id: result.lastInsertRowid,
      username: username.trim(),
      email: email.trim().toLowerCase()
    };
  }

  /**
   * Find user by email
   * @param {string} email
   * @returns {object|undefined}
   */
  findByEmail(email) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email.trim().toLowerCase());
  }

  /**
   * Find user by ID
   * @param {number} id
   * @returns {object|undefined}
   */
  findById(id) {
    const stmt = this.db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?');
    return stmt.get(id);
  }

  /**
   * Verify password
   * @param {string} plainPassword
   * @param {string} hashedPassword
   * @returns {Promise<boolean>}
   */
  async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}

module.exports = UserModel;

