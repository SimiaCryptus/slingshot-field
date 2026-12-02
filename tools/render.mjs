import http from 'node:http';
import {readFileSync, existsSync} from 'node:fs';
import {extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
};

function startStaticServer() {
    return new Promise((resolveServer) => {
        const server = http.createServer((req, res) => {
            const urlPath = (req.url || '/').split('?')[0];
            const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
            const filePath = resolve(ROOT_DIR, rel);
            if (!filePath.startsWith(ROOT_DIR) || !existsSync(filePath)) {
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            const mime = MIME[extname(filePath)] || 'application/octet-stream';
            res.writeHead(200, {'Content-Type': mime});
            res.end(readFileSync(filePath));
        });
        server.listen(0, '127.0.0.1', () => {
            const {port} = server.address();
            resolveServer({server, url: `http://127.0.0.1:${port}/index.html`});
        });
    });
}

function buildHash(p, layer = 'dE') {
    const q = new URLSearchParams({
        system: p.system,
        mu: String(p.mu),
        Lkm: String(p.L),
        R1km: String(p.R1 * p.L),
        R2km: String(p.Rbody * p.L),
        GMkm: String(p.GM),
        center: p.center,
        rhoFactor: String(p.rhoFactor),
        kFar: String(p.kFar),
        N: String(p.N),
        T: String(p.T),
        rtol: String(p.rtol),
        mode: p.mode,
        C: String(p.C),
        layer,
    });
    if (p.mode === 'ship' && p.ship) {
        q.set('shipDv', String(p.ship.dv));
        q.set('shipSpan', String(p.ship.span));
        q.set('ship', p.ship.s0.map(String).join(','));
    }
    return '#' + q.toString();
}

async function loadPlaywright() {
    try {
        return await import('playwright');
    } catch {
        const err = new Error(
            'Playwright is not installed. Install it to use --webgl or --parity:\n' +
            '  npm install --save-dev playwright && npx playwright install chromium',
        );
        err.code = 'MISSING_PLAYWRIGHT';
        throw err;
    }
}

/**
 * Capture WebGL physical & manifold PNG snapshots using Playwright against the live index.html.
 */
export async function renderWebGL(p, {layers = ['dE'], outDir, headless = true, timeoutMs = 120_000} = {}) {
    const {chromium} = await loadPlaywright();
    const {server, url} = await startStaticServer();
    const browser = await chromium.launch({
        headless,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const written = [];
    try {
        const page = await browser.newPage({viewport: {width: 1440, height: 900}});
        await page.goto(url + buildHash(p, layers[0]), {waitUntil: 'domcontentloaded', timeout: timeoutMs});
        await page.waitForFunction(() => Boolean(window.__SLINGSHOT_API__?.getGrid()?.complete), null, {timeout: timeoutMs});

        const physPath = join(outDir, 'physical-webgl.png');
        await page.locator('#view').screenshot({path: physPath});
        written.push(physPath);

        for (const layer of layers) {
            await page.evaluate((k) => window.__SLINGSHOT_API__.setScalar(k), layer);
            await page.waitForTimeout(100);
            const manPath = join(outDir, `manifold-${layer}-webgl.png`);
            await page.locator('#mview').screenshot({path: manPath});
            written.push(manPath);
        }
        return written;
    } finally {
        await browser.close();
        server.close();
    }
}

/**
 * Verify numerical parity between a Node-computed grid and the live browser app via Playwright.
 */
export async function verifyBrowserParity(p, nodeGrid, {headless = true, timeoutMs = 120_000} = {}) {
    const {chromium} = await loadPlaywright();
    const {server, url} = await startStaticServer();
    const browser = await chromium.launch({
        headless,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        const page = await browser.newPage({viewport: {width: 1280, height: 800}});
        await page.goto(url + buildHash(p, 'dE'), {waitUntil: 'domcontentloaded', timeout: timeoutMs});
        await page.waitForFunction(() => Boolean(window.__SLINGSHOT_API__?.getGrid()?.complete), null, {timeout: timeoutMs});

        const browserGrid = await page.evaluate(() => {
            const g = window.__SLINGSHOT_API__.getGrid();
            return {
                N: g.N,
                label: Array.from(g.label),
                data: Array.from(g.data),
            };
        });

        let labelMismatches = 0;
        let maxAbsDiff = 0;
        for (let i = 0; i < nodeGrid.label.length; i++) {
            if (nodeGrid.label[i] !== browserGrid.label[i]) labelMismatches++;
        }
        for (let i = 0; i < nodeGrid.data.length; i++) {
            const a = nodeGrid.data[i], b = browserGrid.data[i];
            if (Number.isNaN(a) && Number.isNaN(b)) continue;
            const d = Math.abs(a - b);
            if (!Number.isFinite(d) || d > maxAbsDiff) maxAbsDiff = d;
        }
        return {
            pass: labelMismatches === 0 && maxAbsDiff < 1e-5,
            labelMismatches,
            maxAbsDiff,
        };
    } finally {
        await browser.close();
        server.close();
    }
}
