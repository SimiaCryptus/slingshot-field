#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {colorize, SCALAR_LAYERS} from '../src/render/colormaps.js';
import {encodePngRgba} from './png.mjs';
import {
    buildRunMeta, mulberry32, ParamError, resolveParams, runGridNode, runTrajectory,
    summarizeGrid, verifyRun, writeGridBin,
} from './engine.mjs';
import {renderWebGL, verifyBrowserParity} from './render.mjs';
import {loadConfigInput, loadRecipesFile} from '../../../scripts/lib/experiment-cli-kit.mjs';

const HELP = `Slingshot Field Headless CLI

Usage:
  node tools/cli.mjs <subcommand> [options]

Subcommands:
  run         Compute one N×N encounter or burn manifold grid and emit summary/data.
  sweep       Execute a Cartesian or LHS/Monte Carlo parameter sweep from --config.
  trajectory  Integrate a single (alpha, beta) or (x, theta) trajectory and emit time-series.
  render      Render deterministic PNGs (pure-Node 2-D layers or --webgl via Playwright).
  verify      Run conservation, STM/FD derivative, and optional --parity checks.

Key Options:
  --system <earthMoon|sunJupiter|sunEarth|custom>   --mu <float>   --L <km> --R1 <km> --R2 <km> --GM <km3/s2>
  --mode <encounter|ship>   --center <secondary|primary|barycentre>
  --rho-factor <float>      --k-far <float>         --C <float|l1closed|l1open|l2open|l3open>
  --N <int>                 --T <float>             --rtol <float> --atol <float> --max-steps <int>
  --sundman-e1 <float>      --sundman-e2-frac <float>              --ablate-dtau
  --ship-preset <key>       --ship-s0 <x,y,vx,vy>   --ship-dv <float> --ship-span <float>
  --window <x0,x1,y0,y1>    --alpha <rad> --beta <rad>             (for trajectory)
  --config <path>           --seed <uint32>         --concurrency <int>
  --out <dir>               --format <jsonl|csv|json|bin>          --dtype <float32|float64>
  --layers <a,b,...>        --webgl                 --headless     --parity
  --timeout <sec>           --quiet                 --help
`;

const ARG_SPEC = {
    system: {type: 'string'},
    mu: {type: 'string'},
    L: {type: 'string'},
    R1: {type: 'string'},
    R2: {type: 'string'},
    GM: {type: 'string'},
    mode: {type: 'string'},
    center: {type: 'string'},
    'rho-factor': {type: 'string'},
    'k-far': {type: 'string'},
    C: {type: 'string'},
    N: {type: 'string'},
    T: {type: 'string'},
    rtol: {type: 'string'},
    atol: {type: 'string'},
    'max-steps': {type: 'string'},
    'sundman-e1': {type: 'string'},
    'sundman-e2-frac': {type: 'string'},
    'ablate-dtau': {type: 'boolean', default: false},
    'ship-preset': {type: 'string'},
    'ship-s0': {type: 'string'},
    'ship-dv': {type: 'string'},
    'ship-span': {type: 'string'},
    window: {type: 'string'},
    alpha: {type: 'string'},
    beta: {type: 'string'},
    config: {type: 'string'},
    seed: {type: 'string', default: '42'},
    concurrency: {type: 'string'},
    out: {type: 'string'},
    format: {type: 'string', default: 'jsonl'},
    dtype: {type: 'string', default: 'float32'},
    layers: {type: 'string', default: 'dE'},
    webgl: {type: 'boolean', default: false},
    headless: {type: 'boolean', default: true},
    parity: {type: 'boolean', default: false},
    recipes: {type: 'string'},
    timeout: {type: 'string', default: '600'},
    quiet: {type: 'boolean', default: false},
    help: {type: 'boolean', short: 'h', default: false},
};

function defaultOutDir(slug) {
    const ts = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
    return resolve('results', `${ts}-${slug}`);
}

function toCsv(rows) {
    if (!rows.length) return '';
    const keys = Object.keys(rows[0]);
    const esc = (v) => (v == null ? '' : typeof v === 'string' && /[,"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v));
    return [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n') + '\n';
}

function writeRows(filePath, rows, format) {
    if (format === 'csv') writeFileSync(filePath, toCsv(rows));
    else if (format === 'json') writeFileSync(filePath, JSON.stringify(rows, null, 2) + '\n');
    else writeFileSync(filePath, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

function optsFromCli(v, cfg = {}) {
    return {
        ...cfg,
        ...(v.system != null ? {system: v.system} : {}),
        ...(v.mu != null ? {mu: Number(v.mu)} : {}),
        ...(v.L != null ? {L: Number(v.L)} : {}),
        ...(v.R1 != null ? {R1: Number(v.R1)} : {}),
        ...(v.R2 != null ? {R2: Number(v.R2)} : {}),
        ...(v.GM != null ? {GM: Number(v.GM)} : {}),
        ...(v.mode != null ? {mode: v.mode} : {}),
        ...(v.center != null ? {center: v.center} : {}),
        ...(v['rho-factor'] != null ? {rhoFactor: Number(v['rho-factor'])} : {}),
        ...(v['k-far'] != null ? {kFar: Number(v['k-far'])} : {}),
        ...(v.C != null ? {C: v.C} : {}),
        ...(v.N != null ? {N: Number(v.N)} : {}),
        ...(v.T != null ? {T: Number(v.T)} : {}),
        ...(v.rtol != null ? {rtol: Number(v.rtol)} : {}),
        ...(v.atol != null ? {atol: Number(v.atol)} : {}),
        ...(v['max-steps'] != null ? {maxSteps: Number(v['max-steps'])} : {}),
        ...(v['sundman-e1'] != null ? {sundmanP1: Number(v['sundman-e1'])} : {}),
        ...(v['sundman-e2-frac'] != null ? {sundmanP2Frac: Number(v['sundman-e2-frac'])} : {}),
        ...(v['ablate-dtau'] ? {ablateDtau: true} : {}),
        ...(v['ship-preset'] != null ? {shipPreset: v['ship-preset']} : {}),
        ...(v['ship-s0'] != null ? {shipS0: v['ship-s0']} : {}),
        ...(v['ship-dv'] != null ? {shipDv: Number(v['ship-dv'])} : {}),
        ...(v['ship-span'] != null ? {shipSpan: Number(v['ship-span'])} : {}),
        ...(v.window != null ? {window: v.window} : {}),
    };
}

function expandAxis(spec) {
    if (Array.isArray(spec)) return spec;
    if (spec && typeof spec === 'object' && Array.isArray(spec.linspace)) {
        const [a, b, n] = spec.linspace;
        if (n <= 1) return [a];
        return Array.from({length: n}, (_, i) => a + (i * (b - a)) / (n - 1));
    }
    return [spec];
}

function generateSweepCases(cfg, seed) {
    const fixed = {...(cfg.fixed ?? {}), ...(cfg.mode ? {mode: cfg.mode} : {})};
    if (cfg.lhs && cfg.lhs.samples > 0) {
        const rng = mulberry32(seed);
        const n = cfg.lhs.samples;
        const dims = Object.entries(cfg.lhs.ranges);
        const perms = dims.map(() => {
            const idx = Array.from({length: n}, (_, i) => i);
            for (let i = n - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                [idx[i], idx[j]] = [idx[j], idx[i]];
            }
            return idx;
        });
        return Array.from({length: n}, (_, s) => {
            const row = {...fixed};
            dims.forEach(([k, [lo, hi]], d) => {
                const u = (perms[d][s] + rng()) / n;
                row[k] = lo + u * (hi - lo);
            });
            return row;
        });
    }
    const entries = Object.entries(cfg.grid ?? {}).map(([k, v]) => [k, expandAxis(v)]);
    let cases = [fixed];
    for (const [k, vals] of entries) {
        const next = [];
        for (const c of cases) for (const val of vals) next.push({...c, [k]: val});
        cases = next;
    }
    return cases;
}

function renderNodeLayers(grid, layers, outDir) {
    mkdirSync(outDir, {recursive: true});
    const written = [];
    for (const key of layers) {
        if (!SCALAR_LAYERS[key]) throw new ParamError(`Unknown layer "${key}". Valid: ${Object.keys(SCALAR_LAYERS).join(', ')}`);
        const {rgba} = colorize(grid, key);
        const png = encodePngRgba(rgba, grid.N, grid.N, {flipY: true});
        const filePath = join(outDir, `manifold-${key}.png`);
        writeFileSync(filePath, png);
        written.push(filePath);
    }
    return written;
}

async function cmdRun(values) {
    const cfg = values.config ? (loadConfigInput(values.config).params || {}) : {};
    if (cfg.N !== undefined) cfg.N = Number(cfg.N);
    const {p, lps} = resolveParams(optsFromCli(values, cfg));
    const outDir = resolve(values.out ?? defaultOutDir(`${p.system}-${p.mode}-N${p.N}`));
    mkdirSync(outDir, {recursive: true});

    const concurrency = values.concurrency ? Number(values.concurrency) : undefined;
    const timeoutMs = Number(values.timeout) * 1000;
    const dtype = values.dtype === 'float64' ? 'float64' : 'float32';

    const {grid, wallMs} = await runGridNode(p, {concurrency, dtype, timeoutMs});
    const summary = summarizeGrid(grid, lps, {runId: `${p.system}-${p.mode}-N${p.N}`, wallMs, patchedConicStats: true});

    const fmt = values.format;
    if (fmt === 'bin') {
        mkdirSync(join(outDir, 'grids'), {recursive: true});
        writeGridBin(grid, join(outDir, 'grids', 'grid.bin'));
        writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    } else if (fmt === 'csv') {
        writeRows(join(outDir, 'summary.csv'), [summary], 'csv');
    } else if (fmt === 'json') {
        writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    } else {
        writeRows(join(outDir, 'summary.jsonl'), [summary], 'jsonl');
    }

    writeFileSync(join(outDir, 'run-meta.json'), JSON.stringify(buildRunMeta(p, {wallClockMs: wallMs, dtype, format: fmt}), null, 2) + '\n');
    if (!values.quiet) {
        console.log(JSON.stringify({outDir, wallMs, nExit: summary.nExit, nMultipass: summary.nMultipass, dE_max: summary.dE_max, jacobiDrift_max: summary.jacobiDrift_max}));
    }
}

async function cmdSweep(values) {
    if (!values.config) throw new ParamError('sweep requires --config <path.json>');
    const cfg = JSON.parse(readFileSync(values.config, 'utf8'));
    const seed = Number(values.seed);
    const cases = generateSweepCases(cfg, seed);
    const slug = cfg.experiment ?? 'sweep';
    const outDir = resolve(values.out ?? defaultOutDir(slug));
    mkdirSync(outDir, {recursive: true});

    const summaryPath = join(outDir, 'summary.jsonl');
    const doneIds = new Set();
    if (existsSync(summaryPath)) {
        for (const line of readFileSync(summaryPath, 'utf8').split('\n')) {
            if (!line.trim()) continue;
            try { doneIds.add(JSON.parse(line).runId); } catch { /* ignore partial line */ }
        }
    }

    const concurrency = values.concurrency ? Number(values.concurrency) : undefined;
    const timeoutMs = Number(values.timeout) * 1000;
    const dtype = values.dtype === 'float64' ? 'float64' : 'float32';
    const tStart = performance.now();

    for (let idx = 0; idx < cases.length; idx++) {
        const runId = `${slug}-${String(idx).padStart(4, '0')}`;
        if (doneIds.has(runId)) continue;
        const {p, lps} = resolveParams(optsFromCli(values, cases[idx]));
        const {grid, wallMs} = await runGridNode(p, {concurrency, dtype, timeoutMs});
        const row = summarizeGrid(grid, lps, {
            runId, wallMs, patchedConicStats: cfg.outputs?.patchedConicStats !== false,
        });
        appendFileSync(summaryPath, JSON.stringify(row) + '\n');
        if (cfg.outputs?.gridBin) {
            mkdirSync(join(outDir, 'grids'), {recursive: true});
            writeGridBin(grid, join(outDir, 'grids', `${runId}.bin`));
        }
        if (Array.isArray(cfg.outputs?.renderLayers) && cfg.outputs.renderLayers.length) {
            renderNodeLayers(grid, cfg.outputs.renderLayers, join(outDir, 'figures', runId));
        }
        if (!values.quiet) {
            console.error(`[${idx + 1}/${cases.length}] ${runId} (${wallMs} ms) exits=${row.nExit + row.nMultipass}`);
        }
    }

    const totalMs = Math.round(performance.now() - tStart);
    if (values.format === 'csv' && existsSync(summaryPath)) {
        const rows = readFileSync(summaryPath, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
        writeRows(join(outDir, 'summary.csv'), rows, 'csv');
    }
    writeFileSync(join(outDir, 'run-meta.json'), JSON.stringify(buildRunMeta(cfg, {
        seed, totalCases: cases.length, wallClockMs: totalMs, dtype,
    }), null, 2) + '\n');
    if (!values.quiet) console.log(JSON.stringify({outDir, totalCases: cases.length, wallClockMs: totalMs}));
}

async function cmdTrajectory(values) {
    const cfg = values.config ? JSON.parse(readFileSync(values.config, 'utf8')) : {};
    const {p} = resolveParams(optsFromCli(values, cfg));
    const a = values.alpha != null ? Number(values.alpha) : Math.PI;
    const b = values.beta != null ? Number(values.beta) : 0;
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new ParamError('--alpha and --beta must be finite numbers');

    const {summary, rows} = runTrajectory(p, a, b);
    const outDir = resolve(values.out ?? defaultOutDir(`traj-${p.system}`));
    mkdirSync(join(outDir, 'trajectories'), {recursive: true});
    const ext = values.format === 'csv' ? 'csv' : values.format === 'json' ? 'json' : 'jsonl';
    writeRows(join(outDir, 'trajectories', `trajectory.${ext}`), rows, values.format);
    writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    writeFileSync(join(outDir, 'run-meta.json'), JSON.stringify(buildRunMeta(p, {alpha: a, beta: b, nPoints: rows.length}), null, 2) + '\n');
    if (!values.quiet) console.log(JSON.stringify({outDir, label: summary.label, nPoints: rows.length, dE: summary.fields?.dE ?? null}));
}

async function cmdRender(values) {
    const cfg = values.config ? JSON.parse(readFileSync(values.config, 'utf8')) : {};
    const {p} = resolveParams(optsFromCli(values, cfg));
    const layers = String(values.layers).split(',').map((s) => s.trim()).filter(Boolean);
    const outDir = resolve(values.out ?? defaultOutDir(`render-${p.system}-N${p.N}`));
    const figDir = join(outDir, 'figures');
    mkdirSync(figDir, {recursive: true});

    const timeoutMs = Number(values.timeout) * 1000;
    let written;
    if (values.webgl) {
        written = await renderWebGL(p, {layers, outDir: figDir, headless: values.headless, timeoutMs});
    } else {
        const concurrency = values.concurrency ? Number(values.concurrency) : undefined;
        const {grid} = await runGridNode(p, {concurrency, dtype: 'float32', timeoutMs});
        written = renderNodeLayers(grid, layers, figDir);
    }
    writeFileSync(join(outDir, 'run-meta.json'), JSON.stringify(buildRunMeta(p, {layers, webgl: values.webgl, written}), null, 2) + '\n');
    if (!values.quiet) console.log(JSON.stringify({outDir, written}));
}

async function cmdVerify(values) {
    const cfg = values.config ? JSON.parse(readFileSync(values.config, 'utf8')) : {};
    const {p, lps} = resolveParams(optsFromCli(values, cfg));
    const concurrency = values.concurrency ? Number(values.concurrency) : undefined;
    const timeoutMs = Number(values.timeout) * 1000;
    const res = await verifyRun(p, lps, {concurrency, timeoutMs});

    if (values.parity) {
        const {grid: f32Grid} = await runGridNode(p, {concurrency, dtype: 'float32', timeoutMs});
        const parity = await verifyBrowserParity(p, f32Grid, {headless: values.headless, timeoutMs});
        res.checks.push({name: 'node_vs_browser_parity', ...parity});
        res.ok = res.ok && parity.pass;
    }

    if (values.recipes) {
        const catalog = loadRecipesFile(values.recipes);
        for (const r of catalog.recipes) {
            const rp = {...(r.envelope?.params || {})};
            // Use compact grid N=16 during recipe verification for fast deterministic checks
            rp.N = 16;
            const {p: recP, lps: recLps} = resolveParams(optsFromCli({}, rp));
            const {grid: g1} = await runGridNode(recP, {concurrency, dtype: 'float64', timeoutMs});
            const s1 = summarizeGrid(g1, recLps, {runId: r.id, wallMs: 0, patchedConicStats: false});
            const ok = Number.isFinite(s1.jacobiDrift_max) && s1.jacobiDrift_max < 1e-6;
            res.checks.push({
                name: `recipe:${r.id}`,
                pass: ok,
                system: recP.system,
                mode: recP.mode,
                jacobiDrift_max: s1.jacobiDrift_max,
            });
            res.ok = res.ok && ok;
        }
    }

    if (!values.quiet) console.log(JSON.stringify({ok: res.ok, wallMs: res.wallMs, checks: res.checks}, null, 2));
    if (!res.ok) process.exit(3);
}

async function main() {
    const {values, positionals} = parseArgs({args: process.argv.slice(2), options: ARG_SPEC, allowPositionals: true});
    const cmd = positionals[0];
    if (values.help || !cmd) {
        console.log(HELP);
        process.exit(cmd ? 0 : 2);
    }
    if (cmd === 'run') await cmdRun(values);
    else if (cmd === 'sweep') await cmdSweep(values);
    else if (cmd === 'trajectory') await cmdTrajectory(values);
    else if (cmd === 'render') await cmdRender(values);
    else if (cmd === 'verify') await cmdVerify(values);
    else throw new ParamError(`Unknown subcommand "${cmd}". Run with --help.`);
}

main().catch((err) => {
    console.error(`Error: ${err.message}`);
    if (err instanceof ParamError || err.code === 'INVALID_PARAMS' || err.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') process.exit(2);
    if (err.code === 'TIMEOUT') process.exit(124);
    process.exit(1);
});
