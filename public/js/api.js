/* ========================================
   api.js — Helper untuk fetch API + token
   ======================================== */

const API_BASE = '/api';

// Ambil token dari localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Ambil user dari localStorage
function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

// Simpan token & user
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

// Hapus auth data
function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// Cek apakah sudah login
function isAuthenticated() {
  return !!getToken();
}

// Redirect ke login jika belum login
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

// Redirect ke dashboard jika sudah login
function redirectIfAuth() {
  if (isAuthenticated()) {
    window.location.href = '/dashboard.html';
  }
}

/**
 * Fetch helper dengan auto-attach token
 * @param {string} endpoint - contoh: '/auth/login'
 * @param {object} options - { method, body, params }
 */
async function apiFetch(endpoint, options = {}) {
  const { method = 'GET', body, params } = options;

  let url = API_BASE + endpoint;

  // Query params
  if (params) {
    const qs = new URLSearchParams(params).toString();
    if (qs) url += '?' + qs;
  }

  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }

  const fetchOptions = { method, headers };
  if (body) {
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(url, fetchOptions);
  const data = await response.json().catch(() => null);

  // Handle 401/403 — redirect ke login
  if (response.status === 401 || response.status === 403) {
    clearAuth();
    if (!window.location.pathname.includes('login')) {
      window.location.href = '/login.html';
    }
    throw new Error(data?.message || 'Sesi habis, silakan login lagi');
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed');
  }

  return data;
}

// Toast notification
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
