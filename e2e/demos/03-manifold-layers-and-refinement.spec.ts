import { expect, test } from "@playwright/test";
import {
  arrangeWorkspace,
  demoClick,
  demoSelect,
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
    "Beyond energy exchange, Slingshot Field computes analytic derivatives alongside every trajectory to visualize chaos, curvature, and velocity operators.",
  outcome:
    "The Outcome layer classifies every approach as a clean exit, multi-pass bounce, capture, collision, or forbidden state.",
  ftle:
    "Switching to the finite-time Lyapunov exponent highlights razor-thin chaotic ridges where tiny nudges drastically alter the flyby.",
  hessian:
    "The Hessian signature layer reveals peaks, valleys, and saddles of the energy-gain landscape.",
  overlays:
    "Back on Delta E, enable velocity-change arrows, energy-gradient streamlines, and linearized operator glyphs directly over the sheet.",
  refine:
    "Click Refine to triple the grid resolution progressively, reusing already computed samples while sharpening fine chaotic filaments.",
  closing:
    "Export any map as a PNG or download the raw binary grid for offline scientific analysis.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "03-manifold-layers-and-refinement",
    title: "Episode 3 — Manifold Layers, Overlays & Refinement",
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

test("Episode 3: Manifold scalar layers, vector overlays, and progressive refinement", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 3",
    title: "Layers, Overlays & Refinement",
    subtitle:
      "Inspect outcome classes, FTLE chaotic ridges, Hessian curvature, vector overlays, and progressive grid refinement.",
    commands: ["Outcome & FTLE", "∇ΔE Streams & A Glyphs", "3× Progressive Refine"],
  });

  await page.goto(appUrl);
  await waitForGridReady(page);
  await arrangeWorkspace(page, {
    open: ["p-manifold"],
  });
  await optimizeManifoldPanel(page);

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.outcome, async () => {
    await demoSelect(page, page.locator("#scalar"), "outcome", paced, 500);
  });
  await expect(page.locator("#scalar")).toHaveValue("outcome");
  await demo.capture(
    page,
    "layer-outcome",
    "L3 Outcome layer classifying exits, multi-pass bounces, captures, and collisions.",
  );

  await narrator.speakDuring(page, NARRATION.ftle, async () => {
    await demoSelect(page, page.locator("#scalar"), "ftle", paced, 500);
  });
  await demo.capture(
    page,
    "layer-ftle",
    "L8 Finite-time Lyapunov exponent (FTLE) revealing chaotic sensitivity ridges.",
  );

  await narrator.speakDuring(page, NARRATION.hessian, async () => {
    await demoSelect(page, page.locator("#scalar"), "sig", paced, 500);
  });
  await demo.capture(
    page,
    "layer-hessian",
    "L7 Hessian signature layer showing maxima, minima, and saddles of ΔE.",
  );

  await narrator.speakDuring(page, NARRATION.overlays, async () => {
    await demoSelect(page, page.locator("#scalar"), "dE", paced, 350);
    await demoClick(page, page.locator("#showQuiver"), paced, 350);
    await demoClick(page, page.locator("#showStream"), paced, 350);
    await demoClick(page, page.locator("#showGlyph"), paced, 450);
  });
  await expect(page.locator("#showQuiver")).toBeChecked();
  await expect(page.locator("#showStream")).toBeChecked();
  await expect(page.locator("#showGlyph")).toBeChecked();
  await demo.capture(
    page,
    "vector-overlays",
    "ΔE map overlaid with Δv quiver arrows, ∇ΔE streamlines, and linearized A-operator glyphs.",
  );

  await narrator.speakDuring(page, NARRATION.refine, async () => {
    await demoClick(page, page.locator("#showQuiver"), paced, 200);
    await demoClick(page, page.locator("#showStream"), paced, 200);
    await demoClick(page, page.locator("#showGlyph"), paced, 200);
    await demoClick(page, page.locator("#refine"), paced, 400);
    await waitForGridReady(page, 90_000);
  });
  await demo.capture(
    page,
    "refined-manifold",
    "Progressively refined 384² encounter manifold revealing fine filament structure.",
  );

  await narrator.say(page, NARRATION.closing);
  await showOutroSplash(page, narrator);
});
