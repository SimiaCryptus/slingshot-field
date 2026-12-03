# Algorithm and Mathematical Formulation: Slingshot Field

This document provides a code-grounded mathematical and algorithmic specification of the **Slingshot Field** laboratory (`experiments/slingshot-field`), covering both its **Encounter Manifold** mode (CR3BP gravity-assist scattering over a section circle $\Sigma$) and its **Spaceship Burn Manifold** mode (impulsive maneuvers along a coasting trajectory). Every equation, sign convention, and numerical detail is traced directly to the source files under `src/`.

---

## 1. Overview & Problem Statement

The laboratory studies **momentum and energy exchange** for a massless test particle in the planar **Circular Restricted Three-Body Problem (CR3BP)**, viewed in the synodic (co-rotating) frame where the two primaries $P_1$ (mass $1-\mu$) and $P_2$ (mass $\mu$) remain fixed on the $x$-axis.

Instead of analyzing isolated flybys, the lab maps all possible encounters at a fixed Jacobi constant $C$ (or all possible impulsive burns of magnitude $|\Delta v|$ along a basis trajectory) onto a two-dimensional manifold and computes at every grid sample:

1. **Outcome classification** (exit, multi-pass exit, collision, capture, or forbidden).
1. **Momentum and energy exchange** ($\Delta \mathbf{v}_I$, $\Delta \mathbf{v}_R$, $\Delta E$, $\Delta h$, $\Delta E_1$).
1. **Local linearized velocity-exchange operator** $A = \partial \mathbf{v}_{I,\text{out}} / \partial \mathbf{v}_{I,\text{in}}$ and its polar decomposition $A = Q(\delta_{\text{eff}}) S$ (effective deflection angle $\delta_{\text{eff}}$, principal stretches $s_1, s_2$, and orientation-flip flag).
1. **Differential and sensitivity geometry**: analytic energy gradient $\nabla_\xi \Delta E$, finite-difference Hessian $H = \nabla_\xi^2 \Delta E$ (determinant and signature), Cauchy–Green sensitivity metric $g_\Phi$, finite-time Lyapunov exponent (FTLE $\sigma$), and normalized energy sensitivity $\kappa_E$.
1. **Closest-approach diagnostics** to $P_1, P_2$, and all five Lagrange points $L_1\text{–}L_5$, alongside a classical **patched-conic** two-body reference.

### High-Level Pipeline

```mermaid
flowchart LR
    A["System & Control Params<br/>(μ, L, R₁, R₂, GM, C, ρ, k_far, T, N, mode)"] --> B["Grid Domain & Seeding<br/>src/core/grid.js<br/>seed() / BasisWalker"]
    B --> C["Parallel Web Worker Pool<br/>src/compute/workerPool.js<br/>encounterWorker.js"]
    C --> D["21-D Augmented ODE Integration<br/>src/core/dopri5.js + variational.js<br/>(State + 4×4 STM + Physical Time)"]
    D --> E["Event Detection & Illinois Polish<br/>src/core/encounter.js / ship.js<br/>(Σ exit, ρ_far, collision, T)"]
    E --> F["Per-Sample Field Extraction<br/>src/core/fields.js<br/>(ΔE, Δv, A, polar2, FTLE, ∇ΔE, approaches)"]
    F --> G["Grid Post-Processing<br/>src/core/differential.js<br/>(Masked Centred-Diff Hessian H, det H, sig)"]
    G --> H["WebGL / Three.js Rendering & Export<br/>src/render/physicalView.js, manifoldView.js<br/>(Colormaps, Ring, Quiver, Streams, Glyphs, .bin)"]
```

---

## 2. Notation & Parameter Reference

### 2.1 System and Control Parameters

| Symbol                         | Code Identifier & Source                                              | Domain / Units                                                                             | Default                                    | UI Bounds / Options                                                                                             | Interpretation                                                                                                      |
| :----------------------------- | :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :----------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| $\mu$                          | `p.mu` (`src/config/systems.js`, `src/main.js:params()`)              | $(0, 0.5]$ (dimensionless)                                                                 | `1.215058e-2` (Earth–Moon)                 | `min="0" max="0.5"`, presets: Earth–Moon (`1.215058e-2`), Sun–Jupiter (`9.53688e-4`), Sun–Earth (`3.003489e-6`) | Mass ratio $m_2 / (m_1 + m_2)$                                                                                      |
| $L$                            | `p.L` (`src/config/systems.js`, `index.html:#Lkm`)                    | $(0, \infty)$ [km]                                                                         | `384400`                                   | `min="0"`                                                                                                       | Primary separation (normalized length unit)                                                                         |
| $R_1, R_2$                     | `p.R1`, `p.Rbody` (`src/main.js:params()`)                            | $[0, \infty)$ [units of $L$], clamped in `encounter.js` to $\ge 10^{-5}$ and $\ge 10^{-7}$ | Earth–Moon: $6371/384400$, $1737.4/384400$ | Physical km inputs `R1km`, `R2km` $\ge 0$                                                                       | Collision radii of $P_1$ and $P_2$                                                                                  |
| $GM$                           | `p.GM` (`src/config/systems.js`, `src/core/units.js`)                 | $(0, \infty)$ [$\text{km}^3/\text{s}^2$]                                                   | `403503.24`                                | `min="0"`                                                                                                       | Total gravitational parameter $G(m_1 + m_2)$; fixes time unit $t^* = \sqrt{L^3/GM}$ and velocity unit $v^* = L/t^*$ |
| $c_x$                          | `p.cx`, `p.center` (`src/core/conventions.js:centerOf()`)             | `secondary`: $1-\mu$; `primary`: $-\mu$; `barycentre`: $0$                                 | `'secondary'` ($1-\mu$)                    | Select: `secondary`, `primary`, `barycentre`                                                                    | $x$-coordinate of encounter circle $\Sigma$ center                                                                  |
| $r_H$                          | `hillRadius(mu)` (`src/core/conventions.js`)                          | $(0, \infty)$                                                                              | $(\mu/3)^{1/3}$                            | Derived from $\mu$                                                                                              | Hill radius of $P_2$                                                                                                |
| $\rho / r_H$                   | `rhoFactor` (`src/config/defaults.js`, `index.html:#rhoFactor`)       | $(0, \infty)$                                                                              | `1`                                        | `min="0.1"`, `step="0.1"`                                                                                       | Encounter circle radius $\rho = (\rho/r_H)\,r_H$                                                                    |
| $k_{\text{far}}$               | `kFar` (`src/config/defaults.js`, `index.html:#kFar`)                 | $(1, \infty)$                                                                              | `2`                                        | `min="1.1"`, `step="0.5"`                                                                                       | Outer escape threshold $\rho_{\text{far}} = k_{\text{far}}\,\rho$                                                   |
| $C$                            | `p.C` (`src/main.js:setC()`)                                          | $\mathbb{R}$ (normalized)                                                                  | $(C_{L_1} + C_{L_2})/2$ (`l1open`)         | Slider $[C_{L_3}-0.05,\ C_{L_1}+0.05]$, presets `l1closed`, `l1open`, `l2open`, `l3open`                        | Jacobi constant (fixed by ship state in Spaceship mode)                                                             |
| $N$                            | `p.N` (`src/config/defaults.js`, `index.html:#N`)                     | $\mathbb{Z}^+$, $\le 4096$                                                                 | `128`                                      | Select: `32, 48, 64, 96, 128, 192, 256, 512`; Refine $\times 3$ up to `MAX_N = 4096`                            | Grid resolution $N \times N$ on the manifold                                                                        |
| $T$                            | `p.T` (`src/config/defaults.js`, `index.html:#T`)                     | $(0, \infty)$ [normalized time; $2\pi = 1$ rev]                                            | `20`                                       | `step="1"`, $> 0$                                                                                               | Max integration time (Encounter) or fixed coast horizon (Spaceship)                                                 |
| $\text{rtol}, \text{atol}$     | `p.rtol`, `p.atol` (`src/config/defaults.js`, `src/main.js:params()`) | $(0, \infty)$                                                                              | `1e-11` (`atol = rtol`)                    | Select: `1e-10`, `1e-11`, `1e-12`                                                                               | Adaptive Dormand–Prince 5(4) error tolerances                                                                       |
| $\varepsilon_1, \varepsilon_2$ | `e1`, `e2` (`src/core/encounter.js:86`, `src/config/defaults.js`)     | $[0, \infty)$                                                                              | `0.01`, $\min(\rho, r_H)/10$               | Hardcoded in `encounter.js` (`0` in `ship.js`)                                                                  | Sundman regularization softening lengths about $P_1, P_2$                                                           |
| `maxSteps`                     | `DEFAULTS.maxSteps`, `propagate()`                                    | $\mathbb{Z}^+$                                                                             | `200000`                                   | Not exposed in UI                                                                                               | Maximum accepted + rejected RK steps per trajectory                                                                 |
| $\lvert\Delta v\rvert$         | `p.ship.dv` (`src/core/ship.js`, `index.html:#shipDv`)                | $[0, \infty)$ [normalized velocity]                                                        | `0.05`                                     | `min="0"`, `step="0.01"`                                                                                        | Instantaneous impulse magnitude (Spaceship mode)                                                                    |
| $\text{span}$                  | `p.ship.span` (`src/core/ship.js`, `index.html:#shipSpan`)            | $(0, \infty)$ [normalized time]                                                            | `6.2832` ($\approx 2\pi$)                  | `min="0.1"`, `step="0.5"`                                                                                       | Duration of basis path mapped to horizontal axis (Spaceship mode)                                                   |

### 2.2 State Variables and Manifold Coordinates

| Symbol                                                   | Code Identifier & Source                                     | Domain                                | Interpretation                                                                                                       |
| :------------------------------------------------------- | :----------------------------------------------------------- | :------------------------------------ | :------------------------------------------------------------------------------------------------------------------- |
| $\mathbf{s} = (x, y, \dot{x}, \dot{y})^\top$             | `s` (`src/core/cr3bp.js`)                                    | $\mathbb{R}^4 \setminus \{P_1, P_2\}$ | Planar rotating-frame state                                                                                          |
| $\mathbf{y} = (\mathbf{s};\,\operatorname{vec}\Phi;\,t)$ | `y` (`Float64Array(21)`, `src/core/variational.js`)          | $\mathbb{R}^{21}$                     | Augmented state: 4-D state, 16-D row-major STM $\Phi$, physical time $t$                                             |
| $\xi = (\alpha, \beta)$                                  | `[a, b]` (`src/core/grid.js:xiAt()`)                         | $[0, 2\pi) \times (-\pi/2, \pi/2)$    | Encounter manifold coordinates: entry azimuth $\alpha$ and inward-normal tilt $\beta$                                |
| $(x_{\text{ship}}, \theta)$                              | `[a, b]` (`src/core/grid.js:SHIP_DOMAIN`)                    | $[0, 2\pi) \times [-\pi, \pi)$        | Burn manifold coordinates: scaled burn time $t = \frac{x_{\text{ship}}}{2\pi}\text{span}$ and impulse angle $\theta$ |
| $\ell$                                                   | `grid.label` (`Uint8Array`, `src/core/conventions.js:LABEL`) | $\{0,1,2,3,4,255\}$                   | Outcome: `FORBIDDEN=0`, `EXIT=1`, `COLLISION=2`, `CAPTURED=3`, `MULTIPASS=4`, `PENDING=255`                          |

---

## 3. Mathematical Formulation

### 3.1 Planar CR3BP Equations of Motion and Invariants

In normalized units ($m_1 + m_2 = 1$, separation $L = 1$, $G = 1$, mean motion $\omega = 1$), the primaries sit at $P_1 = (-\mu, 0)$ and $P_2 = (1-\mu, 0)$ in the synodic frame rotating at $\boldsymbol{\omega} = \hat{\mathbf{z}}$. Let
$$r_1 = \sqrt{(x + \mu)^2 + y^2}, \qquad r_2 = \sqrt{(x - 1 + \mu)^2 + y^2}.$$
The effective potential (`src/core/cr3bp.js:omega()`) is
$$\Omega(x, y) = \frac{1}{2}(x^2 + y^2) + \frac{1-\mu}{r_1} + \frac{\mu}{r_2}.$$
Its gradient (`gradOmega()`) and Hessian (`hessOmega()`) are
$$\Omega_x = x - \frac{(1-\mu)(x+\mu)}{r_1^3} - \frac{\mu(x-1+\mu)}{r_2^3}, \qquad \Omega_y = y\left(1 - \frac{1-\mu}{r_1^3} - \frac{\mu}{r_2^3}\right),$$
$$\Omega_{xx} = 1 - k_1 - k_2 + \frac{3k_1}{r_1^2}(x+\mu)^2 + \frac{3k_2}{r_2^2}(x-1+\mu)^2,$$
$$\Omega_{xy} = \left(\frac{3k_1}{r_1^2}(x+\mu) + \frac{3k_2}{r_2^2}(x-1+\mu)\right) y, \qquad \Omega_{yy} = 1 - k_1 - k_2 + \left(\frac{3k_1}{r_1^2} + \frac{3k_2}{r_2^2}\right)y^2,$$
where $k_1 = (1-\mu)/r_1^3$ and $k_2 = \mu/r_2^3$.

The physical-time equations of motion (`rhs4()`) are $\dot{\mathbf{s}} = \mathbf{f}(\mathbf{s})$:
$$\dot{x} = v_x, \qquad \dot{y} = v_y, \qquad \dot{v}_x = 2 v_y + \Omega_x(x,y), \qquad \dot{v}_y = -2 v_x + \Omega_y(x,y).$$

The **Jacobi integral** (`jacobi()`) is conserved along every trajectory:
$$C(\mathbf{s}) = 2\Omega(x, y) - (\dot{x}^2 + \dot{y}^2).$$

At the instant the inertial and rotating frames coincide, the **inertial velocity** (`inertialVel()`) is
$$\mathbf{v}_I = \mathbf{v}_R + \boldsymbol{\omega} \times \mathbf{r} = (\dot{x} - y,\ \dot{y} + x)^\top.$$
The **specific inertial energy** (`inertialEnergy()`) and **specific inertial angular momentum** (`angMom()`) are
$$E(\mathbf{s}) = \frac{1}{2}|\mathbf{v}_I|^2 - \frac{1-\mu}{r_1} - \frac{\mu}{r_2}, \qquad h(\mathbf{s}) = x\dot{y} - y\dot{x} + x^2 + y^2.$$
They satisfy the exact identity
$$C = -2(E - h) \implies \Delta E = \Delta h$$
along any coasting trajectory. Both $\Delta E$ and $\Delta h$ are computed independently, and $|\Delta E - \Delta h|$ (`errEH`) serves as an integration diagnostic alongside `jacobiDrift` $= |C(\mathbf{s}_{\text{out}}) - C|$.

The lab also computes the **Keplerian energy relative to $P_1$** (`keplerE1()`), where $P_1$ moves with inertial velocity $\boldsymbol{\omega} \times (-\mu, 0) = (0, -\mu)$:
$$E_1(\mathbf{s}) = \frac{1}{2}\left[(\dot{x} - y)^2 + (\dot{y} + x + \mu)^2\right] - \frac{1-\mu}{r_1}.$$

The five **Lagrange points** (`src/core/lagrange.js:lagrangePoints()`) satisfy $\nabla \Omega = \mathbf{0}$: $L_1, L_2, L_3$ are solved on $y = 0$ via 100-iteration Newton–Raphson ($\Delta x < 10^{-15}$) from initial guesses $1-\mu-r_H$, $1-\mu+r_H$, and $-1 - \frac{5}{12}\mu$; $L_{4,5} = (\tfrac{1}{2}-\mu,\ \pm\tfrac{\sqrt{3}}{2})$. Their critical Jacobi values $C_{L_i} = 2\Omega(L_i)$ satisfy $C_{L_1} > C_{L_2} > C_{L_3} > C_{L_4} = C_{L_5}$.

### 3.2 Sundman-Regularized Variational System

To resolve close approaches to $P_1$ and $P_2$ without coordinate-chart switching, `src/core/variational.js:makeAugRhs()` introduces a smooth **Sundman time transformation** $dt/ds = g(r_1, r_2)$:
$$g(r_1, r_2) = \frac{r_1}{r_1 + \varepsilon_1} \cdot \frac{r_2}{r_2 + \varepsilon_2},$$
with $\varepsilon_1 = 0.01$ and $\varepsilon_2 = \min(\rho, r_H)/10$ in Encounter mode, and $\varepsilon_1 = \varepsilon_2 = 0$ ($g \equiv 1$) in Spaceship mode. The 21-component augmented ODE is
$$\frac{d}{ds}\begin{pmatrix} \mathbf{s} \\ \Phi \\ t \end{pmatrix} = g(r_1, r_2) \begin{pmatrix} \mathbf{f}(\mathbf{s}) \\ J(\mathbf{s})\,\Phi \\ 1 \end{pmatrix}, \qquad \Phi(0) = I_4, \qquad t(0) = 0,$$
where the physical-time Jacobian is
$$J(\mathbf{s}) = \frac{\partial \mathbf{f}}{\partial \mathbf{s}} = \begin{pmatrix} 0 & 0 & 1 & 0 \\ 0 & 0 & 0 & 1 \\ \Omega_{xx} & \Omega_{xy} & 0 & 2 \\ \Omega_{xy} & \Omega_{yy} & -2 & 0 \end{pmatrix}.$$
Because $d\Phi/dt = (d\Phi/ds)/(dt/ds) = J(\mathbf{s})\Phi$, the state transition matrix $\Phi(t) = \partial \mathbf{s}(t)/\partial \mathbf{s}(0)$ remains in **exact physical time and physical coordinates** regardless of $g$.

### 3.3 Encounter Manifold Parametrization and Seed Jacobian

Fix an encounter circle $\Sigma$ of radius $\rho$ centered at $\mathbf{c} = (c_x, 0)$ (`conventions.js:centerOf()`). For $\xi = (\alpha, \beta) \in [0, 2\pi) \times (-\pi/2, \pi/2)$, define the radial, inward-normal, and tangential unit vectors (Convention C1 in `src/core/conventions.js`):
$$\hat{\mathbf{r}}(\alpha) = (\cos\alpha, \sin\alpha)^\top, \qquad \hat{\mathbf{n}}(\alpha) = -\hat{\mathbf{r}}(\alpha), \qquad \hat{\mathbf{t}}(\alpha) = \hat{\mathbf{z}} \times \hat{\mathbf{r}}(\alpha) = (-\sin\alpha, \cos\alpha)^\top.$$
The entry position is $\mathbf{r}_{\text{in}}(\alpha) = \mathbf{c} + \rho\hat{\mathbf{r}}(\alpha)$. If $v^2 = 2\Omega(\mathbf{r}_{\text{in}}) - C \le 0$, the point is `FORBIDDEN`. Otherwise (`src/core/encounter.js:seed()`),
$$\mathbf{v}_{R,\text{in}}(\alpha, \beta) = v\left(\cos\beta\,\hat{\mathbf{n}}(\alpha) + \sin\beta\,\hat{\mathbf{t}}(\alpha)\right), \qquad v = \sqrt{2\Omega(\mathbf{r}_{\text{in}}) - C}.$$
With $\hat{\mathbf{t}} = \hat{\mathbf{z}} \times \hat{\mathbf{r}}$, $\beta > 0$ yields positive rotating-frame angular momentum $(\mathbf{r}_{\text{in}} - \mathbf{c}) \times \mathbf{v}_{R,\text{in}} = \rho v \sin\beta > 0$ (prograde about $\mathbf{c}$).

The analytic $4 \times 2$ **seed Jacobian** $\partial \mathbf{s}_{\text{in}} / \partial (\alpha, \beta)$ (`seedJacobian()`) is
$$\frac{\partial \mathbf{r}_{\text{in}}}{\partial \alpha} = \rho\,\hat{\mathbf{t}}, \qquad \frac{\partial \mathbf{r}_{\text{in}}}{\partial \beta} = \mathbf{0}, \qquad \frac{\partial v}{\partial \alpha} = \frac{\nabla\Omega(\mathbf{r}_{\text{in}}) \cdot (\rho\hat{\mathbf{t}})}{v},$$
$$\frac{\partial \mathbf{v}_{R,\text{in}}}{\partial \alpha} = \frac{\partial v}{\partial \alpha}(\cos\beta\,\hat{\mathbf{n}} + \sin\beta\,\hat{\mathbf{t}}) + v(-\cos\beta\,\hat{\mathbf{t}} + \sin\beta\,\hat{\mathbf{n}}), \qquad \frac{\partial \mathbf{v}_{R,\text{in}}}{\partial \beta} = v(-\sin\beta\,\hat{\mathbf{n}} + \cos\beta\,\hat{\mathbf{t}}).$$

### 3.4 Spaceship Burn Manifold Parametrization

In Spaceship mode (`src/core/ship.js`), a basis trajectory $\mathbf{s}_b(t)$ starts at $\mathbf{s}_0$ (from `SHIP_PRESETS`, a navigated burn, or a transferred encounter entry). For $(x_{\text{ship}}, \theta) \in [0, 2\pi) \times [-\pi, \pi)$, let $t_b = \frac{x_{\text{ship}}}{2\pi}\text{span}$ and $\hat{\mathbf{u}} = \mathbf{v}_{R,b}/|\mathbf{v}_{R,b}|$, $\hat{\mathbf{n}}_\perp = \hat{\mathbf{z}} \times \hat{\mathbf{u}} = (-u_y, u_x)^\top$ (defaulting to $\hat{\mathbf{u}}=(1,0)$ if $|\mathbf{v}_{R,b}| \le 10^{-12}$). An instantaneous impulse (`applyImpulse()`) adds
$$\Delta\mathbf{v}_R = |\Delta v|(\cos\theta\,\hat{\mathbf{u}} + \sin\theta\,\hat{\mathbf{n}}_\perp), \qquad \mathbf{s}_{\text{post}} = (\mathbf{r}_b,\ \mathbf{v}_{R,b} + \Delta\mathbf{v}_R)^\top.$$
The $4 \times 2$ post-burn Jacobian $\partial \mathbf{s}_{\text{post}}/\partial(x_{\text{ship}}, \theta)$ includes the derivative of $\hat{\mathbf{u}}$ along the basis flow $\dot{\hat{\mathbf{u}}} = (\mathbf{a}_b - (\hat{\mathbf{u}}\cdot\mathbf{a}_b)\hat{\mathbf{u}})/|\mathbf{v}_{R,b}|$, scaled by $dt_b/dx_{\text{ship}} = \text{span}/(2\pi)$. The post-burn state coasts for fixed physical horizon $T$ with $g \equiv 1$.

### 3.5 Crossing-Corrected Map Jacobian and Derived Fields

In Encounter mode, the trajectory exits $\Sigma$ at time $\tau(\mathbf{s}_{\text{in}})$ defined implicitly by the section condition $\sigma(\mathbf{s}(\tau)) = \|\mathbf{r}(\tau) - \mathbf{c}\| - \rho = 0$ (last outward crossing of $\Sigma$ before reaching $\rho_{\text{far}}$ or $T$). Differentiating $\sigma(\mathbf{s}(\tau(\mathbf{s}_{\text{in}}))) = 0$ yields the **crossing-corrected $4\times 4$ map Jacobian** (`src/core/fields.js:mapJacobian()`):
$$D = \left(I_4 - \frac{\mathbf{f}(\mathbf{s}_{\text{out}})\,\nabla\sigma(\mathbf{s}_{\text{out}})^\top}{\nabla\sigma(\mathbf{s}_{\text{out}}) \cdot \mathbf{f}(\mathbf{s}_{\text{out}})}\right)\Phi(\tau), \qquad \frac{\partial \tau}{\partial \mathbf{s}_{\text{in}}} = -\frac{\nabla\sigma(\mathbf{s}_{\text{out}})^\top \Phi(\tau)}{\nabla\sigma(\mathbf{s}_{\text{out}}) \cdot \mathbf{f}(\mathbf{s}_{\text{out}})},$$
where $\nabla\sigma = ((\mathbf{r}_{\text{out}} - \mathbf{c})/\|\mathbf{r}_{\text{out}} - \mathbf{c}\|,\ 0,\ 0)^\top$. In Spaceship mode (`fixedTimeJacobian()`), $D = \Phi(T)$ and $\partial \tau/\partial \mathbf{s}_{\text{in}} = \mathbf{0}$. Projecting onto the 2-D manifold coordinates gives the $4 \times 2$ map differential
$$D\Phi = D\,\frac{\partial \mathbf{s}_{\text{in}}}{\partial \xi}.$$

From $(D, \partial\tau, D\Phi, \mathbf{s}_{\text{in}}, \mathbf{s}_{\text{out}}, \tau)$, `src/core/fields.js:computeFields()` evaluates all 35 per-sample fields:

1. **Inertial-frame velocity change** (Convention C4): Since the rotating frame advances by $+\tau$ relative to the entry-instant inertial axes,
   $$\mathbf{w}_{\text{out}} = (\dot{x}_{\text{out}} - y_{\text{out}},\ \dot{y}_{\text{out}} + x_{\text{out}})^\top, \qquad \mathbf{v}_{I,\text{out}} = R(+\tau)\,\mathbf{w}_{\text{out}}, \qquad \Delta\mathbf{v}_I = \mathbf{v}_{I,\text{out}} - \mathbf{v}_{I,\text{in}},$$
   where $R(\tau) = \begin{pmatrix}\cos\tau & -\sin\tau \\ \sin\tau & \cos\tau\end{pmatrix}$.
1. **Local linearized velocity-exchange operator $A$ and affine offset $\mathbf{b}$** (Convention C5): Holding $\mathbf{r}_{\text{in}}$ fixed ($\partial/\partial \mathbf{v}_{I,\text{in}} = \partial/\partial \mathbf{v}_{R,\text{in}}$),
   $$A = \frac{\partial \mathbf{v}_{I,\text{out}}}{\partial \mathbf{v}_{I,\text{in}}} = R(+\tau)\left(\begin{pmatrix} 0 & -1 & 1 & 0 \\ 1 & 0 & 0 & 1 \end{pmatrix} D_{:,2:4} + (\boldsymbol{\omega} \times \mathbf{w}_{\text{out}}) \frac{\partial \tau}{\partial \mathbf{v}_{R,\text{in}}}\right),$$
   $$\mathbf{b} = \mathbf{v}_{I,\text{out}} - A\,\mathbf{v}_{I,\text{in}}.$$
1. **Closed-form $2\times 2$ polar decomposition** (`src/core/linalg.js:polar2()`): $A = Q(\delta_{\text{eff}}) S$ with
   $$\delta_{\text{eff}} = \operatorname{atan2}(A_{10} - A_{01},\ A_{00} + A_{11}), \qquad S = R(-\delta_{\text{eff}}) A,$$
   principal stretches $s_1 \ge s_2$ from eigenvalues of $\frac{1}{2}(S + S^\top)$ (`eigSym2()`), and `flip` $= \mathbf{1}[\det A \le 0]$.
1. **Analytic energy gradient**: Using $\nabla_{\mathbf{s}} E$ (`cr3bp.js:gradEnergy()`),
   $$\nabla_\xi \Delta E = (g_\alpha, g_\beta)^\top = (D\Phi)^\top \nabla_{\mathbf{s}} E(\mathbf{s}_{\text{out}}) - \left(\frac{\partial \mathbf{s}_{\text{in}}}{\partial \xi}\right)^\top \nabla_{\mathbf{s}} E(\mathbf{s}_{\text{in}}).$$
1. **Sensitivity metric, FTLE, and $\kappa_E$**: With diagonal weight matrix $K = \operatorname{diag}(\rho^{-2}, \rho^{-2}, \rho/\mu, \rho/\mu)$ (i.e. $v_c^2 = \mu/\rho$),
   $$g_\Phi = (D\Phi)^\top K\,(D\Phi) = \begin{pmatrix} g_{00} & g_{01} \\ g_{01} & g_{11} \end{pmatrix}, \qquad \sigma_{\text{FTLE}} = \frac{1}{\tau}\ln\sqrt{\max(\lambda_{\max}(g_\Phi), 10^{-300})},$$
   $$\kappa_E = \frac{g_\alpha^2 + g_\beta^2}{g_{00} + g_{11}} = \frac{\|\nabla_\xi \Delta E\|_2^2}{\operatorname{tr}(g_\Phi)}.$$
1. **Exit angles and closest approaches**: $\alpha_{\text{out}} = \operatorname{atan2}(y_{\text{out}}, x_{\text{out}}-c_x) \bmod 2\pi$, $\beta_{\text{out}} = \operatorname{atan2}(-\dot{x}_{\text{out}}\hat{n}_y + \dot{y}_{\text{out}}\hat{n}_x,\ \dot{x}_{\text{out}}\hat{n}_x + \dot{y}_{\text{out}}\hat{n}_y)$ where $\hat{\mathbf{n}} = (\mathbf{r}_{\text{out}} - \mathbf{c})/\|\mathbf{r}_{\text{out}} - \mathbf{c}\|$, plus minimum distances `rMin1`, `rMin2`, `dL1`–`dL5` (`src/core/approach.js`).

### 3.6 Hessian Post-Processing

After all grid tiles finish, `src/core/differential.js:postprocess()` computes the $2\times 2$ Hessian $H = \nabla_\xi^2 \Delta E$ via centred finite differences of the analytic gradient $(g_\alpha, g_\beta)$:

- A sample $k$ is valid (`ok(k, l)`) iff `label[k] === l` (same exit label), `flip === 0`, and `gA` is finite.
- In $x$ ($\alpha$): wraps periodically when `dom.periodicX` is true (centred difference only; no one-sided fallback). When `periodicX` is false (locked view or burn manifold), falls back to one-sided differences at boundaries or label edges.
- In $y$ ($\beta$ or $\theta$): centred difference when both neighbors are valid, else one-sided difference.
- Symmetrization and diagnostics: $H_{00} = \partial_\alpha g_\alpha$, $H_{11} = \partial_\beta g_\beta$, $H_{01} = \frac{1}{2}(\partial_\beta g_\alpha + \partial_\alpha g_\beta)$, `asym` $= |\partial_\beta g_\alpha - \partial_\alpha g_\beta|$, $\det H = H_{00} H_{11} - H_{01}^2$.
- **Signature classification** (`sig`): Let $\text{tol} = 10^{-8}(H_{00}^2 + H_{11}^2 + 2H_{01}^2)$. Then `sig` $= 3$ (degenerate/fold) if $|\det H| \le \text{tol}$; else if $\det H > 0$, `0` (local minimum-like, $H_{00} > 0$) or `1` (local maximum-like, $H_{00} \le 0$); else `2` (saddle, $\det H < 0$).

### 3.7 Patched-Conic Two-Body Reference

For any encounter seed $(\alpha, \beta)$, `src/core/patchedConic.js:patchedConicPredict()` freezes the circle center's inertial velocity at the entry instant, $\mathbf{V}_P = (0, c_x)^\top$, with central mass $m_c$ (`p.mc`, default $\mu$), and computes:
$$\mathbf{u} = \mathbf{v}_{I,\text{in}} - \mathbf{V}_P, \qquad u = |\mathbf{u}|, \qquad b = \frac{|(\mathbf{r}_{\text{in}} - \mathbf{c}) \times \mathbf{u}|}{u},$$
$$\delta_{\text{pc}} = \operatorname{sgn}\!\big((\mathbf{r}_{\text{in}} - \mathbf{c}) \times \mathbf{u}\big)\cdot 2\arcsin\!\left(\frac{1}{\sqrt{1 + b^2 u^4 / m_c^2}}\right),$$
$$\mathbf{v}_{\text{out,pc}} = R(\delta_{\text{pc}})\,\mathbf{v}_{I,\text{in}} + (I - R(\delta_{\text{pc}}))\mathbf{V}_P, \qquad \Delta E_{\text{pc}} = \mathbf{V}_P \cdot (\mathbf{v}_{\text{out,pc}} - \mathbf{v}_{I,\text{in}}).$$

---

## 4. Algorithmic Specification

### 4.1 Grid Indexing and Nested $\times 3$ Refinement (`src/core/grid.js`, `src/main.js`)

For an $N \times N$ grid on domain $[x_0, x_1) \times [y_0, y_1)$:

- **Encounter mode (`FULL_DOMAIN`)**: $\alpha_i = \frac{2\pi i}{N}$ (nodes, periodic), $\beta_j = -\frac{\pi}{2} + \frac{(j + \tfrac{1}{2})\pi}{N}$ (cell centers, avoiding singular tangencies $\beta = \pm \pi/2$).
- **Spaceship / Locked View (`SHIP_DOMAIN`, `windowDomain`)**: cell centers in both $x$ and $y$, non-periodic.
- **Exact sample reuse**: Multiplying $N$ by `REFINE_FACTOR = 3` (up to `MAX_N = 4096`) ensures every coarse node $(i_o, j_o)$ coincides identically with fine node $(3i_o, 3j_o + 1)$ (or $(3i_o + 1, 3j_o + 1)$ for cell-centered $x$). `main.js:runGrid()` builds a per-tile `Uint8Array` mask so workers skip reused samples (saving $1/9 \approx 11.1\%$ of work on each $\times 3$ step) while `inheritFrom()` provides an immediate coarse preview. Tiles are sorted center-outward by $|j_0 - N/2|$ so near-radial ($\beta \approx 0$) encounters render first.

### 4.2 Adaptive Dormand–Prince 5(4) Integrator (`src/core/dopri5.js`)

`Dopri5` implements the standard 7-stage, 5th-order Dormand–Prince RK pair with First Same As Last (FSAL) reuse (`k7` $\to$ `k1`). Error control is evaluated on the first `nerr = 4` components (state $\mathbf{s}$ only, excluding the 16 STM components and physical time $t$):
$$\text{err} = \sqrt{\frac{1}{4}\sum_{i=0}^{3} \left(\frac{e_i}{\text{atol} + \text{rtol}\cdot\max(|y_i|, |y_{n,i}|)}\right)^2}.$$
A step is accepted iff $\text{err} \le 1$. The step-size controller (`stepFactor()`) is
$$h_{\text{new}} = h \cdot \begin{cases} 5, & \text{err} = 0, \\ \min\!\big(5,\ \max(0.2,\ 0.9\,\text{err}^{-0.2})\big), & \text{err} > 0. \end{cases}$$

### 4.3 Single-Encounter Propagation (`src/core/encounter.js:propagate()`)

```text
function propagate(alpha, beta, p, opts):
  sIn ← seed(alpha, beta, C, mu, rho, cx)
  if sIn is null: return { label: FORBIDDEN }
  if r2(sIn) ≤ R2 or r1(sIn) ≤ R1: return { label: COLLISION }

  Initialize y[0..3] ← sIn, y[4..19] ← I_4 (if withSTM), y[20] ← 0
  rhs ← makeAugRhs(mu, withSTM, e1 = 0.01, e2 = min(rho, r_H) / 10)
  h ← 1e-4; outside ← false; passes ← 1; exitY ← null; rPeri ← rho

  for step = 0 to maxSteps - 1:
    if y[20] ≥ T: break
    err ← integ.attempt(y, h, yn)
    if err ≤ 1:
      ra ← rc(y); rb ← rc(yn)
      rPeri ← min(rPeri, rb); near.update(yn)
      if r2(yn) ≤ R2 or r1(yn) ≤ R1:
        label ← COLLISION; break
      if not outside and ra < rho and rb ≥ rho:
        yr ← refine_Illinois(integ, y, h, v => rc(v) - rho)   // ≤ 60 iters, tol 1e-15
        exitY ← copy(yr); outside ← true; refined ← true
      else if outside and ra ≥ rho and rb < rho:
        passes ← passes + 1; outside ← false
      if outside and ra < rhoFar and rb ≥ rhoFar:
        label ← (passes == 1 ? EXIT : MULTIPASS); break
      y ← yn
      if refined: rhs(y, integ.k1) else integ.k1 ← integ.k7
    h ← h * stepFactor(err)

  if label is null:
    label ← (outside and exitY ≠ null) ? (passes == 1 ? EXIT : MULTIPASS) : CAPTURED
  return { label, sIn, exitY, rPeri, nPasses: passes, sJac, near }
```

**Event root polishing (`refine()`):** Rather than using a dense-output polynomial interpolant, `refine()` evaluates `integ.attempt(y, c, out)` at trial sub-steps $c \in [0, h]$ inside an **Illinois (modified regula falsi)** loop until $|r_c - \rho| < 10^{-15}$ or $|b - a| < 10^{-15}|h|$ (max 60 iterations). Because `refine()` overwrites `integ.k1`–`k7` during trial steps, `propagate()` sets `refined = true` and recomputes `rhs(y, integ.k1)` afterward so FSAL remains valid.

### 4.4 Spaceship Propagation (`src/core/ship.js`, `src/compute/encounterWorker.js`)

In Spaceship mode, `encounterWorker.js` iterates **column-by-column** (increasing $i$, hence non-decreasing burn time $t_b$) using a single `BasisWalker` per tile so the basis path is integrated forward only once per tile instead of once per pixel. At each $(i, j)$, `propagateShip()` applies `applyImpulse()`, then integrates with $g \equiv 1$ (`e1 = e2 = 0`), clamping the final step `hh = T - y[20]` so exit occurs at exact physical time $t = T$. Each inward crossing $r_c(y) \ge \rho > r_c(y_n)$ increments `passes`; at $t = T$, `label` is `MULTIPASS` if `passes > 0` else `EXIT`.

---

## 5. Complexity & Numerical Properties

### 5.1 Time and Space Complexity

- **Per trajectory**: $O(S_{\text{avg}})$ RK5(4) steps, where each step evaluates 6 stages of the 21-D ODE ($\sim 126$ scalar ops per stage plus two `Math.sqrt` calls) for a total of $\sim 10^3$ FLOPs/step. Typical direct exits take $S_{\text{avg}} \approx 50\text{–}300$ steps; chaotic/captured orbits near invariant manifolds can hit `T` or `maxSteps = 200000`.
- **Full $N \times N$ grid**: $O(N^2 \cdot S_{\text{avg}} / W)$ wall-clock time across $W = \max(1, \text{cores} - 1)$ workers (`WorkerPool`). Post-processing (`differential.js:postprocess()`) is $O(N^2)$ on the main thread.
- **Memory footprint**:
  - `label`: $N^2$ bytes (`Uint8Array`).
  - `data`: $35 \times 4 \times N^2 = 140\,N^2$ bytes (`Float32Array`, AoS).
  - `post`: $6 \times 4 \times N^2 = 24\,N^2$ bytes (`Float32Array` for `H00, H01, H11, detH, sig, asym`).
  - Total: **$165\,N^2$ bytes** ($\approx 2.7\text{ MB}$ at $N=128$, $\approx 43.3\text{ MB}$ at $N=512$, $\approx 2.77\text{ GB}$ at $N=4096$).

### 5.2 Numerical Stability, Regularization & Precision

- **Integration precision**: All ODE states, STM entries, Jacobians, and field computations run in IEEE-754 **float64** (`Float64Array`). Only final grid storage (`grid.data` and `grid.post`) downcasts to **float32** (`~7` significant digits) for browser memory efficiency.
- **Step-size underflow guard**: `integrateTo()` throws on $h < 10^{-15}$; `propagateShip()` breaks on $h < 10^{-14}$ (returning `CAPTURED`); `propagate()` has no explicit $h_{\min}$ break and relies on `maxSteps = 200000`.
- **Sundman regularization**: Smoothly reduces $dt/ds \propto r_k/\varepsilon_k$ near primaries, preventing stiffness at close approaches without coordinate singularities. However, since `nerr = 4`, the STM components are not directly error-controlled; near very sharp separatrices, STM accuracy can lag state accuracy slightly.
- **Determinism**: The entire core simulation (`src/core/*`) is **100% deterministic**—it makes zero calls to `Math.random()` (`Math.random()` appears only in `tests/core.test.js` line 17 for a randomized identity check). Identical parameters produce bit-for-bit identical outputs across runs, independent of worker scheduling order because each grid cell $(i, j)$ is independent.

---

## 6. Implementation Notes & Discrepancies

Several important differences exist between the design prose (`idea.md`, `plan.md`, `README.md`) and the actual implemented codebase:

1. **Integrator & Regularization (`plan.md` §3.3, §3.5 vs. `src/core/dopri5.js`, `variational.js`)**: `plan.md` specified Hairer's 8th-order DOP853 with 7th-order dense output and Levi-Civita coordinate regularization. The implementation uses **Dormand–Prince 5(4) with FSAL** (`Dopri5`), **smooth Sundman time regularization** ($dt/ds = \frac{r_1}{r_1+\varepsilon_1}\frac{r_2}{r_2+\varepsilon_2}$), and **Illinois root refinement via trial RK steps** (`encounter.js:refine()`).
1. **Sign Conventions Fixed in Code (`plan.md` §1 C1, C4, C5 vs. `src/core/conventions.js`, `fields.js`)**:
   - `plan.md` C1 wrote $\hat{\mathbf{t}} = \hat{\mathbf{z}} \times \hat{\mathbf{n}}$, which gives _retrograde_ motion for $\beta > 0$. `conventions.js` and `encounter.js` correct this to $\hat{\mathbf{t}} = \hat{\mathbf{z}} \times \hat{\mathbf{r}} = (-\sin\alpha, \cos\alpha)$, ensuring $\beta > 0$ is prograde.
   - `plan.md` C4/C5 wrote $R(-\tau)$ and omitted the $\partial \tau/\partial \mathbf{v}_{\text{in}}$ term in $A$. `conventions.js` and `fields.js` use $R(+\tau)$ (the physically correct transformation from rotating axes at time $\tau$ to inertial axes at $t=0$) and include the $(\boldsymbol{\omega} \times \mathbf{w}_{\text{out}})\otimes \partial\tau/\partial\mathbf{v}_{R,\text{in}}$ term.
1. **Unimplemented Plan Features vs. Added Features**:
   - Planned but not implemented: `stt.js` (second-order state transition tensors), `quadtree.js` (adaptive quadtree), IndexedDB persistence cache, grazing-tangency interior-extremum checks within a single step (`plan.md` §3.6), and `Float64Array` SoA grid storage.
   - Implemented beyond `idea.md`/`plan.md`: **Spaceship (burn manifold) mode** (`src/core/ship.js`), multi-burn journey energy decomposition, selectable $\Sigma$ center (`secondary`/`primary`/`barycentre`), closest-approach fields to $P_1, P_2, L_1\text{–}L_5$ (`src/core/approach.js`), viewport-locked refinement (`refineView`), 3D potential relief, and inertial-frame visualization.
1. **Hardcoded Parameters & Subtle Edge Cases**:
   - `src/config/defaults.js` defines `sundmanP1: 0.01` and `sundmanP2Frac: 0.1`, but `src/core/encounter.js:86` hardcodes `e1: 0.01` and `e2: Math.min(rho, hillRadius(mu)) / 10` instead of reading them from `p`.
   - `src/core/fields.js:73` weights the sensitivity metric $g_\Phi$ using $K = \operatorname{diag}(\rho^{-2}, \rho^{-2}, \rho/\mu, \rho/\mu)$ even when `center` is `'primary'` or `'barycentre'` (where the central mass is `p.mc`, not `mu`).
   - `rPeri` in `encounter.js:109` is sampled only at accepted step endpoints (not interpolated) and measures distance to the circle center `cx`, whereas `rMin2` from `approach.js` always measures distance to $P_2$.
   - `patchedConicPredict()` uses `V_P = [0, cx]`, which is exact for $P_2$ ($c_x = 1-\mu$) and $P_1$ ($c_x = -\mu$), and gives $\mathbf{V}_P = \mathbf{0}$ (hence $\Delta E_{\text{pc}} = 0$) at the barycenter ($c_x = 0$).
1. **Existing Unit Test Failures (`tests/core.test.js`, `package.json`)**:
   - `npm test` runs `node --test tests/`, which fails on Node v22 with `MODULE_NOT_FOUND` because Node's test runner expects a file path or glob (`tests/core.test.js`).
   - Running `node --test tests/core.test.js` directly passes 4 of 6 tests and fails 2: (a) `seed Jacobian` tests `alpha = 1.3`, `C = 3.18` on `rho = r_H`, which lies in the forbidden region ($2\Omega < C$, so `seed()` returns `null`); (b) `encounters` tests `a ∈ {0.5, 2.0, 3.5, 5.0}` at `C = (C_L1 + C_L2)/2`, where none of the sampled angles on `rho = r_H` produce an exit (the `L1` neck is open only near $\alpha \approx \pi$).
