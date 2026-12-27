// Doplňky postav (helma, klobouk, zástěra…) a drobné věci, které se sbírají při prosbách. Všechno z jednoduchých tvarů.
// Doplňky jsou v souřadnicích trupu: krk je zhruba v 0,7 m, střed hlavy v 0,88 m, obličej míří k −z.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

type G = THREE.BufferGeometry;
const valec = (r0: number, r1: number, v: number, x: number, y: number, z: number, hex: string, n = 9) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(x, y, z), hex);
const koule = (r: number, x: number, y: number, z: number, hex: string, s: [number, number, number] = [1, 1, 1]) => barva(new THREE.IcosahedronGeometry(r, 1).scale(...s).translate(x, y, z), hex);
const prstenec = (r: number, t: number, x: number, y: number, z: number, hex: string) => barva(new THREE.TorusGeometry(r, t, 4, 12).translate(x, y, z), hex);

export const DOPLNKY: Record<string, () => G[]> = {
  pistalka: () => [tyc([-0.1, 0.66, -0.12], [0, 0.42, -0.21], 0.012, '#f0c23a'), tyc([0.1, 0.66, -0.12], [0, 0.42, -0.21], 0.012, '#f0c23a'), kvadr(0.07, 0.06, 0.05, 0, 0.4, -0.22, '#e5e3da')],
  stopky: () => [valec(0.05, 0.05, 0.03, 0.14, 0.22, -0.21, '#f0c23a'), kvadr(0.02, 0.03, 0.02, 0.14, 0.28, -0.21, '#26272d')],
  dres: () => [kvadr(0.09, 0.3, 0.02, -0.1, 0.38, -0.19, '#1f2126'), kvadr(0.09, 0.3, 0.02, 0.1, 0.38, -0.19, '#1f2126'), kvadr(0.05, 0.22, 0.02, 0, 0.4, 0.2, '#1f2126')],
  bryle: () => [kvadr(0.125, 0.075, 0.03, -0.085, 0.9, -0.2, '#15161a'), kvadr(0.125, 0.075, 0.03, 0.085, 0.9, -0.2, '#15161a'), kvadr(0.06, 0.025, 0.02, 0, 0.93, -0.205, '#15161a')],
  brylky: () => [-1, 1].flatMap((s) => [kvadr(0.13, 0.1, 0.02, s * 0.085, 0.9, -0.195, '#6b3f2a'), kvadr(0.095, 0.065, 0.02, s * 0.085, 0.9, -0.2, '#dcebf0')]).concat(kvadr(0.05, 0.02, 0.02, 0, 0.91, -0.205, '#6b3f2a')),
  kravata: () => [kvadr(0.16, 0.3, 0.02, 0, 0.5, -0.175, '#f1eee4'), kvadr(0.06, 0.28, 0.02, 0, 0.47, -0.19, '#a8231f')],
  knir: () => [kvadr(0.18, 0.045, 0.04, 0, 0.82, -0.2, '#3a2c26')],
  helma: () => [barva(new THREE.SphereGeometry(0.25, 10, 6, 0, Math.PI * 2, 0, 1.7).translate(0, 0.94, 0.01), '#c9281f'), valec(0.31, 0.33, 0.03, 0, 0.94, 0.02, '#c9281f', 12), kvadr(0.05, 0.1, 0.4, 0, 1.17, 0.01, '#f0c23a'), kvadr(0.13, 0.11, 0.03, 0, 1.05, -0.24, '#f0c23a')],
  zastera: () => [kvadr(0.34, 0.5, 0.03, 0, 0.22, -0.2, '#2f7d6b'), kvadr(0.22, 0.2, 0.03, 0, 0.52, -0.18, '#2f7d6b'), kvadr(0.16, 0.1, 0.02, 0, 0.22, -0.22, '#f1ead8')],
  klobouk: () => [valec(0.36, 0.38, 0.03, 0, 1.0, 0.01, '#3f4f30', 12), valec(0.19, 0.24, 0.18, 0, 1.1, 0.01, '#4c5f3a'), valec(0.245, 0.25, 0.04, 0, 1.04, 0.01, '#2c2a20'), tyc([0.22, 1.05, 0.02], [0.3, 1.32, 0.1], 0.022, '#c8402f')],
  kloboucek: () => [valec(0.3, 0.33, 0.05, 0, 0.99, 0.01, '#b9a878', 11), valec(0.2, 0.24, 0.14, 0, 1.08, 0.01, '#c9b98a')],
  kloboucekModry: () => [valec(0.24, 0.24, 0.12, 0, 1.03, 0.01, '#2f6fa8'), kvadr(0.3, 0.03, 0.16, 0, 0.99, -0.24, '#2f6fa8')],
  cepiceSkolnik: () => [valec(0.27, 0.23, 0.13, 0, 1.06, 0.01, '#4a4f58'), kvadr(0.32, 0.03, 0.17, 0, 1.0, -0.24, '#33373e')],
  dalekohled: () => [valec(0.05, 0.06, 0.15, -0.07, 0.38, -0.23, '#26272d', 7), valec(0.05, 0.06, 0.15, 0.07, 0.38, -0.23, '#26272d', 7), tyc([-0.12, 0.66, -0.12], [-0.07, 0.45, -0.22], 0.012, '#26272d'), tyc([0.12, 0.66, -0.12], [0.07, 0.45, -0.22], 0.012, '#26272d')],
  vousy: () => [koule(0.15, 0, 0.77, -0.11, '#d8d5cf', [1.05, 0.85, 0.75])],
  prut: () => [tyc([0.3, 0.1, -0.14], [0.36, 1.5, -1.5], 0.018, '#6b4a30'), tyc([0.36, 1.5, -1.5], [0.36, -0.9, -2.3], 0.006, '#e8e6de'), koule(0.05, 0.36, -0.86, -2.29, '#d5291f')],
  taska: () => [kvadr(0.12, 0.24, 0.3, -0.4, 0.06, -0.02, '#7a3b2c'), tyc([-0.4, 0.18, -0.12], [-0.34, 0.34, -0.02], 0.014, '#7a3b2c'), tyc([-0.4, 0.18, 0.1], [-0.34, 0.34, -0.02], 0.014, '#7a3b2c')],
  motylek: () => [...[-1, 1].map((s) => barva(new THREE.ConeGeometry(0.055, 0.1, 4).rotateZ(s * Math.PI / 2).translate(s * 0.055, 0.63, -0.17), '#a8231f')), koule(0.025, 0, 0.63, -0.18, '#8a1b18')],
  kulich: () => [barva(new THREE.SphereGeometry(0.25, 9, 5, 0, Math.PI * 2, 0, 1.45).translate(0, 0.95, 0.01), '#2f7d6b'), valec(0.255, 0.25, 0.09, 0, 0.98, 0.01, '#f4efe2', 10), koule(0.08, 0, 1.24, 0.01, '#f4efe2')],
  slamak: () => [valec(0.4, 0.42, 0.03, 0, 1.0, 0.01, '#e2c06a', 13), valec(0.18, 0.235, 0.17, 0, 1.09, 0.01, '#e9cb7c'), valec(0.24, 0.245, 0.05, 0, 1.03, 0.01, '#a8342c')],
  drdol: () => [koule(0.11, 0, 1.1, 0.13, '#c9c4bd')],
  // Holičský plášť přes ramena
  plast: () => [valec(0.15, 0.3, 0.14, 0, 0.62, -0.02, '#f4f7ee', 11), valec(0.3, 0.46, 0.5, 0, 0.3, -0.07, '#f4f7ee', 11), valec(0.145, 0.15, 0.05, 0, 0.69, -0.01, '#a9c08a', 11)],
  rucnik: () => [koule(0.225, 0, 0.93, 0.01, '#fbfaf4', [1, 0.95, 1.02]), valec(0.235, 0.24, 0.07, 0, 0.8, -0.01, '#e6efd9', 11), koule(0.12, 0, 1.13, 0.05, '#e6efd9', [1.2, 0.7, 1])],
  klice: () => [prstenec(0.09, 0.012, 0.25, 0.02, -0.12, '#d9b33a'), ...[-0.06, -0.02, 0.02, 0.06].map((d, i) => kvadr(0.025, 0.13, 0.02, 0.25 + d, -0.11 - (i % 2) * 0.03, -0.12, i % 2 ? '#c9c9c4' : '#d9b33a'))],
  klicSroub: () => [tyc([0.12, 0.02, 0.2], [-0.12, 0.44, 0.22], 0.025, '#b9bcc0'), prstenec(0.05, 0.02, -0.15, 0.49, 0.22, '#b9bcc0')],
  celenka: () => [valec(0.232, 0.232, 0.06, 0, 0.99, 0.01, '#f2f1ec', 11)],
  ohon: () => [koule(0.1, 0, 0.94, 0.26, '#c79b56'), koule(0.09, 0, 0.78, 0.3, '#c79b56', [0.8, 1.6, 0.8])],
  florbalka: () => [tyc([-0.36, 0.35, -0.12], [-0.42, -0.66, -0.34], 0.018, '#26272d'), barva(new THREE.BoxGeometry(0.05, 0.09, 0.26).rotateX(0.1).translate(-0.42, -0.7, -0.45), '#f0e23a')],
};

// Věci ke sbírání, asi 40 cm velké, aby byly vidět z dálky.
export const SBER: Record<string, () => G> = {
  mic: () => slep(koule(0.2, 0, 0.2, 0, '#f5f4ef'), ...[[0, 0.38, 0.06], [0.16, 0.24, 0.08], [-0.15, 0.26, -0.08], [0.02, 0.2, -0.19], [0, 0.18, 0.19]].map(([x, y, z]) => koule(0.055, x, y, z, '#1f2126'))),
  houba: () => slep(valec(0.07, 0.1, 0.2, 0, 0.1, 0, '#efe6d2', 7), barva(new THREE.SphereGeometry(0.2, 9, 5, 0, Math.PI * 2, 0, 1.6).scale(1, 0.75, 1).translate(0, 0.18, 0), '#8a5230')),
  zizala: () => slep(...[-2, -1, 0, 1, 2].map((i) => koule(0.065, i * 0.1, 0.07 + Math.abs(Math.sin(i * 1.3)) * 0.1, Math.sin(i * 1.7) * 0.05, i === 0 ? '#c9707a' : '#e08d92'))),
  klic: () => slep(prstenec(0.11, 0.03, 0, 0.42, 0, '#e8b92f'), kvadr(0.05, 0.34, 0.05, 0, 0.17, 0, '#e8b92f'), kvadr(0.12, 0.05, 0.05, 0.07, 0.03, 0, '#e8b92f'), kvadr(0.09, 0.05, 0.05, 0.06, 0.12, 0, '#e8b92f')),
  kocour: () => slep(koule(0.18, 0, 0.26, 0.06, '#d98238', [0.8, 0.85, 1.35]), koule(0.13, 0, 0.44, -0.2, '#d98238'), kvadr(0.16, 0.08, 0.06, 0, 0.4, -0.31, '#f5e6d2'), ...[-0.07, 0.07].flatMap((x) => [barva(new THREE.ConeGeometry(0.045, 0.1, 4).translate(x, 0.58, -0.2), '#b9662a'), kvadr(0.06, 0.18, 0.06, x, 0.09, -0.08, '#d98238'), kvadr(0.06, 0.18, 0.06, x, 0.09, 0.2, '#d98238'), kvadr(0.02, 0.03, 0.01, x * 0.7, 0.47, -0.32, '#26272d')]), tyc([0, 0.3, 0.28], [0.06, 0.62, 0.4], 0.035, '#b9662a')),
};
