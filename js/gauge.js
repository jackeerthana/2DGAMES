/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Central Animated Pressure Gauge & Safe Operating Band Display
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class PressureGauge {
    constructor() {
      this.displayPressure = 50;
      this.velocity = 0;
      this.startAngle = Math.PI * 0.78;
      this.endAngle = Math.PI * 2.22; // 260-degree sweep
    }

    reset(levelDef) {
      const start = levelDef ? levelDef.initialPressure : 50;
      this.displayPressure = start;
      this.velocity = 0;
    }

    layout() {}

    update(dt) {
      const target = Nautilus.Simulation ? Nautilus.Simulation.state.centralPressure : 50;
      // Spring-damper needle physics
      const stiffness = 85;
      const damping = 12;
      const force = (target - this.displayPressure) * stiffness;
      this.velocity += (force - this.velocity * damping) * dt;
      this.displayPressure += this.velocity * dt;
      this.displayPressure = Math.max(0, Math.min(100, this.displayPressure));
    }

    valToAngle(val) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      return this.startAngle + ratio * (this.endAngle - this.startAngle);
    }

    render(ctx, metrics, t) {
      if (!Nautilus.Chambers) return;
      const geo = Nautilus.Chambers.getGeometry(metrics);
      const { x, y, r } = geo.core;
      const s = geo.scale;

      const sim = Nautilus.Simulation ? Nautilus.Simulation.state : {
        centralPressure: 50,
        safeMin: 40,
        safeMax: 70,
        isCritical: false,
        chamberDiff: 0
      };

      ctx.save();
      ctx.translate(x, y);

      // 1. Dial Housing
      const dialGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      dialGrad.addColorStop(0, '#0a2142');
      dialGrad.addColorStop(0.82, '#051226');
      dialGrad.addColorStop(1, '#020812');
      ctx.fillStyle = dialGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Outer Rim
      const inBand = sim.centralPressure >= sim.safeMin && sim.centralPressure <= sim.safeMax;
      const rimColor = sim.isCritical ? '#ff3b5c' : inBand ? '#00e676' : '#ffb703';
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 3 * s;
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = sim.isCritical ? 18 + Math.sin(t * 14) * 6 : 10;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 2. Danger Zones (0-15 and 85-100)
      const trackR = r * 0.76;
      ctx.lineCap = 'round';
      ctx.lineWidth = 10 * s;

      ctx.strokeStyle = 'rgba(255, 59, 92, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, trackR, this.valToAngle(0), this.valToAngle(16));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, trackR, this.valToAngle(84), this.valToAngle(100));
      ctx.stroke();

      // 3. Base Track
      ctx.strokeStyle = 'rgba(138, 164, 200, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, trackR, this.valToAngle(16), this.valToAngle(84));
      ctx.stroke();

      // 4. Safe Operating Band Arc
      ctx.strokeStyle = '#00e676';
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 12 * s;
      ctx.beginPath();
      ctx.arc(0, 0, trackR, this.valToAngle(sim.safeMin), this.valToAngle(sim.safeMax));
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 5. Tick Marks
      ctx.strokeStyle = 'rgba(230, 242, 255, 0.5)';
      for (let v = 0; v <= 100; v += 10) {
        const a = this.valToAngle(v);
        const inner = (v % 20 === 0 ? 0.58 : 0.63) * r;
        const outer = 0.68 * r;
        ctx.lineWidth = (v % 20 === 0 ? 2 : 1) * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }

      // 6. Needle
      const needleAngle = this.valToAngle(this.displayPressure);
      ctx.save();
      ctx.rotate(needleAngle);
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(-10 * s, -3.2 * s);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(-10 * s, 3.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Center cap
      ctx.fillStyle = '#0d2240';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 7. Digital Readout inside bottom of dial
      ctx.fillStyle = '#e6f2ff';
      ctx.font = `800 ${Math.max(13, Math.round(18 * s))}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(sim.centralPressure)}`, 0, r * 0.48);

      ctx.fillStyle = '#8aa4c8';
      ctx.font = `700 ${Math.max(8, Math.round(9 * s))}px "Cascadia Code", Consolas, monospace`;
      ctx.fillText('BAR', 0, r * 0.63);

      // Sync differential indicator
      if (sim.chamberDiff > 22) {
        ctx.fillStyle = '#ffb703';
        ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Cascadia Code", Consolas, monospace`;
        ctx.fillText('SYNC DRIFT!', 0, -r * 0.34);
      }

      ctx.restore();
    }
  }

  Nautilus.Gauge = new PressureGauge();
})(window);
