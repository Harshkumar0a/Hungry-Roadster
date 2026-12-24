(function () {
  const STORAGE_KEY = 'hungryRoadsterAesthetic';

  const AESTHETICS = {
    night: {
      id: 'night',
      label: 'Night',
      fullName: 'Night Asphalt',
      tag: 'Default',
      icon: 'nights_stay',
      colorScheme: 'dark',
      isDark: true,
      swatches: ['#0B0B0D', '#FFC107', '#E0F7FA']
    },
    cyberpunk: {
      id: 'cyberpunk',
      label: 'Cyberpunk',
      fullName: 'Cyberpunk 2099',
      tag: 'Neon Synth',
      icon: 'bolt',
      colorScheme: 'dark',
      isDark: true,
      swatches: ['#070412', '#00F0FF', '#FF2A85']
    },
    retro: {
      id: 'retro',
      label: 'Retro',
      fullName: 'Retro Diner 70s',
      tag: 'Vintage',
      icon: 'bakery_dining',
      colorScheme: 'light',
      isDark: false,
      swatches: ['#FBF3E4', '#E59400', '#CC2936']
    },
    pastel: {
      id: 'pastel',
      label: 'Pastel',
      fullName: 'Pastel Matcha',
      tag: 'Soft Vibe',
      icon: 'auto_awesome',
      colorScheme: 'light',
      isDark: false,
      swatches: ['#FDF5F9', '#F472B6', '#8B5CF6']
    },
    y2k: {
      id: 'y2k',
      label: 'Y2K',
      fullName: 'Y2K Chrome',
      tag: '2000s Acid',
      icon: 'star',
      colorScheme: 'dark',
      isDark: true,
      swatches: ['#090D26', '#C8FF00', '#FF4FD8']
    }
  };

  function getInitialAesthetic() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && AESTHETICS[saved]) return saved;
    } catch (e) { }
    return 'night';
  }

  function applyAesthetic(id) {
    const mode = AESTHETICS[id] || AESTHETICS.night;
    const root = document.documentElement;
    root.setAttribute('data-aesthetic', mode.id);
    root.classList.toggle('dark', mode.isDark);
    root.style.colorScheme = mode.colorScheme;
    return mode.id;
  }

  let currentId = applyAesthetic(getInitialAesthetic());

  function syncUi() {
    const mode = AESTHETICS[currentId] || AESTHETICS.night;
    const toggleBtn = document.getElementById('site-aesthetic-toggle');
    const iconEl = document.getElementById('site-aesthetic-icon');
    const labelEl = document.getElementById('site-aesthetic-label');
    const options = document.querySelectorAll('[data-aesthetic-option]');

    if (iconEl) iconEl.textContent = mode.icon;
    if (labelEl) labelEl.textContent = mode.label;
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', `Aesthetic Mode: ${mode.fullName}. Click to switch.`);
    }

    options.forEach((opt) => {
      const active = opt.dataset.aestheticOption === mode.id;
      opt.setAttribute('aria-checked', String(active));
      opt.classList.toggle('border-amber-led', active);
      opt.classList.toggle('bg-surface-container-high', active);
      opt.classList.toggle('border-transparent', !active);
      const check = opt.querySelector('.aesthetic-check');
      if (check) check.classList.toggle('opacity-0', !active);
    });
  }

  function setAesthetic(id) {
    currentId = applyAesthetic(id);
    try {
      localStorage.setItem(STORAGE_KEY, currentId);
    } catch (e) { }
    syncUi();
  }

  function bindUi() {
    const wrap = document.getElementById('site-aesthetic-wrap');
    const toggleBtn = document.getElementById('site-aesthetic-toggle');
    const menu = document.getElementById('site-aesthetic-menu');
    if (!wrap || !toggleBtn || !menu || wrap.dataset.aestheticBound === '1') return;
    wrap.dataset.aestheticBound = '1';

    // Portal the menu directly onto document.body as a fixed top-layer popup
    // so no parent overflow/backdrop-blur/stacking context can ever hide or clip it.
    if (menu.parentElement !== document.body) {
      document.body.appendChild(menu);
    }
    menu.classList.remove('absolute', 'right-0', 'mt-2', 'z-50');
    menu.classList.add('fixed', 'z-[90]');

    syncUi();

    function positionMenu() {
      if (menu.classList.contains('hidden')) return;
      const r = toggleBtn.getBoundingClientRect();
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 640;
      const menuW = menu.offsetWidth || 224;
      const menuH = menu.offsetHeight || 240;

      let left = r.right - menuW;
      left = Math.max(8, Math.min(left, vw - menuW - 8));

      let top = r.bottom + 8;
      if (top + menuH > vh - 8 && r.top - menuH - 8 > 8) {
        top = r.top - menuH - 8;
      }

      menu.style.left = `${Math.round(left)}px`;
      menu.style.top = `${Math.round(top)}px`;
    }

    function openMenu(open) {
      const willOpen = typeof open === 'boolean' ? open : menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !willOpen);
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        positionMenu();
        requestAnimationFrame(positionMenu);
      }
    }

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openMenu();
    });

    menu.querySelectorAll('[data-aesthetic-option]').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        setAesthetic(opt.dataset.aestheticOption);
        openMenu(false);
      });
    });

    window.addEventListener('resize', positionMenu, { passive: true });
    window.addEventListener('scroll', positionMenu, { passive: true });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target) && !menu.contains(e.target)) {
        openMenu(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') openMenu(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindUi);
  } else {
    bindUi();
  }

  window.HungryRoadsterAesthetic = {
    get: () => currentId,
    set: setAesthetic,
    list: () => Object.keys(AESTHETICS)
  };
})();
