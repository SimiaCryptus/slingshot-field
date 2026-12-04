import { expect, test } from "@playwright/test";
import {
  arrangeWorkspace,
  demoClick,
  demoClickDomain,
  demoSelect,
  demoZoomDomain,
  installDemoCursor,
  optimizeManifoldPanel,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForGridReady,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "In the Earth-Moon rotating frame, gravity and centrifugal force form an effective potential landscape: deep wells around Earth and the Moon, and mountain-pass saddles at the Lagrange points L1 and L2.",
  normalOrbit:
    "In Spaceship mode, we begin on a normal circular orbit around Earth. Each pixel of the burn manifold is one rocket impulse: horizontal is when along the orbit you fire, and vertical is your thrust angle.",
  findGateway:
    "Switch the layer to closest approach to L1. Dark purple ribbons reveal the narrow gateway burns that ride the stable manifold straight up toward the L1 mountain pass.",
  firstBurn:
    "Click Navigate to execute that transfer burn. Climbing against gravity slows the ship as it approaches L1, but a saddle balances on a knife edge, so without a second burn it falls right back out.",
  l1Insertion:
    "Now click a retrograde braking burn on approach and Navigate again. Shedding just enough energy raises the Jacobi constant right up to the L1 threshold, pinching the zero-velocity neck and trapping the ship in a looping orbit inside the L1 gateway.",
  fractals:
    "Switch to the finite-time Lyapunov exponent to see how gravity builds fractals. Near the L1 saddle, neighboring trajectories are stretched apart exponentially, then folded back by Earth and Moon gravity.",
  fractalZoom:
    "Zoom into a chaotic ridge and click Refine view. The bright separatrices split into finer nested filaments, a Cantor-like fractal boundary where a microscopic change in burn angle decides your fate.",
  pseudoattractors:
    "Pure gravity conserves phase-space volume, so it has no true attractors. Instead, trajectories funnel along stable manifolds and linger in temporary L-point loops before escaping, acting as sticky pseudoattractors.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "06-l-point-orbit-and-fractals",
    title: "Episode 6 — L-Point Orbits, Fractals & Pseudoattractors",
    narrationLines: Object.values(NARRATION),
  });
});

test.beforeEach(({}, testInfo) => {
  ep?.demo.startSection(testInfo.title);
});

test.afterEach(async ({ page }, testInfo) => {
  const video = page.video();
  if (video) {
    rawVideoPath = await video.path();
  }
  passed = testInfo.status === "passed";
  ep?.demo.endSection(passed ? "passed" : "failed", testInfo.duration);
});

test.afterAll(async () => {
  await ep?.stopAll(passed, rawVideoPath);
});

test("Episode 6: Navigating from a normal orbit into an L1 orbit — fractals & pseudoattractors", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 6",
    title: "L-Point Orbits & Fractals",
    subtitle:
      "Navigate from a circular Earth orbit into an L1 libration orbit, and see how three-body gravity creates fractal separatrices and sticky pseudoattractors.",
    commands: ["dL1 Gateway Map", "Two-Burn L1 Insertion", "FTLE Fractal Zoom"],
  });

  await page.goto(appUrl);
  await waitForGridReady(page);
  await arrangeWorkspace(page, {
    open: ["p-physical", "p-manifold"],
    positions: { "p-physical": [8, 8] },
    hideCollapsed: true,
  });
  await optimizeManifoldPanel(page);

  // Beat 1: Show the rotating-frame potential landscape clearly.
  await narrator.speakDuring(page, NARRATION.intro, async () => {
    await demoClick(page, page.locator("#fitSys"), paced, 400);
  });

  // Beat 2: Switch to Spaceship mode on a normal circular Earth orbit (p1cross).
  await narrator.speakDuring(page, NARRATION.normalOrbit, async () => {
    await arrangeWorkspace(page, {
      open: ["p-initial", "p-manifold"],
      positions: { "p-initial": [8, 8] },
      hideCollapsed: true,
    });
    await demoSelect(page, page.locator("#mode"), "ship", paced, 350);
    await waitForGridReady(page);
    await arrangeWorkspace(page, {
      open: ["p-ship", "p-manifold"],
      positions: { "p-ship": [8, 8] },
      hideCollapsed: true,
    });
    await optimizeManifoldPanel(page);
    await demoSelect(page, page.locator("#shipPreset"), "p1cross", paced, 350);
    await waitForGridReady(page);
    await optimizeManifoldPanel(page);
    await demoClick(page, page.locator("#fitShip"), paced, 400);
  });
  await expect(page.locator("#mode")).toHaveValue("ship");
  await demo.capture(
    page,
    "normal-orbit-burn-map",
    "Starting on a normal circular Earth orbit (p1cross) in Spaceship mode with its (t, θ) burn manifold.",
  );

  // Beat 3: Switch to dL1 layer and click the gateway burn (fx=0.773, fy=0.602) that climbs straight to L1.
  await narrator.speakDuring(page, NARRATION.findGateway, async () => {
    await demoSelect(page, page.locator("#scalar"), "dL1", paced, 400);
    await demoClickDomain(page, "#mview", 0.773, 0.602, 1, paced, 500);
  });
  await expect(page.locator("#scalar")).toHaveValue("dL1");
  await expect(page.locator("#shipGo")).toBeEnabled();
  await demo.capture(
    page,
    "dl1-gateway-preview",
    "Closest-approach-to-L1 layer (dL1): dark purple ribbons reveal the stable-manifold gateway burns; previewing Burn 1 climbing straight to L1.",
  );

  // Beat 4: Execute Burn 1 via Navigate to enter the L1 transfer trajectory.
  await narrator.speakDuring(page, NARRATION.firstBurn, async () => {
    await arrangeWorkspace(page, {
      open: ["p-ship", "p-journey", "p-manifold"],
      positions: { "p-ship": [8, 8], "p-journey": [8, 385] },
      hideCollapsed: true,
    });
    await demoClick(page, page.locator("#shipGo"), paced, 450);
    await waitForGridReady(page);
  });
  await expect(page.locator("#journeyList li")).toHaveCount(2);
  await demo.capture(
    page,
    "transfer-to-l1",
    "After Burn 1: the ship climbs toward the L1 saddle and naturally slows down, ready for an insertion burn.",
  );

  // Beat 5: Click the retrograde braking burn (fx=0.477, fy=0.992) and Navigate into an L1 libration orbit.
  await narrator.speakDuring(page, NARRATION.l1Insertion, async () => {
    await demoClickDomain(page, "#mview", 0.477, 0.992, 1, paced, 500);
    await demoClick(page, page.locator("#shipGo"), paced, 450);
    await waitForGridReady(page);
    await demoClick(page, page.locator("#fitShip"), paced, 400);
  });
  await expect(page.locator("#journeyList li")).toHaveCount(3);
  await demo.capture(
    page,
    "l1-libration-orbit",
    "After Burn 2: a retrograde braking impulse matches the L1 saddle energy, capturing the ship into a looping L1 libration orbit.",
  );

  // Beat 6: Switch to FTLE to show how stretching and folding around L1 creates chaotic ridges.
  await narrator.speakDuring(page, NARRATION.fractals, async () => {
    await demoSelect(page, page.locator("#scalar"), "ftle", paced, 500);
  });
  await expect(page.locator("#scalar")).toHaveValue("ftle");
  await demo.capture(
    page,
    "ftle-fractal-web",
    "Finite-time Lyapunov exponent (FTLE) of the L1-orbit burn manifold: bright separatrices mark exponential stretching and folding.",
  );

  // Beat 7: Zoom into a chaotic ridge and click Refine view to expose nested self-similar fractal filaments.
  await narrator.speakDuring(page, NARRATION.fractalZoom, async () => {
    await demoZoomDomain(page, "#mview", 0.5, 0.5, 1, 6, paced);
    await demoClick(page, page.locator("#refineView"), paced, 300);
    await waitForGridReady(page);
  });
  await demo.capture(
    page,
    "fractal-refine-view",
    "Viewport-locked refinement zoomed into the FTLE chaotic web, resolving finer nested Cantor-like fractal filaments.",
  );

  // Beat 8: Switch back to dE on the zoomed fractal view to show energy-exchange pseudoattractors & Journey totals.
  await narrator.speakDuring(page, NARRATION.pseudoattractors, async () => {
    await demoSelect(page, page.locator("#scalar"), "dE", paced, 450);
  });
  await demo.capture(
    page,
    "pseudoattractor-summary",
    "Energy-exchange map (ΔE) across the fractal separatrices alongside the two-burn L1 libration orbit and Journey energy breakdown.",
  );

  await showOutroSplash(page, narrator);
});
