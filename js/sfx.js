(function () {
  const SFX_STORAGE_KEY = 'hungryRoadsterSfx';
  let sfxEnabled = true;
  try {
    const saved = localStorage.getItem(SFX_STORAGE_KEY);
    if (saved === 'off') sfxEnabled = false;
  } catch (e) { }

  // =========================================================
  // 1. PAGE PRELOADER (Logo + Circular Orbiting Food Truck)
  // =========================================================
  const loader = document.getElementById('page-loader');
  const loaderStartTime = Date.now();
  let loaderHidden = false;

  function hideLoader() {
    if (loaderHidden || !loader) return;
    loaderHidden = true;
    loader.classList.add('is-hidden');
    setTimeout(() => {
      if (loader && loader.parentNode) loader.remove();
    }, 520);
  }

  function scheduleLoaderHide() {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minVisible = reduced ? 120 : 750;
    const elapsed = Date.now() - loaderStartTime;
    const remaining = Math.max(0, minVisible - elapsed);
    setTimeout(hideLoader, remaining);
  }

  if (document.readyState === 'complete') {
    scheduleLoaderHide();
  } else {
    window.addEventListener('load', scheduleLoaderHide, { once: true });
    // Safety fallback in case external fonts/CDN stall
    setTimeout(hideLoader, 2800);
  }

  // =========================================================
  // 2. WEB AUDIO ENGINE (Button Clicks + Scroll Truck Drive)
  // =========================================================
  let ctx = null;
  let engineMaster = null;
  let engineOscLow = null;
  let engineOscSub = null;
  let engineFilter = null;
  let engineStopTimer = null;
  let lastReverseBeepAt = 0;

  function ensureAudioContext() {
    if (!sfxEnabled) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => { });
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function unlockAudio() {
    ensureAudioContext();
  }

  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { passive: true });
  });

  function playClickSfx(isPrimary) {
    if (!sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac || ac.state !== 'running') return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = isPrimary ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isPrimary ? 760 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(isPrimary ? 420 : 340, now + 0.055);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch (e) { }
  }

  function playReverseBeep() {
    if (!sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac || ac.state !== 'running') return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.015);
      gain.gain.setValueAtTime(0.065, now + 0.095);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) { }
  }

  function ensureEngineNodes() {
    const ac = ensureAudioContext();
    if (!ac || ac.state !== 'running') return null;
    if (engineMaster) return ac;

    try {
      engineMaster = ac.createGain();
      engineMaster.gain.setValueAtTime(0.0001, ac.currentTime);

      engineFilter = ac.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(175, ac.currentTime);
      engineFilter.Q.setValueAtTime(2.5, ac.currentTime);

      engineOscLow = ac.createOscillator();
      engineOscLow.type = 'sawtooth';
      engineOscLow.frequency.setValueAtTime(52, ac.currentTime);

      engineOscSub = ac.createOscillator();
      engineOscSub.type = 'triangle';
      engineOscSub.frequency.setValueAtTime(104, ac.currentTime);

      const subGain = ac.createGain();
      subGain.gain.setValueAtTime(0.35, ac.currentTime);

      engineOscLow.connect(engineFilter);
      engineOscSub.connect(subGain);
      subGain.connect(engineFilter);
      engineFilter.connect(engineMaster);
      engineMaster.connect(ac.destination);

      engineOscLow.start();
      engineOscSub.start();
      return ac;
    } catch (e) {
      return null;
    }
  }

  function stopEngineImmediately() {
    if (!ctx || !engineMaster) return;
    try {
      const now = ctx.currentTime;
      engineMaster.gain.cancelScheduledValues(now);
      engineMaster.gain.setTargetAtTime(0.0001, now, 0.05);
    } catch (e) { }
  }

  // Called when the road truck moves (diff > 0 = forward, diff < 0 = reverse)
  function updateTruckDrive(delta, velocityNorm) {
    if (!sfxEnabled) {
      stopEngineImmediately();
      return;
    }
    const ac = ensureEngineNodes();
    if (!ac) return;

    const absSpeed = Math.min(1, Math.max(0.15, velocityNorm || Math.abs(delta) * 40));
    const isReverse = delta < 0;
    const now = ac.currentTime;

    // Modulate truck diesel/van rumble frequency & filter with speed & gear
    const baseFreq = isReverse ? 42 + absSpeed * 18 : 50 + absSpeed * 32;
    const cutoff = isReverse ? 150 + absSpeed * 90 : 175 + absSpeed * 150;
    const targetVol = 0.032 + absSpeed * 0.048;

    engineOscLow.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engineOscSub.frequency.setTargetAtTime(baseFreq * 2, now, 0.04);
    engineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
    engineMaster.gain.cancelScheduledValues(now);
    engineMaster.gain.setTargetAtTime(targetVol, now, 0.03);

    // Classic truck reverse warning beep while scrolling backward
    if (isReverse) {
      const msNow = performance.now();
      if (msNow - lastReverseBeepAt > 380) {
        lastReverseBeepAt = msNow;
        playReverseBeep();
      }
    }

    clearTimeout(engineStopTimer);
    engineStopTimer = setTimeout(stopEngineImmediately, 140);
  }

  window.HungryRoadsterAudio = {
    playClickSfx,
    updateTruckDrive,
    stopTruckDrive: stopEngineImmediately,
    isEnabled: () => sfxEnabled
  };

  // Global button / interactive link click sound effect
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, a[href], [role="button"]');
    if (!target) return;
    if (target.id === 'site-sfx-toggle') return;
    const isPrimary = target.classList.contains('bg-primary') || target.classList.contains('bg-whatsapp');
    playClickSfx(isPrimary);
  }, true);

  // Sound On/Off Toggle Button Sync
  const sfxToggleBtn = document.getElementById('site-sfx-toggle');
  const sfxToggleIcon = document.getElementById('site-sfx-icon');
  const sfxToggleLabel = document.getElementById('site-sfx-label');

  function syncSfxToggleUi() {
    if (!sfxToggleBtn) return;
    sfxToggleBtn.setAttribute('aria-pressed', String(sfxEnabled));
    sfxToggleBtn.classList.toggle('border-amber-led', sfxEnabled);
    sfxToggleBtn.classList.toggle('text-amber-led', sfxEnabled);
    sfxToggleBtn.classList.toggle('border-outline-variant', !sfxEnabled);
    sfxToggleBtn.classList.toggle('text-on-surface-variant', !sfxEnabled);
    if (sfxToggleIcon) sfxToggleIcon.textContent = sfxEnabled ? 'volume_up' : 'volume_off';
    if (sfxToggleLabel) sfxToggleLabel.textContent = sfxEnabled ? 'SFX On' : 'Muted';
  }

  if (sfxToggleBtn) {
    syncSfxToggleUi();
    sfxToggleBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      try {
        localStorage.setItem(SFX_STORAGE_KEY, sfxEnabled ? 'on' : 'off');
      } catch (e) { }
      syncSfxToggleUi();
      if (sfxEnabled) {
        ensureAudioContext();
        playClickSfx(true);
      } else {
        stopEngineImmediately();
      }
    });
  }
})();
