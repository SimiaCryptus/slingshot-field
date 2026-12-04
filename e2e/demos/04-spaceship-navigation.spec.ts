import { expect, test } from "@playwright/test";
import {
  arrangeWorkspace,
  demoClick,
  demoClickDomain,
  demoSelect,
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
    "Spaceship mode turns the encounter manifold into an interactive mission planner for flying chained gravity assists.",
  switchMode:
    "Switch Mode to Spaceship and pick an orbit grazing the Moon's Hill sphere. Now the horizontal axis is time along your orbit and the vertical axis is burn direction.",
  previewBurn:
    "Click any pixel on the burn manifold to preview an instantaneous impulse and the resulting post-burn coast trajectory.",
  navigate:
    "Click Navigate to execute that burn. The new orbit becomes your basis path and the Journey panel separates energy gained from burns versus gravity.",
  secondBurn:
    "Chain a second maneuver along the new trajectory to see how small burns timed near a flyby unlock large gravitational slingshots.",
  closing:
    "Use Back to step through your move history, or export the complete flight log as JSON.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "04-spaceship-navigation",
    title: "Episode 4 — Spaceship Mode & Slingshot Journey",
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

test("Episode 4: Spaceship mode burn manifold and multi-burn navigation", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 4",
    title: "Spaceship Mode & Journey",
    subtitle:
      "Plan instantaneous burns across your orbit, fly chained slingshots, and track burn vs. gravity energy.",
    commands: ["Burn Manifold (t, θ)", "Navigate & Chain Burns", "Journey Energy Log"],
  });

  await page.goto(appUrl);
  await waitForGridReady(page);
  await arrangeWorkspace(page, {
    open: ["p-initial", "p-manifold"],
    positions: { "p-initial": [8, 8] },
  });
  await optimizeManifoldPanel(page);

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.switchMode, async () => {
    await demoSelect(page, page.locator("#mode"), "ship", paced, 350);
    await waitForGridReady(page);
    await arrangeWorkspace(page, {
      open: ["p-ship", "p-manifold"],
      positions: { "p-ship": [8, 8] },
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
    "spaceship-burn-manifold",
    "Spaceship mode showing a Hill-sphere-grazing orbit and its (t, θ) burn manifold.",
  );

  await narrator.speakDuring(page, NARRATION.previewBurn, async () => {
    await demoClickDomain(page, "#mview", 0.38, 0.5, 1, paced, 550);
  });
  await expect(page.locator("#shipGo")).toBeEnabled();
  await demo.capture(
    page,
    "preview-burn-orbit",
    "Previewing a candidate burn and its post-burn coast trajectory.",
  );

  await narrator.speakDuring(page, NARRATION.navigate, async () => {
    await positionPanel(page, "p-journey", 8, 385);
    await setPanelCollapsed(page, "p-journey", false, paced);
    await demoClick(page, page.locator("#shipGo"), paced, 450);
    await waitForGridReady(page);
  });
  await expect(page.locator("#journeyList li")).toHaveCount(2);
  await demo.capture(
    page,
    "after-first-burn",
    "After executing the first burn: updated basis path and Journey energy breakdown.",
  );

  await narrator.speakDuring(page, NARRATION.secondBurn, async () => {
    await demoClickDomain(page, "#mview", 0.62, 0.56, 1, paced, 450);
    await demoClick(page, page.locator("#shipGo"), paced, 450);
    await waitForGridReady(page);
  });
  await expect(page.locator("#journeyList li")).toHaveCount(3);
  await demo.capture(
    page,
    "chained-journey",
    "Two-burn chained slingshot trajectory recorded in the Journey move history.",
  );

  await narrator.speakDuring(page, NARRATION.closing, async () => {
    await demoClick(page, page.locator("#shipBack"), paced, 450);
    await waitForGridReady(page);
  });
  await showOutroSplash(page, narrator);
});
