/* ========================================
   auth.js — Logic login & register
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Kalau sudah login, redirect ke dashboard
  redirectIfAuth();

  const container   = document.getElementById('auth-container');
  const loginForm   = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  // ---------- Toggle Sign In / Sign Up ----------
  document.getElementById('goto-signup').addEventListener('click', () => {
    container.classList.add('auth-container--signup-active');
  });

  document.getElementById('goto-signin').addEventListener('click', () => {
    container.classList.remove('auth-container--signup-active');
  });

  // ---------- Toggle password visibility ----------
  document.querySelectorAll('.auth-field__toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      // Toggle icon
      btn.innerHTML = isPassword
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    });
  });


  // ---------- LOGIN ----------
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const email    = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="auth-spinner"></span>';

    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email, password }
      });

      saveAuth(data.token, data.user);
      showToast('Login berhasil! Selamat datang 🎉', 'success');

      setTimeout(() => {
        window.location.href = '/dashboard.html';
      }, 500);
    } catch (err) {
      showToast(err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'LOG IN';
    }
  });

  // ---------- REGISTER ----------
  // SECURITY: role_id TIDAK dikirim ke server — role ditentukan otomatis oleh backend
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const name     = document.getElementById('reg-name').value;
    const email    = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="auth-spinner"></span>';

    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: { name, email, password }
      });

      showToast('Registrasi berhasil! Silakan login', 'success');

      // Reset form dan pindah ke login
      registerForm.reset();
      container.classList.remove('auth-container--signup-active');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'SIGN UP';
    }
  });
});

