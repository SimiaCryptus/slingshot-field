# Publishable Research and Experiment Agenda: Slingshot Field

This document outlines a scientifically rigorous research program to take **Slingshot Field** (`experiments/slingshot-field`) from an interactive browser laboratory to a publishable paper, directly linking the mathematical formulation in [algorithm-and-math.md](./algorithm-and-math.md), the literature gaps in [prior-work.md](./prior-work.md), and the headless CLI pipeline in [cli-plan.md](./cli-plan.md).

---

## 1. Research Thesis & Target Venues

### Central Scientific Question

> **How does the local linearized velocity-exchange operator $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$—together with the differential geometry of energy exchange ($\nabla\Delta E$, $\nabla^2\Delta E$) and crossing-corrected FTLE separatrices—organize gravity-assist efficiency, controllability, and patched-conic breakdown across the Hill-neck transitions of the planar CR3BP?**

### Target Publication Venues

1. **_Celestial Mechanics and Dynamical Astronomy_ (Springer)** — Primary target for a full mathematical + computational paper. Expects rigorous dynamical-systems formulation, verified conservation/convergence diagnostics, and clear comparison against CR3BP/LCS literature (Gawlik et al. 2009; Short et al. 2015).
1. **_Journal of Guidance, Control, and Dynamics_ (AIAA)** — Strong aerospace/astrodynamics venue if emphasizing mission-design utility: patched-conic breakdown maps, controllability-vs-gain Pareto fronts ($\Delta E$ vs. $\sigma_{\text{FTLE}}$ / $\kappa_E$), and powered burn-manifold leverage ($\Delta E_{\text{coast}}/|\Delta v|$).
1. **_SIAM Journal on Applied Dynamical Systems_ (SIADS)** — Ideal if paired with analytical asymptotic results (Section 5: small-$\mu$ Hill-limit scaling of $A$ and fold-curve asymptotics), following Ross & Scheeres (2007).
1. **_Journal of Open Source Software_ (JOSS)** — Companion short software paper if the zero-build web lab + Node CLI + reproducible benchmark suite is packaged as a community astrodynamics tool.

---

## 2. Research Questions & Falsifiable Hypotheses

- **RQ1 (Gap 2 — Energy Extrema vs. FTLE Separatrices):** Do maximum-gain gravity assists lie _on_ invariant-manifold FTLE ridges, immediately _adjacent_ to them, or inside low-sensitivity smooth basins?
  - **H1:** For $C \in (C_{L_3}, C_{L_1})$, the global maxima of $|\Delta E|$ on $\Sigma_{\text{in}}$ occur predominantly in **moderate-FTLE smooth lobes** bounded by—but not coincident with—the brightest FTLE ridges, so that high-gain, low-sensitivity maneuvers ($\text{top } 5\%\ |\Delta E|$ with $\sigma_{\text{FTLE}} < \text{median}$) exist across all three reference systems.
  - _Confirm:_ Joint $(|\Delta E|, \sigma_{\text{FTLE}})$ distribution shows $\ge 20\%$ of top-decile $|\Delta E|$ samples have $\sigma_{\text{FTLE}}$ below the 60th percentile, and Spearman rank correlation $\rho_s(|\Delta E|, \sigma_{\text{FTLE}}) < 0.4$ on direct exits.
  - _Refute:_ Top-decile $|\Delta E|$ samples concentrate exclusively on high-FTLE ridges ($\sigma_{\text{FTLE}} > \text{p90}$) with $\rho_s > 0.7$.
- **RQ2 (Gap 1 — Orientation-Reversing Velocity Maps $\det A \le 0$):** Under what regimes does the linearized velocity-exchange operator $A$ reverse orientation ($\det A \le 0$), and what dynamical mechanism causes it?
  - **H2:** Orientation-reversing encounters ($\det A \le 0$) are absent in the classical patched-conic limit ($\det R(\delta) = +1$, perturbed only weakly by the rank-one $\partial\delta/\partial u$ term), emerge abruptly as $C$ approaches $C_{L_2}$ and $C_{L_1}$ from below, and are driven predominantly by the **exit-time sensitivity term** $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}_{R,\text{in}}$ near grazing exits ($\nabla\sigma \cdot \mathbf{f} \to 0$) and multi-pass resonant loops.
  - _Confirm:_ Ablating the $\partial\tau/\partial\mathbf{v}$ term in $A$ reduces `fracFlip` by $> 50\%$ on direct exits, and `fracFlip` peaks sharply in the neck-opening band $C \in [C_{L_2} - 0.02,\, C_{L_1}]$.
  - _Refute:_ `fracFlip` remains unchanged without the $\partial\tau/\partial\mathbf{v}$ term or increases monotonically as $C \to -\infty$ (high-energy patched-conic regime).
- **RQ3 (Gap 1 & 2 — Patched-Conic Breakdown Scaling):** How does the manifold-averaged patched-conic error $\text{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}})$ scale with mass ratio $\mu$, Jacobi excess $\Delta C = C_{L_1} - C$, and section radius $\rho/r_H$?
  - **H3:** In the high-energy limit ($C \ll C_{L_3}$, $\rho/r_H \le 1$), the relative patched-conic error decays as a power law in $\mu^{\gamma_1} (C_{L_1}-C)^{-\gamma_2}$, whereas near $C \approx C_{L_1}, C_{L_2}$ the error exhibits a sharp non-monotonic jump driven by three-body neck transit and multi-pass captures.
  - _Confirm:_ Log-log regression in the high-energy regime achieves $R^2 > 0.95$ with statistically significant exponents $\gamma_1, \gamma_2 > 0$, while near $C_{L_1}, C_{L_2}$ residuals exceed the power-law fit by $> 5\times$.
  - _Refute:_ Relative error remains $O(1)$ even for $\mu = 10^{-6}$ and $C \ll C_{L_3}$, or shows no regime transition across $C_{L_1}, C_{L_2}$.
- **RQ4 (Gap 3 — Powered Burn-Manifold Leverage vs. Sensitivity):** In Spaceship mode, how does gravitational leverage $L_g = \Delta E_{\text{coast}} / |\Delta v|$ trade off against burn-manifold FTLE sensitivity as $|\Delta v|$ varies?
  - **H4:** There exists a distinct **Pareto frontier** of burns achieving $L_g > 3\times$ the direct burn energy $\Delta E_{\text{burn}}/|\Delta v|$ while maintaining $\kappa_E$ orders of magnitude below chaotic manifold crossings; as $|\Delta v| \to 0$, peak $L_g$ diverges along the stable manifold of $L_1$/$L_2$ Lyapunov orbits at the cost of exponentially growing $\sigma_{\text{FTLE}}$.
  - _Confirm:_ Across `p1cross` and `p2orbit` presets for $|\Delta v| \in [10^{-3}, 10^{-1}]$, Pareto-optimal burns achieve $L_g / (\Delta E_{\text{burn}}/|\Delta v|) > 3$ with finite, controllable $\sigma_{\text{FTLE}}$, and $\max L_g \propto |\Delta v|^{-\alpha}$ ($\alpha \approx 0.5\text{–}1$).
  - _Refute:_ High $L_g$ is achieved only on numerically unstable ridges where $\sigma_{\text{FTLE}}$ makes execution infeasible for any realistic navigation error.

---

## 3. Experimental Program (CLI-Driven Studies)

All suites below execute via `node tools/cli.mjs` (`docs/cli-plan.md`). Because core integration is deterministic, no random seeds are needed for grid sweeps; stochastic Latin-hypercube validation suites use `--seed 1..10`.

| Suite                                    | Purpose                                                                                                              | Independent Variables & Sweep Ranges                                                                                                                                              | Fixed Controls                                                      | Metrics Collected                                                                                                              | Est. Compute Budget (8-core CPU) |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------- | :------------------------------- |
| **S1: Baseline & Validation**            | Reproduce Broucke (1988) / patched-conic limits & verify conservation/STM                                            | Systems: `earthMoon`, `sunJupiter`, `sunEarth`; $C \in \{\text{l1open}, \text{l2open}, \text{l3open}, C_{L_3}-0.5\}$; $\text{rtol} \in \{10^{-10}, 10^{-11}, 10^{-12}\}$          | $N = 128$, $T = 20$, $\rho/r_H = 1$, $k_{\text{far}} = 2$           | `jacobiDrift_max`, `errEH_max`, `hessAsym_p95`, `pc_dE_rmse`, `verify --parity`                                                | ~2 min (36 runs)                 |
| **S2: Neck-Transition Phase Diagram**    | Map outcome fractions, $\Delta E$, `fracFlip`, Hessian `sig`, FTLE across $C$ and $\rho/r_H$ (H1, H2)                | 3 systems; $C$: 61 levels spanning $[C_{L_3}-0.15,\, C_{L_1}+0.05]$ (dense around $C_{L_1}, C_{L_2}, C_{L_3}$); $\rho/r_H \in \{0.5, 1.0, 1.5\}$                                  | $N = 256$, $T = 20$, $k_{\text{far}} = 2$, $\text{rtol} = 10^{-11}$ | Full `summary.jsonl` + top-decile $(\lvert\Delta E\rvert, \sigma_{\text{FTLE}}, \kappa_E)$ joint histograms                    | ~2.5 hr (549 runs)               |
| **S3: Mass-Ratio & Convergence Scaling** | Power-law scaling of patched-conic error in $\mu$ and grid/horizon convergence in $(N, T)$ (H3)                      | $\mu \in \{10^{-6}, 3\times 10^{-6}, 10^{-5}, 10^{-4}, 10^{-3}, 10^{-2}, 10^{-1}\}$; $N \in \{64, 128, 256, 512, 1024\}$; $T \in \{10, 20, 40, 80\}$                              | $\rho/r_H = 1$, $k_{\text{far}} = 2$, $\text{rtol} = 10^{-11}$      | `pc_dE_rmse`, `pc_delta_mae`, `fracCaptured(T)`, `fracExit(N)`, Hausdorff distance of FTLE ridges vs. $N$                      | ~1.5 hr (~120 runs)              |
| **S4: Operator $A$ & Metric Ablation**   | Isolate the $\partial\tau/\partial\mathbf{v}$ term in $A$ (H2) and $K$-weight choice (`mu` vs. `mc`) across `center` | `ablateDtau` $\in \{\text{false}, \text{true}\}$; `center` $\in \{\text{secondary}, \text{primary}, \text{barycentre}\}$; $C \in \{\text{l1open}, \text{l2open}, \text{l3open}\}$ | `earthMoon`, `sunJupiter`, $N = 256$, $T = 20$                      | `fracFlip`, `s1_p95`, `deltaEff_abs_mean`, `ftle_p95`, `kappaE_p95`                                                            | ~20 min (36 runs)                |
| **S5: Powered Burn-Manifold Leverage**   | Map $(L_g, \sigma_{\text{FTLE}}, \kappa_E)$ Pareto frontier in Spaceship mode (H4)                                   | `shipPreset` $\in \{\text{p2orbit}, \text{p1cross}, \text{p1outer}\}$; $\lvert\Delta v\rvert \in \{0.002, 0.005, 0.01, 0.02, 0.05, 0.1\}$; `earthMoon` & `sunJupiter`             | $N = 256$, $\text{span} = 2\pi$, $T = 20$, $\text{rtol} = 10^{-11}$ | $L_g = \Delta E_{\text{coast}}/\lvert\Delta v\rvert$, $\Delta E_{\text{burn}}$, Pareto front area, `ftle_p95`, `fracCollision` | ~30 min (36 runs)                |
| **S6: Robustness & Edge-Case Probes**    | Test numerical sensitivity to Sundman $(\varepsilon_1, \varepsilon_2)$, $k_{\text{far}}$, and grazing tangencies     | $k_{\text{far}} \in \{1.5, 2.0, 3.0, 5.0\}$; $\varepsilon_2/\min(\rho, r_H) \in \{0, 0.05, 0.1, 0.2\}$; LHS 10 seeds around $C_{L_2}$                                             | `earthMoon`, $N = 128$, $T = 40$                                    | `fracMultipass`, `jacobiDrift_max`, `errEH_max`, step counts                                                                   | ~15 min (50 runs)                |

---

## 4. Metrics, Statistical Analysis & Figure Plan

### 4.1 New Observables to Add to CLI Post-Processing

Beyond the 35 fields in `src/core/grid.js` and 6 Hessian fields in `src/core/differential.js`:

- **Patched-conic error fields** (per exit sample): $e_{\Delta E} = \Delta E - \Delta E_{\text{pc}}$, $e_\delta = \delta_{\text{eff}} - \delta_{\text{pc}}$.
- **Ridge-proximity distance** $d_{\text{LCS}}(\alpha, \beta)$: Euclidean manifold distance from each local $|\Delta E|$ maximum ($\nabla\Delta E \approx 0$, `sig` $\in \{0,1\}$) to the nearest 95th-percentile FTLE ridge pixel.
- **Gravitational leverage** (Spaceship mode): $L_g = \Delta E_{\text{coast}} / |\Delta v|$ and **leverage ratio** $\eta_g = \Delta E_{\text{coast}} / |\Delta E_{\text{burn}}|$.
- **Boundary box-counting fractal dimension** $D_0$ of the `EXIT`/`CAPTURED`/`COLLISION` basin boundary across nested $N \in \{64, 128, 256, 512, 1024\}$ grids.

### 4.2 Statistical Methodology

- **Correlation & co-location (H1):** Spearman rank correlation $\rho_s(|\Delta E|, \sigma_{\text{FTLE}})$ and 2-D mutual information $I(|\Delta E|; \sigma_{\text{FTLE}})$ over valid exit cells, with 1,000-replicate **block bootstrap** (blocking $8\times 8$ manifold tiles to respect spatial autocorrelation) for 95% confidence intervals.
- **Power-law & regime fitting (H3):** Weighted ordinary least squares on $\log(\text{pc\_dE\_rmse})$ vs. $\log \mu$ and $\log(C_{L_1}-C)$ with residual diagnostics, $R^2$, and piecewise breakpoint test at $C_{L_2}, C_{L_1}$.
- **Multiple-comparison control:** Benjamini–Hochberg FDR ($\alpha = 0.05$) across all pairwise system/regime hypothesis tests.

### 4.3 Planned Figures & Tables

| Artifact    | Description                                                                                                                                                                           | Feeding CLI Command / Suite                                         |
| :---------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------ |
| **Fig. 1**  | System schematic: rotating-frame physical view ($\Omega$ contours, ZVC, $L_1\text{–}L_5$, $\Sigma$, $\rho_{\text{far}}$, sample orbit) linked to $(\alpha, \beta)$ encounter manifold | `cli.mjs render --webgl --system earthMoon --C l2open --N 256` (S1) |
| **Fig. 2**  | 4-panel field atlas at $C_{\text{l2open}}$: Outcome $\ell$, $\Delta E$ + $\nabla\Delta E$ streamlines, Hessian `sig` + $\det H = 0$ folds, FTLE $\sigma$ + $A$ glyphs                 | `cli.mjs render --webgl --layers outcome,dE,sig,ftle` (S2)          |
| **Fig. 3**  | Neck-transition phase diagram vs. $C$: stacked outcome fractions, `fracFlip` (with vs. without $\partial\tau/\partial\mathbf{v}$ ablation), and `pc_dE_rmse`                          | S2 + S4 `summary.jsonl`                                             |
| **Fig. 4**  | Joint $(\lvert\Delta E\rvert, \sigma_{\text{FTLE}})$ density and $d_{\text{LCS}}$ histogram across $C_{L_1}, C_{L_2}, C_{L_3}$, highlighting high-gain low-sensitivity basins         | S2 high-res grids ($N = 512$)                                       |
| **Fig. 5**  | Scaling collapse of patched-conic RMSE vs. $(\mu, C_{L_1}-C)$ and $T$/$N$ convergence curves                                                                                          | S3 `summary.jsonl`                                                  |
| **Fig. 6**  | Spaceship burn manifold $(t_b, \theta)$ and $(L_g, \sigma_{\text{FTLE}})$ Pareto frontier across $\lvert\Delta v\rvert$                                                               | S5 `summary.jsonl` + `render`                                       |
| **Table 1** | Validation & conservation summary (`jacobiDrift`, `\|ΔE-Δh\|`, STM $\det\Phi$, FD match, Node-vs-Playwright parity) across 3 systems                                                  | S1 `verify --parity`                                                |

---

## 5. Theoretical & Analytical Extensions

To elevate the paper from purely empirical mapping to a lasting dynamical-systems contribution, three analytical derivations pair naturally with the numerical suites:

1. **Exact Patched-Conic Jacobian & Polar Decomposition Benchmark:** Closed-form derivation of $A_{\text{pc}} = R(\delta) + R'(\delta)\mathbf{u}\,\frac{\partial\delta}{\partial u}\frac{\mathbf{u}^\top}{u}$ (`idea.md` §4.3), yielding an exact analytical formula for $\det A_{\text{pc}} = 1 + \frac{\partial\delta}{\partial u} \cdot 0 = 1$ (since $R'(\delta)\mathbf{u} \perp R(\delta)\mathbf{u}$!)—proving rigorously that **patched-conic flybys are strictly orientation-preserving ($\det A_{\text{pc}} \equiv +1$)**, so any $\det A \le 0$ locus is a _pure three-body / finite-time-of-flight signature_!
1. **Hill-Limit ($\mu \to 0$) Asymptotic Rescaling:** Rescaling coordinates by $r_H = (\mu/3)^{1/3}$ reduces the local dynamics near $P_2$ to Hill's problem, predicting universal collapse of $\Delta E / \mu^{2/3}$, $\sigma_{\text{FTLE}}$, and `fracFlip` curves as functions of the rescaled Jacobi parameter $\Gamma = (C - 3)/\mu^{2/3}$ for $\mu \le 10^{-3}$.
1. **Crossing-Singularity Analysis of $\det A = 0$:** Using the matrix determinant lemma on $D = (I - \frac{\mathbf{f}\nabla\sigma^\top}{\nabla\sigma\cdot\mathbf{f}})\Phi$, derive the exact condition under which the crossing-time rank-one update drives $\det A$ through zero near grazing exits ($\nabla\sigma \cdot \mathbf{f} \to 0$).

---

## 6. Paper Blueprint

### Working Title Candidates

1. _Momentum-Exchange Operator Fields and Sensitivity Geometry of Gravity Assists in the Circular Restricted Three-Body Problem_
1. _Mapping Three-Body Slingshots: Local Velocity Operators, Energy Curvature, and FTLE Separatrices Across Hill-Neck Transitions_
1. _Where Optimal Slingshots Live: Joint Energy-Exchange, Curvature, and Lagrangian Coherent Structure Maps in the Planar CR3BP_

### Draft Abstract Pitch

Gravity assists are classically analyzed either through two-body patched conics or via isolated three-body trajectories, leaving the global differential structure of momentum and energy exchange across all encounter geometries largely unmapped. We introduce a unified field-theoretic framework on the two-dimensional Jacobi-reduced encounter manifold $\Sigma_{\text{in}}$ of the planar circular restricted three-body problem (CR3BP), jointly computing the inertial energy exchange $\Delta E$, the local linearized velocity-exchange operator $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$ and its polar decomposition, the energy Hessian $H = \nabla^2\Delta E$, and the crossing-corrected finite-time Lyapunov exponent (FTLE) field from a single Sundman-regularized 21-dimensional variational integration. We prove that patched-conic flybys are strictly orientation-preserving ($\det A_{\text{pc}} \equiv 1$), establishing orientation-reversing loci ($\det A \le 0$) as a diagnostic signature of three-body exit-time coupling and multi-pass dynamics. Systematic headless parameter sweeps across Earth–Moon, Sun–Jupiter, and Sun–Earth systems reveal how energy extrema, Hessian fold curves, and FTLE separatrices reorganize across the $L_1, L_2, L_3$ neck thresholds, quantify power-law patched-conic breakdown in $(\mu, C)$, and extend the formulation to powered burn manifolds to characterize the Pareto trade-off between gravitational leverage and trajectory sensitivity. All computations and interactive 2-D/3-D visualizations are released as a deterministic, zero-build open-source laboratory and headless CLI benchmark.

### Section-by-Section Outline

1. **Introduction** — Gap between single-flyby gravity-assist design and phase-space transport; overview of contributions.
1. **Background & Related Work** — CR3BP & Hill necks, Broucke/Ross–Scheeres gravity assists, Gawlik/Short–Howell LCS/FTLE, Prado powered swing-bys.
1. **Mathematical Formulation & Numerical Method** — Encounter & burn manifolds, Sundman-regularized 21-D variational ODE, crossing-corrected $D\Phi$, operator $A$ polar decomposition, analytic $\det A_{\text{pc}} \equiv 1$ theorem, Hill-limit scaling.
1. **Experimental Setup & Validation** — Headless CLI pipeline, S1 conservation/STM/FD/parity benchmarks (Table 1).
1. **Results** — Field atlas (Fig. 2), neck-transition phase diagrams & ablation (Fig. 3, H2), energy-vs-FTLE co-location (Fig. 4, H1), patched-conic scaling collapse (Fig. 5, H3), powered burn-manifold Pareto frontier (Fig. 6, H4).
1. **Discussion** — Mission-design implications (robust high-gain corridors), relationship to Tisserand–Poincaré graphs, Hill-limit universality.
1. **Limitations & Future Work** — Planar circular restriction (ER3BP, spatial CR3BP), DOP853 / second-order STT Hessian verification, multi-encounter iterated maps.
1. **Reproducibility Statement** — Exact git commit, `run-meta.json` manifests, one-command CLI scripts regenerating every table and figure.

---

## 7. Threats to Validity, Risks & Execution Roadmap

### Key Risks & Mitigations

- **Numerical artifacts near grazing exits or close approaches:** Because `nerr = 4` excludes the STM from error control and `encounter.js` lacks an interior-step grazing-tangency check, near-tangential exits could corrupt $D\Phi$ and inflate `fracFlip`. _Mitigation:_ Cross-check a stratified sample of `flip` cells against `rtol = 1e-13` with `nerr = 20` and central finite differences (`S1`/`S6`).
- **Float32 storage quantization:** Downcasting `grid.data` to `Float32Array` loses precision on `errEH`, `jacobiDrift`, and `detH`. _Mitigation:_ Run all paper statistics with CLI `--dtype float64`.
- **Finite horizon $T$ bias:** Orbits labelled `CAPTURED` at $T = 20$ may exit at $T = 80$, shifting `fracMultipass` and `fracFlip`. _Mitigation:_ Explicitly measure $T$-convergence in `S3` ($T \in \{10, 20, 40, 80\}$) and report horizon-dependent curves.
- **Insufficient distinctiveness from FTLE/LCS literature:** Reviewers may view the FTLE layer as standard. _Mitigation:_ Anchor the paper's novelty on the **exact $\det A_{\text{pc}} \equiv 1$ theorem**, the **orientation-reversing $\det A \le 0$ phase diagram**, the **joint $(\Delta E, H, \sigma_{\text{FTLE}}, \kappa_E)$ geometry**, and **powered burn-manifold leverage**.

### Phased Execution Roadmap

- **Phase 1 (Weeks 1–2) — CLI & Validation:** Implement `src/core/tile.js`, `tools/cli.mjs`, `tools/render.mjs`; fix `tests/core.test.js`; complete Suite S1 and Table 1.
- **Phase 2 (Weeks 3–4) — Pilot Sweeps & Theory:** Run pilot S2/S4/S5 at $N = 128$; complete analytical proofs for $\det A_{\text{pc}} \equiv 1$ and Hill-limit $\Gamma$-scaling; confirm/refine H1–H4 thresholds.
- **Phase 3 (Weeks 5–7) — Full Production Sweeps:** Execute full S2–S6 sweeps at $N = 256\text{–}1024$ in `--dtype float64`; run bootstrap statistics and power-law fits.
- **Phase 4 (Weeks 8–10) — Figures, Manuscript & Reproducibility Package:** Generate Figs. 1–6 via CLI/Playwright, draft manuscript targeting _Celestial Mechanics and Dynamical Astronomy_, and archive Zenodo/GitHub reproducibility bundle.
