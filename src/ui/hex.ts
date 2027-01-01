import { branches, ui } from '../content';
import { h, tx } from '../i18n';
import { sfx } from './audio';

const MAX = 5;
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
interface Cell { q: number; r: number; pts: number; el: HTMLButtonElement; out: HTMLElement }
/** A 37-cell skill board. A cell opens once a neighbour has a point in it. */
export function hex() {
  const board = h('div', 'hex'), cells = new Map<string, Cell>(), total = 36 * MAX, left = h('b', '', String(total));
  const key = (q: number, r: number) => `${q},${r}`;
  const open = (c: Cell) => DIRS.some(([a, b]) => { const q = c.q + a, r = c.r + b; return (!q && !r) || (cells.get(key(q, r))?.pts ?? 0) > 0; });
  let used = 0, timer = 0;
  const core = h('button', 'hex__cell hex__core', tx('span', '', ui.load)); core.type = 'button';
  const paint = () => {
    left.textContent = String(total - used);
    cells.forEach((c) => { const o = open(c); c.el.classList.toggle('is-open', o); c.el.classList.toggle('is-lit', c.pts > 0); c.el.setAttribute('aria-disabled', String(!o)); c.el.style.setProperty('--f', String(c.pts / MAX)); c.out.textContent = o ? `${c.pts}/${MAX}` : '—'; });
    core.classList.toggle('is-full', used === total);
  };
  const place = (el: HTMLElement, q: number, r: number) => { el.style.left = `calc(50% + var(--u) * ${(q + r / 2) * 1.0})`; el.style.top = `calc(50% + var(--u) * ${r * 0.868})`; };
  const add = (c: Cell) => { if (!open(c) || c.pts >= MAX) return false; c.pts++; used++; sfx.point(c.pts * 3 + Math.hypot(c.q, c.r) * 2); return true; };

  branches.forEach((b, s) => {
    // each 60° sector owns 1 + 2 + 3 cells
    const [d, e] = [DIRS[s], DIRS[(s + 2) % 6]]; let n = 0;
    for (let ringNo = 1; ringNo <= 3; ringNo++) for (let k = 0; k < ringNo; k++) {
      const q = d[0] * ringNo + e[0] * k, r = d[1] * ringNo + e[1] * k, out = h('i', '');
      const el = h('button', 'hex__cell', h('span', '', b.cells[n++] ?? ''), out); el.type = 'button'; place(el, q, r);
      const c: Cell = { q, r, pts: 0, el, out }; cells.set(key(q, r), c); board.append(el);
      el.onclick = () => { if (!add(c)) { el.classList.remove('is-no'); void el.offsetWidth; el.classList.add('is-no'); } paint(); };
    }
    const a = (-s * 60 - 20) * 0.01745, lab = h('span', `hex__branch${s % 3 ? '' : ' hex__branch--side'}`, `0${s + 1} · ${b.name}`);
    lab.style.left = `calc(50% + var(--u) * ${(Math.cos(a) * 4.35).toFixed(3)})`; lab.style.top = `calc(50% + var(--u) * ${(Math.sin(a) * 3.75).toFixed(3)})`; board.append(lab);
  });
  place(core, 0, 0); board.append(core, h('div', 'hex__disc'));
  core.onclick = () => {
    clearInterval(timer);
    if (used === total) { cells.forEach((c) => (c.pts = 0)); used = 0; paint(); core.querySelector('span')!.replaceWith(tx('span', '', ui.load)); sfx.trip(); return; }
    const order = [...cells.values()].sort((a, b) => Math.max(Math.abs(a.q), Math.abs(a.r), Math.abs(a.q + a.r)) - Math.max(Math.abs(b.q), Math.abs(b.r), Math.abs(b.q + b.r)));
    timer = window.setInterval(() => {
      const c = order.filter((x) => x.pts < MAX && open(x)).sort((x, y) => x.pts - y.pts)[0];
      if (c) add(c); paint();
      if (used === total) { clearInterval(timer); core.querySelector('span')!.replaceWith(tx('span', '', ui.reset)); sfx.strike(); }
    }, 24);
  };
  paint();
  return h('div', 'hex-wrap', h('p', 'hex__left', left, `/${total} `, tx('span', '', ui.points)), board);
}
