/**
 * Lightweight WebGL monochrome showroom backdrop.
 * Renders smooth liquid-silver architectural light ribbons driven by scroll
 * and pointer/touch position, falling back silently to the CSS backdrop if
 * WebGL is unavailable or reduced motion is preferred.
 */
(function initWebglBackdrop() {
  'use strict';

  var canvas = document.getElementById('lg-webgl-bg');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'lg-webgl-bg';
    canvas.className = 'lg-webgl-bg';
    canvas.setAttribute('aria-hidden', 'true');
    var host = document.getElementById('main-site') || document.body;
    if (!host) return;
    host.insertBefore(canvas, host.firstChild);
  }

  const gl =
    canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    }) || canvas.getContext('experimental-webgl');

  if (!gl) return;

  const VERT_SRC = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  // Pure monochrome obsidian-to-silver folded silk waves (fast on mobile GPUs).
  const FRAG_SRC = `
    precision mediump float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_scroll;
    uniform vec2 u_pointer;

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      float aspect = u_res.x / max(u_res.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      // Gentle diagonal flow driven by time and scroll depth
      float t = u_time * 0.18;
      float s = u_scroll * 0.0012;

      // Two-layer domain warp for fluid architectural ribbons
      vec2 q = p;
      q.x += 0.24 * sin(p.y * 2.4 + t + s);
      q.y += 0.22 * cos(p.x * 2.1 - t * 0.8 + s * 0.7);

      float ribbonA = sin(q.x * 2.6 + q.y * 3.1 - s * 1.1 + t * 0.6);
      float ribbonB = cos(q.x * 4.2 - q.y * 2.3 + s * 0.8 - t * 0.5);

      // Sharp specular ridge + broad studio wash
      float ridgeA = pow(1.0 - clamp(abs(ribbonA), 0.0, 1.0), 3.4);
      float ridgeB = pow(1.0 - clamp(abs(ribbonB), 0.0, 1.0), 4.6);
      float wash = smoothstep(-0.6, 0.9, ribbonA * 0.5 + ribbonB * 0.35);

      // Soft cursor / touch key-light
      vec2 ptr = (u_pointer - 0.5) * vec2(aspect, 1.0);
      float dist = length(p - ptr);
      float keyLight = exp(-dist * dist * 2.4) * 0.14;

      // Keep top-left calm for hero typography, lift mid-right & lower ribbons
      float vignette = smoothstep(1.35, 0.2, length(p * vec2(0.85, 1.0)));
      float lum = 0.045
        + wash * 0.095
        + ridgeA * 0.21
        + ridgeB * 0.13
        + keyLight * (0.45 + ridgeA * 0.9);

      lum *= mix(0.65, 1.0, vignette);
      lum = clamp(lum, 0.043, 0.34);

      // Slight cool-obsidian tint match (#0b0c0e)
      vec3 col = vec3(lum * 0.96, lum * 0.98, lum * 1.02);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vert = compileShader(gl.VERTEX_SHADER, VERT_SRC);
  const frag = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vert || !frag) return;

  const program = gl.createProgram();
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);

  const posLoc = gl.getAttribLocation(program, 'a_pos');
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uScroll = gl.getUniformLocation(program, 'u_scroll');
  const uPointer = gl.getUniformLocation(program, 'u_pointer');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let targetScroll = window.scrollY || 0;
  let currentScroll = targetScroll;
  let targetX = 0.65;
  let targetY = 0.45;
  let currentX = targetX;
  let currentY = targetY;
  let rafId = 0;
  let startTime = performance.now();
  let pausedAt = 0;
  let lastDraw = 0;

  function resize() {
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    const maxDpr = width <= 768 ? 0.65 : 0.75;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const nextW = Math.max(1, Math.floor(width * dpr));
    const nextH = Math.max(1, Math.floor(height * dpr));
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
      gl.viewport(0, 0, nextW, nextH);
    }
  }

  function drawFrame(now) {
    const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
    currentScroll += (targetScroll - currentScroll) * 0.1;
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uScroll, currentScroll);
    gl.uniform2f(uPointer, currentX, currentY);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function tick(now) {
    if (now - lastDraw >= 33) {
      lastDraw = now;
      drawFrame(now);
    }
    if (!reducedMotion && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function start() {
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'scroll',
    function () {
      targetScroll = window.scrollY || 0;
      if (reducedMotion) drawFrame(performance.now());
    },
    { passive: true }
  );

  window.addEventListener(
    'mousemove',
    function (e) {
      targetX = e.clientX / Math.max(window.innerWidth, 1);
      targetY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    function (e) {
      if (e.touches && e.touches.length > 0) {
        targetX = e.touches[0].clientX / Math.max(window.innerWidth, 1);
        targetY = 1.0 - e.touches[0].clientY / Math.max(window.innerHeight, 1);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', function () {
    resize();
    if (reducedMotion) drawFrame(performance.now());
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAt = performance.now();
      }
    } else if (!reducedMotion) {
      if (pausedAt) {
        startTime += performance.now() - pausedAt;
        pausedAt = 0;
      }
      start();
    }
  });

  resize();
  drawFrame(performance.now());
  canvas.classList.add('is-ready');
  if (!reducedMotion) {
    start();
  }
})();
