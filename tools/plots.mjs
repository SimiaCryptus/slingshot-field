import sharp from 'sharp';
import {readFileSync} from 'node:fs';

const BG = '#0d1117';
const PANEL = '#161b22';
const GRID = '#262f3d';
const TEXT = '#e6edf3';
const MUTED = '#8b949e';
const ACCENT = ['#58a6ff', '#f78166', '#3fb950', '#d2a8ff', '#f0883e', '#e3b341'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (v, d = 3) => (v == null || !Number.isFinite(v) ? '—' : Math.abs(v) > 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e4) ? v.toExponential(2) : v.toFixed(d));

async function svgToPng(svg, outPath, density = 144) {
    await sharp(Buffer.from(svg, 'utf8'), {density}).png({compressionLevel: 6}).toFile(outPath);
}

function pngDataUri(path) {
    return 'data:image/png;base64,' + readFileSync(path).toString('base64');
}

function niceTicks(min, max, count = 5) {
    if (!(max > min)) return [min];
    const span = max - min;
    const step = Math.pow(10, Math.floor(Math.log10(span / count)));
    const mult = [1, 2, 2.5, 5, 10].find((m) => span / (step * m) <= count + 1) ?? 10;
    const s = step * mult;
    const start = Math.ceil(min / s) * s;
    const ticks = [];
    for (let v = start; v <= max + 1e-12 * span; v += s) ticks.push(v);
    return ticks;
}

/** Compose a multi-panel manifold field atlas from PNGs produced by `cli.mjs render`. */
export async function renderAtlasPng(panels, {title, subtitle, xLabel = 'Entry Position α [deg]', yLabel = 'Entry Angle β [deg]', xTicks = ['0°', '90°', '180°', '270°', '360°'], yTicks = ['-90°', '-45°', '0°', '45°', '90°'], cols = 2, outPath}) {
    const rows = Math.ceil(panels.length / cols);
    const cellW = 420, cellH = 340, padL = 58, padR = 24, padT = 50, padB = 46;
    const headerH = 62, gap = 22;
    const W = cols * (cellW + padL + padR) + (cols + 1) * gap;
    const H = headerH + rows * (cellH + padT + padB) + (rows + 1) * gap;

    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="${gap}" y="30" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">${esc(title)}</text>`;
    body += `<text x="${gap}" y="50" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">${esc(subtitle)}</text>`;

    panels.forEach((p, idx) => {
        const col = idx % cols, row = Math.floor(idx / cols);
        const bx = gap + col * (cellW + padL + padR + gap);
        const by = headerH + gap + row * (cellH + padT + padB + gap);
        const ix = bx + padL, iy = by + padT;
        body += `<rect x="${bx}" y="${by}" width="${cellW + padL + padR}" height="${cellH + padT + padB}" rx="8" fill="${PANEL}" stroke="${GRID}"/>`;
        body += `<text x="${ix}" y="${by + 22}" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="600">${esc(p.title)}</text>`;
        if (p.note) body += `<text x="${ix}" y="${by + 39}" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">${esc(p.note)}</text>`;
        body += `<image href="${pngDataUri(p.pngPath)}" x="${ix}" y="${iy}" width="${cellW}" height="${cellH}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`;
        body += `<rect x="${ix}" y="${iy}" width="${cellW}" height="${cellH}" fill="none" stroke="#3b4758" stroke-width="1"/>`;
        xTicks.forEach((t, ti) => {
            const x = ix + (ti / (xTicks.length - 1)) * cellW;
            body += `<line x1="${x}" y1="${iy + cellH}" x2="${x}" y2="${iy + cellH + 5}" stroke="${MUTED}"/>`;
            body += `<text x="${x}" y="${iy + cellH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${esc(t)}</text>`;
        });
        yTicks.forEach((t, ti) => {
            const y = iy + cellH - (ti / (yTicks.length - 1)) * cellH;
            body += `<line x1="${ix - 5}" y1="${y}" x2="${ix}" y2="${y}" stroke="${MUTED}"/>`;
            body += `<text x="${ix - 8}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${esc(t)}</text>`;
        });
        body += `<text x="${ix + cellW / 2}" y="${iy + cellH + 36}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11.5">${esc(xLabel)}</text>`;
        body += `<text x="${bx + 15}" y="${iy + cellH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11.5" transform="rotate(-90 ${bx + 15} ${iy + cellH / 2})">${esc(yLabel)}</text>`;
    });

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}

/** Fig 3: Neck-transition phase diagram (outcome fractions + H2 ablation of fracFlip & pc_dE_rmse). */
export async function renderNeckPhasePng({sweepRows, ablationRows, lps, outPath}) {
    const W = 1040, H = 700;
    const padL = 72, padR = 78, padT = 76, gap = 54, pW = W - padL - padR, pH = 250;
    const rows = [...sweepRows].sort((a, b) => a.C - b.C);
    const cMin = rows[0].C, cMax = rows[rows.length - 1].C;
    const sx = (c) => padL + ((c - cMin) / (cMax - cMin || 1)) * pW;

    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="28" y="32" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">Figure 3: Hill-Neck Phase Diagram &amp; Operator-Flip Ablation (Earth–Moon)</text>`;
    body += `<text x="28" y="52" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Outcome fractions across Jacobi constant C (top) and orientation-reversing fraction det(A) ≤ 0 with vs. without ∂τ/∂v ablation (bottom, H2)</text>`;

    // Top panel: outcome fractions
    const y0 = padT;
    body += `<rect x="${padL}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const sy1 = (v) => y0 + pH - v * pH;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const y = sy1(t);
        body += `<line x1="${padL}" y1="${y}" x2="${padL + pW}" y2="${y}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">${(t * 100).toFixed(0)}%</text>`;
    }
    const seriesTop = [
        {key: 'fracExit', name: 'Direct Exit', color: '#58a6ff'},
        {key: 'fracMultipass', name: 'Multi-pass', color: '#f0883e'},
        {key: 'fracCaptured', name: 'Captured', color: '#a371f7'},
        {key: 'fracCollision', name: 'Collision', color: '#f85149'},
    ];
    for (const s of seriesTop) {
        const pts = rows.map((r) => `${sx(r.C).toFixed(1)},${sy1(r[s.key] ?? 0).toFixed(1)}`).join(' ');
        body += `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" points="${pts}"/>`;
    }
    // Lagrange markers
    const markers = [
        {name: 'C_L3', C: lps[2].C, color: '#3fb950'},
        {name: 'C_L2', C: lps[1].C, color: '#e3b341'},
        {name: 'C_L1', C: lps[0].C, color: '#f78166'},
    ];
    for (const m of markers) {
        if (m.C < cMin || m.C > cMax) continue;
        const x = sx(m.C);
        body += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + pH}" stroke="${m.color}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
        body += `<text x="${x + 4}" y="${y0 + 15}" fill="${m.color}" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="600">${m.name}</text>`;
    }
    // Legend top
    seriesTop.forEach((s, i) => {
        const lx = padL + 14 + i * 120;
        body += `<rect x="${lx}" y="${y0 + pH - 24}" width="12" height="4" fill="${s.color}"/>`;
        body += `<text x="${lx + 17}" y="${y0 + pH - 18}" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11">${s.name}</text>`;
    });
    body += `<text x="20" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 20 ${y0 + pH / 2})">Manifold Fraction</text>`;

    // Bottom panel: fracFlip (full vs ablated) + pc_dE_rmse
    const y1 = y0 + pH + gap;
    body += `<rect x="${padL}" y="${y1}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const fullAbl = [...ablationRows.full].sort((a, b) => a.C - b.C);
    const noDtau = [...ablationRows.ablated].sort((a, b) => a.C - b.C);
    const maxFlip = Math.max(0.05, ...fullAbl.map((r) => r.fracFlip ?? 0), ...noDtau.map((r) => r.fracFlip ?? 0)) * 1.1;
    const maxRmse = Math.max(0.05, ...rows.map((r) => r.pc_dE_rmse ?? 0)) * 1.1;
    const syFlip = (v) => y1 + pH - (v / maxFlip) * pH;
    const syRmse = (v) => y1 + pH - (v / maxRmse) * pH;

    for (const t of niceTicks(0, maxFlip, 4)) {
        const y = syFlip(t);
        body += `<line x1="${padL}" y1="${y}" x2="${padL + pW}" y2="${y}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="#f78166" font-family="DejaVu Sans, sans-serif" font-size="11">${(t * 100).toFixed(0)}%</text>`;
    }
    for (const t of niceTicks(0, maxRmse, 4)) {
        const y = syRmse(t);
        body += `<text x="${padL + pW + 10}" y="${y + 4}" fill="#3fb950" font-family="DejaVu Sans, sans-serif" font-size="11">${fmt(t, 2)}</text>`;
    }
    const ptsFull = fullAbl.map((r) => `${sx(r.C).toFixed(1)},${syFlip(r.fracFlip ?? 0).toFixed(1)}`).join(' ');
    const ptsNoDt = noDtau.map((r) => `${sx(r.C).toFixed(1)},${syFlip(r.fracFlip ?? 0).toFixed(1)}`).join(' ');
    const ptsRmse = rows.filter((r) => r.pc_dE_rmse != null).map((r) => `${sx(r.C).toFixed(1)},${syRmse(r.pc_dE_rmse).toFixed(1)}`).join(' ');
    body += `<polyline fill="none" stroke="#f78166" stroke-width="2.6" points="${ptsFull}"/>`;
    body += `<polyline fill="none" stroke="#d2a8ff" stroke-width="2.2" stroke-dasharray="6 4" points="${ptsNoDt}"/>`;
    body += `<polyline fill="none" stroke="#3fb950" stroke-width="2.2" points="${ptsRmse}"/>`;

    for (const m of markers) {
        if (m.C < cMin || m.C > cMax) continue;
        const x = sx(m.C);
        body += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y1 + pH}" stroke="${m.color}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
    }
    for (const t of niceTicks(cMin, cMax, 6)) {
        const x = sx(t);
        body += `<line x1="${x}" y1="${y1 + pH}" x2="${x}" y2="${y1 + pH + 5}" stroke="${MUTED}"/>`;
        body += `<text x="${x}" y="${y1 + pH + 20}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">${t.toFixed(3)}</text>`;
    }
    body += `<text x="${padL + pW / 2}" y="${H - 16}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Jacobi Constant C</text>`;
    body += `<text x="20" y="${y1 + pH / 2}" text-anchor="middle" fill="#f78166" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 20 ${y1 + pH / 2})">Flip Fraction det(A) ≤ 0</text>`;
    body += `<text x="${W - 18}" y="${y1 + pH / 2}" text-anchor="middle" fill="#3fb950" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 ${W - 18} ${y1 + pH / 2})">Patched-Conic RMSE(ΔE)</text>`;

    const legBot = [
        {name: 'fracFlip (Full A)', color: '#f78166'},
        {name: 'fracFlip (Ablated ∂τ/∂v = 0)', color: '#d2a8ff'},
        {name: 'Patched-Conic RMSE(ΔE) [right]', color: '#3fb950'},
    ];
    legBot.forEach((s, i) => {
        const lx = padL + 14 + i * 240;
        body += `<rect x="${lx}" y="${y1 + 12}" width="14" height="4" fill="${s.color}"/>`;
        body += `<text x="${lx + 20}" y="${y1 + 18}" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11">${s.name}</text>`;
    });

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}

/** Fig 4: Joint (|ΔE|, FTLE) scatter across 3 reference systems (H1). */
export async function renderH1ScatterPng(datasets, outPath) {
    const W = 1120, H = 430;
    const padT = 82, padB = 56, gap = 28, pW = 320, pH = H - padT - padB;
    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="28" y="32" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">Figure 4: Energy Exchange |ΔE| vs. FTLE Sensitivity σ Across Reference Systems (H1)</text>`;
    body += `<text x="28" y="52" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Shaded green box marks high-gain (top 10% |ΔE|), low-sensitivity (&lt; 60th-pct FTLE) slingshot corridors</text>`;

    datasets.forEach((ds, idx) => {
        const x0 = 56 + idx * (pW + gap + 26);
        const y0 = padT;
        body += `<rect x="${x0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
        const maxE = Math.max(1e-6, ds.p99E);
        const maxF = Math.max(1e-6, ds.p99Ftle);
        const sx = (v) => x0 + Math.min(1, Math.max(0, v / maxE)) * pW;
        const sy = (v) => y0 + pH - Math.min(1, Math.max(0, v / maxF)) * pH;

        // Shaded H1 sweet-spot box: |ΔE| >= p90E and ftle <= p60Ftle
        const bx = sx(ds.p90E), by = sy(ds.p60Ftle);
        body += `<rect x="${bx}" y="${by}" width="${x0 + pW - bx}" height="${y0 + pH - by}" fill="#3fb950" fill-opacity="0.16" stroke="#3fb950" stroke-dasharray="4 3"/>`;

        for (const pt of ds.samplePts) {
            const col = pt.mp ? '#f0883e' : '#58a6ff';
            body += `<circle cx="${sx(pt.absE).toFixed(1)}" cy="${sy(pt.ftle).toFixed(1)}" r="1.6" fill="${col}" fill-opacity="0.45"/>`;
        }
        body += `<text x="${x0}" y="${y0 - 10}" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="600">${esc(ds.name)}</text>`;
        body += `<text x="${x0 + pW}" y="${y0 - 10}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">ρ_s = ${ds.spearman.toFixed(3)} [${ds.ciLo.toFixed(2)}, ${ds.ciHi.toFixed(2)}]</text>`;
        body += `<text x="${x0 + 8}" y="${y0 + 18}" fill="#3fb950" font-family="DejaVu Sans, sans-serif" font-size="11">Sweet-spot top-10%: ${(ds.sweetFrac * 100).toFixed(1)}%</text>`;

        for (const t of niceTicks(0, maxE, 4)) {
            const x = sx(t);
            body += `<text x="${x}" y="${y0 + pH + 17}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10">${fmt(t, 2)}</text>`;
        }
        for (const t of niceTicks(0, maxF, 4)) {
            const y = sy(t);
            body += `<text x="${x0 - 6}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10">${fmt(t, 2)}</text>`;
        }
        body += `<text x="${x0 + pW / 2}" y="${H - 14}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11.5">|ΔE| (normalized)</text>`;
        if (idx === 0) body += `<text x="16" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11.5" transform="rotate(-90 16 ${y0 + pH / 2})">FTLE σ</text>`;
    });

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}

/** Fig 5: Patched-conic scaling vs μ (H3) + Horizon T / Grid N convergence. */
export async function renderScalingPng({muHighE, muNeck, fitHighE, convT, convN, outPath}) {
    const W = 1040, H = 430;
    const padT = 80, padB = 56, pW = 430, pH = H - padT - padB;
    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="28" y="32" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">Figure 5: Patched-Conic Breakdown Scaling in μ (H3) &amp; Horizon Convergence</text>`;
    body += `<text x="28" y="52" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Left: log-log RMSE(ΔE_CR3BP − ΔE_pc) vs. mass ratio μ; Right: capture/exit convergence with integration horizon T</text>`;

    // Left panel: log10(mu) vs log10(rmse)
    const x0 = 70, y0 = padT;
    body += `<rect x="${x0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const allPts = [...muHighE, ...muNeck].filter((r) => r.pc_dE_rmse > 0);
    const lxMin = Math.min(...allPts.map((r) => Math.log10(r.mu))) - 0.2;
    const lxMax = Math.max(...allPts.map((r) => Math.log10(r.mu))) + 0.2;
    const lyMin = Math.min(...allPts.map((r) => Math.log10(r.pc_dE_rmse))) - 0.3;
    const lyMax = Math.max(...allPts.map((r) => Math.log10(r.pc_dE_rmse))) + 0.3;
    const sx = (v) => x0 + ((v - lxMin) / (lxMax - lxMin)) * pW;
    const sy = (v) => y0 + pH - ((v - lyMin) / (lyMax - lyMin)) * pH;

    for (let e = Math.ceil(lxMin); e <= Math.floor(lxMax); e++) {
        const x = sx(e);
        body += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + pH}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${x}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">10^${e}</text>`;
    }
    for (let e = Math.ceil(lyMin); e <= Math.floor(lyMax); e++) {
        const y = sy(e);
        body += `<line x1="${x0}" y1="${y}" x2="${x0 + pW}" y2="${y}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${x0 - 8}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">10^${e}</text>`;
    }
    // Power-law fit line
    if (fitHighE) {
        const fx1 = lxMin + 0.15, fx2 = lxMax - 0.15;
        body += `<line x1="${sx(fx1)}" y1="${sy(fitHighE.intercept + fitHighE.slope * fx1)}" x2="${sx(fx2)}" y2="${sy(fitHighE.intercept + fitHighE.slope * fx2)}" stroke="#58a6ff" stroke-width="1.8" stroke-dasharray="6 4"/>`;
    }
    const drawCurve = (arr, color) => {
        const pts = arr.filter((r) => r.pc_dE_rmse > 0).sort((a, b) => a.mu - b.mu);
        body += `<polyline fill="none" stroke="${color}" stroke-width="2.2" points="${pts.map((r) => `${sx(Math.log10(r.mu)).toFixed(1)},${sy(Math.log10(r.pc_dE_rmse)).toFixed(1)}`).join(' ')}"/>`;
        for (const r of pts) body += `<circle cx="${sx(Math.log10(r.mu)).toFixed(1)}" cy="${sy(Math.log10(r.pc_dE_rmse)).toFixed(1)}" r="4" fill="${color}"/>`;
    };
    drawCurve(muHighE, '#58a6ff');
    drawCurve(muNeck, '#f78166');
    body += `<text x="${x0 + 10}" y="${y0 + 20}" fill="#58a6ff" font-family="DejaVu Sans, sans-serif" font-size="11">High-energy (C_L3 − 0.15): slope γ = ${fitHighE.slope.toFixed(3)}, R² = ${fitHighE.r2.toFixed(4)}</text>`;
    body += `<text x="${x0 + 10}" y="${y0 + 38}" fill="#f78166" font-family="DejaVu Sans, sans-serif" font-size="11">Neck-open (C_l2open): three-body amplification</text>`;
    body += `<text x="${x0 + pW / 2}" y="${H - 14}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Mass Ratio μ (log₁₀)</text>`;
    body += `<text x="18" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 18 ${y0 + pH / 2})">RMSE(ΔE_CR3BP − ΔE_pc) (log₁₀)</text>`;

    // Right panel: Horizon T convergence
    const rx0 = x0 + pW + 76;
    body += `<rect x="${rx0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const tVals = [...convT].sort((a, b) => a.T - b.T);
    const tMin = tVals[0].T, tMax = tVals[tVals.length - 1].T;
    const sxT = (t) => rx0 + ((t - tMin) / (tMax - tMin || 1)) * pW;
    const syF = (v) => y0 + pH - v * pH;
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const y = syF(f);
        body += `<line x1="${rx0}" y1="${y}" x2="${rx0 + pW}" y2="${y}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${rx0 - 8}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${(f * 100).toFixed(0)}%</text>`;
    }
    for (const r of tVals) {
        body += `<text x="${sxT(r.T)}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">T=${r.T}</text>`;
    }
    const drawT = (key, color, label, ly) => {
        body += `<polyline fill="none" stroke="${color}" stroke-width="2.4" points="${tVals.map((r) => `${sxT(r.T).toFixed(1)},${syF(r[key]).toFixed(1)}`).join(' ')}"/>`;
        for (const r of tVals) body += `<circle cx="${sxT(r.T).toFixed(1)}" cy="${syF(r[key]).toFixed(1)}" r="4" fill="${color}"/>`;
        body += `<text x="${rx0 + pW - 10}" y="${y0 + ly}" text-anchor="end" fill="${color}" font-family="DejaVu Sans, sans-serif" font-size="11">${label}</text>`;
    };
    drawT('fracExit', '#58a6ff', 'Direct Exit', 20);
    drawT('fracMultipass', '#f0883e', 'Multi-pass', 36);
    drawT('fracCaptured', '#a371f7', 'Captured (finite-T)', 52);
    body += `<text x="${rx0 + pW / 2}" y="${H - 14}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Integration Horizon T (Earth–Moon l2open)</text>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}

/** Fig 7: Powered Burn-Manifold Leverage L_g vs |Δv| and FTLE Pareto Frontier (H4). */
export async function renderShipParetoPng({shipRows, paretoPts, outPath}) {
    const W = 1040, H = 430;
    const padT = 80, padB = 56, pW = 430, pH = H - padT - padB;
    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="28" y="32" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">Figure 7: Powered Burn-Manifold Gravitational Leverage &amp; Pareto Frontier (H4)</text>`;
    body += `<text x="28" y="52" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Left: Peak gravitational leverage L_g = ΔE_coast / |Δv| vs. impulse |Δv|; Right: (L_g, FTLE σ) Pareto frontier on p1cross</text>`;

    // Left: log10(|Δv|) vs log10(maxLg) per preset
    const x0 = 70, y0 = padT;
    body += `<rect x="${x0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const valid = shipRows.filter((r) => r.maxLg > 0);
    const lxMin = Math.min(...valid.map((r) => Math.log10(r.dv))) - 0.15;
    const lxMax = Math.max(...valid.map((r) => Math.log10(r.dv))) + 0.15;
    const lyMin = Math.min(...valid.map((r) => Math.log10(r.maxLg))) - 0.2;
    const lyMax = Math.max(...valid.map((r) => Math.log10(r.maxLg))) + 0.2;
    const sx = (v) => x0 + ((v - lxMin) / (lxMax - lxMin || 1)) * pW;
    const sy = (v) => y0 + pH - ((v - lyMin) / (lyMax - lyMin || 1)) * pH;

    for (const d of [0.005, 0.01, 0.02, 0.05, 0.1]) {
        const x = sx(Math.log10(d));
        body += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + pH}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${x}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${d}</text>`;
    }
    for (let e = Math.ceil(lyMin); e <= Math.floor(lyMax); e++) {
        const y = sy(e);
        body += `<line x1="${x0}" y1="${y}" x2="${x0 + pW}" y2="${y}" stroke="${GRID}" stroke-dasharray="3 3"/>`;
        body += `<text x="${x0 - 8}" y="${y + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">10^${e}</text>`;
    }
    const presets = [...new Set(valid.map((r) => r.preset))];
    presets.forEach((pr, pi) => {
        const pts = valid.filter((r) => r.preset === pr).sort((a, b) => a.dv - b.dv);
        const col = ACCENT[pi % ACCENT.length];
        body += `<polyline fill="none" stroke="${col}" stroke-width="2.4" points="${pts.map((r) => `${sx(Math.log10(r.dv)).toFixed(1)},${sy(Math.log10(r.maxLg)).toFixed(1)}`).join(' ')}"/>`;
        for (const r of pts) body += `<circle cx="${sx(Math.log10(r.dv)).toFixed(1)}" cy="${sy(Math.log10(r.maxLg)).toFixed(1)}" r="4" fill="${col}"/>`;
        body += `<text x="${x0 + pW - 10}" y="${y0 + 20 + pi * 17}" text-anchor="end" fill="${col}" font-family="DejaVu Sans, sans-serif" font-size="11">${esc(pr)}</text>`;
    });
    body += `<text x="${x0 + pW / 2}" y="${H - 14}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Impulse Magnitude |Δv| (log scale)</text>`;
    body += `<text x="18" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 18 ${y0 + pH / 2})">Peak Leverage max(L_g) (log₁₀)</text>`;

    // Right: Pareto frontier (FTLE vs L_g)
    const rx0 = x0 + pW + 76;
    body += `<rect x="${rx0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const maxF = Math.max(0.1, ...paretoPts.all.map((p) => p.ftle));
    const maxL = Math.max(0.1, ...paretoPts.all.map((p) => p.lg));
    const sxP = (v) => rx0 + Math.min(1, Math.max(0, v / maxF)) * pW;
    const syP = (v) => y0 + pH - Math.min(1, Math.max(0, v / maxL)) * pH;
    for (const p of paretoPts.all) {
        body += `<circle cx="${sxP(p.ftle).toFixed(1)}" cy="${syP(p.lg).toFixed(1)}" r="1.7" fill="#58a6ff" fill-opacity="0.35"/>`;
    }
    const front = paretoPts.front;
    if (front.length > 1) {
        body += `<polyline fill="none" stroke="#3fb950" stroke-width="2.6" points="${front.map((p) => `${sxP(p.ftle).toFixed(1)},${syP(p.lg).toFixed(1)}`).join(' ')}"/>`;
        for (const p of front) body += `<circle cx="${sxP(p.ftle).toFixed(1)}" cy="${syP(p.lg).toFixed(1)}" r="3.5" fill="#3fb950"/>`;
    }
    for (const t of niceTicks(0, maxF, 4)) body += `<text x="${sxP(t)}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${fmt(t, 2)}</text>`;
    for (const t of niceTicks(0, maxL, 4)) body += `<text x="${rx0 - 8}" y="${syP(t) + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${fmt(t, 1)}</text>`;
    body += `<text x="${rx0 + 10}" y="${y0 + 20}" fill="#3fb950" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="600">Pareto Frontier (${front.length} non-dominated burns)</text>`;
    body += `<text x="${rx0 + pW / 2}" y="${H - 14}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Burn Sensitivity FTLE σ (lower = more controllable)</text>`;
    body += `<text x="${rx0 - 44}" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12" transform="rotate(-90 ${rx0 - 44} ${y0 + pH / 2})">Gravitational Leverage L_g</text>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}

/** Fig 8: S6 Robustness probes (k_far and Sundman ε2). */
export async function renderRobustnessPng({kFarRows, sundmanRows, outPath}) {
    const W = 1040, H = 380;
    const padT = 76, padB = 52, pW = 420, pH = H - padT - padB;
    let body = `<rect width="${W}" height="${H}" fill="${BG}"/>`;
    body += `<text x="28" y="32" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700">Figure 8: Numerical Robustness Probes (Suite S6)</text>`;
    body += `<text x="28" y="52" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="12.5">Sensitivity of multi-pass classification to k_far (left) and Jacobi conservation to Sundman softening ε₂ (right)</text>`;

    // Left: kFar bar chart of fracExit & fracMultipass
    const x0 = 66, y0 = padT;
    body += `<rect x="${x0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const bw = pW / (kFarRows.length * 3 + 1);
    kFarRows.forEach((r, i) => {
        const gx = x0 + (i * 3 + 0.8) * bw;
        const hE = r.fracExit * pH, hM = r.fracMultipass * pH;
        body += `<rect x="${gx}" y="${y0 + pH - hE}" width="${bw * 0.9}" height="${hE}" fill="#58a6ff"/>`;
        body += `<rect x="${gx + bw}" y="${y0 + pH - hM}" width="${bw * 0.9}" height="${hM}" fill="#f0883e"/>`;
        body += `<text x="${gx + bw}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">k=${r.kFar}</text>`;
    });
    for (const f of [0, 0.25, 0.5, 0.75, 1]) body += `<text x="${x0 - 8}" y="${y0 + pH - f * pH + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">${(f * 100).toFixed(0)}%</text>`;
    body += `<text x="${x0 + pW - 10}" y="${y0 + 18}" text-anchor="end" fill="#58a6ff" font-family="DejaVu Sans, sans-serif" font-size="11">Direct Exit</text>`;
    body += `<text x="${x0 + pW - 10}" y="${y0 + 34}" text-anchor="end" fill="#f0883e" font-family="DejaVu Sans, sans-serif" font-size="11">Multi-pass</text>`;
    body += `<text x="${x0 + pW / 2}" y="${H - 12}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Outer Radius Multiplier k_far</text>`;

    // Right: Sundman ε2 vs log10(jacobiDrift_max)
    const rx0 = x0 + pW + 86;
    body += `<rect x="${rx0}" y="${y0}" width="${pW}" height="${pH}" fill="${PANEL}" stroke="${GRID}"/>`;
    const logs = sundmanRows.map((r) => Math.log10(Math.max(1e-16, r.jacobiDrift_max ?? 1e-16)));
    const lMin = Math.floor(Math.min(...logs) - 0.5), lMax = Math.ceil(Math.max(...logs, -8) + 0.5);
    const syL = (v) => y0 + pH - ((v - lMin) / (lMax - lMin || 1)) * pH;
    const bw2 = pW / (sundmanRows.length * 2 + 1);
    sundmanRows.forEach((r, i) => {
        const cx = rx0 + (i * 2 + 1.5) * bw2;
        const lv = Math.log10(Math.max(1e-16, r.jacobiDrift_max ?? 1e-16));
        const y = syL(lv);
        body += `<rect x="${cx - bw2 * 0.45}" y="${y}" width="${bw2 * 0.9}" height="${y0 + pH - y}" fill="#3fb950"/>`;
        body += `<text x="${cx}" y="${y - 5}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="10">${r.jacobiDrift_max.toExponential(1)}</text>`;
        body += `<text x="${cx}" y="${y0 + pH + 18}" text-anchor="middle" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="11">ε₂=${r.sundmanP2Frac}</text>`;
    });
    for (let e = lMin; e <= lMax; e++) body += `<text x="${rx0 - 8}" y="${syL(e) + 4}" text-anchor="end" fill="${MUTED}" font-family="DejaVu Sans, sans-serif" font-size="10.5">10^${e}</text>`;
    body += `<text x="${rx0 + pW / 2}" y="${H - 12}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="12">Sundman Softening Fraction ε₂ / min(ρ, r_H)</text>`;
    body += `<text x="${rx0 - 50}" y="${y0 + pH / 2}" text-anchor="middle" fill="${TEXT}" font-family="DejaVu Sans, sans-serif" font-size="11.5" transform="rotate(-90 ${rx0 - 50} ${y0 + pH / 2})">Max Jacobi Drift (log₁₀)</text>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
    await svgToPng(svg, outPath);
}
