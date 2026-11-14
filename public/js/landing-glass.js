/**
 * KaBuyo — Landing page · Glassmorphism 2.0 interactions
 *
 * Loaded only by index.html. Adds:
 *   1. Header condense state on scroll
 *   2. Working mobile navigation
 *   3. Pointer-tracked glass refraction (spotlight)
 *   4. Scroll reveals for the new landing blocks
 *   5. Subtle ambient + hero parallax through GSAP when available
 *
 * Everything is gated on `html.lg-js`, so the page stays fully readable
 * without this file. prefers-reduced-motion disables all of the motion.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Gate hidden states on JS being alive.
  root.classList.add('lg-js');

  /* ------------------------------------------------------------------------
     1. Header condense
     ------------------------------------------------------------------------ */
  function initHeader() {
    var header = document.getElementById('site-header');
    if (!header) return;

    var ticking = false;

    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });

    update();
  }

  /* ------------------------------------------------------------------------
     2. Mobile navigation
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    var toggle = document.getElementById('lg-nav-toggle');
    var nav = document.getElementById('primary-nav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('nav-open', open);
    }

    toggle.addEventListener('click', function () {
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

  /* ------------------------------------------------------------------------
     3. Pointer-tracked glass refraction
     ------------------------------------------------------------------------ */
  function initSpotlight() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cards = document.querySelectorAll(
      '.car-card, .process-card, .lg-hero-card, .lg-sell-panel'
    );

    Array.prototype.forEach.call(cards, function (card) {
      card.classList.add('lg-spotlight');

      var frame = 0;
      card.addEventListener('pointermove', function (event) {
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          var rect = card.getBoundingClientRect();
          var x = ((event.clientX - rect.left) / rect.width) * 100;
          var y = ((event.clientY - rect.top) / rect.height) * 100;
          card.style.setProperty('--lg-mx', x + '%');
          card.style.setProperty('--lg-my', y + '%');
          frame = 0;
        });
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     4. Scroll reveals for the landing blocks
     ------------------------------------------------------------------------ */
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

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    Array.prototype.forEach.call(targets, function (el) {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     5. Parallax — ambient, hero stack, sell mockup
     ------------------------------------------------------------------------ */
  function initParallax() {
    if (reduceMotion) return;
    if (!window.gsap || !window.ScrollTrigger) return;

    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    // Ambient container reacts to the pointer, not the scroll, so it feels
    // like light sitting behind the page rather than a moving background.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var ambient = document.querySelector('.lg-ambient');
      if (ambient) {
        var setX = gsap.quickTo(ambient, 'x', { duration: 1.4, ease: 'power3.out' });
        var setY = gsap.quickTo(ambient, 'y', { duration: 1.4, ease: 'power3.out' });

        window.addEventListener('pointermove', function (event) {
          var nx = event.clientX / window.innerWidth - 0.5;
          var ny = event.clientY / window.innerHeight - 0.5;
          setX(nx * -22);
          setY(ny * -22);
        }, { passive: true });
      }
    }

    var heroStack = document.querySelector('.lg-hero-stack');
    if (heroStack) {
      gsap.to(heroStack, {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });
    }

    var sellPhone = document.querySelector('.sell-cta-phone');
    if (sellPhone) {
      gsap.fromTo(sellPhone,
        { yPercent: 6 },
        {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: '.sell-cta',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    }
  }

  /* ------------------------------------------------------------------------
     Launch
     ------------------------------------------------------------------------ */
  function start() {
    initHeader();
    initMobileNav();
    initSpotlight();
    initReveals();
    initParallax();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();