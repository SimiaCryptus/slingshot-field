import { expect, test } from "@playwright/test";
import {
  closeManifold,
  closeSettings,
  demoClick,
  demoClickDomain,
  demoDragCanvas,
  installDemoCursor,
  openManifold,
  optimizeManifoldPanel,
  positionSettingsPopup,
  selectSettingsTab,
  selectTheme,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForGridReady,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Slingshot Field lets you switch viewpoints between the rotating frame, the non-rotating inertial frame, and a 3D gravity-well relief.",
  inertial:
    "Select a slingshot trajectory and enable the inertial frame to see how the Moon's orbital motion bends and accelerates the path in space.",
  relief3d:
    "Returning to the rotating frame, toggle 3D relief to elevate the effective potential into a terrain of hilltops at L4 and L5, saddles at L1 through L3, and deep gravity wells.",
  orbit3d:
    "Drag directly on the physical canvas to orbit the 3D surface and inspect the trajectory draped across the potential landscape.",
  themes:
    "Finally, switch between built-in themes like Midnight and Sepia; both the floating panels and the WebGL colormaps update live.",
  closing:
    "Explore the full three-body momentum-exchange landscape right in your browser.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "05-frames-3d-relief-and-themes",
    title: "Episode 5 — Inertial Frame, 3D Potential Relief & Themes",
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

test("Episode 5: Inertial frame, 3D potential relief, and live themes", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 5",
    title: "Inertial Frame, 3D Relief & Themes",
    subtitle:
      "Compare rotating and inertial frames, orbit the 3D effective-potential surface, and switch live UI/WebGL themes.",
    commands: ["Inertial Frame", "3D Potential Relief", "Live Theme Switcher"],
  });

  await page.goto(appUrl);
  await waitForGridReady(page);
  await openManifold(page, false);
  await optimizeManifoldPanel(page);
  await selectSettingsTab(page, "tab-vis", false);
  await positionSettingsPopup(page, 12, 60, 340, 720);

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.inertial, async () => {
    await demoClickDomain(page, "#mview", 0.525, 0.72, 2, paced, 450);
    await demoClick(page, page.locator("#inertial"), paced, 550);
  });
  await expect(page.locator("#inertial")).toBeChecked();
  await demo.capture(
    page,
    "inertial-frame",
    "Same slingshot encounter viewed in the non-rotating barycentric inertial frame.",
  );

  await narrator.speakDuring(page, NARRATION.relief3d, async () => {
    await demoClick(page, page.locator("#inertial"), paced, 300);
    await closeManifold(page, paced);
    await demoClick(page, page.locator("#fitSys"), paced, 350);
    await demoClick(page, page.locator("#show3d"), paced, 550);
    await expect(page.locator("#show3d")).toBeChecked();
    await closeSettings(page, paced);
  });
  await demo.capture(
    page,
    "relief-3d-initial",
    "3D effective-potential relief landscape with draped contours, zero-velocity curve, and trajectory.",
  );

  await narrator.speakDuring(page, NARRATION.orbit3d, async () => {
    await demoDragCanvas(page, "#view", 0.56, 0.55, 0.68, 0.44, paced, 450);
    await demoDragCanvas(page, "#view", 0.68, 0.44, 0.52, 0.4, paced, 450);
  });
  await demo.capture(
    page,
    "relief-3d-orbited",
    "Orbited 3D potential terrain highlighting the gravity wells and Lagrange saddles.",
  );

  await narrator.speakDuring(page, NARRATION.themes, async () => {
    await selectSettingsTab(page, "tab-vis", paced);
    await positionSettingsPopup(page, 12, 60, 340, 720);
    await selectTheme(page, "midnight", paced, 500);
    await selectTheme(page, "paper", paced, 650);
  });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "paper");
  await demo.capture(
    page,
    "theme-sepia-3d",
    "Warm Paper theme applied live across both the UI shell and the 3D WebGL view.",
  );

  await selectTheme(page, "dark", paced, 300);
  await closeSettings(page, paced);
  await narrator.say(page, NARRATION.closing);
  await showOutroSplash(page, narrator);
});
