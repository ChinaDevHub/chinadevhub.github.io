import * as THREE from 'three';
import { Actor, Frame, clamp, smooth } from './stage';
import { sfx, voice } from '../ui/audio';

interface Part { o: THREE.Object3D; to: THREE.Vector3; from: THREE.Vector3; spin: number; at: number; done: boolean }
const TEETH = 24, ACCENT = new THREE.Color(0xff6a2e);

/** The intro machine. Hold to assemble, keep holding to spin it up until the breaker trips. */
export class Rotor implements Actor {
  group = new THREE.Group();
  build = 0; charge = 0; holding = false; started = false; active = true;
  onTrip: () => void = () => {};
  onStage: (s: 'keep') => void = () => {};
  private parts: Part[] = [];
  private wheel = new THREE.Group();
  private core: THREE.MeshStandardMaterial;
  private bolts: THREE.Line[] = [];
  private key: THREE.PointLight;
  private speed = 0; private nextBolt = 0; private told = false;
  private hum = voice('hum');

  constructor(scene: THREE.Scene) {
    const steel = new THREE.MeshStandardMaterial({ color: 0x6d6f7a, metalness: 1, roughness: 0.34 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a3b42, metalness: 1, roughness: 0.4 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0x9a9ca6, metalness: 1, roughness: 0.12 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xc9824e, metalness: 1, roughness: 0.3 });
    this.core = new THREE.MeshStandardMaterial({ color: 0x240602, roughness: 0.4, emissive: ACCENT, emissiveIntensity: 0.6 });

    const disc = (r: number, d: number, m: THREE.Material, seg = 96) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, seg), m); x.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(x); return g; };
    const lathe = (pts: number[][], m: THREE.Material) => { const x = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 160), m); x.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(x); return g; };
    const put = (o: THREE.Object3D, to: THREE.Vector3, from: THREE.Vector3, at: number, spin = 0) => { o.position.copy(from); o.visible = false; this.wheel.add(o); this.parts.push({ o, to, from, at, spin, done: false }); };
    const polar = (r: number, a: number, z = 0) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
    const O = new THREE.Vector3();

    put(disc(0.74, 0.07, copper), O.clone(), new THREE.Vector3(0, 0, -7), 0, 2);
    put(disc(0.4, 0.34, dark), O.clone(), new THREE.Vector3(0, 0, 7), 0.05, -2);
    put(lathe([[0.3, 0.19], [0.4, 0.19], [0.43, 0.15], [0.43, 0.1], [0.3, 0.1]], chrome), O.clone(), new THREE.Vector3(0, 0, 8), 0.1, 3);
    const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 5), this.core));
    put(ball, new THREE.Vector3(0, 0, 0.14), new THREE.Vector3(0, 0, 9), 0.13);
    for (let i = 0; i < 7; i++) put(disc(0.042, 0.07, chrome, 6), polar(0.27, (i / 7) * 6.283, 0.19), polar(0.27, (i / 7) * 6.283, 5), 0.15 + i * 0.012, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283, g = new THREE.Group(), fin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.12), dark);
      g.add(fin); g.rotation.z = a; put(g, polar(0.58, a, 0.06), polar(3.5, a, 2), 0.2 + i * 0.01);
    }
    put(lathe([[0.76, 0.13], [0.9, 0.13], [0.94, 0.09], [0.94, -0.09], [0.76, -0.09], [0.76, 0.13]], steel), O.clone(), new THREE.Vector3(0, 0, -8), 0.32, -3);
    for (let i = 0; i < TEETH; i++) {
      const a = (i / TEETH) * 6.283, g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.2), i % 2 ? dark : steel));
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.22), steel); tip.position.x = 0.19; g.add(tip);
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 8, 24), copper); c.rotation.y = Math.PI / 2; c.scale.set(1.1, 0.72, 1); c.position.x = -0.05 + k * 0.045; g.add(c); }
      g.rotation.z = a; put(g, polar(1.12, a), polar(5 + (i % 3), a + 0.5, 1.5), 0.38 + (i / TEETH) * 0.42);
    }
    put(lathe([[1.38, 0.17], [1.47, 0.2], [1.54, 0.15], [1.56, 0], [1.54, -0.15], [1.47, -0.2], [1.38, -0.17], [1.38, 0.17]], chrome), O.clone(), new THREE.Vector3(0, 0, 9), 0.84, 1);

    this.group.add(this.wheel);
    const key = this.key = new THREE.PointLight(0xff7a3c, 1.6, 6); key.position.set(0, 0, 1.6); this.group.add(key);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(33 * 3), 3));
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(6, 2.4, 1.2) })); l.visible = false; l.frustumCulled = false;
      this.bolts.push(l); this.group.add(l);
    }
    scene.add(this.group);
  }

  reset() {
    this.build = this.charge = this.speed = 0; this.holding = this.started = this.told = false; this.active = true;
    for (const p of this.parts) { p.done = false; p.o.visible = false; }
  }

  private strike(f: Frame) {
    this.bolts.forEach((l, i) => {
      l.visible = Math.random() < this.charge * 0.9;
      if (!l.visible) return;
      const a = Math.random() * 6.283, p = l.geometry.attributes.position as THREE.BufferAttribute;
      let x = Math.cos(a) * 1.52, y = Math.sin(a) * 1.52, dir = a;
      const reach = (f.vw * 0.6) / 33;
      for (let k = 0; k < 33; k++) { p.setXYZ(k, x, y, 0.1); dir += (Math.random() - 0.5) * 1.5; dir += (a - dir) * 0.3; x += Math.cos(dir) * reach; y += Math.sin(dir) * reach; }
      p.needsUpdate = true;
      if (i === 0) sfx.zap();
    });
  }

  update(f: Frame) {
    this.group.visible = this.active;
    if (!this.active) { this.hum(0); return; }
    const s = f.mobile ? Math.min(1, (f.vw / 3.12) * 0.86) : 1;
    this.group.scale.setScalar(s); this.group.position.y = 0.45;
    if (this.started && this.build < 1) this.build = Math.min(1, this.build + f.dt / 2.3);
    if (this.build >= 1) {
      if (!this.told) { this.told = true; this.onStage('keep'); }
      this.charge = clamp(this.charge + (this.holding ? f.dt / 2.1 : -f.dt / 1.4));
    }
    for (const p of this.parts) {
      const k = clamp((this.build * 1.12 - p.at) / 0.12), e = 1 - Math.pow(1 - k, 3);
      p.o.visible = k > 0;
      p.o.position.lerpVectors(p.from, p.to, e);
      if (p.spin) p.o.rotation.z = (1 - e) * p.spin;
      if (k >= 1 && !p.done) { p.done = true; sfx.clack(); }
    }
    this.speed += ((this.build >= 1 ? 0.15 : 0) + this.charge * this.charge * 26 - this.speed) * Math.min(1, f.dt * 5);
    this.wheel.rotation.z -= this.speed * f.dt;
    this.group.rotation.set(-f.py * 0.045 + Math.sin(f.t * 0.6) * 0.03, f.px * 0.06 + Math.cos(f.t * 0.5) * 0.04, 0);
    const shake = this.charge * this.charge * 0.02;
    this.group.position.x = (Math.random() - 0.5) * shake;
    this.core.emissiveIntensity = 0.5 + Math.sin(f.t * 3) * 0.15 + smooth(0.1, 1, this.charge) * 14;
    this.key.intensity = 1.6 + this.charge * this.charge * 16;
    this.hum(this.build >= 1 ? 0.15 + this.charge * 0.85 : 0, this.charge);
    if (this.charge > 0.35 && f.t > this.nextBolt) { this.nextBolt = f.t + 0.07; this.strike(f); }
    if (this.charge <= 0.35) for (const l of this.bolts) l.visible = false;
    if (this.charge >= 1) { this.active = false; this.group.visible = false; this.hum(0); sfx.trip(); this.onTrip(); }
  }
}
