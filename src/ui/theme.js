/**
 * Theme bridge for Slingshot Field.
 *
 * Integrates with the shared Math/js/theme.js controller (which sets [data-theme],
 * html.theme-light, and dispatches `themechange` on document) and provides cssColor()
 * to convert OKLCH / color-mix CSS custom properties into sRGB triples for WebGL views.
 */

const root = document.documentElement;
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
const listeners = new Set();

export function effectiveScheme() {
  if (root.classList.contains('theme-light')) return 'light';
  if (root.dataset.themeScheme === 'light' || root.dataset.themeScheme === 'dark') {
    return root.dataset.themeScheme;
  }
  return mq && mq.matches ? 'light' : 'dark';
}

export function effectiveTheme() {
  return root.dataset.theme || effectiveScheme();
}

export function setTheme(mode) {
  if (typeof window.setTheme === 'function') {
    window.setTheme(mode === 'system' ? 'auto' : mode);
  }
}

export function populateThemeSelect(sel) {
  if (!sel) return;
  // Shared #theme-menu swatch picker is populated by ../../js/theme.js.
}

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  const t = effectiveTheme();
  for (const fn of listeners) fn(t);
}

document.addEventListener('themechange', () => {
  notify();
});

mq?.addEventListener?.('change', () => {
  if (!root.dataset.theme) notify();
});

let ctx = null,
  probe = null;

/** Fully resolved colour of a custom property (var() and color-mix() substituted), or ''. */
function resolveToken(name) {
  const raw = getComputedStyle(root).getPropertyValue(name).trim();
  if (!raw) return '';
  if (!probe) {
    probe = document.createElement('span');
    probe.style.display = 'none';
    (document.body ?? root).appendChild(probe);
  }
  probe.style.color = '';
  probe.style.color = `var(${name})`;
  return getComputedStyle(probe).color || raw;
}

/** sRGB triple in [0, 1] of a CSS custom property (any CSS colour syntax, including oklch / color-mix). */
export function cssColor(name, fallback = [0, 0, 0]) {
  const v = resolveToken(name);
  if (!v) return fallback;
  if (!ctx) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    ctx = c.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) return fallback;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}
