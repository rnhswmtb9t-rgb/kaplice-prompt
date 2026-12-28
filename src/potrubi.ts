// Stříbrné potrubí na sloupech, které vede nad Českobudějovickou (fotka 9524). Trasa je v data/potrubi.json: [východ, sever, výška nad zemí].
import * as THREE from 'three';
import trasa from '../data/potrubi.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva, pevny, kvadr, slep } from './tvary';

const PLECH = '#b4babd', SVAR = '#9aa1a5', SLOUP = '#a7adb0';

export class Potrubi {
  readonly sit: THREE.Mesh;
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const kusy: THREE.BufferGeometry[] = [], osa = new THREE.Vector3(0, 1, 0), r = trasa.polomer;
    const body = trasa.body.map(([x, sever, v]) => new THREE.Vector3(x, mapa.vyska(x, -sever) + v, -sever));
    const valec = (a: THREE.Vector3, b: THREE.Vector3, pol: number, hex: string, hran = 8) => {
      const d = b.clone().sub(a), g = new THREE.CylinderGeometry(pol, pol, d.length(), hran, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(osa, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return barva(g, hex);
    };
    body.forEach((b, i) => {
      kusy.push(barva(new THREE.IcosahedronGeometry(r * 1.02, 1).translate(b.x, b.y, b.z), PLECH));      // koleno
      const a = body[i - 1]; if (!a) return;
      kusy.push(valec(a, b, r, PLECH));
      const L = a.distanceTo(b), smer = b.clone().sub(a).normalize();
      for (let s = 4; s < L - 1; s += 4) { const p = a.clone().addScaledVector(smer, s); kusy.push(valec(p, p.clone().addScaledVector(smer, 0.12), r * 1.05, SVAR)); }
    });
    // Sloupy s betonovou patkou. Do pevných věcí se počítá jen sloup, pod trubkou se dá volně projít.
    trasa.sloupy.forEach(([x, sever, v], i) => {
      const y = mapa.vyska(x, -sever), h = v - r;
      kusy.push(kvadr(0.34, h + 0.6, 0.34, x, y + h / 2 - 0.3, -sever, SLOUP), kvadr(0.9, 0.5, 0.9, x, y + 0.1, -sever, '#8f8f8a'), kvadr(1.1, 0.12, 1.1, x, y + h - 0.02, -sever, SLOUP));
      fyzika.zaparkuj(`potrubi-${i}`, { x, y, z: -sever, uhel: 0, sirka: 0.9, vyska: h, delka: 0.9 }, false);
    });
    this.sit = pevny(slep(...kusy)); this.sit.castShadow = true;
  }
}
