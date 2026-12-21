(() => {
  const html = document.documentElement;

  // 1. Theme Toggle (Dark / Light)
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('better_music_theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      localStorage.setItem('better_music_theme', next);
    });
  }

  // 2. OS Segmented Control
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

  const isLinux = (navigator.platform || '').toLowerCase().includes('linux');
  setActiveOS(isLinux ? 'linux' : 'windows');
})();
