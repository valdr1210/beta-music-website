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
  const savedTheme = store.get('better_music_theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme);
  }

  if (themeToggle) {
    const syncPressed = () => {
      themeToggle.setAttribute('aria-pressed', String(html.getAttribute('data-theme') === 'dark'));
    };
    syncPressed();
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      store.set('better_music_theme', next);
      syncPressed();
    });
  }

  // 1b. Interactive Accent Bar tied directly to the Hero Device Stage
  const ACCENT_HEX = {
    lavender: '#EADDFF',
    emerald: '#86efac',
    ocean: '#93c5fd',
    sunset: '#fdba74',
    rose: '#fda4af',
  };
  const ACCENT_NAMES = {
    lavender: 'Lavender',
    emerald: 'Emerald',
    ocean: 'Ocean',
    sunset: 'Sunset',
    rose: 'Rose',
  };
  const ACCENT_ORDER = Object.keys(ACCENT_HEX);
  const stageAccentName = document.getElementById('stageAccentName');
  const deviceStage = document.getElementById('deviceStage');
  let activeAccentKey = 'lavender';

  function pulseStage() {
    if (!deviceStage) return;
    deviceStage.classList.remove('is-pulsing');
    void deviceStage.offsetWidth;
    deviceStage.classList.add('is-pulsing');
  }

  function applyAccent(name, withPulse = false) {
    const key = ACCENT_HEX[name] ? name : 'lavender';
    activeAccentKey = key;
    const hex = ACCENT_HEX[key];
    html.setAttribute('data-accent', key);
    store.set('better_music_accent', key);
    if (stageAccentName) stageAccentName.textContent = ACCENT_NAMES[key];
    document.querySelectorAll('[data-accent-pick]').forEach((btn) => {
      const on = btn.dataset.accentPick === key;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (withPulse) pulseStage();
    window.dispatchEvent(new CustomEvent('bm:accentchange', { detail: { name: key, hex } }));
  }

  const savedAccent = store.get('better_music_accent') || 'lavender';
  applyAccent(savedAccent, false);

  document.querySelectorAll('[data-accent-pick]').forEach((btn) => {
    btn.addEventListener('click', () => applyAccent(btn.dataset.accentPick, true));
  });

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
      const done = () => {
        btn.textContent = 'SHA256 ✓';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'SHA256';
          btn.classList.remove('copied');
        }, 1600);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(hash).then(done).catch(() => {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = hash;
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (_) {}
        ta.remove();
      }
    });
  });

  // 2. OS segmented control in the downloads section
  function setActiveOS(os) {
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      const isMatch = btn.dataset.os === os;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
    document.querySelectorAll('.downloads-grid').forEach((pane) => {
      pane.classList.toggle('active', pane.dataset.osPane === os);
    });
    document.querySelectorAll('[data-hero-dl]').forEach((link) => {
      const match = link.dataset.heroDl === os;
      link.classList.toggle('btn-filled', match);
      link.classList.toggle('btn-tonal', !match);
    });
  }

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveOS(btn.dataset.os));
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
      return u.protocol === 'https:' && u.hostname === 'github.com' && u.pathname.startsWith('/valdr1210/');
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
      if (shaBtn && typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')) {
        shaBtn.setAttribute('data-sha256', asset.digest.slice(7));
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
      const badge = document.querySelector('.brand-version');
      if (badge && desk.tag_name) badge.textContent = desk.tag_name;
      const assets = Array.isArray(desk.assets) ? desk.assets : [];
      const winSetup = assets.find((a) => /\.exe$/i.test(a.name) && /setup/i.test(a.name));
      const winPortable = assets.find((a) => /\.exe$/i.test(a.name) && !/setup/i.test(a.name));
      const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
      const deb = assets.find((a) => /\.deb$/i.test(a.name));
      const rpm = assets.find((a) => /\.rpm$/i.test(a.name));
      applyAsset('[data-hero-dl="windows"], .download-card[data-win-kind="installer"]', winSetup || winPortable);
      applyAsset('.download-card[data-win-kind="portable"]', winPortable);
      applyAsset('[data-hero-dl="linux"], .download-card:has(a[href$=".AppImage"])', appImage);
      applyAsset('.download-card:has(a[href$=".deb"])', deb);
      applyAsset('.download-card:has(a[href$=".rpm"])', rpm);
    }
    if (and) {
      const assets = Array.isArray(and.assets) ? and.assets : [];
      const apk = assets.find((a) => /\.apk$/i.test(a.name));
      applyAsset('[data-hero-dl="android"], .download-card:has(a[href$=".apk"])', apk);
    }
  }

  async function syncLatestReleases() {
    const CACHE_KEY = 'bm_releases_cache_v1';
    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
        applyReleasesData(cached.desk, cached.and);
        return;
      }
    } catch (_) {}
    try {
      const [deskRes, andRes] = await Promise.allSettled([
        fetchJsonWithTimeout('https://api.github.com/repos/valdr1210/better-music-desktop/releases/latest'),
        fetchJsonWithTimeout('https://api.github.com/repos/valdr1210/better-music-android/releases/latest'),
      ]);
      const desk = deskRes.status === 'fulfilled' ? deskRes.value : null;
      const and = andRes.status === 'fulfilled' ? andRes.value : null;
      applyReleasesData(desk, and);
      if (desk || and) {
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), desk, and }));
        } catch (_) {}
      }
    } catch (_) {
      // Offline, rate-limited, or private repos — keep bundled v1.1.0 metadata
    }
  }

  syncLatestReleases();
})();
