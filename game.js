
(function () {
  "use strict";

  const CONFIG = {
    width: 1280,
    height: 720,
    arenaWidth: 2600,
    arenaHeight: 2600,
    bpm: 120,
    loopBeats: 16,
    noteTravelTime: 2.3,
    perfectWindow: 0.07,
    goodWindow: 0.16,
    missWindow: 0.3,
    levelChoices: 3,
    runDuration: 20 * 60,
    comboPulseThreshold: 6,
    clusterWindow: 0.065,
    holdPulseInterval: 0.26,

    maxSimultaneousPressNotes: 2,
  };

  CONFIG.beatDuration = 60 / CONFIG.bpm;
  CONFIG.loopDuration = CONFIG.loopBeats * CONFIG.beatDuration;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = CONFIG.width * DPR;
  canvas.height = CONFIG.height * DPR;
  ctx.scale(DPR, DPR);

  const WEAPONS = {
    kickCannon: {
      id: "kickCannon",
      name: "Kick Cannon",
      icon: "K",
      aimMode: "auto",
      color: "#ff7b54",
      stemName: "Low tom pulse",
      baseDamage: 16,
      projectileSpeed: 560,
      projectileRadius: 10,
      knockback: 85,
      pitch: 110,
      description: "Auto-aiming shells on the downbeats.",
    },
    snareShards: {
      id: "snareShards",
      name: "Snare Shards",
      icon: "S",
      aimMode: "auto",
      color: "#4ac6ff",
      stemName: "Noise crackle",
      baseDamage: 11,
      projectileSpeed: 620,
      projectileRadius: 7,
      knockback: 60,
      pitch: 220,
      description: "Three sharp fragments that fan out through swarms.",
    },
    leadLance: {
      id: "leadLance",
      name: "Lead Lance",
      icon: "L",
      aimMode: "directional",
      color: "#f3d15f",
      stemName: "Saw lead stab",
      baseDamage: 26,
      beamLength: 240,
      beamWidth: 20,
      knockback: 120,
      pitch: 392,
      description: "Piercing beam aimed with your mouse reticle.",
    },
    bassBomb: {
      id: "bassBomb",
      name: "Bass Bomb",
      icon: "B",
      aimMode: "directional",
      color: "#9f7dff",
      stemName: "Sub drop hit",
      baseDamage: 34,
      projectileSpeed: 320,
      projectileRadius: 13,
      explosionRadius: 108,
      knockback: 150,
      pitch: 58,
      description: "Slow explosive shots aimed with your mouse reticle.",
    },
  };

  const RELICS = {
    neonMetronome: {
      id: "neonMetronome",
      name: "Neon Metronome",
      type: "rhythm",
      color: "#52f0be",
      maxRank: 3,
      lines: ["+12ms perfect window.", "+24ms perfect window.", "+40ms perfect window."],
    },
    echoBloom: {
      id: "echoBloom",
      name: "Echo Bloom",
      type: "rhythm",
      color: "#7fe2ff",
      maxRank: 3,
      lines: [
        "Perfect hits release a small shockwave.",
        "Shockwave damage and radius increase.",
        "Shockwaves hit harder and farther.",
      ],
    },
    comboCapacitor: {
      id: "comboCapacitor",
      name: "Combo Capacitor",
      type: "rhythm",
      color: "#ffc857",
      maxRank: 3,
      lines: [
        "Every 6 streaked hits trigger 3s of overdrive.",
        "Overdrive grows stronger and lasts longer.",
        "Overdrive becomes a major power spike.",
      ],
    },
    beatRefund: {
      id: "beatRefund",
      name: "Beat Refund",
      type: "rhythm",
      color: "#ff8ec7",
      maxRank: 3,
      lines: [
        "Perfect hits store 1 refund charge.",
        "Store up to 2 refund charges.",
        "Store up to 3 refund charges.",
      ],
    },
    runnersChorus: {
      id: "runnersChorus",
      name: "Runner's Chorus",
      type: "combat",
      color: "#8be26b",
      maxRank: 3,
      lines: ["+8% move speed.", "+12% more move speed.", "+18% more move speed."],
    },
    ironChorus: {
      id: "ironChorus",
      name: "Iron Chorus",
      type: "combat",
      color: "#ff9a76",
      maxRank: 3,
      lines: ["+25 max health and heal 10.", "+40 max health and heal 14.", "+60 max health and heal 18."],
    },
    magnetTape: {
      id: "magnetTape",
      name: "Magnet Tape",
      type: "combat",
      color: "#8db7ff",
      maxRank: 3,
      lines: ["+45 pickup radius.", "+80 pickup radius.", "+130 pickup radius."],
    },
    harmonicCore: {
      id: "harmonicCore",
      name: "Harmonic Core",
      type: "combat",
      color: "#ffd1f3",
      maxRank: 3,
      lines: ["+10% damage and +5% area.", "+18% damage and +10% area.", "+28% damage and +15% area."],
    },
  };

  const ENEMIES = {
    drone: { id: "drone", name: "Drone", hp: 22, speed: 76, radius: 14, damage: 7, xp: 10, color: "#f4667e", cost: 1 },
    skitter: { id: "skitter", name: "Skitter", hp: 18, speed: 108, radius: 12, damage: 6, xp: 12, color: "#65e7b8", cost: 1.2 },
    brute: { id: "brute", name: "Brute", hp: 48, speed: 56, radius: 22, damage: 11, xp: 20, color: "#f2a85e", cost: 2.1 },
  };


  const MAPS = {
    neonCircuit: {
      id: "neonCircuit",
      name: "Neon Circuit",
      phases: [
        {
          name: "Phase I",
          duration: 80,
          spawnBase: 0.62,
          spawnRamp: 0.5,
          bossAddRate: 0.24,
          eliteInterval: 42,
          combatLoopStage: 0,
          bossLoopStage: 1,
          transitionAt: 0.68,
        },
        {
          name: "Phase II",
          duration: 95,
          spawnBase: 1.15,
          spawnRamp: 0.66,
          bossAddRate: 0.33,
          eliteInterval: 31,
          combatLoopStage: 1,
          bossLoopStage: 2,
          transitionAt: 0.64,
        },
        {
          name: "Phase III",
          duration: 115,
          spawnBase: 1.92,
          spawnRamp: 0.78,
          bossAddRate: 0.44,
          eliteInterval: 24,
          combatLoopStage: 2,
          bossLoopStage: 3,
          transitionAt: 0.6,
        },
      ],
      loopStages: {
        combat: [
          { kicks: [0, 8], hats: [4, 12], root: 146.83, label: "Sparse Drift" },
          { kicks: [0, 6, 8, 14], hats: [2, 4, 10, 12], root: 155.56, label: "Push Groove" },
          { kicks: [0, 4, 8, 12, 15], hats: [1, 3, 5, 9, 11, 13], root: 164.81, label: "Pressure Drive" },
          { kicks: [0, 3, 6, 8, 11, 14], hats: [1, 2, 4, 5, 7, 9, 10, 12, 13, 15], root: 174.61, label: "Overload Grid" },
        ],
        boss: [
          { kicks: [0, 4, 8, 12], hats: [2, 6, 10, 14], root: 155.56, label: "Boss Entry" },
          { kicks: [0, 3, 6, 8, 11, 14], hats: [1, 2, 4, 5, 7, 9, 10, 12, 13, 15], root: 164.81, label: "Boss Duel" },
          { kicks: [0, 2, 4, 6, 8, 10, 12, 14], hats: [1, 3, 5, 7, 9, 11, 13, 15], root: 174.61, label: "Boss Fury" },
          { kicks: [0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15], hats: [1, 4, 7, 10, 13], root: 196.0, label: "Boss Finale" },
        ],
      },
    },
  };

  const NOTE_ICONS = {
    tap: null,
    accent: "!",
    holdStart: "H",
    release: "R",
    doubleTap: "2",
  };

  const TITLE_LINES = [
    "Rhythm Survivors",
    "Move with WASD. Hit Space as notes cross the center ring.",
    "Directional weapons now aim with your mouse reticle.",
    "Hold and Double Tap notes add two-step rhythm decisions.",
    "Press Enter or click to drop into the groove.",
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function normalize(x, y, fallbackX, fallbackY) {
    const mag = Math.hypot(x, y);
    if (mag < 0.0001) return { x: fallbackX, y: fallbackY };
    return { x: x / mag, y: y / mag };
  }

  function rounded(value) {
    return Math.round(value * 100) / 100;
  }

  function segmentDistance(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) return Math.hypot(point.x - start.x, point.y - start.y);
    let t = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq;
    t = clamp(t, 0, 1);
    const cx = start.x + dx * t;
    const cy = start.y + dy * t;
    return Math.hypot(point.x - cx, point.y - cy);
  }

  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      let m = Math.imul(t ^ (t >>> 15), 1 | t);
      m ^= m + Math.imul(m ^ (m >>> 7), 61 | m);
      return ((m ^ (m >>> 14)) >>> 0) / 4294967296;
    };
  }

  class AudioEngine {
    constructor(game) {
      this.game = game;
      this.context = null;
      this.master = null;
      this.music = null;
      this.offset = 0;
      this.scheduledUntil = 0;
      this.eventKeys = new Set();
      this.ready = false;
    }

    ensureStarted() {
      if (this.ready) {
        if (this.context && this.context.state === "suspended") {
          this.context.resume();
          this.sync();
        }
        return;
      }
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      this.context = new AudioCtor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.18;
      this.music = this.context.createGain();
      this.music.gain.value = 1;
      this.music.connect(this.master);
      this.master.connect(this.context.destination);
      this.ready = true;
      this.sync();
    }

    sync() {
      if (!this.context) return;
      this.offset = this.context.currentTime - this.game.state.time;
      this.scheduledUntil = this.game.state.time;
      this.eventKeys.clear();
    }

    suspend() {
      if (this.context && this.context.state === "running") this.context.suspend();
    }

    update() {
      if (!this.context || this.context.state !== "running") return;
      if (this.game.manualAdvance) return;
      const state = this.game.state;
      if (state.mode !== "playing") return;
      if (this.scheduledUntil < state.time - 0.2) this.sync();
      const target = state.time + 0.35;
      this.scheduleRange(this.scheduledUntil, target);
      this.scheduledUntil = target;
    }

    scheduleRange(startTime, endTime) {
      const startLoop = Math.floor(startTime / CONFIG.loopDuration) - 1;
      const endLoop = Math.floor(endTime / CONFIG.loopDuration) + 1;
      for (let loop = startLoop; loop <= endLoop; loop += 1) {
        this.scheduleBase(loop, startTime, endTime);
      }

      for (const note of this.game.state.notes) {
        if (note.hitTime < startTime || note.hitTime >= endTime) continue;
        if (note.type === "release") continue;
        const def = WEAPONS[note.weaponId];
        if (!def) continue;
        this.scheduleWeaponStem(def, note.hitTime, note.type);
      }
    }

    scheduleBase(loopIndex, startTime, endTime) {
      const loopStart = loopIndex * CONFIG.loopDuration;
      const arrangement = this.game.getArrangementIntensity();
      const remixProfile = this.game.getRemixProfile(loopIndex);
      const loopPattern = this.game.getMainLoopPattern(loopIndex);
      let kickTimes = loopPattern.kicks.slice();
      let hatTimes = loopPattern.hats.slice();

      const addBeat = (bucket, beat) => {
        if (beat < 0 || beat >= CONFIG.loopBeats) return;
        if (!bucket.some((value) => Math.abs(value - beat) < 0.001)) bucket.push(beat);
      };

      if (arrangement >= 1) {
        [2, 6, 10, 14].forEach((beat) => addBeat(hatTimes, beat));
      }
      if (arrangement >= 2) {
        [7, 15].forEach((beat) => addBeat(kickTimes, beat));
      }
      if (arrangement >= 3) {
        [1, 5, 9, 13].forEach((beat) => addBeat(hatTimes, beat));
      }

      if (remixProfile === "overdrive") {
        [3, 11].forEach((beat) => addBeat(kickTimes, beat));
        [1, 5, 9, 13].forEach((beat) => addBeat(hatTimes, beat));
      } else if (remixProfile === "burst") {
        [15.25].forEach((beat) => addBeat(kickTimes, beat));
        [14.5, 15].forEach((beat) => addBeat(hatTimes, beat));
      } else if (remixProfile === "elite") {
        addBeat(kickTimes, 7);
        [7.5, 15.5].forEach((beat) => addBeat(hatTimes, beat));
      } else if (remixProfile === "bossIntro") {
        [2, 6, 10, 14].forEach((beat) => addBeat(kickTimes, beat));
        [1, 3, 5, 7, 9, 11, 13, 15].forEach((beat) => addBeat(hatTimes, beat));
      } else if (remixProfile === "bossDown") {
        [0, 4, 8, 12, 15].forEach((beat) => addBeat(kickTimes, beat));
        [2, 6, 10, 14].forEach((beat) => addBeat(hatTimes, beat));
      } else if (remixProfile === "arrangement") {
        [2, 6, 10, 14].forEach((beat) => addBeat(hatTimes, beat));
      }

      kickTimes.sort((a, b) => a - b);
      hatTimes.sort((a, b) => a - b);

      for (const beat of kickTimes) {
        const gameTime = loopStart + beat * CONFIG.beatDuration;
        if (gameTime >= startTime && gameTime < endTime) this.scheduleKick(gameTime, 0.66 + arrangement * 0.05);
      }
      for (const beat of hatTimes) {
        const gameTime = loopStart + beat * CONFIG.beatDuration;
        if (gameTime >= startTime && gameTime < endTime) this.scheduleHat(gameTime, 0.2 + arrangement * 0.035);
      }
      const padTime = loopStart;
      if (padTime >= startTime && padTime < endTime) this.schedulePad(padTime, loopPattern.root, arrangement, remixProfile);
    }

    scheduleWeaponStem(def, gameTime, noteType) {
      const key = "weapon:" + def.id + ":" + noteType + ":" + gameTime.toFixed(3);
      if (this.eventKeys.has(key)) return;
      this.eventKeys.add(key);
      const time = gameTime + this.offset;
      if (time <= this.context.currentTime) return;
      const accentMult = noteType === "accent" ? 1.2 : noteType === "doubleTap" ? 1.2 : noteType === "holdStart" ? 1.1 : 1;
      if (def.id === "kickCannon") {
        this.playTone(time, def.pitch, 0.12, "triangle", 0.14 * accentMult, 700);
      } else if (def.id === "snareShards") {
        this.playNoise(time, 0.1, 0.1 * accentMult);
        this.playTone(time, 320, 0.07, "square", 0.05 * accentMult, 1600);
      } else if (def.id === "leadLance") {
        const duration = noteType === "holdStart" ? 0.24 : 0.16;
        this.playTone(time, def.pitch, duration, "sawtooth", 0.12 * accentMult, 1800);
        this.playTone(time, def.pitch * 1.5, duration * 0.7, "triangle", 0.05 * accentMult, 2000);
      } else if (def.id === "bassBomb") {
        const duration = noteType === "doubleTap" ? 0.2 : 0.28;
        this.playTone(time, def.pitch, duration, "sine", 0.16 * accentMult, 420);
      }
    }

    scheduleKick(gameTime, gain) {
      const key = "kick:" + gameTime.toFixed(3);
      if (this.eventKeys.has(key)) return;
      this.eventKeys.add(key);
      const time = gameTime + this.offset;
      if (time <= this.context.currentTime) return;
      const osc = this.context.createOscillator();
      const amp = this.context.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      amp.gain.setValueAtTime(gain * 0.18, time);
      amp.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(amp);
      amp.connect(this.music);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    scheduleHat(gameTime, gain) {
      const key = "hat:" + gameTime.toFixed(3);
      if (this.eventKeys.has(key)) return;
      this.eventKeys.add(key);
      this.playNoise(gameTime + this.offset, 0.04, gain);
    }

        schedulePad(gameTime, root, arrangement, remixProfile) {
          const key = "pad:" + gameTime.toFixed(3);
          if (this.eventKeys.has(key)) return;
          this.eventKeys.add(key);
          const time = gameTime + this.offset;
          if (time <= this.context.currentTime) return;
          const rootFreq = root || 146.83;
          const remixBoost = remixProfile ? 0.007 : 0;
          this.playTone(time, rootFreq, 1.6, "triangle", 0.033 + arrangement * 0.004 + remixBoost, 480);
          this.playTone(time, rootFreq * 1.5, 1.6, "triangle", 0.028 + arrangement * 0.004 + remixBoost * 0.8, 590);
          this.playTone(time, rootFreq * 2, 1.6, "sine", 0.02 + arrangement * 0.003 + remixBoost * 0.6, 740);
        }

    playTone(time, frequency, duration, type, gainValue, filterCutoff) {
      const osc = this.context.createOscillator();
      const filter = this.context.createBiquadFilter();
      const amp = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterCutoff || 1200, time);
      amp.gain.setValueAtTime(gainValue, time);
      amp.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(filter);
      filter.connect(amp);
      amp.connect(this.music);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }

    playNoise(time, duration, gainValue) {
      const bufferSize = Math.max(1, Math.floor(this.context.sampleRate * duration));
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) channel[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const amp = this.context.createGain();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(850, time);
      amp.gain.setValueAtTime(gainValue * 0.08, time);
      amp.gain.exponentialRampToValueAtTime(0.001, time + duration);
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(amp);
      amp.connect(this.music);
      source.start(time);
      source.stop(time + duration + 0.02);
    }
  }

  class RhythmSurvivorsGame {
    constructor() {
      this.rng = mulberry32(84291);
      this.random = () => this.rng();
      this.audio = new AudioEngine(this);
      this.manualAdvance = false;
      this.generatedNotes = new Set();
      this.cardRects = [];
      this.keys = Object.create(null);
      this.resizeCanvas();
      this.resetRun();
      this.bindEvents();
      this.lastFrame = performance.now();
      requestAnimationFrame((ts) => this.frame(ts));
      window.render_game_to_text = () => this.renderGameToText();
      window.advanceTime = (ms) => this.advanceTime(ms);
      window.game = this;
    }

    bindEvents() {
      window.addEventListener("resize", () => this.resizeCanvas());
      window.addEventListener("keydown", (event) => this.onKeyDown(event));
      window.addEventListener("keyup", (event) => this.onKeyUp(event));
      canvas.addEventListener("click", (event) => this.onClick(event));
      canvas.addEventListener("pointerdown", (event) => {
        this.unlockAudio();
        this.onPointerMove(event);
      });
      canvas.addEventListener("pointermove", (event) => this.onPointerMove(event));
      canvas.addEventListener("pointerleave", () => {
        this.state.mouse.inside = false;
      });
    }

    resizeCanvas() {
      canvas.style.width = Math.min(window.innerWidth - 40, CONFIG.width) + "px";
      canvas.style.height = Math.min(window.innerHeight - 40, CONFIG.height) + "px";
    }

    resetRun() {
      this.rng = mulberry32(84291);
      this.random = () => this.rng();
      this.generatedNotes.clear();
      this.state = {
        mode: "title",
        time: 0,
        songBeat: 0,
        player: { x: 0, y: 0, radius: 16, facingX: 1, facingY: 0, invuln: 0, health: 100, maxHealth: 100 },
        enemies: [],
        projectiles: [],
        effects: [],
        pickups: [],
        notes: [],
        score: 0,
        kills: 0,
        xp: 0,
        xpToNext: this.xpForLevel(1),
        level: 1,
        pendingLevels: 0,
        choices: [],
        combo: 0,
        bestCombo: 0,
        accuracy: { perfect: 0, good: 0, miss: 0 },
        message: "",
        messageTimer: 0,
        ownedWeapons: [],
        weaponStates: Object.create(null),
        relicStates: Object.create(null),
        relicOrder: [],
        beatRefundCharges: 0,
        overdriveTimer: 0,
        screenShake: 0,
        eliteTimer: 34,
        bossCount: 0,
        spawnBudget: 0,
        mapId: "neonCircuit",
        phaseIndex: 0,
        phaseState: "combat",
        phaseTime: 0,
        activeBossId: null,
        finalPhaseCleared: false,
        lastJudgment: "",
        lastJudgmentTimer: 0,
        nextEnemyId: 1,
        nextPickupId: 1,
        nextEffectId: 1,
        nextProjectileId: 1,
        nextNoteId: 1,

        arrangementLevel: 0,
        activeHolds: Object.create(null),

        remixLoopMap: Object.create(null),
        remixFlashTimer: 0,
        mouse: {
          screenX: CONFIG.width * 0.76,
          screenY: CONFIG.height * 0.5,
          worldX: 220,
          worldY: 0,
          inside: false,
        },
      };
      this.acquireWeapon("kickCannon", true);
      this.refreshMouseWorld();
      this.ensureUpcomingNotes();
      this.audio.suspend();
      this.updateCursorMode();
    }

    xpForLevel(level) {
      return 24 + level * 14;
    }

    unlockAudio() {
      this.audio.ensureStarted();
    }

    setMode(mode) {
      const previous = this.state.mode;
      this.state.mode = mode;
      if (mode === "playing") {
        this.audio.ensureStarted();
        this.audio.sync();
      } else if (previous === "playing" && mode !== "playing") {
        this.audio.suspend();
      }
      this.updateCursorMode();
    }

    onKeyDown(event) {
      if (event.repeat && event.code === "Space") return;
      this.keys[event.code] = true;

      if (event.code === "KeyF") {
        this.toggleFullscreen();
        return;
      }

      if (this.state.mode === "title") {
        if (event.code === "Enter" || event.code === "Space") {
          event.preventDefault();
          this.startRun();
        }
        return;
      }

      if (this.state.mode === "levelup") {
        const index = ["Digit1", "Digit2", "Digit3"].indexOf(event.code);
        if (index !== -1 && this.state.choices[index]) this.applyChoice(this.state.choices[index]);
        return;
      }

      if (this.state.mode === "gameover" || this.state.mode === "victory") {
        if (event.code === "Enter" || event.code === "Space") this.resetRun();
        return;
      }

      if (this.state.mode === "playing" && event.code === "Space") {
        event.preventDefault();
        this.handleRhythmPress();
      }
    }

    onKeyUp(event) {
      this.keys[event.code] = false;
      if (this.state.mode === "playing" && event.code === "Space") {
        this.handleRhythmRelease();
      }
    }

    onPointerMove(event) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
      const y = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
      this.state.mouse.screenX = clamp(x, 0, CONFIG.width);
      this.state.mouse.screenY = clamp(y, 0, CONFIG.height);
      this.state.mouse.inside = true;
      this.refreshMouseWorld();
    }

    onClick(event) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
      const y = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
      if (this.state.mode === "title") {
        this.startRun();
        return;
      }
      if (this.state.mode === "levelup") {
        for (let i = 0; i < this.cardRects.length; i += 1) {
          const card = this.cardRects[i];
          if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
            this.applyChoice(this.state.choices[i]);
            return;
          }
        }
      }
      if (this.state.mode === "gameover" || this.state.mode === "victory") this.resetRun();
    }

    startRun() {
      this.resetRun();
      this.state.message = "Groove locked. Survive the set.";
      this.state.messageTimer = 2.6;
      this.setMode("playing");
    }

    frame(timestamp) {
      const dt = Math.min(0.05, (timestamp - this.lastFrame) / 1000 || 0);
      this.lastFrame = timestamp;
      if (!this.manualAdvance) this.step(dt);
      this.render();
      requestAnimationFrame((ts) => this.frame(ts));
    }

    advanceTime(ms) {
      this.manualAdvance = true;
      const stepMs = 1000 / 60;
      const steps = Math.max(1, Math.round(ms / stepMs));
      for (let i = 0; i < steps; i += 1) this.step(stepMs / 1000);
      this.manualAdvance = false;
      this.render();
      return Promise.resolve();
    }

    step(dt) {
      const state = this.state;
      if (state.messageTimer > 0) state.messageTimer -= dt;
      if (state.lastJudgmentTimer > 0) state.lastJudgmentTimer -= dt;
      if (state.player.invuln > 0) state.player.invuln -= dt;
      if (state.overdriveTimer > 0) state.overdriveTimer -= dt;
      if (state.screenShake > 0) state.screenShake -= dt * 4;
      if (state.remixFlashTimer > 0) state.remixFlashTimer -= dt;

      if (state.mode !== "playing") {
        this.audio.update();
        this.updateCursorMode();
        return;
      }

      state.time += dt;
      state.songBeat = (state.time / CONFIG.beatDuration) % CONFIG.loopBeats;
      this.pruneRemixLoops();

      if (state.time >= CONFIG.runDuration) {
        this.state.message = "You held the groove for the whole set.";
        this.state.messageTimer = 4;
        this.setMode("victory");
        return;
      }

      this.refreshMouseWorld();
      this.updatePlayer(dt);
      this.updatePhaseTimeline(dt);
      this.ensureUpcomingNotes();
      this.resolveExpiredNotes();
      this.updateActiveHolds(dt);
      this.updateDoubleTapWindows();
      this.updateSpawns(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateEffects(dt);
      this.updatePickups(dt);
      this.cleanup();
      this.audio.update();
      this.updateCursorMode();
    }

    getComputedStats() {
      const ranks = this.state.relicStates;
      const metronome = ranks.neonMetronome || 0;
      const comboCap = ranks.comboCapacitor || 0;
      const harmonic = ranks.harmonicCore || 0;
      const runners = ranks.runnersChorus || 0;
      const magnet = ranks.magnetTape || 0;
      return {
        perfectWindow: CONFIG.perfectWindow + [0, 0.012, 0.024, 0.04][metronome],
        releasePerfectWindow: CONFIG.perfectWindow + [0, 0.018, 0.03, 0.048][metronome],
        goodWindow: CONFIG.goodWindow,
        releaseGoodWindow: CONFIG.goodWindow + 0.03,
        missWindow: CONFIG.missWindow,
        damageMultiplier: 1 + [0, 0.1, 0.18, 0.28][harmonic] + (this.state.overdriveTimer > 0 ? [0, 0.16, 0.26, 0.38][comboCap] : 0),
        areaMultiplier: 1 + [0, 0.05, 0.1, 0.15][harmonic] + (this.state.overdriveTimer > 0 ? [0, 0.04, 0.08, 0.12][comboCap] : 0),
        moveSpeedMultiplier: 1 + [0, 0.08, 0.2, 0.38][runners],
        pickupRadius: 52 + [0, 45, 80, 130][magnet],
        comboOverdriveDuration: [0, 3, 3.6, 4.2][comboCap],

      };
    }

    getArrangementIntensity() {
      const totalWeaponLevels = this.state.ownedWeapons.reduce((sum, weaponId) => {
        const ws = this.state.weaponStates[weaponId];
        return sum + (ws ? ws.level : 1);
      }, 0);
      const bonus = Math.floor(Math.max(0, totalWeaponLevels - this.state.ownedWeapons.length) / 4);
      return clamp(this.state.arrangementLevel + bonus, 0, 4);
    }

    currentLoopIndex(timeValue) {
      return Math.floor((timeValue != null ? timeValue : this.state.time) / CONFIG.loopDuration);
    }

    getMapDefinition() {
      return MAPS[this.state.mapId] || MAPS.neonCircuit;
    }

    getCurrentPhaseConfig() {
      const map = this.getMapDefinition();
      const index = clamp(this.state.phaseIndex, 0, map.phases.length - 1);
      return map.phases[index];
    }

    getPhaseProgress() {
      const phase = this.getCurrentPhaseConfig();
      if (!phase || phase.duration <= 0) return 1;
      return clamp(this.state.phaseTime / phase.duration, 0, 1);
    }

    getCurrentLoopStage() {
      const map = this.getMapDefinition();
      const phase = this.getCurrentPhaseConfig();
      if (this.state.phaseState === "boss") return clamp(phase.bossLoopStage, 0, 3);

      let stage = phase.combatLoopStage;
      const transitionAt = phase.transitionAt != null ? phase.transitionAt : 0.66;
      if (!this.state.finalPhaseCleared && this.getPhaseProgress() >= transitionAt) stage += 1;
      if (this.state.finalPhaseCleared && this.state.phaseIndex >= map.phases.length - 1) stage += 1;
      return clamp(stage, 0, 3);
    }

    getMainLoopPattern(loopIndex) {
      const map = this.getMapDefinition();
      const stage = this.getCurrentLoopStage();
      const bank = this.state.phaseState === "boss" ? map.loopStages.boss : map.loopStages.combat;
      return bank[clamp(stage, 0, bank.length - 1)] || bank[0];
    }

    getCurrentLoopPatternLabel() {
      const loop = this.currentLoopIndex();
      const pattern = this.getMainLoopPattern(loop);
      return pattern && pattern.label ? pattern.label : "";
    }

    getRemixProfile(loopIndex) {
      return this.state.remixLoopMap[loopIndex] || null;
    }

    isLoopMarkedRemix(loopIndex) {
      return !!this.getRemixProfile(loopIndex);
    }

    queueRemixLoops(count, profile, reason) {
      const startLoop = Math.ceil((this.state.time + 0.001) / CONFIG.loopDuration);
      const remixProfile = profile || "arrangement";
      for (let i = 0; i < count; i += 1) {
        this.state.remixLoopMap[startLoop + i] = remixProfile;
      }
      this.state.remixFlashTimer = Math.max(this.state.remixFlashTimer, 2.2);
      if (reason) {
        this.state.message = reason;
        this.state.messageTimer = 2;
      }
    }

    pruneRemixLoops() {
      const minLoop = this.currentLoopIndex() - 1;
      for (const key of Object.keys(this.state.remixLoopMap)) {
        if (Number(key) < minLoop) delete this.state.remixLoopMap[key];
      }
    }

    updatePhaseTimeline(dt) {
      const state = this.state;
      const phase = this.getCurrentPhaseConfig();

      if (state.phaseState === "combat") {
        state.phaseTime += dt;
        if (!state.finalPhaseCleared && state.phaseTime >= phase.duration) {
          this.startPhaseBossEncounter();
        }
      }
    }

    startPhaseBossEncounter() {
      const state = this.state;
      if (state.phaseState === "boss") return;
      const phase = this.getCurrentPhaseConfig();
      state.phaseState = "boss";
      state.phaseTime = phase.duration;
      state.bossCount += 1;
      state.eliteTimer = phase.eliteInterval;
      const boss = this.spawnEnemy("brute", true, true);
      state.activeBossId = boss ? boss.id : null;
      this.queueRemixLoops(3, "bossIntro", phase.name + " Boss Incoming");
      state.message = "Boss phase: " + phase.name;
      state.messageTimer = 2.5;
    }

    onPhaseBossDefeated() {
      const state = this.state;
      const map = this.getMapDefinition();

      this.queueRemixLoops(2, "bossDown", "Boss Down Remix");

      if (state.phaseIndex < map.phases.length - 1) {
        state.phaseIndex += 1;
        state.phaseState = "combat";
        state.phaseTime = 0;
        state.activeBossId = null;
        state.eliteTimer = this.getCurrentPhaseConfig().eliteInterval;
        const nextPhase = this.getCurrentPhaseConfig();
        state.message = nextPhase.name + " begins. Enemy pressure rises.";
        state.messageTimer = 3;
        return;
      }

      state.phaseState = "combat";
      state.phaseTime = 0;
      state.activeBossId = null;
      state.finalPhaseCleared = true;
      state.eliteTimer = this.getCurrentPhaseConfig().eliteInterval;
      state.message = "Final phase cleared. Endless encore.";
      state.messageTimer = 3;
    }

    noteColor(baseColor, type) {
      if (type === "accent") return "#ffe38c";
      if (type === "holdStart") return "#9df0ff";
      if (type === "release") return "#ffd3f3";
      if (type === "doubleTap") return "#ffc17a";
      return baseColor;
    }

    noteIcon(def, type) {
      return NOTE_ICONS[type] || def.icon;
    }

    getWeaponPatternEvents(weaponId, level, loopIndex, remixProfile) {
      let events = [];
      const addTap = (beat, type) => {
        events.push({ type: type || "tap", input: "press", beat, length: 0 });
      };
      const addDoubleTap = (beat) => {
        events.push({ type: "doubleTap", input: "press", beat, length: 0 });
      };
      const carveWindow = (startBeat, endBeat) => {
        events = events.filter((event) => {
          if (event.type === "release") return true;
          return !(event.beat > startBeat && event.beat <= endBeat);
        });
      };
      const addHold = (beat, length) => {
        carveWindow(beat, beat + length);
        events.push({ type: "holdStart", input: "press", beat, length });
        events.push({ type: "release", input: "release", beat: beat + length, length: 0 });
      };

      const oddLoop = Math.abs(loopIndex) % 2 === 1;
      const arrangement = this.getArrangementIntensity();
      const hasRemix = !!remixProfile;

      if (weaponId === "kickCannon") {
        [0, 4, 8, 12].forEach((beat) => addTap(beat, "tap"));
        if (level >= 2 && oddLoop) addTap(14, "accent");
        if (level >= 3 && !oddLoop) addTap(10, "tap");
        if (level >= 4 && oddLoop) addTap(6, "accent");
        if (level >= 5 && arrangement >= 2) addTap(15.25, "accent");
      } else if (weaponId === "snareShards") {
        [2, 6, 10, 14].forEach((beat) => addTap(beat, "tap"));
        if (level >= 2 && !oddLoop) addTap(15, "accent");
        if (level >= 3 && arrangement >= 1) addTap(4.5, "tap");
        if (level >= 4 && oddLoop) addTap(8.5, "accent");
        if (level >= 5 && hasRemix) addDoubleTap(15, 0.8);
      } else if (weaponId === "leadLance") {
        [3, 11].forEach((beat) => addTap(beat, "tap"));
        if (level >= 2) addTap(7, "accent");
        if (level >= 3 && !oddLoop) addHold(12, 2);
        if (level >= 4 && arrangement >= 2) addTap(15, "accent");
        if (level >= 5 && oddLoop) addHold(4, 1.5);
      } else if (weaponId === "bassBomb") {
        [7.5, 15.5].forEach((beat) => addTap(beat, "tap"));
        if (level >= 2 && oddLoop) addTap(3.5, "accent");
        if (level >= 3 && oddLoop) addDoubleTap(15, 0.9);
        if (level >= 4) addHold(6, 1.5);
        if (level >= 5 && arrangement >= 2) addTap(11.75, "accent");
      }

      if (remixProfile === "overdrive") {
        if (weaponId === "kickCannon") {
          addTap(6, "accent");
          if (level >= 3) addTap(14.5, "accent");
        } else if (weaponId === "snareShards") {
          addTap(1.5, "tap");
          if (level >= 3) addTap(9.5, "accent");
        } else if (weaponId === "leadLance") {
          if (level >= 3) addHold(4.5, 1.2);
          else addTap(5, "accent");
        } else if (weaponId === "bassBomb") {
          addTap(11.5, "accent");
          if (level >= 4) addDoubleTap(15.25, 0.6);
        }
      } else if (remixProfile === "burst") {
        if (weaponId === "kickCannon") {
          addTap(15.25, "accent");
        } else if (weaponId === "snareShards") {
          addTap(14.5, "accent");
          if (level >= 4) addDoubleTap(15, 0.65);
        } else if (weaponId === "leadLance") {
          addTap(13.5, "accent");
          if (level >= 4) addTap(15, "accent");
        } else if (weaponId === "bassBomb") {
          addHold(14, 1.25);
        }
      } else if (remixProfile === "elite") {
        if (weaponId === "kickCannon") {
          addTap(7, "accent");
        } else if (weaponId === "snareShards") {
          addTap(7.5, "tap");
        } else if (weaponId === "leadLance") {
          addTap(8, "accent");
        } else if (weaponId === "bassBomb") {
          addTap(8.5, "accent");
        }
      } else if (remixProfile === "bossIntro") {
        if (weaponId === "kickCannon") {
          addTap(2, "tap");
          addTap(6, "accent");
        } else if (weaponId === "snareShards") {
          addTap(5.5, "tap");
          addTap(13.5, "accent");
        } else if (weaponId === "leadLance") {
          addHold(9, 1.5);
        } else if (weaponId === "bassBomb") {
          addTap(12.5, "accent");
        }
      } else if (remixProfile === "bossDown") {
        if (weaponId === "kickCannon") {
          addTap(15, "accent");
        } else if (weaponId === "snareShards") {
          addDoubleTap(15, 0.7);
        } else if (weaponId === "leadLance") {
          addTap(15.5, "accent");
        } else if (weaponId === "bassBomb") {
          addTap(15.5, "accent");
        }
      } else if (remixProfile === "arrangement") {
        if (weaponId === "kickCannon" && level >= 3) addTap(10, "tap");
        if (weaponId === "snareShards" && level >= 2) addTap(12.5, "tap");
        if (weaponId === "leadLance" && level >= 4) addTap(5, "tap");
        if (weaponId === "bassBomb" && level >= 4) addTap(4.5, "tap");
      }

      if (arrangement >= 3 && hasRemix && weaponId === "kickCannon" && oddLoop) {
        addTap(2, "accent");
      }

      events = events.filter((event) => event.beat >= 0 && event.beat < CONFIG.loopBeats + 0.0001);
      events.sort((a, b) => a.beat - b.beat);
      const seen = new Set();
      events = events.filter((event) => {
        const key = event.type + ":" + event.input + ":" + event.beat.toFixed(3);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return events;
    }
    shouldSkipNoteForDensity(hitTime, event) {
      if (event.type === "release" || event.type === "doubleTap") return false;
      const nearCount = this.state.notes.filter(
        (note) => !note.resolved && note.input === "press" && note.type !== "release" && Math.abs(note.hitTime - hitTime) <= 0.045
      ).length;
      return nearCount >= CONFIG.maxSimultaneousPressNotes;
    }

    ensureUpcomingNotes() {
      const horizon = this.state.time + CONFIG.noteTravelTime + 10;
      const startLoop = Math.floor(this.state.time / CONFIG.loopDuration) - 1;
      const endLoop = Math.floor(horizon / CONFIG.loopDuration) + 1;

      for (const weaponId of this.state.ownedWeapons) {
        const weaponState = this.state.weaponStates[weaponId];
        if (!weaponState) continue;
        const def = WEAPONS[weaponId];
        for (let loop = startLoop; loop <= endLoop; loop += 1) {
          const loopStart = loop * CONFIG.loopDuration;
          const remixProfile = this.getRemixProfile(loop);
          const events = this.getWeaponPatternEvents(weaponId, weaponState.level, loop, remixProfile);
          for (const event of events) {
            const hitTime = loopStart + event.beat * CONFIG.beatDuration;
            if (hitTime < weaponState.activationTime || hitTime < this.state.time - CONFIG.missWindow || hitTime > horizon) continue;
            if (this.shouldSkipNoteForDensity(hitTime, event)) continue;
            const key = weaponId + ":" + event.type + ":" + event.input + ":" + hitTime.toFixed(3);
            if (this.generatedNotes.has(key)) continue;
            this.generatedNotes.add(key);
            const releaseTime = event.type === "holdStart" ? loopStart + (event.beat + event.length) * CONFIG.beatDuration : null;
            this.state.notes.push({
              id: this.state.nextNoteId++,
              weaponId,
              icon: this.noteIcon(def, event.type),
              color: this.noteColor(def.color, event.type),
              type: event.type,
              input: event.input,
              length: event.length || 0,
              hitTime,
              releaseTime,
              spawnTime: hitTime - CONFIG.noteTravelTime,
              resolved: false,
              judgment: null,
              delta: null,
              sourceLoop: loop,
              remixProfile,
              isRemix: !!remixProfile,
            });
          }
        }
      }
    }

    resolveExpiredNotes() {
      const stats = this.getComputedStats();
      for (const note of this.state.notes) {
        if (note.resolved) continue;
        if (note.type === "doubleTap" && note.awaitingSecondTap) continue;
        if (this.state.time > note.hitTime + stats.missWindow) {
          this.resolveNote(note, "miss", this.state.time - note.hitTime, true);
        }
      }
    }

    handleRhythmPress() {
      this.unlockAudio();
      const doubleTapConsumed = this.resolveDoubleTapSecondPress();
      const resolved = doubleTapConsumed || this.tryResolveRhythmInput("press");
      if (!resolved) {
        this.state.lastJudgment = "WHIFF";
        this.state.lastJudgmentTimer = 0.45;
      }
    }

    handleRhythmRelease() {
      this.tryResolveRhythmInput("release");
    }

    tryResolveRhythmInput(inputType) {
      const stats = this.getComputedStats();
      const candidates = this.state.notes.filter(
        (note) =>
          !note.resolved &&
          !note.awaitingSecondTap &&
          note.input === inputType &&
          note.spawnTime <= this.state.time &&
          Math.abs(this.state.time - note.hitTime) <= stats.missWindow
      );
      if (!candidates.length) return false;

      candidates.sort((a, b) => Math.abs(this.state.time - a.hitTime) - Math.abs(this.state.time - b.hitTime));
      const anchor = candidates[0].hitTime;
      const cluster = candidates.filter((note) => Math.abs(note.hitTime - anchor) <= CONFIG.clusterWindow);

      const perfectWindow = inputType === "release" ? stats.releasePerfectWindow : stats.perfectWindow;
      const goodWindow = inputType === "release" ? stats.releaseGoodWindow : stats.goodWindow;

      for (const note of cluster) {
        const delta = this.state.time - note.hitTime;
        const absDelta = Math.abs(delta);
        let judgment = "miss";
        if (absDelta <= perfectWindow) judgment = "perfect";
        else if (absDelta <= goodWindow) judgment = "good";
        this.resolveNote(note, judgment, delta, false);
      }
      return true;
    }

    formatJudgmentLabel(note, judgment) {
      const prefix = judgment.toUpperCase();
      const typeLabel =
        note.type === "tap"
          ? note.icon
          : note.type === "accent"
            ? "ACC"
            : note.type === "holdStart"
              ? "HOLD"
              : note.type === "release"
                ? "REL"
                : note.type === "doubleTap"
                  ? "2TAP"
                  : "NOTE";
      return prefix + " " + typeLabel;
    }

    resolveNote(note, judgment, delta, autoMiss, context) {
      if (note.resolved) return;
      const resolutionContext = context || {};

      if (note.type === "doubleTap" && !resolutionContext.doubleTapCompletion && judgment !== "miss") {
        this.armDoubleTap(note, judgment, delta);
        return;
      }

      if (judgment === "miss" && this.state.beatRefundCharges > 0 && (this.state.relicStates.beatRefund || 0) > 0) {
        this.state.beatRefundCharges -= 1;
        judgment = "good";
      }

      note.awaitingSecondTap = false;
      note.resolved = true;
      note.judgment = judgment;
      note.delta = delta;
      this.state.accuracy[judgment] += 1;

      if (judgment === "miss") this.state.combo = 0;
      else {
        this.state.combo += 1;
        this.state.bestCombo = Math.max(this.state.bestCombo, this.state.combo);
      }

      if (judgment === "perfect") {
        const refundRank = this.state.relicStates.beatRefund || 0;
        if (refundRank > 0) this.state.beatRefundCharges = clamp(this.state.beatRefundCharges + 1, 0, refundRank);
        const echoRank = this.state.relicStates.echoBloom || 0;
        if (echoRank > 0) {
          const bonus = note.type === "accent" || note.type === "release" ? 18 : 0;
          this.spawnPulse(this.state.player.x, this.state.player.y, 80 + echoRank * 24 + bonus, 12 + echoRank * 7 + bonus * 0.1, "#9ef7ff");
        }
      }

      const comboRank = this.state.relicStates.comboCapacitor || 0;
      if (comboRank > 0 && judgment !== "miss" && this.state.combo > 0 && this.state.combo % CONFIG.comboPulseThreshold === 0) {
        const old = this.state.overdriveTimer;
        this.state.overdriveTimer = Math.max(this.state.overdriveTimer, this.getComputedStats().comboOverdriveDuration);
        if (this.state.overdriveTimer > old + 0.05) {
          this.spawnPulse(this.state.player.x, this.state.player.y, 88 + comboRank * 20, 10 + comboRank * 6, "#ffd56c");
          this.queueRemixLoops(2, "overdrive", "Overdrive Remix");
        }
      }

      if (note.type === "tap" || note.type === "accent") {
        this.fireWeapon(note.weaponId, judgment, { noteType: note.type });
      } else if (note.type === "holdStart") {
        this.startHold(note, judgment);
      } else if (note.type === "release") {
        this.finishHold(note, judgment);
      } else if (note.type === "doubleTap") {
        const completed = !!resolutionContext.doubleTapCompletion && judgment !== "miss";
        this.fireWeapon(note.weaponId, judgment, completed ? { noteType: "doubleTap", damageMult: 2, areaMult: 1.22, knockbackMult: 1.18 } : { noteType: "doubleTap" });
        if (completed) this.spawnPulse(this.state.player.x, this.state.player.y, 56, 6, "#ffc67d");
      }

      this.state.lastJudgment = this.formatJudgmentLabel(note, judgment);
      this.state.lastJudgmentTimer = autoMiss ? 0.3 : 0.65;
    }

    armDoubleTap(note, judgment, delta) {
      note.awaitingSecondTap = true;
      note.doubleTapSeedJudgment = judgment;
      note.doubleTapSeedDelta = delta;
      note.doubleTapDeadline = this.findDoubleTapDeadline(note);
      this.state.lastJudgment = judgment.toUpperCase() + " LOCK 2TAP";
      this.state.lastJudgmentTimer = 0.45;
    }

    findDoubleTapDeadline(note) {
      const future = this.state.notes.filter(
        (candidate) =>
          !candidate.resolved &&
          !candidate.awaitingSecondTap &&
          candidate.id !== note.id &&
          candidate.input === "press" &&
          candidate.hitTime > this.state.time + 0.01
      );
      if (!future.length) return this.state.time + CONFIG.beatDuration * 1.35;
      future.sort((a, b) => a.hitTime - b.hitTime);
      return future[0].hitTime;
    }

    resolveDoubleTapSecondPress() {
      const pending = this.state.notes.filter((note) => !note.resolved && note.type === "doubleTap" && note.awaitingSecondTap);
      if (!pending.length) return false;
      pending.sort((a, b) => a.doubleTapDeadline - b.doubleTapDeadline);
      const note = pending[0];

      if (this.state.time > note.doubleTapDeadline) {
        this.resolveNote(note, "miss", this.state.time - note.hitTime, true, { doubleTapFailure: true });
        return false;
      }

      let completionJudgment = note.doubleTapSeedJudgment === "perfect" ? "perfect" : "good";
      if (completionJudgment === "perfect" && note.doubleTapDeadline - this.state.time < 0.08) completionJudgment = "good";
      this.resolveNote(note, completionJudgment, this.state.time - note.hitTime, false, { doubleTapCompletion: true });
      return true;
    }

    updateDoubleTapWindows() {
      for (const note of this.state.notes) {
        if (note.resolved || note.type !== "doubleTap" || !note.awaitingSecondTap) continue;
        if (this.state.time >= note.doubleTapDeadline) {
          this.resolveNote(note, "miss", note.doubleTapDeadline - note.hitTime, true, { doubleTapFailure: true });
        }
      }
    }

    startHold(note, judgment) {
      if (judgment === "miss") {
        this.fireWeapon(note.weaponId, "miss", { noteType: "holdStart", damageMult: 0.5, areaMult: 0.78, knockbackMult: 0.6 });
        return;
      }

      const hold = {
        weaponId: note.weaponId,
        startTime: this.state.time,
        endTime: note.hitTime + note.length * CONFIG.beatDuration,
        quality: judgment === "perfect" ? 1.2 : 1,
        stability: 1,
        pulseTimer: 0.03,
      };
      this.state.activeHolds[note.weaponId] = hold;
      this.fireWeapon(note.weaponId, judgment, { noteType: "holdStart", damageMult: 0.75, areaMult: 0.9, knockbackMult: 0.85 });
    }

    updateActiveHolds(dt) {
      for (const weaponId of Object.keys(this.state.activeHolds)) {
        const hold = this.state.activeHolds[weaponId];
        if (!hold) continue;
        if (this.state.time > hold.endTime + CONFIG.missWindow + 0.05) {
          delete this.state.activeHolds[weaponId];
          continue;
        }

        const holdingSpace = !!this.keys.Space;
        hold.stability = clamp(hold.stability + (holdingSpace ? dt * 0.8 : -dt * 1.3), 0.2, 1.25);
        hold.pulseTimer -= dt;
        if (hold.pulseTimer <= 0) {
          hold.pulseTimer += CONFIG.holdPulseInterval;
          const sustainPower = hold.quality * (0.45 + hold.stability * 0.55);
          const sustainJudgment = sustainPower > 1.1 ? "perfect" : "good";
          this.fireWeapon(weaponId, sustainJudgment, {
            noteType: "holdPulse",
            damageMult: 0.24 * sustainPower,
            areaMult: 0.72 + hold.stability * 0.24,
            knockbackMult: 0.45 + hold.stability * 0.38,
          });
        }
      }
    }

    finishHold(note, judgment) {
      const hold = this.state.activeHolds[note.weaponId];
      const stability = hold ? hold.stability : 0.45;
      const quality = hold ? hold.quality : 0.82;
      const damageMult = (0.85 + stability * 0.95) * quality;
      const areaMult = 0.92 + stability * 0.45;
      this.fireWeapon(note.weaponId, judgment, {
        noteType: "release",
        damageMult,
        areaMult,
        knockbackMult: 0.9 + stability * 0.5,
      });
      delete this.state.activeHolds[note.weaponId];
    }
    updatePlayer(dt) {
      const state = this.state;
      const moveX = ((this.keys.KeyD || this.keys.ArrowRight) ? 1 : 0) - ((this.keys.KeyA || this.keys.ArrowLeft) ? 1 : 0);
      const moveY = ((this.keys.KeyS || this.keys.ArrowDown) ? 1 : 0) - ((this.keys.KeyW || this.keys.ArrowUp) ? 1 : 0);
      const hasMovementInput = moveX !== 0 || moveY !== 0;
      const direction = normalize(moveX, moveY, state.player.facingX, state.player.facingY);
      const speed = 240 * this.getComputedStats().moveSpeedMultiplier;
      const velocityX = hasMovementInput ? direction.x * speed : 0;
      const velocityY = hasMovementInput ? direction.y * speed : 0;

      state.player.x = clamp(state.player.x + velocityX * dt, -CONFIG.arenaWidth / 2 + 24, CONFIG.arenaWidth / 2 - 24);
      state.player.y = clamp(state.player.y + velocityY * dt, -CONFIG.arenaHeight / 2 + 24, CONFIG.arenaHeight / 2 - 24);

      if (this.hasDirectionalWeaponReady()) {
        const aim = this.getAimVector("directional");
        state.player.facingX = aim.x;
        state.player.facingY = aim.y;
      } else if (hasMovementInput) {
        state.player.facingX = direction.x;
        state.player.facingY = direction.y;
      }
    }

    hasDirectionalWeaponReady() {
      return this.state.ownedWeapons.some((weaponId) => {
        const def = WEAPONS[weaponId];
        const ws = this.state.weaponStates[weaponId];
        return def && ws && def.aimMode === "directional" && this.state.time >= ws.activationTime;
      });
    }

    shouldShowReticle() {
      return this.state.mode === "playing" && this.hasDirectionalWeaponReady();
    }

    updateCursorMode() {
      const wanted = this.shouldShowReticle() ? "crosshair" : "default";
      if (canvas.style.cursor !== wanted) canvas.style.cursor = wanted;
    }

    getAimVector(mode) {
      if (mode === "directional") {
        const dx = this.state.mouse.worldX - this.state.player.x;
        const dy = this.state.mouse.worldY - this.state.player.y;
        if (Math.hypot(dx, dy) > 8) return normalize(dx, dy, this.state.player.facingX, this.state.player.facingY);
        const fallbackTarget = this.findNearestEnemy(this.state.player, 900);
        if (fallbackTarget) return normalize(fallbackTarget.x - this.state.player.x, fallbackTarget.y - this.state.player.y, 1, 0);
        return normalize(this.state.player.facingX, this.state.player.facingY, 1, 0);
      }
      const target = this.findNearestEnemy(this.state.player, 900);
      if (!target) return normalize(this.state.player.facingX, this.state.player.facingY, 1, 0);
      return normalize(target.x - this.state.player.x, target.y - this.state.player.y, this.state.player.facingX, this.state.player.facingY);
    }

    fireWeapon(weaponId, judgment, options) {
      const def = WEAPONS[weaponId];
      const weaponState = this.state.weaponStates[weaponId];
      if (!def || !weaponState) return;
      const opts = options || {};
      const stats = this.getComputedStats();
      const levelScale = 1 + (weaponState.level - 1) * 0.22;
      let damageScale = stats.damageMultiplier * levelScale;
      let areaScale = stats.areaMultiplier * (1 + (weaponState.level - 1) * 0.08);
      let knockbackScale = 1;

      if (judgment === "miss") {
        damageScale *= 0.25;
        areaScale *= 0.78;
        knockbackScale = 0.55;
      } else if (judgment === "perfect") {
        damageScale *= 1.5;
        areaScale *= 1.3;
        knockbackScale = 1.4;
      }

      if (opts.noteType === "accent") {
        damageScale *= judgment === "miss" ? 1 : 1.2;
        areaScale *= judgment === "miss" ? 1 : 1.08;
        knockbackScale *= 1.18;
      }
      if (opts.noteType === "release") {
        damageScale *= 1.22;
        areaScale *= 1.12;
        knockbackScale *= 1.2;
      }
      if (typeof opts.damageMult === "number") damageScale *= opts.damageMult;
      if (typeof opts.areaMult === "number") areaScale *= opts.areaMult;
      if (typeof opts.knockbackMult === "number") knockbackScale *= opts.knockbackMult;

      const facing = this.getAimVector(def.aimMode);
      if (weaponId === "kickCannon") {
        this.spawnProjectile({
          kind: "orb",
          x: this.state.player.x + facing.x * 22,
          y: this.state.player.y + facing.y * 22,
          vx: facing.x * def.projectileSpeed,
          vy: facing.y * def.projectileSpeed,
          radius: def.projectileRadius * areaScale,
          damage: def.baseDamage * damageScale,
          color: def.color,
          life: 1.2,
          pierce: 1 + (judgment === "perfect" ? 1 : 0),
          knockback: def.knockback * knockbackScale,
        });
      } else if (weaponId === "snareShards") {
        const spread = 0.23;
        const angle = Math.atan2(facing.y, facing.x);
        for (let i = 0; i < 3; i += 1) {
          const t = i / 2;
          const current = angle + lerp(-spread, spread, t);
          const dx = Math.cos(current);
          const dy = Math.sin(current);
          this.spawnProjectile({
            kind: "shard",
            x: this.state.player.x + dx * 18,
            y: this.state.player.y + dy * 18,
            vx: dx * def.projectileSpeed,
            vy: dy * def.projectileSpeed,
            radius: def.projectileRadius * areaScale,
            damage: def.baseDamage * damageScale,
            color: def.color,
            life: 0.8,
            pierce: judgment === "perfect" ? 2 : 1,
            knockback: def.knockback * knockbackScale,
          });
        }
      } else if (weaponId === "leadLance") {
        const start = { x: this.state.player.x + facing.x * 10, y: this.state.player.y + facing.y * 10 };
        const end = { x: start.x + facing.x * def.beamLength * areaScale, y: start.y + facing.y * def.beamLength * areaScale };
        this.spawnBeam(start, end, def.beamWidth * areaScale, def.baseDamage * damageScale, def.knockback * knockbackScale, def.color);
      } else if (weaponId === "bassBomb") {
        this.spawnProjectile({
          kind: "bomb",
          x: this.state.player.x + facing.x * 20,
          y: this.state.player.y + facing.y * 20,
          vx: facing.x * def.projectileSpeed,
          vy: facing.y * def.projectileSpeed,
          radius: def.projectileRadius * areaScale,
          damage: def.baseDamage * damageScale,
          color: def.color,
          life: 1.1,
          splashRadius: def.explosionRadius * areaScale,
          knockback: def.knockback * knockbackScale,
        });
      }

      const shakeByType = opts.noteType === "doubleTap" ? 0.26 : opts.noteType === "holdPulse" ? 0.16 : 0.22;
      this.state.screenShake = Math.max(
        this.state.screenShake,
        judgment === "perfect" ? shakeByType + 0.28 : judgment === "good" ? shakeByType + 0.12 : shakeByType
      );
    }

    findNearestEnemy(origin, range) {
      let best = null;
      let bestDist = range || Infinity;
      for (const enemy of this.state.enemies) {
        const d = dist(origin, enemy);
        if (d < bestDist) {
          bestDist = d;
          best = enemy;
        }
      }
      return best;
    }

    spawnProjectile(projectile) {
      projectile.id = this.state.nextProjectileId++;
      projectile.hitIds = new Set();
      this.state.projectiles.push(projectile);
    }

    spawnBeam(start, end, width, damage, knockback, color) {
      for (const enemy of this.state.enemies) {
        if (segmentDistance(enemy, start, end) <= enemy.radius + width * 0.5) {
          this.damageEnemy(enemy, damage, knockback, start, end);
        }
      }
      this.state.effects.push({ id: this.state.nextEffectId++, kind: "beam", x: start.x, y: start.y, x2: end.x, y2: end.y, width, life: 0.17, maxLife: 0.17, color });
    }

    spawnPulse(x, y, radius, damage, color) {
      for (const enemy of this.state.enemies) {
        if (Math.hypot(enemy.x - x, enemy.y - y) <= radius + enemy.radius) {
          this.damageEnemy(enemy, damage, 90, { x, y }, enemy);
        }
      }
      this.state.effects.push({ id: this.state.nextEffectId++, kind: "pulse", x, y, radius, life: 0.32, maxLife: 0.32, color });
    }

    damageEnemy(enemy, damage, knockback, fromPoint, toPoint) {
      enemy.hp -= damage;
      const dir = normalize(
        enemy.x - fromPoint.x,
        enemy.y - fromPoint.y,
        toPoint && typeof toPoint.x === "number" ? toPoint.x - fromPoint.x : 1,
        toPoint && typeof toPoint.y === "number" ? toPoint.y - fromPoint.y : 0
      );
      enemy.x += dir.x * knockback * 0.06;
      enemy.y += dir.y * knockback * 0.06;
      enemy.flash = 0.14;
      if (enemy.hp <= 0) this.killEnemy(enemy);
    }

    killEnemy(enemy) {
      enemy.dead = true;
      this.state.kills += 1;
      this.state.score += enemy.boss ? 180 : enemy.elite ? 45 : 15;
      if (enemy.elite && !enemy.boss && this.random() < 0.33) this.queueRemixLoops(1, "elite", "Elite Break");

      const orbCount = enemy.boss ? 10 : enemy.elite ? 4 : 1;
      for (let i = 0; i < orbCount; i += 1) {
        const angle = this.random() * Math.PI * 2;
        const radius = enemy.boss ? 34 + this.random() * 20 : this.random() * 12;
        this.state.pickups.push({
          id: this.state.nextPickupId++,
          x: enemy.x + Math.cos(angle) * radius,
          y: enemy.y + Math.sin(angle) * radius,
          radius: enemy.boss ? 10 : 7,
          value: enemy.boss ? 24 : enemy.elite ? 18 : enemy.xp,
          color: enemy.boss ? "#ffd770" : "#92e6ff",
          bob: this.random() * Math.PI * 2,
        });
      }
      this.state.effects.push({ id: this.state.nextEffectId++, kind: "burst", x: enemy.x, y: enemy.y, radius: enemy.radius * 1.5, life: 0.28, maxLife: 0.28, color: enemy.boss ? "#ffd770" : enemy.color });

      if (enemy.boss) {
        this.state.player.health = clamp(this.state.player.health + 18, 0, this.state.player.maxHealth);
        if (this.state.activeBossId === enemy.id) this.onPhaseBossDefeated();
        else this.queueRemixLoops(2, "bossDown", "Boss Down Remix");
      }
    }

    updateSpawns(dt) {
      const state = this.state;
      const map = this.getMapDefinition();
      const phase = this.getCurrentPhaseConfig();
      const phaseProgress = this.getPhaseProgress();

      let density = phase.spawnBase + phaseProgress * phase.spawnRamp;
      if (state.phaseState === "boss") density = phase.bossAddRate + phaseProgress * 0.1;
      if (state.finalPhaseCleared && state.phaseIndex >= map.phases.length - 1) {
        density += 0.45 + Math.min(1.6, Math.max(0, state.time - 360) * 0.008);
      }

      state.spawnBudget += dt * density;
      while (state.spawnBudget >= 1) {
        const typeId = this.rollEnemyType();
        const cost = ENEMIES[typeId].cost;
        if (state.spawnBudget < cost) break;
        state.spawnBudget -= cost;
        this.spawnEnemy(typeId, false, false);
      }

      if (state.phaseState === "combat") {
        state.eliteTimer -= dt;
        if (state.eliteTimer <= 0) {
          this.spawnEnemy(this.rollEnemyType(), true, false);
          const phaseTempo = clamp(0.95 - phaseProgress * 0.18, 0.62, 1);
          state.eliteTimer = Math.max(12, phase.eliteInterval * phaseTempo);
        }
      } else {
        state.eliteTimer = phase.eliteInterval;
        if (state.activeBossId != null) {
          const bossAlive = this.state.enemies.some((enemy) => !enemy.dead && enemy.id === state.activeBossId && enemy.boss);
          if (!bossAlive) this.onPhaseBossDefeated();
        }
      }
    }

    rollEnemyType() {
      const phaseIndex = this.state.phaseIndex;
      const phaseProgress = this.getPhaseProgress();
      const bossPressure = this.state.phaseState === "boss";
      let weights;

      if (phaseIndex <= 0) {
        weights = bossPressure
          ? [["drone", 0.36], ["skitter", 0.44], ["brute", 0.2]]
          : [["drone", 0.66], ["skitter", 0.27], ["brute", 0.07]];
      } else if (phaseIndex === 1) {
        weights = bossPressure
          ? [["drone", 0.28], ["skitter", 0.4], ["brute", 0.32]]
          : [["drone", 0.46], ["skitter", 0.34], ["brute", 0.2]];
      } else {
        weights = bossPressure
          ? [["drone", 0.18], ["skitter", 0.34], ["brute", 0.48]]
          : [["drone", 0.28], ["skitter", 0.38], ["brute", 0.34]];
      }

      if (!bossPressure && phaseProgress > 0.72) {
        weights = weights.map((item) => {
          if (item[0] === "drone") return [item[0], Math.max(0.16, item[1] - 0.1)];
          if (item[0] === "brute") return [item[0], item[1] + 0.08];
          return item;
        });
      }

      let roll = this.random();
      for (const item of weights) {
        roll -= item[1];
        if (roll <= 0) return item[0];
      }
      return "drone";
    }

    spawnEnemy(typeId, elite, boss) {
      const def = ENEMIES[typeId];
      const angle = this.random() * Math.PI * 2;
      const distanceFromPlayer = 420 + this.random() * 160;
      const x = clamp(this.state.player.x + Math.cos(angle) * distanceFromPlayer, -CONFIG.arenaWidth / 2 + 40, CONFIG.arenaWidth / 2 - 40);
      const y = clamp(this.state.player.y + Math.sin(angle) * distanceFromPlayer, -CONFIG.arenaHeight / 2 + 40, CONFIG.arenaHeight / 2 - 40);
      const timeScale = 1 + this.state.time / 420;
      const phaseScale = 1 + this.state.phaseIndex * 0.22 + this.getPhaseProgress() * 0.12;
      const eliteScale = elite ? 1.85 : 1;
      const bossScale = boss ? 4.8 + this.state.bossCount * 0.7 : 1;
      const enemy = {
        id: this.state.nextEnemyId++,
        typeId,
        x,
        y,
        radius: def.radius * (boss ? 2.1 : elite ? 1.35 : 1),
        hp: def.hp * timeScale * phaseScale * eliteScale * bossScale,
        maxHp: def.hp * timeScale * phaseScale * eliteScale * bossScale,
        speed: def.speed * (boss ? 0.9 : elite ? 1.08 : 1),
        damage: def.damage * (boss ? 1.8 : elite ? 1.35 : 1),
        xp: def.xp * eliteScale,
        elite,
        boss,
        color: boss ? "#ffdb67" : elite ? "#fff3ab" : def.color,
        orbitPhase: this.random() * Math.PI * 2,
        flash: 0,
        abilityTimer: 4.5,
        summonTimer: 3.2,
        dead: false,
      };
      this.state.enemies.push(enemy);
      return enemy;
    }
    updateEnemies(dt) {
      const player = this.state.player;
      for (const enemy of this.state.enemies) {
        if (enemy.dead) continue;
        if (enemy.flash > 0) enemy.flash -= dt;
        let direction = normalize(player.x - enemy.x, player.y - enemy.y, 1, 0);
        if (enemy.typeId === "skitter" && !enemy.boss) {
          enemy.orbitPhase += dt * 2.4;
          direction = normalize(direction.x + Math.cos(enemy.orbitPhase) * 0.8, direction.y + Math.sin(enemy.orbitPhase) * 0.8, direction.x, direction.y);
        }
        if (enemy.boss) {
          enemy.abilityTimer -= dt;
          enemy.summonTimer -= dt;
          if (enemy.abilityTimer <= 0) {
            enemy.abilityTimer = 4.3;
            this.state.effects.push({ id: this.state.nextEffectId++, kind: "enemyPulse", x: enemy.x, y: enemy.y, radius: 150, life: 0.5, maxLife: 0.5, color: "#ffd770" });
            if (Math.hypot(player.x - enemy.x, player.y - enemy.y) <= 150 + player.radius) this.damagePlayer(enemy.damage * 0.75);
          }
          if (enemy.summonTimer <= 0) {
            enemy.summonTimer = 5.8;
            for (let i = 0; i < 4; i += 1) {
              const minionAngle = (Math.PI * 2 * i) / 4 + this.random() * 0.4;
              this.state.enemies.push({
                id: this.state.nextEnemyId++,
                typeId: "drone",
                x: enemy.x + Math.cos(minionAngle) * 42,
                y: enemy.y + Math.sin(minionAngle) * 42,
                radius: 14,
                hp: 32 + this.state.time * 0.12,
                maxHp: 32 + this.state.time * 0.12,
                speed: 92,
                damage: 8,
                xp: 8,
                elite: false,
                boss: false,
                color: "#f4667e",
                orbitPhase: this.random() * Math.PI * 2,
                flash: 0,
                abilityTimer: 0,
                summonTimer: 0,
                dead: false,
              });
            }
          }
        }
        enemy.x += direction.x * enemy.speed * dt;
        enemy.y += direction.y * enemy.speed * dt;
        if (Math.hypot(player.x - enemy.x, player.y - enemy.y) <= player.radius + enemy.radius) {
          this.damagePlayer(enemy.damage);
          const push = normalize(player.x - enemy.x, player.y - enemy.y, 1, 0);
          enemy.x -= push.x * 26;
          enemy.y -= push.y * 26;
        }
      }
    }

    damagePlayer(amount) {
      if (this.state.player.invuln > 0) return;
      this.state.player.invuln = 0.75;
      this.state.player.health -= amount;
      this.state.screenShake = Math.max(this.state.screenShake, 0.5);
      if (this.state.player.health <= 0) {
        this.state.player.health = 0;
        this.state.message = "The groove fell apart. Press Enter to retry.";
        this.state.messageTimer = 4;
        this.setMode("gameover");
      }
    }

    updateProjectiles(dt) {
      for (const projectile of this.state.projectiles) {
        projectile.x += projectile.vx * dt;
        projectile.y += projectile.vy * dt;
        projectile.life -= dt;
        if (projectile.kind === "bomb") {
          projectile.vx *= 0.997;
          projectile.vy *= 0.997;
        }
        for (const enemy of this.state.enemies) {
          if (enemy.dead || projectile.hitIds.has(enemy.id)) continue;
          if (Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y) <= enemy.radius + projectile.radius) {
            projectile.hitIds.add(enemy.id);
            if (projectile.kind === "bomb") {
              this.explodeBomb(projectile);
              projectile.dead = true;
              break;
            }
            this.damageEnemy(enemy, projectile.damage, projectile.knockback, projectile, enemy);
            projectile.pierce -= 1;
            if (projectile.pierce <= 0) {
              projectile.dead = true;
              break;
            }
          }
        }
        if (projectile.life <= 0 || Math.abs(projectile.x) > CONFIG.arenaWidth || Math.abs(projectile.y) > CONFIG.arenaHeight) {
          if (projectile.kind === "bomb" && !projectile.dead) this.explodeBomb(projectile);
          projectile.dead = true;
        }
      }
    }

    explodeBomb(projectile) {
      this.state.effects.push({ id: this.state.nextEffectId++, kind: "burst", x: projectile.x, y: projectile.y, radius: projectile.splashRadius, life: 0.35, maxLife: 0.35, color: projectile.color });
      for (const enemy of this.state.enemies) {
        if (!enemy.dead && Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y) <= enemy.radius + projectile.splashRadius) {
          this.damageEnemy(enemy, projectile.damage, projectile.knockback, projectile, enemy);
        }
      }
    }

    updateEffects(dt) {
      for (const effect of this.state.effects) effect.life -= dt;
    }

    updatePickups(dt) {
      const pickupRadius = this.getComputedStats().pickupRadius;
      for (const pickup of this.state.pickups) {
        pickup.bob += dt * 3.4;
        const distance = Math.hypot(pickup.x - this.state.player.x, pickup.y - this.state.player.y);
        if (distance <= pickupRadius + 120) {
          const direction = normalize(this.state.player.x - pickup.x, this.state.player.y - pickup.y, 1, 0);
          const pull = distance <= pickupRadius ? 360 : 170;
          pickup.x += direction.x * pull * dt;
          pickup.y += direction.y * pull * dt;
        }
        if (distance <= pickupRadius) {
          pickup.dead = true;
          this.collectXp(pickup.value);
        }
      }
    }

    collectXp(value) {
      this.state.xp += value;
      while (this.state.xp >= this.state.xpToNext) {
        this.state.xp -= this.state.xpToNext;
        this.state.level += 1;
        this.state.pendingLevels += 1;
        this.state.xpToNext = this.xpForLevel(this.state.level);
      }
      if (this.state.pendingLevels > 0 && this.state.mode === "playing") this.openLevelUp();
    }

    openLevelUp() {
      this.state.pendingLevels -= 1;
      this.state.choices = this.rollChoices();
      this.state.player.health = clamp(this.state.player.health + this.state.player.maxHealth * 0.08, 0, this.state.player.maxHealth);
      this.setMode("levelup");
    }

    canOfferArrangementChoice() {
      return this.state.ownedWeapons.length >= 4 && this.state.arrangementLevel < 4;
    }

    rollChoices() {
      const choices = [];
      const used = new Set();
      const newWeapons = Object.keys(WEAPONS).filter((weaponId) => !this.state.weaponStates[weaponId]);
      if (newWeapons.length > 0 && this.state.ownedWeapons.length < 4) {
        const weaponId = newWeapons[Math.floor(this.random() * newWeapons.length)];
        choices.push(this.makeWeaponChoice(weaponId, true));
        used.add("weapon:" + weaponId);
      }

      while (choices.length < CONFIG.levelChoices) {
        const pools = [];
        if (newWeapons.length > 0 && this.state.ownedWeapons.length < 4) pools.push("newWeapon");
        if (this.getUpgradeableWeapons().length > 0) pools.push("upgrade");
        if (this.getRelicCandidates().length > 0) pools.push("relic");
        if (this.canOfferArrangementChoice()) pools.push("arrangement");
        if (!pools.length) break;

        const pool = pools[Math.floor(this.random() * pools.length)];
        let choice = null;

        if (pool === "newWeapon") {
          const candidates = newWeapons.filter((weaponId) => !used.has("weapon:" + weaponId));
          if (candidates.length) {
            const weaponId = candidates[Math.floor(this.random() * candidates.length)];
            choice = this.makeWeaponChoice(weaponId, true);
            used.add("weapon:" + weaponId);
          }
        } else if (pool === "upgrade") {
          const candidates = this.getUpgradeableWeapons().filter((weaponId) => !used.has("upgrade:" + weaponId));
          if (candidates.length) {
            const weaponId = candidates[Math.floor(this.random() * candidates.length)];
            choice = this.makeWeaponChoice(weaponId, false);
            used.add("upgrade:" + weaponId);
          }
        } else if (pool === "relic") {
          const candidates = this.getRelicCandidates().filter((relicId) => !used.has("relic:" + relicId));
          if (candidates.length) {
            const relicId = candidates[Math.floor(this.random() * candidates.length)];
            choice = this.makeRelicChoice(relicId);
            used.add("relic:" + relicId);
          }
        } else if (pool === "arrangement" && !used.has("arrangement")) {
          choice = this.makeArrangementChoice();
          used.add("arrangement");
        }

        if (choice) choices.push(choice);
        else if (pools.length === 1) break;
      }

      while (choices.length < CONFIG.levelChoices) {
        const fallbackWeapon = this.getUpgradeableWeapons()[0];
        if (!fallbackWeapon) break;
        choices.push(this.makeWeaponChoice(fallbackWeapon, false));
      }
      return choices.slice(0, CONFIG.levelChoices);
    }

    getUpgradeableWeapons() {
      return this.state.ownedWeapons.filter((weaponId) => this.state.weaponStates[weaponId].level < 5);
    }

    getRelicCandidates() {
      const owned = this.state.relicStates;
      const ownedIds = Object.keys(owned);
      const tierable = ownedIds.filter((id) => owned[id] < RELICS[id].maxRank);
      const unowned = Object.keys(RELICS).filter((id) => !owned[id]);
      return this.state.relicOrder.length < 4 ? tierable.concat(unowned) : tierable;
    }

    makeWeaponChoice(weaponId, isNew) {
      const def = WEAPONS[weaponId];
      const level = isNew ? 1 : this.state.weaponStates[weaponId].level + 1;
      return {
        kind: isNew ? "newWeapon" : "weaponUpgrade",
        id: weaponId,
        title: isNew ? def.name : def.name + " Lv." + level,
        subtitle: isNew ? def.description : "Increase power and unlock richer phrase variants.",
        color: def.color,
        tag: isNew ? "Weapon" : "Upgrade",
      };
    }

    makeRelicChoice(relicId) {
      const def = RELICS[relicId];
      const currentRank = this.state.relicStates[relicId] || 0;
      const nextRank = currentRank + 1;
      return {
        kind: "relic",
        id: relicId,
        title: def.name + " R" + nextRank,
        subtitle: def.lines[nextRank - 1],
        color: def.color,
        tag: def.type === "rhythm" ? "Rhythm Relic" : "Combat Relic",
      };
    }

    makeArrangementChoice() {
      const nextLevel = this.state.arrangementLevel + 1;
      return {
        kind: "arrangement",
        id: "arrangement",
        title: "Arrangement Layer " + nextLevel,
        subtitle: "Grow the backing track and trigger a remix phrase without adding lane clutter.",
        color: "#7cf3cb",
        tag: "Song Layer",
      };
    }

    applyChoice(choice) {
      if (choice.kind === "newWeapon") this.acquireWeapon(choice.id, false);
      else if (choice.kind === "weaponUpgrade") this.upgradeWeapon(choice.id);
      else if (choice.kind === "relic") this.acquireRelic(choice.id);
      else if (choice.kind === "arrangement") this.upgradeArrangement();

      if (this.state.pendingLevels > 0) this.openLevelUp();
      else {
        this.state.choices = [];
        this.setMode("playing");
      }
    }

    acquireWeapon(weaponId, instant) {
      if (this.state.weaponStates[weaponId]) {
        this.upgradeWeapon(weaponId);
        return;
      }
      if (this.state.ownedWeapons.length >= 4) return;

      const activationTime = instant ? this.state.time : Math.ceil(this.state.time / CONFIG.loopDuration) * CONFIG.loopDuration;
      this.state.ownedWeapons.push(weaponId);
      this.state.weaponStates[weaponId] = { level: 1, activationTime };
      this.state.message = instant || activationTime === this.state.time ? WEAPONS[weaponId].name + " joins the mix." : WEAPONS[weaponId].name + " will lock in on the next phrase.";
      this.state.messageTimer = 2.8;
      this.ensureUpcomingNotes();
      this.updateCursorMode();
    }

    upgradeWeapon(weaponId) {
      const weaponState = this.state.weaponStates[weaponId];
      if (!weaponState) return;
      weaponState.level = clamp(weaponState.level + 1, 1, 5);
      this.state.message = WEAPONS[weaponId].name + " evolved to Lv." + weaponState.level + ".";
      this.state.messageTimer = 2.2;
    }

    upgradeArrangement() {
      this.state.arrangementLevel = clamp(this.state.arrangementLevel + 1, 0, 4);
      this.queueRemixLoops(2, "arrangement", "Arrangement Swell");
    }

    acquireRelic(relicId) {
      const current = this.state.relicStates[relicId] || 0;
      if (current === 0 && this.state.relicOrder.length >= 4) return;
      const nextRank = clamp(current + 1, 1, RELICS[relicId].maxRank);
      this.state.relicStates[relicId] = nextRank;
      if (current === 0) this.state.relicOrder.push(relicId);
      if (relicId === "ironChorus") {
        const gained = [0, 25, 40, 60][nextRank];
        const previousGain = [0, 25, 40, 60][current];
        this.state.player.maxHealth += gained - previousGain;
        this.state.player.health = clamp(this.state.player.health + [0, 10, 14, 18][nextRank], 0, this.state.player.maxHealth);
      }
      this.state.message = RELICS[relicId].name + " reached rank " + nextRank + ".";
      this.state.messageTimer = 2.5;
    }

    cleanup() {
      this.state.enemies = this.state.enemies.filter((enemy) => !enemy.dead);
      this.state.projectiles = this.state.projectiles.filter((projectile) => !projectile.dead);
      this.state.effects = this.state.effects.filter((effect) => effect.life > 0);
      this.state.pickups = this.state.pickups.filter((pickup) => !pickup.dead);
      this.state.notes = this.state.notes.filter((note) => !note.resolved || this.state.time - note.hitTime < 0.34);
    }

    toggleFullscreen() {
      if (!document.fullscreenElement) canvas.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    }

    getCameraState(applyShake) {
      const halfWidth = CONFIG.width / 2;
      const halfHeight = CONFIG.height / 2;
      const baseX = clamp(this.state.player.x, -CONFIG.arenaWidth / 2 + halfWidth, CONFIG.arenaWidth / 2 - halfWidth);
      const baseY = clamp(this.state.player.y, -CONFIG.arenaHeight / 2 + halfHeight, CONFIG.arenaHeight / 2 - halfHeight);
      const shakeAmount = applyShake && this.state.screenShake > 0 ? 8 * this.state.screenShake : 0;
      const shakeX = shakeAmount ? Math.sin(this.state.time * 41) * shakeAmount * 0.35 : 0;
      const shakeY = shakeAmount ? Math.cos(this.state.time * 47) * shakeAmount * 0.35 : 0;
      return { x: baseX + shakeX, y: baseY + shakeY };
    }

    worldToScreen(x, y, applyShake) {
      const camera = this.getCameraState(applyShake !== false);
      return { x: x - camera.x + CONFIG.width / 2, y: y - camera.y + CONFIG.height / 2 };
    }

    screenToWorld(x, y) {
      const camera = this.getCameraState(false);
      return { x: x - CONFIG.width / 2 + camera.x, y: y - CONFIG.height / 2 + camera.y };
    }

    refreshMouseWorld() {
      const world = this.screenToWorld(this.state.mouse.screenX, this.state.mouse.screenY);
      this.state.mouse.worldX = clamp(world.x, -CONFIG.arenaWidth / 2 + 10, CONFIG.arenaWidth / 2 - 10);
      this.state.mouse.worldY = clamp(world.y, -CONFIG.arenaHeight / 2 + 10, CONFIG.arenaHeight / 2 - 10);
    }

    getReticleWorld() {
      return { x: this.state.mouse.worldX, y: this.state.mouse.worldY };
    }

    render() {
      ctx.clearRect(0, 0, CONFIG.width, CONFIG.height);
      this.renderBackground();
      this.renderArena();
      this.renderProjectiles();
      this.renderEffects();
      this.renderPickups();
      this.renderEnemies();
      this.renderPlayer();
      this.renderReticle();
      this.renderNoteLane();
      this.renderHud();
      this.renderOverlay();
    }

    renderBackground() {
      const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
      gradient.addColorStop(0, "#0c1223");
      gradient.addColorStop(1, "#04070f");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
      ctx.save();
      ctx.globalAlpha = 0.13;
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#183259" : "#0d223a";
        ctx.beginPath();
        ctx.arc(140 + i * 150, 150 + Math.sin(this.state.time + i) * 18, 90, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderArena() {
      const topLeft = this.worldToScreen(-CONFIG.arenaWidth / 2, -CONFIG.arenaHeight / 2);
      const bottomRight = this.worldToScreen(CONFIG.arenaWidth / 2, CONFIG.arenaHeight / 2);
      ctx.save();
      const floor = ctx.createRadialGradient(CONFIG.width / 2, CONFIG.height / 2 + 40, 40, CONFIG.width / 2, CONFIG.height / 2 + 40, CONFIG.width * 0.7);
      floor.addColorStop(0, "#13243f");
      floor.addColorStop(1, "#09111f");
      ctx.fillStyle = floor;
      ctx.fillRect(topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y);
      ctx.strokeStyle = "rgba(152, 205, 255, 0.08)";
      ctx.lineWidth = 1;
      const gridSize = 80;
      for (let x = Math.floor((-CONFIG.arenaWidth / 2) / gridSize) * gridSize; x <= CONFIG.arenaWidth / 2; x += gridSize) {
        const a = this.worldToScreen(x, -CONFIG.arenaHeight / 2);
        const b = this.worldToScreen(x, CONFIG.arenaHeight / 2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let y = Math.floor((-CONFIG.arenaHeight / 2) / gridSize) * gridSize; y <= CONFIG.arenaHeight / 2; y += gridSize) {
        const a = this.worldToScreen(-CONFIG.arenaWidth / 2, y);
        const b = this.worldToScreen(CONFIG.arenaWidth / 2, y);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 3;
      ctx.strokeRect(topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y);
      if (this.state.remixFlashTimer > 0) {
        ctx.strokeStyle = "rgba(255, 202, 116, " + clamp(this.state.remixFlashTimer / 2.2, 0, 1) * 0.55 + ")";
        ctx.lineWidth = 6;
        ctx.strokeRect(topLeft.x + 2, topLeft.y + 2, bottomRight.x - topLeft.x - 4, bottomRight.y - topLeft.y - 4);
      }
      ctx.restore();
    }

    renderProjectiles() {
      for (const projectile of this.state.projectiles) {
        const screen = this.worldToScreen(projectile.x, projectile.y);
        ctx.save();
        ctx.fillStyle = projectile.color;
        ctx.shadowColor = projectile.color;
        ctx.shadowBlur = projectile.kind === "bomb" ? 18 : 8;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, projectile.radius, 0, Math.PI * 2);
        ctx.fill();
        if (projectile.kind === "bomb") {
          ctx.strokeStyle = "rgba(255,255,255,0.5)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, projectile.radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    renderEffects() {
      for (const effect of this.state.effects) {
        const alpha = clamp(effect.life / effect.maxLife, 0, 1);
        if (effect.kind === "beam") {
          const start = this.worldToScreen(effect.x, effect.y);
          const end = this.worldToScreen(effect.x2, effect.y2);
          ctx.save();
          ctx.strokeStyle = effect.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = effect.width * alpha;
          ctx.lineCap = "round";
          ctx.shadowColor = effect.color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
          ctx.restore();
        } else if (effect.kind === "pulse" || effect.kind === "enemyPulse" || effect.kind === "burst") {
          const screen = this.worldToScreen(effect.x, effect.y);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = effect.color;
          ctx.lineWidth = effect.kind === "burst" ? 4 : 6;
          ctx.beginPath();
          const radius = effect.kind === "burst" ? effect.radius * (1.15 - alpha * 0.3) : effect.radius * (1 - alpha * 0.5);
          ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    renderPickups() {
      for (const pickup of this.state.pickups) {
        const screen = this.worldToScreen(pickup.x, pickup.y);
        ctx.save();
        ctx.fillStyle = pickup.color;
        ctx.shadowColor = pickup.color;
        ctx.shadowBlur = 12;
        const radius = pickup.radius + Math.sin(pickup.bob) * 1.2;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    renderEnemies() {
      for (const enemy of this.state.enemies) {
        const screen = this.worldToScreen(enemy.x, enemy.y);
        ctx.save();
        ctx.fillStyle = enemy.flash > 0 ? "#ffffff" : enemy.color;
        ctx.shadowColor = enemy.color;
        ctx.shadowBlur = enemy.boss ? 20 : enemy.elite ? 12 : 6;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        if (enemy.elite || enemy.boss) {
          ctx.strokeStyle = enemy.boss ? "#fff2b2" : "#fffdf1";
          ctx.lineWidth = enemy.boss ? 4 : 2;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, enemy.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(5, 9, 18, 0.55)";
        ctx.fillRect(screen.x - enemy.radius, screen.y - enemy.radius - 14, enemy.radius * 2, 6);
        ctx.fillStyle = enemy.boss ? "#ffd770" : "#7cf0ff";
        ctx.fillRect(screen.x - enemy.radius, screen.y - enemy.radius - 14, enemy.radius * 2 * clamp(enemy.hp / enemy.maxHp, 0, 1), 6);
        ctx.restore();
      }
    }

    renderPlayer() {
      const screen = this.worldToScreen(this.state.player.x, this.state.player.y);
      const player = this.state.player;
      ctx.save();
      ctx.translate(screen.x, screen.y);
      ctx.rotate(Math.atan2(player.facingY, player.facingX));
      ctx.fillStyle = player.invuln > 0 ? "#ffe6e6" : "#f6fbff";
      ctx.shadowColor = "#91ddff";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, 12);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, -12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (this.state.overdriveTimer > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 213, 108, 0.7)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, 24 + Math.sin(this.state.time * 10) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderReticle() {
      if (!this.shouldShowReticle()) return;
      const target = this.getReticleWorld();
      const screen = this.worldToScreen(target.x, target.y);
      const pulse = 1 + Math.sin(this.state.time * 9) * 0.08;
      ctx.save();
      const pendingDoubleTap = this.state.notes.some((note) => !note.resolved && note.type === "doubleTap" && note.awaitingSecondTap);
      ctx.strokeStyle = pendingDoubleTap ? "#ffc176" : "#f5f8ff";
      ctx.lineWidth = 2.2;
      ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 12 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(screen.x - 18, screen.y);
      ctx.lineTo(screen.x - 8, screen.y);
      ctx.moveTo(screen.x + 8, screen.y);
      ctx.lineTo(screen.x + 18, screen.y);
      ctx.moveTo(screen.x, screen.y - 18);
      ctx.lineTo(screen.x, screen.y - 8);
      ctx.moveTo(screen.x, screen.y + 8);
      ctx.lineTo(screen.x, screen.y + 18);
      ctx.stroke();
      ctx.restore();
    }

    drawLaneNoteShape(note, x, y, size, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = note.color;
      ctx.strokeStyle = note.color;
      ctx.shadowColor = note.color;
      ctx.shadowBlur = note.resolved ? 16 : 8;
      if (note.type === "accent") {
        ctx.translate(x, y);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillRect(-size * 0.75, -size * 0.75, size * 1.5, size * 1.5);
        ctx.rotate(-Math.PI * 0.25);
        ctx.translate(-x, -y);
      } else if (note.type === "doubleTap") {
        ctx.fillRect(x - size * 0.85, y - size * 0.85, size * 1.7, size * 1.7);
        ctx.strokeRect(x - size * 0.85, y - size * 0.85, size * 1.7, size * 1.7);
        if (note.awaitingSecondTap) {
          ctx.fillStyle = "rgba(255, 246, 221, 0.65)";
          ctx.beginPath();
          ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = note.color;
        }
      } else if (note.type === "release") {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size * 0.9, y + size * 0.7);
        ctx.lineTo(x - size * 0.9, y + size * 0.7);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#09101c";
      ctx.font = "bold 12px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(note.icon, x, y + 1);
      ctx.restore();
    }

    renderNoteLane() {
      const laneY = CONFIG.height - 184;
      const startX = CONFIG.width - 110;
      const hitX = CONFIG.width * 0.5;
      const panelTop = laneY - 64;
      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 28, 0.72)";
      ctx.fillRect(hitX - 470, panelTop, 590, 156);
      ctx.strokeStyle = "rgba(130, 214, 255, 0.25)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX, laneY);
      ctx.lineTo(hitX, laneY);
      ctx.stroke();

      for (let beat = 0; beat <= CONFIG.loopBeats; beat += 1) {
        const x = lerp(startX, hitX, beat / CONFIG.loopBeats);
        const major = beat % 4 === 0;
        ctx.strokeStyle = major ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.035)";
        ctx.lineWidth = major ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, laneY - 30);
        ctx.lineTo(x, laneY + 30);
        ctx.stroke();
      }

      const pulse = 1 + 0.08 * Math.sin((this.state.songBeat / CONFIG.loopBeats) * Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 230, 148, 0.95)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(hitX, laneY, 18 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 236, 176, 0.22)";
      ctx.beginPath();
      ctx.arc(hitX, laneY, 13 * pulse, 0, Math.PI * 2);
      ctx.fill();

      for (const note of this.state.notes) {
        if (note.resolved) continue;
        const awaitingSecondTap = note.type === "doubleTap" && note.awaitingSecondTap;
        if (!awaitingSecondTap && note.spawnTime > this.state.time + 0.01) continue;

        const progress = awaitingSecondTap ? 1 : clamp((this.state.time - note.spawnTime) / CONFIG.noteTravelTime, 0, 1.2);
        const x = awaitingSecondTap ? hitX : lerp(startX, hitX, progress);
        const size = awaitingSecondTap ? 18 + Math.sin(this.state.time * 16) * 1.4 : note.type === "doubleTap" ? 16 : 15;
        const alpha = 1;

        if (note.type === "holdStart" && note.releaseTime) {
          const releaseSpawn = note.releaseTime - CONFIG.noteTravelTime;
          const releaseProgress = clamp((this.state.time - releaseSpawn) / CONFIG.noteTravelTime, 0, 1.2);
          const releaseX = lerp(startX, hitX, releaseProgress);
          ctx.save();
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = note.color;
          ctx.lineWidth = 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, laneY);
          ctx.lineTo(releaseX, laneY);
          ctx.stroke();
          ctx.restore();
        }

        this.drawLaneNoteShape(note, x, laneY, size, alpha);

        if (awaitingSecondTap) {
          const total = Math.max(0.001, note.doubleTapDeadline - note.hitTime);
          const ratio = clamp((note.doubleTapDeadline - this.state.time) / total, 0, 1);
          ctx.fillStyle = "rgba(255, 180, 96, 0.9)";
          ctx.fillRect(hitX - 110, laneY + 28, 220 * ratio, 7);
          ctx.strokeStyle = "rgba(255, 221, 168, 0.85)";
          ctx.strokeRect(hitX - 110, laneY + 28, 220, 7);
        }
      }

      if (this.state.lastJudgmentTimer > 0) {
        const color = this.state.lastJudgment.indexOf("PERFECT") === 0 ? "#ffd770" : this.state.lastJudgment.indexOf("GOOD") === 0 || this.state.lastJudgment.indexOf("2TAP") >= 0 ? "#9ef7ff" : "#ff8a8a";
        ctx.save();
        ctx.fillStyle = color;
        ctx.font = "bold 20px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText(this.state.lastJudgment, hitX, laneY - 42);
        ctx.restore();
      }

      const holdCount = Object.keys(this.state.activeHolds).length;
      if (holdCount > 0) {
        ctx.fillStyle = "#9ef7ff";
        ctx.font = "bold 13px Trebuchet MS";
        ctx.textAlign = "left";
        ctx.fillText("HOLD x" + holdCount, hitX - 240, laneY + 54);
      }

      const pendingDoubleTap = this.state.notes.filter((note) => !note.resolved && note.type === "doubleTap" && note.awaitingSecondTap);
      if (pendingDoubleTap.length > 0) {
        pendingDoubleTap.sort((a, b) => a.doubleTapDeadline - b.doubleTapDeadline);
        ctx.fillStyle = "#ffcf98";
        ctx.font = "bold 13px Trebuchet MS";
        ctx.textAlign = "left";
        ctx.fillText("2TAP x" + pendingDoubleTap.length + "  next in " + rounded(Math.max(0, pendingDoubleTap[0].doubleTapDeadline - this.state.time)) + "s", hitX - 240, laneY + 72);
      }

      ctx.fillStyle = "#dfe9ff";
      ctx.font = "14px Trebuchet MS";
      ctx.textAlign = "left";
      ctx.fillText("SPACE: tap notes / release R notes / tap 2 twice before next hit", hitX - 235, laneY + 92);
      ctx.restore();
    }
    renderHud() {
      ctx.save();
      ctx.fillStyle = "rgba(7, 14, 28, 0.76)";
      ctx.fillRect(24, 24, 298, 332);
      ctx.fillRect(CONFIG.width - 318, 24, 294, 320);

      const map = this.getMapDefinition();
      const phase = this.getCurrentPhaseConfig();
      const phaseProgress = this.getPhaseProgress();
      const stageLabel = this.getCurrentLoopPatternLabel();

      ctx.fillStyle = "#f5f8ff";
      ctx.font = "bold 26px Trebuchet MS";
      ctx.textAlign = "left";
      ctx.fillText("Rhythm Survivors", 42, 54);
      ctx.font = "16px Trebuchet MS";
      ctx.fillStyle = "#bcd4ff";
      ctx.fillText(this.formatTime(this.state.time) + " / 20:00", 42, 80);
      ctx.fillText("Score " + Math.floor(this.state.score), 42, 102);
      ctx.fillText("Combo " + this.state.combo + "  Best " + this.state.bestCombo, 42, 124);
      ctx.fillText("Refund " + this.state.beatRefundCharges, 42, 146);
      ctx.fillText("Arrangement " + this.getArrangementIntensity(), 42, 168);
      ctx.fillText(map.name + "  " + phase.name + " " + (this.state.phaseState === "boss" ? "Boss" : "Combat"), 42, 190);
      if (this.state.phaseState === "combat" && !this.state.finalPhaseCleared) {
        const bossIn = Math.max(0, Math.ceil(phase.duration - this.state.phaseTime));
        ctx.fillText("Boss in " + bossIn + "s", 42, 212);
      } else if (this.state.phaseState === "boss") {
        ctx.fillText("Boss active: break through.", 42, 212);
      } else {
        ctx.fillText("Final phase cleared: endless encore.", 42, 212);
      }
      ctx.fillText("Loop " + stageLabel + " (" + Math.round(phaseProgress * 100) + "%)", 42, 234);

      if (this.state.overdriveTimer > 0) {
        ctx.fillStyle = "#ffd770";
        ctx.fillText("Overdrive " + rounded(this.state.overdriveTimer) + "s", 42, 256);
      }

      const hpRatio = clamp(this.state.player.health / this.state.player.maxHealth, 0, 1);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(42, 272, 252, 12);
      ctx.fillStyle = "#ff7e8e";
      ctx.fillRect(42, 272, 252 * hpRatio, 12);
      ctx.fillStyle = "#f5f8ff";
      ctx.fillText(Math.ceil(this.state.player.health) + " / " + Math.ceil(this.state.player.maxHealth) + " HP", 42, 302);
      const xpRatio = clamp(this.state.xp / this.state.xpToNext, 0, 1);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(42, 314, 252, 10);
      ctx.fillStyle = "#6ed0ff";
      ctx.fillRect(42, 314, 252 * xpRatio, 10);
      ctx.fillStyle = "#f5f8ff";
      ctx.fillText("Level " + this.state.level, 42, 338);

      ctx.font = "bold 18px Trebuchet MS";
      ctx.fillText("Weapons", CONFIG.width - 300, 54);
      ctx.font = "14px Trebuchet MS";
      let rowY = 82;
      for (const weaponId of this.state.ownedWeapons) {
        const def = WEAPONS[weaponId];
        const weaponState = this.state.weaponStates[weaponId];
        const active = this.state.time >= weaponState.activationTime;
        ctx.fillStyle = def.color;
        ctx.fillRect(CONFIG.width - 300, rowY - 12, 14, 14);
        ctx.fillStyle = "#f5f8ff";
        const aim = def.aimMode === "directional" ? " [mouse]" : "";
        ctx.fillText(def.name + " Lv." + weaponState.level + aim + (active ? "" : " queued"), CONFIG.width - 278, rowY);
        rowY += 24;
      }
      rowY += 6;
      ctx.font = "bold 18px Trebuchet MS";
      ctx.fillText("Relics", CONFIG.width - 300, rowY);
      rowY += 26;
      ctx.font = "14px Trebuchet MS";
      for (let i = 0; i < 4; i += 1) {
        const relicId = this.state.relicOrder[i];
        if (!relicId) {
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fillRect(CONFIG.width - 300, rowY - 12, 18, 18);
          ctx.fillStyle = "#8ea8d8";
          ctx.fillText("Empty slot", CONFIG.width - 272, rowY + 1);
          rowY += 24;
          continue;
        }
        const def = RELICS[relicId];
        ctx.fillStyle = def.color;
        ctx.fillRect(CONFIG.width - 300, rowY - 12, 18, 18);
        ctx.fillStyle = "#f5f8ff";
        ctx.fillText(def.name + " R" + this.state.relicStates[relicId], CONFIG.width - 272, rowY + 1);
        rowY += 24;
      }

      if (this.state.messageTimer > 0) {
        ctx.fillStyle = "rgba(7, 14, 28, 0.82)";
        ctx.fillRect(CONFIG.width * 0.5 - 220, CONFIG.height - 86, 440, 44);
        ctx.fillStyle = "#f5f8ff";
        ctx.textAlign = "center";
        ctx.font = "bold 18px Trebuchet MS";
        ctx.fillText(this.state.message, CONFIG.width * 0.5, CONFIG.height - 58);
      }
      ctx.restore();
    }
    renderOverlay() {
      if (this.state.mode === "title") {
        ctx.save();
        ctx.fillStyle = "rgba(4, 8, 18, 0.72)";
        ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
        ctx.fillStyle = "#f5f8ff";
        ctx.textAlign = "center";
        ctx.font = "bold 48px Trebuchet MS";
        ctx.fillText(TITLE_LINES[0], CONFIG.width / 2, 180);
        ctx.font = "20px Trebuchet MS";
        TITLE_LINES.slice(1).forEach((line, index) => {
          ctx.fillStyle = index === TITLE_LINES.length - 2 ? "#ffd770" : "#d7e6ff";
          ctx.fillText(line, CONFIG.width / 2, 250 + index * 34);
        });
        ctx.fillStyle = "rgba(9, 20, 39, 0.95)";
        ctx.fillRect(CONFIG.width / 2 - 300, 430, 600, 186);
        ctx.fillStyle = "#d7e6ff";
        ctx.font = "16px Trebuchet MS";
        [
          "Start with Kick Cannon. Add up to 4 total weapons to build the soundtrack.",
          "Perfect hits enlarge attacks. Misses still fire, but only at 25% power.",
          "Special notes: Accent (!) Hold (H + R) and Double Tap (2) evolve the loop.",
          "Directional weapons use mouse targeting with a live reticle.",
          "Each map runs 3 phases with a boss break between escalation stages.",
        ].forEach((line, index) => {
          ctx.fillText(line, CONFIG.width / 2, 466 + index * 28);
        });

        const noteLegend = [
          { type: "tap", icon: "K", color: "#ff7b54", label: "Tap" },
          { type: "accent", icon: "!", color: "#ffe38c", label: "Accent" },
          { type: "holdStart", icon: "H", color: "#9df0ff", label: "Hold" },
          { type: "release", icon: "R", color: "#ffd3f3", label: "Release" },
          { type: "doubleTap", icon: "2", color: "#ffc17a", label: "Double Tap" },
        ];
        ctx.fillStyle = "rgba(8, 18, 34, 0.92)";
        ctx.fillRect(CONFIG.width / 2 - 320, 632, 640, 72);
        ctx.fillStyle = "#dce9ff";
        ctx.font = "13px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText("Note Preview", CONFIG.width / 2, 648);
        noteLegend.forEach((entry, index) => {
          const x = CONFIG.width / 2 - 250 + index * 125;
          const y = 674;
          this.drawLaneNoteShape({ type: entry.type, icon: entry.icon, color: entry.color, resolved: false }, x, y, 13, 1);
          ctx.fillStyle = "#dce9ff";
          ctx.font = "12px Trebuchet MS";
          ctx.fillText(entry.label, x, y + 22);
        });
        ctx.restore();
      } else if (this.state.mode === "levelup") {
        ctx.save();
        ctx.fillStyle = "rgba(3, 8, 16, 0.76)";
        ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
        ctx.fillStyle = "#f5f8ff";
        ctx.textAlign = "center";
        ctx.font = "bold 34px Trebuchet MS";
        ctx.fillText("Choose Your Next Layer", CONFIG.width / 2, 126);
        ctx.font = "16px Trebuchet MS";
        ctx.fillStyle = "#c6dbff";
        ctx.fillText("Press 1, 2, or 3", CONFIG.width / 2, 154);
        this.cardRects = [];
        const cardWidth = 300;
        const gap = 24;
        const startX = CONFIG.width / 2 - (cardWidth * 3 + gap * 2) / 2;
        for (let i = 0; i < this.state.choices.length; i += 1) {
          const choice = this.state.choices[i];
          const x = startX + i * (cardWidth + gap);
          const y = 210;
          this.cardRects.push({ x, y, w: cardWidth, h: 270 });
          ctx.fillStyle = "rgba(11, 21, 42, 0.96)";
          ctx.fillRect(x, y, cardWidth, 270);
          ctx.strokeStyle = choice.color;
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, cardWidth, 270);
          ctx.fillStyle = choice.color;
          ctx.fillRect(x + 18, y + 18, 50, 50);
          ctx.fillStyle = "#08111d";
          ctx.font = "bold 18px Trebuchet MS";
          ctx.fillText(String(i + 1), x + 43, y + 48);
          ctx.textAlign = "left";
          ctx.fillStyle = "#f5f8ff";
          ctx.font = "bold 24px Trebuchet MS";
          ctx.fillText(choice.title, x + 88, y + 44);
          ctx.font = "14px Trebuchet MS";
          ctx.fillStyle = "#b1c9f4";
          ctx.fillText(choice.tag, x + 88, y + 70);
          ctx.fillStyle = "#d9e8ff";
          ctx.font = "16px Trebuchet MS";
          this.wrapText(choice.subtitle, x + 24, y + 112, cardWidth - 48, 24);
          ctx.fillStyle = "#90b4ff";
          ctx.fillText("Click or press " + (i + 1), x + 24, y + 232);
          ctx.textAlign = "center";
        }
        ctx.restore();
      } else if (this.state.mode === "gameover" || this.state.mode === "victory") {
        ctx.save();
        ctx.fillStyle = "rgba(4, 8, 18, 0.78)";
        ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f5f8ff";
        ctx.font = "bold 44px Trebuchet MS";
        ctx.fillText(this.state.mode === "victory" ? "Set Complete" : "Set Crashed", CONFIG.width / 2, 220);
        ctx.font = "20px Trebuchet MS";
        ctx.fillStyle = "#d7e6ff";
        ctx.fillText("Time " + this.formatTime(this.state.time), CONFIG.width / 2, 282);
        ctx.fillText("Kills " + this.state.kills, CONFIG.width / 2, 316);
        ctx.fillText("Accuracy P/G/M " + this.state.accuracy.perfect + "/" + this.state.accuracy.good + "/" + this.state.accuracy.miss, CONFIG.width / 2, 350);
        ctx.fillText("Press Enter to restart", CONFIG.width / 2, 416);
        ctx.restore();
      }
    }

    wrapText(text, x, y, maxWidth, lineHeight) {
      const words = text.split(" ");
      let line = "";
      let lineIndex = 0;
      for (const word of words) {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, y + lineIndex * lineHeight);
          line = word;
          lineIndex += 1;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, y + lineIndex * lineHeight);
    }

    formatTime(time) {
      const total = Math.floor(time);
      const minutes = Math.floor(total / 60).toString().padStart(2, "0");
      const seconds = (total % 60).toString().padStart(2, "0");
      return minutes + ":" + seconds;
    }

    renderGameToText() {
      const map = this.getMapDefinition();
      const phase = this.getCurrentPhaseConfig();
      const phaseProgress = this.getPhaseProgress();

      const visibleEnemies = this.state.enemies.filter((enemy) => {
        const screen = this.worldToScreen(enemy.x, enemy.y, false);
        return screen.x >= -40 && screen.x <= CONFIG.width + 40 && screen.y >= -40 && screen.y <= CONFIG.height + 40;
      }).slice(0, 12).map((enemy) => ({
        type: enemy.boss ? "boss" : enemy.elite ? "elite-" + enemy.typeId : enemy.typeId,
        id: enemy.id,
        x: rounded(enemy.x),
        y: rounded(enemy.y),
        hp: rounded(enemy.hp),
        r: rounded(enemy.radius),
      }));

      const activeNotes = this.state.notes.filter((note) => {
        if (note.resolved) return false;
        if (note.awaitingSecondTap) return true;
        return note.spawnTime <= this.state.time + 0.1 && note.hitTime >= this.state.time - CONFIG.missWindow;
      }).sort((a, b) => a.hitTime - b.hitTime).slice(0, 14).map((note) => ({
        weapon: note.weaponId,
        type: note.type,
        input: note.input,
        hitIn: rounded(note.hitTime - this.state.time),
        secondTapIn: note.awaitingSecondTap ? rounded(note.doubleTapDeadline - this.state.time) : null,
        travel: rounded(note.hitTime - note.spawnTime),
        remixProfile: note.remixProfile || null,
      }));

      const holds = Object.keys(this.state.activeHolds).map((weaponId) => {
        const hold = this.state.activeHolds[weaponId];
        return { weaponId, endsIn: rounded(hold.endTime - this.state.time), stability: rounded(hold.stability) };
      });

      const remixLoops = Object.keys(this.state.remixLoopMap).map((loopKey) => ({
        loop: Number(loopKey),
        profile: this.state.remixLoopMap[loopKey],
      })).filter((entry) => entry.loop >= this.currentLoopIndex()).sort((a, b) => a.loop - b.loop).slice(0, 6);

      return JSON.stringify({
        mode: this.state.mode,
        coordinateSystem: "World origin at arena center; +x right, +y down. Camera follows player.",
        time: rounded(this.state.time),
        map: {
          id: map.id,
          name: map.name,
          phaseIndex: this.state.phaseIndex,
          phaseName: phase.name,
          phaseState: this.state.phaseState,
          phaseTime: rounded(this.state.phaseTime),
          phaseDuration: rounded(phase.duration),
          phaseProgress: rounded(phaseProgress),
          activeBossId: this.state.activeBossId,
          finalPhaseCleared: this.state.finalPhaseCleared,
        },
        song: {
          beat: rounded(this.state.songBeat),
          loopBeats: CONFIG.loopBeats,
          loopIndex: this.currentLoopIndex(),
          arrangement: this.getArrangementIntensity(),
          loopStage: this.getCurrentLoopStage(),
          loopLabel: this.getCurrentLoopPatternLabel(),
          remixLoops,
        },
        player: {
          x: rounded(this.state.player.x),
          y: rounded(this.state.player.y),
          health: rounded(this.state.player.health),
          maxHealth: rounded(this.state.player.maxHealth),
          facing: [rounded(this.state.player.facingX), rounded(this.state.player.facingY)],
        },
        mouse: { worldX: rounded(this.state.mouse.worldX), worldY: rounded(this.state.mouse.worldY), reticle: this.shouldShowReticle() },
        xp: { level: this.state.level, current: rounded(this.state.xp), next: rounded(this.state.xpToNext) },
        combo: this.state.combo,
        overdrive: rounded(this.state.overdriveTimer),
        beatRefundCharges: this.state.beatRefundCharges,
        weapons: this.state.ownedWeapons.map((weaponId) => ({
          id: weaponId,
          level: this.state.weaponStates[weaponId].level,
          active: this.state.time >= this.state.weaponStates[weaponId].activationTime,
          activationTime: rounded(this.state.weaponStates[weaponId].activationTime),
          aimMode: WEAPONS[weaponId].aimMode,
        })),
        relics: this.state.relicOrder.map((relicId) => ({ id: relicId, rank: this.state.relicStates[relicId] })),
        special: {
          holds,
          doubleTapArmed: this.state.notes.filter((note) => !note.resolved && note.type === "doubleTap" && note.awaitingSecondTap).slice(0, 4).map((note) => ({ weaponId: note.weaponId, endsIn: rounded(note.doubleTapDeadline - this.state.time), seed: note.doubleTapSeedJudgment || "good" })),
        },
        enemies: visibleEnemies,
        notes: activeNotes,
        pickups: this.state.pickups.slice(0, 6).map((pickup) => ({ x: rounded(pickup.x), y: rounded(pickup.y), value: pickup.value })),
      });
    }
  }

  new RhythmSurvivorsGame();
})();



























