/**
 * KaBuyo — Landing page · Glassmorphism 2.0 interactions
 *
 * Loaded only by index.html. Adds:
 *   1. Header condense state on scroll
 *   2. Working mobile navigation
 *   3. Pointer-tracked glass refraction (spotlight)
 *   4. Scroll reveals for the new landing blocks
 *   5. Pointer-tracked ambient drift through GSAP when available
 *
 * Scroll-scrubbed parallax is landing-cinematic.js. This file deliberately
 * owns pointer motion only, so a layer never has two files moving it.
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

  /* 1. Pointer parallax — ambient field only (landing-specific) */
  function initParallax() {
    if (reduceMotion) return;
    if (!window.gsap || !window.ScrollTrigger) return;

    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var ambient = document.querySelector('.lg-ambient');
      if (ambient) {
        var setX = gsap.quickTo(ambient, 'x', { duration: 1.4, ease: 'power3.out' });
        var setY = gsap.quickTo(ambient, 'y', { duration: 1.4, ease: 'power3.out' });

        window.addEventListener(
          'pointermove',
          function (event) {
            var nx = event.clientX / window.innerWidth - 0.5;
            var ny = event.clientY / window.innerHeight - 0.5;
            setX(nx * -22);
            setY(ny * -22);
          },
          { passive: true }
        );
      }
    }

    // Scroll-scrubbed motion lives in landing-cinematic.js. Keeping it out of
    // here means there is exactly one authority on where a parallax layer
    // should be at any scroll position — two files tweening the same element
    // is how a layer ends up fighting itself.
  }

  /* 2. Hero video & animation optimization (scroll scrubbing handled in landing-cinematic.js) */
  function initHeroVideo() {
    var video = document.getElementById('hero-bg-video');
    var hero = document.getElementById('hero');
    if (video) {
      try {
        video.pause();
      } catch (_) {
        /* ignore pause errors */
      }
    }

    // Toggle is-offscreen to pause floating card animations when offscreen
    if ('IntersectionObserver' in window && hero) {
      var heroObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              hero.classList.remove('is-offscreen');
            } else {
              hero.classList.add('is-offscreen');
            }
          });
        },
        { rootMargin: '60px 0px 60px 0px', threshold: 0 }
      );

      heroObserver.observe(hero);
    }
  }

  /* 3. Scroll-reactive horizontal counter-drift for the Trusted Marques rail */
  function initBrandDrift() {
    if (reduceMotion) return;
    var section = document.getElementById('brands');
    var driftEl = document.getElementById('brand-drift');
    if (!section || !driftEl) return;

    var active = true;
    var scheduled = false;

    function update() {
      scheduled = false;
      if (!active) return;
      var rect = section.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      var progress = (vh - rect.top) / (vh + rect.height);
      var clamped = Math.max(0, Math.min(1, progress));
      var offset = (clamped - 0.5) * -48;
      driftEl.style.setProperty('--lg-brand-drift', offset.toFixed(1) + 'px');
    }

    function requestUpdate() {
      if (!scheduled && active) {
        scheduled = true;
        requestAnimationFrame(update);
      }
    }

    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            active = entry.isIntersecting;
            if (active) requestUpdate();
          });
        },
        { rootMargin: '120px 0px 120px 0px' }
      );
      obs.observe(section);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    requestUpdate();
  }

  function start() {
    initParallax();
    initHeroVideo();
    initBrandDrift();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
