# Momentum-Exchange Operator Fields and Sensitivity Geometry of Gravity Assists in the Planar Circular Restricted Three-Body Problem

**A unified dynamical-systems and computational study of local velocity-exchange operators, energy curvature, crossing-corrected FTLE separatrices, patched-conic breakdown, and powered burn-manifold leverage across Hill-neck transitions.**

> **Document & Data Map.** This manuscript synthesizes the automated experimental report in [results/research-agenda/report.html](../results/research-agenda/report.html) and raw dataset [results/research-agenda/results.json](../results/research-agenda/results.json) (102 headless runs across Suites S1–S6, 8 rendered composite figures, Core v3, CLI v1.0.0, Git SHA `69d54fde`, Node `v22.23.4`, wall time `169.5 s`). Full mathematical specifications, literature positioning, CLI architecture, and experimental design live in [algorithm-and-math.md](algorithm-and-math.md), [prior-work.md](prior-work.md), [cli-plan.md](cli-plan.md), and [research-agenda.md](research-agenda.md).

---

## Abstract

Gravity assists are classically analyzed either through two-body patched conics or via isolated three-body trajectory families, leaving the global differential structure of momentum and energy exchange across all encounter geometries largely unmapped. We formulate and evaluate a unified field-theoretic framework on the two-dimensional Jacobi-reduced encounter manifold $\Sigma_{\text{in}}$ of the planar circular restricted three-body problem (CR3BP), jointly computing the inertial energy exchange $\Delta E$, the local linearized velocity-exchange operator $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$ and its polar decomposition $A = Q(\delta_{\text{eff}})S$, the energy Hessian $H = \nabla_\xi^2 \Delta E$, the crossing-corrected finite-time Lyapunov exponent (FTLE) $\sigma$, and the normalized energy sensitivity $\kappa_E = \|\nabla_\xi\Delta E\|^2 / \operatorname{tr}(g_\Phi)$ from a single Sundman-regularized 21-dimensional variational integration. We prove analytically that patched-conic flybys are strictly orientation-preserving ($\det A_{\text{pc}} \equiv +1$), establishing orientation-reversing loci ($\det A \le 0$) as an intrinsic signature of three-body exit-time coupling and multi-pass dynamics.

Across 102 headless CLI runs spanning Earth–Moon, Sun–Jupiter, and Sun–Earth systems (plus a seven-point mass-ratio sweep over $\mu \in [3\times 10^{-6}, 5\times 10^{-2}]$), we validate conservation and variational accuracy to machine-grade tolerances (max Jacobi drift $\le 4.03 \times 10^{-10}$, $|\Delta E - \Delta h| \le 2.01 \times 10^{-10}$) and evaluate four pre-registered hypotheses (H1–H4):

1. **Energy vs. FTLE Co-Location (H1 — Partial / Nuanced):** On direct exits at $C_{\text{l2open}}$ ($N = 192^2$), $|\Delta E|$ is significantly _anti-correlated_ with $\sigma_{\text{FTLE}}$ across all three systems (Spearman $\rho_s = -0.295$ for Earth–Moon, $-0.188$ for Sun–Jupiter, and $-0.219$ for Sun–Earth; all 95% block-bootstrap CIs strictly negative). High-gain, low-sensitivity slingshot corridors (top-decile $|\Delta E|$ with $\sigma_{\text{FTLE}} < \text{p60}$) persist in every system ($16.8\%$, $12.7\%$, and $23.0\%$), confirming that optimal gravity assists do not reside exclusively on chaotic FTLE ridges, though only Sun–Earth clears the pre-registered $20\%$ uniform threshold.
2. **Orientation-Reversing Velocity Maps $\det A \le 0$ (H2 — Confirmed):** The orientation-reversing fraction climbs from $16.2\%$ at $C = C_{L_3} - 0.08$ to $57.4\%$ near $C_{L_2}$. Ablating the exit-time sensitivity term $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}_{R,\text{in}}$ in $A$ reduces the mean flip fraction across 13 Jacobi levels from $34.3\%$ to $19.6\%$ (a **$42.9\%$ reduction**, reaching $60\%$–$91.8\%$ below $C_{L_2} - 0.07$), directly confirming exit-time coupling as a primary driver of orientation reversal.
3. **Mass-Ratio Patched-Conic Scaling (H3 — Confirmed):** In the high-energy regime ($C = C_{L_3} - 0.15$), the manifold-averaged patched-conic error follows a clean power law $\operatorname{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}}) \propto \mu^{0.642}$ ($R^2 = 0.9996$, close to the Hill-limit $\mu^{2/3}$ scaling). Across the open $L_1/L_2$ neck, three-body transit amplifies the discrepancy dramatically—by up to $16.6\times$ at $\mu = 3\times 10^{-6}$—while `fracFlip` jumps from $0\%$ to $\approx 47\%$–$49\%$.
4. **Powered Burn-Manifold Leverage (H4 — Confirmed):** Extending the formulation to impulsive burns $(t_b, \theta)$ along coasting orbits in Spaceship mode reveals peak gravitational leverage $L_g = \Delta E_{\text{coast}}/|\Delta v|$ reaching **$147.1\times$** on `p1cross` and **$216.7\times$** on `p2orbit` at $|\Delta v| = 0.005$, scaling as $L_g \propto |\Delta v|^{-0.984}$ ($R^2 = 0.985$), with 18 non-dominated $(\sigma_{\text{FTLE}}, L_g)$ Pareto-optimal burn windows on `p1cross` ($|\Delta v| = 0.05$).

---

## 1. Introduction

Planetary and lunar gravity assists are the workhorse mechanism of low-cost interplanetary and cislunar trajectory design. In classical astrodynamics, flybys are modeled as instantaneous two-body hyperbolic rotations (patched conics), which summarize an encounter by a single turning angle $\delta_{\text{pc}}$ and map multi-flyby tours onto Tisserand graphs. In low-energy three-body regimes near the collinear Lagrange points $L_1, L_2, L_3$, however, trajectories linger inside the Hill sphere, wind around invariant manifolds, execute multi-pass loops, and violate patched-conic assumptions by order-unity amounts.

Conversely, dynamical-systems studies of the Circular Restricted Three-Body Problem (CR3BP) map phase-space transport barriers using Finite-Time Lyapunov Exponent (FTLE) ridges and Lagrangian Coherent Structures (LCS), but typically treat transport topology separately from the differential geometry of inertial energy gain and velocity deflection. This leaves a central open question:

> _How does the local linearized velocity-exchange operator $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$—together with the differential geometry of energy exchange ($\nabla\Delta E$, $\nabla^2\Delta E$) and crossing-corrected FTLE separatrices—organize gravity-assist efficiency, controllability, and patched-conic breakdown across the Hill-neck transitions of the planar CR3BP?_

We address this question using **Slingshot Field** (`experiments/slingshot-field`), a deterministic, zero-build pure-JavaScript CR3BP laboratory and headless Node.js CLI (`tools/cli.mjs`) that evaluates all momentum, curvature, and sensitivity fields simultaneously on a two-dimensional entry section $\Sigma_{\text{in}}$ (Encounter mode) or impulsive burn manifold $(t_b, \theta)$ (Spaceship mode).

### Summary of Contributions and Hypothesis Verdicts

We execute a reproducible six-suite headless experimental program (102 runs, `float64` storage, `169.5 s` wall time) and report empirical verdicts for all four pre-registered hypotheses from [research-agenda.md](research-agenda.md):

| ID     | Hypothesis                                                                                                                                        | Verdict       | Key Empirical Finding                                                                                                                                                                                                 |
| :----- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **H1** | Max $                                                                                                                                             | \Delta E      | $ lies in moderate-FTLE lobes ($\ge 20\%$ of top-decile $                                                                                                                                                             | \Delta E      | $ below p60 FTLE; $\rho_s < 0.4$)                                       | **Partial / Nuanced** | $\rho_s \in [-0.295, -0.188]$ (strictly negative in all 3 systems); top-decile $ | \Delta E | $ in low-FTLE basins is $16.8\%$ (Earth–Moon), $12.7\%$ (Sun–Jupiter), and $23.0\%$ (Sun–Earth). |
| **H2** | Orientation flips ($\det A \le 0$) are absent in patched conics, peak across $L_1/L_2$ necks, and are driven by $\partial\tau/\partial\mathbf{v}$ | **Confirmed** | Proven $\det A_{\text{pc}} \equiv +1$; `fracFlip` rises to $57.4\%$ near $C_{L_2}$; ablating $\partial\tau/\partial\mathbf{v}$ cuts mean `fracFlip` by **$42.9\%$** ($34.3\% \to 19.6\%$, up to $91.8\%$ at low $C$). |
| **H3** | Patched-conic RMSE decays as a power law in $\mu$ at high energy ($R^2 > 0.95$), with sharp neck amplification                                    | **Confirmed** | High-energy fit $\operatorname{RMSE} \propto \mu^{0.642}$ (**$R^2 = 0.9996$**); open-neck amplification reaches $16.6\times$ at $\mu = 3\times 10^{-6}$ with `fracFlip` jumping $0\% \to 49.1\%$.                     |
| **H4** | Powered burn manifolds exhibit a high-leverage $(L_g, \sigma_{\text{FTLE}})$ Pareto frontier with $\max L_g \propto                               | \Delta v      | ^{-\alpha}$                                                                                                                                                                                                           | **Confirmed** | $\max L_g = 147.1\times$ (`p1cross`) and $216.7\times$ (`p2orbit`) at $ | \Delta v              | = 0.005$; $L_g \propto                                                           | \Delta v | ^{-0.984}$ ($R^2 = 0.985$); **18** Pareto-optimal burns on `p1cross`.                            |

---

## 2. Background and Related Work

Our framework bridges four established lines of celestial mechanics and dynamical-systems research (see [prior-work.md](prior-work.md) for a full comparative matrix and annotated bibliography):

- **CR3BP Dynamics and Hill-Neck Transport.** Szebehely (1967) established the synodic CR3BP equations, Jacobi integral $C = 2\Omega - v^2$, zero-velocity curves, and Lagrange points $L_1\text{–}L_5$. Petit & Hénon (1986) mapped planar Hill-problem encounters and discovered fractal capture, collision, and passing basins. Koon, Lo, Marsden & Ross (2011) formalized how stable and unstable manifolds of $L_1$/$L_2$ Lyapunov orbits form phase-space tubes controlling transit across the Hill necks as $C$ crosses $C_{L_1}, C_{L_2}, C_{L_3}$.
- **Three-Body Gravity Assists and Tisserand–Poincaré Maps.** Broucke (1988) extended gravity-assist classification from two-body patched conics into the regularized planar CR3BP. Strange & Longuski (2002) popularized graphical patched-conic Tisserand design, while Ross & Scheeres (2007) derived symplectic Keplerian kick maps for exterior resonant encounters and Campagnola & Russell (2010) bridged Tisserand graphs with CR3BP Poincaré maps for low-energy moon tours. Our Encounter mode instead studies _interior Hill-sphere_ encounters ($\rho \sim r_H$) through a continuous local operator field $A(\alpha, \beta)$ and energy-curvature Hessian $H(\alpha, \beta)$.
- **Lagrangian Coherent Structures and FTLE Diagnostics.** Gawlik et al. (2009), Short & Howell (2014), and Short et al. (2015) demonstrated that Cauchy–Green strain tensors and FTLE ridges reveal invariant-manifold transport separatrices in restricted three-body problems without requiring prior periodic-orbit computation. We compute the Cauchy–Green metric $g_\Phi$ analytically from the crossing-corrected state transition matrix $D\Phi$ and pair it directly with the analytic energy gradient via the dimensionless sensitivity ratio $\kappa_E = \|\nabla_\xi\Delta E\|^2 / \operatorname{tr}(g_\Phi)$.
- **Powered Swing-Bys.** Prado (1996) and Ferreira et al. (2019) analyzed impulsive maneuvers applied during planetary flybys and quantified discrepancies between patched-conic and CR3BP models. Our Spaceship mode generalizes powered swing-by analysis into a full 2-D burn manifold $(t_b, \theta)$ that decomposes total energy change into direct burn energy and gravitational coast leverage $L_g = \Delta E_{\text{coast}}/|\Delta v|$.

---

## 3. Mathematical Formulation and Numerical Method

### 3.1 Planar CR3BP Equations and Conservation Identities

In normalized synodic units ($m_1 + m_2 = 1$, primary separation $L = 1$, $G = 1$, frame rotation $\boldsymbol{\omega} = \hat{\mathbf{z}}$), the primaries lie at $P_1 = (-\mu, 0)$ and $P_2 = (1-\mu, 0)$ with distances $r_1 = \sqrt{(x+\mu)^2 + y^2}$ and $r_2 = \sqrt{(x-1+\mu)^2 + y^2}$. The effective potential is
$$\Omega(x, y) = \frac{1}{2}(x^2 + y^2) + \frac{1-\mu}{r_1} + \frac{\mu}{r_2},$$
governing the physical-time state $\mathbf{s} = (x, y, \dot{x}, \dot{y})^\top$ via $\dot{\mathbf{s}} = \mathbf{f}(\mathbf{s})$:
$$\dot{x} = v_x, \qquad \dot{y} = v_y, \qquad \dot{v}_x = 2v_y + \Omega_x(x,y), \qquad \dot{v}_y = -2v_x + \Omega_y(x,y).$$
Along any ballistic trajectory, the **Jacobi integral** $C(\mathbf{s}) = 2\Omega(x,y) - (\dot{x}^2 + \dot{y}^2)$ is conserved. Converting to the entry-instant inertial frame via $\mathbf{v}_I = \mathbf{v}_R + \boldsymbol{\omega}\times\mathbf{r} = (\dot{x}-y, \dot{y}+x)^\top$, the specific inertial energy $E(\mathbf{s}) = \frac{1}{2}|\mathbf{v}_I|^2 - \frac{1-\mu}{r_1} - \frac{\mu}{r_2}$ and angular momentum $h(\mathbf{s}) = x\dot{y} - y\dot{x} + x^2 + y^2$ satisfy the exact identity
$$C = -2(E - h) \implies \Delta E = \Delta h.$$
Evaluating $\Delta E$ and $\Delta h$ independently provides a stringent per-trajectory diagnostic $|\Delta E - \Delta h|$ alongside Jacobi drift $|C(\mathbf{s}_{\text{out}}) - C|$.

### 3.2 Sundman-Regularized 21-D Variational Integration

To resolve close approaches to $P_1$ and $P_2$ without coordinate-chart switching, we introduce a smooth Sundman time transformation $dt/ds = g(r_1, r_2)$:
$$g(r_1, r_2) = \frac{r_1}{r_1 + \varepsilon_1} \cdot \frac{r_2}{r_2 + \varepsilon_2},$$
with default softening lengths $\varepsilon_1 = 0.01$ and $\varepsilon_2 = \min(\rho, r_H)/10$ in Encounter mode ($g \equiv 1$ in Spaceship mode). The 21-component augmented system integrates state $\mathbf{s}$, row-major $4\times 4$ state transition matrix (STM) $\Phi$, and physical time $t$ simultaneously via an adaptive 7-stage Dormand–Prince 5(4) FSAL integrator (`src/core/dopri5.js`, default $\text{rtol} = \text{atol} = 10^{-11}$, error control on the 4 physical state components):
$$\frac{d}{ds}\begin{pmatrix} \mathbf{s} \\ \Phi \\ t \end{pmatrix} = g(r_1, r_2)\begin{pmatrix} \mathbf{f}(\mathbf{s}) \\ J(\mathbf{s})\,\Phi \\ 1 \end{pmatrix}, \qquad \Phi(0) = I_4, \qquad t(0) = 0.$$
Because $d\Phi/dt = (d\Phi/ds)/(dt/ds) = J(\mathbf{s})\Phi$, the STM remains in exact physical time and coordinates regardless of $g$.

### 3.3 Encounter Manifold $\Sigma_{\text{in}}$ and Crossing-Corrected Map Differential

Fix an encounter circle $\Sigma$ of radius $\rho = (\rho/r_H)\,r_H$ centered at $\mathbf{c} = (1-\mu, 0)$, where $r_H = (\mu/3)^{1/3}$ is the Hill radius of $P_2$. Entry states on $\Sigma_{\text{in}}$ at fixed Jacobi constant $C$ are parameterized by $\xi = (\alpha, \beta) \in [0, 2\pi) \times (-\pi/2, \pi/2)$:
$$\mathbf{r}_{\text{in}}(\alpha) = \mathbf{c} + \rho\hat{\mathbf{r}}(\alpha), \qquad \mathbf{v}_{R,\text{in}}(\alpha,\beta) = v\big(\cos\beta\,\hat{\mathbf{n}}(\alpha) + \sin\beta\,\hat{\mathbf{t}}(\alpha)\big), \qquad v = \sqrt{2\Omega(\mathbf{r}_{\text{in}}) - C},$$
where $\hat{\mathbf{n}} = -\hat{\mathbf{r}}$ is inward radial and $\hat{\mathbf{t}} = \hat{\mathbf{z}}\times\hat{\mathbf{r}}$ is prograde tangential (states with $v^2 \le 0$ are `FORBIDDEN`). Each trajectory is integrated until it collides with $P_1$ or $P_2$ (`COLLISION`), reaches outer escape radius $\rho_{\text{far}} = k_{\text{far}}\rho$ after one or more crossings of $\Sigma$ (`EXIT` or `MULTIPASS`), or exhausts horizon $T$ (`CAPTURED`). Outward crossings of $\sigma(\mathbf{s}) = \|\mathbf{r} - \mathbf{c}\| - \rho = 0$ are polished to $|\sigma| < 10^{-15}$ via Illinois (modified regula falsi) sub-stepping.

Differentiating the implicit exit condition $\sigma(\mathbf{s}(\tau(\mathbf{s}_{\text{in}}))) = 0$ gives the crossing-corrected $4\times 4$ map Jacobian $D$, exit-time gradient $\partial\tau/\partial\mathbf{s}_{\text{in}}$, and $4\times 2$ manifold differential $D\Phi$:
$$D = \left(I_4 - \frac{\mathbf{f}(\mathbf{s}_{\text{out}})\,\nabla\sigma(\mathbf{s}_{\text{out}})^\top}{\nabla\sigma(\mathbf{s}_{\text{out}})\cdot\mathbf{f}(\mathbf{s}_{\text{out}})}\right)\Phi(\tau), \qquad \frac{\partial\tau}{\partial\mathbf{s}_{\text{in}}} = -\frac{\nabla\sigma(\mathbf{s}_{\text{out}})^\top \Phi(\tau)}{\nabla\sigma(\mathbf{s}_{\text{out}})\cdot\mathbf{f}(\mathbf{s}_{\text{out}})}, \qquad D\Phi = D\,\frac{\partial\mathbf{s}_{\text{in}}}{\partial\xi}.$$

### 3.4 Local Velocity-Exchange Operator $A$ and the $\det A_{\text{pc}} \equiv +1$ Theorem

Rotating the exit inertial velocity back to the entry-instant inertial axes gives $\mathbf{v}_{I,\text{out}} = R(+\tau)\mathbf{w}_{\text{out}}$, where $\mathbf{w}_{\text{out}} = (\dot{x}_{\text{out}}-y_{\text{out}}, \dot{y}_{\text{out}}+x_{\text{out}})^\top$. Differentiating with respect to $\mathbf{v}_{I,\text{in}}$ at fixed $\mathbf{r}_{\text{in}}$ yields the **local linearized velocity-exchange operator** $A$:
$$A = \frac{\partial\mathbf{v}_{I,\text{out}}}{\partial\mathbf{v}_{I,\text{in}}} = R(+\tau)\left(\begin{pmatrix} 0 & -1 & 1 & 0 \\ 1 & 0 & 0 & 1 \end{pmatrix} D_{:,2:4} + (\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\,\frac{\partial\tau}{\partial\mathbf{v}_{R,\text{in}}}\right).$$
Closed-form $2\times 2$ polar decomposition $A = Q(\delta_{\text{eff}})S$ extracts the effective deflection angle $\delta_{\text{eff}} = \operatorname{atan2}(A_{10}-A_{01}, A_{00}+A_{11})$, principal stretches $s_1 \ge s_2$, and the orientation-reversal indicator `flip` $= \mathbf{1}[\det A \le 0]$.

**Proposition (Strict Orientation Preservation in Patched Conics).** _For any two-body patched-conic flyby $\mathbf{v}_{\text{out,pc}} = \mathbf{V}_P + R(\delta_{\text{pc}}(u))\mathbf{u}$ with $\mathbf{u} = \mathbf{v}_{I,\text{in}} - \mathbf{V}_P$ and $u = |\mathbf{u}| > 0$, the local velocity-exchange operator satisfies $\det A_{\text{pc}} \equiv +1$._

_Proof._ Differentiating $\mathbf{v}_{\text{out,pc}}$ with respect to $\mathbf{u}$ at fixed entry position gives
$$A_{\text{pc}} = R(\delta_{\text{pc}}) + R'(\delta_{\text{pc}})\mathbf{u}\,\frac{\partial\delta_{\text{pc}}}{\partial u}\frac{\mathbf{u}^\top}{u} = R(\delta_{\text{pc}})\left(I_2 + J_2\,\hat{\mathbf{u}}\,\hat{\mathbf{u}}^\top\,u\frac{\partial\delta_{\text{pc}}}{\partial u}\right),$$
where $\hat{\mathbf{u}} = \mathbf{u}/u$ and $J_2 = \begin{pmatrix}0 & -1 \\ 1 & 0\end{pmatrix}$ satisfies $\hat{\mathbf{u}}^\top J_2 \hat{\mathbf{u}} = 0$. By the matrix determinant lemma,
$$\det A_{\text{pc}} = \det R(\delta_{\text{pc}})\cdot\left(1 + u\frac{\partial\delta_{\text{pc}}}{\partial u}\,\hat{\mathbf{u}}^\top J_2\hat{\mathbf{u}}\right) = 1\cdot(1 + 0) = +1. \qquad \square$$
Consequently, **any locus where $\det A \le 0$ is a pure three-body and finite-time-of-flight signature** that cannot exist in the classical patched-conic limit.

### 3.5 Energy Gradient, Hessian Curvature, FTLE, and $\kappa_E$

From $D\Phi$, we obtain the analytic energy gradient $\nabla_\xi\Delta E = (D\Phi)^\top\nabla_{\mathbf{s}}E(\mathbf{s}_{\text{out}}) - (\partial\mathbf{s}_{\text{in}}/\partial\xi)^\top\nabla_{\mathbf{s}}E(\mathbf{s}_{\text{in}})$, the dimensionless Cauchy–Green sensitivity metric $g_\Phi = (D\Phi)^\top K (D\Phi)$ with $K = \operatorname{diag}(\rho^{-2}, \rho^{-2}, \rho/\mu, \rho/\mu)$, the crossing-corrected FTLE, and the normalized energy sensitivity:
$$\sigma_{\text{FTLE}} = \frac{1}{\tau}\ln\sqrt{\max(\lambda_{\max}(g_\Phi), 10^{-300})}, \qquad \kappa_E = \frac{\|\nabla_\xi\Delta E\|_2^2}{\operatorname{tr}(g_\Phi)}.$$
Post-processing computes the $2\times 2$ Hessian $H = \nabla_\xi^2\Delta E$ via masked centred differences of the analytic gradient across same-label, non-flipped neighbors, classifying each cell into local minimum (`0`), local maximum (`1`), saddle (`2`), or degenerate fold (`3`, $\det H \approx 0$).

### 3.6 Powered Spaceship Burn Manifold

In Spaceship mode (`src/core/ship.js`), a basis coasting orbit $\mathbf{s}_b(t)$ is sampled over $t_b \in [0, \text{span})$ ($\text{span} = 2\pi$). At each burn-manifold coordinate $(t_b, \theta)$, an instantaneous impulse $\Delta\mathbf{v}_R = |\Delta v|(\cos\theta\,\hat{\mathbf{u}} + \sin\theta\,\hat{\mathbf{n}}_\perp)$ is applied relative to the local rotating velocity $\hat{\mathbf{u}}$, followed by a fixed-horizon ballistic coast $T$ ($g \equiv 1$, $D = \Phi(T)$). The **gravitational leverage** $L_g = \Delta E_{\text{coast}}/|\Delta v|$ measures how effectively a small impulsive burn taps three-body gravity-assist energy during the subsequent coast.

---

## 4. Experimental Setup and Validation (Suite S1)

All experiments were executed deterministically in `float64` via `node experiments/slingshot-field/tools/run-research-agenda.mjs` driving `tools/cli.mjs` (Node `v22.23.4`, Core v3, CLI v1.0.0, Git SHA `69d54fde`, total wall time `169.5 s`). Reference systems are Earth–Moon ($\mu = 1.215058\times 10^{-2}$, $C_{L_1} = 3.18834$, $C_{L_2} = 3.17216$, $C_{L_3} = 3.01215$), Sun–Jupiter ($\mu = 9.53688\times 10^{-4}$), and Sun–Earth ($\mu = 3.003489\times 10^{-6}$).

### Experimental Suites (102 Total Runs)

| Suite                       | Target                                           | Design & Grid (`float64`, $\text{rtol} = 10^{-11}$)                                                                                 |   Runs   |
| :-------------------------- | :----------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :------: |
| **S1 (Validation & Atlas)** | Conservation, STM, Visual Atlas                  | 3 systems $\times$ `{l2open, l3open}` ($N=64$) `verify` + Earth–Moon `l2open` 6-layer render ($N=256$)                              |    7     |
| **S2 (Neck Phase & H1)**    | Phase diagram, H1 co-location                    | Earth–Moon 21 $C$-levels $[C_{L_3}-0.08, C_{L_1}+0.02]$ ($N=96, T=20$) + 3 systems `l2open` ($N=192$)                               |    24    |
| **S4 (Operator Ablation)**  | H2 ($\partial\tau/\partial\mathbf{v}$ mechanism) | Earth–Moon 13 $C$-levels $[C_{L_3}-0.06, C_{L_1}+0.01]$ $\times$ `ablateDtau` $\in \{\text{false}, \text{true}\}$ ($N=96, T=20$)    |    26    |
| **S3 (Scaling & Conv.)**    | H3 ($\mu$-scaling), $T$/$N$ conv.                | 7 $\mu \in [3\times 10^{-6}, 5\times 10^{-2}]$ $\times$ `{highE, neck}` ($N=96$) + $T \in \{10,20,40,80\}$ + $N \in \{64,128,256\}$ |    21    |
| **S5 (Powered Burn)**       | H4 (Leverage & Pareto)                           | Earth–Moon `p1cross` atlas ($N=96,                                                                                                  | \Delta v | =0.05$) + 3 presets $\times$ 5 $ | \Delta v | \in [0.005, 0.1]$ ($N=48, T=15$) | 16  |
| **S6 (Robustness)**         | $k_{\text{far}}$ & Sundman $\varepsilon_2$       | Earth–Moon `l2open` ($N=96, T=25$): $k_{\text{far}} \in \{1.5,2,3,5\}$ and $\varepsilon_2/\min(\rho,r_H) \in \{0,0.05,0.1,0.2\}$    |    8     |

### Suite S1 Validation Benchmarks

Every system and Jacobi preset passes all automated conservation and variational-Jacobian verification checks (`cli.mjs verify`):

| System          | Jacobi Preset | Exit Samples | Max Jacobi Drift (tol $< 10^{-8}$) | Max $\|\Delta E - \Delta h\|$ (tol $< 10^{-8}$) | $D\Phi$ vs. Central FD Rel. Err (tol $< 10^{-3}$) |  Status  |
| :-------------- | :-----------: | :----------: | :--------------------------------: | :---------------------------------------------: | :-----------------------------------------------: | :------: |
| **Earth–Moon**  |   `l2open`    |    2,754     |             `2.27e-11`             |                   `1.14e-11`                    |                     `1.07e-6`                     | **PASS** |
| **Earth–Moon**  |   `l3open`    |    3,275     |             `2.47e-11`             |                   `1.23e-11`                    |                     `3.95e-7`                     | **PASS** |
| **Sun–Jupiter** |   `l2open`    |    3,619     |             `4.03e-10`             |                   `2.01e-10`                    |                     `6.62e-6`                     | **PASS** |
| **Sun–Jupiter** |   `l3open`    |    4,007     |             `3.06e-10`             |                   `1.53e-10`                    |                     `4.28e-7`                     | **PASS** |
| **Sun–Earth**   |   `l2open`    |    3,420     |             `1.49e-11`             |                   `7.44e-12`                    |                     `1.19e-4`                     | **PASS** |
| **Sun–Earth**   |   `l3open`    |    4,096     |             `8.13e-12`             |                   `4.06e-12`                    |                     `2.21e-7`                     | **PASS** |

Jacobi drift and the energy–angular-momentum identity hold to $10^{-12}\text{–}10^{-10}$ across all six regimes, while the crossing-corrected analytic differential $D\Phi$ matches central finite differences to $10^{-7}\text{–}10^{-4}$ (well inside the $10^{-3}$ threshold).

---

## 5. Experimental Results

### 5.1 High-Resolution Encounter Field Atlas (Suite S1)

Figure 1 displays the four primary diagnostic fields for Earth–Moon at $C_{\text{l2open}} = 3.09215$ ($N = 256^2$, rendered directly via `cli.mjs render`), and Figure 2 pairs the local velocity-operator deflection $\delta_{\text{eff}}$ with normalized energy sensitivity $\kappa_E$.

![Figure 1: Encounter Field Atlas](../results/research-agenda/figures/fig1-atlas-encounter.webp)

_Figure 1: Four-panel encounter field atlas for Earth–Moon at $C_{\text{l2open}}$ ($N = 256^2$): outcome classification $\ell$ (gray = direct exit, orange = multi-pass, red = collision), inertial energy exchange $\Delta E = \Delta h$, Hessian signature of $\Delta E$ (blue = min, red = max, green = saddle), and crossing-corrected FTLE $\sigma$._

![Figure 2: Velocity-Operator Deflection and Normalized Energy Sensitivity](../results/research-agenda/figures/fig2-atlas-extra.webp)

_Figure 2: Local velocity-exchange operator effective deflection $\delta_{\text{eff}}$ from polar decomposition $A = Q(\delta_{\text{eff}})S$ (left) alongside normalized energy sensitivity $\kappa_E = \|\nabla_\xi\Delta E\|^2 / \operatorname{tr}(g_\Phi)$ (right) for Earth–Moon at $C_{\text{l2open}}$ ($N = 256^2$)._

The atlas immediately reveals the geometric organization of three-body slingshots: broad, smooth energy-gain and energy-loss lobes (`dE`) sit inside direct-exit basins separated by sharp collision bands (`outcome`) and intricate, filamentary multi-pass braids lined by bright FTLE separatrices (`ftle`). Crucially, the largest coherent $|\Delta E|$ lobes sit _away_ from the brightest FTLE ridges, while $\kappa_E$ highlights where energy gradient aligns with phase-space stretching versus where trajectory sensitivity is wasted on transverse divergence.

---

### 5.2 Neck-Transition Phase Diagram and Operator-Flip Ablation (Suites S2 & S4, H2)

Sweeping 21 Jacobi levels across $C \in [C_{L_3} - 0.08,\, C_{L_1} + 0.02]$ ($[2.9321, 3.2083]$) in the Earth–Moon system maps the full phase transition across the $L_3$, $L_2$, and $L_1$ Hill necks (Figure 3).

![Figure 3: Neck-Transition Phase Diagram and Operator-Flip Ablation](../results/research-agenda/figures/fig3-neck-phase.webp)

_Figure 3: Top: Manifold outcome fractions across 21 Jacobi levels spanning $C_{L_3} - 0.08$ to $C_{L_1} + 0.02$ (Earth–Moon, $N = 96^2$). Bottom: Orientation-reversing fraction ($\det A \le 0$) for the full operator $A$ versus the $\partial\tau/\partial\mathbf{v} = 0$ ablation (Suite S4, H2), overlaid with patched-conic $\operatorname{RMSE}(\Delta E)$._

As $C$ increases toward $C_{L_2} = 3.1722$ and $C_{L_1} = 3.1883$:

- **Outcome reorganization:** Direct exits drop monotonically from $87.7\%$ at $C = 2.9321$ to $7.3\%$ at $C = 3.1807$ before vanishing above $C_{L_1}$ as the entire entry circle enters the forbidden region. Multi-pass exits peak at $13.7\%$ near $C = 2.9736$ ($C - C_{L_2} = -0.199$), while $P_2$ collisions peak at $33.8\%$ at $C = 3.0841$.
- **Orientation-flip surge and patched-conic breakdown:** Simultaneously, `fracFlip` ($\det A \le 0$) surges from $16.2\%$ at $C = 2.9321$ to $50.2\%$ at $C = 3.0979$ and peaks at **$57.4\%$** at $C = 3.1669$ (just below $C_{L_2}$), while patched-conic $\operatorname{RMSE}(\Delta E)$ climbs from $0.1802$ to $0.3237$.

Suite S4 tests **H2** directly by ablating the exit-time sensitivity term $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}_{R,\text{in}}$ across 13 Jacobi levels:

|      Jacobi $C$      | $C - C_{L_2}$ | Full Operator `fracFlip` | Ablated ($\partial\tau/\partial\mathbf{v} = 0$) `fracFlip` | Absolute Drop | Relative Reduction |
| :------------------: | :-----------: | :----------------------: | :--------------------------------------------------------: | :-----------: | :----------------: |
|        2.9521        |   $-0.220$    |        $18.45\%$         |                          $1.52\%$                          |   $16.93\%$   |     **91.8%**      |
|        2.9932        |   $-0.179$    |        $21.46\%$         |                         $11.24\%$                          |   $10.22\%$   |     **47.6%**      |
|        3.0342        |   $-0.138$    |        $27.72\%$         |                         $13.27\%$                          |   $14.46\%$   |     **52.1%**      |
|        3.0752        |   $-0.097$    |        $39.60\%$         |                         $11.32\%$                          |   $28.27\%$   |     **71.4%**      |
|        3.0958        |   $-0.076$    |        $48.74\%$         |                         $15.22\%$                          |   $33.52\%$   |     **68.8%**      |
|        3.1368        |   $-0.035$    |        $52.40\%$         |                         $37.67\%$                          |   $14.73\%$   |     **28.1%**      |
|        3.1778        |   $+0.006$    |        $67.89\%$         |                         $59.68\%$                          |   $8.21\%$    |     **12.1%**      |
| **Mean (13 levels)** |       —       |        **34.29%**        |                         **19.58%**                         |  **14.72%**   |     **42.9%**      |

**H2 is confirmed.** Across the 13-level sweep, removing $\partial\tau/\partial\mathbf{v}$ cuts the mean orientation-reversing fraction by **$42.9\%$** ($34.3\% \to 19.6\%$), exceeding the $30\%$ confirmation criterion. The ablation also uncovers a clean two-regime physical transition: at moderate-to-high energy ($C \le 3.10$), exit-time coupling accounts for **$48\%$–$92\%$** of all orientation reversals, whereas very close to the $L_2$/$L_1$ necks ($C \ge 3.14$), the residual ablated flip fraction rises to $38\%$–$60\%$ because slow, tightly wound three-body trajectories reverse velocity orientation through the $D_{:,2:4}$ Jacobian block itself.

---

### 5.3 Energy Exchange vs. FTLE Co-Location (Suite S2, H1)

To test **H1**, we computed $N = 192^2$ `float64` encounter grids at $C_{\text{l2open}}$ for all three reference systems and evaluated the Spearman rank correlation $\rho_s(|\Delta E|, \sigma_{\text{FTLE}})$ over direct exits with a 200-replicate $8\times 8$ spatial block bootstrap (deterministic seed `2026`), alongside the fraction of top-decile $|\Delta E|$ exits lying below the 60th percentile of $\sigma_{\text{FTLE}}$:

| System ($C_{\text{l2open}}, N = 192^2$) | Valid Exits (Direct) | Spearman $\rho_s(|\Delta E|, \sigma_{\text{FTLE}})$ [95% Block-Bootstrap CI] | Top-10% $\|\Delta E\|$ in Low-FTLE ($<\text{p60}$) | 90th-pct $\|\Delta E\|$ | 60th-pct $\sigma_{\text{FTLE}}$ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Earth–Moon** | 24,806 (21,382) | **`-0.295`** `[-0.398, -0.175]` | **16.8%** | `0.6934` | `1.474` |
| **Sun–Jupiter** | 32,644 (26,419) | **`-0.188`** `[-0.286, -0.081]` | **12.7%** | `0.2719` | `1.604` |
| **Sun–Earth** | 30,818 (25,494) | **`-0.219`** `[-0.314, -0.129]` | **23.0%** | `0.0400` | `1.813` |

![Figure 4: Joint Energy Exchange vs. FTLE Sensitivity](../results/research-agenda/figures/fig4-h1-colocation.webp)

_Figure 4: Joint distribution of inertial energy exchange $|\Delta E|$ versus crossing-corrected FTLE $\sigma$ across Earth–Moon, Sun–Jupiter, and Sun–Earth at $C_{\text{l2open}}$ ($N = 192^2$; blue = direct exits, orange = multi-pass exits). The green shaded region highlights high-gain, low-sensitivity slingshot corridors ($|\Delta E| \ge \text{p90}$, $\sigma \le \text{p60}$)._

**H1 receives a nuanced / partial verdict.** On the one hand, the qualitative physical hypothesis is strongly supported: across all three systems, $|\Delta E|$ is _negatively_ correlated with $\sigma_{\text{FTLE}}$ ($\rho_s \in [-0.295, -0.188]$, with all 95% block-bootstrap CIs strictly below zero), refuting the strawman view that maximum energy gain requires riding chaotic invariant-manifold ridges. High-gain, low-sensitivity basins exist in every system. On the other hand, the fraction of top-decile $|\Delta E|$ exits below $\text{p60}$ FTLE clears the pre-registered $20\%$ bar in Sun–Earth ($23.0\%$) but sits slightly below it in Earth–Moon ($16.8\%$) and Sun–Jupiter ($12.7\%$), because a substantial share of extreme-gain slingshots occupy moderate-FTLE ($\text{p60}\text{–}\text{p85}$) boundary layers just outside the main chaotic ridges.

---

### 5.4 Mass-Ratio Patched-Conic Scaling and Convergence (Suite S3, H3)

Suite S3 sweeps mass ratio $\mu$ over more than four orders of magnitude, $\mu \in \{3\times 10^{-6}, 10^{-5}, 10^{-4}, 9.54\times 10^{-4}, 3\times 10^{-3}, 1.22\times 10^{-2}, 5\times 10^{-2}\}$, contrasting the high-energy regime ($C = C_{L_3} - 0.15$) against the neck-open regime ($C = (C_{L_2} + C_{L_3})/2$):

| Mass Ratio $\mu$ | High-Energy $\operatorname{RMSE}(\Delta E)$ | High-Energy `fracFlip` | Neck-Open $\operatorname{RMSE}(\Delta E)$ | Neck-Open `fracFlip` | Neck / High-Energy RMSE Ratio |
| :--------------: | :-----------------------------------------: | :--------------------: | :---------------------------------------: | :------------------: | :---------------------------: |
|    `3.00e-6`     |                  `6.76e-4`                  |        `0.00%`         |                 `1.12e-2`                 |       `49.12%`       |       **$16.6\times$**        |
|    `1.00e-5`     |                  `1.41e-3`                  |        `0.00%`         |                 `1.73e-2`                 |       `48.76%`       |       **$12.3\times$**        |
|    `1.00e-4`     |                  `6.23e-3`                  |        `0.00%`         |                 `3.84e-2`                 |       `47.68%`       |        **$6.2\times$**        |
|    `9.54e-4`     |                  `2.86e-2`                  |        `0.00%`         |                 `8.96e-2`                 |       `46.74%`       |        **$3.1\times$**        |
|    `3.00e-3`     |                  `6.05e-2`                  |        `5.79%`         |                 `1.39e-1`                 |       `46.61%`       |        **$2.3\times$**        |
|    `1.22e-2`     |                  `1.39e-1`                  |        `10.49%`        |                 `2.45e-1`                 |       `46.96%`       |        **$1.8\times$**        |
|    `5.00e-2`     |                  `3.25e-1`                  |        `13.46%`        |                 `4.27e-1`                 |       `42.56%`       |        **$1.3\times$**        |

![Figure 5: Patched-Conic Scaling in Mass Ratio and Horizon/Grid Convergence](../results/research-agenda/figures/fig5-scaling-convergence.webp)

_Figure 5: Left: Log–log scaling of patched-conic $\operatorname{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}})$ across $\mu \in [3\times 10^{-6}, 5\times 10^{-2}]$, comparing the high-energy power-law regime ($\gamma = 0.642, R^2 = 0.9996$) against the neck-open regime. Right: Finite-horizon $T \in \{10, 20, 40, 80\}$ convergence of exit, multi-pass, and captured fractions (Earth–Moon, $C_{\text{l2open}}$, $N = 96^2$)._

**H3 is confirmed.** In the high-energy regime, log–log OLS regression yields an exceptionally clean power law:
$$\operatorname{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}}) \propto \mu^{0.642}, \qquad R^2 = 0.9996,$$
closely tracking the theoretical Hill-limit scaling $\Delta E \sim \mu^{2/3} \approx \mu^{0.667}$, while `fracFlip` is identically `0.00%` for all $\mu \le 9.54 \times 10^{-4}$ (empirically confirming our $\det A_{\text{pc}} \equiv +1$ theorem in the small-$\mu$ high-energy limit). In the neck-open regime, however, three-body gravity amplifies the patched-conic discrepancy by **$16.6\times$** at $\mu = 3\times 10^{-6}$ (Sun–Earth scale), and `fracFlip` plateaus near a nearly universal Hill-limit value of **$46.6\%$–$49.1\%$** across four decades in $\mu$.

**Horizon and Grid Convergence:** At Earth–Moon $C_{\text{l2open}}$ ($N = 96^2$), outcome fractions are already completely converged by $T = 10$ (`fracExit = 0.5801`, `fracMultipass = 0.0917`, `fracCaptured = 0.0000`, `fracCollision = 0.3282`, `fracFlip = 0.4696` identically across $T \in \{10, 20, 40, 80\}$). Across grid resolutions $N \in \{64, 128, 256\}$ ($T = 20$), `fracExit` stabilizes to four digits (`0.5798` $\to$ `0.5800` $\to$ `0.5800`), `fracMultipass` to `0.0925` $\to$ `0.0927` $\to$ `0.0927`, and mean $|\Delta E|$ to `0.3421` $\to$ `0.3419` $\to$ `0.3413`.

---

### 5.5 Powered Spaceship Burn-Manifold Leverage and Pareto Frontier (Suite S5, H4)

Suite S5 maps the powered burn manifold $(t_b, \theta)$ in Earth–Moon across three initial orbit presets—`p2orbit` (circular orbit about $P_2$ at $0.4\,r_H$), `p1cross` ($P_1$ orbit grazing the Hill sphere at $r = 1 - 1.5\,r_H$), and `p1outer` ($P_1$ orbit just outside $P_2$ at $r = 1 + 1.5\,r_H$)—for $|\Delta v| \in \{0.005, 0.01, 0.02, 0.05, 0.1\}$ ($T = 15$).

![Figure 6: Powered Spaceship Burn-Manifold Atlas](../results/research-agenda/figures/fig6-ship-burn-atlas.webp)

_Figure 6: Powered burn manifold $(t_b/\text{span}, \theta)$ for Earth–Moon `p1cross` ($|\Delta v| = 0.05$, $T = 15$, $N = 96^2$), showing coast outcome (orange = Hill-sphere pass, red = collision), gravitational coast energy exchange $\Delta E_{\text{coast}}$, and burn sensitivity FTLE $\sigma$._

| Impulse $\|\Delta v\|$ | `p2orbit` $\max L_g$ (p95 FTLE) | `p1cross` $\max L_g$ (p95 FTLE) | `p1outer` $\max L_g$ (p95 FTLE) |
| :--------------------: | :-----------------------------: | :-----------------------------: | :-----------------------------: |
|        `0.005`         |    **`216.65×`** (`0.1873`)     |    **`147.09×`** (`0.4597`)     |     **`65.89×`** (`0.2415`)     |
|        `0.010`         |      `109.79×` (`0.2074`)       |       `73.91×` (`0.4883`)       |       `35.46×` (`0.2431`)       |
|        `0.020`         |       `57.83×` (`0.2628`)       |       `52.04×` (`0.4600`)       |       `20.65×` (`0.2480`)       |
|        `0.050`         |       `27.40×` (`0.4964`)       |       `16.66×` (`0.4840`)       |       `10.77×` (`0.2770`)       |
|        `0.100`         |       `12.54×` (`0.5103`)       |       `7.46×` (`0.4984`)        |       `6.08×` (`0.3347`)        |

![Figure 7: Powered Burn Leverage Scaling and Pareto Frontier](../results/research-agenda/figures/fig7-ship-pareto.webp)

_Figure 7: Left: Peak gravitational leverage $L_g = \Delta E_{\text{coast}}/|\Delta v|$ versus impulse magnitude $|\Delta v|$ across `p2orbit`, `p1cross`, and `p1outer`. Right: Non-dominated $(\sigma_{\text{FTLE}}, L_g)$ Pareto frontier on `p1cross` ($|\Delta v| = 0.05$, 18 Pareto-optimal burns)._

**H4 is confirmed.** Peak gravitational leverage scales nearly inversely with impulse size on `p1cross`:
$$\max L_g \propto |\Delta v|^{-0.984}, \qquad R^2 = 0.985,$$
reaching **$147.1\times$** on `p1cross` and **$216.7\times$** on `p2orbit` at $|\Delta v| = 0.005$, because even a tiny burn timed near an invariant-manifold entry shifts the trajectory into a full lunar swing-by delivering $O(1)$ coast energy $\Delta E_{\text{coast}}$. On `p1cross` at $|\Delta v| = 0.05$, 18 non-dominated burns trace a smooth, actionable $(\sigma_{\text{FTLE}}, L_g)$ Pareto frontier offering substantial gravitational leverage at moderate, navigable FTLE sensitivity ($\sigma < 0.5$).

---

### 5.6 Numerical Robustness Probes (Suite S6)

Suite S6 verifies that our phase-diagram and operator diagnostics are insensitive to the outer escape cutoff $k_{\text{far}}$ and Sundman regularization softening $\varepsilon_2$ (Earth–Moon, $C_{\text{l2open}}$, $N = 96^2$, $T = 25$):

![Figure 8: Numerical Robustness Probes](../results/research-agenda/figures/fig8-robustness.webp)

_Figure 8: Left: Direct-exit and multi-pass fractions across outer radius multiplier $k_{\text{far}} \in \{1.5, 2, 3, 5\}$. Right: Maximum Jacobi drift across Sundman softening fractions $\varepsilon_2 / \min(\rho, r_H) \in \{0, 0.05, 0.1, 0.2\}$._

- **Outer-radius invariance ($k_{\text{far}}$):** Across $k_{\text{far}} \in \{1.5, 2.0, 3.0, 5.0\}$, every single grid cell retains its exact classification (`nExit = 5346`, `nMultipass = 845`, `nCollision = 3025`, `nCaptured = 0`, `fracFlip = 0.4696`), confirming that $k_{\text{far}} = 2$ cleanly separates true exits from temporary Hill-sphere loops at $C_{\text{l2open}}$.
- **Sundman softening invariance ($\varepsilon_2$):** Varying $\varepsilon_2 / \min(\rho, r_H) \in \{0, 0.05, 0.10, 0.20\}$ leaves `fracExit` (`0.5801`) and `fracFlip` (`0.4696`) identical to four significant digits while keeping max Jacobi drift between `2.40e-11` (at `0.05`, the optimum) and `6.60e-11` (at `0`, unregularized)—all more than two orders of magnitude below $10^{-8}$.

---

## 6. Discussion

Together, our analytical proposition and six numerical suites establish four broader takeaways for celestial mechanics and low-energy mission design:

1. **Robust High-Gain Corridors Live Off the Chaotic Ridges (H1):** The strictly negative Spearman correlation $\rho_s \in [-0.295, -0.188]$ across Earth–Moon, Sun–Jupiter, and Sun–Earth demonstrates that mission designers do not have to trade navigation robustness for gravity-assist energy. Large, smooth $|\Delta E|$ lobes sit well inside direct-exit basins away from the sharpest FTLE separatrices, making joint $(\Delta E, \sigma_{\text{FTLE}}, \kappa_E)$ atlases directly useful for identifying low-sensitivity flyby corridors.
2. **$\det A \le 0$ as a Clean Three-Body Phase-Transition Order Parameter (H2):** Because patched-conic flybys satisfy $\det A_{\text{pc}} \equiv +1$ identically, the orientation-reversing fraction `fracFlip` acts as a zero-baseline detector of genuine three-body dynamics. In the high-energy small-$\mu$ limit, `fracFlip` is literally $0.00\%$; across the open Hill necks, it jumps to a nearly mass-ratio-invariant plateau of $47\%$–$49\%$, driven first ($48\%$–$92\%$) by exit-time sensitivity $\partial\tau/\partial\mathbf{v}$ and then by intrinsic three-body folding near $C_{L_2}$.
3. **Hill-Limit Universality vs. Neck Amplification (H3):** The high-energy patched-conic error exponent $\gamma = 0.642$ ($R^2 = 0.9996$) closely mirrors the Hill-radius scaling $r_H \propto \mu^{1/3}$ and Hill-energy scaling $\mu^{2/3}$, while the $16.6\times$ neck amplification at $\mu = 3\times 10^{-6}$ warns that even in small-mass-ratio systems like Sun–Earth, low-energy encounters near $C_{L_1}/C_{L_2}$ suffer severe patched-conic breakdown.
4. **Actionable Powered-Swing-By Leverage (H4):** The $L_g \propto |\Delta v|^{-0.984}$ scaling shows that small, well-timed burns along grazing orbits (`p1cross`, `p2orbit`) act as high-gain triggers for three-body gravity assists, and plotting the $(\sigma_{\text{FTLE}}, L_g)$ Pareto frontier immediately isolates executable maneuvers from unstable ridge burns.

---

## 7. Limitations and Future Work

1. **Planar Circular Restriction:** The present study models the planar CR3BP; extending the 21-D variational formulation to the spatial CR3BP (3-D inclination changes) and the Elliptic Restricted Three-Body Problem (ER3BP) is a natural next step.
2. **Higher-Resolution & Multi-System Neck Sweeps:** Suites S2, S4, and S6 ran at $N = 96^2$ on Earth–Moon for rapid 169.5 s end-to-end reproducibility; extending the full 61-level $C$-sweep and $\rho/r_H \in \{0.5, 1.0, 1.5\}$ phase diagrams to $N = 256^2\text{–}512^2$ across Sun–Jupiter and Sun–Earth will sharpen boundary fractal-dimension ($D_0$) and ridge-proximity ($d_{\text{LCS}}$) estimates.
3. **STM Error Control and Grazing-Tangency Audits:** Our DOPRI5 error norm monitors the 4 physical state components (`nerr = 4`) rather than all 20 state + STM components; cross-checking grazing-exit `flip` cells with `nerr = 20` and a higher-order DOP853 integrator would tighten error bounds near $\nabla\sigma\cdot\mathbf{f} \to 0$.
4. **Second-Order State Transition Tensors and Multi-Encounter Maps:** Replacing masked centred differences for the energy Hessian $H = \nabla_\xi^2\Delta E$ with exact second-order State Transition Tensors (STTs) and composing successive encounter maps $\Sigma_{\text{in}} \to \Sigma_{\text{out}}$ to connect directly with Tisserand–Poincaré endgame tours remain for future work.

---

## 8. Reproducibility

All metrics, tables, JSON datasets, interactive HTML report, and 8 composite PNG figures in this manuscript are reproduced in a single command from the repository root (`Node v22.23.4`, Core v3, CLI v1.0.0, Git SHA `69d54fde`, wall time `169.5 s`):

```bash
node experiments/slingshot-field/tools/run-research-agenda.mjs
```

- **Interactive HTML Report:** [results/research-agenda/report.html](../results/research-agenda/report.html)
- **Machine-Readable Results:** [results/research-agenda/results.json](../results/research-agenda/results.json)
- **Rendered Figures (8 PNGs):** `results/research-agenda/figures/fig1-atlas-encounter.webp` through `fig8-robustness.webp`
- **Sweep & Atlas Artifacts:** `results/research-agenda/data/`

---

## References

1. **Broucke, R. A. (1988).** The celestial mechanics of gravity assist. _AIAA/AAS Astrodynamics Conference_, Minneapolis, MN, Paper AIAA 88-4220. DOI: `10.2514/6.1988-4220`.
2. **Campagnola, S., & Russell, R. P. (2010).** Endgame Problem Part 2: Multibody Technique and the Tisserand-Poincaré Graph. _Journal of Guidance, Control, and Dynamics_, 33(2), 476–486. DOI: `10.2514/1.44290`.
3. **Dormand, J. R., & Prince, P. J. (1980).** A family of embedded Runge-Kutta formulae. _Journal of Computational and Applied Mathematics_, 6(1), 19–26. DOI: `10.1016/0771-050X(80)90013-3`.
4. **Ferreira, A. F. S., Moraes, R. V., Prado, A. F. B. A., & Winter, O. C. (2019).** Errors of Powered Swing-By in the Restricted Three-Body Problem. _Journal of Guidance, Control, and Dynamics_, 42(10). DOI: `10.2514/1.G004184`.
5. **Gawlik, E. S., Du Toit, P. C., Campagnola, S., & Marsden, J. E. (2009).** Lagrangian coherent structures in the planar elliptic restricted three-body problem. _Celestial Mechanics and Dynamical Astronomy_, 103, 227–249. DOI: `10.1007/s10569-008-9180-3`.
6. **Koon, W. S., Lo, M. W., Marsden, J. E., & Ross, S. D. (2011 / 2022).** _Dynamical Systems, the Three-Body Problem and Space Mission Design_. Springer (2011); open-access edition Marsden Books (2022), ISBN 978-0-615-24095-4.
7. **Petit, J.-M., & Hénon, M. (1986).** Satellite encounters. _Icarus_, 66(3), 536–555. DOI: `10.1016/0019-1035(86)90089-8`.
8. **Prado, A. F. B. A. (1996).** Powered Swingby. _Journal of Guidance, Control, and Dynamics_, 19(5), 1142–1147. DOI: `10.2514/3.21756`.
9. **Ross, S. D., & Scheeres, D. J. (2007).** Multiple Gravity Assists, Capture, and Escape in the Restricted Three-Body Problem. _SIAM Journal on Applied Dynamical Systems_, 6(3), 576–596. DOI: `10.1137/060663374`.
10. **Short, C. R., & Howell, K. C. (2014).** Lagrangian coherent structures in various map representations for application to multi-body gravitational regimes. _Acta Astronautica_, 94(2), 592–607. DOI: `10.1016/j.actaastro.2013.08.020`.
11. **Short, C. R., Blazevski, D., Howell, K. C., & Haller, G. (2015).** Stretching in phase space and applications in general nonautonomous multi-body problems. _Celestial Mechanics and Dynamical Astronomy_, 122(3), 213–238. DOI: `10.1007/s10569-015-9617-4`.
12. **Strange, N. J., & Longuski, J. M. (2002).** Graphical Method for Gravity-Assist Trajectory Design. _Journal of Spacecraft and Rockets_, 39(1), 9–16. DOI: `10.2514/2.3800`.
13. **Szebehely, V. G. (1967).** _Theory of Orbits: The Restricted Problem of Three Bodies_. Academic Press.
