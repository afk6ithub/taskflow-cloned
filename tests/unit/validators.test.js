/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  UNIT TESTS — Validators                                    ║
 * ║                                                              ║
 * ║  These test PURE FUNCTIONS in isolation.                     ║
 * ║  No database, no HTTP, no external dependencies.             ║
 * ║  They are fast, deterministic, and test single units of      ║
 * ║  logic — the foundation of the testing pyramid.              ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const {
  validateEmail,
  validatePassword,
  validateUsername,
  validateTask,
  sanitizeString
} = require('../../src/validators');

// ─────────────────────────────────────────────────────────────
// validateEmail
// ─────────────────────────────────────────────────────────────
describe('validateEmail', () => {
  test('should accept a valid email', () => {
    const result = validateEmail('user@example.com');
    expect(result.valid).toBe(true);
  });

  test('should accept email with subdomain', () => {
    const result = validateEmail('user@mail.example.com');
    expect(result.valid).toBe(true);
  });

  test('should reject empty string', () => {
    const result = validateEmail('');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Email is required');
  });

  test('should reject null/undefined', () => {
    expect(validateEmail(null).valid).toBe(false);
    expect(validateEmail(undefined).valid).toBe(false);
  });

  test('should reject email without @', () => {
    const result = validateEmail('userexample.com');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Invalid email format');
  });

  test('should reject email without domain', () => {
    const result = validateEmail('user@');
    expect(result.valid).toBe(false);
  });

  test('should reject email without TLD', () => {
    const result = validateEmail('user@example');
    expect(result.valid).toBe(false);
  });

  test('should reject email that is too long (>254 chars)', () => {
    const longEmail = 'a'.repeat(250) + '@b.co';
    const result = validateEmail(longEmail);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Email is too long (max 254 characters)');
  });

  test('should trim and lowercase email', () => {
    const result = validateEmail('  USER@Example.COM  ');
    expect(result.valid).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
// validatePassword
// ─────────────────────────────────────────────────────────────
describe('validatePassword', () => {
  test('should accept strong password', () => {
    const result = validatePassword('MyP@ssw0rd!');
    expect(result.valid).toBe(true);
    expect(result.strength).toBe('strong');
  });

  test('should accept medium password', () => {
    const result = validatePassword('Password1');
    expect(result.valid).toBe(true);
    expect(result.strength).toBe('medium');
  });

  test('should accept weak but valid password', () => {
    const result = validatePassword('abcdefgh1');
    expect(result.valid).toBe(true);
    expect(result.strength).toBe('weak');
  });

  test('should reject password shorter than 8 characters', () => {
    const result = validatePassword('Ab1!');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('at least 8 characters');
  });

  test('should reject password longer than 128 characters', () => {
    const result = validatePassword('A1' + 'a'.repeat(128));
    expect(result.valid).toBe(false);
    expect(result.error).toContain('too long');
  });

  test('should reject password with only one character type', () => {
    const result = validatePassword('abcdefghij');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('at least 2');
  });

  test('should reject null/undefined', () => {
    expect(validatePassword(null).valid).toBe(false);
    expect(validatePassword(undefined).valid).toBe(false);
  });

  test('should reject empty string', () => {
    const result = validatePassword('');
    expect(result.valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// validateUsername
// ─────────────────────────────────────────────────────────────
describe('validateUsername', () => {
  test('should accept valid username', () => {
    expect(validateUsername('john_doe').valid).toBe(true);
  });

  test('should accept username with numbers', () => {
    expect(validateUsername('user123').valid).toBe(true);
  });

  test('should reject username shorter than 3 characters', () => {
    const result = validateUsername('ab');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('at least 3 characters');
  });

  test('should reject username longer than 30 characters', () => {
    const result = validateUsername('a'.repeat(31));
    expect(result.valid).toBe(false);
    expect(result.error).toContain('too long');
  });

  test('should reject username with special characters', () => {
    const result = validateUsername('user@name');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('letters, numbers, and underscores');
  });

  test('should reject username with spaces', () => {
    const result = validateUsername('user name');
    expect(result.valid).toBe(false);
  });

  test('should reject null/undefined', () => {
    expect(validateUsername(null).valid).toBe(false);
    expect(validateUsername(undefined).valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// validateTask
// ─────────────────────────────────────────────────────────────
describe('validateTask', () => {
  test('should accept a valid task with title only', () => {
    const result = validateTask({ title: 'Buy groceries' });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('should accept a fully populated task', () => {
    const result = validateTask({
      title: 'Deploy to production',
      description: 'Run CI/CD pipeline',
      priority: 'high',
      status: 'todo',
      due_date: '2025-12-31'
    });
    expect(result.valid).toBe(true);
  });

  test('should reject task without title', () => {
    const result = validateTask({ priority: 'high' });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Task title is required');
  });

  test('should reject task with empty title', () => {
    const result = validateTask({ title: '   ' });
    expect(result.valid).toBe(false);
  });

  test('should reject task with title longer than 200 chars', () => {
    const result = validateTask({ title: 'x'.repeat(201) });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('too long');
  });

  test('should reject invalid priority', () => {
    const result = validateTask({ title: 'Test', priority: 'urgent' });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Invalid priority');
  });

  test('should reject invalid status', () => {
    const result = validateTask({ title: 'Test', status: 'blocked' });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Invalid status');
  });

  test('should reject invalid due date', () => {
    const result = validateTask({ title: 'Test', due_date: 'not-a-date' });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Invalid due date');
  });

  test('should reject description longer than 2000 chars', () => {
    const result = validateTask({ title: 'Test', description: 'x'.repeat(2001) });
    expect(result.valid).toBe(false);
  });

  test('should collect multiple errors', () => {
    const result = validateTask({ priority: 'urgent', status: 'blocked' });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  test('should reject null input', () => {
    const result = validateTask(null);
    expect(result.valid).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────
// sanitizeString
// ─────────────────────────────────────────────────────────────
describe('sanitizeString', () => {
  test('should trim whitespace', () => {
    expect(sanitizeString('  hello  ')).toBe('hello');
  });

  test('should strip angle brackets (XSS prevention)', () => {
    expect(sanitizeString('<script>alert("xss")</script>')).toBe('scriptalert("xss")/script');
  });

  test('should return empty string for non-string input', () => {
    expect(sanitizeString(123)).toBe('');
    expect(sanitizeString(null)).toBe('');
    expect(sanitizeString(undefined)).toBe('');
  });

  test('should handle normal strings unchanged', () => {
    expect(sanitizeString('Hello World')).toBe('Hello World');
  });
});

