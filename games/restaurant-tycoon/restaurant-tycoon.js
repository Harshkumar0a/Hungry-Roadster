/* ==========================================================================
   THE HUNGRY ROADSTER — RESTAURANT TYCOON 2.5D (30 LEVELS + CUSTOM PNG SPRITES)
   Namespace: RestaurantTycoonGame | Save Key: restaurant-tycoon-save-v1
   Pure Vanilla JS + Canvas 2.5D Painter's Algorithm (zero frameworks/libraries).
   ========================================================================== */
(function () {
  'use strict';

  var SAVE_KEY = 'restaurant-tycoon-save-v1';
  var VIEW_KEY = 'hungryRoadsterTycoonView';
  var ASSET_DIR = 'restaurant-tycoon Assets';
  var SCENE_W = 960;
  var SCENE_H = 540;

  // =========================================================================
  // 1. ASSET FILENAME MAP (Edit filenames here if you rename files later)
  // Loader automatically tries BOTH exact name (.png.png) and single .png.
  // =========================================================================
  var ASSET_FILES = {
    // Floor & Environment
    floorTile: 'rt-floor-tile.png',
    wallBack: 'rt-wall-back.png',
    windowDay: 'rt-window-day.png',
    windowNight: 'rt-window-night.png',
    entranceDoor: 'rt-entrance-door.png',
    lampGlow: 'rt-lamp-glow.png',
    plantPot: 'rt-plant-pot.png',
    // Kitchen & Counters
    stoveIdle: 'rt-stove-idle.png',
    stoveCooking: 'rt-stove-cooking.png',
    passCounter: 'rt-pass-counter.png',
    fridgeUnit: 'rt-fridge-unit.png',
    // Tables
    table2p: 'rt-table-2p-free.png',
    table4p: 'rt-table-4p-free.png',
    tableDirty: 'rt-table-dirty.png',
    // Characters
    waiterIdle: 'rt-waiter-idle.png',
    waiterCarry: 'rt-waiter-carry.png',
    custCasual: 'rt-cust-casual.png',
    custVip: 'rt-cust-vip.png',
    // Dishes & Icons
    dishMaggi: 'rt-dish-maggi.png',
    dishGarlicBread: 'rt-dish-garlic-bread.png',
    dishTeaCoffee: 'rt-dish-tea-coffee.png',
    dishShake: 'rt-dish-shake.png',
    dishPastaBurger: 'rt-dish-pasta-burger.png',
    iconCoin: 'rt-icon-coin-stack.png',
    iconStar: 'rt-icon-star.png',
    iconBroom: 'rt-icon-broom.png'
  };

  // =========================================================================
  // 2. TWEAKABLE GAME CONFIG (Dish Prices, Spawn Rates & 30 Level Targets)
  // =========================================================================
  var RT_CONFIG = {
    // Dish Prices (₹), Cooking Time (cookSec), and Sprite Key
    MENU: [
      { id: 'maggi', name: 'Masala Maggi', shortLabel: 'Maggi', emoji: '🍜', price: 70, cookSec: 2.9, minLevel: 1, sprite: 'dishMaggi' },
      { id: 'tea_coffee', name: 'Tea / Coffee', shortLabel: 'Tea', emoji: '☕', price: 50, cookSec: 2.2, minLevel: 1, sprite: 'dishTeaCoffee' },
      { id: 'garlic_bread', name: 'Garlic Bread', shortLabel: 'Garlic Brd', emoji: '🥖', price: 115, cookSec: 3.6, minLevel: 6, sprite: 'dishGarlicBread' },
      { id: 'shake', name: 'Thick Shake', shortLabel: 'Shake', emoji: '🥤', price: 145, cookSec: 3.2, minLevel: 6, sprite: 'dishShake' },
      { id: 'pasta_burger', name: 'Pasta & Burger', shortLabel: 'Pasta/Bgr', emoji: '🍔', price: 195, cookSec: 4.5, minLevel: 13, sprite: 'dishPastaBurger' }
    ],

    // 30-Level Campaign Generator (Adjust tier targets, spawnSec, patienceMult & wages here!)
    LEVELS: (function buildThirtyLevels() {
      var names = [
        // Tier 1: Levels 1–5 (Roadside & Tea Roots)
        'Tea Cart', 'Corner Kettle', 'Maggi Point', 'Evening Tapri', 'Roadside Stall',
        // Tier 2: Levels 6–12 (Neighborhood Cafe)
        'Chai Stop', 'Local Cafe', 'Corner Bakery', 'Shake Shack', 'Toast Lounge', 'Campus Hangout', 'Cafe Hub',
        // Tier 3: Levels 13–20 (Busy Bistro & Grill)
        'Snack Bistro', 'Bistro Grill', 'Noodle Bar', 'Burger House', 'Street Kitchen', 'Downtown Diner', 'Grill Room', 'Busy Bistro',
        // Tier 4: Levels 21–26 (Fine Dine & VIP Lounge)
        'Evening Terrace', 'Velvet Booth', 'Chef Table', 'VIP Lounge', 'Gold Standard', 'Fine Dine',
        // Tier 5: Levels 27–30 (Flagship Empire)
        'Prime Avenue', 'Grand Kitchen', 'Star Pavilion', 'Flagship Empire'
      ];
      // Cumulative revenue goal targets (₹) for Levels 1–30
      var goals = [
        400, 900, 1500, 2300, 3200,
        4500, 6200, 8200, 10500, 13000, 15800, 19000,
        22800, 27000, 31800, 37200, 43200, 50000, 57800, 66500,
        76500, 88000, 101000, 116000, 133000, 152000,
        175000, 200000, 230000, 265000
      ];

      var list = [];
      for (var lv = 1; lv <= 30; lv++) {
        var tier = 'Tier 1 • Roadside & Tea Roots';
        var minTables = 2;
        var waiters = 0;
        var minRating = 2.8 + (lv - 1) * 0.05;
        var spawnSec = 4.3 - (lv - 1) * 0.085;
        var rushWaveChance = 0;
        var vipChance = 0;
        var patienceMult = 1.0;
        var expensePerCycle = 65 + lv * 22;
        var perks = 'Maggi & Tea • Manual Cash';

        if (lv <= 5) {
          minTables = lv <= 2 ? 2 : (lv <= 4 ? 3 : 4);
          waiters = 0;
          rushWaveChance = 0;
          vipChance = 0;
          patienceMult = 1.05;
          perks = minTables + ' Tables • Maggi & Tea • Manual Service';
        } else if (lv <= 12) {
          tier = 'Tier 2 • Neighborhood Cafe';
          minTables = lv <= 8 ? 4 : 5;
          waiters = 1;
          rushWaveChance = 0.12 + (lv - 6) * 0.03;
          vipChance = lv >= 10 ? 0.04 : 0;
          patienceMult = 0.96;
          perks = minTables + ' Tables • 1st Auto-Waiter • Garlic Bread & Shakes';
        } else if (lv <= 20) {
          tier = 'Tier 3 • Busy Bistro & Grill';
          minTables = lv <= 15 ? 6 : 7;
          waiters = 1;
          rushWaveChance = 0.30 + (lv - 13) * 0.025;
          vipChance = 0.08 + (lv - 13) * 0.012;
          patienceMult = 0.86;
          perks = minTables + ' Tables • 4-Seater Booths • Pasta & Burgers';
        } else if (lv <= 26) {
          tier = 'Tier 4 • Fine Dine & VIP Lounge';
          minTables = 8;
          waiters = 2;
          rushWaveChance = 0.44 + (lv - 21) * 0.02;
          vipChance = 0.20 + (lv - 21) * 0.02;
          patienceMult = 0.78;
          expensePerCycle = 240 + lv * 28;
          perks = '8 Tables • 2nd Waiter • VIP Guests (2x Tip)';
        } else {
          tier = 'Tier 5 • Flagship Empire';
          minTables = 8;
          waiters = 2;
          rushWaveChance = 0.56 + (lv - 27) * 0.03;
          vipChance = 0.30 + (lv - 27) * 0.02;
          patienceMult = 0.72;
          expensePerCycle = 380 + lv * 34;
          perks = 'Full Floor • Auto-Collect POS Ready • Peak Rush';
        }

        list.push({
          level: lv,
          name: names[lv - 1],
          tier: tier,
          minTables: minTables,
          waiters: waiters,
          goalCash: goals[lv - 1],
          minRating: Number(Math.min(4.5, minRating).toFixed(1)),
          spawnSec: Math.max(1.55, Number(spawnSec.toFixed(2))),
          rushWaveChance: Math.min(0.68, rushWaveChance),
          vipChance: Math.min(0.38, vipChance),
          patienceMult: patienceMult,
          expensePerCycle: expensePerCycle,
          perks: perks
        });
      }
      return list;
    })(),

    // Exponential Upgrade Shop Formula: cost = Math.floor(baseCost * Math.pow(1.35, currentLevel))
    UPGRADES: [
      { id: 'addTable', name: 'Add Table', desc: 'Unlock extra dining table (max 8 tables)', baseCost: 260, maxLevel: 6 },
      { id: 'kitchenSpeed', name: 'Kitchen Speed', desc: '-10% cooking prep time per level', baseCost: 220, maxLevel: 7 },
      { id: 'waiterSpeed', name: 'Waiter Speed', desc: '+15% waiter movement speed per level', baseCost: 280, maxLevel: 7 },
      { id: 'waiterCapacity', name: 'Waiter Capacity', desc: 'Carry 1 to 3 dishes at once', baseCost: 520, maxLevel: 2 },
      { id: 'decor', name: 'Decor & Ambience', desc: 'Slower patience drain & higher tips', baseCost: 240, maxLevel: 8 },
      { id: 'autoPos', name: 'Auto-Collect POS', desc: 'Automatically collects bills on payment', baseCost: 2400, maxLevel: 1 }
    ],

    MAX_TABLES: 8,
    MAX_QUEUE: 5,
    BASE_PATIENCE_SEC: 28,
    VIP_PATIENCE_MULT: 0.70,
    SPEED_TIP_PATIENCE_THRESHOLD: 0.60,
    SPEED_TIP_MULTIPLIER: 1.20,
    VIP_TIP_MULTIPLIER: 2.0,
    EATING_SEC: 3.5,
    TAKING_ORDER_SEC: 1.15,
    CLEANING_SEC: 0.85,
    COLLECT_CASH_SEC: 0.55,
    EXPENSE_INTERVAL_SEC: 45,
    BASE_WAITER_SPEED_PX: 220,
    WALKING_GUEST_SPEED_PX: 290,
    GAME_MINUTES_PER_SEC: 8
  };

  // Logical 960x540 layout coordinates for the 2.5D scene
  var SCENE_LAYOUT = {
    entranceDoor: { x: 68, y: 152 },
    kitchenPassPt: { x: 752, y: 392 },
    fridgePt: { x: 896, y: 148 },
    stoveSlots: [
      { x: 792, y: 192, label: 'Stove 1' },
      { x: 792, y: 278, label: 'Stove 2' }
    ],
    passSlotsStart: { x: 792, y: 392 },
    tableCoords: [
      { x: 215, y: 228, seats: 2 }, { x: 350, y: 228, seats: 2 }, { x: 486, y: 228, seats: 4 }, { x: 622, y: 228, seats: 4 },
      { x: 215, y: 405, seats: 2 }, { x: 350, y: 405, seats: 4 }, { x: 486, y: 405, seats: 4 }, { x: 622, y: 405, seats: 4 }
    ]
  };

  // =========================================================================
  // 3. SAFE PNG PRELOADER + EDGE FLOOD-FILL WHITE-BG CLEANUP + AUTO-TRIM
  // =========================================================================
  var spriteBank = {}; // key -> { canvas, w, h, ready, src }
  var assetStats = { loaded: 0, fallback: 0, total: Object.keys(ASSET_FILES).length };

  function buildAssetUrl(filename) {
    return encodeURI(ASSET_DIR + '/' + filename);
  }

  function cleanWhiteBackgroundAndTrim(img, keepTile) {
    var maxSide = keepTile ? 260 : 220;
    var scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    var w = Math.max(16, Math.round((img.naturalWidth || 1) * scale));
    var h = Math.max(16, Math.round((img.naturalHeight || 1) * scale));

    var tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    var tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(img, 0, 0, w, h);

    // On file:// origins, getImageData throws SecurityError -> catch gracefully
    var imgData;
    try {
      imgData = tctx.getImageData(0, 0, w, h);
    } catch (e) {
      return { canvas: img, w: img.naturalWidth, h: img.naturalHeight };
    }

    var data = imgData.data;
    var visited = new Uint8Array(w * h);
    var stack = [];

    function isNearWhite(idx) {
      var r = data[idx], g = data[idx + 1], b = data[idx + 2];
      var maxC = Math.max(r, g, b);
      var minC = Math.min(r, g, b);
      // Clear white / pale grey studio background & subtle watermark corner
      return (r >= 228 && g >= 228 && b >= 226 && (maxC - minC) <= 26);
    }

    // Seed flood-fill from all 4 image borders so interior white highlights stay intact
    for (var bx = 0; bx < w; bx++) {
      stack.push(bx);
      stack.push((h - 1) * w + bx);
    }
    for (var by = 1; by < h - 1; by++) {
      stack.push(by * w);
      stack.push(by * w + (w - 1));
    }

    while (stack.length > 0) {
      var pos = stack.pop();
      if (pos < 0 || pos >= w * h || visited[pos]) continue;
      visited[pos] = 1;
      var p4 = pos * 4;
      if (!isNearWhite(p4)) continue;
      data[p4 + 3] = 0; // Transparent

      var px = pos % w;
      var py = (pos - px) / w;
      if (px > 0) stack.push(pos - 1);
      if (px < w - 1) stack.push(pos + 1);
      if (py > 0) stack.push(pos - w);
      if (py < h - 1) stack.push(pos + w);
    }

    // Soften 1px fringe + drop tiny stray sparkles in bottom-right corner
    var minX = w, minY = h, maxX = 0, maxY = 0, opaqueCount = 0;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i4 = (y * w + x) * 4;
        if (data[i4 + 3] > 20) {
          // Ignore tiny low-contrast corner watermark specks
          if (x > w * 0.84 && y > h * 0.78 && data[i4] > 205 && data[i4 + 1] > 205 && data[i4 + 2] > 205) {
            data[i4 + 3] = 0;
            continue;
          }
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          opaqueCount++;
        }
      }
    }

    tctx.putImageData(imgData, 0, 0);

    if (opaqueCount < 20 || maxX <= minX || maxY <= minY) {
      return { canvas: tmp, w: w, h: h };
    }

    var pad = 2;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    var tw = Math.min(w - minX, (maxX - minX + 1) + pad * 2);
    var th = Math.min(h - minY, (maxY - minY + 1) + pad * 2);

    var out = document.createElement('canvas');
    out.width = tw;
    out.height = th;
    out.getContext('2d').drawImage(tmp, minX, minY, tw, th, 0, 0, tw, th);
    return { canvas: out, w: tw, h: th };
  }

  function updateAssetChip() {
    var chip = document.getElementById('rt-asset-chip');
    if (!chip) return;
    var done = assetStats.loaded + assetStats.fallback;
    if (done < assetStats.total) {
      chip.textContent = 'Sprites: ' + assetStats.loaded + '/' + assetStats.total;
    } else {
      chip.textContent = 'Sprites ready (' + assetStats.loaded + '/' + assetStats.total + ')';
      setTimeout(function () { chip.classList.add('is-hidden'); }, 1800);
    }
  }

  function preloadAssets() {
    Object.keys(ASSET_FILES).forEach(function (key) {
      var baseName = ASSET_FILES[key];
      // Actual files in "restaurant-tycoon Assets" may have double ".png.png" extension
      var candidates = [baseName + '.png', baseName];
      var attempt = 0;

      function tryLoad() {
        var img = new Image();
        img.decoding = 'async';
        var src = buildAssetUrl(candidates[attempt]);
        img.onload = function () {
          var isFloorOrWall = key === 'floorTile' || key === 'wallBack';
          var processed = cleanWhiteBackgroundAndTrim(img, isFloorOrWall);
          spriteBank[key] = {
            canvas: processed.canvas,
            w: processed.w,
            h: processed.h,
            ready: true,
            src: src
          };
          assetStats.loaded += 1;
          backdropDirty = true;
          updateAssetChip();
        };
        img.onerror = function () {
          attempt += 1;
          if (attempt < candidates.length) {
            tryLoad();
          } else {
            spriteBank[key] = { ready: false, src: src };
            assetStats.fallback += 1;
            updateAssetChip();
          }
        };
        img.src = src;
      }

      tryLoad();
    });
  }

  function drawSpriteFit(targetCtx, key, cx, bottomY, maxW, maxH) {
    var sp = spriteBank[key];
    if (!sp || !sp.ready || !sp.canvas) return false;
    var scale = Math.min(maxW / sp.w, maxH / sp.h);
    var dw = sp.w * scale;
    var dh = sp.h * scale;
    targetCtx.drawImage(sp.canvas, cx - dw * 0.5, bottomY - dh, dw, dh);
    return true;
  }

  function drawSpriteCenter(targetCtx, key, cx, cy, maxW, maxH) {
    var sp = spriteBank[key];
    if (!sp || !sp.ready || !sp.canvas) return false;
    var scale = Math.min(maxW / sp.w, maxH / sp.h);
    var dw = sp.w * scale;
    var dh = sp.h * scale;
    targetCtx.drawImage(sp.canvas, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
    return true;
  }

  // =========================================================================
  // 4. PREFERENCES & WEB AUDIO API LIGHTWEIGHT SYNTH
  // =========================================================================
  var audioCtx = null;
  var soundMuted = false;
  var lightsOn = true;
  var viewMode = '2.5d';

  try {
    var initParams = new URLSearchParams(window.location.search);
    var qSfx = initParams.get('sfx');
    if (qSfx === 'off') soundMuted = true;
    else if (!qSfx && localStorage.getItem('hungryRoadsterSfx') === 'off') soundMuted = true;

    var qLights = initParams.get('lights');
    if (qLights === 'off') lightsOn = false;
    else if (!qLights && localStorage.getItem('hungryRoadsterLights') === 'off') lightsOn = false;

    var savedView = localStorage.getItem(VIEW_KEY);
    if (savedView === 'flat' || savedView === '2.5d') viewMode = savedView;
  } catch (e) { }

  function ensureAudio() {
    if (soundMuted) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () { });
    }
    return audioCtx;
  }

  function tone(freq, dur, type, gainVal, delay) {
    var actx = ensureAudio();
    if (!actx) return;
    var now = actx.currentTime + (delay || 0);
    var osc = actx.createOscillator();
    var g = actx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal || 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(actx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  var sfx = {
    tap: function () { tone(520, 0.06, 'triangle', 0.035); },
    order: function () { tone(440, 0.08, 'sine', 0.045); tone(587, 0.1, 'sine', 0.04, 0.07); },
    ready: function () { tone(740, 0.08, 'triangle', 0.045); tone(987, 0.12, 'triangle', 0.04, 0.08); },
    coin: function () { tone(880, 0.07, 'sine', 0.05); tone(1318, 0.13, 'sine', 0.05, 0.06); },
    clean: function () { tone(360, 0.07, 'sine', 0.03); tone(480, 0.08, 'sine', 0.03, 0.05); },
    upgrade: function () { tone(523, 0.08, 'triangle', 0.05); tone(659, 0.08, 'triangle', 0.05, 0.07); tone(784, 0.14, 'triangle', 0.05, 0.14); },
    levelUp: function () { tone(523, 0.1, 'triangle', 0.06); tone(659, 0.1, 'triangle', 0.06, 0.09); tone(784, 0.1, 'triangle', 0.06, 0.18); tone(1046, 0.22, 'triangle', 0.06, 0.27); },
    angry: function () { tone(240, 0.14, 'sawtooth', 0.04); tone(175, 0.2, 'sawtooth', 0.035, 0.11); },
    expense: function () { tone(310, 0.12, 'sine', 0.04); tone(250, 0.16, 'sine', 0.035, 0.09); }
  };

  // =========================================================================
  // 5. STATE, PERSISTENCE & 5->30 LEVEL SAVE MIGRATION
  // =========================================================================
  var state = {
    campaignVersion: 2,
    cash: 250,
    totalEarned: 0,
    rating: 4.0,
    level: 1,
    customersServed: 0,
    expensesTimer: RT_CONFIG.EXPENSE_INTERVAL_SEC,
    clockMinutes: 7 * 60 + 30,
    upgrades: {
      addTable: 0,
      kitchenSpeed: 0,
      waiterSpeed: 0,
      waiterCapacity: 0,
      decor: 0,
      autoPos: 0
    }
  };

  var floor = {
    paused: false,
    animTime: 0,
    spawnTimer: 1.4,
    nextGuestId: 1,
    nextOrderId: 1,
    queue: [],
    walkingGuests: [],
    tables: [],
    kitchenQueue: [],
    readyPass: [],
    waiters: [],
    steamPuffs: [],
    floatPopups: [],
    needsTaskDispatch: true,
    dispatchCooldown: 0,
    kitchenSlotsMax: 3
  };

  var backdropCanvas = document.createElement('canvas');
  var backdropCtx = backdropCanvas.getContext('2d');
  var backdropDirty = true;
  var lastBackdropKey = '';

  var dom = {
    sceneStage: document.getElementById('rt-scene-stage'),
    canvas: document.getElementById('rt-scene-canvas'),
    hitboxesLayer: document.getElementById('rt-hitboxes-layer'),
    clockIcon: document.getElementById('rt-clock-icon'),
    clockTime: document.getElementById('rt-clock-time'),
    clockPhase: document.getElementById('rt-clock-phase'),
    viewToggleBtn: document.getElementById('rt-view-toggle-btn'),
    lightsBtn: document.getElementById('rt-lights-btn'),
    pauseBtn: document.getElementById('rt-pause-btn'),
    muteBtn: document.getElementById('rt-mute-btn'),
    cash: document.getElementById('rt-cash'),
    earned: document.getElementById('rt-earned'),
    rating: document.getElementById('rt-rating'),
    level: document.getElementById('rt-level'),
    levelName: document.getElementById('rt-level-name'),
    expenses: document.getElementById('rt-expenses'),
    tierLabel: document.getElementById('rt-tier-label'),
    goalText: document.getElementById('rt-goal-text'),
    goalFill: document.getElementById('rt-goal-fill'),
    perksText: document.getElementById('rt-perks-text'),
    waiterStatusRow: document.getElementById('rt-waiter-status-row'),
    bottomDock: document.getElementById('rt-bottom-dock'),
    drawerToggleBtn: document.getElementById('rt-drawer-toggle-btn'),
    upgradesList: document.getElementById('rt-upgrades-list'),
    menuList: document.getElementById('rt-menu-list'),
    saveCodeInput: document.getElementById('rt-save-code'),
    exportBtn: document.getElementById('rt-export-btn'),
    importBtn: document.getElementById('rt-import-btn'),
    resetBtn: document.getElementById('rt-reset-btn'),
    toast: document.getElementById('rt-toast')
  };

  var ctx = dom.canvas ? dom.canvas.getContext('2d') : null;

  function getLevelConfig(lvl) {
    var idx = Math.max(0, Math.min(RT_CONFIG.LEVELS.length - 1, (lvl || state.level) - 1));
    return RT_CONFIG.LEVELS[idx];
  }

  function getUpgradeLevel(id) { return state.upgrades[id] || 0; }
  function getUpgradeCost(spec) { return Math.floor(spec.baseCost * Math.pow(1.35, getUpgradeLevel(spec.id))); }
  function getActiveTableCount() {
    return Math.max(getLevelConfig().minTables, Math.min(RT_CONFIG.MAX_TABLES, 2 + getUpgradeLevel('addTable')));
  }
  function getWaiterSpeedPx() { return RT_CONFIG.BASE_WAITER_SPEED_PX * (1 + 0.15 * getUpgradeLevel('waiterSpeed')); }
  function getWaiterCapacity() { return 1 + Math.min(2, getUpgradeLevel('waiterCapacity')); }
  function getCookTimeMultiplier() { return Math.max(0.35, 1 - 0.10 * getUpgradeLevel('kitchenSpeed')); }
  function getPatienceDrainMultiplier() { return 1 / (1 + 0.12 * getUpgradeLevel('decor')); }
  function getDecorTipMultiplier() { return 1 + 0.15 * getUpgradeLevel('decor'); }
  function getUnlockedMenu() {
    return RT_CONFIG.MENU.filter(function (item) { return item.minLevel <= state.level; });
  }

  function getTimeOfDayInfo() {
    var mins = Math.floor(state.clockMinutes) % 1440;
    if (mins < 0) mins += 1440;
    var h24 = Math.floor(mins / 60);
    var m = mins % 60;
    var ampm = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12 || 12;
    var formatted = (h12 < 10 ? '0' : '') + h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
    var phase = 'Night', icon = '🌙';
    if (h24 >= 6 && h24 < 12) { phase = 'Morning'; icon = '🌅'; }
    else if (h24 >= 12 && h24 < 17) { phase = 'Afternoon'; icon = '☀️'; }
    else if (h24 >= 17 && h24 < 21) { phase = 'Evening'; icon = '🌇'; }
    return { formatted: formatted, phase: phase, icon: icon };
  }

  function syncTopControlsDOM() {
    var tod = getTimeOfDayInfo();
    if (dom.clockIcon) dom.clockIcon.textContent = tod.icon;
    if (dom.clockTime) dom.clockTime.textContent = tod.formatted;
    if (dom.clockPhase) dom.clockPhase.textContent = tod.phase;
    if (dom.lightsBtn) {
      dom.lightsBtn.textContent = lightsOn ? '💡 ON' : '💡 OFF';
      dom.lightsBtn.setAttribute('aria-pressed', String(lightsOn));
    }
    if (dom.viewToggleBtn) {
      dom.viewToggleBtn.textContent = viewMode === '2.5d' ? '📐 2.5D' : '🗺️ Flat';
      dom.viewToggleBtn.setAttribute('aria-pressed', String(viewMode === '2.5d'));
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.toast.classList.remove('is-visible'); }, 2600);
  }

  function spawnFloatPopup(x, y, text, color, iconKey) {
    floor.floatPopups.push({
      x: x, y: y, text: text, color: color || '#fde047', iconKey: iconKey || '', age: 0, life: 1.0
    });
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        campaignVersion: 2,
        cash: Math.round(state.cash),
        totalEarned: Math.round(state.totalEarned),
        rating: Number(state.rating.toFixed(2)),
        level: state.level,
        customersServed: state.customersServed,
        clockMinutes: Math.round(state.clockMinutes),
        upgrades: state.upgrades
      }));
    } catch (e) { }
  }

  function applyLoadedData(data) {
    if (!data || typeof data !== 'object') return false;
    if (typeof data.cash === 'number') state.cash = Math.max(0, data.cash);
    if (typeof data.totalEarned === 'number') state.totalEarned = Math.max(0, data.totalEarned);
    if (typeof data.rating === 'number') state.rating = Math.max(1.0, Math.min(5.0, data.rating));
    if (typeof data.level === 'number') state.level = Math.max(1, Math.min(30, Math.round(data.level)));
    if (typeof data.customersServed === 'number') state.customersServed = Math.max(0, data.customersServed);
    if (typeof data.clockMinutes === 'number') state.clockMinutes = data.clockMinutes % 1440;
    if (data.upgrades && typeof data.upgrades === 'object') {
      RT_CONFIG.UPGRADES.forEach(function (spec) {
        var v = Number(data.upgrades[spec.id] || 0);
        state.upgrades[spec.id] = Math.max(0, Math.min(spec.maxLevel, Math.floor(v)));
      });
    }
    // Migrate old 5-level saves seamlessly without losing coins/upgrades
    if (!data.campaignVersion) {
      state.campaignVersion = 2;
      while (state.level < 30 && state.totalEarned >= getLevelConfig(state.level).goalCash && state.rating >= getLevelConfig(state.level).minRating) {
        state.level += 1;
      }
      saveGame();
    }
    return true;
  }

  function loadGame() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) applyLoadedData(JSON.parse(raw));
    } catch (e) { }
  }

  function exportSaveCode() {
    return btoa(unescape(encodeURIComponent(JSON.stringify({
      v: 1, campaignVersion: 2,
      cash: Math.round(state.cash),
      totalEarned: Math.round(state.totalEarned),
      rating: Number(state.rating.toFixed(2)),
      level: state.level,
      customersServed: state.customersServed,
      clockMinutes: Math.round(state.clockMinutes),
      upgrades: state.upgrades
    }))));
  }

  function importSaveCode(code) {
    try {
      var trimmed = String(code || '').trim();
      if (!trimmed) return false;
      var decoded = trimmed.charAt(0) === '{' ? JSON.parse(trimmed) : JSON.parse(decodeURIComponent(escape(atob(trimmed))));
      if (!decoded || typeof decoded.cash !== 'number' || typeof decoded.level !== 'number') return false;
      applyLoadedData(decoded);
      syncTablesWithUnlockCount();
      syncWaitersWithLevel();
      saveGame();
      renderAllStaticUI();
      return true;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 6. TABLES, WAITERS, HITBOXES & PROGRESSION
  // =========================================================================
  function createTableObject(idx) {
    var pt = SCENE_LAYOUT.tableCoords[idx];
    return {
      index: idx,
      x: pt.x,
      y: pt.y,
      seats: pt.seats,
      unlocked: idx < getActiveTableCount(),
      status: 'FREE',
      guest: null,
      order: null,
      patience: 1,
      patienceMax: RT_CONFIG.BASE_PATIENCE_SEC,
      eatTimer: 0,
      dirtyTimer: 0,
      billAmount: 0,
      tipBonus: false,
      claimedByWaiterId: null
    };
  }

  function initTables() {
    floor.tables = [];
    for (var i = 0; i < RT_CONFIG.MAX_TABLES; i++) floor.tables.push(createTableObject(i));
    syncTablesWithUnlockCount();
  }

  function syncTablesWithUnlockCount() {
    var activeCount = getActiveTableCount();
    floor.tables.forEach(function (t, idx) { t.unlocked = idx < activeCount; });
    floor.kitchenSlotsMax = 2 + Math.min(4, Math.ceil(state.level / 6));
    syncAccessibleHitboxes();
  }

  function syncWaitersWithLevel() {
    var targetWaiters = getLevelConfig().waiters;
    while (floor.waiters.length < targetWaiters) {
      var id = floor.waiters.length + 1;
      floor.waiters.push({
        id: id,
        name: 'Waiter #' + id,
        state: 'IDLE',
        taskKind: null,
        targetTableIndex: -1,
        x: SCENE_LAYOUT.kitchenPassPt.x - 42,
        y: SCENE_LAYOUT.kitchenPassPt.y - 68 + (id - 1) * 48,
        timer: 0,
        carryingOrders: [],
        carryingDishes: [],
        moving: false
      });
    }
  }

  function syncAccessibleHitboxes() {
    if (!dom.hitboxesLayer) return;
    dom.hitboxesLayer.innerHTML = '';

    floor.tables.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rt-hitbox-btn';
      btn.setAttribute('data-table-index', String(t.index));
      btn.setAttribute('aria-label', 'Table ' + (t.index + 1) + (t.unlocked ? '' : ' (Locked)'));
      btn.disabled = !t.unlocked;
      btn.style.left = (((t.x - 58) / SCENE_W) * 100).toFixed(2) + '%';
      btn.style.top = (((t.y - 72) / SCENE_H) * 100).toFixed(2) + '%';
      btn.style.width = ((116 / SCENE_W) * 100).toFixed(2) + '%';
      btn.style.height = ((132 / SCENE_H) * 100).toFixed(2) + '%';
      btn.addEventListener('click', function () { onTableTap(t.index); });
      dom.hitboxesLayer.appendChild(btn);
    });

    var passContainer = document.createElement('div');
    passContainer.id = 'rt-pass-hitboxes';
    dom.hitboxesLayer.appendChild(passContainer);
    syncPassHitboxes();
  }

  function syncPassHitboxes() {
    var container = document.getElementById('rt-pass-hitboxes');
    if (!container) return;
    container.innerHTML = '';
    floor.readyPass.slice(0, 6).forEach(function (r, idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      var px = SCENE_LAYOUT.passSlotsStart.x + col * 68;
      var py = SCENE_LAYOUT.passSlotsStart.y + row * 38;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rt-hitbox-btn';
      btn.setAttribute('data-serve-table', String(r.tableIndex));
      btn.setAttribute('aria-label', 'Serve ' + r.item.name + ' to Table ' + (r.tableIndex + 1));
      btn.style.left = (((px - 32) / SCENE_W) * 100).toFixed(2) + '%';
      btn.style.top = (((py - 20) / SCENE_H) * 100).toFixed(2) + '%';
      btn.style.width = ((66 / SCENE_W) * 100).toFixed(2) + '%';
      btn.style.height = ((38 / SCENE_H) * 100).toFixed(2) + '%';
      btn.addEventListener('click', function () { onTableTap(r.tableIndex); });
      container.appendChild(btn);
    });
  }

  function checkLevelProgression() {
    while (state.level < RT_CONFIG.LEVELS.length) {
      var cfg = getLevelConfig(state.level);
      if (state.totalEarned >= cfg.goalCash && state.rating >= cfg.minRating) {
        state.level += 1;
        var nextCfg = getLevelConfig(state.level);
        var needed = Math.max(0, nextCfg.minTables - 2);
        if (state.upgrades.addTable < needed) state.upgrades.addTable = needed;
        syncTablesWithUnlockCount();
        syncWaitersWithLevel();
        sfx.levelUp();
        showToast('Level ' + state.level + '/30: ' + nextCfg.name + ' Unlocked!');
        saveGame();
        renderUpgrades();
        renderMenuList();
      } else {
        break;
      }
    }
  }

  // =========================================================================
  // 7. CUSTOMER SPAWN, WALKING, ORDER -> COOK -> SERVE -> CASH -> CLEAN
  // =========================================================================
  function spawnSingleCustomer(instantSeat) {
    if (floor.queue.length >= RT_CONFIG.MAX_QUEUE) return;
    var cfg = getLevelConfig();
    var isVip = Math.random() < cfg.vipChance;
    var unlocked = getUnlockedMenu();
    var picked = unlocked[Math.floor(Math.random() * unlocked.length)];
    var guest = {
      id: floor.nextGuestId++,
      vip: isVip,
      shirt: isVip ? '#eab308' : ['#38bdf8', '#f472b6', '#34d399', '#a78bfa', '#fb923c'][Math.floor(Math.random() * 5)],
      item: picked,
      queuePatience: 18
    };
    floor.queue.push(guest);
    seatWaitingCustomers(instantSeat);
  }

  function finishGuestArrival(table, guest) {
    var cfg = getLevelConfig();
    table.status = 'WAITING_ORDER';
    table.guest = guest;
    table.order = null;
    table.patienceMax = RT_CONFIG.BASE_PATIENCE_SEC * cfg.patienceMult * (guest.vip ? RT_CONFIG.VIP_PATIENCE_MULT : 1);
    table.patience = 1;
    table.tipBonus = false;
    table.billAmount = 0;
    table.claimedByWaiterId = null;
    floor.needsTaskDispatch = true;
  }

  function seatWaitingCustomers(instantSeat) {
    if (floor.queue.length === 0) return;
    for (var i = 0; i < floor.tables.length && floor.queue.length > 0; i++) {
      var t = floor.tables[i];
      if (!t.unlocked || t.status !== 'FREE') continue;
      var guest = floor.queue.shift();
      if (instantSeat) {
        finishGuestArrival(t, guest);
        continue;
      }
      t.status = 'WALKING_IN';
      t.guest = guest;
      floor.walkingGuests.push({
        tableIndex: t.index,
        guest: guest,
        x: SCENE_LAYOUT.entranceDoor.x + 12,
        y: SCENE_LAYOUT.entranceDoor.y + 38
      });
    }
  }

  function updateWalkingGuests(dt) {
    for (var i = floor.walkingGuests.length - 1; i >= 0; i--) {
      var w = floor.walkingGuests[i];
      var tbl = floor.tables[w.tableIndex];
      var dx = tbl.x - w.x, dy = (tbl.y + 10) - w.y;
      var dist = Math.hypot(dx, dy);
      var step = RT_CONFIG.WALKING_GUEST_SPEED_PX * dt;
      if (dist <= step || dist < 6) {
        floor.walkingGuests.splice(i, 1);
        finishGuestArrival(tbl, w.guest);
      } else {
        w.x += (dx / dist) * step;
        w.y += (dy / dist) * step;
      }
    }
  }

  function submitOrderToKitchen(table) {
    if (!table || table.status !== 'WAITING_ORDER' || !table.guest) return false;
    var item = table.guest.item;
    var cookDur = Math.max(0.95, item.cookSec * getCookTimeMultiplier());
    var ticket = {
      id: floor.nextOrderId++,
      tableIndex: table.index,
      item: item,
      vip: table.guest.vip,
      cookRemaining: cookDur,
      cookTotal: cookDur,
      claimedByWaiterId: null
    };
    table.status = 'COOKING';
    table.order = ticket;
    table.claimedByWaiterId = null;
    floor.kitchenQueue.push(ticket);
    floor.needsTaskDispatch = true;
    sfx.order();
    return true;
  }

  function serveDishToTable(table, dishTicket) {
    if (!table || !table.guest || table.status !== 'COOKING') return false;
    table.status = 'EATING';
    table.eatTimer = RT_CONFIG.EATING_SEC;
    table.tipBonus = table.patience > RT_CONFIG.SPEED_TIP_PATIENCE_THRESHOLD;
    table.claimedByWaiterId = null;
    floor.readyPass = floor.readyPass.filter(function (r) { return r.id !== dishTicket.id; });
    syncPassHitboxes();
    sfx.tap();
    return true;
  }

  function collectTableCash(table) {
    if (!table || table.status !== 'UNPAID') return 0;
    var amt = table.billAmount || 0;
    state.cash += amt;
    state.totalEarned += amt;
    state.customersServed += 1;
    state.rating = Math.min(5.0, state.rating + (table.tipBonus ? 0.08 : 0.05));
    spawnFloatPopup(table.x, table.y - 36, '+₹' + amt + (table.tipBonus ? ' Fast!' : ''), '#fde047', 'iconCoin');
    sfx.coin();
    table.status = 'DIRTY';
    table.guest = null;
    table.order = null;
    table.billAmount = 0;
    table.dirtyTimer = 0;
    table.claimedByWaiterId = null;
    floor.needsTaskDispatch = true;
    checkLevelProgression();
    return amt;
  }

  function cleanTable(table) {
    if (!table || table.status !== 'DIRTY') return false;
    table.status = 'FREE';
    table.dirtyTimer = 0;
    table.claimedByWaiterId = null;
    sfx.clean();
    seatWaitingCustomers(false);
    floor.needsTaskDispatch = true;
    return true;
  }

  function onTableTap(tableIndex) {
    var t = floor.tables[tableIndex];
    if (!t || !t.unlocked) return;
    ensureAudio();

    if (t.status === 'UNPAID') {
      collectTableCash(t);
      saveGame();
      updateHud();
    } else if (t.status === 'DIRTY') {
      cleanTable(t);
      spawnFloatPopup(t.x, t.y - 26, 'Clean!', '#86efac', 'iconBroom');
    } else if (t.status === 'WAITING_ORDER') {
      submitOrderToKitchen(t);
    } else if (t.status === 'COOKING') {
      var idx = -1;
      for (var i = 0; i < floor.readyPass.length; i++) {
        if (floor.readyPass[i].tableIndex === t.index) { idx = i; break; }
      }
      if (idx !== -1) serveDishToTable(t, floor.readyPass.splice(idx, 1)[0]);
    }
  }

  // =========================================================================
  // 8. EVENT-DRIVEN WAITER AI STATE MACHINE
  // =========================================================================
  function getNextTaskForWaiter() {
    for (var i = 0; i < floor.tables.length; i++) {
      var dt = floor.tables[i];
      if (dt.unlocked && dt.status === 'DIRTY' && !dt.claimedByWaiterId) return { kind: 'DIRTY_TABLE', tableIndex: dt.index };
    }
    for (var j = 0; j < floor.readyPass.length; j++) {
      var dish = floor.readyPass[j];
      if (floor.tables[dish.tableIndex].status === 'COOKING' && !dish.claimedByWaiterId) return { kind: 'READY_FOOD', tableIndex: dish.tableIndex };
    }
    for (var k = 0; k < floor.tables.length; k++) {
      var nt = floor.tables[k];
      if (nt.unlocked && nt.status === 'WAITING_ORDER' && !nt.claimedByWaiterId) return { kind: 'NEW_ORDER', tableIndex: nt.index };
    }
    for (var m = 0; m < floor.tables.length; m++) {
      var ut = floor.tables[m];
      if (ut.unlocked && ut.status === 'UNPAID' && !ut.claimedByWaiterId) return { kind: 'UNPAID_TABLE', tableIndex: ut.index };
    }
    return null;
  }

  function assignWaiterTask(waiter) {
    if (waiter.state !== 'IDLE') return;
    if (waiter.carryingDishes.length > 0) {
      waiter.taskKind = 'READY_FOOD';
      waiter.targetTableIndex = waiter.carryingDishes[0].tableIndex;
      waiter.state = 'MOVING_TO_TABLE';
      return;
    }
    var task = getNextTaskForWaiter();
    if (!task) return;
    waiter.taskKind = task.kind;
    waiter.targetTableIndex = task.tableIndex;
    if (task.kind === 'READY_FOOD') {
      var cap = getWaiterCapacity(), claimed = 0;
      for (var i = 0; i < floor.readyPass.length && claimed < cap; i++) {
        if (!floor.readyPass[i].claimedByWaiterId) {
          floor.readyPass[i].claimedByWaiterId = waiter.id;
          claimed++;
        }
      }
      waiter.state = 'MOVING_TO_KITCHEN';
    } else {
      floor.tables[task.tableIndex].claimedByWaiterId = waiter.id;
      waiter.state = 'MOVING_TO_TABLE';
    }
  }

  function moveWaiterToward(waiter, tx, ty, dt) {
    var dx = tx - waiter.x, dy = ty - waiter.y;
    var dist = Math.hypot(dx, dy);
    var step = getWaiterSpeedPx() * dt;
    if (dist <= step || dist < 4) {
      waiter.x = tx; waiter.y = ty; waiter.moving = false;
      return true;
    }
    waiter.x += (dx / dist) * step;
    waiter.y += (dy / dist) * step;
    waiter.moving = true;
    return false;
  }

  function updateWaiter(waiter, dt) {
    var targetTable = waiter.targetTableIndex >= 0 ? floor.tables[waiter.targetTableIndex] : null;
    var tablePt = targetTable ? { x: targetTable.x - 44, y: targetTable.y + 18 } : SCENE_LAYOUT.kitchenPassPt;

    switch (waiter.state) {
      case 'IDLE': waiter.moving = false; break;
      case 'MOVING_TO_TABLE':
        if (!targetTable) { waiter.state = 'IDLE'; floor.needsTaskDispatch = true; break; }
        if (moveWaiterToward(waiter, tablePt.x, tablePt.y, dt)) {
          if (waiter.taskKind === 'NEW_ORDER') {
            if (targetTable.status !== 'WAITING_ORDER') {
              targetTable.claimedByWaiterId = null; waiter.state = 'IDLE'; floor.needsTaskDispatch = true;
            } else { waiter.state = 'TAKING_ORDER'; waiter.timer = RT_CONFIG.TAKING_ORDER_SEC; }
          } else if (waiter.taskKind === 'READY_FOOD') { waiter.state = 'SERVING'; waiter.timer = 0.35; }
          else if (waiter.taskKind === 'UNPAID_TABLE') { waiter.state = 'COLLECTING_CASH'; waiter.timer = RT_CONFIG.COLLECT_CASH_SEC; }
          else if (waiter.taskKind === 'DIRTY_TABLE') { waiter.state = 'CLEANING'; waiter.timer = RT_CONFIG.CLEANING_SEC; }
        }
        break;
      case 'TAKING_ORDER':
        waiter.moving = false;
        if ((waiter.timer -= dt) <= 0) {
          if (targetTable && targetTable.status === 'WAITING_ORDER' && targetTable.guest) {
            waiter.carryingOrders.push(targetTable.index); waiter.state = 'MOVING_TO_KITCHEN';
          } else {
            if (targetTable) targetTable.claimedByWaiterId = null;
            waiter.state = 'IDLE'; floor.needsTaskDispatch = true;
          }
        }
        break;
      case 'MOVING_TO_KITCHEN':
        if (moveWaiterToward(waiter, SCENE_LAYOUT.kitchenPassPt.x - 20, SCENE_LAYOUT.kitchenPassPt.y, dt)) {
          if (waiter.carryingOrders.length > 0) {
            while (waiter.carryingOrders.length > 0) submitOrderToKitchen(floor.tables[waiter.carryingOrders.shift()]);
            waiter.state = 'IDLE'; floor.needsTaskDispatch = true;
          } else { waiter.state = 'COLLECTING_FOOD'; waiter.timer = 0.35; }
        }
        break;
      case 'COLLECTING_FOOD':
        waiter.moving = false;
        if ((waiter.timer -= dt) <= 0) {
          var cap = getWaiterCapacity();
          for (var i = floor.readyPass.length - 1; i >= 0 && waiter.carryingDishes.length < cap; i--) {
            var d = floor.readyPass[i];
            if (!d.claimedByWaiterId || d.claimedByWaiterId === waiter.id) {
              floor.readyPass.splice(i, 1); waiter.carryingDishes.push(d);
            }
          }
          syncPassHitboxes();
          if (waiter.carryingDishes.length > 0) {
            waiter.taskKind = 'READY_FOOD';
            waiter.targetTableIndex = waiter.carryingDishes[0].tableIndex;
            waiter.state = 'MOVING_TO_TABLE';
          } else { waiter.state = 'IDLE'; floor.needsTaskDispatch = true; }
        }
        break;
      case 'SERVING':
        waiter.moving = false;
        if ((waiter.timer -= dt) <= 0) {
          var si = -1;
          for (var s = 0; s < waiter.carryingDishes.length; s++) {
            if (waiter.carryingDishes[s].tableIndex === waiter.targetTableIndex) { si = s; break; }
          }
          if (si !== -1) {
            var dish = waiter.carryingDishes.splice(si, 1)[0];
            serveDishToTable(floor.tables[dish.tableIndex], dish);
          }
          if (waiter.carryingDishes.length > 0) {
            waiter.targetTableIndex = waiter.carryingDishes[0].tableIndex;
            waiter.state = 'MOVING_TO_TABLE';
          } else { waiter.state = 'IDLE'; floor.needsTaskDispatch = true; }
        }
        break;
      case 'COLLECTING_CASH':
        waiter.moving = false;
        if ((waiter.timer -= dt) <= 0) {
          if (targetTable && targetTable.status === 'UNPAID') collectTableCash(targetTable);
          if (targetTable) targetTable.claimedByWaiterId = null;
          waiter.state = 'IDLE'; floor.needsTaskDispatch = true;
        }
        break;
      case 'CLEANING':
        waiter.moving = false;
        if ((waiter.timer -= dt) <= 0) {
          if (targetTable && targetTable.status === 'DIRTY') cleanTable(targetTable);
          if (targetTable) targetTable.claimedByWaiterId = null;
          waiter.state = 'IDLE'; floor.needsTaskDispatch = true;
        }
        break;
    }
  }

  // =========================================================================
  // 9. SIMULATION STEP
  // =========================================================================
  var uiSyncTimer = 0, saveTimer = 0, steamSpawnTimer = 0;

  function stepSimulation(dt) {
    if (floor.paused) return;
    floor.animTime += dt;
    var cfg = getLevelConfig();

    state.clockMinutes = (state.clockMinutes + dt * RT_CONFIG.GAME_MINUTES_PER_SEC) % 1440;

    floor.spawnTimer -= dt;
    if (floor.spawnTimer <= 0) {
      floor.spawnTimer = cfg.spawnSec * (0.8 + Math.random() * 0.45);
      spawnSingleCustomer(false);
      if (Math.random() < cfg.rushWaveChance) spawnSingleCustomer(false);
    }

    updateWalkingGuests(dt);

    for (var q = floor.queue.length - 1; q >= 0; q--) {
      floor.queue[q].queuePatience -= dt;
      if (floor.queue[q].queuePatience <= 0) {
        floor.queue.splice(q, 1);
        state.rating = Math.max(1.0, state.rating - 0.14);
        sfx.angry();
        spawnFloatPopup(76, 178, '-★ Queue', '#fb7185', 'iconStar');
      }
    }

    var activeCookCount = Math.min(floor.kitchenSlotsMax, floor.kitchenQueue.length);
    var readyAdded = false;
    for (var k = activeCookCount - 1; k >= 0; k--) {
      var ticket = floor.kitchenQueue[k];
      ticket.cookRemaining -= dt;
      if (ticket.cookRemaining <= 0) {
        floor.kitchenQueue.splice(k, 1);
        floor.readyPass.push(ticket);
        readyAdded = true;
        floor.needsTaskDispatch = true;
        sfx.ready();
      }
    }
    if (readyAdded) syncPassHitboxes();

    steamSpawnTimer -= dt;
    if (steamSpawnTimer <= 0) {
      steamSpawnTimer = 0.28;
      for (var st = 0; st < 2; st++) {
        if (floor.kitchenQueue[st]) {
          var sPos = SCENE_LAYOUT.stoveSlots[st];
          floor.steamPuffs.push({ x: sPos.x - 8 + (Math.random() - 0.5) * 14, y: sPos.y - 26, age: 0, life: 0.9 });
        }
      }
    }
    for (var sp = floor.steamPuffs.length - 1; sp >= 0; sp--) {
      floor.steamPuffs[sp].age += dt;
      floor.steamPuffs[sp].y -= 20 * dt;
      if (floor.steamPuffs[sp].age >= floor.steamPuffs[sp].life) floor.steamPuffs.splice(sp, 1);
    }

    var drainMult = getPatienceDrainMultiplier();
    for (var tIdx = 0; tIdx < floor.tables.length; tIdx++) {
      var t = floor.tables[tIdx];
      if (!t.unlocked) continue;
      if (t.status === 'WAITING_ORDER' || t.status === 'COOKING') {
        t.patience = Math.max(0, t.patience - (dt / t.patienceMax) * drainMult);
        if (t.patience <= 0 && t.guest) {
          var leftIdx = t.index;
          floor.kitchenQueue = floor.kitchenQueue.filter(function (o) { return o.tableIndex !== leftIdx; });
          var oldLen = floor.readyPass.length;
          floor.readyPass = floor.readyPass.filter(function (o) { return o.tableIndex !== leftIdx; });
          if (floor.readyPass.length !== oldLen) syncPassHitboxes();
          state.rating = Math.max(1.0, state.rating - 0.22);
          sfx.angry();
          spawnFloatPopup(t.x, t.y - 30, 'Left (-★)', '#fb7185', 'iconStar');
          t.status = 'DIRTY'; t.guest = null; t.order = null; t.claimedByWaiterId = null;
          floor.needsTaskDispatch = true;
        }
      } else if (t.status === 'EATING') {
        t.eatTimer -= dt;
        if (t.eatTimer <= 0 && t.guest) {
          var mult = getDecorTipMultiplier();
          if (t.tipBonus) mult *= RT_CONFIG.SPEED_TIP_MULTIPLIER;
          if (t.guest.vip) mult *= RT_CONFIG.VIP_TIP_MULTIPLIER;
          t.billAmount = Math.round(t.guest.item.price * mult);
          t.status = 'UNPAID'; t.claimedByWaiterId = null;
          floor.needsTaskDispatch = true;
          if (getUpgradeLevel('autoPos') > 0) collectTableCash(t);
        }
      } else if (t.status === 'DIRTY') {
        t.dirtyTimer += dt;
        if (t.dirtyTimer >= 18) { t.dirtyTimer = 0; state.rating = Math.max(1.0, state.rating - 0.04); }
      }
    }

    floor.dispatchCooldown -= dt;
    if (floor.needsTaskDispatch || floor.dispatchCooldown <= 0) {
      floor.needsTaskDispatch = false;
      floor.dispatchCooldown = 0.35;
      for (var w = 0; w < floor.waiters.length; w++) {
        if (floor.waiters[w].state === 'IDLE') assignWaiterTask(floor.waiters[w]);
      }
    }
    for (var w2 = 0; w2 < floor.waiters.length; w2++) updateWaiter(floor.waiters[w2], dt);

    for (var fp = floor.floatPopups.length - 1; fp >= 0; fp--) {
      floor.floatPopups[fp].age += dt;
      floor.floatPopups[fp].y -= 28 * dt;
      if (floor.floatPopups[fp].age >= floor.floatPopups[fp].life) floor.floatPopups.splice(fp, 1);
    }

    state.expensesTimer -= dt;
    if (state.expensesTimer <= 0) {
      state.expensesTimer = RT_CONFIG.EXPENSE_INTERVAL_SEC;
      var expense = cfg.expensePerCycle + floor.waiters.length * 45;
      var deducted = Math.min(state.cash, expense);
      state.cash = Math.max(0, state.cash - expense);
      sfx.expense();
      showToast('Wages & Rent Paid: -₹' + deducted);
      spawnFloatPopup(SCENE_W * 0.5, 92, '-₹' + deducted + ' Wages & Rent', '#fb7185');
    }

    uiSyncTimer += dt;
    if (uiSyncTimer >= 0.14) {
      uiSyncTimer = 0;
      syncTopControlsDOM();
      renderWaiterStatus();
      updateHud();
    }
    saveTimer += dt;
    if (saveTimer >= 4.0) { saveTimer = 0; saveGame(); }
  }

  // =========================================================================
  // 10. 2.5D PAINTER-SORTED RENDERER (Custom PNG Sprites + Safe Fallbacks)
  // =========================================================================
  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function resizeSceneCanvas() {
    if (!dom.canvas || !dom.sceneStage) return;
    var rect = dom.sceneStage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(320, Math.round(rect.width * dpr));
    var h = Math.max(200, Math.round(rect.height * dpr));
    if (dom.canvas.width !== w || dom.canvas.height !== h) {
      dom.canvas.width = w; dom.canvas.height = h;
      backdropCanvas.width = w; backdropCanvas.height = h;
      backdropDirty = true;
    }
  }

  function rebuildBackdropCache(phase) {
    if (!backdropCtx || !dom.canvas.width) return;
    var sx = dom.canvas.width / SCENE_W;
    var sy = dom.canvas.height / SCENE_H;
    var c = backdropCtx;
    var is25 = viewMode === '2.5d';
    var wallH = is25 ? 108 : 50;

    c.save();
    c.setTransform(sx, 0, 0, sy, 0, 0);

    // 1. Cozy Checkered Diner Floor (tiled from rt-floor-tile or crisp procedural fallback)
    c.fillStyle = '#2d221c';
    c.fillRect(0, wallH, SCENE_W, SCENE_H - wallH);
    var tileReady = spriteBank.floorTile && spriteBank.floorTile.ready;
    if (tileReady) {
      c.save();
      c.globalAlpha = 0.85;
      for (var fy = wallH - 12; fy < SCENE_H + 60; fy += 94) {
        for (var fx = -20; fx < SCENE_W + 60; fx += 148) {
          drawSpriteCenter(c, 'floorTile', fx + 74, fy + 48, 172, 118);
        }
      }
      c.restore();
    } else {
      var rows = 9;
      for (var r = 0; r < rows; r++) {
        for (var col = 0; col < 16; col++) {
          c.fillStyle = (r + col) % 2 === 0 ? '#e5d4b7' : '#b86c4a';
          c.globalAlpha = 0.24;
          c.fillRect(col * 60, wallH + r * 48, 60, 48);
        }
      }
      c.globalAlpha = 1;
    }

    // Slight warm dark glaze so foreground sprites & text pop sharply
    c.fillStyle = 'rgba(18, 13, 12, 0.34)';
    c.fillRect(0, wallH, SCENE_W, SCENE_H - wallH);

    // 2. Back Wall (rt-wall-back or cozy gradient trim)
    var wg = c.createLinearGradient(0, 0, 0, wallH);
    wg.addColorStop(0, '#1e1922');
    wg.addColorStop(1, '#332724');
    c.fillStyle = wg;
    c.fillRect(0, 0, SCENE_W, wallH);
    if (spriteBank.wallBack && spriteBank.wallBack.ready) {
      c.save();
      c.globalAlpha = 0.42;
      for (var wx = 0; wx < SCENE_W; wx += 220) {
        drawSpriteFit(c, 'wallBack', wx + 110, wallH, 250, wallH + 14);
      }
      c.restore();
    }
    c.fillStyle = '#4f3a30';
    c.fillRect(0, wallH - 7, SCENE_W, 7);
    c.fillStyle = '#ffc107';
    c.fillRect(0, wallH - 8, SCENE_W, 1.6);

    // 3. Time-of-Day Windows (rt-window-day / rt-window-night)
    var winKey = (phase === 'Night' || phase === 'Evening') ? 'windowNight' : 'windowDay';
    [220, 620].forEach(function (posX) {
      if (!drawSpriteCenter(c, winKey, posX, wallH * 0.5, 132, is25 ? 88 : 44)) {
        roundRectPath(c, posX - 60, is25 ? 16 : 6, 120, is25 ? 60 : 28, 6);
        c.fillStyle = winKey === 'windowNight' ? '#0f172a' : '#7dd3fc';
        c.fill();
        c.strokeStyle = '#64748b'; c.lineWidth = 3; c.stroke();
      }
    });

    // Center Neon Brand Plaque
    roundRectPath(c, 336, is25 ? 20 : 7, 198, is25 ? 52 : 30, 8);
    c.fillStyle = '#0c0f18';
    c.fill();
    c.strokeStyle = lightsOn ? '#ffc107' : '#475569';
    c.lineWidth = 2; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = lightsOn ? '#fef3c7' : '#94a3b8';
    c.font = '800 12.5px sans-serif';
    c.fillText('HUNGRY ROADSTER', 435, is25 ? 39 : 22);
    if (is25) {
      c.fillStyle = lightsOn ? '#ffc107' : '#64748b';
      c.font = '700 9.5px sans-serif';
      c.fillText('30-LEVEL 2.5D DINER', 435, 56);
    }

    // 4. Entrance Doorway & Queue Velvet Lane (Left)
    if (!drawSpriteFit(c, 'entranceDoor', 68, wallH + 40, 96, is25 ? 128 : 74)) {
      roundRectPath(c, 22, wallH - 18, 86, 56, 8);
      c.fillStyle = '#0b1120'; c.fill();
      c.strokeStyle = '#ffc107'; c.lineWidth = 2; c.stroke();
    }
    roundRectPath(c, 22, wallH + 54, 88, 322, 12);
    c.fillStyle = 'rgba(15, 23, 42, 0.56)';
    c.fill();
    c.strokeStyle = 'rgba(251, 113, 133, 0.5)';
    c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);

    // Decorative Potted Plants
    drawSpriteFit(c, 'plantPot', 136, wallH + 26, 46, 56);
    drawSpriteFit(c, 'plantPot', 698, wallH + 26, 46, 56);

    // 5. Kitchen Zone Accent Strip (Right)
    roundRectPath(c, 718, wallH + 10, 226, SCENE_H - wallH - 22, 14);
    c.fillStyle = 'rgba(12, 18, 30, 0.72)';
    c.fill();
    c.strokeStyle = 'rgba(34, 211, 238, 0.30)';
    c.lineWidth = 1.5; c.stroke();

    // Fridge Unit in Kitchen Top-Right
    drawSpriteFit(c, 'fridgeUnit', SCENE_LAYOUT.fridgePt.x, SCENE_LAYOUT.fridgePt.y + 42, 82, 108);

    // Morning sunbeam overlay
    if (phase === 'Morning') {
      c.fillStyle = 'rgba(254, 243, 199, 0.08)';
      [220, 620].forEach(function (px) {
        c.beginPath();
        c.moveTo(px - 60, wallH); c.lineTo(px + 60, wallH);
        c.lineTo(px + 135, SCENE_H); c.lineTo(px - 10, SCENE_H);
        c.closePath(); c.fill();
      });
    }

    c.restore();
    backdropDirty = false;
  }

  function drawShadow(x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCharacter(x, y, isVip, isWaiter, carrying, labelText, bobOffset) {
    drawShadow(x, y + 6, 16, 7);
    var dy = y - (bobOffset || 0);
    var key = isWaiter ? (carrying ? 'waiterCarry' : 'waiterIdle') : (isVip ? 'custVip' : 'custCasual');
    if (!drawSpriteFit(ctx, key, x, dy + 8, isWaiter ? 56 : 50, isWaiter ? 66 : 58)) {
      ctx.fillStyle = isWaiter ? '#0284c7' : (isVip ? '#eab308' : '#38bdf8');
      ctx.beginPath(); ctx.ellipse(x, dy - 10, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(x, dy - 22, 10, 0, Math.PI * 2); ctx.fill();
      ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isWaiter ? '🧑‍🍳' : (isVip ? '🤩' : '🧑'), x, dy - 22);
    }

    if (labelText) {
      ctx.font = '800 10px sans-serif';
      var bw = Math.max(40, ctx.measureText(labelText).width + 10);
      roundRectPath(ctx, x - bw * 0.5, dy - 60, bw, 16, 8);
      ctx.fillStyle = 'rgba(8, 10, 16, 0.94)'; ctx.fill();
      ctx.strokeStyle = isWaiter ? '#22d3ee' : (isVip ? '#fde047' : '#94a3b8');
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = isWaiter ? '#cffafe' : '#fef3c7';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labelText, x, dy - 52);
    }
  }

  function drawTableEntity(t) {
    var x = t.x, y = t.y;
    if (!t.unlocked) {
      ctx.save();
      ctx.globalAlpha = 0.36;
      roundRectPath(ctx, x - 38, y - 24, 76, 48, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'; ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = '#64748b'; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('T' + (t.index + 1) + ' 🔒', x, y);
      ctx.restore();
      return;
    }

    drawShadow(x, y + 18, 42, 16);
    var tableKey = t.status === 'DIRTY' ? 'tableDirty' : (t.seats >= 4 ? 'table4p' : 'table2p');
    if (!drawSpriteCenter(ctx, tableKey, x, y, 102, 74)) {
      roundRectPath(ctx, x - 38, y - 22, 76, 44, 12);
      ctx.fillStyle = t.status === 'DIRTY' ? '#5c262b' : '#734a36';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,237,213,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // Patience / Eating Ring
    if (t.status === 'WAITING_ORDER' || t.status === 'COOKING' || t.status === 'EATING') {
      var ratio = t.status === 'EATING'
        ? Math.max(0, Math.min(1, 1 - t.eatTimer / RT_CONFIG.EATING_SEC))
        : t.patience;
      var col = t.status === 'EATING' ? '#22c55e' : (t.patience > 0.5 ? '#22c55e' : (t.patience > 0.25 ? '#ffc107' : '#fb7185'));
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 42, 24, 0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();
    }

    // Table Icons (Coin stack, Broom, or Dish)
    if (t.status === 'UNPAID') {
      if (!drawSpriteCenter(ctx, 'iconCoin', x, y - 4, 34, 34)) {
        ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🪙', x, y - 2);
      }
    } else if (t.status === 'DIRTY') {
      if (!drawSpriteCenter(ctx, 'iconBroom', x + 16, y - 8, 32, 32)) {
        ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🧽', x, y);
      }
    } else if (t.status === 'EATING' && t.guest) {
      if (!drawSpriteCenter(ctx, t.guest.item.sprite, x, y - 4, 30, 30)) {
        ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t.guest.item.emoji, x, y - 2);
      }
    }
  }

  function drawStoveEntity(slotIdx) {
    var pos = SCENE_LAYOUT.stoveSlots[slotIdx];
    var order = floor.kitchenQueue[slotIdx] || null;
    drawShadow(pos.x, pos.y + 24, 52, 16);
    var stoveKey = order ? 'stoveCooking' : 'stoveIdle';
    if (!drawSpriteCenter(ctx, stoveKey, pos.x, pos.y, 108, 86)) {
      roundRectPath(ctx, pos.x - 46, pos.y - 26, 92, 52, 8);
      ctx.fillStyle = order ? '#47251d' : '#2a3548'; ctx.fill();
      ctx.strokeStyle = order ? '#f97316' : '#64748b'; ctx.lineWidth = 1.8; ctx.stroke();
    }

    // Stove progress bar
    ctx.fillStyle = 'rgba(11, 13, 20, 0.85)';
    roundRectPath(ctx, pos.x - 42, pos.y + 26, 84, 14, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pos.x - 36, pos.y + 30, 72, 6);
    if (order) {
      var ratio = Math.max(0.06, Math.min(1, (order.cookTotal - order.cookRemaining) / Math.max(0.1, order.cookTotal)));
      ctx.fillStyle = '#f97316';
      ctx.fillRect(pos.x - 36, pos.y + 30, 72 * ratio, 6);
    }
  }

  function drawPassCounterEntity() {
    var x = 740, y = 342, w = 180, h = 118;
    drawShadow(x + w * 0.5, y + h + 8, 92, 16);
    if (!drawSpriteCenter(ctx, 'passCounter', x + w * 0.5, y + 60, 186, 128)) {
      roundRectPath(ctx, x, y, w, h, 10);
      ctx.fillStyle = '#1e293b'; ctx.fill();
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.8; ctx.stroke();
    }

    ctx.fillStyle = 'rgba(8, 10, 16, 0.84)';
    roundRectPath(ctx, x + 6, y + 4, 168, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#cffafe';
    ctx.font = '800 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛎️ PASS • TAP TO SERVE', x + 90, y + 15);

    floor.readyPass.slice(0, 6).forEach(function (r, idx) {
      var px = SCENE_LAYOUT.passSlotsStart.x + (idx % 2) * 68;
      var py = SCENE_LAYOUT.passSlotsStart.y + Math.floor(idx / 2) * 38;
      roundRectPath(ctx, px - 30, py - 14, 62, 28, 12);
      ctx.fillStyle = 'rgba(21, 128, 61, 0.9)'; ctx.fill();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.5; ctx.stroke();
      if (!drawSpriteCenter(ctx, r.item.sprite, px - 14, py, 20, 20)) {
        ctx.font = '12px sans-serif'; ctx.fillText(r.item.emoji, px - 14, py);
      }
      ctx.fillStyle = '#f0fdf4';
      ctx.font = '800 10.5px sans-serif';
      ctx.fillText('T' + (r.tableIndex + 1), px + 11, py);
    });
  }

  function renderSceneFrame() {
    if (!ctx || !dom.canvas.width) return;
    var tod = getTimeOfDayInfo();
    var cacheKey = viewMode + '|' + tod.phase + '|' + (lightsOn ? 1 : 0) + '|' + assetStats.loaded + '|' + dom.canvas.width + 'x' + dom.canvas.height;
    if (backdropDirty || cacheKey !== lastBackdropKey) {
      rebuildBackdropCache(tod.phase);
      lastBackdropKey = cacheKey;
    }

    var sx = dom.canvas.width / SCENE_W;
    var sy = dom.canvas.height / SCENE_H;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
    ctx.drawImage(backdropCanvas, 0, 0);
    ctx.setTransform(sx, 0, 0, sy, 0, 0);

    // Queue badge + waiting avatars
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    roundRectPath(ctx, 24, 152, 84, 20, 9); ctx.fill();
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#a5f3fc'; ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Queue ' + floor.queue.length + '/' + RT_CONFIG.MAX_QUEUE, 66, 162);

    floor.queue.forEach(function (g, qi) {
      drawCharacter(66, 214 + qi * 52, g.vip, false, false, g.item.shortLabel, 0);
    });

    // Painter's Algorithm Sort (by Y coordinate)
    var drawables = [];
    floor.tables.forEach(function (t) {
      drawables.push({ sortY: t.y, draw: function () { drawTableEntity(t); } });
      if (t.unlocked && t.guest && t.status !== 'WALKING_IN' && t.status !== 'UNPAID' && t.status !== 'DIRTY') {
        drawables.push({
          sortY: t.y + 18,
          draw: function () { drawCharacter(t.x - 10, t.y + 32, t.guest.vip, false, false, '', 0); }
        });
      }
    });

    drawables.push({ sortY: 192, draw: function () { drawStoveEntity(0); } });
    drawables.push({ sortY: 278, draw: function () { drawStoveEntity(1); } });
    drawables.push({ sortY: 422, draw: function () { drawPassCounterEntity(); } });

    floor.walkingGuests.forEach(function (wg) {
      var bob = Math.abs(Math.sin(floor.animTime * 11)) * 2.8;
      drawables.push({
        sortY: wg.y,
        draw: function () { drawCharacter(wg.x, wg.y, wg.guest.vip, false, false, 'Seating', bob); }
      });
    });

    var wCap = getWaiterCapacity();
    floor.waiters.forEach(function (w) {
      var bob = w.moving ? Math.abs(Math.sin(floor.animTime * 12 + w.id)) * 3 : 0;
      var badge = w.carryingOrders.length > 0 ? 'W' + w.id + ' Order' : 'W' + w.id + ' ' + w.carryingDishes.length + '/' + wCap;
      drawables.push({
        sortY: w.y,
        draw: function () { drawCharacter(w.x, w.y, false, true, w.carryingDishes.length > 0, badge, bob); }
      });
    });

    drawables.sort(function (a, b) { return a.sortY - b.sortY; });
    for (var i = 0; i < drawables.length; i++) drawables[i].draw();

    // Steam puffs above active stoves
    floor.steamPuffs.forEach(function (p) {
      var alpha = Math.max(0, 1 - p.age / p.life) * 0.55;
      ctx.fillStyle = 'rgba(241, 245, 249, ' + alpha.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 + p.age * 7, 0, Math.PI * 2); ctx.fill();
    });

    // Time-of-Day Ambient Lighting + Lamp Glows
    if (tod.phase === 'Evening') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    } else if (tod.phase === 'Night') {
      ctx.fillStyle = 'rgba(6, 10, 24, 0.42)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }
    if (lightsOn && (tod.phase === 'Evening' || tod.phase === 'Night')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      floor.tables.forEach(function (t) {
        if (!t.unlocked) return;
        if (!drawSpriteCenter(ctx, 'lampGlow', t.x, t.y - 6, 118, 92)) {
          var rg = ctx.createRadialGradient(t.x, t.y - 6, 6, t.x, t.y - 6, 68);
          rg.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
          rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(t.x, t.y - 6, 68, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    }

    // Foreground Order Bubbles & Status Pills (Crisp & Readable)
    floor.tables.forEach(function (t) {
      if (!t.unlocked) return;
      var showDish = (t.status === 'WAITING_ORDER' || t.status === 'COOKING') && t.guest;
      if (showDish) {
        var bText = t.guest.item.shortLabel;
        ctx.font = '800 10px sans-serif';
        var bw = Math.max(68, ctx.measureText(bText).width + 32);
        roundRectPath(ctx, t.x - bw * 0.5, t.y - 66, bw, 22, 11);
        ctx.fillStyle = '#0f172a'; ctx.fill();
        ctx.strokeStyle = '#ffc107'; ctx.lineWidth = 1.4; ctx.stroke();
        if (!drawSpriteCenter(ctx, t.guest.item.sprite, t.x - bw * 0.5 + 14, t.y - 55, 18, 18)) {
          ctx.fillText(t.guest.item.emoji, t.x - bw * 0.5 + 14, t.y - 55);
        }
        ctx.fillStyle = '#fef3c7'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(bText, t.x - bw * 0.5 + 26, t.y - 55);
      } else if (t.status === 'EATING' && t.tipBonus) {
        roundRectPath(ctx, t.x - 36, t.y - 64, 72, 20, 10);
        ctx.fillStyle = '#0f172a'; ctx.fill();
        ctx.strokeStyle = '#fde047'; ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⭐ Fast Tip!', t.x, t.y - 54);
      }

      var statusLabel = 'Free', bgCol = 'rgba(15, 23, 42, 0.9)', borderCol = '#475569', txtCol = '#cbd5e1';
      if (t.status === 'WALKING_IN') { statusLabel = 'Seating'; borderCol = '#38bdf8'; txtCol = '#bae6fd'; }
      else if (t.status === 'WAITING_ORDER') { statusLabel = 'Ordering'; borderCol = '#ffc107'; txtCol = '#fef08a'; }
      else if (t.status === 'COOKING') {
        var ready = floor.readyPass.some(function (r) { return r.tableIndex === t.index; });
        statusLabel = ready ? 'Tap Serve!' : 'Waiting';
        borderCol = ready ? '#22c55e' : '#22d3ee'; txtCol = ready ? '#bbf7d0' : '#a5f3fc';
      } else if (t.status === 'EATING') { statusLabel = 'Eating'; borderCol = '#22c55e'; txtCol = '#bbf7d0'; }
      else if (t.status === 'UNPAID') {
        statusLabel = '₹' + t.billAmount + ' Tap';
        bgCol = '#fde047'; borderCol = '#fef08a'; txtCol = '#111827';
      } else if (t.status === 'DIRTY') {
        statusLabel = 'Dirty • Tap';
        bgCol = 'rgba(127, 29, 29, 0.92)'; borderCol = '#fb7185'; txtCol = '#fecdd3';
      }

      ctx.font = '800 10px sans-serif';
      var sw = Math.max(52, ctx.measureText(statusLabel).width + 14);
      roundRectPath(ctx, t.x - sw * 0.5, t.y + 42, sw, 19, 9);
      ctx.fillStyle = bgCol; ctx.fill();
      ctx.strokeStyle = borderCol; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = txtCol; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(statusLabel, t.x, t.y + 51.5);
    });

    // Floating +₹ / ★ Popups
    floor.floatPopups.forEach(function (fp) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - fp.age / fp.life);
      if (fp.iconKey) drawSpriteCenter(ctx, fp.iconKey, fp.x - 28, fp.y, 18, 18);
      ctx.font = '900 13.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000'; ctx.fillText(fp.text, fp.x + 1, fp.y + 1);
      ctx.fillStyle = fp.color; ctx.fillText(fp.text, fp.x, fp.y);
      ctx.restore();
    });

    ctx.restore();
  }

  // =========================================================================
  // 11. SIDEBAR, BOTTOM DRAWER, UPGRADES & MENU UI
  // =========================================================================
  function renderWaiterStatus() {
    if (!dom.waiterStatusRow) return;
    if (floor.waiters.length === 0) {
      dom.waiterStatusRow.innerHTML =
        '<span class="rt-waiter-pill">🧑‍💼 Manual Service (Levels 1–5) — Tap Ordering tables, Pass Counter, ₹ Coins &amp; Dirty tables! Waiter #1 unlocks Level 6.</span>';
      return;
    }
    var cap = getWaiterCapacity();
    var html = '';
    floor.waiters.forEach(function (w) {
      html += '<span class="rt-waiter-pill">🧑‍🍳 <strong>' + w.name + ':</strong> ' +
        w.state.replace(/_/g, ' ') + ' (' + w.carryingDishes.length + '/' + cap + ')</span>';
    });
    dom.waiterStatusRow.innerHTML = html;
  }

  function renderUpgrades() {
    if (!dom.upgradesList) return;
    dom.upgradesList.innerHTML = '';
    RT_CONFIG.UPGRADES.forEach(function (spec) {
      var curLvl = getUpgradeLevel(spec.id);
      var maxed = curLvl >= spec.maxLevel;
      var cost = getUpgradeCost(spec);
      var card = document.createElement('div');
      card.className = 'rt-upgrade-card';
      card.innerHTML =
        '<div class="rt-upgrade-info">' +
          '<span class="rt-upgrade-title">' + spec.name + ' <span style="color:#ffc107;font-size:0.66rem;">(Lv ' + curLvl + '/' + spec.maxLevel + ')</span></span>' +
          '<span class="rt-upgrade-desc">' + spec.desc + '</span>' +
        '</div>' +
        '<button type="button" class="rt-upgrade-buy" data-upgrade="' + spec.id + '"' +
        (maxed || state.cash < cost ? ' disabled' : '') + '>' +
        (maxed ? 'MAXED' : '₹' + cost.toLocaleString('en-IN')) + '</button>';

      card.querySelector('button').addEventListener('click', function () {
        var lvl = getUpgradeLevel(spec.id);
        var price = getUpgradeCost(spec);
        if (lvl >= spec.maxLevel || state.cash < price) return;
        state.cash -= price;
        state.upgrades[spec.id] = lvl + 1;
        sfx.upgrade();
        if (spec.id === 'addTable') {
          syncTablesWithUnlockCount();
          seatWaitingCustomers(false);
        }
        saveGame();
        updateHud();
        renderUpgrades();
        renderWaiterStatus();
        showToast('Upgraded ' + spec.name + ' to Lv ' + state.upgrades[spec.id] + '!');
      });
      dom.upgradesList.appendChild(card);
    });
  }

  function renderMenuList() {
    if (!dom.menuList) return;
    var mult = getDecorTipMultiplier();
    var html = '';
    RT_CONFIG.MENU.forEach(function (item) {
      var unlocked = item.minLevel <= state.level;
      var est = Math.round(item.price * mult);
      html += '<div class="rt-menu-item' + (unlocked ? '' : ' rt-menu-item-locked') + '">' +
        '<span>' + item.emoji + ' <strong>' + item.name + '</strong></span>' +
        '<span style="color:#ffc107;font-weight:800;">' +
        (unlocked ? '₹' + est + ' • ' + (item.cookSec * getCookTimeMultiplier()).toFixed(1) + 's' : 'Unlocks Lv ' + item.minLevel) +
        '</span></div>';
    });
    dom.menuList.innerHTML = html;
  }

  function updateHud() {
    var cfg = getLevelConfig();
    if (dom.cash) dom.cash.textContent = '₹' + Math.round(state.cash).toLocaleString('en-IN');
    if (dom.earned) dom.earned.textContent = '₹' + Math.round(state.totalEarned).toLocaleString('en-IN');
    if (dom.rating) dom.rating.textContent = state.rating.toFixed(1) + ' ★';
    if (dom.level) dom.level.textContent = 'Lv ' + state.level + '/30';
    if (dom.levelName) dom.levelName.textContent = cfg.name;
    if (dom.tierLabel) dom.tierLabel.textContent = cfg.tier;
    if (dom.expenses) dom.expenses.textContent = Math.ceil(state.expensesTimer) + 's (-₹' + (cfg.expensePerCycle + floor.waiters.length * 45) + ')';
    if (dom.perksText) dom.perksText.textContent = cfg.perks;

    if (state.level >= 30 && state.totalEarned >= cfg.goalCash) {
      if (dom.goalText) dom.goalText.textContent = 'Endless Mode • Served: ' + state.customersServed + ' guests';
      if (dom.goalFill) dom.goalFill.style.width = '100%';
    } else {
      var prevGoal = state.level > 1 ? getLevelConfig(state.level - 1).goalCash : 0;
      var pct = Math.max(0, Math.min(100, Math.round(((state.totalEarned - prevGoal) / Math.max(1, cfg.goalCash - prevGoal)) * 100)));
      if (dom.goalText) {
        dom.goalText.textContent = 'Goal: ₹' + Math.round(state.totalEarned).toLocaleString('en-IN') +
          ' / ₹' + cfg.goalCash.toLocaleString('en-IN') + ' & ≥ ' + cfg.minRating.toFixed(1) + '★';
      }
      if (dom.goalFill) dom.goalFill.style.width = pct + '%';
    }

    if (dom.upgradesList) {
      var btns = dom.upgradesList.querySelectorAll('button[data-upgrade]');
      for (var i = 0; i < btns.length; i++) {
        var uid = btns[i].getAttribute('data-upgrade');
        var spec = RT_CONFIG.UPGRADES.find(function (u) { return u.id === uid; });
        if (!spec) continue;
        btns[i].disabled = getUpgradeLevel(uid) >= spec.maxLevel || state.cash < getUpgradeCost(spec);
      }
    }
  }

  function renderAllStaticUI() {
    syncTopControlsDOM();
    syncAccessibleHitboxes();
    renderWaiterStatus();
    renderUpgrades();
    renderMenuList();
    updateHud();
    backdropDirty = true;
  }

  function syncCarriedBackLinks() {
    try {
      var lStr = lightsOn ? 'on' : 'off';
      var sStr = soundMuted ? 'off' : 'on';
      localStorage.setItem('hungryRoadsterLights', lStr);
      localStorage.setItem('hungryRoadsterSfx', sStr);
      localStorage.setItem(VIEW_KEY, viewMode);
      var backLinks = document.querySelectorAll('[data-carry-state-link]');
      for (var b = 0; b < backLinks.length; b++) {
        var url = new URL(backLinks[b].getAttribute('href'), window.location.href);
        url.searchParams.set('lights', lStr);
        url.searchParams.set('sfx', sStr);
        backLinks[b].setAttribute('href', url.pathname.split('/').pop() + url.search);
      }
    } catch (e) { }
  }

  function wireUIEvents() {
    // Tabs + auto-expand drawer when tapping a tab on mobile
    var tabBtns = document.querySelectorAll('[data-rt-tab]');
    var tabPanes = document.querySelectorAll('[data-rt-pane]');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].addEventListener('click', function () {
        var target = this.getAttribute('data-rt-tab');
        for (var j = 0; j < tabBtns.length; j++) tabBtns[j].classList.toggle('is-active', tabBtns[j] === this);
        for (var k = 0; k < tabPanes.length; k++) tabPanes[k].classList.toggle('is-active', tabPanes[k].getAttribute('data-rt-pane') === target);
        if (dom.bottomDock && dom.bottomDock.classList.contains('is-collapsed')) {
          dom.bottomDock.classList.remove('is-collapsed');
          if (dom.drawerToggleBtn) {
            dom.drawerToggleBtn.setAttribute('aria-expanded', 'true');
            dom.drawerToggleBtn.textContent = 'Hide Panel ▾';
          }
        }
      });
    }

    // Collapsible Mobile Drawer
    if (dom.drawerToggleBtn && dom.bottomDock) {
      if (window.innerWidth <= 720) {
        dom.bottomDock.classList.add('is-collapsed');
        dom.drawerToggleBtn.setAttribute('aria-expanded', 'false');
        dom.drawerToggleBtn.textContent = 'Show Panel ▴';
      }
      dom.drawerToggleBtn.addEventListener('click', function () {
        var collapsed = dom.bottomDock.classList.toggle('is-collapsed');
        dom.drawerToggleBtn.setAttribute('aria-expanded', String(!collapsed));
        dom.drawerToggleBtn.textContent = collapsed ? 'Show Panel ▴' : 'Hide Panel ▾';
      });
    }

    if (dom.viewToggleBtn) {
      dom.viewToggleBtn.addEventListener('click', function () {
        viewMode = viewMode === '2.5d' ? 'flat' : '2.5d';
        backdropDirty = true;
        syncTopControlsDOM();
        syncCarriedBackLinks();
        sfx.tap();
      });
    }
    if (dom.lightsBtn) {
      dom.lightsBtn.addEventListener('click', function () {
        lightsOn = !lightsOn;
        backdropDirty = true;
        syncTopControlsDOM();
        syncCarriedBackLinks();
        sfx.tap();
      });
    }
    if (dom.pauseBtn) {
      dom.pauseBtn.addEventListener('click', function () {
        floor.paused = !floor.paused;
        dom.pauseBtn.textContent = floor.paused ? '▶ Play' : '⏸ Pause';
        sfx.tap();
      });
    }
    if (dom.muteBtn) {
      dom.muteBtn.textContent = soundMuted ? '🔇 Off' : '🔊 SFX';
      dom.muteBtn.addEventListener('click', function () {
        soundMuted = !soundMuted;
        dom.muteBtn.textContent = soundMuted ? '🔇 Off' : '🔊 SFX';
        syncCarriedBackLinks();
        if (!soundMuted) sfx.tap();
      });
    }

    if (dom.canvas) {
      dom.canvas.addEventListener('click', function (e) {
        var rect = dom.canvas.getBoundingClientRect();
        var lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
        var ly = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H;
        for (var p = 0; p < floor.readyPass.length && p < 6; p++) {
          var px = SCENE_LAYOUT.passSlotsStart.x + (p % 2) * 68;
          var py = SCENE_LAYOUT.passSlotsStart.y + Math.floor(p / 2) * 38;
          if (Math.abs(lx - px) <= 32 && Math.abs(ly - py) <= 18) {
            onTableTap(floor.readyPass[p].tableIndex);
            return;
          }
        }
        for (var t = 0; t < floor.tables.length; t++) {
          var tbl = floor.tables[t];
          if (tbl.unlocked && Math.abs(lx - tbl.x) <= 58 && Math.abs(ly - tbl.y) <= 62) {
            onTableTap(tbl.index);
            return;
          }
        }
      });
    }

    if (dom.exportBtn && dom.saveCodeInput) {
      dom.exportBtn.addEventListener('click', function () {
        var code = exportSaveCode();
        dom.saveCodeInput.value = code;
        dom.saveCodeInput.select();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).catch(function () { });
        sfx.tap();
        showToast('Save code exported & copied!');
      });
    }
    if (dom.importBtn && dom.saveCodeInput) {
      dom.importBtn.addEventListener('click', function () {
        if (importSaveCode(dom.saveCodeInput.value)) {
          sfx.levelUp();
          showToast('Save restored successfully!');
        } else {
          sfx.angry();
          showToast('Invalid save code — check paste and retry');
        }
      });
    }

    var resetArmed = false, resetTimer = null;
    if (dom.resetBtn) {
      dom.resetBtn.addEventListener('click', function () {
        if (!resetArmed) {
          resetArmed = true;
          dom.resetBtn.textContent = 'Confirm Reset?';
          resetTimer = setTimeout(function () { resetArmed = false; dom.resetBtn.textContent = 'Reset Progress'; }, 3500);
          return;
        }
        if (resetTimer) clearTimeout(resetTimer);
        resetArmed = false;
        dom.resetBtn.textContent = 'Reset Progress';

        state.campaignVersion = 2;
        state.cash = 250; state.totalEarned = 0; state.rating = 4.0; state.level = 1;
        state.customersServed = 0; state.expensesTimer = RT_CONFIG.EXPENSE_INTERVAL_SEC;
        state.clockMinutes = 7 * 60 + 30;
        state.upgrades = { addTable: 0, kitchenSpeed: 0, waiterSpeed: 0, waiterCapacity: 0, decor: 0, autoPos: 0 };
        floor.queue = []; floor.walkingGuests = []; floor.kitchenQueue = []; floor.readyPass = [];
        floor.waiters = []; floor.steamPuffs = []; floor.floatPopups = [];
        initTables(); syncWaitersWithLevel();
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
        saveGame(); renderAllStaticUI(); spawnSingleCustomer(true);
        sfx.tap(); showToast('Progress reset to Level 1/30!');
      });
    }

    window.addEventListener('resize', resizeSceneCanvas);
    window.addEventListener('beforeunload', saveGame);
    syncCarriedBackLinks();
  }

  // =========================================================================
  // 12. MAIN LOOP
  // =========================================================================
  var lastTs = 0;
  function gameLoop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    stepSimulation(dt);
    renderSceneFrame();
    requestAnimationFrame(gameLoop);
  }

  loadGame();
  initTables();
  syncWaitersWithLevel();
  wireUIEvents();
  resizeSceneCanvas();
  preloadAssets();
  renderAllStaticUI();
  spawnSingleCustomer(true);
  renderSceneFrame();
  requestAnimationFrame(gameLoop);

  window.RestaurantTycoonGame = {
    getState: function () {
      var tod = getTimeOfDayInfo();
      return {
        cash: state.cash,
        totalEarned: state.totalEarned,
        rating: state.rating,
        level: state.level,
        totalLevels: RT_CONFIG.LEVELS.length,
        tables: floor.tables.filter(function (t) { return t.unlocked; }).length,
        waiters: floor.waiters.length,
        queue: floor.queue.length,
        todPhase: tod.phase,
        todTime: tod.formatted,
        lightsOn: lightsOn,
        viewMode: viewMode,
        assetsLoaded: assetStats.loaded,
        assetsFallback: assetStats.fallback,
        assetsTotal: assetStats.total
      };
    },
    setClockMinutes: function (mins) {
      state.clockMinutes = Number(mins) % 1440;
      backdropDirty = true; syncTopControlsDOM(); renderSceneFrame();
    },
    forceTick: function (dt) {
      stepSimulation(dt); renderSceneFrame();
    }
  };
})();
