/**
 * KaBuyo — Landing page · Cinematic scroll layer
 *
 * Loaded only by index.html, after landing-glass.js. Turns the hero plate
 * into a multi-plane showcase and ties the rest of the page's depth to scroll
 * progress. It owns *scroll* motion only; pointer-tracked refraction and the
 * header/nav behaviour still belong to glass-interactions.js, and the
 * one-shot entrance choreography still belongs to motion.js.
 *
 * Design rules this file obeys:
 *   - Lenis is already normalised into the GSAP ticker by motion.js, so
 *     ScrollTrigger scrubbing is frame-accurate without a second rAF loop.
 *   - One style write per frame per scene. Layers never get their own trigger,
 *     so they cannot disagree about where they are.
 *   - `translate` / `scale` only on elements whose `transform` is already
 *     spoken for by a CSS animation or transition (see landing-cinematic.css).
 *   - prefers-reduced-motion returns before anything is registered.
 *   - View-transition arrivals are left alone: this layer has no entrance
 *     animation, only scrub, so it cannot double up with the page transition.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  /** Publish a number on an element as a custom property. Single write. */
  function publish(el, prop, value) {
    if (el) el.style.setProperty(prop, value);
  }

  function init() {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;

    // The CSS renders correctly without these — the page just stays static.
    if (!gsap || !ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    var hero = document.getElementById('hero');
    var atmosphere = document.querySelector('.cine-atmosphere');
    var bgCenter = document.querySelector('.page-bg-center');
    var sellPanel = document.querySelector('.lg-sell-panel');
    var sellPhone = document.querySelector('.sell-cta-phone');
    var sellSection = document.querySelector('.sell-cta');

    /* ------------------------------------------------------------------
       1. Section hairlines — drawn once on entry, not scrubbed.

       Per-frame writes are precious; a 1.2s transform transition triggered
       by an IntersectionObserver looks identical and costs one observer
       callback instead of a scroll read.
       ------------------------------------------------------------------ */
    var sections = document.querySelectorAll('.lg-section');

    function drawAll() {
      Array.prototype.forEach.call(sections, function (section) {
        section.classList.add('is-drawn');
      });
    }

    if (sections.length && 'IntersectionObserver' in window) {
      var lineObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-drawn');
          lineObserver.unobserve(entry.target);
        });
      }, { rootMargin: '-12% 0px -12% 0px' });

      Array.prototype.forEach.call(sections, function (section) {
        lineObserver.observe(section);
      });
    } else {
      drawAll();
    }

    /* ------------------------------------------------------------------
       2. Scene progress
       ------------------------------------------------------------------ */
    var mm = gsap.matchMedia();

    mm.add({
      isDesktop: '(min-width: 1025px)',
      isTablet: '(min-width: 768px) and (max-width: 1024px)',
      isMobile: '(max-width: 767px)'
    }, function (context) {
      var conditions = context.conditions;

      // Parallax intensity by screen size. This single multiplier scales every
      // hero layer at once, so the desktop ratio between the layers (the thing
      // that actually reads as depth) survives on a phone at reduced travel.
      // A phone gets 30% — still layered, never enough to hurt scrolling.
      var intensity = conditions.isDesktop ? 1 : conditions.isTablet ? 0.6 : 0.3;

      /* Hero scene ---------------------------------------------------- */
      if (hero) {
        ScrollTrigger.create({
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            publish(hero, '--cine-p', (self.progress * intensity).toFixed(4));
          },
          onRefresh: function (self) {
            publish(hero, '--cine-p', (self.progress * intensity).toFixed(4));
          }
        });
      }

      /* Key light. A scrubbed timeline rather than a linear mapping, because
         the light should pass *through* the middle of the exit and be gone by
         the time the hero leaves — not brightest exactly as it disappears. */
      if (atmosphere && hero) {
        gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        })
          .to(atmosphere, {
            opacity: 0.08 + 0.34 * intensity,
            ease: 'none',
            duration: 0.42
          })
          .to(atmosphere, { opacity: 0.02, ease: 'none', duration: 0.58 });
      }

      /* Page plate ---------------------------------------------------- */
      if (bgCenter) {
        ScrollTrigger.create({
          trigger: bgCenter,
          start: 'top bottom',
          end: 'bottom bottom',
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            publish(bgCenter, '--cine-bg', (-58 * self.progress * intensity).toFixed(1) + 'px');
          }
        });
      }

      /* Sell panel ---------------------------------------------------- */
      if (sellPanel) {
        ScrollTrigger.create({
          trigger: sellPanel,
          start: 'top bottom',
          end: 'center center',
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            publish(sellPanel, '--sp', self.progress.toFixed(4));
          }
        });
      }

      if (sellPhone && sellSection) {
        gsap.fromTo(sellPhone,
          { yPercent: 5 },
          {
            yPercent: -5,
            ease: 'none',
            scrollTrigger: {
              trigger: sellSection,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      }
    });

    /* Fonts and the hero video can both resolve after first paint and move
       trigger points. One refresh after load keeps the scene boundaries
       honest without polling. */
    window.addEventListener('load', function () {
      ScrollTrigger.refresh();
    }, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
