/**
 * Sign in. Posts to /api/auth/login; the session lands in an httpOnly cookie
 * that JavaScript never touches.
 */
(function () {
  'use strict';

  const form = document.getElementById('signin-form');
  if (!form) return;

  function safeNext(raw) {
    if (!raw) return 'index.html';
    try {
      const url = new URL(raw, window.location.origin);
      if (url.origin !== window.location.origin) return 'index.html';
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'index.html';
      return url.pathname + url.search + url.hash;
    } catch {
      return 'index.html';
    }
  }

  const alertBox = document.getElementById('signin-alert');
  const button = form.querySelector('button[type="submit"]');
  const rawNext = new URLSearchParams(location.search).get('next');
  const next = safeNext(rawNext);

  if (rawNext) {
    const signupLink = document.querySelector('a[href="signup.html"]');
    if (signupLink) signupLink.href = 'signup.html?next=' + encodeURIComponent(rawNext);
  }

  function showAlert(message) {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = 'auth-alert is-error is-visible';
  }

  function clearErrors() {
    form.querySelectorAll('[data-error]').forEach((node) => {
      node.textContent = '';
    });
    form.querySelectorAll('.has-error').forEach((node) => node.classList.remove('has-error'));
    form.querySelectorAll('[aria-invalid]').forEach((node) => node.removeAttribute('aria-invalid'));
    if (alertBox) alertBox.className = 'auth-alert';
  }

  function paintFieldErrors(err) {
    if (!err || !err.fields) return;
    Object.keys(err.fields).forEach((field) => {
      const slot = form.querySelector('[data-error="' + field + '"]');
      if (slot) slot.textContent = err.fields[field];
      const input = form.querySelector('[name="' + field + '"]');
      if (input) {
        input.classList.add('has-error');
        input.setAttribute('aria-invalid', 'true');
      }
    });
  }

  // Already signed in? Skip the form.
  if (window.KabuyoApi) {
    window.KabuyoApi.auth
      .me()
      .then((data) => {
        if (data && data.user) location.replace(next);
      })
      .catch(() => {});
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    if (!form.reportValidity()) return;

    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Signing in…</span>';

    try {
      const data = await window.KabuyoApi.auth.login({
        email: form.elements.email.value.trim(),
        password: form.elements.password.value,
      });
      window.dispatchEvent(new CustomEvent('kabuyo:auth-changed', { detail: { user: data.user } }));

      const target = data.user && data.user.role === 'admin' ? '/admin/index.html' : next;
      location.href = target;
    } catch (err) {
      paintFieldErrors(err);
      const first = err.fields ? Object.values(err.fields)[0] : null;
      showAlert(first || err.message || 'Could not sign you in.');
      button.disabled = false;
      button.innerHTML = original;
    }
  });

  // Password visibility toggles (the frame draws an eye control in the field).
  document.querySelectorAll('.auth-toggle').forEach(function (button) {
    button.addEventListener('click', function () {
      const input = document.getElementById(button.getAttribute('data-toggle'));
      if (!input) return;
      const revealing = input.type === 'password';
      input.type = revealing ? 'text' : 'password';
      const icon = button.querySelector('.ph');
      if (icon) {
        icon.classList.toggle('ph-eye', !revealing);
        icon.classList.toggle('ph-eye-slash', revealing);
      }
      button.setAttribute('aria-label', revealing ? 'Hide password' : 'Show password');
    });
  });

  // Typing in a field clears its error, so the message never outlives the problem.
  form.querySelectorAll('input').forEach(function (input) {
    input.addEventListener('input', function () {
      input.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      const slot = form.querySelector('[data-error="' + input.name + '"]');
      if (slot) slot.textContent = '';
    });
  });

  const demoBuyerBtn = document.getElementById('btn-demo-buyer');
  if (demoBuyerBtn) {
    demoBuyerBtn.addEventListener('click', function () {
      clearErrors();
      form.elements.email.value = 'buyer@kabuyo.ph';
      form.elements.password.value = 'Buyer123!';
    });
  }
})();
