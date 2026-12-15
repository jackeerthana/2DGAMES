/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Central Autoclave & Dual Interconnected Chamber Nodes Renderer
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class ChamberRenderer {
    constructor() {
      this.gearAngle = 0;
      this.pulseOffset = 0;
      this.layoutCache = null;
    }

    layout(w, h) {
      this.layoutCache = { w, h };
    }

    getGeometry(metrics) {
      const { centerX, centerY, scale } = metrics;
      const nodeOffset = 290 * scale;
      const nodeW = 186 * scale;
      const nodeH = 246 * scale;
      const coreR = 92 * scale;

      return {
        alpha: { x: centerX - nodeOffset, y: centerY + 10 * scale, w: nodeW, h: nodeH },
        beta: { x: centerX + nodeOffset, y: centerY + 10 * scale, w: nodeW, h: nodeH },
        core: { x: centerX, y: centerY - 26 * scale, r: coreR },
        scale
      };
    }

    update(dt) {
      const sim = Nautilus.Simulation ? Nautilus.Simulation.state : null;
      const speed = sim ? 0.6 + (sim.centralPressure / 100) * 2.2 : 0.8;
      this.gearAngle += dt * speed;
      this.pulseOffset = (this.pulseOffset + dt * (sim && sim.syncActive ? 3.2 : 1.1)) % 1;
    }

    render(ctx, metrics, t) {
      const geo = this.getGeometry(metrics);
      const sim = Nautilus.Simulation ? Nautilus.Simulation.state : {
        alphaPressure: 50,
        betaPressure: 50,
        centralPressure: 50,
        safeMin: 40,
        safeMax: 70,
        syncActive: false,
        alphaThermal: 0,
        betaThermal: 0
      };

      // 1. Interconnecting Conduits & Energy Pulses
      this.drawConduit(ctx, geo.alpha.x + geo.alpha.w * 0.42, geo.alpha.y - 24 * geo.scale, geo.core.x - geo.core.r * 0.85, geo.core.y + 18 * geo.scale, sim.alphaPressure, sim.syncActive, geo.scale);
      this.drawConduit(ctx, geo.beta.x - geo.beta.w * 0.42, geo.beta.y - 24 * geo.scale, geo.core.x + geo.core.r * 0.85, geo.core.y + 18 * geo.scale, sim.betaPressure, sim.syncActive, geo.scale);

      // Lower Cross-Equalizer Pipe
      this.drawCrossPipe(ctx, geo.alpha.x + geo.alpha.w * 0.44, geo.alpha.y + 52 * geo.scale, geo.beta.x - geo.beta.w * 0.44, geo.beta.y + 52 * geo.scale, sim.syncActive, geo.scale);

      // 2. Central Autoclave Manifold Housing (behind Gauge)
      this.drawCoreHousing(ctx, geo.core, sim, geo.scale, t);

      // 3. Node Alpha (Left) & Node Beta (Right)
      this.drawChamberNode(ctx, geo.alpha, 'NODE ALPHA', sim.alphaPressure, sim.safeMin, sim.safeMax, sim.alphaThermal, geo.scale, t);
      this.drawChamberNode(ctx, geo.beta, 'NODE BETA', sim.betaPressure, sim.safeMin, sim.safeMax, sim.betaThermal, geo.scale, t);
    }

    drawConduit(ctx, x1, y1, x2, y2, pressure, syncActive, scale) {
      ctx.save();
      ctx.lineCap = 'round';

      // Outer armored pipe
      ctx.strokeStyle = '#102542';
      ctx.lineWidth = 18 * scale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Inner glowing stream
      const color = syncActive ? '#c77dff' : pressure > 75 ? '#ff5978' : '#00f0ff';
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 6 * scale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Moving energy pulse dot
      const px = x1 + (x2 - x1) * this.pulseOffset;
      const py = y1 + (y2 - y1) * this.pulseOffset;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawCrossPipe(ctx, x1, y1, x2, y2, syncActive, scale) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0d1f3a';
      ctx.lineWidth = 14 * scale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = syncActive ? '#d6a4ff' : 'rgba(157, 78, 221, 0.38)';
      ctx.lineWidth = syncActive ? 6 * scale : 3 * scale;
      if (syncActive) {
        ctx.shadowColor = '#9d4edd';
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    drawCoreHousing(ctx, core, sim, scale, t) {
      ctx.save();
      ctx.translate(core.x, core.y);

      // Rotating outer mechanical gear ring
      ctx.save();
      ctx.rotate(this.gearAngle * 0.5);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.24)';
      ctx.lineWidth = 5 * scale;
      const teeth = 16;
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, core.r + 14 * scale, a, a + 0.18);
        ctx.stroke();
      }
      ctx.restore();

      // Core casing
      const inBand = sim.centralPressure >= sim.safeMin && sim.centralPressure <= sim.safeMax;
      const auraColor = inBand ? 'rgba(0, 230, 118, 0.22)' : 'rgba(255, 59, 92, 0.24)';
      const grad = ctx.createRadialGradient(0, 0, core.r * 0.2, 0, 0, core.r + 24 * scale);
      grad.addColorStop(0, auraColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, core.r + 24 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Piston struts
      const pistonPulse = Math.sin(t * 4) * 3 * scale;
      ctx.fillStyle = '#18355c';
      ctx.fillRect(-14 * scale, core.r - 4 * scale, 28 * scale, 24 * scale + pistonPulse);

      ctx.restore();
    }

    drawChamberNode(ctx, box, label, pressure, safeMin, safeMax, thermalBoost, scale, t) {
      ctx.save();
      const x = box.x - box.w / 2;
      const y = box.y - box.h / 2;
      const r = 18 * scale;

      // Determine chamber status color
      let accent = '#00f0ff';
      if (pressure > safeMax + 8 || pressure < safeMin - 8) {
        accent = '#ff3b5c';
      } else if (pressure >= safeMin && pressure <= safeMax) {
        accent = '#00e676';
      } else {
        accent = '#ffb703';
      }

      // Outer Armored Frame
      ctx.fillStyle = 'rgba(7, 19, 38, 0.88)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5 * scale;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      this.roundRect(ctx, x, y, box.w, box.h, r);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner Viewport Window
      const pad = 14 * scale;
      const vx = x + pad;
      const vy = y + 36 * scale;
      const vw = box.w - pad * 2;
      const vh = box.h - 72 * scale;

      ctx.save();
      this.roundRect(ctx, vx, vy, vw, vh, 10 * scale);
      ctx.clip();

      ctx.fillStyle = '#030b18';
      ctx.fillRect(vx, vy, vw, vh);

      // Pressurized Bioluminescent Fluid / Steam Level
      const fillRatio = Math.max(0.06, Math.min(0.96, pressure / 100));
      const fillH = vh * fillRatio;
      const fluidGrad = ctx.createLinearGradient(0, vy + vh - fillH, 0, vy + vh);
      fluidGrad.addColorStop(0, accent);
      fluidGrad.addColorStop(1, 'rgba(6, 25, 52, 0.92)');
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = fluidGrad;
      ctx.fillRect(vx, vy + vh - fillH, vw, fillH);

      // Wave surface
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      const waveY = vy + vh - fillH;
      for (let wx = 0; wx <= vw; wx += 8) {
        const wy = waveY + Math.sin(wx * 0.08 + t * 4.5) * 3 * scale;
        if (wx === 0) ctx.moveTo(vx + wx, wy);
        else ctx.lineTo(vx + wx, wy);
      }
      ctx.stroke();
      ctx.restore();

      // Thermal surge border overlay if affected by hazard
      if (thermalBoost > 0.05) {
        ctx.strokeStyle = `rgba(255, 110, 40, ${Math.min(0.9, thermalBoost)})`;
        ctx.lineWidth = 3 * scale;
        this.roundRect(ctx, x - 3, y - 3, box.w + 6, box.h + 6, r + 2);
        ctx.stroke();
      }

      // Header Label
      ctx.fillStyle = '#e6f2ff';
      ctx.font = `700 ${Math.max(10, Math.round(12 * scale))}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(label, box.x, y + 23 * scale);

      // Footer Pressure Readout
      ctx.fillStyle = accent;
      ctx.font = `700 ${Math.max(11, Math.round(14 * scale))}px "Cascadia Code", Consolas, monospace`;
      ctx.fillText(`${Math.round(pressure)} BAR`, box.x, y + box.h - 14 * scale);

      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  Nautilus.Chambers = new ChamberRenderer();
})(window);
