/**
 * Live canvas cursor readouts (#tip).
 *
 * Control [data-tip] hover tooltips inside .exp-app are handled by ../../js/experiment-ui.js;
 * this module provides showTip / hideTip for live coordinate/field readouts over the WebGL canvases.
 */
let el = null;

function tipEl() {
  if (!el) {
    el = document.getElementById('tip') || document.createElement('div');
    el.id = 'tip';
    if (!el.isConnected) document.body.appendChild(el);
  }
  return el;
}

function place(t, x, y) {
  const pad = 14,
    w = t.offsetWidth,
    h = t.offsetHeight;
  let px = x + pad,
    py = y + pad + 4;
  if (px + w > window.innerWidth - 4) px = x - pad - w;
  if (py + h > window.innerHeight - 4) py = y - pad - h;
  t.style.left = `${Math.max(4, px)}px`;
  t.style.top = `${Math.max(4, py)}px`;
}

export function showTip(x, y, text, { wrap = false } = {}) {
  const t = tipEl();
  t.textContent = text;
  t.classList.toggle('wrap', wrap);
  t.style.display = 'block';
  place(t, x, y);
}

export function hideTip() {
  if (el) el.style.display = 'none';
}

export function installTips() {
  tipEl();
  document.addEventListener('pointerdown', hideTip, true);
  window.addEventListener('blur', hideTip);
}
