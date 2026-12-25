(() => {
  const stage = document.getElementById('deviceStage');
  const morph = document.getElementById('morphDevice');
  if (!stage || !morph) return;

  const canvas = morph.querySelector('.mix-canvas');
  const MODES = ['phone', 'desktop', 'laptop'];
  const HOLD_MS = 4500;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- shader: same liquid-wave as the "Your mix" card in the apps ----
  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const FS = `
    precision highp float;
    uniform float u_time;
    uniform vec2 u_res;
    uniform vec3 u_c1;
    uniform vec3 u_c2;
    uniform vec3 u_c3;
    uniform vec3 u_c4;

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      float aspect = u_res.x / max(u_res.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      float dist = length(p);
      p += p * exp(-dist * 3.0) * 0.22;

      float t = u_time;
      for (float i = 1.0; i < 5.0; i++) {
        p.x += 0.35 / i * sin(i * 2.4 * p.y + t + cos(t * 0.5 + i));
        p.y += 0.35 / i * cos(i * 2.4 * p.x + t + sin(t * 0.5 + i));
      }

      float m1 = 0.5 + 0.5 * sin(p.x * 2.2 + t * 0.8);
      float m2 = 0.5 + 0.5 * cos(p.y * 2.2 - t * 0.6);
      float m3 = 0.5 + 0.5 * sin((p.x + p.y) * 1.8 + t);

      vec3 color = mix(u_c1, u_c2, m1);
      color = mix(color, u_c3, m2 * 0.65);
      color = mix(color, u_c4, pow(m3, 3.0) * 0.45);

      float vignette = 1.0 - smoothstep(0.35, 1.25, length(uv - 0.5));
      color *= mix(0.68, 1.02, vignette);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function rgbToHsv(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h, max === 0 ? 0 : d / max, max];
  }

  function hsvToRgb(h, s, v) {
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i % 6) {
      case 0: return [v, t, p];
      case 1: return [q, v, p];
      case 2: return [p, v, t];
      case 3: return [p, q, v];
      case 4: return [t, p, v];
      default: return [v, p, q];
    }
  }

  function computePalette(hex) {
    const clean = (hex || '#EADDFF').replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const [hue, sat0] = rgbToHsv(r, g, b);
    const sat = Math.max(sat0, 0.56);
    return [
      hsvToRgb(hue, Math.min(1, sat * 0.9), 0.14),
      hsvToRgb(hue, Math.min(1, sat * 1.05), 0.54),
      hsvToRgb((hue + 0.04) % 1, Math.min(1, sat * 0.92), 0.72),
      [r, g, b],
    ];
  }

  const ACCENT_HEX = {
    lavender: '#EADDFF',
    emerald: '#86efac',
    ocean: '#93c5fd',
    sunset: '#fdba74',
    rose: '#fda4af',
  };
  const initAccent = document.documentElement.getAttribute('data-accent') || 'lavender';
  const initHex = ACCENT_HEX[initAccent] || '#EADDFF';
  morph.style.setProperty('--app-accent', initHex);
  let PALETTE = computePalette(initHex);

  function makeRenderer(el) {
    const gl = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      time: gl.getUniformLocation(program, 'u_time'),
      res: gl.getUniformLocation(program, 'u_res'),
      c1: gl.getUniformLocation(program, 'u_c1'),
      c2: gl.getUniformLocation(program, 'u_c2'),
      c3: gl.getUniformLocation(program, 'u_c3'),
      c4: gl.getUniformLocation(program, 'u_c4'),
    };
    const applyPalette = () => {
      gl.useProgram(program);
      gl.uniform3fv(u.c1, PALETTE[0]);
      gl.uniform3fv(u.c2, PALETTE[1]);
      gl.uniform3fv(u.c3, PALETTE[2]);
      gl.uniform3fv(u.c4, PALETTE[3]);
    };
    // Allocate a stable backing buffer once (avoid reallocating WebGL texture every frame mid-morph).
    const setCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(320, Math.round(640 * dpr));
      const h = Math.max(180, Math.round(320 * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        gl.viewport(0, 0, w, h);
      }
      return { w, h };
    };
    const dims = setCanvasSize();
    applyPalette();

    return {
      setPalette: applyPalette,
      draw(timeSec) {
        gl.uniform1f(u.time, timeSec);
        gl.uniform2f(u.res, dims.w, dims.h);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      },
    };
  }

  let renderer = canvas ? makeRenderer(canvas) : null;
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      stop();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      renderer = makeRenderer(canvas);
      if (reduceMotion) renderer?.draw(0);
      else start();
    });
  }

  window.addEventListener('bm:accentchange', (e) => {
    const hex = e.detail?.hex || ACCENT_HEX[e.detail?.name] || '#EADDFF';
    PALETTE = computePalette(hex);
    morph.style.setProperty('--app-accent', hex);
    renderer?.setPalette();
    if (reduceMotion) renderer?.draw(0);
  });

  // ---- smooth morph loop: phone -> desktop -> laptop -> phone ----
  let modeIdx = 1; // start on desktop
  morph.dataset.mode = MODES[modeIdx];

  let timerId = null;
  let rafId = null;
  let running = false;
  let inViewport = true;
  let lastFrameAt = 0;
  const t0 = performance.now();

  function tick(now) {
    if (!running) return;
    if (renderer) {
      renderer.draw(((now - t0) / 1000) * 0.45);
    }
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (running || document.hidden || !inViewport) return;
    running = true;
    rafId = requestAnimationFrame(tick);
    if (!reduceMotion && !timerId) {
      timerId = setInterval(() => {
        modeIdx = (modeIdx + 1) % MODES.length;
        morph.dataset.mode = MODES[modeIdx];
      }, HOLD_MS);
    }
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((e) => e.isIntersecting);
        if (!inViewport) stop();
        else if (!reduceMotion && !document.hidden) start();
      },
      { threshold: 0.05 },
    );
    io.observe(stage);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!reduceMotion && inViewport) start();
  });

  if (reduceMotion) {
    renderer?.draw(0);
  } else {
    start();
  }
})();
