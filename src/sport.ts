// Vybavení oválu a školního dvora: branky, koše, vysoké sítě, střídačky, živý plot, ploty a věci u haly. Kde stojí, je v data/mista-veci.json.
import * as THREE from 'three';
import { valec } from './namesti';
import { barva, kvadr, slep, tyc } from './tvary';

const BILA = '#f2f3ef', SED = '#8b9598', SIT = '#c3c9c8';
// Branka na fotbal: š = šířka, v = výška, h = hloubka. Otevřená strana míří k −z.
const branka = (s: number, v: number, h: number, t: number) => () => {
  const k = [kvadr(s, t, t, 0, v, 0, BILA), kvadr(s, t * 0.7, t * 0.7, 0, 0.05, h, BILA), kvadr(s, t * 0.7, t * 0.7, 0, v, h * 0.35, BILA)];
  for (const x of [-s / 2, s / 2]) k.push(kvadr(t, v, t, x, v / 2, 0, BILA), kvadr(t * 0.7, t * 0.7, h, x, 0.05, h / 2, BILA), kvadr(t * 0.7, t * 0.7, h * 0.35, x, v, h * 0.17, BILA), tyc([x, v, h * 0.35], [x, 0.05, h], t * 0.35, BILA));
  const n = Math.round(s / 0.8);
  for (let i = 1; i < n; i++) k.push(tyc([-s / 2 + s * i / n, v, h * 0.35], [-s / 2 + s * i / n, 0.05, h], 0.012, SIT));      // síť vzadu
  for (const q of [0.25, 0.5, 0.75]) k.push(kvadr(s, 0.02, 0.02, 0, v * (1 - q), h * (0.35 + 0.65 * q), SIT));
  return slep(...k);
};

export const SPORT: Record<string, () => THREE.BufferGeometry> = {
  branka: branka(7.3, 2.44, 2, 0.12), brankaMala: branka(3.2, 2, 1.3, 0.08),
  // Pojízdný basketbalový koš, obruč míří k −z
  kosBasket: () => slep(kvadr(1.1, 0.5, 1.7, 0, 0.32, 1.5, '#3f7fc0'), kvadr(1.0, 0.3, 0.7, 0, 0.7, 2.0, '#2f3437'), tyc([0, 0.5, 1.3], [0, 2.4, 1.5], 0.09, BILA), tyc([0, 2.3, 1.5], [0, 3.3, 0.1], 0.07, BILA), tyc([0, 1.5, 1.6], [0, 2.95, 0.2], 0.05, BILA),
    kvadr(1.8, 1.05, 0.05, 0, 3.4, 0, BILA), kvadr(0.62, 0.06, 0.02, 0, 3.55, -0.04, '#c0392b'), kvadr(0.62, 0.06, 0.02, 0, 3.15, -0.04, '#c0392b'), ...[-0.28, 0.28].map((x) => kvadr(0.06, 0.42, 0.02, x, 3.35, -0.04, '#c0392b')),
    barva(new THREE.TorusGeometry(0.23, 0.025, 4, 12).rotateX(Math.PI / 2).translate(0, 3.05, -0.32), '#d9532c'), barva(new THREE.CylinderGeometry(0.22, 0.13, 0.4, 8, 1, true).translate(0, 2.84, -0.32), '#e9ebe8')),
  // Vysoká ochranná síť: díl 5 m široký a 5 m vysoký
  vysokaSit: () => slep(...[-2.5, 2.5].map((x) => kvadr(0.1, 5.1, 0.1, x, 2.5, 0, SED)), ...[0.1, 2.5, 5].map((y) => kvadr(5, 0.05, 0.05, 0, y, 0, SED)), ...Array.from({ length: 9 }, (_, i) => kvadr(0.014, 4.9, 0.014, -2 + i * 0.5, 2.55, 0, '#8fa19b')), ...[0.7, 1.3, 1.9, 3.1, 3.7, 4.3].map((y) => kvadr(5, 0.014, 0.014, 0, y, 0, '#8fa19b'))),
  // Krytá lavička střídajících, otevřená k −z
  stridacka: () => slep(kvadr(4.6, 0.1, 1.5, 0, 0.05, 0.1, '#a9a69d'), kvadr(4.6, 1.9, 0.05, 0, 1.0, 0.8, '#a7b1b0'), kvadr(4.7, 0.05, 1.5, 0, 1.98, 0.1, '#b9c3c2'), ...[-2.3, 2.3].flatMap((x) => [kvadr(0.05, 1.9, 1.4, x, 1.0, 0.1, '#a7b1b0'), kvadr(0.08, 2, 0.08, x, 1, -0.62, SED)]), kvadr(4.3, 0.07, 0.4, 0, 0.5, 0.45, '#8a6240'), ...[-1.6, 0, 1.6].map((x) => kvadr(0.08, 0.45, 0.35, x, 0.25, 0.45, SED))),
  // Vysoký živý plot z tújí kolem oválu
  vysokyZivak: () => slep(barva(new THREE.BoxGeometry(3.4, 3.4, 1.5).translate(0, 1.6, 0), '#3f5735'), ...[-1.25, -0.4, 0.45, 1.3].map((x, i) => barva(new THREE.ConeGeometry(0.62, 1.7, 5).rotateY(i).translate(x, 3.7 + (i % 3) * 0.18, 0), i % 2 ? '#486340' : '#38502f'))),
  pletivo: () => slep(kvadr(0.06, 1.75, 0.06, -1.25, 0.85, 0, '#2c5a43'), ...[0.12, 0.85, 1.6].map((y) => kvadr(2.5, 0.025, 0.025, 0, y, 0, '#3d7257')), ...[0, 1, 2, 3].flatMap((i) => [tyc([-1.25 + i * 0.62, 0.12, 0], [-0.62 + i * 0.62, 1.6, 0], 0.009, '#5b8570'), tyc([-0.62 + i * 0.62, 0.12, 0], [-1.25 + i * 0.62, 1.6, 0], 0.009, '#5b8570')])),
  brankaZelena: () => slep(...[-1.25, 1.25].map((x) => kvadr(0.07, 1.8, 0.07, x, 0.9, 0, '#2c5a43')), kvadr(2.5, 0.06, 0.06, 0, 1.75, 0, '#2c5a43'), kvadr(2.5, 0.85, 0.03, 0, 0.55, 0, '#5d8f86'), kvadr(2.5, 0.5, 0.03, 0, 1.45, 0, '#dfe4e0')),
  // Věci u haly: řada modrých sedaček, plechový domek, sudy
  sedackyModre: () => slep(kvadr(3.6, 0.06, 0.3, 0, 0.4, 0, '#7a7f80'), ...[-1.5, 0, 1.5].map((x) => kvadr(0.07, 0.4, 0.4, x, 0.2, 0, '#7a7f80')), ...Array.from({ length: 7 }, (_, i) => -1.56 + i * 0.52).flatMap((x) => [kvadr(0.44, 0.07, 0.42, x, 0.47, 0, '#2350b8'), kvadr(0.44, 0.42, 0.06, x, 0.7, 0.2, '#2a5cc9')])),
  plechovyDomek: () => slep(kvadr(2.7, 1.75, 1.9, 0, 0.87, 0, '#2f6b4d'), barva(new THREE.CylinderGeometry(1.42, 1.42, 2.9, 3).rotateZ(Math.PI / 2).rotateX(Math.PI).scale(1, 0.2, 0.82).translate(0, 1.88, 0), '#c5ccc6'), kvadr(1.2, 1.6, 0.04, 0.3, 0.86, -0.96, '#e4e6df'), kvadr(0.03, 1.6, 0.05, 0.3, 0.86, -0.97, '#a9aea8'), ...[-1.1, -0.8, -0.5].map((x) => kvadr(0.03, 1.6, 0.03, x, 0.86, -0.96, '#275a41'))),
  sudyZelene: () => slep(valec(0.32, 0.32, 0.95, 0, 9, '#2f8a5a').translate(-0.36, 0, 0), valec(0.32, 0.32, 0.95, 0, 9, '#2b7d52').translate(0.36, 0, 0.05)),
  cervenyNizky: () => slep(...[0.2, 1.0].map((y) => kvadr(2.5, 0.06, 0.05, 0, y, 0, '#8f2b2a')), kvadr(0.09, 1.3, 0.09, -1.25, 0.65, 0, '#8f2b2a'), ...Array.from({ length: 9 }, (_, i) => kvadr(0.09, 1.0, 0.03, -1.0 + i * 0.25, 0.65, -0.04, '#a5302f'))),
};
export const SPORT_PREKAZKY: Record<string, [number, number, number]> = {
  kosBasket: [1.1, 1.2, 1.2], vysokaSit: [5, 5, 0.12], stridacka: [4.7, 2, 0.2], vysokyZivak: [3.4, 4, 1.5], pletivo: [2.5, 1.75, 0.1], brankaZelena: [2.5, 1.8, 0.1], sedackyModre: [3.6, 0.8, 0.5], plechovyDomek: [2.7, 2, 1.9], sudyZelene: [1.3, 1, 0.65], cervenyNizky: [2.5, 1.3, 0.12],
};
