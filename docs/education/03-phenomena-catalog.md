# Phenomena Catalog: Slingshot Field

> **Grounded in CLI Evidence:** Every phenomenon below (`P1`–`P6`) maps directly to a verified configuration in [recipes.json](./recipes.json) and [paper.md](../paper.md), with clickable live links into the interactive CR3BP laboratory.

---

## 1. Phenomena Overview Matrix

| ID & Name | Regime Category | Key Parameters | Visual Signature | Core Concept Illustrated | Live Link & Lab |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P1: Earth–Moon L2-Open Atlas** | Low-FTLE slingshot corridors | `earthMoon, C=3.09215, N=128, dE` | Broad red/blue $\Delta E$ lobes separated by crisp collision bands | High-gain gravity assists live off chaotic FTLE ridges ($\rho_s = -0.295$) | [Launch R1](../../index.html?autoplay=1#sys=earthMoon&C=3.092150&N=128&T=20&layer=dE) · [Lab 1](./04-ui-experiments.md#lab-1-finding-high-gain-low-sensitivity-corridors) |
| **P2: Orientation-Reversing Neck** | Three-body phase transition | `earthMoon, C=3.1669, showGlyph=1` | Red orientation-flipped $A$-glyph ellipses dominating the open neck | $\det A \le 0$ ($57.4\%$) driven by exit-time sensitivity $\partial\tau/\partial\mathbf{v}$ | [Launch R2](../../index.html?autoplay=1#sys=earthMoon&C=3.166900&N=96&T=20&layer=dE&showGlyph=1) · [Lab 2](./04-ui-experiments.md#lab-2-watching-the-hill-neck-flip-velocity-orientation) |
| **P3: High-Energy Patched-Conic Limit** | Two-body asymptotic regime | `sunJupiter, C=2.86, N=96, dE` | Clean, smooth hyperbolic flyby bands; zero red orientation flips | $\det A_{\text{pc}} \equiv +1$ theorem and $\operatorname{RMSE} \propto \mu^{0.642}$ scaling | [Launch R3](../../index.html?autoplay=1#sys=sunJupiter&C=2.860000&N=96&T=20&layer=dE) · [Lab 3](./04-ui-experiments.md#lab-3-patched-conic-limit-vs-hill-neck-breakdown) |
| **P4: Sun–Earth Neck Amplification** | Small-$\mu$ chaotic transport | `sunEarth, C=3.00045, layer=ftle` | Razor-sharp white FTLE separatrices braiding multi-pass tunnels | $16.6\times$ patched-conic breakdown across $L_1/L_2$ necks | [Launch R4](../../index.html?autoplay=1#sys=sunEarth&C=3.000450&N=96&T=20&layer=ftle) · [Lab 3](./04-ui-experiments.md#lab-3-patched-conic-limit-vs-hill-neck-breakdown) |
| **P5: Powered Burn Pareto Frontier** | Mission-design optimization | `earthMoon, ship, p1cross, dv=0.05` | Distinct red acceleration bands along grazing burn windows $(t_b, \theta)$ | 18 non-dominated $(\sigma_{\text{FTLE}}, L_g)$ impulsive burn windows | [Launch R5](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p1cross&shipDv=0.05&T=15&N=96&layer=dE) · [Lab 4](./04-ui-experiments.md#lab-4-powered-swing-bys-and-gravitational-leverage) |
| **P6: Extreme Gravitational Leverage** | Invariant-manifold trigger | `earthMoon, ship, p2orbit, dv=0.005` | Thin, high-contrast leverage filaments unlocking lunar escape | Tiny burns achieve $216.7\times$ coast leverage ($L_g \propto \lvert\Delta v\rvert^{-0.984}$) | [Launch R6](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p2orbit&shipDv=0.005&T=15&N=64&layer=dE) · [Lab 4](./04-ui-experiments.md#lab-4-powered-swing-bys-and-gravitational-leverage) |

---

## 2. Detailed Phenomenon Profiles

### P1: Earth–Moon L2-Open Encounter Atlas & Low-FTLE Corridors

- **What You See:** With the Manifold window open (`M`), the `L4 ΔE (= Δh)` layer displays broad red acceleration lobes and blue braking lobes sliced by narrow dark collision bands and braided multi-pass edges. Clicking inside a broad red lobe traces a clean, single-pass lunar swing-by on the physical canvas.
- **Live Configuration (`R1`):** [Launch R1 in Slingshot Field](../../index.html?autoplay=1#sys=earthMoon&C=3.092150&N=128&T=20&layer=dE)
- **Quantitative Signature:** At $N = 192^2$ (`l2open`), $|\Delta E|$ is significantly *anti-correlated* with $\sigma_{\text{FTLE}}$ across all three systems (Earth–Moon $\rho_s = -0.295$, Sun–Jupiter $-0.188$, Sun–Earth $-0.219$), with $16.8\%$ of Earth–Moon top-decile $|\Delta E|$ exits sitting below the 60th percentile of FTLE.
- **Why It Happens:** Chaotic FTLE ridges mark invariant-manifold separatrices where trajectories linger near $L_1$/$L_2$ saddles; maximum single-pass energy transfer instead occurs on clean close approaches deep inside direct-exit basins.
- **Nearby Regimes:** Switch the manifold layer to `L8 FTLE σ` and `L7 Hessian signature` to verify that $\Delta E$ peaks sit away from the brightest white FTLE ridges.

---

### P2: Orientation-Reversing Velocity Map Near the L2 Neck

- **What You See:** Raising Jacobi $C$ to `3.1669` (just below $C_{L_2} = 3.1722$) narrows the gold zero-velocity curve around $P_2$ into tight $L_1$/$L_2$ throats. Enabling `A glyphs` overlays blue and red ellipses on the manifold—more than half of all valid exits turn **red** ($\det A \le 0$).
- **Live Configuration (`R2`):** [Launch R2 in Slingshot Field](../../index.html?autoplay=1#sys=earthMoon&C=3.166900&N=96&T=20&layer=dE&showGlyph=1)
- **Quantitative Signature:** `fracFlip` climbs from $16.2\%$ at $C = 2.9321$ to **$57.4\%$** at $C = 3.1669$. Ablating the exit-time sensitivity term $\partial\tau/\partial\mathbf{v}$ cuts the mean flip fraction across 13 Jacobi levels by **$42.9\%$** ($34.3\% \to 19.6\%$, reaching $91.8\%$ at low $C$).
- **Why It Happens:** Classical two-body patched conics satisfy $\det A_{\text{pc}} \equiv +1$ identically. In the CR3BP, varying entry velocity changes the flight time $\tau$ spent inside the rotating frame, coupling $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}$ into $A$ and reversing orientation across the Hill neck.
- **Nearby Regimes:** Lower $C$ toward `2.93` to watch the red ellipses recede, or raise $C$ past $C_{L_1} = 3.1883$ to watch the forbidden region seal off the encounter circle completely.

---

### P3: Sun–Jupiter High-Energy Patched-Conic Limit

- **What You See:** Switching to `Sun–Jupiter` at high energy (`C = 2.86`, well below $C_{L_3}$) opens the entire plane with no zero-velocity walls. The $\Delta E$ manifold becomes smooth and regular, closely matching classical two-body hyperbolic gravity-assist intuition.
- **Live Configuration (`R3`):** [Launch R3 in Slingshot Field](../../index.html?autoplay=1#sys=sunJupiter&C=2.860000&N=96&T=20&layer=dE)
- **Quantitative Signature:** Across seven mass ratios $\mu \in [3\times 10^{-6}, 5\times 10^{-2}]$ at high energy, patched-conic error follows $\operatorname{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}}) \propto \mu^{0.642}$ ($R^2 = 0.9996$, near the Hill-limit $\mu^{2/3}$) and `fracFlip = 0.00%` for all $\mu \le 9.54 \times 10^{-4}$.
- **Why It Happens:** Fast trajectories cross Jupiter's Hill sphere so rapidly that solar perturbation during the encounter is tiny, validating the patched-conic approximation and its $\det A_{\text{pc}} \equiv +1$ invariance.
- **Nearby Regimes:** Raise $C$ up to `l2open` in `Sun–Jupiter` or switch to **P4** (`Sun–Earth`) to see how abruptly the patched-conic approximation collapses near the Hill necks.

---

### P4: Sun–Earth Neck Amplification & FTLE Separatrices

- **What You See:** In the `Sun–Earth` system ($\mu = 3.00 \times 10^{-6}$) right across the open $L_2$ neck (`C = 3.00045`), switching to `L8 FTLE σ` reveals luminous, razor-sharp fractal separatrices weaving around the tiny Earth Hill sphere. Clicking near a bright ridge launches a delicate multi-pass trajectory winding through the $L_1$/$L_2$ portals.
- **Live Configuration (`R4`):** [Launch R4 in Slingshot Field](../../index.html?autoplay=1#sys=sunEarth&C=3.000450&N=96&T=20&layer=ftle)
- **Quantitative Signature:** Crossing into the neck-open regime amplifies patched-conic RMSE by **$16.6\times$** (from `6.76e-4` to `1.12e-2`), jumps `fracFlip` from `0.00%` to `49.12%`, and preserves **$23.0\%$** of top-decile $|\Delta E|$ exits in low-FTLE basins.
- **Why It Happens:** Even though Earth's mass ratio is tiny, low-energy trajectories linger near the $L_1$/$L_2$ saddle manifolds long enough for Sun and Earth gravity to compete on equal footing.
- **Nearby Regimes:** Zoom into a fractal FTLE braid on the manifold and click **Refine** ($\times 3$ resolution) to resolve nested multi-pass sub-bands.

---

### P5: Powered Burn Manifold Pareto Frontier (`p1cross`)

- **What You See:** In **Spaceship mode** on the Earth–Moon `p1cross` orbit ($|\Delta v| = 0.05$), the physical canvas shows the spacecraft's baseline coasting orbit grazing the Moon's Hill sphere, while the manifold maps burn time $t_b$ (horizontal) vs. burn angle $\theta$ (vertical). Bright red streaks reveal exact firing windows that send the ship into a high-energy lunar slingshot.
- **Live Configuration (`R5`):** [Launch R5 in Slingshot Field](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p1cross&shipDv=0.05&T=15&N=96&layer=dE)
- **Quantitative Signature:** At $|\Delta v| = 0.05$, `p1cross` achieves $\max L_g = 16.66\times$ with **18 non-dominated $(\sigma_{\text{FTLE}}, L_g)$ Pareto-optimal burns** offering large energy gains at navigable sensitivity ($\sigma_{\text{FTLE}} < 0.5$).
- **Why It Happens:** A small impulsive burn fired well before lunar encounter shifts the spacecraft's phasing into an accelerating lunar swing-by, multiplying the burn's direct kinetic energy by three-body gravitational leverage.
- **Nearby Regimes:** Toggle **Inertial frame** in the physical view to watch the Moon sweep past and accelerate the spacecraft in real inertial coordinates.

---

### P6: Extreme Gravitational Leverage Trigger (`p2orbit`)

- **What You See:** Switch `Ship preset` to `p2orbit` (a circular lunar orbit at $0.4\,r_H$) and reduce `|Δv|` to a tiny `0.005`. Narrow, intense ribbons appear on the burn manifold: clicking one fires a whisper-small impulse that threads the spacecraft out through the Hill neck into a dramatic multi-body energy gain.
- **Live Configuration (`R6`):** [Launch R6 in Slingshot Field](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p2orbit&shipDv=0.005&T=15&N=64&layer=dE)
- **Quantitative Signature:** Peak gravitational leverage reaches **$216.65\times$** on `p2orbit` (and $147.09\times$ on `p1cross`) at $|\Delta v| = 0.005$, scaling inversely as $\max L_g \propto |\Delta v|^{-0.984}$ ($R^2 = 0.985$).
- **Why It Happens:** Near an invariant-manifold boundary, the coasting energy delivered by a lunar swing-by is $O(1)$ regardless of how tiny the triggering impulse $|\Delta v|$ is—so the leverage ratio $L_g = \Delta E_{\text{coast}} / |\Delta v|$ grows nearly as $1/|\Delta v|$.
- **Nearby Regimes:** Compare `p2orbit`, `p1cross`, and `p1outer` at $|\Delta v| = 0.01$ to see how orbital proximity to the $L_1$/$L_2$ portals controls peak leverage.
