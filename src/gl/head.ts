import * as THREE from 'three';
import { Actor, Frame, NOISE, anchor } from './stage';

/* A generic head described as a distance field and sampled into points.
   Swap `sample()` for vertices of your own scan to put your face here. */
type V = [number, number, number];
const len = Math.hypot;
const smin = (a: number, b: number, k: number) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k0 = len(x / a, y / b, z / c), k1 = len(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1; };
const cap = (x: number, y: number, z: number, a: V, b: V, r0: number, r1: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return len(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (r0 + (r1 - r0) * t);
};
function sdf(px: number, y: number, z: number) {
  const x = Math.abs(px);
  let d = ell(x, y - 0.42, z + 0.12, 0.74, 0.78, 0.92);
  d = smin(d, ell(x, y + 0.16, z - 0.2, 0.56, 0.82, 0.62), 0.22);
  d = smin(d, ell(x, y + 0.66, z - 0.3, 0.4, 0.36, 0.44), 0.2);
  d = smin(d, len(x, y + 0.93, z - 0.6) - 0.13, 0.2);
  d = smin(d, len(x - 0.36, y + 0.14, z - 0.56) - 0.16, 0.2);
  d = smin(d, cap(x, y, z, [0.06, 0.2, 0.84], [0.36, 0.23, 0.7], 0.075, 0.06), 0.12);
  d = smax(d, -(ell(x - 0.25, y - 0.05, z - 0.9, 0.17, 0.1, 0.16)), 0.1);
  d = smin(d, len(x - 0.25, y - 0.045, z - 0.68) - 0.125, 0.03);
  d = smin(d, cap(x, y, z, [0, 0.14, 0.82], [0, -0.2, 1.03], 0.055, 0.085), 0.09);
  d = smin(d, len(x - 0.085, y + 0.23, z - 0.93) - 0.062, 0.06);
  d = smin(d, cap(x, y, z, [0, -0.455, 0.86], [0.17, -0.49, 0.77], 0.05, 0.028), 0.05);
  d = smin(d, cap(x, y, z, [0, -0.575, 0.85], [0.15, -0.54, 0.77], 0.058, 0.028), 0.05);
  d = smax(d, -cap(x, y, z, [0, -0.512, 0.93], [0.17, -0.512, 0.83], 0.016, 0.01), 0.03);
  d = smin(d, ell(x - 0.75, y - 0.0, z + 0.06, 0.07, 0.23, 0.14), 0.07);
  d = smin(d, cap(x, y, z, [0, -0.6, -0.16], [0, -1.6, -0.3], 0.4, 0.46), 0.16);
  return smax(d, -(y + 1.34), 0.03);
}
function sample(count: number) {
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  for (let i = 0; i < count;) {
    const a = Math.random() * 6.283, c = Math.random() * 2 - 1, s = Math.sqrt(1 - c * c);
    let x = Math.cos(a) * s * 2.2, y = c * 2.2, z = Math.sin(a) * s * 2.2;
    const tx = (Math.random() - 0.5) * 0.8 - x, ty = (Math.random() - 0.5) * 2 - y, tz = (Math.random() - 0.5) * 0.9 - z, l = len(tx, ty, tz);
    let d = 1;
    for (let k = 0; k < 40 && d > 0.003; k++) { d = sdf(x, y, z); x += (tx / l) * d * 0.9; y += (ty / l) * d * 0.9; z += (tz / l) * d * 0.9; if (len(x, y, z) > 2.4) break; }
    if (d > 0.003) continue;
    const e = 0.004, nx = sdf(x + e, y, z) - d, ny = sdf(x, y + e, z) - d, nz = sdf(x, y, z + e) - d, n = len(nx, ny, nz) || 1;
    // the flat cut at the neck would read as a lid
    if (ny / n < -0.9 && y < -1.3) continue;
    pos.set([x, y, z], i * 3); nor.set([nx / n, ny / n, nz / n], i * 3); i++;
  }
  return { pos, nor };
}

const WAKE = 10;
export class Head implements Actor {
  /** 0 scattered, 1 assembled */
  form = 0; target = 0; specs = 0; specsOn = false;
  private pts: THREE.Points; private mat: THREE.ShaderMaterial;
  private wake = Array.from({ length: WAKE }, () => new THREE.Vector4(0, 0, 0, 0));
  private push = Array.from({ length: WAKE }, () => new THREE.Vector2());
  private head = 0; private lx = 0; private ly = 0;

  constructor(scene: THREE.Scene, private el: HTMLElement) {
    const n = innerWidth < 800 ? 24000 : 46000, { pos, nor } = sample(n), g = new THREE.BufferGeometry(), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) seed[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uForm: { value: 0 }, uLight: { value: 0 }, uDpr: { value: 1 }, uSpecs: { value: 0 }, uWake: { value: this.wake }, uPush: { value: this.push } },
      vertexShader: NOISE + /* glsl */ `
        attribute float seed;uniform float uT,uForm,uDpr,uSpecs;uniform vec4 uWake[${WAKE}];uniform vec2 uPush[${WAKE}];
        varying float vA;varying vec3 vC;varying float vHot;
        void main(){
          // assembles from the crown down
          float k=smoothstep(0.,1.,clamp(uForm*2.4-(1.2-position.y)*.5-seed*.35,0.,1.));
          vec3 far=vec3(cos(seed*91.),sin(seed*57.),cos(seed*33.))*(1.2+seed*2.6)+vec3(0.,1.,0.);
          vec3 p=mix(far,position,k);
          p+=(vec3(vnoise(p*3.+uT*.5),vnoise(p*3.+9.-uT*.4),vnoise(p*3.+17.))-.5)*(.02+(1.-k)*1.1);
          vec4 w=modelMatrix*vec4(p,1.);
          float hit=0.;
          for(int i=0;i<${WAKE};i++){float a=uWake[i].z;if(a<=0.)continue;
            float q=exp(-dot(w.xy-uWake[i].xy,w.xy-uWake[i].xy)*11.)*a;
            w.xy+=uPush[i]*q*(.5+seed*1.4);w.z+=q*(seed-.3)*.9;hit+=q;}
          vec3 n=normalize(mat3(modelMatrix)*normal),v=normalize(cameraPosition-w.xyz);
          float f=dot(n,v),rim=pow(1.-clamp(f,0.,1.),2.2);
          float key=clamp(dot(n,normalize(vec3(-.55,.55,.7))),0.,1.);
          float scan=smoothstep(.06,0.,abs(fract(uT*.16)*3.4-1.9-position.y))*(.35+uSpecs);
          vHot=min((1.-k)*step(.001,k)+scan+min(hit,1.)*.22,1.1);
          vA=mix(.5,smoothstep(-.02,.22,f),k)*smoothstep(0.,.12,uForm);
          vC=vec3(1.,.72,.55)*(key*key*1.25+.05)+vec3(1.,.25,.07)*(rim*.85+.10);
          gl_Position=projectionMatrix*viewMatrix*w;
          gl_PointSize=(1.25+seed*1.25+vHot*.6)*uDpr*(10./-(viewMatrix*w).z);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uLight;varying float vA,vHot;varying vec3 vC;
        void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;
          vec3 dark=vC+vec3(2.2,.75,.22)*vHot;
          vec3 lite=mix(vec3(.05,.04,.045),vec3(.75,.16,.02),clamp(vC.r*.55+vHot-.15,0.,1.));
          gl_FragColor=vec4(mix(dark,lite,uLight),vA*smoothstep(.5,.3,d));}`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }

  update(f: Frame) {
    const a = anchor(this.el, f), u = this.mat.uniforms;
    this.form += (this.target - this.form) * (1 - Math.exp(-f.dt * 1.5));
    this.pts.visible = a.seen && this.form > 0.002;
    if (!this.pts.visible) return;
    this.specs += ((this.specsOn ? 1 : 0) - this.specs) * Math.min(1, f.dt * 5);
    const s = f.mobile ? 0.86 : 1.22;
    this.pts.scale.setScalar(s); this.pts.position.set(a.x, a.y + 0.08, 0);
    this.pts.rotation.y = -0.34 + Math.sin(f.t * 0.3) * 0.12 + (f.px - a.x) * 0.055;
    this.pts.rotation.x = -(f.py - a.y) * 0.05;
    for (const w of this.wake) w.z = Math.max(0, w.z - f.dt * 0.85);
    const dx = f.px - this.lx, dy = f.py - this.ly;
    if (Math.hypot(dx, dy) > 0.09) {
      this.head = (this.head + 1) % WAKE;
      this.wake[this.head].set(f.px, f.py, 1, 0); this.push[this.head].set(dx, dy).clampLength(0, 0.5);
      this.lx = f.px; this.ly = f.py;
    }
    u.uT.value = f.t; u.uForm.value = this.form; u.uLight.value = f.light; u.uSpecs.value = this.specs;
    u.uDpr.value = Math.min(devicePixelRatio, 1.75);
  }
}
