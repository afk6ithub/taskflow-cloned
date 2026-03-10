# Manual Test Plan — TaskFlow Application

> **Purpose:** This document provides step-by-step test cases for QA testers to manually verify the application.
> Manual testing covers UX quality, visual consistency, and edge cases that automated tests may miss.

---

## Pre-Requisites

1. Start the application: `npm start`
2. Open browser to `http://localhost:3000`
3. Use a modern browser (Chrome, Firefox, Edge)

---

## Test Case 1: Registration (Happy Path)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to `http://localhost:3000` | Login page loads with TaskFlow branding |
| 2 | Click **"Sign Up"** tab | Registration form is displayed |
| 3 | Enter username: `manualtest` | Field accepts input |
| 4 | Enter email: `manual@test.com` | Field accepts input |
| 5 | Enter password: `ManualTest1!` | Password strength indicator shows green |
| 6 | Click **"Create Account"** | Success message appears, redirected to dashboard |
| 7 | Verify greeting says "Hello, manualtest!" | ✅ Greeting is personalized |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 2: Registration (Validation)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Try registering with email: `not-an-email` | Error: "Invalid email format" |
| 2 | Try registering with password: `abc` | Error: "at least 8 characters" |
| 3 | Try registering with username: `ab` | Error: "at least 3 characters" |
| 4 | Try registering with an already-used email | Error: "already exists" |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 3: Login (Happy Path)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to login page (clear localStorage if needed) | Login form is visible |
| 2 | Enter email: `manual@test.com` | Field accepts input |
| 3 | Enter password: `ManualTest1!` | Field accepts input |
| 4 | Click **"Sign In"** | Redirected to dashboard |
| 5 | Verify stats bar shows 0 Total tasks | ✅ Stats are displayed |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 4: Login (Invalid Credentials)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Enter wrong email and password | Error: "Invalid email or password" |
| 2 | Leave fields empty and submit | Browser validation prevents submission |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 5: Create Task

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click **"+ New Task"** button | Modal dialog opens |
| 2 | Enter title: "Buy groceries" | Field accepts input |
| 3 | Enter description: "Milk, eggs, bread" | Field accepts input |
| 4 | Set priority to **High** (🟠) | Dropdown selects High |
| 5 | Set due date to tomorrow | Date picker works |
| 6 | Click **"Create Task"** | Modal closes, task appears in list |
| 7 | Verify task card shows orange priority dot | ✅ Priority indicator is correct |
| 8 | Verify stats bar updates (Total: 1, To Do: 1) | ✅ Stats update in real-time |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 6: Edit Task

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click **"Edit"** on an existing task | Modal opens with pre-filled data |
| 2 | Change title to "Buy groceries (updated)" | Field updates |
| 3 | Change status to **"In Progress"** | Dropdown changes |
| 4 | Click **"Update Task"** | Modal closes, task list updates |
| 5 | Verify badge shows "in-progress" with yellow color | ✅ Status badge is correct |
| 6 | Verify stats bar updates | ✅ In Progress count increments |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 7: Delete Task

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click **"Delete"** on a task | Confirmation dialog appears |
| 2 | Click **"Cancel"** on confirm dialog | Task remains (not deleted) |
| 3 | Click **"Delete"** again, then **"OK"** | Task is removed from the list |
| 4 | Verify stats bar updates (Total decreases) | ✅ Stats reflect deletion |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 8: Search and Filter

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Create 3 tasks with different priorities/statuses | Tasks appear in list |
| 2 | Type a keyword in the search box | List filters in real-time (~300ms debounce) |
| 3 | Select **"High"** from Priority filter | Only high-priority tasks shown |
| 4 | Select **"Done"** from Status filter | Only completed tasks shown |
| 5 | Clear all filters | All tasks reappear |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 9: Logout

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click **"Logout"** button in navbar | Redirected to login page |
| 2 | Try navigating to `/dashboard.html` directly | Redirected back to login |
| 3 | Verify localStorage no longer contains token | ✅ Token is cleared |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 10: Visual & UX Quality

| Check | Expected |
|-------|----------|
| Page loads with dark theme | ✅ Dark background, light text |
| Floating gradient shapes animate smoothly | ✅ Background blobs move |
| Glassmorphism effect visible on cards | ✅ Semi-transparent blur effect |
| Buttons have hover effects | ✅ Lift effect with shadow |
| Input fields glow on focus | ✅ Purple glow ring |
| Task cards have hover slide effect | ✅ Cards shift right on hover |
| Toast notifications appear for actions | ✅ Slide in from right |
| Mobile responsive (resize to 375px width) | ✅ Layout adapts, no overflow |

**Status:** ☐ Pass ☐ Fail

---

## Test Case 11: Security Checks

| Check | Expected |
|-------|----------|
| API rejects requests without Authorization header | ✅ Returns 401 |
| Cannot access other users' tasks | ✅ Tasks are user-scoped |
| XSS in task title is sanitized (try `<script>alert(1)</script>`) | ✅ Angle brackets stripped |
| API rate limiting works on auth endpoints (if applicable) | ✅ or N/A |

**Status:** ☐ Pass ☐ Fail

---

## Sign-Off

| Role | Name | Date | Result |
|------|------|------|--------|
| QA Tester | | | ☐ Pass ☐ Fail |
| Developer | | | ☐ Reviewed |
| Manager | | | ☐ Approved |

