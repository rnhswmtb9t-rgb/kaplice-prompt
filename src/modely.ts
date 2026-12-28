// Načte modely vyrobené v Blenderu. Čísla jsou v souboru uložená úsporně, grafická karta si je sama převede.
import * as THREE from 'three';
import url from '../data/vzhled/modely.bin?url';

export type Modely = Record<string, THREE.BufferGeometry>;
interface Zapis { n: number; t: number; mer: number; umer: number; od: number[] }

export async function nactiModely(): Promise<Modely> {
  const o = await fetch(url); if (!o.ok) throw new Error('Modely se nestáhly');
  const b = await o.arrayBuffer(), h = new DataView(b).getUint32(0, true), zacatek = 4 + h, ven: Modely = {};
  for (const [jmeno, z] of Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))) as Record<string, Zapis>)) {
    const g = new THREE.BufferGeometry(), v = new Int16Array(b, zacatek + z.od[0], z.n * 3), body = new Float32Array(z.n * 3); for (let i = 0; i < body.length; i++) body[i] = v[i] / 32767 * z.mer;
    const u = new Int16Array(b, zacatek + z.od[2], z.n * 2), uv = new Float32Array(z.n * 2); for (let i = 0; i < uv.length; i++) uv[i] = u[i] / 32767 * z.umer;
    g.setAttribute('position', new THREE.BufferAttribute(body, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, zacatek + z.od[1], z.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, zacatek + z.od[3], z.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, zacatek + z.od[4], z.t), 1)); ven[jmeno] = g;
  }
  return ven;
}
