/**
 * KaBuyo — Cross-document navigation orchestrator
 *
 * Two modes, one contract:
 *
 * 1. View Transitions mode (Chrome/Edge 126+, Safari 18.2+)
 *    Navigation is left entirely to the browser: no preventDefault, no delay.
 *    We only add feedback (top progress line, pending cursor, double-click
 *    guard) and clean up state on `pagereveal` / `pageshow`. This is what lets
 *    the native cross-document snapshot stay in sync with the real load.
 *
 * 2. Fallback mode (no cross-document support)
 *    The previous behaviour, tightened: fade the body out over 170ms, then go.
 *
 * URLs, history, back/forward, refresh and ctrl/middle-click are never touched.
 * prefers-reduced-motion is honoured in CSS.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;

  var FALLBACK_FADE_MS = 90;
  var PENDING_TIMEOUT_MS = 3000;
  var INTRO_SKIP_KEY = 'kb:intro-skip';

  var supportsViewTransitions = 'onpageswap' in window;

  if (supportsViewTransitions && !root.classList.contains('kb-vt')) {
    root.classList.add('kb-vt');
  }

  var pending = false;
  var pendingTimer = 0;
  var progressBar = null;

  /* ---------------- Feedback ---------------- */

  function getProgressBar() {
    if (!progressBar) {
      progressBar = document.createElement('div');
      progressBar.className = 'cinematic-progress-bar';
      progressBar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progressBar);
    }
    return progressBar;
  }

  function showProgress() {
    var bar = getProgressBar();
    bar.style.opacity = '1';
    bar.style.width = '0%';
    // Force a reflow so the width transition starts from 0 on every navigation.
    void bar.offsetWidth;
    bar.style.width = '82%';
  }

  function hideProgress() {
    if (!progressBar) return;
    progressBar.style.width = '100%';
    progressBar.style.opacity = '0';
    window.setTimeout(function () {
      if (progressBar) progressBar.style.width = '0%';
    }, 200);
  }

  function markPending() {
    if (pending) return;
    pending = true;
    root.setAttribute('data-nav', 'pending');
    showProgress();

    // Safety net: if the navigation never commits, do not leave the UI stuck.
    pendingTimer = window.setTimeout(clearPending, PENDING_TIMEOUT_MS);
  }

  function clearPending() {
    pending = false;
    window.clearTimeout(pendingTimer);
    pendingTimer = 0;
    root.removeAttribute('data-nav');
    body.classList.remove('is-leaving');
  }

  /* ---------------- Route detection ---------------- */

  function isInternalDocument(href) {
    if (!href) return false;
    if (href.charAt(0) === '#') return false;
    if (/^(https?:|mailto:|tel:|javascript:|data:)/i.test(href)) return false;
    return /\.html(\?|#|$)/i.test(href);
  }

  function isIntroPage(url) {
    return /\/index\.html(\?|#|$)/i.test(url);
  }

  function rememberIntroSkip(nextUrl) {
    try {
      // Consumed by motion.js: the page transition IS the entrance animation,
      // so the incoming page must not replay its own hero reveal on top of it.
      window.sessionStorage.setItem('kb:in-site-nav', '1');
      if (isIntroPage(nextUrl)) {
        window.sessionStorage.setItem(INTRO_SKIP_KEY, '1');
      }
    } catch (err) {
      /* private mode — the intro simply plays as usual */
    }
  }

  /* ---------------- Prefetch ----------------
     Pages are static HTML, so warming them on hover/focus removes the dead
     time between the click and the start of the transition. Without this the
     old page just sits frozen for a moment before anything moves — which is
     what makes a transition feel choppy even when the animation is smooth. */

  var prefetched = Object.create(null);

  function prefetchLink(url) {
    if (!url || prefetched[url]) return;
    if (url === window.location.href) return;
    prefetched[url] = true;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    document.head.appendChild(link);
  }

  function resolveInternal(anchor) {
    if (!anchor) return null;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return null;
    if (!isInternalDocument(anchor.getAttribute('href'))) return null;
    try {
      return new URL(anchor.href, window.location.href).href;
    } catch (err) {
      return null;
    }
  }

  function prefetchApiForLink(url) {
    if (!url || !window.KabuyoApi || !window.KabuyoApi.cache) return;
    try {
      var parsed = new URL(url, window.location.href);
      if (/\/cars\.html$/i.test(parsed.pathname)) {
        window.KabuyoApi.cache.warmInventory();
      } else if (/\/car-details\.html$/i.test(parsed.pathname)) {
        var carId = parsed.searchParams.get('carId');
        if (carId) window.KabuyoApi.cache.prefetchCar(carId);
      }
    } catch (err) {
      /* ignore */
    }
  }

  document.addEventListener(
    'pointerover',
    function (event) {
      var anchor = event.target.closest('a');
      if (anchor) {
        var resolved = resolveInternal(anchor);
        prefetchLink(resolved);
        prefetchApiForLink(resolved);
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'focusin',
    function (event) {
      var anchor = event.target.closest('a');
      if (anchor) {
        var resolved = resolveInternal(anchor);
        prefetchLink(resolved);
        prefetchApiForLink(resolved);
      }
    },
    { passive: true }
  );

  function prefetchNav() {
    var links = document.querySelectorAll('.site-nav a, .header-actions a');
    for (var i = 0; i < links.length; i++) {
      prefetchLink(resolveInternal(links[i]));
    }
    if (window.KabuyoApi && window.KabuyoApi.cache) {
      window.KabuyoApi.cache.warmInventory();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(prefetchNav, { timeout: 2000 });
      } else {
        window.setTimeout(prefetchNav, 1200);
      }
    });
  } else {
    window.setTimeout(prefetchNav, 1200);
  }

  /* ---------------- Click interception ---------------- */

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var link = event.target.closest('a');
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    if (link.getAttribute('aria-disabled') === 'true') return;

    var href = link.getAttribute('href');
    if (!isInternalDocument(href)) return;

    var next;
    try {
      next = new URL(link.href, window.location.href);
    } catch (err) {
      return;
    }
    if (next.href === window.location.href) return;

    rememberIntroSkip(next.href);

    if (supportsViewTransitions) {
      // The browser owns the navigation. We only give feedback and make sure a
      // second click cannot start an overlapping navigation.
      markPending();
      return;
    }

    // Fallback: fade, then leave.
    event.preventDefault();
    if (pending) return;
    markPending();
    body.classList.add('is-leaving');

    var left = false;
    var go = function () {
      if (left) return;
      left = true;
      window.location.href = next.href;
    };

    window.requestAnimationFrame(function () {
      window.setTimeout(go, FALLBACK_FADE_MS);
    });
  });

  // While a navigation is pending, swallow further link activation so the user
  // cannot queue two destinations.
  document.addEventListener(
    'click',
    function (event) {
      if (!pending) return;
      var link = event.target.closest('a');
      if (!link) return;
      if (!isInternalDocument(link.getAttribute('href'))) return;
      event.preventDefault();
    },
    true
  );

  /* ---------------- Lifecycle ---------------- */

  // Fires before the old page is captured, on the outgoing document.
  window.addEventListener('pageswap', function () {
    try {
      window.sessionStorage.setItem('kb:scroll-y', String(window.scrollY || 0));
    } catch (err) {
      /* ignore */
    }
  });

  // Fires on the incoming document before it is revealed.
  window.addEventListener('pagereveal', function () {
    clearPending();
    hideProgress();
    document.body.classList.remove('is-leaving');
  });

  // Covers bfcache restores (back/forward) and normal loads in older browsers.
  window.addEventListener('pageshow', function () {
    clearPending();
    hideProgress();
    document.body.classList.remove('is-leaving');
  });

  // A form submit or scripted navigation should also show feedback.
  window.addEventListener('beforeunload', function () {
    if (!supportsViewTransitions) hideProgress();
  });

  /* ---------------- Shared WebGL showroom backdrop ---------------- */
  (function ensureWebglBackdrop() {
    if (document.querySelector('script[src*="webgl-backdrop.js"]')) return;
    var current = document.currentScript;
    var src = 'js/components/webgl-backdrop.js';
    if (current && current.src) {
      src = current.src.replace(/transitions\.js(\?.*)?$/, 'webgl-backdrop.js');
    }
    var script = document.createElement('script');
    script.src = src;
    script.defer = true;
    document.head.appendChild(script);
  })();

  /**
   * Scripted navigations (e.g. a redirect after a successful POST) can opt into
   * the same feedback by calling KabuyoNav.go(url).
   */
  window.KabuyoNav = {
    go: function (url) {
      if (!url) return;
      rememberIntroSkip(url);
      markPending();
      window.location.href = url;
    },
    isPending: function () {
      return pending;
    },
  };
})();
