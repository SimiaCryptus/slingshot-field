# CLI & Discovery Log: Slingshot Field

> **Reproducibility Anchor:** Every phenomenon in [03-phenomena-catalog.md](./03-phenomena-catalog.md) and every entry in [recipes.json](./recipes.json) was verified via `tools/cli.mjs` (Sundman-regularized 21-D Dormand–Prince 5(4) variational integrator, 102 `float64` runs across Suites S1–S6 in [paper.md](../paper.md)).

---

## 1. Headless CLI Quick Reference

All commands run from `Math/experiments/slingshot-field/`:

```bash
# Verify Jacobi conservation, |ΔE - Δh| identity, STM-vs-FD parity, and all curated recipes
node tools/cli.mjs verify --recipes docs/education/recipes.json

# Compute an Earth-Moon L2-open encounter manifold grid
node tools/cli.mjs run --system earthMoon --C l2open --N 128 --T 20

# Run directly from a share URL or cognotik-math-config/v1 JSON envelope
node tools/cli.mjs run --config "#sys=sunEarth&C=3.000450&N=64&T=20"

# Compute a powered Spaceship burn manifold
node tools/cli.mjs run --system earthMoon --mode ship --ship-preset p1cross --ship-dv 0.05 --N 96 --T 15

# Trace a single encounter trajectory and emit its time series
node tools/cli.mjs trajectory --system earthMoon --C l2open --alpha 3.14159 --beta 0.2

# Render pure-Node 2-D diagnostic layers (dE, outcome, ftle, hessian, deltaEff, kappaE)
node tools/cli.mjs render --system earthMoon --C l2open --N 256 --layers dE,outcome,ftle
```

---

## 2. Discovery Methodology & Sweep Summary

Six automated suites (102 runs, `float64`, `rtol = 1e-11`) mapped encounter dynamics, operator orientation reversals, patched-conic scaling, and powered burn leverage:

| Suite | Target | Design & Grid | Key Finding |
| :--- | :--- | :--- | :--- |
| **S1 (Validation & Atlas)** | Conservation & STM parity | 3 systems $\times$ `{l2open, l3open}` ($N=64$) + Earth–Moon $N=256$ atlas | Max Jacobi drift $\le 4.03 \times 10^{-10}$; $\lvert\Delta E - \Delta h\rvert \le 2.01 \times 10^{-10}$; $D\Phi$ matches FD to $10^{-7}\text{–}10^{-4}$. |
| **S2 (Neck Phase & H1)** | Phase diagram & H1 co-location | Earth–Moon 21 $C$-levels ($N=96$) + 3 systems `l2open` ($N=192$) | $\lvert\Delta E\rvert$ is anti-correlated with $\sigma_{\text{FTLE}}$ ($\rho_s \in [-0.295, -0.188]$); high-gain low-FTLE corridors persist in all 3 systems. |
| **S4 (Operator Ablation)** | H2 ($\det A \le 0$ mechanism) | Earth–Moon 13 $C$-levels $\times$ `ablateDtau` $\in \{\text{false}, \text{true}\}$ | Ablating exit-time coupling $\partial\tau/\partial\mathbf{v}$ cuts mean `fracFlip` by $42.9\%$ ($34.3\% \to 19.6\%$, up to $91.8\%$ at low $C$). |
| **S3 (Scaling & Conv.)** | H3 ($\mu$-scaling), $T$/$N$ conv. | 7 $\mu \in [3\times 10^{-6}, 5\times 10^{-2}]$ $\times$ `{highE, neck}` | High-energy patched-conic $\operatorname{RMSE} \propto \mu^{0.642}$ ($R^2 = 0.9996$); open-neck amplification reaches $16.6\times$ at $\mu = 3\times 10^{-6}$. |
| **S5 (Powered Burn)** | H4 (Leverage & Pareto) | `p1cross`, `p2orbit`, `p1outer` $\times$ 5 $\lvert\Delta v\rvert \in [0.005, 0.1]$ | Peak leverage reaches $216.7\times$ (`p2orbit`) and $147.1\times$ (`p1cross`), scaling as $\lvert\Delta v\rvert^{-0.984}$ ($R^2 = 0.985$), with 18 Pareto burns. |
| **S6 (Robustness)** | $k_{\text{far}}$ & Sundman $\varepsilon_2$ | Earth–Moon `l2open`, $k_{\text{far}} \in \{1.5..5\}$, $\varepsilon_2 \in \{0..0.2\}$ | Identical outcome classification across all $k_{\text{far}}$; Jacobi drift stays $\le 6.6 \times 10^{-11}$ across all $\varepsilon_2$. |

---

## 3. Confirmed Recipe Catalog

All six canonical configurations are stored in [recipes.json](./recipes.json) and verified by `node tools/cli.mjs verify --recipes docs/education/recipes.json`:

| Recipe ID | Phenomenon | Key Parameters | Quantitative Signature | Live Experiment |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | [P1: Earth–Moon L2-Open Atlas](./03-phenomena-catalog.md#p1-earthmoon-l2-open-encounter-atlas--low-ftle-corridors) | `earthMoon, encounter, C=3.09215, N=128, dE` | $\rho_s = -0.295$, $16.8\%$ top-decile $\lvert\Delta E\rvert$ below p60 FTLE | [Launch R1](../../index.html?autoplay=1#sys=earthMoon&C=3.092150&N=128&T=20&layer=dE) |
| **R2** | [P2: Orientation-Reversing Neck](./03-phenomena-catalog.md#p2-orientation-reversing-velocity-map-near-the-l2-neck) | `earthMoon, encounter, C=3.1669, showGlyph=1` | `fracFlip` $= 57.4\%$; ablation cuts flips by $42.9\%$ | [Launch R2](../../index.html?autoplay=1#sys=earthMoon&C=3.166900&N=96&T=20&layer=dE&showGlyph=1) |
| **R3** | [P3: High-Energy Patched-Conic Limit](./03-phenomena-catalog.md#p3-sunjupiter-high-energy-patched-conic-limit) | `sunJupiter, encounter, C=2.86, N=96, dE` | `fracFlip` $= 0.00\%$, $\operatorname{RMSE} \propto \mu^{0.642}$ ($R^2 = 0.9996$) | [Launch R3](../../index.html?autoplay=1#sys=sunJupiter&C=2.860000&N=96&T=20&layer=dE) |
| **R4** | [P4: Sun–Earth Neck Amplification](./03-phenomena-catalog.md#p4-sunearth-neck-amplification--ftle-separatrices) | `sunEarth, encounter, C=3.00045, layer=ftle` | $16.6\times$ RMSE jump, `fracFlip` $= 49.1\%$, $23.0\%$ low-FTLE gain | [Launch R4](../../index.html?autoplay=1#sys=sunEarth&C=3.000450&N=96&T=20&layer=ftle) |
| **R5** | [P5: Powered Burn Pareto Frontier](./03-phenomena-catalog.md#p5-powered-burn-manifold-pareto-frontier-p1cross) | `earthMoon, ship, p1cross, dv=0.05, T=15` | 18 Pareto-optimal burns, $\max L_g = 16.66\times$ | [Launch R5](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p1cross&shipDv=0.05&T=15&N=96&layer=dE) |
| **R6** | [P6: Extreme Gravitational Leverage](./03-phenomena-catalog.md#p6-extreme-gravitational-leverage-trigger-p2orbit) | `earthMoon, ship, p2orbit, dv=0.005, T=15` | $\max L_g = 216.65\times$, $L_g \propto \lvert\Delta v\rvert^{-0.984}$ ($R^2 = 0.985$) | [Launch R6](../../index.html?autoplay=1#sys=earthMoon&mode=ship&shipPreset=p2orbit&shipDv=0.005&T=15&N=64&layer=dE) |
