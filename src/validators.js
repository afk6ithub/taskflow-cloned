/**
 * validators.js — Pure validation functions
 * These are the PRIMARY TARGET for unit testing because they
 * are pure functions with no side effects or dependencies.
 */

/**
 * Validate email format
 * @param {string} email
 * @returns {{ valid: boolean, error?: string }}
 */
function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Email is required' };
  }
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Email is required' };
  }
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Invalid email format' };
  }
  if (trimmed.length > 254) {
    return { valid: false, error: 'Email is too long (max 254 characters)' };
  }
  return { valid: true };
}

/**
 * Validate password strength
 * @param {string} password
 * @returns {{ valid: boolean, error?: string, strength?: string }}
 */
function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password is too long (max 128 characters)' };
  }

  let score = 0;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score < 2) {
    return { valid: false, error: 'Password must contain at least 2 of: lowercase, uppercase, number, special character' };
  }

  let strength;
  if (score <= 2) {
    strength = 'weak';
  } else if (score === 3) {
    strength = 'medium';
  } else {
    strength = 'strong';
  }
  return { valid: true, strength };
}

/**
 * Validate username
 * @param {string} username
 * @returns {{ valid: boolean, error?: string }}
 */
function validateUsername(username) {
  if (!username || typeof username !== 'string') {
    return { valid: false, error: 'Username is required' };
  }
  const trimmed = username.trim();
  if (trimmed.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters long' };
  }
  if (trimmed.length > 30) {
    return { valid: false, error: 'Username is too long (max 30 characters)' };
  }
  if (!/^\w+$/.test(trimmed)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
  }
  return { valid: true };
}

/**
 * Validate task fields
 * @param {{ title?: string, priority?: string, status?: string, due_date?: string }} task
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTask(task) {
  const errors = [];

  if (!task || typeof task !== 'object') {
    return { valid: false, errors: ['Task data is required'] };
  }

  // Title
  if (!task.title || typeof task.title !== 'string' || task.title.trim().length === 0) {
    errors.push('Task title is required');
  } else if (task.title.trim().length > 200) {
    errors.push('Task title is too long (max 200 characters)');
  }

  // Priority
  const validPriorities = ['low', 'medium', 'high', 'critical'];
  if (task.priority && !validPriorities.includes(task.priority)) {
    errors.push(`Invalid priority. Must be one of: ${validPriorities.join(', ')}`);
  }

  // Status
  const validStatuses = ['todo', 'in-progress', 'done'];
  if (task.status && !validStatuses.includes(task.status)) {
    errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
  }

  // Due date
  if (task.due_date) {
    const date = new Date(task.due_date);
    if (Number.isNaN(date.getTime())) {
      errors.push('Invalid due date format');
    }
  }

  // Description length
  if (task.description && task.description.length > 2000) {
    errors.push('Description is too long (max 2000 characters)');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Sanitize string input
 * @param {string} str
 * @returns {string}
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replaceAll(/[<>]/g, '');
}

module.exports = {
  validateEmail,
  validatePassword,
  validateUsername,
  validateTask,
  sanitizeString
};

