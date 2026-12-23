# Time-Delayed and Relativistic Mechanics for Slingshot Field

An architectural, mathematical, and physical exploration of combining **`experiments/slingshot-field`** (momentum-exchange manifolds in the planar CR3BP) with **`physics/gravity`** (retarded-time and relativistic two-body gravity).

---

## 1. Motivation & Executive Summary

The two projects occupy complementary halves of the same computational-mechanics space:

- **`experiments/slingshot-field`** maps global scattering geometry—energy exchange $\Delta E$, velocity-exchange operators $A = Q(\delta_{\text{eff}})S$, analytic gradients $\nabla_\xi \Delta E$, Hessians $H$, and FTLE sensitivity ridges—across an entire $N \times N$ encounter manifold $(\alpha, \beta)$ (or spaceship burn manifold) in the Newtonian Circular Restricted Three-Body Problem (CR3BP).
- **`physics/gravity`** simulates two-body gravitational dynamics with two tunable post-Newtonian ingredients controlled by $(c, \alpha)$:
  1. **Finite propagation speed ($c < \infty$):** each body responds to the *retarded* position and velocity of its partner via fixed-point solution of the light-cone equation over a cubic-Hermite `StateHistory` ring buffer.
  2. **Velocity-dependent relativistic corrections ($\alpha \in [0, 1]$):** an Einstein–Infeld–Hoffmann (EIH)-inspired $O(v^2/c^2)$ force term and Lorentz $\gamma$-coupling that produce perihelion precession, rosettes, and chaos.

Combining them turns `slingshot-field` from a strictly Newtonian astrodynamics lab into a laboratory for **causal (time-delayed) and relativistic gravity assists**, enabling direct visual and quantitative study of:

- How finite-speed retardation breaks time-reversal symmetry, tilts the Lagrange points off the $x$-axis, and creates a non-conservative Jacobi-drift field across the encounter sheet.
- How conservative 1PN general-relativistic corrections shift Lagrange points and Routh stability thresholds, strengthen close-flyby deflection beyond patched-conic limits, and reorganize chaotic multi-pass resonance bands.
- How a massless spacecraft scatters off a **self-consistently precessing or inspiraling relativistic binary** driven by `physics/gravity`.

### Key Finding: Three Natural Integration Tiers

A central physics subtlety governs this combination: **pure retarded Newtonian gravity is not General Relativity**. Because of gravitational aberration (Laplace 1805; Carlip 2000), evaluating a central $1/r^2$ force at the retarded position introduces an $O(v/c)$ tangential force that violates energy and Jacobi conservation, whereas in true 1PN General Relativity velocity-dependent gravitomagnetic terms cancel aberration to $O(v^2/c^2)$.

Rather than conflating these effects, the cleanest design supports **three explicit physics tiers** selectable in the engine and UI:

| Tier | Name | Primary Motion | Force Model on Test Particle | Jacobi Integral | History Buffer Needed? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | **Autonomous Retarded + $\alpha$-1PN CR3BP** (Direct port of `physics/gravity`) | Exact circular ($\omega = 1$) | Retarded Newtonian + `physics/gravity` $\alpha$-correction + $\gamma$-scaling | **Broken** ($C$ drifts; $\Delta E \ne \Delta h$) | **No** — exact autonomous light-cone equation in rotating frame |
| **Tier 2** | **Conservative 1PN CR3BP** (Brumberg / Maindl–Dvorak) | 1PN circular ($\omega_{\text{1PN}}$) | Instantaneous 1PN Hamiltonian/Lagrangian EOM | **Exact** ($C_{\text{1PN}}$ conserved; $\Delta E_{\text{1PN}} = \omega_{\text{1PN}}\Delta h_{\text{1PN}}$) | **No** |
| **Tier 3** | **Coupled 2+1 Relativistic Binary** (`physics/gravity` primaries + test particle) | Evolving 2-body (`Simulation`) | Retarded + $\alpha$-1PN from pre-recorded `StateHistory` | **Broken** (non-autonomous, epoch-dependent) | **Yes** — shared read-only primary history buffer across workers |

---

## 2. Side-by-Side Comparison of Existing Codebases

Every design decision below is grounded in the current implementations of both modules:

| Aspect | `experiments/slingshot-field` | `physics/gravity` | Integration Consideration |
| :--- | :--- | :--- | :--- |
| **Reference Frame** | Synodic (co-rotating) frame; $P_1=(-\mu,0)$, $P_2=(1-\mu,0)$ fixed (`src/core/cr3bp.js`) | Inertial 2D frame; free barycenter (`src/simulation.js`) | Tiers 1–2 stay in the rotating frame; Tier 3 maps inertial primary states into an instantaneous pulsating-rotating frame. |
| **Units & Scaling** | Normalized: $G(m_1+m_2)=1$, $L=1$, $\omega=1$; physical units via `unitsOf()` (`src/core/units.js`) | Arbitrary world units: $G, c, \alpha, \epsilon, m_1, m_2$ (`src/presets.js`) | Express speed of light in CR3BP velocity units: $c_{\text{norm}} = c_{\text{phys}} / v^*$ where $v^* = \sqrt{GM/L}$. |
| **Singularity Handling** | Unsoftened $1/r^2$ + collision radii $R_1, R_2$ + Sundman time $dt/ds = g(r_1, r_2)$ (`src/core/variational.js`) | Plummer softening $r^2 + \epsilon^2$ (`epsilon = 1.2–2.0`) (`src/physics.js`) | **Set $\epsilon = 0$** in `slingshot-field`; Plummer softening causes spurious precession that masks true 1PN effects. Use $R_k \ge R_{S,k} = 2m_k/c^2$. |
| **Integrator** | Adaptive 5th-order Dormand–Prince (`Dopri5`, FSAL, `rtol=1e-11`) + Illinois event polish (`src/core/dopri5.js`, `encounter.js`) | Fixed-step RK4 or Velocity Verlet (`src/simulation.js`) | Keep `Dopri5` + Sundman regularization for the test particle; use `Simulation` (or adaptive RK) only for Tier 3 primary generation. |
| **Variational / Tangent Map** | 21-D augmented ODE: 4-D state + 16-D STM $\Phi$ + physical time $t$ (`src/core/variational.js`) | None (single trajectory + perihelion meter) | Velocity-dependent and retarded forces add $\partial \dot{\mathbf{v}}/\partial \mathbf{v}$ and $\nabla \Delta t_k$ terms to the $4\times 4$ Jacobian $J(\mathbf{s})$. |
| **Parallelism & Memory** | Embarrassingly parallel tile sweep across `WorkerPool` (`src/compute/workerPool.js`), $165\,N^2$ bytes | Single-threaded main loop; 4096-sample `StateHistory` ring buffer per body (`src/history.js`) | Tiers 1–2 remain stateless per pixel; Tier 3 shares a flat `Float64Array` primary trajectory table read-only across workers. |

### Physical Scale of $c_{\text{norm}}$ Across Systems

In `slingshot-field`'s normalized units (`src/core/units.js`), the unit velocity is $v^* = \sqrt{GM/L}$. Thus the dimensionless speed of light is $c_{\text{norm}} = c_{\text{phys}} / v^*$, and the post-Newtonian parameter is $\beta_*^2 = (v^*/c_{\text{phys}})^2 = c_{\text{norm}}^{-2}$:

| System | $v^* = \sqrt{GM/L}$ [km/s] | $c_{\text{norm}} = c/v^*$ | $\beta_* = 1/c_{\text{norm}}$ | 1PN Scale $\beta_*^2$ | Visibility in Slingshot Field |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Earth–Moon** (`systems.js`) | $1.025$ | $2.93 \times 10^5$ | $3.4 \times 10^{-6}$ | $1.2 \times 10^{-11}$ | Below `Float32` storage; needs differential map or lowered $c$ |
| **Sun–Jupiter** (`systems.js`) | $13.06$ | $2.30 \times 10^4$ | $4.4 \times 10^{-5}$ | $1.9 \times 10^{-9}$ | Subtle; visible in high-precision $\Delta E_{\text{rel}} - \Delta E_{\text{Newt}}$ |
| **Sun–Earth** (`systems.js`) | $29.78$ | $1.01 \times 10^4$ | $9.9 \times 10^{-5}$ | $9.9 \times 10^{-9}$ | Subtle; measurable near chaotic separatrix ridges |
| **Double Neutron Star** (e.g. PSR J0737–3039, $P\approx 2.45\text{ h}$) | $\sim 600$ | $\sim 500$ | $2.0 \times 10^{-3}$ | $4.0 \times 10^{-6}$ | Measurable precession & shifted $L$-point necks |
| **Compact Binary / Sgr A* + BH** ($L \sim 20\text{–}100\,R_S$) | $3\times 10^4\text{–}6\times 10^4$ | $5\text{–}10$ | $0.1\text{–}0.2$ | $0.01\text{–}0.04$ | Dramatic manifold restructuring, strong bending & plunge |
| **Exaggerated Toy-$c$** (`physics/gravity` presets) | Tunable | $3\text{–}30$ | $0.03\text{–}0.33$ | $10^{-3}\text{–}0.11$ | Immediately visible in interactive real-time sliders |

---

## 3. Mathematical Formulation

### 3.1 Tier 1: Autonomous Retarded + Phenomenological Relativistic CR3BP

#### Exact Reduction of the Light-Cone Equation in the Rotating Frame

A remarkable simplification occurs when porting `physics/gravity`'s retarded-time solver (`solveRetardedPosition` in `physics/gravity/src/physics.js`) to the circular restricted three-body problem.

In the inertial frame, primaries $P_1$ ($m_1 = 1-\mu$, $x_1 = -\mu$) and $P_2$ ($m_2 = \mu$, $x_2 = 1-\mu$) move along exact circles:
$$\mathbf{r}_{k,I}(t) = R(t)\,\mathbf{p}_k, \qquad \mathbf{p}_k = (x_k, 0)^\top, \qquad R(t) = \begin{pmatrix} \cos t & -\sin t \\ \sin t & \cos t \end{pmatrix}.$$

Let a test particle sit at synodic position $\mathbf{r} = (x, y)^\top$ at time $t$, so its inertial position is $\mathbf{r}_I(t) = R(t)\mathbf{r}$. A gravitational signal emitted by primary $k$ at retarded time $t_{\text{ret},k} = t - \Delta t_k$ ($\Delta t_k \ge 0$) arrives at the test particle at time $t$ iff:
$$c\,\Delta t_k = \left\|\mathbf{r}_I(t) - \mathbf{r}_{k,I}(t - \Delta t_k)\right\| = \left\|R(t)\mathbf{r} - R(t - \Delta t_k)\mathbf{p}_k\right\|.$$

Because $R(t)$ is an orthogonal rotation, factoring out $R(t)$ **eliminates $t$ completely**:
$$c\,\Delta t_k = \left\|\mathbf{r} - R(-\Delta t_k)\mathbf{p}_k\right\| = \sqrt{(x - x_k \cos\Delta t_k)^2 + (y + x_k \sin\Delta t_k)^2}.$$

This yields an **autonomous scalar light-cone equation** in the rotating frame for each primary $k \in \{1, 2\}$:
$$F_k(\Delta t_k; x, y) \equiv c\,\Delta t_k - \left\|\mathbf{r} - \mathbf{q}_k(\Delta t_k)\right\| = 0, \qquad \mathbf{q}_k(\Delta t) = \begin{pmatrix} x_k \cos\Delta t \\ -x_k \sin\Delta t \end{pmatrix}.$$

Let $\mathbf{d}_k = \mathbf{r} - \mathbf{q}_k(\Delta t_k)$ be the vector from the retarded primary to the test particle, $d_k = \|\mathbf{d}_k\| = c\,\Delta t_k$, $\hat{\mathbf{d}}_k = \mathbf{d}_k / d_k$, and let
$$\mathbf{w}_k(\Delta t_k) = R(-\Delta t_k)\begin{pmatrix} 0 \\ x_k \end{pmatrix} = \begin{pmatrix} x_k \sin\Delta t_k \\ x_k \cos\Delta t_k \end{pmatrix}$$
be primary $k$'s inertial velocity at $t_{\text{ret},k}$ expressed in the instantaneous rotating axes at time $t$. Since $d\mathbf{q}_k/d(\Delta t) = -\mathbf{w}_k(\Delta t)$, the derivative of $F_k$ is:
$$\frac{\partial F_k}{\partial \Delta t_k} = c - \hat{\mathbf{d}}_k \cdot \mathbf{w}_k(\Delta t_k).$$

**Consequences of this identity:**

1. **Existence and uniqueness:** Whenever the primaries are subluminal ($c > \max(\mu, 1-\mu)$, always true for $c > 1$), $\partial F_k / \partial \Delta t_k \ge c - |x_k| > 0$ everywhere. Therefore, for every $(x, y) \in \mathbb{R}^2$, there exists a **unique** retarded delay $\Delta t_k(x, y) \ge 0$.
2. **No history buffer & no $t = 0$ startup artifact:** Unlike `physics/gravity`'s `StateHistory`, which cannot interpolate before $t = 0$ and requires 4096 stored samples per body, the circular primaries' entire past history is known analytically.
3. **Quadratic Newton–Raphson convergence:** Starting from $\Delta t_k^{(0)} = \|\mathbf{r} - \mathbf{p}_k\| / c$, Newton–Raphson
   $$\Delta t_k^{(n+1)} = \Delta t_k^{(n)} - \frac{c\,\Delta t_k^{(n)} - d_k^{(n)}}{c - \hat{\mathbf{d}}_k^{(n)} \cdot \mathbf{w}_k(\Delta t_k^{(n)})}$$
   converges to machine precision ($10^{-15}$) in 2–4 iterations for $c \ge 3$ (compared to 6 fixed-point iterations in `physics/gravity`).
4. **Exact implicit gradient (for the 21-D variational STM):** Differentiating $F_k(\Delta t_k(x,y); x, y) = 0$ with respect to $\mathbf{r}$ gives the classic Liénard–Wiechert denominator:
   $$\nabla_{\mathbf{r}} \Delta t_k = \frac{\hat{\mathbf{d}}_k}{c - \hat{\mathbf{d}}_k \cdot \mathbf{w}_k(\Delta t_k)}.$$

#### Porting `physics/gravity`'s Force Law into the Rotating Frame

In the instantaneous rotating axes at time $t$, the test particle's inertial velocity is $\mathbf{v}_I = (\dot{x} - y,\ \dot{y} + x)^\top$. For each primary $k \in \{1, 2\}$ with mass $m_k \in \{1-\mu, \mu\}$, let $\mathbf{n}_k = -\hat{\mathbf{d}}_k = (\mathbf{q}_k - \mathbf{r}) / d_k$ be the unit vector pointing from the test particle toward the retarded primary (matching `d = sub(posB, posA)` in `physics/gravity/src/physics.js:57`), and let $\mathbf{v}_{\text{rel},k} = \mathbf{v}_I - \mathbf{w}_k(\Delta t_k)$, $v_k^2 = \|\mathbf{v}_{\text{rel},k}\|^2$, and $v_{r,k} = \mathbf{v}_{\text{rel},k} \cdot \mathbf{n}_k$.

The inertial acceleration due to primary $k$ ported directly from `computeAcceleration()` (`physics/gravity/src/physics.js:79-117`) is:
$$\mathbf{a}_{k,\text{Newt}} = \frac{m_k}{d_k^2}\,\mathbf{n}_k,$$
$$\mathbf{a}_{k,\text{corr}} = \alpha\,\frac{m_k}{c^2 d_k^2}\left[\left(\frac{4 m_k}{d_k} - v_k^2 + 4 v_{r,k}^2\right)\mathbf{n}_k + 4 v_{r,k}\,\mathbf{v}_{\text{rel},k}\right],$$
$$\mathbf{a}_{k,I} = \left(1 + \frac{\alpha}{2}(\gamma(\mathbf{v}_I) - 1)\right)\left(\mathbf{a}_{k,\text{Newt}} + \mathbf{a}_{k,\text{corr}}\right), \qquad \gamma(\mathbf{v}_I) = \left(1 - \frac{\|\mathbf{v}_I\|^2}{c^2}\right)^{-1/2}.$$

Transforming back to the rotating frame adds the standard Coriolis and centrifugal terms:
$$\ddot{x} = 2\dot{y} + x + a_{1,Ix} + a_{2,Ix}, \qquad \ddot{y} = -2\dot{x} + y + a_{1,Iy} + a_{2,Iy}.$$

> [!NOTE]
> **Subtlety in `physics/gravity`'s `relativisticCorrection()`:** In exact 1PN Schwarzschild/isotropic coordinates for a test particle around a single mass $m$, the acceleration is $\frac{m}{c^2 r^2}\big[(4\frac{m}{r} - v^2)\mathbf{n} + 4(\mathbf{v}\cdot\mathbf{n})\mathbf{v}\big]$—without the $+4 v_r^2 \mathbf{n}$ term and without the $1 + \frac{\alpha}{2}(\gamma - 1)$ prefactor. Keeping a flag (`exact1PNTestTerm` vs. `gravityCompat`) lets users reproduce `physics/gravity` bit-for-bit *or* use the exact 1PN test-particle coefficient.

---

### 3.2 Tier 2: Conservative 1PN CR3BP (Exact Relativistic Jacobi Integral)

Because Tier 1 evaluates a central force at the retarded position, it introduces $O(v/c)$ gravitational aberration that breaks energy and Jacobi conservation. For physically faithful relativistic astrodynamics where the **Jacobi-slider and zero-velocity-neck paradigm of `slingshot-field` remains exact**, Tier 2 implements the standard **1PN Circular Restricted Three-Body Problem** (Brumberg 1972; Maindl & Dvorak 1994; Huang & Wu 2014).

#### 1PN Primary Mean Motion

In harmonic/isotropic coordinates, two primaries of masses $m_1 = 1-\mu$ and $m_2 = \mu$ on a circular orbit of separation $L = 1$ orbit at the 1PN-corrected angular frequency:
$$\omega_{\text{1PN}} = 1 + \frac{\nu - 3}{2 c^2} + O(c^{-4}), \qquad \nu = \mu(1 - \mu).$$

#### 1PN Equations of Motion and Conserved Jacobi Integral

Let $U = \frac{1-\mu}{r_1} + \frac{\mu}{r_2}$ be the instantaneous Newtonian gravitational potential, $\Omega_{\text{1PN}}(x, y) = \frac{1}{2}\omega_{\text{1PN}}^2(x^2+y^2) + U$, and $v_I^2 = (\dot{x} - \omega_{\text{1PN}} y)^2 + (\dot{y} + \omega_{\text{1PN}} x)^2$. The 1PN test-particle Lagrangian in the co-rotating frame is (Brumberg 1972; Contopoulos 1976):
$$\mathcal{L}_{\text{1PN}} = \frac{1}{2}v_I^2 + U + \frac{1}{c^2}\left[\frac{1}{8}v_I^4 + \frac{3}{2} U v_I^2 - \frac{1}{2}U^2 + \mathcal{L}_{\text{cross}}(\mathbf{r}, \dot{\mathbf{r}})\right],$$
where $\mathcal{L}_{\text{cross}}$ contains the gravitomagnetic frame-dragging / primary-velocity coupling terms:
$$\mathcal{L}_{\text{cross}} = \frac{1-\mu}{r_1}\left(\frac{1}{2}v_1^2 - \frac{7}{2}\mathbf{v}_I\cdot\mathbf{v}_1 - \frac{1}{2}(\hat{\mathbf{r}}_1\cdot\mathbf{v}_I)(\hat{\mathbf{r}}_1\cdot\mathbf{v}_1)\right) + \frac{\mu}{r_2}\left(\frac{1}{2}v_2^2 - \frac{7}{2}\mathbf{v}_I\cdot\mathbf{v}_2 - \frac{1}{2}(\hat{\mathbf{r}}_2\cdot\mathbf{v}_I)(\hat{\mathbf{r}}_2\cdot\mathbf{v}_2)\right) - \frac{\mu(1-\mu)}{2}\left(\frac{1}{r_1} + \frac{1}{r_2}\right),$$
with $\mathbf{v}_1 = (0, -\mu\omega_{\text{1PN}})^\top$, $\mathbf{v}_2 = (0, (1-\mu)\omega_{\text{1PN}})^\top$, and $\hat{\mathbf{r}}_k = (\mathbf{r} - \mathbf{p}_k)/r_k$.

Because $\partial \mathcal{L}_{\text{1PN}} / \partial t = 0$, the Euler–Lagrange equations $\frac{d}{dt}\frac{\partial \mathcal{L}_{\text{1PN}}}{\partial \dot{\mathbf{r}}} = \frac{\partial \mathcal{L}_{\text{1PN}}}{\partial \mathbf{r}}$ conserve the **exact 1PN Jacobi integral**:
$$C_{\text{1PN}}(\mathbf{s}) = -2\left(\dot{\mathbf{r}}\cdot\frac{\partial \mathcal{L}_{\text{1PN}}}{\partial \dot{\mathbf{r}}} - \mathcal{L}_{\text{1PN}}\right) = 2\Omega_{\text{1PN}} - |\mathbf{v}_R|^2 + \frac{1}{c^2}\delta C_{\text{1PN}}(\mathbf{r}, \dot{\mathbf{r}}).$$

**What Tier 2 preserves from `slingshot-field`:**

- **Exact manifold reduction:** Fixing $C_{\text{1PN}}$ on $\Sigma$ reduces the 4-D phase space to the exact 2-D encounter sheet $(\alpha, \beta)$. Solving $C_{\text{1PN}}(\mathbf{r}_{\text{in}}(\alpha), v(\cos\beta\,\hat{\mathbf{n}} + \sin\beta\,\hat{\mathbf{t}})) = C$ for $v > 0$ requires only 2–3 Newton steps starting from the Newtonian seed $v_0 = \sqrt{2\Omega_{\text{1PN}} - C}$.
- **Exact zero-velocity curves & Lagrange necks:** Setting $\dot{x} = \dot{y} = 0$ defines the exact 1PN zero-velocity boundary $C_{\text{1PN}}(x, y, 0, 0) = C$, and solving $\nabla \Omega_{\text{eff,1PN}} = \mathbf{0}$ yields the 1PN-shifted Lagrange points $L_1\text{–}L_5$ and their critical constants $C_{L_1}\text{–}C_{L_5}$.
- **Exact honesty check:** `jacobiDrift` $= |C_{\text{1PN}}(\mathbf{s}_{\text{out}}) - C_{\text{1PN}}(\mathbf{s}_{\text{in}})|$ and $|\Delta E_{\text{1PN}} - \omega_{\text{1PN}}\Delta h_{\text{1PN}}|$ remain pure numerical integration diagnostics!
- **Exact time-reversal symmetry:** $(x, y, \dot{x}, \dot{y}, t) \mapsto (x, -y, -\dot{x}, \dot{y}, -t)$ remains a symmetry of the equations of motion.

---

### 3.3 Tier 3: Coupled 2+1 Relativistic Binary (`physics/gravity` + `slingshot-field`)

In Tier 3, the two primaries are no longer constrained to a circular orbit—they are evolved directly by `physics/gravity/src/simulation.js` (`Simulation` + `Body` + `StateHistory`), producing a precessing, eccentric, or inspiraling binary $(\mathbf{r}_1(t), \mathbf{r}_2(t))$.

```mermaid
flowchart LR
    P["Stage 1: Primary Evolution<br/>physics/gravity Simulation<br/>(t ∈ [−Δt_max, T])"] --> H["Shared Read-Only Primary Table<br/>Float64Array (t, r₁, v₁, r₂, v₂)<br/>+ Hermite Interpolator"]
    H --> W["Stage 2: Parallel Worker Pool<br/>slingshot-field WorkerPool<br/>(N × N encounter manifold at epoch t₀)"]
    W --> M["Stage 3: Pulsating-Rotating Frame<br/>& Manifold Field Extraction<br/>(ΔE, A, FTLE, Jacobi Drift)"]
```

To connect `slingshot-field`'s encounter circle $\Sigma$ and visual overlays to a moving, non-circular binary:

1. **Pre-history warm-up:** Integrate the two-body `Simulation` backward (or run a lead-in of duration $\Delta t_{\text{warm}} \ge L_{\max}/c$) before epoch $t_0$ so that `StateHistory` covers all retarded times $t_{\text{ret}} < t_0$ without clamping to `oldest()`.
2. **Instantaneous pulsating-rotating frame:** Define the instantaneous separation $L(t) = \|\mathbf{r}_2(t) - \mathbf{r}_1(t)\|$, barycenter $\mathbf{r}_{\text{cm}}(t) = (1-\mu)\mathbf{r}_1(t) + \mu\mathbf{r}_2(t)$, and phase angle $\theta(t) = \operatorname{atan2}(y_2 - y_1, x_2 - x_1)$. At encounter epoch $t_0$, seed $\Sigma$ around $P_2(t_0)$ in the instantaneous co-rotating axes, integrate the test particle in the **inertial frame** using `physics/gravity/src/physics.js:computeAcceleration()` against both primary histories, and project back to the pulsating-rotating frame for exit detection on $\|\mathbf{r}(t) - \mathbf{r}_2(t)\| = \rho L(t)$ and visualization.
3. **New manifold dimension (epoch $t_0$):** Because the binary precesses and breathes radially, the encounter sheet $(\alpha, \beta)$ now depends on the **launch epoch $t_0$** (e.g., primary pericenter vs. apocenter)—opening a natural animation / time-sweep axis!

---

## 4. What Breaks, What Shifts, and What New Physics Emerges

### 4.1 Symmetry Breaking & Lagrange-Point Drift

| Property | Newtonian CR3BP | Tier 2 (Conservative 1PN) | Tier 1 (Retarded Aberration) |
| :--- | :--- | :--- | :--- |
| **Time-reversal $(y, \dot{x}, t) \to (-y, -\dot{x}, -t)$** | Exact | Exact | **Broken** ($O(v/c)$ aberration) |
| **Collinear $L_1, L_2, L_3$** | On $y = 0$ | On $y = 0$, shifted by $O(1/c^2)$ | **Shifted off $y = 0$** (trailing $-y$ drift) |
| **Triangular $L_4, L_5$** | Equilateral $(\frac{1}{2}-\mu, \pm\frac{\sqrt{3}}{2})$ | Symmetric across $x$-axis, slightly non-equilateral | **$L_4 / L_5$ asymmetry** (different radial & angular shifts) |
| **Routh stability ($\mu_c \approx 0.03852$)** | Classic $\frac{1}{2}(1 - \sqrt{23/27})$ | Decreases with $1/c^2$ (destabilizing) | Modified by non-conservative damping/anti-damping |
| **$\Delta E = \Delta h$ identity** | Exact (`errEH` $\approx 0$) | Exact in 1PN ($\Delta E_{\text{1PN}} = \omega_{\text{1PN}}\Delta h_{\text{1PN}}$) | **Violated** (`errEH` measures non-conservative work) |
| **Encounter sheet $\Delta E$ antisymmetry** | $(\alpha, \beta) \leftrightarrow (2\pi-\alpha, -\beta)$ | Preserved | **Broken** (leading vs. trailing flyby bias) |

### 4.2 Relativistic Slingshot & Patched-Conic Extension

In `experiments/slingshot-field/src/core/patchedConic.js`, the Newtonian two-body reference computes the Rutherford deflection angle
$$\delta_{\text{pc}} = \operatorname{sgn}\!\big((\mathbf{r}_{\text{in}} - \mathbf{c})\times\mathbf{u}\big)\cdot 2\arcsin\!\left(\frac{1}{\sqrt{1 + b^2 u^4 / m_c^2}}\right)$$
and boosts velocities via Galilean addition $\mathbf{v}_{\text{out,pc}} = R(\delta_{\text{pc}})(\mathbf{v}_{I,\text{in}} - \mathbf{V}_P) + \mathbf{V}_P$.

With relativistic mechanics, two physically distinct corrections enter the reference model:

1. **Enhanced relativistic deflection:** At 1PN order, a hyperbolic flyby with periapsis $r_p$ (or impact parameter $b$) deflects by an extra angle
   $$\Delta\delta_{\text{1PN}} \approx \frac{m_c}{c^2 b}\left(4 + \frac{2 m_c}{b u^2}\dots\right) \xrightarrow{u \to c} \frac{4 m_c}{c^2 b}$$
   recovering Einstein's light-bending limit at high speeds and significantly tightening close-periapsis slingshots near compact bodies.
2. **Relativistic velocity addition (Lorentz boost):** Boosting between the barycentric frame and the moving primary frame ($\mathbf{V}_P = (0, c_x)^\top$) via Lorentz transformations rather than Galilean addition modifies the maximum achievable slingshot energy gain $\Delta E$ and enforces the causal speed limit $\|\mathbf{v}_{I,\text{out}}\| < c$.

### 4.3 New Observable Fields for the Encounter Sheet

Extending `F` in `src/core/grid.js` (currently 35 float32 fields per sample) with a small set of relativistic/retarded diagnostics unlocks direct visual inspection of the new physics:

| New Field | Definition | Physical Meaning |
| :--- | :--- | :--- |
| `dC` (signed `jacobiDrift`) | $C(\mathbf{s}_{\text{out}}) - C(\mathbf{s}_{\text{in}})$ | In Tier 1/3, maps **where** retardation/binary evolution injects or extracts Jacobi energy (turns a former error check into a primary science layer). |
| `maxBeta` | $\max_{t \in [0, \tau]} \|\mathbf{v}_I(t)\| / c$ | Peak relativistic speed reached during the flyby (identifies strong-field corridors). |
| `maxDelay` | $\max_{t \in [0, \tau]} \max(\Delta t_1, \Delta t_2)$ | Peak gravitational light-travel delay experienced during the encounter. |
| `dE_diff` | $\Delta E_{\text{rel}} - \Delta E_{\text{Newt}}$ | Differential layer (via paired baseline run) isolating the pure relativistic/retarded perturbation even at large $c_{\text{norm}}$. |
| `precession` | Accumulated periapsis advance (multi-pass / captured) | Connects directly to `physics/gravity`'s perihelion precession meter (`_updatePrecession()`). |

---

## 5. Numerical & Algorithmic Challenges

### 5.1 Variational Equations & the 21-D State Transition Matrix (STM)

In Newtonian CR3BP (`src/core/variational.js`), the physical-time Jacobian $J(\mathbf{s}) = \partial \mathbf{f} / \partial \mathbf{s}$ has a simple velocity block $\begin{pmatrix} 0 & 2 \\ -2 & 0 \end{pmatrix}$ and a symmetric position Hessian $\nabla^2 \Omega$.

In Tiers 1 and 2, the acceleration $\mathbf{a}(\mathbf{r}, \mathbf{v})$ depends on **both position and velocity**, so the lower half of $J(\mathbf{s})$ becomes fully dense:
$$J(\mathbf{s}) = \begin{pmatrix} 0 & I_2 \\ \frac{\partial \mathbf{a}}{\partial \mathbf{r}} & \frac{\partial \mathbf{a}}{\partial \mathbf{v}} \end{pmatrix}.$$

Two practical strategies for computing $J(\mathbf{s})$:

1. **Analytic Jacobian (production target):**
   - In Tier 1, apply the chain rule through $\nabla_{\mathbf{r}} \Delta t_k = \hat{\mathbf{d}}_k / (c - \hat{\mathbf{d}}_k \cdot \mathbf{w}_k)$, yielding exact derivatives of $\mathbf{q}_k(\Delta t_k)$, $\mathbf{w}_k(\Delta t_k)$, $d_k = c\,\Delta t_k$, $\mathbf{a}_{k,\text{corr}}$, and $\gamma(\mathbf{v}_I)$.
   - In Tier 2, differentiate the explicit 1PN acceleration analytically.
2. **Central-difference / complex-step Jacobian (fast verification & Tier 3 fallback):**
   - Perturb each of the 4 state components by $\delta = 10^{-7}$ (8 RHS evaluations per stage) to assemble $J(\mathbf{s})$ automatically for any force model—ideal for unit-testing the analytic Jacobian to $10^{-10}$ and supporting arbitrary Tier 3 force laws without hand-deriving 16 partial derivatives.

### 5.2 Integrator, Sundman Regularization & Horizon Plunge

- **Sundman regularization still works cleanly:** Because `makeAugRhs` multiplies the entire 21-D physical-time RHS by $g(r_1, r_2) = \frac{r_1}{r_1 + \varepsilon_1}\frac{r_2}{r_2 + \varepsilon_2}$ and tracks $dt/ds = g$, the physical-time STM $\Phi(t)$ and event times $\tau$ remain exact for any autonomous or time-dependent RHS (in Tier 3, $t = y[20]$ is passed directly into the primary history lookup).
- **Replace `GAMMA_CAP` silent clamping with physical plunge:** `physics/gravity/src/physics.js:3` clamps $v/c \le 0.9999$ so $\gamma$ stays finite. In `slingshot-field`, silent clamping would corrupt STM derivatives and energy conservation. Instead:
  - Enforce a minimum collision/horizon radius $R_k \ge \max(R_{k,\text{body}},\ 2 m_k / c^2)$ (or $6 m_k / c^2$ for an optional ISCO cutoff in compact-object presets).
  - If $\|\mathbf{v}_I\| \ge 0.95\,c$ during a step, classify the trajectory as `COLLISION` (or a new `PLUNGE` / `SUPERLUMINAL` diagnostic flag) rather than silently clamping.
- **Step-size underflow guard:** Add an explicit `h < 1e-14` guard in `encounter.js:propagate()` (matching `ship.js`), since strong $1/c^2$ velocity-dependent terms can stiffen near-horizon orbits.

### 5.3 Performance & Memory Impact

| Component | Newtonian Baseline | Tier 1 (Analytic Retarded) | Tier 2 (1PN Conservative) | Tier 3 (Coupled 2+1) |
| :--- | :--- | :--- | :--- | :--- |
| **RHS cost / stage** | ~126 FLOPs, 2 `sqrt` | ~300–450 FLOPs (2–4 Newton iters × 2 primaries) | ~350 FLOPs, 2 `sqrt` | ~600 FLOPs + binary search in `StateHistory` |
| **Relative runtime ($N=128$)** | $1.0\times$ | $\sim 2.0\text{–}3.0\times$ | $\sim 2.0\text{–}2.5\times$ | $\sim 3.5\text{–}5.0\times$ |
| **Extra worker memory** | $0$ | $0$ | $0$ | ~320 KB for 10,000-sample primary table |
| **Determinism** | 100% deterministic | 100% deterministic | 100% deterministic | 100% deterministic |

---

## 6. Proposed Architecture & Module Integration

Rather than duplicating `physics/gravity` or breaking Newtonian CR3BP performance, introduce a clean **force-model strategy layer** inside `experiments/slingshot-field/src/core/` (with a shared/ported history interpolator from `physics/gravity/src/history.js`):

```text
experiments/slingshot-field/src/
├── core/
│   ├── cr3bp.js              # Existing Newtonian CR3BP (unchanged fast path when c = ∞)
│   ├── retarded.js           # [NEW] Tier 1: autonomous rotating-frame light-cone Newton solver
│   │                         #       + physics/gravity force port + analytic/FD Jacobian
│   ├── pn1.js                # [NEW] Tier 2: conservative 1PN CR3BP (ω_1PN, L_1PN, C_1PN, EOM, seed)
│   ├── primaryHistory.js     # [NEW] Tier 3: flat Float64Array Hermite history (adapted from
│   │                         #       physics/gravity/src/history.js & simulation.js)
│   ├── physicsModel.js       # [NEW] Unified interface: { rhs4, jacobian4, jacobi, seed,
│   │                         #       lagrangePoints, energy, angMom, isConservative }
│   ├── variational.js        # Updated makeAugRhs(p) delegating to physicsModel
│   ├── encounter.js          # Updated propagate() with horizon/beta checks + signed dC
│   ├── fields.js             # Updated computeFields() with dC, maxBeta, maxDelay
│   └── patchedConic.js       # Optional 1PN deflection + Lorentz-boost reference
├── config/
│   ├── systems.js            # Add compact-object presets (doubleNeutronStar, compactBH, toyRelativistic)
│   └── defaults.js           # Add physicsMode ('newtonian' | 'retarded' | 'pn1' | 'coupled'),
│                             #     cNorm (Infinity), alpha (0), retard (true)
└── ui/
    └── panels.js             # Add "Relativistic / Retarded" collapsible control section:
                              #   Model selector, c slider (log scale), α slider, Retardation toggle
```

### Fast-Path Preservation

When `physicsMode === 'newtonian'` (or `c === Infinity`), `makeAugRhs` dispatches directly to the existing zero-overhead Newtonian `cr3bp.js` code path—guaranteeing **zero regression** in speed or bit-for-bit reproducibility for existing `slingshot-field` workflows, CLI scripts, and unit tests.

---

## 7. Phased Implementation & Validation Plan

### Phase 1: Tier 1 Autonomous Retarded + $\alpha$-1PN Engine

1. Implement `src/core/retarded.js` with the exact rotating-frame Newton–Raphson light-cone solver, `physics/gravity` force law (`alpha`, `c`, `retard` toggle), and central-difference + analytic $4\times 4$ Jacobian.
2. Wire `physicsModel.js` into `variational.js`, `encounter.js`, and `fields.js`, adding `dC`, `maxBeta`, and `maxDelay`.
3. **Validation tests:**
   - $c \to \infty$ (e.g., $c = 10^{12}$) matches Newtonian `cr3bp.js` to $< 10^{-12}$ on state, STM, and all 35 fields.
   - Light-cone residual $|c\,\Delta t_k - \|\mathbf{r} - \mathbf{q}_k(\Delta t_k)\|| < 10^{-14}$ across random $(x, y)$ and $c \in [2, 10^4]$.
   - Finite-difference vs. analytic STM check $\max|\Phi_{\text{analytic}} - \Phi_{\text{FD}}| < 10^{-7}$.
   - Single-body equivalence test: with $\mu \to 0$ and inertial-frame comparison, reproduce `physics/gravity/src/physics.js:computeAcceleration()` to machine precision.

### Phase 2: Tier 2 Conservative 1PN CR3BP & Shifted Lagrange Points

1. Implement `src/core/pn1.js` with $\omega_{\text{1PN}}$, 1PN equations of motion, exact $C_{\text{1PN}}$, 1PN Newton-seeded `seed()`, and 1PN `lagrangePoints()`.
2. **Validation tests:**
   - Conservation of $C_{\text{1PN}}$ to $< 10^{-11}$ over $T = 20$ at $c_{\text{norm}} = 10$ and $c_{\text{norm}} = 50$.
   - Exact time-reversal symmetry check on the encounter manifold: $\Delta E_{\text{1PN}}(\alpha, \beta) = -\Delta E_{\text{1PN}}(2\pi-\alpha, -\beta)$ up to exit-mapping duality.
   - Verify 1PN shifts of $L_1\text{–}L_5$ against published benchmark formulas (Maindl & Dvorak 1994; Bhatnagar & Hallan 1998).

### Phase 3: UI Controls, Presets, CLI Sweeps & Tier 3 Coupled Binary

1. Add compact-object presets (`doubleNeutronStar`, `compactBH`, `toyRelativistic`) and the Relativistic/Retarded panel to `index.html` and `src/ui/panels.js`, plus a "Retarded Ghosts" overlay in `physicalView.js` showing where $P_1$ and $P_2$ *appeared* to be at $t_{\text{ret}}$ (echoing `physics/gravity`'s `_retardedCache` visual cue!).
2. Extend `tools/cli.mjs` with `--physics`, `--c-norm`, and `--alpha` flags so parameter sweeps over $c_{\text{norm}}$ can run headlessly and generate differential comparison figures.
3. Implement Tier 3 (`primaryHistory.js`) by pre-integrating `physics/gravity`'s `Simulation` into a flat `Float64Array` table and exposing an epoch slider $t_0$ for scattering off precessing/inspiraling binaries.

---

## 8. Research & Exploration Questions Enabled by the Combination

1. **Aberration vs. 1PN in Global Scattering:** Holding $c_{\text{norm}}$ fixed (e.g., $c_{\text{norm}} = 10$), how do the encounter-sheet FTLE ridges and optimal slingshot peaks differ between *pure retardation* (Tier 1, $\alpha=0$), *retarded + EIH* (Tier 1, $\alpha=1$), and *conservative 1PN* (Tier 2)?
2. **Asymmetry of Leading vs. Trailing Flybys:** In Tier 1, does gravitational aberration systematically boost prograde-leading flybys at the expense of trailing flybys, and how does the peak Jacobi drift $\max|dC|$ scale with $1/c$?
3. **Fractal Basin Boundaries Under 1PN Precession:** How does the fractal dimension / uncertain fraction of the multi-pass exit/capture boundary near the $L_1/L_2$ necks evolve as $c_{\text{norm}}$ decreases from $\infty$ toward $5$?
4. **Relativistic Gravity-Assist Efficiency:** Near a compact binary, does the 1PN deflection enhancement increase the maximum fractional energy gain $\Delta E / E$ beyond the Newtonian patched-conic ceiling, or does horizon plunge ($R_S = 2m_2/c^2$) cut off the highest-gain corridor first?
5. **Epoch Dependence in Precessing Binaries (Tier 3):** When the primary pair itself executes a `physics/gravity` rosette orbit, how dramatically do the slingshot sweet spots migrate between binary pericenter and apocenter?

---

## References (Code & Literature)

- **Codebase:**
  - `experiments/slingshot-field/docs/algorithm-and-math.md` — Newtonian CR3BP formulation, 21-D Sundman-regularized STM, and field definitions.
  - `experiments/slingshot-field/src/core/{cr3bp,variational,encounter,fields,patchedConic,units}.js` — Core propagation and manifold extraction.
  - `physics/gravity/src/{physics,history,simulation,presets}.js` — Retarded-time fixed-point solver, cubic-Hermite `StateHistory`, and phenomenological EIH-style corrections.
- **Literature:**
  - Laplace, P.-S. (1805), *Traité de Mécanique Céleste*, Book X, Ch. 7 (speed of gravity and orbital aberration).
  - Brumberg, V. A. (1972), *Relativistic Celestial Mechanics*, Nauka / Adam Hilger (1PN restricted three-body problem).
  - Maindl, T. I. & Dvorak, R. (1994), "On the dynamics of the relativistic restricted three-body problem", *Astronomy & Astrophysics*, 290, 335–339.
  - Bhatnagar, K. B. & Hallan, P. P. (1998), "Existence and stability of $L_{4,5}$ in the relativistic restricted three-body problem", *Celestial Mechanics and Dynamical Astronomy*, 69, 271–281.
  - Carlip, S. (2000), "Aberration and the speed of gravity", *Physics Letters A*, 267, 81–87.
  - Huang, G. & Wu, X. (2014), "Dynamics of the post-Newtonian circular restricted three-body problem with compact objects", *Physical Review D*, 89, 124034.
