// Tvary zboží do regálů, do košíku a na obrázky v nabídce. Co se prodává, je v data/obchody.json.
import * as THREE from 'three';
import data from '../data/obchody.json';
import type { Tvar } from './pokoj';
import { kusMody } from './postava-tvary';
import { barva, dil, kvadr, slep } from './tvary';

export interface Zbozi { jmeno: string; cena: number; tvar: string; barva: string; barva2?: string; co: string; text: string[]; ucinek?: { rychlost: number }; moda?: string[] }
export const ZBOZI = data.zbozi as Record<string, Zbozi>;
const valec = (r0: number, r1: number, v: number, y: number, hex: string, n = 8) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(0, y + v / 2, 0), hex);
const koule = (r: number, x: number, y: number, z: number, hex: string, s = [1, 1, 1], d = 1) => barva(new THREE.IcosahedronGeometry(r, d).scale(s[0], s[1], s[2]).translate(x, y, z), hex);

// Každý kus stojí na zemi (y = 0) a je velký asi 25 cm, větší než ve skutečnosti, aby byl vidět i na mobilu.
const TVARY: Record<string, (a: string, b: string) => Tvar> = {
  prut: (a, b) => slep(barva(new THREE.CylinderGeometry(0.006, 0.013, 0.44, 5).rotateZ(-0.6).translate(0.04, 0.2, 0), a), barva(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6).rotateZ(-0.6).translate(-0.085, 0.045, 0), '#c9a06a'), barva(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 9).rotateX(Math.PI / 2).translate(-0.05, 0.07, 0.03), b), kvadr(0.005, 0.2, 0.005, 0.163, 0.28, 0, '#e4e0d6'), koule(0.018, 0.163, 0.18, 0, '#c0392b')),
  ponozka: (a, b) => slep(kvadr(0.09, 0.2, 0.08, -0.03, 0.14, 0, a), kvadr(0.18, 0.08, 0.08, 0.02, 0.04, 0, a), kvadr(0.094, 0.05, 0.084, -0.03, 0.225, 0, b), kvadr(0.05, 0.084, 0.084, 0.092, 0.04, 0, b)),
  hrnek: (a, b) => slep(valec(0.075, 0.068, 0.15, 0, a, 10), valec(0.062, 0.062, 0.01, 0.145, b, 10), barva(new THREE.TorusGeometry(0.045, 0.013, 5, 10).translate(-0.09, 0.08, 0), a)),
  rohlik: (a) => slep(koule(0.07, 0, 0.07, 0, a, [1.3, 1, 1]), koule(0.055, 0.09, 0.055, 0.03, a, [1.3, 1, 1], 0), koule(0.055, -0.09, 0.055, 0.03, a, [1.3, 1, 1], 0)),
  bochnik: (a) => slep(koule(0.14, 0, 0.08, 0, a, [1.15, 0.65, 0.9]), kvadr(0.03, 0.015, 0.16, 0.04, 0.17, 0, '#e8c48c'), kvadr(0.03, 0.015, 0.16, -0.05, 0.17, 0, '#e8c48c')),
  kolac: (a, b) => slep(valec(0.12, 0.13, 0.05, 0, a, 9), valec(0.08, 0.08, 0.055, 0.003, b, 8)),
  koule: (a) => slep(koule(0.12, 0, 0.115, 0, a), kvadr(0.02, 0.05, 0.02, 0, 0.24, 0, '#5b4a2f')),
  mrkev: (a, b) => slep(barva(new THREE.ConeGeometry(0.055, 0.26, 6).rotateZ(-1.2).translate(0.02, 0.09, 0), a), barva(new THREE.ConeGeometry(0.05, 0.11, 4).rotateZ(2).translate(-0.15, 0.04, 0), b)),
  krabice: (a, b) => slep(kvadr(0.14, 0.24, 0.14, 0, 0.12, 0, a), kvadr(0.145, 0.09, 0.145, 0, 0.11, 0, b), kvadr(0.14, 0.03, 0.05, 0, 0.255, 0, a)),
  kelimek: (a, b) => slep(valec(0.075, 0.06, 0.12, 0, a), valec(0.08, 0.08, 0.015, 0.12, b)),
  klin: (a) => { const g = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 3, 1, false, 0, 1).translate(0, 0.06, -0.09); return slep(barva(g, a), koule(0.022, 0.05, 0.12, 0, '#c99a2a', [1, 0.4, 1], 0), koule(0.018, 0.03, 0.12, 0.05, '#c99a2a', [1, 0.4, 1], 0)); },
  lahev: (a, b) => slep(valec(0.065, 0.065, 0.2, 0, a), valec(0.025, 0.06, 0.07, 0.2, a), valec(0.03, 0.03, 0.03, 0.27, b, 6), valec(0.068, 0.068, 0.07, 0.07, b)),
  plechovka: (a, b) => slep(valec(0.06, 0.06, 0.17, 0, a), valec(0.062, 0.062, 0.04, 0.06, b), valec(0.05, 0.055, 0.015, 0.17, '#c9ccce')),
  tabulka: (a, b) => slep(kvadr(0.15, 0.22, 0.035, 0, 0.11, 0, a), kvadr(0.152, 0.06, 0.037, 0, 0.13, 0, b)),
  pytlik: (a, b) => slep(barva(new THREE.CylinderGeometry(0.1, 0.11, 0.25, 6).scale(1, 1, 0.55).translate(0, 0.125, 0), a), koule(0.06, 0, 0.13, 0.05, b, [1, 1, 0.4], 0)),
  kornout: (a, b) => slep(barva(new THREE.ConeGeometry(0.065, 0.18, 7).rotateX(Math.PI).translate(0, 0.09, 0), b), koule(0.08, 0, 0.21, 0, a)),
  plochaKrabice: (a, b) => slep(kvadr(0.28, 0.05, 0.28, 0, 0.025, 0, a), barva(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 9).translate(0, 0.055, 0), b)),
  role: (a) => slep(...[[-0.065, 0], [0.065, 0], [0, 0.12]].map(([x, y]) => valec(0.062, 0.062, 0.12, y, a).translate(x, 0, 0)), valec(0.02, 0.02, 0.005, 0.24, '#a98a5c', 6)),
  bryle: (a) => slep(kvadr(0.1, 0.07, 0.02, -0.065, 0.1, 0, a), kvadr(0.1, 0.07, 0.02, 0.065, 0.1, 0, a), kvadr(0.05, 0.02, 0.015, 0, 0.12, 0, a), kvadr(0.02, 0.08, 0.02, 0, 0.04, 0, '#b9bcbc')),
  kvetina: (a, b) => slep(kvadr(0.018, 0.2, 0.018, 0, 0.1, 0, '#5f8a4a'), koule(0.05, 0.045, 0.09, 0, '#6f9a55', [1, 0.3, 0.6], 0), ...Array.from({ length: 8 }, (_, i) => koule(0.034, Math.cos(i * 0.785) * 0.065, 0.235 + Math.sin(i * 0.785) * 0.065, 0, a, [1, 1, 0.5], 0)), koule(0.042, 0, 0.235, 0.015, b, [1, 1, 0.6])),
  kytice: (a, b) => slep(barva(new THREE.ConeGeometry(0.1, 0.2, 8).rotateX(Math.PI).translate(0, 0.1, 0), '#f1ead8'), kvadr(0.09, 0.03, 0.05, 0, 0.08, 0.03, '#c8553d'), ...[[0, 0.24, 0], [0.07, 0.21, 0.03], [-0.07, 0.21, 0.03], [0.03, 0.2, 0.07], [-0.03, 0.2, -0.06], [0.06, 0.24, -0.05]].map(([x, y, z], i) => koule(0.05, x, y, z, i % 2 ? a : b))),
  pohled: (a, b) => slep(kvadr(0.28, 0.19, 0.012, 0, 0.1, 0, '#fffaf0'), kvadr(0.26, 0.1, 0.014, 0, 0.135, 0, a), kvadr(0.26, 0.06, 0.015, 0, 0.055, 0, b), koule(0.022, 0.08, 0.15, 0.008, '#f5c93a', [1, 1, 0.3], 1)),
  kulich: (a, b) => slep(barva(new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, 1.6).translate(0, 0.05, 0), a), valec(0.115, 0.115, 0.05, 0, b), koule(0.04, 0, 0.18, 0, b, [1, 1, 1], 0)),
  slamak: (a, b) => slep(valec(0.18, 0.19, 0.02, 0, a, 11), valec(0.08, 0.1, 0.1, 0.02, a, 9), valec(0.103, 0.103, 0.03, 0.02, b, 9)),
  motylek: (a) => slep(...[-1, 1].map((s) => barva(new THREE.ConeGeometry(0.06, 0.11, 4).rotateZ(s * Math.PI / 2).translate(s * 0.05, 0.1, 0), a)), koule(0.025, 0, 0.1, 0, a, [1, 1, 1], 0), kvadr(0.02, 0.08, 0.02, 0, 0.03, -0.02, '#b9bcbc')),
};
export const tvarZbozi = (id: string) => { const z = ZBOZI[id]; if (z.moda) return kusMody(z.moda[0], z.moda[1], z.barva, z.barva2 ?? z.barva); return TVARY[z.tvar](z.barva, z.barva2 ?? z.barva); };

// Obrázky zboží do nabídky: každý kus se jednou nakreslí a uloží jako malý obrázek.
const obrazky = new Map<string, string>();
export function fotkaTvaru(klic: string, g: () => Tvar, kreslic: THREE.WebGLRenderer, natoceni = 0.5, V = 128) {
  const mame = obrazky.get(klic); if (mame) return mame; const scena = new THREE.Scene(), cil = new THREE.WebGLRenderTarget(V, V, { samples: 4, colorSpace: THREE.SRGBColorSpace }), m = dil(g()), oko = new THREE.PerspectiveCamera(30, 1, 0.05, 12);
  scena.fog = new THREE.Fog('#fff', 900, 1500); m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere!, slunce = new THREE.DirectionalLight('#fff1dc', 2); slunce.position.set(-1, 2, 2.5); scena.add(new THREE.HemisphereLight('#fff', '#cdb79c', 2.2), slunce, m); m.rotation.y = natoceni;
  oko.position.set(0, s.center.y + s.radius * 1.4, s.radius * 3.9); oko.lookAt(0, s.center.y, 0); const drive = kreslic.getRenderTarget(), pruhled = kreslic.getClearAlpha(); kreslic.setClearAlpha(0); kreslic.setRenderTarget(cil); kreslic.clear(); kreslic.render(scena, oko);
  const b = new Uint8Array(V * V * 4); kreslic.readRenderTargetPixels(cil, 0, 0, V, V, b); kreslic.setRenderTarget(drive); kreslic.setClearAlpha(pruhled); cil.dispose(); m.geometry.dispose();
  const p = document.createElement('canvas'); p.width = p.height = V; const c = p.getContext('2d')!, d = c.createImageData(V, V); for (let y = 0; y < V; y++) d.data.set(b.subarray((V - 1 - y) * V * 4, (V - y) * V * 4), y * V * 4); c.putImageData(d, 0, 0); const url = p.toDataURL(); obrazky.set(klic, url); return url;
}
// Jeden kus zboží ve větším obrázku
export const obrazekZbozi = (id: string, kreslic: THREE.WebGLRenderer, V: number) => fotkaTvaru(`${id}-${V}`, () => tvarZbozi(id), kreslic, 0.35, V);
