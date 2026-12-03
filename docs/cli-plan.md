# Headless CLI and Automation Plan: Slingshot Field

This document specifies an actionable, reproducible headless CLI and automation architecture for `experiments/slingshot-field`, enabling high-throughput parameter sweeps, quantitative data collection, invariant verification, and deterministic publication figure capture without manual browser interaction.

---

## 1. Architecture & Runtime Strategy

### 1.1 Browser Dependency Audit

| Directory / File                                               | Dependencies & Couplings                                                                                                                             | Node.js Native?                                  |
| :------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------- |
| `src/core/*.js` (all 14 files)                                 | Pure ES6 JS (`Float64Array`, `Float32Array`, `Uint8Array`, `Math.*`). Zero DOM, zero WebGL, zero `Math.random()`.                                    | **Yes (100%)**                                   |
| `src/config/systems.js`, `defaults.js`                         | Pure ES6 constants.                                                                                                                                  | **Yes (100%)**                                   |
| `src/render/colormaps.js`                                      | Pure ES6 JS (`colorize()`, `ringColors()`, `SCALAR_LAYERS`), imports only `conventions.js` and `grid.js`.                                            | **Yes (100%)**                                   |
| `src/compute/workerPool.js`, `encounterWorker.js`              | Browser Web Worker API (`new Worker(..., {type:'module'})`, `navigator.hardwareConcurrency`, `self.onmessage`).                                      | **No** (replace with `node:worker_threads`)      |
| `src/render/renderer.js`, `physicalView.js`, `manifoldView.js` | Three.js (via CDN import map in `index.html`), WebGL2 (`THREE.WebGLRenderer`), `ResizeObserver`, `requestAnimationFrame`, `window.devicePixelRatio`. | **No** (requires headless Chromium / Playwright) |
| `src/main.js`, `src/ui/*.js`, `index.html`                     | DOM (`document.getElementById`), `localStorage` (theme), `location.hash` / `history.replaceState` (full URL state persistence), `Blob` download.     | **No** (requires Playwright)                     |

### 1.2 Recommended Strategy: Hybrid (Node.js Core Engine + Playwright Renderer/Verifier)

Because `src/core/` and `src/render/colormaps.js` are already 100% pure ES modules and all physics runs in CPU `Float64Array`, the optimal architecture is **Hybrid**:

1. **Pure Node.js Engine (`tools/cli.mjs` + `node:worker_threads`)** for `run`, `sweep`, `trajectory`, and `verify` — directly importing `src/core/*` with multi-core parallelism and zero browser startup overhead.
1. **Playwright Headless Browser (`tools/render.mjs`)** for `render` (capturing WebGL2 physical views, 3D potential relief, zero-velocity curves, quiver/streamline/glyph overlays) and `verify --parity` (comparing Node CLI outputs against the live browser app via `location.hash` state injection).

| Strategy                 | Throughput                                     | Refactoring Effort                                                       | GPU / WebGL Figures                                     | UI Parity Risk                   |
| :----------------------- | :--------------------------------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------ | :------------------------------- |
| Pure Node.js             | **Highest** (all CPU cores, ~0.1 s startup)    | Very Low (`src/core/` already pure)                                      | No (2-D PNGs via `colormaps.js` + `sharp`/`pngjs` only) | Low (same `src/core/` code)      |
| Playwright Only          | Low–Medium (browser/IPC overhead per run)      | Low (URL hash already supported)                                         | **Full** (Three.js + 3D relief + overlays)              | **Zero**                         |
| **Hybrid (Recommended)** | **Highest** for sweeps; full WebGL for figures | **Low** (thin Node worker wrapper + optional `window.__SLINGSHOT_API__`) | **Full**                                                | **Zero** (automated parity test) |

---

## 2. Code Decoupling & Refactoring Plan

The existing separation in `src/core/` means **zero breaking changes** to `index.html` or the interactive UI are required. Only four small, backward-compatible seams are needed:

1. **Extract pure tile computation (`src/core/tile.js`)**:
   - Currently, the inner tile loop (handling both `encounter` and `ship` modes, `BasisWalker`, `propagate()`, `propagateShip()`, and `computeFields()`) lives inside `src/compute/encounterWorker.js:11–47`.
   - Extract `computeTile({p, j0, j1, mask})` into `src/core/tile.js` (pure ES module).
   - `src/compute/encounterWorker.js` becomes a 6-line Web Worker wrapper calling `computeTile()`, and `tools/nodeWorker.mjs` becomes a 10-line `node:worker_threads` wrapper calling the exact same `computeTile()`.
1. **Honor Sundman & step-limit overrides in `src/core/encounter.js`**:
   - Pass `e1: p.sundmanP1 ?? DEFAULTS.sundmanP1`, `e2: p.sundmanP2 ?? (Math.min(rho, hillRadius(mu)) * (p.sundmanP2Frac ?? DEFAULTS.sundmanP2Frac))`, and `maxSteps: p.maxSteps ?? DEFAULTS.maxSteps` instead of hardcoding `0.01`, `/ 10`, and `200000`. Existing browser calls pass identical defaults, preserving 100% UI behavior.
1. **Optional Playwright inspection hook in `src/main.js`**:
   - Attach a read-only `window.__SLINGSHOT_API__` exposing `{getGrid: () => S.grid, getParams: params, isBusy: () => S.busy, whenIdle, pickAt, setScalar}` so Playwright can wait deterministically for `S.grid.complete === true` and read exact grid arrays or trigger `savePng` without fragile DOM polling.
1. **Fix `package.json` scripts and add CLI/tooling dependencies**:
   - Fix `"test": "node --test tests/core.test.js"` (resolving the Node v22 `tests/` directory error).
   - Add `"cli": "node tools/cli.mjs"` and devDependencies (`playwright` optional for `render`/`verify --parity`, `pngjs` for pure-Node manifold PNG export; use Node's built-in `node:util` `parseArgs` to keep zero runtime dependencies for core sweeps).

---

## 3. CLI Specification

### 3.1 Invocation & Subcommands

```bash
node tools/cli.mjs <subcommand> [options]
# or: npm run cli -- <subcommand> [options]
```

| Subcommand   | Purpose                                                                                                                                                                                                    | Runtime                         |
| :----------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ |
| `run`        | Compute one $N\times N$ encounter or burn manifold grid, run `postprocess()`, emit `summary.json`, optional per-sample `grid.jsonl`/`.csv` or `.bin`, and `run-meta.json`.                                 | Pure Node.js (`worker_threads`) |
| `sweep`      | Execute a parameter grid or Monte Carlo / Latin-hypercube batch across $(\mu, C, \rho/r_H, k_{\text{far}}, T, N, \text{mode}, \lvert\Delta v\rvert)$ with `--concurrency` and resumable JSONL output.      | Pure Node.js (`worker_threads`) |
| `trajectory` | Integrate single or listed $(\alpha, \beta)$ (or $(t_b, \theta)$) trajectories with `record: true`, emitting full time-series positions, velocities, $C(t)$, $E(t)$, $h(t)$, and patched-conic comparison. | Pure Node.js                    |
| `render`     | Render deterministic PNG snapshots: fast pure-Node 2-D manifold layers via `colormaps.js`, or full WebGL physical + manifold + 3-D relief views via Playwright (`--webgl`).                                | Node.js or Playwright           |
| `verify`     | Run conservation & derivative checks (`\|ΔE - Δh\|`,`jacobiDrift`,`det(Φ)=1`,`DΦ` vs. central FD, `asym`of Hessian) and optional Node-vs-Playwright parity check (`--parity`).                             | Node.js (+ optional Playwright) |

### 3.2 Flag Reference Table

| CLI Flag                            | Maps to Parameter (`docs/algorithm-and-math.md`)                   | Type / Values                                              | Default            |
| :---------------------------------- | :----------------------------------------------------------------- | :--------------------------------------------------------- | :----------------- |
| `--system`                          | `SYSTEMS[key]` (`earthMoon`, `sunJupiter`, `sunEarth`, `custom`)   | string                                                     | `earthMoon`        |
| `--mu`                              | $\mu$ (`p.mu`)                                                     | float $\in (0, 0.5]$                                       | preset `mu`        |
| `--L`, `--R1`, `--R2`, `--GM`       | $L, R_1, R_2, GM$ (physical km, $\text{km}^3/\text{s}^2$)          | float                                                      | preset values      |
| `--mode`                            | `p.mode` (`encounter` \| `ship`)                                   | string                                                     | `encounter`        |
| `--center`                          | `p.center` (`secondary` \| `primary` \| `barycentre`)              | string                                                     | `secondary`        |
| `--rho-factor`                      | $\rho / r_H$ (`rhoFactor`)                                         | float $> 0$                                                | `1`                |
| `--k-far`                           | $k_{\text{far}}$ (`kFar`)                                          | float $> 1$                                                | `2`                |
| `--C`                               | Jacobi constant $C$ (`p.C`)                                        | float or preset (`l1closed`, `l1open`, `l2open`, `l3open`) | `l1open`           |
| `--N`                               | Grid resolution $N$ (`p.N`, $\le 4096$)                            | int                                                        | `128`              |
| `--T`                               | Integration limit / coast horizon $T$ (`p.T`)                      | float $> 0$                                                | `20`               |
| `--rtol`, `--atol`                  | Integrator tolerances (`p.rtol`, `p.atol`)                         | float                                                      | `1e-11`            |
| `--max-steps`                       | `maxSteps`                                                         | int                                                        | `200000`           |
| `--sundman-e1`, `--sundman-e2-frac` | $\varepsilon_1$, $\varepsilon_2 / \min(\rho, r_H)$                 | float $\ge 0$                                              | `0.01`, `0.1`      |
| `--ship-preset`, `--ship-s0`        | `SHIP_PRESETS[key]` or `x,y,vx,vy`                                 | string / 4 floats                                          | `p2orbit`          |
| `--ship-dv`, `--ship-span`          | $\lvert\Delta v\rvert$, $\text{span}$ (`p.ship.dv`, `p.ship.span`) | float                                                      | `0.05`, `6.2832`   |
| `--window`                          | Locked view `x0,x1,y0,y1` (`windowDomain`)                         | 4 floats                                                   | full domain        |
| `--config`                          | JSON config file for `run` or `sweep`                              | path                                                       | none               |
| `--seed`                            | PRNG seed (for Monte Carlo / LHS sweeps only)                      | uint32                                                     | `42`               |
| `--concurrency`                     | Worker threads (`os.availableParallelism()`)                       | int                                                        | `cores - 1`        |
| `--out`                             | Output directory                                                   | path                                                       | `results/<run-id>` |
| `--format`                          | Tabular format (`jsonl` \| `csv` \| `json` \| `bin`)               | string                                                     | `jsonl`            |
| `--layers`                          | Comma-separated layers for `render` (e.g. `outcome,dE,ftle,sig`)   | string                                                     | `dE`               |
| `--webgl`, `--headless`             | Enable Playwright WebGL capture (default headless)                 | boolean                                                    | `false`, `true`    |
| `--timeout`, `--quiet`              | Per-run timeout [s]; suppress progress bar                         | int / boolean                                              | `600`, `false`     |

### 3.3 Example `sweep` Config Schema & Exit Codes

```json
{
  "experiment": "earth-moon-neck-sweep",
  "mode": "encounter",
  "fixed": {
    "system": "earthMoon",
    "center": "secondary",
    "kFar": 2,
    "T": 20,
    "rtol": 1e-11,
    "N": 256
  },
  "grid": {
    "rhoFactor": [0.5, 1.0, 1.5],
    "C": { "linspace": [3.05, 3.2, 31] }
  },
  "outputs": {
    "summary": true,
    "gridBin": false,
    "patchedConicStats": true,
    "renderLayers": ["dE", "ftle"]
  }
}
```

**Exit codes:** `0` success; `1` runtime/integration error; `2` invalid CLI flags or parameter validation failure (`validate()` error); `3` verification/parity assertion failure (`verify`); `124` timeout exceeded.

---

## 4. Determinism, Reproducibility & Observability

- **Exact determinism in core physics**: `src/core/*` contains zero randomness and uses fixed adaptive-step control independent of wall clock or FPS. Given identical `(p, N, dom)`, Node single-thread, Node `worker_threads`, and browser Web Workers produce bit-for-bit identical `Float64Array` / `Float32Array` values (tile order does not affect per-cell integration).
- **Seeded PRNG for stochastic sweeps**: When `sweep` uses Latin-hypercube or Monte Carlo sampling over parameter ranges (or randomized `verify` checks replacing `Math.random()` in `tests/core.test.js`), use a deterministic **Mulberry32** PRNG seeded by `--seed`.
- **Float64 vs. Float32 option**: The CLI should support `--dtype float64` (default `float32` to match the browser `.bin` format) so high-precision statistical post-processing avoids float32 quantization of `errEH`, `jacobiDrift`, and `detH`.
- **Run manifest (`run-meta.json`)**: Written to every output directory containing: `cliVersion`, `coreVersion` (`CORE_VERSION = 3`), `gitSha`, `gitDirty`, `timestampUtc`, `nodeVersion`, `playwrightVersion` (if used), `os`, `cpuCount`, full resolved parameter payload, and `wallClockMs`.

---

## 5. Data Output Schema

### 5.1 Per-Run Summary Row (`summary.jsonl` / `summary.csv`)

One row per `(parameter set, grid)` run:

- **Identifiers & parameters**: `runId`, `system`, `mode`, `mu`, `C`, `C_rel_L1` ($C - C_{L_1}$), `C_rel_L2`, `rhoFactor`, `rho`, `kFar`, `center`, `N`, `T`, `rtol`, `wallMs`.
- **Outcome counts & fractions**: `nTotal`, `nForbidden`, `nExit`, `nMultipass`, `nCollision`, `nCaptured`, `fracExit`, `fracMultipass`, `fracCaptured`, `fracCollision`.
- **Energy & velocity exchange aggregates** (over valid exits): `dE_mean`, `dE_std`, `dE_min`, `dE_max`, `dE_p05`, `dE_p50`, `dE_p95`, `dE_abs_mean`, `dE1_max`, `dvI_max`.
- **Operator $A$ & differential aggregates**: `fracFlip` ($\det A \le 0$), `s1_median`, `s1_p95`, `deltaEff_abs_mean`, `ftle_median`, `ftle_p95`, `ftle_max`, `kappaE_median`, `kappaE_p95`, `sig_frac_min`, `sig_frac_max`, `sig_frac_saddle`, `sig_frac_fold`.
- **Patched-conic discrepancy** (Encounter mode): `pc_dE_rmse`, `pc_dE_mae`, `pc_dE_maxErr`, `pc_delta_mae`.
- **Numerical integrity**: `jacobiDrift_max`, `jacobiDrift_p99`, `errEH_max`, `errEH_p99`, `hessAsym_p95`.

### 5.2 Trajectory Time-Series (`trajectory.jsonl` / `.csv`) & Binary Grids

- **Trajectory rows**: `step`, `t`, `x`, `y`, `vx`, `vy`, `r1`, `r2`, `rc`, `C`, `E`, `h`, `E1`.
- **Raw grid dump (`grid.bin`)**: Exact compatibility with `src/main.js:1249–1264` — one UTF-8 JSON header line (`{meta, fields, dtype, complete, version}`), followed by `Uint8Array(N*N)` labels and `Float32Array(N*N*35)` (or `Float64Array`) sample-major field data.

### 5.3 Output Directory Layout & `.gitignore`

```text
experiments/slingshot-field/results/<YYYYMMDD-HHMMSS>-<slug>/
├── run-meta.json
├── summary.jsonl
├── grids/                # optional .bin dumps
├── trajectories/         # optional trajectory.jsonl files
└── figures/              # PNGs from `render`
```

Add `experiments/slingshot-field/results/` to `.gitignore` so multi-gigabyte sweep grids and artifacts are never committed; commit only lightweight summary tables or scripts that regenerate figures.

---

## 6. Implementation & Verification Checklist

### Phased Build Plan

1. **Phase A (Core seam & test fix)**: Extract `src/core/tile.js`, wire `e1`/`e2`/`maxSteps` defaults in `encounter.js`, fix `package.json` test command and the two forbidden-region test coordinates in `tests/core.test.js`.
1. **Phase B (MVP Node CLI)**: Build `tools/cli.mjs` + `tools/nodeWorker.mjs` supporting `run`, `trajectory`, `verify`, and `render` (pure-Node PNG via `colormaps.js` + `pngjs`).
1. **Phase C (Sweep runner)**: Add `sweep` subcommand with Cartesian + LHS/Monte Carlo generators, `--concurrency`, incremental `summary.jsonl` flushing, and resumability.
1. **Phase D (Playwright harness)**: Add `window.__SLINGSHOT_API__` to `src/main.js` and `tools/render.mjs` for headless WebGL snapshots (2-D/3-D physical + manifold) and `--parity` checks.

### Smoke-Test Commands & Assertions

```bash
# 1. Core unit tests pass
npm test

# 2. Determinism check: two runs with identical parameters produce identical SHA-256
node tools/cli.mjs run --system earthMoon --C l2open --N 64 --out /tmp/sf-a --format bin
node tools/cli.mjs run --system earthMoon --C l2open --N 64 --out /tmp/sf-b --format bin
cmp /tmp/sf-a/grids/grid.bin /tmp/sf-b/grids/grid.bin

# 3. Conservation, STM, and Node-vs-Playwright parity check
node tools/cli.mjs verify --system earthMoon --C l2open --N 64 --parity
# Expected: jacobiDrift_max < 1e-9, errEH_max < 1e-9, max(|node - browser|) == 0 (or < 1e-6 float32)

# 4. Performance budget check (Earth-Moon N=128 on 4+ cores should finish in < 3 s)
node tools/cli.mjs run --system earthMoon --C l2open --N 128 --out /tmp/sf-perf
```
