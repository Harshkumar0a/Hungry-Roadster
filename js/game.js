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

  let width = 600;
  let height = 420;
  let roadLeft = 80;
  let roadWidth = 440;
  let laneWidth = 146;

  let gameState = 'idle'; // 'idle' | 'running' | 'paused' | 'gameover'
  let rafId = null;
  let lastTs = 0;
  let soundOn = true;
  let audioCtx = null;

  let score = 0;
  let snacksCollected = 0;
  let lives = 3;
  let baseSpeed = 280;
  let nitroActive = false;
  let roadScroll = 0;
  let invulnTimer = 0;
  let shakeTimer = 0;
  let spawnTimer = 0;
  let snackTimer = 0.8;

  const player = {
    lane: 1,
    x: 0,
    y: 0,
    tilt: 0,
    w: 44,
    h: 82
  };

  let obstacles = [];
  let snacks = [];
  let popups = [];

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

    const maxRoad = Math.min(width - 28, 480);
    roadWidth = Math.max(240, maxRoad);
    roadLeft = (width - roadWidth) / 2;
    laneWidth = roadWidth / 3;

    player.w = Math.max(34, Math.min(48, laneWidth * 0.44));
    player.h = Math.round(player.w * 1.85);
    player.y = height - player.h * 0.8 - 18;
    if (gameState === 'idle') {
      player.x = laneCenterX(player.lane);
    }
  }

  function laneCenterX(laneIdx) {
    return roadLeft + laneWidth * (laneIdx + 0.5);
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
      const kmh = Math.round((baseSpeed + (nitroActive ? 160 : 0)) * 0.24);
      speedEl.textContent = `${kmh} km/h`;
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
    baseSpeed = 285;
    nitroActive = false;
    roadScroll = 0;
    invulnTimer = 0;
    shakeTimer = 0;
    spawnTimer = 0.65;
    snackTimer = 0.4;
    player.lane = 1;
    player.x = laneCenterX(1);
    player.tilt = 0;
    obstacles = [];
    snacks = [];
    popups = [];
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
      if (overlaySub) overlaySub.textContent = 'Nice night run! Hit Drive Again to beat your Hungry Roadster high score.';
      if (finalStats) {
        finalStats.classList.remove('hidden');
        finalStats.classList.add('flex');
      }
      if (finalScoreEl) finalScoreEl.textContent = String(Math.floor(score));
      if (finalSnacksEl) finalSnacksEl.textContent = String(snacksCollected);
      if (startLabel) startLabel.textContent = 'Drive Again';
    } else {
      if (overlayBadge) overlayBadge.textContent = '3-Lane Night Highway';
      if (overlayTitle) overlayTitle.textContent = 'Ready to Hit the Road?';
      if (overlaySub) {
        overlaySub.innerHTML = 'Switch between the 3 lanes with <span class="text-amber-led font-semibold">← / →</span> (or <span class="text-amber-led font-semibold">A / D</span> / tap), dodge night traffic, and collect Frappuccinos &amp; Burgers for bonus points!';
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
      player.tilt = dir * 0.2;
      playTone(340, 0.05, 'triangle', 0.05);
    }
  }

  function spawnObstacleWave() {
    // Pick 1 or 2 lanes to block, always leaving at least 1 lane open
    const lanes = [0, 1, 2];
    const blockCount = Math.random() < Math.min(0.45, 0.18 + score / 4500) ? 2 : 1;
    const chosen = [];
    for (let i = 0; i < blockCount; i++) {
      const idx = Math.floor(Math.random() * lanes.length);
      chosen.push(lanes.splice(idx, 1)[0]);
    }

    const types = [
      { kind: 'car', color: '#38BDF8', roof: '#0F172A', wScale: 0.42, hScale: 1.7, speedMul: 0.72 },
      { kind: 'taxi', color: '#FF9800', roof: '#1A1400', wScale: 0.42, hScale: 1.7, speedMul: 0.78 },
      { kind: 'van', color: '#A855F7', roof: '#1E1B4B', wScale: 0.46, hScale: 1.9, speedMul: 0.65 },
      { kind: 'cone', color: '#FF5722', roof: '#FFF8E1', wScale: 0.30, hScale: 1.0, speedMul: 1.0 }
    ];

    chosen.forEach((lane) => {
      const t = types[Math.floor(Math.random() * types.length)];
      const w = Math.max(24, laneWidth * t.wScale);
      const h = Math.round(w * t.hScale);
      obstacles.push({
        lane,
        x: laneCenterX(lane),
        y: -h - Math.random() * 24,
        w,
        h,
        kind: t.kind,
        color: t.color,
        roof: t.roof,
        speedMul: t.speedMul
      });
    });
  }

  function spawnSnack() {
    // Choose a lane not immediately blocked near top
    const blockedTop = new Set(obstacles.filter((o) => o.y < 140).map((o) => o.lane));
    const free = [0, 1, 2].filter((l) => !blockedTop.has(l));
    const lane = free.length > 0 ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * 3);

    const items = [
      { label: 'FRAP', pts: 50, color: '#B4F0FF', accent: '#FFC107' },
      { label: 'BRGR', pts: 75, color: '#FFC107', accent: '#FF5722' },
      { label: 'MGGI', pts: 100, color: '#FF5722', accent: '#FFF8E1' }
    ];
    const item = items[Math.floor(Math.random() * items.length)];
    snacks.push({
      lane,
      x: laneCenterX(lane),
      y: -36,
      r: 17,
      pts: item.pts,
      label: item.label,
      color: item.color,
      accent: item.accent,
      bob: Math.random() * Math.PI * 2
    });
  }

  function update(dt) {
    baseSpeed = Math.min(620, 285 + score * 0.045);
    const activeSpeed = baseSpeed + (nitroActive ? 175 : 0);
    roadScroll = (roadScroll + activeSpeed * dt) % 64;

    // Score ticks up as the food truck drives
    score += (activeSpeed * dt) * 0.085;

    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    // Smooth lane steering
    const targetX = laneCenterX(player.lane);
    player.x += (targetX - player.x) * Math.min(1, dt * 15);
    player.tilt += (0 - player.tilt) * Math.min(1, dt * 10);

    // Spawn obstacles & snacks
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacleWave();
      const minGap = Math.max(0.55, 1.35 - (baseSpeed - 285) / 520);
      spawnTimer = minGap + Math.random() * 0.45;
    }

    snackTimer -= dt;
    if (snackTimer <= 0) {
      spawnSnack();
      snackTimer = 1.15 + Math.random() * 0.9;
    }

    // Update obstacles + collision
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.y += activeSpeed * o.speedMul * dt;

      if (o.y - o.h / 2 > height + 40) {
        obstacles.splice(i, 1);
        continue;
      }

      if (invulnTimer <= 0) {
        const hitX = Math.abs(player.x - o.x) < (player.w + o.w) * 0.38;
        const hitY = Math.abs(player.y - o.y) < (player.h + o.h) * 0.38;
        if (hitX && hitY) {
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
      s.y += activeSpeed * 0.92 * dt;
      s.bob += dt * 6;

      if (s.y - s.r > height + 30) {
        snacks.splice(i, 1);
        continue;
      }

      const hitX = Math.abs(player.x - s.x) < player.w * 0.55 + s.r;
      const hitY = Math.abs(player.y - s.y) < player.h * 0.48 + s.r;
      if (hitX && hitY) {
        score += s.pts;
        snacksCollected += 1;
        popups.push({ x: s.x, y: s.y - 10, text: `+${s.pts}`, life: 0.75, color: s.color });
        snacks.splice(i, 1);
        playTone(740, 0.09, 'sine', 0.09);
      }
    }

    // Update floating popups
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 52 * dt;
      popups[i].life -= dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    updateHud();
  }

  function drawRoad() {
    // Dark asphalt night backdrop
    ctx.fillStyle = '#08080A';
    ctx.fillRect(0, 0, width, height);

    // Roadside shoulder ambient glow
    const gradL = ctx.createLinearGradient(roadLeft - 30, 0, roadLeft, 0);
    gradL.addColorStop(0, 'rgba(255, 193, 7, 0)');
    gradL.addColorStop(1, 'rgba(255, 193, 7, 0.16)');
    ctx.fillStyle = gradL;
    ctx.fillRect(Math.max(0, roadLeft - 30), 0, 30, height);

    const gradR = ctx.createLinearGradient(roadLeft + roadWidth, 0, roadLeft + roadWidth + 30, 0);
    gradR.addColorStop(0, 'rgba(255, 193, 7, 0.16)');
    gradR.addColorStop(1, 'rgba(255, 193, 7, 0)');
    ctx.fillStyle = gradR;
    ctx.fillRect(roadLeft + roadWidth, 0, 30, height);

    // Main 3-lane highway asphalt
    ctx.fillStyle = '#141418';
    ctx.fillRect(roadLeft, 0, roadWidth, height);

    // Outer amber LED edge rails
    ctx.fillStyle = '#FFC107';
    ctx.fillRect(roadLeft, 0, 4, height);
    ctx.fillRect(roadLeft + roadWidth - 4, 0, 4, height);

    // Moving dashed dividers between the 3 lanes
    ctx.strokeStyle = 'rgba(255, 193, 7, 0.72)';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 36]);
    ctx.lineDashOffset = -roadScroll;

    for (let lane = 1; lane <= 2; lane++) {
      const lx = roadLeft + laneWidth * lane;
      ctx.beginPath();
      ctx.moveTo(lx, -64);
      ctx.lineTo(lx, height + 64);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawSnack(s) {
    const bobY = s.y + Math.sin(s.bob) * 3;
    ctx.save();
    ctx.translate(s.x, bobY);

    // Glowing badge halo
    ctx.beginPath();
    ctx.arc(0, 0, s.r + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 193, 7, 0.18)';
    ctx.fill();

    // Inner coin/cup badge
    ctx.beginPath();
    ctx.arc(0, 0, s.r, 0, Math.PI * 2);
    ctx.fillStyle = '#1A1A20';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = s.color;
    ctx.stroke();

    ctx.fillStyle = s.accent;
    ctx.font = 'bold 10px "Source Code Pro", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.label, 0, 0);
    ctx.restore();
  }

  function drawObstacle(o) {
    ctx.save();
    ctx.translate(o.x, o.y);

    if (o.kind === 'cone') {
      // Traffic cone / glowing barricade
      ctx.fillStyle = '#FF5722';
      ctx.beginPath();
      ctx.arc(0, 0, o.w * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF8E1';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#FFF8E1';
      ctx.beginPath();
      ctx.arc(0, 0, o.w * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(-o.w / 2 - 2, -o.h / 2 + 4, o.w + 4, o.h, 8);
    ctx.fill();

    // Vehicle body
    ctx.fillStyle = '#1A1A20';
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 8);
    ctx.fill();
    ctx.stroke();

    // Roof / Windshield
    ctx.fillStyle = o.roof;
    ctx.beginPath();
    ctx.roundRect(-o.w * 0.34, -o.h * 0.22, o.w * 0.68, o.h * 0.44, 5);
    ctx.fill();

    // Taillights (facing player)
    ctx.fillStyle = '#FF5722';
    ctx.fillRect(-o.w * 0.36, o.h * 0.42, o.w * 0.22, 4);
    ctx.fillRect(o.w * 0.14, o.h * 0.42, o.w * 0.22, 4);

    ctx.restore();
  }

  function drawPlayerTruck() {
    if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt);

    const w = player.w;
    const h = player.h;

    // Headlight beams ahead (-Y)
    const beamLen = nitroActive ? 130 : 95;
    const beam = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - beamLen);
    beam.addColorStop(0, 'rgba(255, 224, 130, 0.55)');
    beam.addColorStop(1, 'rgba(255, 193, 7, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-w * 0.38, -h / 2);
    ctx.lineTo(-w * 0.85, -h / 2 - beamLen);
    ctx.lineTo(w * 0.85, -h / 2 - beamLen);
    ctx.lineTo(w * 0.38, -h / 2);
    ctx.closePath();
    ctx.fill();

    // Nitro exhaust flames
    if (nitroActive) {
      ctx.fillStyle = '#FF5722';
      ctx.beginPath();
      ctx.moveTo(-w * 0.24, h / 2);
      ctx.lineTo(0, h / 2 + 18 + Math.random() * 10);
      ctx.lineTo(w * 0.24, h / 2);
      ctx.closePath();
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 3, -h / 2 + 4, w + 6, h, 9);
    ctx.fill();

    // Rear kitchen box
    ctx.fillStyle = '#1A1A20';
    ctx.strokeStyle = '#FFC107';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h * 0.22, w, h * 0.72, 7);
    ctx.fill();
    ctx.stroke();

    // Graffiti orange accent stripe
    ctx.fillStyle = 'rgba(255, 87, 34, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h * 0.14, w * 0.72, h * 0.52, 4);
    ctx.fill();

    // Ice-blue neon roof sign
    ctx.fillStyle = '#0E0E10';
    ctx.strokeStyle = '#B4F0FF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-w * 0.26, -h * 0.04, w * 0.52, h * 0.26, 3);
    ctx.fill();
    ctx.stroke();

    // Front cab
    ctx.fillStyle = '#141418';
    ctx.strokeStyle = '#FFC107';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-w * 0.44, -h / 2, w * 0.88, h * 0.3, 8);
    ctx.fill();
    ctx.stroke();

    // Windshield
    ctx.fillStyle = '#B4F0FF';
    ctx.beginPath();
    ctx.roundRect(-w * 0.3, -h * 0.42, w * 0.6, h * 0.12, 3);
    ctx.fill();

    // Headlight bulbs
    ctx.fillStyle = '#FFF8E1';
    ctx.beginPath();
    ctx.arc(-w * 0.28, -h / 2 + 3, 3, 0, Math.PI * 2);
    ctx.arc(w * 0.28, -h / 2 + 3, 3, 0, Math.PI * 2);
    ctx.fill();

    // Taillights
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.arc(-w * 0.3, h / 2 - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(w * 0.3, h / 2 - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPopups() {
    popups.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / 0.75);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 14px "Source Code Pro", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  }

  function render() {
    ctx.save();
    if (shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    }
    drawRoad();
    snacks.forEach(drawSnack);
    obstacles.forEach(drawObstacle);
    drawPlayerTruck();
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

  // Trigger: Double-click on Hero Food Truck (or tap helper pill)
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

  // Keyboard Controls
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

  // Touch / Mouse Buttons & Canvas Swipe/Tap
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
