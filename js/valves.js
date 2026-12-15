/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Interactive Steam Valve Controls (Canvas Wheels + Keyboard + Dock Sync)
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class ValveSystem {
    constructor() {
      this.activeValves = {
        'alpha-in': false,
        'alpha-out': false,
        'beta-in': false,
        'beta-out': false,
        'equalize': false
      };
      this.angles = {
        'alpha-in': 0,
        'alpha-out': 0,
        'beta-in': 0,
        'beta-out': 0,
        'equalize': 0
      };
      this.hitZones = [];
      this.activePointers = new Map();
      this.hoveredValve = null;
      this.steamTimer = 0;
    }

    reset() {
      for (const k of Object.keys(this.activeValves)) {
        this.activeValves[k] = false;
      }
      this.activePointers.clear();
      this.syncDockButtons();
    }

    layout() {
      // Hit zones are updated dynamically during render from current metrics
    }

    setValveState(id, isActive) {
      if (!(id in this.activeValves)) return;
      const wasActive = this.activeValves[id];
      this.activeValves[id] = !!isActive;
      if (isActive && !wasActive && Nautilus.Audio) {
        const mode = id.endsWith('-in') ? 'intake' : id === 'equalize' ? 'sync' : 'vent';
        Nautilus.Audio.playValve(mode);
      }
      this.syncDockButtons();
    }

    syncDockButtons() {
      const buttons = document.querySelectorAll('.valve-btn[data-valve]');
      buttons.forEach((btn) => {
        const id = btn.getAttribute('data-valve');
        if (this.activeValves[id]) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    onKeyDown(key, code) {
      if (key === 'q') this.setValveState('alpha-in', true);
      if (key === 'a') this.setValveState('alpha-out', true);
      if (key === 'e') this.setValveState('beta-in', true);
      if (key === 'd') this.setValveState('beta-out', true);
      if (code === 'Space') this.setValveState('equalize', true);
    }

    onKeyUp(key, code) {
      if (key === 'q') this.setValveState('alpha-in', false);
      if (key === 'a') this.setValveState('alpha-out', false);
      if (key === 'e') this.setValveState('beta-in', false);
      if (key === 'd') this.setValveState('beta-out', false);
      if (code === 'Space') this.setValveState('equalize', false);
    }

    findHit(x, y) {
      for (const z of this.hitZones) {
        const dx = x - z.x;
        const dy = y - z.y;
        if (dx * dx + dy * dy <= z.r * z.r * 1.25) {
          return z.id;
        }
      }
      return null;
    }

    onPointerDown(x, y, pointerId = 0) {
      const hit = this.findHit(x, y);
      if (hit) {
        this.activePointers.set(pointerId, hit);
        this.setValveState(hit, true);
      }
    }

    onPointerMove(x, y) {
      this.hoveredValve = this.findHit(x, y);
      if (Nautilus.Engine && Nautilus.Engine.canvas) {
        Nautilus.Engine.canvas.style.cursor = this.hoveredValve ? 'pointer' : 'default';
      }
    }

    onPointerUp(pointerId = 0) {
      if (this.activePointers.has(pointerId)) {
        const valveId = this.activePointers.get(pointerId);
        this.activePointers.delete(pointerId);
        // Only deactivate if no other pointer is holding the same valve
        let stillHeld = false;
        for (const v of this.activePointers.values()) {
          if (v === valveId) {
            stillHeld = true;
            break;
          }
        }
        if (!stillHeld) {
          this.setValveState(valveId, false);
        }
      }
    }

    update(dt) {
      this.steamTimer += dt;
      const emitSteam = this.steamTimer >= 0.06;
      if (emitSteam) this.steamTimer = 0;

      for (const z of this.hitZones) {
        const active = this.activeValves[z.id];
        if (active) {
          const dir = z.id.endsWith('-in') ? 1 : -1;
          this.angles[z.id] += dir * dt * 6.5;

          if (emitSteam && Nautilus.Particles) {
            if (z.id.endsWith('-out')) {
              Nautilus.Particles.spawnSteam(z.x, z.y - z.r, (Math.random() - 0.5) * 0.4, -1, 'rgba(255, 200, 120, 0.55)');
            } else if (z.id.endsWith('-in')) {
              Nautilus.Particles.spawnSteam(z.x, z.y + z.r * 0.6, (Math.random() - 0.5) * 0.5, 0.8, 'rgba(0, 240, 255, 0.45)');
            } else if (z.id === 'equalize') {
              Nautilus.Particles.spawnSpark(z.x, z.y, '#c77dff', 2);
            }
          }
        }
      }
    }

    render(ctx, metrics) {
      if (!Nautilus.Chambers) return;
      const geo = Nautilus.Chambers.getGeometry(metrics);
      const s = geo.scale;
      const vr = Math.max(14, 24 * s);
      const compact = metrics.w < 640;

      this.hitZones = [
        { id: 'alpha-in', x: geo.alpha.x - Math.max(24, 46 * s), y: geo.alpha.y + geo.alpha.h * 0.5 + Math.max(22, 34 * s), r: vr, label: 'IN +', key: 'Q', color: '#00f0ff', compact },
        { id: 'alpha-out', x: geo.alpha.x + Math.max(24, 46 * s), y: geo.alpha.y + geo.alpha.h * 0.5 + Math.max(22, 34 * s), r: vr, label: 'VENT −', key: 'A', color: '#ffb703', compact },
        { id: 'beta-in', x: geo.beta.x - Math.max(24, 46 * s), y: geo.beta.y + geo.beta.h * 0.5 + Math.max(22, 34 * s), r: vr, label: 'IN +', key: 'E', color: '#00f0ff', compact },
        { id: 'beta-out', x: geo.beta.x + Math.max(24, 46 * s), y: geo.beta.y + geo.beta.h * 0.5 + Math.max(22, 34 * s), r: vr, label: 'VENT −', key: 'D', color: '#ffb703', compact },
        { id: 'equalize', x: geo.core.x, y: geo.core.y + geo.core.r + Math.max(30, 52 * s), r: vr * 1.05, label: 'SYNC', key: 'SPACE', color: '#c77dff', compact }
      ];

      for (const z of this.hitZones) {
        this.drawValveWheel(ctx, z, s);
      }
    }

    drawValveWheel(ctx, z, scale) {
      const active = this.activeValves[z.id];
      const hovered = this.hoveredValve === z.id;
      const angle = this.angles[z.id] || 0;

      ctx.save();
      ctx.translate(z.x, z.y);

      // Glow Halo when active or hovered
      if (active || hovered) {
        ctx.shadowColor = z.color;
        ctx.shadowBlur = active ? 20 : 12;
      }

      // Base ring
      ctx.fillStyle = active ? 'rgba(15, 42, 78, 0.95)' : 'rgba(8, 22, 44, 0.9)';
      ctx.strokeStyle = active ? '#ffffff' : z.color;
      ctx.lineWidth = (active ? 3.2 : 2.2) * scale;
      ctx.beginPath();
      ctx.arc(0, 0, z.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Rotating spokes
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2.6 * scale;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (z.r - 4 * scale), Math.sin(a) * (z.r - 4 * scale));
        ctx.stroke();
      }
      ctx.fillStyle = '#e6f2ff';
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Label underneath
      ctx.fillStyle = active ? '#ffffff' : '#9bb6d8';
      ctx.font = `700 ${Math.max(9, Math.round(10 * scale))}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = 'center';
      const text = z.compact ? z.label : `${z.label} [${z.key}]`;
      ctx.fillText(text, 0, z.r + Math.max(12, 15 * scale));

      ctx.restore();
    }
  }

  Nautilus.Valves = new ValveSystem();
})(window);
