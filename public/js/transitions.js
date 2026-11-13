/**
 * KaBuyo Cinematic Page Transition & Progress System
 *
 * Implements smooth cinematic crossfading between showroom views,
 * top-line brand progress indicator, and seamless browser history recovery.
 */
(function () {
  'use strict';

  const FADE_MS = 220;
  const body = document.body;

  let progressBar = null;
  function getProgressBar() {
    if (!progressBar) {
      progressBar = document.createElement('div');
      progressBar.className = 'cinematic-progress-bar';
      progressBar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progressBar);
    }
    return progressBar;
  }

  // Restore state on back/forward browser navigation
  window.addEventListener('pageshow', function () {
    body.classList.remove('is-leaving');
    if (progressBar) {
      progressBar.style.width = '0%';
      progressBar.style.opacity = '0';
    }
  });

  function isInternalDocument(href) {
    if (!href) return false;
    if (href.charAt(0) === '#') return false;
    if (/^(https?:|mailto:|tel:|javascript:)/i.test(href)) return false;
    return /\.html(\?|#|$)/i.test(href);
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

    const href = link.getAttribute('href');
    if (!isInternalDocument(href)) return;

    const next = link.href;
    if (next === window.location.href) return;

    event.preventDefault();
    body.classList.add('is-leaving');

    const bar = getProgressBar();
    bar.style.opacity = '1';
    bar.style.width = '85%';

    let left = false;
    const go = function () {
      if (left) return;
      left = true;
      bar.style.width = '100%';
      window.location.href = next;
    };

    window.setTimeout(go, FADE_MS);
  });
})();
