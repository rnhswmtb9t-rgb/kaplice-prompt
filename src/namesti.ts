// Drobnosti na náměstí: sloupky, květináče, knihobudka, stojany na kola a zaparkovaná auta. Kde stojí, je v data/namesti-veci.json.
import * as THREE from 'three';
import veci from '../data/namesti-veci.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { parkoviste } from './auta';
import { barva, pevny, kvadr, slep, tyc, vJednom } from './tvary';
import { modelKola } from './stroje';
import { ROSTLINY, kusZelene, zelen } from './zelen';

export const valec = (r0: number, r1: number, v: number, y: number, n: number, hex: string) => barva(new THREE.CylinderGeometry(r1, r0, v, n).translate(0, y + v / 2, 0), hex);
export const TVARY: Record<string, () => THREE.BufferGeometry> = {
  sloupek: () => slep(valec(0.06, 0.055, 0.95, -0.05, 6, '#363c42'), valec(0.075, 0.05, 0.1, 0.88, 6, '#2a2f34')),
  kvetinac: () => slep(valec(0.3, 0.56, 0.5, 0, 10, '#2c2f33'), ...[0, 1, 2, 3, 4, 5].map((i) => barva(new THREE.IcosahedronGeometry(0.17, 0).translate(0.3 * Math.cos(i * 1.05), 0.55, 0.3 * Math.sin(i * 1.05)), ['#e8c12f', '#5d8c46', '#d9622f'][i % 3]))),
  budka: () => slep(kvadr(1, 2.2, 1, 0, 1.15, 0, '#eceae2'), kvadr(1.14, 0.16, 1.14, 0, 2.3, 0, '#d8d5cb'), kvadr(0.9, 0.14, 0.9, 0, 2.43, 0, '#e6e3da'),
    ...[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].flatMap((r) => [-0.26, 0, 0.26].map((x, j) => barva(new THREE.PlaneGeometry(0.21, 0.36).translate(x, 0.5 + r * 0.42, 0.506).rotateY(i * Math.PI / 2), i ? '#46606c' : ['#8a3f35', '#46606c', '#c0a045', '#4f7a5a'][(r * 3 + j) % 4]))))),
  stojan: () => slep(...[-1, -0.5, 0, 0.5, 1].flatMap((x) => [tyc([x, 0, -0.3], [x, 0.7, -0.15], 0.02, '#9aa1a6'), tyc([x, 0.7, -0.15], [x, 0.7, 0.15], 0.02, '#9aa1a6'), tyc([x, 0.7, 0.15], [x, 0, 0.3], 0.02, '#9aa1a6')]), tyc([-1.1, 0.05, 0.3], [1.1, 0.05, 0.3], 0.025, '#9aa1a6')),
  kolo: () => slep(vJednom(modelKola('#2f7d5a', [], true).skupina), kvadr(0.03, 0.34, 0.62, 0.05, 0.62, -0.05, '#f0dfc0')),
};

export function postavNamesti(mapa: Mapa, fyzika: Fyzika) {
  const kusy: THREE.BufferGeometry[] = [], listy: THREE.BufferGeometry[] = [], m = new THREE.Matrix4();
  const dej = (g: THREE.BufferGeometry, x: number, sever: number, uhel: number) => { const y = mapa.vyska(x, -sever) + 0.03; kusy.push(g.clone().applyMatrix4(m.makeRotationY(uhel).setPosition(x, y, -sever))); return y; };
  let c = 0; const prekazka = (x: number, sever: number, y: number, uhel: number, sirka: number, vyska: number, delka: number) => fyzika.zaparkuj(`namesti-${c++}`, { x, y, z: -sever, uhel, sirka, vyska, delka });
  for (const [co, seznam] of Object.entries(veci.kusy)) { const g = ROSTLINY[co]?.pevne?.() ?? TVARY[co](); for (const [x, s, u] of seznam) { const y = dej(g, x, s, u); if (ROSTLINY[co]) listy.push(kusZelene(co, m.makeRotationY(u).setPosition(x, y, -s), Math.abs(x * 0.731) % 1)); if (co === 'budka') prekazka(x, s, y, u, 1, 2.4, 1); if (co === 'kvetinac') prekazka(x, s, y, u, 0.9, 0.6, 0.9); } }
  for (const [[ax, ay], [bx, by], krok] of veci.sloupky as [number[], number[], number][]) { const g = TVARY.sloupek(), d = Math.hypot(bx - ax, by - ay); for (let t = 0; t <= d; t += krok) dej(g, ax + (bx - ax) * t / d, ay + (by - ay) * t / d, 0); }
  for (const { x, s, u, lak } of veci.auta) { const y = mapa.vyska(x, -s) + 0.03; parkoviste.pridej(mapa, x, y, -s, u, lak); prekazka(x, s, y, u, 1.7, 1.45, 4); }
  const vse = pevny(slep(...kusy)); vse.add(zelen(listy)); return vse;
}
