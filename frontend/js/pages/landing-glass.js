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

  /* 2. Hero video & animation optimization (power, tab visibility & scroll viewport management) */
  function initHeroVideo() {
    var video = document.getElementById('hero-bg-video');
    var hero = document.getElementById('hero');
    if (!video) return;

    if (reduceMotion) {
      try {
        video.pause();
      } catch (_) {
        // Video pause may fail if playback wasn't initialized
      }
      return;
    }

    var isTabVisible = !document.hidden;
    var isHeroVisible = true;

    function syncPlayback() {
      if (isTabVisible && isHeroVisible) {
        try {
          var p = video.play();
          if (p !== undefined)
            p.catch(function () {
              // Ignore browser autoplay rejections
            });
        } catch (_) {
          // Ignore play attempt rejections
        }
      } else {
        try {
          video.pause();
        } catch (_) {
          // Ignore pause attempt failures
        }
      }
    }

    // Pause when tab is backgrounded to save GPU cycles and battery
    document.addEventListener('visibilitychange', function () {
      isTabVisible = !document.hidden;
      syncPlayback();
    });

    // Pause when hero is scrolled out of view, and pause card animations
    if ('IntersectionObserver' in window && hero) {
      var heroObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            isHeroVisible = entry.isIntersecting;
            if (entry.isIntersecting) {
              hero.classList.remove('is-offscreen');
            } else {
              hero.classList.add('is-offscreen');
            }
            syncPlayback();
          });
        },
        { rootMargin: '60px 0px 60px 0px', threshold: 0 }
      );

      heroObserver.observe(hero);
    }

    // Initial playback start
    syncPlayback();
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
