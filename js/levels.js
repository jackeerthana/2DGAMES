/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Level Definitions: Level 1 (The Awakening) & Level 2 (The Abyssal Finale)
 */
(function (global) {
  'use strict';

  const Nautilus = (global.Nautilus = global.Nautilus || {});

  const LEVELS = [
    {
      id: 1,
      code: 'SECTOR 01',
      title: 'THE AWAKENING',
      shortTitle: 'L1: THE AWAKENING',
      depth: '2,400M // CYAN TRENCH',
      description:
        'Initialize the dual-node autoclave. Balance Node Alpha and Node Beta to hold central pressure inside the 40–70 BAR safe band and sterilize 4 bio-trays.',
      artClass: 'art-l1',
      initialPressure: 52,
      initialOffset: 4,
      safeMin: 40,
      safeMax: 70,
      bandShiftSpeed: 0,
      bandShiftAmp: 0,
      baseDrift: 1.4,
      driftFreq: 0.55,
      driftAmp: 2.2,
      intakeRate: 28,
      ventRate: 30,
      criticalLimit: 3.8,
      trayTarget: 4,
      trayDuration: 8.5,
      hazardsEnabled: false,
      initialHint: 'Keep the needle in the green 40–70 BAR band using Q/A (Alpha), E/D (Beta), or SPACE to Sync!'
    },
    {
      id: 2,
      code: 'SECTOR 02',
      title: 'THE ABYSSAL FINALE',
      shortTitle: 'L2: ABYSSAL FINALE',
      depth: '6,800M // HADAL VENT ZONE',
      description:
        'Shifting safe pressure bands, asymmetric thermal drift, and roaming Abyssal Leviathans that surge chamber pressure. Sterilize 6 high-density trays to seal the protocol.',
      artClass: 'art-l2',
      initialPressure: 48,
      initialOffset: 12,
      safeMin: 44,
      safeMax: 66,
      bandShiftSpeed: 0.32,
      bandShiftAmp: 9,
      baseDrift: 2.6,
      driftFreq: 0.95,
      driftAmp: 4.4,
      intakeRate: 32,
      ventRate: 34,
      criticalLimit: 3.1,
      trayTarget: 6,
      trayDuration: 9.0,
      hazardsEnabled: true,
      hazardInterval: 8.2,
      initialHint: 'WARNING: Safe band shifts dynamically and Leviathans surge chambers. Watch the telegraphs!'
    }
  ];

  Nautilus.Levels = {
    all() {
      return LEVELS;
    },
    count() {
      return LEVELS.length;
    },
    get(index) {
      return LEVELS[index] || LEVELS[0];
    }
  };
})(window);
