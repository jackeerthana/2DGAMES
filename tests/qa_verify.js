/**
 * Automated QA Verification Suite for G1052 – NAUTILUS: THE ABYSS PROTOCOL
 * Run with: node tests/qa_verify.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = {
  window: {},
  performance: { now: () => Date.now() },
  console
};
sandbox.window = sandbox;
sandbox.global = sandbox;

function loadModule(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: relPath });
}

loadModule('js/levels.js');
loadModule('js/simulation.js');
loadModule('js/trays.js');
loadModule('js/hazards.js');

const { Nautilus } = sandbox;
assert(Nautilus, 'Nautilus namespace must exist');

// Mock Valves & Engine hooks
Nautilus.Valves = {
  activeValves: {
    'alpha-in': false,
    'alpha-out': false,
    'beta-in': false,
    'beta-out': false,
    'equalize': false
  }
};

let completedCalled = false;
let failedReason = null;
const mockEngine = {
  triggerShake() {},
  getLayoutMetrics() {
    return { w: 1280, h: 720, centerX: 640, centerY: 360, scale: 1 };
  },
  completeLevel() {
    completedCalled = true;
  },
  failLevel(reason) {
    failedReason = reason;
  }
};

// 1. Verify Level Definitions (4 progressive levels)
assert.strictEqual(Nautilus.Levels.count(), 4, 'Should have 4 levels');
const l1 = Nautilus.Levels.get(0);
const l2 = Nautilus.Levels.get(1);
const l3 = Nautilus.Levels.get(2);
const l4 = Nautilus.Levels.get(3);
assert.strictEqual(l1.title, 'THE AWAKENING');
assert.strictEqual(l2.title, 'THERMAL CROSSROADS');
assert.strictEqual(l3.title, 'LEVIATHAN CORRIDOR');
assert.strictEqual(l4.title, 'THE ABYSSAL FINALE');
assert.strictEqual(l1.hazardMode, 'none');
assert.strictEqual(l2.hazardMode, 'vents');
assert.strictEqual(l3.hazardMode, 'leviathan');
assert.strictEqual(l4.hazardMode, 'combined');
assert(l4.trayTarget > l3.trayTarget && l3.trayTarget > l2.trayTarget && l2.trayTarget > l1.trayTarget, 'Tray targets should scale across all 4 levels');

// 2. Verify Simulation & Tray Completion on Level 1
Nautilus.Simulation.reset(l1);
Nautilus.Trays.reset(l1);
completedCalled = false;
failedReason = null;

for (let i = 0; i < 400; i++) {
  // Keep pressure centered around 55 BAR
  const p = Nautilus.Simulation.state.centralPressure;
  Nautilus.Valves.activeValves['alpha-out'] = p > 58;
  Nautilus.Valves.activeValves['beta-out'] = p > 58;
  Nautilus.Valves.activeValves['alpha-in'] = p < 50;
  Nautilus.Valves.activeValves['beta-in'] = p < 50;
  Nautilus.Simulation.update(0.1, mockEngine);
  Nautilus.Trays.update(0.1, mockEngine);
  if (completedCalled) break;
}

assert(completedCalled, 'Level 1 should complete when trays reach target in safe band');
assert(Nautilus.Simulation.state.score > 500, 'Score should accumulate during sterilization');
assert.strictEqual(failedReason, null, 'Level 1 should not fail while maintained in safe band');

// 3. Verify Overpressure Breach Detection
Nautilus.Simulation.reset(l1);
Nautilus.Trays.reset(l1);
failedReason = null;
Nautilus.Valves.activeValves = { 'alpha-in': true, 'alpha-out': false, 'beta-in': true, 'beta-out': false, 'equalize': false };
for (let i = 0; i < 100; i++) {
  Nautilus.Simulation.update(0.1, mockEngine);
  if (failedReason) break;
}
assert(failedReason && failedReason.includes('ruptured'), 'Overpressure must trigger breach failure');

// 4. Verify Level 4 Hazard Impulse
Nautilus.Simulation.reset(l4);
const beforeAlpha = Nautilus.Simulation.state.alphaPressure;
Nautilus.Simulation.applyHazardImpulse('alpha', 17);
assert.strictEqual(Nautilus.Simulation.state.alphaPressure, beforeAlpha + 17, 'Hazard impulse must shift chamber pressure');

// 5. Verify HTML/DOM IDs and Script/Asset Paths
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8');
const engineJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'engine.js'), 'utf8');

const srcs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
for (const s of srcs) {
  const p = path.join(__dirname, '..', s);
  assert(fs.existsSync(p), `Missing asset or script referenced in index.html: ${s}`);
}

const ids = [...(uiJs + engineJs).matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
for (const id of new Set(ids)) {
  assert(html.includes(`id="${id}"`), `Missing DOM ID in index.html: ${id}`);
}

console.log('ALL QA VERIFICATION CHECKS PASSED!');
