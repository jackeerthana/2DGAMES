/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Moving Abyssal Environmental Hazards (Leviathan EMP & Hydrothermal Surges)
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class HazardManager {
    constructor() {
      this.enabled = false;
      this.timer = 0;
      this.interval = 9.5;
      this.activeHazard = null;
      this.ventPlumes = [];
    }

    reset(levelDef) {
      this.enabled = !!(levelDef && levelDef.hazardsEnabled);
      this.interval = (levelDef && levelDef.hazardInterval) || 9.5;
      this.timer = 4.0; // Initial grace period before first hazard
      this.activeHazard = null;
      this.ventPlumes = [];
    }

    update(dt, engine) {
      if (!this.enabled) return;

      const metrics = engine.getLayoutMetrics();

      // Update active moving Leviathan / Surge
      if (this.activeHazard) {
        const h = this.activeHazard;
        h.progress += dt / h.duration;
        h.x = h.startX + (h.endX - h.startX) * h.progress;
        h.y = h.baseY + Math.sin(h.progress * Math.PI * 3) * 28 * metrics.scale;

        // Trigger impact when crossing target node X
        if (!h.triggered && Math.abs(h.x - h.targetX) < 28 * metrics.scale) {
          h.triggered = true;
          if (Nautilus.Simulation) {
            Nautilus.Simulation.applyHazardImpulse(h.targetNode, h.impulse);
          }
          if (Nautilus.Particles) {
            Nautilus.Particles.spawnSpark(h.targetX, h.y, h.impulse > 0 ? '#ff5978' : '#c77dff', 14);
          }
          if (Nautilus.Audio) Nautilus.Audio.playWarning();
          engine.triggerShake(4.5, 0.22);

          if (Nautilus.UI) {
            Nautilus.UI.showHint(
              h.impulse > 0
                ? `THERMAL SURGE ON NODE ${h.targetNode.toUpperCase()}! VENT OR SYNC!`
                : `ABYSSAL DRAIN ON NODE ${h.targetNode.toUpperCase()}! OPEN INTAKE!`
            );
          }
        }

        if (h.progress >= 1) {
          this.activeHazard = null;
        }
      } else {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.spawnLeviathan(metrics);
          this.timer = this.interval;
        }
      }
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
        duration: 4.4,
        triggered: false,
        fromLeft
      };
    }

    render(ctx, metrics, t) {
      if (!this.enabled || !this.activeHazard) return;
      const h = this.activeHazard;
      const s = metrics.scale;

      ctx.save();

      // Telegraph laser line across target node before impact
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

      // Draw Bioluminescent Abyssal Leviathan Eel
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

      // Glowing Leviathan Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4 * s, -2 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  Nautilus.Hazards = new HazardManager();
})(window);
