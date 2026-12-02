/**
 * Create an account. Password rules are enforced twice on purpose: once here
 * for instant feedback, once on the server because the browser is not trusted.
 */
(function () {
  'use strict';

  const form = document.getElementById('signup-form');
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

  const alertBox = document.getElementById('signup-alert');
  const button = form.querySelector('button[type="submit"]');
  const rawNext = new URLSearchParams(location.search).get('next');
  const next = safeNext(rawNext);

  if (rawNext) {
    const signinLink = document.querySelector('a[href="signin.html"]');
    if (signinLink) signinLink.href = 'signin.html?next=' + encodeURIComponent(rawNext);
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

  function setFieldError(field, message) {
    const slot = form.querySelector('[data-error="' + field + '"]');
    if (slot) slot.textContent = message;
    const input = form.querySelector('[name="' + field + '"]');
    if (input) {
      input.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();

    const payload = {
      fullName: form.elements.fullName.value.trim(),
      email: form.elements.email.value.trim(),
      password: form.elements.password.value,
    };

    if (!form.reportValidity()) return;

    if (payload.password.length < 8) {
      setFieldError('password', 'Use at least 8 characters.');
      showAlert('Your password is too short.');
      return;
    }

    if (payload.password !== form.elements.confirmPassword.value) {
      setFieldError('confirmPassword', 'The two passwords do not match.');
      showAlert('The two passwords do not match.');
      return;
    }

    if (!form.elements.terms.checked) {
      setFieldError('terms', 'Please accept the terms to continue.');
      showAlert('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Creating account…</span>';

    try {
      const data = await window.KabuyoApi.auth.register(payload);
      window.dispatchEvent(new CustomEvent('kabuyo:auth-changed', { detail: { user: data.user } }));
      location.href = next;
    } catch (err) {
      if (err.fields) {
        Object.keys(err.fields).forEach((field) => setFieldError(field, err.fields[field]));
      }
      const first = err.fields ? Object.values(err.fields)[0] : null;
      showAlert(first || err.message || 'Could not create your account.');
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

  // Typing clears the field's error; leaving "confirm" tells you the passwords differ.
  form.querySelectorAll('input').forEach(function (input) {
    input.addEventListener('input', function () {
      input.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      const slot = form.querySelector('[data-error="' + input.name + '"]');
      if (slot) slot.textContent = '';
    });
  });

  form.elements.confirmPassword.addEventListener('blur', function () {
    if (!this.value) return;
    if (this.value !== form.elements.password.value) {
      setFieldError('confirmPassword', 'The two passwords do not match.');
    } else {
      const slot = form.querySelector('[data-error="confirmPassword"]');
      if (slot) slot.textContent = '';
    }
  });

  const demoSignupBtn = document.getElementById('btn-demo-signup');
  if (demoSignupBtn) {
    demoSignupBtn.addEventListener('click', function () {
      clearErrors();
      const suffix = String(Date.now()).slice(-4);
      form.elements.fullName.value = 'Juan Dela Cruz';
      form.elements.email.value = 'demo.buyer.' + suffix + '@kabuyo.ph';
      form.elements.password.value = 'Buyer123!';
      form.elements.confirmPassword.value = 'Buyer123!';
      form.elements.terms.checked = true;
    });
  }
})();
