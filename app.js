(() => {
  const html = document.documentElement;

  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (_) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (_) {}
    },
  };

  // 1. Theme toggle (dark / light)
  const themeToggle = document.getElementById('themeToggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncThemeColor = (mode) => {
    if (themeMeta) themeMeta.setAttribute('content', mode === 'light' ? '#FEF7FF' : '#141218');
  };
  const savedTheme = store.get('better_music_theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme);
  }
  syncThemeColor(html.getAttribute('data-theme') || 'dark');

  if (themeToggle) {
    const syncPressed = () => {
      themeToggle.setAttribute('aria-pressed', String(html.getAttribute('data-theme') === 'dark'));
    };
    syncPressed();
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      store.set('better_music_theme', next);
      syncThemeColor(next);
      syncPressed();
    });
  }

  // 1b. Interactive Accent Cycling tied directly to the Hero Device Stage
  const ACCENT_HEX = {
    lavender: '#EADDFF',
    emerald: '#86efac',
    ocean: '#93c5fd',
    sunset: '#fdba74',
    rose: '#fda4af',
  };
  const ACCENT_ORDER = Object.keys(ACCENT_HEX);
  const deviceStage = document.getElementById('deviceStage');
  let activeAccentKey = 'lavender';

  function pulseStage() {
    if (!deviceStage) return;
    deviceStage.classList.remove('is-pulsing');
    void deviceStage.offsetWidth;
    deviceStage.classList.add('is-pulsing');
  }

  function applyAccent(name, withPulse = false) {
    const key = Object.hasOwn(ACCENT_HEX, name) ? name : 'lavender';
    activeAccentKey = key;
    const hex = ACCENT_HEX[key];
    html.setAttribute('data-accent', key);
    store.set('better_music_accent', key);
    if (withPulse) pulseStage();
    window.dispatchEvent(new CustomEvent('bm:accentchange', { detail: { name: key, hex } }));
  }

  const savedAccent = store.get('better_music_accent') || 'lavender';
  applyAccent(savedAccent, false);

  // Clicking or pressing Enter/Space on the animated device mockup cycles palettes with a subtle pulse
  if (deviceStage) {
    const cycleAccent = () => {
      const nextIdx = (ACCENT_ORDER.indexOf(activeAccentKey) + 1) % ACCENT_ORDER.length;
      applyAccent(ACCENT_ORDER[nextIdx], true);
    };
    deviceStage.addEventListener('click', cycleAccent);
    deviceStage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cycleAccent();
      }
    });
  }

  // Delegate clicks anywhere on download card (outside button/link) to the download anchor
  document.querySelectorAll('.download-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('button, a')) return;
      if (String(window.getSelection?.() || '').length > 0) return;
      const link = card.querySelector('a.dc-action');
      if (link) link.click();
    });
  });

  // 1c. SHA256 copy buttons inside download cards
  document.querySelectorAll('[data-sha256]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const hash = btn.getAttribute('data-sha256') || '';
      if (!hash) return;
      let resetTimer = null;
      const done = () => {
        btn.textContent = 'SHA256 ✓';
        btn.classList.add('copied');
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          btn.textContent = 'SHA256';
          btn.classList.remove('copied');
          resetTimer = null;
        }, 1600);
      };
      const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = hash;
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          if (document.execCommand('copy')) done();
        } catch (_) {}
        ta.remove();
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(hash).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });

  // 2. OS segmented control in the downloads section (full ARIA tabs + keyboard nav)
  const segButtons = Array.from(document.querySelectorAll('.seg-btn'));
  function setActiveOS(os, focusTab = false) {
    segButtons.forEach((btn) => {
      const isMatch = btn.dataset.os === os;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
      btn.setAttribute('tabindex', isMatch ? '0' : '-1');
      if (isMatch && focusTab) btn.focus();
    });
    document.querySelectorAll('.downloads-grid').forEach((pane) => {
      const isMatch = pane.dataset.osPane === os;
      pane.classList.toggle('active', isMatch);
      pane.hidden = !isMatch;
    });
    document.querySelectorAll('[data-hero-dl]').forEach((link) => {
      const match = link.dataset.heroDl === os;
      link.classList.toggle('btn-filled', match);
      link.classList.toggle('btn-tonal', !match);
    });
  }

  segButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => setActiveOS(btn.dataset.os));
    btn.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % segButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + segButtons.length) % segButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = segButtons.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        setActiveOS(segButtons[nextIdx].dataset.os, true);
      }
    });
  });

  // 3. Detect the visitor's system. Android also says "Linux" in its UA, so check it first.
  function detectOS() {
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'android';
    if (/Linux|X11/i.test(ua)) return 'linux';
    return 'windows';
  }

  const os = detectOS();
  setActiveOS(os);

  // 4. Auto-update download links, sizes, version badge & SHA256 from latest GitHub Releases
  function isSafeReleaseUrl(raw) {
    try {
      const u = new URL(raw);
      return (
        u.protocol === 'https:' &&
        u.hostname === 'github.com' &&
        !u.username &&
        !u.password &&
        !u.port &&
        /^\/valdr1210\/beta-music-(desktop|android)\/releases\/download\//.test(u.pathname)
      );
    } catch (_) {
      return false;
    }
  }

  function formatSizeMB(bytes) {
    if (!bytes || bytes <= 0) return '';
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function applyAsset(selector, asset) {
    if (!asset?.browser_download_url || !isSafeReleaseUrl(asset.browser_download_url)) return;
    document.querySelectorAll(selector).forEach((el) => {
      const link = el.matches('a') ? el : el.querySelector('a.dc-action');
      if (link) link.setAttribute('href', asset.browser_download_url);
      const sizeEl = el.querySelector('.dc-size');
      if (sizeEl && asset.size) sizeEl.textContent = formatSizeMB(asset.size);
      const shaBtn = el.querySelector('[data-sha256]');
      if (shaBtn) {
        const digest = typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')
          ? asset.digest.slice(7)
          : '';
        if (/^[0-9a-f]{64}$/i.test(digest)) {
          shaBtn.setAttribute('data-sha256', digest.toLowerCase());
          shaBtn.hidden = false;
        } else {
          shaBtn.removeAttribute('data-sha256');
          shaBtn.hidden = true;
        }
      }
    });
  }

  async function fetchJsonWithTimeout(url, ms = 6000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function applyReleasesData(desk, and) {
    if (desk) {
      const assets = Array.isArray(desk.assets)
        ? desk.assets.filter((a) => a && typeof a.name === 'string')
        : [];
      const winSetup = assets.find((a) => /\.exe$/i.test(a.name) && /setup/i.test(a.name));
      const winPortable = assets.find((a) => /\.exe$/i.test(a.name) && !/setup/i.test(a.name));
      const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
      const deb = assets.find((a) => /\.deb$/i.test(a.name));
      const rpm = assets.find((a) => /\.rpm$/i.test(a.name));
      applyAsset('[data-hero-dl="windows"], .download-card[data-asset-kind="win-installer"]', winSetup || winPortable);
      applyAsset('.download-card[data-asset-kind="win-portable"]', winPortable);
      applyAsset('[data-hero-dl="linux"], .download-card[data-asset-kind="appimage"]', appImage);
      applyAsset('.download-card[data-asset-kind="deb"]', deb);
      applyAsset('.download-card[data-asset-kind="rpm"]', rpm);
    }
    if (and) {
      const assets = Array.isArray(and.assets)
        ? and.assets.filter((a) => a && typeof a.name === 'string')
        : [];
      const apk = assets.find((a) => /\.apk$/i.test(a.name));
      applyAsset('[data-hero-dl="android"], .download-card[data-asset-kind="apk"]', apk);
    }
  }

  async function syncLatestReleases() {
    const TTL_MS = 15 * 60 * 1000;
    const readRepoCache = (key) => {
      try {
        const entry = JSON.parse(localStorage.getItem(key) || 'null');
        if (entry && typeof entry.ts === 'number' && entry.data && Date.now() - entry.ts < TTL_MS) {
          return entry.data;
        }
      } catch (_) {}
      return null;
    };
    const writeRepoCache = (key, data) => {
      if (!data) return;
      try {
        localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
      } catch (_) {}
    };

    const cachedDesk = readRepoCache('bm_rel_desk_v1');
    const cachedAnd = readRepoCache('bm_rel_and_v1');
    if (cachedDesk || cachedAnd) applyReleasesData(cachedDesk, cachedAnd);
    if (cachedDesk && cachedAnd) return;

    try {
      const [deskRes, andRes] = await Promise.allSettled([
        cachedDesk ? Promise.resolve(cachedDesk) : fetchJsonWithTimeout('https://api.github.com/repos/valdr1210/beta-music-desktop/releases/latest'),
        cachedAnd ? Promise.resolve(cachedAnd) : fetchJsonWithTimeout('https://api.github.com/repos/valdr1210/beta-music-android/releases/latest'),
      ]);
      const desk = deskRes.status === 'fulfilled' ? deskRes.value : null;
      const and = andRes.status === 'fulfilled' ? andRes.value : null;
      if (!cachedDesk && desk) writeRepoCache('bm_rel_desk_v1', desk);
      if (!cachedAnd && and) writeRepoCache('bm_rel_and_v1', and);
      applyReleasesData(desk || cachedDesk, and || cachedAnd);
    } catch (_) {
      // Offline, rate-limited, or private repos — keep bundled release metadata
    }
  }

  syncLatestReleases();
})();
