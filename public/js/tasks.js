const API_URL = globalThis.location.origin + '/api';
let searchTimeout;

// ============================================
// Auth Check
// ============================================
function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`
  };
}

function handleLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  globalThis.location.href = '/';
}

// ============================================
// Initialize Dashboard
// ============================================
(function init() {
  const token = getToken();
  if (!token) {
    globalThis.location.href = '/';
    return;
  }

  const user = getUser();
  if (user) {
    document.getElementById('userGreeting').textContent = `Hello, ${user.username}!`;
  }

  loadTasks();
  loadStats();
})();

// ============================================
// Load Tasks
// ============================================
async function loadTasks() {
  try {
    const status = document.getElementById('filterStatus').value;
    const priority = document.getElementById('filterPriority').value;
    const search = document.getElementById('searchInput').value;

    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    if (search) params.set('search', search);

    const res = await fetch(`${API_URL}/tasks?${params}`, {
      headers: authHeaders()
    });

    if (res.status === 401) {
      handleLogout();
      return;
    }

    const data = await res.json();
    renderTasks(data.tasks || []);
  } catch (err) {
    console.error('Load tasks error:', err);
    showToast('Failed to load tasks', 'error');
  }
}

// ============================================
// Load Stats
// ============================================
async function loadStats() {
  try {
    const res = await fetch(`${API_URL}/tasks/stats`, {
      headers: authHeaders()
    });
    const data = await res.json();
    const stats = data.stats || {};
    document.getElementById('statTotal').textContent = stats.total || 0;
    document.getElementById('statTodo').textContent = stats.todo || 0;
    document.getElementById('statProgress').textContent = stats['in-progress'] || 0;
    document.getElementById('statDone').textContent = stats.done || 0;
  } catch (err) {
    console.error('Load stats error:', err);
  }
}

// ============================================
// Render Tasks
// ============================================
function renderTasks(tasks) {
  const list = document.getElementById('taskList');
  const empty = document.getElementById('emptyState');

  if (tasks.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = tasks.map(task => {
    const badgeClass = task.status === 'in-progress' ? 'badge-in-progress' : `badge-${task.status}`;
    const dueStr = task.due_date ? `📅 ${new Date(task.due_date).toLocaleDateString()}` : '';

    return `
      <div class="task-card ${task.status === 'done' ? 'done' : ''}" data-id="${task.id}">
        <div class="task-priority-dot ${task.priority}"></div>
        <div class="task-content">
          <div class="task-title">${escapeHtml(task.title)}</div>
          <div class="task-meta">
            <span class="task-badge ${badgeClass}">${task.status}</span>
            <span>${task.priority}</span>
            ${dueStr ? `<span>${dueStr}</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          <button class="btn btn-outline btn-sm" onclick="editTask(${task.id})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteTask(${task.id})">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================
// Modal Controls
// ============================================
function openModal(task = null) {
  const modal = document.getElementById('taskModal');
  const title = document.getElementById('modalTitle');
  const submitBtn = document.getElementById('taskSubmitBtn');

  if (task) {
    title.textContent = 'Edit Task';
    submitBtn.textContent = 'Update Task';
    document.getElementById('taskId').value = task.id;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description || '';
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskStatus').value = task.status;
    document.getElementById('taskDueDate').value = task.due_date || '';
  } else {
    title.textContent = 'New Task';
    submitBtn.textContent = 'Create Task';
    document.getElementById('taskForm').reset();
    document.getElementById('taskId').value = '';
  }

  modal.style.display = 'flex';
}

function closeModal() {
  document.getElementById('taskModal').style.display = 'none';
}

// Close modal on backdrop click
document.getElementById('taskModal')?.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) closeModal();
});

// ============================================
// Create / Update Task
// ============================================
async function handleTaskSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('taskId').value;
  const taskData = {
    title: document.getElementById('taskTitle').value,
    description: document.getElementById('taskDescription').value,
    priority: document.getElementById('taskPriority').value,
    status: document.getElementById('taskStatus').value,
    due_date: document.getElementById('taskDueDate').value || null
  };

  try {
    const url = id ? `${API_URL}/tasks/${id}` : `${API_URL}/tasks`;
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(taskData)
    });

    const data = await res.json();

    if (!res.ok) {
      showToast(data.error || data.errors?.join(', ') || 'Failed', 'error');
      return;
    }

    showToast(id ? 'Task updated!' : 'Task created!', 'success');
    closeModal();
    loadTasks();
    loadStats();
  } catch (err) {
    console.error('Task submit error:', err);
    showToast('Network error', 'error');
  }
}

// ============================================
// Edit Task
// ============================================
async function editTask(id) {
  try {
    const res = await fetch(`${API_URL}/tasks`, {
      headers: authHeaders()
    });
    const data = await res.json();
    const task = data.tasks.find(t => t.id === id);
    if (task) openModal(task);
  } catch (err) {
    console.error('Edit task error:', err);
    showToast('Failed to load task', 'error');
  }
}

// ============================================
// Delete Task
// ============================================
async function deleteTask(id) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  try {
    const res = await fetch(`${API_URL}/tasks/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });

    if (!res.ok) {
      showToast('Failed to delete task', 'error');
      return;
    }

    showToast('Task deleted', 'info');
    loadTasks();
    loadStats();
  } catch (err) {
    console.error('Delete task error:', err);
    showToast('Network error', 'error');
  }
}

// ============================================
// Search Debounce
// ============================================
function debounceSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(loadTasks, 300);
}

// ============================================
// Toast Notifications
// ============================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(40px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ============================================
// Utility
// ============================================
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

