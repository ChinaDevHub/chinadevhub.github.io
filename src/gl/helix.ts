import * as THREE from 'three';
import { Actor, Frame, anchor, clamp } from './stage';
import { voice } from '../ui/audio';

const R = 0.86, STEP = 1.35, TURN = 2.9, SPARKS = 420, UP = new THREE.Vector3(0, 1, 0);

/** A double helix welded from the top down. The weld line stays put on screen; the work moves. */
export class Helix implements Actor {
  /** 0..1, set by the page */
  progress = 0;
  readonly height: number;
  private root = new THREE.Group(); private g = new THREE.Group(); private ring = new THREE.Group();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private halo: THREE.MeshBasicMaterial; private disc: THREE.ShaderMaterial;
  private sp: THREE.Points; private vel = new Float32Array(SPARKS * 3); private life = new Float32Array(SPARKS); private cur = 0;
  private hiss = voice('weld'); private heat = 0; private prev = 0;

  constructor(scene: THREE.Scene, private el: HTMLElement, private count: number) {
    const H = (this.height = count * STEP + 0.5);
    const steel = new THREE.MeshStandardMaterial({ color: 0x85838f, metalness: 1, roughness: 0.26, clippingPlanes: [this.plane], side: THREE.DoubleSide, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x55535c, metalness: 1, roughness: 0.35, clippingPlanes: [this.plane] });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd98a55, metalness: 1, roughness: 0.28, emissive: 0xff4a10, emissiveIntensity: 0.18, clippingPlanes: [this.plane] });
    for (const ph of [0, Math.PI]) {
      class Strand extends THREE.Curve<THREE.Vector3> {
        getPoint(t: number, o = new THREE.Vector3()) { const y = -t * H, a = ph + (y / TURN) * 6.283; return o.set(Math.cos(a) * R, y, Math.sin(a) * R); }
      }
      this.g.add(new THREE.Mesh(new THREE.TubeGeometry(new Strand(), count * 48, 0.145, 7), steel));
      for (const t of [0, 1]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), steel); c.position.copy(new Strand().getPoint(t)); this.g.add(c); }
    }
    for (let i = 0; i < count; i++) {
      const y = this.rungY(i), a = (y / TURN) * 6.283, r = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, R * 2, 8), dark); bar.rotation.z = Math.PI / 2; r.add(bar);
      for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.13, 8), copper); c.rotation.z = Math.PI / 2; c.position.x = s * (R - 0.2); r.add(c); }
      r.position.y = y; r.rotation.y = -a; this.g.add(r);
    }
    this.halo = new THREE.MeshBasicMaterial({ color: 0xff6a2e });
    const t1 = new THREE.Mesh(new THREE.TorusGeometry(R + 0.2, 0.014, 8, 128), this.halo); t1.rotation.x = Math.PI / 2; this.ring.add(t1);
    this.disc = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uH: { value: 0 }, uLight: { value: 0 } },
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float uH,uLight;void main(){float r=length(p)/${(R + 0.2).toFixed(2)};
        float g=exp(-pow((r-1.)*9.,2.))+.10*smoothstep(1.,.2,r);gl_FragColor=vec4(mix(vec3(2.,.62,.2),vec3(1.,.3,.05),uLight),g*(.35+uH*.65));}`,
    });
    const d = new THREE.Mesh(new THREE.CircleGeometry(R + 0.75, 96), this.disc); d.rotation.x = -Math.PI / 2; this.ring.add(d);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(99), 3)); sg.setAttribute('life', new THREE.BufferAttribute(this.life, 1));
    this.sp = new THREE.Points(sg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uLight: { value: 0 } },
      vertexShader: 'attribute float life;varying float l;void main(){l=life;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=(1.5+life*5.)*(10./-m.z);}',
      fragmentShader: 'varying float l;uniform float uLight;void main(){if(l<=0.||length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(mix(mix(vec3(1.6,.2,.04),vec3(5.,3.2,1.5),l),vec3(.9,.25,.02),uLight),min(1.,l*2.));}',
    })); this.sp.frustumCulled = false;
    this.root.add(this.g, this.ring, this.sp); this.root.rotation.x = 0.2; scene.add(this.root);
  }
  rungY(i: number) { return -(i + 0.62) * STEP; }
  /** which job is under the torch */
  get active() { return clamp(Math.ceil((this.progress * this.height) / STEP - 0.62) - 1, -1, this.count - 1); }
  /** screen height (px) of a rung, relative to the weld line */
  rungScreen(i: number, f: Frame) { return (((this.progress * this.height + this.rungY(i)) * this.root.scale.x) / f.vh) * innerHeight; }

  update(f: Frame) {
    const a = anchor(this.el, f);
    const on = a.seen;
    this.root.visible = on; this.g.visible = this.progress > 0.004;
    const grown = this.progress * this.height, dv = Math.abs(grown - this.prev) / Math.max(f.dt, 0.001); this.prev = grown;
    const mid = this.progress > 0.002 && this.progress < 0.998;
    this.heat += ((on && mid ? clamp(dv / 2.2) : 0) - this.heat) * Math.min(1, f.dt * 7);
    this.hiss(this.heat);
    if (!on) return;
    const s = f.mobile ? 0.8 : 1, y = a.y + 0.1;
    this.root.scale.setScalar(s); this.root.position.set(a.x, y, 0); this.g.position.y = grown;
    this.g.rotation.y = grown * 0.55 + f.px * 0.05;
    this.root.updateMatrixWorld(); this.plane.set(UP, 0).applyMatrix4(this.root.matrixWorld);
    this.ring.visible = mid;
    const hot = 1.1 + this.heat * 5;
    this.halo.color.setRGB(hot, hot * 0.42, hot * 0.16); this.disc.uniforms.uH.value = this.heat; this.disc.uniforms.uLight.value = f.light;
    (this.sp.material as THREE.ShaderMaterial).uniforms.uLight.value = f.light;
    const p = this.sp.geometry.attributes.position as THREE.BufferAttribute, arr = p.array as Float32Array;
    for (let n = Math.round(this.heat * 9); n > 0; n--) {
      const i = (this.cur = (this.cur + 1) % SPARKS), side = Math.random() < 0.5 ? 0 : Math.PI, an = side - (grown / TURN) * 6.283 - this.g.rotation.y, out = Math.random() * 6.283;
      arr[i * 3] = Math.cos(an) * R; arr[i * 3 + 1] = 0; arr[i * 3 + 2] = Math.sin(an) * R;
      const v = 0.6 + Math.random() * 2.2; this.vel[i * 3] = Math.cos(out) * v; this.vel[i * 3 + 1] = Math.random() * 2.4; this.vel[i * 3 + 2] = Math.sin(out) * v; this.life[i] = 0.6 + Math.random() * 0.4;
    }
    for (let i = 0; i < SPARKS; i++) if (this.life[i] > 0) { this.life[i] -= f.dt * 1.1; this.vel[i * 3 + 1] -= 6.5 * f.dt; for (let k = 0; k < 3; k++) arr[i * 3 + k] += this.vel[i * 3 + k] * f.dt; }
    p.needsUpdate = true; this.sp.geometry.attributes.life.needsUpdate = true;
  }
}
