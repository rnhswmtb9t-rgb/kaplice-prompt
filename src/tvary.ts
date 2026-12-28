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
export const kvadr = (s: number, v: number, h: number, x: number, y: number, z: number, hex: string, sviti = false) => barva(new THREE.BoxGeometry(s, v, h).translate(x, y, z), hex, sviti);
// Kvádr, který se nahoru zužuje (kabina auta).
const zuzeny = (s: number, v: number, h: number, kx: number, kz: number, y: number, z: number, hex: string) => {
  const g = new THREE.BoxGeometry(s, v, h), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * kx, p.getY(i), p.getZ(i) * kz);
  return barva(g.translate(0, y, z), hex);
};
export const tyc = (a: number[], b: number[], r: number, hex: string) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 5);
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

export interface Model { skupina: THREE.Group; kola: THREE.Object3D[]; riditka: THREE.Object3D[] }

// Vymyšlené autíčko z Blenderu. Předek míří k −z.
export function modelAuta(lak = '#4d97b8', typ: TypAuta = 'hatch'): Model {
  const skupina = new THREE.Group(), kola: THREE.Object3D[] = [], riditka: THREE.Object3D[] = [], q = MIRY[typ]; skupina.add(dil(tvarAuta(typ, lak)));
  for (const z of q.z) for (const s of [-1, 1]) { const o = new THREE.Group(), k = dil(tvarKola(s < 0, q.r / 0.33)); o.position.set(s * q.x, q.r, z); o.add(k); skupina.add(o); kola.push(k); if (z < 0) riditka.push(o); }
  return { skupina, kola, riditka };
}

export function modelKola(ram = '#d8483a', dily: string[] = []): Model {
  const skupina = new THREE.Group(), kola: THREE.Object3D[] = [];
  skupina.add(dil(slep(
    tyc([0, 0.34, 0.52], [0, 0.36, 0.05], 0.025, ram), tyc([0, 0.36, 0.05], [0, 0.86, 0.22], 0.03, ram), tyc([0, 0.36, 0.05], [0, 0.82, -0.38], 0.032, ram),
    tyc([0, 0.76, 0.18], [0, 0.84, -0.38], 0.028, ram), tyc([0, 0.34, 0.52], [0, 0.78, 0.19], 0.02, ram), tyc([0, 0.34, -0.56], [0, 1, -0.36], 0.026, '#555b60'),
    tyc([-0.27, 1.02, -0.3], [0.27, 1.02, -0.3], 0.022, '#555b60'), kvadr(0.16, 0.06, 0.28, 0, 0.9, 0.24, '#2b2a2e'), kvadr(0.1, 0.1, 0.06, 0, 0.88, -0.45, '#fff3cf', true), kvadr(0.36, 0.03, 0.1, 0, 0.36, 0.05, '#3a3d40'),
    ...(dily.includes('blatniky') ? [-0.56, 0.52].map((z) => barva(new THREE.CylinderGeometry(0.385, 0.385, 0.1, 12, 1, true, z < 0 ? -0.35 : -0.9, 2.5).rotateZ(Math.PI / 2).translate(0, 0.34, z), ram)).concat([-0.56, 0.52].map((z) => barva(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 12, 1, true, z < 0 ? -0.35 : -0.9, 2.5).scale(-1, 1, 1).rotateZ(Math.PI / 2).translate(0, 0.34, z), ram))) : []),
    ...(dily.includes('kosik') ? [kvadr(0.36, 0.03, 0.26, 0, 0.86, -0.62, '#a8744a'), ...[-0.17, 0.17].map((x) => kvadr(0.02, 0.22, 0.26, x, 0.96, -0.62, '#b98a55')), ...[-0.12, 0.12].map((z) => kvadr(0.36, 0.22, 0.02, 0, 0.96, -0.62 + z, '#c99a62')), barva(new THREE.IcosahedronGeometry(0.07, 0).translate(0.06, 0.96, -0.6), '#7faf4a')] : []),
    ...(dily.includes('zvonek') ? [barva(new THREE.SphereGeometry(0.05, 8, 5, 0, Math.PI * 2, 0, 1.6).translate(0.14, 1.04, -0.3), '#f0c545'), barva(new THREE.IcosahedronGeometry(0.014, 0).translate(0.14, 1.095, -0.3), '#c8402f')] : []),
    ...(dily.includes('vlajka') ? [tyc([0.05, 0.4, 0.56], [0.05, 1.75, 0.66], 0.01, '#e8e4d6'), kvadr(0.015, 0.2, 0.3, 0.05, 1.63, 0.81, '#f0862f'), kvadr(0.02, 0.07, 0.3, 0.05, 1.63, 0.81, '#fff6d8')] : []))));
  const kolo = slep(barva(new THREE.TorusGeometry(0.31, 0.03, 4, 14).rotateY(Math.PI / 2), '#26282b'), kvadr(0.015, 0.6, 0.02, 0, 0, 0, '#b9bcbc'), kvadr(0.015, 0.02, 0.6, 0, 0, 0, '#b9bcbc'));
  for (const z of [-0.56, 0.52]) { const k = dil(kolo); k.position.set(0, 0.34, z); skupina.add(k); kola.push(k); }
  return { skupina, kola, riditka: [] };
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
