/** All sound is synthesised; nothing is downloaded. */
let ctx: AudioContext | null = null, master: GainNode, noise: AudioBuffer;
let on = true;
try { on = localStorage.getItem('sound') !== 'off'; } catch { /* storage blocked */ }
export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* storage blocked */ }
  if (ctx) master.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.05);
}
/** Call from a user gesture. */
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = on ? 0.5 : 0; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
function burst(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass') {
  if (!ctx || !on) return;
  const s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5, dur + 0.02);
}
function tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx || !on) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  clack: () => { burst(2100 + Math.random() * 900, 5, 0.06, 0.5); tone(210, 90, 0.07, 0.16, 'triangle'); },
  tick: () => burst(3400, 9, 0.03, 0.35),
  trip: () => { tone(130, 32, 0.5, 0.7); burst(700, 0.7, 0.25, 0.7, 'lowpass'); },
  strike: () => { burst(5200, 2, 0.12, 0.4); tone(98, 96, 0.9, 0.14, 'sawtooth'); },
  zap: () => burst(4600, 1.2, 0.09, 0.3, 'highpass'),
  point: (n = 0) => tone(420 + n * 14, 620 + n * 14, 0.09, 0.1, 'triangle'),
  burst: () => { burst(900, 0.6, 0.7, 0.8, 'lowpass'); tone(300, 40, 0.8, 0.4); },
  swallow: () => tone(260, 24, 2.2, 0.4),
};
/** A held voice whose level is set every frame (rotor hum, weld hiss). */
export function voice(kind: 'hum' | 'weld') {
  let g: GainNode | null = null, o: OscillatorNode | null = null;
  return (level: number, pitch = 0) => {
    if (!ctx) return;
    if (!g) {
      if (level < 0.01) return;
      g = ctx.createGain(); g.gain.value = 0;
      const f = ctx.createBiquadFilter();
      if (kind === 'hum') {
        f.type = 'lowpass'; f.frequency.value = 620;
        o = ctx.createOscillator(); o.type = 'sawtooth'; o.connect(f); o.start();
      } else {
        f.type = 'highpass'; f.frequency.value = 4200;
        const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(f); s.start();
      }
      f.connect(g).connect(master);
    }
    g.gain.setTargetAtTime(level * (kind === 'hum' ? 0.22 : 0.16), ctx.currentTime, 0.05);
    o?.frequency.setTargetAtTime(38 + pitch * 190, ctx.currentTime, 0.08);
  };
}
