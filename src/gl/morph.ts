import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Actor, Frame, NOISE, anchor, clamp, smooth } from './stage';
import { sfx } from '../ui/audio';

const CELLS = 150;
const bump = (x: number, y: number, z: number) => 1 + 0.17 * Math.sin(3.1 * x + 1.3 * y) * Math.cos(2.7 * y - z) + 0.13 * Math.sin(4.3 * z + 2.1 * x + 1) * Math.cos(3.4 * y + 0.6);

/** Loose threads -> a skin -> a shell of solid cells you can press. */
export class Morph implements Actor {
  progress = 0;
  private g = new THREE.Group();
  private lines: THREE.LineSegments; private lineMat: THREE.ShaderMaterial;
  private skin: THREE.Mesh; private skinMat: THREE.MeshPhysicalMaterial; private net: THREE.LineSegments; private netMat: THREE.LineBasicMaterial;
  private cells: THREE.InstancedMesh; private seat: THREE.Vector3[] = []; private quat: THREE.Quaternion[] = []; private fly: THREE.Vector3[] = [];
  private lift = new Float32Array(CELLS); private on = new Uint8Array(CELLS); private hover = -1; private pressed = 0;
  private broke = -1; private core: THREE.Mesh;
  private plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  private ray = new THREE.Raycaster(); private m = new THREE.Matrix4(); private v = new THREE.Vector3(); private sc = new THREE.Vector3(); private c = new THREE.Color();

  constructor(scene: THREE.Scene, private el: HTMLElement) {
    const ico = new THREE.IcosahedronGeometry(1.35, innerWidth < 800 ? 20 : 30); ico.deleteAttribute('uv'); ico.deleteAttribute('normal');
    const geo = mergeVertices(ico), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = bump(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    geo.computeVertexNormals();
    const wire = new THREE.WireframeGeometry(geo), wp = wire.attributes.position, far = new Float32Array(wp.count * 3), seed = new Float32Array(wp.count);
    for (let i = 0; i < wp.count; i += 2) {
      // both ends of a thread drift together, a little apart
      const a = Math.random() * 6.283, c = Math.random() * 2 - 1, r = 1.2 + Math.random() * 6, q = Math.sqrt(1 - c * c), s = Math.random();
      const x = Math.cos(a) * q * r, y = c * r * 0.75, z = Math.sin(a) * q * r * 0.6, l = Math.random() < 0.035 ? 2.6 : 0.045;
      far.set([x, y, z, x + (Math.random() - 0.5) * l, y + (Math.random() - 0.5) * l, z + (Math.random() - 0.5) * l], i * 3); seed[i] = s; seed[i + 1] = s + (Math.random() - 0.5) * 0.08;
    }
    wire.setAttribute('far', new THREE.BufferAttribute(far, 3)); wire.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.lineMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uP: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uLight: { value: 0 } },
      vertexShader: NOISE + /* glsl */ `attribute vec3 far;attribute float seed;uniform float uP,uT;varying float k;varying float s;
        void main(){k=smoothstep(0.,1.,clamp(uP*2.5-(position.y+1.7)*.36-seed*.3,0.,1.));s=seed;
          vec3 f=far+(vec3(vnoise(far*.6+uT*.12),vnoise(far*.6+5.-uT*.1),vnoise(far*.6+11.))-.5)*1.4;
          vec3 p=mix(f,position,k);float b=sin(k*3.1416);p.xz+=vec2(cos(seed*40.),sin(seed*40.))*b*.55;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: /* glsl */ `uniform float uA,uLight;varying float k,s;void main(){
          vec3 d=mix(vec3(1.,.16,.05),vec3(1.1,.42,.2),k)*(.6+sin(k*3.1416)*.9);
          vec3 l=mix(vec3(.7,.2,.05),vec3(.12,.08,.08),k);
          gl_FragColor=vec4(mix(d,l,uLight),uA*mix(s<.3?.42:.05,.24,smoothstep(.45,1.,k)));}`,
    });
    this.lines = new THREE.LineSegments(wire, this.lineMat); this.lines.frustumCulled = false;
    this.skinMat = new THREE.MeshPhysicalMaterial({ color: 0x35282c, metalness: 0.85, roughness: 0.3, iridescence: 0.4, iridescenceIOR: 1.5, clearcoat: 0.6, clippingPlanes: [this.plane] });
    this.skin = new THREE.Mesh(geo, this.skinMat);
    this.netMat = new THREE.LineBasicMaterial({ color: 0xff8a5a, transparent: true, opacity: 0.16, clippingPlanes: [this.plane] });
    this.net = new THREE.LineSegments(wire, this.netMat); this.net.scale.setScalar(1.003);

    const cell = new THREE.CylinderGeometry(0.225, 0.06, 0.62, 6); cell.translate(0, -0.2, 0);
    this.cells = new THREE.InstancedMesh(cell, new THREE.MeshPhysicalMaterial({ metalness: 0.75, roughness: 0.22, clearcoat: 1, flatShading: true }), CELLS);
    const up = new THREE.Vector3(0, 1, 0), red = new THREE.Color(0xe8622c), ink = new THREE.Color(0x6d6068);
    for (let i = 0; i < CELLS; i++) {
      const y = 1 - (2 * (i + 0.5)) / CELLS, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      this.seat.push(d); this.quat.push(new THREE.Quaternion().setFromUnitVectors(up, d));
      this.fly.push(d.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)));
      this.cells.setColorAt(i, Math.sin(d.x * 3 + d.y * 4) > 0.15 ? red : ink);
    }
    this.cells.frustumCulled = false;
    this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.25) }));
    this.g.add(this.lines, this.skin, this.net, this.cells, this.core); scene.add(this.g);
    addEventListener('click', (e) => { if (this.hover >= 0 && !(e.target as HTMLElement).closest('a,button,input,textarea')) this.press(this.hover); });
  }

  private press(i: number) {
    if (this.broke >= 0) return;
    this.on[i] = this.on[i] ? 0 : 1; this.pressed += this.on[i] ? 1 : -1; sfx.point(this.pressed * 2);
    if (this.pressed >= 10) { this.broke = 0; setTimeout(sfx.burst, 700); }
  }

  update(f: Frame) {
    const a = anchor(this.el, f), P = this.progress;
    this.g.visible = a.seen; if (!a.seen) { this.hover = -1; return; }
    const s = f.mobile ? 0.72 : 1.05;
    this.g.scale.setScalar(s); this.g.position.set(a.x, a.y, 0);
    this.g.rotation.set(f.py * 0.05, f.t * 0.13 + P * 2.4 + f.px * 0.05, 0);

    const weave = clamp(P / 0.42), coat = smooth(0.3, 0.55, P), solid = smooth(0.68, 0.86, P);
    const u = this.lineMat.uniforms; u.uP.value = weave; u.uT.value = f.t; u.uLight.value = f.light; u.uA.value = 1 - smooth(0.4, 0.58, P);
    this.lines.visible = u.uA.value > 0.01;
    this.plane.constant = a.y + (-2 + coat * 4.2) * s;
    this.skin.visible = this.net.visible = coat > 0.01 && solid < 0.99;
    const shrink = 1 - solid * 0.55; this.skin.scale.setScalar(shrink); this.net.scale.setScalar(shrink * 1.003);
    this.netMat.opacity = 0.16 * (1 - solid);

    this.cells.visible = this.core.visible = solid > 0.01;
    this.hover = -1;
    if (!this.cells.visible) return;
    if (solid > 0.95 && this.broke < 0 && !f.mobile) {
      this.ray.setFromCamera(new THREE.Vector2((f.px / f.vw) * 2, (f.py / f.vh) * 2), this.cam!);
      const hit = this.ray.intersectObject(this.cells)[0]; this.hover = hit?.instanceId ?? -1;
    }
    let out = 0, rattle = 0;
    if (this.broke >= 0) {
      const b = (this.broke += f.dt);
      rattle = b < 0.7 ? b * 0.05 : 0;
      out = b < 0.7 ? 0 : b < 3.4 ? 1 - Math.exp(-(b - 0.7) / 0.17) : 1 - smooth(3.4, 4.8, b);
      if (b > 4.8) { this.broke = -1; this.pressed = 0; this.on.fill(0); }
    }
    for (let i = 0; i < CELLS; i++) {
      const want = this.on[i] ? -0.1 : this.hover === i ? 0.3 : 0; this.lift[i] += (want - this.lift[i]) * Math.min(1, f.dt * 10);
      const grow = clamp(solid * 1.7 - (i / CELLS) * 0.7), e = 1 - Math.pow(1 - grow, 3);
      this.v.copy(this.seat[i]).multiplyScalar(1.24 + this.lift[i] + (1 - e) * 1.6 + 0.07 * Math.sin(i * 12.9)).addScaledVector(this.fly[i], out);
      if (rattle) this.v.addScalar((Math.random() - 0.5) * rattle);
      this.m.compose(this.v, this.quat[i], this.sc.setScalar(Math.max(0.001, e))); this.cells.setMatrixAt(i, this.m);
    }
    this.cells.instanceMatrix.needsUpdate = true; this.cells.computeBoundingSphere();
    const glow = 1.6 + this.pressed * 0.16 + out * 0.5; (this.core.material as THREE.MeshBasicMaterial).color.copy(this.c.setRGB(glow, glow * 0.27, glow * 0.08));
    this.core.scale.setScalar(solid * (1 - out * 0.35));
  }
  cam?: THREE.Camera;
}
