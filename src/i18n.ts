import type { Lang, Text } from './content';
let lang: Lang = 'en';
try { if (localStorage.getItem('lang') === 'az') lang = 'az'; } catch { /* storage blocked */ }
const live = new Set<() => void>();
export const getLang = () => lang;
export const tr = (x: Text) => (typeof x === 'string' ? x : x[lang]);

const GLYPHS = '01<>/\\[]{}#*+=-_ABCDEFXZ';
const running = new WeakMap<HTMLElement, number>();
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Decode a line of text letter by letter. */
export function scramble(el: HTMLElement, to: string, ms = 480) {
  cancelAnimationFrame(running.get(el) ?? 0);
  if (reduced || document.hidden) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = () => {
    const p = Math.min(1, (performance.now() - t0) / ms), n = Math.floor(p * to.length);
    let s = to.slice(0, n);
    for (let i = n; i < Math.min(to.length, n + 6); i++) s += to[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    el.textContent = p < 1 ? s + to.slice(Math.min(to.length, n + 6)) : to;
    if (p < 1) running.set(el, requestAnimationFrame(step));
  };
  step();
}
/** Bind an element to a translated string; it follows language changes. */
export function bind<T extends HTMLElement>(el: T, x: Text, attr?: string): T {
  const set = () => (attr ? el.setAttribute(attr, tr(x)) : (el.textContent = tr(x)));
  set();
  if (typeof x !== 'string') live.add(() => (attr ? set() : scramble(el, tr(x))));
  return el;
}
export const onLang = (f: () => void) => live.add(f);
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('lang', l); } catch { /* storage blocked */ }
  live.forEach((f) => f());
}
document.documentElement.lang = lang;

type Kid = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k) e.append(k);
  return e;
}
export const tx = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, x: Text) => bind(h(tag, cls), x);
