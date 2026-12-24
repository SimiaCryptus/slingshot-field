# Slingshot Field — Momentum-Exchange Fields in the Rotating Three-Body Frame

An interactive dynamical-systems laboratory that maps *every possible gravitational slingshot* at once across the planar Circular Restricted Three-Body Problem (CR3BP), unifying gravity-assist energy exchange, local velocity-exchange operators, chaotic FTLE separatrices, and powered spacecraft burn manifolds.

---

## What You're Seeing (Quick Visual Guide)

- **Main Canvas (Physical View):** The rotating (synodic) frame of two orbiting primaries $P_1$ (left, mass $1-\mu$) and $P_2$ (right, mass $\mu$), showing effective-potential contours (`L0`), the five Lagrange points $L_1\text{–}L_5$, the gold zero-velocity curve and shaded forbidden zone (`L1`), the encounter circle $\Sigma$ around $P_2$, and a color-coded **$\Delta E$ ring** (**red** = energy gain, **blue** = energy loss).
- **Opt-In Manifold Window (`M` or `◫ Manifold`):** A 2-D map over all entry states $(\alpha, \beta)$ on $\Sigma$ (Encounter mode) or all impulsive burns $(t_b, \theta)$ along an orbit (Spaceship mode). Switch between 18 scalar layers—including outcome basins (`L3`), inertial energy exchange $\Delta E = \Delta h$ (`L4`), Hessian curvature (`L7`), and crossing-corrected FTLE chaos ridges (`L8`)—plus quiver, gradient-streamline, and velocity-operator ellipse (`A glyphs`) overlays.
- **Live Trajectory Coupling:** Click (or `Ctrl + Hover`) any pixel on the manifold to integrate and trace its exact orbit in the physical view, switch to **Inertial frame** to see the true speed change, or toggle **3D relief** to orbit the gravity wells and Lagrange saddles in 3-D.
- **HUD Telemetry & Progressive Refinement:** The top bar tracks live grid computation; inside the Manifold window, **`Refine`** triples resolution ($\times 3$ up to $4096^2$) while reusing prior samples, and **`Refine view`** locks a high-resolution patch to any zoomed-in region.

---

## Try These First (3 Signature Recipes)

| Recipe | Exact UI Settings | What to Watch For |
| :--- | :--- | :--- |
| **1. Open the Hill Necks** | `System → Preset`: `Earth–Moon` · `Jacobi presets`: step `L1 closed` → `L1 open` → `L2 open` → `L3 open` · `Visuals`: toggle `3D relief (elevation)` | Watch the gold zero-velocity curve open first at $L_1$, then $L_2$, then $L_3$, transforming a sealed forbidden zone into sweeping red/blue slingshot lobes. |
| **2. Slingshots vs. Chaos Ridges** | `System`: `Earth–Moon`, `L2 open` · Open Manifold (`M`) · Compare `Layer`: `L4 ΔE (= Δh)` + `∇ΔE streams` vs. `L8 FTLE σ` · Enable `A glyphs` | Notice that the strongest coherent $\lvert\Delta E\rvert$ lobes sit *away* from the brightest white chaotic FTLE ridges, while red orientation-reversing `A` ellipses ($\det A \le 0$) mark pure 3-body regions. |
| **3. High-Leverage Powered Swing-By** | `System → Mode`: `Spaceship` · `Field → Start orbit`: `P1 orbit grazing the Hill sphere of P2` (`p1cross`) · `\|Δv\|`: `0.05` (then `0.01`) · Click a bright red peak and press `Navigate` | Open `Field → Journey Log` to see `from gravity` dwarf `from burns`—small burns timed near manifold gateways trigger $16\times\text{–}147\times$ gravitational energy leverage. |

---

## How It Works (Intuition & Core Math)

In a frame rotating with the two primaries ($m_1 + m_2 = 1$, separation $L = 1$, angular speed $\omega = 1$), a spacecraft moves in the effective potential $\Omega(x, y)$ while conserving the **Jacobi constant** $C$:

$$\Omega(x, y) = \frac{1}{2}(x^2 + y^2) + \frac{1-\mu}{r_1} + \frac{\mu}{r_2}, \qquad C = 2\Omega(x, y) - (\dot{x}^2 + \dot{y}^2)$$

Because $C = -2(E - h)$, every ballistic encounter satisfies the exact identity $\Delta E = \Delta h$—inertial energy gained equals angular momentum gained—giving a built-in per-trajectory accuracy check ($|\Delta E - \Delta h| \lesssim 10^{-10}$).

For every pixel on the 2-D entry manifold $\Sigma_{\text{in}}$ (or powered burn manifold), a Sundman-regularized Dormand–Prince 5(4) integrator evolves the 4-D state alongside its $4\times 4$ state-transition matrix $\Phi$ (21 ODEs total). From the crossing-corrected map differential $D\Phi$, the engine extracts the analytic energy gradient $\nabla_\xi \Delta E$, crossing-corrected FTLE $\sigma$, normalized energy sensitivity $\kappa_E$, and the **local linearized velocity-exchange operator**:

$$A = \frac{\partial \mathbf{v}_{I,\text{out}}}{\partial \mathbf{v}_{I,\text{in}}} = Q(\delta_{\text{eff}})\,S$$

Because classical two-body patched conics are strictly orientation-preserving ($\det A_{\text{pc}} \equiv +1$), any region with $\det A \le 0$ (red glyphs) is an intrinsic three-body signature. For gentle intuition and 5 guided browser labs, see [docs/education/01-background.md](docs/education/01-background.md); for exact equations and code mapping, see [docs/algorithm-and-math.md](docs/algorithm-and-math.md).

---

## Working Results & Key Findings

A deterministic 102-run headless study across Earth–Moon, Sun–Jupiter, and Sun–Earth (Suites S1–S6, `float64`, max Jacobi drift $\le 4.03 \times 10^{-10}$) evaluated four pre-registered hypotheses in [docs/paper.md](docs/paper.md) and [results/research-agenda/report.html](results/research-agenda/report.html):

- **H1 — Energy vs. FTLE Co-Location (Partial / Nuanced):** Across all three systems at $C_{\text{l2open}}$ ($N = 192^2$), $|\Delta E|$ is significantly *anti-correlated* with $\sigma_{\text{FTLE}}$ (Spearman $\rho_s = -0.295$ Earth–Moon, $-0.188$ Sun–Jupiter, $-0.219$ Sun–Earth; all 95% block-bootstrap CIs strictly negative). Top-decile $|\Delta E|$ exits sit inside low-FTLE ($< \text{p60}$) corridors $16.8\%$, $12.7\%$, and $23.0\%$ of the time.
- **H2 — Three-Body Orientation Reversals $\det A \le 0$ (Confirmed):** Proven absent in patched conics ($\det A_{\text{pc}} \equiv +1$), the orientation-reversing fraction climbs from $16.2\%$ at $C = C_{L_3} - 0.08$ to $57.4\%$ near $C_{L_2}$. Ablating the exit-time sensitivity term $\partial\tau / \partial\mathbf{v}_{R,\text{in}}$ reduces mean `fracFlip` by **$42.9\%$** ($34.3\% \to 19.6\%$, up to $91.8\%$ below $C_{L_2} - 0.07$).
- **H3 — Mass-Ratio Patched-Conic Scaling (Confirmed):** At high energy, $\operatorname{RMSE}(\Delta E_{\text{CR3BP}} - \Delta E_{\text{pc}}) \propto \mu^{0.642}$ ($R^2 = 0.9996$, close to Hill-limit $\mu^{2/3}$) with `fracFlip` $= 0.00\%$ for $\mu \le 9.54\times 10^{-4}$. Across the open $L_1/L_2$ neck, three-body gravity amplifies patched-conic error by up to **$16.6\times$** at Sun–Earth scale while `fracFlip` jumps to $\approx 47\%\text{–}49\%$.
- **H4 — Powered Burn-Manifold Leverage (Confirmed):** In Spaceship mode, peak gravitational leverage $L_g = \Delta E_{\text{coast}} / |\Delta v|$ scales as $L_g \propto |\Delta v|^{-0.984}$ ($R^2 = 0.985$), reaching **$147.1\times$** (`p1cross`) and **$216.7\times$** (`p2orbit`) at $|\Delta v| = 0.005$, with 18 Pareto-optimal $(\sigma_{\text{FTLE}}, L_g)$ burns on `p1cross` ($|\Delta v| = 0.05$).

![Four-panel encounter field atlas for Earth-Moon at L2 open showing outcome basins, inertial energy exchange, Hessian curvature signature, and crossing-corrected FTLE ridges](results/research-agenda/figures/fig1-atlas-encounter.webp)

*Figure 1 (Suite S1): High-resolution ($256^2$) Earth–Moon encounter atlas at $C_{\text{l2open}}$, showing broad smooth $|\Delta E|$ lobes sitting away from the brightest chaotic FTLE separatrices.*

![Neck-transition phase diagram and operator-flip ablation across 21 Jacobi levels in the Earth-Moon system](results/research-agenda/figures/fig3-neck-phase.webp)

*Figure 2 (Suites S2 & S4): Outcome fractions and orientation-reversing fraction ($\det A \le 0$) across $C_{L_3} - 0.08$ to $C_{L_1} + 0.02$, demonstrating the $42.9\%$ drop in orientation flips when exit-time sensitivity $\partial\tau/\partial\mathbf{v}$ is ablated.*

---

## Documentation & Exploration Map

| Resource | Depth | Description |
| :--- | :--- | :--- |
| [Background & Learning Guide](docs/education/01-background.md) | Layer 1 (5–15 min) | Intuition, Visual Vocabulary, Control Panel Decoder, gentle math, and 5 Predict → Observe → Explain browser labs |
| [Narrated Demo Video Series](demo/series/index.html) | Layer 1 (Visual) | Multi-episode narrated Playwright walkthroughs and screenshot gallery |
| [Algorithm & Math Spec](docs/algorithm-and-math.md) | Layer 2 (Technical) | Complete CR3BP equations, 21-D Sundman-regularized variational ODEs, symbol table, and code-to-theory mapping |
| [Prior & Related Work](docs/prior-work.md) | Layer 2 (Literature) | Verified celestial-mechanics and LCS/FTLE bibliography, comparative matrix, and novelty positioning |
| [Headless CLI Plan](docs/cli-plan.md) | Layer 2 (Tooling) | Deterministic Node.js CLI architecture, parameter schema, and verification design |
| [Research Agenda](docs/research-agenda.md) | Layer 3 (Design) | Pre-registered hypotheses (H1–H4), sweep suites S1–S6, and statistical methodology |
| [Research Paper](docs/paper.md) | Layer 3 (Results) | Full manuscript synthesizing all 102 headless runs, proofs, tables, and 8 figures |
| [Automated Experimental Report](results/research-agenda/report.html) | Layer 3 (Data) | Self-contained HTML report backed by [results.json](results/research-agenda/results.json) |
| [Relativistic Extension Notes](docs/relativistic-time-delayed-extension.md) | Layer 3 (Extension) | Theoretical design notes for retarded / relativistic momentum-exchange extensions |
| [Mathematical Glossary](../../glossary/index.html) | Reference | Site-wide 15-domain mathematical terminology dictionary |
| Design Scratchpads ([idea.md](idea.md), [plan.md](plan.md)) | Historical | Original brainstorm and architectural notes (see [algorithm-and-math.md §6](docs/algorithm-and-math.md#6-implementation-notes--discrepancies) for code divergences) |

---

## Running Locally & Headless CLI

Slingshot Field is a zero-build pure ES-module web application and deterministic Node.js CLI:

```bash
# Serve the Math collection locally and open /experiments/slingshot-field/
npx http-server -p 8080

# Verify conservation laws (Jacobi drift, |ΔE - Δh|, and DΦ finite-difference check)
node experiments/slingshot-field/tools/cli.mjs verify --system earthMoon --cPreset l2open --N 64

# Run a single encounter or spaceship sweep and inspect JSON metrics
node experiments/slingshot-field/tools/cli.mjs run --system earthMoon --cPreset l2open --N 128

# Reproduce the full 102-run research paper dataset and figures (~3 min)
node experiments/slingshot-field/tools/run-research-agenda.mjs
```
