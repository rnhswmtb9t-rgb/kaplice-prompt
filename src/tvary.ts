// Stavebnice low-poly modelů: jednoduché tvary, obarvené a slepené do jednoho kusu (aby je telefon nakreslil naráz).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ocaruj } from './svetlo';

// Obarví tvar jednou barvou. sviti = v noci září.
export function barva(g: THREE.BufferGeometry, hex: string, sviti = false) {
  const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute('position').count, c = new Uint8Array(n * 4), h = parseInt(hex.slice(1), 16);
  for (let i = 0; i < n; i++) c.set([h >> 16, (h >> 8) & 255, h & 255, sviti ? 0 : 255], i * 4);
  o.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); o.deleteAttribute('uv'); o.deleteAttribute('normal');
  return o;
}
export const slep = (...g: THREE.BufferGeometry[]) => mergeGeometries(g);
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
export function dil(g: THREE.BufferGeometry) { const m = new THREE.Mesh(g, latka); m.castShadow = m.receiveShadow = true; return m; }

export const popelnice = () => slep(zuzeny(0.52, 0.95, 0.6, 1.12, 1.12, 0.52, 0, '#3f5b48'), kvadr(0.64, 0.08, 0.74, 0, 1.03, 0, '#33493b'), kvadr(0.56, 0.16, 0.12, 0, 0.1, 0.28, '#23272a'));

export interface Model { skupina: THREE.Group; kola: THREE.Object3D[]; riditka: THREE.Object3D[] }

// Vymyšlené hranaté autíčko. Předek míří k −z.
export function modelAuta(lak = '#4d97b8', strecha = '#f1ead8'): Model {
  const skupina = new THREE.Group(), kola: THREE.Object3D[] = [], riditka: THREE.Object3D[] = [];
  skupina.add(dil(slep(
    kvadr(1.66, 0.46, 3.9, 0, 0.6, 0, lak), kvadr(1.7, 0.12, 4, 0, 0.42, 0, '#3a3f45'), zuzeny(1.62, 0.12, 3.7, 0.94, 0.96, 0.88, 0, lak),
    zuzeny(1.46, 0.5, 2.05, 0.86, 0.74, 1.17, 0.25, '#2c3e4d'), kvadr(1.3, 0.07, 1.6, 0, 1.45, 0.25, strecha),
    ...[-1, 1].map((k) => kvadr(0.07, 0.48, 0.09, k * 0.68, 1.17, 0.2, strecha)),
    ...[-1, 1].flatMap((k) => [kvadr(0.34, 0.2, 0.06, k * 0.58, 0.68, -1.97, '#fff3cf', true), kvadr(0.26, 0.18, 0.06, k * 0.64, 0.68, 1.97, '#c2332b'), kvadr(0.1, 0.1, 0.16, k * 0.9, 1, -0.68, lak)]),
    kvadr(0.7, 0.16, 0.05, 0, 0.67, -1.97, '#23282d'), kvadr(0.5, 0.13, 0.04, 0, 0.5, 2.02, '#f4f4ee'), kvadr(0.5, 0.13, 0.04, 0, 0.45, -2.02, '#f4f4ee'))));
  const kolo = slep(barva(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10).rotateZ(Math.PI / 2), '#25272b'), barva(new THREE.CylinderGeometry(0.17, 0.17, 0.27, 6).rotateZ(Math.PI / 2), '#d9d6cc'));
  for (const [x, z] of [[-0.76, -1.22], [0.76, -1.22], [-0.76, 1.22], [0.76, 1.22]]) {
    const o = new THREE.Group(), k = dil(kolo); o.position.set(x, 0.33, z); o.add(k); skupina.add(o); kola.push(k); if (z < 0) riditka.push(o);
  }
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
  const kusy: THREE.BufferGeometry[] = []; o.updateMatrixWorld(true);
  o.traverse((m) => { if (m instanceof THREE.Mesh) kusy.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
  return slep(...kusy);
}
