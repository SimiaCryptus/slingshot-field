/**
 * Opt-in auxiliary floating panel controller for the live Manifold plot (#p-manifold).
 * Settings panels are managed by ../../js/experiment-ui.js.
 */

const MOBILE_QUERY = '(max-width: 640px)';

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function installPanels({ onManifoldOpen } = {}) {
  const panel = document.getElementById('p-manifold');
  if (!panel) return { setOpen: () => {}, toggle: () => {}, isOpen: () => false };

  const header = document.getElementById('manifold-drag-handle');
  const toggleBtn = document.getElementById('btn-manifold');
  const openBtn = document.getElementById('btn-open-manifold');
  const closeBtn = document.getElementById('btn-close-manifold');
  const mobileMQ = window.matchMedia ? window.matchMedia(MOBILE_QUERY) : null;
  const isMobile = () => Boolean(mobileMQ && mobileMQ.matches);

  function clamp() {
    if (panel.hidden || isMobile()) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = panel.offsetWidth;
    let x = panel.offsetLeft;
    let y = panel.offsetTop;
    x = Math.min(Math.max(x, 60 - w), W - 60);
    y = Math.min(Math.max(y, 12), H - 48);
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    panel.style.right = 'auto';
  }

  function setOpen(open) {
    const next = Boolean(open);
    panel.hidden = !next;
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(next));
    if (next) {
      requestAnimationFrame(() => {
        onManifoldOpen?.();
        clamp();
      });
    }
  }

  function toggle() {
    setOpen(panel.hidden);
  }

  if (toggleBtn) toggleBtn.addEventListener('click', toggle);
  if (openBtn) openBtn.addEventListener('click', toggle);
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));

  if (header) {
    let drag = null;
    header.addEventListener('pointerdown', (e) => {
      if (isMobile() || e.button !== 0 || e.target.closest('button')) return;
      const rect = panel.getBoundingClientRect();
      drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, id: e.pointerId };
      panel.classList.add('is-dragging');
      try {
        header.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      e.preventDefault();
    });
    header.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      panel.style.left = `${e.clientX - drag.dx}px`;
      panel.style.top = `${e.clientY - drag.dy}px`;
      panel.style.right = 'auto';
      clamp();
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      panel.classList.remove('is-dragging');
    };
    header.addEventListener('pointerup', end);
    header.addEventListener('pointercancel', end);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      const settings = document.getElementById('settings-popup');
      if (!settings || settings.hidden) {
        setOpen(false);
      }
      return;
    }
    if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggle();
    }
  });

  window.addEventListener('resize', clamp);

  return { setOpen, toggle, isOpen: () => !panel.hidden };
}
