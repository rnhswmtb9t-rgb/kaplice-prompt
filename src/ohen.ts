// Co je u požáru vidět: hořící věc, plameny, kouř, pára, proudy vody a hadice. Všechno se kreslí najednou, aby to telefon nezdrželo.
import * as THREE from 'three';
import type { Mapa } from './mapa';
import { ocaruj } from './svetlo';
import { barva, dil, kvadr, slep, tyc } from './tvary';

export interface Proud { od: THREE.Vector3; kam: THREE.Vector3 }
const PLAMENU = 11, KOURE = 46, KAPEK = 26, PROUDU = 4;

// Hořící věci. vyska = odkud plameny šlehají, r = jak je oheň široký.
export const VECI: Record<string, { vyska: number; r: number; tvar: () => THREE.BufferGeometry }> = {
  vetve: { vyska: 0.5, r: 1.1, tvar: () => slep(...Array.from({ length: 18 }, (_, i) => { const a = i * 2.4, b = a + 2.2 + (i % 3) * 0.5, r = 1.35 - (i % 5) * 0.12; return tyc([Math.cos(a) * r, 0.05, Math.sin(a) * r], [Math.cos(b) * r * 0.35, 0.75 + (i % 4) * 0.22, Math.sin(b) * r * 0.35], 0.05 + (i % 3) * 0.018, ['#6b4a30', '#59402b', '#7a5a3a'][i % 3]); })) },
  kontejner: { vyska: 1.15, r: 0.65, tvar: () => slep(kvadr(1.7, 1.05, 1.1, 0, 0.72, 0, '#4b5560'), kvadr(1.8, 0.1, 1.2, 0, 1.25, 0, '#3c454f'), ...[-0.6, -0.2, 0.2, 0.6].map((x) => kvadr(0.08, 0.95, 1.16, x, 0.7, 0, '#414b55')), ...[[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]].map(([x, z]) => kvadr(0.12, 0.2, 0.2, x, 0.1, z, '#1d1f21')), ...[[-0.5, 0.2, 0.3], [0.1, -0.2, 0.9], [0.5, 0.15, 0.5]].map(([x, z, u]) => barva(new THREE.BoxGeometry(0.5, 0.35, 0.4).rotateY(u).translate(x, 1.42, z), '#c79f6b'))) },
  gauc: { vyska: 0.7, r: 0.9, tvar: () => slep(kvadr(2.2, 0.42, 0.9, 0, 0.3, 0, '#8b5d6b'), kvadr(2.2, 0.75, 0.24, 0, 0.75, 0.42, '#7b4f5d'), ...[-1.05, 1.05].map((x) => kvadr(0.24, 0.65, 0.95, x, 0.42, 0, '#7b4f5d')), ...[-0.48, 0.48].map((x) => barva(new THREE.BoxGeometry(0.88, 0.16, 0.72).rotateZ(x * 0.12).translate(x, 0.56, -0.06), '#a87482'))) },
  gril: { vyska: 0.95, r: 0.38, tvar: () => slep(barva(new THREE.SphereGeometry(0.45, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 0.95, 0), '#2c2f33'), barva(new THREE.CylinderGeometry(0.47, 0.47, 0.05, 10).translate(0, 0.97, 0), '#6d7377'), ...[0, 2.1, 4.2].map((a) => tyc([Math.cos(a) * 0.22, 0.65, Math.sin(a) * 0.22], [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], 0.025, '#8c9296')), kvadr(0.7, 0.04, 0.45, 0.95, 0.75, 0, '#a9774a'), ...[0.68, 1.22].map((x) => kvadr(0.05, 0.75, 0.4, x, 0.37, 0, '#8a5f3a')), kvadr(0.24, 0.05, 0.18, 0.95, 0.8, 0, '#e8e0d2')) },
  seno: { vyska: 1.2, r: 0.85, tvar: () => slep(barva(new THREE.CylinderGeometry(0.85, 0.85, 1.5, 12).rotateZ(Math.PI / 2).translate(0, 0.83, 0), '#d5b55e'), ...[-0.4, 0, 0.4].map((x) => barva(new THREE.CylinderGeometry(0.87, 0.87, 0.05, 12).rotateZ(Math.PI / 2).translate(x, 0.83, 0), '#b3924a')), ...[-0.76, 0.76].map((x) => barva(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 10).rotateZ(Math.PI / 2).translate(x, 0.83, 0), '#c3a350'))) },
};

export class Ohen {
  readonly skupina = new THREE.Group(); zar = 0; readonly stred = new THREE.Vector3(); private co = VECI.vetve; private vec: THREE.Mesh | null = null; private cas = 0;
  private plameny: THREE.InstancedMesh; private kour: THREE.InstancedMesh; private voda: THREE.InstancedMesh; private spal: THREE.Mesh; private hadice: THREE.Mesh[]; private latka = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private obl = Array.from({ length: KOURE }, () => ({ x: 0, y: 0, z: 0, t: 9, trva: 1, r: 1, para: false, a: 0 })); private dalsi = 0; private novy = 0; private o = new THREE.Object3D();

  constructor(private mapa: Mapa) {
    ocaruj(this.latka, 'dil');
    const inst = (g: THREE.BufferGeometry, n: number, m: THREE.MeshBasicMaterialParameters) => { const s = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(m), n); s.frustumCulled = false; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); s.count = 0; this.skupina.add(s); return s; };
    this.plameny = inst(new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0), PLAMENU, { transparent: true, opacity: 0.92, fog: false }); const c = new THREE.Color(); for (let i = 0; i < PLAMENU; i++) this.plameny.setColorAt(i, c.set(['#ff7a1a', '#ffb52e', '#ff5414', '#ffd95a'][i % 4]));
    this.kour = inst(new THREE.IcosahedronGeometry(1, 1), KOURE, { transparent: true, opacity: 0.5, depthWrite: false }); for (let i = 0; i < KOURE; i++) this.kour.setColorAt(i, c.set('#555')); this.kour.renderOrder = 4;
    this.voda = inst(new THREE.IcosahedronGeometry(1, 0), KAPEK * PROUDU, { color: '#c4e8ff', transparent: true, opacity: 0.85 });
    this.spal = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b1714', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); this.spal.renderOrder = 2; this.skupina.add(this.spal);
    this.hadice = [0, 1].map(() => { const m = dil(new THREE.BufferGeometry()); m.visible = false; m.frustumCulled = false; this.skupina.add(m); return m; }); this.skupina.visible = false;
  }
  zapal(x: number, z: number, co: string) {
    this.uklid(); this.co = VECI[co]; const y = this.mapa.vyska(x, z); this.stred.set(x, y + this.co.vyska, z); this.vec = new THREE.Mesh(this.co.tvar(), this.latka); this.vec.castShadow = this.vec.receiveShadow = true; this.vec.position.set(x, y, z); this.vec.rotation.y = (x * 7 + z * 3) % 6; this.latka.color.set('#fff'); this.skupina.add(this.vec);
    this.spal.position.set(x, y + 0.07, z); this.spal.scale.setScalar(this.co.r + 1.1); this.skupina.visible = true; this.zar = 0.15;
  }
  uklid() { this.vec?.geometry.dispose(); this.vec?.removeFromParent(); this.vec = null; this.skupina.visible = false; this.zar = 0; for (const o of this.obl) o.t = 9; this.polozHadice(0, []); this.polozHadice(1, []); }
  // Obláček kouře (tmavý) nebo páry (bílý)
  private puf(para: boolean) {
    const o = this.obl[this.dalsi = (this.dalsi + 1) % KOURE], a = Math.random() * 6.28, r = Math.random() * this.co.r * 0.7; o.x = this.stred.x + Math.cos(a) * r; o.z = this.stred.z + Math.sin(a) * r; o.y = this.stred.y + (para ? 0.2 : 0.9); o.t = 0; o.trva = para ? 1.5 : 7.5; o.r = para ? 0.55 : 0.9 + Math.random() * 0.5; o.para = para; o.a = a;
    this.kour.setColorAt(this.dalsi, new THREE.Color(para ? '#f2f6f8' : ['#4c4a4a', '#5d5a59', '#6d6a68'][this.dalsi % 3])); this.kour.instanceColor!.needsUpdate = true;
  }
  // proudy = kudy zrovna teče voda, hasi = kolik jich do ohně opravdu trefuje
  obnov(dt: number, proudy: Proud[], hasi: number) {
    if (!this.skupina.visible) return; const { o, stred, zar } = this, V = this.co; this.cas += dt; const t = this.cas;
    this.latka.color.lerp(new THREE.Color('#2a2624'), Math.min(1, dt * 0.05 * (zar > 0 ? 1 : 0))); (this.spal.material as THREE.MeshBasicMaterial).opacity = Math.min(0.55, (this.spal.material as THREE.MeshBasicMaterial).opacity + dt * 0.02 * (zar > 0 ? 1 : 0));
    this.plameny.count = zar > 0.02 ? PLAMENU : 0;
    for (let i = 0; i < this.plameny.count; i++) { const a = i * 2.4, r = V.r * Math.sqrt(i / PLAMENU), b = 0.65 + 0.35 * Math.sin(t * (7 + i % 4) + i * 1.7), v = (2.3 - 1.4 * r / (V.r + 0.4)) * (0.35 + 0.65 * zar) * b * (0.8 + V.r * 0.6); o.position.set(stred.x + Math.cos(a) * r, stred.y - 0.25, stred.z + Math.sin(a) * r); o.rotation.set(Math.sin(t * 5 + i) * 0.12, i + t, Math.cos(t * 4 + i * 2) * 0.12); o.scale.set(0.55 + zar * 0.55, v, 0.55 + zar * 0.55); o.updateMatrix(); this.plameny.setMatrixAt(i, o.matrix); }
    this.plameny.instanceMatrix.needsUpdate = true;
    // Kouř stoupá vysoko, aby byl požár vidět přes půl města.
    this.novy -= dt; if (this.novy < 0 && (zar > 0.02 || hasi > 0)) { const para = hasi > 0 && Math.random() < 0.65; this.puf(para); this.novy = para ? 0.07 : 0.16 + 0.25 * (1 - zar); }
    let n = 0; o.rotation.set(0, 0, 0);
    this.obl.forEach((q, i) => { q.t += dt; const k = q.t / q.trva; if (k < 1) { q.y += dt * (q.para ? 1.6 : 5.2); q.x += dt * (0.9 + Math.sin(q.a + q.t) * 0.5); q.z += dt * Math.cos(q.a + q.t) * 0.4; o.position.set(q.x, q.y, q.z); o.scale.setScalar(q.r * (0.5 + k * (q.para ? 1.2 : 3)) * Math.min(1, (1 - k) * 4)); n = i + 1; } else o.scale.setScalar(0); o.updateMatrix(); this.kour.setMatrixAt(i, o.matrix); });
    this.kour.count = n; this.kour.instanceMatrix.needsUpdate = true;
    let m = 0; for (const { od, kam } of proudy.slice(0, PROUDU)) { const d = od.distanceTo(kam); for (let i = 0; i < KAPEK; i++) { const s = (t * 1.5 + i / KAPEK) % 1, x = Math.sin(i * 12.9) * 0.22 * s, z = Math.cos(i * 7.3) * 0.22 * s; o.position.lerpVectors(od, kam, s); o.position.x += x; o.position.z += z; o.position.y += d * 0.62 * s * (1 - s); o.scale.setScalar(0.06 + s * 0.12); o.updateMatrix(); this.voda.setMatrixAt(m++, o.matrix); } }
    this.voda.count = m; this.voda.instanceMatrix.needsUpdate = true;
  }
  // Hadice leží na zemi v mírném oblouku od auta a na konci se zvedá do rukou. Skupina 0 = hasiči, 1 = hráč.
  polozHadice(ktera: number, h: { od: THREE.Vector3; kam: THREE.Vector3; bok: number }[]) {
    const s = this.hadice[ktera]; s.visible = h.length > 0; if (!h.length) return; s.geometry.dispose();
    s.geometry = slep(...h.map(({ od, kam, bok }) => {
      const dx = kam.x - od.x, dz = kam.z - od.z, d = Math.hypot(dx, dz) || 1, body = [od.clone()];
      for (const k of [0.1, 0.3, 0.5, 0.7, 0.88]) { const b = Math.sin(k * Math.PI) * bok + Math.sin(k * 9) * 0.25, x = od.x + dx * k - dz / d * b, z = od.z + dz * k + dx / d * b; body.push(new THREE.Vector3(x, this.mapa.vyska(x, z) + 0.1, z)); } body.push(kam.clone());
      return barva(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(body, false, 'catmullrom', 0.4), 22, 0.065, 5), ktera ? '#d8442e' : '#d9c79a');
    }));
  }
}
