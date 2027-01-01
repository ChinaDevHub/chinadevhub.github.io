import type { Text } from '../content';
import { h, tx } from '../i18n';
import { sfx } from './audio';
/** Press and hold on empty space: a radial menu opens round the cursor; release on an item to pick it. */
export function wheel(items: { icon: string; label: Text; run: () => void }[], enabled: () => boolean) {
  const el = h('div', 'wheel'), ringEl = h('div', 'wheel__ring'); el.append(ringEl); el.hidden = true;
  const els = items.map((it, i) => {
    const a = (i / items.length) * 6.283 - 1.57, b = h('div', 'wheel__item', h('i', '', it.icon), tx('span', '', it.label));
    b.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * 142}px,${Math.sin(a) * 118}px)`; el.append(b); return { b, a };
  });
  document.body.append(el);
  let timer = 0, x = 0, y = 0, sel = -1, open = false;
  const close = () => { clearTimeout(timer); open = false; el.hidden = true; document.body.classList.remove('is-wheel'); };
  addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement;
    if (e.button || e.pointerType === 'touch' || !enabled() || t.closest('[data-nohold],a,button,input,textarea,label')) return;
    x = e.clientX; y = e.clientY; sel = -1;
    timer = window.setTimeout(() => {
      open = true; el.hidden = false; document.body.classList.add('is-wheel'); getSelection()?.removeAllRanges(); sfx.clack();
      el.style.left = `${Math.min(innerWidth - 230, Math.max(230, x))}px`; el.style.top = `${Math.min(innerHeight - 160, Math.max(160, y))}px`;
    }, 380);
  });
  addEventListener('pointermove', (e) => {
    const dx = e.clientX - x, dy = e.clientY - y;
    if (!open) { if (Math.hypot(dx, dy) > 8) clearTimeout(timer); return; }
    const a = Math.atan2(dy, dx), n = Math.hypot(dx, dy) < 34 ? -1 : els.reduce((best, o, i) => (Math.cos(o.a - a) > Math.cos(els[best].a - a) ? i : best), 0);
    if (n !== sel) { sel = n; if (n >= 0) sfx.tick(); els.forEach((o, i) => o.b.classList.toggle('is-on', i === n)); }
  });
  addEventListener('pointerup', () => { const pick = open ? sel : -1; close(); els.forEach((o) => o.b.classList.remove('is-on')); if (pick >= 0) items[pick].run(); });
  addEventListener('pointercancel', close); addEventListener('blur', close);
  return { get open() { return open; } };
}
