// Vymyšlený stánek s pizzou na náměstí: vozík s pecí, pruhovaná stříška a cedule. Ve skutečnosti tam nestojí.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva, dil, kvadr, slep, tyc } from './tvary';

const MISTO = { x: 2.9, z: 8.6, u: Math.PI };      // předek míří k jihu, k ulici
// Písmena z krátkých tyčí, ať kvůli jednomu nápisu nemusí být obrázek.
const PISMENA: Record<string, number[][]> = { P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2]], I: [[1, 0, 1, 4]], Z: [[0, 4, 2, 4], [2, 4, 0, 0], [0, 0, 2, 0]], A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.5, 1.6, 1.5, 1.6]] };
const napis = (t: string, v: number, y: number, z: number, hex: string) => { const m = v / 4, krok = m * 2.9; return [...t].flatMap((p, i) => PISMENA[p].map(([a, b, c, d]) => { const x = (i - (t.length - 1) / 2) * krok; return tyc([-(x + (a - 1) * m), y + b * m, z], [-(x + (c - 1) * m), y + d * m, z], 0.035, hex); })); };

export function stanekPizza(mapa: Mapa, fyzika: Fyzika) {
  const { x, z, u } = MISTO, y = mapa.vyska(x, z), k: THREE.BufferGeometry[] = [
    kvadr(2.1, 0.75, 1.1, 0, 0.72, 0, '#c8402f'), kvadr(2.2, 0.08, 1.2, 0, 1.13, 0, '#efe3c8'), kvadr(2.12, 0.14, 1.12, 0, 0.42, 0, '#8f2a20'),
    barva(new THREE.SphereGeometry(0.46, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.5, 1.17, 0.05), '#d9cdb8'), kvadr(0.36, 0.22, 0.1, 0.5, 1.28, -0.4, '#2a1b16'), kvadr(0.26, 0.1, 0.06, 0.5, 1.24, -0.44, '#ff9a3c', true), tyc([0.5, 1.5, 0.1], [0.5, 2.05, 0.1], 0.07, '#6f6a64'),
    ...[0, 1, 2].map((i) => kvadr(0.44, 0.055, 0.44, -0.55, 1.2 + i * 0.065, 0, i % 2 ? '#e2d3b2' : '#f3e8cf')),
    ...[[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]].map(([a, b]) => tyc([a, 1.1, b], [a, 2.3, b], 0.035, '#f1ead8')),
    kvadr(1.7, 0.6, 0.06, 0, 2.78, -0.3, '#fbf5e4'), ...napis('PIZZA', 0.4, 2.58, -0.35, '#c8402f'),
  ];
  for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(0.4, 0.05, 1.7); g.rotateX(-0.16); k.push(barva(g.translate(-1 + i * 0.4, 2.36, 0), i % 2 ? '#fbf5e4' : '#c8402f'), kvadr(0.4, 0.2, 0.03, -1 + i * 0.4, 2.13, -0.84, i % 2 ? '#fbf5e4' : '#c8402f')); }
  for (const s of [-1, 1]) k.push(barva(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 10).rotateZ(Math.PI / 2).translate(s * 1.12, 0.36, 0.1), '#2b2a2e'), barva(new THREE.CylinderGeometry(0.12, 0.12, 0.13, 6).rotateZ(Math.PI / 2).translate(s * 1.12, 0.36, 0.1), '#d9b36a'));
  const m = new THREE.Matrix4().makeRotationY(u).setPosition(x, y, z), f = new THREE.BoxGeometry(2.3, 2.4, 1.2).translate(0, 1.2, 0).applyMatrix4(m);
  fyzika.pridejTvar(f.getAttribute('position').array as Float32Array, Uint32Array.from(f.getIndex()!.array));
  return dil(slep(...k).applyMatrix4(m));
}
