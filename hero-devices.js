(() => {
  const stage = document.getElementById('deviceStage');
  if (!stage) return;

  const devices = Array.from(stage.querySelectorAll('.device'));
  if (!devices.length) return;

  const HOLD_MS = 2800;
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

  // Palette derived from the default accent #EADDFF, same maths as the apps.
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

  let PALETTE = computePalette('#EADDFF');
  const ACCENT_HEX = {
    lavender: '#EADDFF',
    emerald: '#86efac',
    ocean: '#93c5fd',
    sunset: '#fdba74',
    rose: '#fda4af',
  };
  const initAccent = document.documentElement.getAttribute('data-accent') || 'lavender';
  PALETTE = computePalette(ACCENT_HEX[initAccent] || '#EADDFF');

  function makeRenderer(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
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
    applyPalette();

    return {
      setPalette: applyPalette,
      draw(timeSec) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.uniform1f(u.time, timeSec);
        gl.uniform2f(u.res, w, h);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      },
    };
  }

  devices.forEach((device) => {
    const canvas = device.querySelector('.mix-canvas');
    device._renderer = canvas ? makeRenderer(canvas) : null;
  });

  window.addEventListener('bm:accentchange', (e) => {
    const hex = e.detail?.hex || ACCENT_HEX[e.detail?.name] || '#EADDFF';
    PALETTE = computePalette(hex);
    devices.forEach((d) => {
      d.style.setProperty('--app-accent', hex);
      d._renderer?.setPalette();
    });
  });

  // ---- continuous seamless conveyor stream (never two identical devices in a row) ----
  // Track position is in units of stage width: 0 = centered, +1 = off right, -1 = off left.
  const SPEED = 0.56; // stage widths per second (brisk continuous stream)
  const SPACING = 0.96; // gap between consecutive devices (next enters as prev exits)

  // Shuffle order once; on wrap we swap randomly without matching the previous device
  const lane = devices.map((el, i) => ({
    el,
    pos: (i - 0.1) * SPACING,
  }));

  let rafId = null;
  let running = false;
  let lastNow = 0;
  const t0 = performance.now();

  function applyPositions() {
    for (let i = 0; i < lane.length; i++) {
      const item = lane[i];
      item.el.style.transform = `translate3d(${(item.pos * 100).toFixed(3)}%, 0, 0)`;
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const t = ((now - t0) / 1000) * 0.45;

    // Advance stream continuously right-to-left
    let maxPos = -Infinity;
    for (let i = 0; i < lane.length; i++) {
      lane[i].pos -= SPEED * dt;
      if (lane[i].pos > maxPos) maxPos = lane[i].pos;
    }

    // Wrap any device that left the left edge back to the end of the queue
    for (let i = 0; i < lane.length; i++) {
      if (lane[i].pos < -SPACING) {
        lane[i].pos = maxPos + SPACING;
        maxPos = lane[i].pos;
      }
    }

    for (let i = 0; i < lane.length; i++) {
      const item = lane[i];
      item.el.style.transform = `translate3d(${(item.pos * 100).toFixed(3)}%, 0, 0)`;
      if (item.el._renderer && item.pos > -1.15 && item.pos < 1.15) {
        item.el._renderer.draw(t);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastNow = performance.now();
    applyPositions();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  if (reduceMotion) {
    const idx = Math.max(0, devices.findIndex((d) => d.dataset.device === 'desktop'));
    devices.forEach((d, i) => {
      d.style.transform = i === idx ? 'translate3d(0, 0, 0)' : 'translate3d(200%, 0, 0)';
    });
    const paint = () => devices[idx]._renderer?.draw(5);
    requestAnimationFrame(paint);
    window.addEventListener('resize', paint);
    return;
  }

  let inView = true;
  const sync = () => {
    if (inView && !document.hidden) start();
    else stop();
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      sync();
    }).observe(stage);
  }
  document.addEventListener('visibilitychange', sync);
  sync();
})();
