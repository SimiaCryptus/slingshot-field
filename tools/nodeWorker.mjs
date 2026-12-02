import {parentPort} from 'node:worker_threads';
import {computeTile} from '../src/core/tile.js';

parentPort.on('message', (msg) => {
    const {tileId, p, j0, j1, mask, dtype} = msg;
    const {label, data} = computeTile({p, j0, j1, mask, dtype});
    parentPort.postMessage({tileId, j0, j1, label, data}, [label.buffer, data.buffer]);
});
