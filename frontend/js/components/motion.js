/**
 * KaBuyo Editorial Motion & Interaction Engine
 *
 * Implements:
 * - Momentum-based smooth scrolling via Lenis
 * - Subtle GPU-composited entrance transitions
 * - Dynamic mutation observer for async vehicle cards
 * - Strict prefers-reduced-motion compliance
 *
 * Free of artificial 3D tilts, neon glows, and ungrounded tech gimmicks.
 */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    document.documentElement.classList.add('reduced-motion');
  }

  // Were we carried here by the cross-document page transition? If so, the
  // page transition already performed the entrance move, so replaying the hero
  // timeline (or hiding above-the-fold content for a scroll reveal) would show
  // the user a second, competing animation — the classic "choppy" handoff.
  let vtArrival = false;
  try {
    vtArrival =
      window.sessionStorage.getItem('kb:in-site-nav') === '1' &&
      document.documentElement.classList.contains('kb-vt');
    window.sessionStorage.removeItem('kb:in-site-nav');
  } catch (err) {
    /* private mode */
  }

  // --- 1. Lenis Smooth Momentum Scrolling ---
  let lenisInstance = null;
  function initLenis() {
    if (prefersReducedMotion || typeof window.Lenis === 'undefined') return;

    // On touch devices (smartphones, tablets) or narrow viewports, bypass
    // synthetic Lenis momentum scrolling to allow buttery-smooth native
    // 60/120Hz compositor scrolling without input lag or gesture hijacking.
    const isTouchDevice =
      window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.innerWidth <= 1024;
    if (isTouchDevice) return;

    // Snappy momentum feel: tuned duration and responsive wheel multiplier
    // so scrolling tracks closely with the user's hand while remaining smooth.
    const smoothDuration = document.body.classList.contains('landing-page') ? 0.45 : 0.55;

    try {
      lenisInstance = new window.Lenis({
        duration: smoothDuration,
        easing: function (t) {
          return Math.min(1, 1.001 - Math.pow(2, -10 * t));
        },
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        smoothTouch: false,
        wheelMultiplier: 1.05,
      });

      if (window.gsap && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        lenisInstance.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add(function (time) {
          lenisInstance.raf(time * 1000);
        });
        // Retain default GSAP lag smoothing to absorb frame hitches gracefully
      } else {
        function raf(time) {
          lenisInstance.raf(time);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      }
    } catch (err) {
      console.warn('Lenis initialization deferred:', err);
    }
  }

  // --- 2. Scroll-bound Reveals & Dynamic Grid Staggering ---
  function initScrollReveals() {
    const targets = document.querySelectorAll(
      '.hero-title, .hero-description, .hero-buttons, .hero-filter-bar, ' +
        '.section-title-wrap, .section-title, .section-desc, ' +
        '.car-card, .process-card, .feature-box, .testimonial-card, ' +
        '.detail-headline, .detail-stage, .detail-action-card, .compare-vehicle-col'
    );

    if (!targets.length) return;

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px 0px -40px 0px', threshold: 0.08 }
    );

    targets.forEach(function (el) {
      // Arrived via a transition: anything already on screen is at its final
      // resting state. Only elements below the fold get the reveal treatment.
      if (vtArrival && el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        return;
      }
      if (!el.classList.contains('reveal-on-scroll')) {
        el.classList.add('reveal-on-scroll');
      }
      observer.observe(el);
    });
  }

  function initStaggerGrids() {
    // Arrived via a page transition: cards render straight into their final
    // state, otherwise the incoming snapshot can catch them mid-fade.
    if (vtArrival) return;

    const grids = document.querySelectorAll('#featured-grid, #inventory-grid, #cd-reviews-list');
    grids.forEach(function (grid) {
      const mutObserver = new MutationObserver(function () {
        const children = grid.children;
        Array.from(children).forEach(function (child, i) {
          if (!child.classList.contains('reveal-on-scroll')) {
            child.classList.add('reveal-on-scroll');
          }
          setTimeout(function () {
            child.classList.add('is-revealed');
          }, 50 * i);
        });
      });
      mutObserver.observe(grid, { childList: true });
    });
  }

  // --- 3. Hero Entrance Choreography ---
  function initHeroEntrance() {
    if (prefersReducedMotion || !window.gsap || vtArrival) return;

    const heroTitle = document.querySelector('.hero-title');
    const heroDesc = document.querySelector('.hero-description');
    const heroButtons = document.querySelector('.hero-buttons');
    const heroFilter = document.querySelector('.hero-filter-bar');

    if (!heroTitle) return;

    const tl = window.gsap.timeline({ delay: 0.1 });

    tl.fromTo(
      heroTitle,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }
    );

    if (heroDesc) {
      tl.fromTo(
        heroDesc,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' },
        '-=0.5'
      );
    }

    if (heroButtons) {
      tl.fromTo(
        heroButtons.children,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power2.out' },
        '-=0.4'
      );
    }

    if (heroFilter) {
      tl.fromTo(
        heroFilter,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' },
        '-=0.3'
      );
    }
  }

  function initTestimonialsCylinder() {
    const stage = document.getElementById('testimonials-cylinder-stage');
    const ring = document.getElementById('testimonials-cylinder-ring');
    if (!stage || !ring || prefersReducedMotion) return;

    const cards = Array.from(ring.querySelectorAll('.testimonial-card'));
    const total = cards.length;
    if (!total) return;

    const step = 360 / total;
    cards.forEach(function (card, i) {
      card.style.transform = `rotateY(${i * step}deg) translateZ(var(--cyl-radius))`;
    });

    const BASE_SPEED = -0.009; // deg per ms (~40s per revolution)
    let angle = 0;
    let speed = BASE_SPEED;
    let inertia = 0;
    let isHovered = false;
    let isDragging = false;
    let startX = 0;
    let lastX = 0;
    let startAngle = 0;
    let lastTime = performance.now();
    let isVisible = true;
    let rafId = 0;

    function updateDepthOpacity() {
      for (let i = 0; i < total; i++) {
        const cardDeg = i * step + angle;
        const rad = (cardDeg * Math.PI) / 180;
        const facing = Math.cos(rad);
        const op = facing <= -0.15 ? 0 : Math.max(0.25, Math.min(1, 0.35 + 0.65 * facing));
        cards[i].style.opacity = op.toFixed(3);
      }
    }

    function frame(now) {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(64, now - lastTime);
      lastTime = now;
      if (!isDragging) {
        const accel = dt * 0.00004;
        speed = isHovered ? Math.min(0, speed + accel) : Math.max(BASE_SPEED, speed - accel);
        angle += dt * speed + inertia;
        inertia *= 0.92;
        if (Math.abs(inertia) < 0.001) inertia = 0;
      }
      ring.style.transform = `translateZ(calc(var(--cyl-radius) * -1)) rotateY(${angle.toFixed(3)}deg)`;
      updateDepthOpacity();
      rafId = window.requestAnimationFrame(frame);
    }

    function startCylinder() {
      if (!rafId && isVisible && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        function (entries) {
          if (entries[0]) {
            isVisible = entries[0].isIntersecting;
            if (isVisible) startCylinder();
          }
        },
        { threshold: 0 }
      );
      obs.observe(stage);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startCylinder();
    });

    stage.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'touch') isHovered = true;
    });
    stage.addEventListener('pointerleave', function () {
      isHovered = false;
    });

    stage.addEventListener('pointerdown', function (e) {
      isDragging = true;
      inertia = 0;
      startX = e.clientX;
      lastX = e.clientX;
      startAngle = angle;
      stage.classList.add('is-dragging');
      stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener('pointermove', function (e) {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const stepDx = e.clientX - lastX;
      lastX = e.clientX;
      inertia = stepDx * 0.18;
      angle = startAngle + dx * 0.24;
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      if (e && e.pointerId !== undefined && stage.hasPointerCapture(e.pointerId)) {
        stage.releasePointerCapture(e.pointerId);
      }
    }

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    startCylinder();
  }

  // --- 4. Launch Engine ---
  function start() {
    initLenis();
    initScrollReveals();
    initStaggerGrids();
    initTestimonialsCylinder();

    const loadingScreen = document.getElementById('loading-screen');
    const mainSite = document.getElementById('main-site');

    if (loadingScreen && mainSite && !mainSite.classList.contains('site-revealed')) {
      const observer = new MutationObserver(function () {
        if (mainSite.classList.contains('site-revealed')) {
          observer.disconnect();
          initHeroEntrance();
        }
      });
      observer.observe(mainSite, { attributes: true, attributeFilter: ['class'] });
    } else {
      initHeroEntrance();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
