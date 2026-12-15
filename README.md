# G1052 – NAUTILUS: THE ABYSS PROTOCOL

An original 2D deep-sea sci-fi arcade & strategy simulation built exclusively with **HTML5**, **CSS3**, and **Vanilla JavaScript** (HTML5 Canvas + Web Audio API).

---

## 1. Concept & Gameplay

You operate the fictional **G1052 Nautilus Autoclave** stationed across abyssal trench vents. Your objective is to coordinate two interconnected pressure chambers (**Node Alpha** and **Node Beta**), regulate steam intake and venting, and keep the **Central Pressure Gauge** within its glowing **Safe Operating Band** to sterilize sealed bio-trays.

### Key Mechanics
- **Dual-Node Pressure Simulation**: Node Alpha and Node Beta drift asymmetrically under abyssal pressure. Maintaining both chambers near equilibrium boosts sterilization speed and score multiplier.
- **Chamber Sync (`Space`)**: Rapidly equalizes pressure between Node Alpha and Node Beta through the lower cross-bleed conduit.
- **Safe Operating Band**: Holding central pressure inside the emerald band sterilizes active trays and builds up to a `x4.0` combo multiplier.
- **Critical Breach**: Dropping below `12 BAR` (vacuum implosion) or exceeding `88 BAR` (overpressure rupture) starts a critical countdown. Recover before the timer expires or the hull breaches.

---

## 2. Levels (4 Sectors)

1. **SECTOR 01 — THE AWAKENING**
   - **Depth:** `2,400M // CYAN TRENCH`
   - **Mechanics:** Accessible introduction to dual-node balancing, static `40–70 BAR` safe band, and `4` sterilization trays with bridge comms hints.
2. **SECTOR 02 — THERMAL CROSSROADS**
   - **Depth:** `4,200M // HYDROTHERMAL RIFT`
   - **Mechanics:** Narrower `42–66 BAR` safe band, `5` trays, and periodic **Hydrothermal Vent Plumes** that superheat individual chambers.
3. **SECTOR 03 — LEVIATHAN CORRIDOR**
   - **Depth:** `6,800M // HADAL TRENCH`
   - **Mechanics:** Dynamically shifting safe pressure band, `6` trays, and roaming **Abyssal Leviathans** that telegraph and discharge EMP pressure surges.
4. **SECTOR 04 — THE ABYSSAL FINALE**
   - **Depth:** `10,900M // CHALLENGER CORE`
   - **Mechanics:** Rapidly shifting safe band, intense asymmetric drift, `8` high-density trays, and combined **Leviathan EMPs + Hydrothermal Vent Surges**.

---

## 3. Controls

| Action | Keyboard | Mouse / Touch |
| :--- | :--- | :--- |
| **Node Alpha Intake (+)** | `Q` | Click/Hold Left `IN +` wheel or dock button |
| **Node Alpha Vent (−)** | `A` | Click/Hold Left `VENT −` wheel or dock button |
| **Node Beta Intake (+)** | `E` | Click/Hold Right `IN +` wheel or dock button |
| **Node Beta Vent (−)** | `D` | Click/Hold Right `VENT −` wheel or dock button |
| **Sync Chambers** | `Space` | Click/Hold Center `SYNC` wheel or dock button |
| **Pause / Resume** | `Esc` or `P` | Top-right `⏸` HUD button |
| **Restart Sector** | `R` | Top-right `↻` HUD button |
| **Mute / Unmute Audio** | `M` | Top-right `🔊` button |

---

## 4. Setup & Running Locally

No build step, bundler, or external dependencies are required.

### Option A: Direct Browser Launch
Open `nautilus/index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

### Option B: Local HTTP Server
```bash
cd nautilus
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

---

## 5. Project Architecture

```text
nautilus/
├── index.html               # Semantic HTML5 shell, screens, HUD, and modals
├── style.css                # Abyssal CSS3 design system & responsive layouts
├── assets/
│   └── nautilus-emblem.svg  # Custom vector emblem
├── js/
│   ├── engine.js            # Core 60 FPS Canvas loop, DPR scaling, state machine
│   ├── audio.js             # Procedural Web Audio synthesizer (drone + SFX)
│   ├── environment.js       # Volumetric god-rays, trench flora, jellyfish, bubbles
│   ├── particles.js         # Steam jets, sparks, and celebration bursts
│   ├── chambers.js          # Dual chamber nodes, conduits, and gear housing
│   ├── valves.js            # Interactive canvas valve wheels & input sync
│   ├── gauge.js             # Spring-damped central pressure gauge
│   ├── simulation.js        # Pressure physics, safe-band, combo, breach logic
│   ├── trays.js             # Sealed tray sterilization & completion triggers
│   ├── hazards.js           # Level 2 moving Leviathan hazards & telegraphs
│   ├── levels.js            # Level 1 & Level 2 configuration definitions
│   └── ui.js                # Screen transitions, level cards, HUD, modals
└── tests/
    └── qa_verify.js         # Automated Node QA verification suite
```

---

## 6. Testing & QA Report

- **Syntax Verification (`node --check js/*.js`)**: All 12 JavaScript modules verified with zero syntax errors.
- **Automated Simulation Suite (`node tests/qa_verify.js`)**:
  - Verified Level 1 & Level 2 distinct configurations and unlock progression.
  - Verified safe-band pressure regulation, scoring, combo multiplier, and Level 1 tray completion.
  - Verified overpressure breach detection triggers Game Over after critical countdown.
  - Verified Level 2 hazard pressure impulses affect target chambers accurately.
- **Responsive & Input Checks**: Verified DPR Canvas scaling, bottom touch dock synchronization, and `touchcancel` / `mouseup` cleanup across desktop and mobile viewports.
