/**
 * KaBuyo — Pixel Background (Originkit Inspired)
 *
 * An interactive monochrome pixel grid rendered on a 2D canvas in the ambient field.
 * Micro-pixels shimmer and breathe across the dark canvas, and organically expand
 * in waves as the pointer moves across the screen.
 *
 * Adheres to KaBuyo's Glassmorphism 2.0 principles:
 * - Strictly monochrome silver & luminous white palette
 * - Sub-pixel DPR scaling for crisp rendering on retina screens
 * - Seamless refraction through frosted glass surfaces
 * - Zero impact on layout/clicks (`pointer-events: none`)
 * - Pauses rendering when tab is hidden or element is not visible
 * - Fully respects prefers-reduced-motion
 */
(function () {
  'use strict';

  var DEFAULT_COLORS = [
    'rgba(255, 255, 255, 0.08)',
    'rgba(255, 255, 255, 0.18)',
    'rgba(255, 255, 255, 0.32)',
    'rgba(210, 220, 235, 0.16)',
  ];

  function Pixel(x, y, color, speed, maxPx, basePhase) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.speed = (0.3 + Math.random() * 0.7) * speed;
    this.minSize = 0.5;
    this.maxSize = maxPx;
    this.size = 0.5 + Math.random() * (maxPx * 0.4);
    this.phase = basePhase + Math.random() * Math.PI * 2;
    this.isReverse = Math.random() > 0.5;
    this.hoverInfluence = 0;
  }

  Pixel.prototype.update = function (dt, pointerX, pointerY, hasPointer, radius) {
    // 1. Hover/proximity influence
    if (hasPointer) {
      var dx = this.x - pointerX;
      var dy = this.y - pointerY;
      var dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < radius) {
        var proximity = 1 - dist / radius;
        this.hoverInfluence = Math.min(1, this.hoverInfluence + dt * 6 * proximity);
      } else {
        this.hoverInfluence = Math.max(0, this.hoverInfluence - dt * 2.5);
      }
    } else {
      this.hoverInfluence = Math.max(0, this.hoverInfluence - dt * 2.5);
    }

    // 2. Ambient shimmer oscillation
    this.phase += this.speed * dt * 3.5;
    var ambientPulse = (Math.sin(this.phase) + 1) * 0.5; // 0 to 1

    var targetSize =
      (this.minSize + ambientPulse * (this.maxSize * 0.45)) * (1 - this.hoverInfluence) +
      this.maxSize * (0.8 + ambientPulse * 0.35) * this.hoverInfluence;

    // Smooth lerp
    this.size += (targetSize - this.size) * Math.min(1, dt * 10);
  };

  Pixel.prototype.draw = function (ctx) {
    if (this.size <= 0.2) return;
    var half = this.size * 0.5;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - half, this.y - half, this.size, this.size);
  };

  function PixelBackground(canvas, options) {
    if (!canvas) return;

    var opt = options || {};
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduceMotion = reduceMotion;
    this.colors = opt.colors || DEFAULT_COLORS;
    this.speed = opt.speed !== undefined ? opt.speed : 1.2;

    this.pixels = [];
    this.width = 1;
    this.height = 1;
    this.dpr = 1;

    this.pointerX = -9999;
    this.pointerY = -9999;
    this.hasPointer = false;
    this.pointerRadius = 180;
    this.pointerTimeout = null;

    this.isTabVisible = !document.hidden;
    this.isIntersecting = true;
    this.raf = null;

    this.init();
  }

  PixelBackground.prototype.init = function () {
    var self = this;

    this.resize();

    this.resizeBound = this.resize.bind(this);
    window.addEventListener('resize', this.resizeBound);

    // Observe stage visibility to pause rendering when not scrolled into page-bg-center
    var stage =
      this.canvas.closest('.page-bg-pixel-stage') ||
      this.canvas.closest('.page-bg-center') ||
      this.canvas;
    if ('IntersectionObserver' in window && stage) {
      this.io = new IntersectionObserver(
        function (entries) {
          if (entries[0]) {
            self.isIntersecting = entries[0].isIntersecting;
          }
        },
        { threshold: 0 }
      );
      this.io.observe(stage);
    }

    // Pointer tracking
    if (!this.reduceMotion && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener(
        'pointermove',
        function (e) {
          self.pointerX = e.clientX;
          self.pointerY = e.clientY;
          self.hasPointer = true;

          clearTimeout(self.pointerTimeout);
          self.pointerTimeout = setTimeout(function () {
            self.hasPointer = false;
          }, 2200);
        },
        { passive: true }
      );

      window.addEventListener('pointerleave', function () {
        self.hasPointer = false;
      });
    }

    // Visibility management
    document.addEventListener('visibilitychange', function () {
      self.isTabVisible = !document.hidden;
    });

    if (this.reduceMotion) {
      this.drawStatic();
    } else {
      this.startLoop();
    }
  };

  PixelBackground.prototype.resize = function () {
    var canvas = this.canvas;
    this.width = Math.max(1, Math.round(window.innerWidth));
    this.height = Math.max(1, Math.round(window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);

    // Responsive step & particle size:
    // Mobile: 18px gap, 2px max size (keeps particle count around 800)
    // Desktop: 14px gap, 2.4px max size (keeps particle count around 2,000)
    var isMobile = this.width < 768;
    var gap = isMobile ? 18 : 14;
    var maxPx = isMobile ? 2.0 : 2.4;

    var pxs = [];
    var colorLen = this.colors.length;
    var idx = 0;

    for (var x = Math.round(gap * 0.5); x < this.width; x += gap) {
      for (var y = Math.round(gap * 0.5); y < this.height; y += gap) {
        var color = this.colors[idx % colorLen];
        idx++;

        // Base phase staggered across diagonal for wave propagation
        var basePhase = x * 0.008 + y * 0.008;
        pxs.push(new Pixel(x, y, color, this.speed, maxPx, basePhase));
      }
    }

    this.pixels = pxs;
  };

  PixelBackground.prototype.drawStatic = function () {
    if (!this.ctx) return;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (var i = 0; i < this.pixels.length; i++) {
      var p = this.pixels[i];
      p.size = 1.2;
      p.draw(this.ctx);
    }
  };

  PixelBackground.prototype.startLoop = function () {
    var self = this;
    var last = performance.now();

    function tick(now) {
      self.raf = requestAnimationFrame(tick);

      if (!self.isTabVisible || !self.isIntersecting) {
        last = now;
        return;
      }

      var dt = Math.min((now - last) / 1000, 0.08);
      last = now;

      var ctx = self.ctx;
      if (!ctx) return;

      ctx.setTransform(self.dpr, 0, 0, self.dpr, 0, 0);
      ctx.clearRect(0, 0, self.width, self.height);

      var pX = self.pointerX;
      var pY = self.pointerY;
      var hasP = self.hasPointer;
      var rad = self.pointerRadius;
      var pxs = self.pixels;

      for (var i = 0; i < pxs.length; i++) {
        var pixel = pxs[i];
        pixel.update(dt, pX, pY, hasP, rad);
        pixel.draw(ctx);
      }
    }

    this.raf = requestAnimationFrame(tick);
  };

  PixelBackground.prototype.destroy = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.io) this.io.disconnect();
    window.removeEventListener('resize', this.resizeBound);
    clearTimeout(this.pointerTimeout);
  };

  // Expose on window & auto-init if #pixel-canvas is in DOM
  window.PixelBackground = PixelBackground;

  function autoInit() {
    var canvas = document.getElementById('pixel-canvas');
    if (canvas && !window.__pixelBgInstance) {
      window.__pixelBgInstance = new PixelBackground(canvas);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})();
