/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Fictional Autoclave Pressure & Chamber Coordination Simulation
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  class AutoclaveSimulation {
    constructor() {
      this.state = {
        alphaPressure: 50,
        betaPressure: 50,
        centralPressure: 50,
        safeMin: 40,
        safeMax: 70,
        baseSafeMin: 40,
        baseSafeMax: 70,
        bandShiftSpeed: 0,
        bandShiftAmp: 0,
        chamberDiff: 0,
        syncActive: false,
        inSafeBand: true,
        isCritical: false,
        criticalTimer: 0,
        criticalLimit: 3.4,
        alertText: '',
        score: 0,
        combo: 1.0,
        safeTimeRatio: 1.0,
        totalTime: 0,
        timeInBand: 0,
        stabilityBonus: 0,
        stabilityRating: 'A-RANK',
        alphaThermal: 0,
        betaThermal: 0
      };
      this.levelDef = null;
    }

    reset(levelDef) {
      this.levelDef = levelDef;
      const p = levelDef.initialPressure || 50;
      this.state = {
        alphaPressure: p - (levelDef.initialOffset || 0),
        betaPressure: p + (levelDef.initialOffset || 0),
        centralPressure: p,
        safeMin: levelDef.safeMin,
        safeMax: levelDef.safeMax,
        baseSafeMin: levelDef.safeMin,
        baseSafeMax: levelDef.safeMax,
        bandShiftSpeed: levelDef.bandShiftSpeed || 0,
        bandShiftAmp: levelDef.bandShiftAmp || 0,
        chamberDiff: Math.abs((levelDef.initialOffset || 0) * 2),
        syncActive: false,
        inSafeBand: true,
        isCritical: false,
        criticalTimer: 0,
        criticalLimit: levelDef.criticalLimit || 3.4,
        alertText: '',
        score: 0,
        combo: 1.0,
        safeTimeRatio: 1.0,
        totalTime: 0,
        timeInBand: 0,
        stabilityBonus: 0,
        stabilityRating: 'A-RANK',
        alphaThermal: 0,
        betaThermal: 0
      };
    }

    applyHazardImpulse(target, delta) {
      if (target === 'alpha') {
        this.state.alphaPressure = Math.max(2, Math.min(98, this.state.alphaPressure + delta));
        this.state.alphaThermal = 1.0;
      } else if (target === 'beta') {
        this.state.betaPressure = Math.max(2, Math.min(98, this.state.betaPressure + delta));
        this.state.betaThermal = 1.0;
      } else {
        this.state.alphaPressure = Math.max(2, Math.min(98, this.state.alphaPressure + delta * 0.6));
        this.state.betaPressure = Math.max(2, Math.min(98, this.state.betaPressure + delta * 0.6));
        this.state.alphaThermal = 0.85;
        this.state.betaThermal = 0.85;
      }
    }

    update(dt, engine) {
      const s = this.state;
      const lvl = this.levelDef;
      if (!lvl) return;

      s.totalTime += dt;
      s.alphaThermal = Math.max(0, s.alphaThermal - dt * 0.9);
      s.betaThermal = Math.max(0, s.betaThermal - dt * 0.9);

      // 1. Dynamic Safe Band shifting (Level 2)
      if (s.bandShiftAmp > 0) {
        const shift = Math.sin(s.totalTime * s.bandShiftSpeed) * s.bandShiftAmp;
        s.safeMin = Math.round(s.baseSafeMin + shift);
        s.safeMax = Math.round(s.baseSafeMax + shift);
      }

      // 2. Valve Inputs
      const valves = Nautilus.Valves ? Nautilus.Valves.activeValves : {};
      const intakeRate = lvl.intakeRate || 28;
      const ventRate = lvl.ventRate || 30;

      if (valves['alpha-in']) s.alphaPressure += intakeRate * dt;
      if (valves['alpha-out']) s.alphaPressure -= ventRate * dt;
      if (valves['beta-in']) s.betaPressure += intakeRate * dt;
      if (valves['beta-out']) s.betaPressure -= ventRate * dt;

      // 3. Natural Abyssal Pressure Drift (chambers drift asymmetrically)
      const waveA = Math.sin(s.totalTime * lvl.driftFreq) * lvl.driftAmp;
      const waveB = Math.cos(s.totalTime * (lvl.driftFreq * 1.18)) * lvl.driftAmp;
      s.alphaPressure += (lvl.baseDrift + waveA) * dt;
      s.betaPressure += (lvl.baseDrift * 0.85 + waveB) * dt;

      // 4. Chamber Equalization / Cross-Bleed
      s.syncActive = !!valves['equalize'];
      const bleedRate = s.syncActive ? 3.8 : 0.18;
      const diff = s.alphaPressure - s.betaPressure;
      const transfer = diff * bleedRate * dt;
      s.alphaPressure -= transfer;
      s.betaPressure += transfer;

      // Clamp pressures
      s.alphaPressure = Math.max(0, Math.min(100, s.alphaPressure));
      s.betaPressure = Math.max(0, Math.min(100, s.betaPressure));

      s.chamberDiff = Math.abs(s.alphaPressure - s.betaPressure);
      s.centralPressure = (s.alphaPressure + s.betaPressure) * 0.5;

      // 5. Safe Band & Scoring
      s.inSafeBand = s.centralPressure >= s.safeMin && s.centralPressure <= s.safeMax;
      if (s.inSafeBand) {
        s.timeInBand += dt;
        const syncFactor = s.chamberDiff < 18 ? 1.25 : 0.85;
        s.combo = Math.min(4.0, s.combo + dt * 0.14 * syncFactor);
        s.score += dt * 45 * s.combo;
      } else {
        s.combo = Math.max(1.0, s.combo - dt * 0.35);
      }

      // 6. Critical Breach Detection
      const isHighDanger = s.centralPressure >= 88;
      const isLowDanger = s.centralPressure <= 12;
      s.isCritical = isHighDanger || isLowDanger;

      if (s.isCritical) {
        s.criticalTimer += dt;
        const rem = Math.max(0, s.criticalLimit - s.criticalTimer).toFixed(1);
        s.alertText = isHighDanger
          ? `OVERPRESSURE BREACH IN ${rem}s`
          : `VACUUM IMPLOSION IN ${rem}s`;

        if (Nautilus.Audio) Nautilus.Audio.playWarning();
        engine.triggerShake(3.2, 0.12);

        if (s.criticalTimer >= s.criticalLimit) {
          engine.failLevel(
            isHighDanger
              ? 'Central autoclave ruptured from excessive abyssal pressure.'
              : 'Chamber vacuum collapse compromised the autoclave hull.'
          );
          return;
        }
      } else {
        s.criticalTimer = Math.max(0, s.criticalTimer - dt * 1.8);
        if (!s.inSafeBand) {
          s.alertText = s.centralPressure < s.safeMin ? 'PRESSURE LOW — OPEN INTAKE' : 'PRESSURE HIGH — VENT STEAM';
        } else {
          s.alertText = '';
        }
      }

      // 7. Stability Rating calculation
      s.safeTimeRatio = s.totalTime > 0 ? s.timeInBand / s.totalTime : 1;
      s.stabilityBonus = Math.round(s.safeTimeRatio * 500);
      if (s.safeTimeRatio >= 0.82) s.stabilityRating = 'S-RANK';
      else if (s.safeTimeRatio >= 0.65) s.stabilityRating = 'A-RANK';
      else s.stabilityRating = 'B-RANK';
    }
  }

  Nautilus.Simulation = new AutoclaveSimulation();
})(window);
