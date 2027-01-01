import { projects, ui } from '../content';
import { bind, h, onLang, reduced, tr, tx } from '../i18n';
import { art } from './art';
import { sfx } from './audio';

const STEP = 30;
/** Cards on a cylinder. Position is a plain number with friction, settled by a damped spring. */
export function ring() {
  const stage = h('div', 'ring'), drum = h('div', 'ring__drum'), sparks = h('canvas', 'ring__arcs'), status = h('p', 'ring__status');
  stage.tabIndex = 0; stage.dataset.nohold = ''; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', 'Projects');
  const cards = projects.map((p, i) => {
    const el = h('article', 'card'), no = String(i + 1).padStart(3, '0');
    let pic: HTMLElement;
    if (p.image) { const im = h('img'); im.src = p.image; im.alt = ''; im.loading = 'lazy'; im.draggable = false; pic = im; } else pic = art(i);
    const chips = () => h('p', 'chips', ...p.tags.map((t) => h('span', '', t)));
    const back = h('div', 'card__side card__back', h('p', 'card__top', h('span', '', no), h('span', '', p.year)), tx('h3', '', p.title),
      ...([[ui.problem, p.problem], [ui.approach, p.approach], [ui.result, p.result]] as const).flatMap(([k, v]) => [tx('h4', '', k), tx('p', '', v)]));
    if (p.link) { const a = h('a', 'card__link', 'Live ↗'); a.href = p.link; a.target = '_blank'; a.rel = 'noreferrer'; back.append(a); }
    el.append(h('div', 'card__in', h('div', 'card__side card__front', h('p', 'card__top', h('span', '', no), h('span', '', p.year)), h('div', 'card__pic', pic), tx('h3', '', p.title), tx('p', 'card__kind', p.kind), chips()), back));
    drum.append(el);
    return { el, p, flipped: false };
  });
  stage.append(sparks, drum);

  let shown = cards, pos = 0, vel = 0, goal: number | null = 0, drag = false, lastX = 0, lastT = 0, moved = 0, prev = 0, heat = 0, blown = 0, seen = false;
  const circular = () => shown.length * STEP >= 360;
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const current = () => mod(Math.round(pos), shown.length);
  const say = () => { const c = shown[current()]; if (c) status.textContent = `${String(current() + 1).padStart(2, '0')} / ${String(shown.length).padStart(2, '0')} · ${tr(c.p.title)}`; };
  const flip = (c: (typeof cards)[number], v = !c.flipped) => { c.flipped = v; c.el.classList.toggle('is-flipped', v); };
  const go = (d: number) => { const n = Math.round(goal ?? pos) + d; goal = circular() ? n : Math.min(shown.length - 1, Math.max(0, n)); vel = 0; };

  const filters = h('div', 'filters'); filters.setAttribute('role', 'group');
  const names = [...new Set(projects.flatMap((p) => p.tags))];
  const pick = (t: string | null, b: HTMLElement) => {
    filters.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    shown = cards.filter((c) => !t || c.p.tags.includes(t)); cards.forEach((c) => { c.el.hidden = !shown.includes(c); flip(c, false); });
    pos = goal = circular() ? 0 : Math.floor((shown.length - 1) / 2); vel = 0; say(); sfx.tick();
  };
  for (const t of [null, ...names]) {
    const b = h('button', ''); const lab = t ? h('span', '', t) : tx('span', '', ui.all); b.type = 'button';
    b.append(lab, h('sup', '', String(t ? projects.filter((p) => p.tags.includes(t)).length : projects.length))); b.setAttribute('aria-pressed', String(!t)); b.onclick = () => pick(t, b); filters.append(b);
  }
  const btn = (d: number) => { const b = bind(h('button', 'ring__btn', d < 0 ? '‹' : '›'), d < 0 ? ui.prev : ui.next, 'aria-label'); b.type = 'button'; b.onclick = () => go(d); return b; };
  const controls = h('div', 'ring__controls', btn(-1), h('div', '', status, tx('p', 'hint', ui.ringHint)), btn(1));

  const perCard = () => stage.clientWidth * (innerWidth < 800 ? 0.72 : 0.235);
  stage.addEventListener('pointerdown', (e) => { if (e.button || (e.target as HTMLElement).closest('a')) return; drag = true; moved = 0; lastX = e.clientX; lastT = e.timeStamp; vel = 0; goal = null; });
  addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - lastX; moved += Math.abs(dx);
    if (moved > 6) stage.classList.add('is-drag');
    const d = -dx / perCard(), dt = Math.max(8, e.timeStamp - lastT) / 1000; pos += d; vel = vel * 0.6 + (d / dt) * 0.4; lastX = e.clientX; lastT = e.timeStamp;
  });
  const end = (e: PointerEvent) => {
    if (!drag) return; drag = false; stage.classList.remove('is-drag');
    if (moved <= 6 && e.type === 'pointerup') {
      vel = 0; const hit = shown.findIndex((c) => c.el.contains(document.elementFromPoint(e.clientX, e.clientY)));
      if (hit < 0) goal = Math.round(pos);
      else if (hit === current()) { goal = Math.round(pos); flip(shown[hit]); sfx.tick(); }
      else { let d = hit - current(); if (circular()) d = mod(d + shown.length / 2, shown.length) - shown.length / 2; goal = Math.round(pos) + d; }
    }
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  stage.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(shown[current()]); } });
  stage.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); goal = null; vel += e.deltaX * 0.012; } }, { passive: false });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
  onLang(say); say();

  const g = sparks.getContext('2d')!;
  const arcs = () => {
    const w = (sparks.width = stage.clientWidth), ht = (sparks.height = stage.clientHeight);
    if (heat < 0.06) return;
    g.strokeStyle = document.documentElement.dataset.theme === 'light' ? '#b8430f' : '#ffb48c'; g.shadowColor = '#ff6a2e'; g.shadowBlur = 14;
    for (let n = Math.ceil(heat * 9); n > 0; n--) {
      const a = Math.random() * 6.283; let x = w / 2, y = ht / 2; const ex = w / 2 + Math.cos(a) * w * 0.55, ey = ht / 2 + Math.sin(a) * ht * 0.42;
      g.globalAlpha = 0.25 + Math.random() * 0.6 * heat; g.lineWidth = 0.6 + Math.random() * 1.4; g.beginPath(); g.moveTo(x, y);
      for (let k = 1; k <= 14; k++) { x = w / 2 + (ex - w / 2) * (k / 14) + (Math.random() - 0.5) * 42; y = ht / 2 + (ey - ht / 2) * (k / 14) + (Math.random() - 0.5) * 34; g.lineTo(x, y); }
      g.stroke();
    }
  };
  const update = (dt: number) => {
    if (!seen) return;
    if (!drag) {
      if (goal === null) {
        pos += vel * dt; vel *= Math.exp(-dt * 1.7);
        if (!circular() && (pos < 0 || pos > shown.length - 1)) vel = 0;
        if (Math.abs(vel) < 0.7) { goal = Math.round(pos + vel * 0.3); if (!circular()) goal = Math.min(shown.length - 1, Math.max(0, goal)); }
      } else { const k = 70; vel += ((goal - pos) * k - vel * 2 * Math.sqrt(k)) * dt; pos += vel * dt; }
    }
    if (Math.round(pos) !== Math.round(prev)) { sfx.tick(); say(); }
    const sp = Math.abs(pos - prev) / Math.max(dt, 0.001); prev = pos;
    heat += (Math.min(1, Math.max(0, sp - 2) / 12) - heat) * Math.min(1, dt * 5);
    // hold it at speed and the supply overloads: every card turns over
    blown = heat > 0.72 ? blown + dt : Math.max(0, blown - dt);
    if (blown > 0.9) { blown = -3; sfx.burst(); shown.forEach((c, i) => setTimeout(() => flip(c, true), i * 45)); setTimeout(() => shown.forEach((c, i) => setTimeout(() => flip(c, false), i * 45)), 2200); }
    if (!reduced) arcs();
    const w = cards[0].el.offsetWidth || 300, R = (w * 1.24) / (2 * Math.sin((STEP / 2) * 0.01745));
    shown.forEach((c, i) => {
      let d = i - pos; if (circular()) d = mod(d + shown.length / 2, shown.length) - shown.length / 2;
      const a = d * (circular() ? 360 / shown.length : STEP), f = Math.cos(a * 0.01745);
      c.el.style.transform = `translate(-50%,-50%) translateZ(${-R}px) rotateY(${a}deg) translateZ(${R}px)`;
      c.el.style.opacity = String(Math.max(0.08, 0.2 + 0.8 * Math.max(0, (f - 0.2) / 0.8))); c.el.style.zIndex = String(Math.round(f * 100));
      c.el.classList.toggle('is-front', Math.abs(d) < 0.5); c.el.style.pointerEvents = f > 0.3 ? '' : 'none';
    });
  };
  return { el: h('div', 'ring-wrap', filters, stage, controls), update };
}
