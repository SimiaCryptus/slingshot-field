import { expect, test } from "@playwright/test";
import {
  arrangeWorkspace,
  demoClick,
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
    "The Jacobi constant acts as an energy budget in the rotating three-body frame, controlling which regions a spacecraft can reach.",
  l1Closed:
    "When the L1 neck is closed, the zero-velocity curve seals off the Moon, trapping trajectories inside its Hill sphere.",
  l1Open:
    "Lowering C to open L1 opens a gateway toward Earth, immediately reshaping the encounter manifold with new escape corridors.",
  l2Open:
    "Opening L2 adds an outer gateway past the Moon, enabling long-range slingshots into the exterior realm.",
  sunJupiter:
    "Switching the preset to Sun-Jupiter scales the mass ratio and Hill sphere down, revealing tighter, sharper gravity-assist bands.",
  closing:
    "Compare any two-body system from Earth-Moon to Sun-Earth, or enter custom mass ratios and physical units directly.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "02-jacobi-and-systems",
    title: "Episode 2 — Jacobi Gateways & Planetary Systems",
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

test("Episode 2: Jacobi energy gateways and planetary presets", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 2",
    title: "Jacobi Gateways & Systems",
    subtitle:
      "Watch Lagrange necks open as the Jacobi constant drops, and compare Earth–Moon with Sun–Jupiter.",
    commands: ["L1 Closed → L2 Open", "Zero-Velocity Curves", "Sun–Jupiter Preset"],
  });

  await page.goto(appUrl);
  await waitForGridReady(page);
  await arrangeWorkspace(page, {
    open: ["p-initial", "p-system", "p-manifold"],
    positions: {
      "p-initial": [8, 8],
      "p-system": [8, 532],
    },
  });
  await optimizeManifoldPanel(page);

  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.l1Closed, async () => {
    await demoSelect(page, page.locator("#Cpreset"), "l1closed", paced, 400);
    await waitForGridReady(page);
    await optimizeManifoldPanel(page);
  });
  await demo.capture(
    page,
    "jacobi-l1-closed",
    "Jacobi preset L1 closed: zero-velocity curve traps motion inside the secondary Hill sphere.",
  );

  await narrator.speakDuring(page, NARRATION.l1Open, async () => {
    await demoSelect(page, page.locator("#Cpreset"), "l1open", paced, 400);
    await waitForGridReady(page);
    await optimizeManifoldPanel(page);
  });
  await demo.capture(
    page,
    "jacobi-l1-open",
    "Jacobi preset L1 open: interior gateway opens between Earth and Moon.",
  );

  await narrator.speakDuring(page, NARRATION.l2Open, async () => {
    await demoSelect(page, page.locator("#Cpreset"), "l2open", paced, 400);
    await waitForGridReady(page);
    await optimizeManifoldPanel(page);
  });
  await demo.capture(
    page,
    "jacobi-l2-open",
    "Jacobi preset L2 open: both interior L1 and exterior L2 gateways are accessible.",
  );

  await narrator.speakDuring(page, NARRATION.sunJupiter, async () => {
    await demoSelect(page, page.locator("#system"), "sunJupiter", paced, 400);
    await waitForGridReady(page);
    await optimizeManifoldPanel(page);
    await positionPanel(page, "p-physical", 8, 750);
    await setPanelCollapsed(page, "p-physical", false, paced);
    await demoClick(page, page.locator("#fitSys"), paced, 450);
  });
  await expect(page.locator("#system")).toHaveValue("sunJupiter");
  await demo.capture(
    page,
    "system-sun-jupiter",
    "Sun–Jupiter CR3BP system with scaled Hill sphere and encounter manifold.",
  );

  await narrator.say(page, NARRATION.closing);
  await showOutroSplash(page, narrator);
});
