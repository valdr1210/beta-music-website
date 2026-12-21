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
})();
