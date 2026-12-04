import { expect, test } from "@playwright/test";
import {
  arrangeWorkspace,
  demoClick,
  demoClickDomain,
  installDemoCursor,
  optimizeManifoldPanel,
  positionPanel,
  setPanelCollapsed,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForGridReady,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Welcome to Slingshot Field, an interactive map of gravity-assist momentum exchange in the circular restricted three-body problem.",
  layout:
    "On the left is the rotating Earth-Moon frame with potential contours, Lagrange points, and the forbidden zero-velocity region. On the right is the encounter manifold.",
  inspectGain:
    "Click any point on the encounter sheet to integrate its trajectory live. Red regions show flybys that steal orbital energy from the Moon.",
  inspectLoss:
    "Clicking a blue region reveals a braking encounter, where the spacecraft loses inertial energy and bends onto a lower-energy path.",
  zoomSec:
    "Click Fit Sigma to zoom into the Moon's Hill sphere and inspect the incoming and outgoing velocity vectors up close.",
  closing:
    "Every encounter's energy gain equals its angular momentum gain, giving a built-in accuracy check in the inspector.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "01-encounter-overview",
    title: "Episode 1 — Encounter Field & Trajectory Inspection",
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

test("Episode 1: Encounter field overview and trajectory inspection", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 1",
    title: "Encounter Field & Trajectories",
    subtitle:
      "Map every possible gravity-assist flyby at once and click any point to integrate its trajectory.",
    commands: ["Earth–Moon CR3BP", "(α, β) Manifold", "Live Trajectory Inspector"],
  });

  await page.goto(appUrl);
  await expect(page.locator("#view")).toBeVisible();
  await expect(page.locator("#mview")).toBeVisible();
  await waitForGridReady(page);
  await arrangeWorkspace(page, {
    open: ["p-manifold"],
  });
  await optimizeManifoldPanel(page);

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "initial-workspace",
    "Initial Earth–Moon rotating-frame physical view and linked (α, β) encounter manifold.",
  );

  await narrator.say(page, NARRATION.layout);

  await narrator.speakDuring(page, NARRATION.inspectGain, async () => {
    await positionPanel(page, "p-inspector", 8, 8);
    await page.evaluate(() => {
      const el = document.getElementById("p-inspector");
      if (el) el.style.height = "540px";
    });
    await setPanelCollapsed(page, "p-inspector", false, paced);
    await demoClickDomain(page, "#mview", 0.525, 0.84, 2, paced, 600);
  });
  await expect(page.locator("#inspector")).toContainText("node (");
  await demo.capture(
    page,
    "gain-trajectory",
    "Selected energy-gain encounter plotted in the rotating frame with inspector readout.",
  );

  await narrator.speakDuring(page, NARRATION.inspectLoss, async () => {
    await demoClickDomain(page, "#mview", 0.478, 0.12, 2, paced, 600);
  });
  await demo.capture(
    page,
    "loss-trajectory",
    "Selected energy-loss encounter showing opposite deflection and negative ΔE.",
  );

  await narrator.speakDuring(page, NARRATION.zoomSec, async () => {
    await positionPanel(page, "p-physical", 8, 560);
    await setPanelCollapsed(page, "p-physical", false, paced);
    await demoClick(page, page.locator("#fitSec"), paced, 600);
  });
  await demo.capture(
    page,
    "hill-sphere-closeup",
    "Close-up of the encounter circle Σ and velocity vectors around the secondary body.",
  );

  await narrator.say(page, NARRATION.closing);
  await showOutroSplash(page, narrator);
});
