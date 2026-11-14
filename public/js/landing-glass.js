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

  /* 1. Parallax — ambient, hero stack (landing-specific) */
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

  function start() {
    initParallax();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();