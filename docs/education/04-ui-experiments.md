# Hands-On UI Experiments: Slingshot Field

> **How to use these labs:** Each lab follows **Predict → Observe → Explain → Go Further** and opens directly to a verified live configuration. Press `M` (or click **◫ Manifold**) to toggle the 2-D encounter/burn manifold window alongside the physical trajectory canvas.

---

## Lab 1: Finding High-Gain, Low-Sensitivity Corridors

**Start here:** [Launch R1 (Earth–Moon L2-Open)](../../index.html?autoplay=1#sys=earthMoon&C=3.092150&N=128&T=20&layer=dE)

1. **Predict:** To get the largest gravity-assist energy boost $|\Delta E|$, do you need to aim right onto a chaotic white FTLE ridge, or can you find maximum gain inside a smooth, predictable basin?
2. **Observe:** Open the Manifold window (`M`). Click inside the center of a broad red lobe on `L4 ΔE (= Δh)`, note the clean single-pass trajectory and $\Delta E$ readout, then switch the layer dropdown to `L8 FTLE σ`. Notice where your cursor sits relative to the bright white chaotic ridges.
3. **Explain:** Across Earth–Moon, Sun–Jupiter, and Sun–Earth, $|\Delta E|$ is negatively correlated with $\sigma_{\text{FTLE}}$ ($\rho_s \in [-0.295, -0.188]$). Chaotic ridges separate multi-pass captures, whereas robust high-gain flybys sit inside smooth direct-exit basins.
4. **Go Further:** Switch to `L7 Hessian signature` to see local maxima (red) and saddles (green) of $\Delta E$, and toggle **Inertial frame** on the physical canvas to watch the Moon's orbital velocity physically sling the spacecraft forward.

---

## Lab 2: Watching the Hill Neck Flip Velocity Orientation

**Start here:** [Launch R2 (Earth–Moon Near L2 Neck)](../../index.html?autoplay=1#sys=earthMoon&C=3.166900&N=96&T=20&layer=dE&showGlyph=1)

1. **Predict:** In two-body patched conics, the velocity-exchange Jacobian always preserves orientation ($\det A_{\text{pc}} \equiv +1$, blue ellipses). What happens to the fraction of red orientation-reversing ellipses ($\det A \le 0$) as you tighten the Hill neck by raising Jacobi $C$?
2. **Observe:** Open the Manifold window (`M`) with `A glyphs` checked. Count the mix of red and blue ellipses at `C = 3.1669`, then drag `Jacobi C` downward toward `2.95` and recompute. Watch the gold zero-velocity walls pull back and the red orientation-reversing glyphs recede.
3. **Explain:** Near the Hill neck, small entry perturbations shift exit time $\tau$ inside the rotating frame, injecting $(\boldsymbol{\omega}\times\mathbf{w}_{\text{out}})\otimes\partial\tau/\partial\mathbf{v}$ into $A$ and flipping $\det A \le 0$ across $57.4\%$ of exits.
4. **Go Further:** Enable **3D relief** in the Display tab to inspect the inverted effective potential $\Omega(x, y)$ and literally see the $L_1$ and $L_2$ saddle passes closing as $C$ rises.

---

## Lab 3: Patched-Conic Limit vs. Hill-Neck Breakdown

**Start here:** [Launch R3 (Sun–Jupiter High Energy)](../../index.html?autoplay=1#sys=sunJupiter&C=2.860000&N=96&T=20&layer=dE)

1. **Predict:** Sun–Earth has a mass ratio $\mu = 3 \times 10^{-6}$—over $300\times$ smaller than Sun–Jupiter. Does that mean patched conics are always more accurate in Sun–Earth?
2. **Observe:** Inspect the smooth, clean `dE` manifold of high-energy Sun–Jupiter (`R3`), then open [Launch R4 (Sun–Earth Neck)](../../index.html?autoplay=1#sys=sunEarth&C=3.000450&N=96&T=20&layer=ftle). Zoom into a bright fractal FTLE filament around Earth's Hill sphere and click to trace a multi-pass orbit.
3. **Explain:** At high energy, patched-conic RMSE shrinks cleanly as $\mu^{0.642}$ ($R^2 = 0.9996$) with `fracFlip = 0%`. Across the open $L_1/L_2$ neck, however, slow trajectories linger in three-body balance—amplifying patched-conic error by $16.6\times$ and jumping `fracFlip` to $49.1\%$.
4. **Go Further:** While zoomed into a Sun–Earth FTLE braid, click **Refine** to trigger $\times 3$ sub-grid refinement and watch nested multi-pass ribbons sharpen.

---

## Lab 4: Powered Swing-Bys and Gravitational Leverage

**Start here:** [Launch R5 (Spaceship p1cross, Δv=0.05)](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p1cross&shipDv=0.05&T=15&N=96&layer=dE)

1. **Predict:** If you cut your rocket burn impulse $|\Delta v|$ by $10\times$ (from `0.05` down to `0.005`), does your gravitational leverage ratio $L_g = \Delta E_{\text{coast}} / |\Delta v|$ shrink, stay constant, or skyrocket?
2. **Observe:** Click a bright red streak on the `p1cross` burn manifold (`R5`) to watch a small burn redirect the orbit into a lunar assist. Then open [Launch R6 (Spaceship p2orbit, Δv=0.005)](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p2orbit&shipDv=0.005&T=15&N=64&layer=dE) and inspect the narrow, ultra-high-leverage filaments.
3. **Explain:** Because a tiny burn timed near an invariant-manifold portal can still trigger a full $O(1)$ lunar swing-by, peak leverage scales nearly inversely with burn size ($L_g \propto |\Delta v|^{-0.984}$, reaching $216.7\times$ at $|\Delta v| = 0.005$).
4. **Go Further:** In Spaceship mode, click **Apply burn** on a chosen manifold cell to commit the maneuver and plan a second sequential burn along the resulting new orbit.
