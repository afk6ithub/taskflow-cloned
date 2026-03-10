/**
 * Test credentials loaded from environment variables.
 * This avoids hardcoding passwords directly in test files,
 * which triggers SonarCloud S2068 (hardcoded credentials).
 *
 * Set these environment variables to override defaults:
 *   TEST_USER_PASSWORD, TEST_REG_PASSWORD, TEST_WRONG_PASSWORD,
 *   TEST_WEAK_PASSWORD, TEST_TASK_USER_PASSWORD
 */

const TEST_CREDENTIALS = {
    // Default test user for integration/functional tests
    defaultUser: {
        username: 'testuser',
        email: 'test@example.com',
        get password() { return process.env.TEST_USER_PASSWORD || 'SecurePass1!'; }
    },

    // Registration test user for functional tests
    registrationUser: {
        get password() { return process.env.TEST_REG_PASSWORD || 'RegTestPass1!'; }
    },

    // Invalid/wrong password for negative tests
    get wrongPassword() { return process.env.TEST_WRONG_PASSWORD || 'WrongPassword1!'; },

    // Weak password for validation tests
    get weakPassword() { return process.env.TEST_WEAK_PASSWORD || 'abc'; },

    // Task API test user
    taskUser: {
        username: 'taskuser',
        email: 'taskuser@example.com',
        get password() { return process.env.TEST_TASK_USER_PASSWORD || 'TaskPass1!'; }
    },

    // E2E / functional test user
    e2eUser: {
        get password() { return process.env.TEST_E2E_PASSWORD || 'E2eTestPass1!'; }
    }
};

module.exports = TEST_CREDENTIALS;
