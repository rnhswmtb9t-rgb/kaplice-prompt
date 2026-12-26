// Věci u autobusového nádraží a kulturního domu: autobusy bez značek, vitríny, velké květináče, lavice. Kde stojí, je v data/mista-veci.json.
import * as THREE from 'three';
import veci from '../data/mista-veci.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { TVARY as NAMESTI, valec } from './namesti';
import { barva, dil, kvadr, modelKola, slep, vJednom } from './tvary';

// Vymyšlený autobus, dlouhý 12 m. Předek míří k −z.
function autobus(pruh: string) {
  const T = '#24303a', L = '#eef0ee', k: THREE.BufferGeometry[] = [
    kvadr(2.5, 1.0, 11.9, 0, 0.88, 0, L), kvadr(2.52, 0.24, 11.92, 0, 1.24, 0, pruh), kvadr(2.44, 1.15, 11.8, 0, 1.92, 0, T), kvadr(2.5, 0.42, 11.9, 0, 2.7, 0, L), kvadr(1.7, 0.22, 4.4, 0, 3.0, 1.2, '#dfe2e0'),
    kvadr(2.3, 1.3, 0.06, 0, 1.92, -5.95, T), kvadr(1.7, 0.24, 0.05, 0, 2.7, -5.97, '#1b1e20'), kvadr(0.9, 0.09, 0.03, 0, 2.7, -6.0, '#f2b23a', true), kvadr(0.55, 0.13, 0.04, 0, 0.55, -5.98, '#f4f4ee'),
    kvadr(2.0, 0.9, 0.06, 0, 2.05, 5.94, T), kvadr(0.55, 0.13, 0.04, 0, 0.7, 5.98, '#f4f4ee'), kvadr(2.3, 0.3, 11.6, 0, 0.34, 0, '#3a3f45'),
  ];
  for (const s of [-1, 1]) {
    k.push(kvadr(0.42, 0.2, 0.06, s * 0.9, 0.78, -5.96, '#fff3cf', true), kvadr(0.24, 0.5, 0.06, s * 1.05, 1.0, 5.96, '#b52a25'), kvadr(0.12, 0.5, 0.2, s * 1.42, 2.25, -5.9, '#2a2f34'));
    for (const z of [-4.3, -1.5, 1.3, 4.1]) k.push(kvadr(0.02, 1.15, 0.1, s * 1.225, 1.92, z, '#10171d'));
    for (const z of [-3.6, 3.1]) k.push(barva(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10).rotateZ(Math.PI / 2).translate(s * 1.12, 0.5, z), '#25272b'), barva(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 8).rotateZ(Math.PI / 2).translate(s * 1.13, 0.5, z), '#c9ccca'));
  }
  for (const z of [-5.1, 0.4]) k.push(kvadr(0.03, 2.0, 1.1, 1.25, 1.42, z, '#33424d'));      // dveře jsou vpravo
  return slep(...k);
}
const kytky = (r: number, y: number, n: number, v: number) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n); return barva(new THREE.IcosahedronGeometry(v * (0.8 + (i % 3) * 0.2), 0).translate(d * Math.cos(a), y + (1 - d / r) * v, d * Math.sin(a)), ['#5d8c46', '#4d7a3c', '#6f9a4e', '#c94f74'][i % 4]); });

const TVARY: Record<string, () => THREE.BufferGeometry> = {
  autobus: () => autobus('#dfe3e4'), autobusZeleny: () => autobus('#5fae3c'), stojan: NAMESTI.stojan,
  kosBeton: () => slep(valec(0.3, 0.32, 0.8, 0, 9, '#8f8b84'), valec(0.24, 0.24, 0.02, 0.8, 9, '#33363a')),
  kosDrevo: () => slep(kvadr(0.44, 0.9, 0.44, 0, 0.47, 0, '#7a543c'), kvadr(0.48, 0.06, 0.48, 0, 0.94, 0, '#2b2e32')),
  vitrina: () => slep(...[-0.62, 0.62].map((x) => kvadr(0.08, 2.3, 0.08, x, 1.15, 0, '#c9ced1')), kvadr(1.24, 1.35, 0.12, 0, 1.52, 0, '#c9ced1'), ...[-1, 1].map((s) => kvadr(1.1, 1.2, 0.02, 0, 1.52, s * 0.065, '#41607a')), ...[-1, 1].flatMap((s) => [-0.28, 0.24].map((x) => kvadr(0.4, 0.62, 0.02, x, 1.6, s * 0.075, '#e9ebe6'))), kvadr(1.5, 0.08, 0.4, 0, 2.32, 0, '#5fae3c')),
  velkyKvetinac: () => slep(valec(0.55, 0.92, 1.25, 0, 12, '#cf4a2c'), valec(0.98, 0.98, 0.2, 1.2, 12, '#d9573a'), ...kytky(0.85, 1.45, 14, 0.32)),
  kostka: () => slep(kvadr(0.5, 0.46, 0.5, 0, 0.23, 0, '#cfcac1')),
  betonLavice: () => slep(kvadr(2.4, 0.46, 0.55, 0, 0.23, 0, '#cfcac1')),
  zluteKolo: () => slep(vJednom(modelKola('#e8bf1e').skupina), ...[[0.72, -0.62], [0.95, 0.5]].flatMap(([y, z]) => [kvadr(0.34, 0.2, 0.3, 0, y, z, '#b5653a'), ...kytky(0.18, y + 0.14, 5, 0.1).map((g) => g.translate(0, 0, z))])),
};
// Pevné překážky: šířka, výška, délka
const PREKAZKY: Record<string, [number, number, number]> = { autobus: [2.5, 3, 12], autobusZeleny: [2.5, 3, 12], velkyKvetinac: [1.6, 1.5, 1.6], kosBeton: [0.6, 0.8, 0.6], vitrina: [1.4, 2.3, 0.2], betonLavice: [2.4, 0.46, 0.55], kostka: [0.5, 0.46, 0.5] };
const DOHLED = 240;

export class Mista {
  readonly skupina = new THREE.Group(); private kusy: { m: THREE.Mesh; x: number; z: number }[] = [];
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const mat = new THREE.Matrix4(); let c = 0;
    for (const misto of [veci.nadrazi, veci.kulturak]) {
      const g: THREE.BufferGeometry[] = [];
      for (const [co, seznam] of Object.entries(misto.kusy)) {
        const tvar = TVARY[co](), P = PREKAZKY[co];
        for (const [x, sever, u] of seznam) {
          const y = mapa.vyska(x, -sever) + 0.03; g.push(tvar.clone().applyMatrix4(mat.makeRotationY(u).setPosition(x, y, -sever)));
          if (P) fyzika.zaparkuj(`misto-${c++}`, { x, y, z: -sever, uhel: u, sirka: P[0], vyska: P[1], delka: P[2] }, P[2] > 5);
        }
      }
      const m = dil(slep(...g)); m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere!.center;
      this.skupina.add(m); this.kusy.push({ m, x: s.x, z: s.z });
    }
  }
  // Zdálky nejsou vidět, tak je telefon nemusí kreslit.
  obnov(oko: THREE.Vector3) { for (const k of this.kusy) k.m.visible = Math.hypot(oko.x - k.x, oko.z - k.z) < DOHLED; }
}
