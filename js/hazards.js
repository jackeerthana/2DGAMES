/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Moving Abyssal Environmental Hazards (Hydrothermal Vents & Leviathan EMPs)
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class HazardManager {
    constructor() {
      this.enabled = false;
      this.mode = 'none'; // 'none' | 'vents' | 'leviathan' | 'combined'
      this.timer = 0;
      this.interval = 9.0;
      this.activeHazard = null;
      this.activeVent = null;
    }

    reset(levelDef) {
      this.enabled = !!(levelDef && levelDef.hazardsEnabled);
      this.mode = (levelDef && levelDef.hazardMode) || 'none';
      this.interval = (levelDef && levelDef.hazardInterval) || 9.0;
      this.timer = 3.8;
      this.activeHazard = null;
      this.activeVent = null;
    }

    update(dt, engine) {
      if (!this.enabled || this.mode === 'none') return;

      const metrics = engine.getLayoutMetrics();

      // 1. Update active moving Leviathan
      if (this.activeHazard) {
        const h = this.activeHazard;
        h.progress += dt / h.duration;
        h.x = h.startX + (h.endX - h.startX) * h.progress;
        h.y = h.baseY + Math.sin(h.progress * Math.PI * 3) * 28 * metrics.scale;

        if (!h.triggered && Math.abs(h.x - h.targetX) < 28 * metrics.scale) {
          h.triggered = true;
          this.triggerImpact(engine, h.targetNode, h.impulse, h.targetX, h.y);
        }

        if (h.progress >= 1) {
          this.activeHazard = null;
        }
      }

      // 2. Update active Hydrothermal Vent Plume
      if (this.activeVent) {
        const v = this.activeVent;
        v.elapsed += dt;
        if (!v.triggered && v.elapsed >= v.telegraphTime) {
          v.triggered = true;
          this.triggerImpact(engine, v.targetNode, v.impulse, v.x, v.y);
        }
        if (v.elapsed >= v.totalTime) {
          this.activeVent = null;
        }
      }

      // 3. Spawn next hazard when clear
      if (!this.activeHazard && !this.activeVent) {
        this.timer -= dt;
        if (this.timer <= 0) {
          if (this.mode === 'vents') {
            this.spawnVent(metrics);
          } else if (this.mode === 'leviathan') {
            this.spawnLeviathan(metrics);
          } else if (this.mode === 'combined') {
            if (Math.random() > 0.45) {
              this.spawnLeviathan(metrics);
            } else {
              this.spawnVent(metrics);
            }
          }
          this.timer = this.interval;
        }
      }
    }

    triggerImpact(engine, targetNode, impulse, fxX, fxY) {
      if (Nautilus.Simulation) {
        Nautilus.Simulation.applyHazardImpulse(targetNode, impulse);
      }
      if (Nautilus.Particles) {
        Nautilus.Particles.spawnSpark(fxX, fxY, impulse > 0 ? '#ffb703' : '#c77dff', 14);
      }
      if (Nautilus.Audio) Nautilus.Audio.playWarning();
      engine.triggerShake(4.2, 0.22);

      if (Nautilus.UI) {
        Nautilus.UI.showHint(
          impulse > 0
            ? `THERMAL SURGE ON NODE ${targetNode.toUpperCase()}! VENT OR SYNC!`
            : `ABYSSAL DRAIN ON NODE ${targetNode.toUpperCase()}! OPEN INTAKE!`
        );
      }
    }

    spawnVent(metrics) {
      if (!Nautilus.Chambers) return;
      const geo = Nautilus.Chambers.getGeometry(metrics);
      const targetNode = Math.random() > 0.5 ? 'alpha' : 'beta';
      const targetBox = targetNode === 'alpha' ? geo.alpha : geo.beta;
      this.activeVent = {
        targetNode,
        x: targetBox.x,
        y: targetBox.y + targetBox.h * 0.5,
        impulse: 15,
        elapsed: 0,
        telegraphTime: 1.6,
        totalTime: 2.8,
        triggered: false
      };
    }

    spawnLeviathan(metrics) {
      if (!Nautilus.Chambers) return;
      const geo = Nautilus.Chambers.getGeometry(metrics);
      const fromLeft = Math.random() > 0.5;
      const targetNode = Math.random() > 0.5 ? 'alpha' : 'beta';
      const targetBox = targetNode === 'alpha' ? geo.alpha : geo.beta;
      const impulse = Math.random() > 0.4 ? 17 : -15;

      this.activeHazard = {
        startX: fromLeft ? -80 : metrics.w + 80,
        endX: fromLeft ? metrics.w + 80 : -80,
        x: fromLeft ? -80 : metrics.w + 80,
        baseY: targetBox.y,
        y: targetBox.y,
        targetX: targetBox.x,
        targetNode,
        impulse,
        progress: 0,
        duration: 4.2,
        triggered: false,
        fromLeft
      };
    }

    render(ctx, metrics, t) {
      if (!this.enabled) return;
      const s = metrics.scale;

      // Render Hydrothermal Vent Plume
      if (this.activeVent) {
        const v = this.activeVent;
        ctx.save();
        const intensity = v.triggered
          ? Math.max(0, 1 - (v.elapsed - v.telegraphTime) / (v.totalTime - v.telegraphTime))
          : 0.35 + 0.35 * Math.sin(t * 14);
        const plumeGrad = ctx.createLinearGradient(v.x, metrics.h, v.x, v.y - 160 * s);
        plumeGrad.addColorStop(0, `rgba(255, 140, 0, ${0.5 * intensity})`);
        plumeGrad.addColorStop(1, 'rgba(255, 183, 3, 0)');
        ctx.fillStyle = plumeGrad;
        const w = (v.triggered ? 74 : 46) * s;
        ctx.fillRect(v.x - w / 2, v.y - 150 * s, w, metrics.h - (v.y - 150 * s));
        ctx.restore();
      }

      // Render Moving Leviathan
      if (this.activeHazard) {
        const h = this.activeHazard;
        ctx.save();

        if (!h.triggered) {
          ctx.strokeStyle = h.impulse > 0 ? 'rgba(255, 89, 120, 0.32)' : 'rgba(199, 125, 255, 0.32)';
          ctx.setLineDash([8, 8]);
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(h.targetX, h.baseY - 120 * s);
          ctx.lineTo(h.targetX, h.baseY + 120 * s);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.translate(h.x, h.y);
        if (!h.fromLeft) ctx.scale(-1, 1);

        const glow = h.impulse > 0 ? '#ff5978' : '#c77dff';
        ctx.shadowColor = glow;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = glow;
        ctx.lineWidth = 7 * s;
        ctx.lineCap = 'round';

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const segX = -i * 16 * s;
          const segY = Math.sin(t * 10 + i * 0.9) * 8 * s;
          if (i === 0) ctx.moveTo(segX, segY);
          else ctx.lineTo(segX, segY);
        }
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(4 * s, -2 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }
  }

  Nautilus.Hazards = new HazardManager();
})(window);
