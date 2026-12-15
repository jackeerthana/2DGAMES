/**
 * G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Level Definitions: 4 Distinct Sectors (Awakening -> Abyssal Finale)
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
      accentColor: '#00f0ff',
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
      hazardMode: 'none',
      initialHint: 'Keep the needle in the green 40–70 BAR band using Q/A (Alpha), E/D (Beta), or SPACE to Sync!'
    },
    {
      id: 2,
      code: 'SECTOR 02',
      title: 'THERMAL CROSSROADS',
      shortTitle: 'L2: THERMAL CROSSROADS',
      depth: '4,200M // HYDROTHERMAL RIFT',
      description:
        'Volcanic trench vents periodically superheat individual chambers. Watch for rising thermal plumes and vent excess steam before pressure spikes.',
      artClass: 'art-l2',
      accentColor: '#ffb703',
      initialPressure: 50,
      initialOffset: 8,
      safeMin: 42,
      safeMax: 66,
      bandShiftSpeed: 0,
      bandShiftAmp: 0,
      baseDrift: 2.0,
      driftFreq: 0.78,
      driftAmp: 3.1,
      intakeRate: 30,
      ventRate: 32,
      criticalLimit: 3.4,
      trayTarget: 5,
      trayDuration: 8.8,
      hazardsEnabled: true,
      hazardMode: 'vents',
      hazardInterval: 8.5,
      initialHint: 'HYDROTHERMAL RIFT: Watch for rising amber vent plumes beneath Node Alpha or Beta!'
    },
    {
      id: 3,
      code: 'SECTOR 03',
      title: 'LEVIATHAN CORRIDOR',
      shortTitle: 'L3: LEVIATHAN CORRIDOR',
      depth: '6,800M // HADAL TRENCH',
      description:
        'Shifting safe pressure bands and roaming Abyssal Leviathans that discharge EMP pressure surges across chambers. Stay synchronized under pressure.',
      artClass: 'art-l3',
      accentColor: '#c77dff',
      initialPressure: 48,
      initialOffset: 12,
      safeMin: 44,
      safeMax: 66,
      bandShiftSpeed: 0.28,
      bandShiftAmp: 8,
      baseDrift: 2.4,
      driftFreq: 0.92,
      driftAmp: 3.9,
      intakeRate: 32,
      ventRate: 34,
      criticalLimit: 3.1,
      trayTarget: 6,
      trayDuration: 9.0,
      hazardsEnabled: true,
      hazardMode: 'leviathan',
      hazardInterval: 8.0,
      initialHint: 'LEVIATHAN CORRIDOR: Safe band shifts dynamically and Leviathans surge chambers!'
    },
    {
      id: 4,
      code: 'SECTOR 04',
      title: 'THE ABYSSAL FINALE',
      shortTitle: 'L4: ABYSSAL FINALE',
      depth: '10,900M // CHALLENGER CORE',
      description:
        'Maximum depth protocol. Rapidly shifting safe bands, intense asymmetric drift, roaming Leviathans, and hydrothermal vent surges. Sterilize 8 trays to survive.',
      artClass: 'art-l4',
      accentColor: '#ff3b5c',
      initialPressure: 50,
      initialOffset: 14,
      safeMin: 45,
      safeMax: 65,
      bandShiftSpeed: 0.42,
      bandShiftAmp: 11,
      baseDrift: 2.9,
      driftFreq: 1.15,
      driftAmp: 4.8,
      intakeRate: 34,
      ventRate: 36,
      criticalLimit: 2.8,
      trayTarget: 8,
      trayDuration: 8.8,
      hazardsEnabled: true,
      hazardMode: 'combined',
      hazardInterval: 6.4,
      initialHint: 'FINAL PROTOCOL: Combined Leviathan EMPs & Hydrothermal Surges active. Precision is survival!'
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
