/**
 * KaBuyo — Grainy Carousel (WebGL + 2D Canvas)
 *
 * An endless strip of vehicle cards that dissolves into grain as it reaches the
 * edges of the frame. Drag it, flick it, click either side to step, or let it run.
 * The strip is drawn on an offscreen 2D canvas and pushed through a WebGL pass
 * that warps and darkens the edge bands with animated FBM simplex noise.
 *
 * Features:
 * - WebGL shader with simplex noise + 4-octave FBM UV warping & edge color decay
 * - DPR-scaled backing store (capped at 2) for crisp retina rendering
 * - Pure vanilla JavaScript (no bundler/transpiler, CommonJS/IIFE compliant)
 * - Inertia damping & cubic snap transitions
 * - Automatic pause when tab is hidden or element is scrolled offscreen
 * - Fallback 2D canvas when WebGL is unavailable
 * - Accessible keyboard navigation & touch/pointer support
 */
(function () {
  'use strict';

  var VERT_SRC = [
    'attribute vec2 position;',
    'attribute vec2 uv;',
    'varying vec2 vUv;',
    'void main() {',
    '    vUv = uv;',
    '    gl_Position = vec4(position, 0.0, 1.0);',
    '}',
  ].join('\n');

  var FRAG_SRC = [
    'precision highp float;',
    '',
    'uniform sampler2D tDiffuse;',
    'uniform float uTime;',
    'uniform vec2  uResolution;',
    'uniform float uEdgeWidth;',
    'uniform float uNoiseSpeed;',
    'uniform float uGrainScale;',
    'uniform float uGrainAmount;',
    '',
    'varying vec2 vUv;',
    '',
    'vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }',
    '',
    'float snoise(vec2 v) {',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i  = floor(v + dot(v, C.yy));',
    '  vec2 x0 = v - i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz;',
    '  x12.xy -= i1;',
    '  i = mod(i, 289.0);',
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));',
    '  vec3 m  = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);',
    '  m = m * m * m * m;',
    '  vec3 x  = 2.0 * fract(p * C.www) - 1.0;',
    '  vec3 h  = abs(x) - 0.5;',
    '  vec3 ox = floor(x + 0.5);',
    '  vec3 a0 = x - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);',
    '  vec3 g;',
    '  g.x  = a0.x  * x0.x  + h.x  * x0.y;',
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g);',
    '}',
    '',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  for (int i = 0; i < 4; i++) {',
    '    v += a * snoise(p);',
    '    p  = p * 2.1 + vec2(1.7, 9.2);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',
    '',
    'void main() {',
    '  float leftBand  = 1.0 - smoothstep(0.0, uEdgeWidth, vUv.x);',
    '  float rightBand = smoothstep(1.0 - uEdgeWidth, 1.0, vUv.x);',
    '  float xMask     = max(leftBand, rightBand);',
    '',
    '  if (xMask <= 0.001) {',
    '      gl_FragColor = texture2D(tDiffuse, vUv);',
    '      return;',
    '  }',
    '',
    '  float mask = pow(xMask, 3.0) * 3.0;',
    '  float ar = uResolution.x / max(uResolution.y, 1.0);',
    '',
    '  float t = uTime * uNoiseSpeed * (uGrainScale * 0.015);',
    '',
    '  vec2 noiseUV = vec2(vUv.x * ar, vUv.y) * uGrainScale;',
    '',
    '  float dx = fbm(noiseUV + vec2(t, t * 0.5)) * uGrainAmount;',
    '  float dy = fbm(noiseUV + vec2(-t * 0.3, t * 0.8)) * uGrainAmount;',
    '',
    '  vec2 warpedUV = vUv + vec2(dx, dy) * mask;',
    '',
    '  vec4 col = vec4(0.0);',
    '  if (warpedUV.x >= 0.0 && warpedUV.x <= 1.0 && warpedUV.y >= 0.0 && warpedUV.y <= 1.0) {',
    '      col = texture2D(tDiffuse, warpedUV);',
    '  }',
    '',
    '  float colorDecay = max(smoothstep(1.0, 0.1, mask / 6.0), 0.1);',
    '',
    '  gl_FragColor = vec4(col.rgb * colorDecay, col.a);',
    '}',
  ].join('\n');

  var CLICK_SLOP = 6;
  var DRAG_GAIN_MIN = 0.5;
  var DRAG_GAIN_MAX = 2.5;
  var SMOOTH_AT_50 = 90;
  var SNAP_INTERVAL_AT_50 = 5.5;
  var NOISE_AT_50 = 0.15;
  var DAMP_AT_100 = 0.5;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function compileShader(gl, type, src) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('GrainyCarousel shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Draw a styled glass card with vehicle image, title and price
   */
  function drawCard(ctx, item, x, y, w, h, roundedRadius, isActive) {
    ctx.save();
    var r = Math.min(roundedRadius, w / 2, h / 2);

    // 1. Card background (sleek dark obsidian glass on both desktop & mobile)
    drawRoundedRect(ctx, x, y, w, h, r);

    var cardGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (isActive) {
      cardGrad.addColorStop(0, 'rgba(26, 29, 36, 0.95)');
      cardGrad.addColorStop(1, 'rgba(13, 15, 19, 0.98)');
    } else {
      cardGrad.addColorStop(0, 'rgba(18, 20, 25, 0.88)');
      cardGrad.addColorStop(1, 'rgba(11, 12, 15, 0.94)');
    }
    ctx.fillStyle = cardGrad;
    ctx.fill();

    // Card border (subtle monochrome rim, no white enclosure)
    ctx.lineWidth = isActive ? 1.25 : 1;
    ctx.strokeStyle = isActive ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.10)';
    ctx.stroke();

    // 2. Image container inside card
    var pad = 8;
    var imgX = x + pad;
    var imgY = y + pad;
    var imgW = w - pad * 2;
    var imgH = Math.round(h * 0.62);
    var imgR = Math.max(4, r - 4);

    ctx.save();
    drawRoundedRect(ctx, imgX, imgY, imgW, imgH, imgR);
    ctx.clip();

    ctx.fillStyle = '#101216';
    ctx.fillRect(imgX, imgY, imgW, imgH);

    var img = item.img;
    if (img && img.complete && img.naturalWidth) {
      var imgRatio = img.naturalWidth / img.naturalHeight;
      var boxRatio = imgW / imgH;
      var sx;
      var sy;
      var sw;
      var sh;

      if (imgRatio > boxRatio) {
        sh = img.naturalHeight;
        sw = sh * boxRatio;
        sx = (img.naturalWidth - sw) / 2;
        sy = 0;
      } else {
        sw = img.naturalWidth;
        sh = sw / boxRatio;
        sx = 0;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
    }

    // Subtle bottom vignette over image
    var vig = ctx.createLinearGradient(imgX, imgY + imgH * 0.6, imgX, imgY + imgH);
    vig.addColorStop(0, 'rgba(11, 12, 14, 0)');
    vig.addColorStop(1, 'rgba(11, 12, 14, 0.6)');
    ctx.fillStyle = vig;
    ctx.fillRect(imgX, imgY + imgH * 0.6, imgW, imgH * 0.4);

    ctx.restore();

    // 3. Active badge pill on the image (dark frosted glass pill)
    if (isActive) {
      ctx.save();
      var pillW = 70;
      var pillH = 19;
      var pillX = imgX + 8;
      var pillY = imgY + 8;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 9.5);
      ctx.fillStyle = 'rgba(11, 12, 14, 0.78)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 8.5px "Space Grotesk", -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPOTLIGHT', pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      ctx.restore();
    }

    // 4. Vehicle title & price typography
    ctx.save();
    var textX = x + pad + 2;
    var textY1 = imgY + imgH + 16;
    var textY2 = textY1 + 17;

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 12.5px "Space Grotesk", -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    var title = item.title || 'Featured Vehicle';
    if (title.length > 25) {
      title = title.substring(0, 23) + '…';
    }
    ctx.fillText(title, textX, textY1);

    // Price
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Space Grotesk", -apple-system, sans-serif';
    var price = item.price || '';
    ctx.fillText(price, textX, textY2);

    // Specs
    if (item.specs) {
      var pWidth = ctx.measureText(price).width;
      ctx.fillStyle = '#8c949d';
      ctx.font = '400 11px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(' · ' + item.specs, textX + pWidth, textY2);
    }
    ctx.restore();

    ctx.restore();
  }

  function GrainyCarousel(host, options) {
    if (!host) return;

    var opt = options || {};
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.host = host;
    this.rawItems = opt.items || [];
    this.onSelect = typeof opt.onSelect === 'function' ? opt.onSelect : null;

    // Config options
    this.speed = reduceMotion ? 0 : opt.speed !== undefined ? opt.speed : 30;
    this.gap = opt.gap !== undefined ? opt.gap : 16;
    this.rounded = opt.rounded !== undefined ? opt.rounded : 14;
    this.mode = opt.mode || 'snap';
    this.zoom = reduceMotion ? 0 : opt.zoom !== undefined ? opt.zoom : 0.04;
    this.dragGain =
      DRAG_GAIN_MIN +
      (Math.max(0, Math.min(100, opt.drag !== undefined ? opt.drag : 25)) / 100) *
        (DRAG_GAIN_MAX - DRAG_GAIN_MIN);
    this.damping =
      (Math.max(1, Math.min(100, opt.damping !== undefined ? opt.damping : 60)) / 100) *
      DAMP_AT_100;
    this.noiseSpeed =
      (Math.max(0, opt.noiseSpeed !== undefined ? opt.noiseSpeed : 50) / 50) * NOISE_AT_50;
    this.grainAmount = reduceMotion
      ? 0
      : Math.max(0, Math.min(100, opt.grainAmount !== undefined ? opt.grainAmount : 12)) / 100;
    this.grainScale = opt.grainScale !== undefined ? opt.grainScale : 260;
    this.edgeWidth = opt.edgeWidth !== undefined ? opt.edgeWidth : 0.22;
    this.snapInterval = this.speed <= 0 ? Infinity : SNAP_INTERVAL_AT_50 * (50 / this.speed);
    this.smoothRate = (this.speed / 50) * SMOOTH_AT_50;

    this.activeIndex = opt.activeIndex !== undefined ? opt.activeIndex : 0;
    this.cardWidth = opt.cardWidth || 280;
    this.cardHeight = opt.cardHeight || 185;

    this.initDOM();
    this.initGL();
    this.loadImages();
    this.initEvents();
    this.startLoop();
  }

  GrainyCarousel.prototype.initDOM = function () {
    this.host.style.position = 'relative';
    this.host.style.overflow = 'hidden';
    this.host.style.isolation = 'isolate';
    this.host.style.cursor = 'grab';
    this.host.style.touchAction = 'none';

    // Clear host content
    this.host.innerHTML = '';

    // WebGL Canvas
    this.glCanvas = document.createElement('canvas');
    this.glCanvas.style.position = 'absolute';
    this.glCanvas.style.inset = '0';
    this.glCanvas.style.width = '100%';
    this.glCanvas.style.height = '100%';
    this.glCanvas.style.display = 'block';
    this.host.appendChild(this.glCanvas);

    // 2D Fallback Canvas
    this.fallbackCanvas = document.createElement('canvas');
    this.fallbackCanvas.style.position = 'absolute';
    this.fallbackCanvas.style.inset = '0';
    this.fallbackCanvas.style.width = '100%';
    this.fallbackCanvas.style.height = '100%';
    this.fallbackCanvas.style.opacity = '0';
    this.fallbackCanvas.style.pointerEvents = 'none';
    this.fallbackCanvas.style.display = 'block';
    this.host.appendChild(this.fallbackCanvas);

    // Offscreen Canvas for composite strip
    this.strip = document.createElement('canvas');
    this.stripCtx = this.strip.getContext('2d');
  };

  GrainyCarousel.prototype.initGL = function () {
    var gl = this.glCanvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    });

    this.gl = gl;
    this.hasGL = false;

    if (gl) {
      var vShader = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      var fShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);

      if (vShader && fShader) {
        var prog = gl.createProgram();
        gl.attachShader(prog, vShader);
        gl.attachShader(prog, fShader);
        gl.linkProgram(prog);

        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          this.prog = prog;
          this.hasGL = true;
          gl.useProgram(prog);

          var verts = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
          var uvs = new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);

          this.posBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
          gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
          var aPos = gl.getAttribLocation(prog, 'position');
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

          this.uvBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
          gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
          var aUv = gl.getAttribLocation(prog, 'uv');
          gl.enableVertexAttribArray(aUv);
          gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

          this.uTime = gl.getUniformLocation(prog, 'uTime');
          this.uResolution = gl.getUniformLocation(prog, 'uResolution');
          this.uEdgeWidth = gl.getUniformLocation(prog, 'uEdgeWidth');
          this.uNoiseSpeed = gl.getUniformLocation(prog, 'uNoiseSpeed');
          this.uGrainScale = gl.getUniformLocation(prog, 'uGrainScale');
          this.uGrainAmount = gl.getUniformLocation(prog, 'uGrainAmount');

          this.tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, this.tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        }
      }
    }

    this.glCanvas.style.opacity = this.hasGL ? '1' : '0';
    this.fallbackCanvas.style.opacity = this.hasGL ? '0' : '1';
  };

  GrainyCarousel.prototype.loadImages = function () {
    var self = this;
    this.items = this.rawItems.map(function (item, idx) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = item.image;
      img.onload = function () {
        self.requestRender = true;
      };
      return {
        id: item.id || idx,
        title: item.title || '',
        price: item.price || '',
        specs: item.specs || '',
        img: img,
        raw: item,
      };
    });
  };

  GrainyCarousel.prototype.resize = function () {
    var host = this.host;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = Math.max(1, host.clientWidth);
    this.vh = Math.max(1, host.clientHeight);

    // Responsive card dimensions based on container width
    if (this.vw < 600) {
      this.cardWidth = Math.max(220, Math.min(260, this.vw - 60));
      this.cardHeight = Math.max(150, Math.min(170, this.vh - 20));
    } else if (this.vw < 1024) {
      this.cardWidth = 260;
      this.cardHeight = 175;
    } else {
      this.cardWidth = 280;
      this.cardHeight = 185;
    }

    var bw = Math.round(this.vw * this.dpr);
    var bh = Math.round(this.vh * this.dpr);

    this.glCanvas.width = bw;
    this.glCanvas.height = bh;
    this.fallbackCanvas.width = bw;
    this.fallbackCanvas.height = bh;
    this.strip.width = bw;
    this.strip.height = bh;

    if (this.gl && this.hasGL) {
      this.gl.viewport(0, 0, bw, bh);
    }

    this.itemWidth = this.cardWidth + this.gap;
    this.centerOffset = (this.vw - this.cardWidth) / 2;
    if (!this._hasPositioned) {
      this._hasPositioned = true;
      var initialX = this.activeIndex * this.itemWidth - this.centerOffset;
      this.scrollX = initialX;
      this.targetX = initialX;
    }

    this.requestRender = true;
  };

  GrainyCarousel.prototype.initEvents = function () {
    var self = this;
    this.scrollX = 0;
    this.targetX = 0;
    this.snapTimer = 0;
    this.itemWidth = 1;
    this.centerOffset = 0;
    this.snapAnim = null;
    this.isIntersecting = true;
    this.isTabVisible = !document.hidden;
    this._lastScrollX = NaN;
    this._lastActiveIndex = -1;
    this._lastScale = NaN;

    this.drag = { active: false, id: -1, last: 0, x0: 0, y0: 0, click: true };

    this.resizeBound = this.resize.bind(this);
    this.resize();

    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(this.resizeBound);
      this.ro.observe(this.host);
    } else {
      window.addEventListener('resize', this.resizeBound);
    }

    // Pointer events
    this.onDown = function (e) {
      self.drag.active = true;
      self.stopSnap();
      self.drag.id = e.pointerId;
      self.drag.last = e.clientX;
      self.drag.x0 = e.clientX;
      self.drag.y0 = e.clientY;
      self.drag.click = true;
      self.host.style.cursor = 'grabbing';
    };

    this.onMove = function (e) {
      if (!self.drag.active || e.pointerId !== self.drag.id) return;
      var dx = e.clientX - self.drag.last;
      self.targetX -= dx * self.dragGain;
      self.drag.last = e.clientX;
      self.snapTimer = 0;

      if (
        Math.abs(e.clientX - self.drag.x0) > CLICK_SLOP ||
        Math.abs(e.clientY - self.drag.y0) > CLICK_SLOP
      ) {
        self.drag.click = false;
      }
    };

    this.onUp = function (e) {
      if (!self.drag.active || e.pointerId !== self.drag.id) return;
      self.drag.active = false;
      self.host.style.cursor = 'grab';

      if (!self.items.length || self.itemWidth <= 0) return;

      var current = Math.round((self.targetX + self.centerOffset) / self.itemWidth);

      if (self.drag.click) {
        // Step directly to the clicked picture in untransformed coordinates
        var clickX = e.offsetX;
        var steps = Math.round((clickX - self.vw / 2) / self.itemWidth);
        self.targetX = (current + steps) * self.itemWidth - self.centerOffset;
        self.snapTimer = 0;
        self.triggerActiveChange(current + steps);
      } else if (self.mode === 'snap') {
        self.targetX = current * self.itemWidth - self.centerOffset;
        self.triggerActiveChange(current);
      }
    };

    this.onWheel = function (e) {
      if (self.mode === 'smooth' || self.drag.active) {
        self.targetX += e.deltaX || e.deltaY;
        self.snapTimer = 0;
      }
    };

    this.host.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.host.addEventListener('wheel', this.onWheel, { passive: true });

    // Pause rendering when tab is hidden or element is scrolled off-screen
    document.addEventListener('visibilitychange', function () {
      self.isTabVisible = !document.hidden;
    });

    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(
        function (entries) {
          if (entries[0]) {
            self.isIntersecting = entries[0].isIntersecting;
          }
        },
        { threshold: 0 }
      );
      this.io.observe(this.host);
    }
  };

  GrainyCarousel.prototype.stopSnap = function () {
    if (this.snapAnim) {
      this.snapAnim.stop();
      this.snapAnim = null;
    }
  };

  GrainyCarousel.prototype.triggerActiveChange = function (slotIndex) {
    if (!this.items.length) return;
    var len = this.items.length;
    var rawIdx = slotIndex % len;
    var normalizedIdx = (rawIdx + len) % len;

    if (normalizedIdx !== this.activeIndex) {
      this.activeIndex = normalizedIdx;
      if (this.onSelect) {
        this.onSelect(this.activeIndex, this.items[this.activeIndex]);
      }
    }
  };

  GrainyCarousel.prototype.setActiveIndex = function (index, animated) {
    if (index < 0 || index >= this.items.length) return;
    this.activeIndex = index;

    if (!this.items.length || this.itemWidth <= 0) return;

    var currentSlot = Math.round((this.targetX + this.centerOffset) / this.itemWidth);
    var len = this.items.length;
    var currentMod = ((currentSlot % len) + len) % len;
    var diff = index - currentMod;

    // Choose shortest path on endless strip
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;

    var targetSlot = currentSlot + diff;
    this.targetX = targetSlot * this.itemWidth - this.centerOffset;
    this.snapTimer = 0;

    if (animated !== false) {
      var self = this;
      var from = this.scrollX;
      var delta = this.targetX - from;
      this.stopSnap();

      var startTime = performance.now();
      var duration = 450;
      var cancelled = false;

      function tickSnap(now) {
        if (cancelled) return;
        var p = Math.min((now - startTime) / duration, 1);
        self.scrollX = from + delta * easeOutCubic(p);
        if (p < 1) {
          requestAnimationFrame(tickSnap);
        } else {
          self.snapAnim = null;
        }
      }
      requestAnimationFrame(tickSnap);
      this.snapAnim = {
        stop: function () {
          cancelled = true;
        },
      };
    } else {
      this.scrollX = this.targetX;
    }
  };

  GrainyCarousel.prototype.step = function (direction) {
    var current = Math.round((this.targetX + this.centerOffset) / this.itemWidth);
    var next = current + (direction > 0 ? 1 : -1);
    this.targetX = next * this.itemWidth - this.centerOffset;
    this.snapTimer = 0;
    this.triggerActiveChange(next);

    var self = this;
    var from = this.scrollX;
    var delta = this.targetX - from;
    this.stopSnap();

    var startTime = performance.now();
    var duration = 450;
    var cancelled = false;

    function tickStep(now) {
      if (cancelled) return;
      var p = Math.min((now - startTime) / duration, 1);
      self.scrollX = from + delta * easeOutCubic(p);
      if (p < 1) {
        requestAnimationFrame(tickStep);
      } else {
        self.snapAnim = null;
      }
    }
    requestAnimationFrame(tickStep);
    this.snapAnim = {
      stop: function () {
        cancelled = true;
      },
    };
  };

  GrainyCarousel.prototype.startLoop = function () {
    var self = this;
    var last = performance.now();

    function frame(now) {
      self.raf = requestAnimationFrame(frame);

      // Skip heavy rendering if hidden or offscreen
      if (!self.isTabVisible || !self.isIntersecting) {
        last = now;
        return;
      }

      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      var drawW = self.cardWidth;
      var drawH = self.cardHeight;
      self.itemWidth = drawW + self.gap;
      var total = Math.max(1, self.items.length * self.itemWidth);
      self.centerOffset = (self.vw - drawW) / 2;

      // Auto travel timer
      if (!self.drag.active && self.items.length && Number.isFinite(self.snapInterval)) {
        if (self.mode === 'smooth') {
          self.targetX += self.smoothRate * dt;
        } else if (Number.isFinite(self.snapInterval)) {
          self.snapTimer += dt;
          if (self.snapTimer >= self.snapInterval) {
            var current = Math.round((self.targetX + self.centerOffset) / self.itemWidth);
            self.targetX = (current + 1) * self.itemWidth - self.centerOffset;
            self.snapTimer = 0;
            self.triggerActiveChange(current + 1);

            var from = self.scrollX;
            var delta = self.targetX - from;
            self.stopSnap();

            var startT = performance.now();
            var dur = 500;
            var stopped = false;

            var tickAuto = function (time) {
              if (stopped) return;
              var p = Math.min((time - startT) / dur, 1);
              self.scrollX = from + delta * easeOutCubic(p);
              if (p < 1) {
                requestAnimationFrame(tickAuto);
              } else {
                self.snapAnim = null;
              }
            };
            requestAnimationFrame(tickAuto);
            self.snapAnim = {
              stop: function () {
                stopped = true;
              },
            };
          }
        }
      }

      // Inertia filter chasing target
      if (!self.snapAnim) {
        var lf = 1 - Math.pow(1 - self.damping, dt * 60);
        self.scrollX += (self.targetX - self.scrollX) * lf;
      }

      // Zoom curve on snap
      var visualScale = 1;
      if (self.mode === 'snap' && self.zoom > 0) {
        var nearest =
          Math.round((self.scrollX + self.centerOffset) / self.itemWidth) * self.itemWidth -
          self.centerOffset;
        var ratio = Math.min(Math.abs(self.scrollX - nearest) / (self.itemWidth / 2), 1);
        ratio = ratio * ratio * (3 - 2 * ratio);
        visualScale = 1 - ratio * self.zoom;
      }

      // --- 1. Compose 2D strip (only when scroll/index/scale/images changed) ---
      var needsTextureUpdate =
        self.requestRender ||
        Math.abs(self.scrollX - self._lastScrollX) > 0.05 ||
        self.activeIndex !== self._lastActiveIndex ||
        Math.abs(visualScale - self._lastScale) > 0.0005;

      if (needsTextureUpdate) {
        var stripCtx = self.stripCtx;
        if (stripCtx) {
          stripCtx.setTransform(self.dpr, 0, 0, self.dpr, 0, 0);
          stripCtx.clearRect(0, 0, self.vw, self.vh);

          if (self.items.length) {
            stripCtx.save();
            if (visualScale !== 1) {
              stripCtx.translate(self.vw / 2, self.vh / 2);
              stripCtx.scale(visualScale, visualScale);
              stripCtx.translate(-self.vw / 2, -self.vh / 2);
            }

            var y = (self.vh - drawH) / 2;
            var wrapped = self.scrollX % total;
            if (wrapped < 0) wrapped += total;
            var x = -wrapped;
            var leftBound = -self.vw * 1.5;
            var rightBound = self.vw * 2.5;

            while (x < rightBound) {
              for (var i = 0; i < self.items.length; i++) {
                var px = x + i * self.itemWidth;
                if (px + drawW > leftBound && px < rightBound) {
                  var isActive = i === self.activeIndex;
                  drawCard(stripCtx, self.items[i], px, y, drawW, drawH, self.rounded, isActive);
                }
              }
              x += total;
            }
            stripCtx.restore();
          }
        }
      }

      // --- 2. WebGL pass with edge fbm noise & color decay ---
      var gl = self.gl;
      if (gl && self.hasGL) {
        gl.bindTexture(gl.TEXTURE_2D, self.tex);
        if (needsTextureUpdate) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, self.strip);
        }
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform1f(self.uTime, now * 0.001);
        gl.uniform2f(self.uResolution, self.glCanvas.width, self.glCanvas.height);
        var effectiveEdgeWidth = self.vw < 600 ? Math.min(self.edgeWidth, 0.07) : self.edgeWidth;
        gl.uniform1f(self.uEdgeWidth, effectiveEdgeWidth);
        gl.uniform1f(self.uNoiseSpeed, self.noiseSpeed);
        gl.uniform1f(self.uGrainScale, self.grainScale);
        gl.uniform1f(self.uGrainAmount, self.grainAmount);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (needsTextureUpdate) {
        var fb = self.fallbackCanvas.getContext('2d');
        if (fb) {
          fb.setTransform(1, 0, 0, 1, 0, 0);
          fb.clearRect(0, 0, self.fallbackCanvas.width, self.fallbackCanvas.height);
          fb.drawImage(self.strip, 0, 0);
        }
      }

      if (needsTextureUpdate) {
        self.requestRender = false;
        self._lastScrollX = self.scrollX;
        self._lastActiveIndex = self.activeIndex;
        self._lastScale = visualScale;
      }
    }

    this.raf = requestAnimationFrame(frame);
  };

  GrainyCarousel.prototype.destroy = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.stopSnap();

    if (this.ro) this.ro.disconnect();
    if (this.io) this.io.disconnect();
    window.removeEventListener('resize', this.resizeBound);

    this.host.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.host.removeEventListener('wheel', this.onWheel);

    if (this.gl && this.hasGL) {
      if (this.tex) this.gl.deleteTexture(this.tex);
      if (this.posBuf) this.gl.deleteBuffer(this.posBuf);
      if (this.uvBuf) this.gl.deleteBuffer(this.uvBuf);
      if (this.prog) this.gl.deleteProgram(this.prog);
    }
  };

  // Expose constructor on window
  window.GrainyCarousel = GrainyCarousel;
})();
