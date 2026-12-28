// Voda kolem hráče: kruhy na hladině, cákance při skoku a kapky od rukou při plavání.
import * as THREE from 'three';
import { spolecne } from './svetlo';

const KRUHU = 14, KAPEK = 70, HLOUBKA = 0.95;      // přírodní voda je o tolik výš než dno (viz nastroje/priprav-mapu.mjs)
export class Cakance {
  readonly skupina = new THREE.Group(); private kruhy: THREE.InstancedMesh; private kapky: THREE.InstancedMesh; private vek = new Float32Array(KRUHU).fill(9); private kde = new Float32Array(KRUHU * 4); private p = Array.from({ length: KAPEK }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, dno: 0 }));
  private i = 0; private j = 0; private za = 0; private bylo = false; private o = new THREE.Object3D(); private zije = false;
  constructor() {
    const g = new THREE.RingGeometry(0.82, 1, 26, 1).rotateX(-Math.PI / 2), sila = new THREE.InstancedBufferAttribute(new Float32Array(KRUHU), 1); g.setAttribute('sila', sila);
    const m = new THREE.MeshBasicMaterial({ color: '#eaf6fa', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    m.onBeforeCompile = (s) => { s.uniforms.uNoc = spolecne.uNoc; s.vertexShader = 'attribute float sila; varying float vSila;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSila = sila * (length(position.xz) > 0.9 ? 0.0 : 1.0);'); s.fragmentShader = 'varying float vSila; uniform float uNoc;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = vSila; outgoingLight *= 1.0 - 0.7 * uNoc;\n#include <opaque_fragment>'); };
    this.kruhy = new THREE.InstancedMesh(g, m, KRUHU); this.kapky = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#d9eef6', transparent: true, opacity: 0.8 }), KAPEK);
    for (const s of [this.kruhy, this.kapky]) { s.frustumCulled = false; this.skupina.add(s); } this.kruhy.renderOrder = 3; this.skupina.visible = false;
  }
  private kruh(x: number, y: number, z: number, v = 1) { const i = this.i++ % KRUHU; this.vek[i] = 0; this.kde.set([x, y + 0.02, z, v], i * 4); this.zije = true; }
  // Rozstříkne vodu. sila 1 = skok do bazénu, 0,2 = záběr rukou
  strik(x: number, y: number, z: number, sila: number, dal = 0) {
    for (let n = Math.ceil(sila * 34); n > 0; n--) { const q = this.p[this.j++ % KAPEK], a = Math.random() * 6.283, v = (0.5 + Math.random()) * (0.6 + sila * 1.5); Object.assign(q, { x: x + Math.cos(a) * dal, y, z: z + Math.sin(a) * dal, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (1.2 + Math.random() * 2.6) * (0.5 + sila * 0.8), r: 0.018 + Math.random() * 0.03, dno: y - 0.05 }); }
    this.zije = true;
  }
  obnov(dt: number, h: { poloha: THREE.Vector3; natoceni: number; veVode: boolean; vBazenu: boolean; plave: boolean; rychlost: number }, hladina: number | null, dno: number, venku: boolean) {
    const p = h.poloha, y = hladina ?? dno + HLOUBKA, je = venku && h.veVode && p.y < y;
    if (je !== this.bylo) { this.bylo = je; if (je) { this.strik(p.x, y, p.z, 1, 0.25); for (const v of [1, 1.6]) this.kruh(p.x, y, p.z, v); } }
    if (je && (this.za -= dt * (0.35 + Math.min(1.4, h.rychlost))) < 0) { this.za = 0.36; const s = Math.sin(h.natoceni), c = Math.cos(h.natoceni), vpred = h.plave && h.rychlost > 0.35 ? 0.9 : 0, b = (this.i % 2 ? 0.3 : -0.3) * (vpred ? 1 : 0.4); this.kruh(p.x - s * vpred + c * b, y, p.z - c * vpred - s * b, vpred ? 0.8 : 1); if (h.rychlost > 0.5) this.strik(p.x - s * vpred + c * b, y, p.z - c * vpred - s * b, vpred ? 0.14 : 0.08, 0.1); if (vpred) this.strik(p.x + s * 0.9, y, p.z + c * 0.9, 0.12, 0.12); }
    this.skupina.visible = this.zije; if (!this.zije) return; this.zije = false; const o = this.o, S = this.kruhy.geometry.getAttribute('sila') as THREE.InstancedBufferAttribute; o.rotation.set(0, 0, 0);
    for (let i = 0; i < KRUHU; i++) { const t = this.vek[i] += dt, k = this.kde; o.position.set(k[i * 4], k[i * 4 + 1], k[i * 4 + 2]); o.scale.setScalar(t < 1.8 ? 0.2 + t * 1.05 * k[i * 4 + 3] : 0); o.updateMatrix(); this.kruhy.setMatrixAt(i, o.matrix); S.setX(i, Math.max(0, 0.55 * (1 - t / 1.8))); if (t < 1.8) this.zije = true; }
    this.p.forEach((q, i) => { if (q.r > 0) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.dno) q.r = 0; else this.zije = true; } o.position.set(q.x, q.y, q.z); o.scale.set(q.r, q.r * (1 + Math.min(1.5, Math.abs(q.vy) * 0.3)), q.r); o.updateMatrix(); this.kapky.setMatrixAt(i, o.matrix); });
    this.kruhy.instanceMatrix.needsUpdate = this.kapky.instanceMatrix.needsUpdate = S.needsUpdate = true;
  }
}
