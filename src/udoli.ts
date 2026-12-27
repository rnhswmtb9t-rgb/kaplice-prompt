// Věci v údolí Malše a u nových domků (fotky 9488 až 9506): zídky, hromady hlíny, palety a značení stavby.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const hromada = (r: number, v: number, barvy: string[]) => slep(...Array.from({ length: 7 }, (_, i) => {
  const a = i * 2.4, d = i ? r * 0.42 : 0, s = i ? 0.62 : 1;
  return barva(new THREE.IcosahedronGeometry(r * s * 0.72, 1).scale(1, v / r * (i % 2 ? 1.05 : 1.25), 1).rotateY(i).translate(d * Math.cos(a), v * 0.12, d * Math.sin(a)), barvy[i % barvy.length]);
}));
const pruhy = (y: number, sirka: number, z: number) => Array.from({ length: 5 }, (_, i) => kvadr(sirka / 5, 0.24, 0.03, -sirka / 2 + sirka / 5 * (i + 0.5), y, z, i % 2 ? '#f4f3ee' : '#c8352c'));

export const UDOLI: Record<string, () => THREE.BufferGeometry> = {
  // Nízká zídka ze šedých tvárnic, nahoře laťkový plot
  zidkaSeda: () => slep(kvadr(2.52, 1.1, 0.22, 0, 0.3, 0, '#a4a6a6'), kvadr(2.54, 0.07, 0.28, 0, 0.88, 0, '#8a8c8c'), kvadr(0.3, 1.75, 0.3, -1.25, 0.7, 0, '#989a9a'), kvadr(0.36, 0.07, 0.36, -1.25, 1.6, 0, '#7f8181'),
    ...[1.03, 1.2, 1.37].map((y) => kvadr(2.24, 0.12, 0.04, 0.02, y, 0, '#5d3f2e'))),
  // Zídka z hrubých žulových kamenů pod živým plotem
  zidkaZula: () => slep(kvadr(2.52, 1.3, 0.4, 0, 0.1, 0, '#7e7d78'), ...Array.from({ length: 10 }, (_, i) => kvadr(0.42 + (i % 3) * 0.06, 0.26, 0.46, -1.02 + (i % 5) * 0.5, 0.22 + Math.floor(i / 5) * 0.32, 0, ['#98968e', '#8a8983', '#a6a49b'][i % 3])),
    ...Array.from({ length: 4 }, (_, i) => barva(new THREE.IcosahedronGeometry(0.6, 0).scale(0.85, 0.75, 0.62).translate(-0.95 + i * 0.63, 1.12 + (i % 2) * 0.08, 0), i % 2 ? '#4c6b39' : '#577a41'))),
  hromadaHliny: () => hromada(1.7, 1.05, ['#8a6a45', '#7a5c3b', '#96764f']),
  hromadaSterku: () => hromada(1.5, 0.95, ['#a3a29c', '#8f8e88', '#b1b0a9']),
  // Paleta s prkny
  paletaDrevo: () => slep(...[-0.5, 0, 0.5].map((z) => kvadr(1.3, 0.12, 0.12, 0, 0.06, z, '#8b6a45')), ...Array.from({ length: 12 }, (_, i) => kvadr(1.7, 0.1, 0.24, (i % 3) * 0.05, 0.2 + Math.floor(i / 4) * 0.13, -0.42 + (i % 4) * 0.28, ['#c9a26d', '#b98f5a', '#d3b07d'][i % 3]))),
  // Červenobílá směrová deska
  smerovaDeska: () => slep(kvadr(0.5, 0.12, 0.34, 0, 0.06, 0, '#3a3c3e'), kvadr(0.3, 1.0, 0.04, 0, 0.72, 0, '#f4f3ee'), ...[0.36, 0.66, 0.96].map((y) => kvadr(0.3, 0.15, 0.05, 0, y, 0, '#c8352c')), kvadr(0.14, 0.14, 0.08, 0, 1.3, 0, '#f0a52c', true)),
  // Práce na silnici: trojúhelník a zábrana
  praceNaSilnici: () => slep(tyc([0, 0, 0.04], [0, 2.2, 0.04], 0.035, '#9aa0a3'), barva(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI).translate(0, 2.2, 0), '#c22f2c'), barva(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI).translate(0, 2.2, 0), '#f2cf3a'),
    kvadr(0.08, 0.2, 0.02, 0, 2.2, -0.04, '#26282a'), kvadr(0.22, 0.05, 0.02, 0.05, 2.06, -0.04, '#26282a'), ...pruhy(1.05, 1.3, -0.02), kvadr(1.3, 0.05, 0.5, 0, 0.03, 0, '#3a3c3e')),
};
export const UDOLI_PREKAZKY: Record<string, [number, number, number]> = { zidkaSeda: [2.55, 1.5, 0.3], zidkaZula: [2.55, 1.7, 0.6], hromadaHliny: [2.4, 1.1, 2.4], hromadaSterku: [2.2, 1, 2.2], paletaDrevo: [1.8, 0.6, 1.2], smerovaDeska: [0.4, 1.3, 0.3], praceNaSilnici: [1.3, 1.3, 0.3] };
