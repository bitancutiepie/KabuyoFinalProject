/**
 * KaBuyo — Landing page · Cinematic scroll layer
 *
 * Loaded only by index.html, after landing-glass.js. Drives the cinematic
 * scroll-scrubbed sports car background, pinning the hero stage and synchronizing
 * video playback frames directly with scroll depth.
 *
 * Design rules this file obeys:
 *   - Lenis is already normalised into the GSAP ticker by motion.js.
 *   - Scroll scrubbing is frame-accurate, checking video.seeking to eliminate buffering stalls.
 *   - Single unified ScrollTrigger pins the hero scene and drives layers in lockstep.
 *   - prefers-reduced-motion returns early without pinning or scrubbing.
 *   - Zero layout shifts, clean GPU-composited translate/opacity.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  /** Publish a number or string on an element as a custom property. Single write. */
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
    var video = document.getElementById('hero-bg-video');
    var atmosphere = document.querySelector('.cine-atmosphere');
    var heroContent = document.querySelector('.landing-page .hero-content');
    var filterBar = document.querySelector('.landing-page .hero-filter-bar');
    var sellPhone = document.querySelector('.sell-cta-phone');
    var sellSection = document.querySelector('.sell-cta');

    /* ------------------------------------------------------------------
       1. Video setup & metadata handling
       ------------------------------------------------------------------ */
    var targetTime = 0;
    var videoDuration = 10.03; // Fallback duration until metadata resolves
    var isVideoReady = false;

    function onVideoMeta() {
      if (video && video.duration && !isNaN(video.duration) && video.duration > 0) {
        videoDuration = video.duration;
        isVideoReady = true;
      }
    }

    if (video) {
      video.pause();
      video.muted = true;
      if (video.readyState >= 1) {
        onVideoMeta();
      } else {
        video.addEventListener('loadedmetadata', onVideoMeta, { once: true });
        video.addEventListener('loadeddata', onVideoMeta, { once: true });
        video.addEventListener('canplay', onVideoMeta, { once: true });
      }
    }

    /* ------------------------------------------------------------------
       2. Section hairlines — drawn once on entry, not scrubbed.
       ------------------------------------------------------------------ */
    var sections = document.querySelectorAll('.lg-section');

    function drawAll() {
      Array.prototype.forEach.call(sections, function (section) {
        section.classList.add('is-drawn');
      });
    }

    if (sections.length && 'IntersectionObserver' in window) {
      var lineObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-drawn');
            lineObserver.unobserve(entry.target);
          });
        },
        { rootMargin: '-12% 0px -12% 0px' }
      );

      Array.prototype.forEach.call(sections, function (section) {
        lineObserver.observe(section);
      });
    } else {
      drawAll();
    }

    /* ------------------------------------------------------------------
       3. Scene pinning & scroll-driven scrubbing
       ------------------------------------------------------------------ */
    var mm = gsap.matchMedia();

    mm.add(
      {
        isDesktop: '(min-width: 1025px)',
        isTablet: '(min-width: 768px) and (max-width: 1024px)',
        isMobile: '(max-width: 767px)',
      },
      function (context) {
        var conditions = context.conditions;
        var scrollDistance = conditions.isMobile ? '+=120%' : conditions.isTablet ? '+=150%' : '+=180%';

        if (hero) {
          ScrollTrigger.create({
            trigger: hero,
            start: 'top top',
            end: scrollDistance,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: function (self) {
              var p = self.progress;

              // 1. Publish normalized progress for CSS translations & fades
              publish(hero, '--cine-p', p.toFixed(4));

              // 2. Map scroll progress to video time (clamped safely inside duration)
              if (videoDuration > 0) {
                targetTime = Math.max(0, Math.min(videoDuration - 0.04, p * videoDuration));
              }

              // 3. Dock opacity curve: visible at start, fades out during deep video reveal,
              // and smoothly returns as car finishes camera turn.
              var dockOpacity = 1;
              var dockY = 0;
              if (p <= 0.22) {
                dockOpacity = Math.max(0, 1 - p / 0.18);
                dockY = (1 - dockOpacity) * 20;
              } else if (p < 0.75) {
                dockOpacity = 0;
                dockY = 20;
              } else {
                dockOpacity = Math.min(1, (p - 0.75) / 0.22);
                dockY = (1 - dockOpacity) * 20;
              }
              publish(hero, '--cine-dock-opacity', dockOpacity.toFixed(3));
              publish(hero, '--cine-dock-y', dockY.toFixed(1) + 'px');

              // 4. Toggle pointer events so faded elements don't block user clicks
              if (heroContent) {
                heroContent.style.pointerEvents = p > 0.3 ? 'none' : 'auto';
              }
              if (filterBar) {
                filterBar.style.pointerEvents = dockOpacity > 0.1 ? 'auto' : 'none';
              }

              // 5. Showroom key light bloom mid-scene
              if (atmosphere) {
                var atmoOpacity = 0;
                if (p < 0.5) {
                  atmoOpacity = (p / 0.5) * 0.36;
                } else {
                  atmoOpacity = Math.max(0, (1 - (p - 0.5) / 0.5) * 0.36);
                }
                atmosphere.style.opacity = atmoOpacity.toFixed(3);
              }
            },
          });
        }

        /* Sell phone asset — lightweight single-element GPU transform --- */
        if (sellPhone && sellSection) {
          gsap.fromTo(
            sellPhone,
            { yPercent: 4 },
            {
              yPercent: -4,
              ease: 'none',
              scrollTrigger: {
                trigger: sellSection,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }
      }
    );

    /* ------------------------------------------------------------------
       4. Frame-accurate video scrub loop (GSAP Ticker)
       Uses !video.seeking gating and deceleration lerp to prevent buffer stalls.
       ------------------------------------------------------------------ */
    var lastSeekTime = -1;
    gsap.ticker.add(function () {
      if (!video) return;
      if (video.readyState < 2 && !isVideoReady) return;
      if (video.seeking) return;

      var diff = targetTime - video.currentTime;
      if (Math.abs(diff) > 0.025) {
        // Small scrub delta: snap directly for instantaneous response
        // Larger delta: lerp with 0.38 factor for fluid cinematic momentum
        var step = Math.abs(diff) < 0.1 ? diff : diff * 0.38;
        var nextTime = Math.max(0, Math.min(videoDuration - 0.04, video.currentTime + step));
        if (Math.abs(nextTime - lastSeekTime) > 0.015) {
          video.currentTime = nextTime;
          lastSeekTime = nextTime;
        }
      }
    });

    /* One refresh after load keeps boundaries honest without polling. */
    window.addEventListener(
      'load',
      function () {
        ScrollTrigger.refresh();
      },
      { once: true }
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
