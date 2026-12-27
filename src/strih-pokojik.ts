// Vybavení holičství: křeslo, kulaté zrcadlo a kout, ve kterém se vybírá účes.
import * as THREE from 'three';
import data from '../data/strih.json';
import { Pokoj } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';

export const DREVO = '#d8b382', BILA = '#fbf9f2', ZELENA = '#a9c08a', TMAVA = '#3b4640', LATKA = '#7f9a6b';
export const kotouc = (r: number, v: number, x: number, y: number, z: number, hex: string, n = 18) => barva(new THREE.CylinderGeometry(r, r, v, n).translate(x, y + v / 2, z), hex);
// Kulaté zrcadlo se světlým prstencem, dívá se k +z
export const zrcadlo = (r = 0.55) => slep(barva(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.05, 28).rotateX(Math.PI / 2), '#fff6d8'), barva(new THREE.CylinderGeometry(r, r, 0.07, 28).rotateX(Math.PI / 2), '#cfe4e6'), ...[-0.12, 0.1].map((x, i) => barva(new THREE.PlaneGeometry(i ? 0.05 : 0.12, r * 1.15).rotateZ(-0.6).translate(x, 0, 0.04), '#eef8f8')));
// Křeslo: opěradlo je na straně +z, sedící se dívá k −z
export const kreslo = () => slep(kotouc(0.34, 0.05, 0, 0, 0, '#c9ccca'), kotouc(0.07, 0.4, 0, 0.03, 0, '#aeb4b2', 10), kvadr(0.62, 0.14, 0.6, 0, 0.46, 0, LATKA), kvadr(0.58, 0.72, 0.13, 0, 0.88, 0.3, LATKA), kvadr(0.3, 0.17, 0.1, 0, 1.33, 0.32, LATKA), ...[-1, 1].flatMap((s) => [kvadr(0.09, 0.07, 0.46, s * 0.37, 0.72, 0, DREVO), kvadr(0.05, 0.24, 0.05, s * 0.37, 0.58, -0.12, '#c9ccca')]), kvadr(0.46, 0.05, 0.22, 0, 0.17, -0.46, '#c9ccca'), tyc([0, 0.3, -0.2], [0, 0.18, -0.42], 0.03, '#aeb4b2'));
export const lahvicky = (n: number, delka: number) => Array.from({ length: n }, (_, i) => kotouc(0.045, 0.12 + ((i * 5) % 3) * 0.05, -delka / 2 + (i + 0.5) * delka / n, 0, 0, [ZELENA, BILA, DREVO, '#5f8f55', '#e9c7b8'][(i * 3) % 5], 8));

// Pozadí při výběru účesu: zrcadlo, polička a holič, který čeká s nůžkami
export function holicstvi() {
  const p = new Pokoj({ x: 0, z: 0 }, 6, 4.6, 30, { podlaha: '#e6d3b0', spara: '#cdb488', stena: BILA, pas: '#cfdcbc', pozadi: '#e9efdf' }, { dlazdice: 0.4, bezDveri: true, svetla: ['#ffffff', 1.5, '#ffffff', '#d5dcc8', 2.3] });
  p.dej(zrcadlo(0.62).translate(0, 1.75, 0), 0.55, -2.24); p.dej(zrcadlo(0.62).translate(0, 1.75, 0), -1.35, -2.24); p.dej(slep(kvadr(3.6, 0.07, 0.34, 0, 0.9, 0, DREVO), ...lahvicky(11, 3.2).map((g) => g.translate(0, 0.94, 0))), -0.3, -2.1); p.dej(slep(kvadr(1.2, 0.05, 0.25, 0, 2.05, 0, DREVO), ...lahvicky(5, 1).map((g) => g.translate(0, 2.08, 0))), 1.95, -2.15);
  p.clovek(data.holic, -0.78, -0.75, Math.PI); p.hotovo(); return p;
}
