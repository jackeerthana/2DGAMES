/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Particle System: Steam Jets, Sparks, Energy Pulses & Celebratory Bursts
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.maxParticles = 280;
    }

    init() {
      this.particles = [];
    }

    clear() {
      this.particles = [];
    }

    spawnSteam(x, y, dirX, dirY, color = 'rgba(200, 245, 255, 0.65)') {
      for (let i = 0; i < 3; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        const spread = (Math.random() - 0.5) * 0.7;
        const speed = 45 + Math.random() * 65;
        const angle = Math.atan2(dirY, dirX) + spread;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 4 + Math.random() * 7,
          grow: 16,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          type: 'steam'
        });
      }
    }

    spawnSpark(x, y, color = '#ffb703', count = 6) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 2 + Math.random() * 2.5,
          grow: -2,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          color,
          type: 'spark'
        });
      }
    }

    spawnCelebration(x, y, color = '#00e676', count = 22) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
        const speed = 75 + Math.random() * 165;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 2.5 + Math.random() * 3.5,
          grow: -1.5,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.45,
          color,
          type: 'glow'
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'steam') {
          p.vx *= 0.96;
          p.vy -= 18 * dt;
        } else {
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
        p.r = Math.max(0.5, p.r + p.grow * dt);
      }
    }

    render(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        if (p.type === 'glow' || p.type === 'spark') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  Nautilus.Particles = new ParticleSystem();
})(window);
