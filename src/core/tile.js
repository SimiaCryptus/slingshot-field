import {propagate} from './encounter.js';
import {computeFields} from './fields.js';
import {coordAt, FULL_DOMAIN, NF} from './grid.js';
import {LABEL} from './conventions.js';
import {BasisWalker, propagateShip} from './ship.js';

/**
 * Pure tile computation for rows [j0, j1) of an N×N grid over p.dom.
 * Shared between browser Web Workers (src/compute/encounterWorker.js)
 * and Node worker_threads (tools/nodeWorker.mjs).
 */
export function computeTile({p, j0, j1, mask = null, dtype = 'float32'}) {
    const N = p.N;
    const dom = p.dom ?? FULL_DOMAIN;
    const n = (j1 - j0) * N;
    const label = new Uint8Array(n).fill(LABEL.PENDING);
    const data = dtype === 'float64'
        ? new Float64Array(n * NF).fill(NaN)
        : new Float32Array(n * NF).fill(NaN);
    const maxSteps = p.maxSteps ?? 200000;
    const store = (k, r) => {
        label[k] = r.label;
        if (r.exitY) computeFields(r, p, data, k * NF);
    };

    if (p.mode === 'ship') {
        // Columns in increasing time along the basis path: one forward walk per tile.
        const walker = new BasisWalker(p.ship.s0, p);
        const scale = p.ship.span / (2 * Math.PI);
        for (let i = 0; i < N; i++) {
            let need = !mask;
            if (mask) for (let j = j0; j < j1 && !need; j++) need = !!mask[(j - j0) * N + i];
            if (!need) continue;
            const sb = walker.at(Math.max(0, coordAt(i, j0, N, dom)[0] * scale));
            for (let j = j0; j < j1; j++) {
                const k = (j - j0) * N + i;
                if (mask && !mask[k]) continue;
                if (!sb) {
                    label[k] = LABEL.COLLISION;
                    continue;
                }
                store(k, propagateShip(sb, coordAt(i, j, N, dom)[1], p, {withSTM: true, maxSteps}));
            }
        }
    } else {
        for (let j = j0; j < j1; j++) for (let i = 0; i < N; i++) {
            const k = (j - j0) * N + i;
            if (mask && !mask[k]) continue;
            const [a, b] = coordAt(i, j, N, dom);
            store(k, propagate(a, b, p, {withSTM: true, maxSteps}));
        }
    }
    return {label, data};
}
