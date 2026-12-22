(function () {
  try {
    var theme = 'dark';
    var t = localStorage.getItem('better_music_theme');
    if (t === 'light' || t === 'dark') {
      theme = t;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      theme = 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', theme === 'light' ? '#FEF7FF' : '#141218');
    var a = localStorage.getItem('better_music_accent');
    if (a && /^(lavender|emerald|ocean|sunset|rose)$/.test(a)) {
      document.documentElement.setAttribute('data-accent', a);
    }
  } catch (_) {}
})();
