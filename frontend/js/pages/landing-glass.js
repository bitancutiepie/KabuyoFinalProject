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

        window.addEventListener('pointermove', function (event) {
          var nx = event.clientX / window.innerWidth - 0.5;
          var ny = event.clientY / window.innerHeight - 0.5;
          setX(nx * -22);
          setY(ny * -22);
        }, { passive: true });
      }
    }

    // Scroll-scrubbed motion lives in landing-cinematic.js. Keeping it out of
    // here means there is exactly one authority on where a parallax layer
    // should be at any scroll position — two files tweening the same element
    // is how a layer ends up fighting itself.
  }

  /* 2. Hero video optimization (power & tab visibility management) */
  function initHeroVideo() {
    var video = document.getElementById('hero-bg-video');
    if (!video) return;

    if (reduceMotion) {
      try { video.pause(); } catch (e) {}
      return;
    }

    // Pause when tab is backgrounded to save GPU cycles and battery
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        try { video.pause(); } catch (e) {}
      } else {
        try {
          var playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.catch(function () {});
          }
        } catch (e) {}
      }
    });

    // Ensure initial playback starts cleanly
    try {
      var p = video.play();
      if (p !== undefined) {
        p.catch(function () {});
      }
    } catch (e) {}
  }

  function start() {
    initParallax();
    initHeroVideo();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();