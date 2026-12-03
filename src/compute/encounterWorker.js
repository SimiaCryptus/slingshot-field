import { computeTile } from '../core/tile.js';

/**
 * Tile job: rows j0..j1 of an N×N grid over p.dom (full manifold, a locked view window or the burn manifold).
 * mask (optional): 1 = compute, 0 = skip (reused from a coarser grid).
 */
self.onmessage = (e) => {
  const { gen, tileId, p, j0, j1, mask } = e.data;
  const { label, data } = computeTile({ p, j0, j1, mask, dtype: 'float32' });
  self.postMessage({ gen, tileId, j0, j1, label, data }, [label.buffer, data.buffer]);
};
