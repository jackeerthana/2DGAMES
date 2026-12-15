/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Procedural Web Audio Synthesizer & Sound Manager
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambientGain = null;
      this.ambientFilter = null;
      this.ambientRunning = false;
      this.settings = { volume: 0.7, muted: false };
      this.lastWarningTime = 0;
      this.lastValveTime = 0;
    }

    init(settings) {
      this.settings = settings || this.settings;
      const unlock = () => {
        this.ensureContext();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.applyVolume();
        this.masterGain.connect(this.ctx.destination);
        this.startAmbientDrone();
        return true;
      } catch (e) {
        return false;
      }
    }

    applyVolume() {
      if (!this.masterGain || !this.ctx) return;
      const target = this.settings.muted ? 0 : Math.max(0, Math.min(1, this.settings.volume));
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }

    setVolume(val) {
      this.settings.volume = Math.max(0, Math.min(1, val));
      this.applyVolume();
    }

    setMuted(muted) {
      this.settings.muted = !!muted;
      this.applyVolume();
    }

    startAmbientDrone() {
      if (!this.ctx || this.ambientRunning) return;
      this.ambientRunning = true;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.14;

      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.value = 240;

      // Deep hull resonance oscillators
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 46;

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 69;

      // Slow LFO modulating filter cutoff for underwater current feel
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain);
      lfoGain.connect(this.ambientFilter.frequency);

      osc1.connect(this.ambientFilter);
      osc2.connect(this.ambientFilter);
      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);

      osc1.start();
      osc2.start();
      lfo.start();
    }

    setAmbientActive(active) {
      if (!this.ambientGain || !this.ctx) return;
      this.ambientGain.gain.setTargetAtTime(active ? 0.14 : 0.03, this.ctx.currentTime, 0.25);
    }

    setAmbientLowpass(paused) {
      if (!this.ambientFilter || !this.ctx) return;
      this.ambientFilter.frequency.setTargetAtTime(paused ? 110 : 240, this.ctx.currentTime, 0.15);
    }

    playClick() {
      if (!this.ensureContext()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.06);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.075);
    }

    playValve(mode) {
      if (!this.ensureContext()) return;
      const now = performance.now();
      if (now - this.lastValveTime < 85) return;
      this.lastValveTime = now;

      const t = this.ctx.currentTime;
      // Mechanical clank
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = mode === 'intake' ? 210 : mode === 'sync' ? 320 : 155;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + 0.09);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);

      // Filtered steam hiss burst
      this.playNoiseBurst(0.09, mode === 'vent' ? 1800 : 1100, 0.1);
    }

    playNoiseBurst(duration, cutoff, volume) {
      if (!this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cutoff;
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.value = volume;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
    }

    playWarning() {
      if (!this.ensureContext()) return;
      const now = performance.now();
      if (now - this.lastWarningTime < 650) return;
      this.lastWarningTime = now;

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.linearRampToValueAtTime(310, t + 0.18);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.21);
    }

    playTrayComplete() {
      if (!this.ensureContext()) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const t = this.ctx.currentTime + idx * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }

    playTransition() {
      if (!this.ensureContext()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.28);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.32);
    }

    playVictory() {
      if (!this.ensureContext()) return;
      const chord = [392.0, 493.88, 587.33, 783.99];
      chord.forEach((freq, i) => {
        const t = this.ctx.currentTime + i * 0.09;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    }

    playGameOver() {
      if (!this.ensureContext()) return;
      const notes = [280, 220, 165, 110];
      notes.forEach((freq, i) => {
        const t = this.ctx.currentTime + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 600;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.32);
      });
    }
  }

  Nautilus.Audio = new SoundManager();
})(window);
