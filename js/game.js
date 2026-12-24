(function () {
  const modal = document.getElementById('truck-game-modal');
  const heroCard = document.getElementById('hero-truck-card');
  const heroSvg = document.getElementById('hero-truck-svg');
  const launchBtn = document.getElementById('hero-game-launch-btn');
  const canvas = document.getElementById('roadster-game-canvas');

  if (!modal || !canvas) return;

  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('game-score');
  const bestEl = document.getElementById('game-best');
  const speedEl = document.getElementById('game-speed');
  const timeBadgeEl = document.getElementById('game-time-badge');
  const timeIconEl = document.getElementById('game-time-icon');
  const livesEl = document.getElementById('game-lives');

  const overlayEl = document.getElementById('game-overlay');
  const overlayBadge = document.getElementById('game-overlay-badge');
  const overlayTitle = document.getElementById('game-overlay-title');
  const overlaySub = document.getElementById('game-overlay-subtitle');
  const finalStats = document.getElementById('game-final-stats');
  const finalScoreEl = document.getElementById('game-final-score');
  const finalSnacksEl = document.getElementById('game-final-snacks');

  const startBtn = document.getElementById('game-start-btn');
  const startLabel = document.getElementById('game-start-label');
  const pauseBtn = document.getElementById('game-pause-btn');
  const pauseIcon = document.getElementById('game-pause-icon');
  const soundBtn = document.getElementById('game-sound-btn');
  const soundIcon = document.getElementById('game-sound-icon');
  const closeBtn = document.getElementById('game-close-btn');

  const leftBtn = document.getElementById('game-left-btn');
  const rightBtn = document.getElementById('game-right-btn');
  const boostBtn = document.getElementById('game-boost-btn');

  const STORAGE_KEY = 'hungryRoadsterHighScore';
  let highScore = 0;
  try {
    highScore = Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch (e) { }
  if (bestEl) bestEl.textContent = String(highScore);

  let width = 760;
  let height = 460;
  let horizonY = 156;
  let roadHalfTop = 30;
  let roadHalfBot = 260;

  let gameState = 'idle'; // 'idle' | 'running' | 'paused' | 'gameover'
  let rafId = null;
  let lastTs = 0;
  let soundOn = true;
  let audioCtx = null;

  let score = 0;
  let snacksCollected = 0;
  let lives = 3;
  let baseSpeed = 0.62; // z units per second
  let nitroActive = false;
  let roadPhase = 0;
  let dayPhase = 0.14; // 0..1: 0=Dawn, 0.25=Day, 0.52=Sunset, 0.78=Night
  let invulnTimer = 0;
  let shakeTimer = 0;
  let spawnTimer = 0.55;
  let snackTimer = 0.7;

  const player = {
    lane: 1,
    lanePos: 1,
    tilt: 0
  };

  let obstacles = [];
  let snacks = [];
  let popups = [];
  let roadsideProps = [];

  // Static twinkling stars + clouds for sky parallax
  const stars = Array.from({ length: 48 }, () => ({
    u: Math.random(),
    v: Math.random() * 0.85,
    r: 0.7 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2
  }));

  const clouds = Array.from({ length: 6 }, (_, i) => ({
    u: i / 6 + Math.random() * 0.1,
    v: 0.14 + Math.random() * 0.35,
    w: 58 + Math.random() * 52,
    speed: 0.008 + Math.random() * 0.008
  }));

  // Color helpers for smooth Day -> Sunset -> Night -> Dawn sky interpolation
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  function rgbStr(c, alpha) {
    if (alpha === undefined) return `rgb(${c[0]},${c[1]},${c[2]})`;
    return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
  }

  const SKY_KEYS = [
    {
      t: 0.00, // Dawn
      skyTop: [45, 34, 82],
      skyBot: [252, 165, 118],
      farHill: [68, 52, 92],
      nearHill: [46, 44, 68],
      grassA: [36, 68, 46],
      grassB: [28, 56, 38],
      roadA: [34, 34, 42],
      roadB: [26, 26, 34],
      tree: [28, 72, 46],
      night: 0.45
    },
    {
      t: 0.25, // Bright Daylight
      skyTop: [34, 134, 224],
      skyBot: [158, 218, 252],
      farHill: [66, 128, 120],
      nearHill: [42, 108, 72],
      grassA: [48, 146, 68],
      grassB: [38, 124, 56],
      roadA: [54, 56, 64],
      roadB: [44, 46, 54],
      tree: [30, 112, 46],
      night: 0.0
    },
    {
      t: 0.52, // Golden Sunset
      skyTop: [48, 24, 78],
      skyBot: [255, 118, 62],
      farHill: [92, 44, 74],
      nearHill: [54, 28, 48],
      grassA: [46, 76, 38],
      grassB: [34, 58, 28],
      roadA: [38, 34, 44],
      roadB: [28, 26, 34],
      tree: [32, 58, 30],
      night: 0.55
    },
    {
      t: 0.76, // Starry Midnight
      skyTop: [6, 8, 20],
      skyBot: [20, 22, 46],
      farHill: [18, 20, 38],
      nearHill: [12, 14, 26],
      grassA: [12, 24, 18],
      grassB: [8, 18, 14],
      roadA: [24, 24, 30],
      roadB: [17, 17, 22],
      tree: [10, 26, 16],
      night: 1.0
    },
    {
      t: 1.00, // Loop back to Dawn
      skyTop: [45, 34, 82],
      skyBot: [252, 165, 118],
      farHill: [68, 52, 92],
      nearHill: [46, 44, 68],
      grassA: [36, 68, 46],
      grassB: [28, 56, 38],
      roadA: [34, 34, 42],
      roadB: [26, 26, 34],
      tree: [28, 72, 46],
      night: 0.45
    }
  ];

  function getAtmosphere(phase) {
    const p = ((phase % 1) + 1) % 1;
    let k0 = SKY_KEYS[0];
    let k1 = SKY_KEYS[1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (p >= SKY_KEYS[i].t && p <= SKY_KEYS[i + 1].t) {
        k0 = SKY_KEYS[i];
        k1 = SKY_KEYS[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.t - k0.t);
    const f = (p - k0.t) / span;
    return {
      phase: p,
      skyTop: lerpRgb(k0.skyTop, k1.skyTop, f),
      skyBot: lerpRgb(k0.skyBot, k1.skyBot, f),
      farHill: lerpRgb(k0.farHill, k1.farHill, f),
      nearHill: lerpRgb(k0.nearHill, k1.nearHill, f),
      grassA: lerpRgb(k0.grassA, k1.grassA, f),
      grassB: lerpRgb(k0.grassB, k1.grassB, f),
      roadA: lerpRgb(k0.roadA, k1.roadA, f),
      roadB: lerpRgb(k0.roadB, k1.roadB, f),
      tree: lerpRgb(k0.tree, k1.tree, f),
      night: lerp(k0.night, k1.night, f)
    };
  }

  function playTone(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) { }
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    horizonY = Math.round(height * 0.34);
    roadHalfTop = Math.max(20, Math.min(44, width * 0.052));
    roadHalfBot = Math.min(width * 0.44, 300);
  }

  // Perspective helpers: z in [0..1] (0 = horizon, 1 = bottom camera)
  function zToP(z) {
    const clamped = Math.max(0, Math.min(1.15, z));
    return clamped * clamped;
  }

  function project(lanePos, z) {
    const p = zToP(z);
    const y = horizonY + (height - horizonY) * p;
    const halfW = roadHalfTop + (roadHalfBot - roadHalfTop) * p;
    const u = (lanePos - 1) * (2 / 3); // lane 0=-2/3, 1=0, 2=+2/3
    const x = width * 0.5 + u * halfW;
    const scale = 0.14 + 0.86 * p;
    return { x, y, p, halfW, scale };
  }

  function initRoadsideProps() {
    roadsideProps = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const z = i / count;
      roadsideProps.push({ z, side: -1, kind: i % 2 === 0 ? 'lamp' : 'tree', treeSize: 0.85 + (i % 3) * 0.15 });
      roadsideProps.push({ z, side: 1, kind: i % 2 === 0 ? 'lamp' : 'tree', treeSize: 0.85 + ((i + 1) % 3) * 0.15 });
    }
  }

  function updateHud() {
    const intScore = Math.floor(score);
    if (scoreEl) scoreEl.textContent = String(intScore);
    if (intScore > highScore) {
      highScore = intScore;
      if (bestEl) bestEl.textContent = String(highScore);
      try {
        localStorage.setItem(STORAGE_KEY, String(highScore));
      } catch (e) { }
    }
    if (speedEl) {
      const speedVal = Math.round((baseSpeed + (nitroActive ? 0.38 : 0)) * 115);
      speedEl.textContent = `${speedVal} km/h`;
    }
    if (timeBadgeEl && timeIconEl) {
      const p = ((dayPhase % 1) + 1) % 1;
      if (p >= 0.12 && p < 0.42) {
        timeBadgeEl.textContent = 'Daylight';
        timeIconEl.textContent = 'wb_sunny';
      } else if (p >= 0.42 && p < 0.64) {
        timeBadgeEl.textContent = 'Sunset';
        timeIconEl.textContent = 'wb_twilight';
      } else if (p >= 0.64 && p < 0.90) {
        timeBadgeEl.textContent = 'Night Drive';
        timeIconEl.textContent = 'nights_stay';
      } else {
        timeBadgeEl.textContent = 'Dawn';
        timeIconEl.textContent = 'wb_twilight';
      }
    }
    if (livesEl) {
      const hearts = livesEl.querySelectorAll('span');
      hearts.forEach((h, i) => {
        h.style.opacity = i < lives ? '1' : '0.2';
      });
    }
    if (pauseIcon) {
      pauseIcon.textContent = gameState === 'paused' ? 'play_arrow' : 'pause';
    }
  }

  function resetGame() {
    resizeCanvas();
    score = 0;
    snacksCollected = 0;
    lives = 3;
    baseSpeed = 0.62;
    nitroActive = false;
    roadPhase = 0;
    dayPhase = 0.18; // Start in crisp Daylight and transition smoothly through Sunset -> Night -> Dawn
    invulnTimer = 0;
    shakeTimer = 0;
    spawnTimer = 0.6;
    snackTimer = 0.45;
    player.lane = 1;
    player.lanePos = 1;
    player.tilt = 0;
    obstacles = [];
    snacks = [];
    popups = [];
    initRoadsideProps();
    updateHud();
  }

  function startGame() {
    resetGame();
    gameState = 'running';
    if (overlayEl) overlayEl.classList.add('hidden');
    if (finalStats) finalStats.classList.add('hidden');
    playTone(520, 0.12, 'sine', 0.09);
    lastTs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function showOverlay(mode) {
    if (!overlayEl) return;
    overlayEl.classList.remove('hidden');
    if (mode === 'paused') {
      if (overlayBadge) overlayBadge.textContent = 'Pit Stop Pause';
      if (overlayTitle) overlayTitle.textContent = 'Game Paused';
      if (overlaySub) overlaySub.textContent = 'Catch your breath—tap Resume or press Space to keep cruising.';
      if (finalStats) finalStats.classList.add('hidden');
      if (startLabel) startLabel.textContent = 'Resume Race';
    } else if (mode === 'gameover') {
      if (overlayBadge) overlayBadge.textContent = 'Pit Stop Crash';
      if (overlayTitle) overlayTitle.textContent = 'Game Over!';
      if (overlaySub) overlaySub.textContent = 'Awesome 3D highway run! Hit Drive Again to beat your Hungry Roadster high score.';
      if (finalStats) {
        finalStats.classList.remove('hidden');
        finalStats.classList.add('flex');
      }
      if (finalScoreEl) finalScoreEl.textContent = String(Math.floor(score));
      if (finalSnacksEl) finalSnacksEl.textContent = String(snacksCollected);
      if (startLabel) startLabel.textContent = 'Drive Again';
    } else {
      if (overlayBadge) overlayBadge.textContent = '3D Highway • Day to Night';
      if (overlayTitle) overlayTitle.textContent = 'Ready to Hit the Road?';
      if (overlaySub) {
        overlaySub.innerHTML = 'Switch between the 3 lanes with <span class="text-amber-led font-semibold">← / →</span> (or <span class="text-amber-led font-semibold">A / D</span> / tap), dodge traffic through Daylight, Sunset &amp; Night, and collect snacks!';
      }
      if (finalStats) finalStats.classList.add('hidden');
      if (startLabel) startLabel.textContent = 'Start Race';
    }
  }

  function steer(dir) {
    if (gameState !== 'running') return;
    const next = Math.max(0, Math.min(2, player.lane + dir));
    if (next !== player.lane) {
      player.lane = next;
      player.tilt = dir * 0.14;
      playTone(340, 0.05, 'triangle', 0.05);
    }
  }

  function spawnObstacleWave() {
    const lanes = [0, 1, 2];
    const blockCount = Math.random() < Math.min(0.45, 0.18 + score / 4500) ? 2 : 1;
    const chosen = [];
    for (let i = 0; i < blockCount; i++) {
      const idx = Math.floor(Math.random() * lanes.length);
      chosen.push(lanes.splice(idx, 1)[0]);
    }

    const types = [
      { kind: 'car', body: '#0EA5E9', roof: '#E0F2FE', speedMul: 0.72 },
      { kind: 'taxi', body: '#F59E0B', roof: '#FEF3C7', speedMul: 0.78 },
      { kind: 'van', body: '#8B5CF6', roof: '#EDE9FE', speedMul: 0.65 },
      { kind: 'cone', body: '#FF5722', roof: '#FFF8E1', speedMul: 1.0 }
    ];

    chosen.forEach((lane) => {
      const t = types[Math.floor(Math.random() * types.length)];
      obstacles.push({
        lane,
        z: 0.04 + Math.random() * 0.04,
        kind: t.kind,
        body: t.body,
        roof: t.roof,
        speedMul: t.speedMul
      });
    });
  }

  function spawnSnack() {
    const blockedFar = new Set(obstacles.filter((o) => o.z < 0.35).map((o) => o.lane));
    const free = [0, 1, 2].filter((l) => !blockedFar.has(l));
    const lane = free.length > 0 ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * 3);

    const items = [
      { label: 'FRAP', pts: 50, color: '#B4F0FF', accent: '#FFC107' },
      { label: 'BRGR', pts: 75, color: '#FFC107', accent: '#FF5722' },
      { label: 'MGGI', pts: 100, color: '#FF5722', accent: '#FFF8E1' }
    ];
    const item = items[Math.floor(Math.random() * items.length)];
    snacks.push({
      lane,
      z: 0.04,
      pts: item.pts,
      label: item.label,
      color: item.color,
      accent: item.accent,
      bob: Math.random() * Math.PI * 2
    });
  }

  function update(dt) {
    baseSpeed = Math.min(1.22, 0.62 + score * 0.00011);
    const activeSpeed = baseSpeed + (nitroActive ? 0.38 : 0);

    roadPhase = (roadPhase + activeSpeed * dt * 2.2) % 1;
    // Complete full Day -> Sunset -> Night -> Dawn cycle roughly every 32 seconds of driving
    dayPhase = (dayPhase + dt * (1 / 32)) % 1;

    // Score ticks up as you drive
    score += activeSpeed * dt * 42;

    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    // Smooth 3-lane steering
    player.lanePos += (player.lane - player.lanePos) * Math.min(1, dt * 15);
    player.tilt += (0 - player.tilt) * Math.min(1, dt * 10);

    // Drift clouds gently
    clouds.forEach((c) => {
      c.u += c.speed * dt;
      if (c.u > 1.2) c.u = -0.25;
    });

    // Advance 3D roadside props (streetlights & trees)
    roadsideProps.forEach((prop) => {
      prop.z += activeSpeed * dt;
      if (prop.z > 1.08) {
        prop.z -= 1.08;
      }
    });

    // Spawn obstacles & snacks
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacleWave();
      const minGap = Math.max(0.55, 1.32 - (baseSpeed - 0.62) * 0.9);
      spawnTimer = minGap + Math.random() * 0.42;
    }

    snackTimer -= dt;
    if (snackTimer <= 0) {
      spawnSnack();
      snackTimer = 1.05 + Math.random() * 0.85;
    }

    // Update obstacles + 3D perspective collision
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.z += activeSpeed * o.speedMul * dt;

      if (o.z > 1.12) {
        obstacles.splice(i, 1);
        continue;
      }

      if (invulnTimer <= 0 && o.z >= 0.81 && o.z <= 0.94) {
        if (Math.abs(player.lanePos - o.lane) < 0.42) {
          obstacles.splice(i, 1);
          lives -= 1;
          invulnTimer = 1.3;
          shakeTimer = 0.28;
          playTone(130, 0.24, 'sawtooth', 0.12);
          if (lives <= 0) {
            gameState = 'gameover';
            updateHud();
            showOverlay('gameover');
            return;
          }
        }
      }
    }

    // Update snacks + pickup
    for (let i = snacks.length - 1; i >= 0; i--) {
      const s = snacks[i];
      s.z += activeSpeed * 0.94 * dt;
      s.bob += dt * 7;

      if (s.z > 1.12) {
        snacks.splice(i, 1);
        continue;
      }

      if (s.z >= 0.80 && s.z <= 0.96 && Math.abs(player.lanePos - s.lane) < 0.48) {
        score += s.pts;
        snacksCollected += 1;
        const proj = project(s.lane, s.z);
        popups.push({ x: proj.x, y: proj.y - 26, text: `+${s.pts}`, life: 0.8, color: s.color });
        snacks.splice(i, 1);
        playTone(740, 0.09, 'sine', 0.09);
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 56 * dt;
      popups[i].life -= dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    updateHud();
  }

  function drawSkyAndHills(atmo) {
    // Sky vertical gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, rgbStr(atmo.skyTop));
    skyGrad.addColorStop(1, rgbStr(atmo.skyBot));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY + 2);

    // Twinkling night stars
    if (atmo.night > 0.25) {
      const starAlpha = Math.min(1, (atmo.night - 0.25) / 0.6);
      stars.forEach((st) => {
        const twinkle = 0.55 + 0.45 * Math.sin(performance.now() * 0.003 + st.phase);
        ctx.fillStyle = `rgba(255, 255, 245, ${(starAlpha * twinkle).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.u * width, st.v * horizonY, st.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Sun & Moon celestial arc
    const p = atmo.phase;
    if (p < 0.62) {
      // Sun rises at 0, peaks at 0.25, sets around 0.58
      const sunNorm = p / 0.62;
      const sunX = width * (0.16 + sunNorm * 0.68);
      const sunY = horizonY - Math.sin(sunNorm * Math.PI) * (horizonY * 0.72) + 8;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 46);
      sunGlow.addColorStop(0, 'rgba(255, 248, 210, 0.98)');
      sunGlow.addColorStop(0.35, 'rgba(255, 193, 7, 0.65)');
      sunGlow.addColorStop(1, 'rgba(255, 87, 34, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF7D6';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Moon arcs across the night sky
      const moonNorm = (p - 0.62) / 0.38;
      const moonX = width * (0.2 + moonNorm * 0.6);
      const moonY = horizonY - Math.sin(moonNorm * Math.PI) * (horizonY * 0.68) + 6;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 34);
      moonGlow.addColorStop(0, 'rgba(224, 247, 250, 0.9)');
      moonGlow.addColorStop(0.45, 'rgba(180, 240, 255, 0.25)');
      moonGlow.addColorStop(1, 'rgba(180, 240, 255, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E0F7FA';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft clouds (brighter in day, tinted at sunset/night)
    const cloudAlpha = Math.max(0.12, 0.72 - atmo.night * 0.55);
    clouds.forEach((c) => {
      const cx = c.u * width;
      const cy = c.v * horizonY;
      ctx.fillStyle = `rgba(255, 255, 255, ${cloudAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.5, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - c.w * 0.22, cy - 5, c.w * 0.28, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + c.w * 0.2, cy - 4, c.w * 0.26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Parallax Hills Layer 1 (Far Ridge)
    const hillShift = (player.lanePos - 1) * -14;
    ctx.fillStyle = rgbStr(atmo.farHill);
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= width + 24; x += 24) {
      const h = Math.sin((x + hillShift * 0.5) * 0.011) * 18 + Math.cos((x + hillShift * 0.5) * 0.023) * 10 + 26;
      ctx.lineTo(x, horizonY - h);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();

    // Parallax Hills Layer 2 (Near Hills)
    ctx.fillStyle = rgbStr(atmo.nearHill);
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= width + 20; x += 20) {
      const h = Math.sin((x + hillShift) * 0.017 + 1.4) * 14 + Math.cos((x + hillShift) * 0.031) * 7 + 16;
      ctx.lineTo(x, horizonY - h);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  function drawPseudo3DRoad(atmo) {
    const segs = 28;
    const centerX = width * 0.5;

    // Alternating ground & asphalt strips from horizon (z=0) to bottom (z=1)
    for (let i = 0; i < segs; i++) {
      const z0 = i / segs;
      const z1 = (i + 1) / segs;
      const p0 = zToP(z0);
      const p1 = zToP(z1);

      const y0 = horizonY + (height - horizonY) * p0;
      const y1 = horizonY + (height - horizonY) * p1;
      const hw0 = roadHalfTop + (roadHalfBot - roadHalfTop) * p0;
      const hw1 = roadHalfTop + (roadHalfBot - roadHalfTop) * p1;

      // Scroll stripes cleanly in 3D depth space
      const band = Math.floor((z0 * 10 - roadPhase * 2) + 100) % 2 === 0;

      // Grass/terrain strip
      ctx.fillStyle = rgbStr(band ? atmo.grassA : atmo.grassB);
      ctx.fillRect(0, y0, width, y1 - y0 + 1);

      // Rumble curb shoulders
      const curbW0 = Math.max(2, hw0 * 0.075);
      const curbW1 = Math.max(3, hw1 * 0.075);
      ctx.fillStyle = band ? '#FFC107' : '#FF5722';
      ctx.beginPath();
      ctx.moveTo(centerX - hw0 - curbW0, y0);
      ctx.lineTo(centerX + hw0 + curbW0, y0);
      ctx.lineTo(centerX + hw1 + curbW1, y1 + 1);
      ctx.lineTo(centerX - hw1 - curbW1, y1 + 1);
      ctx.closePath();
      ctx.fill();

      // Asphalt road polygon
      ctx.fillStyle = rgbStr(band ? atmo.roadA : atmo.roadB);
      ctx.beginPath();
      ctx.moveTo(centerX - hw0, y0);
      ctx.lineTo(centerX + hw0, y0);
      ctx.lineTo(centerX + hw1, y1 + 1);
      ctx.lineTo(centerX - hw1, y1 + 1);
      ctx.closePath();
      ctx.fill();

      // 3-Lane dashed dividers
      if (band) {
        const dashAlpha = 0.65 + atmo.night * 0.25;
        ctx.fillStyle = `rgba(255, 193, 7, ${dashAlpha.toFixed(2)})`;
        const dw0 = Math.max(1, hw0 * 0.015);
        const dw1 = Math.max(1.5, hw1 * 0.015);
        [-1 / 3, 1 / 3].forEach((u) => {
          ctx.beginPath();
          ctx.moveTo(centerX + u * hw0 - dw0, y0);
          ctx.lineTo(centerX + u * hw0 + dw0, y0);
          ctx.lineTo(centerX + u * hw1 + dw1, y1 + 1);
          ctx.lineTo(centerX + u * hw1 - dw1, y1 + 1);
          ctx.closePath();
          ctx.fill();
        });
      }
    }
  }

  function drawRoadsideProp(prop, atmo) {
    if (prop.z < 0.03 || prop.z > 1.08) return;
    const p = zToP(prop.z);
    const y = horizonY + (height - horizonY) * p;
    const halfW = roadHalfTop + (roadHalfBot - roadHalfTop) * p;
    const scale = 0.12 + 0.92 * p;
    const centerX = width * 0.5;

    if (prop.kind === 'lamp') {
      const baseX = centerX + prop.side * (halfW * 1.18);
      const poleH = 108 * scale;
      const armLen = 22 * scale;
      const topY = y - poleH;
      const headX = baseX - prop.side * armLen;

      // Pole
      ctx.strokeStyle = atmo.night > 0.4 ? '#4B5563' : '#6B7280';
      ctx.lineWidth = Math.max(1.5, 4.2 * scale);
      ctx.beginPath();
      ctx.moveTo(baseX, y);
      ctx.lineTo(baseX, topY);
      ctx.lineTo(headX, topY);
      ctx.stroke();

      // Lamp bulb
      const lampOn = atmo.night > 0.25;
      if (lampOn) {
        const glowAlpha = Math.min(0.85, (atmo.night - 0.25) * 1.15);
        // Light cone hitting the road
        const cone = ctx.createRadialGradient(headX, topY, 2 * scale, headX, y, poleH * 0.95);
        cone.addColorStop(0, `rgba(255, 224, 130, ${(glowAlpha * 0.52).toFixed(2)})`);
        cone.addColorStop(1, 'rgba(255, 193, 7, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(headX, topY);
        ctx.lineTo(headX - 38 * scale, y);
        ctx.lineTo(headX + 38 * scale, y);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = lampOn ? '#FFF8D6' : '#CBD5E1';
      ctx.beginPath();
      ctx.arc(headX, topY + 2 * scale, Math.max(1.5, 4.2 * scale), 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // 3D layered tree along highway edge
    const treeX = centerX + prop.side * (halfW * 1.48);
    const ts = scale * prop.treeSize;
    const trunkH = 26 * ts;
    const trunkW = Math.max(2, 8 * ts);

    ctx.fillStyle = atmo.night > 0.6 ? '#2B1D14' : '#5C3A21';
    ctx.fillRect(treeX - trunkW / 2, y - trunkH, trunkW, trunkH);

    const treeCol = rgbStr(atmo.tree);
    const treeTop = y - trunkH;
    // 3 stacked foliage tiers for depth
    [
      { dy: 0, w: 32 * ts, h: 36 * ts },
      { dy: -22 * ts, w: 26 * ts, h: 32 * ts },
      { dy: -42 * ts, w: 18 * ts, h: 26 * ts }
    ].forEach((tier, idx) => {
      ctx.fillStyle = treeCol;
      ctx.beginPath();
      ctx.moveTo(treeX, treeTop + tier.dy - tier.h);
      ctx.lineTo(treeX - tier.w, treeTop + tier.dy);
      ctx.lineTo(treeX + tier.w, treeTop + tier.dy);
      ctx.closePath();
      ctx.fill();
      if (idx === 0 && atmo.night < 0.4) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.moveTo(treeX, treeTop + tier.dy - tier.h);
        ctx.lineTo(treeX, treeTop + tier.dy);
        ctx.lineTo(treeX + tier.w, treeTop + tier.dy);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  function drawSnack(s) {
    const proj = project(s.lane, s.z);
    const bobOffset = Math.sin(s.bob) * 5 * proj.scale;
    const r = Math.max(5, 21 * proj.scale);
    const y = proj.y - r - 4 * proj.scale + bobOffset;

    ctx.save();
    ctx.translate(proj.x, y);

    // Shadow on road
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, proj.y - y, r * 0.9, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing snack badge
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 193, 7, 0.24)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1A1A20';
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, 2.8 * proj.scale);
    ctx.strokeStyle = s.color;
    ctx.stroke();

    if (r >= 10) {
      ctx.fillStyle = s.accent;
      ctx.font = `bold ${Math.max(8, Math.round(11 * proj.scale))}px "Source Code Pro", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, 0, 0);
    }
    ctx.restore();
  }

  function drawObstacle(o, atmo) {
    const proj = project(o.lane, o.z);
    const s = proj.scale;
    const x = proj.x;
    const y = proj.y;

    ctx.save();
    ctx.translate(x, y);

    if (o.kind === 'cone') {
      const cw = 30 * s;
      const ch = 36 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, cw * 0.7, cw * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF5722';
      ctx.beginPath();
      ctx.moveTo(0, -ch);
      ctx.lineTo(-cw * 0.5, 0);
      ctx.lineTo(cw * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFF8E1';
      ctx.beginPath();
      ctx.moveTo(-cw * 0.24, -ch * 0.52);
      ctx.lineTo(cw * 0.24, -ch * 0.52);
      ctx.lineTo(cw * 0.34, -ch * 0.3);
      ctx.lineTo(-cw * 0.34, -ch * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // 3D Rear-facing vehicle silhouette
    const w = (o.kind === 'van' ? 76 : 68) * s;
    const h = (o.kind === 'van' ? 62 : 44) * s;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, w * 0.58, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tires
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-w * 0.48, -10 * s, 10 * s, 12 * s);
    ctx.fillRect(w * 0.48 - 10 * s, -10 * s, 10 * s, 12 * s);

    // Lower bumper & rear body
    ctx.fillStyle = o.body;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h * 0.65, w, h * 0.56, 5 * s);
    ctx.fill();

    // Upper cabin / roof taper for 3D depth
    ctx.fillStyle = o.roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.65);
    ctx.lineTo(-w * 0.32, -h);
    ctx.lineTo(w * 0.32, -h);
    ctx.lineTo(w * 0.42, -h * 0.65);
    ctx.closePath();
    ctx.fill();

    // Rear windshield
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.68);
    ctx.lineTo(-w * 0.27, -h * 0.92);
    ctx.lineTo(w * 0.27, -h * 0.92);
    ctx.lineTo(w * 0.34, -h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Glowing red taillights (brighter at night)
    const tailGlow = 0.65 + atmo.night * 0.35;
    ctx.fillStyle = `rgba(255, 59, 48, ${tailGlow})`;
    ctx.fillRect(-w * 0.44, -h * 0.46, w * 0.2, 6 * s);
    ctx.fillRect(w * 0.24, -h * 0.46, w * 0.2, 6 * s);

    ctx.restore();
  }

  function drawPlayerTruck(atmo) {
    if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) return;

    const proj = project(player.lanePos, 0.88);
    const s = proj.scale;
    const x = proj.x;
    const y = proj.y;
    const w = 88 * s;
    const h = 76 * s;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(player.tilt);

    // 3D Headlight Beams projecting ahead toward horizon (bright at Dusk/Night/Dawn)
    const beamPower = Math.max(0.12, atmo.night * 0.72 + (nitroActive ? 0.2 : 0));
    const beamLen = (nitroActive ? 190 : 145) * s;
    const beam = ctx.createLinearGradient(0, -h * 0.5, 0, -h * 0.5 - beamLen);
    beam.addColorStop(0, `rgba(255, 224, 130, ${beamPower.toFixed(2)})`);
    beam.addColorStop(1, 'rgba(255, 193, 7, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.55);
    ctx.lineTo(-w * 1.15, -h * 0.55 - beamLen);
    ctx.lineTo(w * 1.15, -h * 0.55 - beamLen);
    ctx.lineTo(w * 0.35, -h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, w * 0.62, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nitro exhaust flames
    if (nitroActive) {
      ctx.fillStyle = '#FF5722';
      ctx.beginPath();
      ctx.moveTo(-w * 0.26, -2 * s);
      ctx.lineTo(-w * 0.16, 18 * s + Math.random() * 10 * s);
      ctx.lineTo(-w * 0.06, -2 * s);
      ctx.moveTo(w * 0.06, -2 * s);
      ctx.lineTo(w * 0.16, 18 * s + Math.random() * 10 * s);
      ctx.lineTo(w * 0.26, -2 * s);
      ctx.fill();
    }

    // Rear tires
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-w * 0.5, -13 * s, 13 * s, 15 * s);
    ctx.fillRect(w * 0.5 - 13 * s, -13 * s, 13 * s, 15 * s);

    // 3D Roof perspective top face
    ctx.fillStyle = '#24242C';
    ctx.strokeStyle = '#FFC107';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.85);
    ctx.lineTo(-w * 0.36, -h * 1.12);
    ctx.lineTo(w * 0.36, -h * 1.12);
    ctx.lineTo(w * 0.46, -h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ice-Blue Neon Roof Sign ("HUNGRY ROADSTER")
    ctx.fillStyle = '#0B0B0D';
    ctx.strokeStyle = '#B4F0FF';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath();
    ctx.roundRect(-w * 0.3, -h * 1.07, w * 0.6, h * 0.18, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0F7FA';
    ctx.font = `800 ${Math.max(6, Math.round(7.5 * s))}px "Red Hat Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ROADSTER', 0, -h * 0.98);

    // Rear Food Truck Box (Graffiti Dark Wrap + Amber LED Trim)
    ctx.fillStyle = '#1A1A20';
    ctx.strokeStyle = '#FFC107';
    ctx.lineWidth = Math.max(1.6, 2.4 * s);
    ctx.beginPath();
    ctx.roundRect(-w * 0.48, -h * 0.86, w * 0.96, h * 0.78, 6 * s);
    ctx.fill();
    ctx.stroke();

    // Warm Edison-lit Rear Serving Panel / Graffiti Graphic
    ctx.fillStyle = 'rgba(255, 87, 34, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h * 0.74, w * 0.72, h * 0.34, 4 * s);
    ctx.fill();

    ctx.fillStyle = '#FFC107';
    ctx.font = `900 ${Math.max(7, Math.round(8.5 * s))}px "Red Hat Display", sans-serif`;
    ctx.fillText('WHAT YOU EAT', 0, -h * 0.57);

    // Rear Bumper + Glowing Taillights
    ctx.fillStyle = '#101014';
    ctx.fillRect(-w * 0.46, -h * 0.24, w * 0.92, h * 0.14);

    ctx.fillStyle = '#FF3B30';
    ctx.fillRect(-w * 0.42, -h * 0.33, w * 0.18, 6 * s);
    ctx.fillRect(w * 0.24, -h * 0.33, w * 0.18, 6 * s);

    ctx.fillStyle = '#FFE082';
    ctx.fillRect(-w * 0.14, -h * 0.21, w * 0.28, 6 * s);

    ctx.restore();
  }

  function drawPopups() {
    popups.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / 0.8);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 15px "Source Code Pro", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  }

  function render() {
    const atmo = getAtmosphere(dayPhase);

    ctx.save();
    if (shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
    }

    drawSkyAndHills(atmo);
    drawPseudo3DRoad(atmo);

    // Collect & depth-sort all 3D entities from farthest (low z) to nearest (high z)
    const drawables = [];
    roadsideProps.forEach((p) => drawables.push({ z: p.z, kind: 'prop', data: p }));
    snacks.forEach((s) => drawables.push({ z: s.z, kind: 'snack', data: s }));
    obstacles.forEach((o) => drawables.push({ z: o.z, kind: 'obs', data: o }));
    drawables.push({ z: 0.88, kind: 'player' });

    drawables.sort((a, b) => a.z - b.z);
    drawables.forEach((item) => {
      if (item.kind === 'prop') drawRoadsideProp(item.data, atmo);
      else if (item.kind === 'snack') drawSnack(item.data);
      else if (item.kind === 'obs') drawObstacle(item.data, atmo);
      else if (item.kind === 'player') drawPlayerTruck(atmo);
    });

    drawPopups();
    ctx.restore();
  }

  function loop(ts) {
    if (gameState !== 'running') return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    if (gameState === 'running') {
      rafId = requestAnimationFrame(loop);
    }
  }

  function openGameModal() {
    modal.classList.add('is-open');
    document.body.classList.add('overflow-hidden');
    gameState = 'idle';
    resetGame();
    render();
    showOverlay('idle');
  }

  function closeGameModal() {
    cancelAnimationFrame(rafId);
    rafId = null;
    nitroActive = false;
    gameState = 'idle';
    modal.classList.remove('is-open');
    document.body.classList.remove('overflow-hidden');
  }

  function togglePause() {
    if (gameState === 'running') {
      gameState = 'paused';
      cancelAnimationFrame(rafId);
      updateHud();
      showOverlay('paused');
    } else if (gameState === 'paused') {
      gameState = 'running';
      if (overlayEl) overlayEl.classList.add('hidden');
      updateHud();
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  if (heroCard) {
    heroCard.addEventListener('dblclick', (e) => {
      e.preventDefault();
      openGameModal();
    });
  }
  if (heroSvg) {
    heroSvg.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openGameModal();
    });
  }
  if (launchBtn) {
    launchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openGameModal();
    });
  }

  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (gameState === 'paused') {
        togglePause();
      } else {
        startGame();
      }
    });
  }
  if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
  if (closeBtn) closeBtn.addEventListener('click', closeGameModal);

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      if (soundIcon) soundIcon.textContent = soundOn ? 'volume_up' : 'volume_off';
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeGameModal();
  });

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closeGameModal();
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      steer(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      steer(1);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      nitroActive = true;
    } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (gameState === 'running' || gameState === 'paused') togglePause();
    } else if (e.key === 'Enter' && (gameState === 'idle' || gameState === 'gameover')) {
      e.preventDefault();
      startGame();
    }
  });

  document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      nitroActive = false;
    }
  });

  if (leftBtn) leftBtn.addEventListener('click', () => steer(-1));
  if (rightBtn) rightBtn.addEventListener('click', () => steer(1));

  if (boostBtn) {
    const boostOn = () => { nitroActive = true; };
    const boostOff = () => { nitroActive = false; };
    boostBtn.addEventListener('pointerdown', boostOn);
    boostBtn.addEventListener('pointerup', boostOff);
    boostBtn.addEventListener('pointerleave', boostOff);
    boostBtn.addEventListener('pointercancel', boostOff);
  }

  let touchStartX = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (gameState !== 'running') return;
    touchStartX = e.clientX;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (gameState !== 'running' || touchStartX === null) return;
    const dx = e.clientX - touchStartX;
    if (Math.abs(dx) > 28) {
      steer(dx > 0 ? 1 : -1);
    } else {
      const rect = canvas.getBoundingClientRect();
      steer(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
    }
    touchStartX = null;
  });

  window.addEventListener('resize', () => {
    if (modal.classList.contains('is-open')) {
      resizeCanvas();
      render();
    }
  });
})();
