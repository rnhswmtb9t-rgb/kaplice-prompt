// Stavebnice low-poly modelů: jednoduché tvary, obarvené a slepené do jednoho kusu (aby je telefon nakreslil naráz).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIRY, tvarAuta, tvarKola, type TypAuta } from './auta';
import { ocaruj } from './svetlo';

// Obarví tvar jednou barvou. sviti = v noci září.
export function barva(g: THREE.BufferGeometry, hex: string, sviti = false) {
  const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute('position').count, c = new Uint8Array(n * 4), h = parseInt(hex.slice(1), 16);
  for (let i = 0; i < n; i++) c.set([h >> 16, (h >> 8) & 255, h & 255, sviti ? 0 : 255], i * 4);
  o.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); o.deleteAttribute('uv'); o.deleteAttribute('normal');
  return o;
}
// Slepí víc tvarů do jednoho. Když má některý zapsané natočení ploch (modely z Blenderu), ostatním se dopočítá.
export function slep(...g: THREE.BufferGeometry[]) {
  if (!g.some((x) => x.getAttribute('normal'))) return mergeGeometries(g);
  return mergeGeometries(g.map((x) => {
    const o = x.index ? x.toNonIndexed() : x.clone(); for (const a of Object.keys(o.attributes)) if (!['position', 'color', 'normal'].includes(a)) o.deleteAttribute(a);
    if (!o.getAttribute('normal')) o.computeVertexNormals(); const n = o.getAttribute('normal'), q = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) { q[i * 4] = Math.round(n.getX(i) * 127); q[i * 4 + 1] = Math.round(n.getY(i) * 127); q[i * 4 + 2] = Math.round(n.getZ(i) * 127); }
    o.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); return o;
  }));
}
// Když se staví místnost, dostanou krabice zkosené hrany a kulaté věci víc dílků, protože jsou vidět zblízka.
export const zblizka = { ano: false };
export function zkoseny(s: number, v: number, h: number) {
  const a = [s / 2, v / 2, h / 2], t = Math.min(0.018, Math.min(s, v, h) * 0.22), P: number[] = [], bod = (o: number, x: number[]) => { const q = x.map((n, i) => n * (a[i] - (i === o ? 0 : t))); return q; }, tri = (...b: number[][]) => P.push(...b.flat()), ctyr = (p: number[], q: number[], r: number[], w: number[]) => tri(p, q, r, p, r, w);
  for (let o = 0; o < 3; o++) for (const z of [-1, 1]) { const u = (o + 1) % 3, w = (o + 2) % 3, B = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => { const x = [0, 0, 0]; x[o] = z; x[u] = m; x[w] = n; return bod(o, x); }); if (z > 0) ctyr(B[0], B[1], B[2], B[3]); else ctyr(B[0], B[3], B[2], B[1]); }
  for (let o = 0; o < 3; o++) for (const m of [-1, 1]) for (const n of [-1, 1]) { const u = (o + 1) % 3, w = (o + 2) % 3, X = (k: number) => { const x = [0, 0, 0]; x[o] = k; x[u] = m; x[w] = n; return x; }, B = [bod(u, X(-1)), bod(u, X(1)), bod(w, X(1)), bod(w, X(-1))]; if (m * n > 0) ctyr(B[0], B[1], B[2], B[3]); else ctyr(B[0], B[3], B[2], B[1]); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const q = [x, y, z], B = [bod(0, q), bod(1, q), bod(2, q)]; if (x * y * z > 0) tri(B[0], B[1], B[2]); else tri(B[0], B[2], B[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return g;
}
export const kvadr = (s: number, v: number, h: number, x: number, y: number, z: number, hex: string, sviti = false) => barva((zblizka.ano && Math.min(s, v, h) > 0.024 && Math.max(s, v, h) > 0.2 ? zkoseny(s, v, h) : new THREE.BoxGeometry(s, v, h)).translate(x, y, z), hex, sviti);
// Kvádr, který se nahoru zužuje (kabina auta).
const zuzeny = (s: number, v: number, h: number, kx: number, kz: number, y: number, z: number, hex: string) => {
  const g = new THREE.BoxGeometry(s, v, h), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * kx, p.getY(i), p.getZ(i) * kz);
  return barva(g.translate(0, y, z), hex);
};
export const tyc = (a: number[], b: number[], r: number, hex: string) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), zblizka.ano ? 9 : 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return barva(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
};

const latka = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); ocaruj(latka, 'dil');
// Postavy a další oblé věci mají u každého bodu zapsáno, kam se plocha natáčí, a kreslí se hladce.
export const hladka = new THREE.MeshLambertMaterial({ vertexColors: true }); ocaruj(hladka, 'dil');
export function dil(g: THREE.BufferGeometry) { const m = new THREE.Mesh(g, g.getAttribute('normal') ? hladka : latka); m.castShadow = m.receiveShadow = true; return m; }

// Věci, které se nikdy nehnou z místa (lavičky, ploty, kašna): navíc mají na sobě kresbu kamene, dřeva nebo omítky.
const pevna = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), pevnaHladka = new THREE.MeshLambertMaterial({ vertexColors: true }); ocaruj(pevna, 'pevne'); ocaruj(pevnaHladka, 'pevne');
export function pevny(g: THREE.BufferGeometry) { const m = dil(g); m.material = g.getAttribute('normal') ? pevnaHladka : pevna; return m; }

export const popelnice = () => slep(zuzeny(0.52, 0.95, 0.6, 1.12, 1.12, 0.52, 0, '#3f5b48'), kvadr(0.64, 0.08, 0.74, 0, 1.03, 0, '#33493b'), kvadr(0.56, 0.16, 0.12, 0, 0.1, 0.28, '#23272a'));

export interface Model { skupina: THREE.Group; kola: THREE.Object3D[]; riditka: THREE.Object3D[]; telo: THREE.Object3D; kliky?: THREE.Object3D }

// Vymyšlené autíčko z Blenderu. Předek míří k −z.
export function modelAuta(lak = '#4d97b8', typ: TypAuta = 'hatch'): Model {
  const skupina = new THREE.Group(), kola: THREE.Object3D[] = [], riditka: THREE.Object3D[] = [], q = MIRY[typ], telo = dil(tvarAuta(typ, lak)); skupina.add(telo);
  for (const z of q.z) for (const s of [-1, 1]) { const o = new THREE.Group(), k = dil(tvarKola(s < 0, q.r / 0.33)); o.position.set(s * q.x, q.r, z); o.add(k); skupina.add(o); kola.push(k); if (z < 0) riditka.push(o); }
  return { skupina, kola, riditka, telo };
}

// Dřevěný skokánek: nájezd k −z. Vrací i trojúhelníky pro fyziku.
export function skokanek() {
  const s = 1.7, d = 2.6, v = 1.15, dno = -0.7;
  const tvar = new THREE.BufferGeometry(), b = [[-s, 0.02, d], [s, 0.02, d], [-s, v, -d], [s, v, -d], [-s, dno, d], [s, dno, d], [-s, dno, -d], [s, dno, -d]];
  tvar.setAttribute('position', new THREE.Float32BufferAttribute(b.flat(), 3)); tvar.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3, 0, 4, 5, 0, 5, 1]);
  const pruhy = [0, 1, 2, 3].map((i) => { const t = (i + 0.5) / 4, g = new THREE.BoxGeometry(2 * s, 0.03, 0.22); g.rotateX(Math.atan2(v, 2 * d)); return barva(g.translate(0, 0.03 + v * t, d - 2 * d * t), i % 2 ? '#f1ead8' : '#c8402f'); });
  return { fyz: tvar.clone(), tvar: slep(barva(tvar, '#b98a55'), ...pruhy) };
}

// Slepí celý model do jednoho kusu (pro zaparkovaná auta a jiné věci, které se nehýbou).
export function vJednom(o: THREE.Object3D) {
  const kusy: THREE.BufferGeometry[] = [], v = new THREE.Vector3(), w = new THREE.Vector3(); o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return; const g = (m.geometry as THREE.BufferGeometry).clone();
    if (m instanceof THREE.SkinnedMesh) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'); m.skeleton.update();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i).multiplyScalar(0.01).add(v); m.applyBoneTransform(i, v); m.applyBoneTransform(i, w); p.setXYZ(i, v.x, v.y, v.z); w.sub(v).normalize(); n.setXYZ(i, w.x, w.y, w.z); }
    }
    const c = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(c.attributes)) if (!['position', 'color', 'normal'].includes(a)) c.deleteAttribute(a); kusy.push(c.applyMatrix4(m.matrixWorld));
  });
  return slep(...kusy);
}
