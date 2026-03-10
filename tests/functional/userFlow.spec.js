/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  FUNCTIONAL / E2E TESTS — Complete User Journey              ║
 * ║                                                              ║
 * ║  These test the APPLICATION FROM A USER'S PERSPECTIVE.       ║
 * ║  Playwright opens a real browser and performs actions like    ║
 * ║  a real user would: clicking buttons, filling forms, and     ║
 * ║  verifying what appears on screen. This is the top of the    ║
 * ║  testing pyramid.                                            ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const { test, expect } = require('@playwright/test');
const TEST_CREDENTIALS = require('../test-credentials');

// Generate unique user for each test run to avoid conflicts
const timestamp = Date.now();
const TEST_USER = {
  username: `e2euser_${timestamp}`,
  email: `e2e_${timestamp}@example.com`,
  password: TEST_CREDENTIALS.e2eUser.password
};

/**
 * Helper: Register + Login a user via the API and navigate to dashboard
 */
async function setupAndLogin(page) {
  // Navigate to establish origin
  await page.goto('/');

  // Register (ignore if already exists) then login via API
  const result = await page.evaluate(async (user) => {
    // Try register first (may fail if user exists — that's fine)
    await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });

    // Now login
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, password: user.password })
    });
    const data = await res.json();

    if (res.ok && data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      return { success: true };
    }
    return { success: false, error: data.error };
  }, TEST_USER);

  if (!result.success) {
    throw new Error(`Setup/Login failed: ${result.error}`);
  }

  // Navigate to dashboard and wait for it to load
  await page.goto('/dashboard.html');
  await page.waitForSelector('#userGreeting', { timeout: 10000 });
}

// ─────────────────────────────────────────────────────────────
// User Registration Flow (UI-based)
// ─────────────────────────────────────────────────────────────
test.describe('User Registration', () => {
  test('should register a new account and redirect to dashboard', async ({ page }) => {
    // Use a unique user just for this test
    const regUser = {
      username: `regtest_${Date.now()}`,
      email: `reg_${Date.now()}@example.com`,
      password: TEST_CREDENTIALS.registrationUser.password
    };

    // 1. Navigate to the login page
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('TaskFlow');

    // 2. Switch to the Sign Up tab
    await page.click('#registerTab');
    await expect(page.locator('#registerForm')).toBeVisible();

    // 3. Fill in the registration form
    await page.fill('#regUsername', regUser.username);
    await page.fill('#regEmail', regUser.email);
    await page.fill('#regPassword', regUser.password);

    // 4. Submit the form
    await page.click('#registerBtn');

    // 5. Verify redirect to dashboard
    await page.waitForURL('**/dashboard.html', { timeout: 10000 });
    await expect(page.locator('#userGreeting')).toContainText(regUser.username);
  });
});

// ─────────────────────────────────────────────────────────────
// User Login Flow (UI-based)
// ─────────────────────────────────────────────────────────────
test.describe('User Login', () => {
  // Ensure user exists before login tests
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto('http://localhost:3000');
    await page.evaluate(async (user) => {
      await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
    }, TEST_USER);
    await page.close();
  });

  test('should login with valid credentials via the UI', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#loginForm', { state: 'visible', timeout: 5000 });

    await page.fill('#loginEmail', TEST_USER.email);
    await page.fill('#loginPassword', TEST_USER.password);
    await page.click('#loginBtn');

    await page.waitForURL('**/dashboard.html', { timeout: 10000 });
    await expect(page.locator('#userGreeting')).toContainText(TEST_USER.username);
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#loginForm', { state: 'visible', timeout: 5000 });

    await page.fill('#loginEmail', 'wrong@example.com');
    await page.fill('#loginPassword', 'WrongPass1!');
    await page.click('#loginBtn');

    // Should stay on login page and show error
    await expect(page.locator('#authMessage')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#authMessage')).toHaveClass(/error/);
  });
});

// ─────────────────────────────────────────────────────────────
// Task CRUD Flow
// ─────────────────────────────────────────────────────────────
test.describe('Task Management', () => {
  test.beforeEach(async ({ page }) => {
    await setupAndLogin(page);
  });

  test('should create a new task', async ({ page }) => {
    // 1. Click "New Task" button
    await page.click('#addTaskBtn');
    await expect(page.locator('#taskModal')).toBeVisible();

    // 2. Fill in the task form
    await page.fill('#taskTitle', 'E2E Test Task');
    await page.fill('#taskDescription', 'Created by Playwright functional test');
    await page.selectOption('#taskPriority', 'high');

    // 3. Submit the form
    await page.click('#taskSubmitBtn');

    // 4. Verify the task appears in the list
    await expect(page.locator('#taskModal')).toBeHidden({ timeout: 5000 });
    await expect(page.locator('.task-card')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.task-title').first()).toContainText('E2E Test Task');
  });

  test('should edit an existing task', async ({ page }) => {
    // First create a task to edit
    await page.evaluate(async () => {
      const token = localStorage.getItem('token');
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: 'Task to edit', priority: 'medium' })
      });
    });
    await page.reload();
    await page.waitForSelector('.task-card', { timeout: 5000 });

    // 1. Click the Edit button on the first task
    await page.click('.task-card:first-child .btn-outline');
    await expect(page.locator('#taskModal')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#modalTitle')).toContainText('Edit Task');

    // 2. Wait for the title input to have any value (pre-populated)
    await page.waitForFunction(() => document.getElementById('taskTitle').value.length > 0);

    // 3. Clear and type a new unique title
    const newTitle = 'Edited_' + Date.now();
    await page.locator('#taskTitle').clear();
    await page.locator('#taskTitle').fill(newTitle);
    await page.selectOption('#taskStatus', 'in-progress');

    // 4. Submit and wait for the PUT response
    const [response] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/') && resp.request().method() === 'PUT'),
      page.click('#taskSubmitBtn')
    ]);
    expect(response.status()).toBe(200);

    // 5. Reload the page and verify the updated title appears
    await page.reload();
    await page.waitForSelector('.task-card', { timeout: 5000 });
    await expect(page.locator('.task-title', { hasText: newTitle })).toBeVisible({ timeout: 5000 });
  });

  test('should delete a task', async ({ page }) => {
    // First create a task to delete
    await page.evaluate(async () => {
      const token = localStorage.getItem('token');
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: 'Task to delete', priority: 'low' })
      });
    });
    await page.reload();
    await page.waitForSelector('.task-card', { timeout: 5000 });

    // 1. Get initial task count
    const initialCount = await page.locator('.task-card').count();

    // 2. Handle the confirmation dialog
    page.on('dialog', dialog => dialog.accept());

    // 3. Click Delete on the first task and wait for the API response
    const [deleteResponse] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/tasks/') && resp.request().method() === 'DELETE'),
      page.click('.task-card:first-child .btn-danger')
    ]);
    expect(deleteResponse.status()).toBe(200);

    // 4. Reload to get fresh data and verify count decreased
    await page.reload();
    await page.waitForTimeout(500);
    const newCount = await page.locator('.task-card').count();
    expect(newCount).toBe(initialCount - 1);
  });

  test('should show stats on the dashboard', async ({ page }) => {
    // Verify stats bar is visible and has numbers
    await expect(page.locator('#statTotal')).toBeVisible({ timeout: 5000 });
    const totalText = await page.locator('#statTotal').textContent();
    expect(Number.parseInt(totalText)).toBeGreaterThanOrEqual(0);
  });
});

// ─────────────────────────────────────────────────────────────
// Logout Flow
// ─────────────────────────────────────────────────────────────
test.describe('Logout', () => {
  test('should logout and redirect to login page', async ({ page }) => {
    // Login via API
    await setupAndLogin(page);

    // Click logout
    await page.click('#logoutBtn');

    // Should redirect to login page
    await page.waitForURL('**/', { timeout: 5000 });
    await expect(page.locator('#loginForm')).toBeVisible({ timeout: 5000 });
  });
});

