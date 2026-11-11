/**
 * Sign in. Posts to /api/auth/login; the session lands in an httpOnly cookie
 * that JavaScript never touches.
 */
(function () {
  'use strict';

  const form = document.getElementById('signin-form');
  if (!form) return;

  const alertBox = document.getElementById('signin-alert');
  const button = form.querySelector('button[type="submit"]');
  const next = new URLSearchParams(location.search).get('next') || 'index-signed-in.html';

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
    if (alertBox) alertBox.className = 'auth-alert';
  }

  function paintFieldErrors(err) {
    if (!err || !err.fields) return;
    Object.keys(err.fields).forEach((field) => {
      const slot = form.querySelector('[data-error="' + field + '"]');
      if (slot) slot.textContent = err.fields[field];
      const input = form.querySelector('[name="' + field + '"]');
      if (input) input.classList.add('has-error');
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
    button.innerHTML = '<span>SIGNING IN…</span>';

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
})();
