import '@fontsource/chakra-petch/400.css';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/inter/400.css';
import '@fontsource/jetbrains-mono/400.css';
import 'lenis/dist/lenis.css';
import './style.css';
import Lenis from 'lenis';
import { acts, jobs, sections, site, ui, type Text } from './content';
import { bind, getLang, h, onLang, reduced, scramble, setLang, tr, tx } from './i18n';
import { Stage, anchor, clamp } from './gl/stage';
import { Rotor } from './gl/rotor';
import { Head } from './gl/head';
import { Helix } from './gl/helix';
import { Morph } from './gl/morph';
import { ring } from './ui/ring';
import { hex } from './ui/hex';
import { wheel } from './ui/wheel';
import { contactForm } from './ui/contact';
import { setSound, sfx, soundOn, unlock } from './ui/audio';

const root = document.documentElement, app = document.getElementById('app')!;
const sec = (i: number, ...kids: (Node | string)[]) => { const s = h('section', `sec sec--${sections[i].id}`, ...kids); s.id = sections[i].id; return s; };
const headOf = (i: number) => {
  const s = sections[i], d = h('header', 'head', h('p', 'eyebrow', h('b', '', `0${i}`), h('i', ''), tx('span', '', s.nav)), tx('h2', '', s.title!));
  if (s.sub) d.append(tx('p', 'sub', s.sub)); return d;
};

/** The rotor as a drawing, shown until the first press. */
function blueprint() {
  const c = (r: number, d = '') => `<circle r="${r}" ${d && `stroke-dasharray="${d}"`}/>`;
  const around = (n: number, f: string) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i})">${f}</g>`).join('');
  return `<svg viewBox="-190 -190 380 380" aria-hidden="true">${c(156)}${c(147)}${c(138)}${c(94)}${c(76)}${c(74, '3 4')}${c(43)}${c(30)}${c(15)}${c(172, '1 7')}${around(24, '<path d="M94 -5H126V-9H133V9H126V5H94M103 -7V7M108 -7V7M113 -7V7"/>')}${around(12, '<rect x="49" y="-2.5" width="19" height="5"/>')}${around(7, '<circle cx="27" r="4"/>')}<path d="M-186 0H-162M162 0H186M0 -186V-162M0 162V186"/></svg>`;
}

/* ---------- hero ---------- */
const headSlot = h('div', 'hero__head');
const specsBtn = h('button', 'pill', tx('span', '', ui.specs)); specsBtn.type = 'button'; specsBtn.setAttribute('aria-expanded', 'false');
const specs = h('dl', 'specs', ...site.specs.flatMap((s) => [h('div', '', tx('dt', '', s.k as Text), tx('dd', '', s.v as Text))]));
headSlot.append(specs, specsBtn);
const hero = sec(0, h('div', 'hero__text', tx('p', 'kicker', site.disciplines), h('h1', '', h('span', '', site.name[0]), h('span', '', site.name[1])), h('p', 'tagline', tx('span', '', site.tagline), tx('em', '', site.taglineAccent))), headSlot, h('p', 'hero__foot', tx('span', '', site.location), tx('span', '', ui.holdHint), tx('span', '', ui.scroll)));

/* ---------- work, experience, stack, method, contact ---------- */
const work = ring();
const helixSlot = h('div', 'pin__gl');
const detail = h('div', 'job'), dNo = h('p', 'job__no'), dRole = h('h3'), dPlace = h('p', 'job__place'), dDates = h('p', 'job__dates'), dStack = h('p', 'job__stack'), dText = h('p', 'job__text');
detail.append(dNo, dRole, dPlace, dDates, dStack, dText);
const tagsEls = jobs.map((j, i) => { const t = h('div', `rung rung--${i % 2 ? 'l' : 'r'}`, tx('b', '', j.role), tx('span', '', j.place), h('small', '', j.dates)); helixSlot.append(t); return t; });
const expPin = h('div', 'pin', tx('p', 'hint pin__hint', ui.helixHint), helixSlot, detail);
const expTrack = h('div', 'track', expPin); expTrack.style.height = `${jobs.length * 75 + 130}vh`;
// The full list stays readable for assistive tech; the helix only shows one job at a time.
const expList = h('ol', 'sr', ...jobs.map((j) => h('li', '', tx('b', '', j.role), ', ', tx('span', '', j.place), `, ${j.dates}. `, tx('span', '', j.text)))); detail.setAttribute('aria-hidden', 'true'); helixSlot.setAttribute('aria-hidden', 'true');

const morphSlot = h('div', 'method__gl'), aTag = h('p', 'act__tag'), aTitle = h('h3'), aText = h('p', 'act__text'), aBars = h('p', 'act__bars', h('i', ''), h('i', ''), h('i', ''));
const metPin = h('div', 'pin pin--method', tx('p', 'hint pin__hint', ui.methodHint), h('div', 'method__text', headOf(4), h('div', 'act', aTag, aTitle, aText, aBars)), morphSlot);
const metTrack = h('div', 'track', metPin); metTrack.style.height = '420vh';

const links = h('dl', 'links', ...site.links.map((l) => { const a = l.href ? h('a', '', l.value, ' ↗') : h('span', '', l.value); if (a instanceof HTMLAnchorElement) { a.href = l.href; a.target = '_blank'; a.rel = 'noreferrer'; } return h('div', '', h('dt', '', l.label), h('dd', '', a)); }));
const main = h('main', '', hero, sec(1, headOf(1), work.el), sec(2, headOf(2), expList, expTrack), sec(3, headOf(3), hex()), sec(4, metTrack), sec(5, h('div', 'contact', h('div', '', headOf(5), links), contactForm())), h('footer', 'foot', h('span', '', `© ${new Date().getFullYear()} — ${site.name.join(' ')}`), h('span', '', 'Three.js · GLSL · TypeScript')));

/* ---------- chrome ---------- */
const sw = (label: Text, face: HTMLElement, on: () => boolean, flip: () => void) => { const b = bind(h('button', 'switch', face), label, 'aria-label'); b.type = 'button'; const p = () => b.setAttribute('aria-pressed', String(on())); b.onclick = () => { unlock(); flip(); p(); sfx.clack(); }; p(); return b; };
const langFace = h('span', '', getLang().toUpperCase()), soundFace = h('span', '', '♪'), themeFace = h('span', '', '◐');
const glitch = () => { if (reduced) return; document.body.classList.remove('is-glitch'); void document.body.offsetWidth; document.body.classList.add('is-glitch'); };
const top = h('header', 'top', h('div', 'top__l', h('span', 'logo', site.initials), h('i', 'dot'), tx('span', '', site.status)), h('div', 'top__r',
  sw(ui.lang, langFace, () => getLang() === 'az', () => { setLang(getLang() === 'en' ? 'az' : 'en'); langFace.textContent = getLang().toUpperCase(); glitch(); }),
  sw(ui.sound, soundFace, soundOn, () => setSound(!soundOn())),
  sw(ui.theme, themeFace, () => root.dataset.theme === 'light', () => { root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'; try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage blocked */ } })));
const nav = h('nav', 'nav', ...sections.map((s, i) => { const a = h('a', '', h('span', '', `0${i} · `, tx('b', '', s.nav)), h('i', '')); a.href = `#${s.id}`; return a; }));
const cable = h('div', 'cable', h('i', '')), cursor = h('div', 'cursor'), black = h('div', 'black');
const skip = h('button', 'intro__skip', tx('span', '', ui.skip), ' —'), iTitle = tx('p', 'intro__title', ui.start), iSub = tx('p', 'intro__sub', ui.startSub);
skip.type = 'button';
const print = h('div', 'intro__print'); print.innerHTML = blueprint();
const intro = h('div', 'intro', print, h('div', 'intro__text', iTitle, iSub), skip);
app.append(cable, top, nav, main, intro); document.body.append(black, cursor);

/* ---------- motion ---------- */
const lenis = new Lenis({ lerp: reduced ? 1 : 0.11, autoRaf: false });
const go = (id: string) => lenis.scrollTo(id === 'hero' ? 0 : `#${id}`, { duration: 1.4, immediate: reduced });
nav.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest('a'); if (a) { e.preventDefault(); go(a.hash.slice(1)); } });

const stage = new Stage(document.getElementById('gl') as HTMLCanvasElement);
const rotor = new Rotor(stage.scene), head = new Head(stage.scene, headSlot), helix = new Helix(stage.scene, helixSlot, jobs.length), morph = new Morph(stage.scene, morphSlot);
morph.cam = stage.camera; stage.actors.push(rotor, head, helix, morph);
specsBtn.onclick = () => { head.specsOn = !head.specsOn; headSlot.classList.toggle('is-open', head.specsOn); specsBtn.setAttribute('aria-expanded', String(head.specsOn)); sfx.tick(); };

const enter = () => { rotor.active = false; intro.hidden = true; root.classList.remove('is-intro'); root.classList.add('is-live'); main.inert = false; nav.inert = false; lenis.start(); head.target = 1; };
const begin = () => { intro.classList.remove('is-built'); lenis.scrollTo(0, { immediate: true, force: true }); lenis.stop(); rotor.reset(); head.form = head.target = 0; intro.hidden = false; root.classList.add('is-intro'); root.classList.remove('is-live'); main.inert = true; nav.inert = true; iTitle.textContent = tr(ui.start); iSub.textContent = tr(ui.startSub); };
const press = (v: boolean) => { if (!rotor.active || intro.hidden) return; if (v) { unlock(); rotor.started = true; iSub.textContent = ''; intro.classList.add('is-built'); } rotor.holding = v; intro.classList.toggle('is-held', v); };
intro.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('button')) press(true); });
addEventListener('pointerup', () => press(false)); addEventListener('pointercancel', () => press(false)); addEventListener('blur', () => press(false));
addEventListener('keydown', (e) => { if (intro.hidden) return; if (e.key === 'Escape') enter(); else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement !== skip) { e.preventDefault(); press(true); } });
addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') press(false); });
skip.onclick = enter;
rotor.onStage = () => scramble(iTitle, tr(ui.keep));
// The breaker trips: black, then the light comes back in three strikes.
rotor.onTrip = () => { black.className = 'black is-on'; setTimeout(() => { enter(); sfx.strike(); black.className = 'black is-back'; }, 1100); setTimeout(() => (black.className = 'black'), 1900); };

wheel([
  { icon: '▦', label: sections[1].nav, run: () => go('work') }, { icon: '≣', label: sections[2].nav, run: () => go('experience') }, { icon: '✉', label: sections[5].nav, run: () => go('contact') },
  { icon: '⬡', label: sections[3].nav, run: () => go('stack') }, { icon: '⟲', label: ui.replay, run: begin },
], () => !!intro.hidden);

let job = -2, act = -1, live = -1;
const showJob = (i: number) => { detail.classList.toggle('is-off', i < 0); if (i < 0) return; const j = jobs[i]; dNo.textContent = `0${i + 1} / 0${jobs.length}`; scramble(dRole, tr(j.role), 350); dPlace.textContent = tr(j.place); dDates.textContent = j.dates; dStack.textContent = j.stack.join('  ·  '); dText.textContent = tr(j.text); };
const showAct = (i: number) => { const a = acts[i]; aTag.textContent = tr(a.tag); scramble(aTitle, tr(a.title), 420); aText.textContent = tr(a.text); [...aBars.children].forEach((b, k) => b.classList.toggle('is-on', k === i)); };
onLang(() => { showJob(job); showAct(Math.max(0, act)); });
const through = (track: HTMLElement) => { const r = track.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
const ids = sections.map((s) => document.getElementById(s.id)!);
let lastY = 0;

stage.before = (f) => {
  lenis.raf(performance.now());
  const y = lenis.scroll; f.scroll += ((y - lastY) / innerHeight / Math.max(f.dt, 0.001) - f.scroll) * 0.15; lastY = y;
  helix.progress = clamp((through(expTrack) - 0.02) / 0.93); morph.progress = through(metTrack);
  expPin.classList.toggle('is-run', helix.progress > 0.03); metPin.classList.toggle('is-run', morph.progress > 0.05 && morph.progress < 0.9);
  const n = ids.reduce((a, el, i) => (el.getBoundingClientRect().top < innerHeight * 0.5 ? i : a), 0);
  if (n !== live) { live = n; root.classList.toggle('is-deep', n > 0); [...nav.children].forEach((a, i) => { a.classList.toggle('is-on', i === n); if (i === n) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  cable.style.setProperty('--p', String(clamp(y / Math.max(1, lenis.limit))));
  if (helix.active !== job) { job = helix.active; showJob(job); }
  const a = morph.progress < 0.36 ? 0 : morph.progress < 0.7 ? 1 : 2; if (a !== act) { act = a; showAct(a); }
  if (anchor(expPin, f).seen) tagsEls.forEach((el, i) => { const d = helix.rungScreen(i, f); el.style.transform = `translateY(${-d}px)`; el.classList.toggle('is-on', i < job || (i === job && d > 120)); });
  work.update(f.dt);
  // the glow leans towards whatever is being looked at
  const g = stage.glow, w = f.mobile ? 0.5 : live === 4 ? 0.62 : live === 0 && !rotor.active ? 0.52 : 0.5; g.x += (w + f.px * 0.012 - g.x) * 0.04; g.y += (0.5 + f.py * 0.015 - g.y) * 0.04; g.power = rotor.active ? 0.75 + rotor.charge * 0.5 : 1;
};

if (matchMedia('(pointer: fine)').matches) {
  root.classList.add('has-cursor');
  addEventListener('pointermove', (e) => { cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; cursor.classList.toggle('is-hot', !!(e.target as Element).closest?.('a,button,label,.card')); }, { passive: true });
}
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.2 });
document.querySelectorAll('.head').forEach((e) => io.observe(e));
addEventListener('pointerdown', unlock, { once: true });
if (reduced || location.hash === '#skip' || ids.some((e) => e.id !== 'hero' && `#${e.id}` === location.hash)) { enter(); if (reduced) head.form = 1; const id = location.hash.slice(1); if (id && id !== 'skip') requestAnimationFrame(() => lenis.scrollTo(`#${id}`, { immediate: true })); } else begin();
// scroll positions for local checks only
if (import.meta.env.DEV) Object.assign(window, { __p: { lenis, rotor, head, helix, morph, stage } });
