/**
 * KaBuyo — Shared Buyer Workspace Command Rail
 * Renders or hydrates the persistent sidebar across Buyer Dashboard and related buyer pages.
 */
(function (global) {
  'use strict';

  var NAV_ITEMS = [
    { key: 'overview', href: 'buyer-dashboard.html', icon: 'ph-squares-four', label: 'Overview' },
    {
      key: 'reservations',
      href: 'my-reservations.html',
      icon: 'ph-lock-key',
      label: 'My Reservations',
      badgeId: 'bd-nav-holds-count',
    },
    { key: 'test-drive', href: 'test-drive.html', icon: 'ph-steering-wheel', label: 'Book Test Drive' },
    { key: 'compare', href: 'compare.html', icon: 'ph-scales', label: 'Compare Vehicles' },
    { key: 'loan', href: 'loan-calculator.html', icon: 'ph-calculator', label: 'Loan Calculator' },
    { key: 'fleet', href: 'cars.html', icon: 'ph-car', label: 'Browse Fleet' },
    { key: 'sell', href: 'sell.html', icon: 'ph-tag', label: 'Sell a Car' },
  ];

  function esc(val) {
    if (global.KabuyoApi && global.KabuyoApi.escapeHtml) {
      return global.KabuyoApi.escapeHtml(val);
    }
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderRailMarkup(rail) {
    var activeKey = rail.dataset.active || '';
    var navHtml = NAV_ITEMS.map(function (item) {
      var isActive = item.key === activeKey;
      var badge = item.badgeId
        ? '<span class="bd-nav-count" id="' + item.badgeId + '" hidden>0</span>'
        : '';
      return (
        '<a href="' +
        item.href +
        '" class="bd-nav-item' +
        (isActive ? ' is-active' : '') +
        '"' +
        (isActive ? ' aria-current="page"' : '') +
        '>' +
        '<span class="ph ' +
        item.icon +
        '" aria-hidden="true"></span>' +
        '<span>' +
        esc(item.label) +
        '</span>' +
        badge +
        '</a>'
      );
    }).join('');

    rail.innerHTML =
      '<div class="bd-rail-top">' +
      '<div class="bd-identity">' +
      '<div class="bd-monogram" id="bd-user-initials" aria-hidden="true">KB</div>' +
      '<div class="bd-identity-meta">' +
      '<h2 class="bd-client-name" id="bd-user-name">Client Account</h2>' +
      '<p class="bd-client-email" id="bd-user-email">Checking session…</p>' +
      '<span class="bd-client-tier" id="bd-client-tier-badge">' +
      '<span class="ph ph-seal-check" aria-hidden="true"></span>' +
      '<span id="bd-client-tier-label">Verified Buyer</span>' +
      '</span>' +
      '</div>' +
      '</div>' +
      '<button type="button" class="bd-signout-btn bd-signout-compact" id="bd-signout-btn-compact">' +
      '<span class="ph ph-sign-out" aria-hidden="true"></span>' +
      '<span>Sign Out</span>' +
      '</button>' +
      '</div>' +
      '<nav class="bd-nav-menu" aria-label="Buyer workspace">' +
      navHtml +
      '</nav>' +
      '<div class="bd-rail-footer">' +
      '<button type="button" class="bd-signout-btn" id="bd-signout-btn">' +
      '<span class="ph ph-sign-out" aria-hidden="true"></span>' +
      '<span>Sign Out</span>' +
      '</button>' +
      '</div>';
  }

  function computeInitials(name) {
    var words = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return 'KB';
  }

  function updateHoldsCount(count) {
    var badge = document.getElementById('bd-nav-holds-count');
    if (!badge) return;
    var num = Number(count) || 0;
    badge.textContent = String(num);
    badge.hidden = num <= 0;
  }

  function setGuestState() {
    var nameEl = document.getElementById('bd-user-name');
    var emailEl = document.getElementById('bd-user-email');
    var initialsEl = document.getElementById('bd-user-initials');
    var tierEl = document.getElementById('bd-client-tier-label');
    if (nameEl) nameEl.textContent = 'Guest Buyer';
    if (emailEl) emailEl.textContent = 'Sign in to sync your holds';
    if (initialsEl) initialsEl.textContent = 'KB';
    if (tierEl) tierEl.textContent = 'Guest Access';
    updateHoldsCount(0);

    var next = encodeURIComponent(window.location.pathname.replace(/^\/+/, '') + window.location.search);
    ['bd-signout-btn', 'bd-signout-btn-compact'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn || btn.tagName !== 'BUTTON') return;
      var link = document.createElement('a');
      link.id = btn.id;
      link.className = btn.className;
      link.href = 'signin.html?next=' + next;
      link.innerHTML =
        '<span class="ph ph-sign-in" aria-hidden="true"></span><span>Sign In</span>';
      btn.replaceWith(link);
    });
  }

  function bindSignOutButtons() {
    ['bd-signout-btn', 'bd-signout-btn-compact'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn || btn.dataset.shellBound) return;
      btn.dataset.shellBound = '1';
      btn.addEventListener('click', async function (e) {
        e.preventDefault();
        var ok = true;
        if (global.KabuyoModal && global.KabuyoModal.confirm) {
          ok = await global.KabuyoModal.confirm({
            title: 'Sign Out?',
            message: 'Are you sure you want to sign out of your account?',
            confirmText: 'Sign Out',
            cancelText: 'Stay Signed In',
            tone: 'neutral',
            icon: 'ph-sign-out',
            confirmIcon: 'ph-sign-out',
          });
        }
        if (!ok) return;

        try {
          if (global.KabuyoApi && global.KabuyoApi.auth && global.KabuyoApi.auth.logout) {
            await global.KabuyoApi.auth.logout();
          }
        } catch {
          // Proceed to landing regardless of logout network error.
        }
        window.location.href = 'index.html';
      });
    });
  }

  async function initBuyerShell() {
    var rail = document.getElementById('bd-buyer-rail');
    if (!rail) return;

    if (rail.dataset.render === 'shell') {
      renderRailMarkup(rail);
    }

    var api = global.KabuyoApi;
    if (!api || !api.auth) return;

    try {
      var authRes = await api.auth.me();
      if (!authRes || !authRes.user) {
        if (rail.dataset.render === 'shell') setGuestState();
        return;
      }

      var user = authRes.user;
      var displayName = user.fullName || user.name || user.email || 'Client Account';
      var nameEl = document.getElementById('bd-user-name');
      var emailEl = document.getElementById('bd-user-email');
      var initialsEl = document.getElementById('bd-user-initials');
      if (nameEl) nameEl.textContent = displayName;
      if (emailEl) emailEl.textContent = user.email || '';
      if (initialsEl) initialsEl.textContent = computeInitials(displayName);

      bindSignOutButtons();

      // Hydrate active hold count unless page script manages it directly
      if (rail.dataset.render === 'shell' && api.reservations && api.reservations.mine) {
        try {
          var res = await api.reservations.mine();
          var items = Array.isArray(res) ? res : (res && res.items) || [];
          var now = Date.now();
          var activeCount = items.filter(function (item) {
            if (!item || item.status !== 'active') return false;
            return !item.expiresAt || new Date(item.expiresAt).getTime() > now;
          }).length;
          updateHoldsCount(activeCount);
        } catch {
          updateHoldsCount(0);
        }
      }
    } catch {
      if (rail.dataset.render === 'shell') setGuestState();
    }
  }

  document.addEventListener('DOMContentLoaded', initBuyerShell);
  global.KabuyoBuyerShell = { updateHoldsCount: updateHoldsCount };
})(window);
