# Prior and Related Work: Slingshot Field

This document situates the **Slingshot Field** laboratory (`experiments/slingshot-field`) within the literature of celestial mechanics, dynamical systems theory, astrodynamics, and open-source trajectory-design software. Every bibliographic entry below has been verified against primary publication records.

---

## 1. Executive Positioning

**Slingshot Field** sits at the intersection of three mature areas of celestial mechanics and nonlinear dynamics: (1) **three-body gravity-assist scattering** in the planar Circular Restricted Three-Body Problem (CR3BP), (2) **invariant-manifold and Lagrangian Coherent Structure (LCS) / Finite-Time Lyapunov Exponent (FTLE) phase-space transport**, and (3) **powered swing-by / impulsive maneuver sensitivity mapping**. Classical astrodynamics analyzes gravity assists either via two-body patched conics (Tisserand graphs) or via trajectory-by-trajectory three-body classification (Broucke 1988; Ross & Scheeres 2007), while dynamical systems theory maps phase-space separatrices via FTLE ridges (Gawlik et al. 2009; Short & Howell 2014). This lab unifies these viewpoints on a single two-dimensional encounter section $\Sigma_{\text{in}}$ (and an analogous burn manifold) by jointly computing the inertial energy-exchange field $\Delta E(\alpha,\beta)$, the local linearized velocity-exchange operator $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$ with its polar decomposition, the differential curvature landscape ($\nabla\Delta E$, $\nabla^2\Delta E$), and the crossing-corrected FTLE field.

---

## 2. Foundational Literature

### 2.1 Circular Restricted Three-Body Problem & Invariant-Manifold Transport

- **Szebehely (1967)** — _Theory of Orbits: The Restricted Problem of Three Bodies_, Academic Press.
  - _Core result:_ Definitive treatise establishing the normalized synodic CR3BP formulation, effective potential $\Omega$, zero-velocity curves $2\Omega = C$, collinear/triangular Lagrange points $L_1\text{–}L_5$, and close-approach regularization.
  - _Connection:_ Provides the exact equations of motion, Jacobi integral, and Hill-neck topology implemented in `src/core/cr3bp.js` and `src/core/lagrange.js`.
- **Petit & Hénon (1986)** — "Satellite encounters," _Icarus_, 66(3), 536–555, DOI: `10.1016/0019-1035(86)90089-8`.
  - _Core result:_ Pioneering numerical mapping of planar close encounters in Hill's problem, discovering fractal basins of temporary capture, collision, and horseshoe/passing outcomes separated by chaotic transition bands.
  - _Connection:_ Directly anticipates the outcome classification (`EXIT`, `MULTIPASS`, `CAPTURED`, `COLLISION`) and fractal sensitivity ridges visible in Slingshot Field's $(\alpha,\beta)$ manifold.
- **Koon, Lo, Marsden, & Ross (2011 / 2022)** — _Dynamical Systems, the Three-Body Problem and Space Mission Design_, Springer (2011; open-access reissue Marsden Books, 2022, ISBN 978-0-615-24095-4).
  - _Core result:_ Systematizes the tube dynamics of $L_1$/$L_2$ Lyapunov-orbit stable and unstable manifolds as the phase-space conduits governing transit between interior, $P_2$-capture, and exterior Hill realms.
  - _Connection:_ Explains why Slingshot Field's bright FTLE ridges reorganize discontinuously as $C$ crosses $C_{L_1}$, $C_{L_2}$, and $C_{L_3}$.

### 2.2 Gravity Assists in Two-Body and Three-Body Models

- **Broucke (1988)** — "The celestial mechanics of gravity assist," _AIAA/AAS Astrodynamics Conference_, Paper AIAA 88-4220, DOI: `10.2514/6.1988-4220`.
  - _Core result:_ Moves gravity-assist analysis from patched conics into the planar CR3BP with regularized integration, classifying swing-by trajectories into topological families by energy, angular momentum, and eccentricity change.
  - _Connection:_ Direct ancestor of Slingshot Field's Encounter mode; whereas Broucke parameterized encounters by periapsis state and classified discrete families, Slingshot Field parameterizes by entry angles $(\alpha,\beta)$ on $\Sigma$ at fixed $C$ and extracts full continuous differential fields ($A$, $\nabla\Delta E$, $H$, FTLE).
- **Strange & Longuski (2002)** — "Graphical Method for Gravity-Assist Trajectory Design," _Journal of Spacecraft and Rockets_, 39(1), 9–16, DOI: `10.2514/2.3800`.
  - _Core result:_ Introduces the Tisserand graph ($r_p$ vs. $r_a$ contours of constant $v_\infty$) for visual multi-flyby patched-conic mission design.
  - _Connection:_ Represents the classical two-body baseline that `src/core/patchedConic.js` reproduces locally so users can quantify where three-body effects break the patched-conic approximation.
- **Dormand & Prince (1980)** — "A family of embedded Runge-Kutta formulae," _Journal of Computational and Applied Mathematics_, 6(1), 19–26, DOI: `10.1016/0771-050X(80)90013-3`.
  - _Core result:_ Derives the 7-stage, 5th/4th-order FSAL embedded Runge–Kutta pair (DOPRI5).
  - _Connection:_ Implemented verbatim in `src/core/dopri5.js` for the 21-D augmented variational ODE.

---

## 3. Closely Related Models & Recent Work

- **Ross & Scheeres (2007)** — "Multiple Gravity Assists, Capture, and Escape in the Restricted Three-Body Problem," _SIAM Journal on Applied Dynamical Systems_, 6(3), 576–596, DOI: `10.1137/060663374`.
  - _Overlap & difference:_ Develops a symplectic Keplerian map and analytical energy _kick function_ for resonant gravity assists outside the Hill sphere, showing how three-body perturbations alter orbital energy even without deep Hill-sphere penetration. Slingshot Field instead studies _interior/Hill-sphere_ encounters ($\rho \sim r_H$) with full numerical CR3BP + STM integration, capturing multi-pass temporary captures and orientation-reversing velocity maps ($\det A \le 0$) that the weak-perturbation kick function cannot represent.
- **Campagnola & Russell (2010)** — "Endgame Problem Part 2: Multibody Technique and the Tisserand-Poincaré Graph," _Journal of Guidance, Control, and Dynamics_, 33(2), 476–486, DOI: `10.2514/1.44290` (companion Part 1: DOI `10.2514/1.44258`).
  - _Overlap & difference:_ Bridges patched-conic Tisserand graphs and CR3BP Poincaré maps for low-energy moon-tour endgames. Their Tisserand–Poincaré graph focuses on global resonant transfer sequences at fixed Jacobi constant, whereas Slingshot Field focuses on the local differential operator $A$, energy-gradient streamlines, and Hessian curvature over a single encounter sphere $\Sigma$.
- **Gawlik, Du Toit, Campagnola, & Marsden (2009)** — "Lagrangian coherent structures in the planar elliptic restricted three-body problem," _Celestial Mechanics and Dynamical Astronomy_, 103, 227–249, DOI: `10.1007/s10569-008-9180-3`.
  - _Overlap & difference:_ Uses Cauchy–Green strain tensors and FTLE ridges to reveal transport separatrices in the restricted three-body problem without explicitly computing periodic orbits first. Slingshot Field adopts the same FTLE/Cauchy–Green philosophy (`fields.js:73–81`), but computes the strain tensor **analytically from the crossing-corrected STM** $D\Phi$ on the entry section $\Sigma_{\text{in}}$ rather than by finite-differencing a flow map over a fixed integration time.
- **Short & Howell (2014)** — "Lagrangian coherent structures in various map representations for application to multi-body gravitational regimes," _Acta Astronautica_, 94(2), 592–607, DOI: `10.1016/j.actaastro.2013.08.020`; and **Short, Blazevski, Howell, & Haller (2015)** — "Stretching in phase space and applications in general nonautonomous multi-body problems," _Celestial Mechanics and Dynamical Astronomy_, 122(3), 213–238, DOI: `10.1007/s10569-015-9617-4`.
  - _Overlap & difference:_ Extends FTLE/LCS analysis to Poincaré map representations and hyperbolic stretching diagnostics in multi-body dynamics. Slingshot Field's `g_Φ` metric and `ftle` layer are closely aligned, while adding the co-located energy-gradient sensitivity ratio $\kappa_E = \|\nabla\Delta E\|^2/\operatorname{tr}(g_\Phi)$ and velocity-operator polar decomposition.
- **Prado (1996)** — "Powered Swingby," _Journal of Guidance, Control, and Dynamics_, 19(5), 1142–1147, DOI: `10.2514/3.21756`; and **Ferreira, Moraes, Prado, & Winter (2019)** — "Errors of Powered Swing-By in the Restricted Three-Body Problem," _Journal of Guidance, Control, and Dynamics_, 42(10), DOI: `10.2514/1.G004184`.
  - _Overlap & difference:_ Analyzes impulsive maneuvers during a swing-by (the Oberth/powered-flyby effect) and quantifies patched-conic vs. CR3BP discrepancies. Slingshot Field's **Spaceship mode** (`src/core/ship.js`) generalizes this into an interactive 2-D burn manifold $(t_b, \theta)$ over arbitrary coasting basis trajectories, explicitly decomposing total $\Delta E$ into direct burn energy and gravitational slingshot coast energy.

---

## 4. Comparable Software, Benchmarks & Interactive Labs

| Software / Tool                                                           | Language & Runtime                   | Scope & Strengths                                                                                         | Headless / Batch                                               | Interactive 2-D/3-D Lab                           | Differential Fields ($A$, $H$, FTLE)                                                                                      |
| :------------------------------------------------------------------------ | :----------------------------------- | :-------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- | :------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------ |
| **NASA GMAT** ([nasa/GMAT](https://github.com/nasa/GMAT))                 | C++ (GUI + script)                   | Full-ephemeris mission design, targeting, optimization, CR3BP/libration orbits                            | Yes (CLI scripts)                                              | Desktop GUI                                       | STM propagation; no built-in $(\alpha,\beta)$ encounter field / Hessian maps                                              |
| **TudatPy** ([tudat-team/tudatpy](https://github.com/tudat-team/tudatpy)) | C++ / Python                         | High-fidelity multi-body propagation, SPICE ephemerides, variational equations                            | Yes (Python)                                                   | No built-in web UI                                | Variational STM supported; user must script FTLE/scattering maps                                                          |
| **REBOUND** ([hannorein/rebound](https://github.com/hannorein/rebound))   | C / Python                           | Fast $N$-body integration (IAS15, WHFast), variational equations, MEGNO chaos indicator                   | Yes (Python/C)                                                 | WebGL widget (basic)                              | Variational equations & MEGNO; not specialized for CR3BP $\Sigma$-section operators                                       |
| **Slingshot Field** (this lab)                                            | Pure ES6 JS + Three.js + Web Workers | Planar CR3BP encounter manifold $(\alpha,\beta)$ and burn manifold $(t,\theta)$, zero-install browser lab | Planned (`docs/cli-plan.md`); `src/core/` already runs in Node | Rich linked 2-D/3-D WebGL UI + live orbit preview | Built-in crossing-corrected $D\Phi$, operator $A$ polar decomp., analytic $\nabla\Delta E$, Hessian $H$, FTLE, $\kappa_E$ |

---

## 5. Comparative Matrix

| Axis                      | Broucke (1988)                          | Ross & Scheeres (2007)                  | Gawlik et al. (2009) / Short & Howell (2014) | Campagnola & Russell (2010)           | **Slingshot Field (this lab)**                                                                                                        |
| :------------------------ | :-------------------------------------- | :-------------------------------------- | :------------------------------------------- | :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Dynamical Model**       | Planar CR3BP (regularized)              | Planar CR3BP (outside Hill sphere)      | Planar ER3BP / CR3BP                         | Patched-conic + Planar CR3BP          | Planar CR3BP (Sundman regularized)                                                                                                    |
| **Domain / Section**      | Periapsis $(r_p, \psi)$                 | Periapsis / Keplerian map $(E, \omega)$ | Spatial grid / Poincaré section              | $(r_p, r_a)$ Tisserand–Poincaré graph | Entry circle $\Sigma_{\text{in}}$ $(\alpha,\beta)$ at fixed $C$; Burn manifold $(t,\theta)$                                           |
| **Primary Output**        | Orbit family classification, $\Delta E$ | Energy kick function, chaotic diffusion | FTLE / LCS ridges (transport barriers)       | Multi-flyby endgame sequences         | Joint $\Delta E$, $\Delta\mathbf{v}_I$, operator $A$ ($\delta_{\text{eff}}, s_1, s_2$, flip), $\nabla\Delta E$, $H$, FTLE, $\kappa_E$ |
| **Derivative Method**     | Numerical orbit sweep                   | Analytical Picard perturbation          | Finite-difference flow map / STM             | Analytical + numerical targeting      | Exact 21-D variational STM + crossing-time correction $D\Phi$                                                                         |
| **Powered Maneuvers**     | No (ballistic)                          | No (ballistic)                          | No (ballistic)                               | Impulsive $v_\infty$-leveraging       | Interactive burn manifold + gravity vs. burn $\Delta E$ decomposition                                                                 |
| **Open Reproducible Lab** | Paper tables/plots                      | Paper + MATLAB scripts                  | Paper figures                                | Paper figures                         | Browser-native zero-build ES6 + Node-compatible pure `src/core/`                                                                      |

---

## 6. Novelty, Gaps & Open Questions

### What Is Well-Established

- Planar CR3BP equations of motion, Jacobi integral $C = -2(E - h)$, Hill-neck openings at $C_{L_1}, C_{L_2}, C_{L_3}$ (Szebehely 1967; Koon et al. 2011).
- Fractal capture/collision/exit basins in close encounters (Petit & Hénon 1986; Broucke 1988).
- FTLE/LCS ridges as indicators of invariant-manifold transport separatrices in the restricted three-body problem (Gawlik et al. 2009; Short & Howell 2014).
- Patched-conic gravity-assist affine velocity rotation and its breakdown in low-energy three-body regimes (Strange & Longuski 2002; Ferreira et al. 2019).

### What Appears Novel or Underexplored

1. **The Local Velocity-Exchange Operator Field $A(\alpha,\beta)$ and Its Polar Decomposition**: Treating a three-body encounter as a smoothly varying linearized velocity map $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$ (including the exit-time sensitivity term $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}_{R,\text{in}}$) and decomposing it into effective deflection $\delta_{\text{eff}}$, principal stretches $(s_1, s_2)$, and **orientation-reversing loci** ($\det A \le 0$) does not appear as a unified diagnostic in the surveyed CR3BP literature.
1. **Co-Location of Energy Extrema, Hessian Folds, and FTLE Ridges ($\kappa_E$ Geometry)**: Existing papers study either energy gain (Broucke; Ross & Scheeres) or FTLE transport barriers (Gawlik et al.; Short & Howell) separately. Directly comparing $\nabla_\xi\Delta E$, $\det H = 0$ folds, and $\sigma_{\text{FTLE}}$ ridges on the same section via $\kappa_E = \|\nabla\Delta E\|^2 / \operatorname{tr}(g_\Phi)$ enables a quantitative test of whether optimal slingshots sit _on_, _adjacent to_, or _well inside_ low-sensitivity basins away from LCS separatrices.
1. **Systematic Quantification of Patched-Conic Breakdown Across $(\mu, C, \rho/r_H)$**: While Ferreira et al. (2019) quantify errors for specific powered flybys, mapping the full manifold-integrated discrepancy $\|\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}}\|$ and $|\delta_{\text{eff}} - \delta_{\text{pc}}|$ as $C$ crosses $C_{L_1}, C_{L_2}, C_{L_3}$ and as $\rho/r_H$ varies remains largely uncharacterized.

### Research Gaps Feeding `docs/research-agenda.md`

- **Gap 1:** No systematic phase diagram exists mapping the fraction of orientation-reversing encounters ($\det A \le 0$), multi-pass exits, and Hessian signature classes across $(\mu, C, \rho/r_H)$.
- **Gap 2:** The geometric correlation between maximum $|\Delta E|$ ridges, Hessian fold curves ($\det H = 0$), and FTLE separatrices has not been statistically quantified across Jacobi neck transitions.
- **Gap 3:** For powered swing-bys in Spaceship mode, the trade-off between **gravitational leverage** ($\Delta E_{\text{coast}} / |\Delta v|$) and **control sensitivity** (FTLE / $\kappa_E$) over multi-burn chains lacks a benchmark characterization.

---

## 7. Annotated Bibliography

1. **Szebehely, V. G. (1967).** _Theory of Orbits: The Restricted Problem of Three Bodies_. Academic Press. — Foundational textbook defining the synodic CR3BP, Jacobi integral, zero-velocity curves, and Lagrange points.
1. **Dormand, J. R., & Prince, P. J. (1980).** A family of embedded Runge-Kutta formulae. _Journal of Computational and Applied Mathematics_, 6(1), 19–26. DOI: [10.1016/0771-050X(80)90013-3](<https://doi.org/10.1016/0771-050X(80)90013-3>). — Primary reference for the 5(4) FSAL integrator implemented in `src/core/dopri5.js`.
1. **Petit, J.-M., & Hénon, M. (1986).** Satellite encounters. _Icarus_, 66(3), 536–555. DOI: [10.1016/0019-1035(86)90089-8](<https://doi.org/10.1016/0019-1035(86)90089-8>). — Classic discovery of fractal capture/collision/passing boundaries in planar three-body close encounters.
1. **Broucke, R. A. (1988).** The celestial mechanics of gravity assist. _AIAA/AAS Astrodynamics Conference_, Minneapolis, MN, Paper AIAA 88-4220. DOI: [10.2514/6.1988-4220](https://doi.org/10.2514/6.1988-4220). — First comprehensive CR3BP classification of planar gravity-assist trajectories beyond patched conics.
1. **Prado, A. F. B. A. (1996).** Powered Swingby. _Journal of Guidance, Control, and Dynamics_, 19(5), 1142–1147. DOI: [10.2514/3.21756](https://doi.org/10.2514/3.21756). — Foundational planar analysis of impulsive maneuvers applied during planetary flybys.
1. **Strange, N. J., & Longuski, J. M. (2002).** Graphical Method for Gravity-Assist Trajectory Design. _Journal of Spacecraft and Rockets_, 39(1), 9–16. DOI: [10.2514/2.3800](https://doi.org/10.2514/2.3800). — Introduces the Tisserand graph for patched-conic gravity-assist mission design.
1. **Ross, S. D., & Scheeres, D. J. (2007).** Multiple Gravity Assists, Capture, and Escape in the Restricted Three-Body Problem. _SIAM Journal on Applied Dynamical Systems_, 6(3), 576–596. DOI: [10.1137/060663374](https://doi.org/10.1137/060663374). — Derives symplectic Keplerian maps and energy kick functions for resonant three-body gravity assists.
1. **Gawlik, E. S., Du Toit, P. C., Campagnola, S., & Marsden, J. E. (2009).** Lagrangian coherent structures in the planar elliptic restricted three-body problem. _Celestial Mechanics and Dynamical Astronomy_, 103, 227–249. DOI: [10.1007/s10569-008-9180-3](https://doi.org/10.1007/s10569-008-9180-3). — Establishes FTLE/LCS ridges as model-free detectors of invariant-manifold transport boundaries in restricted three-body dynamics.
1. **Campagnola, S., & Russell, R. P. (2010).** Endgame Problem Part 2: Multibody Technique and the Tisserand-Poincaré Graph. _Journal of Guidance, Control, and Dynamics_, 33(2), 476–486. DOI: [10.2514/1.44290](https://doi.org/10.2514/1.44290). — Connects patched-conic Tisserand graphs with CR3BP Poincaré maps for low-energy multi-flyby tours.
1. **Koon, W. S., Lo, M. W., Marsden, J. E., & Ross, S. D. (2011 / 2022).** _Dynamical Systems, the Three-Body Problem and Space Mission Design_. Springer (2011); open-access edition Marsden Books (2022), ISBN 978-0-615-24095-4. — Comprehensive reference on $L_1$/$L_2$ invariant manifold tubes and low-energy transport.
1. **Short, C. R., & Howell, K. C. (2014).** Lagrangian coherent structures in various map representations for application to multi-body gravitational regimes. _Acta Astronautica_, 94(2), 592–607. DOI: [10.1016/j.actaastro.2013.08.020](https://doi.org/10.1016/j.actaastro.2013.08.020). — Evaluates FTLE/LCS extraction across Poincaré and map representations in the CR3BP.
1. **Short, C. R., Blazevski, D., Howell, K. C., & Haller, G. (2015).** Stretching in phase space and applications in general nonautonomous multi-body problems. _Celestial Mechanics and Dynamical Astronomy_, 122(3), 213–238. DOI: [10.1007/s10569-015-9617-4](https://doi.org/10.1007/s10569-015-9617-4). — Formalizes Cauchy–Green phase-space stretching metrics in multi-body astrodynamics.
1. **Ferreira, A. F. S., Moraes, R. V., Prado, A. F. B. A., & Winter, O. C. (2019).** Errors of Powered Swing-By in the Restricted Three-Body Problem. _Journal of Guidance, Control, and Dynamics_, 42(10). DOI: [10.2514/1.G004184](https://doi.org/10.2514/1.G004184). — Quantifies discrepancies between patched-conic and restricted three-body models for powered gravity assists.
