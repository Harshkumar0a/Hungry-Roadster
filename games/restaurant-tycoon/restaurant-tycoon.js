/* ==========================================================================
   THE HUNGRY ROADSTER — 3D RESTAURANT TYCOON SIMULATOR (THREE.JS)
   Pure HTML5 + CSS3 + Vanilla JS + Three.js (UMD local) + Web Audio API
   Save Key: restaurant-tycoon-save-v1 (preserves & migrates older saves safely)
   Zero external .glb/.gltf models, zero frameworks, zero backend/database.
   ========================================================================== */
(function () {
  'use strict';

  var SAVE_KEY = 'restaurant-tycoon-save-v1';
  var CELEBRITY_BUFF_SECONDS = 300;
  var CELEBRITY_REVENUE_MULTIPLIER = 2;

  // =========================================================================
  // 1. SINGLE CENTRALIZED GAME_CONFIG
  // =========================================================================
  var GAME_CONFIG = {
    STARTING_CASH: 1500,
    STARTING_LEVEL: 1,
    MAX_LEVEL: 30,
    MAX_ACTIVE_NPCS: 16,
    MAX_QUEUE: 6,
    MAX_ONLINE_ORDERS: 5,
    CELEBRITY_UNLOCK_LEVEL: 20,
    CELEBRITY_COST: 2500,
    CELEBRITY_BUFF_SECONDS: CELEBRITY_BUFF_SECONDS,
    CELEBRITY_REVENUE_MULTIPLIER: CELEBRITY_REVENUE_MULTIPLIER,
    CELEBRITY_COOLDOWN_SECONDS: 180,
    DEV_SHORT_CELEBRITY: false, // Set true ONLY during dev testing to shorten 300s -> 15s
    OFFLINE_EARNING_CAP_HOURS: 4,
    BILL_CYCLE_SECONDS: 60,
    RENT_BASE: 140,
    ELECTRICITY_BASE: 65,
    MAINTENANCE_BASE: 45,
    AUTOSAVE_SECONDS: 15,
    DAY_MINUTES_PER_SEC: 4.5, // Day/Evening/Night smooth cycle

    // 30-Level Progression Targets (scaled smoothly into Endless Mode after Lv 30)
    LEVELS: (function () {
      var arr = [];
      for (var lv = 1; lv <= 30; lv++) {
        var xp = Math.round(90 + lv * lv * 28);
        var rev = Math.round(350 * Math.pow(1.24, lv - 1));
        var cust = Math.round(4 + lv * 2.2);
        var unlockNote = '';
        if (lv === 8) unlockNote = 'Unlocks Online Order Counter';
        else if (lv === 10) unlockNote = 'Unlocks Bar Zone & Mocktails';
        else if (lv === 12) unlockNote = 'Unlocks Photo Shoot Area';
        else if (lv === 15) unlockNote = 'Unlocks Entrance Security';
        else if (lv === 18) unlockNote = 'Unlocks VIP Lounge';
        else if (lv === 20) unlockNote = 'Unlocks Call Celebrity (2x VIP)';
        else if (lv === 30) unlockNote = 'Unlocks Endless Tycoon Mode';
        arr.push({
          level: lv,
          xpReq: xp,
          revenueTarget: rev,
          customerTarget: cust,
          rewardCash: Math.round(180 + lv * 110),
          unlockNote: unlockNote
        });
      }
      return arr;
    })(),

    // Expandable Restaurant Zones (ZERO overlap with open Starter Kitchen & Starter Tables!)
    ZONES: [
      { id: 'dining_exp', name: 'Dining Room Expansion', unlockLevel: 3, cost: 900, desc: '+3 dining tables & extra seating capacity', bounds: { x: 5.0, z: 3.5, w: 4.6, d: 7.0 } },
      { id: 'kitchen_exp', name: 'Kitchen Expansion', unlockLevel: 5, cost: 1200, desc: '+2 cooking stations & faster prep throughput', bounds: { x: 8.2, z: -6.5, w: 4.2, d: 5.2 } },
      { id: 'washroom', name: 'Washroom Expansion', unlockLevel: 4, cost: 800, desc: 'Male/Female stalls, basins & mirrors. Boosts hygiene!', bounds: { x: -10.2, z: -6.5, w: 4.8, d: 5.0 } },
      { id: 'online_counter', name: 'Online Order Counter', unlockLevel: 8, cost: 2000, desc: 'Pickup counter + animated delivery bikes & riders!', bounds: { x: 10.6, z: 4.8, w: 4.6, d: 4.6 } },
      { id: 'bar', name: 'Bar Zone', unlockLevel: 10, cost: 2800, desc: 'Bar counter, stools, bottles & mocktail revenue!', bounds: { x: -10.2, z: 1.5, w: 4.8, d: 5.0 } },
      { id: 'photo_booth', name: 'Photo Shoot Area', unlockLevel: 12, cost: 3400, desc: 'Neon arch, ring light & branding backdrop. Boosts hype & tips!', bounds: { x: -10.2, z: 8.2, w: 4.8, d: 4.2 } },
      { id: 'security', name: 'Entrance Security', unlockLevel: 15, cost: 4200, desc: 'Guard post, stops dine-and-dash & helps VIP queue!', bounds: { x: -4.2, z: 11.8, w: 3.0, d: 2.4 } },
      { id: 'vip_lounge', name: 'VIP Lounge', unlockLevel: 18, cost: 6500, desc: 'Luxury sofas, warm spotlights & 2x VIP dining tables!', bounds: { x: 13.4, z: -6.5, w: 4.8, d: 5.6 } }
    ],

    // Indian Roadside Restaurant Menu
    MENU: [
      { id: 'veg_burger', name: 'Veg Burger', price: 85, ingredientCost: 28, prepTime: 4.5, equip: 'grill', pop: 1.0, isBar: false },
      { id: 'crispy_veg', name: 'Crispy Veg Burger', price: 110, ingredientCost: 36, prepTime: 5.2, equip: 'fryer', pop: 1.15, isBar: false },
      { id: 'double_patty', name: 'Double Patty Burger', price: 155, ingredientCost: 52, prepTime: 6.4, equip: 'grill', pop: 1.25, isBar: false },
      { id: 'fries', name: 'French Fries', price: 75, ingredientCost: 20, prepTime: 3.4, equip: 'fryer', pop: 1.3, isBar: false },
      { id: 'maggi', name: 'Masala Maggi', price: 70, ingredientCost: 18, prepTime: 3.2, equip: 'gas_stove', pop: 1.4, isBar: false },
      { id: 'sandwich', name: 'Grilled Sandwich', price: 95, ingredientCost: 30, prepTime: 4.4, equip: 'grill', pop: 1.0, isBar: false },
      { id: 'cold_coffee', name: 'Cold Coffee', price: 90, ingredientCost: 24, prepTime: 3.0, equip: 'fridge', pop: 1.25, isBar: false },
      { id: 'choco_shake', name: 'Chocolate Shake', price: 120, ingredientCost: 34, prepTime: 3.8, equip: 'fridge', pop: 1.1, isBar: false },
      { id: 'mocktail', name: 'Mint Mojito Mocktail', price: 150, ingredientCost: 42, prepTime: 3.6, equip: 'bar', pop: 1.2, isBar: true }
    ],

    // Kitchen Equipment Upgrades
    EQUIPMENT: [
      { id: 'gas_stove', name: 'Gas Stove', baseCost: 300, maxLevel: 5, speedBonus: 0.14, qualBonus: 0.06 },
      { id: 'electric_burner', name: 'Electric Burner', baseCost: 420, maxLevel: 5, speedBonus: 0.12, qualBonus: 0.05 },
      { id: 'fryer', name: 'Deep Fryer', baseCost: 480, maxLevel: 5, speedBonus: 0.15, qualBonus: 0.07 },
      { id: 'grill', name: 'Commercial Grill', baseCost: 560, maxLevel: 5, speedBonus: 0.14, qualBonus: 0.08 },
      { id: 'prep_counter', name: 'Prep Counter', baseCost: 360, maxLevel: 5, speedBonus: 0.10, qualBonus: 0.05 },
      { id: 'fridge', name: 'Refrigerator', baseCost: 500, maxLevel: 5, speedBonus: 0.11, qualBonus: 0.07 },
      { id: 'dishwasher', name: 'Dishwasher', baseCost: 620, maxLevel: 5, speedBonus: 0.08, qualBonus: 0.06 },
      { id: 'storage', name: 'Food Storage', baseCost: 380, maxLevel: 5, speedBonus: 0.09, qualBonus: 0.05 }
    ],

    // Interactive Furniture, Lighting & Decoration Shop (each spawns in 3D!)
    SHOP: [
      // Furniture
      { id: 'chair_pack', cat: 'furniture', name: 'Premium Chairs', cost: 260, comfort: 8, ambience: 3, prestige: 4, capacity: 0, slot: { x: -3.2, z: 2.0 }, desc: '+8 Comfort & cushioned seats' },
      { id: 'wood_table', cat: 'furniture', name: 'Wooden Table Set', cost: 480, comfort: 6, ambience: 5, prestige: 5, capacity: 1, slot: { x: -1.8, z: 5.5 }, desc: '+1 Dining Table capacity' },
      { id: 'glass_table', cat: 'furniture', name: 'Glass Top Table', cost: 680, comfort: 10, ambience: 9, prestige: 8, capacity: 1, slot: { x: 2.2, z: 5.5 }, desc: '+1 Modern Table & ambience' },
      { id: 'luxury_table', cat: 'furniture', name: 'Luxury Dining Table', cost: 1150, comfort: 14, ambience: 12, prestige: 14, capacity: 1, slot: { x: 5.6, z: 0.5 }, desc: '+1 Luxury Table & high prestige' },
      { id: 'sofa_booth', cat: 'furniture', name: 'Cozy Lounge Sofa', cost: 820, comfort: 16, ambience: 10, prestige: 10, capacity: 0, slot: { x: -6.2, z: 1.5 }, desc: '+16 Comfort & waiting patience' },
      // Lighting
      { id: 'pendant_lights', cat: 'lighting', name: 'Warm Pendant Lights', cost: 320, comfort: 3, ambience: 12, prestige: 6, capacity: 0, slot: { x: 0, z: 2.0 }, desc: '+12 Warm dining glow' },
      { id: 'ceiling_lights', cat: 'lighting', name: 'Ceiling LED Array', cost: 400, comfort: 4, ambience: 10, prestige: 5, capacity: 0, slot: { x: 3.5, z: -1.5 }, desc: 'Bright crisp restaurant lighting' },
      { id: 'wall_sconces', cat: 'lighting', name: 'Amber Wall Sconces', cost: 350, comfort: 3, ambience: 11, prestige: 7, capacity: 0, slot: { x: -6.8, z: -1.0 }, desc: 'Cozy roadside cafe vibe' },
      { id: 'neon_sign', cat: 'lighting', name: 'Neon Roadster Sign', cost: 650, comfort: 2, ambience: 16, prestige: 14, capacity: 0, slot: { x: 0, z: -4.2 }, desc: 'Boosts popularity & night glow' },
      { id: 'outdoor_lamps', cat: 'lighting', name: 'Outdoor Street Lamps', cost: 520, comfort: 4, ambience: 12, prestige: 11, capacity: 0, slot: { x: -8.0, z: 13.5 }, desc: 'Brightens exterior road & parking' },
      // Decoration
      { id: 'indoor_plants', cat: 'decor', name: 'Indoor Palm Plants', cost: 240, comfort: 5, ambience: 9, prestige: 4, capacity: 0, slot: { x: -6.4, z: 6.2 }, desc: '+9 Natural ambience' },
      { id: 'flower_pots', cat: 'decor', name: 'Flower Pot Trio', cost: 220, comfort: 4, ambience: 8, prestige: 4, capacity: 0, slot: { x: 6.4, z: 7.2 }, desc: 'Welcoming entrance pots' },
      { id: 'wall_paintings', cat: 'decor', name: 'Roadster Wall Art', cost: 380, comfort: 4, ambience: 10, prestige: 9, capacity: 0, slot: { x: 5.0, z: -4.3 }, desc: 'Stylized diner wall frames' },
      { id: 'floor_rug', cat: 'decor', name: 'Patterned Dining Rug', cost: 310, comfort: 8, ambience: 8, prestige: 6, capacity: 0, slot: { x: 0.2, z: 2.0 }, desc: 'Warm centerpiece floor rug' },
      { id: 'brand_signage', cat: 'decor', name: 'Roof Brand Signage', cost: 920, comfort: 3, ambience: 14, prestige: 18, capacity: 0, slot: { x: 0, z: 12.2 }, desc: '+18 Prestige & customer pull' }
    ],

    // 7 Staff Roles
    STAFF_ROLES: [
      { role: 'cook', name: 'Cook', hireCost: 420, salary: 90, speed: 3.6, color: 0xf8fafc, cap: 3, desc: 'Prepares kitchen orders faster' },
      { role: 'waiter', name: 'Waiter', hireCost: 380, salary: 75, speed: 4.5, color: 0x0ea5e9, cap: 4, desc: 'Takes orders & delivers food' },
      { role: 'cashier', name: 'Cashier', hireCost: 340, salary: 65, speed: 3.2, color: 0x22c55e, cap: 2, desc: 'Auto-collects bills at tables/counter' },
      { role: 'cleaner', name: 'Cleaner', hireCost: 300, salary: 55, speed: 4.2, color: 0xa855f7, cap: 2, desc: 'Cleans dirty tables & washroom' },
      { role: 'bartender', name: 'Bartender', hireCost: 560, salary: 105, speed: 3.4, color: 0xec4899, cap: 2, reqZone: 'bar', desc: 'Serves mocktails at Bar Zone' },
      { role: 'delivery', name: 'Delivery Coordinator', hireCost: 460, salary: 85, speed: 3.8, color: 0xf97316, cap: 2, reqZone: 'online_counter', desc: 'Speeds up Online Order pickups' },
      { role: 'guard', name: 'Entrance Guard', hireCost: 520, salary: 95, speed: 3.0, color: 0x1e293b, cap: 1, reqZone: 'security', desc: 'Stops dine-and-dash & helps VIPs' }
    ],

    // Customer Types
    CUSTOMER_TYPES: [
      { id: 'regular', name: 'Regular', weight: 32, speed: 3.2, spend: 1.0, patience: 34, color: 0x38bdf8 },
      { id: 'student', name: 'Student', weight: 22, speed: 3.8, spend: 0.85, patience: 30, color: 0x4ade80 },
      { id: 'office', name: 'Office Worker', weight: 18, speed: 3.6, spend: 1.15, patience: 26, color: 0x94a3b8 },
      { id: 'family', name: 'Family', weight: 12, speed: 2.6, spend: 1.45, patience: 38, color: 0xfb923c },
      { id: 'couple', name: 'Couple', weight: 12, speed: 2.9, spend: 1.35, patience: 35, color: 0xf472b6 },
      { id: 'vip', name: 'VIP', weight: 4, speed: 3.1, spend: 2.1, patience: 24, color: 0xfacc15 },
      { id: 'celebrity', name: 'Celebrity', weight: 0, speed: 3.0, spend: 2.8, patience: 28, color: 0xe879f9 }
    ],

    // Daily Missions & Achievements (prevent duplicate claim!)
    MISSIONS: [
      { id: 'm_serve10', title: 'Serve 10 Customers', metric: 'served', target: 10, rewardCash: 300, rewardXp: 60 },
      { id: 'm_online5', title: 'Complete 5 Online Orders', metric: 'onlineCompleted', target: 5, rewardCash: 450, rewardXp: 85 },
      { id: 'm_rev2000', title: 'Earn ₹2,000 Total Revenue', metric: 'totalEarned', target: 2000, rewardCash: 400, rewardXp: 90 },
      { id: 'm_happy90', title: 'Reach 88% Happiness', metric: 'happiness', target: 88, rewardCash: 350, rewardXp: 70 },
      { id: 'm_equip2', title: 'Upgrade Any Equipment', metric: 'equipUpgrades', target: 2, rewardCash: 320, rewardXp: 65 },
      { id: 'm_hire1', title: 'Hire First Staff Member', metric: 'staffCount', target: 1, rewardCash: 260, rewardXp: 55 },
      { id: 'm_celeb1', title: 'Run a VIP Celebrity Campaign', metric: 'celebRuns', target: 1, rewardCash: 800, rewardXp: 150 }
    ]
  };

  // =========================================================================
  // 2. AUDIO MANAGER (Procedural Web Audio SFX + Calm Cafe Synth Music)
  // =========================================================================
  class AudioManager {
    constructor() {
      this.ctx = null;
      this.sfxOn = true;
      this.musicOn = false;
      this.sfxVol = 0.65;
      this.musicVol = 0.25;
      this.musicTimer = null;
      this.chordIdx = 0;
    }
    unlock() {
      if (!this.ctx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      if (this.musicOn && !this.musicTimer) this.startMusicLoop();
    }
    tone(freq, dur, type, vol, delay) {
      if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return;
      var t = this.ctx.currentTime + (delay || 0);
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime((vol || 0.08) * this.sfxVol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    }
    play(name) {
      if (!this.sfxOn) return;
      this.unlock();
      if (name === 'click') this.tone(540, 0.06, 'triangle', 0.06);
      else if (name === 'orderBell') { this.tone(880, 0.14, 'sine', 0.09); this.tone(1174, 0.18, 'sine', 0.07, 0.08); }
      else if (name === 'sizzle') { this.tone(300, 0.09, 'sawtooth', 0.025); this.tone(420, 0.08, 'sawtooth', 0.02, 0.05); }
      else if (name === 'cash') { this.tone(987, 0.08, 'sine', 0.09); this.tone(1318, 0.16, 'sine', 0.09, 0.07); }
      else if (name === 'levelUp') {
        this.tone(523, 0.11, 'triangle', 0.1);
        this.tone(659, 0.11, 'triangle', 0.1, 0.1);
        this.tone(784, 0.12, 'triangle', 0.1, 0.2);
        this.tone(1046, 0.28, 'triangle', 0.11, 0.3);
      }
      else if (name === 'arrival') this.tone(660, 0.09, 'sine', 0.055);
      else if (name === 'bikeAlert') { this.tone(440, 0.1, 'square', 0.045); this.tone(554, 0.12, 'square', 0.04, 0.11); }
      else if (name === 'purchase') { this.tone(587, 0.08, 'triangle', 0.08); this.tone(880, 0.15, 'triangle', 0.08, 0.07); }
      else if (name === 'warning') { this.tone(240, 0.16, 'sawtooth', 0.06); this.tone(190, 0.2, 'sawtooth', 0.05, 0.12); }
    }
    startMusicLoop() {
      var self = this;
      if (this.musicTimer) clearInterval(this.musicTimer);
      var chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]];
      this.musicTimer = setInterval(function () {
        if (!self.musicOn || !self.ctx || self.ctx.state !== 'running') return;
        var notes = chords[self.chordIdx % chords.length];
        self.chordIdx++;
        var t = self.ctx.currentTime;
        notes.forEach(function (f, i) {
          var o = self.ctx.createOscillator();
          var g = self.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, t + i * 0.12);
          g.gain.setValueAtTime(0.001, t + i * 0.12);
          g.gain.linearRampToValueAtTime(0.025 * self.musicVol, t + i * 0.12 + 0.18);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
          o.connect(g); g.connect(self.ctx.destination);
          o.start(t + i * 0.12); o.stop(t + 1.9);
        });
      }, 2200);
    }
    setMusic(on) {
      this.musicOn = !!on;
      if (on) { this.unlock(); this.startMusicLoop(); }
      else if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    }
  }

  // =========================================================================
  // 3. CENTRALIZED GAME STATE & SAVE MANAGER (restaurant-tycoon-save-v1)
  // =========================================================================
  function createDefaultState() {
    var eq = {};
    GAME_CONFIG.EQUIPMENT.forEach(function (e) { eq[e.id] = 1; });
    return {
      v: 3,
      saveTime: Date.now(),
      cash: GAME_CONFIG.STARTING_CASH,
      totalEarned: 0,
      totalExpenses: 0,
      dailyRevenue: 0,
      dailyExpenses: 0,
      debt: 0,
      billOverdue: false,
      billTimer: GAME_CONFIG.BILL_CYCLE_SECONDS,
      level: GAME_CONFIG.STARTING_LEVEL,
      xp: 0,
      day: 1,
      clockMinutes: 8 * 60, // 08:00 AM
      weather: 'clear', // clear | rain
      served: 0,
      onlineCompleted: 0,
      celebRuns: 0,
      celebRemaining: 0,
      celebCooldown: 0,
      rating: 4.0,
      cleanliness: 94,
      washroomClean: 95,
      happiness: 85,
      zones: {},
      shopOwned: {},
      equipment: eq,
      staff: [],
      claimedMissions: {},
      ledger: [],
      settings: {
        graphics: 'medium',
        sfxOn: true,
        musicOn: false,
        sfxVol: 0.65,
        musicVol: 0.25,
        cameraMode: 'birds_eye'
      }
    };
  }

  class SaveManager {
    constructor(game) { this.game = game; }
    load() {
      var def = createDefaultState();
      try {
        var qp = new URLSearchParams(window.location.search);
        if (qp.get('sfx') === 'off') def.settings.sfxOn = false;
      } catch (e) {}

      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return def;
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return def;

        // Safe migration from older v1 / v2 saves (never erases coins or earned revenue!)
        def.cash = typeof parsed.cash === 'number' && isFinite(parsed.cash) ? Math.max(0, parsed.cash) : def.cash;
        def.totalEarned = typeof parsed.totalEarned === 'number' && isFinite(parsed.totalEarned) ? Math.max(0, parsed.totalEarned) : 0;
        def.totalExpenses = typeof parsed.totalExpenses === 'number' ? Math.max(0, parsed.totalExpenses) : 0;
        def.debt = typeof parsed.debt === 'number' ? Math.max(0, parsed.debt) : 0;
        def.billOverdue = !!parsed.billOverdue;
        def.level = typeof parsed.level === 'number' ? Math.max(1, Math.min(GAME_CONFIG.MAX_LEVEL, Math.round(parsed.level))) : 1;
        def.xp = typeof parsed.xp === 'number' ? Math.max(0, parsed.xp) : 0;
        def.day = typeof parsed.day === 'number' ? Math.max(1, parsed.day) : 1;
        def.clockMinutes = typeof parsed.clockMinutes === 'number' ? parsed.clockMinutes % 1440 : 8 * 60;
        def.served = typeof parsed.served === 'number' ? parsed.served : (parsed.customersServed || 0);
        def.onlineCompleted = typeof parsed.onlineCompleted === 'number' ? parsed.onlineCompleted : 0;
        def.celebRuns = typeof parsed.celebRuns === 'number' ? parsed.celebRuns : 0;
        def.rating = typeof parsed.rating === 'number' ? Math.max(1.0, Math.min(5.0, parsed.rating)) : 4.0;
        def.cleanliness = typeof parsed.cleanliness === 'number' ? Math.max(0, Math.min(100, parsed.cleanliness)) : 94;
        def.washroomClean = typeof parsed.washroomClean === 'number' ? Math.max(0, Math.min(100, parsed.washroomClean)) : 95;
        if (parsed.zones && typeof parsed.zones === 'object') def.zones = Object.assign({}, parsed.zones);
        if (parsed.shopOwned && typeof parsed.shopOwned === 'object') def.shopOwned = Object.assign({}, parsed.shopOwned);
        if (parsed.equipment && typeof parsed.equipment === 'object') def.equipment = Object.assign({}, def.equipment, parsed.equipment);
        if (Array.isArray(parsed.staff)) def.staff = parsed.staff.slice(0, 18);
        if (parsed.claimedMissions && typeof parsed.claimedMissions === 'object') def.claimedMissions = Object.assign({}, parsed.claimedMissions);
        if (Array.isArray(parsed.ledger)) def.ledger = parsed.ledger.slice(0, 30);
        if (parsed.settings && typeof parsed.settings === 'object') def.settings = Object.assign({}, def.settings, parsed.settings);

        // Migrate legacy v1 upgrades gently
        if (parsed.upgrades && typeof parsed.upgrades === 'object') {
          if (parsed.upgrades.addTable >= 2) def.zones.dining_exp = true;
          if (parsed.upgrades.kitchenSpeed >= 2) def.equipment.gas_stove = Math.max(def.equipment.gas_stove, parsed.upgrades.kitchenSpeed);
        }

        // Capped offline earnings if away > 2 mins (max 4 hrs)
        if (typeof parsed.saveTime === 'number' && parsed.v === 3) {
          var elapsedSec = Math.max(0, (Date.now() - parsed.saveTime) / 1000);
          var capSec = GAME_CONFIG.OFFLINE_EARNING_CAP_HOURS * 3600;
          if (elapsedSec > 120 && def.staff.length > 0) {
            var earn = Math.round(Math.min(elapsedSec, capSec) * 0.08 * def.staff.length * (1 + def.level * 0.1));
            if (earn > 0) {
              def.cash += earn;
              def.totalEarned += earn;
              def.ledger.unshift({ label: 'Offline Earnings', amount: earn, type: 'income', day: def.day });
            }
          }
        }
        return def;
      } catch (err) {
        return def;
      }
    }
    save() {
      try {
        var s = this.game.state;
        s.saveTime = Date.now();
        localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      } catch (e) {}
    }
    exportBase64() {
      this.save();
      return btoa(unescape(encodeURIComponent(JSON.stringify(this.game.state))));
    }
    importBase64(str) {
      var trimmed = String(str || '').trim();
      if (!trimmed) return false;
      var data = trimmed.charAt(0) === '{' ? JSON.parse(trimmed) : JSON.parse(decodeURIComponent(escape(atob(trimmed))));
      if (!data || typeof data.cash !== 'number') return false;
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      this.game.state = this.load();
      this.game.rebuildWorldFromState();
      return true;
    }
  }

  // =========================================================================
  // 4. ECONOMY MANAGER (Total Earned NEVER decreases; Cash & Debt separate)
  // =========================================================================
  class EconomyManager {
    constructor(game) { this.game = game; }
    addRevenue(amount, label, isEligibleForCelebrity) {
      var mult = (isEligibleForCelebrity && this.game.state.celebRemaining > 0) ? GAME_CONFIG.CELEBRITY_REVENUE_MULTIPLIER : 1;
      var finalAmt = Math.round(amount * mult);
      if (finalAmt <= 0) return 0;
      this.game.state.cash += finalAmt;
      this.game.state.totalEarned += finalAmt;
      this.game.state.dailyRevenue += finalAmt;
      this.recordLedger(label + (mult > 1 ? ' (2x VIP!)' : ''), finalAmt, 'income');
      return finalAmt;
    }
    spend(amount, label) {
      if (this.game.state.cash < amount) {
        this.game.ui.toast('Insufficient Cash! Need ₹' + Math.round(amount).toLocaleString('en-IN'), 'error');
        this.game.audio.play('warning');
        return false;
      }
      this.game.state.cash -= amount;
      this.game.state.totalExpenses += amount;
      this.game.state.dailyExpenses += amount;
      this.recordLedger(label, -amount, 'expense');
      this.game.save.save();
      return true;
    }
    chargeScheduledBill(amount, label) {
      var s = this.game.state;
      if (s.cash >= amount) {
        s.cash -= amount;
        s.totalExpenses += amount;
        s.dailyExpenses += amount;
        this.recordLedger(label, -amount, 'expense');
      } else {
        var partial = s.cash;
        var unpaid = amount - partial;
        s.cash = 0;
        s.debt += unpaid;
        s.billOverdue = true;
        s.totalExpenses += partial;
        s.dailyExpenses += partial;
        this.recordLedger(label + ' (OVERDUE +₹' + unpaid + ' Debt)', -partial, 'overdue');
        this.game.audio.play('warning');
        this.game.ui.toast('Bill Overdue! ₹' + unpaid + ' added to Debt.', 'error');
      }
    }
    payDebt() {
      var s = this.game.state;
      if (s.debt <= 0) return;
      var pay = Math.min(s.cash, s.debt);
      if (pay <= 0) {
        this.game.ui.toast('Need Cash to pay Debt!', 'error');
        return;
      }
      s.cash -= pay;
      s.debt -= pay;
      s.totalExpenses += pay;
      if (s.debt <= 0) { s.debt = 0; s.billOverdue = false; }
      this.recordLedger('Debt Paid', -pay, 'expense');
      this.game.audio.play('purchase');
      this.game.ui.toast('Paid ₹' + pay + ' toward Debt!', 'good');
      this.game.save.save();
    }
    processCycleBills() {
      var s = this.game.state;
      var salaryTotal = s.staff.reduce(function (sum, st) { return sum + st.salary; }, 0);
      var rent = GAME_CONFIG.RENT_BASE + Object.keys(s.zones).filter(function (k) { return s.zones[k]; }).length * 60;
      var elec = GAME_CONFIG.ELECTRICITY_BASE + s.level * 12;
      var maint = GAME_CONFIG.MAINTENANCE_BASE + Object.keys(s.shopOwned).length * 8;
      if (salaryTotal > 0) this.chargeScheduledBill(salaryTotal, 'Staff Salaries');
      this.chargeScheduledBill(rent, 'Restaurant Rent');
      this.chargeScheduledBill(elec, 'Electricity Bill');
      this.chargeScheduledBill(maint, 'Maintenance');
      this.game.ui.toast('Monthly Bills Processed', 'info');
      this.game.save.save();
    }
    recordLedger(label, amount, type) {
      this.game.state.ledger.unshift({ label: label, amount: Math.round(amount), type: type, day: this.game.state.day });
      if (this.game.state.ledger.length > 30) this.game.state.ledger.pop();
    }
  }

  // =========================================================================
  // 5. 3D RESTAURANT BUILDER (100% Procedural Low-Poly Three.js Geometry)
  // =========================================================================
  class RestaurantBuilder {
    constructor(scene) {
      this.scene = scene;
      this.zoneGroups = {};
      this.shopMeshes = {};
      this.tableMeshes = [];
      this.rainPoints = null;
      this.clouds = [];
      this.lamps = [];
      this.shared = {
        wood: new THREE.MeshLambertMaterial({ color: 0x8b5a3c }),
        woodDark: new THREE.MeshLambertMaterial({ color: 0x4e3222 }),
        chair: new THREE.MeshLambertMaterial({ color: 0xb45309 }),
        wall: new THREE.MeshLambertMaterial({ color: 0xf1e7d5 }),
        wallAccent: new THREE.MeshLambertMaterial({ color: 0xd97706 }),
        floorMain: new THREE.MeshLambertMaterial({ color: 0xd6c3a5 }),
        floorTileAlt: new THREE.MeshLambertMaterial({ color: 0xc2704e }),
        kitchenFloor: new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }),
        steel: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
        steelDark: new THREE.MeshLambertMaterial({ color: 0x334155 }),
        lockedGlass: new THREE.MeshLambertMaterial({ color: 0x1e293b, transparent: true, opacity: 0.52 }),
        foliage: new THREE.MeshLambertMaterial({ color: 0x15803d }),
        pot: new THREE.MeshLambertMaterial({ color: 0x9a3412 }),
        neonAmber: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
        neonCyan: new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        neonPink: new THREE.MeshBasicMaterial({ color: 0xec4899 })
      };
    }

    makeBox(w, h, d, mat, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      return m;
    }

    makeSignCanvas(text, bg, fg) {
      var cv = document.createElement('canvas');
      cv.width = 256; cv.height = 64;
      var c = cv.getContext('2d');
      c.fillStyle = bg || '#0f172a';
      c.fillRect(0, 0, 256, 64);
      c.strokeStyle = fg || '#fbbf24';
      c.lineWidth = 4;
      c.strokeRect(4, 4, 248, 56);
      c.fillStyle = fg || '#fbbf24';
      c.font = 'bold 22px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 128, 32);
      var tex = new THREE.CanvasTexture(cv);
      return new THREE.MeshBasicMaterial({ map: tex });
    }

    buildBaseWorld() {
      // Ground & Exterior Roadside
      var ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 70), new THREE.MeshLambertMaterial({ color: 0x334155 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      this.scene.add(ground);

      // Asphalt Road in front
      var road = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), new THREE.MeshLambertMaterial({ color: 0x1e2028 }));
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, -0.02, 17.5);
      this.scene.add(road);

      // Yellow dashed lane line
      for (var rx = -34; rx <= 34; rx += 6) {
        this.scene.add(this.makeBox(2.8, 0.02, 0.25, this.shared.neonAmber, rx, 0, 17.5));
      }

      // Grass Strips & Parking curb
      this.scene.add(this.makeBox(80, 0.16, 4.5, new THREE.MeshLambertMaterial({ color: 0x166534 }), 0, 0.06, -12.5));
      this.scene.add(this.makeBox(80, 0.14, 1.2, this.shared.steel, 0, 0.05, 13.6));

      // Main Restaurant Checkered Floor
      this.scene.add(this.makeBox(15, 0.14, 14, this.shared.floorMain, 0, 0.05, 3));
      for (var tx = -6; tx <= 6; tx += 3) {
        for (var tz = -2; tz <= 8; tz += 3) {
          if ((tx + tz) % 2 === 0) {
            this.scene.add(this.makeBox(1.4, 0.15, 1.4, this.shared.floorTileAlt, tx, 0.055, tz));
          }
        }
      }

      // Back Kitchen Floor
      this.scene.add(this.makeBox(15, 0.14, 6, this.shared.kitchenFloor, 0, 0.05, -6.5));

      // Exterior Walls (low cutaway so Bird's-Eye always has a clean view!)
      this.scene.add(this.makeBox(15.4, 3.2, 0.4, this.shared.wall, 0, 1.6, -9.6));
      this.scene.add(this.makeBox(15.4, 0.4, 0.5, this.shared.wallAccent, 0, 3.2, -9.6));
      this.scene.add(this.makeBox(0.35, 1.2, 19.6, this.shared.wall, -7.6, 0.6, 0.2));
      this.scene.add(this.makeBox(0.35, 1.2, 19.6, this.shared.wall, 7.6, 0.6, 0.2));

      // Entrance Arch + Brand Sign ("THE HUNGRY ROADSTER")
      this.scene.add(this.makeBox(4.8, 0.3, 0.4, this.shared.woodDark, 0, 3.0, 10.2));
      this.scene.add(this.makeBox(0.35, 3.0, 0.35, this.shared.woodDark, -2.2, 1.5, 10.2));
      this.scene.add(this.makeBox(0.35, 3.0, 0.35, this.shared.woodDark, 2.2, 1.5, 10.2));
      var sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.2, 0.25), this.makeSignCanvas('THE HUNGRY ROADSTER', '#0f172a', '#fbbf24'));
      sign.position.set(0, 3.9, 10.2);
      this.scene.add(sign);

      // Reception & Cashier Counter
      this.scene.add(this.makeBox(3.4, 1.05, 1.0, this.shared.woodDark, -4.4, 0.55, 8.2));
      this.scene.add(this.makeBox(3.6, 0.12, 1.15, this.shared.wood, -4.4, 1.1, 8.2));
      this.scene.add(this.makeBox(0.55, 0.45, 0.45, this.shared.steelDark, -4.4, 1.38, 8.2)); // POS terminal

      // Kitchen Pass Counter & Base Equipment (OPEN & CLEARLY VISIBLE from Level 1!)
      this.scene.add(this.makeBox(9.2, 1.0, 1.1, this.shared.steelDark, 0, 0.52, -3.5));
      this.scene.add(this.makeBox(9.4, 0.14, 1.24, this.shared.steel, 0, 1.08, -3.5));
      this.scene.add(this.makeBox(9.4, 0.08, 0.12, this.shared.neonAmber, 0, 1.08, -2.86));
      var kitchenSign = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.82, 0.18), this.makeSignCanvas('KITCHEN • OPEN', '#0f172a', '#22d3ee'));
      kitchenSign.position.set(0, 2.55, -9.2);
      this.scene.add(kitchenSign);
      // Overhead Kitchen Lamp Bar
      this.scene.add(this.makeBox(7.2, 0.16, 0.35, this.shared.neonAmber, 0, 3.05, -5.8));
      // Gas Stove, Grill, Fryer & Fridge with bright burner tops
      this.scene.add(this.makeBox(1.8, 1.0, 1.2, this.shared.steel, -3.5, 0.52, -7.8));
      this.scene.add(this.makeBox(0.55, 0.08, 0.55, new THREE.MeshBasicMaterial({ color: 0xf97316 }), -3.85, 1.06, -7.8));
      this.scene.add(this.makeBox(0.55, 0.08, 0.55, new THREE.MeshBasicMaterial({ color: 0xf97316 }), -3.15, 1.06, -7.8));
      this.scene.add(this.makeBox(1.8, 1.0, 1.2, this.shared.steelDark, -1.2, 0.52, -7.8));
      this.scene.add(this.makeBox(1.4, 0.08, 0.85, new THREE.MeshBasicMaterial({ color: 0xef4444 }), -1.2, 1.06, -7.8));
      this.scene.add(this.makeBox(1.8, 1.0, 1.2, this.shared.steel, 1.2, 0.52, -7.8));
      this.scene.add(this.makeBox(1.2, 0.08, 0.8, new THREE.MeshBasicMaterial({ color: 0xfacc15 }), 1.2, 1.06, -7.8));
      this.scene.add(this.makeBox(1.4, 2.5, 1.2, new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }), 4.2, 1.25, -7.8));

      // Exterior Trees & Streetlights
      var treePositions = [[-16, -4], [-18, 8], [16, -4], [18, 9], [-12, 13.5], [14, 13.5]];
      var self = this;
      treePositions.forEach(function (p) {
        self.scene.add(self.makeBox(0.45, 2.2, 0.45, self.shared.woodDark, p[0], 1.1, p[1]));
        var crown = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.0, 6), self.shared.foliage);
        crown.position.set(p[0], 3.2, p[1]);
        self.scene.add(crown);
      });

      // Streetlights (emissive glow at night)
      [-10, 0, 10].forEach(function (lx) {
        self.scene.add(self.makeBox(0.22, 4.4, 0.22, self.shared.steelDark, lx, 2.2, 14.1));
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        bulb.position.set(lx, 4.5, 14.1);
        self.scene.add(bulb);
        self.lamps.push(bulb);
      });

      // Clouds
      for (var c = 0; c < 4; c++) {
        var cloud = this.makeBox(4.5, 0.8, 2.2, new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55 }), -20 + c * 14, 14 + (c % 2) * 2, -16 + c * 4);
        this.scene.add(cloud);
        this.clouds.push(cloud);
      }

      // Lightweight Rain Particles
      var rainCount = 160;
      var rainGeo = new THREE.BufferGeometry();
      var rainPos = new Float32Array(rainCount * 3);
      for (var i = 0; i < rainCount; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 36;
        rainPos[i * 3 + 1] = Math.random() * 16;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      }
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      this.rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.65 }));
      this.rainPoints.visible = false;
      this.scene.add(this.rainPoints);

      // Build locked/unlocked Zone placeholders
      this.buildAllZones();
      this.buildShopObjects();
    }

    buildTableGroup(x, z, colorTop) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      var top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.3), new THREE.MeshLambertMaterial({ color: colorTop || 0xa16207 }));
      top.position.y = 0.82;
      g.add(top);
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.8, 8), this.shared.woodDark);
      leg.position.y = 0.4;
      g.add(leg);

      // Chairs
      [-0.95, 0.95].forEach(function (cz) {
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.55), new THREE.MeshLambertMaterial({ color: 0xb45309 }));
        seat.position.set(0, 0.46, cz);
        g.add(seat);
        var back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.1), new THREE.MeshLambertMaterial({ color: 0x92400e }));
        back.position.set(0, 0.72, cz + (cz > 0 ? 0.22 : -0.22));
        g.add(back);
      });

      // Food plate / Dirty indicator / Coin indicator on top
      var plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      plate.position.set(0, 0.94, 0);
      plate.visible = false;
      g.add(plate);
      var coin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), this.shared.neonAmber);
      coin.position.set(0.45, 1.05, 0);
      coin.visible = false;
      g.add(coin);
      var dirty = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.4), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      dirty.position.set(-0.35, 0.94, 0.2);
      dirty.visible = false;
      g.add(dirty);

      this.scene.add(g);
      return { group: g, plate: plate, coin: coin, dirty: dirty, x: x, z: z, occupiedBy: null, state: 'free', isVip: false };
    }

    buildAllZones() {
      var self = this;
      GAME_CONFIG.ZONES.forEach(function (z) {
        var locked = new THREE.Group();
        var box = new THREE.Mesh(new THREE.BoxGeometry(z.bounds.w, 1.2, z.bounds.d), self.shared.lockedGlass);
        box.position.set(z.bounds.x, 0.65, z.bounds.z);
        locked.add(box);
        var lSign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 0.15), self.makeSignCanvas('LOCKED Lv ' + z.unlockLevel, '#1e293b', '#f87171'));
        lSign.position.set(z.bounds.x, 1.85, z.bounds.z);
        locked.add(lSign);

        var built = new THREE.Group();
        built.visible = false;
        var fl = self.makeBox(z.bounds.w, 0.14, z.bounds.d, z.id === 'washroom' ? self.shared.kitchenFloor : self.shared.floorMain, z.bounds.x, 0.06, z.bounds.z);
        built.add(fl);
        var bSign = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.6, 0.12), self.makeSignCanvas(z.name.split(' ')[0].toUpperCase(), '#0f172a', '#22d3ee'));
        bSign.position.set(z.bounds.x, 2.4, z.bounds.z - z.bounds.d * 0.48);
        built.add(bSign);

        if (z.id === 'bar') {
          built.add(self.makeBox(3.4, 1.1, 0.9, self.shared.woodDark, z.bounds.x, 0.58, z.bounds.z - 1));
          built.add(self.makeBox(3.6, 0.14, 1.0, self.shared.neonPink, z.bounds.x, 1.16, z.bounds.z - 1));
          [-1, 0, 1].forEach(function (ox) {
            var stool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.72, 8), self.shared.steelDark);
            stool.position.set(z.bounds.x + ox * 1.1, 0.36, z.bounds.z + 0.3);
            built.add(stool);
          });
        } else if (z.id === 'online_counter') {
          built.add(self.makeBox(3.2, 1.0, 1.0, self.shared.steelDark, z.bounds.x, 0.52, z.bounds.z));
          built.add(self.makeBox(3.4, 0.12, 1.1, self.shared.neonAmber, z.bounds.x, 1.06, z.bounds.z));
        } else if (z.id === 'photo_booth') {
          var arch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 8, 20, Math.PI), self.shared.neonPink);
          arch.position.set(z.bounds.x, 0.2, z.bounds.z);
          built.add(arch);
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 16), self.shared.neonCyan);
          ring.position.set(z.bounds.x, 1.5, z.bounds.z + 1.2);
          built.add(ring);
        } else if (z.id === 'vip_lounge') {
          built.add(self.makeBox(3.8, 0.65, 1.1, new THREE.MeshLambertMaterial({ color: 0x7e22ce }), z.bounds.x, 0.38, z.bounds.z - 1.5));
          built.add(self.makeBox(2.2, 0.14, 1.2, self.shared.neonAmber, z.bounds.x, 0.85, z.bounds.z + 0.4));
        } else if (z.id === 'washroom') {
          built.add(self.makeBox(0.9, 1.6, 1.1, self.shared.wall, z.bounds.x - 1.4, 0.8, z.bounds.z - 1));
          built.add(self.makeBox(0.9, 1.6, 1.1, self.shared.wall, z.bounds.x + 1.4, 0.8, z.bounds.z - 1));
        } else if (z.id === 'security') {
          built.add(self.makeBox(1.2, 1.8, 1.2, self.shared.steelDark, z.bounds.x, 0.9, z.bounds.z));
          built.add(self.makeBox(2.4, 0.16, 0.16, self.shared.neonAmber, z.bounds.x + 1.8, 0.9, z.bounds.z));
        } else if (z.id === 'kitchen_exp') {
          built.add(self.makeBox(2.2, 1.0, 1.2, self.shared.steel, z.bounds.x + 2.5, 0.55, z.bounds.z - 0.5));
        }

        self.scene.add(locked);
        self.scene.add(built);
        self.zoneGroups[z.id] = { locked: locked, built: built };
      });
    }

    buildShopObjects() {
      var self = this;
      GAME_CONFIG.SHOP.forEach(function (item) {
        var g = new THREE.Group();
        g.position.set(item.slot.x, 0, item.slot.z);
        g.visible = false;
        if (item.cat === 'lighting') {
          var orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), self.shared.neonAmber);
          orb.position.y = 3.2;
          g.add(orb);
        } else if (item.cat === 'decor') {
          if (item.id === 'indoor_plants' || item.id === 'flower_pots') {
            g.add(self.makeBox(0.7, 0.65, 0.7, self.shared.pot, 0, 0.35, 0));
            var plant = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 6), self.shared.foliage);
            plant.position.y = 1.3;
            g.add(plant);
          } else {
            g.add(self.makeBox(2.2, 0.18, 1.4, self.shared.neonAmber, 0, item.id === 'floor_rug' ? 0.12 : 2.6, 0));
          }
        } else {
          g.add(self.makeBox(1.4, 0.75, 1.0, item.id === 'sofa_booth' ? new THREE.MeshLambertMaterial({ color: 0xbe123c }) : self.shared.wood, 0, 0.4, 0));
        }
        self.scene.add(g);
        self.shopMeshes[item.id] = g;
      });
    }

    syncZonesAndTables(state) {
      var self = this;
      GAME_CONFIG.ZONES.forEach(function (z) {
        var zg = self.zoneGroups[z.id];
        var unlocked = !!state.zones[z.id];
        if (zg) {
          zg.locked.visible = !unlocked;
          zg.built.visible = unlocked;
        }
      });
      GAME_CONFIG.SHOP.forEach(function (item) {
        if (self.shopMeshes[item.id]) self.shopMeshes[item.id].visible = !!state.shopOwned[item.id];
      });

      // Base Starter Tables (ALL strictly outside locked zones!)
      var desired = [
        { x: -4.4, z: 2.2, vip: false, zoneId: null },
        { x: -1.2, z: 2.2, vip: false, zoneId: null },
        { x: -4.4, z: 5.2, vip: false, zoneId: null },
        { x: -1.2, z: 5.2, vip: false, zoneId: null }
      ];
      if (state.zones.dining_exp) {
        desired.push(
          { x: 4.0, z: 2.0, vip: false, zoneId: 'dining_exp' },
          { x: 4.0, z: 5.2, vip: false, zoneId: 'dining_exp' },
          { x: 6.2, z: 3.6, vip: false, zoneId: 'dining_exp' }
        );
      }
      if (state.zones.vip_lounge) {
        desired.push(
          { x: 12.6, z: -5.6, vip: true, zoneId: 'vip_lounge' },
          { x: 14.2, z: -7.2, vip: true, zoneId: 'vip_lounge' }
        );
      }
      while (this.tableMeshes.length < desired.length) {
        var cfg = desired[this.tableMeshes.length];
        var tm = this.buildTableGroup(cfg.x, cfg.z, cfg.vip ? 0x7e22ce : 0xa16207);
        tm.isVip = cfg.vip;
        tm.zoneId = cfg.zoneId;
        this.tableMeshes.push(tm);
      }
    }
  }

  // =========================================================================
  // 6. MAIN GAME MANAGER (Orchestrates All Subsystems + Loop)
  // =========================================================================
  class GameManager {
    constructor() {
      this.audio = new AudioManager();
      this.save = new SaveManager(this);
      this.state = this.save.load();
      this.audio.sfxOn = !!this.state.settings.sfxOn;
      this.audio.musicOn = !!this.state.settings.musicOn;
      this.audio.sfxVol = this.state.settings.sfxVol;
      this.audio.musicVol = this.state.settings.musicVol;

      this.economy = new EconomyManager(this);
      this.paused = false;
      this.activeTab = 'management';
      this.customers = [];
      this.staffActors = [];
      this.kitchenOrders = [];
      this.readyOrders = [];
      this.onlineOrders = [];
      this.riders = [];
      this.spawnTimer = 1.6;
      this.onlineTimer = 6.0;
      this.autosaveTimer = GAME_CONFIG.AUTOSAVE_SECONDS;
      this.uiTimer = 0;

      // Camera State (Bird's-Eye + First-Person)
      this.cameraMode = this.state.settings.cameraMode || 'birds_eye';
      this.orbitAngle = 0.0;
      this.orbitDist = 23;
      this.orbitTarget = new THREE.Vector3(0, 0, 2);
      this.fppPos = new THREE.Vector3(0, 1.65, 8.2);
      this.fppYaw = 0;
      this.keys = {};

      // Visible User-Controlled 3D Main Character (Owner/Chef Avatar)
      this.player = {
        x: 0,
        z: 6.2,
        yaw: Math.PI, // Faces into the dining room
        speed: 6.5,
        walkPhase: 0,
        moving: false,
        carryingOrders: [],   // Customer order slips held for Kitchen
        carryingDishes: [],   // Ready dishes visibly carried on 3D tray
        cashBurstTimer: 0,
        mesh: null,
        leftLeg: null,
        rightLeg: null,
        leftArm: null,
        rightArm: null,
        trayGroup: null,
        orderSlipMesh: null,
        cashCoinMesh: null,
        ringMesh: null
      };

      this.initThree();
      this.buildPlayerAvatar();
      this.rebuildWorldFromState();
      this.bindInputs();
      this.renderDrawer();
      this.updateHud();

      this.lastTs = 0;
      var self = this;
      this.loop = function (ts) {
        if (!self.lastTs) self.lastTs = ts;
        var dt = Math.min(0.08, Math.max(0.001, (ts - self.lastTs) / 1000));
        self.lastTs = ts;
        if (!self.paused) self.update(dt);
        self.render3D();
        requestAnimationFrame(self.loop);
      };
      requestAnimationFrame(this.loop);
    }

    initThree() {
      var canvas = document.getElementById('rt-three-canvas');
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: this.state.settings.graphics !== 'low' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.state.settings.graphics === 'low' ? 1 : 1.5));
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.Fog(0x87ceeb, 30, 72);

      this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.2, 120);

      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
      this.scene.add(this.ambientLight);
      this.dirLight = new THREE.DirectionalLight(0xfff4d6, 0.9);
      this.dirLight.position.set(16, 28, 18);
      this.scene.add(this.dirLight);

      this.builder = new RestaurantBuilder(this.scene);
      this.builder.buildBaseWorld();
    }

    buildPlayerAvatar() {
      var g = new THREE.Group();

      // Glowing golden selection ring so the user always sees their character
      var ring = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.72, 24),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);

      // Legs
      var legMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      var leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), legMat);
      leftLeg.position.set(-0.16, 0.28, 0);
      g.add(leftLeg);
      var rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), legMat);
      rightLeg.position.set(0.16, 0.28, 0);
      g.add(rightLeg);

      // Torso (White Shirt + Bright Hungry Roadster Orange Apron)
      var torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
      torso.position.y = 0.88;
      g.add(torso);
      var apron = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.08), new THREE.MeshLambertMaterial({ color: 0xf97316 }));
      apron.position.set(0, 0.78, 0.2);
      g.add(apron);

      // Head + Chef/Owner Cap
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 12), new THREE.MeshLambertMaterial({ color: 0xfde2c4 }));
      head.position.y = 1.48;
      g.add(head);
      var capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.32), new THREE.MeshLambertMaterial({ color: 0x7c2d12 }));
      capBrim.position.set(0, 1.68, 0.16);
      g.add(capBrim);
      var capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.18, 12), new THREE.MeshLambertMaterial({ color: 0x9a3412 }));
      capTop.position.set(0, 1.74, 0);
      g.add(capTop);

      // Arms
      var armMat = new THREE.MeshLambertMaterial({ color: 0xfde2c4 });
      var leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), armMat);
      leftArm.position.set(-0.42, 0.9, 0);
      g.add(leftArm);
      var rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), armMat);
      rightArm.position.set(0.42, 0.9, 0);
      g.add(rightArm);

      // Visible 3D Serving Tray + Dish Plate (shown when carrying food)
      var trayGroup = new THREE.Group();
      trayGroup.position.set(0, 0.98, 0.56);
      var tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.05, 16), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
      trayGroup.add(tray);
      var plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.08, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      plate.position.y = 0.06;
      trayGroup.add(plate);
      var cloche = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: 0xfbbf24 }));
      cloche.position.y = 0.09;
      trayGroup.add(cloche);
      trayGroup.visible = false;
      g.add(trayGroup);

      // Visible Order Slip (shown when carrying order to kitchen)
      var orderSlip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.05), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      orderSlip.position.set(0.44, 1.05, 0.34);
      orderSlip.visible = false;
      g.add(orderSlip);

      // Floating Cash Coin Burst (shown when receiving cash)
      var cashCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      cashCoin.rotation.x = Math.PI / 2;
      cashCoin.position.set(0, 2.35, 0);
      cashCoin.visible = false;
      g.add(cashCoin);

      g.position.set(this.player.x, 0, this.player.z);
      g.rotation.y = this.player.yaw;
      this.scene.add(g);

      this.player.mesh = g;
      this.player.leftLeg = leftLeg;
      this.player.rightLeg = rightLeg;
      this.player.leftArm = leftArm;
      this.player.rightArm = rightArm;
      this.player.trayGroup = trayGroup;
      this.player.orderSlipMesh = orderSlip;
      this.player.cashCoinMesh = cashCoin;
      this.player.ringMesh = ring;
    }

    updatePlayerAndProximity(dt) {
      var p = this.player;
      if (!p || !p.mesh) return;

      // 1. Movement input (WASD / Arrow keys / Touch D-Pad)
      var fwd = (this.keys.w || this.keys.W || this.keys.ArrowUp ? 1 : 0) - (this.keys.s || this.keys.S || this.keys.ArrowDown ? 1 : 0);
      var right = (this.keys.d || this.keys.D || this.keys.ArrowRight ? 1 : 0) - (this.keys.a || this.keys.A || this.keys.ArrowLeft ? 1 : 0);

      var vx = 0, vz = 0;
      if (fwd !== 0 || right !== 0) {
        if (this.cameraMode === 'fpp') {
          vx = -Math.sin(this.fppYaw) * fwd + Math.cos(this.fppYaw) * right;
          vz = -Math.cos(this.fppYaw) * fwd - Math.sin(this.fppYaw) * right;
        } else {
          // Align movement with Bird's-Eye orbit angle
          vx = -Math.sin(this.orbitAngle) * fwd + Math.cos(this.orbitAngle) * right;
          vz = -Math.cos(this.orbitAngle) * fwd - Math.sin(this.orbitAngle) * right;
        }
        var len = Math.hypot(vx, vz) || 1;
        vx /= len; vz /= len;
        p.x += vx * p.speed * dt;
        p.z += vz * p.speed * dt;
        p.yaw = Math.atan2(vx, vz);
        p.moving = true;
      } else {
        p.moving = false;
      }

      // Restaurant floor bounds (blocks walking into locked expansion zones!)
      var maxX = this.state.zones.vip_lounge ? 15.0 : (this.state.zones.dining_exp ? 6.8 : 1.8);
      p.x = Math.max(-7.0, Math.min(maxX, p.x));
      p.z = Math.max(-2.6, Math.min(11.6, p.z));

      // Keep FPP position synced with 3D player avatar
      this.fppPos.set(p.x, 1.65, p.z);
      p.mesh.position.set(p.x, 0, p.z);
      p.mesh.rotation.y = p.yaw;
      p.mesh.visible = this.cameraMode !== 'fpp';

      // Walking limb swing animation
      if (p.moving) {
        p.walkPhase += dt * 11;
        var swing = Math.sin(p.walkPhase) * 0.55;
        p.leftLeg.rotation.x = swing;
        p.rightLeg.rotation.x = -swing;
        p.leftArm.rotation.x = p.carryingDishes.length > 0 ? -0.9 : -swing * 0.7;
        p.rightArm.rotation.x = p.carryingDishes.length > 0 ? -0.9 : swing * 0.7;
      } else {
        p.leftLeg.rotation.x = 0;
        p.rightLeg.rotation.x = 0;
        p.leftArm.rotation.x = p.carryingDishes.length > 0 ? -0.9 : 0;
        p.rightArm.rotation.x = p.carryingDishes.length > 0 ? -0.9 : 0;
      }

      // Update carried visual props (Tray + Order Slip + Cash Coin Burst)
      p.trayGroup.visible = p.carryingDishes.length > 0;
      p.orderSlipMesh.visible = p.carryingOrders.length > 0;
      if (p.cashBurstTimer > 0) {
        p.cashBurstTimer -= dt;
        p.cashCoinMesh.visible = true;
        p.cashCoinMesh.position.y = 2.25 + (1 - p.cashBurstTimer) * 0.85;
        p.cashCoinMesh.rotation.y += dt * 8;
      } else {
        p.cashCoinMesh.visible = false;
      }

      // Subtle camera follow in Bird's-Eye so the user always sees their character clearly
      if (this.cameraMode === 'birds_eye') {
        this.orbitTarget.x += (p.x * 0.55 - this.orbitTarget.x) * Math.min(1, dt * 4);
        this.orbitTarget.z += (p.z * 0.55 - this.orbitTarget.z) * Math.min(1, dt * 4);
      }

      // 2. Proximity Auto-Interact + Floating Prompt
      var promptLabel = '';
      var self = this;

      // Kitchen Pass Counter zone (drop off orders + pick up ready dishes onto 3D tray)
      if (p.z <= -0.8 && Math.abs(p.x) <= 5.2) {
        if (p.carryingOrders.length > 0) {
          while (p.carryingOrders.length > 0) {
            var ord = p.carryingOrders.shift();
            if (ord && ord.customer && ord.customer.table) {
              this.kitchenOrders.push({ id: Date.now() + Math.random(), customer: ord.customer, item: ord.item, prepLeft: ord.item.prepTime });
            }
          }
          this.audio.play('sizzle');
          this.ui.toast('Order dropped at Kitchen!', 'info');
        }
        if (this.readyOrders.length > 0 && p.carryingDishes.length < 3) {
          var picked = this.readyOrders.shift();
          p.carryingDishes.push(picked);
          this.audio.play('click');
          this.ui.toast('Picked up ' + picked.item.name + ' on tray!', 'good');
        }
        if (this.readyOrders.length > 0) promptLabel = 'Kitchen Pass: Food Ready!';
      }

      // Cash Counter proximity auto-collect
      if (Math.hypot(p.x - (-4.4), p.z - 8.2) <= 2.4) {
        var collectedAtCounter = 0;
        this.builder.tableMeshes.forEach(function (tbl) {
          if (tbl.state === 'paying' && tbl.occupiedBy) {
            self.completeCustomerPayment(tbl.occupiedBy);
            collectedAtCounter++;
          }
        });
        if (collectedAtCounter > 0) {
          p.cashBurstTimer = 0.9;
        }
      }

      // Nearby Tables (Take Order / Serve Dish / Receive Cash / Clean)
      this.builder.tableMeshes.forEach(function (t) {
        var d = Math.hypot(p.x - t.x, p.z - t.z);
        if (d > 2.35) return;

        if (t.state === 'ordering' && t.occupiedBy) {
          self.takeTableOrder(t, true);
          promptLabel = 'Taking Order...';
        } else if (t.state === 'waiting_food' && p.carryingDishes.length > 0) {
          var di = p.carryingDishes.findIndex(function (o) { return o.customer && o.customer.table === t; });
          if (di === -1) di = 0;
          var dish = p.carryingDishes.splice(di, 1)[0];
          self.serveDishDirectlyToTable(t, dish);
          promptLabel = 'Served ' + dish.item.name + '!';
        } else if (t.state === 'paying' && t.occupiedBy) {
          self.completeCustomerPayment(t.occupiedBy);
          p.cashBurstTimer = 0.9;
          promptLabel = 'Cash Received!';
        } else if (t.state === 'dirty') {
          self.cleanTable(t);
          self.ui.toast('Table cleaned!', 'good');
          promptLabel = 'Cleaned Table!';
        }
      });

      var banner = document.getElementById('rt-interact-banner');
      var labelEl = document.getElementById('rt-interact-label');
      if (banner && labelEl) {
        if (promptLabel) {
          labelEl.textContent = promptLabel;
          banner.classList.remove('hidden');
        } else {
          banner.classList.add('hidden');
        }
      }
    }

    rebuildWorldFromState() {
      this.builder.syncZonesAndTables(this.state);
      // Sync 3D staff actors
      this.staffActors.forEach(function (a) { this.scene.remove(a.mesh); }, this);
      this.staffActors = [];
      var self = this;
      this.state.staff.forEach(function (st) {
        self.spawnStaffActor(st);
      });
    }

    spawnStaffActor(st) {
      var spec = GAME_CONFIG.STAFF_ROLES.find(function (r) { return r.role === st.role; }) || GAME_CONFIG.STAFF_ROLES[0];
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.0, 8), new THREE.MeshLambertMaterial({ color: spec.color }));
      body.position.y = 0.55;
      g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshLambertMaterial({ color: 0xfde68a }));
      head.position.y = 1.25;
      g.add(head);
      g.position.set((Math.random() - 0.5) * 4, 0, -2 + (Math.random() * 2));
      this.scene.add(g);
      this.staffActors.push({ data: st, mesh: g, speed: spec.speed, task: null, timer: 0 });
    }

    spawnCustomer(forceType) {
      if (this.customers.length >= GAME_CONFIG.MAX_ACTIVE_NPCS) return;
      var type = GAME_CONFIG.CUSTOMER_TYPES[0];
      if (forceType) {
        type = GAME_CONFIG.CUSTOMER_TYPES.find(function (t) { return t.id === forceType; }) || type;
      } else {
        var r = Math.random() * 100, acc = 0;
        for (var i = 0; i < GAME_CONFIG.CUSTOMER_TYPES.length; i++) {
          acc += GAME_CONFIG.CUSTOMER_TYPES[i].weight;
          if (r <= acc) { type = GAME_CONFIG.CUSTOMER_TYPES[i]; break; }
        }
      }
      var availMenu = GAME_CONFIG.MENU.filter(function (m) {
        return !m.isBar || this.state.zones.bar;
      }, this);
      var orderItem = availMenu[Math.floor(Math.random() * availMenu.length)];

      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.95, 8), new THREE.MeshLambertMaterial({ color: type.color }));
      body.position.y = 0.5;
      g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshLambertMaterial({ color: 0xffedd5 }));
      head.position.y = 1.18;
      g.add(head);
      g.position.set(-14 + Math.random() * 2, 0, 14.5);
      this.scene.add(g);

      this.customers.push({
        id: Date.now() + Math.random(),
        type: type,
        mesh: g,
        item: orderItem,
        state: 'to_entrance', // to_entrance | to_table | ordering | waiting_food | eating | paying | leaving
        table: null,
        patience: type.patience,
        maxPatience: type.patience,
        timer: 0,
        happiness: 90
      });
      this.audio.play('arrival');
    }

    spawnDeliveryRider(order) {
      var g = new THREE.Group();
      var bike = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 1.5), new THREE.MeshLambertMaterial({ color: 0xf97316 }));
      bike.position.y = 0.35;
      g.add(bike);
      var rider = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      rider.position.set(0, 0.95, -0.1);
      g.add(rider);
      g.position.set(28, 0, 15.8);
      this.scene.add(g);
      this.riders.push({ orderId: order.id, mesh: g, state: 'arriving', timer: 0 });
      this.audio.play('bikeAlert');
    }

    moveToward(obj, tx, tz, speed, dt) {
      var dx = tx - obj.position.x, dz = tz - obj.position.z;
      var dist = Math.hypot(dx, dz);
      if (dist <= speed * dt || dist < 0.2) {
        obj.position.x = tx; obj.position.z = tz;
        return true;
      }
      obj.position.x += (dx / dist) * speed * dt;
      obj.position.z += (dz / dist) * speed * dt;
      obj.rotation.y = Math.atan2(dx, dz);
      return false;
    }

    getCookSpeedMult() {
      var eqSum = 0;
      GAME_CONFIG.EQUIPMENT.forEach(function (e) { eqSum += ((this.state.equipment[e.id] || 1) - 1) * e.speedBonus; }, this);
      var cooks = this.state.staff.filter(function (s) { return s.role === 'cook'; }).length;
      return 1 + eqSum + cooks * 0.35;
    }

    completeCustomerPayment(c) {
      var base = c.item.price * c.type.spend;
      var tip = c.happiness > 75 ? Math.round(base * 0.2) : 0;
      var earned = this.economy.addRevenue(base + tip, c.item.name + ' (' + c.type.name + ')', true);
      this.state.served += 1;
      this.gainXp(18 + (c.type.id === 'vip' || c.type.id === 'celebrity' ? 25 : 0));
      this.state.cleanliness = Math.max(20, this.state.cleanliness - 1.5);
      this.state.washroomClean = Math.max(20, this.state.washroomClean - 1.8);
      if (c.table) { c.table.coin.visible = false; c.table.dirty.visible = true; c.table.state = 'dirty'; c.table.occupiedBy = null; }
      c.table = null;
      c.state = 'leaving';
      this.audio.play('cash');
      this.ui.toast('+₹' + earned + ' (' + c.item.name + ')', 'good');
      this.save.save();
    }

    gainXp(amount) {
      var s = this.state;
      s.xp += amount;
      while (s.level < GAME_CONFIG.MAX_LEVEL) {
        var req = GAME_CONFIG.LEVELS[s.level - 1].xpReq;
        if (s.xp >= req && s.totalEarned >= GAME_CONFIG.LEVELS[s.level - 1].revenueTarget * 0.4) {
          s.xp -= req;
          s.level += 1;
          var rCash = GAME_CONFIG.LEVELS[s.level - 1].rewardCash;
          s.cash += rCash;
          s.totalEarned += rCash;
          this.audio.play('levelUp');
          this.ui.toast('Level ' + s.level + '! Bonus +₹' + rCash + (GAME_CONFIG.LEVELS[s.level - 1].unlockNote ? ' • ' + GAME_CONFIG.LEVELS[s.level - 1].unlockNote : ''), 'good');
          this.save.save();
        } else {
          break;
        }
      }
    }

    update(dt) {
      var s = this.state;
      // Day / Evening / Night clock
      s.clockMinutes = (s.clockMinutes + dt * GAME_CONFIG.DAY_MINUTES_PER_SEC) % 1440;
      if (s.clockMinutes < dt * GAME_CONFIG.DAY_MINUTES_PER_SEC) {
        s.day += 1; s.dailyRevenue = 0; s.dailyExpenses = 0;
        if (Math.random() < 0.25) s.weather = 'rain'; else s.weather = 'clear';
      }

      // Celebrity 300s countdown & cooldown
      if (s.celebRemaining > 0) {
        s.celebRemaining = Math.max(0, s.celebRemaining - dt);
        if (s.celebRemaining === 0) {
          this.ui.toast('Celebrity 2x Campaign Ended', 'info');
          this.save.save();
        }
      } else if (s.celebCooldown > 0) {
        s.celebCooldown = Math.max(0, s.celebCooldown - dt);
      }

      // Bills cycle
      s.billTimer -= dt;
      if (s.billTimer <= 0) {
        s.billTimer = GAME_CONFIG.BILL_CYCLE_SECONDS;
        this.economy.processCycleBills();
      }

      // Customer spawn rate
      var celebMult = s.celebRemaining > 0 ? 1.8 : 1.0;
      this.spawnTimer -= dt * celebMult;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(2.0, 5.2 - s.level * 0.08 - (s.rating - 3) * 0.5);
        this.spawnCustomer();
      }

      // Online Orders (only when Online Counter unlocked)
      if (s.zones.online_counter) {
        this.onlineTimer -= dt;
        if (this.onlineTimer <= 0 && this.onlineOrders.length < GAME_CONFIG.MAX_ONLINE_ORDERS) {
          this.onlineTimer = 9 + Math.random() * 5;
          var item = GAME_CONFIG.MENU[Math.floor(Math.random() * GAME_CONFIG.MENU.length)];
          var ord = { id: Date.now(), item: item, prepLeft: item.prepTime / this.getCookSpeedMult(), status: 'cooking' };
          this.onlineOrders.push(ord);
          this.spawnDeliveryRider(ord);
        }
      }

      // Update Online Orders prep
      for (var oi = this.onlineOrders.length - 1; oi >= 0; oi--) {
        var o = this.onlineOrders[oi];
        if (o.status === 'cooking') {
          o.prepLeft -= dt;
          if (o.prepLeft <= 0) { o.status = 'ready'; this.audio.play('orderBell'); }
        }
      }

      // Update Delivery Riders
      for (var ri = this.riders.length - 1; ri >= 0; ri--) {
        var r = this.riders[ri];
        var match = this.onlineOrders.find(function (x) { return x.id === r.orderId; });
        if (r.state === 'arriving') {
          if (this.moveToward(r.mesh, 10.2, 14.8, 6.5, dt)) r.state = 'waiting';
        } else if (r.state === 'waiting') {
          if (!match || match.status === 'ready') {
            if (match) {
              var earned = this.economy.addRevenue(match.item.price, 'Online: ' + match.item.name, true);
              s.onlineCompleted += 1;
              this.gainXp(15);
              this.onlineOrders = this.onlineOrders.filter(function (x) { return x.id !== match.id; });
              this.ui.toast('Delivery Picked Up! +₹' + earned, 'good');
            }
            r.state = 'leaving';
          }
        } else if (r.state === 'leaving') {
          if (this.moveToward(r.mesh, -28, 15.8, 7.5, dt)) {
            this.scene.remove(r.mesh);
            this.riders.splice(ri, 1);
          }
        }
      }

      // Update Kitchen Orders
      var cookMult = this.getCookSpeedMult();
      for (var ki = this.kitchenOrders.length - 1; ki >= 0; ki--) {
        var ko = this.kitchenOrders[ki];
        ko.prepLeft -= dt * cookMult;
        if (ko.prepLeft <= 0) {
          this.kitchenOrders.splice(ki, 1);
          this.readyOrders.push(ko);
          this.audio.play('orderBell');
        }
      }

      // Update Customers AI
      var self = this;
      for (var ci = this.customers.length - 1; ci >= 0; ci--) {
        var c = this.customers[ci];
        if (c.state === 'to_entrance') {
          if (this.moveToward(c.mesh, 0, 10.2, c.type.speed, dt)) {
            var freeT = this.builder.tableMeshes.find(function (t) {
              var zoneOpen = !t.zoneId || !!self.state.zones[t.zoneId];
              return zoneOpen && t.state === 'free' && (!t.isVip || c.type.id === 'vip' || c.type.id === 'celebrity');
            });
            if (freeT) { freeT.state = 'reserved'; freeT.occupiedBy = c; c.table = freeT; c.state = 'to_table'; }
            else { c.patience -= dt; if (c.patience <= 0) c.state = 'leaving'; }
          }
        } else if (c.state === 'to_table') {
          if (this.moveToward(c.mesh, c.table.x, c.table.z + 0.9, c.type.speed, dt)) {
            c.state = 'ordering';
            c.table.state = 'ordering';
          }
        } else if (c.state === 'ordering') {
          c.patience -= dt;
          if (c.patience <= 0) {
            c.happiness = 20;
            if (c.table) { c.table.state = 'free'; c.table.occupiedBy = null; }
            c.state = 'leaving';
          }
        } else if (c.state === 'waiting_food') {
          c.patience -= dt;
          if (c.patience < c.maxPatience * 0.4) c.happiness = Math.max(25, c.happiness - dt * 2.5);
          if (c.patience <= 0) {
            if (c.table) { c.table.state = 'dirty'; c.table.dirty.visible = true; c.table.occupiedBy = null; }
            c.state = 'leaving';
            this.state.rating = Math.max(1.0, this.state.rating - 0.12);
          }
        } else if (c.state === 'eating') {
          c.timer -= dt;
          if (c.timer <= 0) {
            if (c.table) { c.table.plate.visible = false; c.table.coin.visible = true; c.table.state = 'paying'; }
            c.state = 'paying';
          }
        } else if (c.state === 'leaving') {
          if (this.moveToward(c.mesh, -18, 15.2, c.type.speed * 1.1, dt)) {
            this.scene.remove(c.mesh);
            this.customers.splice(ci, 1);
          }
        }
      }

      // Autonomous Staff AI (Waiters, Cashiers, Cleaners)
      this.staffActors.forEach(function (sa) {
        var role = sa.data.role;
        if (role === 'waiter') {
          var ready = self.readyOrders[0];
          var ordTable = self.builder.tableMeshes.find(function (t) { return t.state === 'ordering' && t.occupiedBy; });
          if (ready && ready.customer && ready.customer.table) {
            if (self.moveToward(sa.mesh, ready.customer.table.x, ready.customer.table.z, sa.speed, dt)) {
              self.serveReadyOrder(ready);
            }
          } else if (ordTable) {
            if (self.moveToward(sa.mesh, ordTable.x, ordTable.z, sa.speed, dt)) {
              self.takeTableOrder(ordTable);
            }
          }
        } else if (role === 'cashier') {
          var payT = self.builder.tableMeshes.find(function (t) { return t.state === 'paying' && t.occupiedBy; });
          if (payT) {
            if (self.moveToward(sa.mesh, payT.x, payT.z, sa.speed, dt)) self.completeCustomerPayment(payT.occupiedBy);
          }
        } else if (role === 'cleaner') {
          var dirtyT = self.builder.tableMeshes.find(function (t) { return t.state === 'dirty'; });
          if (dirtyT) {
            if (self.moveToward(sa.mesh, dirtyT.x, dirtyT.z, sa.speed, dt)) self.cleanTable(dirtyT);
          } else if (self.state.washroomClean < 75) {
            self.state.washroomClean = Math.min(100, self.state.washroomClean + dt * 3.5);
          }
        }
      });

      // Update Happiness & Dynamic Star Rating
      var hygieneAvg = (s.cleanliness + s.washroomClean) * 0.5;
      var targetHappy = Math.max(25, Math.min(100, 62 + hygieneAvg * 0.25 + (s.zones.photo_booth ? 6 : 0) + (s.celebRemaining > 0 ? 10 : 0)));
      s.happiness += (targetHappy - s.happiness) * dt * 0.2;
      var targetStars = 1.0 + (s.happiness / 100) * 4.0;
      s.rating += (targetStars - s.rating) * dt * 0.08;

      // Environment: clouds & rain
      this.builder.clouds.forEach(function (cl) {
        cl.position.x += dt * 0.8;
        if (cl.position.x > 30) cl.position.x = -30;
      });
      if (this.builder.rainPoints) {
        this.builder.rainPoints.visible = s.weather === 'rain';
        if (s.weather === 'rain') this.builder.rainPoints.position.y = (this.builder.rainPoints.position.y - dt * 10 + 16) % 16;
      }

      // Update User-Controlled 3D Main Character (movement, animations, auto-interact)
      this.updatePlayerAndProximity(dt);

      this.autosaveTimer -= dt;
      if (this.autosaveTimer <= 0) { this.autosaveTimer = GAME_CONFIG.AUTOSAVE_SECONDS; this.save.save(); }

      this.uiTimer += dt;
      if (this.uiTimer >= 0.25) { this.uiTimer = 0; this.updateHud(); }
    }

    takeTableOrder(t, viaPlayer) {
      if (!t || !t.occupiedBy || t.state !== 'ordering') return false;
      var c = t.occupiedBy;
      t.state = 'waiting_food';
      c.state = 'waiting_food';
      if (viaPlayer && this.player) {
        this.player.carryingOrders.push({ customer: c, item: c.item });
        this.ui.toast('Took order: ' + c.item.name + ' → Bring to Kitchen!', 'info');
      } else {
        this.kitchenOrders.push({ id: Date.now() + Math.random(), customer: c, item: c.item, prepLeft: c.item.prepTime });
      }
      this.audio.play('sizzle');
      return true;
    }

    serveDishDirectlyToTable(t, ord) {
      if (!t || !t.occupiedBy || !ord) return false;
      t.occupiedBy.state = 'eating';
      t.occupiedBy.timer = 4.0;
      t.plate.visible = true;
      t.state = 'eating';
      this.audio.play('click');
      this.ui.toast('Served ' + ord.item.name + '!', 'good');
      return true;
    }

    serveReadyOrder(ord) {
      if (!ord) return false;
      this.readyOrders = this.readyOrders.filter(function (o) { return o !== ord; });
      if (ord.customer && ord.customer.table) {
        ord.customer.state = 'eating';
        ord.customer.timer = 4.0;
        ord.customer.table.plate.visible = true;
        ord.customer.table.state = 'eating';
        this.audio.play('click');
        return true;
      }
      return false;
    }

    cleanTable(t) {
      t.dirty.visible = false;
      t.state = 'free';
      this.state.cleanliness = Math.min(100, this.state.cleanliness + 4);
      this.audio.play('click');
    }

    manualServeAction() {
      var ord = this.readyOrders[0];
      if (ord) { this.serveReadyOrder(ord); this.ui.toast('Served ' + ord.item.name + '!', 'good'); return; }
      var t = this.builder.tableMeshes.find(function (x) { return x.state === 'ordering'; });
      if (t) { this.takeTableOrder(t); this.ui.toast('Order sent to Kitchen!', 'info'); return; }
      this.ui.toast('No waiting orders right now.', 'info');
    }

    manualCollectAll() {
      var count = 0;
      var self = this;
      this.builder.tableMeshes.forEach(function (t) {
        if (t.state === 'paying' && t.occupiedBy) { self.completeCustomerPayment(t.occupiedBy); count++; }
      });
      if (count === 0) this.ui.toast('No unpaid bills ready.', 'info');
    }

    manualCleanAll() {
      var cleaned = 0;
      var self = this;
      this.builder.tableMeshes.forEach(function (t) { if (t.state === 'dirty') { self.cleanTable(t); cleaned++; } });
      this.state.washroomClean = Math.min(100, this.state.washroomClean + 15);
      this.state.cleanliness = Math.min(100, this.state.cleanliness + 10);
      this.ui.toast(cleaned > 0 ? 'Cleaned ' + cleaned + ' table(s) & washroom!' : 'Washroom & floor refreshed!', 'good');
    }

    activateCelebrity() {
      var s = this.state;
      if (s.level < GAME_CONFIG.CELEBRITY_UNLOCK_LEVEL) {
        this.ui.toast('Unlocks at Level ' + GAME_CONFIG.CELEBRITY_UNLOCK_LEVEL + '!', 'error');
        return;
      }
      if (s.celebRemaining > 0 || s.celebCooldown > 0) {
        this.ui.toast('Campaign active or cooling down!', 'error');
        return;
      }
      if (!this.economy.spend(GAME_CONFIG.CELEBRITY_COST, 'Call Celebrity Campaign')) return;
      s.celebRemaining = GAME_CONFIG.DEV_SHORT_CELEBRITY ? 15 : GAME_CONFIG.CELEBRITY_BUFF_SECONDS;
      s.celebCooldown = GAME_CONFIG.CELEBRITY_COOLDOWN_SECONDS;
      s.celebRuns += 1;
      this.spawnCustomer('celebrity');
      this.spawnCustomer('vip');
      this.audio.play('levelUp');
      this.ui.toast('CELEBRITY ARRIVED! 2x Revenue for 5 minutes!', 'good');
      this.renderDrawer();
    }

    render3D() {
      // Lighting by Time-of-Day
      var h = Math.floor(this.state.clockMinutes / 60) % 24;
      if (h >= 6 && h < 17) {
        this.scene.background.setHex(0x87ceeb);
        this.scene.fog.color.setHex(0x87ceeb);
        this.ambientLight.intensity = 0.78;
        this.dirLight.intensity = 0.9;
      } else if (h >= 17 && h < 20) {
        this.scene.background.setHex(0xfb923c);
        this.scene.fog.color.setHex(0xd97706);
        this.ambientLight.intensity = 0.56;
        this.dirLight.intensity = 0.75;
      } else {
        this.scene.background.setHex(0x0b1021);
        this.scene.fog.color.setHex(0x0b1021);
        this.ambientLight.intensity = 0.34;
        this.dirLight.intensity = 0.45;
      }

      if (this.cameraMode === 'birds_eye') {
        var cx = this.orbitTarget.x + Math.sin(this.orbitAngle) * this.orbitDist;
        var cz = this.orbitTarget.z + Math.cos(this.orbitAngle) * this.orbitDist;
        this.camera.position.set(cx, this.orbitDist * 0.78, cz);
        this.camera.lookAt(this.orbitTarget);
      } else {
        this.camera.position.copy(this.fppPos);
        this.camera.lookAt(
          this.fppPos.x - Math.sin(this.fppYaw) * 5,
          1.55,
          this.fppPos.z - Math.cos(this.fppYaw) * 5
        );
      }

      this.renderer.render(this.scene, this.camera);
    }

    toggleCamera() {
      this.cameraMode = this.cameraMode === 'birds_eye' ? 'fpp' : 'birds_eye';
      this.state.settings.cameraMode = this.cameraMode;
      document.getElementById('rt-btn-cam').textContent = this.cameraMode === 'birds_eye' ? "🎥 Bird's-Eye" : '🚶 First-Person';
      this.audio.play('click');
    }

    updateHud() {
      var s = this.state;
      var lvCfg = GAME_CONFIG.LEVELS[Math.min(29, s.level - 1)];
      document.getElementById('rt-hud-level').textContent = 'Lv ' + s.level + (s.level >= 30 ? '★' : '');
      document.getElementById('rt-hud-xp-fill').style.width = Math.min(100, Math.round((s.xp / lvCfg.xpReq) * 100)) + '%';
      document.getElementById('rt-hud-xp-text').textContent = Math.round(s.xp) + '/' + lvCfg.xpReq + ' XP';
      document.getElementById('rt-hud-cash').textContent = '₹' + Math.round(s.cash).toLocaleString('en-IN');
      document.getElementById('rt-hud-earned').textContent = '₹' + Math.round(s.totalEarned).toLocaleString('en-IN');
      document.getElementById('rt-hud-guests').textContent = this.customers.length + '/' + GAME_CONFIG.MAX_ACTIVE_NPCS;
      document.getElementById('rt-hud-rating').textContent = s.rating.toFixed(1) + ' ★';

      var h24 = Math.floor(s.clockMinutes / 60) % 24, m = Math.floor(s.clockMinutes % 60);
      var icon = (h24 >= 6 && h24 < 17) ? '☀️' : (h24 < 20 ? '🌇' : '🌙');
      document.getElementById('rt-hud-time').textContent = icon + ' Day ' + s.day + ' • ' + (h24 < 10 ? '0' : '') + h24 + ':' + (m < 10 ? '0' : '') + m;
      document.getElementById('rt-hud-weather').textContent = s.weather === 'rain' ? 'Light Rain' : 'Clear Sky';

      var celebEl = document.getElementById('rt-celebrity-badge');
      if (s.celebRemaining > 0) {
        celebEl.classList.remove('hidden');
        var mm = Math.floor(s.celebRemaining / 60), ss = Math.floor(s.celebRemaining % 60);
        document.getElementById('rt-celebrity-timer').textContent = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
      } else {
        celebEl.classList.add('hidden');
      }
      document.getElementById('rt-overdue-badge').classList.toggle('hidden', !s.billOverdue);
    }

    bindInputs() {
      var self = this;
      window.addEventListener('resize', function () {
        self.camera.aspect = window.innerWidth / window.innerHeight;
        self.camera.updateProjectionMatrix();
        self.renderer.setSize(window.innerWidth, window.innerHeight);
      });
      document.addEventListener('visibilitychange', function () { self.paused = document.hidden; });

      // Drag Orbit / Touch Look
      var dragging = false, lastX = 0;
      var cv = document.getElementById('rt-three-canvas');
      cv.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; self.audio.unlock(); });
      window.addEventListener('pointerup', function () { dragging = false; });
      window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var dx = e.clientX - lastX;
        lastX = e.clientX;
        if (self.cameraMode === 'birds_eye') self.orbitAngle -= dx * 0.008;
        else self.fppYaw -= dx * 0.007;
      });
      cv.addEventListener('wheel', function (e) {
        self.orbitDist = Math.max(10, Math.min(36, self.orbitDist + e.deltaY * 0.015));
      }, { passive: true });

      window.addEventListener('keydown', function (e) {
        self.keys[e.key] = true;
        if (e.key === 'v' || e.key === 'V') self.toggleCamera();
        if (e.key === 'e' || e.key === 'E') self.manualServeAction();
      });
      window.addEventListener('keyup', function (e) { self.keys[e.key] = false; });

      document.querySelectorAll('[data-move]').forEach(function (btn) {
        var dir = btn.getAttribute('data-move');
        var map = { fwd: 'w', back: 's', left: 'a', right: 'd' };
        btn.addEventListener('pointerdown', function () { self.keys[map[dir]] = true; });
        btn.addEventListener('pointerup', function () { self.keys[map[dir]] = false; });
        btn.addEventListener('pointercancel', function () { self.keys[map[dir]] = false; });
      });

      document.getElementById('rt-btn-cam').addEventListener('click', function () { self.toggleCamera(); });
      document.getElementById('rt-btn-pause').addEventListener('click', function () { self.paused = !self.paused; this.textContent = self.paused ? '▶' : '⏸'; });
      document.getElementById('rt-btn-sfx').addEventListener('click', function () {
        self.audio.sfxOn = !self.audio.sfxOn;
        self.state.settings.sfxOn = self.audio.sfxOn;
        this.textContent = self.audio.sfxOn ? '🔊' : '🔇';
        self.save.save();
      });
      document.getElementById('rt-btn-music').addEventListener('click', function () {
        self.audio.setMusic(!self.audio.musicOn);
        self.state.settings.musicOn = self.audio.musicOn;
        this.textContent = self.audio.musicOn ? '🎶' : '🎵';
        self.save.save();
      });
      document.getElementById('rt-btn-drawer').addEventListener('click', function () {
        document.getElementById('rt-drawer').classList.toggle('is-collapsed');
      });
      document.getElementById('rt-drawer-close').addEventListener('click', function () {
        document.getElementById('rt-drawer').classList.add('is-collapsed');
      });

      document.getElementById('rt-quick-serve').addEventListener('click', function () { self.manualServeAction(); });
      document.getElementById('rt-quick-collect').addEventListener('click', function () { self.manualCollectAll(); });
      document.getElementById('rt-quick-clean').addEventListener('click', function () { self.manualCleanAll(); });
      document.getElementById('rt-zoom-in').addEventListener('click', function () { self.orbitDist = Math.max(10, self.orbitDist - 3); });
      document.getElementById('rt-zoom-out').addEventListener('click', function () { self.orbitDist = Math.min(36, self.orbitDist + 3); });

      document.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          self.activeTab = this.getAttribute('data-tab');
          document.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          document.getElementById('rt-drawer').classList.remove('is-collapsed');
          self.renderDrawer();
          self.audio.play('click');
        });
      });

      if (window.innerWidth < 820) document.getElementById('rt-drawer').classList.add('is-collapsed');
    }

    renderDrawer() {
      var self = this;
      var s = this.state;
      var titleEl = document.getElementById('rt-drawer-title');
      var el = document.getElementById('rt-drawer-content');
      var names = {
        management: 'Management', build: 'Zone Expansion', shop: 'Furniture & Decor Shop',
        kitchen: 'Kitchen & Menu', staff: 'Staff Hiring & AI', finance: 'Finance & Bills',
        orders: 'Online Orders & Delivery', missions: 'Missions & Rewards', settings: 'Settings & Save'
      };
      titleEl.textContent = names[this.activeTab] || 'Management';
      el.innerHTML = '';

      if (this.activeTab === 'management') {
        el.innerHTML =
          '<div class="rt-card rt-card-accent">' +
            '<div class="rt-card-row"><span class="rt-card-title">Happiness & Hygiene</span><span class="rt-badge rt-badge-green">' + Math.round(s.happiness) + '%</span></div>' +
            '<div class="rt-bar-track"><div class="rt-bar-fill" style="width:' + Math.round(s.happiness) + '%"></div></div>' +
            '<div class="rt-grid-2">' +
              '<div class="rt-stat-box"><small>Floor Clean</small><strong>' + Math.round(s.cleanliness) + '%</strong></div>' +
              '<div class="rt-stat-box"><small>Washroom</small><strong>' + Math.round(s.washroomClean) + '%</strong></div>' +
              '<div class="rt-stat-box"><small>Served</small><strong>' + s.served + '</strong></div>' +
              '<div class="rt-stat-box"><small>Orders Ready</small><strong>' + this.readyOrders.length + '</strong></div>' +
            '</div>' +
          '</div>' +
          '<div class="rt-card">' +
            '<div class="rt-card-row"><span class="rt-card-title">CALL CELEBRITY (2x VIP)</span><span class="rt-badge rt-badge-amber">Lv ' + GAME_CONFIG.CELEBRITY_UNLOCK_LEVEL + '</span></div>' +
            '<p class="rt-card-sub">Costs ₹' + GAME_CONFIG.CELEBRITY_COST.toLocaleString('en-IN') + '. Activates 2x revenue for 300s, boosts traffic & spawns Celebrity NPCs.</p>' +
            '<button id="rt-btn-celeb" class="rt-btn rt-btn-primary"' + (s.level < GAME_CONFIG.CELEBRITY_UNLOCK_LEVEL || s.celebRemaining > 0 || s.celebCooldown > 0 ? ' disabled' : '') + '>' +
              (s.celebRemaining > 0 ? 'Active (' + Math.ceil(s.celebRemaining) + 's)' : (s.celebCooldown > 0 ? 'Cooldown (' + Math.ceil(s.celebCooldown) + 's)' : 'Activate 2x Campaign')) +
            '</button>' +
          '</div>';
        document.getElementById('rt-btn-celeb').addEventListener('click', function () { self.activateCelebrity(); });
      } else if (this.activeTab === 'build') {
        GAME_CONFIG.ZONES.forEach(function (z) {
          var owned = !!s.zones[z.id];
          var card = document.createElement('div');
          card.className = 'rt-card';
          card.innerHTML =
            '<div class="rt-card-row"><span class="rt-card-title">' + z.name + '</span>' +
            '<span class="rt-badge ' + (owned ? 'rt-badge-green' : 'rt-badge-amber') + '">' + (owned ? 'OPEN' : 'Lv ' + z.unlockLevel) + '</span></div>' +
            '<p class="rt-card-sub">' + z.desc + '</p>' +
            (owned ? '' : '<button class="rt-btn rt-btn-primary"' + (s.level < z.unlockLevel ? ' disabled' : '') + '>Unlock ₹' + z.cost.toLocaleString('en-IN') + '</button>');
          if (!owned) {
            card.querySelector('button').addEventListener('click', function () {
              if (s.level < z.unlockLevel) return;
              if (self.economy.spend(z.cost, 'Zone: ' + z.name)) {
                s.zones[z.id] = true;
                self.builder.syncZonesAndTables(s);
                self.gainXp(60);
                self.audio.play('purchase');
                self.ui.toast(z.name + ' Built in 3D!', 'good');
                self.renderDrawer();
              }
            });
          }
          el.appendChild(card);
        });
      } else if (this.activeTab === 'shop') {
        GAME_CONFIG.SHOP.forEach(function (item) {
          var owned = !!s.shopOwned[item.id];
          var card = document.createElement('div');
          card.className = 'rt-card';
          card.innerHTML =
            '<div class="rt-card-row"><span class="rt-card-title">' + item.name + '</span><span class="rt-badge rt-badge-cyan">' + item.cat + '</span></div>' +
            '<p class="rt-card-sub">' + item.desc + ' (+' + item.comfort + ' Comfort, +' + item.ambience + ' Ambience)</p>' +
            (owned ? '<span class="rt-badge rt-badge-green">Placed in 3D</span>' : '<button class="rt-btn rt-btn-primary">Buy ₹' + item.cost + '</button>');
          if (!owned) {
            card.querySelector('button').addEventListener('click', function () {
              if (self.economy.spend(item.cost, 'Shop: ' + item.name)) {
                s.shopOwned[item.id] = true;
                self.builder.syncZonesAndTables(s);
                self.state.happiness = Math.min(100, self.state.happiness + item.comfort * 0.4);
                self.gainXp(25);
                self.audio.play('purchase');
                self.ui.toast(item.name + ' placed!', 'good');
                self.renderDrawer();
              }
            });
          }
          el.appendChild(card);
        });
      } else if (this.activeTab === 'kitchen') {
        GAME_CONFIG.EQUIPMENT.forEach(function (eq) {
          var lv = s.equipment[eq.id] || 1;
          var cost = Math.round(eq.baseCost * Math.pow(1.45, lv - 1));
          var card = document.createElement('div');
          card.className = 'rt-card';
          card.innerHTML =
            '<div class="rt-card-row"><span class="rt-card-title">' + eq.name + '</span><span class="rt-badge rt-badge-amber">Lv ' + lv + '/' + eq.maxLevel + '</span></div>' +
            '<button class="rt-btn rt-btn-primary"' + (lv >= eq.maxLevel ? ' disabled' : '') + '>' + (lv >= eq.maxLevel ? 'MAX' : 'Upgrade ₹' + cost) + '</button>';
          if (lv < eq.maxLevel) {
            card.querySelector('button').addEventListener('click', function () {
              if (self.economy.spend(cost, 'Upgrade: ' + eq.name)) {
                s.equipment[eq.id] = lv + 1;
                self.gainXp(20);
                self.audio.play('purchase');
                self.renderDrawer();
              }
            });
          }
          el.appendChild(card);
        });
        var menuHdr = document.createElement('div'); menuHdr.className = 'rt-section-title'; menuHdr.textContent = 'Menu Items'; el.appendChild(menuHdr);
        GAME_CONFIG.MENU.forEach(function (m) {
          var mc = document.createElement('div'); mc.className = 'rt-card';
          mc.innerHTML = '<div class="rt-card-row"><span class="rt-card-title">' + m.name + '</span><span class="rt-green">₹' + m.price + '</span></div>' +
            '<span class="rt-card-sub">Cost ₹' + m.ingredientCost + ' • Margin ₹' + (m.price - m.ingredientCost) + ' • Prep ' + m.prepTime + 's</span>';
          el.appendChild(mc);
        });
      } else if (this.activeTab === 'staff') {
        GAME_CONFIG.STAFF_ROLES.forEach(function (r) {
          var count = s.staff.filter(function (x) { return x.role === r.role; }).length;
          var locked = r.reqZone && !s.zones[r.reqZone];
          var card = document.createElement('div'); card.className = 'rt-card';
          card.innerHTML =
            '<div class="rt-card-row"><span class="rt-card-title">' + r.name + '</span><span class="rt-badge rt-badge-cyan">' + count + '/' + r.cap + '</span></div>' +
            '<p class="rt-card-sub">' + r.desc + ' • Salary ₹' + r.salary + '/cycle</p>' +
            '<div class="rt-card-row">' +
              '<button class="rt-btn rt-btn-primary"' + (locked || count >= r.cap ? ' disabled' : '') + '>' + (locked ? 'Need Zone' : 'Hire ₹' + r.hireCost) + '</button>' +
              (count > 0 ? '<button class="rt-btn rt-btn-danger" data-fire="1">Fire 1</button>' : '') +
            '</div>';
          card.querySelector('button').addEventListener('click', function () {
            if (locked || count >= r.cap) return;
            if (self.economy.spend(r.hireCost, 'Hire: ' + r.name)) {
              var stObj = { id: Date.now(), role: r.role, name: r.name + ' #' + (count + 1), salary: r.salary, level: 1 };
              s.staff.push(stObj);
              self.spawnStaffActor(stObj);
              self.gainXp(30);
              self.audio.play('purchase');
              self.renderDrawer();
            }
          });
          var fireBtn = card.querySelector('[data-fire]');
          if (fireBtn) fireBtn.addEventListener('click', function () {
            var idx = s.staff.findIndex(function (x) { return x.role === r.role; });
            if (idx !== -1) {
              var removed = s.staff.splice(idx, 1)[0];
              var actIdx = self.staffActors.findIndex(function (a) { return a.data.id === removed.id; });
              if (actIdx !== -1) { self.scene.remove(self.staffActors[actIdx].mesh); self.staffActors.splice(actIdx, 1); }
              self.save.save();
              self.renderDrawer();
            }
          });
          el.appendChild(card);
        });
      } else if (this.activeTab === 'finance') {
        var net = s.totalEarned - s.totalExpenses;
        el.innerHTML =
          '<div class="rt-grid-2">' +
            '<div class="rt-stat-box"><small>Total Earned</small><strong class="rt-amber">₹' + Math.round(s.totalEarned).toLocaleString('en-IN') + '</strong></div>' +
            '<div class="rt-stat-box"><small>Cash Register</small><strong class="rt-green">₹' + Math.round(s.cash).toLocaleString('en-IN') + '</strong></div>' +
            '<div class="rt-stat-box"><small>Total Expenses</small><strong class="rt-red">₹' + Math.round(s.totalExpenses).toLocaleString('en-IN') + '</strong></div>' +
            '<div class="rt-stat-box"><small>Net Profit</small><strong>₹' + Math.round(net).toLocaleString('en-IN') + '</strong></div>' +
            '<div class="rt-stat-box"><small>Next Bill</small><strong>' + Math.ceil(s.billTimer) + 's</strong></div>' +
            '<div class="rt-stat-box"><small>Debt</small><strong class="rt-red">₹' + Math.round(s.debt) + '</strong></div>' +
          '</div>' +
          (s.debt > 0 ? '<button id="rt-pay-debt" class="rt-btn rt-btn-green">Pay Debt Now</button>' : '') +
          '<div class="rt-section-title">Transaction Ledger</div>' +
          '<div class="rt-ledger-list">' + s.ledger.slice(0, 14).map(function (l) {
            return '<div class="rt-ledger-row"><span>' + l.label + '</span><strong class="' + (l.amount >= 0 ? 'rt-green' : 'rt-red') + '">' + (l.amount >= 0 ? '+' : '') + '₹' + l.amount + '</strong></div>';
          }).join('') + '</div>';
        var payBtn = document.getElementById('rt-pay-debt');
        if (payBtn) payBtn.addEventListener('click', function () { self.economy.payDebt(); self.renderDrawer(); });
      } else if (this.activeTab === 'orders') {
        el.innerHTML = s.zones.online_counter
          ? '<div class="rt-card"><div class="rt-card-row"><span class="rt-card-title">Completed Deliveries</span><span class="rt-green">' + s.onlineCompleted + '</span></div></div>' +
            (this.onlineOrders.length === 0 ? '<p class="rt-card-sub">Waiting for incoming delivery orders...</p>' : this.onlineOrders.map(function (o) {
              return '<div class="rt-card"><div class="rt-card-row"><span class="rt-card-title">' + o.item.name + '</span><span class="rt-badge rt-badge-amber">' + o.status + '</span></div></div>';
            }).join(''))
          : '<div class="rt-card"><p class="rt-card-sub">Unlock the <strong>Online Order Counter</strong> in the Build tab (Level 8) to receive delivery riders!</p></div>';
      } else if (this.activeTab === 'missions') {
        GAME_CONFIG.MISSIONS.forEach(function (m) {
          var val = m.metric === 'served' ? s.served
            : m.metric === 'onlineCompleted' ? s.onlineCompleted
            : m.metric === 'totalEarned' ? s.totalEarned
            : m.metric === 'happiness' ? s.happiness
            : m.metric === 'staffCount' ? s.staff.length
            : m.metric === 'celebRuns' ? s.celebRuns
            : Object.values(s.equipment).reduce(function (a, b) { return a + (b - 1); }, 0);
          var done = val >= m.target;
          var claimed = !!s.claimedMissions[m.id];
          var card = document.createElement('div'); card.className = 'rt-card';
          card.innerHTML =
            '<div class="rt-card-row"><span class="rt-card-title">' + m.title + '</span><span class="rt-badge ' + (claimed ? 'rt-badge-green' : 'rt-badge-amber') + '">' + (claimed ? 'CLAIMED' : Math.min(Math.round(val), m.target) + '/' + m.target) + '</span></div>' +
            '<span class="rt-card-sub">Reward: ₹' + m.rewardCash + ' + ' + m.rewardXp + ' XP</span>' +
            (!claimed && done ? '<button class="rt-btn rt-btn-green">Claim Reward</button>' : '');
          if (!claimed && done) {
            card.querySelector('button').addEventListener('click', function () {
              s.claimedMissions[m.id] = true;
              self.economy.addRevenue(m.rewardCash, 'Mission: ' + m.title, false);
              self.gainXp(m.rewardXp);
              self.audio.play('levelUp');
              self.renderDrawer();
            });
          }
          el.appendChild(card);
        });
      } else if (this.activeTab === 'settings') {
        el.innerHTML =
          '<div class="rt-card">' +
            '<div class="rt-card-row"><span class="rt-card-title">Graphics Quality</span><select id="rt-set-gfx" class="rt-select"><option value="low">Low (4GB RAM)</option><option value="medium">Medium</option></select></div>' +
            '<label class="rt-card-sub">SFX Volume<input id="rt-set-sfx" type="range" min="0" max="1" step="0.05" value="' + self.audio.sfxVol + '" class="rt-slider"></label>' +
            '<label class="rt-card-sub">Music Volume<input id="rt-set-mus" type="range" min="0" max="1" step="0.05" value="' + self.audio.musicVol + '" class="rt-slider"></label>' +
            '<button id="rt-btn-weather" class="rt-btn">Toggle Rain / Clear</button>' +
          '</div>' +
          '<div class="rt-card">' +
            '<span class="rt-card-title">Save Backup (Base64)</span>' +
            '<textarea id="rt-save-box" class="rt-textarea" placeholder="Exported save code appears here..."></textarea>' +
            '<div class="rt-card-row">' +
              '<button id="rt-btn-save-now" class="rt-btn rt-btn-primary">Save</button>' +
              '<button id="rt-btn-export" class="rt-btn">Export</button>' +
              '<button id="rt-btn-import" class="rt-btn rt-btn-green">Import</button>' +
              '<button id="rt-btn-reset" class="rt-btn rt-btn-danger">Reset</button>' +
            '</div>' +
          '</div>';
        document.getElementById('rt-set-gfx').value = s.settings.graphics;
        document.getElementById('rt-set-gfx').addEventListener('change', function () {
          s.settings.graphics = this.value;
          self.renderer.setPixelRatio(this.value === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
          self.save.save();
        });
        document.getElementById('rt-set-sfx').addEventListener('input', function () { self.audio.sfxVol = Number(this.value); s.settings.sfxVol = self.audio.sfxVol; });
        document.getElementById('rt-set-mus').addEventListener('input', function () { self.audio.musicVol = Number(this.value); s.settings.musicVol = self.audio.musicVol; });
        document.getElementById('rt-btn-weather').addEventListener('click', function () { s.weather = s.weather === 'rain' ? 'clear' : 'rain'; self.updateHud(); });
        document.getElementById('rt-btn-save-now').addEventListener('click', function () { self.save.save(); self.ui.toast('Game Saved!', 'good'); });
        document.getElementById('rt-btn-export').addEventListener('click', function () {
          var code = self.save.exportBase64();
          document.getElementById('rt-save-box').value = code;
          if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
          self.ui.toast('Backup Exported!', 'good');
        });
        document.getElementById('rt-btn-import').addEventListener('click', function () {
          var val = document.getElementById('rt-save-box').value;
          self.ui.confirm('Overwrite Progress?', 'Import this backup save over your current restaurant?', function () {
            try { if (self.save.importBase64(val)) { self.ui.toast('Backup Restored!', 'good'); self.renderDrawer(); } }
            catch (e) { self.ui.toast('Invalid backup code', 'error'); }
          });
        });
        document.getElementById('rt-btn-reset').addEventListener('click', function () {
          self.ui.confirm('Reset Restaurant?', 'Erase all progress and restart at Level 1?', function () {
            localStorage.removeItem(SAVE_KEY);
            location.reload();
          });
        });
      }
    }
  }

  // Minimal UI Helper (Toasts + Confirm Modal)
  GameManager.prototype.ui = {
    toast: function (msg, kind) {
      var stack = document.getElementById('rt-toast-stack');
      if (!stack) return;
      var t = document.createElement('div');
      t.className = 'rt-toast' + (kind === 'error' ? ' rt-toast-error' : (kind === 'good' ? ' rt-toast-good' : ''));
      t.textContent = msg;
      stack.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2600);
    },
    confirm: function (title, msg, onOk) {
      var m = document.getElementById('rt-confirm-modal');
      document.getElementById('rt-confirm-title').textContent = title;
      document.getElementById('rt-confirm-msg').textContent = msg;
      m.classList.remove('hidden');
      var ok = document.getElementById('rt-confirm-ok');
      var cancel = document.getElementById('rt-confirm-cancel');
      ok.onclick = function () { m.classList.add('hidden'); onOk(); };
      cancel.onclick = function () { m.classList.add('hidden'); };
    }
  };

  var app = new GameManager();
  window.RestaurantTycoon3D = {
    getState: function () {
      return {
        cash: app.state.cash,
        totalEarned: app.state.totalEarned,
        debt: app.state.debt,
        level: app.state.level,
        zones: Object.assign({}, app.state.zones),
        cameraMode: app.cameraMode,
        customers: app.customers.length,
        tables: app.builder.tableMeshes.length,
        celebRemaining: app.state.celebRemaining,
        player: {
          x: Number(app.player.x.toFixed(2)),
          z: Number(app.player.z.toFixed(2)),
          carryingOrders: app.player.carryingOrders.length,
          carryingDishes: app.player.carryingDishes.length,
          visible: app.player.mesh ? app.player.mesh.visible : false
        }
      };
    },
    forceTick: function (dt) { app.update(dt); app.render3D(); }
  };
})();
