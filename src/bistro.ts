// Bistro U DVOU M zvenku: markýza a tabule u dveří. Vnitřek je v bistro-uvnitr.ts, kino v kino.ts. Vymyšlené, ve skutečnosti tam nestojí.
// Souřadnice: s = metry podél zdi od rohu, ven = metry od zdi.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva, dil, kvadr, slep, tyc } from './tvary';

const ROH = { x: -241.14, z: 137.23 }, U = 2.218, PODEL = { x: Math.cos(U), z: -Math.sin(U) }, VEN = { x: Math.sin(U), z: Math.cos(U) };
const ZELENA = '#2f7d6b', KREM = '#f6eedb', DREVO = '#9a6b43', KOV = '#3a3d42';
export const uBistra = (s: number, ven: number) => ({ x: ROH.x + PODEL.x * s + VEN.x * ven, z: ROH.z + PODEL.z * s + VEN.z * ven });
type G = THREE.BufferGeometry;

export const vozik = () => slep(kvadr(1, 0.7, 0.7, 0, 0.65, 0, '#c8402f'), kvadr(1.04, 0.06, 0.74, 0, 1.02, 0, KREM), ...[[-0.46, -0.31], [0.46, -0.31], [-0.46, 0.31], [0.46, 0.31]].map(([x, z]) => tyc([x, 1.02, z], [x, 1.8, z], 0.025, '#d9b36a')), kvadr(1.1, 0.12, 0.8, 0, 1.86, 0, '#c8402f'), kvadr(0.7, 0.1, 0.5, 0, 1.96, 0, KREM),
  ...Array.from({ length: 26 }, (_, i) => barva(new THREE.IcosahedronGeometry(0.085, 0).translate(((i * 7) % 11 - 5) * 0.078, 1.11 + ((i * 5) % 4) * 0.07, ((i * 3) % 7 - 3) * 0.08), i % 3 ? '#fbf3d2' : '#f2d98a')), ...[-0.56, 0.56].map((x) => barva(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12).rotateZ(Math.PI / 2).translate(x, 0.28, 0.1), KOV)));
const tabule = () => slep(...[1, -1].map((s) => { const k = slep(kvadr(0.66, 1.05, 0.04, 0, 0.55, 0, DREVO), kvadr(0.56, 0.86, 0.02, 0, 0.6, 0.025, '#26302c'), ...[0.92, 0.76, 0.66, 0.56, 0.4].map((y, i) => kvadr(i ? 0.4 - (i % 2) * 0.1 : 0.3, i ? 0.03 : 0.06, 0.01, 0, y, 0.04, i ? '#dcdccf' : '#f0c23a'))); return k.rotateX(-0.18).translate(0, 0, 0.12).rotateY(s < 0 ? Math.PI : 0); }));

export class Bistro {
  readonly skupina = new THREE.Group();
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const kusy: G[] = [], na = (g: G, s: number, ven: number, otoc = 0, prekazka?: [number, number, number]) => {
      const p = uBistra(s, ven), y = mapa.vyska(p.x, p.z), m = new THREE.Matrix4().makeRotationY(U + otoc).setPosition(p.x, y, p.z); kusy.push(g.applyMatrix4(m));
      if (prekazka) { const b = new THREE.BoxGeometry(...prekazka).translate(0, prekazka[1] / 2, 0).applyMatrix4(m); fyzika.pridejTvar(b.getAttribute('position').array as Float32Array, Uint32Array.from(b.getIndex()!.array)); }
    };
    // Pruhovaná markýza nad výlohami
    const od = 4.2, siroka = 6.9, pruhu = 14, w = siroka / pruhu, p = uBistra(od, 0), y = 8.95;
    const strecha = Array.from({ length: pruhu }, (_, i) => { const hex = i % 2 ? KREM : ZELENA; return slep(barva(new THREE.BoxGeometry(w, 0.05, 1.7).rotateX(0.3).translate((i + 0.5) * w, 0, 0.86), hex), kvadr(w, 0.24, 0.03, (i + 0.5) * w, -0.36, 1.68, hex)); });
    kusy.push(slep(...strecha, tyc([0.05, -0.3, 1.62], [0.05, -0.75, 0.05], 0.025, KOV), tyc([siroka - 0.05, -0.3, 1.62], [siroka - 0.05, -0.75, 0.05], 0.025, KOV)).applyMatrix4(new THREE.Matrix4().makeRotationY(U).setPosition(p.x, y, p.z)));
    na(tabule(), 9.9, 2.6, -0.3, [0.7, 1.05, 0.5]);
    this.skupina.add(dil(slep(...kusy)));
  }
  obnov(oko: { x: number; z: number }) { this.skupina.visible = Math.hypot(oko.x - ROH.x, oko.z - ROH.z) < 170; }
}
