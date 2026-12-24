# Background & Learning Guide: Slingshot Field

> **Who this guide is for:** Curious readers, students, and engineers who want to build deep visual and mathematical intuition for gravitational slingshots in the three-body problem—before diving into the full variational equations in [algorithm-and-math.md](../algorithm-and-math.md) or the empirical results in [paper.md](../paper.md).
>
> **Prerequisites:** Basic 2-D vectors (dot product, rotation) and derivatives. Every celestial-mechanics and dynamical-systems term is introduced inline and linked to the site-wide [Mathematical Glossary](../../../../glossary/index.html).

---

## 1. Intuition & Mental Model

### How a Planet Gives a Spacecraft "Free" Energy

Imagine bouncing a tennis ball off the front of a moving train. To a passenger sitting on the train, the ball simply reverses direction at the same speed it arrived—no energy was gained or lost in the train's frame. Yet to an observer standing on the platform, the ball leaves dramatically faster than it came in, stealing a tiny sliver of momentum from the train.

A **gravitational slingshot** (or gravity assist) works the same way, except gravity replaces the collision:

- In the **planet's frame**, a spacecraft swinging past on a hyperbola leaves with the exact same speed it arrived with—only its direction rotates.
- In the **Sun's (inertial) frame**, the planet is racing along its orbit. Rotating the spacecraft's velocity relative to a moving planet can swing its inertial velocity vector forward (gaining energy) or backward (losing energy).

### The Core Twist: Mapping *All* Flybys at Once

Textbook treatments analyze one flyby at a time using two-body "patched conics," pretending the planet's gravity turns on instantaneously inside a bubble and the Sun disappears. **Slingshot Field** takes a different approach:

1. It simulates the full **planar Circular Restricted Three-Body Problem (CR3BP)**—both massive bodies ($P_1$ and $P_2$, such as Earth and Moon or Sun and Jupiter) pull simultaneously while circling their shared center of mass.
2. Instead of tracing one trajectory, it slices phase space with an **encounter circle $\Sigma$** around $P_2$ and integrates *every possible entry geometry* at once, painting a 2-D [manifold](../../../../glossary/index.html) of energy exchange, sensitivity, and chaos.
3. In **Spaceship mode**, it turns the same engine into a mission planner: every pixel represents a small rocket burn $|\Delta v|$ fired at a different time and angle along your current orbit, revealing where tiny nudges unlock huge gravitational leverage.

### Living in the Rotating Frame & The Jacobi Energy Budget

Watching two orbiting bodies move around a screen is dizzying. Instead, the main canvas steps onto a **merry-go-round** that spins at the exact orbital rate of $P_1$ and $P_2$:

- Both primaries sit frozen on the horizontal $x$-axis ($P_1$ on the left, $P_2$ on the right).
- Because the frame is rotating, a test particle feels two extra apparent effects: an outward **centrifugal pull** (which combines with gravity into an **effective potential** $\Omega(x, y)$) and a sideways **Coriolis deflection** (which bends moving trajectories without changing their speed).
- Five equilibrium spots—the **Lagrange points** $L_1\text{–}L_5$—emerge where gravitational and centrifugal pulls cancel. Picture $\Omega(x, y)$ inverted into a terrain (which you can view directly with **3D relief**): $P_1$ and $P_2$ sit at the bottom of deep funnel wells, $L_1, L_2, L_3$ are mountain passes (saddles), and $L_4, L_5$ are broad hilltops.

In this rotating frame, ordinary kinetic + potential energy is not conserved on its own, but a single master quantity—the **Jacobi constant $C$**—*is* strictly conserved along any coasting orbit. Think of $C$ as an **inverted energy budget** (higher $C$ means *less* energy, like a lower water level on the terrain):

- Anywhere $2\Omega(x, y) < C$, the particle would need negative squared speed—it is a **forbidden region** (shaded on screen) bounded by the gold **zero-velocity curve**.
- When $C > C_{L_1}$, the $P_1$ well and $P_2$ well are completely walled off from each other.
- As $C$ drops below $C_{L_1}$, the **Hill neck** at $L_1$ opens, connecting Earth and Moon. Drop below $C_{L_2}$ and the outer door to interplanetary space opens. Drop below $C_{L_3}$ and the far side behind $P_1$ opens too.

### Two Modes of Exploration

- **Encounter field mode:** Fix $C$ and draw a circle $\Sigma$ around $P_2$ (by default at one Hill radius $r_H$). Any inward-crossing trajectory is completely specified by just two angles: *where* on the circle it enters ($\alpha$) and *how tilted* its approach is ($\beta$). The entire 2-D sheet of $(\alpha, \beta)$ encounters becomes an interactive map.
- **Spaceship mode:** Start on an actual orbit around $P_1$ or $P_2$. Now the 2-D map sweeps *when* along your orbit you fire an impulsive burn ($t_b$, horizontal axis) and *in which direction* relative to your velocity ($\theta$, vertical axis). Comparing direct burn energy against coasting gravity-assist energy reveals the **Oberth / three-body leverage** $L_g = \Delta E_{\text{coast}} / |\Delta v|$.

---

## 2. Visual Vocabulary ("What Am I Looking At?")

### Physical View (Main Canvas)

| Visual Element | Meaning | What Changes to Watch For |
| :--- | :--- | :--- |
| **Primaries $P_1$ (left) & $P_2$ (right)** | Massive bodies fixed on the rotating $x$-axis at $(-\mu, 0)$ and $(1-\mu, 0)$ | Changing `Preset` or $\mu$ shifts their relative scale and barycenter |
| **Markers $L_1\text{–}L_5$** | The five Lagrange equilibrium points ($\nabla\Omega = \mathbf{0}$) | $L_1$ and $L_2$ bracket $P_2$'s Hill sphere; necks open here as $C$ drops |
| **Faint contour lines (`L0 potential`)** | Logarithmically spaced level curves of effective potential $\Omega(x, y)$ | Reveals the saddle passes at $L_1\text{–}L_3$ and hilltops at $L_4, L_5$ |
| **Gold curve & shaded area (`L1 zero-velocity`)** | Zero-velocity boundary $2\Omega = C$ and forbidden region $2\Omega < C$ | Dragging the `Jacobi C` slider opens and closes the $L_1, L_2, L_3$ necks live |
| **Inner & outer circles ($\Sigma$ at $\rho$, $\rho_{\text{far}}$)** | Encounter entry/exit circle $\Sigma$ and outer escape threshold $k_{\text{far}}\rho$ | Trajectories dipping back inside $\Sigma$ before reaching $\rho_{\text{far}}$ count as multi-pass |
| **Colored ring around $\Sigma$ (`ΔE ring`)** | Energy change $\Delta E$ reduced over all entry tilts $\beta$ at each entry angle $\alpha$ | **Red** = net energy gain, **blue** = net energy loss; shows which approach azimuths accelerate vs. brake |
| **Selected trajectory & velocity arrows** | Live orbit for the clicked manifold cell (plus incoming/outgoing velocity arrows) | In **Inertial frame** mode, the primaries orbit and you see the true inertial speed change directly |
| **3D relief surface** | Height $-\log(1 + (\Omega - \Omega_{L_4})/(\Omega_{L_1} - \Omega_{L_4}))$ draped with overlays | Turns abstract contours into literal gravity wells ($P_1, P_2$) and mountain passes ($L_1\text{–}L_3$) |

### Opt-In Manifold Window (`M` or HUD `◫ Manifold`)

| Visual Element | Meaning | What Changes to Watch For |
| :--- | :--- | :--- |
| **Horizontal axis ($\alpha$ or $t_b$)** | Entry azimuth $\alpha \in [0, 2\pi)$ on $\Sigma$ (Encounter) or burn time $t_b$ along path (Spaceship) | Periodic in Encounter mode; non-periodic time window in Spaceship mode |
| **Vertical axis ($\beta$ or $\theta$)** | Approach tilt $\beta \in (-\pi/2, \pi/2)$ ($\beta > 0$ prograde) or burn angle $\theta \in [-\pi, \pi)$ | $\beta = 0$ is straight inward toward $P_2$; $\theta = 0$ is prograde thrust |
| **`L4 ΔE (= Δh)` colormap** | Inertial energy gain/loss (diverging blue–white–red) | Broad **red** lobes = strong slingshot acceleration; **blue** lobes = braking |
| **`L3 outcome ℓ` colors** | Fate of each trajectory: **gray** = direct exit, **orange** = multi-pass, **red** = collision, **purple** = captured, **dark** = forbidden | Fractal filaments of orange/red/purple trace chaotic boundary layers |
| **`L7 Hessian signature`** | Local curvature of $\Delta E$: **blue** = min, **red** = max, **green** = saddle, **gray** = fold | Identifies true peaks and ridges of the slingshot energy landscape |
| **`L8 FTLE σ` (grayscale)** | Finite-time Lyapunov exponent (exponential trajectory separation rate) | **Bright white ridges** trace invariant-manifold separatrices and chaotic highways |
| **`Δv quiver` arrows** | Inertial kick $\Delta\mathbf{v}_I$ (length $\propto \sqrt{\lvert\Delta v\rvert}$, colored by magnitude) | Shows both magnitude and direction of the gravitational kick |
| **`∇ΔE streams` streamlines** | Curves climbing the analytic energy gradient $\nabla\Delta E$ | Point uphill toward local slingshot optima |
| **`A glyphs` ellipses** | Image of the unit velocity circle under $A = \partial\mathbf{v}_{I,\text{out}}/\partial\mathbf{v}_{I,\text{in}}$ | **Blue** = orientation-preserving ($\det A > 0$); **red** = orientation-reversing ($\det A \le 0$); **yellow tick** = effective deflection $\delta_{\text{eff}}$ |
| **HUD Telemetry (`#telemetry`)** | Live integration progress, grid resolution $N^2$, and outcome counts | Confirms when coarse integration or $\times 3$ refinement completes |

---

## 3. Control Panel Decoder

Open the settings panel with **`S`**, **`,`**, or the top-right **`⚙ Settings`** button (dock it to the right edge with `◧`). Open or close the floating 2-D manifold plot anytime with **`M`** or the HUD **`◫ Manifold`** button.

### Tab 1: `System`

| Section | Control | Low / Option A | High / Option B |
| :--- | :--- | :--- | :--- |
| **Primary–Secondary Pair** | `Preset` | `Earth–Moon` ($\mu \approx 0.01215$, strong 3-body effects) | `Sun–Jupiter` ($\mu \approx 9.54\times 10^{-4}$) or `Sun–Earth` ($\mu \approx 3.00\times 10^{-6}$, near Hill limit) |
| **Primary–Secondary Pair** | `μ`, `L [km]`, `R₁`, `R₂`, `GM` | Smaller $\mu$ shrinks $P_2$'s Hill sphere and approaches two-body patched conics | Larger $\mu$ widens Hill necks, increases multi-pass chaos, and amplifies 3-body effects |
| **Mode & Jacobi Level C** | `Mode` | `Encounter field`: maps all $(\alpha, \beta)$ flybys on $\Sigma$ at fixed $C$ | `Spaceship`: maps impulsive burns $(t_b, \theta)$ along a coasting orbit |
| **Mode & Jacobi Level C** | `Fly selected entry as ship` | Transfers the currently clicked encounter trajectory directly into Spaceship mode | Lets you follow a ballistic flyby with powered mid-course maneuvers |
| **Mode & Jacobi Level C** | `Jacobi C` / `Jacobi presets` | Lower $C$ (`L2 open`, `L3 open`) = higher energy, wide open necks, fast direct exits | Higher $C$ (`L1 closed`, `L1 open`) = lower energy, tight necks, large forbidden zones |
| **Encounter Circle Σ** | `Σ centre` | `P2 (secondary)` (standard planetary/lunar flyby) | `P1 (primary)` or `barycentre` for system-wide scattering |
| **Encounter Circle Σ** | `ρ / r_H`, `k_far` | Smaller $\rho$ probes deep close approaches; smaller $k_{\text{far}}$ terminates exits sooner | Larger $\rho$ probes distant Hill-sphere entry; larger $k_{\text{far}}$ catches long re-entering loops |

### Tab 2: `Field`

| Section | Control | Low / Option A | High / Option B |
| :--- | :--- | :--- | :--- |
| **Grid & Integrator** | `Start N` | `32`–`64`: instant interactive previews when sweeping parameters | `128`–`512`: crisp manifold detail (or refine up to $4096^2$ in the Manifold window) |
| **Grid & Integrator** | `Horizon T` | Short $T$ (`5`–`10`): faster runs, but slow lingering orbits get marked `captured` | Long $T$ (`20`–`80`): resolves multi-pass loops ($2\pi$ = one full revolution of $P_1, P_2$) |
| **Grid & Integrator** | `rtol` | `1e-10`: fastest Dormand–Prince 5(4) adaptive stepping | `1e-12`: ultra-tight Jacobi conservation along chaotic separatrices |
| **Spaceship Navigation** | `Start orbit` | `Circular orbit about P2 (0.4 r_H)` (`p2orbit`) or `P1 (r = 0.3)` (`p1low`) | `P1 orbit grazing the Hill sphere of P2` (`p1cross`) or `just outside P2` (`p1outer`) |
| **Spaceship Navigation** | `\|Δv\|`, `Path span` | Small `\|Δv\|` (`0.005`–`0.01`): tiny burns with huge gravitational leverage near manifolds | Large `\|Δv\|` (`0.05`–`0.1`): direct burn energy dominates; wider reachable space |
| **Spaceship Navigation** | `Navigate` / `Back` / `Reset` | `Navigate` commits the clicked burn and replots the next maneuver leg | `Back` / `Reset` unwinds the tour; `Fit path` frames the current orbit |
| **Journey Log** | `Export log` | Tracks cumulative `from burns` vs. `from gravity` energy across multi-burn tours | Downloads the complete start state and burn sequence as JSON |

### Tab 3: `Visuals`

| Section | Control | What It Does |
| :--- | :--- | :--- |
| **Physical View & Overlays** | `L0 potential`, `L1 zero-velocity` | Toggles effective-potential contours and the gold zero-velocity / shaded forbidden overlay |
| **Physical View & Overlays** | `Inertial frame` | Steps off the rotating merry-go-round into a non-rotating frame aligned at $t = 0$ (hides rotating-frame contours/3D relief so you can watch true inertial speed changes) |
| **Physical View & Overlays** | `ΔE ring`, `Ring reduce` | Shows a color-coded energy ring outside $\Sigma$ reduced across $\beta$ by `mean`, `max` gain, or `min` (max loss) |
| **Physical View & Overlays** | `3D relief (elevation)`, `Relief scale` | Extrudes the effective potential into an interactive 3-D terrain; drag to orbit, right-drag to pan |
| **Physical View & Overlays** | `Fit system`, `Fit Σ`, `PNG` | Resets camera framing to the full pair + $L_1\text{–}L_5$, zooms tightly onto $\Sigma$, or saves a PNG snapshot |
| **Color Theme** | Theme swatches | Switches between synchronized dark and light themes across both canvas and plots |

### Tab 4: `Analysis` & Opt-In Manifold Window (`M`)

- **Analysis → Manifold Map Window (`◫ Toggle Manifold Window`):** Same as pressing `M` or clicking `◫ Manifold` in the HUD.
- **Analysis → Sample Inspector:** Displays exact numerical diagnostics for the clicked manifold cell—outcome label, $\Delta E$, $\Delta h$, Jacobi drift $|C_{\text{out}} - C|$, $\delta_{\text{eff}}$, stretches $s_1, s_2$, $\det A$ flip status, FTLE $\sigma$, $\kappa_E$, and closest approaches to $P_1, P_2, L_1\text{–}L_5$.
- **Manifold Window Toolbar:** Switch `Layer` among 18 scalar fields; overlay `Δv quiver`, `∇ΔE streams`, and `A glyphs`; click **`Refine`** for $\times 3$ nested progressive refinement (reusing existing samples up to $4096^2$), or zoom in and click **`Refine view`** to compute a high-res patch locked to your current viewport.

---

## 4. Gentle Math: The Five Equations Under the Hood

In normalized units ($m_1 + m_2 = 1$, primary separation $L = 1$, gravitational constant $G = 1$, angular speed $\omega = 1$), the two primaries sit at $P_1 = (-\mu, 0)$ and $P_2 = (1-\mu, 0)$ with distances $r_1, r_2$.

### 1. Effective Potential & Jacobi Conservation

$$\Omega(x, y) = \frac{1}{2}(x^2 + y^2) + \frac{1-\mu}{r_1} + \frac{\mu}{r_2}, \qquad C = 2\Omega(x, y) - (\dot{x}^2 + \dot{y}^2)$$

The first term $\frac{1}{2}(x^2 + y^2)$ is the centrifugal potential; the next two are Newtonian gravity from $P_1$ and $P_2$. Because $C$ is constant along every ballistic orbit, knowing $(x, y)$ and $C$ immediately fixes the particle's rotating-frame speed $v = \sqrt{2\Omega(x,y) - C}$.

### 2. Why One Map Covers Both Energy and Angular Momentum

Transforming into the inertial frame gives specific energy $E$ and angular momentum $h$, which obey the exact identity $C = -2(E - h)$. Because $C$ never changes during a coasting flyby, **every unit of energy stolen from the planet equals a unit of angular momentum**:

$$\Delta E = \Delta h$$

Slingshot Field computes $\Delta E$ and $\Delta h$ independently; their difference $|\Delta E - \Delta h|$ (typically $< 10^{-10}$) acts as a built-in honesty check on every trajectory.

### 3. The Local Velocity-Exchange Operator $A$

Each flyby maps an incoming inertial velocity $\mathbf{v}_{I,\text{in}}$ to an outgoing velocity $\mathbf{v}_{I,\text{out}}$. Differentiating this map gives a $2\times 2$ matrix $A = \partial \mathbf{v}_{I,\text{out}} / \partial \mathbf{v}_{I,\text{in}}$, which polar-decomposes into a rotation by effective deflection angle $\delta_{\text{eff}}$ times a symmetric stretch $S$:

$$A = Q(\delta_{\text{eff}})\,S$$

A key theorem proved in [paper.md](../paper.md) is that **two-body patched-conic flybys are strictly orientation-preserving ($\det A_{\text{pc}} \equiv +1$)**. Therefore, whenever an `A glyph` ellipse turns **red** ($\det A \le 0$), you are seeing a pure three-body signature caused by finite exit-time coupling ($\partial\tau / \partial\mathbf{v}$) and multi-pass folding that patched conics can never reproduce.

### 4. Chaos vs. Useful Energy Sensitivity

Integrating the $4\times 4$ state-transition matrix $\Phi$ alongside every orbit gives the crossing-corrected Cauchy–Green metric $g_\Phi$ and two complementary diagnostics:

$$\sigma_{\text{FTLE}} = \frac{1}{\tau}\ln\sqrt{\lambda_{\max}(g_\Phi)}, \qquad \kappa_E = \frac{\|\nabla_\xi \Delta E\|_2^2}{\operatorname{tr}(g_\Phi)}$$

High $\sigma_{\text{FTLE}}$ marks sensitive chaotic ridges (where small aim errors cause huge trajectory divergence), while $\kappa_E$ measures what fraction of that sensitivity actually goes into changing energy $\Delta E$ rather than just scrambling exit direction.

### 5. Powered Slingshot Leverage (Spaceship Mode)

When you fire an impulsive burn $|\Delta v|$ in Spaceship mode, total inertial energy change splits into direct rocket work ($\Delta E_{\text{burn}}$) plus free gravitational energy gained during the subsequent coast ($\Delta E_{\text{coast}}$). Their ratio defines **gravitational leverage**:

$$L_g = \frac{\Delta E_{\text{coast}}}{|\Delta v|}$$

Near invariant-manifold gateways, a tiny $|\Delta v| = 0.005$ nudge can steer a spacecraft into a full lunar flyby with $L_g > 140\times$—turning a small thruster puff into an order-unity orbital energy jump.

---

## 5. Guided Browser Labs (Predict → Observe → Explain)

Each lab takes 2–3 minutes in the live app. Open the settings panel (`S`) and the manifold plot window (`M`) before starting.

### Lab 1: Opening the Hill Necks (Phase Transitions in $C$)

- **Setup:** `System → Primary–Secondary Pair → Preset` = `Earth–Moon`. Open `Visuals → Physical View & Overlays` and enable `L0 potential` and `L1 zero-velocity`. In `System → Mode & Jacobi Level C`, set `Jacobi presets` to `L1 closed`.
- **Predict:** With `L1 closed`, can a spacecraft starting inside the Moon's Hill sphere escape toward Earth or deep space? What will happen to the encounter manifold when you step through `L1 open`, `L2 open`, and `L3 open`?
- **Observe:**
  1. At `L1 closed`, the gold zero-velocity curve forms a sealed ring around $P_2$; almost the entire manifold is dark (`forbidden`) or purple (`captured`).
  2. Switch `Jacobi presets` to `L1 open`: a narrow doorway opens on the Earth-facing side ($\alpha \approx \pi$).
  3. Switch to `L2 open`: a second doorway opens on the far side ($\alpha \approx 0$), and broad red/blue $\Delta E$ lobes bloom across the manifold.
  4. Toggle `Visuals → 3D relief (elevation)` on and drag to orbit the terrain so you can see the $L_1$ and $L_2$ saddle passes in 3-D.
- **Explain:** Because $C = 2\Omega - v^2$, lowering $C$ raises the particle's energy above the saddle heights $C_{L_1} = 3.1883$, $C_{L_2} = 3.1722$, and $C_{L_3} = 3.0122$, opening phase-space transport tubes one neck at a time.
- **Go Further:** Drag the `Jacobi C` slider slowly between `L1 open` and `L2 open` to watch the zero-velocity curve pinch shut in real time.

### Lab 2: Do the Best Slingshots Live on Chaos? (Testing Finding H1)

- **Setup:** `Earth–Moon`, `Jacobi presets` = `L2 open`, `Field → Grid & Integrator → Start N` = `128` (click `▶ Compute`). Open the Manifold window (`M`).
- **Predict:** Will the strongest slingshot energy gains (brightest red/blue regions on `L4 ΔE`) sit right on top of the brightest chaotic ridges of `L8 FTLE σ`, or away from them?
- **Observe:**
  1. View `Layer` = `L4 ΔE (= Δh)` and enable `∇ΔE streams`. Note where the broad, deep-red energy-gain lobes sit (and how streamlines flow smoothly into their centers).
  2. Switch `Layer` to `L8 FTLE σ` without moving your cursor. Notice that the brightest white FTLE ridges wrap *around* the borders of the multi-pass braids and collision bands—whereas the interiors of the biggest $|\Delta E|$ lobes are comparatively dark (low FTLE).
  3. Hold `Ctrl + Hover` across a smooth red lobe vs. across a bright FTLE ridge to watch how stable vs. wildly sensitive the physical orbit is.
- **Explain:** As verified across 102 runs in [paper.md](../paper.md) (H1), $|\Delta E|$ is significantly *negatively* correlated with $\sigma_{\text{FTLE}}$ ($\rho_s = -0.295$ in Earth–Moon). Mission designers do not have to fly on razor-thin chaotic separatrices to get top-decile gravity assists; robust, low-sensitivity corridors sit cleanly inside direct-exit basins.
- **Go Further:** Switch `Layer` to `κ_E (log)` to see where sensitivity aligns with energy gain vs. where it is wasted on chaotic direction scrambling.

### Lab 3: Catching Three-Body Orientation Flips ($\det A \le 0$, Testing H2 & H3)

- **Setup:** `Earth–Moon`, `L2 open`, `Start N` = `128`. In the Manifold window, set `Layer` = `L3 outcome ℓ` and check **`A glyphs`**.
- **Predict:** Two-body patched conics always satisfy $\det A_{\text{pc}} \equiv +1$ (all glyphs blue). Where on the three-body manifold will **red** orientation-reversing ellipses ($\det A \le 0$) appear, and what happens if you switch to a tiny mass ratio at high energy?
- **Observe:**
  1. In Earth–Moon at `L2 open`, nearly half of the exit glyphs ($\sim 47\%$) glow **red**—concentrated near slow neck-crossing regions and multi-pass boundaries.
  2. Now switch `System → Preset` to `Sun–Earth` ($\mu = 3\times 10^{-6}$), set `Jacobi presets` to `L3 open`, and lower `Jacobi C` slightly below $C_{L_3}$ (e.g., `2.90`). Click `▶ Compute`.
  3. Almost every ellipse turns **blue**—orientation flips vanish (`0%`)!
- **Explain:** In the high-energy, small-$\mu$ limit, encounters happen so fast that the three-body flow matches two-body patched conics ($\det A \to +1$). Across the open $L_1/L_2$ necks, finite exit-time sensitivity ($\partial\tau/\partial\mathbf{v}$) and three-body winding drive `fracFlip` up to $47\%\text{–}57\%$ (H2 & H3 in [paper.md](../paper.md)).
- **Go Further:** Zoom into a colorful filamentary boundary on the manifold and click **`Refine view`** to resolve nested multi-pass layers at $256^2$.

### Lab 4: Same Flyby, Two Reference Frames

- **Setup:** `Earth–Moon`, `L2 open`, `Layer` = `L4 ΔE (= Δh)`.
- **Predict:** If you pick a strong red (energy-gain) encounter and switch from the rotating frame to the non-rotating **Inertial frame**, which side of the Moon ($P_2$) will the spacecraft pass behind—leading or trailing?
- **Observe:**
  1. Click inside a bright red lobe on `L4 ΔE` and inspect the trajectory in the physical view. Check `Analysis → Sample Inspector` to confirm $\Delta E > 0$ and $|\Delta E - \Delta h| \approx 10^{-11}$.
  2. Toggle `Visuals → Physical View & Overlays → Inertial frame` **on**. The rotating-frame contours disappear, $P_1$ and $P_2$ appear on their circular orbits, and you see the spacecraft swing *behind* the Moon's direction of motion—leaving with a visibly longer outgoing inertial velocity arrow.
  3. Repeat for a deep blue lobe ($\Delta E < 0$): the spacecraft passes *in front* of the Moon and brakes.
- **Explain:** Passing behind a moving planet lets the planet's gravity pull the spacecraft forward along the planet's orbital velocity vector, transferring orbital momentum from planet to spacecraft. Passing in front pulls the spacecraft backward.
- **Go Further:** Toggle `ΔE ring` with `Ring reduce` = `max` vs. `min` (in rotating frame) to see immediately which sides of $\Sigma$ yield the strongest boosts vs. brakes.

### Lab 5: Powered Slingshot Leverage in Spaceship Mode (Testing H4)

- **Setup:** `System → Preset` = `Earth–Moon`. Switch `System → Mode & Jacobi Level C → Mode` to **`Spaceship`**. In `Field → Spaceship Navigation`, select `Start orbit` = `P1 orbit grazing the Hill sphere of P2` (`p1cross`), set `|Δv|` = `0.05`, and click `▶ Compute`. Open the Manifold window (`M`).
- **Predict:** Can a modest rocket burn (`|Δv| = 0.05`) produce a much larger inertial energy jump than the burn itself could ever achieve in empty space? What happens to the *leverage ratio* $L_g = \Delta E_{\text{coast}}/|\Delta v|$ if you shrink `|Δv|` down to `0.01`?
- **Observe:**
  1. In `L3 outcome ℓ`, orange bands mark burns that steer the ship into a lunar Hill-sphere pass; red bands mark collisions.
  2. Switch to `L4 ΔE (= Δh)` and click a bright red peak inside an orange band (avoiding the narrowest white FTLE streaks).
  3. Click **`Navigate`** under `Field → Spaceship Navigation`, then open **`Journey Log`**. Compare `from burns` (direct rocket energy) against `from gravity` (energy gifted by the Moon during the coast).
  4. Click `Reset`, lower `|Δv|` to `0.01`, and recompute: the high-gain bands narrow, but the energy gained per unit propellant surges dramatically (up to $74\times$ at `0.01` and $147\times$ at `0.005`, matching H4 in [paper.md](../paper.md)).
- **Explain:** Small burns timed ahead of a close encounter act as a rudder rather than a brute-force engine, nudging the spacecraft across an invariant-manifold gateway into a full three-body gravity assist.
- **Go Further:** Chain 2–3 consecutive burns using `Navigate` to build a multi-flyby lunar tour, then click `Export log` to save your mission JSON.

---

## 6. Where to Go Next

- **Watch the narrated walkthroughs:** [Demo Video Series](../../demo/series/index.html)
- **Verify every equation and code symbol:** [Algorithm & Mathematical Formulation](../algorithm-and-math.md)
- **Read the full 102-run research study:** [Research Paper & Findings](../paper.md) and [Automated Report](../../results/research-agenda/report.html)
- **Explore literature context:** [Prior & Related Work](../prior-work.md)
- **Look up terminology:** [Mathematical Glossary](../../../../glossary/index.html)
