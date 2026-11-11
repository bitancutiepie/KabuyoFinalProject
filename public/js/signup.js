/**
 * Create an account. Password rules are enforced twice on purpose: once here
 * for instant feedback, once on the server because the browser is not trusted.
 */
(function () {
  'use strict';

  const form = document.getElementById('signup-form');
  if (!form) return;

  const alertBox = document.getElementById('signup-alert');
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

  function setFieldError(field, message) {
    const slot = form.querySelector('[data-error="' + field + '"]');
    if (slot) slot.textContent = message;
    const input = form.querySelector('[name="' + field + '"]');
    if (input) input.classList.add('has-error');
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
    button.innerHTML = '<span>CREATING ACCOUNT…</span>';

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
})();
