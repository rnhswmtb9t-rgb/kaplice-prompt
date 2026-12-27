// Sběrný dvůr a okolí starého pivovaru (fotky 9524 až 9527): laťkový plot, vraky aut, hromada šrotu a vysoké cihlové komíny.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const LAT = ['#3a332c', '#2f2a25', '#443b32'], REZ = ['#8a5a3c', '#9aa0a3', '#6d5a4c', '#b0b4b5', '#7a4a34'];
// Vrak: karoserie bez kol, promáčklá střecha
const vrak = (lak: string, y = 0, u = 0, x = 0, z = 0) => slep(kvadr(1.66, 0.5, 3.9, 0, 0.42, 0, lak), kvadr(1.4, 0.46, 1.9, 0, 0.86, 0.15, '#2a3036'), kvadr(1.36, 0.08, 1.7, 0.04, 1.1, 0.15, lak), kvadr(1.5, 0.16, 3.94, 0, 0.36, 0, '#3a3c3e')).rotateY(u).translate(x, y, z);
const komin = (v: number, r: number) => slep(barva(new THREE.CylinderGeometry(r * 0.62, r, v, 12).translate(0, v / 2 - 0.5, 0), '#a5674c'), barva(new THREE.CylinderGeometry(r * 0.76, r * 0.68, 0.7, 12).translate(0, v - 0.8, 0), '#8a5240'),
  barva(new THREE.CylinderGeometry(r * 1.35, r * 1.4, 2.2, 8).translate(0, 0.6, 0), '#94583f'), ...[0.3, 0.55, 0.8].map((k) => barva(new THREE.CylinderGeometry(r * (1.03 - 0.38 * k), r * (1.05 - 0.38 * k), 0.16, 12).translate(0, v * k, 0), '#6d6a66')));

export const SBERNA: Record<string, () => THREE.BufferGeometry> = {
  // Tmavý laťkový plot na betonové podezdívce, sloupky jsou zelené
  plotLate: () => slep(kvadr(2.54, 0.75, 0.24, 0, 0, 0, '#a39d92'), kvadr(0.08, 2.1, 0.1, -1.26, 1.1, 0.03, '#4f9a5a'), ...[0.75, 1.75].map((y) => kvadr(2.5, 0.09, 0.05, 0, y, 0.05, '#2f2a25')), ...Array.from({ length: 13 }, (_, i) => kvadr(0.13, 1.72, 0.03, -1.15 + i * 0.193, 1.25 + (i % 3) * 0.03, 0, LAT[i % 3]))),
  vrakModry: () => vrak('#4a6488'), vrakCerveny: () => vrak('#9a3a30'), vrakBily: () => vrak('#cfcfc8'), vrakZeleny: () => vrak('#4d6e58'),
  // Dva vraky na sobě
  vrakyDva: () => slep(vrak('#8d9396'), vrak('#a5452f', 1.12, 0.12, 0.05, 0.1)), vrakyTri: () => slep(vrak('#3c4a5c'), vrak('#c9c6b8', 1.12, -0.1), vrak('#7a3a34', 2.24, 0.16)),
  hromadaSrotu: () => slep(barva(new THREE.IcosahedronGeometry(2.6, 1).scale(1.2, 0.62, 1).translate(0, 0.2, 0), '#6d6a66'), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, d = 2.6 * Math.sqrt((i + 0.5) / 26); return kvadr(0.9, 0.1, 0.55, 0, 0, 0, REZ[i % 5]).rotateX(i * 1.3).rotateZ(i * 0.7).translate(d * 1.15 * Math.cos(a), 0.3 + 1.55 * Math.sqrt(1 - Math.min(1, d / 2.75)), d * Math.sin(a)); })),
  kominVysoky: () => komin(30, 1.15), kominNizsi: () => komin(23, 1.05),
  // Starý dřevěný sloup s dráty
  sloupDrevo: () => slep(tyc([0, -0.4, 0], [0, 8.4, 0], 0.13, '#4a3a2c'), kvadr(1.1, 0.1, 0.12, 0, 7.9, 0, '#4a3a2c'), ...[-0.45, 0.45].map((x) => kvadr(0.1, 0.2, 0.1, x, 8.05, 0, '#d9dcd8'))),
  // Kamenná zeď s dřevěnou brankou obrostlá břečťanem (č. 317)
  zedBrectan: () => slep(kvadr(4.2, 2, 0.45, 0, 0.6, 0, '#a89c86'), ...Array.from({ length: 16 }, (_, i) => kvadr(0.5 + (i % 3) * 0.12, 0.34, 0.5, -1.75 + (i % 6) * 0.68, 0.3 + Math.floor(i / 6) * 0.48, 0, ['#8d8270', '#c0b49c', '#9a8a70'][i % 3])), kvadr(4.3, 0.12, 0.6, 0, 1.64, 0, '#7a3f34'),
    kvadr(1.0, 1.95, 0.5, 0.9, 0.95, 0, '#2f2a27'), ...Array.from({ length: 9 }, (_, i) => barva(new THREE.IcosahedronGeometry(0.62, 0).translate(-1.3 + i * 0.4, 1.95 + Math.sin(i * 0.4) * 0.55, 0), i % 2 ? '#3d5230' : '#4a6238'))),
};
export const SBERNA_PREKAZKY: Record<string, [number, number, number]> = {
  plotLate: [2.55, 2.1, 0.25], vrakModry: [1.7, 1.15, 3.95], vrakCerveny: [1.7, 1.15, 3.95], vrakBily: [1.7, 1.15, 3.95], vrakZeleny: [1.7, 1.15, 3.95], vrakyDva: [1.9, 2.3, 4], vrakyTri: [2, 3.4, 4.1], hromadaSrotu: [5, 1.7, 4.2], kominVysoky: [3, 20, 3], kominNizsi: [2.8, 20, 2.8], sloupDrevo: [0.3, 8, 0.3], zedBrectan: [4.3, 2.4, 0.55],
};
