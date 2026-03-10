const API_URL = globalThis.location.origin + '/api';

// ============================================
// Tab Switching
// ============================================
function switchTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const indicator = document.getElementById('tabIndicator');
  const message = document.getElementById('authMessage');

  message.style.display = 'none';

  if (tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    indicator.classList.remove('right');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    loginTab.classList.remove('active');
    registerTab.classList.add('active');
    indicator.classList.add('right');
  }
}

// ============================================
// Show Messages
// ============================================
function showMessage(text, type = 'error') {
  const el = document.getElementById('authMessage');
  el.textContent = text;
  el.className = `auth-message ${type}`;
  el.style.display = 'block';
}

// ============================================
// Password Strength Indicator
// ============================================
const regPassword = document.getElementById('regPassword');
if (regPassword) {
  regPassword.addEventListener('input', (e) => {
    const strength = document.getElementById('passwordStrength');
    const val = e.target.value;
    let score = 0;
    if (/[a-z]/.test(val)) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^a-zA-Z0-9]/.test(val)) score++;

    strength.className = 'password-strength';
    if (val.length >= 8) {
      if (score <= 2) strength.classList.add('weak');
      else if (score === 3) strength.classList.add('medium');
      else strength.classList.add('strong');
    }
  });
}

// ============================================
// Login Handler
// ============================================
async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  btn.disabled = true;

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      showMessage(data.error || 'Login failed', 'error');
      btn.disabled = false;
      return;
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    showMessage('Login successful! Redirecting...', 'success');

    setTimeout(() => {
      globalThis.location.href = '/dashboard.html';
    }, 500);
  } catch (err) {
    console.error('Login error:', err);
    showMessage('Network error. Please try again.', 'error');
    btn.disabled = false;
  }
}

// ============================================
// Register Handler
// ============================================
async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('registerBtn');
  btn.disabled = true;

  const username = document.getElementById('regUsername').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;

  try {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      showMessage(data.error || 'Registration failed', 'error');
      btn.disabled = false;
      return;
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    showMessage('Account created! Redirecting...', 'success');

    setTimeout(() => {
      globalThis.location.href = '/dashboard.html';
    }, 500);
  } catch (err) {
    console.error('Registration error:', err);
    showMessage('Network error. Please try again.', 'error');
    btn.disabled = false;
  }
}

// ============================================
// Redirect if already logged in
// ============================================
(function checkAuth() {
  const token = localStorage.getItem('token');
  if (token && globalThis.location.pathname !== '/dashboard.html') {
    globalThis.location.href = '/dashboard.html';
  }
})();

