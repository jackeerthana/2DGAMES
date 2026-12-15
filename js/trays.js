/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Sealed Bio-Sterilization Trays & Progress System
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class TrayManager {
    constructor() {
      this.completedCount = 0;
      this.totalTarget = 4;
      this.trayDuration = 9.5;
      this.alphaTray = { progress: 0, flash: 0, id: 1 };
      this.betaTray = { progress: 0, flash: 0, id: 2 };
      this.nextId = 3;
    }

    reset(levelDef) {
      this.completedCount = 0;
      this.totalTarget = levelDef.trayTarget || 4;
      this.trayDuration = levelDef.trayDuration || 9.5;
      this.alphaTray = { progress: 0, flash: 0, id: 1 };
      this.betaTray = { progress: 0, flash: 0, id: 2 };
      this.nextId = 3;
    }

    update(dt, engine) {
      const sim = Nautilus.Simulation ? Nautilus.Simulation.state : null;
      if (!sim) return;

      this.alphaTray.flash = Math.max(0, this.alphaTray.flash - dt * 2.4);
      this.betaTray.flash = Math.max(0, this.betaTray.flash - dt * 2.4);

      if (this.completedCount >= this.totalTarget) return;

      const syncMult = sim.chamberDiff < 18 ? 1.15 : 0.72;

      // Alpha tray sterilizes when central is in safe band and Alpha isn't wildly off
      const alphaReady = sim.inSafeBand && sim.alphaPressure >= sim.safeMin - 12 && sim.alphaPressure <= sim.safeMax + 12;
      if (alphaReady && this.completedCount < this.totalTarget) {
        this.alphaTray.progress += (dt / this.trayDuration) * syncMult;
        if (this.alphaTray.progress >= 1) {
          this.completeTray('alpha', engine, sim);
        }
      }

      // Beta tray sterilizes when central is in safe band and Beta isn't wildly off
      const betaReady = sim.inSafeBand && sim.betaPressure >= sim.safeMin - 12 && sim.betaPressure <= sim.safeMax + 12;
      if (betaReady && this.completedCount < this.totalTarget) {
        this.betaTray.progress += (dt / this.trayDuration) * syncMult;
        if (this.betaTray.progress >= 1) {
          this.completeTray('beta', engine, sim);
        }
      }
    }

    completeTray(nodeKey, engine, sim) {
      this.completedCount++;
      const tray = nodeKey === 'alpha' ? this.alphaTray : this.betaTray;
      tray.progress = 0;
      tray.flash = 1.0;
      tray.id = this.nextId++;

      sim.score += Math.round(250 * sim.combo);

      if (Nautilus.Audio) Nautilus.Audio.playTrayComplete();

      if (Nautilus.Chambers && Nautilus.Particles) {
        const geo = Nautilus.Chambers.getGeometry(engine.getLayoutMetrics());
        const targetBox = nodeKey === 'alpha' ? geo.alpha : geo.beta;
        Nautilus.Particles.spawnCelebration(targetBox.x, targetBox.y, '#00e676', 24);
      }

      if (this.completedCount >= this.totalTarget) {
        engine.completeLevel();
      }
    }

    render(ctx, metrics) {
      if (!Nautilus.Chambers) return;
      const geo = Nautilus.Chambers.getGeometry(metrics);
      const s = geo.scale;

      if (this.completedCount < this.totalTarget) {
        this.drawTray(ctx, geo.alpha, this.alphaTray, s);
        this.drawTray(ctx, geo.beta, this.betaTray, s);
      }
    }

    drawTray(ctx, box, tray, scale) {
      ctx.save();
      ctx.translate(box.x, box.y);

      const tw = 104 * scale;
      const th = 58 * scale;

      // Sealed Tray Capsule
      ctx.fillStyle = tray.flash > 0.1 ? 'rgba(0, 230, 118, 0.35)' : 'rgba(11, 29, 56, 0.92)';
      ctx.strokeStyle = tray.progress > 0.75 ? '#00e676' : '#00f0ff';
      ctx.lineWidth = 2 * scale;
      if (Nautilus.Chambers && Nautilus.Chambers.roundRect) {
        Nautilus.Chambers.roundRect(ctx, -tw / 2, -th / 2, tw, th, 10 * scale);
      } else {
        ctx.beginPath();
        ctx.rect(-tw / 2, -th / 2, tw, th);
      }
      ctx.fill();
      ctx.stroke();

      // Tray ID
      ctx.fillStyle = '#e6f2ff';
      ctx.font = `700 ${Math.max(9, Math.round(10 * scale))}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`TRAY #0${tray.id}`, 0, -8 * scale);

      // Progress Bar inside tray
      const bw = tw - 24 * scale;
      const bh = 8 * scale;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(-bw / 2, 4 * scale, bw, bh);

      ctx.fillStyle = '#00e676';
      ctx.fillRect(-bw / 2, 4 * scale, bw * Math.min(1, tray.progress), bh);

      ctx.fillStyle = '#9bb6d8';
      ctx.font = `700 ${Math.max(8, Math.round(9 * scale))}px "Cascadia Code", Consolas, monospace`;
      ctx.fillText(`${Math.floor(tray.progress * 100)}% STERILE`, 0, 22 * scale);

      ctx.restore();
    }
  }

  Nautilus.Trays = new TrayManager();
})(window);
