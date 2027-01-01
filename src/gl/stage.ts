import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export interface Frame {
  t: number; dt: number;
  /** world size of the viewport at z = 0 */
  vw: number; vh: number;
  /** pointer in world units at z = 0 */
  px: number; py: number;
  /** smoothed scroll speed, viewport heights per second */
  scroll: number;
  /** 0 dark, 1 light */
  light: number;
  mobile: boolean;
}
export interface Actor { update(f: Frame): void }

export const NOISE = /* glsl */ `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const Z = 10, FOV = 35;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  actors: Actor[] = [];
  frame: Frame = { t: 0, dt: 0, vw: 1, vh: 1, px: 0, py: 0, scroll: 0, light: 0, mobile: false };
  /** background glow: where it sits (uv) and how strong it is */
  glow = { x: 0.5, y: 0.5, power: 1 };
  /** called before the actors each frame */
  before: (f: Frame) => void = () => {};
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private bg: THREE.ShaderMaterial;
  private ratio = Math.min(devicePixelRatio, 1.75);
  private slow = 0;
  private last = performance.now();
  private mouse = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.localClippingEnabled = true;
    this.camera.position.z = Z;
    this.scene.environment = this.studio();

    this.bg = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uT: { value: 0 }, uAspect: { value: 1 }, uGlow: { value: new THREE.Vector3() }, uLight: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: NOISE + /* glsl */ `
        varying vec2 vUv;uniform float uT,uAspect,uLight;uniform vec3 uGlow;
        void main(){
          vec2 p=(vUv-.5)*vec2(uAspect,1.);
          float n=fbm(vec3(p*1.5,uT*.05)+fbm(vec3(p*2.2+4.,uT*.04))*1.3);
          float d=length((vUv-uGlow.xy)*vec2(uAspect,1.)*vec2(.92,1.));
          float g=exp(-d*d*5.2)*uGlow.z*(.62+n*.75);
          vec3 dark=mix(vec3(.010,.010,.012),vec3(.030,.031,.037),smoothstep(.25,.8,n))+vec3(.088,.021,.013)*g;
          vec3 lite=mix(vec3(.80,.77,.73),vec3(.93,.91,.88),smoothstep(.2,.8,n))-vec3(.02,.16,.24)*g*.75;
          vec3 c=mix(dark,lite,uLight);
          c*=1.-dot(vUv-.5,vUv-.5)*mix(.75,.16,uLight);
          c+=(h31(vec3(gl_FragCoord.xy,fract(uT)*60.))-.5)*.006;
          gl_FragColor=vec4(max(c,0.),1.);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg);
    quad.frustumCulled = false; quad.renderOrder = -10;
    this.scene.add(quad);

    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.55, 1);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => this.mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), { passive: true });
    this.renderer.setAnimationLoop(() => this.tick());
  }

  /** Strip lights in a dark room: gives the metal long, hard reflections. */
  private studio() {
    const room = new THREE.Scene();
    const strip = (c: number, k: number, x: number, y: number, z: number, w: number, hgt: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    room.background = new THREE.Color(0x0b0b0e);
    strip(0xffffff, 9, -5, 5, 4, 1.2, 7); strip(0xcfd8ff, 5, 6, 3, 3, 0.8, 8);
    strip(0xff6a2e, 3.2, 0, -6, 2, 8, 1.2); strip(0xb9bccb, 0.75, 0, 3.4, 8, 16, 3.4); strip(0xd8c4ba, 0.4, -3, -3, 8, 9, 3); strip(0xffffff, 2.6, 3.4, 0.6, 7.4, 0.5, 6); strip(0xffffff, 3, 0, 7, -2, 7, 1); strip(0x8c9cff, 3, 3, -1, -7, 3, 3);
    const gen = new THREE.PMREMGenerator(this.renderer);
    const tex = gen.fromScene(room, 0.015).texture;
    gen.dispose();
    return tex;
  }

  resize() {
    const w = innerWidth, hgt = innerHeight, f = this.frame;
    this.camera.aspect = w / hgt; this.camera.updateProjectionMatrix();
    f.vh = 2 * Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2)); f.vw = f.vh * this.camera.aspect;
    f.mobile = w < 800;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, hgt, false);
    this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, hgt);
    this.bg.uniforms.uAspect.value = w / hgt;
  }

  private tick() {
    const now = performance.now(), raw = (now - this.last) / 1000, f = this.frame;
    this.last = now; f.dt = Math.min(raw, 0.05); f.t += f.dt;
    // Drop resolution, once per step, when the machine cannot hold ~45 fps.
    if (raw < 0.2) this.slow = this.slow * 0.97 + raw * 0.03;
    if (this.slow > 0.022 && this.ratio > 0.8 && f.t > 4) { this.ratio = Math.max(0.75, this.ratio - 0.25); this.slow = 0; this.resize(); }
    const ease = 1 - Math.exp(-f.dt * 8);
    f.px += ((this.mouse.x * f.vw) / 2 - f.px) * ease; f.py += ((this.mouse.y * f.vh) / 2 - f.py) * ease;
    const target = document.documentElement.dataset.theme === 'light' ? 1 : 0;
    f.light += (target - f.light) * (1 - Math.exp(-f.dt * 6));
    this.before(f);
    for (const a of this.actors) a.update(f);
    const u = this.bg.uniforms;
    u.uT.value = f.t; u.uLight.value = f.light; u.uGlow.value.set(this.glow.x, this.glow.y, this.glow.power);
    this.bloom.strength = 0.6 - f.light * 0.42;
    this.composer.render(f.dt);
  }
}
/** Vertical world offset that glues an object to a DOM element's centre. */
export function anchor(el: HTMLElement, f: Frame) {
  const r = el.getBoundingClientRect();
  return { x: ((r.left + r.width / 2) / innerWidth - 0.5) * f.vw, y: (0.5 - (r.top + r.height / 2) / innerHeight) * f.vh, seen: r.bottom > -80 && r.top < innerHeight + 80 };
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
