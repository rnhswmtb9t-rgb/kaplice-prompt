// Dřevěné skokánky. Kde stojí, je v data/skokanky.json (x, z, směr nájezdu).
import * as THREE from 'three';
import seznam from '../data/skokanky.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { dil, skokanek, slep } from './tvary';

export function postavSkokanky(mapa: Mapa, fyzika: Fyzika): THREE.Object3D {
  const kusy: THREE.BufferGeometry[] = [], { fyz, tvar } = skokanek(), m = new THREE.Matrix4();
  for (const s of seznam as { x: number; z: number; uhel: number }[]) {
    const c = Math.cos(s.uhel), n = Math.sin(s.uhel), nahore = mapa.vyska(s.x - n * 2.6, s.z - c * 2.6), dole = mapa.vyska(s.x + n * 2.6, s.z + c * 2.6);
    m.makeRotationFromEuler(new THREE.Euler(Math.atan2(nahore - dole, 5.2), s.uhel, 0, 'YXZ')).setPosition(s.x, (nahore + dole) / 2, s.z);
    kusy.push(tvar.clone().applyMatrix4(m)); const g = fyz.clone().applyMatrix4(m);
    fyzika.pridejTvar(g.getAttribute('position').array as Float32Array, Uint32Array.from(g.getIndex()!.array));
  }
  return kusy.length ? dil(slep(...kusy)) : new THREE.Group();
}
