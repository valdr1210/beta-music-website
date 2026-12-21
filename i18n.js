(() => {
  const DICTS = {
    ru: {
      theme_toggle_title: 'Сменить тему',
      btn_download_short: 'Скачать',
      hero_badge: 'Material Design 3 • Rust + Tauri v2',
      hero_title_1: 'YouTube Music',
      hero_title_2: 'без ',
      hero_title_accent: 'ничего лишнего',
      hero_desc: 'Быстрый десктоп-клиент весом ~9 МБ. Встроенный блокировщик рекламы, SponsorBlock, синхронизированный текст, визуализатор спектра и темы оформления.',
      btn_dl_win: 'Скачать для Windows (.exe)',
      btn_features: 'Возможности',
      mock_home: 'Главная',
      mock_explore: 'Навигатор',
      mock_library: 'Библиотека',
      mock_search: 'Поиск треков, альбомов, исполнителей...',
      features_eyebrow: 'Почему Better Music',
      features_title: 'Сделано для комфортной музыки',
      features_subtitle: 'Никакого тяжёлого Electron и лишней нагрузки — чистый Rust, Material Design 3 и встроенные плагины из коробки.',
      feat_1_title: 'Темы и свой CSS',
      feat_1_desc: 'Готовые пресеты «Стекло», «AMOLED» и «Gruvbox», выбор акцентного цвета, Ambient-подсветка и встроенный редактор CSS.',
      feat_2_title: 'Блокировщик рекламы и SponsorBlock',
      feat_2_desc: 'Убирает прероллы, промо-баннеры и вкладку подписки, а также автоматически пропускает спонсорские вставки, интро и аутро.',
      feat_3_title: 'Синхронизированный текст',
      feat_3_desc: 'Караоке-подсветка строк прямо во встроенной вкладке «Текст» с выбором провайдера (LRCLIB, Lyrics.ovh, YouTube Music) и таймкодами.',
      feat_4_title: 'Визуализатор спектра',
      feat_4_desc: 'Плавный WebAudio-спектр над панелью плеера (столбики, центр, волна) с настройкой высоты, прозрачности и цвета.',
      feat_5_title: 'Нативный Rust + Tauri v2',
      feat_5_desc: 'Один файл ~9 МБ без Electron. Поддержка медиа-клавиш, трея, автозапуска и автоматическое продолжение последнего трека.',
      feat_6_title: 'Гибкий прокси и управление',
      feat_6_desc: 'Системный прокси Windows, прямое подключение или свой SOCKS5/HTTP, плюс точная громкость колёсиком мыши и пропуск дизлайков.',
      dl_title: 'Скачать Better Music',
      dl_subtitle: 'Выберите платформу и формат сборки.',
      badge_recommended: 'Рекомендуется',
      badge_universal: 'Универсальный',
      win_port_title: 'Portable (.exe)',
      win_port_desc: 'Один исполняемый файл без установки — запускается из любой папки.',
      win_setup_title: 'Установщик (Setup)',
      win_setup_desc: 'Классический установщик с ярлыком на рабочем столе и в меню «Пуск».',
      win_msi_title: 'Windows Installer',
      win_msi_desc: 'Стандартный MSI-пакет для установки в систему Windows.',
      lin_appimage_title: 'AppImage',
      lin_appimage_desc: 'Запускается на любом дистрибутиве Linux без установки.',
      lin_deb_title: 'DEB-пакет',
      lin_deb_desc: 'Для Ubuntu, Debian, Linux Mint и производных дистрибутивов.',
      lin_rpm_title: 'RPM-пакет',
      lin_rpm_desc: 'Для Fedora, openSUSE, Red Hat и других RPM-дистрибутивов.',
      dl_placeholder: 'Скоро →',
      footer_copy: 'Open Source • MIT License • Не является официальным продуктом Google / YouTube',
      footer_releases: 'Релизы',
      footer_features: 'Возможности',
      footer_top: 'Наверх',
    },
    en: {
      theme_toggle_title: 'Switch theme',
      btn_download_short: 'Download',
      hero_badge: 'Material Design 3 • Rust + Tauri v2',
      hero_title_1: 'YouTube Music',
      hero_title_2: 'with ',
      hero_title_accent: 'nothing extra',
      hero_desc: 'Lightweight ~9 MB desktop client. Built-in ad blocker, SponsorBlock, synced lyrics, spectrum visualizer, and custom themes.',
      btn_dl_win: 'Download for Windows (.exe)',
      btn_features: 'Features',
      mock_home: 'Home',
      mock_explore: 'Explore',
      mock_library: 'Library',
      mock_search: 'Search songs, albums, artists...',
      features_eyebrow: 'Why Better Music',
      features_title: 'Built for distraction-free music',
      features_subtitle: 'No heavy Electron overhead — pure Rust, Material Design 3, and modular plugins out of the box.',
      feat_1_title: 'Themes & Custom CSS',
      feat_1_desc: 'Built-in Glass, AMOLED, and Gruvbox presets, accent color picker, ambient glow, and a live CSS editor.',
      feat_2_title: 'AdBlocker & SponsorBlock',
      feat_2_desc: 'Removes pre-rolls, promo banners, and upgrade tabs while skipping sponsored segments, intros, and outros.',
      feat_3_title: 'Synced Lyrics',
      feat_3_desc: 'Line-by-line karaoke highlight inside the native Lyrics tab with LRCLIB, Lyrics.ovh, and YouTube Music providers.',
      feat_4_title: 'Spectrum Visualizer',
      feat_4_desc: 'Smooth 60 FPS WebAudio spectrum above the player bar (bars, mirror, wave) matching your accent or cover art.',
      feat_5_title: 'Native Rust + Tauri v2',
      feat_5_desc: 'Single ~9 MB binary without Electron. Media keys, system tray, autostart, and automatic last-track resume.',
      feat_6_title: 'Flexible Proxy & Controls',
      feat_6_desc: 'Use Windows system proxy, direct connection, or custom SOCKS5/HTTP, plus scroll-wheel volume and skip-disliked.',
      dl_title: 'Download Better Music',
      dl_subtitle: 'Choose your platform and package format.',
      badge_recommended: 'Recommended',
      badge_universal: 'Universal',
      win_port_title: 'Portable (.exe)',
      win_port_desc: 'Single executable file with no installation — run from any folder.',
      win_setup_title: 'Installer (Setup)',
      win_setup_desc: 'Classic setup wizard with desktop and Start Menu shortcuts.',
      win_msi_title: 'Windows Installer',
      win_msi_desc: 'Standard MSI package for system-wide Windows installation.',
      lin_appimage_title: 'AppImage',
      lin_appimage_desc: 'Runs on any Linux distribution without installation.',
      lin_deb_title: 'DEB Package',
      lin_deb_desc: 'For Ubuntu, Debian, Linux Mint, and derivatives.',
      lin_rpm_title: 'RPM Package',
      lin_rpm_desc: 'For Fedora, openSUSE, Red Hat, and RPM-based distros.',
      dl_placeholder: 'Soon →',
      footer_copy: 'Open Source • MIT License • Not affiliated with Google / YouTube',
      footer_releases: 'Releases',
      footer_features: 'Features',
      footer_top: 'Top',
    },
  };

  let currentLang = localStorage.getItem('better_music_lang') || (navigator.language?.startsWith('ru') ? 'ru' : 'en');
  if (!DICTS[currentLang]) currentLang = 'ru';

  function applyLang(lang) {
    currentLang = DICTS[lang] ? lang : 'ru';
    localStorage.setItem('better_music_lang', currentLang);
    document.documentElement.lang = currentLang;

    const dict = DICTS[currentLang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const k = el.getAttribute('data-i18n-title');
      if (dict[k]) {
        el.title = dict[k];
        el.setAttribute('aria-label', dict[k]);
      }
    });

    const select = document.getElementById('langSelect');
    if (select) select.value = currentLang;
  }

  const select = document.getElementById('langSelect');
  if (select) {
    select.addEventListener('change', (e) => applyLang(e.target.value));
  }
  applyLang(currentLang);
})();
