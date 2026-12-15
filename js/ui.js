/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * UI Controller: Screens, Level Cards, HUD, Modals & Touch Dock
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class UIController {
    constructor() {
      this.engine = null;
      this.hintTimeout = null;
      this.screens = {};
      this.modals = {};
    }

    init(engine) {
      this.engine = engine;

      this.screens = {
        BOOT: document.getElementById('screen-loading'),
        MENU: document.getElementById('screen-menu'),
        LEVELS: document.getElementById('screen-levels'),
        PLAYING: document.getElementById('screen-gameplay'),
        VICTORY: document.getElementById('screen-victory'),
        GAMEOVER: document.getElementById('screen-gameover')
      };

      this.modals = {
        pause: document.getElementById('modal-pause'),
        settings: document.getElementById('modal-settings'),
        instructions: document.getElementById('modal-instructions')
      };

      this.bindMenuButtons();
      this.bindHUDButtons();
      this.bindModalButtons();
      this.bindDockValves();
      this.syncSettingsUI();
    }

    runBootSequence(onDone) {
      const fill = document.getElementById('boot-bar-fill');
      const status = document.getElementById('boot-status');
      const steps = [
        { pct: 30, text: 'PRESSURIZING CHAMBER ALPHA & BETA...' },
        { pct: 68, text: 'INITIALIZING ABYSSAL SONAR & AUDIO...' },
        { pct: 100, text: 'SYSTEM G1052 READY.' }
      ];

      let i = 0;
      const tick = () => {
        if (i >= steps.length) {
          setTimeout(onDone, 220);
          return;
        }
        if (fill) fill.style.width = `${steps[i].pct}%`;
        if (status) status.textContent = steps[i].text;
        i++;
        setTimeout(tick, 240);
      };
      setTimeout(tick, 140);
    }

    syncScreen(state) {
      const STATES = Nautilus.STATES;

      // Hide all modals first unless paused
      this.modals.pause.classList.toggle('hidden', state !== STATES.PAUSED);

      // Map PAUSED to keep gameplay HUD visible underneath
      const targetKey = state === STATES.PAUSED ? STATES.PLAYING : state;

      Object.keys(this.screens).forEach((key) => {
        const el = this.screens[key];
        if (!el) return;
        el.classList.toggle('active', key === targetKey);
      });

      if (state === STATES.LEVELS) {
        this.renderLevelCards();
      }
    }

    transitionTo(fn) {
      const curtain = document.getElementById('transition-curtain');
      if (!curtain) {
        fn();
        return;
      }
      curtain.classList.remove('hidden');
      requestAnimationFrame(() => curtain.classList.add('visible'));
      setTimeout(() => {
        fn();
        curtain.classList.remove('visible');
        setTimeout(() => curtain.classList.add('hidden'), 220);
      }, 190);
    }

    playClick() {
      if (Nautilus.Audio) Nautilus.Audio.playClick();
    }

    bindMenuButtons() {
      const bind = (id, handler) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.playClick();
            handler();
          });
        }
      };

      bind('btn-play', () => {
        const unlocked = this.engine.progress.unlockedLevel || 1;
        const idx = Math.min(unlocked - 1, Nautilus.Levels.count() - 1);
        this.transitionTo(() => this.engine.startLevel(idx));
      });

      bind('btn-levels', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.LEVELS));
      });

      bind('btn-levels-back', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.MENU));
      });

      bind('btn-instructions', () => {
        this.modals.instructions.classList.remove('hidden');
      });

      bind('btn-menu-settings', () => {
        this.modals.settings.classList.remove('hidden');
      });

      bind('btn-menu-mute', () => this.toggleMute());
    }

    bindHUDButtons() {
      const bind = (id, handler) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.playClick();
            handler();
          });
        }
      };

      bind('btn-hud-mute', () => this.toggleMute());
      bind('btn-hud-restart', () => this.engine.restartLevel());
      bind('btn-hud-pause', () => {
        if (this.engine.state === Nautilus.STATES.PLAYING) {
          this.engine.setState(Nautilus.STATES.PAUSED);
        }
      });
    }

    bindModalButtons() {
      const bind = (id, handler) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.playClick();
            handler();
          });
        }
      };

      // Pause Modal
      bind('btn-pause-resume', () => this.engine.setState(Nautilus.STATES.PLAYING));
      bind('btn-pause-restart', () => this.engine.restartLevel());
      bind('btn-pause-settings', () => this.modals.settings.classList.remove('hidden'));
      bind('btn-pause-menu', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.MENU));
      });

      // Settings & Manual
      bind('btn-settings-close', () => this.modals.settings.classList.add('hidden'));
      bind('btn-instructions-close', () => this.modals.instructions.classList.add('hidden'));

      // Victory
      bind('btn-victory-next', () => {
        const nextIdx = this.engine.activeLevelIndex + 1;
        if (nextIdx < Nautilus.Levels.count()) {
          this.transitionTo(() => this.engine.startLevel(nextIdx));
        }
      });
      bind('btn-victory-replay', () => this.engine.restartLevel());
      bind('btn-victory-menu', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.MENU));
      });

      // Game Over
      bind('btn-gameover-retry', () => this.engine.restartLevel());
      bind('btn-gameover-levels', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.LEVELS));
      });
      bind('btn-gameover-menu', () => {
        this.transitionTo(() => this.engine.setState(Nautilus.STATES.MENU));
      });

      // Settings Controls
      const volSlider = document.getElementById('setting-volume');
      const volVal = document.getElementById('setting-volume-val');
      const muteToggle = document.getElementById('setting-mute');
      const shakeToggle = document.getElementById('setting-shake');
      const hintsToggle = document.getElementById('setting-hints');

      if (volSlider) {
        volSlider.addEventListener('input', (e) => {
          const v = Number(e.target.value) / 100;
          this.engine.settings.volume = v;
          if (volVal) volVal.textContent = `${e.target.value}%`;
          if (Nautilus.Audio) Nautilus.Audio.setVolume(v);
        });
      }

      if (muteToggle) {
        muteToggle.addEventListener('change', (e) => {
          this.setMuted(e.target.checked);
        });
      }

      if (shakeToggle) {
        shakeToggle.addEventListener('change', (e) => {
          this.engine.settings.screenShake = e.target.checked;
        });
      }

      if (hintsToggle) {
        hintsToggle.addEventListener('change', (e) => {
          this.engine.settings.hints = e.target.checked;
          if (!e.target.checked) {
            document.getElementById('hud-hint').classList.add('hidden');
          }
        });
      }
    }

    bindDockValves() {
      const buttons = document.querySelectorAll('.valve-btn[data-valve]');
      buttons.forEach((btn) => {
        const id = btn.getAttribute('data-valve');

        const activate = (e) => {
          e.preventDefault();
          if (this.engine.state !== Nautilus.STATES.PLAYING) return;
          if (btn.setPointerCapture && e.pointerId !== undefined) {
            try { btn.setPointerCapture(e.pointerId); } catch (_) {}
          }
          if (Nautilus.Valves) Nautilus.Valves.setValveState(id, true);
        };

        const deactivate = () => {
          if (Nautilus.Valves) Nautilus.Valves.setValveState(id, false);
        };

        btn.addEventListener('pointerdown', activate);
        btn.addEventListener('pointerup', deactivate);
        btn.addEventListener('pointercancel', deactivate);
        btn.addEventListener('lostpointercapture', deactivate);
      });
    }

    toggleMute() {
      this.setMuted(!this.engine.settings.muted);
    }

    setMuted(muted) {
      this.engine.settings.muted = !!muted;
      if (Nautilus.Audio) Nautilus.Audio.setMuted(muted);
      this.syncSettingsUI();
    }

    syncSettingsUI() {
      const muted = this.engine.settings.muted;
      const muteBtnIds = ['btn-menu-mute', 'btn-hud-mute'];
      muteBtnIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.textContent = muted ? '🔇' : '🔊';
          el.classList.toggle('muted', muted);
        }
      });

      const muteToggle = document.getElementById('setting-mute');
      if (muteToggle) muteToggle.checked = muted;
    }

    renderLevelCards() {
      const grid = document.getElementById('levels-grid');
      if (!grid || !Nautilus.Levels) return;
      grid.innerHTML = '';

      const levels = Nautilus.Levels.all();
      const unlocked = this.engine.progress.unlockedLevel || 1;

      levels.forEach((lvl, idx) => {
        const isLocked = lvl.id > unlocked;
        const best = this.engine.progress.bestScores[lvl.id] || 0;
        const rating = this.engine.progress.ratings[lvl.id] || '—';

        const accent = lvl.accentColor || '#00f0ff';
        const prevSector = String(lvl.id - 1).padStart(2, '0');

        const card = document.createElement('article');
        card.className = `level-card${isLocked ? ' locked' : ''}`;
        card.innerHTML = `
          <div class="level-art ${lvl.artClass}">
            <span class="level-art-badge">${lvl.code}</span>
            <span class="level-status-tag ${isLocked ? 'locked' : ''}">
              ${isLocked ? 'LOCKED' : 'UNLOCKED'}
            </span>
            <svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true">
              <circle cx="24" cy="36" r="16" fill="none" stroke="${accent}" stroke-width="2.5"/>
              <circle cx="86" cy="36" r="16" fill="none" stroke="${accent}" stroke-width="2.5"/>
              <line x1="40" y1="36" x2="70" y2="36" stroke="#ffb703" stroke-width="3"/>
              <circle cx="55" cy="36" r="10" fill="#08162c" stroke="#00e676" stroke-width="2.5"/>
            </svg>
          </div>
          <div class="level-body">
            <span class="eyebrow">${lvl.depth}</span>
            <h3>${lvl.title}</h3>
            <p>${lvl.description}</p>
            <div class="level-meta">
              <span>TRAYS: ${lvl.trayTarget}</span>
              <span>BEST: ${best} (${rating})</span>
            </div>
            <button class="btn ${isLocked ? 'btn-ghost' : 'btn-primary'}" ${isLocked ? 'disabled' : ''}>
              ${isLocked ? `CLEAR SECTOR ${prevSector} FIRST` : 'DEPLOY TO SECTOR'}
            </button>
          </div>
        `;

        if (!isLocked) {
          const btn = card.querySelector('button');
          btn.addEventListener('click', () => {
            this.playClick();
            this.transitionTo(() => this.engine.startLevel(idx));
          });
        }

        grid.appendChild(card);
      });
    }

    updateHUD(snap) {
      const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      set('hud-level-name', snap.levelName);
      set('hud-trays', `${snap.traysDone} / ${snap.traysTotal}`);
      set('hud-score', String(snap.score).padStart(4, '0'));
      set('hud-combo', `x${snap.combo.toFixed(1)}`);

      const banner = document.getElementById('hud-alert-banner');
      const alertText = document.getElementById('hud-alert-text');
      if (banner && alertText) {
        if (snap.alertText) {
          banner.classList.remove('hidden');
          alertText.textContent = snap.alertText;
        } else {
          banner.classList.add('hidden');
        }
      }
    }

    showHint(text) {
      const hintEl = document.getElementById('hud-hint');
      const hintText = document.getElementById('hud-hint-text');
      if (!hintEl || !hintText) return;

      if (!text || !this.engine.settings.hints) {
        hintEl.classList.add('hidden');
        return;
      }

      hintText.textContent = text;
      hintEl.classList.remove('hidden');

      clearTimeout(this.hintTimeout);
      this.hintTimeout = setTimeout(() => {
        hintEl.classList.add('hidden');
      }, 6500);
    }

    showVictory(data) {
      document.getElementById('victory-score').textContent = data.score;
      document.getElementById('victory-trays').textContent = `${data.traysDone} / ${data.traysTotal}`;
      document.getElementById('victory-rating').textContent = data.rating;

      const nextBtn = document.getElementById('btn-victory-next');
      if (nextBtn) {
        nextBtn.classList.toggle('hidden', !data.hasNext);
      }
    }

    showGameOver(data) {
      document.getElementById('gameover-reason').textContent = data.reason;
      document.getElementById('gameover-score').textContent = data.score;
      document.getElementById('gameover-trays').textContent = `${data.traysDone} / ${data.traysTotal}`;
    }
  }

  Nautilus.UI = new UIController();
})(window);
