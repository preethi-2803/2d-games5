(() => {
  'use strict';

  /* =========================================================================
   * BEAT BREAKER (G0370) — Core Rhythm Arcade Engine
   * ========================================================================= */

  const STORAGE_KEY = 'beatBreaker_G0370_save_v1';

  const GAME_STATES = {
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    TUTORIAL: 'TUTORIAL',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETED: 'LEVEL_COMPLETED',
    GAME_OVER: 'GAME_OVER',
    FINAL_VICTORY: 'FINAL_VICTORY'
  };

  // Logical arena dimensions (scaled responsively inside the canvas)
  const ARENA = {
    CORE_RADIUS: 26,
    TARGET_RADIUS: 92,
    SPAWN_RADIUS: 328,
    BORDER_RADIUS: 344
  };

  const LEVELS = [
    {
      id: 1,
      name: 'BEAT BEGINNER',
      theme: 'Neon Training Arena',
      difficulty: 'Easy',
      bpm: 100,
      duration: 80,
      targetKills: 10,
      minAccuracy: 60,
      minCombo: 0,
      surviveTimer: false,
      isBoss: false,
      perfectWindow: 0.09,
      goodWindow: 0.185,
      palette: {
        bgInner: '#091533',
        bgOuter: '#030612',
        grid: 'rgba(34, 243, 255, 0.08)',
        ring: '#22f3ff',
        accent: '#38bdf8',
        secondary: '#6366f1'
      },
      scale: [130.81, 155.56, 174.61, 196.0, 233.08, 261.63]
    },
    {
      id: 2,
      name: 'DOUBLE RHYTHM',
      theme: 'Dual Pulse Arena',
      difficulty: 'Easy–Medium',
      bpm: 112,
      duration: 80,
      targetKills: 15,
      minAccuracy: 65,
      minCombo: 0,
      surviveTimer: false,
      isBoss: false,
      perfectWindow: 0.078,
      goodWindow: 0.16,
      palette: {
        bgInner: '#141038',
        bgOuter: '#040512',
        grid: 'rgba(168, 85, 247, 0.09)',
        ring: '#a855f7',
        accent: '#22f3ff',
        secondary: '#e879f9'
      },
      scale: [146.83, 174.61, 196.0, 220.0, 261.63, 293.66]
    },
    {
      id: 3,
      name: 'CHAOS BEATS',
      theme: 'Cyber Chaos Arena',
      difficulty: 'Medium',
      bpm: 122,
      duration: 85,
      targetKills: 20,
      minAccuracy: 70,
      minCombo: 8,
      surviveTimer: false,
      isBoss: false,
      perfectWindow: 0.07,
      goodWindow: 0.145,
      palette: {
        bgInner: '#210c2e',
        bgOuter: '#050410',
        grid: 'rgba(255, 46, 147, 0.08)',
        ring: '#ff2e93',
        accent: '#3b82f6',
        secondary: '#22f3ff'
      },
      scale: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63]
    },
    {
      id: 4,
      name: 'RHYTHM OVERLOAD',
      theme: 'Electric Storm Arena',
      difficulty: 'Hard',
      bpm: 128,
      duration: 58,
      targetKills: 25,
      minAccuracy: 75,
      minCombo: 12,
      surviveTimer: true,
      isBoss: false,
      perfectWindow: 0.062,
      goodWindow: 0.13,
      palette: {
        bgInner: '#0d1a38',
        bgOuter: '#02040b',
        grid: 'rgba(59, 130, 246, 0.1)',
        ring: '#38bdf8',
        accent: '#ff2e93',
        secondary: '#facc15'
      },
      scale: [138.59, 164.81, 185.0, 207.65, 246.94, 277.18]
    },
    {
      id: 5,
      name: 'THE FINAL BEAT',
      theme: 'Ultimate Neon Boss Arena',
      difficulty: 'Very Hard',
      bpm: 118,
      duration: 135,
      targetKills: 20,
      minAccuracy: 0,
      minCombo: 0,
      surviveTimer: false,
      isBoss: true,
      bossMaxHp: 20,
      perfectWindow: 0.066,
      goodWindow: 0.138,
      palette: {
        bgInner: '#26081a',
        bgOuter: '#04020a',
        grid: 'rgba(251, 191, 36, 0.08)',
        ring: '#fbbf24',
        accent: '#ff2e93',
        secondary: '#22f3ff'
      },
      scale: [110.0, 130.81, 146.83, 164.81, 196.0, 220.0]
    }
  ];

  const ENEMY_STYLES = {
    triangle: { sides: 3, color: '#22f3ff', glow: 'rgba(34, 243, 255, 0.8)', size: 15 },
    diamond: { sides: 4, color: '#ff2e93', glow: 'rgba(255, 46, 147, 0.85)', size: 15 },
    hexagon: { sides: 6, color: '#a855f7', glow: 'rgba(168, 85, 247, 0.85)', size: 16 },
    pentagon: { sides: 5, color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.85)', size: 16 },
    bossOrb: { sides: 8, color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.9)', size: 15 },
    fake: { sides: 4, color: '#ff5c8a', glow: 'rgba(255, 92, 138, 0.6)', size: 14 }
  };

  /* =========================================================================
   * WEB AUDIO PROCEDURAL RHYTHM & SFX ENGINE
   * ========================================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = true;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
          this.noiseBuffer = this._createNoiseBuffer(this.ctx);
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
          comp.knee.setValueAtTime(18, this.ctx.currentTime);
          comp.ratio.setValueAtTime(6, this.ctx.currentTime);
          comp.attack.setValueAtTime(0.005, this.ctx.currentTime);
          comp.release.setValueAtTime(0.14, this.ctx.currentTime);
          comp.connect(this.ctx.destination);
          this.master = comp;
        } catch {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
      if (this.enabled) {
        this.ensureContext();
      }
    }

    _createNoiseBuffer(ctx) {
      const len = Math.floor(ctx.sampleRate * 0.25);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _osc(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !this.master) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.01, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _noise(duration, filterFreq, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer || !this.master) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(1.5, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playBeatTick(beatIndex, levelCfg, disrupted = false, bossPhase = 1) {
      if (!this.enabled) return;
      const barPos = beatIndex % 4;
      const scale = levelCfg.scale;

      // Kick drum — extra punch on downbeat (beat 1 of bar)
      const kickPeak = barPos === 0 ? 0.28 : 0.21;
      this._osc('sine', disrupted ? 175 : 150, 40, 0.15, kickPeak);

      // Synchronized beat pulse metronome click (bright on downbeat)
      this._osc('triangle', barPos === 0 ? 1046 : 660, 320, 0.045, barPos === 0 ? 0.075 : 0.045);

      // Snare / clap on beats 2 & 4
      if (barPos === 1 || barPos === 3) {
        this._noise(0.1, levelCfg.id === 5 ? 1850 : 2300, 0.095);
        this._osc('triangle', 220, 110, 0.06, 0.06);
      }

      // Level-specific procedural bass & synth groove
      const bassNote = scale[beatIndex % scale.length] * (disrupted ? 1.06 : 0.5);
      if (levelCfg.id === 1) {
        // Warm synthwave bass & soft chord shimmer on bar start
        this._osc('triangle', bassNote, bassNote * 0.98, 0.24, 0.09);
        if (barPos === 0) {
          this._osc('sine', scale[0] * 2, scale[0] * 2, 0.45, 0.045);
          this._osc('sine', scale[2] * 2, scale[2] * 2, 0.45, 0.035);
        }
      } else if (levelCfg.id === 2) {
        // Dual-pulse driving saw bass + syncopated octave stab
        this._osc('sawtooth', bassNote, bassNote * 0.96, 0.2, 0.075);
        const stab = scale[(beatIndex * 2) % scale.length] * 2;
        this._osc('triangle', stab, stab, 0.11, 0.045, 0.04);
      } else if (levelCfg.id === 3) {
        // Cyber-electro bass + bright square lead motif
        this._osc('sawtooth', bassNote, bassNote * 0.94, 0.18, 0.08);
        const lead = scale[(beatIndex + (barPos === 3 ? 2 : 0)) % scale.length] * 2;
        this._osc('square', lead, lead * 1.01, 0.1, 0.032, 0.01);
      } else if (levelCfg.id === 4) {
        // Electric storm acid bass + energetic high arp
        this._osc('sawtooth', bassNote, bassNote * 0.9, 0.16, 0.085);
        const arp = scale[(beatIndex * 3) % scale.length] * 2;
        this._osc('sawtooth', arp, arp * 1.03, 0.09, 0.036, 0.02);
      } else if (levelCfg.id === 5) {
        // Boss Battle Audio: heavy industrial sub + aggressive synth pulse scaling with phase
        this._osc('sawtooth', bassNote * 0.75, bassNote * 0.7, 0.22, 0.095);
        this._osc('square', bassNote * 1.5, bassNote * 1.48, 0.12, 0.04 + bossPhase * 0.01);
        if (barPos === 0 || (bossPhase >= 2 && barPos === 2)) {
          const bossLead = scale[(beatIndex * 2 + bossPhase) % scale.length] * 2;
          this._osc('sawtooth', bossLead, bossLead * 0.98, 0.18, 0.05);
        }
      }
    }

    playHalfBeat(stepIndex, levelCfg, bossPhase = 1) {
      if (!this.enabled) return;
      // Crisp hi-hat on 8th-note offbeats
      this._noise(0.042, levelCfg.id === 5 ? 7200 : 6200, 0.038);
      if (levelCfg.id >= 2) {
        const scale = levelCfg.scale;
        const note = scale[(stepIndex + levelCfg.id) % scale.length] * 2;
        if (levelCfg.id >= 4 || stepIndex % 2 === 1) {
          this._osc(levelCfg.id === 5 ? 'square' : 'triangle', note, note * 0.99, 0.08, 0.025 + (bossPhase - 1) * 0.006);
        }
      }
    }

    playPerfect(combo = 0) {
      // Crystal harmonic major-fifth chime + snappy sub transient with combo pitch lift
      const lift = 1 + Math.min(0.12, Math.floor(combo / 4) * 0.015);
      this._osc('sine', 784 * lift, 1568 * lift, 0.16, 0.16);
      this._osc('triangle', 1174.66 * lift, 2349.32 * lift, 0.19, 0.11, 0.018);
      this._osc('sine', 220, 90, 0.07, 0.1);
    }

    playGood(combo = 0) {
      // Clean bright synth pluck with subtle combo lift
      const lift = 1 + Math.min(0.08, Math.floor(combo / 5) * 0.012);
      this._osc('triangle', 523.25 * lift, 783.99 * lift, 0.13, 0.13);
      this._osc('sine', 392 * lift, 523.25 * lift, 0.1, 0.07, 0.015);
    }

    playMiss() {
      // Unmistakable dissonant low buzz
      this._osc('sawtooth', 155, 84, 0.2, 0.15);
      this._osc('square', 116, 68, 0.18, 0.09, 0.02);
    }

    playComboMilestone() {
      const notes = [587.33, 880, 1174.66];
      notes.forEach((n, i) => {
        this._osc('triangle', n, n * 1.02, 0.18, 0.09, i * 0.045);
      });
    }

    playDestroy() {
      this._noise(0.14, 1600, 0.11);
      this._osc('sine', 360, 88, 0.14, 0.09);
    }

    playDamage() {
      this._osc('sawtooth', 190, 44, 0.36, 0.24);
      this._noise(0.24, 620, 0.16);
    }

    playBossAttack() {
      this._osc('sawtooth', 240, 560, 0.18, 0.095);
      this._osc('square', 120, 280, 0.15, 0.05, 0.02);
    }

    playBossHit() {
      this._osc('triangle', 240, 960, 0.22, 0.15);
      this._noise(0.16, 2800, 0.11);
    }

    playDisruption() {
      this._osc('sawtooth', 440, 150, 0.32, 0.13);
      this._osc('sine', 660, 220, 0.3, 0.08, 0.04);
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._osc('triangle', n, n * 1.01, 0.24, 0.15, i * 0.09);
      });
    }

    playGameOver() {
      const notes = [392.0, 349.23, 293.66, 220.0];
      notes.forEach((n, i) => {
        this._osc('sawtooth', n, n * 0.94, 0.26, 0.12, i * 0.12);
      });
    }

    playVictory() {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((n, i) => {
        this._osc('triangle', n, n, 0.32, 0.15, i * 0.095);
        this._osc('sine', n * 0.5, n * 0.5, 0.34, 0.11, i * 0.095);
      });
    }
  }

  /* =========================================================================
   * SAVE / PROGRESSION STORAGE
   * ========================================================================= */
  function loadProgress() {
    const fallback = {
      unlockedLevel: 1,
      bestScores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      bestAccuracy: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      soundEnabled: true,
      timingOffsetMs: 0
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.min(5, Math.max(1, Number(parsed.unlockedLevel) || 1)),
        bestScores: { ...fallback.bestScores, ...(parsed.bestScores || {}) },
        bestAccuracy: { ...fallback.bestAccuracy, ...(parsed.bestAccuracy || {}) },
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true,
        timingOffsetMs: Math.max(-150, Math.min(150, Number(parsed.timingOffsetMs) || 0))
      };
    } catch {
      return fallback;
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  /* =========================================================================
   * DOM REFERENCES
   * ========================================================================= */
  const dom = {
    canvas: document.getElementById('gameCanvas'),
    arenaBanner: document.getElementById('arenaBanner'),

    hudLevelLabel: document.getElementById('hudLevelLabel'),
    hudScore: document.getElementById('hudScore'),
    hudTimer: document.getElementById('hudTimer'),
    hudBestScore: document.getElementById('hudBestScore'),
    hudLives: document.getElementById('hudLives'),
    hudCombo: document.getElementById('hudCombo'),
    hudMultiplier: document.getElementById('hudMultiplier'),
    hudAccuracy: document.getElementById('hudAccuracy'),
    hudBpm: document.getElementById('hudBpm'),
    bpmPulseDot: document.getElementById('bpmPulseDot'),
    hudObjectives: document.getElementById('hudObjectives'),

    btnPause: document.getElementById('btnPause'),
    btnRestartHud: document.getElementById('btnRestartHud'),
    btnLevelSelectHud: document.getElementById('btnLevelSelectHud'),
    btnSound: document.getElementById('btnSound'),

    screens: {
      MAIN_MENU: document.getElementById('screenMainMenu'),
      LEVEL_SELECT: document.getElementById('screenLevelSelect'),
      TUTORIAL: document.getElementById('screenTutorial'),
      PAUSED: document.getElementById('screenPaused'),
      LEVEL_COMPLETED: document.getElementById('screenLevelComplete'),
      GAME_OVER: document.getElementById('screenGameOver'),
      FINAL_VICTORY: document.getElementById('screenVictory')
    },

    menuUnlockedVal: document.getElementById('menuUnlockedVal'),
    menuBestVal: document.getElementById('menuBestVal'),
    levelCardsGrid: document.getElementById('levelCardsGrid'),
    pauseLevelInfo: document.getElementById('pauseLevelInfo'),

    completeTitle: document.getElementById('completeTitle'),
    completeSubtitle: document.getElementById('completeSubtitle'),
    resScore: document.getElementById('resScore'),
    resAccuracy: document.getElementById('resAccuracy'),
    resMaxCombo: document.getElementById('resMaxCombo'),
    resLives: document.getElementById('resLives'),
    btnNextLevel: document.getElementById('btnNextLevel'),

    gameOverReason: document.getElementById('gameOverReason'),
    goScore: document.getElementById('goScore'),
    goAccuracy: document.getElementById('goAccuracy'),
    goMaxCombo: document.getElementById('goMaxCombo'),
    goDestroyed: document.getElementById('goDestroyed'),

    vicScore: document.getElementById('vicScore'),
    vicAccuracy: document.getElementById('vicAccuracy'),
    vicMaxCombo: document.getElementById('vicMaxCombo'),
    vicLives: document.getElementById('vicLives'),

    btnStartGame: document.getElementById('btnStartGame'),
    btnOpenLevelSelect: document.getElementById('btnOpenLevelSelect'),
    btnOpenTutorial: document.getElementById('btnOpenTutorial'),
    btnBackToMenuFromSelect: document.getElementById('btnBackToMenuFromSelect'),
    btnTutorialStart: document.getElementById('btnTutorialStart'),
    btnTutorialBack: document.getElementById('btnTutorialBack'),
    btnResume: document.getElementById('btnResume'),
    btnRestartPause: document.getElementById('btnRestartPause'),
    btnLevelSelectPause: document.getElementById('btnLevelSelectPause'),
    btnMenuPause: document.getElementById('btnMenuPause'),
    btnRetryComplete: document.getElementById('btnRetryComplete'),
    btnLevelSelectComplete: document.getElementById('btnLevelSelectComplete'),
    btnRetryGameOver: document.getElementById('btnRetryGameOver'),
    btnLevelSelectGameOver: document.getElementById('btnLevelSelectGameOver'),
    btnMenuGameOver: document.getElementById('btnMenuGameOver'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    btnLevelSelectVictory: document.getElementById('btnLevelSelectVictory'),
    btnMenuVictory: document.getElementById('btnMenuVictory')
  };

  /* =========================================================================
   * MAIN GAME CONTROLLER
   * ========================================================================= */
  class BeatBreakerGame {
    constructor() {
      this.ctx = dom.canvas.getContext('2d');
      this.sound = new SoundEngine();
      this.progress = loadProgress();
      this.timingOffsetMs = Number(this.progress.timingOffsetMs) || 0;
      this.prefersReducedMotion = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.sound.setEnabled(this.progress.soundEnabled);

      this.state = GAME_STATES.MAIN_MENU;
      this.currentLevelIndex = 0; // 0..4
      this.levelCfg = LEVELS[0];

      // Viewport / scaling
      this.viewW = 960;
      this.viewH = 640;
      this.dpr = 1;
      this.scale = 1;

      // Timing & rhythm
      this.lastFrameTime = 0;
      this.levelTime = 0;
      this.timeRemaining = 0;
      this.currentBpm = 100;
      this.beatPhase = 0; // 0..1 continuous beat progress
      this.halfStepCount = 0;
      this.beatCount = 0;
      this.beatPulse = 0; // visual decay 1..0
      this.sweeperAngle = -Math.PI / 2;
      this.nextSpawnBeat = 2;
      this.waveStep = 0;

      // Input state
      this.spaceHeld = false;
      this.lastAttackTimestamp = -1;

      // Player & score stats
      this.score = 0;
      this.displayedScore = 0;
      this.scoreBumpTimer = 0;
      this.lives = 3;
      this.shieldActive = false;
      this.maxCombo = 0;
      this.destroyedCount = 0;
      this.perfectCount = 0;
      this.goodCount = 0;
      this.missCount = 0;

      // Entities & VFX
      this.enemies = [];
      this.particles = [];
      this.shards = [];
      this.hitFlares = [];
      this.beams = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.hazardPulses = [];
      this.lasers = [];
      this.rotators = [];
      this.judgmentToast = null;
      this.timingMeter = null;
      this.comboMilestoneTimer = 0;
      this.missGlitchTimer = 0;
      this.transitionAlpha = 0;

      // Special level states
      this.disruptionTimer = 0;
      this.nextDisruptionAt = 12;
      this.blackoutTimer = 0;
      this.nextBlackoutAt = 16;
      this.bpmPhaseIndex = 0;
      this.screenShake = 0;
      this.damageFlash = 0;
      this.attackRingFlash = 0;
      this.attackRingColor = '#22f3ff';
      this.bannerTimer = 0;
      this.endingSequenceTimer = 0;
      this.levelEnding = false;

      // Boss (Level 5)
      this.boss = null;

      // Ambient background stars
      this.stars = this._createStars(75);

      this._bindEvents();
      this._resizeCanvas();
      this._updateSoundButton();
      this._refreshMenuStats();
      this._setState(GAME_STATES.MAIN_MENU);

      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    _createStars(count) {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: (Math.random() - 0.5) * 1100,
          y: (Math.random() - 0.5) * 760,
          r: 0.8 + Math.random() * 1.8,
          alpha: 0.15 + Math.random() * 0.45,
          speed: 0.4 + Math.random() * 1.1
        });
      }
      return arr;
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resizeCanvas());

      const ATTACK_KEYS = new Set(['Space', 'KeyJ', 'KeyK', 'KeyF', 'KeyD', 'Enter']);
      this.heldAttackKeys = new Set();

      window.addEventListener('keydown', (e) => {
        if (ATTACK_KEYS.has(e.code)) {
          if (this.state === GAME_STATES.PLAYING) {
            e.preventDefault();
            if (e.repeat || this.heldAttackKeys.has(e.code)) return;
            this.heldAttackKeys.add(e.code);
            this.sound.ensureContext();
            this._handleAttack();
          }
          return;
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.state === GAME_STATES.PLAYING) {
            e.preventDefault();
            this.pauseGame();
          } else if (this.state === GAME_STATES.PAUSED) {
            e.preventDefault();
            this.resumeGame();
          } else if (this.state === GAME_STATES.LEVEL_SELECT || this.state === GAME_STATES.TUTORIAL) {
            e.preventDefault();
            this._setState(GAME_STATES.MAIN_MENU);
          }
          return;
        }
        if (e.code === 'Enter' && this.state === GAME_STATES.MAIN_MENU) {
          e.preventDefault();
          this.sound.ensureContext();
          this.startLevel(this.progress.unlockedLevel || 1);
          return;
        }
        if (e.code === 'Enter' && this.state === GAME_STATES.GAME_OVER) {
          e.preventDefault();
          this.startLevel(this.currentLevelIndex + 1);
          return;
        }
        if (e.code === 'Enter' && this.state === GAME_STATES.LEVEL_COMPLETED) {
          e.preventDefault();
          const nextId = Math.min(5, this.currentLevelIndex + 2);
          this.startLevel(nextId);
          return;
        }
        if (e.code === 'KeyR' && (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED || this.state === GAME_STATES.GAME_OVER || this.state === GAME_STATES.LEVEL_COMPLETED)) {
          e.preventDefault();
          this.startLevel(this.currentLevelIndex + 1);
          return;
        }
        if (e.code === 'KeyM') {
          this.toggleSound();
          return;
        }
        if (e.code === 'BracketLeft' || e.code === 'Minus') {
          this.adjustTimingOffset(-10);
          return;
        }
        if (e.code === 'BracketRight' || e.code === 'Equal') {
          this.adjustTimingOffset(10);
        }
      });

      window.addEventListener('keyup', (e) => {
        this.heldAttackKeys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.heldAttackKeys.clear();
        if (this.state === GAME_STATES.PLAYING && !this.levelEnding) {
          this.pauseGame();
        }
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === GAME_STATES.PLAYING && !this.levelEnding) {
          this.pauseGame();
        }
      });

      dom.canvas.style.touchAction = 'none';
      dom.canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (this.state !== GAME_STATES.PLAYING) return;
        e.preventDefault();
        this.sound.ensureContext();
        this._handleAttack();
      });

      // Top HUD buttons
      dom.btnPause.addEventListener('click', () => {
        if (this.state === GAME_STATES.PLAYING) this.pauseGame();
        else if (this.state === GAME_STATES.PAUSED) this.resumeGame();
      });
      dom.btnRestartHud.addEventListener('click', () => {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
          this.startLevel(this.currentLevelIndex + 1);
        }
      });
      dom.btnLevelSelectHud.addEventListener('click', () => this.openLevelSelect());
      dom.btnSound.addEventListener('click', () => this.toggleSound());

      // Main Menu
      dom.btnStartGame.addEventListener('click', () => {
        this.sound.ensureContext();
        this.startLevel(this.progress.unlockedLevel || 1);
      });
      dom.btnOpenLevelSelect.addEventListener('click', () => this.openLevelSelect());
      dom.btnOpenTutorial.addEventListener('click', () => this._setState(GAME_STATES.TUTORIAL));

      // Level Select
      dom.btnBackToMenuFromSelect.addEventListener('click', () => this._setState(GAME_STATES.MAIN_MENU));

      // Tutorial
      dom.btnTutorialStart.addEventListener('click', () => {
        this.sound.ensureContext();
        this.startLevel(1);
      });
      dom.btnTutorialBack.addEventListener('click', () => this._setState(GAME_STATES.MAIN_MENU));

      // Pause Menu
      dom.btnResume.addEventListener('click', () => this.resumeGame());
      dom.btnRestartPause.addEventListener('click', () => this.startLevel(this.currentLevelIndex + 1));
      dom.btnLevelSelectPause.addEventListener('click', () => this.openLevelSelect());
      dom.btnMenuPause.addEventListener('click', () => this._setState(GAME_STATES.MAIN_MENU));

      // Level Complete
      dom.btnNextLevel.addEventListener('click', () => {
        const nextLvl = Math.min(5, this.currentLevelIndex + 2);
        this.startLevel(nextLvl);
      });
      dom.btnRetryComplete.addEventListener('click', () => this.startLevel(this.currentLevelIndex + 1));
      dom.btnLevelSelectComplete.addEventListener('click', () => this.openLevelSelect());

      // Game Over
      dom.btnRetryGameOver.addEventListener('click', () => this.startLevel(this.currentLevelIndex + 1));
      dom.btnLevelSelectGameOver.addEventListener('click', () => this.openLevelSelect());
      dom.btnMenuGameOver.addEventListener('click', () => this._setState(GAME_STATES.MAIN_MENU));

      // Victory
      dom.btnPlayAgain.addEventListener('click', () => this.startLevel(1));
      dom.btnLevelSelectVictory.addEventListener('click', () => this.openLevelSelect());
      dom.btnMenuVictory.addEventListener('click', () => this._setState(GAME_STATES.MAIN_MENU));
    }

    _resizeCanvas() {
      const rect = dom.canvas.parentElement.getBoundingClientRect();
      this.viewW = Math.max(320, Math.floor(rect.width));
      this.viewH = Math.max(260, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      dom.canvas.width = Math.floor(this.viewW * this.dpr);
      dom.canvas.height = Math.floor(this.viewH * this.dpr);
      this.scale = Math.min(this.viewW / 940, this.viewH / 700);
    }

    toggleSound() {
      this.progress.soundEnabled = !this.progress.soundEnabled;
      this.sound.setEnabled(this.progress.soundEnabled);
      saveProgress(this.progress);
      this._updateSoundButton();
    }

    _updateSoundButton() {
      const on = this.progress.soundEnabled;
      dom.btnSound.textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
      dom.btnSound.setAttribute('aria-pressed', String(on));
      dom.btnSound.classList.toggle('sound-on', on);
      dom.btnSound.classList.toggle('sound-off', !on);
    }

    _setState(nextState) {
      this.state = nextState;
      if (this.heldAttackKeys) this.heldAttackKeys.clear();
      Object.entries(dom.screens).forEach(([key, el]) => {
        el.classList.toggle('active', key === nextState);
      });

      const inActivePlay = nextState === GAME_STATES.PLAYING || nextState === GAME_STATES.PAUSED;
      dom.btnPause.disabled = !inActivePlay;
      dom.btnRestartHud.disabled = !inActivePlay;
      dom.btnPause.textContent = nextState === GAME_STATES.PAUSED ? 'RESUME' : 'PAUSE';

      if (nextState === GAME_STATES.MAIN_MENU) {
        this._refreshMenuStats();
        dom.hudLevelLabel.textContent = 'MAIN ARENA';
        dom.hudObjectives.innerHTML =
          '<span class="obj-placeholder">SPACEBAR or CLICK on the beat to destroy incoming threats</span>';
        this._hideBanner();
      }
      if (nextState === GAME_STATES.LEVEL_SELECT) {
        this._renderLevelCards();
      }
    }

    _refreshMenuStats() {
      const totalBest = Object.values(this.progress.bestScores).reduce((sum, v) => sum + (Number(v) || 0), 0);
      dom.menuUnlockedVal.textContent = `${this.progress.unlockedLevel} / 5`;
      dom.menuBestVal.textContent = totalBest.toLocaleString();
      const lvlBest = this.progress.bestScores[this.currentLevelIndex + 1] || 0;
      dom.hudBestScore.textContent = lvlBest.toLocaleString();
    }

    openLevelSelect() {
      if (this.state === GAME_STATES.PLAYING) {
        this.state = GAME_STATES.PAUSED;
      }
      this._hideBanner();
      this._setState(GAME_STATES.LEVEL_SELECT);
    }

    _renderLevelCards() {
      dom.levelCardsGrid.innerHTML = '';
      LEVELS.forEach((lvl) => {
        const unlocked = lvl.id <= this.progress.unlockedLevel;
        const best = this.progress.bestScores[lvl.id] || 0;
        const acc = this.progress.bestAccuracy[lvl.id] || 0;

        const card = document.createElement('div');
        card.className = `level-card lvl-theme-${lvl.id} ${unlocked ? 'unlocked' : 'locked'} ${lvl.isBoss ? 'boss-card' : ''}`;

        const toTitle = (str) =>
          str.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());

        const goalLabel = lvl.isBoss
          ? 'Defeat Boss (20 Hits)'
          : lvl.surviveTimer
          ? `Destroy ${lvl.targetKills} • Survive`
          : `Destroy ${lvl.targetKills} Objects`;

        card.innerHTML = `
          <div>
            <div class="lc-top">
              <span class="lc-num">SECTOR ${lvl.id}${best > 0 ? ' • ✓ CLEARED' : ''}</span>
              <span class="lc-diff">${lvl.difficulty}</span>
            </div>
            <h3 class="lc-name">Level ${lvl.id} – ${toTitle(lvl.name)}</h3>
            <p class="lc-theme">${lvl.theme}</p>
            <div class="lc-goal">${goalLabel} • ${lvl.bpm} BPM${lvl.minAccuracy > 0 ? ` • ≥${lvl.minAccuracy}% ACC` : ''}</div>
            ${unlocked ? '' : `<div class="lc-lock-badge">🔒 CLEAR LEVEL ${lvl.id - 1} TO UNLOCK</div>`}
          </div>
          <div>
            <div class="lc-stats">
              <span>BEST: ${best.toLocaleString()}</span>
              <span>ACC: ${acc ? acc + '%' : '--'}</span>
            </div>
            <button class="lc-btn" type="button" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? 'PLAY LEVEL' : 'LOCKED'}
            </button>
          </div>
        `;

        const btn = card.querySelector('.lc-btn');
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.sound.ensureContext();
            this.startLevel(lvl.id);
          });
        }
        dom.levelCardsGrid.appendChild(card);
      });
    }

    pauseGame() {
      if (this.state !== GAME_STATES.PLAYING) return;
      dom.pauseLevelInfo.textContent = `Level ${this.levelCfg.id} — ${this.levelCfg.name} (${this.levelCfg.theme})`;
      this._setState(GAME_STATES.PAUSED);
    }

    resumeGame() {
      if (this.state !== GAME_STATES.PAUSED) return;
      this.sound.ensureContext();
      this.lastFrameTime = performance.now();
      this._setState(GAME_STATES.PLAYING);
    }

    /* =========================================================================
     * LEVEL INITIALIZATION
     * ========================================================================= */
    startLevel(levelNum) {
      const clamped = Math.min(5, Math.max(1, Number(levelNum) || 1));
      if (clamped > this.progress.unlockedLevel) return;

      this.currentLevelIndex = clamped - 1;
      this.levelCfg = LEVELS[this.currentLevelIndex];

      // Reset timers & beat clock
      this.levelTime = 0;
      this.timeRemaining = this.levelCfg.duration;
      this.currentBpm = this.levelCfg.bpm;
      this.beatPhase = 0;
      this.halfStepCount = 0;
      this.beatCount = 0;
      this.beatPulse = 0;
      this.sweeperAngle = -Math.PI / 2;
      this.nextSpawnBeat = 2.0;
      this.waveStep = 0;

      // Reset stats
      this.score = 0;
      this.displayedScore = 0;
      this.scoreBumpTimer = 0;
      this.lives = 3;
      this.shieldActive = false;
      this.maxCombo = 0;
      this.destroyedCount = 0;
      this.perfectCount = 0;
      this.goodCount = 0;
      this.missCount = 0;

      // Clear entities & hazards
      this.enemies = [];
      this.particles = [];
      this.shards = [];
      this.hitFlares = [];
      this.beams = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.hazardPulses = [];
      this.lasers = [];
      this.rotators = [];
      this.judgmentToast = null;
      this.timingMeter = null;
      this.comboMilestoneTimer = 0;
      this.missGlitchTimer = 0;
      this.transitionAlpha = 1;

      this.disruptionTimer = 0;
      this.nextDisruptionAt = 11;
      this.intensitySurgeShown = false;
      this.blackoutTimer = 0;
      this.nextBlackoutAt = 15;
      this.bpmPhaseIndex = 0;
      this.screenShake = 0;
      this.damageFlash = 0;
      this.attackRingFlash = 0;
      this.endingSequenceTimer = 0;
      this.levelEnding = false;
      this.lastAttackTimestamp = -1;

      if (this.levelCfg.id === 3) {
        this.rotators = [
          { angle: 0, speed: 0.95, span: 0.55, radius: 158, color: '#ff2e93' },
          { angle: Math.PI, speed: 0.95, span: 0.55, radius: 158, color: '#3b82f6' }
        ];
      }

      if (this.levelCfg.id === 4) {
        this.lasers = [
          { angle: 0.4, speed: 0.65, width: 3, active: true },
          { angle: 2.5, speed: -0.5, width: 3, active: true }
        ];
      }

      if (this.levelCfg.isBoss) {
        this.boss = {
          name: 'CHRONO-CORE OMEGA',
          hp: this.levelCfg.bossMaxHp,
          maxHp: this.levelCfg.bossMaxHp,
          phase: 1,
          hitFlash: 0,
          recoil: 0,
          cannonFlash: 0,
          lastAttackAngle: -Math.PI / 2,
          rotAngle: 0,
          x: 0,
          y: -195
        };
        this.rotators = [];
        this.lasers = [];
      } else {
        this.boss = null;
      }

      dom.hudLevelLabel.textContent = `LVL ${this.levelCfg.id} • ${this.levelCfg.name}`;
      this._updateHud();
      this._setState(GAME_STATES.PLAYING);
      this.showBanner(`LEVEL ${this.levelCfg.id}: ${this.levelCfg.name} — ${this.levelCfg.theme.toUpperCase()}`, false, 3.0);
    }

    showBanner(text, isWarning = false, duration = 2.4) {
      dom.arenaBanner.textContent = text;
      dom.arenaBanner.classList.toggle('warning', isWarning);
      dom.arenaBanner.classList.remove('hidden');
      this.bannerTimer = duration;
    }

    _hideBanner() {
      dom.arenaBanner.classList.add('hidden');
      this.bannerTimer = 0;
    }

    /* =========================================================================
     * ACCURACY & SCORING HELPERS
     * ========================================================================= */
    getAccuracy() {
      const hits = this.perfectCount + this.goodCount;
      const total = hits + this.missCount;
      if (total === 0) return 100;
      return Math.round((hits / total) * 100);
    }

    adjustTimingOffset(deltaMs) {
      this.timingOffsetMs = Math.max(-150, Math.min(150, (this.timingOffsetMs || 0) + deltaMs));
      this.progress.timingOffsetMs = this.timingOffsetMs;
      saveProgress(this.progress);
      const sign = this.timingOffsetMs > 0 ? '+' : '';
      this.showBanner(`⏱ TIMING OFFSET: ${sign}${this.timingOffsetMs}ms`, false, 1.4);
    }

    getComboMultiplier() {
      return 1 + Math.min(2.0, Math.floor(this.combo / 5) * 0.25);
    }

    getTimingWindows() {
      if (!this.levelCfg.isBoss || !this.boss) {
        return {
          perfect: this.levelCfg.perfectWindow,
          good: this.levelCfg.goodWindow
        };
      }
      if (this.boss.phase === 1) return { perfect: 0.068, good: 0.14 };
      if (this.boss.phase === 2) return { perfect: 0.058, good: 0.122 };
      return { perfect: 0.05, good: 0.11 };
    }

    /* =========================================================================
     * MAIN GAME LOOP
     * ========================================================================= */
    _loop(timestamp) {
      if (!this.lastFrameTime) this.lastFrameTime = timestamp;
      const rawDt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (this.state === GAME_STATES.PLAYING) {
        this._updatePlaying(dt);
      } else {
        // Gentle idle animation in menus/paused
        this.sweeperAngle += dt * 0.65;
        this._updateParticles(dt * 0.5);
      }

      this._render();
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    _updatePlaying(dt) {
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this._hideBanner();
      }

      if (this.levelEnding) {
        this.endingSequenceTimer -= dt;
        this._updateParticles(dt);
        this.screenShake = Math.max(0, this.screenShake - dt * 18);
        if (this.endingSequenceTimer <= 0) {
          this._finishLevelSuccess();
        }
        return;
      }

      this.levelTime += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);

      if (!this.levelCfg.isBoss && this.levelCfg.id >= 2 && !this.intensitySurgeShown) {
        const elapsedRatio = this.levelTime / Math.max(1, this.levelCfg.duration);
        if (elapsedRatio >= 0.7) {
          this.intensitySurgeShown = true;
          this.showBanner('⚡ INTENSITY SURGE — STAY ON BEAT!', false, 2.2);
        }
      }

      // Visual decay & smooth score interpolation
      this.beatPulse = Math.max(0, this.beatPulse - dt * 3.8);
      this.screenShake = Math.max(0, this.screenShake - dt * 24);
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
      this.attackRingFlash = Math.max(0, this.attackRingFlash - dt * 4.5);
      this.missGlitchTimer = Math.max(0, this.missGlitchTimer - dt * 3.5);
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.9);
      this.comboMilestoneTimer = Math.max(0, this.comboMilestoneTimer - dt);
      this.scoreBumpTimer = Math.max(0, this.scoreBumpTimer - dt);
      if (this.shieldActive) {
        ctx.save();
        ctx.strokeStyle = '#22f3ff';
        ctx.shadowColor = '#22f3ff';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.levelTime * 28;
        ctx.beginPath();
        ctx.arc(0, 0, ARENA.CORE_RADIUS + 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.judgmentToast) {
        this.judgmentToast.life -= dt;
        if (this.judgmentToast.life <= 0) this.judgmentToast = null;
      }
      if (this.timingMeter) {
        this.timingMeter.life -= dt;
        if (this.timingMeter.life <= 0) this.timingMeter = null;
      }
      if (this.displayedScore !== this.score) {
        const diff = this.score - this.displayedScore;
        const step = Math.abs(diff) < 2 ? diff : diff * Math.min(1, dt * 16);
        this.displayedScore = Math.round(this.displayedScore + step);
      }

      // Update level-specific hazards & BPM changes
      this._updateLevelMechanics(dt);

      // Advance beat clock synced to currentBpm
      const beatSec = 60 / this.currentBpm;
      this.beatPhase += dt / beatSec;
      const newHalfSteps = Math.floor(this.beatPhase * 2);
      const bossPhase = this.boss ? this.boss.phase : 1;

      while (this.halfStepCount < newHalfSteps) {
        this.halfStepCount++;
        if (this.halfStepCount % 2 === 0) {
          this.beatCount++;
          this._onBeatTick();
        } else {
          this.sound.playHalfBeat(this.halfStepCount, this.levelCfg, bossPhase);
        }
      }

      this.sweeperAngle = -Math.PI / 2 + (this.beatPhase % 1) * Math.PI * 2;

      // Spawn waves according to beatPhase
      while (this.beatPhase >= this.nextSpawnBeat) {
        this._spawnForCurrentLevel();
      }

      // Update active enemies
      this._updateEnemies(dt);
      this._updateBoss(dt);
      this._updateParticles(dt);

      // Check win / timer end conditions
      this._checkLevelProgression();
      this._updateHud();
    }

    _onBeatTick() {
      this.beatPulse = 1;
      if (this.combo >= 10) {
        const auraAngle = Math.random() * Math.PI * 2;
        this._spawnParticles(
          Math.cos(auraAngle) * ARENA.CORE_RADIUS,
          Math.sin(auraAngle) * ARENA.CORE_RADIUS,
          '#fbbf24',
          4
        );
      }
      dom.bpmPulseDot.classList.add('pulse');
      setTimeout(() => dom.bpmPulseDot.classList.remove('pulse'), 90);
      const bossPhase = this.boss ? this.boss.phase : 1;
      this.sound.playBeatTick(this.beatCount, this.levelCfg, this.disruptionTimer > 0, bossPhase);
      this.shockwaves.push({
        radius: ARENA.TARGET_RADIUS,
        maxRadius: ARENA.BORDER_RADIUS + 20,
        alpha: this.beatCount % 4 === 0 ? 0.45 : 0.28,
        color: this.disruptionTimer > 0 ? '#a855f7' : this.levelCfg.palette.ring,
        lineWidth: this.beatCount % 4 === 0 ? 2.8 : 1.8
      });
    }

    _updateLevelMechanics(dt) {
      const id = this.levelCfg.id;

      // Level 2: Purple hazard pulses that disrupt tempo
      if (id === 2) {
        if (this.disruptionTimer > 0) {
          this.disruptionTimer -= dt;
          if (this.disruptionTimer <= 0) {
            this.currentBpm = this.levelCfg.bpm;
            this.showBanner('RHYTHM STABILIZED', false, 1.6);
          }
        } else if (this.levelTime >= this.nextDisruptionAt) {
          this.disruptionTimer = 5.5;
          this.nextDisruptionAt = this.levelTime + 13.5;
          this.currentBpm = 128;
          this.sound.playDisruption();
          this.hazardPulses.push({ radius: ARENA.BORDER_RADIUS, targetRadius: ARENA.CORE_RADIUS, color: '#a855f7', alpha: 0.9 });
          this.showBanner('⚡ PURPLE PULSE — TEMPO DISRUPTION!', true, 2.4);
        }
      }

      // Level 3 & Boss Phase 2/3: Rotating hazards
      for (const rot of this.rotators) {
        rot.angle += rot.speed * dt;
      }

      // Level 4: Dynamic BPM, Blackout & Moving Lasers
      if (id === 4) {
        const phases = [
          { at: 0, bpm: 128, label: '' },
          { at: 14, bpm: 140, label: '⚡ OVERLOAD SURGE — 140 BPM!' },
          { at: 30, bpm: 118, label: '⚠ SYNCOPATED DROP — 118 BPM!' },
          { at: 44, bpm: 146, label: '🔥 FINAL STORM — 146 BPM!' }
        ];
        if (this.bpmPhaseIndex + 1 < phases.length && this.levelTime >= phases[this.bpmPhaseIndex + 1].at) {
          this.bpmPhaseIndex++;
          this.currentBpm = phases[this.bpmPhaseIndex].bpm;
          this.sound.playDisruption();
          this.showBanner(phases[this.bpmPhaseIndex].label, true, 2.4);
        }

        if (this.blackoutTimer > 0) {
          this.blackoutTimer -= dt;
        } else if (this.levelTime >= this.nextBlackoutAt && this.timeRemaining > 6) {
          this.blackoutTimer = 2.7;
          this.nextBlackoutAt = this.levelTime + 19;
          this.showBanner('🌑 ARENA BLACKOUT — FOLLOW THE CORE!', true, 2.2);
        }

        for (const laser of this.lasers) {
          laser.angle += laser.speed * dt;
        }
      }

      // Update hazard pulse rings
      for (let i = this.hazardPulses.length - 1; i >= 0; i--) {
        const hp = this.hazardPulses[i];
        hp.radius -= dt * 260;
        hp.alpha -= dt * 0.7;
        if (hp.radius <= hp.targetRadius || hp.alpha <= 0) {
          this.hazardPulses.splice(i, 1);
        }
      }
    }

    /* =========================================================================
     * WAVE & ENEMY SPAWNER (BEAT-LOCKED)
     * ========================================================================= */
    _spawnEnemy({ angle, travelBeats, styleKey, isFake = false, fromBoss = false }) {
      const beatSec = 60 / this.currentBpm;
      const travelSec = travelBeats * beatSec;
      const spawnRadius = fromBoss ? 195 : ARENA.SPAWN_RADIUS;
      const style = ENEMY_STYLES[styleKey] || ENEMY_STYLES.triangle;
      const canCurve = !isFake && (this.levelCfg.id >= 2 || fromBoss) && style.sides >= 5;
      const curveAmp = canCurve ? (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.22) : 0;

      this.enemies.push({
        id: Math.random().toString(36).slice(2),
        angle,
        baseAngle: angle,
        curveAmp,
        spawnRadius,
        radius: spawnRadius,
        spawnTime: this.levelTime,
        targetTime: this.levelTime + travelSec,
        travelSec,
        style,
        isFake,
        fromBoss,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (1.4 + Math.random() * 1.4),
        dead: false
      });

      // Smooth spawn portal shockwave
      const sx = Math.cos(angle) * spawnRadius;
      const sy = Math.sin(angle) * spawnRadius;
      this.shockwaves.push({
        radius: 4,
        maxRadius: 34,
        alpha: 0.72,
        color: style.color,
        lineWidth: 2,
        cx: sx,
        cy: sy
      });

      if (fromBoss) {
        if (this.boss) {
          this.boss.cannonFlash = 1;
          this.boss.lastAttackAngle = angle;
        }
        this.sound.playBossAttack();
      }
    }

    _spawnForCurrentLevel() {
      const id = this.levelCfg.id;
      this.waveStep++;

      if (id === 1) {
        // Level 1: 1 slow enemy at a time, predictable 2-beat spacing
        const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, -Math.PI / 4];
        const angle = angles[this.waveStep % angles.length];
        this._spawnEnemy({ angle, travelBeats: 3.0, styleKey: 'triangle' });
        this.nextSpawnBeat += 2.0;
        return;
      }

      if (id === 2) {
        // Level 2: Two alternating rhythm patterns (steady vs syncopated double pulse)
        const angle = ((this.waveStep * 3) % 8) * (Math.PI / 4);
        const inPatternB = this.waveStep % 5 >= 3;
        if (inPatternB) {
          this._spawnEnemy({ angle, travelBeats: 2.5, styleKey: 'hexagon' });
          this.nextSpawnBeat += this.waveStep % 2 === 0 ? 1.0 : 1.5;
        } else {
          this._spawnEnemy({ angle, travelBeats: 3.0, styleKey: 'triangle' });
          this.nextSpawnBeat += 2.0;
        }
        return;
      }

      if (id === 3) {
        // Level 3: Mixed fast & slow enemies, multi-enemy overlaps, occasional fake beat indicators
        const angle = (Math.floor(Math.random() * 8) * Math.PI) / 4;
        const isFast = this.waveStep % 3 === 0;
        this._spawnEnemy({
          angle,
          travelBeats: isFast ? 2.0 : 3.2,
          styleKey: isFast ? 'diamond' : 'pentagon'
        });

        // Occasional fake glitch beat indicator
        if (this.waveStep % 4 === 2) {
          this._spawnEnemy({
            angle: angle + Math.PI / 2,
            travelBeats: 2.2,
            styleKey: 'fake',
            isFake: true
          });
        }

        // Alternating intervals
        this.nextSpawnBeat += this.waveStep % 3 === 0 ? 1.0 : 1.5;
        return;
      }

      if (id === 4) {
        // Level 4: Rapid double beats, syncopation, 4 cardinal + diagonal storm
        const cardinals = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
        const angle =
          this.waveStep % 4 === 0
            ? Math.PI / 4 + Math.floor(Math.random() * 4) * (Math.PI / 2)
            : cardinals[this.waveStep % 4];
        const rapidDouble = this.waveStep % 4 === 1;
        this._spawnEnemy({
          angle,
          travelBeats: rapidDouble ? 2.25 : 2.75,
          styleKey: rapidDouble ? 'diamond' : 'hexagon'
        });

        if (this.waveStep % 6 === 3) {
          this._spawnEnemy({
            angle: angle + Math.PI,
            travelBeats: 2.5,
            styleKey: 'fake',
            isFake: true
          });
        }

        const pattern = [1.5, 1.0, 1.5, 1.0, 1.75];
        this.nextSpawnBeat += pattern[this.waveStep % pattern.length];
        return;
      }

      if (id === 5 && this.boss) {
        // Level 5: Boss attack patterns by Phase
        const phase = this.boss.phase;
        const bossAngles = [-Math.PI / 2, -Math.PI / 2 - 0.25, -Math.PI / 2 + 0.25];
        if (phase === 1) {
          const a = bossAngles[this.waveStep % bossAngles.length];
          this._spawnEnemy({ angle: a, travelBeats: 2.75, styleKey: 'bossOrb', fromBoss: true });
          this.nextSpawnBeat += 1.75;
        } else if (phase === 2) {
          const fromSide = this.waveStep % 3 === 2;
          const a = fromSide
            ? (this.waveStep % 2 === 0 ? 0 : Math.PI)
            : bossAngles[this.waveStep % bossAngles.length];
          this._spawnEnemy({
            angle: a,
            travelBeats: fromSide ? 2.4 : 2.5,
            styleKey: fromSide ? 'diamond' : 'bossOrb',
            fromBoss: !fromSide
          });
          this.nextSpawnBeat += this.waveStep % 2 === 0 ? 1.0 : 1.5;
        } else {
          // Phase 3: Rapid randomized rhythm combinations + multiple incoming projectiles
          const pool = [-Math.PI / 2, -Math.PI / 2 - 0.25, -Math.PI / 2 + 0.25, 0, Math.PI, Math.PI / 2];
          const a = pool[Math.floor(Math.random() * pool.length)];
          const fast = this.waveStep % 2 === 0;
          this._spawnEnemy({
            angle: a,
            travelBeats: fast ? 2.0 : 2.5,
            styleKey: a === 0 || a === Math.PI || a === Math.PI / 2 ? 'diamond' : 'bossOrb',
            fromBoss: a < 0
          });
          if (this.waveStep % 3 === 1) {
            const flankAngle = a === 0 ? Math.PI : 0;
            this._spawnEnemy({
              angle: flankAngle,
              travelBeats: 2.75,
              styleKey: 'diamond',
              fromBoss: false
            });
          }
          if (this.waveStep % 5 === 0) {
            this._spawnEnemy({
              angle: Math.PI / 4,
              travelBeats: 2.1,
              styleKey: 'fake',
              isFake: true
            });
          }
          this.nextSpawnBeat += fast ? 1.0 : 1.35;
        }
      }
    }

    /* =========================================================================
     * ENEMY & BOSS UPDATES
     * ========================================================================= */
    _updateEnemies(dt) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.rot += e.rotSpeed * dt;

        const progress = (this.levelTime - e.spawnTime) / e.travelSec;
        if (progress <= 1) {
          e.radius = e.spawnRadius + (ARENA.TARGET_RADIUS - e.spawnRadius) * progress;
          if (e.curveAmp) {
            e.angle = e.baseAngle + Math.sin(progress * Math.PI) * e.curveAmp;
          }
        } else {
          // Continue moving inward from Target Ring toward Core at same radial speed
          e.angle = e.baseAngle;
          const radialSpeed = (e.spawnRadius - ARENA.TARGET_RADIUS) / e.travelSec;
          e.radius = ARENA.TARGET_RADIUS - radialSpeed * (this.levelTime - e.targetTime);
        }

        // Fake beat indicators dissolve harmlessly right after passing target ring
        if (e.isFake && this.levelTime > e.targetTime + 0.08) {
          this._spawnParticles(
            Math.cos(e.angle) * e.radius,
            Math.sin(e.angle) * e.radius,
            '#ff5c8a',
            6
          );
          this.enemies.splice(i, 1);
          continue;
        }

        // Real enemy breaches player core -> lose 1 life
        if (!e.isFake && e.radius <= ARENA.CORE_RADIUS + 4) {
          this.enemies.splice(i, 1);
          this._onCoreDamaged(e);
          if (this.state !== GAME_STATES.PLAYING) return;
        }
      }
    }

    _updateBoss(dt) {
      if (!this.boss) return;
      this.boss.rotAngle += dt * (0.7 + this.boss.phase * 0.45);
      this.boss.hitFlash = Math.max(0, this.boss.hitFlash - dt * 4.2);
      this.boss.recoil = Math.max(0, this.boss.recoil - dt * 36);
      this.boss.cannonFlash = Math.max(0, (this.boss.cannonFlash || 0) - dt * 3.4);

      // Phase transitions based on remaining Boss HP
      const nextPhase = this.boss.hp <= 6 ? 3 : this.boss.hp <= 13 ? 2 : 1;
      if (nextPhase !== this.boss.phase) {
        this.boss.phase = nextPhase;
        this.screenShake = Math.max(this.screenShake, 10);
        this.shockwaves.push({
          radius: 16,
          maxRadius: 210,
          alpha: 0.95,
          color: nextPhase === 3 ? '#ff2e93' : '#fbbf24',
          lineWidth: 4,
          cx: this.boss.x,
          cy: this.boss.y
        });
        this._spawnParticles(this.boss.x, this.boss.y, nextPhase === 3 ? '#ff2e93' : '#fbbf24', 28);
        if (nextPhase === 2) {
          this.currentBpm = 130;
          this.rotators = [
            { angle: 0, speed: 1.15, span: 0.6, radius: 152, color: '#ff2e93' },
            { angle: Math.PI, speed: 1.15, span: 0.6, radius: 152, color: '#fbbf24' }
          ];
          this.sound.playDisruption();
          this.showBanner('⚠ BOSS PHASE 2 — ACCELERATED RHYTHM!', true, 2.5);
        } else if (nextPhase === 3) {
          this.currentBpm = 142;
          this.lasers = [{ angle: 0.5, speed: 0.85, width: 3, active: true }];
          this.sound.playDisruption();
          this.showBanner('🔥 BOSS PHASE 3 — FINAL OVERDRIVE!', true, 2.6);
        }
        this._updateHud();
      }
    }

    _onCoreDamaged(enemy) {
      if (this.shieldActive) {
        this.shieldActive = false;
        this.screenShake = Math.max(this.screenShake, 7);
        this.sound.playGood();
        const ex = Math.cos(enemy.angle) * ARENA.CORE_RADIUS;
        const ey = Math.sin(enemy.angle) * ARENA.CORE_RADIUS;
        this._spawnParticles(ex, ey, '#22f3ff', 22);
        this.shockwaves.push({
          radius: ARENA.CORE_RADIUS,
          maxRadius: ARENA.CORE_RADIUS + 58,
          alpha: 0.9,
          color: '#22f3ff',
          lineWidth: 3.5,
          cx: 0,
          cy: 0
        });
        this.floatingTexts.push({
          x: 0,
          y: -46,
          text: '🛡 SHIELD ABSORBED!',
          color: '#22f3ff',
          life: 0.95,
          maxLife: 0.95
        });
        this._updateHud();
        return;
      }

      this.lives = Math.max(0, this.lives - 1);
      this.combo = 0;
      this.missCount++;
      this.damageFlash = 1;
      this.missGlitchTimer = 0.85;
      this.screenShake = 14;
      this.sound.playDamage();
      this.shockwaves.push({
        radius: ARENA.CORE_RADIUS,
        maxRadius: ARENA.TARGET_RADIUS + 30,
        alpha: 0.9,
        color: '#ff3b5c',
        lineWidth: 4,
        cx: 0,
        cy: 0
      });

      const ex = Math.cos(enemy.angle) * ARENA.CORE_RADIUS;
      const ey = Math.sin(enemy.angle) * ARENA.CORE_RADIUS;
      this._spawnParticles(ex, ey, '#ff3b5c', 18);
      this.floatingTexts.push({
        x: 0,
        y: -46,
        text: 'BREACH! -1 LIFE',
        color: '#ff3b5c',
        life: 1.0,
        maxLife: 1.0
      });

      if (this.lives <= 0) {
        this._triggerGameOver('Your energy core lost all 3 lives.');
      }
    }

    /* =========================================================================
     * PLAYER ATTACK & TIMING EVALUATION
     * ========================================================================= */
    _handleAttack() {
      if (this.levelEnding || this.state !== GAME_STATES.PLAYING) return;
      // Prevent micro double-triggers within 45ms
      if (this.levelTime - this.lastAttackTimestamp < 0.045) return;
      this.lastAttackTimestamp = this.levelTime;

      const windows = this.getTimingWindows();

      // Find closest real (non-fake) enemy within goodWindow
      let bestTarget = null;
      let bestAbsDiff = Infinity;
      let bestSignedDiff = 0;

      const offsetSec = (this.timingOffsetMs || 0) / 1000;
      for (const e of this.enemies) {
        if (e.isFake || e.dead) continue;
        const signedDiff = (this.levelTime - e.targetTime) - offsetSec;
        const diff = Math.abs(signedDiff);
        if (diff <= windows.good && diff < bestAbsDiff) {
          bestAbsDiff = diff;
          bestSignedDiff = signedDiff;
          bestTarget = e;
        }
      }

      if (!bestTarget) {
        // MISS: Wrong timing never destroys any enemy!
        this.combo = 0;
        this.missCount++;
        this.score = Math.max(0, this.score - 20);
        this.scoreBumpTimer = 0.16;
        this.floatingTexts.push({
        x: ex,
        y: ey - 18,
        text: mult > 1 ? `+${earned} (${mult.toFixed(2).replace(/\.00$/, '.0')}x)` : `+${earned}`,
        color: isPerfect ? '#22ffa8' : '#38bdf8',
        life: 0.65,
        maxLife: 0.65
      });

      this.attackRingFlash = 1;
        this.attackRingColor = '#ff3b5c';
        this.missGlitchTimer = 1;
        this.screenShake = Math.max(this.screenShake, 7);
        this.sound.playMiss();
        this.shockwaves.push({
          radius: ARENA.TARGET_RADIUS - 8,
          maxRadius: ARENA.TARGET_RADIUS + 42,
          alpha: 0.75,
          color: '#ff3b5c',
          lineWidth: 3,
          cx: 0,
          cy: 0
        });
        this.judgmentToast = {
          label: 'MISS!',
          subtext: '-20 PTS • OFF BEAT',
          color: '#ff3b5c',
          life: 0.68,
          maxLife: 0.68
        };
        this.floatingTexts.push({
          x: 0,
          y: -116,
          text: 'MISS -20',
          color: '#ff5c8a',
          life: 0.75,
          maxLife: 0.75
        });
        this._updateHud();
        return;
      }

      // Successful Hit (PERFECT or GOOD)
      const isPerfect = bestAbsDiff <= windows.perfect;
      const basePts = isPerfect ? 100 : 50;
      const mult = this.getComboMultiplier();
      const earned = Math.round(basePts * mult);

      this.score += earned;
      this.scoreBumpTimer = 0.18;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (this.combo === 12 && !this.shieldActive) {
        this.shieldActive = true;
        this.showBanner('🛡 BEAT SHIELD ACTIVATED (12x COMBO)!', false, 2.0);
      }
      this.destroyedCount++;
      if (isPerfect) this.perfectCount++;
      else this.goodCount++;

      // Remove enemy & spawn VFX
      const idx = this.enemies.indexOf(bestTarget);
      if (idx !== -1) this.enemies.splice(idx, 1);

      const ex = Math.cos(bestTarget.angle) * bestTarget.radius;
      const ey = Math.sin(bestTarget.angle) * bestTarget.radius;

      this.beams.push({
        x1: 0,
        y1: 0,
        x2: ex,
        y2: ey,
        color: isPerfect ? '#22f3ff' : '#a855f7',
        life: 0.22,
        maxLife: 0.22
      });

      this._spawnParticles(ex, ey, bestTarget.style.color, isPerfect ? 28 : 18);
      this._spawnParticles(ex * 0.5, ey * 0.5, isPerfect ? '#22ffa8' : '#38bdf8', 6);
      this._spawnShards(ex, ey, bestTarget.style.color, bestTarget.style.sides, isPerfect ? 7 : 5);
      this.hitFlares.push({
        x: ex,
        y: ey,
        radius: isPerfect ? 48 : 34,
        color: isPerfect ? '#22ffa8' : bestTarget.style.color,
        life: 0.22,
        maxLife: 0.22
      });
      this.shockwaves.push({
        radius: 8,
        maxRadius: isPerfect ? 86 : 64,
        alpha: 0.92,
        color: isPerfect ? '#22ffa8' : '#c084fc',
        lineWidth: isPerfect ? 3.2 : 2.4,
        cx: ex,
        cy: ey
      });
      if (isPerfect) {
        this.shockwaves.push({
          radius: 14,
          maxRadius: 118,
          alpha: 0.6,
          color: '#22f3ff',
          lineWidth: 1.8,
          cx: ex,
          cy: ey
        });
        this._spawnParticles(ex, ey, '#ffffff', 10);
      }

      this.floatingTexts.push({
        x: ex,
        y: ey - 18,
        text: mult > 1 ? `+${earned} (${mult.toFixed(2).replace(/\.00$/, '.0')}x)` : `+${earned}`,
        color: isPerfect ? '#22ffa8' : '#38bdf8',
        life: 0.65,
        maxLife: 0.65
      });

      this.attackRingFlash = 1;
      this.attackRingColor = isPerfect ? '#22ffa8' : '#38bdf8';
      this.screenShake = Math.max(this.screenShake, isPerfect ? 4.2 : 2.2);

      if (isPerfect) this.sound.playPerfect(this.combo);
      else this.sound.playGood(this.combo);
      this.sound.playDestroy();

      const offsetMs = Math.round(bestSignedDiff * 1000);
      const timingTag = Math.abs(offsetMs) <= 15
        ? 'ON BEAT'
        : (offsetMs < 0 ? `EARLY ${offsetMs}ms` : `LATE +${offsetMs}ms`);

      this.timingMeter = {
        signedDiff: bestSignedDiff,
        maxWindow: windows.good,
        perfectWindow: windows.perfect,
        isPerfect,
        life: 1.15,
        maxLife: 1.15
      };

      this.judgmentToast = {
        label: isPerfect ? 'PERFECT!' : 'GOOD!',
        subtext: `+${earned} PTS • ${timingTag}`,
        color: isPerfect ? '#22ffa8' : '#38bdf8',
        life: 0.65,
        maxLife: 0.65
      };

      // Combo milestone celebration & bonus every 5 hits
      if (this.combo > 0 && this.combo % 5 === 0) {
        const milestoneBonus = this.combo * 10;
        this.score += milestoneBonus;
        this.scoreBumpTimer = 0.24;
        this.comboMilestoneText = `🔥 ${this.combo}x COMBO SURGE! (+${milestoneBonus})`;
        this.comboMilestoneTimer = 1.25;
        this.screenShake = Math.max(this.screenShake, 7.5);
        this.shockwaves.push({
          radius: ARENA.CORE_RADIUS,
          maxRadius: 230,
          alpha: 0.85,
          color: '#fbbf24',
          lineWidth: 3.5,
          cx: 0,
          cy: 0
        });
        this.sound.playComboMilestone();
      }

      this.floatingTexts.push({
        x: ex,
        y: ey - 14,
        text: `${isPerfect ? 'PERFECT' : 'GOOD'} +${earned}`,
        color: isPerfect ? '#22f3ff' : '#a7f3d0',
        life: 0.85,
        maxLife: 0.85
      });

      // If Level 5 Boss: counter-beam damages the Boss!
      if (this.levelCfg.isBoss && this.boss) {
        const bossDmg = (isPerfect && this.combo >= 5) ? 2 : 1;
        this.boss.hp = Math.max(0, this.boss.hp - bossDmg);
        this.boss.hitFlash = 1;
        this.boss.recoil = bossDmg > 1 ? 16 : 12;
        if (bossDmg > 1) {
          this.floatingTexts.push({
            x: this.boss.x,
            y: this.boss.y - 34,
            text: 'CRIT -2 HP!',
            color: '#fbbf24',
            life: 0.7,
            maxLife: 0.7
          });
        }
        this.screenShake = Math.max(this.screenShake, 7);
        this.beams.push({
          x1: ex,
          y1: ey,
          x2: this.boss.x,
          y2: this.boss.y,
          color: '#fbbf24',
          life: 0.26,
          maxLife: 0.26
        });
        this.hitFlares.push({
          x: this.boss.x,
          y: this.boss.y,
          radius: 56,
          color: '#fbbf24',
          life: 0.24,
          maxLife: 0.24
        });
        this._spawnParticles(this.boss.x, this.boss.y, '#fbbf24', 22);
        this.sound.playBossHit();

        if (this.boss.hp <= 0) {
          this._triggerBossDefeated();
        }
      }

      this._updateHud();
    }

    _spawnParticles(x, y, color, count) {
      const actualCount = this.prefersReducedMotion ? Math.max(1, Math.ceil(count * 0.5)) : count;
      for (let i = 0; i < actualCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 210;
        const life = 0.35 + Math.random() * 0.4;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2 + Math.random() * 3.2,
          color,
          life,
          maxLife: life
        });
      }
      if (this.particles.length > 260) {
        this.particles.splice(0, this.particles.length - 260);
      }
    }

    _spawnShards(x, y, color, sides, count) {
      for (let i = 0; i < count; i++) {
        const ang = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.5;
        const spd = 110 + Math.random() * 170;
        const life = 0.34 + Math.random() * 0.28;
        this.shards.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 14,
          size: 5 + Math.random() * 5,
          sides: Math.max(3, Math.min(4, sides)),
          color,
          life,
          maxLife: life
        });
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.shards.length - 1; i >= 0; i--) {
        const sh = this.shards[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.vx *= 0.92;
        sh.vy *= 0.92;
        sh.rot += sh.rotSpeed * dt;
        sh.life -= dt;
        if (sh.life <= 0) this.shards.splice(i, 1);
      }

      for (let i = this.hitFlares.length - 1; i >= 0; i--) {
        this.hitFlares[i].life -= dt;
        if (this.hitFlares[i].life <= 0) this.hitFlares.splice(i, 1);
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8);
        sw.alpha -= dt * 1.4;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= dt * 42;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    /* =========================================================================
     * LEVEL OBJECTIVES & WIN / LOSS RESOLUTION
     * ========================================================================= */
    _checkLevelProgression() {
      if (this.levelEnding || this.lives <= 0) return;
      const cfg = this.levelCfg;
      const acc = this.getAccuracy();

      if (cfg.isBoss) {
        if (this.timeRemaining <= 0 && this.boss && this.boss.hp > 0) {
          this._triggerGameOver('Time expired before defeating CHRONO-CORE OMEGA!');
        }
        return;
      }

      const killsDone = this.destroyedCount >= cfg.targetKills;
      const accDone = acc >= cfg.minAccuracy;
      const comboDone = this.maxCombo >= cfg.minCombo;

      if (cfg.surviveTimer) {
        // Level 4: Must survive until timer hits 0 AND meet all objectives
        if (this.timeRemaining <= 0) {
          if (killsDone && accDone && comboDone) {
            this._beginLevelEndSequence();
          } else {
            const missing = [];
            if (!killsDone) missing.push(`Objects ${this.destroyedCount}/${cfg.targetKills}`);
            if (!comboDone) missing.push(`Combo ${this.maxCombo}/${cfg.minCombo}`);
            if (!accDone) missing.push(`Accuracy ${acc}%/${cfg.minAccuracy}%`);
            this._triggerGameOver(`Storm ended, missing objective: ${missing.join(', ')}`);
          }
        }
      } else {
        // Levels 1–3: Complete immediately once all targets are achieved
        if (killsDone && accDone && comboDone) {
          this._beginLevelEndSequence();
        } else if (this.timeRemaining <= 0) {
          const missing = [];
          if (!killsDone) missing.push(`Objects ${this.destroyedCount}/${cfg.targetKills}`);
          if (!comboDone) missing.push(`Combo ${this.maxCombo}/${cfg.minCombo}`);
          if (!accDone) missing.push(`Accuracy ${acc}%/${cfg.minAccuracy}%`);
          this._triggerGameOver(`Time expired — missing: ${missing.join(', ')}`);
        }
      }
    }

    _beginLevelEndSequence() {
      this.levelEnding = true;
      this.endingSequenceTimer = 0.85;
      this.enemies = []; // Prevent late hits/spawns
      this.sound.playLevelComplete();
      this.showBanner(`SECTOR ${this.levelCfg.id} CLEARED!`, false, 1.5);
    }

    _triggerBossDefeated() {
      this.levelEnding = true;
      this.endingSequenceTimer = 1.35;
      this.shieldActive = false;
      this.timingMeter = null;
      this.enemies = [];
      this.screenShake = 20;
      this.score += this.lives * 250;
      this._spawnParticles(this.boss.x, this.boss.y, '#fbbf24', 55);
      this._spawnParticles(this.boss.x, this.boss.y, '#ff2e93', 45);
      this.shockwaves.push({
        radius: 16,
        maxRadius: 340,
        alpha: 1,
        color: '#fbbf24',
        lineWidth: 4,
        cx: this.boss.x,
        cy: this.boss.y
      });
      this.sound.playVictory();
      this.showBanner('CHRONO-CORE OMEGA DESTROYED!', false, 2.0);
    }

    _finishLevelSuccess() {
      const id = this.levelCfg.id;
      const acc = this.getAccuracy();

      // Save best score & unlock next level
      if (this.score > (this.progress.bestScores[id] || 0)) {
        this.progress.bestScores[id] = this.score;
      }
      if (acc > (this.progress.bestAccuracy[id] || 0)) {
        this.progress.bestAccuracy[id] = acc;
      }
      if (id < 5 && this.progress.unlockedLevel < id + 1) {
        this.progress.unlockedLevel = id + 1;
      }
      saveProgress(this.progress);
      this._hideBanner();

      if (this.levelCfg.isBoss) {
        dom.vicScore.textContent = this.score.toLocaleString();
        dom.vicAccuracy.textContent = `${acc}%`;
        dom.vicMaxCombo.textContent = `${this.maxCombo}x`;
        dom.vicLives.textContent = `${this.lives} / 3`;
        this._setState(GAME_STATES.FINAL_VICTORY);
      } else {
        dom.completeTitle.textContent = `LEVEL ${id} COMPLETED`;
        dom.completeSubtitle.textContent = `${this.levelCfg.name} — Sector ${id + 1} Unlocked!`;
        dom.resScore.textContent = this.score.toLocaleString();
        dom.resAccuracy.textContent = `${acc}%`;
        dom.resMaxCombo.textContent = `${this.maxCombo}x`;
        dom.resLives.textContent = `${this.lives} / 3`;
        dom.btnNextLevel.style.display = id < 5 ? 'inline-block' : 'none';
        this._setState(GAME_STATES.LEVEL_COMPLETED);
      }
    }

    _triggerGameOver(reason) {
      this.enemies = [];
      this.sound.playGameOver();
      this._hideBanner();

      const id = this.levelCfg.id;
      if (this.score > (this.progress.bestScores[id] || 0)) {
        this.progress.bestScores[id] = this.score;
        saveProgress(this.progress);
      }

      dom.gameOverReason.textContent = reason;
      dom.goScore.textContent = this.score.toLocaleString();
      dom.goAccuracy.textContent = `${this.getAccuracy()}%`;
      dom.goMaxCombo.textContent = `${this.maxCombo}x`;
      dom.goDestroyed.textContent = String(this.destroyedCount);
      this._setState(GAME_STATES.GAME_OVER);
    }

    /* =========================================================================
     * HUD UPDATES
     * ========================================================================= */
    _updateHud() {
      const cfg = this.levelCfg;
      const acc = this.getAccuracy();
      const best = Math.max(this.score, this.progress.bestScores[cfg.id] || 0);

      const shownScore = this.state === GAME_STATES.PLAYING ? this.displayedScore : this.score;
      dom.hudScore.textContent = shownScore.toLocaleString();
      dom.hudScore.classList.toggle('bump', this.scoreBumpTimer > 0);
      dom.hudBestScore.textContent = best.toLocaleString();
      dom.hudAccuracy.textContent = `${acc}%`;
      dom.hudAccuracy.classList.toggle('warn', this.state === GAME_STATES.PLAYING && acc < cfg.minAccuracy);
      dom.hudBpm.textContent = String(Math.round(this.currentBpm));

      // Format MM:SS
      const secs = Math.ceil(this.timeRemaining);
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      dom.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      dom.hudTimer.classList.toggle('urgent', this.state === GAME_STATES.PLAYING && this.timeRemaining > 0 && this.timeRemaining <= 10);

      // Lives pips
      const pips = dom.hudLives.querySelectorAll('.life-pip');
      pips.forEach((pip, i) => pip.classList.toggle('active', i < this.lives));
      dom.hudLives.setAttribute('aria-label', `${this.lives} lives remaining`);

      // Combo & multiplier display
      dom.hudCombo.textContent = `${this.combo}x`;
      dom.hudCombo.classList.toggle('hot', this.combo >= 8);
      dom.hudCombo.classList.toggle('surge', this.comboMilestoneTimer > 0.65);
      const multLabel = this.getComboMultiplier().toFixed(2).replace(/\.00$/, '.0');
      dom.hudMultiplier.textContent = `${multLabel}x`;

      // Objectives tracker pills
      const pills = [];
      if (cfg.isBoss && this.boss) {
        const hits = this.boss.maxHp - this.boss.hp;
        pills.push({ text: `BOSS HITS: ${hits}/${this.boss.maxHp}`, done: this.boss.hp <= 0 });
        pills.push({ text: `PHASE ${this.boss.phase}/3`, done: false });
      } else {
        pills.push({
          text: `OBJECTS: ${Math.min(this.destroyedCount, cfg.targetKills)}/${cfg.targetKills}`,
          done: this.destroyedCount >= cfg.targetKills
        });
        if (cfg.minCombo > 0) {
          pills.push({
            text: `MAX COMBO: ${Math.min(this.maxCombo, cfg.minCombo)}/${cfg.minCombo}`,
            done: this.maxCombo >= cfg.minCombo
          });
        }
        pills.push({
          text: `ACCURACY: ${acc}% (≥${cfg.minAccuracy}%)`,
          done: acc >= cfg.minAccuracy
        });
        if (cfg.minCombo > 0) {
          pills.push({
            text: `MAX COMBO: ${Math.min(this.maxCombo, cfg.minCombo)}/${cfg.minCombo}x`,
            done: this.maxCombo >= cfg.minCombo
          });
        }
        if (cfg.id === 1) {
          const tutDone = this.destroyedCount >= cfg.targetKills && acc >= cfg.minAccuracy;
          pills.push({
            text: `TUTORIAL: ${tutDone ? 'COMPLETE' : 'TRAINING'}`,
            done: tutDone
          });
        }
        if (cfg.surviveTimer) {
          pills.push({
            text: `SURVIVE STORM`,
            done: this.timeRemaining <= 0 && this.lives > 0
          });
        }
      }

      dom.hudObjectives.innerHTML = pills
        .map((p) => `<span class="obj-pill ${p.done ? 'done' : ''}">${p.text}</span>`)
        .join('');
    }

    /* =========================================================================
     * CANVAS RENDERING
     * ========================================================================= */
    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const pal = this.levelCfg.palette;
      const cx = this.viewW / 2;
      const cy = this.viewH / 2;

      // Arena backdrop gradient
      const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(this.viewW, this.viewH) * 0.72);
      bgGrad.addColorStop(0, this.blackoutTimer > 0 ? '#020308' : pal.bgInner);
      bgGrad.addColorStop(1, pal.bgOuter);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Apply camera shake & logical scaling centered at (cx, cy)
      const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      ctx.translate(cx + shakeX, cy + shakeY);
      ctx.scale(this.scale, this.scale);

      const isBlackout = this.blackoutTimer > 0;

      // Ambient stars & cyber grid (dimmed during blackout)
      this._drawBackgroundGrid(ctx, pal, isBlackout);

      // Pulsating outer arena border
      this._drawArenaBorder(ctx, pal, isBlackout);

      // Rotating hazards (Level 3 / Boss) & Moving Lasers (Level 4 / Boss)
      if (!isBlackout) {
        this._drawHazards(ctx);
      }

      // Rhythm Target Ring & Sweeper around player core
      this._drawTargetZone(ctx, pal);

      // Level 1 animated timing tutorial hint
      if (this.state === GAME_STATES.PLAYING && this.levelCfg.id === 1 && this.destroyedCount < 4) {
        this._drawLevel1Guide(ctx);
      }

      // Shockwaves
      for (const sw of this.shockwaves) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.cx || 0, sw.cy || 0, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = sw.lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      // Hazard disruption pulses (Level 2)
      for (const hp of this.hazardPulses) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, hp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = hp.color;
        ctx.globalAlpha = Math.max(0, hp.alpha);
        ctx.lineWidth = 6;
        ctx.shadowColor = hp.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      // Hit Flares (glowing additive flash on impact)
      for (const hf of this.hitFlares) {
        const t = Math.max(0, hf.life / hf.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(hf.x, hf.y, 0, hf.x, hf.y, hf.radius * (1.25 - t * 0.25));
        grad.addColorStop(0, `rgba(255, 255, 255, ${t * 0.9})`);
        grad.addColorStop(0.35, hf.color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = t;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(hf.x, hf.y, hf.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Beams (inner white core + outer neon glow)
      for (const b of this.beams) {
        const t = Math.max(0, b.life / b.maxLife);
        ctx.save();
        ctx.globalAlpha = t;
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 6 * t + 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * t;
        ctx.stroke();
        ctx.restore();
      }

      // Incoming enemies
      this._drawEnemies(ctx);

      // Level 5 Boss
      if (this.boss && !this.levelEnding) {
        this._drawBoss(ctx);
      }

      // Player Energy Core
      this._drawPlayerCore(ctx, pal);

      // Geometric Shatter Shards
      for (const sh of this.shards) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sh.life / sh.maxLife);
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.shadowColor = sh.color;
        ctx.shadowBlur = 12;
        this._drawPolygon(ctx, 0, 0, sh.size, sh.sides);
        ctx.fill();
        ctx.restore();
      }

      // Particles
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating Score / Feedback Texts
      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = '800 17px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = ft.color;
        ctx.shadowBlur = 12;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Styled Judgment Callout Badge & Combo Milestone Banner
      this._drawJudgmentAndMilestone(ctx);

      ctx.restore();

      // Red damage screen vignette
      if (this.damageFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 46, 95, ${this.damageFlash * 0.28})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        ctx.restore();
      }

      // Smooth Level Start Transition Veil
      if (this.transitionAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(4, 9, 24, ${this.transitionAlpha * 0.9})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        const rad = (1 - this.transitionAlpha) * Math.max(this.viewW, this.viewH) * 0.7;
        ctx.strokeStyle = pal.ring;
        ctx.globalAlpha = this.transitionAlpha;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(10, rad), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawBackgroundGrid(ctx, pal, isBlackout) {
      ctx.save();
      const alphaMul = isBlackout ? 0.12 : 1;

      // Ambient stars with gentle twinkle
      for (const s of this.stars) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.levelTime * 2.2 + s.x * 0.05);
        ctx.fillStyle = `rgba(186, 230, 253, ${s.alpha * twinkle * alphaMul})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!isBlackout) {
        // Polar arena rings & radial lines
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let r = 140; r <= ARENA.SPAWN_RADIUS; r += 62) {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * ARENA.TARGET_RADIUS, Math.sin(a) * ARENA.TARGET_RADIUS);
          ctx.lineTo(Math.cos(a) * ARENA.BORDER_RADIUS, Math.sin(a) * ARENA.BORDER_RADIUS);
          ctx.stroke();
        }

        // Beat-reactive perimeter equalizer ticks
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.32 + this.beatPulse * 0.45;
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI * 2) / 24 + this.levelTime * 0.08;
          const r1 = ARENA.BORDER_RADIUS + 5;
          const r2 = r1 + 5 + this.beatPulse * (i % 2 === 0 ? 11 : 6);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawArenaBorder(ctx, pal, isBlackout) {
      ctx.save();
      const pulse = this.beatPulse * 5;
      const borderColor = this.disruptionTimer > 0 ? '#a855f7' : pal.ring;
      ctx.strokeStyle = borderColor;
      ctx.globalAlpha = isBlackout ? 0.25 : 0.55 + this.beatPulse * 0.4;
      ctx.lineWidth = 2.5 + this.beatPulse * 2.5;
      ctx.shadowColor = borderColor;
      ctx.shadowBlur = 14 + pulse * 2;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA.BORDER_RADIUS + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawHazards(ctx) {
      // Rotating neon hazard arcs (Level 3 & Boss Phase 2+)
      for (const rot of this.rotators) {
        ctx.save();
        ctx.strokeStyle = rot.color;
        ctx.lineWidth = 5;
        ctx.shadowColor = rot.color;
        ctx.shadowBlur = 14;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(0, 0, rot.radius, rot.angle, rot.angle + rot.span);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (const endAngle of [rot.angle, rot.angle + rot.span]) {
          ctx.beginPath();
          ctx.arc(Math.cos(endAngle) * rot.radius, Math.sin(endAngle) * rot.radius, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Moving electric lasers (Level 4 & Boss Phase 3)
      for (const laser of this.lasers) {
        ctx.save();
        const x1 = Math.cos(laser.angle) * (ARENA.TARGET_RADIUS + 26);
        const y1 = Math.sin(laser.angle) * (ARENA.TARGET_RADIUS + 26);
        const x2 = Math.cos(laser.angle) * ARENA.BORDER_RADIUS;
        const y2 = Math.sin(laser.angle) * ARENA.BORDER_RADIUS;
        ctx.strokeStyle = '#ff2e93';
        ctx.shadowColor = '#ff2e93';
        ctx.shadowBlur = 14;
        ctx.lineWidth = laser.width + this.beatPulse * 1.5;
        ctx.globalAlpha = 0.45 + this.beatPulse * 0.35;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.75 + this.beatPulse * 0.25;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.fillStyle = '#ff2e93';
        ctx.beginPath();
        ctx.arc(x2, y2, 4.5 + this.beatPulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawTargetZone(ctx, pal) {
      const windows = this.getTimingWindows();
      // Check if ANY real enemy is currently inside the active hit window
      let enemyInGood = false;
      let enemyInPerfect = false;
      const activeArcs = [];
      for (const e of this.enemies) {
        if (e.isFake) continue;
        const diff = Math.abs(this.levelTime - e.targetTime);
        if (diff <= windows.perfect) {
          enemyInPerfect = true;
          activeArcs.push({ angle: e.angle, color: '#22ffa8' });
        } else if (diff <= windows.good) {
          enemyInGood = true;
          activeArcs.push({ angle: e.angle, color: '#22f3ff' });
        }
      }

      ctx.save();
      const glitchOffset = this.missGlitchTimer > 0 ? Math.sin(this.levelTime * 75) * 4 * this.missGlitchTimer : 0;
      ctx.translate(glitchOffset, 0);

      const ringColor =
        this.attackRingFlash > 0.1
          ? this.attackRingColor
          : enemyInPerfect
          ? '#22ffa8'
          : enemyInGood
          ? '#22f3ff'
          : this.disruptionTimer > 0
          ? '#a855f7'
          : pal.ring;

      // Soft target band showing allowed timing margin
      ctx.beginPath();
      ctx.arc(0, 0, ARENA.TARGET_RADIUS, 0, Math.PI * 2);
      ctx.strokeStyle = this.missGlitchTimer > 0.2 ? 'rgba(255, 59, 92, 0.25)' : 'rgba(34, 243, 255, 0.14)';
      ctx.lineWidth = 18;
      ctx.stroke();

      // Inner Precision Ring
      ctx.beginPath();
      ctx.arc(0, 0, ARENA.TARGET_RADIUS - 11, 0, Math.PI * 2);
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Main crisp target ring
      ctx.beginPath();
      ctx.arc(0, 0, ARENA.TARGET_RADIUS + this.beatPulse * 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = enemyInPerfect || this.attackRingFlash > 0.1 ? 4.2 : 2.6;
      ctx.shadowColor = ringColor;
      ctx.shadowBlur = enemyInPerfect ? 24 : 12;
      ctx.stroke();

      // Directional lane arc highlights when an enemy is inside the timing zone
      for (const arc of activeArcs) {
        ctx.beginPath();
        ctx.arc(0, 0, ARENA.TARGET_RADIUS + this.beatPulse * 2.5, arc.angle - 0.28, arc.angle + 0.28);
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 6;
        ctx.shadowColor = arc.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
      }

      // Rotating Beat Sweeper Indicator around the Target Ring
      const sx = Math.cos(this.sweeperAngle) * ARENA.TARGET_RADIUS;
      const sy = Math.sin(this.sweeperAngle) * ARENA.TARGET_RADIUS;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#22f3ff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.4 + this.beatPulse * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 4-Beat Bar Pips below the target ring (downbeat feedback)
      if (this.state === GAME_STATES.PLAYING) {
        const activeBeat = this.beatCount % 4;
        for (let i = 0; i < 4; i++) {
          const px = (i - 1.5) * 14;
          const py = ARENA.TARGET_RADIUS + 20;
          const isCurrent = i === activeBeat;
          ctx.beginPath();
          ctx.arc(px, py, isCurrent ? 3.8 + this.beatPulse * 1.4 : 2.3, 0, Math.PI * 2);
          ctx.fillStyle = isCurrent ? (i === 0 ? '#fbbf24' : '#22f3ff') : 'rgba(148, 163, 184, 0.35)';
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawLevel1Guide(ctx) {
      const windows = this.getTimingWindows();
      const ready = this.enemies.some((e) => !e.isFake && Math.abs(this.levelTime - e.targetTime) <= windows.good);
      ctx.save();
      ctx.font = '700 13px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = ready ? '#22ffa8' : '#93c5fd';
      ctx.shadowColor = ready ? '#22ffa8' : '#3b82f6';
      ctx.shadowBlur = 10;
      ctx.fillText(
        ready ? '⚡ STRIKE NOW! (SPACE / CLICK)' : 'WAIT FOR ENEMY TO REACH THE CYAN RING',
        0,
        142
      );
      ctx.restore();
    }

    _drawEnemies(ctx) {
      const windows = this.getTimingWindows();

      for (const e of this.enemies) {
        const x = Math.cos(e.angle) * e.radius;
        const y = Math.sin(e.angle) * e.radius;
        const diff = Math.abs(this.levelTime - e.targetTime);
        const inPerfect = !e.isFake && diff <= windows.perfect;
        const inGood = !e.isFake && diff <= windows.good;
        const progress = Math.min(1, Math.max(0, (this.levelTime - e.spawnTime) / e.travelSec));
        const rawSpawn = Math.min(1, Math.max(0, (this.levelTime - e.spawnTime) / 0.26));
        const spawnScale = 0.25 + 0.75 * (1 - Math.pow(1 - rawSpawn, 3));

        ctx.save();

        // Approach lane guide line + target-ring landing node
        if (this.blackoutTimer <= 0 && !e.isFake) {
          const tx = Math.cos(e.angle) * ARENA.TARGET_RADIUS;
          const ty = Math.sin(e.angle) * ARENA.TARGET_RADIUS;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tx, ty);
          ctx.strokeStyle = inGood ? 'rgba(34, 243, 255, 0.55)' : 'rgba(148, 163, 184, 0.18)';
          ctx.lineWidth = inGood ? 2.4 : 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tx, ty, inPerfect ? 6 : inGood ? 5 : 3.2, 0, Math.PI * 2);
          ctx.fillStyle = inPerfect ? '#22ffa8' : inGood ? '#22f3ff' : 'rgba(148, 163, 184, 0.45)';
          ctx.globalAlpha = (inGood ? 0.95 : 0.55) * rawSpawn;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Shrinking timing cue ring around each enemy
        const cueRadius = e.style.size + (1 - progress) * 28;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(e.style.size + 2, cueRadius) * spawnScale, 0, Math.PI * 2);
        if (e.isFake) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#ff5c8a';
          ctx.globalAlpha = (0.45 + Math.sin(this.levelTime * 28) * 0.35) * rawSpawn;
        } else {
          ctx.strokeStyle = inPerfect ? '#22ffa8' : inGood ? '#22f3ff' : e.style.color;
          ctx.globalAlpha = (inGood ? 0.95 : 0.55) * rawSpawn;
        }
        ctx.lineWidth = inGood ? 2.8 : 1.6;
        ctx.stroke();
        ctx.setLineDash([]);

        // Enemy geometric body with smooth spawn scale-in
        ctx.translate(x, y);
        ctx.scale(spawnScale, spawnScale);
        ctx.rotate(e.rot);
        ctx.globalAlpha = (e.isFake ? 0.55 : 1) * rawSpawn;
        ctx.fillStyle = e.isFake ? 'rgba(255, 92, 138, 0.22)' : 'rgba(10, 18, 40, 0.88)';
        ctx.strokeStyle = inPerfect ? '#22ffa8' : e.style.color;
        ctx.shadowColor = e.style.glow;
        ctx.shadowBlur = inGood ? 22 : 12;
        ctx.lineWidth = 2.6;

        this._drawPolygon(ctx, 0, 0, e.style.size, e.style.sides);
        ctx.fill();
        ctx.stroke();

        if (inGood && !e.isFake) {
          ctx.beginPath();
          ctx.arc(0, 0, e.style.size * 0.34, 0, Math.PI * 2);
          ctx.fillStyle = inPerfect ? '#22ffa8' : '#22f3ff';
          ctx.fill();
        }

        // Fake glitch marker
        if (e.isFake) {
          ctx.rotate(-e.rot);
          ctx.font = '800 11px Orbitron, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fda4af';
          ctx.fillText('✕', 0, 1);
        }

        ctx.restore();
      }
    }

    _drawBoss(ctx) {
      const b = this.boss;
      ctx.save();
      ctx.translate(b.x, b.y - b.recoil);

      const phaseColor = b.phase === 1 ? '#fbbf24' : b.phase === 2 ? '#ff2e93' : '#22f3ff';
      const bodyColor = b.hitFlash > 0.2 ? '#ffffff' : phaseColor;

      // Outer rotating shield ring
      ctx.save();
      ctx.rotate(b.rotAngle);
      ctx.strokeStyle = phaseColor;
      ctx.shadowColor = phaseColor;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const start = i * (Math.PI / 2) + 0.18;
        ctx.beginPath();
        ctx.arc(0, 0, 52 + this.beatPulse * 4, start, start + Math.PI / 2 - 0.36);
        ctx.stroke();
      }
      ctx.restore();

      // Boss main octagram/hexagon core
      ctx.save();
      ctx.rotate(-b.rotAngle * 0.6);
      ctx.fillStyle = b.hitFlash > 0.2 ? 'rgba(255,255,255,0.45)' : 'rgba(22, 8, 34, 0.92)';
      ctx.strokeStyle = bodyColor;
      ctx.shadowColor = bodyColor;
      ctx.shadowBlur = 24;
      ctx.lineWidth = 3.5;
      this._drawPolygon(ctx, 0, 0, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Inner pulsing eye
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, 11 + this.beatPulse * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Boss Wing Cannons & Firing Flash
      const flash = b.cannonFlash || 0;
      [-46, 46].forEach((cxOff) => {
        ctx.save();
        ctx.translate(cxOff, 14);
        ctx.fillStyle = flash > 0.2 ? '#ffffff' : 'rgba(30, 14, 48, 0.95)';
        ctx.strokeStyle = phaseColor;
        ctx.shadowColor = phaseColor;
        ctx.shadowBlur = 12 + flash * 16;
        ctx.lineWidth = 2.2;
        this._drawPolygon(ctx, 0, 0, 10 + flash * 3, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      if (flash > 0.1) {
        ctx.save();
        ctx.globalAlpha = flash * 0.6;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 44 + (1 - flash) * 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Boss Name & Health Bar
      const barW = 220;
      const barH = 11;
      const barY = -74;
      ctx.fillStyle = 'rgba(6, 10, 24, 0.9)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-barW / 2, barY, barW, barH);
      ctx.strokeRect(-barW / 2, barY, barW, barH);

      const hpRatio = Math.max(0, b.hp / b.maxHp);
      const hpGrad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
      hpGrad.addColorStop(0, '#ff2e93');
      hpGrad.addColorStop(1, '#fbbf24');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(-barW / 2 + 2, barY + 2, Math.max(0, (barW - 4) * hpRatio), barH - 4);

      ctx.font = '800 11px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`${b.name}  [${b.hp}/${b.maxHp} HP]`, 0, barY - 7);

      ctx.restore();
    }

    _drawJudgmentAndMilestone(ctx) {
      if (this.shieldActive) {
        ctx.save();
        ctx.strokeStyle = '#22f3ff';
        ctx.shadowColor = '#22f3ff';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.levelTime * 28;
        ctx.beginPath();
        ctx.arc(0, 0, ARENA.CORE_RADIUS + 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.judgmentToast) {
        const jt = this.judgmentToast;
        const t = Math.max(0, jt.life / jt.maxLife);
        const age = 1 - t;
        const pop = age < 0.18
          ? 0.75 + (age / 0.18) * 0.42
          : 1 + Math.sin(age * Math.PI) * 0.1;
        const driftY = age * -8;
        ctx.save();
        ctx.translate(0, 174 + driftY);
        ctx.scale(pop, pop);
        ctx.globalAlpha = Math.min(1, t * 1.6);

        ctx.fillStyle = 'rgba(4, 9, 24, 0.65)';
        ctx.beginPath();
        ctx.roundRect(-84, -22, 168, 46, 10);
        ctx.fill();

        ctx.font = '900 22px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = jt.color;
        ctx.shadowColor = jt.color;
        ctx.shadowBlur = 16;
        ctx.fillText(jt.label, 0, 0);
        ctx.font = '700 11px Orbitron, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.shadowBlur = 6;
        ctx.fillText(jt.subtext, 0, 17);
        ctx.restore();
      }

      if (this.timingMeter) {
        const tm = this.timingMeter;
        const alpha = Math.min(1, (tm.life / tm.maxLife) * 1.5);
        const barW = 148;
        const barH = 6;
        const halfW = barW / 2;
        const perfRatio = Math.min(1, tm.perfectWindow / tm.maxWindow);
        const norm = Math.max(-1, Math.min(1, tm.signedDiff / tm.maxWindow));
        const markerX = norm * halfW;
        const markerColor = tm.isPerfect ? '#22ffa8' : (tm.signedDiff < 0 ? '#38bdf8' : '#f59e0b');

        ctx.save();
        ctx.translate(0, 204);
        ctx.globalAlpha = alpha;

        // Track background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-halfW, -barH / 2, barW, barH, 3);
        ctx.fill();
        ctx.stroke();

        // Perfect center zone
        ctx.fillStyle = 'rgba(34, 255, 168, 0.25)';
        ctx.fillRect(-halfW * perfRatio, -barH / 2 + 1, barW * perfRatio, barH - 2);

        // Center 0ms tick
        ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.fillRect(-0.5, -barH / 2 - 2, 1, barH + 4);

        // Hit timing needle
        ctx.fillStyle = markerColor;
        ctx.shadowColor = markerColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(markerX - 2, -barH / 2 - 3, 4, barH + 6, 2);
        ctx.fill();

        // EARLY / LATE labels
        ctx.shadowBlur = 0;
        ctx.font = '700 8px Orbitron, sans-serif';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.textAlign = 'right';
        ctx.fillText('EARLY', -halfW - 6, 3);
        ctx.textAlign = 'left';
        ctx.fillText('LATE', halfW + 6, 3);
        ctx.restore();
      }

      if (this.comboMilestoneTimer > 0) {
        const t = Math.min(1, this.comboMilestoneTimer * 1.4);
        ctx.save();
        ctx.globalAlpha = t;
        ctx.font = '900 17px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 18;
        ctx.fillText(this.comboMilestoneText, 0, -138 - (1 - t) * 14);
        ctx.restore();
      }
    }

    _drawPlayerCore(ctx, pal) {
      ctx.save();
      const pulse = this.beatPulse * 4.5;
      const coreColor = this.damageFlash > 0.2 ? '#ff3b5c' : pal.ring;

      // Outer energy aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, ARENA.CORE_RADIUS + 18 + pulse);
      aura.addColorStop(0, 'rgba(34, 243, 255, 0.85)');
      aura.addColorStop(0.55, 'rgba(59, 130, 246, 0.28)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA.CORE_RADIUS + 18 + pulse, 0, Math.PI * 2);
      ctx.fill();

      // Core hexagon
      ctx.rotate(this.levelTime * 0.7);
      ctx.fillStyle = '#081533';
      ctx.strokeStyle = coreColor;
      ctx.shadowColor = coreColor;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      this._drawPolygon(ctx, 0, 0, ARENA.CORE_RADIUS + pulse * 0.4, 6);
      ctx.fill();
      ctx.stroke();

      // Center jewel
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 7 + this.beatPulse * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPolygon(ctx, x, y, radius, sides) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides - Math.PI / 2;
        const px = x + Math.cos(a) * radius;
        const py = y + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  // Boot the game once DOM is ready
  window.addEventListener('DOMContentLoaded', () => {
    window.__beatBreaker = new BeatBreakerGame();
  });
})();
