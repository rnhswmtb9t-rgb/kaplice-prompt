// Věci na louce u lázní: stěny venkovního bazénu, sudové sauny, ledová káď, lehátka. Všechno je vymyšlené. Kde stojí, je v data/mista-veci.json, skupina „lazne“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const DREVO = '#a9794c', TMAVE = '#7d5534', SVETLE = '#c79a68', KOV = '#5a6165', TYRKYS = '#2f8f8a', KREM = '#f6eedb', KAMEN = '#cfc7b6';
const valec = (r0: number, r1: number, v: number, y: number, hex: string, n = 12) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(0, y + v / 2, 0), hex);

export const LAZNE: Record<string, () => THREE.BufferGeometry> = {
  laznovaZed: () => slep(kvadr(2.04, 0.92, 0.36, 0, 0.44, 0, DREVO), ...[0.18, 0.42, 0.66].map((y) => kvadr(2.05, 0.03, 0.38, 0, y, 0, TMAVE)), kvadr(2.2, 0.08, 0.52, 0, 0.94, 0, KREM)),
  laznovySchod: () => slep(kvadr(1.7, 0.46, 0.9, 0, 0.23, 0, KAMEN), kvadr(1.7, 0.04, 0.92, 0, 0.47, 0, KREM), ...[-0.8, 0.8].map((x) => tyc([x, 0.4, 0.3], [x, 1.55, -0.1], 0.03, KOV))),
  // Sauna z velkého sudu: leží naboso, dveře jsou vepředu (+z)
  sudovaSauna: () => slep(...Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return kvadr(0.42, 0.07, 3, 0, 1.16, 0, i % 2 ? DREVO : SVETLE).rotateZ(a).translate(0, 1.32, 0); }), ...[-1.1, 0, 1.1].map((z) => barva(new THREE.TorusGeometry(1.2, 0.03, 4, 20).translate(0, 1.32, z), KOV)),
    ...[-1.34, 1.34].map((z) => barva(new THREE.CylinderGeometry(1.14, 1.14, 0.06, 18).rotateX(Math.PI / 2).translate(0, 1.32, z), TMAVE)), kvadr(0.78, 1.7, 0.06, 0, 1.12, 1.4, SVETLE), kvadr(0.44, 0.7, 0.07, 0, 1.4, 1.41, '#ffd98a'), kvadr(0.05, 0.4, 0.08, 0.28, 1.05, 1.45, TMAVE),
    ...[-0.9, 0.9].map((z) => kvadr(1.7, 0.24, 0.3, 0, 0.12, z, TMAVE)), valec(0.09, 0.09, 1, 2.3, KOV, 8).translate(0, 0, -0.8), valec(0.16, 0.1, 0.12, 3.3, KOV, 8).translate(0, 0, -0.8), kvadr(1.2, 0.14, 0.5, 0, 0.1, 1.75, KREM)),
  ledovaKad: () => slep(valec(0.95, 0.85, 1, 0, DREVO, 14), ...[0.2, 0.75].map((y) => barva(new THREE.TorusGeometry(0.92, 0.03, 4, 18).rotateX(Math.PI / 2).translate(0, y, 0), KOV)), valec(0.84, 0.84, 0.02, 0.99, '#8fd0dc', 14), ...[[0.3, 0.2], [-0.35, 0.1], [0.05, -0.4], [-0.1, 0.45]].map(([x, z]) => kvadr(0.24, 0.12, 0.2, x, 1.03, z, '#eefafc').rotateY(0.1)), kvadr(0.6, 0.4, 0.4, 1.2, 0.2, 0, TMAVE)),
  laznovaSprcha: () => slep(kvadr(1, 0.08, 1, 0, 0.04, 0, SVETLE), tyc([0, 0, -0.4], [0, 2.3, -0.4], 0.05, KOV), tyc([0, 2.3, -0.4], [0, 2.3, 0], 0.035, KOV), valec(0.16, 0.05, 0.06, 2.22, KOV)),
  lehatkoVen: () => slep(kvadr(0.7, 0.08, 1.4, 0, 0.36, 0.3, SVETLE), kvadr(0.7, 0.08, 0.8, 0, 0, 0, SVETLE).rotateX(0.7).translate(0, 0.6, -0.68), kvadr(0.6, 0.07, 1.3, 0, 0.42, 0.3, KREM), kvadr(0.6, 0.07, 0.7, 0, 0, 0, KREM).rotateX(0.7).translate(0, 0.66, -0.66), kvadr(0.44, 0.1, 0.24, 0, 0.88, -0.86, TYRKYS), ...[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.9], [0.3, 0.9]].map(([x, z]) => kvadr(0.06, 0.34, 0.06, x, 0.17, z, TMAVE))),
  laznovySlunecnik: () => slep(tyc([0, 0, 0], [0, 2.5, 0], 0.04, TMAVE), ...Array.from({ length: 8 }, (_, i) => barva(new THREE.ConeGeometry(1.4, 0.55, 8, 1, false, i * Math.PI / 4, Math.PI / 4).translate(0, 2.45, 0), i % 2 ? KREM : TYRKYS)), valec(0.24, 0.28, 0.1, 0, KAMEN)),
  laznovyKvetinac: () => slep(kvadr(0.7, 0.6, 0.7, 0, 0.3, 0, TMAVE), ...Array.from({ length: 12 }, (_, i) => barva(new THREE.ConeGeometry(0.09, 1.1 + (i % 3) * 0.2, 4).translate(0, 0.55, 0).rotateX(0.12 + (i % 4) * 0.14).rotateY(i * 0.52 * 2.4).translate(0, 0.55, 0), i % 2 ? '#5f9d55' : '#7fb060'))),
  laznovyStolek: () => slep(valec(0.5, 0.5, 0.05, 0.7, SVETLE, 14), valec(0.04, 0.05, 0.7, 0, KOV, 7), valec(0.25, 0.27, 0.03, 0, KOV), ...[0, 2.1, 4.2].map((a) => slep(kvadr(0.44, 0.05, 0.44, 0, 0.45, 0.95, TYRKYS), kvadr(0.44, 0.45, 0.05, 0, 0.7, 1.16, TYRKYS), ...[[-0.18, 0.78], [0.18, 0.78], [-0.18, 1.12], [0.18, 1.12]].map(([x, z]) => kvadr(0.04, 0.45, 0.04, x, 0.22, z, KOV))).rotateY(a))),
};
// Co hráče zastaví: šířka, výška, hloubka
export const LAZNE_PREKAZKY: Record<string, [number, number, number]> = {
  laznovaZed: [2.1, 0.96, 0.4], laznovySchod: [1.7, 0.48, 0.9], sudovaSauna: [2.5, 2.5, 3], ledovaKad: [1.8, 1, 1.8], laznovaSprcha: [0.2, 2.3, 0.9], lehatkoVen: [0.7, 0.5, 2.1], laznovySlunecnik: [0.2, 2.5, 0.2], laznovyKvetinac: [0.7, 1.2, 0.7], laznovyStolek: [1, 0.8, 1],
};
