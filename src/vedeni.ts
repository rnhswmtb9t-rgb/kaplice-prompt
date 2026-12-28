// Elektrické vedení kolem obchvatu a rozvodny: stožáry vysokého napětí, betonové sloupy a prověšené dráty. Trasy jsou v data/vedeni.json.
// Stožárů je hodně, proto se každý druh kreslí najednou jedním příkazem a dráty jsou obyčejné čáry.
import * as THREE from 'three';
import data from '../data/vedeni.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva, pevny, kvadr, slep } from './tvary';

type Bod = [number, number, string];
type Zaves = [number, number];      // kde na stožáru visí drát: [do strany, výška]
const OCEL = '#8b9498', BI = '#f1efe8', CER = '#c4372f';

// Tyčka ze tří plošek: stožáry se vidí jen zdálky, kulatá by byla zbytečně drahá
function prut(a: number[], b: number[], r: number, hex: string) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 3, 1, true);
  return barva(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
}
// Čtyři šikmé nohy s výztuhami a ramena do stran. „pruhy“ = červenobílý nátěr kvůli letadlům.
function stozar(v: number, w: number, ramena: [number, number][], pruhy: boolean): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [], n = Math.round(v / 3.2), hex = (i: number) => (pruhy ? (Math.floor(i / 2) % 2 ? BI : CER) : OCEL);
  const roh = (k: number, i: number): [number, number, number] => { const p = i / n, r = w * (1 - p * 0.8); return [k === 0 || k === 3 ? -r : r, v * p, k < 2 ? -r : r]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { g.push(prut(roh(k, i), roh(k, i + 1), 0.09, hex(i))); g.push(prut(roh(k, i), roh((k + 1) % 4, i + 1), 0.05, hex(i))); }
  for (const [y, d] of ramena) for (const s of [-1, 1]) g.push(prut([0, y, 0.25], [s * d, y, 0], 0.07, hex(n - 1)), prut([0, y, -0.25], [s * d, y, 0], 0.07, hex(n - 1)), prut([0, y + 1.3, 0], [s * d, y, 0], 0.05, hex(n - 1)), barva(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 5).translate(s * d, y - 0.65, 0), '#5a3a30'));
  return slep(...g);
}
const sloup = () => slep(barva(new THREE.CylinderGeometry(0.13, 0.24, 11, 7).translate(0, 5.4, 0), '#c3bfb4'), kvadr(2.6, 0.14, 0.14, 0, 10.5, 0, OCEL), ...[-1.2, 0, 1.2].map((x) => barva(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 5).translate(x, x ? 10.77 : 11.05, 0), '#5a3a30')));

const VVN: Zaves[] = [[-4.2, 17.2], [4.2, 17.2], [-5.4, 21.2], [5.4, 21.2], [-3.8, 25.2], [3.8, 25.2], [0, 30]];
const VN_STOZAR: Zaves[] = [[-1.7, 11.2], [1.7, 11.2], [0, 13.6]], VN_SLOUP: Zaves[] = [[-1.2, 11], [1.2, 11], [0, 11.3]];
const KONEC: Zaves[] = [[-3.2, 8.1], [3.2, 8.1], [-3.2, 8.1], [3.2, 8.1], [0, 8.1], [0, 8.1], [0, 11.9]];
const DOHLED = 900;

export class Vedeni {
  readonly skupina = new THREE.Group(); private kusy: { o: THREE.Object3D; x: number; z: number; r: number }[] = []; private rady: { sit: THREE.InstancedMesh; vse: THREE.Matrix4[] }[] = []; private minule = new THREE.Vector3(1e9);
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const kde: Record<string, THREE.Matrix4[]> = { vvn: [], stozar: [], sloup: [] }, hotovo = new Set<string>(), m = new THREE.Matrix4(); let c = 0;
    const koule: THREE.BufferGeometry[] = [];
    for (const [druh, trasy] of [['vvn', data.vvn], ['vn', data.vn]] as [string, Bod[][]][]) for (const b of trasy) {
      const cary: number[] = [], body = b.map(([x, sever, typ], i) => {
        const p = b[Math.max(0, i - 1)], q = b[Math.min(b.length - 1, i + 1)];
        const u = Math.atan2(-(q[0] - p[0]), q[1] - p[1]);      // rameno stojí napříč trase
        const y = mapa.vyska(x, -sever), klic = `${Math.round(x)},${Math.round(sever)}`, co = typ === 'k' ? '' : druh === 'vvn' ? 'vvn' : typ === 's' ? 'stozar' : 'sloup';
        if (co && !hotovo.has(klic)) {
          hotovo.add(klic); kde[co].push(m.makeRotationY(u).setPosition(x, y, -sever).clone());
          const s = co === 'vvn' ? 3.6 : co === 'stozar' ? 1.7 : 0.5; fyzika.zaparkuj(`vedeni-${c++}`, { x, y, z: -sever, uhel: u, sirka: s, vyska: 9, delka: s }, false);
        }
        const Z = typ === 'k' ? KONEC : druh === 'vvn' ? VVN : typ === 's' ? VN_STOZAR : VN_SLOUP;
        return Z.map(([d, v]) => new THREE.Vector3(x + Math.cos(u) * d, y + v, -sever - Math.sin(u) * d));
      });
      for (let i = 1; i < body.length; i++) body[i - 1].forEach((a, j) => {
        const e = body[i][j] ?? body[i][0], L = a.distanceTo(e), pruves = Math.min(L * 0.022, 6), n = Math.max(3, Math.round(L / 14));
        const bod = (t: number) => a.clone().lerp(e, t).setY(a.y + (e.y - a.y) * t - pruves * 4 * t * (1 - t));
        for (let k = 0; k < n; k++) cary.push(...bod(k / n).toArray(), ...bod((k + 1) / n).toArray());
        // Barevné koule na horním laně u velkého kruhového objezdu, aby dráty viděli piloti
        if (druh === 'vvn' && j === 6 && Math.abs(a.x + 936) < 460 && i < body.length - 2) for (let t = 0.16; t < 0.95; t += 0.17) { const p = bod(t); koule.push(barva(new THREE.IcosahedronGeometry(0.42, 1).translate(p.x, p.y, p.z), Math.round(t * 100) % 34 === 16 ? CER : BI)); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cary, 3)); g.computeBoundingSphere();
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a4145', transparent: true, opacity: druh === 'vvn' ? 0.75 : 0.55 })), s = g.boundingSphere!;
      this.pridej(l, s.center.x, s.center.z, s.radius);
    }
    const tvary: Record<string, THREE.BufferGeometry> = { vvn: stozar(29.5, 1.9, [[18.5, 4.2], [22.5, 5.4], [26.5, 3.8]], true), stozar: stozar(12.6, 0.85, [[12.5, 1.7]], false), sloup: sloup() };
    for (const [co, seznam] of Object.entries(kde)) {
      const vzor = pevny(tvary[co]), sit = new THREE.InstancedMesh(vzor.geometry, vzor.material, seznam.length); seznam.forEach((q, i) => sit.setMatrixAt(i, q)); sit.computeBoundingSphere(); const s = sit.boundingSphere!; this.pridej(sit, s.center.x, s.center.z, s.radius); sit.castShadow = false; this.rady.push({ sit, vse: seznam });
    }
    if (koule.length) { const k = pevny(slep(...koule)); k.geometry.computeBoundingSphere(); const s = k.geometry.boundingSphere!; this.pridej(k, s.center.x, s.center.z, s.radius); }
  }
  private pridej(o: THREE.Object3D, x: number, z: number, r: number) { this.skupina.add(o); this.kusy.push({ o, x, z, r }); }
  obnov(oko: THREE.Vector3) { for (const k of this.kusy) k.o.visible = Math.hypot(oko.x - k.x, oko.z - k.z) - k.r < DOHLED;
    // Stožáry za kopcem mlhy nejsou vidět, tak se do kreslení dají jen ty blízké.
    if (oko.distanceToSquared(this.minule) < 900) return; this.minule.copy(oko);
    for (const { sit, vse } of this.rady) { let n = 0; for (const m of vse) if (Math.hypot(m.elements[12] - oko.x, m.elements[14] - oko.z) < 640) sit.setMatrixAt(n++, m); sit.count = n; sit.instanceMatrix.needsUpdate = true; }
  }
}
