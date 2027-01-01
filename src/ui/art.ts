/** Generated cover art, used until a project has its own image. */
export function art(i: number): HTMLCanvasElement {
  const W = 520, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!; let s = i * 7919 + 13;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bg = g.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, H * 0.75);
  bg.addColorStop(0, i % 3 === 1 ? '#0d2528' : '#2a130b'); bg.addColorStop(1, '#070709'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter'; g.translate(W / 2, H / 2);
  const hot = (a: number, k = r()) => (k < 0.16 ? `rgba(96,214,214,${a})` : k < 0.5 ? `rgba(255,190,140,${a})` : `rgba(255,106,46,${a})`);
  const line = (n: number, f: (t: number) => [number, number]) => { g.beginPath(); for (let k = 0; k <= n; k++) g.lineTo(...f(k / n)); g.stroke(); };
  switch (i % 6) {
    case 0: for (let k = 0; k < 70; k++) { g.strokeStyle = hot(0.28); line(160, (t) => { const a = t * 6.283, q = 50 + k * 2.3 + Math.sin(a * 5 + k * 0.09) * (8 + k * 0.45); return [Math.cos(a) * q, Math.sin(a) * q]; }); } break;
    case 1: { const grow = (x: number, y: number, a: number, l: number, d: number) => { if (!d) { g.fillStyle = hot(0.5); g.beginPath(); g.arc(x, y, 2 + r() * 3, 0, 7); g.fill(); return; } const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.strokeStyle = `rgba(230,170,140,${0.25 + d * 0.06})`; g.lineWidth = d * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); for (let k = 0; k < 2 + (r() > 0.6 ? 1 : 0); k++) grow(nx, ny, a + (r() - 0.5) * 1.35, l * (0.7 + r() * 0.16), d - 1); }; grow(0, 200, -1.57, 98, 9); break; }
    case 2: for (let k = 0; k < 46; k++) { g.strokeStyle = hot(0.45); line(120, (t) => { const x = (t - 0.5) * W * 1.1, e = Math.exp(-((x / 130) ** 2)); return [x, -190 + k * 9.5 - e * (Math.sin(x * 0.045 + k * 0.5) * 24 + 34 * Math.abs(Math.sin(k * 0.8 + x * 0.02)))]; }); } break;
    case 3: for (let k = 0; k < 2600; k++) { const a = k * 2.39996, q = Math.sqrt(k) * 4.6, d = 0.5 + 0.5 * Math.sin(q * 0.09 + a * 3); g.fillStyle = hot(0.25 + d * 0.6); g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, 0.5 + d * 2, 0, 7); g.fill(); } break;
    case 4: for (let y = -8; y < 9; y++) for (let x = -6; x < 7; x++) { const px = x * 44 + (y & 1) * 22, py = y * 38, q = Math.hypot(px, py), z = 20 * Math.exp(-((q - 120) ** 2) / 9000) + 3; g.strokeStyle = hot(0.65); g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(px + Math.cos(k * 1.047 + 0.52) * z, py + Math.sin(k * 1.047 + 0.52) * z); g.stroke(); } break;
    default: { let x = 0.1, y = 0; const A = -1.7 + r() * 0.3, B = 1.7, C = -0.5 - r() * 0.3, D = -1.2; g.fillStyle = 'rgba(255,130,70,.16)'; for (let k = 0; k < 70000; k++) { const nx = Math.sin(A * y) + C * Math.cos(A * x), ny = Math.sin(B * x) + D * Math.cos(B * y); x = nx; y = ny; g.fillRect(x * 125, y * 112, 1.2, 1.2); } }
  }
  return c;
}
