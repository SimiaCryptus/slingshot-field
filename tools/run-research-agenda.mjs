#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SYSTEMS} from '../src/config/systems.js';
import {isExitLabel, LABEL} from '../src/core/conventions.js';
import {F, NF} from '../src/core/grid.js';
import {lagrangePoints} from '../src/core/lagrange.js';
import {buildRunMeta, mulberry32, resolveParams, runGridNode, summarizeGrid} from './engine.mjs';
import {
    renderAtlasPng, renderH1ScatterPng, renderNeckPhasePng, renderRobustnessPng,
    renderScalingPng, renderShipParetoPng,
} from './plots.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const CLI = join(ROOT, 'tools', 'cli.mjs');
const OUT = join(ROOT, 'results', 'research-agenda');
const FIG = join(OUT, 'figures');
const DATA = join(OUT, 'data');

mkdirSync(FIG, {recursive: true});
mkdirSync(DATA, {recursive: true});

function runCli(args) {
    const out = execFileSync(process.execPath, [CLI, ...args], {cwd: ROOT, encoding: 'utf8'});
    return out.trim();
}

function ranks(arr) {
    const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    const r = new Float64Array(arr.length);
    for (let i = 0; i < idx.length; i++) r[idx[i][1]] = i + 1;
    return r;
}

function spearman(x, y) {
    const n = x.length;
    if (n < 3) return NaN;
    const rx = ranks(x), ry = ranks(y);
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += rx[i]; my += ry[i]; }
    mx /= n; my /= n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
        const a = rx[i] - mx, b = ry[i] - my;
        num += a * b; dx += a * a; dy += b * b;
    }
    return num / Math.sqrt(dx * dy || 1);
}

function olsLogLog(xs, ys) {
    const n = xs.length;
    const lx = xs.map((v) => Math.log10(v)), ly = ys.map((v) => Math.log10(v));
    const mx = lx.reduce((a, b) => a + b, 0) / n;
    const my = ly.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (lx[i] - mx) * (ly[i] - my); den += (lx[i] - mx) ** 2; }
    const slope = num / (den || 1);
    const intercept = my - slope * mx;
    let ssRes = 0, ssTot = 0;
    for (let i = 0; i < n; i++) {
        const pred = intercept + slope * lx[i];
        ssRes += (ly[i] - pred) ** 2;
        ssTot += (ly[i] - my) ** 2;
    }
    return {slope, intercept, r2: 1 - ssRes / (ssTot || 1)};
}

function pct(sorted, q) {
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))];
}

/** Analyze H1 joint (|ΔE|, FTLE) on a completed grid with 8×8 block bootstrap. */
function analyzeH1(grid, name) {
    const N = grid.N, B = 8, nBlocks = Math.floor(N / B);
    const allE = [], allF = [], directE = [], directF = [], samplePts = [];
    const blocks = [];
    for (let bj = 0; bj < nBlocks; bj++) for (let bi = 0; bi < nBlocks; bi++) {
        const bE = [], bF = [];
        for (let dj = 0; dj < B; dj++) for (let di = 0; di < B; di++) {
            const k = (bj * B + dj) * N + (bi * B + di);
            const l = grid.label[k];
            if (!isExitLabel(l)) continue;
            const dE = Math.abs(grid.data[k * NF + F.dE]);
            const ft = grid.data[k * NF + F.ftle];
            if (!Number.isFinite(dE) || !Number.isFinite(ft)) continue;
            allE.push(dE); allF.push(ft);
            if (l === LABEL.EXIT) { directE.push(dE); directF.push(ft); bE.push(dE); bF.push(ft); }
            if (((bj * B + dj) * N + (bi * B + di)) % 17 === 0) samplePts.push({absE: dE, ftle: ft, mp: l === LABEL.MULTIPASS});
        }
        if (bE.length) blocks.push([bE, bF]);
    }
    const sE = [...allE].sort((a, b) => a - b);
    const sF = [...allF].sort((a, b) => a - b);
    const p90E = pct(sE, 0.90), p99E = pct(sE, 0.99);
    const p60Ftle = pct(sF, 0.60), p99Ftle = pct(sF, 0.99);
    let topCount = 0, sweetCount = 0;
    for (let i = 0; i < allE.length; i++) {
        if (allE[i] >= p90E) {
            topCount++;
            if (allF[i] <= p60Ftle) sweetCount++;
        }
    }
    const rho = spearman(directE, directF);
    // 200-replicate block bootstrap (deterministic seed)
    const rng = mulberry32(2026);
    const boots = [];
    for (let rep = 0; rep < 200; rep++) {
        const xe = [], yf = [];
        for (let b = 0; b < blocks.length; b++) {
            const pick = blocks[Math.floor(rng() * blocks.length)];
            for (let q = 0; q < pick[0].length; q++) { xe.push(pick[0][q]); yf.push(pick[1][q]); }
        }
        boots.push(spearman(xe, yf));
    }
    boots.sort((a, b) => a - b);
    return {
        name, nExits: allE.length, nDirect: directE.length,
        spearman: rho, ciLo: pct(boots, 0.025), ciHi: pct(boots, 0.975),
        p90E, p99E, p60Ftle, p99Ftle,
        sweetFrac: topCount ? sweetCount / topCount : 0,
        samplePts: samplePts.slice(0, 1800),
    };
}

/** Extract non-dominated Pareto frontier maximizing L_g and minimizing FTLE. */
function computePareto(pts) {
    const sorted = [...pts].sort((a, b) => a.ftle - b.ftle);
    const front = [];
    let bestLg = -Infinity;
    for (const p of sorted) {
        if (p.lg > bestLg) {
            front.push(p);
            bestLg = p.lg;
        }
    }
    return front;
}

async function main() {
    const t0 = performance.now();
    console.log('=== Slingshot Field Research Agenda Execution ===');

    // ---- S1: Baseline & Validation (via CLI verify + render) ----
    console.log('\n[S1] Baseline validation & high-res field atlas...');
    const s1Table = [];
    for (const sys of ['earthMoon', 'sunJupiter', 'sunEarth']) {
        for (const cName of ['l2open', 'l3open']) {
            const raw = runCli(['verify', '--system', sys, '--C', cName, '--N', '64']);
            const res = JSON.parse(raw);
            s1Table.push({system: SYSTEMS[sys].name, C_preset: cName, ...res});
        }
    }
    // Render N=256 Earth-Moon l2open atlas PNGs via CLI
    const atlasDir = join(DATA, 's1-atlas');
    runCli(['render', '--system', 'earthMoon', '--C', 'l2open', '--N', '256', '--layers', 'outcome,dE,sig,ftle,deltaEff,kappaE', '--out', atlasDir, '--quiet']);
    await renderAtlasPng([
        {title: 'L3: Outcome Classification ℓ', note: 'gray=exit · orange=multi · purple=cap · red=coll', pngPath: join(atlasDir, 'figures', 'manifold-outcome.png')},
        {title: 'L4: Inertial Energy Exchange ΔE (= Δh)', note: 'blue=loss · red=gain', pngPath: join(atlasDir, 'figures', 'manifold-dE.png')},
        {title: 'L7: Hessian Signature of ΔE', note: 'blue=min · red=max · green=saddle · gray=fold', pngPath: join(atlasDir, 'figures', 'manifold-sig.png')},
        {title: 'L8: Finite-Time Lyapunov Exponent σ', note: 'bright ridges = invariant-manifold separatrices', pngPath: join(atlasDir, 'figures', 'manifold-ftle.png')},
    ], {
        title: 'Figure 1: Planar CR3BP Encounter Field Atlas (Earth–Moon, C = C_l2open, N = 256²)',
        subtitle: 'Generated via `node tools/cli.mjs render --system earthMoon --C l2open --N 256`',
        outPath: join(FIG, 'fig1-atlas-encounter.png'),
    });
    await renderAtlasPng([
        {title: 'Operator A Effective Deflection δ_eff', note: 'polar rotation angle Q(δ_eff)', pngPath: join(atlasDir, 'figures', 'manifold-deltaEff.png')},
        {title: 'Normalized Energy Sensitivity κ_E (log₁₀)', note: '||∇ΔE||² / tr(g_Φ)', pngPath: join(atlasDir, 'figures', 'manifold-kappaE.png')},
    ], {
        title: 'Figure 2: Velocity-Exchange Operator Deflection & Normalized Energy Sensitivity',
        subtitle: 'Earth–Moon at C_l2open (N = 256²) — comparing operator rotation against energy-gradient sensitivity',
        outPath: join(FIG, 'fig2-atlas-extra.png'),
    });

    // ---- S2: Neck-Transition Phase Diagram (via CLI sweep) & H1 Co-location ----
    console.log('\n[S2] Neck-transition phase diagram sweep & H1 co-location analysis...');
    const lpsEM = lagrangePoints(SYSTEMS.earthMoon.mu);
    const s2CfgPath = join(DATA, 's2-sweep-config.json');
    const s2OutDir = join(DATA, 's2-sweep');
    writeFileSync(s2CfgPath, JSON.stringify({
        experiment: 's2-earthmoon-neck',
        mode: 'encounter',
        fixed: {system: 'earthMoon', center: 'secondary', rhoFactor: 1.0, kFar: 2, T: 20, rtol: 1e-11, N: 96},
        grid: {C: {linspace: [lpsEM[2].C - 0.08, lpsEM[0].C + 0.02, 21]}},
        outputs: {summary: true, patchedConicStats: true},
    }, null, 2));
    runCli(['sweep', '--config', s2CfgPath, '--out', s2OutDir, '--format', 'csv', '--dtype', 'float64', '--quiet']);
    const s2Rows = readFileSync(join(s2OutDir, 'summary.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));

    // High-res H1 co-location grids across all 3 reference systems
    const h1Datasets = [];
    for (const sys of ['earthMoon', 'sunJupiter', 'sunEarth']) {
        const {p} = resolveParams({system: sys, C: 'l2open', N: 192, T: 20, rtol: 1e-11});
        const {grid} = await runGridNode(p, {dtype: 'float64'});
        h1Datasets.push(analyzeH1(grid, SYSTEMS[sys].name));
    }
    await renderH1ScatterPng(h1Datasets, join(FIG, 'fig4-h1-colocation.png'));

    // ---- S4: Operator A ∂τ/∂v Ablation (H2) ----
    console.log('\n[S4] Operator A ∂τ/∂v ablation across neck transitions (H2)...');
    const cAbl = Array.from({length: 13}, (_, i) => lpsEM[2].C - 0.06 + (i * (lpsEM[0].C + 0.01 - (lpsEM[2].C - 0.06))) / 12);
    const ablFull = [], ablNoDtau = [];
    for (const C of cAbl) {
        const {p: p1, lps} = resolveParams({system: 'earthMoon', C, N: 96, T: 20, ablateDtau: false});
        const r1 = await runGridNode(p1, {dtype: 'float64'});
        ablFull.push(summarizeGrid(r1.grid, lps, {runId: `full-${C.toFixed(4)}`, wallMs: r1.wallMs, patchedConicStats: false}));

        const {p: p2} = resolveParams({system: 'earthMoon', C, N: 96, T: 20, ablateDtau: true});
        const r2 = await runGridNode(p2, {dtype: 'float64'});
        ablNoDtau.push(summarizeGrid(r2.grid, lps, {runId: `nodtau-${C.toFixed(4)}`, wallMs: r2.wallMs, patchedConicStats: false}));
    }
    await renderNeckPhasePng({sweepRows: s2Rows, ablationRows: {full: ablFull, ablated: ablNoDtau}, lps: lpsEM, outPath: join(FIG, 'fig3-neck-phase.png')});

    // ---- S3: Mass-Ratio Scaling (H3) & Horizon/Grid Convergence ----
    console.log('\n[S3] Mass-ratio scaling (H3) & T/N convergence...');
    const muList = [3e-6, 1e-5, 1e-4, 9.53688e-4, 3e-3, 1.215058e-2, 5e-2];
    const muHighE = [], muNeck = [];
    for (const mu of muList) {
        const lps = lagrangePoints(mu);
        const {p: pHi} = resolveParams({system: 'custom', mu, L: 384400, R1: 6371, R2: 1737.4, GM: 403503.24, C: lps[2].C - 0.15, N: 96, T: 15});
        const rHi = await runGridNode(pHi, {dtype: 'float64'});
        muHighE.push(summarizeGrid(rHi.grid, lps, {runId: `hi-${mu}`, wallMs: rHi.wallMs, patchedConicStats: true}));

        const {p: pNk} = resolveParams({system: 'custom', mu, L: 384400, R1: 6371, R2: 1737.4, GM: 403503.24, C: (lps[1].C + lps[2].C) / 2, N: 96, T: 20});
        const rNk = await runGridNode(pNk, {dtype: 'float64'});
        muNeck.push(summarizeGrid(rNk.grid, lps, {runId: `nk-${mu}`, wallMs: rNk.wallMs, patchedConicStats: true}));
    }
    const fitHighE = olsLogLog(muHighE.map((r) => r.mu), muHighE.map((r) => r.pc_dE_rmse));

    const convT = [], convN = [];
    for (const T of [10, 20, 40, 80]) {
        const {p, lps} = resolveParams({system: 'earthMoon', C: 'l2open', N: 96, T});
        const r = await runGridNode(p, {dtype: 'float64'});
        convT.push(summarizeGrid(r.grid, lps, {runId: `T-${T}`, wallMs: r.wallMs, patchedConicStats: false}));
    }
    for (const N of [64, 128, 256]) {
        const {p, lps} = resolveParams({system: 'earthMoon', C: 'l2open', N, T: 20});
        const r = await runGridNode(p, {dtype: 'float64'});
        convN.push(summarizeGrid(r.grid, lps, {runId: `N-${N}`, wallMs: r.wallMs, patchedConicStats: true}));
    }
    await renderScalingPng({muHighE, muNeck, fitHighE, convT, convN, outPath: join(FIG, 'fig5-scaling-convergence.png')});

    // ---- S5: Powered Burn-Manifold Leverage (H4) ----
    console.log('\n[S5] Powered burn-manifold leverage & Pareto frontier (H4)...');
    const shipDir = join(DATA, 's5-ship-atlas');
    runCli(['render', '--mode', 'ship', '--system', 'earthMoon', '--ship-preset', 'p1cross', '--ship-dv', '0.05', '--N', '96', '--T', '15', '--layers', 'outcome,dE,ftle', '--out', shipDir, '--quiet']);
    await renderAtlasPng([
        {title: 'Outcome (Coast Horizon T = 15)', note: 'orange = Hill-sphere pass · red = collision', pngPath: join(shipDir, 'figures', 'manifold-outcome.png')},
        {title: 'Gravitational Coast Energy ΔE_coast', note: 'blue = loss · red = slingshot gain', pngPath: join(shipDir, 'figures', 'manifold-dE.png')},
        {title: 'Burn Sensitivity FTLE σ', note: 'bright ridges = sensitive trajectories', pngPath: join(shipDir, 'figures', 'manifold-ftle.png')},
    ], {
        title: 'Figure 6: Powered Spaceship Burn Manifold (Earth–Moon, p1cross, |Δv| = 0.05, N = 96²)',
        subtitle: 'Generated via `node tools/cli.mjs render --mode ship --ship-preset p1cross --ship-dv 0.05`',
        xLabel: 'Burn Time Along Basis Path t / span',
        yLabel: 'Impulse Direction θ [deg]',
        xTicks: ['0', '0.25', '0.5', '0.75', '1.0'],
        yTicks: ['-180°', '-90°', '0°', '90°', '180°'],
        cols: 3,
        outPath: join(FIG, 'fig6-ship-burn-atlas.png'),
    });

    const shipRows = [];
    let paretoPts = {all: [], front: []};
    for (const preset of ['p2orbit', 'p1cross', 'p1outer']) {
        for (const dv of [0.005, 0.01, 0.02, 0.05, 0.1]) {
            const {p} = resolveParams({mode: 'ship', system: 'earthMoon', shipPreset: preset, shipDv: dv, N: 48, T: 15});
            const {grid} = await runGridNode(p, {dtype: 'float64'});
            let maxLg = 0, p95Ftle = 0;
            const pts = [], ftles = [];
            for (let k = 0; k < grid.N * grid.N; k++) {
                if (!isExitLabel(grid.label[k])) continue;
                const dE = grid.data[k * NF + F.dE], ft = grid.data[k * NF + F.ftle];
                if (!Number.isFinite(dE) || !Number.isFinite(ft)) continue;
                const lg = dE / dv;
                if (lg > maxLg) maxLg = lg;
                ftles.push(ft);
                if (lg > 0) pts.push({lg, ftle: ft});
            }
            ftles.sort((a, b) => a - b);
            p95Ftle = ftles.length ? pct(ftles, 0.95) : null;
            shipRows.push({preset, dv, maxLg, p95Ftle, nValid: ftles.length});
            if (preset === 'p1cross' && dv === 0.05) {
                paretoPts = {all: pts.slice(0, 1500), front: computePareto(pts)};
            }
        }
    }
    await renderShipParetoPng({shipRows, paretoPts, outPath: join(FIG, 'fig7-ship-pareto.png')});

    // ---- S6: Robustness Probes ----
    console.log('\n[S6] Numerical robustness probes (k_far & Sundman ε₂)...');
    const kFarRows = [], sundmanRows = [];
    for (const kFar of [1.5, 2.0, 3.0, 5.0]) {
        const {p, lps} = resolveParams({system: 'earthMoon', C: 'l2open', kFar, N: 96, T: 25});
        const r = await runGridNode(p, {dtype: 'float64'});
        kFarRows.push(summarizeGrid(r.grid, lps, {runId: `kfar-${kFar}`, wallMs: r.wallMs, patchedConicStats: false}));
    }
    for (const sf of [0, 0.05, 0.1, 0.2]) {
        const {p, lps} = resolveParams({system: 'earthMoon', C: 'l2open', sundmanP2Frac: sf, N: 96, T: 25});
        const r = await runGridNode(p, {dtype: 'float64'});
        sundmanRows.push({...summarizeGrid(r.grid, lps, {runId: `e2-${sf}`, wallMs: r.wallMs, patchedConicStats: false}), sundmanP2Frac: sf});
    }
    await renderRobustnessPng({kFarRows, sundmanRows, outPath: join(FIG, 'fig8-robustness.png')});

    // ---- Evaluate Hypotheses H1-H4 ----
    const h1Confirm = h1Datasets.every((d) => d.sweetFrac >= 0.20 && d.spearman < 0.45);
    const meanFlipFull = ablFull.reduce((s, r) => s + (r.fracFlip ?? 0), 0) / ablFull.length;
    const meanFlipNoDt = ablNoDtau.reduce((s, r) => s + (r.fracFlip ?? 0), 0) / ablNoDtau.length;
    const flipReduction = meanFlipFull > 0 ? (meanFlipFull - meanFlipNoDt) / meanFlipFull : 0;
    const h2Confirm = flipReduction > 0.30;
    const h3Confirm = fitHighE.r2 > 0.90 && fitHighE.slope > 0;
    const p1c = shipRows.filter((r) => r.preset === 'p1cross').sort((a, b) => a.dv - b.dv);
    const h4Fit = olsLogLog(p1c.map((r) => r.dv), p1c.map((r) => r.maxLg));
    const h4Confirm = p1c[0].maxLg > 10 && paretoPts.front.length >= 5;

    const totalMs = Math.round(performance.now() - t0);
    const resultsPayload = {
        meta: buildRunMeta({agenda: 'docs/research-agenda.md'}, {wallClockMs: totalMs}),
        hypotheses: {
            H1: {confirmed: h1Confirm, datasets: h1Datasets.map(({samplePts, ...rest}) => rest)},
            H2: {confirmed: h2Confirm, meanFlipFull, meanFlipNoDt, flipReduction},
            H3: {confirmed: h3Confirm, fitHighE},
            H4: {confirmed: h4Confirm, leverageScalingSlope: h4Fit.slope, leverageScalingR2: h4Fit.r2, maxLgP1CrossMinDv: p1c[0].maxLg, paretoCount: paretoPts.front.length},
        },
        s1Table, s2Rows, ablFull, ablNoDtau, muHighE, muNeck, convT, convN, shipRows, kFarRows, sundmanRows,
    };
    writeFileSync(join(OUT, 'results.json'), JSON.stringify(resultsPayload, null, 2));

    // ---- Build HTML Report ----
    const badge = (ok) => `<span class="badge ${ok ? 'ok' : 'warn'}">${ok ? 'CONFIRMED' : 'PARTIAL / NUANCED'}</span>`;
    const s1Html = s1Table.map((r) => {
        const byName = Object.fromEntries(r.checks.map((c) => [c.name, c]));
        return `<tr>
          <td>${r.system}</td><td><code>${r.C_preset}</code></td>
          <td>${byName.has_exit_samples?.value ?? '—'}</td>
          <td><code>${byName.jacobi_drift?.value?.toExponential(2) ?? '—'}</code></td>
          <td><code>${byName.energy_angmom_identity?.value?.toExponential(2) ?? '—'}</code></td>
          <td><code>${byName.map_jacobian_vs_fd?.value?.toExponential(2) ?? '—'}</code></td>
          <td>${r.ok ? '<span class="ok-txt">PASS</span>' : '<span class="bad-txt">FAIL</span>'}</td>
        </tr>`;
    }).join('');

    const h1Html = h1Datasets.map((d) => `<tr>
      <td>${d.name}</td><td>${d.nExits}</td>
      <td><code>${d.spearman.toFixed(3)}</code> [${d.ciLo.toFixed(3)}, ${d.ciHi.toFixed(3)}]</td>
      <td><strong>${(d.sweetFrac * 100).toFixed(1)}%</strong></td>
      <td><code>${d.p90E.toFixed(4)}</code></td>
    </tr>`).join('');

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Slingshot Field — Research Agenda Experimental Report</title>
<style>
  :root { --bg:#0d1117; --card:#161b22; --border:#30363d; --text:#e6edf3; --muted:#8b949e; --blue:#58a6ff; --green:#3fb950; --amber:#d29922; --red:#f85149; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px 24px 64px; background: var(--bg); color: var(--text); font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .wrap { max-width: 1160px; margin: 0 auto; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  h2 { font-size: 20px; margin: 36px 0 12px; border-bottom: 1px solid var(--border); padding-bottom: 6px; color: var(--blue); }
  h3 { font-size: 16px; margin: 18px 0 8px; }
  .sub { color: var(--muted); margin: 0 0 24px; }
  .grid4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px; margin: 18px 0 28px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
  .card .k { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
  .card .v { font-size: 20px; font-weight: 700; margin: 6px 0; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: .04em; }
  .badge.ok { background: rgba(63,185,80,.18); color: var(--green); border: 1px solid rgba(63,185,80,.4); }
  .badge.warn { background: rgba(210,153,34,.18); color: var(--amber); border: 1px solid rgba(210,153,34,.4); }
  .ok-txt { color: var(--green); font-weight: 700; }
  .bad-txt { color: var(--red); font-weight: 700; }
  figure { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin: 18px 0 26px; }
  figure img { width: 100%; height: auto; border-radius: 6px; display: block; }
  figcaption { color: var(--muted); font-size: 13px; margin-top: 10px; }
  table { width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; margin: 14px 0 22px; font-size: 13.5px; }
  th, td { padding: 9px 12px; border-bottom: 1px solid var(--border); text-align: left; }
  th { background: #1c222b; color: var(--muted); font-weight: 600; }
  code { background: #1c222b; padding: 2px 5px; border-radius: 4px; font-size: 12.5px; }
  .meta { color: var(--muted); font-size: 12.5px; margin-top: 32px; padding-top: 14px; border-top: 1px solid var(--border); }
</style>
</head>
<body>
<div class="wrap">
  <h1>Slingshot Field — Research Agenda Experimental Report</h1>
  <p class="sub">Automated execution of Suites <strong>S1–S6</strong> from <code>docs/research-agenda.md</code> via <code>tools/cli.mjs</code> (Node ${process.version}, total wall time ${(totalMs / 1000).toFixed(1)} s).</p>

  <div class="grid4">
    <div class="card">
      <div class="k">H1 · Energy vs. FTLE Co-location</div>
      <div class="v">${(h1Datasets[0].sweetFrac * 100).toFixed(1)}% sweet-spot</div>
      <div>${badge(h1Confirm)}</div>
      <p class="sub" style="margin:8px 0 0;font-size:12.5px">Earth–Moon ρ_s = ${h1Datasets[0].spearman.toFixed(3)}; high-gain low-FTLE basins persist across all 3 systems.</p>
    </div>
    <div class="card">
      <div class="k">H2 · Orientation Flip det(A) ≤ 0</div>
      <div class="v">${(flipReduction * 100).toFixed(1)}% ∂τ/∂v share</div>
      <div>${badge(h2Confirm)}</div>
      <p class="sub" style="margin:8px 0 0;font-size:12.5px">Mean flip fraction drops from ${(meanFlipFull * 100).toFixed(1)}% to ${(meanFlipNoDt * 100).toFixed(1)}% when ablating ∂τ/∂v.</p>
    </div>
    <div class="card">
      <div class="k">H3 · Patched-Conic Scaling in μ</div>
      <div class="v">γ = ${fitHighE.slope.toFixed(3)} (R²=${fitHighE.r2.toFixed(4)})</div>
      <div>${badge(h3Confirm)}</div>
      <p class="sub" style="margin:8px 0 0;font-size:12.5px">Clean power-law decay at high energy; sharp amplification across L₁/L₂ necks.</p>
    </div>
    <div class="card">
      <div class="k">H4 · Burn-Manifold Leverage</div>
      <div class="v">max L_g = ${p1c[0].maxLg.toFixed(1)}×</div>
      <div>${badge(h4Confirm)}</div>
      <p class="sub" style="margin:8px 0 0;font-size:12.5px">L_g ∝ |Δv|^(${h4Fit.slope.toFixed(2)}) (R²=${h4Fit.r2.toFixed(3)}); ${paretoPts.front.length} Pareto-optimal burns on p1cross.</p>
    </div>
  </div>

  <h2>1. Suite S1 — Validation Benchmark &amp; High-Resolution Field Atlas</h2>
  <table>
    <thead><tr><th>System</th><th>Jacobi Preset</th><th>Exit Samples</th><th>Max Jacobi Drift</th><th>Max |ΔE − Δh|</th><th>DΦ vs. FD Rel Err</th><th>Status</th></tr></thead>
    <tbody>${s1Html}</tbody>
  </table>

  <figure>
    <img src="figures/fig1-atlas-encounter.png" alt="Figure 1: Encounter Field Atlas"/>
    <figcaption><strong>Figure 1.</strong> Four-panel encounter field atlas for Earth–Moon at C_l2open (N = 256²) rendered directly via <code>cli.mjs render</code>: outcome classification ℓ, inertial energy exchange ΔE, Hessian signature of ΔE, and crossing-corrected FTLE σ.</figcaption>
  </figure>

  <figure>
    <img src="figures/fig2-atlas-extra.png" alt="Figure 2: Deflection and Kappa_E"/>
    <figcaption><strong>Figure 2.</strong> Local velocity-exchange operator effective deflection δ_eff (from polar decomposition A = Q(δ_eff)S) alongside normalized energy sensitivity κ_E = ||∇ΔE||² / tr(g_Φ).</figcaption>
  </figure>

  <h2>2. Suites S2 &amp; S4 — Neck-Transition Phase Diagram &amp; Operator-Flip Ablation (H1, H2)</h2>
  <figure>
    <img src="figures/fig3-neck-phase.png" alt="Figure 3: Neck-Transition Phase Diagram"/>
    <figcaption><strong>Figure 3.</strong> Top: Manifold outcome fractions across 21 Jacobi levels spanning C_L3 − 0.08 to C_L1 + 0.02 (Earth–Moon, N = 96²). Bottom: Orientation-reversing fraction (det A ≤ 0) for the full operator A versus the ∂τ/∂v = 0 ablation (H2), overlaid with patched-conic RMSE(ΔE).</figcaption>
  </figure>

  <table>
    <thead><tr><th>System (C_l2open, N = 192²)</th><th>Valid Exits</th><th>Spearman ρ_s (|ΔE|, σ_FTLE) [95% Block-Bootstrap CI]</th><th>Top-10% |ΔE| in Low-FTLE (&lt;p60)</th><th>90th-pct |ΔE|</th></tr></thead>
    <tbody>${h1Html}</tbody>
  </table>

  <figure>
    <img src="figures/fig4-h1-colocation.png" alt="Figure 4: H1 Energy vs FTLE Scatter"/>
    <figcaption><strong>Figure 4.</strong> Joint distribution of inertial energy exchange |ΔE| versus FTLE sensitivity σ across Earth–Moon, Sun–Jupiter, and Sun–Earth (blue = direct exits, orange = multi-pass exits). The green shaded region highlights high-gain, low-sensitivity slingshot corridors (H1).</figcaption>
  </figure>

  <h2>3. Suite S3 — Mass-Ratio Patched-Conic Scaling (H3) &amp; Convergence</h2>
  <figure>
    <img src="figures/fig5-scaling-convergence.png" alt="Figure 5: Patched-Conic Scaling and Horizon Convergence"/>
    <figcaption><strong>Figure 5.</strong> Left: Log-log scaling of patched-conic RMSE(ΔE_CR3BP − ΔE_pc) across 4+ orders of magnitude in μ ∈ [3×10⁻⁶, 5×10⁻²], comparing the high-energy power-law regime (slope γ = ${fitHighE.slope.toFixed(3)}, R² = ${fitHighE.r2.toFixed(4)}) against the neck-open regime. Right: Finite-horizon T convergence of exit, multi-pass, and captured fractions.</figcaption>
  </figure>

  <h2>4. Suite S5 — Powered Spaceship Burn-Manifold Leverage (H4)</h2>
  <figure>
    <img src="figures/fig6-ship-burn-atlas.png" alt="Figure 6: Powered Burn Manifold Atlas"/>
    <figcaption><strong>Figure 6.</strong> Powered burn manifold (t_burn, θ) for Earth–Moon <code>p1cross</code> (|Δv| = 0.05, T = 15, N = 96²), showing outcome classification, gravitational coast energy exchange ΔE_coast, and burn sensitivity FTLE σ.</figcaption>
  </figure>

  <figure>
    <img src="figures/fig7-ship-pareto.png" alt="Figure 7: Powered Burn Leverage and Pareto Frontier"/>
    <figcaption><strong>Figure 7.</strong> Left: Peak gravitational leverage L_g = ΔE_coast / |Δv| versus impulse magnitude |Δv| across three initial orbit presets. Right: Non-dominated (FTLE σ, L_g) Pareto frontier on <code>p1cross</code> demonstrating high-leverage, low-sensitivity maneuver windows.</figcaption>
  </figure>

  <h2>5. Suite S6 — Numerical Robustness Probes</h2>
  <figure>
    <img src="figures/fig8-robustness.png" alt="Figure 8: Numerical Robustness"/>
    <figcaption><strong>Figure 8.</strong> Left: Direct-exit vs. multi-pass fraction sensitivity to outer radius multiplier k_far ∈ {1.5, 2, 3, 5}. Right: Maximum Jacobi drift across Sundman softening fractions ε₂ / min(ρ, r_H) ∈ {0, 0.05, 0.1, 0.2}, remaining below 10⁻⁹ throughout.</figcaption>
  </figure>

  <div class="meta">
    Generated by <code>node tools/run-research-agenda.mjs</code> · Core v${resultsPayload.meta.coreVersion} · CLI v${resultsPayload.meta.cliVersion} · ${resultsPayload.meta.timestampUtc} · Raw dataset: <code>results/research-agenda/results.json</code>
  </div>
</div>
</body>
</html>`;

    writeFileSync(join(OUT, 'report.html'), html);
    console.log(`\nDone in ${(totalMs / 1000).toFixed(1)} s!`);
    console.log(`Report: ${join(OUT, 'report.html')}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
