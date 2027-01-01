import { form as F, site } from '../content';
import { bind, h, reduced, tr, tx } from '../i18n';
import { sfx } from './audio';

export function contactForm() {
  const f = h('form', 'form'); f.noValidate = true; f.dataset.nohold = '';
  const field = (id: string, label: Parameters<typeof tx>[2], ph: Parameters<typeof tx>[2], el: HTMLInputElement | HTMLTextAreaElement) => {
    el.id = el.name = id; el.required = true; bind(el, ph, 'placeholder'); const l = tx('label', '', label); l.htmlFor = id; return h('div', 'field', l, el);
  };
  const name = h('input'), mail = h('input'), msg = h('textarea'); mail.type = 'email'; name.autocomplete = 'name'; mail.autocomplete = 'email'; msg.rows = 4;
  const needs = h('fieldset', 'field', tx('legend', '', F.need), h('div', 'opts', ...F.needs.map((n, i) => { const c = h('input'); c.type = 'checkbox'; c.id = `need${i}`; return h('label', 'opt', c, tx('span', '', n)); })));
  const note = h('p', 'form__note'); note.setAttribute('role', 'status');
  const send = h('button', 'send', tx('span', '', F.send), ' ↦'); send.type = 'submit';
  f.append(h('div', 'row', field('name', F.name, F.namePh, name), field('email', F.email, F.emailPh, mail)), needs, field('message', F.message, F.messagePh, msg), h('div', 'form__end', note, send));
  f.addEventListener('input', () => { note.textContent = ''; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.checkValidity()) { note.textContent = tr(F.missing); (f.querySelector(':invalid:not(fieldset)') as HTMLElement)?.focus(); return; }
    note.textContent = ''; send.disabled = true;
    const picked = F.needs.filter((_, i) => (f.querySelector(`#need${i}`) as HTMLInputElement).checked).map(tr).join(', ');
    if (!reduced) await swallow(f);
    if (site.email) { location.href = `mailto:${site.email}?subject=${encodeURIComponent(`${name.value}${picked ? ` · ${picked}` : ''}`)}&body=${encodeURIComponent(`${msg.value}\n\n${name.value} <${mail.value}>`)}`; note.textContent = tr(F.sent); }
    else note.textContent = tr(F.demo);
    send.disabled = false;
  };
  return f;
}

/** Draw the form to a canvas, cut it into tiles, and let a black hole have them. */
function swallow(f: HTMLFormElement) {
  return new Promise<void>((done) => {
    const box = f.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight;
    const shot = document.createElement('canvas'); shot.width = box.width * dpr; shot.height = box.height * dpr;
    const s = shot.getContext('2d')!; s.scale(dpr, dpr); s.textBaseline = 'middle';
    f.querySelectorAll<HTMLElement>('label:not(.opt),legend,.opt,input:not([type=checkbox]),textarea,.send').forEach((el) => {
      const r = el.getBoundingClientRect(), c = getComputedStyle(el), x = r.left - box.left, y = r.top - box.top;
      s.strokeStyle = s.fillStyle = c.color; s.globalAlpha = 0.9; s.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      const inp = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement, txt = inp ? el.value : el.innerText;
      if (inp) s.fillRect(x, y + r.height - 1, r.width, 1); else if (el.matches('.opt,.send')) s.strokeRect(x + 0.5, y + 0.5, r.width - 1, r.height - 1);
      const pad = inp ? 0 : parseFloat(c.paddingLeft); let line = '', ly = el instanceof HTMLTextAreaElement ? y + 18 : y + r.height / 2;
      for (const w of (c.textTransform === 'uppercase' ? txt.toUpperCase() : txt).split(/\s+/)) { if (s.measureText(line + w).width > r.width - pad && line) { s.fillText(line, x + pad, ly); line = ''; ly += 22; } line += w + ' '; }
      s.fillText(line, x + pad, ly);
    });
    const cv = h('canvas', 'hole'); cv.width = W * dpr; cv.height = H * dpr; document.body.append(cv); const g = cv.getContext('2d')!;
    const cx = Math.min(W - 120, Math.max(120, box.left + box.width / 2)), cy = Math.min(H * 0.7, Math.max(H * 0.3, box.top + box.height / 2)), RH = Math.min(72, W * 0.12), T = 14;
    const tiles: { sx: number; sy: number; r: number; a: number; wait: number; v: number }[] = [];
    for (let y = 0; y < box.height; y += T) for (let x = 0; x < box.width; x += T) { const px = box.left + x - cx, py = box.top + y - cy, r = Math.hypot(px, py); tiles.push({ sx: x, sy: y, r, a: Math.atan2(py, px), wait: 0.35 + r * 0.0016 + Math.random() * 0.15, v: 0 }); }
    f.style.visibility = 'hidden'; sfx.swallow();
    const t0 = performance.now(); let last = t0, endAt = 0; const light = document.documentElement.dataset.theme === 'light';
    const step = (now: number) => {
      const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const open = Math.min(1, t / 0.5) * (endAt ? Math.max(0, 1 - (t - endAt) / 0.45) : 1), R = RH * open * (2 - open);
      if (R > 0.5) {
        const halo = g.createRadialGradient(cx, cy, R, cx, cy, R * 3.4); halo.addColorStop(0, 'rgba(255,120,50,.55)'); halo.addColorStop(0.25, 'rgba(255,90,30,.16)'); halo.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 3.4, 0, 7); g.fill();
        for (let i = 0; i < 90; i++) { const k = (i * 0.618 + t * 0.35) % 1, r = R * (1 + (1 - k) * 2), a = i * 2.4 + 60 / Math.sqrt(r) + t * 1.5; g.strokeStyle = `rgba(255,${light ? 90 : 170},${light ? 30 : 110},${k * 0.6})`; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, a, a + 0.16 + k * 0.3); g.stroke(); }
      }
      let alive = 0;
      for (const p of tiles) {
        if (p.r <= RH * 0.9) continue; alive++;
        if (t > p.wait) { p.v += (90000 / Math.max(p.r, 50) + 260) * dt; p.r -= p.v * dt; p.a += (dt * 260) / Math.max(40, p.r); }
        const k = Math.min(1, p.r / 220), q = T * (0.35 + 0.65 * k); g.save(); g.translate(cx + Math.cos(p.a) * p.r, cy + Math.sin(p.a) * p.r); if (t > p.wait) g.rotate((1 - k) * p.a * 2); g.drawImage(shot, p.sx * dpr, p.sy * dpr, T * dpr, T * dpr, t > p.wait ? -q / 2 : 0, t > p.wait ? -q / 2 : 0, t > p.wait ? q : T, t > p.wait ? q : T); g.restore();
      }
      if (R > 0.5) { g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.strokeStyle = '#ffd9bf'; g.lineWidth = 2; g.shadowColor = '#ff6a2e'; g.shadowBlur = 24; g.stroke(); g.shadowBlur = 0; }
      if (!alive && !endAt) endAt = t;
      if ((endAt && t - endAt > 0.5) || t > 6) { cv.remove(); f.reset(); f.style.visibility = ''; f.classList.remove('is-back'); void f.offsetWidth; f.classList.add('is-back'); done(); } else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
