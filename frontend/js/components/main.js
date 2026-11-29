/**
 * KaBuyo Automotive Marketplace
 * Client-Side JavaScript Scaffolding
 *
 * Note for Developers:
 * Core design layouts and CSS tokens are established.
 * Implement state management, dynamic filtering, API calls, and authentication handlers here.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Theme toggle helper (visual only)
  const themeToggles = document.querySelectorAll('.auth-theme-toggle');
  themeToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
    });
  });

  // Modal close handlers (visual only)
  const closeButtons = document.querySelectorAll('.card-close-btn, [data-close-modal]');
  closeButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const card = e.target.closest('.compare-vehicle-stage-card, .modal-gate-container');
      if (card) {
        card.style.opacity = '0.5';
      }
    });
  });

  // Account Dropdown Menu toggle (Figma Node 7925:64)
  const accountMenuTrigger = document.getElementById('account-menu-trigger');
  const accountDropdownMenu = document.getElementById('account-dropdown-menu');

  if (accountMenuTrigger && accountDropdownMenu) {
    accountMenuTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      accountDropdownMenu.classList.toggle('is-open');
    });

    document.addEventListener('click', (e) => {
      if (!accountDropdownMenu.contains(e.target) && !accountMenuTrigger.contains(e.target)) {
        accountDropdownMenu.classList.remove('is-open');
      }
    });
  }

  // Hero Section Interactive Filter Dropdowns (Figma Components 7864:37, 7864:78, 7864:115)
  const filterDropdowns = document.querySelectorAll('.custom-filter-dropdown');
  const selectedFilters = {
    budget: 'any',
    make: 'all',
    bodyType: 'all',
  };

  filterDropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector('.filter-dropdown-trigger');
    const valueDisplay = dropdown.querySelector('.filter-value');
    const items = dropdown.querySelectorAll('.filter-dropdown-item');

    if (trigger) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('is-open');
        // Close other dropdowns
        filterDropdowns.forEach((d) => {
          if (d !== dropdown) {
            d.classList.remove('is-open');
            const otherBtn = d.querySelector('.filter-dropdown-trigger');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });
        // Toggle current
        dropdown.classList.toggle('is-open', !isOpen);
        trigger.setAttribute('aria-expanded', String(!isOpen));
        // Backdrop state
        const anyOpen = Array.from(filterDropdowns).some((d) => d.classList.contains('is-open'));
        document.body.classList.toggle('filter-open', anyOpen);
      });
    }

    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const filterKey = item.dataset.filter;
        const val = item.dataset.value;
        const labelText = item.querySelector('span:first-child')?.textContent || val;

        if (filterKey && val) {
          selectedFilters[filterKey] = val;
        }

        if (valueDisplay) {
          valueDisplay.textContent = labelText;
        }

        // Update active checkmarks
        items.forEach((i) => i.classList.remove('active'));
        item.classList.add('active');

        // Close dropdown
        dropdown.classList.remove('is-open');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('filter-open');
      });
    });
  });

  // Global click outside to dismiss all filter dropdowns
  document.addEventListener('click', (e) => {
    filterDropdowns.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
        const trigger = dropdown.querySelector('.filter-dropdown-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
    document.body.classList.remove('filter-open');
  });

  // Search Inventory Action: forward selections to cars.html
  const searchInventoryBtn = document.getElementById('btn-search-inventory');
  if (searchInventoryBtn) {
    searchInventoryBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      if (selectedFilters.budget && selectedFilters.budget !== 'any') {
        params.set('budget', selectedFilters.budget);
      }
      if (selectedFilters.make && selectedFilters.make !== 'all') {
        params.set('make', selectedFilters.make);
      }
      if (selectedFilters.bodyType && selectedFilters.bodyType !== 'all') {
        params.set('bodyType', selectedFilters.bodyType);
      }
      const query = params.toString();
      window.location.href = query ? `cars.html?${query}` : 'cars.html';
    });
  }
});

/* ── Session-aware header ──────────────────────────────────────────────────
   Every page ships a static "My Account" link. Once we know who is signed in,
   this turns it into the right destination: guests go to signin.html, buyers
   see their first name and land on their reservations, admins land on the
   dashboard. api.js is loaded on demand so no page needs a new script tag.  */
(function () {
  'use strict';

  let sessionChecked = false;
  let sessionUser = null;

  const GUEST_BLOCKED_PAGES = [
    { match: /(?:^|\/)reserve\.html(?:[?#]|$)/i, label: 'reserve a vehicle' },
    { match: /(?:^|\/)sell\.html(?:[?#]|$)/i, label: 'submit a car for sale' },
    { match: /(?:^|\/)buyer-dashboard\.html(?:[?#]|$)/i, label: 'view your buyer dashboard' },
    { match: /(?:^|\/)my-reservations\.html(?:[?#]|$)/i, label: 'view your reservations' },
  ];

  async function promptGuestSignIn(opts) {
    const options = opts || {};
    const actionLabel = options.actionLabel || 'continue';
    const targetHref = options.targetHref || 'index.html';
    const cancelText = options.cancelText || 'Stay Here';
    const nextUrl = 'signin.html?next=' + encodeURIComponent(targetHref);

    if (window.KabuyoModal && window.KabuyoModal.confirm) {
      const goSignIn = await window.KabuyoModal.confirm({
        title: 'Sign In Required',
        message:
          'Guest accounts cannot ' +
          actionLabel +
          '. Sign in or create a free account so none of your time is wasted.',
        confirmText: 'Sign In',
        cancelText: cancelText,
        tone: 'primary',
        icon: 'ph-lock-key',
        confirmIcon: 'ph-sign-in',
      });
      if (goSignIn) {
        window.location.href = nextUrl;
      } else if (options.cancelHref) {
        window.location.href = options.cancelHref;
      }
      return;
    }
    window.location.href = nextUrl;
  }

  window.KabuyoGuestGuard = {
    promptSignIn: promptGuestSignIn,
    isGuest: function () {
      return sessionChecked && !sessionUser;
    },
  };

  // Intercept guest clicks on account-only links before page transitions run.
  document.addEventListener(
    'click',
    function (event) {
      if (!sessionChecked || sessionUser) return;
      const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!link) return;
      const href = link.getAttribute('href') || '';
      const rule = GUEST_BLOCKED_PAGES.find((r) => r.match.test(href));
      if (!rule) return;

      event.preventDefault();
      event.stopPropagation();
      promptGuestSignIn({ targetHref: href, actionLabel: rule.label });
    },
    true
  );

  function loadApi(callback) {
    if (window.KabuyoApi) return callback(window.KabuyoApi);
    const script = document.createElement('script');
    script.src = 'js/core/api.js';
    script.onload = function () {
      callback(window.KabuyoApi);
    };
    script.onerror = function () {
      callback(null);
    };
    document.head.appendChild(script);
  }

  function applySession(api, user) {
    const accountLinks = document.querySelectorAll(
      '.header-actions a.btn-sign-in, .compare-account-btn, .loan-account-btn, .td-account-btn, .res-confirm-account-btn, .bc-account-btn, .bd-account-btn, .btn-pill-auth'
    );

    accountLinks.forEach((link) => {
      const label = link.querySelector(
        'span, .compare-account-text, .loan-account-text, .td-account-text, .res-confirm-account-text, .bc-account-text, .bd-account-text, .btn-pill-auth-text'
      );
      if (!user) {
        link.href = 'signin.html';
        link.setAttribute('title', 'Sign in to KaBuyo');
        if (label) label.textContent = 'Sign In';
      } else {
        const firstName =
          String(user.name || user.fullName || '')
            .trim()
            .split(/\s+/)[0] || 'My Account';
        link.href = user.role === 'admin' ? '/admin/index.html' : 'buyer-dashboard.html';
        link.setAttribute('title', `Signed in as ${user.email}`);
        if (label) label.textContent = firstName;
      }
    });

    const menuLabel = document.querySelector('#account-menu-trigger .btn-pill-auth-text');
    if (menuLabel && user) {
      menuLabel.textContent = String(user.name || user.fullName || 'My Account').split(/\s+/)[0];
    }

    const dropdown = document.getElementById('account-dropdown-menu');
    if (dropdown && user && !document.getElementById('kabuyo-signout')) {
      const signOut = document.createElement('a');
      signOut.href = '#';
      signOut.id = 'kabuyo-signout';
      signOut.className = 'account-menu-item';
      signOut.setAttribute('role', 'menuitem');
      signOut.textContent = 'Sign Out';
      signOut.addEventListener('click', async (event) => {
        event.preventDefault();
        let ok = false;
        if (window.KabuyoModal && window.KabuyoModal.confirm) {
          ok = await window.KabuyoModal.confirm({
            title: 'Sign Out?',
            message: 'Are you sure you want to sign out of your KaBuyo account?',
            confirmText: 'Sign Out',
            cancelText: 'Stay Signed In',
            tone: 'neutral',
            icon: 'ph-sign-out',
            confirmIcon: 'ph-sign-out',
          });
        }
        if (!ok) return;

        try {
          await api.auth.logout();
        } finally {
          window.location.href = 'index.html';
        }
      });
      dropdown.appendChild(signOut);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadApi(function (api) {
      if (!api) return;
      api.auth
        .me()
        .then(function (data) {
          sessionChecked = true;
          sessionUser = (data && data.user) || null;
          applySession(api, sessionUser);
        })
        .catch(function () {
          /* offline or API down — leave the static header alone */
        });
    });
  });
})();
