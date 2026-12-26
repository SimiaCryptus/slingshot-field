import { createServer, type Server } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import type { Page } from "@playwright/test";
import {
  DemoNarrator,
  DemoReport,
  createSplashHelpers,
  demoClick,
  demoSelect,
  demoType,
  installDemoCursor,
} from "../../../../packages/e2e-demo-kit/dist/index.js";

export { demoClick, demoSelect, demoType, installDemoCursor };

const PROJECT_NAME = "slingshot-field";
const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const MATH_ROOT = path.resolve(REPO_ROOT, "..", "..");
const E2E_ROOT = path.resolve(import.meta.dirname, "..");
const THREE_ROOT = path.join(E2E_ROOT, "node_modules", "three");
const EXPERIMENT_URL_PATH = "/experiments/slingshot-field/index.html";
export const DEMO_ROOT = path.join(REPO_ROOT, "demo");
export const SERIES_DIR = path.join(DEMO_ROOT, "series");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};

const splash = createSplashHelpers({
  brandLabel: "Slingshot Field · CR3BP",
  repoUrl: "https://math.cognotik.com/experiments/slingshot-field/index.html",
  installCmd: "cd experiments/slingshot-field && npm run serve",
});

export const { showIntroSplash, showOutroSplash } = splash;

interface StaticServer {
  url: string;
  stop: () => Promise<void>;
}

async function startStaticAppServer(): Promise<StaticServer> {
  const indexHtmlPath = path.join(REPO_ROOT, "index.html");

  const server: Server = createServer((req, res) => {
    const rawUrl = req.url ?? "/";
    const pathname = decodeURIComponent(rawUrl.split("?")[0] ?? "/");

    let filePath: string;
    let isIndex = false;

    if (pathname.startsWith("/__vendor__/three/")) {
      const rel = pathname.slice("/__vendor__/three/".length);
      filePath = path.resolve(THREE_ROOT, rel);
      if (!filePath.startsWith(THREE_ROOT)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
    } else {
      const rel = pathname === "/" ? "experiments/slingshot-field/index.html" : pathname.replace(/^\/+/, "");
      filePath = path.resolve(MATH_ROOT, rel);
      if (!filePath.startsWith(MATH_ROOT)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      isIndex = filePath === indexHtmlPath;
    }

    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end(`Not found: ${pathname}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

    if (isIndex) {
      const html = readFileSync(filePath, "utf8").replaceAll(
        "https://unpkg.com/three@0.170.0/",
        "/__vendor__/three/",
      );
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }

    const body = readFileSync(filePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(body);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${addr.port}${EXPERIMENT_URL_PATH}`;

  return {
    url,
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

/**
 * Wait until the worker pool finishes computing or refining the grid.
 */
export async function waitForGridReady(
  page: Page,
  timeoutMs = 60_000,
): Promise<void> {
  await page.waitForFunction(
    () => {
      const busy = document.body.classList.contains("busy");
      const status =
        document.getElementById("telemetry")?.textContent ||
        document.getElementById("pstat")?.textContent ||
        "";
      return !busy && /done in|cached/i.test(status);
    },
    { timeout: timeoutMs },
  );
  // Allow two animation frames for WebGL to present the finished texture
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/**
 * Read the live HUD telemetry text.
 */
export async function readTelemetry(page: Page): Promise<string> {
  return (await page.locator("#telemetry").textContent())?.trim() ?? "";
}

/**
 * Open the centralized Settings popup if currently closed.
 */
export async function openSettings(page: Page, paced: boolean): Promise<void> {
  const isHidden = await page
    .locator("#settings-popup")
    .evaluate((el) => (el as HTMLElement).hidden);
  if (isHidden) {
    await demoClick(page, page.locator("#btn-settings"), paced, 240);
  }
}

/**
 * Close the centralized Settings popup if currently open.
 */
export async function closeSettings(page: Page, paced: boolean): Promise<void> {
  const isHidden = await page
    .locator("#settings-popup")
    .evaluate((el) => (el as HTMLElement).hidden);
  if (!isHidden) {
    await demoClick(page, page.locator("#btn-close-settings"), paced, 240);
  }
}

/**
 * Dock or undock the Settings popup.
 */
export async function setSettingsDocked(
  page: Page,
  docked: boolean,
  paced: boolean,
): Promise<void> {
  if (docked) {
    await openSettings(page, paced);
  }
  const currentDock = await page
    .locator(".exp-app")
    .evaluate((el) => (el as HTMLElement).dataset.dock || "float");
  const isDocked = currentDock === "right" || currentDock === "left";
  if (isDocked !== docked) {
    await demoClick(page, page.locator("#btn-dock"), paced, 260);
  }
}

/**
 * Position and size the floating Settings popup cleanly so it does not obscure
 * the central physical view or the right-hand manifold plot.
 */
export async function positionSettingsPopup(
  page: Page,
  left: number,
  top: number,
  width = 340,
  height = 660,
): Promise<void> {
  await page.evaluate(
    ({ x, y, w, h }) => {
      const popup = document.getElementById("settings-popup");
      if (!popup) return;
      popup.style.left = `${x}px`;
      popup.style.top = `${y}px`;
      popup.style.right = "auto";
      popup.style.width = `${w}px`;
      popup.style.height = `${h}px`;
    },
    { x: left, y: top, w: width, h: height },
  );
}

/**
 * Switch to a tab inside the centralized Settings popup (opening Settings if needed).
 */
export async function selectSettingsTab(
  page: Page,
  tabId: string,
  paced: boolean,
): Promise<void> {
  await openSettings(page, paced);
  const tab = page.locator(`#${tabId}`);
  const selected = await tab.getAttribute("aria-selected");
  if (selected !== "true") {
    await demoClick(page, tab, paced, 220);
  }
}

/**
 * Ensure a `<details class="exp-section">` is expanded.
 */
export async function expandSection(
  page: Page,
  sectionSelector: string,
  paced: boolean,
): Promise<void> {
  const section = page.locator(sectionSelector);
  const isOpen = await section.evaluate((el) => (el as HTMLDetailsElement).open);
  if (!isOpen) {
    await demoClick(page, section.locator(":scope > summary"), paced, 220);
  }
}

/**
 * Open the auxiliary floating Manifold plot window (`#p-manifold`) if closed.
 */
export async function openManifold(page: Page, paced: boolean): Promise<void> {
  const isHidden = await page
    .locator("#p-manifold")
    .evaluate((el) => (el as HTMLElement).hidden);
  if (isHidden) {
    await demoClick(page, page.locator("#btn-manifold"), paced, 260);
    if (!paced) {
      await page.mouse.move(0, 0);
    }
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
}

/**
 * Close the auxiliary floating Manifold plot window (`#p-manifold`) if open.
 */
export async function closeManifold(page: Page, paced: boolean): Promise<void> {
  const isHidden = await page
    .locator("#p-manifold")
    .evaluate((el) => (el as HTMLElement).hidden);
  if (!isHidden) {
    await demoClick(page, page.locator("#btn-close-manifold"), paced, 240);
  }
}

/**
 * Ensure any control inside the Settings popup or Manifold window is visible
 * and ready for interaction: opens the owning container, activates its tab,
 * expands any collapsed `<details class="exp-section">`, and scrolls into view.
 */
export async function ensureControlVisible(
  page: Page,
  controlSelector: string,
  paced: boolean,
): Promise<void> {
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false as const };
    const inSettings = Boolean(el.closest("#settings-popup"));
    const inManifold = Boolean(el.closest("#p-manifold"));
    const panel = el.closest('[role="tabpanel"]');
    const tabId = panel?.getAttribute("aria-labelledby") ?? null;
    const section = el.closest("details.exp-section");
    const sectionId = section?.id
      ? `#${section.id}`
      : section?.getAttribute("data-section-id")
        ? `details.exp-section[data-section-id="${section.getAttribute("data-section-id")}"]`
        : null;
    return {
      found: true as const,
      inSettings,
      inManifold,
      tabId,
      sectionSelector: sectionId,
    };
  }, controlSelector);

  if (!info.found) {
    throw new Error(`Control not found: ${controlSelector}`);
  }
  if (info.inManifold) {
    await openManifold(page, paced);
  }
  if (info.inSettings) {
    if (info.tabId) {
      await selectSettingsTab(page, info.tabId, paced);
    } else {
      await openSettings(page, paced);
    }
    if (info.sectionSelector) {
      await expandSection(page, info.sectionSelector, paced);
    }
  }
  await page.locator(controlSelector).scrollIntoViewIfNeeded();
}

/**
 * Select a built-in color theme via the shared `#theme-menu` swatch picker.
 */
export async function selectTheme(
  page: Page,
  themeChoice: string,
  paced: boolean,
  pauseAfterMs = 500,
): Promise<void> {
  const selector = `#theme-menu .theme-option[data-theme-choice="${themeChoice}"]`;
  await ensureControlVisible(page, selector, paced);
  await demoClick(page, page.locator(selector), paced, pauseAfterMs);
}

/**
 * Smoothly glide the demo cursor to a normalized (fx, fy) point inside a canvas
 * and click it, triggering the click ripple when paced.
 */
export async function demoClickCanvas(
  page: Page,
  selector: string,
  fx: number,
  fy: number,
  paced: boolean,
  pauseAfterMs = 450,
): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Canvas not found or not visible: ${selector}`);
  const x = box.x + box.width * fx;
  const y = box.y + box.height * fy;

  if (!paced) {
    await page.mouse.click(x, y);
    return;
  }

  await page.mouse.move(x, y, { steps: 16 });
  await page.waitForTimeout(160);
  await page.mouse.click(x, y);
  await page.waitForTimeout(pauseAfterMs);
}

/**
 * Smoothly drag across a canvas (e.g. orbiting the 3D relief view or zooming/panning).
 */
export async function demoDragCanvas(
  page: Page,
  selector: string,
  fromFx: number,
  fromFy: number,
  toFx: number,
  toFy: number,
  paced: boolean,
  pauseAfterMs = 400,
): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Canvas not found or not visible: ${selector}`);
  const x0 = box.x + box.width * fromFx;
  const y0 = box.y + box.height * fromFy;
  const x1 = box.x + box.width * toFx;
  const y1 = box.y + box.height * toFy;

  await page.mouse.move(x0, y0, { steps: paced ? 12 : 1 });
  await page.mouse.down();
  await page.mouse.move(x1, y1, { steps: paced ? 24 : 4 });
  await page.mouse.up();
  if (paced) {
    await page.waitForTimeout(pauseAfterMs);
  }
}

/**
 * Sense the manifold's active/domain aspect ratio directly from #p-manifold's
 * data-* attributes, optimize the panel's width and height to match it, dock it
 * flush to the right edge below the HUD bar, and frame the active non-forbidden
 * region cleanly.
 */
export async function optimizeManifoldPanel(
  page: Page,
  options: {
    fitActive?: boolean;
    maxWidth?: number;
    maxHeight?: number;
    minWidth?: number;
    top?: number;
  } = {},
): Promise<void> {
  await page.evaluate(
    ({ fitActive, maxWidth, maxHeight, minWidth, top }) => {
      const panel = document.getElementById("p-manifold");
      const vp = panel?.querySelector<HTMLElement>(".viewport");
      if (!panel || !vp || panel.hidden) return;

      const parseBounds = (s: string | null) => {
        if (!s) return null;
        const nums = s.split(",").map(Number);
        if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) return null;
        return { x0: nums[0], x1: nums[1], y0: nums[2], y1: nums[3] };
      };

      const domAspect = Number(panel.getAttribute("data-domain-aspect")) || 1;
      const activeAspect = Number(panel.getAttribute("data-active-aspect")) || domAspect;
      const fillX = Number(panel.getAttribute("data-active-fill-x")) || 1;
      const activeBounds = parseBounds(panel.getAttribute("data-active-bounds"));

      const useActive = fitActive && fillX < 0.72 && activeBounds != null;
      const rawAspect = useActive ? activeAspect : domAspect;
      // Keep aspect within a clean, readable window envelope (toolbar needs >= minWidth).
      const targetAspect = Math.min(2.2, Math.max(0.42, rawAspect));

      const MARGIN = 12;
      const capW = Math.min(maxWidth, Math.floor(window.innerWidth * 0.44));
      const capH = Math.min(maxHeight, window.innerHeight - top - MARGIN);
      const borderX = Math.max(0, panel.offsetWidth - vp.clientWidth);

      // Start with a comfortable width for the sensed aspect ratio.
      let w =
        targetAspect >= 1.5
          ? Math.min(capW, 560)
          : targetAspect >= 0.85
            ? Math.min(capW, 520)
            : Math.max(minWidth, Math.min(capW, 380));

      panel.style.width = `${w}px`;
      let chromeH = Math.max(0, panel.offsetHeight - vp.clientHeight);
      let vpW = Math.max(120, w - borderX);
      let vpH = Math.round(vpW / targetAspect);

      if (vpH + chromeH > capH) {
        vpH = Math.max(200, capH - chromeH);
        vpW = Math.round(vpH * targetAspect);
        w = Math.max(minWidth, Math.min(capW, vpW + borderX));
        panel.style.width = `${w}px`;
        chromeH = Math.max(0, panel.offsetHeight - vp.clientHeight);
        vpH = Math.min(capH - chromeH, Math.round((w - borderX) / targetAspect));
      }

      panel.style.height = `${Math.min(capH, vpH + chromeH)}px`;
      panel.style.left = `${Math.max(MARGIN, window.innerWidth - panel.offsetWidth - MARGIN)}px`;
      panel.style.right = "auto";
      panel.style.top = `${top}px`;

      const api = (window as unknown as {
        __SLINGSHOT_API__?: {
          fitManifoldBounds?: (b: typeof activeBounds, pad?: number) => void;
          syncManifoldMetrics?: () => void;
        };
      }).__SLINGSHOT_API__;
      if (api?.fitManifoldBounds) {
        api.fitManifoldBounds(useActive ? activeBounds : null, useActive ? 1.04 : 1.015);
      } else {
        api?.syncManifoldMetrics?.();
      }
    },
    {
      fitActive: options.fitActive ?? true,
      maxWidth: options.maxWidth ?? 560,
      maxHeight: options.maxHeight ?? 880,
      minWidth: options.minWidth ?? 350,
      top: options.top ?? 60,
    },
  );
  // Allow two frames for ResizeObserver + WebGL redraw to present the resized plot.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/**
 * Convert normalized domain coordinates (fx in [0, 1] left->right, fy in [0, 1]
 * bottom->top) into exact canvas pixels using the live DOM view-bounds attributes
 * exposed on #mview, then click smoothly.
 */
export async function demoClickDomain(
  page: Page,
  selector: string,
  fx: number,
  fy: number,
  _domAspect: number,
  paced: boolean,
  pauseAfterMs = 450,
): Promise<void> {
  const pt = await page.locator(selector).evaluate(
    (el, { fx: nfx, fy: nfy }) => {
      const rect = el.getBoundingClientRect();
      const parse = (attr: string) => {
        const s = el.getAttribute(attr);
        if (!s) return null;
        const a = s.split(",").map(Number);
        return a.length === 4 && a.every(Number.isFinite) ? a : null;
      };
      const dom = parse("data-domain-bounds");
      const view = parse("data-view-bounds");
      if (dom && view) {
        const wx = dom[0] + nfx * (dom[1] - dom[0]);
        const wy = dom[2] + nfy * (dom[3] - dom[2]);
        const u = (wx - view[0]) / (view[1] - view[0]);
        const v = 1 - (wy - view[2]) / (view[3] - view[2]);
        return { x: rect.left + u * rect.width, y: rect.top + v * rect.height };
      }
      return { x: rect.left + nfx * rect.width, y: rect.top + (1 - nfy) * rect.height };
    },
    { fx, fy },
  );

  if (!paced) {
    await page.mouse.click(pt.x, pt.y);
    return;
  }

  await page.mouse.move(pt.x, pt.y, { steps: 18 });
  await page.waitForTimeout(160);
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(pauseAfterMs);
}

/**
 * Smoothly wheel-zoom into normalized domain coordinates (fx, fy) on the manifold
 * using the live DOM view-bounds attributes.
 */
export async function demoZoomDomain(
  page: Page,
  selector: string,
  fx: number,
  fy: number,
  _domAspect: number,
  wheelSteps: number,
  paced: boolean,
): Promise<void> {
  const pt = await page.locator(selector).evaluate(
    (el, { fx: nfx, fy: nfy }) => {
      const rect = el.getBoundingClientRect();
      const parse = (attr: string) => {
        const s = el.getAttribute(attr);
        if (!s) return null;
        const a = s.split(",").map(Number);
        return a.length === 4 && a.every(Number.isFinite) ? a : null;
      };
      const dom = parse("data-domain-bounds");
      const view = parse("data-view-bounds");
      if (dom && view) {
        const wx = dom[0] + nfx * (dom[1] - dom[0]);
        const wy = dom[2] + nfy * (dom[3] - dom[2]);
        const u = (wx - view[0]) / (view[1] - view[0]);
        const v = 1 - (wy - view[2]) / (view[3] - view[2]);
        return { x: rect.left + u * rect.width, y: rect.top + v * rect.height };
      }
      return { x: rect.left + nfx * rect.width, y: rect.top + (1 - nfy) * rect.height };
    },
    { fx, fy },
  );

  await page.mouse.move(pt.x, pt.y, { steps: paced ? 14 : 1 });
  for (let i = 0; i < wheelSteps; i++) {
    await page.mouse.wheel(0, -180);
    if (paced) await page.waitForTimeout(140);
  }
  if (paced) await page.waitForTimeout(250);
}

export interface EpisodeContext {
  slug: string;
  title: string;
  appUrl: string;
  demo: DemoReport;
  narrator: DemoNarrator;
  stopAll: (passed: boolean, rawVideoPath?: string) => Promise<void>;
}

export async function setupEpisode(options: {
  slug: string;
  title: string;
  narrationLines: readonly string[];
}): Promise<EpisodeContext> {
  const episodeDir = path.join(SERIES_DIR, options.slug);
  const demo = new DemoReport({
    demoDir: episodeDir,
    demoRoot: DEMO_ROOT,
    title: options.title,
    projectName: PROJECT_NAME,
    experimentHref: "../../../index.html",
    companionHref: "../../../../../companion/slingshot-field/index.html",
  });
  const narrator = new DemoNarrator({
    onSpeak: (text) => demo.logNarration(text),
  });

  demo.init();
  await narrator.prerender(options.narrationLines);

  if (process.env.DEMO_THEME?.trim()) {
    demo.setTheme(process.env.DEMO_THEME.trim());
  }

  const server = await startStaticAppServer();

  return {
    slug: options.slug,
    title: options.title,
    appUrl: server.url,
    demo,
    narrator,
    stopAll: async (passed: boolean, rawVideoPath?: string) => {
      try {
        if (passed && narrator.enabled && rawVideoPath) {
          const composed = narrator.composeVideo(
            rawVideoPath,
            demo.demoDir,
            "video",
          );
          demo.setVideo({
            videoRelPath: path.basename(composed.videoPath),
            srtRelPath: path.basename(composed.srtPath),
            vttRelPath: path.basename(composed.vttPath),
            ttsProvider: composed.provider,
            durationSec: composed.durationSec,
            cueCount: composed.cueCount,
          });
        }
      } finally {
        narrator.cleanup();
        demo.write();
        await server.stop();
      }
    },
  };
}
