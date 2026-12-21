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
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      store.set('better_music_theme', next);
    });
  }

  // 1b. Interactive Accent Color Menu + Live Custom Color Picker
  const ACCENT_HEX = {
    lavender: '#EADDFF',
    emerald: '#86efac',
    ocean: '#93c5fd',
    sunset: '#fdba74',
    rose: '#fda4af',
  };

  const accentMenu = document.getElementById('accentMenu');
  const accentTrigger = document.getElementById('accentTrigger');
  const accentCustomInput = document.getElementById('accentCustomInput');
  const accentHexLabel = document.getElementById('accentHexLabel');

  function applyCustomHex(hex) {
    const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : '#EADDFF';
    html.setAttribute('data-accent', 'custom');
    html.style.setProperty('--md-sys-color-primary', clean);
    html.style.setProperty('--md-sys-color-on-primary', '#1D1B20');
    html.style.setProperty('--md-sys-color-primary-container', `color-mix(in srgb, ${clean} 24%, transparent)`);
    html.style.setProperty('--md-sys-color-on-primary-container', clean);
    html.style.setProperty('--md-sys-color-secondary-container', `color-mix(in srgb, ${clean} 18%, transparent)`);
    html.style.setProperty('--md-sys-color-on-secondary-container', clean);
    store.set('better_music_accent', clean);
    if (accentCustomInput) accentCustomInput.value = clean;
    if (accentHexLabel) accentHexLabel.textContent = clean;
    document.querySelectorAll('[data-accent-pick]').forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-pressed', 'false');
    });
    window.dispatchEvent(new CustomEvent('bm:accentchange', { detail: { name: 'custom', hex: clean } }));
  }

  function applyAccent(name) {
    if (typeof name === 'string' && name.startsWith('#')) {
      applyCustomHex(name);
      return;
    }
    const key = ACCENT_HEX[name] ? name : 'lavender';
    const hex = ACCENT_HEX[key];
    html.style.removeProperty('--md-sys-color-primary');
    html.style.removeProperty('--md-sys-color-on-primary');
    html.style.removeProperty('--md-sys-color-primary-container');
    html.style.removeProperty('--md-sys-color-on-primary-container');
    html.style.removeProperty('--md-sys-color-secondary-container');
    html.style.removeProperty('--md-sys-color-on-secondary-container');
    html.setAttribute('data-accent', key);
    store.set('better_music_accent', key);
    if (accentCustomInput) accentCustomInput.value = hex;
    if (accentHexLabel) accentHexLabel.textContent = hex.toUpperCase();
    document.querySelectorAll('[data-accent-pick]').forEach((btn) => {
      const on = btn.dataset.accentPick === key;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    window.dispatchEvent(new CustomEvent('bm:accentchange', { detail: { name: key, hex } }));
  }

  const savedAccent = store.get('better_music_accent') || 'lavender';
  applyAccent(savedAccent);

  document.querySelectorAll('[data-accent-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyAccent(btn.dataset.accentPick);
    });
  });

  if (accentCustomInput) {
    accentCustomInput.addEventListener('input', (e) => applyCustomHex(e.target.value));
  }

  if (accentTrigger && accentMenu) {
    const closeMenu = () => {
      accentMenu.classList.remove('open');
      accentTrigger.setAttribute('aria-expanded', 'false');
    };
    accentTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = accentMenu.classList.toggle('open');
      accentTrigger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!accentMenu.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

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

  // The hero button that matches the visitor's system is the filled one.
  document.querySelectorAll('[data-hero-dl]').forEach((link) => {
    const match = link.dataset.heroDl === os;
    link.classList.toggle('btn-filled', match);
    link.classList.toggle('btn-tonal', !match);
  });

  // 4. Auto-update download links, sizes, version badge & SHA256 from latest GitHub Releases
  function formatSizeMB(bytes) {
    if (!bytes || bytes <= 0) return '';
    return `~${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function applyAsset(selector, asset) {
    if (!asset?.browser_download_url) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.setAttribute('href', asset.browser_download_url);
      const sizeEl = el.querySelector('.dc-size');
      if (sizeEl && asset.size) sizeEl.textContent = formatSizeMB(asset.size);
      const shaBtn = el.querySelector('[data-sha256]');
      if (shaBtn && typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')) {
        shaBtn.setAttribute('data-sha256', asset.digest.slice(7));
      }
    });
  }

  async function syncLatestReleases() {
    try {
      const [deskRes, andRes] = await Promise.allSettled([
        fetch('https://api.github.com/repos/valdr1210/better-music-desktop/releases/latest'),
        fetch('https://api.github.com/repos/valdr1210/better-music-android/releases/latest'),
      ]);

      if (deskRes.status === 'fulfilled' && deskRes.value.ok) {
        const rel = await deskRes.value.json();
        const badge = document.querySelector('.brand-version');
        if (badge && rel.tag_name) badge.textContent = rel.tag_name;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const exe = assets.find((a) => /\.exe$/i.test(a.name));
        const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
        const deb = assets.find((a) => /\.deb$/i.test(a.name));
        const rpm = assets.find((a) => /\.rpm$/i.test(a.name));
        applyAsset('[data-hero-dl="windows"], .download-card[href$=".exe"]', exe);
        applyAsset('[data-hero-dl="linux"], .download-card[href$=".AppImage"]', appImage);
        applyAsset('.download-card[href$=".deb"]', deb);
        applyAsset('.download-card[href$=".rpm"]', rpm);
      }

      if (andRes.status === 'fulfilled' && andRes.value.ok) {
        const rel = await andRes.value.json();
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const apk = assets.find((a) => /\.apk$/i.test(a.name));
        applyAsset('[data-hero-dl="android"], .download-card[href$=".apk"]', apk);
      }
    } catch (_) {
      // Offline, rate-limited, or private repos — keep bundled v1.0.0 metadata
    }
  }

  syncLatestReleases();
})();
