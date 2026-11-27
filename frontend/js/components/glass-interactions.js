/**
 * KaBuyo — Glass interactions (shared)
 *
 * Loaded on every page. Provides the shared chrome behaviour:
 *   1. Header condense state on scroll
 *   2. Working mobile navigation
 *   3. Pointer-tracked glass refraction (spotlight)
 *   4. Scroll reveals for .lg-rise / .lg-reveal
 *
 * Everything is gated on `html.lg-js`, so pages stay readable without JS.
 * prefers-reduced-motion disables all motion.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('lg-js');
  if (reduceMotion) root.classList.add('lg-reduced');

  /* 1. Header condense (with hysteresis deadband to prevent scroll-jitter loops) */
  function initHeader() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var ticking = false;
    var isScrolled = false;
    function update() {
      var y = window.scrollY;
      if (!isScrolled && y > 48) {
        isScrolled = true;
        header.classList.add('is-scrolled');
      } else if (isScrolled && y < 16) {
        isScrolled = false;
        header.classList.remove('is-scrolled');
      }
      ticking = false;
    }
    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  /* 2. Mobile navigation */
  function initMobileNav() {
    var toggle =
      document.getElementById('glass-nav-toggle') ||
      document.getElementById('lg-nav-toggle') ||
      document.querySelector('.glass-nav-toggle, .lg-nav-toggle');
    var nav =
      document.getElementById('primary-nav') ||
      document.querySelector(
        '.site-nav, .compare-nav-links, .bc-nav-links, .td-nav-links, .loan-nav-links, .res-confirm-nav-links'
      );
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('nav-open', open);
    }

    toggle.addEventListener('click', function (event) {
      event.stopPropagation();
      setOpen(!nav.classList.contains('nav-open'));
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false);
    });
    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('nav-open')) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setOpen(false);
    });
  }

  /* 3. Pointer-tracked glass refraction */
  function initSpotlight() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cards = document.querySelectorAll(
      '.car-card, .process-card, .lg-hero-card, .lg-sell-panel, .glass-spotlight-target'
    );

    Array.prototype.forEach.call(cards, function (card) {
      if (card.dataset.spotlightBound) return;
      card.dataset.spotlightBound = '1';
      card.classList.add('lg-spotlight');
      var frame = 0;
      card.addEventListener(
        'pointermove',
        function (event) {
          if (frame) return;
          frame = window.requestAnimationFrame(function () {
            var rect = card.getBoundingClientRect();
            var x = ((event.clientX - rect.left) / rect.width) * 100;
            var y = ((event.clientY - rect.top) / rect.height) * 100;
            card.style.setProperty('--lg-mx', x + '%');
            card.style.setProperty('--lg-my', y + '%');
            frame = 0;
          });
        },
        { passive: true }
      );
    });
  }

  document.addEventListener('kb:content-rendered', initSpotlight);

  /* 4. Scroll reveals */
  function initReveals() {
    var extras = document.querySelectorAll(
      '.process-copy, .lg-sell-panel, .lg-brand-label, .testimonials-header'
    );
    Array.prototype.forEach.call(extras, function (el, index) {
      if (!el.classList.contains('lg-reveal')) el.classList.add('lg-reveal');
      el.style.setProperty('--lg-i', String(index % 3));
    });

    var targets = document.querySelectorAll('.lg-rise, .lg-reveal');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-in');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );

    Array.prototype.forEach.call(targets, function (el) {
      observer.observe(el);
    });
  }

  /* 5. Seamless Liquid Nav Pill (Cross-Page FLIP + Hover Follower) */
  function initLiquidNavPill() {
    var nav = document.querySelector('.site-nav');
    if (!nav) return;

    var STORAGE_KEY = 'kb:nav-pill-from';
    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    if (!links.length) return;

    var pill = document.createElement('span');
    pill.className = 'lg-nav-pill';
    pill.setAttribute('aria-hidden', 'true');

    var hoverPill = document.createElement('span');
    hoverPill.className = 'lg-nav-hover-pill';
    hoverPill.setAttribute('aria-hidden', 'true');

    nav.insertBefore(pill, nav.firstChild);
    nav.insertBefore(hoverPill, nav.firstChild);
    nav.classList.add('has-liquid-pill');

    function isDesktopNav() {
      return window.innerWidth > 900;
    }

    function measureLink(link) {
      return {
        x: link.offsetLeft,
        w: link.offsetWidth,
      };
    }

    function setPillGeom(el, geom) {
      el.style.transform = 'translate3d(' + geom.x.toFixed(1) + 'px, 0, 0)';
      el.style.width = geom.w.toFixed(1) + 'px';
    }

    function placeActive(animateFromSaved) {
      var active = nav.querySelector('a.active');
      if (!active || !isDesktopNav()) {
        pill.classList.remove('is-ready');
        return;
      }

      var target = measureLink(active);
      var saved = null;
      if (animateFromSaved && !reduceMotion) {
        try {
          var raw = window.sessionStorage.getItem(STORAGE_KEY);
          if (raw) {
            window.sessionStorage.removeItem(STORAGE_KEY);
            saved = JSON.parse(raw);
          }
        } catch (err) {
          saved = null;
        }
      }

      if (
        saved &&
        typeof saved.x === 'number' &&
        typeof saved.w === 'number' &&
        Math.abs(saved.x - target.x) > 1
      ) {
        pill.classList.add('is-instant', 'is-ready');
        setPillGeom(pill, saved);
        void pill.offsetWidth;

        var startGlide = function () {
          pill.classList.remove('is-instant');
          pill.classList.remove('is-flowing');
          void pill.offsetWidth;
          pill.classList.add('is-flowing');
          setPillGeom(pill, target);
        };

        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(startGlide);
        });
      } else {
        pill.classList.add('is-instant', 'is-ready');
        setPillGeom(pill, target);
        void pill.offsetWidth;
        pill.classList.remove('is-instant');
      }
    }

    // Save current pill geometry on nav link click + pre-launch glide
    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (!isDesktopNav()) return;
        var currentActive = nav.querySelector('a.active');
        if (currentActive && currentActive !== link) {
          var fromGeom = measureLink(currentActive);
          try {
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fromGeom));
          } catch (err) {
            /* private mode */
          }
          if (!reduceMotion) {
            currentActive.classList.add('is-pill-leaving');
            link.classList.add('is-pill-target');
            pill.classList.remove('is-flowing');
            void pill.offsetWidth;
            pill.classList.add('is-flowing');
            setPillGeom(pill, measureLink(link));
          }
        }
      });

      // Translucent glass hover follower
      link.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch' || !isDesktopNav()) return;
        if (link.classList.contains('active')) {
          hoverPill.classList.remove('is-visible');
          return;
        }
        setPillGeom(hoverPill, measureLink(link));
        hoverPill.classList.add('is-visible');
      });
    });

    nav.addEventListener('pointerleave', function () {
      hoverPill.classList.remove('is-visible');
    });

    placeActive(true);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        var active = nav.querySelector('a.active');
        if (active && isDesktopNav() && !pill.classList.contains('is-flowing')) {
          pill.classList.add('is-instant');
          setPillGeom(pill, measureLink(active));
          void pill.offsetWidth;
          pill.classList.remove('is-instant');
        }
      });
    }

    window.addEventListener('resize', function () {
      placeActive(false);
    });
  }

  function start() {
    initHeader();
    initMobileNav();
    initSpotlight();
    initReveals();
    initLiquidNavPill();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
