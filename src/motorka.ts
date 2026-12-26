// Terénní motorka: hráčova i jezdců. Předek míří k −z. Barvy a tvar jsou vymyšlené.
import * as THREE from 'three';
import { Postava, OBLEK, type Vzhled } from './postava';
import { barva, dil, kvadr, slep, tyc, vJednom, type Model } from './tvary';

const zuz = (s: number, v: number, h: number, kx: number, x: number, y: number, z: number, naklon: number, hex: string) => {
  const g = new THREE.BoxGeometry(s, v, h), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setX(i, p.getX(i) * kx); return barva(g.rotateX(naklon).translate(x, y, z), hex);
};
export function modelMotorky(lak = '#f07f1a', druha = '#23262b'): Model {
  const skupina = new THREE.Group(), kola: THREE.Object3D[] = [], KOV = '#9aa0a5', CERNA = '#26282b';
  skupina.add(dil(slep(
    kvadr(0.26, 0.34, 0.4, 0, 0.5, 0.02, '#4a4e53'), kvadr(0.3, 0.06, 0.42, 0, 0.32, 0.02, KOV), tyc([0.17, 0.42, -0.1], [0.19, 0.62, 0.72], 0.05, KOV),      // motor a výfuk
    zuz(0.32, 0.26, 0.5, 0.72, 0, 0.83, -0.18, -0.12, lak), ...[-1, 1].map((s) => zuz(0.05, 0.36, 0.42, 1, s * 0.19, 0.68, -0.32, 0.25, lak)), ...[-1, 1].map((s) => kvadr(0.03, 0.12, 0.2, s * 0.215, 0.7, -0.3, '#f4f1e6')),      // nádrž a boční kryty
    zuz(0.24, 0.08, 0.78, 0.8, 0, 0.93, 0.32, 0.06, druha), zuz(0.2, 0.05, 0.5, 1.2, 0, 0.93, 0.86, 0.32, lak), kvadr(0.16, 0.2, 0.03, 0, 0.86, 0.72, '#f4f1e6'),      // sedlo a zadní blatník
    zuz(0.2, 0.04, 0.72, 0.7, 0, 0.84, -0.86, 0.12, lak), kvadr(0.24, 0.24, 0.05, 0, 1.0, -0.66, '#f4f1e6'), kvadr(0.12, 0.1, 0.03, 0, 1.02, -0.69, '#fff3cf', true),      // přední blatník, číslo a světlo
    ...[-1, 1].flatMap((s) => [tyc([s * 0.09, 0.36, -0.79], [s * 0.09, 1.08, -0.5], 0.03, KOV), tyc([s * 0.09, 0.36, 0.72], [s * 0.07, 0.48, 0.12], 0.028, KOV), tyc([s * 0.06, 1.1, -0.48], [s * 0.4, 1.16, -0.4], 0.02, CERNA)]),
    tyc([0, 0.62, 0.3], [0, 0.86, 0.36], 0.03, '#c8402f'), kvadr(0.44, 0.03, 0.09, 0, 0.36, 0.1, KOV))));
  const kolo = slep(barva(new THREE.TorusGeometry(0.29, 0.07, 5, 14).rotateY(Math.PI / 2), CERNA), kvadr(0.03, 0.5, 0.025, 0, 0, 0, KOV), kvadr(0.03, 0.025, 0.5, 0, 0, 0, KOV), ...Array.from({ length: 12 }, (_, i) => barva(new THREE.BoxGeometry(0.13, 0.05, 0.05).translate(0, 0.355, 0).rotateX(i * Math.PI / 6), CERNA)));
  for (const z of [-0.79, 0.72]) { const k = dil(kolo); k.position.set(0, 0.36, z); skupina.add(k); kola.push(k); }
  return { skupina, kola, riditka: [] };
}
// Helma na motorku: skořepina, kšilt, brýle a chránič brady. Sedí na hlavě v souřadnicích trupu.
export const tvarHelmy = (hex: string, druha = '#26282b') => slep(barva(new THREE.IcosahedronGeometry(0.265, 2).scale(1, 1, 1.05).translate(0, 0.94, 0.03), hex), kvadr(0.3, 0.1, 0.06, 0, 0.9, -0.235, druha), kvadr(0.25, 0.1, 0.14, 0, 0.77, -0.21, hex), barva(new THREE.BoxGeometry(0.32, 0.03, 0.24).rotateX(0.18).translate(0, 1.07, -0.3), druha), kvadr(0.07, 0.03, 0.42, 0, 1.2, 0.03, druha));
export const PRILBA = (o: Partial<Vzhled>): Vzhled => ({ ...OBLEK, batoh: null, triko: 'dres', boty: '#2b2d31', ...o });
// Motorka i s jezdcem slepená do jednoho kusu, aby jich telefon nakreslil víc naráz.
export function jezdecNaMotorce(lak: string, druha: string, o: Partial<Vzhled>) {
  const m = modelMotorky(lak, druha), p = new Postava(PRILBA(o)), h = dil(tvarHelmy(lak, o.barva2)), g = new THREE.Group(); p.trup.add(h); p.naMotorce(m.skupina, 0, 0); g.add(m.skupina, p.telo); const tvar = vJednom(g); p.odeber(); return dil(tvar);
}
