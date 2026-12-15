/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Core 2D Canvas Engine, Game Loop, and State Coordinator
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  const STATES = {
    BOOT: 'BOOT',
    MENU: 'MENU',
    LEVELS: 'LEVELS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    VICTORY: 'VICTORY',
    GAMEOVER: 'GAMEOVER'
  };

  Nautilus.STATES = STATES;

  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.state = STATES.BOOT;
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;

      this.lastTime = 0;
      this.elapsed = 0;
      this.shakeTime = 0;
      this.shakeMagnitude = 0;

      this.settings = {
        volume: 0.7,
        muted: false,
        screenShake: true,
        hints: true
      };

      this.progress = this.loadProgress();
      this.activeLevelIndex = 0;
      this.rafId = null;
    }

    loadProgress() {
      try {
        const raw = localStorage.getItem('nautilus_g1052_progress');
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            unlockedLevel: Math.max(1, parsed.unlockedLevel || 1),
            bestScores: parsed.bestScores || {},
            ratings: parsed.ratings || {}
          };
        }
      } catch (err) {
        // Fallback if storage is unavailable
      }
      return { unlockedLevel: 1, bestScores: {}, ratings: {} };
    }

    saveProgress() {
      try {
        localStorage.setItem('nautilus_g1052_progress', JSON.stringify(this.progress));
      } catch (err) {
        // Ignore storage quota errors
      }
    }

    init() {
      if (!this.canvas || !this.ctx) {
        console.error('Nautilus Engine: Canvas element not found.');
        return;
      }

      this.handleResize();
      window.addEventListener('resize', () => this.handleResize());

      if (Nautilus.Audio) Nautilus.Audio.init(this.settings);
      if (Nautilus.Environment) Nautilus.Environment.init(this.width, this.height);
      if (Nautilus.Particles) Nautilus.Particles.init();
      if (Nautilus.UI) Nautilus.UI.init(this);

      this.bindCanvasPointers();
      this.bindKeyboard();

      this.lastTime = performance.now();
      this.loop(this.lastTime);

      if (Nautilus.UI) {
        Nautilus.UI.runBootSequence(() => {
          this.setState(STATES.MENU);
        });
      } else {
        this.setState(STATES.MENU);
      }
    }

    handleResize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, rect.width || window.innerWidth);
      this.height = Math.max(320, rect.height || window.innerHeight);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (Nautilus.Environment) Nautilus.Environment.resize(this.width, this.height);
      if (Nautilus.Chambers) Nautilus.Chambers.layout(this.width, this.height);
      if (Nautilus.Valves) Nautilus.Valves.layout(this.width, this.height);
      if (Nautilus.Gauge) Nautilus.Gauge.layout(this.width, this.height);
    }

    getLayoutMetrics() {
      const w = this.width;
      const h = this.height;
      const topSafe = h < 620 ? 74 : 92;
      const bottomSafe = w < 780 ? 128 : 98;
      const usableH = Math.max(200, h - topSafe - bottomSafe);
      const centerX = w * 0.5;
      const centerY = topSafe + usableH * 0.48;
      const scale = Math.max(0.32, Math.min(w / 1080, usableH / 490, 1.15));
      return { w, h, centerX, centerY, usableH, topSafe, bottomSafe, scale };
    }

    setState(newState) {
      this.state = newState;
      if (Nautilus.UI) Nautilus.UI.syncScreen(newState);

      if (Nautilus.Audio) {
        if (newState === STATES.PLAYING || newState === STATES.MENU || newState === STATES.LEVELS) {
          Nautilus.Audio.setAmbientActive(true);
        }
        if (newState === STATES.PAUSED) {
          Nautilus.Audio.setAmbientLowpass(true);
        } else {
          Nautilus.Audio.setAmbientLowpass(false);
        }
      }
    }

    startLevel(levelIndex) {
      this.activeLevelIndex = levelIndex;
      const levelDef = Nautilus.Levels ? Nautilus.Levels.get(levelIndex) : null;
      if (!levelDef) return;

      if (Nautilus.Particles) Nautilus.Particles.clear();
      if (Nautilus.Hazards) Nautilus.Hazards.reset(levelDef);
      if (Nautilus.Trays) Nautilus.Trays.reset(levelDef);
      if (Nautilus.Simulation) Nautilus.Simulation.reset(levelDef);
      if (Nautilus.Valves) Nautilus.Valves.reset();
      if (Nautilus.Gauge) Nautilus.Gauge.reset(levelDef);
      if (Nautilus.Chambers) Nautilus.Chambers.layout(this.width, this.height);

      if (Nautilus.UI) {
        Nautilus.UI.updateHUD(this.getHUDSnapshot());
        Nautilus.UI.showHint(levelDef.initialHint || '');
      }

      if (Nautilus.Audio) Nautilus.Audio.playTransition();
      this.setState(STATES.PLAYING);
    }

    restartLevel() {
      this.startLevel(this.activeLevelIndex);
    }

    triggerShake(magnitude, duration) {
      if (!this.settings.screenShake) return;
      this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    getHUDSnapshot() {
      const sim = Nautilus.Simulation ? Nautilus.Simulation.state : null;
      const trays = Nautilus.Trays ? Nautilus.Trays : null;
      const level = Nautilus.Levels ? Nautilus.Levels.get(this.activeLevelIndex) : null;
      return {
        levelName: level ? level.shortTitle : 'L1',
        score: sim ? Math.floor(sim.score) : 0,
        combo: sim ? sim.combo : 1,
        traysDone: trays ? trays.completedCount : 0,
        traysTotal: trays ? trays.totalTarget : 4,
        alertText: sim ? sim.alertText : '',
        isCritical: sim ? sim.isCritical : false
      };
    }

    completeLevel() {
      const sim = Nautilus.Simulation.state;
      const trays = Nautilus.Trays;
      const finalScore = Math.floor(sim.score + sim.stabilityBonus);
      const rating = sim.stabilityRating || 'A-RANK';

      const levelNum = this.activeLevelIndex + 1;
      if (levelNum >= this.progress.unlockedLevel && levelNum < Nautilus.Levels.count()) {
        this.progress.unlockedLevel = levelNum + 1;
      }

      const prevBest = this.progress.bestScores[levelNum] || 0;
      if (finalScore > prevBest) {
        this.progress.bestScores[levelNum] = finalScore;
        this.progress.ratings[levelNum] = rating;
      }
      this.saveProgress();

      if (Nautilus.Audio) Nautilus.Audio.playVictory();
      if (Nautilus.UI) {
        Nautilus.UI.showVictory({
          score: finalScore,
          traysDone: trays.completedCount,
          traysTotal: trays.totalTarget,
          rating,
          hasNext: this.activeLevelIndex + 1 < Nautilus.Levels.count()
        });
      }
      this.setState(STATES.VICTORY);
    }

    failLevel(reason) {
      const sim = Nautilus.Simulation.state;
      const trays = Nautilus.Trays;
      if (Nautilus.Audio) Nautilus.Audio.playGameOver();
      if (Nautilus.UI) {
        Nautilus.UI.showGameOver({
          reason: reason || 'Autoclave pressure exceeded structural tolerance.',
          score: Math.floor(sim.score),
          traysDone: trays.completedCount,
          traysTotal: trays.totalTarget
        });
      }
      this.setState(STATES.GAMEOVER);
    }

    bindCanvasPointers() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
      };

      const onDown = (e) => {
        if (this.state !== STATES.PLAYING) return;
        const pos = getPos(e);
        if (Nautilus.Valves) Nautilus.Valves.onPointerDown(pos.x, pos.y);
      };

      const onMove = (e) => {
        if (this.state !== STATES.PLAYING) return;
        const pos = getPos(e);
        if (Nautilus.Valves) Nautilus.Valves.onPointerMove(pos.x, pos.y);
      };

      const onUp = () => {
        if (Nautilus.Valves) Nautilus.Valves.onPointerUp();
      };

      this.canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);

      this.canvas.addEventListener('touchstart', (e) => {
        if (this.state === STATES.PLAYING) {
          e.preventDefault();
          onDown(e);
        }
      }, { passive: false });
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onUp);
      window.addEventListener('touchcancel', onUp);
    }

    bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        if (key === 'm') {
          if (Nautilus.UI) Nautilus.UI.toggleMute();
          return;
        }

        if (key === 'escape' || key === 'p') {
          if (this.state === STATES.PLAYING) {
            this.setState(STATES.PAUSED);
          } else if (this.state === STATES.PAUSED) {
            this.setState(STATES.PLAYING);
          }
          return;
        }

        if (this.state === STATES.PLAYING) {
          if (key === 'r') {
            this.restartLevel();
            return;
          }
          if (e.code === 'Space') e.preventDefault();
          if (Nautilus.Valves) Nautilus.Valves.onKeyDown(key, e.code);
        }
      });

      window.addEventListener('keyup', (e) => {
        if (Nautilus.Valves) Nautilus.Valves.onKeyUp(e.key.toLowerCase(), e.code);
      });
    }

    loop(timestamp) {
      const rawDt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.elapsed += dt;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      if (Nautilus.Environment) {
        Nautilus.Environment.update(dt, this.state === STATES.PLAYING ? this.activeLevelIndex : 0);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeMagnitude = 0;
      }

      if (this.state === STATES.PLAYING) {
        if (Nautilus.Valves) Nautilus.Valves.update(dt);
        if (Nautilus.Hazards) Nautilus.Hazards.update(dt, this);
        if (Nautilus.Simulation) Nautilus.Simulation.update(dt, this);
        if (Nautilus.Trays) Nautilus.Trays.update(dt, this);
        if (Nautilus.Gauge) Nautilus.Gauge.update(dt);
        if (Nautilus.Chambers) Nautilus.Chambers.update(dt);
        if (Nautilus.Particles) Nautilus.Particles.update(dt);
        if (Nautilus.UI) Nautilus.UI.updateHUD(this.getHUDSnapshot());
      } else {
        if (Nautilus.Particles) Nautilus.Particles.update(dt);
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);

      if (this.shakeTime > 0 && this.settings.screenShake) {
        const dx = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
        const dy = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
        ctx.translate(dx, dy);
      }

      if (Nautilus.Environment) {
        Nautilus.Environment.render(ctx, this.elapsed);
      }

      if (
        this.state === STATES.PLAYING ||
        this.state === STATES.PAUSED ||
        this.state === STATES.VICTORY ||
        this.state === STATES.GAMEOVER
      ) {
        const metrics = this.getLayoutMetrics();
        if (Nautilus.Chambers) Nautilus.Chambers.render(ctx, metrics, this.elapsed);
        if (Nautilus.Trays) Nautilus.Trays.render(ctx, metrics, this.elapsed);
        if (Nautilus.Valves) Nautilus.Valves.render(ctx, metrics, this.elapsed);
        if (Nautilus.Gauge) Nautilus.Gauge.render(ctx, metrics, this.elapsed);
        if (Nautilus.Hazards) Nautilus.Hazards.render(ctx, metrics, this.elapsed);
      }

      if (Nautilus.Particles) {
        Nautilus.Particles.render(ctx);
      }

      ctx.restore();
    }
  }

  Nautilus.Engine = new GameEngine();

  window.addEventListener('DOMContentLoaded', () => {
    Nautilus.Engine.init();
  });
})(window);
