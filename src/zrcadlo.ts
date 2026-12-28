// Zrcadlové přízemí hotelu KORUNA. Kousek ulice se nakreslí ještě jednou, jako by ho sledovalo oko za zrcadlem, a výsledek se promítne na sklo.
// Kreslí se jen zblízka a jen to nejbližší okolí, aby to telefon utáhl. Zdálky je na skle jen odraz oblohy.
import * as THREE from 'three';
import data from '../data/kostelni-domy.json';
import { spolecne } from './svetlo';

const VRSTVA = 1, DOSAH = 34, PLNE = 24;       // od DOSAH metrů se odraz začne objevovat, od PLNE je celý
const OKOLI = { x0: 38, x1: 75, z0: 26, z1: 106 };    // které domy a kus ulice se v zrcadle můžou objevit

export class Zrcadlo {
  readonly deska: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private cil = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 4 }); private oko = new THREE.PerspectiveCamera();
  private n = new THREE.Vector3(); private bod = new THREE.Vector3(); private rovina = new THREE.Plane(); private rohy: THREE.Vector3[]; private zaber = new THREE.Frustum(); private m = new THREE.Matrix4(); private hledej = 0;
  kresli = false;

  constructor(private scena: THREE.Scene, mesto: THREE.Group, private vynech: THREE.Object3D[]) {
    const { od, do: k, dole, nahore, dilku } = data.zrcadlo, W = Math.hypot(k[0] - od[0], k[1] - od[1]), V = nahore - dole;
    const u = Math.atan2(k[1] - od[1], k[0] - od[0]);      // natočení desky; její předek míří do ulice
    this.n.set(Math.sin(u), 0, Math.cos(u)).normalize();
    this.bod.set((od[0] + k[0]) / 2, (dole + nahore) / 2, -(od[1] + k[1]) / 2).addScaledVector(this.n, 0.1);
    const latka = new THREE.ShaderMaterial({
      uniforms: { odraz: { value: this.cil.texture }, promitni: { value: new THREE.Matrix4() }, sila: { value: 0 }, rozmer: { value: new THREE.Vector3(W, V, dilku) }, uObloha: spolecne.uObloha, uNoc: spolecne.uNoc },
      vertexShader: 'uniform mat4 promitni; varying vec4 kde; varying vec2 p; void main() { p = uv; vec4 w = modelMatrix * vec4(position, 1.0); kde = promitni * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform sampler2D odraz; uniform float sila, uNoc; uniform vec3 rozmer, uObloha; varying vec4 kde; varying vec2 p;
        void main() {
          vec3 dalka = mix(vec3(0.09, 0.13, 0.17), uObloha * 0.8, 0.25 + 0.45 * p.y);
          vec3 c = mix(dalka, texture2DProj(odraz, kde).rgb * vec3(0.9, 0.95, 0.97) + uObloha * 0.03, sila);
          vec2 m = p * rozmer.xy; float dil = rozmer.x / rozmer.z, a = max(fwidth(m.x), 0.004);
          float x = abs(mod(m.x + dil * 0.5, dil) - dil * 0.5);                  // tenké spáry mezi skly
          float dvere = step(abs(m.x - rozmer.x * 0.5), dil);
          c *= 1.0 - 0.75 * smoothstep(0.018 + a, 0.018, x);
          c = mix(c, vec3(0.62, 0.45, 0.14) * (1.0 - 0.6 * uNoc), dvere * max(smoothstep(0.045 + a, 0.045, abs(abs(m.x - rozmer.x * 0.5) - dil + 0.05)), smoothstep(0.02 + a, 0.02, abs(abs(m.x - rozmer.x * 0.5) - 0.16)) * step(1.9, m.y) * step(m.y, 2.9)));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.deska = new THREE.Mesh(new THREE.PlaneGeometry(W, V), latka); this.deska.position.copy(this.bod); this.deska.rotation.y = u; this.deska.updateMatrixWorld(); this.deska.matrixAutoUpdate = false;
    scena.add(this.deska); this.oko.layers.set(VRSTVA); this.oko.matrixAutoUpdate = false;
    this.rohy = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * W / 2, b * V / 2, 0).applyMatrix4(this.deska.matrixWorld));
    for (const o of [...mesto.children]) if (o instanceof THREE.Mesh && !o.userData.ctvrtka) this.vystrihni(o, mesto);
  }

  // Z velké dlaždice města vybere jen trojúhelníky kolem hotelu. Body sdílí s původní dlaždicí, přibude jen krátký seznam.
  private vystrihni(o: THREE.Mesh, mesto: THREE.Group) {
    const g = o.geometry as THREE.BufferGeometry, P = g.getAttribute('position'), I = g.index!; if (!P?.count) return;
    if (Math.abs(o.position.x - 55) > 180 || Math.abs(o.position.z - 60) > 180) return;
    const x = (i: number) => P.getX(i) * 0.01 + o.position.x, z = (i: number) => P.getZ(i) * 0.01 + o.position.z, ven: number[] = [], delka = g.getAttribute('okna') ? this.bezHrube(o) : I.count;
    for (let i = 0; i < delka; i += 3) {
      const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], X = t.map(x), Z = t.map(z), r = this.rovina.setFromNormalAndCoplanarPoint(this.n, this.bod);
      if (Math.max(...X) > OKOLI.x0 && Math.min(...X) < OKOLI.x1 && Math.max(...Z) > OKOLI.z0 && Math.min(...Z) < OKOLI.z1 && X.some((q, k) => r.distanceToPoint(this.m0.set(q, 0, Z[k])) > 0.05)) ven.push(...t);
    }
    if (!ven.length) return;
    const k = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) k.setAttribute(n, a); k.setIndex(ven);
    const m = new THREE.Mesh(k, o.material); m.position.copy(o.position); m.scale.copy(o.scale); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = o.renderOrder; m.receiveShadow = true;
    m.layers.set(VRSTVA); m.userData.zrcadlo = true; mesto.add(m);
  }
  private m0 = new THREE.Vector3();
  private bezHrube(o: THREE.Mesh) { return (o.userData.hrubeOd as number | undefined) ?? (o.geometry as THREE.BufferGeometry).index!.count; }

  // Zavolá se těsně před kreslením obrazu.
  obnov(kreslic: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera, dt: number, ostrost: number) {
    const p = kamera.position, d = Math.hypot(p.x - this.bod.x, p.z - this.bod.z), pred = this.n.dot(this.m0.copy(p).sub(this.bod));
    const sila = Math.max(0, Math.min(1, (DOSAH - d) / (DOSAH - PLNE))); this.deska.visible = d < 400; this.kresli = false; this.deska.material.uniforms.sila.value = sila;
    if (!sila || pred < 0.05) return;
    this.zaber.setFromProjectionMatrix(this.m.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse)); if (this.zaber.planes.some((r) => this.rohy.every((c) => r.distanceToPoint(c) < 0))) return;
    // Co se smí v zrcadle ukázat: světla, obloha, postavy, vozidla a věci v ulici.
    if ((this.hledej -= dt) < 0) { this.hledej = 0.5; for (const o of this.scena.children) if (!this.vynech.includes(o) && o !== this.deska && !o.userData.bezOdrazu) o.traverse((q) => {
      const g = q instanceof THREE.Mesh && !(q instanceof THREE.InstancedMesh) && !(q instanceof THREE.SkinnedMesh) ? q.geometry as THREE.BufferGeometry : null; if (g && !g.boundingSphere) g.computeBoundingSphere();
      if (g && q.frustumCulled && this.m0.copy(g.boundingSphere!.center).applyMatrix4(q.matrixWorld).distanceTo(this.bod) - g.boundingSphere!.radius > 42) q.layers.disable(VRSTVA); else q.layers.enable(VRSTVA);      // dál než na konec ulice zrcadlo nevidí
    }); }
    const s = Math.min(1, kamera.aspect), w = Math.round(ostrost * (kamera.aspect > 1 ? 1 : s)), v = Math.round(ostrost / Math.max(1, kamera.aspect)); if (this.cil.width !== w || this.cil.height !== v) this.cil.setSize(w, v);

    // Oko za zrcadlem: zrcadlový obraz kamery podle roviny skla.
    const o = this.oko, zrc = (q: THREE.Vector3) => q.addScaledVector(this.n, -2 * this.n.dot(this.m0.copy(q).sub(this.bod)));
    const poloha = zrc(new THREE.Vector3().copy(p)), kam = zrc(new THREE.Vector3(0, 0, -1).applyQuaternion(kamera.quaternion).add(p)), nahoru = new THREE.Vector3(0, 1, 0).applyQuaternion(kamera.quaternion).reflect(this.n);
    o.up.copy(nahoru); o.position.copy(poloha); o.lookAt(kam); o.updateMatrix(); o.updateMatrixWorld(true); o.matrixWorldInverse.copy(o.matrixWorld).invert(); o.projectionMatrix.copy(kamera.projectionMatrix);
    const tm = this.deska.material.uniforms.promitni.value as THREE.Matrix4; tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(o.projectionMatrix).multiply(o.matrixWorldInverse);
    // Přední ořez posuneme přesně na sklo, aby se nekreslilo nic, co je za ním.
    const r = this.rovina.setFromNormalAndCoplanarPoint(this.n, this.bod).applyMatrix4(o.matrixWorldInverse), c = new THREE.Vector4(r.normal.x, r.normal.y, r.normal.z, r.constant), e = o.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; o.projectionMatrixInverse.copy(o.projectionMatrix).invert();

    const stiny = kreslic.shadowMap.autoUpdate, vyrez = spolecne.uVyrez.value; kreslic.shadowMap.autoUpdate = false; spolecne.uVyrez.value = 0; this.deska.visible = false;
    kreslic.setRenderTarget(this.cil); kreslic.clear(); kreslic.render(this.scena, o); kreslic.setRenderTarget(null);
    kreslic.shadowMap.autoUpdate = stiny; spolecne.uVyrez.value = vyrez; this.deska.visible = this.kresli = true;
  }
}
