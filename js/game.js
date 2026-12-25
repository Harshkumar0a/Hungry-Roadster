(function () {
  'use strict';

  var modal = document.getElementById('truck-game-modal');
  var heroCard = document.getElementById('hero-truck-card');
  var heroSvg = document.getElementById('hero-truck-svg');
  var launchBtn = document.getElementById('hero-game-launch-btn');
  var canvas = document.getElementById('roadster-game-canvas');
  if (!modal || !canvas) return;

  var ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  // HUD & Overlay Elements
  var ui = {
    money: document.getElementById('dash-money'),
    burgers: document.getElementById('dash-burgers'),
    shakes: document.getElementById('dash-shakes'),
    speed: document.getElementById('dash-speed'),
    stage: document.getElementById('dash-stage'),
    score: document.getElementById('dash-score'),
    best: document.getElementById('dash-best'),
    hull: document.getElementById('dash-hull'),
    camBtn: document.getElementById('dash-camera-btn'),
    camLabel: document.getElementById('dash-camera-label'),
    camThumbBtn: document.getElementById('dash-cam-thumb-btn'),
    camThumbLabel: document.getElementById('dash-cam-thumb-label'),
    pauseBtn: document.getElementById('dash-pause-btn'),
    pauseIcon: document.getElementById('dash-pause-icon'),
    muteBtn: document.getElementById('dash-mute-btn'),
    muteIcon: document.getElementById('dash-mute-icon'),
    closeBtn: document.getElementById('dash-close-btn'),
    overlay: document.getElementById('dash-overlay'),
    overlayBadge: document.getElementById('dash-overlay-badge'),
    overlayTitle: document.getElementById('dash-overlay-title'),
    overlaySub: document.getElementById('dash-overlay-subtitle'),
    assetStatus: document.getElementById('dash-asset-status'),
    titleArt: document.getElementById('dash-title-art'),
    overlayBest: document.getElementById('dash-overlay-best'),
    overlayMoney: document.getElementById('dash-overlay-money'),
    overlayBurgers: document.getElementById('dash-overlay-burgers'),
    overlayShakes: document.getElementById('dash-overlay-shakes'),
    modeFppBtn: document.getElementById('dash-mode-fpp-btn'),
    modeTopBtn: document.getElementById('dash-mode-top-btn'),
    startBtn: document.getElementById('dash-start-btn'),
    startLabel: document.getElementById('dash-start-label'),
    leftBtn: document.getElementById('dash-left-btn'),
    rightBtn: document.getElementById('dash-right-btn'),
    boostBtn: document.getElementById('dash-boost-btn'),
    brakeBtn: document.getElementById('dash-brake-btn')
  };

  // =========================================================================
  // 1. EXACT ASSET CONFIG, ENCODEURI PRELOADER & SNAKE_CASE FALLBACK MAP
  // =========================================================================
  var ASSET_BASE = './Game assets/';
  var ASSET_SPECS = [
    { key: 'drone', file: 'Delivery Drone + Food Drop Beam.png', alias: 'delivery_drone_food_drop_beam.png' },
    { key: 'cockpit', file: 'First-Person Cockpit Overlay (Center Transparent).png', alias: 'first_person_cockpit_overlay_center_transparent.png' },
    { key: 'vanBack', file: 'Food Van (2.5D Back View - Player Vehicle).png', alias: 'food_van_2_5d_back_view_player_vehicle.png' },
    { key: 'vanTop', file: 'Food Van (Top-Down View - Top Mode).png', alias: 'food_van_top_down_view_top_mode.png' },
    { key: 'titleArt', file: 'Game Title  Welcome Menu Screen.png', alias: 'game_title_welcome_menu_screen.png' },
    { key: 'horizonGlow', file: 'Horizon Glow & Alien Atmospheric Haze.png', alias: 'horizon_glow_alien_atmospheric_haze.png' },
    { key: 'speedLines', file: 'Optical Speed Lines & Warp Overlay.png', alias: 'optical_speed_lines_warp_overlay.png' },
    { key: 'parallaxBg', file: 'Parallax Background (Alien Planet Landscape with 2 Moons).png', alias: 'parallax_background_alien_planet_landscape_with_2_moons.png' },
    { key: 'pickupBurst', file: 'Reward Pickup Burst & Combo Sprite Sheet.png', alias: 'reward_pickup_burst_combo_sprite_sheet.png' },
    { key: 'rewardsSheet', file: 'Rewards & Collectibles Sprite Sheet (Burger, Shake, Money).png', alias: 'rewards_collectibles_sprite_sheet_burger_shake_money.png' },
    { key: 'roadPack', file: 'Road Textures, Barriers & Obstacles Pack.png', alias: 'road_textures_barriers_obstacles_pack.png' },
    { key: 'billboards', file: 'Roadside Billboards & Hungry Roadster Ads.png', alias: 'roadside_billboards_hungry_roadster_ads.png' },
    { key: 'steeringWheel', file: 'Steering Wheel & Driver Hands States (Sprite Sheet).png', alias: 'steering_wheel_driver_hands_states_sprite_sheet.png' },
    { key: 'windshieldGlare', file: 'Windshield Optical Glare, Spores & Dust.png', alias: 'windshield_optical_glare_spores_dust.png' }
  ];

  // Exact verified sprite rectangles inside the 1344x756 sprite sheets
  var SPRITES = {
    steering: {
      neutral: { sx: 25, sy: 215, sw: 413, sh: 362 },
      left: { sx: 485, sy: 215, sw: 394, sh: 362 },
      right: { sx: 906, sy: 215, sw: 400, sh: 362 }
    },
    rewards: {
      burger: [
        { sx: 77, sy: 35, sw: 181, sh: 193 },
        { sx: 414, sy: 32, sw: 181, sh: 197 },
        { sx: 749, sy: 34, sw: 181, sh: 193 },
        { sx: 1064, sy: 21, sw: 220, sh: 224 }
      ],
      shake: [
        { sx: 99, sy: 271, sw: 132, sh: 219 },
        { sx: 435, sy: 271, sw: 132, sh: 219 },
        { sx: 776, sy: 271, sw: 127, sh: 219 },
        { sx: 1072, sy: 265, sw: 202, sh: 235 }
      ],
      money: [
        { sx: 85, sy: 545, sw: 197, sh: 183 },
        { sx: 427, sy: 545, sw: 184, sh: 183 },
        { sx: 824, sy: 546, sw: 97, sh: 167 },
        { sx: 1069, sy: 530, sw: 221, sh: 207 }
      ]
    },
    bursts: {
      burger: [{ sx: 62, sy: 100, sw: 245, sh: 226 }, { sx: 56, sy: 424, sw: 260, sh: 260 }],
      money: [{ sx: 384, sy: 90, sw: 253, sh: 233 }, { sx: 381, sy: 429, sw: 258, sh: 249 }],
      shake: [{ sx: 710, sy: 89, sw: 255, sh: 240 }, { sx: 701, sy: 426, sw: 268, sh: 257 }],
      combo: [{ sx: 1037, sy: 91, sw: 241, sh: 245 }, { sx: 1016, sy: 413, sw: 283, sh: 283 }]
    },
    vanBack: {
      straight: { sx: 52, sy: 184, sw: 258, sh: 368 },
      left: { sx: 356, sy: 183, sw: 296, sh: 372 },
      right: { sx: 692, sy: 182, sw: 296, sh: 372 },
      boost: { sx: 1012, sy: 185, sw: 300, sh: 470 }
    },
    vanTop: {
      left: { sx: 84, sy: 113, sw: 334, sh: 552 },
      straight: { sx: 537, sy: 110, sw: 271, sh: 534 },
      right: { sx: 927, sy: 113, sw: 333, sh: 552 }
    },
    drone: {
      full: { sx: 246, sy: 58, sw: 856, sh: 652 }
    },
    billboards: {
      towerLeft: { sx: 41, sy: 31, sw: 515, sh: 689, scaleW: 0.82 },
      pylonRight: { sx: 1035, sy: 59, sw: 271, sh: 413, scaleW: 0.56 },
      ufoDiner: { sx: 585, sy: 403, sw: 235, sh: 319, scaleW: 0.54 },
      holoBurger: { sx: 951, sy: 375, sw: 75, sh: 135, scaleW: 0.22 },
      holoShake: { sx: 1031, sy: 411, sw: 73, sh: 135, scaleW: 0.22 }
    },
    obstacles: {
      botOrange: { sx: 517, sy: 533, sw: 135, sh: 163, scaleW: 0.28 },
      botAlert: { sx: 667, sy: 537, sw: 135, sh: 161, scaleW: 0.28 },
      botCube: { sx: 835, sy: 537, sw: 93, sh: 163, scaleW: 0.24 },
      crystalRed: { sx: 273, sy: 523, sw: 93, sh: 97, scaleW: 0.24 },
      crystalPurple: { sx: 275, sy: 635, sw: 91, sh: 87, scaleW: 0.24 },
      barricade: { sx: 1199, sy: 289, sw: 107, sh: 107, scaleW: 0.28 },
      cone: { sx: 1111, sy: 293, sw: 67, sh: 97, scaleW: 0.19 },
      spikeStrip: { sx: 963, sy: 531, sw: 103, sh: 87, scaleW: 0.27 }
    },
    props: {
      boostCyan: { sx: 35, sy: 305, sw: 131, sh: 79 },
      boostPink: { sx: 35, sy: 411, sw: 131, sh: 79 },
      warpRing: { sx: 187, sy: 305, sw: 117, sh: 75 },
      startArchA: { sx: 701, sy: 37, sw: 177, sh: 145 },
      startArchB: { sx: 903, sy: 37, sw: 177, sh: 145 },
      turnLeft: { sx: 465, sy: 51, sw: 89, sh: 103 },
      turnRight: { sx: 579, sy: 53, sw: 89, sh: 103 },
      mile10: { sx: 1113, sy: 45, sw: 45, sh: 87 },
      mile15: { sx: 1115, sy: 155, sw: 45, sh: 111 },
      mile20Blue: { sx: 1179, sy: 45, sw: 57, sh: 221 },
      mile20Pink: { sx: 1249, sy: 45, sw: 61, sh: 221 },
      desertRock: { sx: 35, sy: 531, sw: 103, sh: 89 },
      desertCrater: { sx: 155, sy: 547, sw: 93, sh: 67 },
      desertSpikes: { sx: 391, sy: 527, sw: 91, sh: 93 },
      desertCrystals: { sx: 387, sy: 635, sw: 97, sh: 87 }
    }
  };

  var assets = {};
  var assetMetrics = { total: ASSET_SPECS.length, loaded: 0, fallback: 0, pending: ASSET_SPECS.length };

  function updateAssetStatusBadge() {
    if (!ui.assetStatus) return;
    if (assetMetrics.pending > 0) {
      ui.assetStatus.textContent = 'Assets: ' + assetMetrics.loaded + '/' + assetMetrics.total + ' Loaded (' + assetMetrics.fallback + ' Fallback)';
    } else {
      ui.assetStatus.textContent = assetMetrics.loaded + '/' + assetMetrics.total + ' Assets Loaded \u2022 ' + assetMetrics.fallback + ' Fallback';
    }
  }

  function preloadAssets() {
    ASSET_SPECS.forEach(function (spec) {
      var record = {
        key: spec.key,
        file: spec.file,
        alias: spec.alias,
        primarySrc: encodeURI(ASSET_BASE + spec.file),
        aliasSrc: encodeURI(ASSET_BASE + spec.alias),
        resolvedSrc: '',
        status: 'loading',
        img: null
      };
      assets[spec.key] = record;

      var img = new Image();
      var triedAlias = false;

      img.onload = function () {
        if (record.status !== 'loading') return;
        record.status = 'loaded';
        record.resolvedSrc = triedAlias ? record.aliasSrc : record.primarySrc;
        record.img = img;
        assetMetrics.loaded += 1;
        assetMetrics.pending = Math.max(0, assetMetrics.pending - 1);
        updateAssetStatusBadge();
        if (spec.key === 'titleArt' && ui.titleArt) {
          ui.titleArt.src = record.resolvedSrc;
        }
      };

      img.onerror = function () {
        if (!triedAlias && spec.alias) {
          triedAlias = true;
          img.src = record.aliasSrc;
          return;
        }
        if (record.status !== 'loading') return;
        record.status = 'fallback';
        record.img = null;
        assetMetrics.fallback += 1;
        assetMetrics.pending = Math.max(0, assetMetrics.pending - 1);
        updateAssetStatusBadge();
      };

      img.src = record.primarySrc;
    });
    updateAssetStatusBadge();
  }

  function assetReady(key) {
    var rec = assets[key];
    return !!(rec && rec.status === 'loaded' && rec.img && rec.img.naturalWidth > 0);
  }

  // Safe image region helper with integer pixel-alignment (zero sub-pixel shimmer)
  function drawSpriteBox(key, box, dx, dy, dw, dh, alpha) {
    if (!assetReady(key)) return false;
    var prevAlpha = ctx.globalAlpha;
    if (alpha !== undefined) ctx.globalAlpha = prevAlpha * alpha;
    ctx.drawImage(
      assets[key].img,
      box.sx,
      box.sy,
      box.sw,
      box.sh,
      Math.round(dx),
      Math.round(dy),
      Math.max(1, Math.round(dw)),
      Math.max(1, Math.round(dh))
    );
    if (alpha !== undefined) ctx.globalAlpha = prevAlpha;
    return true;
  }

  // =========================================================================
  // 2. CLEAN PERSISTENCE (MIGRATE STALE KEY -> VERSIONED INTERSTELLAR STORE)
  // =========================================================================
  var STORE_KEY = 'hungryRoadsterInterstellarDash_v1';
  var saveStore = { bestScore: 0, totalMoney: 0, totalBurgers: 0, totalShakes: 0 };

  function loadPersistence() {
    try {
      var legacyRaw = localStorage.getItem('hungryRoadsterHighScore');
      var legacyBest = legacyRaw ? Number(legacyRaw) || 0 : 0;
      if (legacyRaw !== null) localStorage.removeItem('hungryRoadsterHighScore');

      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          saveStore.bestScore = Math.max(legacyBest, Number(parsed.bestScore) || 0);
          saveStore.totalMoney = Math.max(0, Number(parsed.totalMoney) || 0);
          saveStore.totalBurgers = Math.max(0, Number(parsed.totalBurgers) || 0);
          saveStore.totalShakes = Math.max(0, Number(parsed.totalShakes) || 0);
        }
      } else if (legacyBest > 0) {
        saveStore.bestScore = legacyBest;
        persistStore();
      }
    } catch (e) { }
  }

  function persistStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(saveStore));
    } catch (e) { }
  }

  // =========================================================================
  // 3. WEB AUDIO API SYNTHESIZER (UNLOCKED ON FIRST GESTURE)
  // =========================================================================
  var soundEnabled = true;
  var vanLightsOn = true;
  var audioCtx = null;

  function syncCarriedPreferences() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var pLights = params.get('lights');
      var pSfx = params.get('sfx');
      if (pLights === 'off' || pLights === 'on') {
        vanLightsOn = pLights === 'on';
      } else {
        vanLightsOn = localStorage.getItem('hungryRoadsterLights') !== 'off';
      }
      if (pSfx === 'off' || pSfx === 'on') {
        soundEnabled = pSfx === 'on';
      } else {
        soundEnabled = localStorage.getItem('hungryRoadsterSfx') !== 'off';
      }
    } catch (e) { }
    if (ui.muteIcon) ui.muteIcon.textContent = soundEnabled ? 'volume_up' : 'volume_off';
  }

  function ensureAudio() {
    if (!soundEnabled) return null;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () { });
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freqStart, freqEnd, dur, type, vol) {
    var ac = ensureAudio();
    if (!ac) return;
    try {
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      gain.gain.setValueAtTime(vol || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) { }
  }

  var sfx = {
    money: function () {
      playTone(880, 1420, 0.09, 'sine', 0.085);
      setTimeout(function () { playTone(1318, 1760, 0.11, 'triangle', 0.07); }, 55);
    },
    burger: function () {
      playTone(340, 620, 0.12, 'sawtooth', 0.06);
      setTimeout(function () { playTone(520, 780, 0.14, 'triangle', 0.075); }, 65);
    },
    shake: function () {
      playTone(620, 1180, 0.14, 'sine', 0.08);
      setTimeout(function () { playTone(930, 1560, 0.12, 'sine', 0.065); }, 50);
    },
    drone: function () {
      playTone(440, 1280, 0.18, 'triangle', 0.09);
      setTimeout(function () { playTone(740, 1680, 0.22, 'sine', 0.08); }, 70);
    },
    boost: function () {
      playTone(170, 540, 0.18, 'sawtooth', 0.07);
    },
    crash: function () {
      playTone(190, 48, 0.28, 'sawtooth', 0.13);
      playTone(120, 42, 0.22, 'square', 0.08);
    },
    stageUp: function () {
      playTone(523, 659, 0.12, 'triangle', 0.09);
      setTimeout(function () { playTone(659, 784, 0.12, 'triangle', 0.09); }, 90);
      setTimeout(function () { playTone(784, 1046, 0.22, 'sine', 0.1); }, 180);
    },
    camSwap: function () {
      playTone(420, 840, 0.09, 'sine', 0.06);
    }
  };

  // =========================================================================
  // 4. CIRCULAR PSEUDO-3D TRACK, ROAD SEGMENTS & POOLED ENTITIES
  // =========================================================================
  var SEG_LEN = 200;
  var SEG_COUNT = 360;
  var TRACK_LEN = SEG_LEN * SEG_COUNT;
  var LANES = [-0.64, 0, 0.64];
  var DRAW_DISTANCE = 100;

  // Tuned Car-Seat First-Person Perspective (Lower eye height + Wide FOV + Wide 3-Lane Highway)
  var ROAD_WIDTH = 2550; // World units across 3 lanes (extended highway width)
  var CAMERA_HEIGHT = 620; // Seated sports/van eye height (lowered from tall truck)
  var CAMERA_FOV_DEG = 106;
  var CAMERA_DEPTH = 1 / Math.tan((CAMERA_FOV_DEG * 0.5) * (Math.PI / 180)); // ~0.754

  var segments = [];
  var roadDecors = [];

  function buildTrack() {
    segments.length = 0;
    roadDecors.length = 0;

    for (var i = 0; i < SEG_COUNT; i++) {
      var phase = (i / SEG_COUNT) * Math.PI * 2;
      // Gentle, broad highway bends with long straightaways (easy to read & steer)
      var curve = 0;
      if (i > 36 && i < 86) curve = 0.0024 * Math.sin(((i - 36) / 50) * Math.PI);
      else if (i >= 120 && i < 176) curve = -0.0028 * Math.sin(((i - 120) / 56) * Math.PI);
      else if (i >= 215 && i < 265) curve = 0.0022 * Math.sin(((i - 215) / 50) * Math.PI);
      else if (i >= 295 && i < 340) curve = -0.002 * Math.sin(((i - 295) / 45) * Math.PI);

      var hill = Math.sin(phase * 2.0) * 0.14;

      var darkBand = Math.floor(i / 2) % 2 === 1;
      var finishBand = i < 4;

      segments.push({
        index: i,
        z: i * SEG_LEN,
        curve: curve,
        y: hill,
        dark: darkBand,
        finish: finishBand
      });

      // Symmetrically aligned roadside cadence along perspective vanishing lines:
      // 1. Overhead Start/Checkpoint Arch spanning all 3 lanes every 90 segments
      if (i === 7 || i === 97 || i === 187 || i === 277) {
        roadDecors.push({
          segIndex: i,
          type: 'arch',
          sheet: 'roadPack',
          propKey: (i % 180 === 7) ? 'startArchA' : 'startArchB',
          side: 0,
          offsetMult: 0,
          scaleW: 2.34,
          footAnchor: 0.96,
          topFriendly: true
        });
      }

      // 2. Facing-correct Hungry Roadster billboards spaced cleanly every 22 segments (zero overlap/clipping)
      if (i % 22 === 15) {
        var bSlot = ((i - 15) / 22) | 0;
        if (bSlot % 3 === 0) {
          roadDecors.push({
            segIndex: i,
            type: 'billboard',
            sheet: 'billboards',
            propKey: 'towerLeft',
            side: -1,
            offsetMult: 1.24,
            scaleW: 0.50,
            footAnchor: 0.93,
            topFriendly: false
          });
        } else if (bSlot % 3 === 1) {
          roadDecors.push({
            segIndex: i,
            type: 'billboard',
            sheet: 'billboards',
            propKey: 'pylonRight',
            side: 1,
            offsetMult: 1.24,
            scaleW: 0.34,
            footAnchor: 0.95,
            topFriendly: false
          });
        } else {
          roadDecors.push({
            segIndex: i,
            type: 'billboard',
            sheet: 'billboards',
            propKey: 'ufoDiner',
            side: 1,
            offsetMult: 1.24,
            scaleW: 0.34,
            footAnchor: 0.96,
            topFriendly: false
          });
        }
      }

      // 3. Paired left/right Holo Pedestals & Mile Pylons on dedicated non-billboard Z-bands
      if (i % 22 === 4) {
        var pairIdx = ((i - 4) / 22) | 0;
        var leftPed = pairIdx % 2 === 0 ? 'holoBurger' : 'holoShake';
        var rightPed = pairIdx % 2 === 0 ? 'holoShake' : 'holoBurger';
        roadDecors.push({
          segIndex: i, type: 'pedestal', sheet: 'billboards', propKey: leftPed,
          side: -1, offsetMult: 1.2, scaleW: 0.15, footAnchor: 0.95, topFriendly: true
        });
        roadDecors.push({
          segIndex: i, type: 'pedestal', sheet: 'billboards', propKey: rightPed,
          side: 1, offsetMult: 1.2, scaleW: 0.15, footAnchor: 0.95, topFriendly: true
        });
      } else if (i % 22 === 11) {
        var mKey = (i % 44 === 11) ? 'mile20Blue' : 'mile20Pink';
        roadDecors.push({
          segIndex: i, type: 'pylon', sheet: 'roadPack', propKey: mKey,
          side: -1, offsetMult: 1.2, scaleW: 0.10, footAnchor: 0.97, topFriendly: true
        });
        roadDecors.push({
          segIndex: i, type: 'pylon', sheet: 'roadPack', propKey: mKey,
          side: 1, offsetMult: 1.2, scaleW: 0.10, footAnchor: 0.97, topFriendly: true
        });
      }

      // 4. Outer desert flora, alien crystals & craters cleanly aligned off the shoulder
      if (i % 10 === 2) {
        var dKeys = ['desertRock', 'desertCrater', 'desertCrystals', 'desertSpikes'];
        var dkL = dKeys[(i / 10) % dKeys.length | 0];
        var dkR = dKeys[((i / 10) + 2) % dKeys.length | 0];
        roadDecors.push({
          segIndex: i, type: 'desert', sheet: 'roadPack', propKey: dkL,
          side: -1, offsetMult: 1.56, scaleW: 0.21, footAnchor: 0.96, topFriendly: true
        });
        roadDecors.push({
          segIndex: i, type: 'desert', sheet: 'roadPack', propKey: dkR,
          side: 1, offsetMult: 1.56, scaleW: 0.21, footAnchor: 0.96, topFriendly: true
        });
      }
    }
  }

  // Object Pool Factory (Zero per-frame GC allocation)
  function createPool(size, factory) {
    var items = new Array(size);
    for (var i = 0; i < size; i++) {
      items[i] = factory(i);
      items[i].active = false;
    }
    return {
      items: items,
      acquire: function () {
        for (var j = 0; j < items.length; j++) {
          if (!items[j].active) {
            items[j].active = true;
            return items[j];
          }
        }
        return null;
      },
      clear: function () {
        for (var j = 0; j < items.length; j++) {
          items[j].active = false;
        }
      }
    };
  }

  var rewardPool = createPool(64, function () {
    return { active: false, z: 0, laneX: 0, kind: 'burger', bobPhase: 0 };
  });
  var obstaclePool = createPool(40, function () {
    return { active: false, z: 0, laneX: 0, kind: 'botOrange', isBoostPad: false, speedOffset: 0 };
  });
  var dronePool = createPool(6, function () {
    return { active: false, z: 0, laneX: 0, swayPhase: 0, dropped: false };
  });
  var burstPool = createPool(28, function () {
    return { active: false, z: 0, laneX: 0, sxNorm: 0.5, syNorm: 0.5, kind: 'burger', age: 0, maxAge: 0.55, text: '' };
  });

  // =========================================================================
  // 5. GAME STATE & ENGINE VARIABLES
  // =========================================================================
  var STAGES = [
    { name: 'Neon Crater Orbit', skyTint: 'rgba(56, 189, 248, 0.08)', roadAccent: '#22d3ee', minDist: 0 },
    { name: 'Twin-Moon Canyon', skyTint: 'rgba(232, 121, 249, 0.12)', roadAccent: '#e879f9', minDist: 18000 },
    { name: 'Hyperdrive Delivery', skyTint: 'rgba(251, 191, 36, 0.12)', roadAccent: '#fbbf24', minDist: 42000 },
    { name: 'Interstellar Warp', skyTint: 'rgba(167, 139, 250, 0.16)', roadAccent: '#a78bfa', minDist: 72000 }
  ];

  var OBSTACLE_KEYS = ['botOrange', 'botAlert', 'botCube', 'crystalRed', 'crystalPurple', 'barricade', 'cone', 'spikeStrip'];

  var gameState = 'title'; // 'title' | 'running' | 'paused' | 'gameover'
  var cameraMode = 'fpp';  // 'fpp' | 'top'
  var camTransition = 0;   // > 0 shows brief camera swap holographic effect

  var canvasW = 800;
  var canvasH = 500;
  var dpr = 1;
  var rafId = null;
  var lastTime = 0;

  var trackZ = 0;
  var totalDistance = 0;
  var convoyZ = 2400; // Pace/Convoy 2.5D Food Van ahead on track
  var convoyX = 0;
  var skyOffset = 0;

  var playerX = 0;        // -0.9 .. +0.9
  var playerVx = 0;
  var steerState = 0;     // -1 .. +1 smoothed visual steering
  var speed = 0;          // world units / sec (0 .. 11800)
  var boostEnergy = 100;  // 0 .. 100
  var padBoostTimer = 0;
  var invulnTimer = 0;
  var shakeTimer = 0;

  var score = 0;
  var moneyCount = 0;
  var burgerCount = 0;
  var shakeCount = 0;
  var hull = 3;
  var stage = 1;
  var combo = 1;
  var comboTimer = 0;
  var animClock = 0;

  var spawnDistAccum = 0;
  var droneDistAccum = 0;

  // Input state (multi-touch + keyboard + drag)
  var keys = { left: false, right: false, boost: false, brake: false };
  var activePointers = new Map(); // pointerId -> 'left' | 'right' | 'boost' | 'brake' | 'drag'
  var dragAnchor = null;

  // Reusable projection cache to avoid per-frame object garbage
  var projSegs = new Array(DRAW_DISTANCE + 2);
  for (var ps = 0; ps < projSegs.length; ps++) {
    projSegs[ps] = { x: 0, y: 0, w: 0, scale: 0, zDist: 0, curveAcc: 0, seg: null, visible: false };
  }

  function wrapZ(z) {
    var m = z % TRACK_LEN;
    return m < 0 ? m + TRACK_LEN : m;
  }

  function getSegmentAt(z) {
    var idx = Math.floor(wrapZ(z) / SEG_LEN) % SEG_COUNT;
    return segments[idx];
  }

  function relZ(targetZ, baseZ) {
    var dz = wrapZ(targetZ) - wrapZ(baseZ);
    if (dz < -TRACK_LEN * 0.5) dz += TRACK_LEN;
    if (dz > TRACK_LEN * 0.5) dz -= TRACK_LEN;
    return dz;
  }

  function isPointerPressed(action) {
    var found = false;
    activePointers.forEach(function (v) {
      if (v === action) found = true;
    });
    return found;
  }

  // =========================================================================
  // 6. RESIZE, DPR CAPPING (<= 1.5), & HUD SYNC
  // =========================================================================
  function resizeCanvas() {
    var parent = canvas.parentElement;
    if (!parent) return;
    var rect = parent.getBoundingClientRect();
    var w = Math.max(280, Math.floor(rect.width));
    var h = Math.max(220, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasW = w;
    canvasH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateHud() {
    if (ui.money) ui.money.textContent = String(moneyCount);
    if (ui.burgers) ui.burgers.textContent = String(burgerCount);
    if (ui.shakes) ui.shakes.textContent = String(shakeCount);
    var kmh = Math.round((speed / 1650) * 70);
    if (ui.speed) ui.speed.textContent = kmh + ' km/h';
    if (ui.stage) ui.stage.textContent = String(stage);
    if (ui.score) ui.score.textContent = String(Math.floor(score));
    var bestVal = Math.max(saveStore.bestScore, Math.floor(score));
    if (ui.best) ui.best.textContent = String(bestVal);

    if (ui.hull) {
      var hearts = ui.hull.children;
      for (var i = 0; i < hearts.length; i++) {
        if (i < hull) {
          hearts[i].style.opacity = '1';
          hearts[i].style.transform = 'scale(1)';
        } else {
          hearts[i].style.opacity = '0.2';
          hearts[i].style.transform = 'scale(0.84)';
        }
      }
    }
  }

  function syncCameraButtons() {
    var isFpp = cameraMode === 'fpp';
    if (ui.camLabel) ui.camLabel.textContent = isFpp ? 'FPP' : 'TOP';
    if (ui.camThumbLabel) ui.camThumbLabel.textContent = isFpp ? 'TOP' : 'FPP';

    if (ui.modeFppBtn && ui.modeTopBtn) {
      if (isFpp) {
        ui.modeFppBtn.className = 'px-3 py-1.5 rounded-full border border-cyan-400 bg-cyan-500/25 text-cyan-100 font-label text-xs font-semibold transition-colors';
        ui.modeTopBtn.className = 'px-3 py-1.5 rounded-full border border-slate-600 bg-slate-800/80 text-slate-300 font-label text-xs font-semibold transition-colors';
      } else {
        ui.modeFppBtn.className = 'px-3 py-1.5 rounded-full border border-slate-600 bg-slate-800/80 text-slate-300 font-label text-xs font-semibold transition-colors';
        ui.modeTopBtn.className = 'px-3 py-1.5 rounded-full border border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100 font-label text-xs font-semibold transition-colors';
      }
    }
  }

  function syncOverlayTotals() {
    if (ui.overlayBest) ui.overlayBest.textContent = String(Math.max(saveStore.bestScore, Math.floor(score)));
    if (ui.overlayMoney) ui.overlayMoney.textContent = String(gameState === 'title' ? saveStore.totalMoney : moneyCount);
    if (ui.overlayBurgers) ui.overlayBurgers.textContent = String(gameState === 'title' ? saveStore.totalBurgers : burgerCount);
    if (ui.overlayShakes) ui.overlayShakes.textContent = String(gameState === 'title' ? saveStore.totalShakes : shakeCount);
  }

  function showOverlay(mode) {
    if (!ui.overlay) return;
    ui.overlay.classList.remove('hidden');
    syncOverlayTotals();

    if (mode === 'title') {
      if (ui.overlayBadge) ui.overlayBadge.textContent = 'Interstellar Delivery';
      if (ui.overlayTitle) ui.overlayTitle.textContent = 'THE HUNGRY ROADSTER';
      if (ui.overlaySub) ui.overlaySub.textContent = 'Collect Money ($), Burgers & Shakes, scoop Delivery Drone drops, and switch cleanly between FPP Cockpit & Top-Down views!';
      if (ui.startLabel) ui.startLabel.textContent = 'LAUNCH MISSION';
    } else if (mode === 'paused') {
      if (ui.overlayBadge) ui.overlayBadge.textContent = 'Stage ' + stage + ' \u2022 Paused';
      if (ui.overlayTitle) ui.overlayTitle.textContent = 'Mission Paused';
      if (ui.overlaySub) ui.overlaySub.textContent = 'Engines idling in orbit. Switch FPP / TOP camera anytime or resume your delivery run!';
      if (ui.startLabel) ui.startLabel.textContent = 'RESUME DASH';
    } else if (mode === 'gameover') {
      if (ui.overlayBadge) ui.overlayBadge.textContent = 'Stage ' + stage + ' Complete';
      if (ui.overlayTitle) ui.overlayTitle.textContent = score >= saveStore.bestScore ? 'NEW GALAXY RECORD!' : 'SHIELDS DEPLETED';
      if (ui.overlaySub) ui.overlaySub.textContent = 'You delivered ' + burgerCount + ' Burgers, ' + shakeCount + ' Shakes & earned $' + moneyCount + ' in Interstellar Food Dash!';
      if (ui.startLabel) ui.startLabel.textContent = 'PLAY AGAIN';
    }
  }

  function hideOverlay() {
    if (ui.overlay) ui.overlay.classList.add('hidden');
  }

  // =========================================================================
  // 7. MISSION RESET, SPAWNING & POOLED ENTITY LOGIC
  // =========================================================================
  function seedInitialEntities() {
    rewardPool.clear();
    obstaclePool.clear();
    dronePool.clear();
    burstPool.clear();

    // Populate clean starter runway in front of player with generous lane spacing
    for (var d = 2400; d < 16000; d += 2200) {
      spawnClusterAt(wrapZ(trackZ + d), d < 4800);
    }
  }

  function spawnClusterAt(zPos, safeIntro) {
    var lane = LANES[Math.floor(Math.random() * LANES.length)];

    // Spawn 1-2 well-spaced rewards (Money / Burger / Shake) so pickups feel intentional
    var kindRoll = Math.random();
    var rKind = kindRoll < 0.42 ? 'money' : (kindRoll < 0.74 ? 'burger' : 'shake');
    var count = Math.random() < 0.42 ? 2 : 1;
    for (var k = 0; k < count; k++) {
      var item = rewardPool.acquire();
      if (!item) break;
      item.z = wrapZ(zPos + k * 520);
      item.laneX = lane;
      item.kind = (k === 1 && rKind === 'money') ? 'burger' : rKind;
      item.bobPhase = Math.random() * Math.PI * 2;
    }

    if (safeIntro) return;

    // Occasionally place a Boost Pad in an open lane
    if (Math.random() < 0.22) {
      var pad = obstaclePool.acquire();
      if (pad) {
        pad.z = wrapZ(zPos + 460);
        pad.laneX = LANES[(LANES.indexOf(lane) + 1) % 3];
        pad.kind = Math.random() < 0.5 ? 'boostCyan' : 'boostPink';
        pad.isBoostPad = true;
        pad.speedOffset = 0;
      }
    }

    // Place obstacle separated ahead on z-axis so players have clear visual reaction room
    var hazardChance = Math.min(0.84, 0.54 + (stage - 1) * 0.08);
    if (Math.random() < hazardChance) {
      var obs = obstaclePool.acquire();
      if (obs) {
        var otherIdx = (LANES.indexOf(lane) + (Math.random() < 0.5 ? 1 : 2)) % 3;
        obs.z = wrapZ(zPos + 980);
        obs.laneX = LANES[otherIdx];
        obs.kind = OBSTACLE_KEYS[Math.floor(Math.random() * OBSTACLE_KEYS.length)];
        obs.isBoostPad = false;
        obs.speedOffset = (obs.kind.indexOf('bot') === 0) ? (220 + stage * 45) : 0;
      }
    }
  }

  function spawnDroneAt(zPos) {
    var d = dronePool.acquire();
    if (!d) return;
    d.z = wrapZ(zPos);
    d.laneX = LANES[Math.floor(Math.random() * LANES.length)];
    d.swayPhase = Math.random() * Math.PI * 2;
    d.dropped = false;
  }

  var burstSlotCounter = 0;
  function spawnBurst(zPos, laneX, kind, labelText) {
    var b = burstPool.acquire();
    if (!b) return;
    burstSlotCounter = (burstSlotCounter + 1) % 5;
    b.z = zPos;
    b.laneX = laneX;
    b.sxNorm = 0.5 + laneX * 0.24 + (burstSlotCounter - 2) * 0.045;
    b.syNorm = (cameraMode === 'fpp' ? 0.52 : 0.70) - (burstSlotCounter % 3) * 0.04;
    b.kind = kind;
    b.age = 0;
    b.maxAge = 0.42;
    b.text = labelText || '';
  }

  function resetGame() {
    trackZ = 0;
    totalDistance = 0;
    convoyZ = 2200;
    convoyX = 0;
    skyOffset = 0;
    playerX = 0;
    playerVx = 0;
    steerState = 0;
    speed = 1350;
    boostEnergy = 100;
    padBoostTimer = 0;
    invulnTimer = 0;
    shakeTimer = 0;

    score = 0;
    moneyCount = 0;
    burgerCount = 0;
    shakeCount = 0;
    hull = 3;
    stage = 1;
    combo = 1;
    comboTimer = 0;
    spawnDistAccum = 0;
    droneDistAccum = 0;

    seedInitialEntities();
    updateHud();
  }

  // =========================================================================
  // 8. UPDATE SIMULATION (FIXED CLAMPED DT, ZERO CAM DESYNC)
  // =========================================================================
  function commitRunToSave() {
    var intScore = Math.floor(score);
    if (intScore > saveStore.bestScore) saveStore.bestScore = intScore;
    saveStore.totalMoney += moneyCount;
    saveStore.totalBurgers += burgerCount;
    saveStore.totalShakes += shakeCount;
    persistStore();
  }

  function finishGame() {
    gameState = 'gameover';
    if (ui.pauseIcon) ui.pauseIcon.textContent = 'play_arrow';
    commitRunToSave();
    sfx.crash();
    showOverlay('gameover');
    updateHud();
  }

  function updateSimulation(dt) {
    animClock += dt;
    if (camTransition > 0) camTransition = Math.max(0, camTransition - dt * 3.8);
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (padBoostTimer > 0) padBoostTimer = Math.max(0, padBoostTimer - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    var steerInput = 0;
    if (keys.left || isPointerPressed('left')) steerInput -= 1;
    if (keys.right || isPointerPressed('right')) steerInput += 1;
    var boosting = keys.boost || isPointerPressed('boost');
    var braking = keys.brake || isPointerPressed('brake');

    // Compute target velocity: comfortable, super-playable arcade speed
    var cruiseSpeed = 1650 + (stage - 1) * 260;
    var maxBoostSpeed = cruiseSpeed + 950;
    var canManualBoost = boosting && boostEnergy > 2;

    if (canManualBoost) {
      boostEnergy = Math.max(0, boostEnergy - 24 * dt);
    } else {
      boostEnergy = Math.min(100, boostEnergy + 14 * dt);
    }

    var targetSpeed = cruiseSpeed;
    if (padBoostTimer > 0 || canManualBoost) targetSpeed = maxBoostSpeed;
    else if (braking) targetSpeed = Math.max(850, cruiseSpeed * 0.48);

    var accelRate = targetSpeed > speed ? 1900 : 2800;
    if (speed < targetSpeed) speed = Math.min(targetSpeed, speed + accelRate * dt);
    else speed = Math.max(targetSpeed, speed - accelRate * dt);

    // Steering & gentle road centrifugal pull on curves
    var baseSeg = getSegmentAt(trackZ);
    var speedNorm = Math.min(1.5, speed / 2100);
    var steerAccel = steerInput * 4.4;
    playerVx += (steerAccel - playerVx * 5.2) * dt;
    playerX += playerVx * dt - baseSeg.curve * speedNorm * 0.45 * dt;

    // Clamp onto shoulders + shoulder rumble penalty
    if (playerX < -0.95) { playerX = -0.95; playerVx = 0; }
    if (playerX > 0.95) { playerX = 0.95; playerVx = 0; }
    if (Math.abs(playerX) > 0.85) {
      speed = Math.max(950, speed - 900 * dt);
    }

    // Smooth visual steering for cockpit wheel & TOP van tilt
    var targetSteerVis = steerInput !== 0 ? steerInput : Math.max(-1, Math.min(1, playerVx * 0.65));
    steerState += (targetSteerVis - steerState) * Math.min(1, dt * 11);

    // Advance road track
    var distDelta = speed * dt;
    trackZ = wrapZ(trackZ + distDelta);
    totalDistance += distDelta;
    skyOffset += baseSeg.curve * speedNorm * dt * 120;

    // Advance convoy pace van (`Food Van 2.5D Back View`) gently ahead on highway
    convoyZ = wrapZ(convoyZ + (cruiseSpeed * 0.94) * dt);
    var convoyRel = relZ(convoyZ, trackZ);
    if (convoyRel < -400 || convoyRel > 14000) {
      convoyZ = wrapZ(trackZ + 4800 + Math.random() * 2400);
      convoyX = LANES[Math.floor(Math.random() * LANES.length)];
    }

    // Stage progression check
    var newStage = 1;
    for (var st = STAGES.length - 1; st >= 0; st--) {
      if (totalDistance >= STAGES[st].minDist) {
        newStage = st + 1;
        break;
      }
    }
    if (newStage > stage) {
      stage = newStage;
      if (hull < 3) hull += 1;
      boostEnergy = 100;
      sfx.stageUp();
      spawnBurst(wrapZ(trackZ + 700), 0, 'combo', 'STAGE ' + stage + '!');
    }

    // Score ticks cleanly with distance & combo
    score += (distDelta * 0.045) * (padBoostTimer > 0 || canManualBoost ? 1.5 : 1);

    // Spawn new segments & drones dynamically ahead with balanced breathing room
    spawnDistAccum += distDelta;
    var spawnInterval = Math.max(1550, 2350 - (stage - 1) * 180);
    if (spawnDistAccum >= spawnInterval) {
      spawnDistAccum -= spawnInterval;
      spawnClusterAt(wrapZ(trackZ + DRAW_DISTANCE * SEG_LEN * 0.92), false);
    }

    droneDistAccum += distDelta;
    if (droneDistAccum >= Math.max(8500, 13000 - stage * 900)) {
      droneDistAccum = 0;
      spawnDroneAt(wrapZ(trackZ + DRAW_DISTANCE * SEG_LEN * 0.9));
    }

    // Update & collide Rewards (Money, Burger, Shake)
    var pickupZWindow = Math.max(240, distDelta * 1.45);
    for (var r = 0; r < rewardPool.items.length; r++) {
      var rw = rewardPool.items[r];
      if (!rw.active) continue;
      rw.bobPhase += dt * 5;
      var rz = relZ(rw.z, trackZ);
      if (rz < -360 || rz > DRAW_DISTANCE * SEG_LEN * 1.15) {
        rw.active = false;
        continue;
      }
      if (rz >= -110 && rz <= pickupZWindow && Math.abs(playerX - rw.laneX) < 0.34) {
        rw.active = false;
        combo = Math.min(5, combo + (comboTimer > 0 ? 1 : 0));
        comboTimer = 3.2;

        if (rw.kind === 'money') {
          var cash = 25 * combo;
          moneyCount += cash;
          score += cash * 4;
          sfx.money();
          spawnBurst(trackZ + 220, playerX, 'money', '+$' + cash + (combo > 1 ? ' x' + combo : ''));
        } else if (rw.kind === 'burger') {
          burgerCount += 1;
          score += 120 * combo;
          boostEnergy = Math.min(100, boostEnergy + 14);
          sfx.burger();
          spawnBurst(trackZ + 220, playerX, 'burger', '+1 BURGER' + (combo > 1 ? ' x' + combo : ''));
        } else {
          shakeCount += 1;
          score += 150 * combo;
          boostEnergy = Math.min(100, boostEnergy + 22);
          sfx.shake();
          spawnBurst(trackZ + 220, playerX, 'shake', '+1 SHAKE' + (combo > 1 ? ' x' + combo : ''));
        }
      }
    }

    // Update & collide Obstacles / Boost Pads
    for (var o = 0; o < obstaclePool.items.length; o++) {
      var ob = obstaclePool.items[o];
      if (!ob.active) continue;
      if (ob.speedOffset > 0) {
        ob.z = wrapZ(ob.z + ob.speedOffset * dt);
      }
      var oz = relZ(ob.z, trackZ);
      if (oz < -380 || oz > DRAW_DISTANCE * SEG_LEN * 1.2) {
        ob.active = false;
        continue;
      }
      if (oz >= -90 && oz <= pickupZWindow && Math.abs(playerX - ob.laneX) < 0.29) {
        if (ob.isBoostPad) {
          ob.active = false;
          padBoostTimer = 1.6;
          boostEnergy = Math.min(100, boostEnergy + 35);
          score += 200;
          sfx.boost();
          spawnBurst(trackZ + 240, playerX, 'combo', 'HYPER BOOST!');
        } else if (invulnTimer <= 0) {
          ob.active = false;
          hull -= 1;
          combo = 1;
          comboTimer = 0;
          invulnTimer = 1.35;
          shakeTimer = 0.42;
          speed = Math.max(1200, speed * 0.48);
          spawnBurst(trackZ + 200, playerX, 'combo', 'HULL HIT!');
          if (hull <= 0) {
            finishGame();
            return;
          }
          sfx.crash();
        }
      }
    }

    // Update & collect Delivery Drones + Food Drop Beam
    for (var dIdx = 0; dIdx < dronePool.items.length; dIdx++) {
      var dr = dronePool.items[dIdx];
      if (!dr.active) continue;
      dr.swayPhase += dt * 2.4;
      dr.laneX = Math.max(-0.62, Math.min(0.62, dr.laneX + Math.sin(dr.swayPhase) * 0.16 * dt));
      var dz = relZ(dr.z, trackZ);
      if (dz < -400 || dz > DRAW_DISTANCE * SEG_LEN * 1.2) {
        dr.active = false;
        continue;
      }
      if (!dr.dropped && dz >= -100 && dz <= pickupZWindow + 120 && Math.abs(playerX - dr.laneX) < 0.42) {
        dr.dropped = true;
        dr.active = false;
        burgerCount += 1;
        shakeCount += 1;
        moneyCount += 100;
        score += 500 * combo;
        combo = Math.min(5, combo + 1);
        comboTimer = 3.8;
        boostEnergy = 100;
        sfx.drone();
        spawnBurst(trackZ + 260, playerX, 'combo', 'DRONE DROP! +$100');
      }
    }

    // Update Pickup Bursts
    for (var bIdx = 0; bIdx < burstPool.items.length; bIdx++) {
      var bs = burstPool.items[bIdx];
      if (!bs.active) continue;
      bs.age += dt;
      if (bs.age >= bs.maxAge) bs.active = false;
    }

    updateHud();
  }

  // =========================================================================
  // 9. SHARED COLLECTIBLE / SPRITE DRAW HELPERS (WITH FALLBACK VECTORS)
  // =========================================================================
  function drawRewardSprite(kind, cx, cy, size, frameIdx) {
    var sheetKey = 'rewardsSheet';
    var box = SPRITES.rewards[kind][frameIdx % 4];
    var aspect = box.sw / box.sh;
    var dw = size * aspect;
    var dh = size;
    if (!drawSpriteBox(sheetKey, box, cx - dw * 0.5, cy - dh, dw, dh)) {
      // Vector fallback if asset is offline
      ctx.save();
      ctx.fillStyle = kind === 'money' ? '#34d399' : (kind === 'burger' ? '#fbbf24' : '#f472b6');
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.5, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold ' + Math.max(10, Math.round(size * 0.4)) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kind === 'money' ? '$' : (kind === 'burger' ? 'B' : 'S'), cx, cy - size * 0.5);
      ctx.restore();
    }
  }

  function drawBurstEffects() {
    for (var i = 0; i < burstPool.items.length; i++) {
      var b = burstPool.items[i];
      if (!b.active) continue;
      var t = b.age / b.maxAge;
      var frame = t < 0.45 ? 0 : 1;
      var box = SPRITES.bursts[b.kind] ? SPRITES.bursts[b.kind][frame] : SPRITES.bursts.combo[frame];
      var cx = canvasW * b.sxNorm;
      var cy = canvasH * b.syNorm - t * 28;
      var sz = Math.min(canvasW, canvasH) * (0.105 + t * 0.065);
      var alpha = Math.max(0, 1 - t * t);

      if (!drawSpriteBox('pickupBurst', box, cx - sz * 0.5, cy - sz * 0.5, sz, sz, alpha)) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, sz * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (b.text) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '800 ' + Math.max(11, Math.min(16, Math.round(canvasW * 0.016))) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(5, 7, 19, 0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText(b.text, cx, cy - sz * 0.38);
        ctx.fillStyle = b.kind === 'money' ? '#6ee7b7' : (b.kind === 'shake' ? '#f9a8d4' : '#fde047');
        ctx.fillText(b.text, cx, cy - sz * 0.38);
        ctx.restore();
      }
    }
  }

  function drawStagePillBadge() {
    var st = STAGES[Math.min(stage - 1, STAGES.length - 1)];
    ctx.save();
    // Place WARP meter & Stage banner safely below floating top translucent HUD
    var hudClearY = canvasW < 768 ? 50 : 56;
    var barW = Math.min(126, Math.max(92, canvasW * 0.22));
    var bx = 10;
    var by = hudClearY;
    ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
    ctx.fillRect(bx, by, barW, 18);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, barW, 18);
    var fillW = Math.max(0, (boostEnergy / 100) * (barW - 4));
    var grad = ctx.createLinearGradient(bx, by, bx + barW, by);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(1, '#f472b6');
    ctx.fillStyle = grad;
    ctx.fillRect(bx + 2, by + 2, fillW, 14);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WARP ' + Math.round(boostEnergy) + '%', bx + 6, by + 13);

    if (combo > 1) {
      ctx.fillStyle = 'rgba(217, 70, 239, 0.88)';
      ctx.fillRect(bx, by + 22, 82, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px sans-serif';
      ctx.fillText('COMBO x' + combo, bx + 6, by + 35);
    }

    ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
    ctx.font = '700 ' + (canvasW < 480 ? '10px' : '11px') + ' sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('STAGE ' + stage + ': ' + st.name.toUpperCase(), canvasW - 10, hudClearY + 12);
    ctx.restore();
  }

  // =========================================================================
  // 10. STEP 2 & 3 RENDERER: FPP PSEUDO-3D OUTRUN ENGINE + OPTICAL STACK
  // =========================================================================
  function getCockpitLayout(w, h) {
    var aspect = w / Math.max(1, h);
    var isPortrait = aspect < 1.0 || w < 768;
    var isNarrowPhone = w < 768 && aspect < 1.0;
    var srcW = 1344;
    var hudTopPad = w < 768 ? 44 : 48;

    if (isNarrowPhone) {
      // Portrait Mobile (< 768px): slim edge A-pillars, compact bottom dash (21% height) & centered wheel
      var roofH_p = Math.round(h * 0.055);
      var dashH_p = Math.round(h * 0.215);
      var winTop_p = hudTopPad + Math.round(roofH_p * 0.72);
      var winBot_p = h - Math.round(dashH_p * 0.94);
      var wheelSize_p = Math.min(w * 0.42, dashH_p * 1.12);
      return {
        isPortrait: true,
        isNarrowPhone: true,
        aspect: aspect,
        hudTopPad: hudTopPad,
        drawX: 0,
        drawY: 0,
        drawW: w,
        drawH: h,
        roofH: roofH_p,
        dashH: dashH_p,
        winTop: winTop_p,
        winBot: winBot_p,
        wheelCx: Math.round(w * 0.5),
        wheelCy: (h - dashH_p) + Math.round(dashH_p * 0.44),
        wheelSize: wheelSize_p
      };
    }

    // Desktop / Tablet / Landscape Mobile: full dashboard (~23-26% bottom) positioned cleanly below floating HUD
    var isShortLand = h < 480;
    var drawW = w;
    var roofH = Math.round(h * (isShortLand ? 0.065 : 0.075));
    var dashH = Math.round(h * (isShortLand ? 0.23 : 0.255));
    var winTop = hudTopPad + Math.round(roofH * 0.70);
    var winBot = h - Math.round(dashH * 0.94);
    var wheelSize = Math.min(w * 0.215, dashH * 1.34);

    return {
      isPortrait: isPortrait,
      isNarrowPhone: false,
      aspect: aspect,
      hudTopPad: hudTopPad,
      drawX: 0,
      drawY: 0,
      drawW: drawW,
      drawH: h,
      roofH: roofH,
      dashH: dashH,
      winTop: winTop,
      winBot: winBot,
      wheelCx: Math.round(drawW * (405 / srcW)),
      wheelCy: (h - dashH) + Math.round(dashH * (109 / 258)),
      wheelSize: wheelSize
    };
  }

  function renderFpp() {
    var w = canvasW;
    var h = canvasH;
    var ck = getCockpitLayout(w, h);
    var aspect = ck.aspect;
    var winTop = ck.winTop;
    var winBot = ck.winBot;
    var baseSeg = getSegmentAt(trackZ);
    var segFrac = (wrapZ(trackZ) % SEG_LEN) / SEG_LEN;
    var baseIdx = baseSeg.index;
    var nextSeg = segments[(baseIdx + 1) % SEG_COUNT];
    var camHillY = baseSeg.y + (nextSeg.y - baseSeg.y) * segFrac;

    // Aspect-adaptive FOV, Camera Height, Horizon & Road Width for Portrait vs Landscape
    var portraitBoost = aspect < 1.0 ? Math.min(1.0, (1.0 - aspect) * 1.65) : 0;
    var dynFovDeg = CAMERA_FOV_DEG + portraitBoost * 10; // ~116 deg on 360x800 portrait
    var dynCamDepth = 1 / Math.tan((dynFovDeg * 0.5) * (Math.PI / 180));
    var dynCamHeight = CAMERA_HEIGHT - portraitBoost * 85; // Lower seat ~535 in portrait
    var dynRoadWidth = ROAD_WIDTH + portraitBoost * 850; // Wider 3-lane highway on portrait mobile

    var horizonY = Math.round(winTop + (winBot - winTop) * (ck.isNarrowPhone ? 0.37 : 0.32) - camHillY * (winBot - winTop) * 0.06);
    horizonY = Math.max(winTop + 26, Math.min(winBot - 110, horizonY));
    var roadSpanY = ck.isNarrowPhone ? Math.round(h * 0.56) : Math.round(h * 0.70);
    var roadHorizMult = ck.isNarrowPhone ? 0.44 : (aspect < 1.2 ? 0.46 : 0.48);

    // -----------------------------------------------------------------------
    // LAYER 1: ASPECT-LOCKED ALIEN SKY + CIRCULAR PLANET/MOON + HORIZON GLOW
    // -----------------------------------------------------------------------
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(0, 0, w, h);

    var skyClipH = Math.ceil(horizonY + 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, skyClipH);
    ctx.clip();

    if (assetReady('parallaxBg')) {
      var bgImg = assets.parallaxBg.img;
      var srcW = 1344;
      var srcCropH = 520; // Includes deep space + both circular moons + upper alien canyon ridge
      // True cover scale preserves exact 1:1 aspect ratio -> zero stretched planet/moon
      var coverScale = Math.max((w * 1.18) / srcW, (skyClipH + 24) / srcCropH);
      var tileW = Math.round(srcW * coverScale);
      var tileH = Math.round(srcCropH * coverScale);
      var idealTop = Math.round(winTop - tileH * 0.08);
      var bgY = Math.max(skyClipH - tileH, Math.min(0, idealTop));
      var pxShift = Math.round(((skyOffset % tileW) + tileW) % tileW);
      ctx.drawImage(bgImg, 0, 0, srcW, srcCropH, -pxShift, bgY, tileW, tileH);
      ctx.drawImage(bgImg, 0, 0, srcW, srcCropH, tileW - pxShift, bgY, tileW, tileH);
    } else {
      var skyGrad = ctx.createLinearGradient(0, 0, 0, skyClipH);
      skyGrad.addColorStop(0, '#0b0824');
      skyGrad.addColorStop(0.65, '#3b1654');
      skyGrad.addColorStop(1, '#c04868');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, skyClipH);
      // Crisp 1:1 circular fallback ringed planet & small crescent moon
      var pRadius = Math.round(Math.min(w, h) * 0.085);
      var pX = Math.round(w * 0.36);
      var pY = Math.round(skyClipH * 0.52);
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(pX, pY, pRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(Math.round(w * 0.67), Math.round(skyClipH * 0.44), Math.round(pRadius * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizon Glow & Alien Atmospheric Haze clipped strictly above horizon (aspect-safe)
    if (assetReady('horizonGlow')) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.54;
      var hzScale = Math.max(w / 1344, 155 / 700);
      var hzW = Math.round(1344 * hzScale);
      var hzH = Math.round(700 * hzScale);
      ctx.drawImage(assets.horizonGlow.img, 0, 0, 1344, 700, Math.round((w - hzW) * 0.5), skyClipH - Math.round(hzH * 0.72), hzW, hzH);
      ctx.restore();
    }
    var st = STAGES[Math.min(stage - 1, STAGES.length - 1)];
    ctx.fillStyle = st.skyTint;
    ctx.fillRect(0, 0, w, skyClipH);
    ctx.restore();

    // Ground beneath horizon
    var groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, '#3a1b2c');
    groundGrad.addColorStop(0.35, '#26111f');
    groundGrad.addColorStop(1, '#120812');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // -----------------------------------------------------------------------
    // LAYER 2: PSEUDO-3D ROAD SEGMENTS (ASPECT-AWARE FOV, CAM HEIGHT, ROAD WIDTH)
    // -----------------------------------------------------------------------
    var curveAcc = 0;
    var curveDx = -(baseSeg.curve * segFrac);
    var maxy = h + 40;
    var lastVis = -1;
    var roadHalfNorm = (dynRoadWidth * 0.5) / 1000;
    var camHeightNorm = dynCamHeight / 1000;

    for (var n = 0; n <= DRAW_DISTANCE; n++) {
      var sIdx = (baseIdx + n) % SEG_COUNT;
      var seg = segments[sIdx];
      var worldZ = (n + 1.6 - segFrac) * SEG_LEN;
      var proj = (dynCamDepth * 1000) / Math.max(180, worldZ);

      var sw = proj * roadHalfNorm * (w * roadHorizMult);
      var sx = w * 0.5 + (curveAcc * proj * (w * roadHorizMult * 0.95)) - (playerX * sw * 0.85);
      var sy = horizonY + camHeightNorm * proj * roadSpanY * (1.0 - (seg.y - camHillY) * 0.35);

      curveAcc += curveDx;
      curveDx += seg.curve;

      var ps = projSegs[n];
      ps.x = sx;
      ps.y = sy;
      ps.w = sw;
      ps.scale = proj;
      ps.zDist = worldZ;
      ps.seg = seg;
      ps.visible = (sy >= horizonY - 2);
      if (sy < maxy) {
        maxy = sy;
      }
      if (n > 0) lastVis = n;
    }

    // Painter's algorithm: far -> near
    for (var d = lastVis; d >= 1; d--) {
      var p1 = projSegs[d - 1];
      var p2 = projSegs[d];
      if (p1.y <= p2.y || p2.y > h || p1.y < horizonY) continue;
      var segMeta = p2.seg;
      var dark = segMeta.dark;

      // Alien desert ground bands for motion depth
      ctx.fillStyle = dark ? '#2d1424' : '#3a1a2d';
      ctx.fillRect(0, p2.y, w, Math.ceil(p1.y - p2.y) + 1);

      // Neon rumble strips / shoulders
      var rW1 = p1.w * 1.14;
      var rW2 = p2.w * 1.14;
      ctx.fillStyle = segMeta.finish ? '#ffffff' : (dark ? '#0ea5e9' : '#ec4899');
      ctx.beginPath();
      ctx.moveTo(p1.x - rW1, p1.y);
      ctx.lineTo(p2.x - rW2, p2.y);
      ctx.lineTo(p2.x + rW2, p2.y);
      ctx.lineTo(p1.x + rW1, p1.y);
      ctx.closePath();
      ctx.fill();

      // Asphalt surface
      ctx.fillStyle = segMeta.finish ? (dark ? '#111827' : '#e2e8f0') : (dark ? '#131628' : '#1b1f38');
      ctx.beginPath();
      ctx.moveTo(p1.x - p1.w, p1.y);
      ctx.lineTo(p2.x - p2.w, p2.y);
      ctx.lineTo(p2.x + p2.w, p2.y);
      ctx.lineTo(p1.x + p1.w, p1.y);
      ctx.closePath();
      ctx.fill();

      // 3-Lane dividers (lanes spaced widely and pixel-aligned)
      if (!dark && !segMeta.finish) {
        ctx.fillStyle = st.roadAccent;
        for (var l = -1; l <= 1; l += 2) {
          var lOff1 = Math.round(p1.w * 0.34 * l);
          var lOff2 = Math.round(p2.w * 0.34 * l);
          var lw1 = Math.max(2, Math.round(p1.w * 0.032));
          var lw2 = Math.max(1.5, Math.round(p2.w * 0.032));
          ctx.beginPath();
          ctx.moveTo(Math.round(p1.x) + lOff1 - lw1, Math.round(p1.y));
          ctx.lineTo(Math.round(p2.x) + lOff2 - lw2, Math.round(p2.y));
          ctx.lineTo(Math.round(p2.x) + lOff2 + lw2, Math.round(p2.y));
          ctx.lineTo(Math.round(p1.x) + lOff1 + lw1, Math.round(p1.y));
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Optional warm headlight beam projection on asphalt when Truck Lights ON
    if (vanLightsOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      var fppBeam = ctx.createLinearGradient(w * 0.5, h * 0.85, w * 0.5, horizonY + (h - horizonY) * 0.25);
      fppBeam.addColorStop(0, 'rgba(255, 224, 130, 0.2)');
      fppBeam.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = fppBeam;
      ctx.beginPath();
      ctx.moveTo(w * 0.26, h * 0.85);
      ctx.lineTo(w * 0.74, h * 0.85);
      ctx.lineTo(w * 0.58 + playerX * -35, horizonY + 18);
      ctx.lineTo(w * 0.42 + playerX * -35, horizonY + 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Painter's queue for Symmetrically Aligned Decors, Convoy Van, Obstacles, Rewards, Drones
    var drawList = [];

    // 2a. Structured Roadside Arches & Vanishing-Aligned Billboards (grounded with contact shadows)
    for (var bi = 0; bi < roadDecors.length; bi++) {
      var dec = roadDecors[bi];
      var relSeg = (dec.segIndex - baseIdx + SEG_COUNT) % SEG_COUNT;
      var minSeg = dec.type === 'billboard' ? 8 : 3;
      if (relSeg >= minSeg && relSeg <= DRAW_DISTANCE - 6) {
        var psD = projSegs[relSeg];
        var decBox = dec.sheet === 'billboards' ? SPRITES.billboards[dec.propKey] : SPRITES.props[dec.propKey];
        if (!decBox) continue;
        drawList.push({
          n: relSeg,
          draw: (function (decLocal, psLocal, boxLocal, rSeg) {
            return function () {
              var spriteW = Math.round(psLocal.w * decLocal.scaleW);
              var spriteH = Math.round(spriteW * (boxLocal.sh / boxLocal.sw));
              var fadeAlpha = rSeg > DRAW_DISTANCE - 14 ? Math.max(0, (DRAW_DISTANCE - rSeg) / 14) : 1;
              var footRatio = decLocal.footAnchor || 0.96;
              var bx;
              var by;
              if (decLocal.type === 'arch') {
                bx = Math.round(psLocal.x - spriteW * 0.5);
                by = Math.round(psLocal.y - spriteH * footRatio);
              } else {
                // Anchor strictly along perspective vanishing shoulder edge
                var gutter = decLocal.type === 'billboard' ? psLocal.w * 0.08 : 0;
                var shoulderEdge = psLocal.x + decLocal.side * (psLocal.w * decLocal.offsetMult + gutter);
                bx = Math.round(decLocal.side < 0 ? (shoulderEdge - spriteW) : shoulderEdge);
                by = Math.round(psLocal.y - spriteH * footRatio);

                // Subtle ground-contact shadow anchor so footings sit flush on terrain
                if (decLocal.type === 'billboard' || decLocal.type === 'pedestal') {
                  ctx.save();
                  ctx.globalAlpha = fadeAlpha * 0.42;
                  ctx.fillStyle = '#080510';
                  ctx.beginPath();
                  ctx.ellipse(bx + spriteW * 0.5, psLocal.y, spriteW * 0.42, Math.max(2, spriteW * 0.08), 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                }
              }
              drawSpriteBox(decLocal.sheet, boxLocal, bx, by, spriteW, spriteH, fadeAlpha);
            };
          })(dec, psD, decBox, relSeg)
        });
      }
    }

    // 2b. Convoy / Lead Pace Van (`Food Van (2.5D Back View - Player Vehicle).png`) scaled cleanly to 1 lane
    var convDz = relZ(convoyZ, trackZ);
    if (convDz > SEG_LEN && convDz < (DRAW_DISTANCE - 4) * SEG_LEN) {
      var convSegN = Math.max(1, Math.min(DRAW_DISTANCE - 1, Math.floor(convDz / SEG_LEN)));
      var psC = projSegs[convSegN];
      drawList.push({
        n: convSegN,
        draw: function () {
          var vBox = (padBoostTimer > 0)
            ? SPRITES.vanBack.boost
            : (psC.seg.curve > 0.0012 ? SPRITES.vanBack.right : (psC.seg.curve < -0.0012 ? SPRITES.vanBack.left : SPRITES.vanBack.straight));
          var vw = psC.w * 0.36;
          var vh = vw * (vBox.sh / vBox.sw);
          var vx = psC.x + convoyX * psC.w * 0.85 - vw * 0.5;
          var vy = psC.y - vh * 0.96;
          drawSpriteBox('vanBack', vBox, vx, vy, vw, vh);
        }
      });
    }

    // 2c. Obstacles & Boost Pads scaled proportionally with wider highway lanes
    for (var oi = 0; oi < obstaclePool.items.length; oi++) {
      var ob = obstaclePool.items[oi];
      if (!ob.active) continue;
      var odz = relZ(ob.z, trackZ);
      if (odz > SEG_LEN * 0.4 && odz < (DRAW_DISTANCE - 2) * SEG_LEN) {
        var oSegN = Math.max(1, Math.min(DRAW_DISTANCE - 1, Math.floor(odz / SEG_LEN)));
        drawList.push({
          n: oSegN,
          draw: (function (obLocal, psLocal) {
            return function () {
              var box = obLocal.isBoostPad ? SPRITES.props[obLocal.kind] : SPRITES.obstacles[obLocal.kind];
              if (!box) return;
              var sw = psLocal.w * (obLocal.isBoostPad ? 0.38 : (box.scaleW || 0.28) * 1.15);
              var sh = sw * (box.sh / box.sw);
              var ox = psLocal.x + obLocal.laneX * psLocal.w * 0.85 - sw * 0.5;
              var oy = psLocal.y - (obLocal.isBoostPad ? sh * 0.42 : sh * 0.96);
              drawSpriteBox('roadPack', box, ox, oy, sw, sh);
            };
          })(ob, projSegs[oSegN])
        });
      }
    }

    // 2d. Rewards (Money, Burger, Shake) scaled proportionally inside lanes
    var rFrame = Math.floor(animClock * 7) % 4;
    for (var ri = 0; ri < rewardPool.items.length; ri++) {
      var rw = rewardPool.items[ri];
      if (!rw.active) continue;
      var rdz = relZ(rw.z, trackZ);
      if (rdz > SEG_LEN * 0.35 && rdz < (DRAW_DISTANCE - 2) * SEG_LEN) {
        var rSegN = Math.max(1, Math.min(DRAW_DISTANCE - 1, Math.floor(rdz / SEG_LEN)));
        drawList.push({
          n: rSegN,
          draw: (function (rwLocal, psLocal) {
            return function () {
              var rSize = Math.max(11, psLocal.w * 0.145);
              var rx = psLocal.x + rwLocal.laneX * psLocal.w * 0.85;
              var bob = Math.sin(rwLocal.bobPhase) * rSize * 0.12;
              var ry = psLocal.y - rSize * 0.16 + bob;
              drawRewardSprite(rwLocal.kind, rx, ry, rSize, rFrame);
            };
          })(rw, projSegs[rSegN])
        });
      }
    }

    // 2e. Delivery Drones + Drop Beam
    for (var di = 0; di < dronePool.items.length; di++) {
      var dr = dronePool.items[di];
      if (!dr.active) continue;
      var ddz = relZ(dr.z, trackZ);
      if (ddz > SEG_LEN * 0.5 && ddz < (DRAW_DISTANCE - 3) * SEG_LEN) {
        var dSegN = Math.max(1, Math.min(DRAW_DISTANCE - 1, Math.floor(ddz / SEG_LEN)));
        drawList.push({
          n: dSegN,
          draw: (function (drLocal, psLocal) {
            return function () {
              var box = SPRITES.drone.full;
              var dw = Math.max(32, psLocal.w * 0.48);
              var dh = dw * (box.sh / box.sw);
              var dx = psLocal.x + drLocal.laneX * psLocal.w * 0.85 - dw * 0.5;
              var hover = Math.sin(drLocal.swayPhase * 1.4) * dh * 0.06;
              var dy = psLocal.y - dh * 1.12 + hover;
              drawSpriteBox('drone', box, dx, dy, dw, dh);
            };
          })(dr, projSegs[dSegN])
        });
      }
    }

    // Sort far -> near and render!
    drawList.sort(function (a, b) { return b.n - a.n; });
    for (var dl = 0; dl < drawList.length; dl++) {
      drawList[dl].draw();
    }

    // -----------------------------------------------------------------------
    // LAYER 3: PICKUP BURSTS & COMBO VECTORS
    // -----------------------------------------------------------------------
    drawBurstEffects();

    // -----------------------------------------------------------------------
    // LAYER 4: WINDSHIELD OPTICAL GLARE (screen) + SPEED LINES (lighter)
    // Drawn full-bleed behind the cockpit mask so edges have zero inner box seam
    // -----------------------------------------------------------------------
    if (assetReady('windshieldGlare')) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.24;
      ctx.drawImage(assets.windshieldGlare.img, 40, 20, 1140, 620, 0, 0, w, h);
      ctx.restore();
    }

    var speedRatio = Math.max(0, Math.min(1, (speed - 1750) / 1000));
    var boostBoost = (padBoostTimer > 0 || keys.boost || isPointerPressed('boost')) ? 0.35 : 0;
    var warpAlpha = Math.min(0.88, speedRatio * 0.48 + boostBoost);
    if (warpAlpha > 0.05 && assetReady('speedLines')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = warpAlpha;
      ctx.drawImage(assets.speedLines.img, 0, 0, 1220, 680, 0, 0, w, h);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // LAYER 5: COMPACT ERGONOMIC COCKPIT OVERLAY (PORTRAIT CENTERED vs DESKTOP)
    // -----------------------------------------------------------------------
    if (assetReady('cockpit')) {
      var ckImg = assets.cockpit.img;
      var dashTop = h - ck.dashH;
      if (ck.isNarrowPhone) {
        // Slim top roof strip below floating HUD (crops middle mirror + buttons cleanly)
        ctx.drawImage(ckImg, 210, 0, 924, 152, 0, ck.hudTopPad, w, ck.roofH);
        // Very slim A-pillars (~3.6% width each edge) hiding bulky side mirrors on < 768px phones
        var slimW = Math.max(10, Math.round(w * 0.038));
        var pTop = ck.hudTopPad + Math.round(ck.roofH * 0.72);
        var pH = (dashTop - pTop) + 4;
        ctx.drawImage(ckImg, 198, 152, 36, 346, 0, pTop, slimW, pH);
        ctx.drawImage(ckImg, 1110, 152, 36, 346, w - slimW, pTop, slimW, pH);
        // Portrait centered dashboard console (clean Order Radar + switches + bobblehead, zero off-center wheel)
        ctx.drawImage(ckImg, 558, 498, 552, 258, 0, dashTop, w, ck.dashH);
        // Clean centered dark gauge cluster backing behind centered steering wheel
        ctx.save();
        var dashGlow = ctx.createRadialGradient(ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.14, ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.54);
        dashGlow.addColorStop(0, 'rgba(13, 20, 34, 0.96)');
        dashGlow.addColorStop(0.75, 'rgba(10, 16, 28, 0.82)');
        dashGlow.addColorStop(1, 'rgba(10, 16, 28, 0)');
        ctx.fillStyle = dashGlow;
        ctx.beginPath();
        ctx.arc(ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        var pillarY = ck.hudTopPad + Math.round(ck.roofH * 0.72);
        ctx.drawImage(ckImg, 0, 0, 1344, 152, ck.drawX, ck.hudTopPad, ck.drawW, ck.roofH);
        ctx.drawImage(ckImg, 0, 152, 1344, 346, ck.drawX, pillarY, ck.drawW, (dashTop - pillarY) + 2);
        ctx.drawImage(ckImg, 0, 498, 1344, 258, ck.drawX, dashTop, ck.drawW, ck.dashH);

        // Soft radial mask blends the animated steering wheel cleanly over the dashboard hub
        ctx.save();
        var mGrad = ctx.createRadialGradient(ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.20, ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.50);
        mGrad.addColorStop(0, 'rgba(15, 20, 30, 0.96)');
        mGrad.addColorStop(0.82, 'rgba(15, 20, 30, 0.86)');
        mGrad.addColorStop(1, 'rgba(15, 20, 30, 0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.ellipse(ck.wheelCx, ck.wheelCy, ck.wheelSize * 0.52, ck.wheelSize * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(0, winBot, w, h - winBot);
    }

    // Select wheel frame strictly from steering angle
    var wheelBox = steerState < -0.22
      ? SPRITES.steering.left
      : (steerState > 0.22 ? SPRITES.steering.right : SPRITES.steering.neutral);
    var wheelH = ck.isNarrowPhone
      ? Math.min(ck.dashH * 1.15, ck.wheelSize * (wheelBox.sh / wheelBox.sw))
      : Math.min(ck.dashH * 1.12, ck.wheelSize * (wheelBox.sh / wheelBox.sw));
    drawSpriteBox(
      'steeringWheel',
      wheelBox,
      ck.wheelCx - ck.wheelSize * 0.5,
      ck.wheelCy - wheelH * 0.46,
      ck.wheelSize,
      wheelH
    );

    // Subtle hurt red flash border on FPP glass
    if (invulnTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 63, 94, ' + (invulnTimer * 0.22).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // =========================================================================
  // 11. STEP 4 RENDERER: TOP-VIEW MODE (`Food Van Top-Down` + MATCHING MATH)
  // =========================================================================
  function renderTop() {
    var w = canvasW;
    var h = canvasH;
    var roadW = Math.min(w * 0.88, 600);
    var roadHalf = roadW * 0.5;
    var playerScreenY = h * 0.78;
    var pxPerWorldUnit = h / (SEG_LEN * 9.5);
    var segVisibleCount = Math.ceil((h / pxPerWorldUnit) / SEG_LEN) + 4;

    var baseSeg = getSegmentAt(trackZ);
    var segFrac = (wrapZ(trackZ) % SEG_LEN) / SEG_LEN;
    var baseIdx = baseSeg.index;

    // 1. Aspect-locked Alien terrain backdrop in TOP mode (zero stretching)
    ctx.fillStyle = '#12081f';
    ctx.fillRect(0, 0, w, h);
    if (assetReady('parallaxBg')) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      var topScale = Math.max(w / 1344, h / 480);
      var topBgW = Math.round(1344 * topScale);
      var topBgH = Math.round(480 * topScale);
      ctx.drawImage(assets.parallaxBg.img, 0, 220, 1344, 480, Math.round((w - topBgW) * 0.5), Math.round((h - topBgH) * 0.5), topBgW, topBgH);
      ctx.restore();
    }
    if (assetReady('horizonGlow')) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.28;
      var gScale = Math.max(w / 1344, h / 700);
      var gW = Math.round(1344 * gScale);
      var gH = Math.round(700 * gScale);
      ctx.drawImage(assets.horizonGlow.img, 0, 0, 1344, 700, Math.round((w - gW) * 0.5), Math.round((h - gH) * 0.5), gW, gH);
      ctx.restore();
    }

    var st = STAGES[Math.min(stage - 1, STAGES.length - 1)];

    function centerAtDist(dz) {
      // Smooth continuous gentle sway matching track curves without kinks
      var nFloat = dz / SEG_LEN;
      var sIdx = (baseIdx + ((Math.floor(nFloat) % SEG_COUNT + SEG_COUNT) % SEG_COUNT)) % SEG_COUNT;
      var seg = segments[sIdx];
      return w * 0.5 + seg.curve * nFloat * nFloat * 140;
    }

    // 2. Draw scrolling wide road segments bottom -> top
    for (var s = -2; s <= segVisibleCount; s++) {
      var dz1 = (s - segFrac) * SEG_LEN;
      var dz2 = (s + 1 - segFrac) * SEG_LEN;
      var y1 = playerScreenY - dz1 * pxPerWorldUnit;
      var y2 = playerScreenY - dz2 * pxPerWorldUnit;
      if (y2 > h || y1 < -40) continue;

      var sIdxCur = (baseIdx + ((s + SEG_COUNT) % SEG_COUNT)) % SEG_COUNT;
      var segMeta = segments[sIdxCur];
      var c1 = centerAtDist(dz1);
      var c2 = centerAtDist(dz2);

      // Desert flank band
      ctx.fillStyle = segMeta.dark ? 'rgba(30, 14, 34, 0.72)' : 'rgba(42, 18, 46, 0.72)';
      ctx.fillRect(0, y2, w, Math.ceil(y1 - y2) + 1);

      // Neon rumble strips
      var rH = roadHalf * 1.11;
      ctx.fillStyle = segMeta.finish ? '#ffffff' : (segMeta.dark ? '#0ea5e9' : '#ec4899');
      ctx.beginPath();
      ctx.moveTo(c1 - rH, y1 + 1);
      ctx.lineTo(c2 - rH, y2 - 1);
      ctx.lineTo(c2 + rH, y2 - 1);
      ctx.lineTo(c1 + rH, y1 + 1);
      ctx.closePath();
      ctx.fill();

      // Asphalt lane body
      ctx.fillStyle = segMeta.finish ? (segMeta.dark ? '#111827' : '#e2e8f0') : (segMeta.dark ? '#12172b' : '#181e36');
      ctx.beginPath();
      ctx.moveTo(c1 - roadHalf, y1 + 1);
      ctx.lineTo(c2 - roadHalf, y2 - 1);
      ctx.lineTo(c2 + roadHalf, y2 - 1);
      ctx.lineTo(c1 + roadHalf, y1 + 1);
      ctx.closePath();
      ctx.fill();

      // Crisp 3-Lane dividers
      if ((sIdxCur % 2 === 0) && !segMeta.finish) {
        ctx.fillStyle = st.roadAccent;
        var dashY1 = y1 - (y1 - y2) * 0.18;
        var dashY2 = y2 + (y1 - y2) * 0.18;
        var mc1 = c1 + (c2 - c1) * 0.18;
        var mc2 = c1 + (c2 - c1) * 0.82;
        for (var l = -1; l <= 1; l += 2) {
          var off = roadHalf * 0.34 * l;
          ctx.beginPath();
          ctx.moveTo(mc1 + off - 2.5, dashY1);
          ctx.lineTo(mc2 + off - 2.5, dashY2);
          ctx.lineTo(mc2 + off + 2.5, dashY2);
          ctx.lineTo(mc1 + off + 2.5, dashY1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 3. Symmetrical Roadside Decorations (Arches, Holo Pedestals, Mile Pylons & Desert Props)
    for (var bi = 0; bi < roadDecors.length; bi++) {
      var dec = roadDecors[bi];
      if (!dec.topFriendly) continue;
      var bDz = relZ(dec.segIndex * SEG_LEN, trackZ);
      if (bDz > -SEG_LEN * 2 && bDz < SEG_LEN * segVisibleCount) {
        var by = playerScreenY - bDz * pxPerWorldUnit;
        var bc = centerAtDist(bDz);
        var decBox = dec.sheet === 'billboards' ? SPRITES.billboards[dec.propKey] : SPRITES.props[dec.propKey];
        if (!decBox) continue;
        if (dec.type === 'arch') {
          var aw = roadHalf * 2.26;
          var ah = aw * (decBox.sh / decBox.sw) * 0.36;
          drawSpriteBox(dec.sheet, decBox, bc - aw * 0.5, by - ah * 0.7, aw, ah, 0.92);
        } else {
          var sw = Math.min(46, roadHalf * (dec.scaleW * 0.85));
          var sh = sw * (decBox.sh / decBox.sw);
          var edge = bc + dec.side * roadHalf * dec.offsetMult;
          var bx = dec.side < 0 ? (edge - sw) : edge;
          drawSpriteBox(dec.sheet, decBox, bx, by - sh * 0.5, sw, sh, 0.9);
        }
      }
    }

    // 4. Boost Pads & Obstacles
    for (var oi = 0; oi < obstaclePool.items.length; oi++) {
      var ob = obstaclePool.items[oi];
      if (!ob.active) continue;
      var odz = relZ(ob.z, trackZ);
      if (odz > -SEG_LEN * 2 && odz < SEG_LEN * segVisibleCount) {
        var oy = playerScreenY - odz * pxPerWorldUnit;
        var ox = centerAtDist(odz) + ob.laneX * roadHalf * 0.85;
        var box = ob.isBoostPad ? SPRITES.props[ob.kind] : SPRITES.obstacles[ob.kind];
        var oSize = ob.isBoostPad ? Math.min(64, roadW * 0.175) : Math.min(54, roadW * 0.145);
        var oh = oSize * (box.sh / box.sw);
        drawSpriteBox('roadPack', box, ox - oSize * 0.5, oy - oh * 0.5, oSize, oh);
      }
    }

    // 5. Rewards (Money, Burger, Shake) - compact tokens centered cleanly in lanes
    var rFrame = Math.floor(animClock * 7) % 4;
    for (var ri = 0; ri < rewardPool.items.length; ri++) {
      var rw = rewardPool.items[ri];
      if (!rw.active) continue;
      var rdz = relZ(rw.z, trackZ);
      if (rdz > -SEG_LEN * 2 && rdz < SEG_LEN * segVisibleCount) {
        var ry = playerScreenY - rdz * pxPerWorldUnit + Math.sin(rw.bobPhase) * 3;
        var rx = centerAtDist(rdz) + rw.laneX * roadHalf * 0.85;
        drawRewardSprite(rw.kind, rx, ry + 14, Math.min(28, roadW * 0.078), rFrame);
      }
    }

    // 6. Player Top-Down Food Van (`Food Van (Top-Down View - Top Mode).png`) - bold, readable scale
    var vanBox = steerState < -0.22
      ? SPRITES.vanTop.left
      : (steerState > 0.22 ? SPRITES.vanTop.right : SPRITES.vanTop.straight);
    var pXScreen = Math.round(centerAtDist(0) + playerX * roadHalf * 0.85);
    var vanW = Math.min(92, roadW * 0.24);
    var vanH = Math.round(vanW * (vanBox.sh / vanBox.sw));
    var isBoosting = (padBoostTimer > 0 || keys.boost || isPointerPressed('boost'));

    if (isBoosting) {
      ctx.save();
      var flameGrad = ctx.createRadialGradient(pXScreen, playerScreenY + vanH * 0.45, 2, pXScreen, playerScreenY + vanH * 0.62, vanW * 0.58);
      flameGrad.addColorStop(0, 'rgba(34, 211, 238, 0.92)');
      flameGrad.addColorStop(0.55, 'rgba(232, 121, 249, 0.55)');
      flameGrad.addColorStop(1, 'rgba(232, 121, 249, 0)');
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.arc(pXScreen, playerScreenY + vanH * 0.56, vanW * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dual warm headlight cones in TOP view when lights are ON
    if (vanLightsOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var coneGrad = ctx.createLinearGradient(pXScreen, playerScreenY - vanH * 0.4, pXScreen, playerScreenY - vanH * 2.2);
      coneGrad.addColorStop(0, 'rgba(255, 224, 130, 0.36)');
      coneGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(pXScreen - vanW * 0.28, playerScreenY - vanH * 0.42);
      ctx.lineTo(pXScreen - vanW * 0.92, playerScreenY - vanH * 2.15);
      ctx.lineTo(pXScreen + vanW * 0.92, playerScreenY - vanH * 2.15);
      ctx.lineTo(pXScreen + vanW * 0.28, playerScreenY - vanH * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    var blinkHide = invulnTimer > 0 && Math.floor(invulnTimer * 18) % 2 === 0;
    if (!blinkHide) {
      if (!drawSpriteBox('vanTop', vanBox, pXScreen - vanW * 0.5, playerScreenY - vanH * 0.5, vanW, vanH)) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(pXScreen - vanW * 0.35, playerScreenY - vanH * 0.4, vanW * 0.7, vanH * 0.8);
      }
    }

    // 7. Overhead Delivery Drones + Beams above road
    for (var di = 0; di < dronePool.items.length; di++) {
      var dr = dronePool.items[di];
      if (!dr.active) continue;
      var ddz = relZ(dr.z, trackZ);
      if (ddz > -SEG_LEN * 2 && ddz < SEG_LEN * segVisibleCount) {
        var dy = playerScreenY - ddz * pxPerWorldUnit;
        var dx = centerAtDist(ddz) + dr.laneX * roadHalf * 0.85;
        var dw = Math.min(106, roadW * 0.32);
        var dh = dw * (SPRITES.drone.full.sh / SPRITES.drone.full.sw);
        drawSpriteBox('drone', SPRITES.drone.full, dx - dw * 0.5, dy - dh * 0.55, dw, dh);
      }
    }

    // 8. Pickup Bursts & Optical Warp Lines
    drawBurstEffects();
    if (isBoosting && assetReady('speedLines')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45;
      ctx.drawImage(assets.speedLines.img, 0, 0, 1220, 680, 0, 0, w, h);
      ctx.restore();
    }
  }

  // =========================================================================
  // 12. MAIN FRAME LOOP & CAMERA TRANSITION BLEND
  // =========================================================================
  function renderFrame() {
    ctx.save();
    if (shakeTimer > 0 && gameState === 'running') {
      var amp = shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    }

    if (cameraMode === 'fpp') renderFpp();
    else renderTop();

    // Instant camera swap flash showing 2.5D Back Van preview cleanly
    if (camTransition > 0.02) {
      ctx.save();
      ctx.globalAlpha = camTransition * 0.55;
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(0, 0, canvasW, canvasH);
      var bBox = SPRITES.vanBack.boost;
      var bw = Math.min(canvasW, canvasH) * 0.35;
      var bh = bw * (bBox.sh / bBox.sw);
      drawSpriteBox('vanBack', bBox, canvasW * 0.5 - bw * 0.5, canvasH * 0.5 - bh * 0.5, bw, bh, camTransition);
      ctx.restore();
    }

    if (gameState !== 'title') {
      drawStagePillBadge();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTime) / 1000));
    lastTime = ts;

    if (gameState === 'running') {
      updateSimulation(dt);
    }
    renderFrame();

    if (modal.classList.contains('is-open')) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  // =========================================================================
  // 13. CONTROLS, MULTI-TOUCH, CAMERA TOGGLE & MODAL LIFECYCLE
  // =========================================================================
  function toggleCamera(forcedMode) {
    var nextMode = forcedMode || (cameraMode === 'fpp' ? 'top' : 'fpp');
    if (nextMode === cameraMode) return;
    cameraMode = nextMode;
    camTransition = 0.85;
    sfx.camSwap();
    syncCameraButtons();
  }

  function startOrResumeMission() {
    ensureAudio();
    if (gameState === 'paused') {
      gameState = 'running';
      if (ui.pauseIcon) ui.pauseIcon.textContent = 'pause';
      hideOverlay();
      return;
    }
    resetGame();
    gameState = 'running';
    if (ui.pauseIcon) ui.pauseIcon.textContent = 'pause';
    hideOverlay();
  }

  function togglePause() {
    if (gameState === 'running') {
      gameState = 'paused';
      if (ui.pauseIcon) ui.pauseIcon.textContent = 'play_arrow';
      showOverlay('paused');
    } else if (gameState === 'paused') {
      startOrResumeMission();
    }
  }

  function openModal() {
    if (modal.classList.contains('is-open')) return;
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    resizeCanvas();
    if (gameState === 'title') {
      resetGame();
      showOverlay('title');
    }
    lastTime = 0;
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function closeModal() {
    if (gameState === 'running') {
      gameState = 'paused';
      if (ui.pauseIcon) ui.pauseIcon.textContent = 'play_arrow';
    }
    commitRunToSave();
    activePointers.clear();
    keys.left = keys.right = keys.boost = keys.brake = false;
    modal.classList.remove('is-open');
    modal.classList.add('hidden');
    modal.style.display = '';
    document.body.style.overflow = '';
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function bindTouchAction(btn, action) {
    if (!btn) return;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      ensureAudio();
      if (btn.setPointerCapture) {
        try { btn.setPointerCapture(e.pointerId); } catch (err) { }
      }
      activePointers.set(e.pointerId, action);
      btn.classList.add('is-pressed');
    });

    function clearPointer(e) {
      activePointers.delete(e.pointerId);
      if (!isPointerPressed(action)) btn.classList.remove('is-pressed');
    }

    btn.addEventListener('pointerup', clearPointer);
    btn.addEventListener('pointercancel', clearPointer);
  }

  function wireEvents() {
    // Launch triggers (hero food truck double-click + button click)
    if (heroCard) {
      heroCard.addEventListener('dblclick', function (e) {
        if (e.target && e.target.closest && e.target.closest('.hero-light-trigger')) return;
        openModal();
      });
    }
    if (heroSvg) {
      heroSvg.addEventListener('dblclick', function (e) {
        if (e.target && e.target.closest && e.target.closest('.hero-light-trigger')) return;
        e.stopPropagation();
        openModal();
      });
    }
    if (launchBtn) {
      launchBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openModal();
      });
    }

    // HUD & Menu buttons
    if (ui.startBtn) ui.startBtn.addEventListener('click', startOrResumeMission);
    if (ui.pauseBtn) ui.pauseBtn.addEventListener('click', togglePause);
    if (ui.closeBtn) ui.closeBtn.addEventListener('click', closeModal);
    if (ui.camBtn) ui.camBtn.addEventListener('click', function () { toggleCamera(); });
    if (ui.camThumbBtn) ui.camThumbBtn.addEventListener('click', function () { toggleCamera(); });
    if (ui.modeFppBtn) ui.modeFppBtn.addEventListener('click', function () { toggleCamera('fpp'); });
    if (ui.modeTopBtn) ui.modeTopBtn.addEventListener('click', function () { toggleCamera('top'); });

    if (ui.muteBtn) {
      ui.muteBtn.addEventListener('click', function () {
        soundEnabled = !soundEnabled;
        if (ui.muteIcon) ui.muteIcon.textContent = soundEnabled ? 'volume_up' : 'volume_off';
        try { localStorage.setItem('hungryRoadsterSfx', soundEnabled ? 'on' : 'off'); } catch (e) { }
        if (soundEnabled) ensureAudio();
      });
    }

    // Multi-touch controls
    bindTouchAction(ui.leftBtn, 'left');
    bindTouchAction(ui.rightBtn, 'right');
    bindTouchAction(ui.boostBtn, 'boost');
    bindTouchAction(ui.brakeBtn, 'brake');

    // Direct canvas horizontal drag steering + tap-half assist
    canvas.addEventListener('pointerdown', function (e) {
      if (gameState !== 'running') return;
      ensureAudio();
      dragAnchor = { id: e.pointerId, startX: e.clientX, basePlayerX: playerX };
      activePointers.set(e.pointerId, 'drag');
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!dragAnchor || dragAnchor.id !== e.pointerId || gameState !== 'running') return;
      var deltaNorm = ((e.clientX - dragAnchor.startX) / Math.max(180, canvasW * 0.45));
      playerX = Math.max(-0.92, Math.min(0.92, dragAnchor.basePlayerX + deltaNorm));
      steerState = Math.max(-1, Math.min(1, deltaNorm * 3.5));
    });

    function endCanvasDrag(e) {
      if (dragAnchor && dragAnchor.id === e.pointerId) {
        dragAnchor = null;
      }
      activePointers.delete(e.pointerId);
    }

    canvas.addEventListener('pointerup', endCanvasDrag);
    canvas.addEventListener('pointercancel', endCanvasDrag);

    // Keyboard controls
    window.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      var k = e.key;
      if (k === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (k === 'v' || k === 'V') {
        e.preventDefault();
        toggleCamera();
        return;
      }
      if (k === 'm' || k === 'M') {
        e.preventDefault();
        if (ui.muteBtn) ui.muteBtn.click();
        return;
      }
      if (k === ' ' || k === 'p' || k === 'P') {
        e.preventDefault();
        if (gameState === 'title' || gameState === 'gameover') startOrResumeMission();
        else togglePause();
        return;
      }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; e.preventDefault(); }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; e.preventDefault(); }
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { keys.boost = true; e.preventDefault(); }
      if (k === 'ArrowDown' || k === 's' || k === 'S') { keys.brake = true; e.preventDefault(); }
    });

    window.addEventListener('keyup', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.boost = false;
      if (k === 'ArrowDown' || k === 's' || k === 'S') keys.brake = false;
    });

    window.addEventListener('resize', function () {
      if (modal.classList.contains('is-open')) resizeCanvas();
    });
  }

  // Initialize
  syncCarriedPreferences();
  loadPersistence();
  buildTrack();
  preloadAssets();
  syncCameraButtons();
  updateHud();
  syncOverlayTotals();
  wireEvents();

  // Lightweight inspection & QA hook + lights/sfx live sync
  window.HungryRoadsterDash = {
    open: openModal,
    close: closeModal,
    start: startOrResumeMission,
    toggleCamera: toggleCamera,
    setLights: function (on) {
      vanLightsOn = !!on;
      try { localStorage.setItem('hungryRoadsterLights', vanLightsOn ? 'on' : 'off'); } catch (e) { }
    },
    setSound: function (on) {
      soundEnabled = !!on;
      if (ui.muteIcon) ui.muteIcon.textContent = soundEnabled ? 'volume_up' : 'volume_off';
      try { localStorage.setItem('hungryRoadsterSfx', soundEnabled ? 'on' : 'off'); } catch (e) { }
      if (soundEnabled) ensureAudio();
    },
    getState: function () {
      return {
        gameState: gameState,
        cameraMode: cameraMode,
        vanLightsOn: vanLightsOn,
        soundEnabled: soundEnabled,
        stage: stage,
        score: Math.floor(score),
        money: moneyCount,
        burgers: burgerCount,
        shakes: shakeCount,
        hull: hull,
        speed: Math.round(speed),
        trackZ: Math.round(trackZ),
        playerX: Number(playerX.toFixed(3))
      };
    },
    getAssetReport: function () {
      return {
        metrics: Object.assign({}, assetMetrics),
        files: ASSET_SPECS.map(function (s) {
          var rec = assets[s.key];
          return {
            key: s.key,
            file: s.file,
            encoded: rec ? rec.primarySrc : '',
            status: rec ? rec.status : 'unknown',
            width: rec && rec.img ? rec.img.naturalWidth : 0,
            height: rec && rec.img ? rec.img.naturalHeight : 0
          };
        })
      };
    }
  };
})();
