// Keře, živé ploty, tuje a kytky v květináčích z lístků na kartách (stejný obrázek jako mají stromy). Pevné části (květináč, kmen) zůstávají zvlášť.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { latkaListi } from './stromy';
import { barva, kvadr, slep, tyc } from './tvary';

type V = [number, number, number];
const POLE = { ker: [0.884, 0.502, 0.9995, 0.744], muskat: [0.7505, 0.502, 0.871, 0.744], lipa: [0.004, 0.004, 0.246, 0.496], jehlici: [0.503, 0.06, 0.745, 0.44], trava: [0.752, 0.002, 0.998, 0.249], kopretiny: [0.751, 0.252, 0.874, 0.499], kvetiny: [0.876, 0.252, 0.999, 0.499] } as const;
type Pole = keyof typeof POLE;

// Skládá karty s lístky do jednoho tvaru. Barva bodu říká: 1. list nebo pevné jádro, 2. jak je světlý, 3. jak se třepotá.
class Kere {
  private P: number[] = []; private N: number[] = []; private U: number[] = []; private C: number[] = []; private I: number[] = []; private s = 7;
  nah(a = 0, b = 1) { this.s = (this.s * 16807) % 2147483647; return a + (b - a) * this.s / 2147483647; }
  // stred, směr doprava a nahoru (délky = půlka šířky a výšky), kam míří světlo, jas dole a nahoře
  karta(c: V, r: V, u: V, n: V, pole: Pole, j0: number, j1: number, vitr: number, naBok = false) {
    const o = this.P.length / 3, [u0, v0, u1, v1] = POLE[pole], zrc = this.nah() > 0.5; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this.P.push(c[0] + r[0] * x + u[0] * y, c[1] + r[1] * x + u[1] * y, c[2] + r[2] * x + u[2] * y); this.N.push(...n); const s = zrc ? -x : x; if (naBok) this.U.push(y < 0 ? u0 : u1, s < 0 ? v0 : v1); else this.U.push(s < 0 ? u0 : u1, y < 0 ? v1 : v0); this.C.push(255, (y < 0 ? j0 : j1) * 255, vitr * (y < 0 ? 90 : 255), 255); }
    this.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // Tmavé jádro, aby skrz keř nebylo vidět na druhou stranu
  jadro(g: THREE.BufferGeometry, jas = 0.55) { const t = g.index ? g.toNonIndexed() : g, p = t.getAttribute('position'), o = this.P.length / 3; t.computeVertexNormals(); const n = t.getAttribute('normal'); for (let i = 0; i < p.count; i++) { this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.U.push(p.getX(i) + p.getZ(i), p.getY(i)); this.C.push(0, jas * 255, 0, 255); this.I.push(o + i); } return this; }
  // Lístky po povrchu bubliny
  bublina(c: V, r: V, n: number, vel: number, pole: Pole = 'ker', dno = -0.55, jas = 1) {
    for (let i = 0; i < n; i++) {
      const y = dno + (1 - dno) * (i + 0.5) / n, k = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + this.nah(-0.3, 0.3), d: V = [Math.cos(a) * k, y, Math.sin(a) * k]; this.list([c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], d, vel * this.nah(0.8, 1.2), pole, (0.55 + 0.45 * (y - dno) / (1 - dno)) * jas);
    } return this;
  }
  // Jedna karta přiložená k povrchu, který míří směrem d, trochu natočená
  list(p: V, d: V, vel: number, pole: Pole, jas: number) {
    const D = new THREE.Vector3(...d).add(new THREE.Vector3(this.nah(-0.45, 0.45), this.nah(-0.1, 0.5), this.nah(-0.45, 0.45))).normalize(), R = new THREE.Vector3(0, 1, 0).cross(D); if (R.lengthSq() < 0.01) R.set(1, 0, 0); R.normalize(); const U = D.clone().cross(R), t = this.nah(-0.6, 0.6) + (pole === 'ker' || pole === 'lipa' ? this.nah(0, 6.28) : 0), a = R.clone().multiplyScalar(Math.cos(t)).addScaledVector(U, Math.sin(t)).multiplyScalar(vel / 2), b = U.multiplyScalar(Math.cos(t)).addScaledVector(R, -Math.sin(t)).multiplyScalar(vel / 2), n = new THREE.Vector3(d[0], d[1] + 0.55, d[2]).normalize();
    this.karta(p, a.toArray() as V, b.toArray() as V, n.toArray() as V, pole, jas * 0.86, jas, 0.6);
  }
  // Stříhaný živý plot: lístky přiložené ke stěnám kvádru
  plot(s: number, v: number, h: number, vel: number, krok: number, dole = 0) {
    this.jadro(new THREE.BoxGeometry(s - 0.16, v - 0.1, h - 0.16).translate(0, dole + v / 2, 0), 0.5); const st = (a: number, b: number, f: (x: number, y: number) => [V, V]) => { const na = Math.max(1, Math.round(a / krok)), nb = Math.max(1, Math.round(b / krok)); for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const x = ((i + 0.5) / na - 0.5) * a + this.nah(-0.07, 0.07), y = ((j + 0.5) / nb - 0.5) * b + this.nah(-0.07, 0.07), [p, d] = f(x, y); this.list(p, d, vel * this.nah(0.85, 1.15), 'ker', 0.55 + 0.45 * Math.min(1, (p[1] - dole) / v)); } };
    for (const q of [-1, 1]) { st(s, v, (x, y) => [[x, dole + v / 2 + y, q * (h / 2 - 0.05)], [0, 0, q]]); st(h, v, (z, y) => [[q * (s / 2 - 0.05), dole + v / 2 + y, z], [q, 0, 0]]); } st(s, h, (x, z) => [[x, dole + v - 0.03, z], [0, 1, 0]]); return this;
  }
  // Tuje: hustý kužel z větviček, které míří vzhůru
  tuje(r: number, v: number, pater: number, dole = 0.1) {
    this.jadro(new THREE.ConeGeometry(r * 0.72, v * 0.93, 8).translate(0, dole + v * 0.47, 0), 0.45); for (let p = 0; p < pater; p++) { const t = p / pater, R = r * (1 - t * 0.93) * (t < 0.12 ? 0.86 + t : 1), n = Math.max(4, Math.round(11 * (1 - t * 0.6))), L = v * 0.2 * (1 - t * 0.35); for (let i = 0; i < n; i++) { const a = (i + (p % 2) / 2) / n * 6.2832 + this.nah(-0.12, 0.12), c = Math.cos(a), s = Math.sin(a), sk = 0.24, w = Math.max(0.24, R * 0.62), y = dole + t * v + L * 0.42; this.karta([c * R * 0.86, y, s * R * 0.86], [-s * w * 0.6, 0, c * w * 0.6], [c * L * 0.5 * sk * (t > 0.8 ? -0.6 : 0.4), L * 0.56, s * L * 0.5 * sk * (t > 0.8 ? -0.6 : 0.4)], [c * 0.86, 0.5, s * 0.86], 'jehlici', 0.5 + 0.3 * t, 0.85 + 0.15 * t, 0.35, true); } } return this;
  }
  // Trsy kytek nebo trávy: zkřížené karty stojící na zemi
  trs(x: number, y: number, z: number, w: number, v: number, pole: Pole, jas = 1, a0 = this.nah(0, 3)) { for (const a of [a0, a0 + 1.5708]) this.karta([x, y + v / 2, z], [Math.cos(a) * w / 2, 0, Math.sin(a) * w / 2], [0, v / 2, 0], [0, 1, 0], pole, jas * 0.6, jas, 1); return this; }
  zahonek(r: number, y: number, n: number, w: number, v: number, pole: Pole) { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt(i / n); this.trs(Math.cos(a) * d, y - d * 0.12, Math.sin(a) * d, w * this.nah(0.85, 1.15), v * this.nah(0.85, 1.15), pole, 1); } return this; }
  tvar() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Uint8BufferAttribute(this.C.map((c) => Math.max(0, Math.min(255, Math.round(c)))), 4, true)); g.setIndex(this.I); return g; }
}
const K = () => new Kere(), valec = (r0: number, r1: number, v: number, y: number, n: number, hex: string) => barva(new THREE.CylinderGeometry(r1, r0, v, n).translate(0, y + v / 2, 0), hex), koule = (r: number, s: V, c: V) => new THREE.IcosahedronGeometry(r, 1).scale(...s).translate(...c);
const HLINA = '#4a3a2c';

export interface Rostlina { listy: () => THREE.BufferGeometry; pevne?: () => THREE.BufferGeometry; jadro?: string; odstin?: V }
// Jména odpovídají věcem v mista.ts. Co tu je, to se v novém vzhledu kreslí lístky, ve starém původním tvarem.
export const ROSTLINY: Record<string, Rostlina> = {
  zivyPlot: { listy: () => K().plot(2.4, 2.05, 0.98, 0.66, 0.42).tvar(), jadro: '#2c3d22' },
  vysokyZivak: { listy: () => K().plot(3.5, 4.1, 1.5, 0.95, 0.6).tvar(), jadro: '#26371f', odstin: [0.86, 0.92, 0.86] },
  strihanyKer: { listy: () => K().plot(2.6, 1.15, 0.98, 0.6, 0.42).tvar(), jadro: '#3a3d22', odstin: [1.15, 1, 0.75] },
  zivyBuk: { listy: () => K().plot(2.75, 2.15, 1.1, 0.68, 0.44).tvar(), pevne: () => kvadr(2.7, 0.4, 0.2, 0, 0.1, 0.65, '#a39c8c'), jadro: '#55291f', odstin: [1.98, 0.62, 0.95] },
  kere: { listy: () => { const k = K(); for (const [x, r, z] of [[-0.7, 0.75, 0.1], [0.5, 0.9, -0.2], [0.1, 0.65, 0.7], [1.2, 0.6, 0.4]]) k.jadro(koule(r * 0.8, [1, 1.05, 1], [x, r * 0.85, z]), 0.5).bublina([x, r * 0.9, z], [r * 0.95, r * 1.05, r * 0.95], Math.round(15 + r * 18), 0.72, 'ker', -0.75); return k.tvar(); }, jadro: '#33451f' },
  kulatyKer: { listy: () => K().jadro(koule(1.3, [1.25, 0.72, 0.85], [0, 0.8, 0]), 0.5).bublina([0, 0.85, 0], [1.85, 1.08, 1.27], 58, 0.8, 'ker', -0.7).tvar(), jadro: '#3a3d24', odstin: [1.2, 0.95, 0.7] },
  tuje: { listy: () => K().tuje(0.82, 4.5, 11).tvar(), jadro: '#24351f', odstin: [0.95, 1.05, 0.7] },
  tujeVelka: { listy: () => K().tuje(1.6, 6.9, 13).tvar(), jadro: '#22321d', odstin: [0.92, 1, 0.72] },
  zlatyKvetinac: { listy: () => { const g = K().tuje(0.32, 1.5, 7).tvar(); g.translate(0, 0.66, 0); return g; }, pevne: () => slep(kvadr(0.5, 0.75, 0.5, 0, 0.37, 0, '#d9b45a'), kvadr(0.42, 0.03, 0.42, 0, 0.75, 0, HLINA)), jadro: '#24351f' },
  borovice: { listy: () => { const k = K(); for (const [x, y, z, r] of [[0.4, 9, 0.2, 2.5], [-0.9, 10.8, -0.5, 2.3], [0.7, 12.4, 0.5, 2.1], [-0.2, 14.2, 0, 1.7], [-1.2, 7, 0.6, 1.4]]) k.jadro(koule(r * 0.6, [1.1, 0.45, 1.1], [x, y, z]), 0.4).bublina([x, y, z], [r * 0.95, r * 0.5, r * 0.95], Math.round(14 + r * 9), r * 0.95, 'jehlici', -0.7); return k.tvar(); }, pevne: () => slep(valec(0.36, 0.2, 14, -0.2, 7, '#8a553a'), tyc([0, 6.4, 0], [-1.1, 7.1, 0.55], 0.09, '#8a553a')), jadro: '#22331f', odstin: [0.9, 0.95, 0.85] },
  topol: { listy: () => K().jadro(koule(1, [0.8, 4.9, 0.8], [0, 7.9, 0]), 0.45).bublina([0, 8, 0], [1.05, 5.5, 1.05], 120, 1.05, 'lipa', -0.96).tvar(), pevne: () => valec(0.27, 0.16, 4, -0.2, 7, '#6d5f50'), jadro: '#3b4f22', odstin: [1.05, 1, 0.8] },
  stromek: { listy: () => K().jadro(koule(0.5, [1, 1.3, 1], [0, 3.4, 0]), 0.5).bublina([0, 3.4, 0], [0.72, 0.98, 0.72], 34, 0.75, 'lipa', -0.95).tvar(), pevne: () => slep(...[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => kvadr(0.07, 1.5, 0.07, x, 0.75, z, '#c49a5e'))), tyc([0, 0, 0], [0, 3.1, 0], 0.05, '#6b4f38')), jadro: '#4a6428' },
  ostruvek: { listy: () => { const k = K().jadro(koule(1.7, [1.15, 0.62, 1.15], [0, 2.95, 0]), 0.5).bublina([0, 2.95, 0], [2.2, 1.25, 2.2], 95, 1.1, 'lipa', -0.9); for (let i = 0; i < 7; i++) k.jadro(koule(0.55, [1, 0.8, 1], [-2.4 + i * 0.8, 0.42, (i % 2) * 0.7 - 0.3]), 0.5).bublina([-2.4 + i * 0.8, 0.45, (i % 2) * 0.7 - 0.3], [0.7, 0.6, 0.7], 18, 0.62); return k.tvar(); }, pevne: () => tyc([0, 0, 0], [0, 2.4, 0], 0.14, '#5b4636'), jadro: '#3c5424' },
  ruze: { listy: () => K().jadro(koule(0.55, [1.1, 0.42, 1.1], [0, 0.18, 0]), 0.45).bublina([0, 0.18, 0], [0.78, 0.4, 0.78], 26, 0.5, 'ker', -0.3).zahonek(0.66, 0.06, 8, 0.72, 0.74, 'muskat').tvar(), jadro: '#31491f', odstin: [1.05, 0.95, 1.15] },
  velkyKvetinac: { listy: () => K().zahonek(0.72, 1.3, 11, 0.82, 0.8, 'muskat').tvar(), pevne: () => slep(valec(0.55, 0.92, 1.25, 0, 20, '#cf4a2c'), valec(0.98, 0.98, 0.14, 1.2, 20, '#d9573a'), valec(0.86, 0.86, 0.03, 1.33, 16, HLINA)) },
  misaKvetin: { listy: () => K().zahonek(0.4, 0.44, 7, 0.6, 0.58, 'muskat').tvar(), pevne: () => slep(valec(0.55, 0.28, 0.5, 0, 9, '#33363a')), odstin: [1, 0.95, 1.15] },
  truhlik: { listy: () => K().zahonek(0.17, 0.22, 4, 0.44, 0.42, 'muskat').tvar(), pevne: () => slep(valec(0.2, 0.3, 0.26, 0, 14, '#8f5638'), valec(0.27, 0.27, 0.02, 0.25, 12, HLINA)) },
  truhlikKvetin: { listy: () => K().trs(-0.3, 0.05, 0, 0.42, 0.4, 'muskat').trs(0, 0.05, 0, 0.42, 0.42, 'muskat').trs(0.3, 0.05, 0, 0.42, 0.4, 'muskat').tvar(), pevne: () => kvadr(0.9, 0.18, 0.2, 0, 0, 0, '#5a3a2a') },
  kvetinac: { listy: () => K().zahonek(0.38, 0.42, 7, 0.55, 0.5, 'muskat').tvar(), pevne: () => slep(valec(0.3, 0.56, 0.5, 0, 20, '#2c2f33'), valec(0.5, 0.5, 0.02, 0.49, 16, HLINA)) },
  strihTruhlik: { listy: () => { const k = K(); for (let i = 0; i < 5; i++) k.trs(-0.48 + i * 0.24, 0.55, 0, 0.55, 0.62, 'trava'); return k.tvar(); }, pevne: () => slep(kvadr(1.3, 0.7, 0.4, 0, 0.25, 0, '#f4f2ea'), kvadr(1.18, 0.04, 0.3, 0, 0.6, 0, '#5a4636')) },
  laznovyKvetinac: { listy: () => K().trs(0, 0.55, 0, 1.15, 1.15, 'trava').trs(0.1, 0.55, 0.08, 0.9, 1.3, 'trava', 1, 0.8).tvar(), pevne: () => slep(kvadr(0.7, 0.6, 0.7, 0, 0.3, 0, '#5a4636'), kvadr(0.6, 0.03, 0.6, 0, 0.6, 0, HLINA)) },
  zahonTravy: { listy: () => { const k = K(); for (const [x, z, v] of [[-1, 0.3, 1.5], [0.2, -0.3, 1.25], [1.1, 0.25, 1.6]]) k.trs(x, -0.03, z, 1.3, v, 'trava', 1.1).trs(x + 0.06, -0.03, z, 1.05, v * 1.1, 'trava', 1, 0.75); return k.tvar(); }, pevne: () => slep(...[[-0.4, -0.4, 0.2], [0.7, -0.5, 0.17], [-1.4, -0.3, 0.16], [0.5, 0.6, 0.18], [1.6, -0.2, 0.15]].map(([x, z, r]) => barva(new THREE.IcosahedronGeometry(r, 0).scale(1.3, 0.7, 1).translate(x, r * 0.4, z), '#8f8b82'))), odstin: [1.9, 1.05, 0.75] },
  travaSucha: { listy: () => K().trs(0, -0.03, 0, 0.95, 0.7, 'trava', 1.05).trs(0.12, -0.03, 0.1, 0.7, 0.55, 'trava', 0.95, 0.9).tvar(), odstin: [1.75, 1.02, 0.7] },
};

// Jeden kus na svém místě. Do každého bodu se zapíše odstín listů (nebo barva jádra) a náhodné číslo kusu, aby nebyly všechny stejné.
const hotove = new Map<string, THREE.BufferGeometry>();
export function kusZelene(co: string, m: THREE.Matrix4, los: number) {
  const R = ROSTLINY[co]; let g = hotove.get(co); if (!g) hotove.set(co, g = R.listy());
  const k = g.clone().applyMatrix4(m), n = k.getAttribute('position').count, c = k.getAttribute('color'), o = new Uint8Array(n * 4), J = parseInt((R.jadro ?? '#2f421f').slice(1), 16), t = (R.odstin ?? [1, 1, 1]).map((x) => Math.min(255, Math.round(x * 127.5)));
  for (let i = 0; i < n; i++) o.set(c.getX(i) > 0.5 ? [...t, los * 255] : [J >> 16, (J >> 8) & 255, J & 255, los * 255], i * 4);
  k.setAttribute('odstin', new THREE.BufferAttribute(o, 4, true)); return k;
}
let latky: ReturnType<typeof latkaListi> | null = null;
export function zelen(kusy: THREE.BufferGeometry[], stin = true) {
  latky ??= latkaListi(0, '#4a3a2c', true); const s = new THREE.Mesh(mergeGeometries(kusy), latky.m); s.castShadow = stin; s.receiveShadow = true; s.customDepthMaterial = latky.d; s.geometry.computeBoundingSphere(); return s;
}
