// Kolo a terénní motorka z Blenderu (nastroje/blender/kola.py). Předek míří k −z, řídítka, kola a kliky se hýbou zvlášť.
import * as THREE from 'three';
import type { Modely } from './modely';
import { barva, dil, kvadr, slep, tyc, type Model } from './tvary';

let M: Modely = {};
export const nastavStroje = (m: Modely) => { M = m; };

// Vezme kus z Blenderu a nabarví ho: bílé lesklé plochy hlavním lakem, růžové druhou barvou.
function kus(jmeno: string, lehke: boolean, lak: string, druha: string) {
  const g = (M[lehke && M[`${jmeno}-m`] ? `${jmeno}-m` : jmeno]).clone(), c = g.getAttribute('color') as THREE.BufferAttribute, a = (c.array as Uint8Array).slice(), cisla = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), L = cisla(lak), D = cisla(druha);
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] > 250 && a[i + 1] < 5 && a[i + 2] > 250) for (let k = 0; k < 3; k++) a[i + k] = D[k];
    else if (a[i + 3] > 220 && a[i + 3] < 240 && a[i] === a[i + 1] && a[i] === a[i + 2] && a[i] > 140) for (let k = 0; k < 3; k++) a[i + k] = a[i + k] * L[k] / 255;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 4, true)); g.deleteAttribute('uv'); return g;
}
// Předek se otáčí kolem šikmé osy vidlice, která prochází středem předního kola.
function predek(tvar: THREE.BufferGeometry, y: number, z: number, sklon: number, kolo: THREE.Mesh) {
  const osa = new THREE.Group(), toci = new THREE.Group(); osa.position.set(0, y, z); osa.rotation.x = sklon;
  toci.add(dil(tvar.translate(0, -y, -z).rotateX(-sklon)), kolo); osa.add(toci); return { osa, toci };
}
export function modelMotorky(lak = '#f07f1a', druha = '#23262b', lehke = false): Model {
  const skupina = new THREE.Group(), k = (j: string) => kus(j, lehke, lak, druha), kolo = k('motorka-kolo'), vpredu = dil(kolo), vzadu = dil(kolo), p = predek(k('motorka-predek'), 0.36, -0.79, 0.385, vpredu);
  vzadu.position.set(0, 0.36, 0.72); const telo = dil(k('motorka')); skupina.add(telo, vzadu, p.osa); return { skupina, telo, kola: [vpredu, vzadu], riditka: [p.toci] };
}
const blatnik = (z: number, ram: string) => [1, -1].map((s) => barva(new THREE.CylinderGeometry(0.375, 0.375, 0.07, 16, 1, true, z < 0 ? -0.35 : -0.9, 2.5).scale(s, 1, 1).rotateZ(Math.PI / 2).translate(0, 0.34, z), ram));
export function modelKola(ram = '#d8483a', dily: string[] = [], lehke = false): Model {
  const skupina = new THREE.Group(), k = (j: string) => kus(j, lehke, ram, ram), ma = (d: string) => dily.includes(d);
  const zadek = [...(ma('blatniky') ? blatnik(0.52, ram) : []), ...(ma('vlajka') ? [tyc([0.05, 0.4, 0.56], [0.05, 1.75, 0.66], 0.01, '#e8e4d6'), kvadr(0.015, 0.2, 0.3, 0.05, 1.63, 0.81, '#f0862f'), kvadr(0.02, 0.07, 0.3, 0.05, 1.63, 0.81, '#fff6d8')] : [])];
  const vpred = [...(ma('blatniky') ? blatnik(-0.56, ram) : []),
    ...(ma('kosik') ? [kvadr(0.36, 0.03, 0.26, 0, 0.86, -0.62, '#a8744a'), ...[-0.17, 0.17].map((x) => kvadr(0.02, 0.22, 0.26, x, 0.96, -0.62, '#b98a55')), ...[-0.12, 0.12].map((z) => kvadr(0.36, 0.22, 0.02, 0, 0.96, -0.62 + z, '#c99a62')), barva(new THREE.IcosahedronGeometry(0.07, 1).translate(0.06, 0.96, -0.6), '#7faf4a')] : []),
    ...(ma('zvonek') ? [barva(new THREE.SphereGeometry(0.03, 10, 6, 0, Math.PI * 2, 0, 1.6).translate(0.12, 1.05, -0.35), '#f0c545'), barva(new THREE.IcosahedronGeometry(0.009, 0).translate(0.12, 1.083, -0.35), '#c8402f')] : [])];
  const kolo = k('kolo-kolo'), vpredu = dil(kolo), vzadu = dil(kolo), kliky = dil(k('kolo-kliky')), p = predek(slep(k('kolo-predek'), ...vpred), 0.34, -0.56, 0.294, vpredu), telo = dil(slep(k('kolo-ram'), ...zadek));
  vzadu.position.set(0, 0.34, 0.52); kliky.position.set(0, 0.36, 0.05); skupina.add(telo, vzadu, kliky, p.osa); return { skupina, telo, kliky, kola: [vpredu, vzadu], riditka: [p.toci] };
}

// Věci na ulici z Blenderu (nastroje/blender/veci.py). Autobus má zeleně označený pruh, ten se přebarví; kontejner má i modře označené víko.
export function vecZBlenderu(jmeno: string, pruh?: string, druha = pruh) {
  const g = M[`v-${jmeno}`].clone(), c = (g.getAttribute('color').array as Uint8Array).slice(), cisla = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (pruh) for (const [kanal, P] of [[1, cisla(pruh)], [2, cisla(druha!)]] as const) for (let i = 0; i < c.length; i += 4) if (c[i] < 3 && c[i + 3 - kanal] < 3 && c[i + kanal] > 110) { const s = c[i + kanal] / 255; for (let k = 0; k < 3; k++) c[i + k] = P[k] * s; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.deleteAttribute('uv'); return g;
}
