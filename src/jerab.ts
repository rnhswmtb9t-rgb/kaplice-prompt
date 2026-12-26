// Stavební jeřáb na staveništi za poliklinikou. Věž stojí, rameno s nákladem se pomalu otáčí tam a zpátky.
import * as THREE from 'three';
import veci from '../data/mista-veci.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { dil, kvadr, slep, tyc } from './tvary';

const ZLUTA = '#e3b41f', SEDA = '#8d9296', DOHLED = 900;

// Příhradový nosník od a do b podél osy: čtyři tyče a mezi nimi šikmé výztuhy.
function mriz(bod: (t: number, i: number) => number[], dilku: number) {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) { g.push(tyc(bod(0, i), bod(1, i), 0.07, ZLUTA)); for (let k = 0; k < dilku; k++) g.push(tyc(bod(k / dilku, (i + k) % 4), bod((k + 1) / dilku, (i + k + 1) % 4), 0.035, ZLUTA)); }
  return g;
}

export class Jerab {
  readonly skupina = new THREE.Group(); private rameno: THREE.Mesh; private cas = 0; private x: number; private z: number; private smer: number; private kyv: number;
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const { x, sever, vyska: V, delka: L, smer, kyv } = veci.jerab; this.x = x; this.z = -sever; this.smer = smer; this.kyv = kyv;
    const y = mapa.vyska(x, -sever), r = 0.7, roh = [[-r, -r], [r, -r], [r, r], [-r, r]];
    const vez = dil(slep(...mriz((t, i) => [roh[i][0], 0.6 + t * (V - 0.6), roh[i][1]], 14), kvadr(4.4, 0.35, 4.4, 0, 0.1, 0, '#a8a59c'), ...[-1.5, 1.5].flatMap((a) => [kvadr(1.1, 1.5, 3.2, a, 1, 0, '#b9b6ae')])));
    this.rameno = dil(slep(
      ...mriz((t, i) => [[-0.55, 0.55, 0, 0][i], [0, 0, 1.0, 1.0][i] * (1 - t * 0.35), -0.6 - t * L], 12),
      ...mriz((t, i) => [[-0.55, 0.55, 0.55, -0.55][i], [0, 0, 0.5, 0.5][i], 0.6 + t * 8], 4),
      kvadr(1.7, 0.4, 1.7, 0, -0.1, 0, SEDA), kvadr(1.1, 1.9, 1.3, 1.1, -0.5, -0.7, '#f1f0ea'), kvadr(1.12, 0.9, 1.0, 1.1, -0.3, -0.92, '#3c5566'), kvadr(1.7, 1.5, 1.9, 0, -0.3, 7.6, '#a8a59c'),
      tyc([0, 0, 0], [0, 5, 0], 0.12, ZLUTA), tyc([0, 5, 0], [0, 0.95, -L * 0.62], 0.04, SEDA), tyc([0, 5, 0], [0, 0.5, 7.4], 0.04, SEDA), kvadr(0.3, 0.3, 0.3, 0, 5.1, 0, '#ff4a3a', true), kvadr(0.24, 0.24, 0.24, 0, 0.9, -L - 0.5, '#ff4a3a', true),
      // Kočka, lano a paleta s cihlami
      kvadr(0.9, 0.3, 1.1, 0, -0.2, -L * 0.7, SEDA), tyc([0, -0.2, -L * 0.7], [0, -V * 0.42, -L * 0.7], 0.035, '#3a3d40'), ...[-0.7, 0.7].map((a) => tyc([0, -V * 0.42, -L * 0.7], [a, -V * 0.42 - 1.4, -L * 0.7], 0.025, '#3a3d40')), kvadr(1.6, 0.9, 1.2, 0, -V * 0.42 - 1.85, -L * 0.7, '#b5573c'), kvadr(1.7, 0.14, 1.3, 0, -V * 0.42 - 2.37, -L * 0.7, '#c79a5c'),
    ));
    this.rameno.position.y = V + 0.2; this.skupina.add(vez, this.rameno); this.skupina.position.set(x, y, -sever);
    fyzika.zaparkuj('jerab', { x, y, z: -sever, uhel: 0, sirka: 4.4, vyska: 1.8, delka: 4.4 }); fyzika.zaparkuj('jerab-vez', { x, y, z: -sever, uhel: 0, sirka: 1.4, vyska: V, delka: 1.4 });
  }
  obnov(dt: number, oko: THREE.Vector3) {
    this.skupina.visible = Math.hypot(oko.x - this.x, oko.z - this.z) < DOHLED; this.cas += dt;
    this.rameno.rotation.y = this.smer + this.kyv * Math.sin(this.cas * 0.07);
  }
}
