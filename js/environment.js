/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Abyssal Underwater Environment, Lighting, Flora & Sea Creatures
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class AbyssEnvironment {
    constructor() {
      this.w = 1280;
      this.h = 720;
      this.levelTheme = 0; // 0 = Awakening (Cyan/Navy), 1 = Abyssal Finale (Violet/Amber)
      this.motes = [];
      this.bubbles = [];
      this.jellies = [];
      this.flora = [];
    }

    init(w, h) {
      this.resize(w, h);
      this.seedEntities();
    }

    resize(w, h) {
      this.w = w;
      this.h = h;
      if (this.motes.length === 0) {
        this.seedEntities();
      }
    }

    seedEntities() {
      this.motes = [];
      for (let i = 0; i < 65; i++) {
        this.motes.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          r: 0.8 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 12,
          alpha: 0.15 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2
        });
      }

      this.bubbles = [];
      for (let i = 0; i < 28; i++) {
        this.bubbles.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          r: 2 + Math.random() * 5,
          vy: 18 + Math.random() * 34,
          wobble: Math.random() * Math.PI * 2
        });
      }

      this.jellies = [];
      for (let i = 0; i < 5; i++) {
        this.jellies.push({
          x: Math.random() * this.w,
          y: 80 + Math.random() * (this.h * 0.65),
          scale: 0.55 + Math.random() * 0.65,
          vx: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 14),
          phase: Math.random() * Math.PI * 2,
          hue: i % 2 === 0 ? 'cyan' : 'violet'
        });
      }

      this.flora = [];
      const count = 14;
      for (let i = 0; i < count; i++) {
        this.flora.push({
          xRatio: (i + 0.5) / count + (Math.random() - 0.5) * 0.04,
          height: 36 + Math.random() * 68,
          phase: Math.random() * Math.PI * 2,
          bulbs: 2 + Math.floor(Math.random() * 3)
        });
      }
    }

    update(dt, levelIndex) {
      this.levelTheme = levelIndex || 0;

      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.phase += dt * 1.8;
        if (m.y < -10) {
          m.y = this.h + 10;
          m.x = Math.random() * this.w;
        }
        if (m.x < -10) m.x = this.w + 10;
        if (m.x > this.w + 10) m.x = -10;
      }

      for (const b of this.bubbles) {
        b.y -= b.vy * dt;
        b.wobble += dt * 2.4;
        b.x += Math.sin(b.wobble) * 10 * dt;
        if (b.y < -20) {
          b.y = this.h + 20;
          b.x = Math.random() * this.w;
        }
      }

      for (const j of this.jellies) {
        j.x += j.vx * dt;
        j.phase += dt * 2.2;
        j.y += Math.sin(j.phase * 0.7) * 8 * dt;
        if (j.x < -90) j.x = this.w + 90;
        if (j.x > this.w + 90) j.x = -90;
      }
    }

    render(ctx, t) {
      const w = this.w;
      const h = this.h;
      const theme = this.levelTheme || 0;
      const isAbyssal = theme >= 2;

      // 1. Deep Ocean Gradient per Sector
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (theme === 1) {
        // Sector 2: Hydrothermal Rift (Teal / Warm Amber)
        grad.addColorStop(0, '#061a26');
        grad.addColorStop(0.55, '#091522');
        grad.addColorStop(1, '#07060d');
      } else if (theme === 2) {
        // Sector 3: Leviathan Corridor (Deep Violet)
        grad.addColorStop(0, '#09071a');
        grad.addColorStop(0.5, '#0b102c');
        grad.addColorStop(1, '#040610');
      } else if (theme === 3) {
        // Sector 4: Abyssal Finale (Challenger Core Crimson-Violet)
        grad.addColorStop(0, '#13061a');
        grad.addColorStop(0.5, '#120822');
        grad.addColorStop(1, '#05020a');
      } else {
        // Sector 1: Cyan Trench
        grad.addColorStop(0, '#041229');
        grad.addColorStop(0.55, '#030c1d');
        grad.addColorStop(1, '#02060f');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 2. Volumetric God-Rays
      ctx.save();
      const rayRgb = theme === 1 ? '255, 183, 3' : theme === 2 ? '157, 78, 221' : theme === 3 ? '255, 59, 92' : '0, 240, 255';
      for (let i = 0; i < 4; i++) {
        const rayX = w * (0.18 + i * 0.22) + Math.sin(t * 0.22 + i) * 35;
        const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 90, h * 0.85);
        rayGrad.addColorStop(0, `rgba(${rayRgb}, 0.065)`);
        rayGrad.addColorStop(1, `rgba(${rayRgb}, 0)`);
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(rayX - 30, 0);
        ctx.lineTo(rayX + 55, 0);
        ctx.lineTo(rayX + 180, h * 0.88);
        ctx.lineTo(rayX - 65, h * 0.88);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Distant Trench Silhouettes
      ctx.save();
      ctx.fillStyle = isAbyssal ? '#070818' : '#030a18';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.lineTo(w * 0.14, h * 0.71);
      ctx.lineTo(w * 0.28, h * 0.81);
      ctx.lineTo(w * 0.45, h * 0.74);
      ctx.lineTo(w * 0.62, h * 0.82);
      ctx.lineTo(w * 0.8, h * 0.7);
      ctx.lineTo(w, h * 0.79);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 4. Bioluminescent Sea Creatures (Jellyfish)
      for (const j of this.jellies) {
        this.drawJelly(ctx, j, t, isAbyssal);
      }

      // 5. Bioluminescent Flora on Trench Floor
      ctx.save();
      for (const f of this.flora) {
        const fx = f.xRatio * w;
        const fy = h;
        const sway = Math.sin(t * 1.4 + f.phase) * 10;
        const tipX = fx + sway;
        const tipY = fy - f.height;

        ctx.strokeStyle = isAbyssal ? 'rgba(157, 78, 221, 0.35)' : 'rgba(0, 210, 235, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx + sway * 0.4, fy - f.height * 0.5, tipX, tipY);
        ctx.stroke();

        const glowColor = isAbyssal ? '#c77dff' : '#00f0ff';
        ctx.fillStyle = glowColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();

      // 6. Floating Plankton Motes
      ctx.save();
      for (const m of this.motes) {
        const pulse = 0.65 + 0.35 * Math.sin(m.phase);
        ctx.fillStyle = isAbyssal
          ? `rgba(199, 125, 255, ${m.alpha * pulse})`
          : `rgba(0, 240, 255, ${m.alpha * pulse})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 7. Ambient Bubbles
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 240, 255, 0.25)';
      ctx.lineWidth = 1;
      for (const b of this.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawJelly(ctx, j, t, isAbyssal) {
      ctx.save();
      ctx.translate(j.x, j.y);
      ctx.scale(j.scale, j.scale);

      const pulse = 1 + Math.sin(j.phase) * 0.08;
      const color = isAbyssal || j.hue === 'violet' ? 'rgba(199, 125, 255, 0.32)' : 'rgba(0, 240, 255, 0.26)';
      const rim = isAbyssal || j.hue === 'violet' ? 'rgba(224, 170, 255, 0.55)' : 'rgba(120, 250, 255, 0.55)';

      // Tentacles
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, 4);
        ctx.quadraticCurveTo(
          i * 6 + Math.sin(t * 2 + i + j.phase) * 7,
          22,
          i * 5 + Math.cos(t * 1.5 + i) * 6,
          38
        );
        ctx.stroke();
      }

      // Bell
      ctx.fillStyle = color;
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 4, 18 * pulse, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  Nautilus.Environment = new AbyssEnvironment();
})(window);
