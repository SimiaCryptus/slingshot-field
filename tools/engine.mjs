import os from 'node:os';
import {execSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {SYSTEMS} from '../src/config/systems.js';
import {DEFAULTS} from '../src/config/defaults.js';
import {centerOf, CORE_VERSION, hillRadius, isExitLabel, LABEL} from '../src/core/conventions.js';
import {lagrangePoints} from '../src/core/lagrange.js';
import {
    coordAt, F, FIELD_NAMES, FULL_DOMAIN, NF, SHIP_DOMAIN, windowDomain,
} from '../src/core/grid.js';
import {postprocess} from '../src/core/differential.js';
import {computeTile} from '../src/core/tile.js';
import {propagate} from '../src/core/encounter.js';
import {computeFields, mapJacobian} from '../src/core/fields.js';
import {patchedConicPredict} from '../src/core/patchedConic.js';
import {angMom, inertialEnergy, jacobi, keplerE1} from '../src/core/cr3bp.js';
import {BasisWalker, propagateShip, SHIP_PRESETS} from '../src/core/ship.js';

export const CLI_VERSION = '1.0.0';
const WORKER_URL = new URL('./nodeWorker.mjs', import.meta.url);

/** Deterministic Mulberry32 PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export class ParamError extends Error {
    constructor(msg) {
        super(msg);
        this.code = 'INVALID_PARAMS';
    }
}

export function cPresetValue(name, lps) {
    const [L1, L2, L3] = lps;
    const map = {
        l1closed: L1.C + 0.01,
        l1open: (L1.C + L2.C) / 2,
        l2open: (L2.C + L3.C) / 2,
        l3open: L3.C - 0.01,
    };
    if (!(name in map)) throw new ParamError(`Unknown C preset "${name}". Expected l1closed|l1open|l2open|l3open or a number.`);
    return map[name];
}

/** Validate and resolve CLI / config options into a canonical parameter object p and Lagrange points lps. */
export function resolveParams(opts = {}) {
    const sysKey = opts.system ?? DEFAULTS.system;
    const base = SYSTEMS[sysKey] ?? SYSTEMS[DEFAULTS.system];
    if (sysKey !== 'custom' && !SYSTEMS[sysKey]) {
        throw new ParamError(`Unknown system "${sysKey}". Valid: ${Object.keys(SYSTEMS).join(', ')}, custom`);
    }
    const mu = opts.mu != null ? Number(opts.mu) : base.mu;
    const L = opts.L != null ? Number(opts.L) : base.L;
    const R1km = opts.R1 != null ? Number(opts.R1) : base.R1;
    const R2km = opts.R2 != null ? Number(opts.R2) : base.R2;
    const GM = opts.GM != null ? Number(opts.GM) : base.GM;
    const mode = opts.mode ?? 'encounter';
    const center = opts.center ?? DEFAULTS.center;
    const rhoFactor = opts.rhoFactor != null ? Number(opts.rhoFactor) : DEFAULTS.rhoFactor;
    const kFar = opts.kFar != null ? Number(opts.kFar) : DEFAULTS.kFar;
    const N = opts.N != null ? Number(opts.N) : DEFAULTS.N;
    const T = opts.T != null ? Number(opts.T) : DEFAULTS.T;
    const rtol = opts.rtol != null ? Number(opts.rtol) : DEFAULTS.rtol;
    const atol = opts.atol != null ? Number(opts.atol) : rtol;
    const maxSteps = opts.maxSteps != null ? Number(opts.maxSteps) : DEFAULTS.maxSteps;
    const sundmanP1 = opts.sundmanP1 != null ? Number(opts.sundmanP1) : DEFAULTS.sundmanP1;
    const sundmanP2Frac = opts.sundmanP2Frac != null ? Number(opts.sundmanP2Frac) : DEFAULTS.sundmanP2Frac;
    const ablateDtau = Boolean(opts.ablateDtau);

    if (!(mu > 0 && mu <= 0.5)) throw new ParamError('mu must lie in (0, 0.5]');
    if (!(L > 0)) throw new ParamError('L must be > 0');
    if (!(R1km >= 0) || !(R2km >= 0)) throw new ParamError('R1 and R2 must be >= 0');
    if (!(GM > 0)) throw new ParamError('GM must be > 0');
    if (!['encounter', 'ship'].includes(mode)) throw new ParamError('mode must be "encounter" or "ship"');
    if (!['secondary', 'primary', 'barycentre'].includes(center)) throw new ParamError('center must be secondary|primary|barycentre');
    if (!(rhoFactor > 0)) throw new ParamError('rho-factor must be > 0');
    if (!(kFar > 1)) throw new ParamError('k-far must be > 1');
    if (!Number.isInteger(N) || N < 2 || N > DEFAULTS.maxN) throw new ParamError(`N must be an integer in [2, ${DEFAULTS.maxN}]`);
    if (!(T > 0)) throw new ParamError('T must be > 0');
    if (!(rtol > 0) || !(atol > 0)) throw new ParamError('rtol and atol must be > 0');
    if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new ParamError('max-steps must be a positive integer');
    if (!(sundmanP1 >= 0) || !(sundmanP2Frac >= 0)) throw new ParamError('Sundman parameters must be >= 0');

    const lps = lagrangePoints(mu);
    const {cx, m} = centerOf(center, mu);
    const rho = hillRadius(mu) * rhoFactor;

    let dom = mode === 'ship' ? SHIP_DOMAIN : FULL_DOMAIN;
    if (opts.window) {
        const w = Array.isArray(opts.window) ? opts.window.map(Number) : String(opts.window).split(',').map(Number);
        if (w.length !== 4 || !w.every(Number.isFinite) || !(w[1] > w[0] && w[3] > w[2])) {
            throw new ParamError('window must be x0,x1,y0,y1 with x1 > x0 and y1 > y0');
        }
        dom = windowDomain(w[0], w[1], w[2], w[3]);
    }

    let C;
    let ship = null;
    if (mode === 'ship') {
        let s0;
        if (opts.shipS0) {
            s0 = Array.isArray(opts.shipS0) ? opts.shipS0.map(Number) : String(opts.shipS0).split(',').map(Number);
            if (s0.length !== 4 || !s0.every(Number.isFinite)) throw new ParamError('ship-s0 must be 4 finite numbers: x,y,vx,vy');
        } else {
            const presetKey = opts.shipPreset ?? 'p2orbit';
            if (!SHIP_PRESETS[presetKey]) {
                throw new ParamError(`Unknown ship-preset "${presetKey}". Valid: ${Object.keys(SHIP_PRESETS).join(', ')}`);
            }
            s0 = SHIP_PRESETS[presetKey].make(mu);
        }
        const dv = opts.shipDv != null ? Number(opts.shipDv) : 0.05;
        const span = opts.shipSpan != null ? Number(opts.shipSpan) : 6.2832;
        if (!(dv >= 0)) throw new ParamError('ship-dv must be >= 0');
        if (!(span > 0)) throw new ParamError('ship-span must be > 0');
        C = jacobi(s0, mu);
        ship = {s0, dv, span};
    } else {
        const rawC = opts.C ?? 'l1open';
        if (typeof rawC === 'number' && Number.isFinite(rawC)) {
            C = rawC;
        } else if (Number.isFinite(Number(rawC)) && String(rawC).trim() !== '') {
            C = Number(rawC);
        } else {
            C = cPresetValue(String(rawC), lps);
        }
    }

    const p = {
        system: sysKey, mode, dom, mu, L,
        R1: R1km / L, Rbody: R2km / L, GM,
        center, cx, mc: m,
        C, rhoFactor, rho, kFar, rhoFar: rho * kFar,
        T, rtol, atol, N, maxSteps,
        sundmanP1, sundmanP2Frac, ablateDtau,
        ...(ship ? {ship} : {}),
    };
    return {p, lps};
}

/** Run an N×N grid in parallel using node:worker_threads (or inline if concurrency === 1). */
export async function runGridNode(p, {
    concurrency = Math.max(1, (os.availableParallelism?.() ?? os.cpus().length) - 1),
    dtype = 'float32',
    timeoutMs = 600_000,
    onProgress = null,
} = {}) {
    const t0 = performance.now();
    const N = p.N;
    const grid = {
        meta: p, N,
        dom: p.dom ?? FULL_DOMAIN,
        label: new Uint8Array(N * N).fill(LABEL.PENDING),
        data: dtype === 'float64' ? new Float64Array(N * N * NF).fill(NaN) : new Float32Array(N * N * NF).fill(NaN),
        post: null,
        complete: false,
        dtype,
    };

    const rowsPerTile = Math.max(1, Math.min(N, Math.floor(2048 / N)));
    const jobs = [];
    for (let j0 = 0; j0 < N; j0 += rowsPerTile) {
        const j1 = Math.min(N, j0 + rowsPerTile);
        jobs.push({tileId: jobs.length, j0, j1, count: (j1 - j0) * N});
    }

    const nWorkers = Math.max(1, Math.min(concurrency, jobs.length));
    if (nWorkers === 1) {
        let done = 0;
        for (const job of jobs) {
            if (timeoutMs > 0 && performance.now() - t0 > timeoutMs) {
                const err = new Error(`Timed out after ${timeoutMs} ms`);
                err.code = 'TIMEOUT';
                throw err;
            }
            const {label, data} = computeTile({p, j0: job.j0, j1: job.j1, dtype});
            grid.label.set(label, job.j0 * N);
            grid.data.set(data, job.j0 * N * NF);
            done += job.count;
            onProgress?.(done / (N * N));
        }
    } else {
        await new Promise((resolve, reject) => {
            const queue = jobs.slice();
            const workers = [];
            let remaining = jobs.length;
            let done = 0;
            let settled = false;
            const timer = timeoutMs > 0 ? setTimeout(() => {
                if (settled) return;
                settled = true;
                for (const w of workers) w.terminate();
                const err = new Error(`Timed out after ${timeoutMs} ms`);
                err.code = 'TIMEOUT';
                reject(err);
            }, timeoutMs) : null;

            const finish = (err) => {
                if (settled) return;
                settled = true;
                if (timer) clearTimeout(timer);
                for (const w of workers) w.terminate();
                if (err) reject(err); else resolve();
            };

            const dispatch = (w) => {
                const job = queue.shift();
                if (!job) return;
                w.postMessage({tileId: job.tileId, p, j0: job.j0, j1: job.j1, mask: null, dtype});
            };

            for (let i = 0; i < nWorkers; i++) {
                const w = new Worker(WORKER_URL);
                workers.push(w);
                w.on('message', (d) => {
                    if (settled) return;
                    grid.label.set(d.label, d.j0 * N);
                    grid.data.set(d.data, d.j0 * N * NF);
                    done += (d.j1 - d.j0) * N;
                    onProgress?.(done / (N * N));
                    if (--remaining === 0) finish(null);
                    else dispatch(w);
                });
                w.on('error', (err) => finish(err));
                dispatch(w);
            }
        });
    }

    postprocess(grid);
    grid.complete = true;
    return {grid, wallMs: Math.round(performance.now() - t0)};
}

function quantile(sorted, q) {
    if (!sorted.length) return null;
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))];
}

/** Compute the full summary row specified in docs/cli-plan.md §5.1. */
export function summarizeGrid(grid, lps, {runId = 'run', wallMs = 0, patchedConicStats = true} = {}) {
    const p = grid.meta;
    const N = grid.N;
    const nTotal = N * N;
    const counts = {[LABEL.FORBIDDEN]: 0, [LABEL.EXIT]: 0, [LABEL.COLLISION]: 0, [LABEL.CAPTURED]: 0, [LABEL.MULTIPASS]: 0};

    const dEs = [], s1s = [], ftles = [], kappaEs = [], drifts = [], errEHs = [], asyms = [];
    let dESum = 0, dEAbsSum = 0, dE1Max = -Infinity, dvIMax = 0, flipCount = 0, deltaAbsSum = 0, exitValid = 0;
    const sigCounts = [0, 0, 0, 0];
    let sigValid = 0;
    let pcSqErr = 0, pcAbsErr = 0, pcMaxErr = 0, pcDeltaErr = 0, pcCount = 0;

    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const l = grid.label[k];
        if (l in counts) counts[l]++;
        if (!isExitLabel(l)) continue;
        const o = k * NF;
        const dE = grid.data[o + F.dE];
        if (!Number.isFinite(dE)) continue;
        exitValid++;
        dEs.push(dE);
        dESum += dE;
        dEAbsSum += Math.abs(dE);

        const dE1 = grid.data[o + F.dE1];
        if (Number.isFinite(dE1) && dE1 > dE1Max) dE1Max = dE1;

        const dv = Math.hypot(grid.data[o + F.dvx], grid.data[o + F.dvy]);
        if (Number.isFinite(dv) && dv > dvIMax) dvIMax = dv;

        if (grid.data[o + F.flip] > 0.5) flipCount++;
        const s1 = grid.data[o + F.s1];
        if (Number.isFinite(s1)) s1s.push(s1);
        const deff = grid.data[o + F.deltaEff];
        if (Number.isFinite(deff)) deltaAbsSum += Math.abs(deff);
        const ft = grid.data[o + F.ftle];
        if (Number.isFinite(ft)) ftles.push(ft);
        const ke = grid.data[o + F.kappaE];
        if (Number.isFinite(ke)) kappaEs.push(ke);
        const dr = grid.data[o + F.jacobiDrift];
        if (Number.isFinite(dr)) drifts.push(dr);
        const eh = grid.data[o + F.errEH];
        if (Number.isFinite(eh)) errEHs.push(eh);

        if (grid.post) {
            const sg = grid.post.sig[k];
            if (Number.isFinite(sg) && sg >= 0 && sg <= 3) {
                sigCounts[sg]++;
                sigValid++;
            }
            const as = grid.post.asym[k];
            if (Number.isFinite(as)) asyms.push(as);
        }

        if (patchedConicStats && p.mode === 'encounter') {
            const [a, b] = coordAt(i, j, N, grid.dom);
            const pc = patchedConicPredict(a, b, p);
            if (pc && Number.isFinite(pc.dE)) {
                const err = Math.abs(dE - pc.dE);
                pcSqErr += err * err;
                pcAbsErr += err;
                if (err > pcMaxErr) pcMaxErr = err;
                if (Number.isFinite(deff)) {
                    let dd = Math.abs(deff - pc.delta);
                    if (dd > Math.PI) dd = 2 * Math.PI - dd;
                    pcDeltaErr += dd;
                }
                pcCount++;
            }
        }
    }

    for (const arr of [dEs, s1s, ftles, kappaEs, drifts, errEHs, asyms]) arr.sort((a, b) => a - b);
    const dEMean = exitValid ? dESum / exitValid : null;
    let dEVar = 0;
    if (exitValid) {
        for (const v of dEs) dEVar += (v - dEMean) ** 2;
        dEVar = Math.sqrt(dEVar / exitValid);
    }

    return {
        runId,
        system: p.system,
        mode: p.mode,
        mu: p.mu,
        C: p.C,
        C_rel_L1: p.C - lps[0].C,
        C_rel_L2: p.C - lps[1].C,
        rhoFactor: p.rhoFactor,
        rho: p.rho,
        kFar: p.kFar,
        center: p.center,
        N,
        T: p.T,
        rtol: p.rtol,
        wallMs,
        nTotal,
        nForbidden: counts[LABEL.FORBIDDEN],
        nExit: counts[LABEL.EXIT],
        nMultipass: counts[LABEL.MULTIPASS],
        nCollision: counts[LABEL.COLLISION],
        nCaptured: counts[LABEL.CAPTURED],
        fracExit: counts[LABEL.EXIT] / nTotal,
        fracMultipass: counts[LABEL.MULTIPASS] / nTotal,
        fracCaptured: counts[LABEL.CAPTURED] / nTotal,
        fracCollision: counts[LABEL.COLLISION] / nTotal,
        dE_mean: dEMean,
        dE_std: exitValid ? dEVar : null,
        dE_min: dEs.length ? dEs[0] : null,
        dE_max: dEs.length ? dEs[dEs.length - 1] : null,
        dE_p05: quantile(dEs, 0.05),
        dE_p50: quantile(dEs, 0.50),
        dE_p95: quantile(dEs, 0.95),
        dE_abs_mean: exitValid ? dEAbsSum / exitValid : null,
        dE1_max: Number.isFinite(dE1Max) ? dE1Max : null,
        dvI_max: exitValid ? dvIMax : null,
        fracFlip: exitValid ? flipCount / exitValid : null,
        s1_median: quantile(s1s, 0.50),
        s1_p95: quantile(s1s, 0.95),
        deltaEff_abs_mean: exitValid ? deltaAbsSum / exitValid : null,
        ftle_median: quantile(ftles, 0.50),
        ftle_p95: quantile(ftles, 0.95),
        ftle_max: ftles.length ? ftles[ftles.length - 1] : null,
        kappaE_median: quantile(kappaEs, 0.50),
        kappaE_p95: quantile(kappaEs, 0.95),
        sig_frac_min: sigValid ? sigCounts[0] / sigValid : null,
        sig_frac_max: sigValid ? sigCounts[1] / sigValid : null,
        sig_frac_saddle: sigValid ? sigCounts[2] / sigValid : null,
        sig_frac_fold: sigValid ? sigCounts[3] / sigValid : null,
        pc_dE_rmse: pcCount ? Math.sqrt(pcSqErr / pcCount) : null,
        pc_dE_mae: pcCount ? pcAbsErr / pcCount : null,
        pc_dE_maxErr: pcCount ? pcMaxErr : null,
        pc_delta_mae: pcCount ? pcDeltaErr / pcCount : null,
        jacobiDrift_max: drifts.length ? drifts[drifts.length - 1] : null,
        jacobiDrift_p99: quantile(drifts, 0.99),
        errEH_max: errEHs.length ? errEHs[errEHs.length - 1] : null,
        errEH_p99: quantile(errEHs, 0.99),
        hessAsym_p95: quantile(asyms, 0.95),
    };
}

/** Write browser-compatible binary grid dump (JSON header line + Uint8 labels + Float32/Float64 data). */
export function writeGridBin(grid, filePath) {
    const header = Buffer.from(JSON.stringify({
        meta: grid.meta,
        fields: FIELD_NAMES,
        dtype: grid.dtype ?? 'float32',
        complete: grid.complete,
        version: CORE_VERSION,
    }) + '\n', 'utf8');
    const labelBuf = Buffer.from(grid.label.buffer, grid.label.byteOffset, grid.label.byteLength);
    const dataBuf = Buffer.from(grid.data.buffer, grid.data.byteOffset, grid.data.byteLength);
    writeFileSync(filePath, Buffer.concat([header, labelBuf, dataBuf]));
}

/** Integrate a single trajectory and return full time-series rows + summary fields. */
export function runTrajectory(p, a, b) {
    let r;
    if (p.mode === 'ship') {
        const walker = new BasisWalker(p.ship.s0, p);
        const tBurn = Math.max(0, (a / (2 * Math.PI)) * p.ship.span);
        const sb = walker.at(tBurn);
        if (!sb) return {label: LABEL.COLLISION, rows: [], fields: null, patchedConic: null};
        r = propagateShip(sb, b, p, {withSTM: true, record: true, maxSteps: p.maxSteps});
    } else {
        r = propagate(a, b, p, {withSTM: true, record: true, maxSteps: p.maxSteps});
    }
    const fields = {};
    if (r.exitY) {
        const buf = new Float64Array(NF).fill(NaN);
        computeFields(r, p, buf, 0);
        FIELD_NAMES.forEach((name, idx) => {
            fields[name] = buf[idx];
        });
    }
    const rows = [];
    if (r.traj && r.trajT) {
        const cx = p.cx ?? 1 - p.mu;
        for (let idx = 0; idx < r.trajT.length; idx++) {
            const x = r.traj[2 * idx], y = r.traj[2 * idx + 1], t = r.trajT[idx];
            rows.push({
                step: idx, t, x, y,
                r1: Math.hypot(x + p.mu, y),
                r2: Math.hypot(x - 1 + p.mu, y),
                rc: Math.hypot(x - cx, y),
            });
        }
    }
    const summary = {
        alpha: a, beta: b, label: r.label, nPasses: r.nPasses ?? 0, rPeri: r.rPeri ?? null,
        C_in: r.sIn ? jacobi(r.sIn, p.mu) : null,
        E_in: r.sIn ? inertialEnergy(r.sIn, p.mu) : null,
        h_in: r.sIn ? angMom(r.sIn) : null,
        E1_in: r.sIn ? keplerE1(r.sIn, p.mu) : null,
        C_out: r.exitY ? jacobi(r.exitY, p.mu) : null,
        E_out: r.exitY ? inertialEnergy(r.exitY, p.mu) : null,
        h_out: r.exitY ? angMom(r.exitY) : null,
        E1_out: r.exitY ? keplerE1(r.exitY, p.mu) : null,
        fields: r.exitY ? fields : null,
        patchedConic: p.mode === 'encounter' ? patchedConicPredict(a, b, p) : null,
    };
    return {summary, rows};
}

/** Run conservation, STM, and central-FD verification checks on a grid. */
export async function verifyRun(p, lps, {concurrency, timeoutMs} = {}) {
    const {grid, wallMs} = await runGridNode(p, {concurrency, dtype: 'float64', timeoutMs});
    const summary = summarizeGrid(grid, lps, {runId: 'verify', wallMs, patchedConicStats: true});
    const checks = [];

    const hasExits = (summary.nExit + summary.nMultipass) > 0;
    checks.push({name: 'has_exit_samples', pass: hasExits, value: summary.nExit + summary.nMultipass});
    const driftTol = Math.max(1e-8, p.rtol * 1e3);
    checks.push({
        name: 'jacobi_drift',
        pass: hasExits && summary.jacobiDrift_max < driftTol,
        value: summary.jacobiDrift_max,
        threshold: driftTol,
    });
    checks.push({
        name: 'energy_angmom_identity',
        pass: hasExits && summary.errEH_max < driftTol,
        value: summary.errEH_max,
        threshold: driftTol,
    });

    // Spot-check DΦ against central finite differences on first direct exit
    let fdRelErr = null;
    if (p.mode === 'encounter') {
        const N = grid.N;
        for (let j = 0; j < N && fdRelErr == null; j++) for (let i = 0; i < N && fdRelErr == null; i++) {
            const k = j * N + i;
            if (grid.label[k] !== LABEL.EXIT) continue;
            const [a, b] = coordAt(i, j, N, grid.dom);
            const r = propagate(a, b, p, {withSTM: true});
            if (!r.exitY) continue;
            const h = 1e-7;
            const rp = propagate(a + h, b, p, {withSTM: false});
            const rm = propagate(a - h, b, p, {withSTM: false});
            if (!rp.exitY || !rm.exitY || rp.nPasses !== r.nPasses || rm.nPasses !== r.nPasses) continue;
            const {DP} = mapJacobian(r, p.mu, p.cx);
            let nrm = 0, err = 0;
            for (let c = 0; c < 4; c++) {
                const fd = (rp.exitY[c] - rm.exitY[c]) / (2 * h);
                nrm += DP[c * 2] ** 2;
                err += (fd - DP[c * 2]) ** 2;
            }
            fdRelErr = Math.sqrt(err) / (Math.sqrt(nrm) + 1e-12);
        }
        checks.push({
            name: 'map_jacobian_vs_fd',
            pass: fdRelErr != null && fdRelErr < 1e-3,
            value: fdRelErr,
            threshold: 1e-3,
        });
    }

    const ok = checks.every((c) => c.pass);
    return {ok, checks, grid, summary, wallMs};
}

/** Build run-meta.json payload. */
export function buildRunMeta(paramsPayload, extra = {}) {
    let gitSha = null, gitDirty = null;
    try {
        gitSha = execSync('git rev-parse HEAD', {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
        gitDirty = execSync('git status --porcelain', {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim().length > 0;
    } catch { /* not a git repo */ }
    return {
        cliVersion: CLI_VERSION,
        coreVersion: CORE_VERSION,
        gitSha,
        gitDirty,
        timestampUtc: new Date().toISOString(),
        nodeVersion: process.version,
        os: `${os.platform()} ${os.release()} (${os.arch()})`,
        cpuCount: os.availableParallelism?.() ?? os.cpus().length,
        params: paramsPayload,
        ...extra,
    };
}
