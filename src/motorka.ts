// Jezdec na motorce: helma, oblečení a motorka s jezdcem v jednom kuse.
import * as THREE from 'three';
import { Postava, OBLEK, type Vzhled } from './postava';
import { modelMotorky } from './stroje';
import { barva, dil, kvadr, slep, vJednom } from './tvary';

// Helma na motorku: skořepina, kšilt, brýle a chránič brady. Sedí na hlavě v souřadnicích trupu.
export const tvarHelmy = (hex: string, druha = '#26282b') => slep(barva(new THREE.IcosahedronGeometry(0.265, 2).scale(1, 1, 1.05).translate(0, 0.94, 0.03), hex), kvadr(0.3, 0.1, 0.06, 0, 0.9, -0.235, druha), kvadr(0.25, 0.1, 0.14, 0, 0.77, -0.21, hex), barva(new THREE.BoxGeometry(0.32, 0.03, 0.24).rotateX(0.18).translate(0, 1.07, -0.3), druha), kvadr(0.07, 0.03, 0.42, 0, 1.2, 0.03, druha));
export const PRILBA = (o: Partial<Vzhled>): Vzhled => ({ ...OBLEK, batoh: null, triko: 'dres', boty: '#2b2d31', ...o });
// Motorka i s jezdcem slepená do jednoho kusu, aby jich telefon nakreslil víc naráz.
export function jezdecNaMotorce(lak: string, druha: string, o: Partial<Vzhled>) {
  const m = modelMotorky(lak, druha, true), p = new Postava(PRILBA(o)), h = dil(tvarHelmy(lak, o.barva2)), g = new THREE.Group(); p.naHlavu(h); p.naMotorce(m.skupina, 0, 0); g.add(m.skupina, p.telo); const tvar = vJednom(g); p.odeber(); return dil(tvar);
}
