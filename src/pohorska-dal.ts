// Pohorská od druhého kruhového objezdu k Arše (fotky 9571 až 9583): ploty, sypač, billboard, silo a stožár s anténami.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const SEDA = '#9aa0a3', TM = '#2b2624', BI = '#f4f3ee', CER = '#c22f2c';
const kruh = (r: number, y: number, z: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, 0.04, 14).rotateX(Math.PI / 2).translate(0, y, z), hex);
const kolo = (x: number, z: number) => barva(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 9).rotateZ(Math.PI / 2).translate(x, 0.5, z), '#1c1e20');

export const POHORSKA_DAL: Record<string, () => THREE.BufferGeometry> = {
  // Zeď u domu č. 919: světlá podezdívka, sloupky a mezi nimi desky se vzorem skládaného kamene
  zedKamenneDesky: () => slep(kvadr(2.5, 1.0, 0.22, 0, 0.35, 0, '#c3c1bb'), kvadr(2.3, 0.85, 0.1, 0, 1.25, 0, '#8d8a84'), ...[0.98, 1.2, 1.42].map((y, i) => kvadr(2.2, 0.12, 0.14, (i % 2) * 0.05, y, 0, ['#a09c95', '#7c7973', '#96928b'][i])), kvadr(0.3, 1.95, 0.3, -1.25, 0.85, 0, '#c9c7c1'), kvadr(0.36, 0.08, 0.36, -1.25, 1.86, 0, '#dad8d2')),
  // Tmavý plot s vodorovnými lamelami
  plotLamely: () => slep(kvadr(2.5, 0.55, 0.26, 0, 0.18, 0, '#55585b'), ...[0.6, 0.82, 1.04, 1.26, 1.48].map((y) => kvadr(2.3, 0.15, 0.05, 0, y, 0, '#4a5258')), kvadr(0.24, 1.7, 0.28, -1.25, 0.78, 0, '#5f6265')),
  // Kamenný plot vily č. 249 s klenutou mříží mezi sloupky
  plotPilire: () => slep(kvadr(2.5, 0.85, 0.3, 0, 0.25, 0, '#6f6a62'), kvadr(0.5, 1.75, 0.42, -1.25, 0.75, 0, '#7b756c'), kvadr(0.6, 0.1, 0.52, -1.25, 1.66, 0, '#a5a097'), ...[0.8, 1.2].map((y) => kvadr(2, 0.06, 0.08, 0, y, 0, '#8b867d')), ...Array.from({ length: 5 }, (_, i) => kvadr(0.1, 0.62 - Math.abs(i - 2) * 0.07, 0.07, -0.8 + i * 0.4, 1.0, 0, '#8b867d'))),
  branaMriz: () => slep(kvadr(5, 0.1, 0.08, 0, 0.18, 0, '#aeb3b4'), kvadr(5, 0.08, 0.08, 0, 1.45, 0, '#aeb3b4'), ...Array.from({ length: 26 }, (_, i) => kvadr(0.07, 1.4, 0.05, -2.45 + i * 0.196, 0.82, 0, '#c2c6c6'))),
  sloupTrubka: () => slep(tyc([0, 0, 0], [0, 2.65, 0], 0.06, '#4f7d5c')),
  sloupekZlutocerny: () => slep(...[0, 1, 2, 3, 4, 5].map((i) => kvadr(0.24, 0.36, 0.24, 0, 0.18 + i * 0.36, 0, i % 2 ? '#e6c21f' : TM))),
  // Zelený pletivový plot na nízké podezdívce nad zářezem silnice
  plotZelenaSit: () => slep(kvadr(2.5, 0.3, 0.14, 0, 0.05, 0, '#c4b99c'), kvadr(0.08, 2.1, 0.08, -1.25, 1, 0, '#2c5a43'), ...[0.4, 1.12, 1.85].map((y) => kvadr(2.5, 0.04, 0.035, 0, y, 0, '#2f6a50')), ...[-0.75, -0.25, 0.25, 0.75].map((x) => kvadr(0.035, 1.6, 0.022, x, 1.1, 0, '#3f7a60'))),
  zivyBuk: () => slep(barva(new THREE.BoxGeometry(2.7, 1.9, 1.1).translate(0, 0.95, 0), '#6b3a2c'), ...[-0.8, 0.1, 0.9].map((x, i) => barva(new THREE.IcosahedronGeometry(0.75, 0).scale(1.2, 0.6, 0.9).translate(x, 1.85, 0), ['#7a4433', '#5f3326', '#744030'][i])), kvadr(2.7, 0.4, 0.2, 0, 0.1, 0.65, '#a39c8c')),
  zakaz15: () => slep(tyc([0, 0, 0], [0, 2.5, 0], 0.045, SEDA), kruh(0.44, 2.2, 0.05, CER), kruh(0.34, 2.2, 0.065, BI), kvadr(0.07, 0.32, 0.02, -0.12, 2.2, 0.1, TM), ...[2.33, 2.2, 2.07].map((y) => kvadr(0.18, 0.05, 0.02, 0.09, y, 0.1, TM)), kvadr(0.05, 0.13, 0.02, 0.02, 2.27, 0.1, TM), kvadr(0.05, 0.13, 0.02, 0.16, 2.14, 0.1, TM), kvadr(0.6, 0.42, 0.03, 0, 1.5, 0.05, BI)),
  merenyUsek: () => slep(kvadr(0.7, 1.05, 0.12, 0, 3.4, 0.14, '#e8d21f'), kvadr(0.6, 0.46, 0.04, 0, 3.3, 0.22, '#1c1f22'), ...[3.76, 3.62].map((y) => kvadr(0.48, 0.07, 0.03, 0, y, 0.21, TM)), ...[-0.12, 0.12].flatMap((x) => [3.18, 3.3, 3.42].map((y) => kvadr(0.13, 0.03, 0.02, x, y, 0.25, '#ff9a2e', true))), tyc([0, 0, 0], [0, 4, 0], 0.06, '#b9bec0')),
  // Oranžový sypač cestářů
  sypac: () => slep(kvadr(2.4, 0.35, 7, 0, 0.8, 0, '#33383d'), kvadr(2.35, 1.9, 1.9, 0, 1.85, -2.6, '#e8761e'), kvadr(2.1, 0.75, 0.05, 0, 2.25, -3.57, '#26323a'), kvadr(2.4, 0.8, 0.5, 0, 0.7, -3.75, '#f2f0ea'), ...[-0.9, -0.3, 0.3, 0.9].map((x) => kvadr(0.3, 0.8, 0.03, x, 0.7, -4.02, CER)), barva(new THREE.CylinderGeometry(1.55, 0.7, 1.6, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 2).translate(0, 1.9, 1.1), '#e8761e'), kvadr(1.2, 0.5, 0.5, 0, 1.1, 3.6, '#c9ced0'), kvadr(0.5, 0.22, 0.3, 0, 2.95, -2.6, '#ffb13a', true), ...[-1.05, 1.05].flatMap((x) => [kolo(x, -2.4), kolo(x, 1.3), kolo(x, 2.5)])),
  // Rám billboardu ze čtyřhranných trubek
  ramBillboardu: () => slep(...[-3.1, 3.1].map((x) => kvadr(0.16, 4.7, 0.16, x, 2.3, 0, TM)), ...[1.35, 4.6].map((y) => kvadr(6.2, 0.1, 0.12, 0, y, 0, TM))),
  siloNerez: () => slep(barva(new THREE.CylinderGeometry(1.7, 1.7, 9.5, 14).translate(0, 7.6, 0), '#b9c0c2'), barva(new THREE.CylinderGeometry(0.4, 1.7, 0.7, 14).translate(0, 12.7, 0), '#cdd3d4'), ...[-1.1, 1.1].flatMap((x) => [-1.1, 1.1].map((z) => kvadr(0.22, 3.2, 0.22, x, 1.5, z, '#7f888b'))), ...[5, 7.5, 10].map((y) => barva(new THREE.CylinderGeometry(1.74, 1.74, 0.12, 14).translate(0, y, 0), '#98a0a3')), kvadr(0.5, 9, 0.12, 0, 7.8, 1.78, '#8d9699')),
  stozarAnteny: () => { const g: THREE.BufferGeometry[] = [], n = 7, V = 27, w = 1.3, r = (i: number) => w * (1 - (i / n) * 0.65), b = (k: number, i: number): [number, number, number] => [k === 0 || k === 3 ? -r(i) : r(i), (V * i) / n, k < 2 ? -r(i) : r(i)];
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) g.push(tyc(b(k, i), b(k, i + 1), 0.08, '#98a0a3'), tyc(b(k, i), b((k + 1) % 4, i + 1), 0.045, '#98a0a3'));
    return slep(...g, ...[0, 2.1, 4.2].map((a) => kvadr(0.3, 1.9, 0.16, Math.cos(a) * 0.9, 25.5, Math.sin(a) * 0.9, BI)), tyc([0, V, 0], [0, V + 2.5, 0], 0.04, SEDA), barva(new THREE.CylinderGeometry(0.6, 0.6, 0.25, 12).rotateX(Math.PI / 2).translate(0.6, 21, 0.9), BI)); },
  mostniLampa: () => slep(barva(new THREE.CylinderGeometry(0.1, 0.24, 1.5, 8).translate(0, 0.7, 0), '#cfd4d6'), tyc([0, 1.4, 0], [0, 7.6, 0], 0.075, '#cfd4d6'), tyc([0, 7.6, 0], [0, 8.4, 0.6], 0.06, '#cfd4d6'), tyc([0, 8.4, 0.6], [0, 8.6, 1.8], 0.05, '#cfd4d6'), kvadr(0.24, 0.09, 0.7, 0, 8.58, 2.1, '#3a3f42')),
};
export const POHORSKA_DAL_PREKAZKY: Record<string, [number, number, number]> = {
  sloupTrubka: [0.14, 2.6, 0.14], zedKamenneDesky: [2.52, 1.9, 0.24], plotLamely: [2.52, 1.6, 0.26], plotPilire: [2.52, 1.7, 0.36], branaMriz: [5, 1.5, 0.12], sloupekZlutocerny: [0.26, 2.1, 0.26], plotZelenaSit: [2.52, 2, 0.14], zivyBuk: [2.72, 2.1, 1.1], zakaz15: [0.12, 2.5, 0.12], merenyUsek: [0.14, 4, 0.14], sypac: [2.4, 2.9, 7.6], ramBillboardu: [6.3, 4.6, 0.2], siloNerez: [3.2, 12, 3.2], stozarAnteny: [2.6, 27, 2.6], mostniLampa: [0.3, 8, 0.3],
};
