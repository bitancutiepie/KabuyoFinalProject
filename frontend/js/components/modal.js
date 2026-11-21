/**
 * KaBuyo — Glassmorphism 2.0 Confirmation Modal Component
 *
 * Provides a unified, accessible, animated asynchronous confirmation dialog
 * replacing crude native window.confirm() popups across the application.
 */
(function (global) {
  'use strict';

  var DIALOG_ID = 'kb-confirm-dialog';

  function ensureDialog() {
    if (typeof document === 'undefined') return null;

    var dialog = document.getElementById(DIALOG_ID);
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = DIALOG_ID;
    dialog.className = 'kb-modal-dialog lg-glass';
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'kb-modal-title');
    dialog.setAttribute('aria-describedby', 'kb-modal-desc');

    dialog.innerHTML = [
      '<div class="kb-modal-content">',
      '  <div class="kb-modal-header">',
      '    <div class="kb-modal-icon-wrap" id="kb-modal-icon-wrap">',
      '      <i class="ph ph-warning-circle" id="kb-modal-icon"></i>',
      '    </div>',
      '    <div class="kb-modal-text">',
      '      <h3 id="kb-modal-title" class="kb-modal-title">Confirm Action</h3>',
      '      <p id="kb-modal-desc" class="kb-modal-desc">Are you sure you want to proceed?</p>',
      '    </div>',
      '  </div>',
      '  <div class="kb-modal-actions">',
      '    <button type="button" class="kb-modal-btn kb-modal-btn-cancel" id="kb-modal-cancel">',
      '      <i class="ph ph-x"></i>',
      '      <span id="kb-modal-cancel-label">Cancel</span>',
      '    </button>',
      '    <button type="button" class="kb-modal-btn kb-modal-btn-confirm" id="kb-modal-confirm">',
      '      <i class="ph ph-check" id="kb-modal-confirm-icon"></i>',
      '      <span id="kb-modal-confirm-label">Confirm</span>',
      '    </button>',
      '  </div>',
      '</div>',
    ].join('\n');

    if (document.body) {
      document.body.appendChild(dialog);
    }

    return dialog;
  }

  /**
   * Prompts the user with a glassmorphism confirmation modal.
   *
   * @param {Object} options
   * @param {string} [options.title='Confirm Action']
   * @param {string} [options.message='Are you sure you want to proceed?']
   * @param {string} [options.confirmText='Confirm']
   * @param {string} [options.cancelText='Cancel']
   * @param {'danger'|'primary'|'neutral'} [options.tone='primary']
   * @param {string} [options.icon] - Phosphor icon class without 'ph ' prefix (e.g. 'ph-warning-circle')
   * @param {string} [options.confirmIcon] - Phosphor icon class for confirm button (e.g. 'ph-trash', 'ph-check')
   * @returns {Promise<boolean>}
   */
  function confirm(options) {
    var opts = options || {};
    var title = opts.title || 'Confirm Action';
    var message = opts.message || 'Are you sure you want to proceed?';
    var confirmText = opts.confirmText || 'Confirm';
    var cancelText = opts.cancelText || 'Cancel';
    var tone = opts.tone || 'primary';
    var iconClass = opts.icon || (tone === 'danger' ? 'ph-warning' : 'ph-question');
    var confirmIconClass = opts.confirmIcon || (tone === 'danger' ? 'ph-arrow-right' : 'ph-check');

    var dialog = ensureDialog();
    if (!dialog || typeof dialog.showModal !== 'function') {
      // Fallback if dialog API or DOM is unavailable
      if (typeof global.confirm === 'function') {
        return Promise.resolve(global.confirm(title + '\n\n' + message));
      }
      return Promise.resolve(true);
    }

    // Set content
    var titleEl = dialog.querySelector('#kb-modal-title');
    var descEl = dialog.querySelector('#kb-modal-desc');
    var cancelBtn = dialog.querySelector('#kb-modal-cancel');
    var confirmBtn = dialog.querySelector('#kb-modal-confirm');
    var cancelLabel = dialog.querySelector('#kb-modal-cancel-label');
    var confirmLabel = dialog.querySelector('#kb-modal-confirm-label');
    var modalIcon = dialog.querySelector('#kb-modal-icon');
    var confirmIcon = dialog.querySelector('#kb-modal-confirm-icon');
    var iconWrap = dialog.querySelector('#kb-modal-icon-wrap');

    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = message;
    if (cancelLabel) cancelLabel.textContent = cancelText;
    if (confirmLabel) confirmLabel.textContent = confirmText;

    if (modalIcon) modalIcon.className = 'ph ' + iconClass;
    if (confirmIcon) confirmIcon.className = 'ph ' + confirmIconClass;

    // Apply tone styling
    dialog.classList.remove('tone-danger', 'tone-primary', 'tone-neutral');
    dialog.classList.add('tone-' + tone);
    if (iconWrap) {
      iconWrap.classList.remove('tone-danger', 'tone-primary', 'tone-neutral');
      iconWrap.classList.add('tone-' + tone);
    }

    return new Promise(function (resolve) {
      var resolved = false;

      function cleanup() {
        if (resolved) return;
        resolved = true;
        dialog.removeEventListener('click', onBackdropClick);
        dialog.removeEventListener('cancel', onCancel);
        dialog.removeEventListener('close', onClose);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancelClick);
        if (confirmBtn) confirmBtn.removeEventListener('click', onConfirmClick);
        if (dialog.open) {
          dialog.close();
        }
      }

      function finish(val) {
        cleanup();
        resolve(val);
      }

      function onConfirmClick(e) {
        e.preventDefault();
        finish(true);
      }

      function onCancelClick(e) {
        e.preventDefault();
        finish(false);
      }

      function onCancel(e) {
        e.preventDefault();
        finish(false);
      }

      function onClose() {
        finish(false);
      }

      function onBackdropClick(e) {
        if (e.target === dialog) {
          finish(false);
        }
      }

      dialog.addEventListener('click', onBackdropClick);
      dialog.addEventListener('cancel', onCancel);
      dialog.addEventListener('close', onClose);

      if (cancelBtn) cancelBtn.addEventListener('click', onCancelClick);
      if (confirmBtn) confirmBtn.addEventListener('click', onConfirmClick);

      dialog.showModal();

      // Ensure focus on cancel button for danger, or confirm button for primary
      if (tone === 'danger' && cancelBtn) {
        cancelBtn.focus();
      } else if (confirmBtn) {
        confirmBtn.focus();
      }
    });
  }

  global.KabuyoModal = {
    confirm: confirm,
  };
})(typeof window !== 'undefined' ? window : this);
