# Narrated Demo Series Plan: Slingshot Field

> **Series Goal:** Six Playwright-automated narrated episodes (`demo/series/`) guiding viewers from the rotating CR3BP encounter manifold through Jacobi Hill necks, FTLE/Hessian refinement, powered Spaceship navigation, 3D potential relief, and Lagrange-point fractal separatrices—with every screenshot linked to its live configuration.

---

## Episode Overview

| Episode | Slug | Focus & Phenomena Covered | Recipes Featured | Report & Video |
| :--- | :--- | :--- | :--- | :--- |
| **Episode 1** | `01-encounter-overview` | Rotating CR3BP frame, encounter circle $\Sigma$, $\Delta E$ lobes, and trajectory picking (**P1**) | `R1` | [Watch Episode 1](../../demo/series/01-encounter-overview/index.html) |
| **Episode 2** | `02-jacobi-and-systems` | Sweeping Jacobi $C$ across $L_1/L_2/L_3$ necks and comparing Earth–Moon, Sun–Jupiter, Sun–Earth (**P2**, **P3**, **P4**) | `R1`, `R2`, `R3`, `R4` | [Watch Episode 2](../../demo/series/02-jacobi-and-systems/index.html) |
| **Episode 3** | `03-manifold-layers-and-refinement` | Outcome $\ell$, Hessian curvature, FTLE $\sigma$, $A$-glyphs, and $\times 3$ zoom refinement (**P1**, **P2**) | `R1`, `R2` | [Watch Episode 3](../../demo/series/03-manifold-layers-and-refinement/index.html) |
| **Episode 4** | `04-spaceship-navigation` | Powered Spaceship burn manifold $(t_b, \theta)$, Pareto leverage corridors, and sequential burns (**P5**, **P6**) | `R5`, `R6` | [Watch Episode 4](../../demo/series/04-spaceship-navigation/index.html) |
| **Episode 5** | `05-frames-3d-relief-and-themes` | Inertial vs. rotating frames, 3D effective potential relief $\Omega(x, y)$, and visual themes | `R1` | [Watch Episode 5](../../demo/series/05-frames-3d-relief-and-themes/index.html) |
| **Episode 6** | `06-l-point-orbit-and-fractals` | Lagrange-point saddle dynamics and multi-pass fractal boundary structure (**P4**) | `R4` | [Watch Episode 6](../../demo/series/06-l-point-orbit-and-fractals/index.html) |

---

## Running & Regenerating the Series

From `Math/experiments/slingshot-field/e2e/`:

```bash
# Fast report regeneration (preserves existing video.mp4, updates screenshots + live config links)
npm run demo:series:fast

# Full narrated video + subtitle + HTML report render
npm run demo:series
```
