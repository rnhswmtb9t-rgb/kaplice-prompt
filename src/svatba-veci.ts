// Věci na svatbu: okno se spícím ženichem, květinová brána, ozdoby na auto, závoj, kytka a okvětní lístky.
import * as THREE from 'three';
import { barva, dil, kvadr, slep, tyc } from './tvary';

type G = THREE.BufferGeometry;
const kvet = (r: number, x: number, y: number, z: number, hex: string): G => barva(new THREE.IcosahedronGeometry(r, 0).rotateY(x * 7 + y * 3).translate(x, y, z), hex);
const KVETY = ['#fbf8f0', '#f2b8c6', '#e0708c', '#fbf8f0', '#6f9d5a'];

// Otevřené okno s truhlíkem. Předek míří na −z.
export function okno() {
  const k: G[] = [kvadr(1.34, 1.36, 0.08, 0, 0, -0.02, '#f4efe2'), kvadr(1.12, 1.16, 0.06, 0, 0, -0.05, '#27303b'), kvadr(1.3, 0.26, 0.3, 0, -0.74, -0.2, '#8a5a38')];
  for (const s of [-1, 1]) k.push(kvadr(0.05, 1.16, 0.55, s * 0.62, 0, -0.32, '#f4efe2'), kvadr(0.03, 0.96, 0.4, s * 0.62, 0, -0.32, '#9cc4d8'));
  for (let i = 0; i < 7; i++) k.push(kvet(0.1, -0.54 + i * 0.18, -0.56 + (i % 2) * 0.05, -0.24, i % 3 ? '#5d8a4c' : '#d8482c'));
  return dil(slep(...k));
}

// Brána z květin, pod kterou se říká ano. Prochází se jí podél osy z.
export function brana() {
  const k: G[] = [], R = 1.25, V = 1.75;
  for (const s of [-1, 1]) k.push(tyc([s * R, -0.4, 0], [s * R, V, 0], 0.045, '#f1ead8'));
  for (let i = 0; i <= 26; i++) { const t = i / 26, y0 = 0.35, L = (V - y0) * 2 + Math.PI * R, d = t * L, a = d < V - y0 ? null : d > V - y0 + Math.PI * R ? null : (d - V + y0) / R; const [x, y] = a !== null ? [-R * Math.cos(a), V + R * Math.sin(a)] : d < V ? [-R, y0 + d] : [R, V - (d - (V - y0) - Math.PI * R)]; k.push(kvet(0.17 + (i * 5 % 4) * 0.022, x, y, (i % 3 - 1) * 0.07, KVETY[i % 5])); }
  return dil(slep(...k));
}

// Bílá mašle na kapotě, kytka na střeše a plechovky, které se táhnou za autem.
export class Ozdoby {
  readonly skupina = new THREE.Group(); readonly kytka: THREE.Mesh; private plechovky: THREE.Mesh[] = []; private t = 0;
  constructor() {
    const b = '#fbf8f0'; this.skupina.add(dil(slep(
      ...[-1, 1].flatMap((s) => [barva(new THREE.BoxGeometry(0.07, 0.02, 1.25).rotateY(s * 0.52).translate(s * 0.31, 0.975, -1.35), b), barva(new THREE.ConeGeometry(0.15, 0.32, 5).rotateZ(s * Math.PI / 2).translate(s * 0.17, 1.02, -1.82), b)]), kvet(0.09, 0, 1.03, -1.82, '#f2b8c6'))));
    this.kytka = kytice(1.9); this.kytka.position.set(0, 1.56, 0.1); this.kytka.visible = false; this.skupina.add(this.kytka);
    for (let i = 0; i < 4; i++) { const z = 0.4 + (i % 2) * 0.28, m = dil(slep(tyc([0, 0, 0], [0, 0, z], 0.008, '#d9d3c2'), barva(new THREE.CylinderGeometry(0.07, 0.07, 0.17, 7).rotateX(Math.PI / 2).translate(0, 0, z + 0.08), ['#b9bcbc', '#c8402f', '#b9bcbc', '#3f7fb5'][i]))); m.position.set(-0.42 + i * 0.28, 0.36, 1.98); this.plechovky.push(m); this.skupina.add(m); }
  }
  obnov(dt: number, v: number) { const r = Math.min(1, Math.abs(v) / 9); this.t += dt * (3 + Math.abs(v)); this.plechovky.forEach((m, i) => { m.rotation.x = 0.55 - 0.1 * r - Math.abs(Math.sin(this.t * 1.4 + i * 1.9)) * 0.3 * r; m.rotation.y = Math.sin(this.t * 0.9 + i * 2.3) * 0.35 * r; }); }
  odeber() { this.skupina.removeFromParent(); this.skupina.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); }
}

export function kytice(k = 1) {
  const g: G[] = [barva(new THREE.ConeGeometry(0.07, 0.2, 7).rotateX(Math.PI).translate(0, -0.06, 0), '#5d8a4c')];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.075 : 0; g.push(kvet(0.05, Math.cos(a) * r, 0.05 + (i ? 0 : 0.045), Math.sin(a) * r, KVETY[i % 4])); }
  return dil(slep(...g).scale(k, k, k));
}
export const zavoj = () => dil(slep(barva(new THREE.CylinderGeometry(0.2, 0.33, 0.72, 9, 1, true, Math.PI * 0.62 - Math.PI / 2, Math.PI * 0.76).translate(0, 0.72, 0.04), '#ffffff'), barva(new THREE.TorusGeometry(0.17, 0.025, 4, 10).rotateX(Math.PI / 2).translate(0, 1.04, 0), '#fbf8f0'), kvet(0.05, 0, 1.07, -0.16, '#f2b8c6'), kvet(0.045, 0.09, 1.06, -0.13, '#fbf8f0'), kvet(0.045, -0.09, 1.06, -0.13, '#fbf8f0')));

// Okvětní lístky se snášejí k zemi.
export class Listky {
  readonly sit: THREE.InstancedMesh; private p: { x: number; y: number; z: number; v: number; o: number }[] = []; private t = -1;
  constructor(private n = 130) {
    this.sit = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n); this.sit.visible = this.sit.frustumCulled = false;
    for (let i = 0; i < n; i++) this.sit.setColorAt(i, new THREE.Color(['#ffffff', '#f2b8c6', '#e0708c', '#ffd9a0'][i % 4]));
  }
  hod(x: number, y: number, z: number) { this.t = 0; this.sit.visible = true; this.p = Array.from({ length: this.n }, () => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 2.8; return { x: x + Math.cos(a) * r, y: y + 2.6 + Math.random() * 3.6, z: z + Math.sin(a) * r, v: 0.8 + Math.random() * 0.7, o: Math.random() * 7 }; }); this.zem = y; }
  private zem = 0; private pom = new THREE.Object3D();
  obnov(dt: number) {
    if (this.t < 0) return; this.t += dt; const o = this.pom;
    this.p.forEach((q, i) => { const y = Math.max(this.zem + 0.06, q.y - q.v * this.t), leti = y > this.zem + 0.07; o.position.set(q.x + (leti ? Math.sin(this.t * 2 + q.o) * 0.25 : 0), y, q.z); if (leti) o.rotation.set(this.t * 3 + q.o, q.o, this.t * 2); else o.rotation.set(-Math.PI / 2, 0, q.o); o.updateMatrix(); this.sit.setMatrixAt(i, o.matrix); }); this.sit.instanceMatrix.needsUpdate = true;
  }
  odeber() { this.sit.removeFromParent(); this.sit.geometry.dispose(); (this.sit.material as THREE.Material).dispose(); this.sit.dispose(); }
}
