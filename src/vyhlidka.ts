// Stará Vyhlídka a hlavní silnice (fotky 9530 až 9553): svodidla, značky, sloupy billboardů a kreslené vývěsky. Lev, mince, kráva i prase jsou vlastní vymyšlené obrázky.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const kruh = (r: number, x: number, y: number, z: number, hex: string, sx = 1, sy = 1, hran = 14) => barva(new THREE.CylinderGeometry(r, r, 0.05, hran).rotateX(Math.PI / 2).scale(sx, sy, 1).translate(x, y, z), hex);
const TYC = '#9aa0a3', TM = '#2b2624';
// Značky se dívají směrem +z, líc je tedy vepředu
const kulata = (y: number, lic: string) => [kruh(0.42, 0, y, 0.05, '#c22f2c'), kruh(0.32, 0, y, 0.07, lic)];

export const VYHLIDKA: Record<string, () => THREE.BufferGeometry> = {
  svodidlo: () => slep(...[-0.95, 0.95].map((x) => kvadr(0.12, 0.95, 0.12, x, 0.28, -0.1, '#8d9396')), kvadr(4.02, 0.12, 0.08, 0, 0.72, 0, '#b9bec0'), kvadr(4.02, 0.1, 0.04, 0, 0.61, -0.03, '#8f9598'), kvadr(4.02, 0.12, 0.08, 0, 0.5, 0, '#aeb4b6')),
  // Sedmdesátka a zákaz předjíždění na žlutém podkladu
  znacka70: () => slep(tyc([0, 0, 0], [0, 3, 0], 0.045, TYC), kvadr(1.0, 1.95, 0.04, 0, 2.55, 0.02, '#f2cf1d'), ...kulata(3.02, '#f6f5f0'), ...kulata(2.08, '#f6f5f0'), kvadr(0.13, 0.05, 0.02, -0.1, 3.16, 0.1, TM), kvadr(0.05, 0.27, 0.02, -0.06, 3.02, 0.1, TM), ...[2.9, 3.14].map((y) => kvadr(0.15, 0.045, 0.02, 0.11, y, 0.1, TM)), ...[0.05, 0.17].map((x) => kvadr(0.045, 0.27, 0.02, x, 3.02, 0.1, TM)),
    kvadr(0.2, 0.14, 0.02, -0.13, 2.08, 0.1, '#c22f2c'), kvadr(0.2, 0.14, 0.02, 0.13, 2.08, 0.1, TM)),
  // Pozor, chodci
  pozorChodci: () => slep(tyc([0, 0, 0], [0, 2.9, 0], 0.045, TYC), barva(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 3).rotateX(Math.PI / 2).translate(0, 2.7, 0.04), '#c22f2c'), barva(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 3).rotateX(Math.PI / 2).translate(0, 2.7, 0.05), '#f6f5f0'), kvadr(0.07, 0.24, 0.02, 0, 2.74, 0.09, TM), kvadr(0.07, 0.07, 0.02, 0, 2.52, 0.09, TM),
    kvadr(0.6, 0.62, 0.04, 0, 1.95, 0.04, '#f6f5f0'), kruh(0.06, 0, 2.15, 0.06, TM), kvadr(0.11, 0.22, 0.02, 0, 1.98, 0.07, TM), kvadr(0.05, 0.2, 0.02, -0.06, 1.79, 0.07, TM), kvadr(0.05, 0.2, 0.02, 0.06, 1.79, 0.07, TM)),
  // Zákaz odbočení vpravo, pod ním tabulka s náklaďákem
  zakazVpravo: () => slep(tyc([0, 0, 0], [0, 3.1, 0], 0.045, TYC), kruh(0.5, 0, 2.7, 0.05, '#c22f2c'), kruh(0.39, 0, 2.7, 0.07, '#f6f5f0'), kvadr(0.08, 0.32, 0.02, -0.1, 2.62, 0.1, TM), kvadr(0.24, 0.08, 0.02, 0.0, 2.78, 0.1, TM), barva(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 3).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(0.16, 2.78, 0.1), TM), kvadr(0.72, 0.07, 0.02, 0, 2.7, 0.12, '#c22f2c').rotateZ(0),
    kvadr(0.8, 0.5, 0.04, 0, 1.9, 0.04, '#f6f5f0'), kvadr(0.34, 0.18, 0.02, -0.08, 1.94, 0.07, TM), kvadr(0.13, 0.13, 0.02, 0.19, 1.915, 0.07, TM), ...[-0.15, 0.18].map((x) => kruh(0.05, x, 1.82, 0.06, TM))),
  hlavniSilnice: () => slep(tyc([0, 0, 0], [0, 2.7, 0], 0.045, TYC), kvadr(0.6, 0.6, 0.04, 0, 0, 0.04, '#f6f5f0').rotateZ(Math.PI / 4).translate(0, 2.4, 0), kvadr(0.42, 0.42, 0.05, 0, 0, 0.05, '#f2c21d').rotateZ(Math.PI / 4).translate(0, 2.4, 0)),
  smerObjizdka: () => slep(...[-0.7, 0.7].map((x) => tyc([x, 0, 0], [x, 3.4, 0], 0.06, TYC)), kvadr(2.2, 1.3, 0.06, 0, 2.7, 0.05, '#2f62ad'), kvadr(1.7, 0.14, 0.02, 0, 3.0, 0.1, '#f6f5f0'), kvadr(1.2, 0.14, 0.02, -0.25, 2.7, 0.1, '#f6f5f0'), kvadr(1.45, 0.14, 0.02, -0.12, 2.4, 0.1, '#f6f5f0')),
  // Stožár velkého billboardu, plocha s textem je v datech domů
  stozarBillboardu: () => slep(barva(new THREE.CylinderGeometry(0.42, 0.5, 11.2, 10).translate(0, 5.2, 0), '#7d8488'), kvadr(1.8, 0.4, 1.8, 0, 0.05, 0, '#9a9a94'), kvadr(7.6, 0.16, 1.1, 0, 10.6, 0.35, '#8d9396')),
  nohyBillboardu: () => slep(...[-2.1, 0, 2.1].map((x) => kvadr(0.2, 2.6, 0.2, x, 1.1, 0, '#6d5a48')), ...[-2.1, 2.1].map((x) => tyc([x, 0, -1.2], [x, 2.2, 0], 0.07, '#6d5a48'))),
  lampaDvojita: () => slep(tyc([0, 0, 0], [0, 8, 0], 0.09, '#aab0b2'), ...[-1, 1].flatMap((s) => [tyc([0, 7.9, 0], [s * 1.1, 8.4, 0], 0.05, '#aab0b2'), kvadr(0.6, 0.12, 0.26, s * 1.35, 8.42, 0, '#8d9396')])),
  mincovnaPoutac: () => slep(kvadr(1.5, 5.4, 0.4, 0, 2.7, 0, '#b3262e'), kruh(0.62, 0, 4.3, 0.22, '#e9b93c', 1, 1, 18), kruh(0.5, 0, 4.3, 0.25, '#f6d468', 1, 1, 18), ...[-0.17, 0.17].map((x) => kruh(0.07, x, 4.42, 0.28, TM)), kvadr(0.34, 0.07, 0.02, 0, 4.1, 0.29, TM), ...[-0.2, 0.2].map((x) => kvadr(0.07, 0.13, 0.02, x, 4.15, 0.29, TM))),
  // Lev s nákupním košíkem
  lvicekPoutac: () => slep(...[-0.75, 0.75].map((x) => kvadr(0.16, 6.2, 0.16, x, 3.1, 0, '#6d7376')), kvadr(2.4, 2.4, 0.24, 0, 5.0, 0, '#2f7d43'), kruh(0.78, 0, 5.25, 0.12, '#b5692c', 1, 1, 12), kruh(0.52, 0, 5.22, 0.16, '#f0b64a', 1, 1, 12), ...[-0.2, 0.2].flatMap((x) => [kruh(0.075, x, 5.34, 0.2, TM), kruh(0.15, x * 0.65, 5.02, 0.19, '#f8e3b4')]), kruh(0.09, 0, 5.12, 0.23, '#7a3a2c', 1.2, 0.8),
    kvadr(1.2, 0.09, 0.05, 0, 4.42, 0.15, '#f6f5f0'), ...[-0.45, -0.15, 0.15, 0.45].map((x) => kvadr(0.06, 0.42, 0.05, x, 4.2, 0.15, '#f6f5f0')), kvadr(1.0, 0.07, 0.05, 0, 4.0, 0.15, '#f6f5f0'), kvadr(0.26, 0.2, 0.05, -0.2, 4.55, 0.14, '#d9483b'), kvadr(0.16, 0.34, 0.05, 0.22, 4.6, 0.14, '#e9c23c')),
  // Kreslená kráva a prase na řeznictví
  kravaCedule: () => slep(kvadr(1.5, 1.2, 0.05, 0, 0, 0, '#ee9242'), kruh(0.36, 0, 0.02, 0.03, '#f4f1ea', 0.85, 1.15), kruh(0.24, 0, -0.27, 0.05, '#e9b7ac', 1.15, 0.8), ...[-1, 1].flatMap((s) => [kruh(0.16, s * 0.42, 0.18, 0.02, '#4a3a34', 1.3, 0.6), kruh(0.045, s * 0.14, 0.1, 0.06, TM), kruh(0.04, s * 0.09, -0.27, 0.09, '#8a4a44'), kvadr(0.07, 0.22, 0.04, s * 0.22, 0.46, 0.03, '#d9c9a4')]), kruh(0.13, 0.13, 0.2, 0.04, '#4a3a34')),
  praseCedule: () => slep(kvadr(1.5, 1.2, 0.05, 0, 0, 0, '#ee9242'), kruh(0.42, 0, 0, 0.03, '#f0aaa2'), kruh(0.18, 0, -0.1, 0.06, '#e08a84', 1.2, 0.85), ...[-1, 1].flatMap((s) => [barva(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 3).rotateX(Math.PI / 2).rotateZ(s * 0.5).translate(s * 0.27, 0.38, 0.03), '#e08a84'), kruh(0.045, s * 0.16, 0.12, 0.06, TM), kruh(0.04, s * 0.08, -0.1, 0.1, '#8a3f3c')]), kvadr(0.24, 0.04, 0.02, 0, -0.29, 0.07, '#a85a55')),
  hafanCedule: () => slep(kvadr(1.5, 1.3, 0.06, 0, 0, 0, '#5a3a24'), kruh(0.36, 0, 0.14, 0.04, '#c98f52', 0.95, 1), ...[-1, 1].flatMap((s) => [kruh(0.16, s * 0.34, 0.14, 0.05, '#7a4a28', 0.7, 1.5), kruh(0.045, s * 0.13, 0.22, 0.07, TM)]), kruh(0.17, 0, 0.0, 0.06, '#f0dcb8', 1.1, 0.8), kruh(0.07, 0, 0.06, 0.09, TM), kvadr(0.36, 0.34, 0.05, 0, -0.38, 0.07, '#e9b43c'), kvadr(0.42, 0.12, 0.07, 0, -0.2, 0.07, '#f8f4e8'), kvadr(0.1, 0.22, 0.05, 0.24, -0.39, 0.07, '#e9b43c')),
  // Červenobílé stožáry vysílačů na střeše věžáku č. 511
  stresniStozary: () => slep(...[[-2.6, 0.4, 6.4], [0.4, -0.8, 7.6], [2.8, 0.7, 5.6]].flatMap(([x, z, v]) => [tyc([x, -2.4, z], [x, v, z], 0.09, '#e8e8e4'), ...[0.35, 0.65, 0.92].map((k) => kvadr(0.24, 0.7, 0.24, x, v * k, z, '#c2453c')), ...[-0.35, 0.35].map((d) => kvadr(0.16, 1.5, 0.12, x + d, v * 0.72, z, '#d9dcda'))])),
  klepadlo: () => slep(...[-1.1, 1.1].map((x) => tyc([x, 0, 0], [x, 1.9, 0], 0.04, '#8a4a3a')), tyc([-1.1, 1.85, 0], [1.1, 1.85, 0], 0.04, '#8a4a3a'), tyc([-1.1, 1.35, 0], [1.1, 1.35, 0], 0.03, '#8a4a3a')),
  vydejAutomat: () => slep(kvadr(3.4, 2.3, 0.8, 0, 1.2, 0, '#eef0ee'), ...Array.from({ length: 20 }, (_, i) => kvadr(0.44, 0.36, 0.04, -1.1 + (i % 5) * 0.52, 0.42 + Math.floor(i / 5) * 0.48, 0.41, '#cfd6d6')), kvadr(0.5, 1.0, 0.05, 1.4, 1.35, 0.41, '#33383c'), kvadr(0.12, 2.3, 0.82, -1.62, 1.2, 0.01, '#ee9242')),
};
export const VYHLIDKA_PREKAZKY: Record<string, [number, number, number]> = {
  svodidlo: [4.02, 0.8, 0.25], znacka70: [0.14, 3, 0.14], pozorChodci: [0.14, 2.9, 0.14], zakazVpravo: [0.14, 3, 0.14], hlavniSilnice: [0.14, 2.7, 0.14], smerObjizdka: [1.6, 3.4, 0.2], stozarBillboardu: [1.8, 10, 1.8], nohyBillboardu: [4.6, 2.6, 0.5], lampaDvojita: [0.26, 8, 0.26], mincovnaPoutac: [1.5, 5.4, 0.45], lvicekPoutac: [1.7, 6.2, 0.3], klepadlo: [2.3, 1.9, 0.15], vydejAutomat: [3.4, 2.3, 0.85],
};
