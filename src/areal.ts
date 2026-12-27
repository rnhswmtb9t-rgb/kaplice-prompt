// Vybavení stadionu, tenisu a koupaliště. Kde stojí, je v data/mista-veci.json, skupina „bazen“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';
import veci from '../data/mista-veci.json';

const BILA = '#f2f2ec', CERNA = '#26292c', SED = '#9aa0a3', MODRA = '#9cc7d6', KUZE = '#e8b48f';
const valec = (r0: number, r1: number, v: number, x: number, y: number, z: number, hex: string, n = 8) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(x, y + v / 2, z), hex);

// Nafukovací hala nad tenisem: bílá „peřina“ dlouhá 38 a široká 18,5 m, podélně ve směru z
function hala() {
  const N = 12, M = 14, kusy: THREE.BufferGeometry[] = [], mocni = (k: number, e: number) => Math.sign(k) * Math.abs(k) ** e;
  const bod = (i: number, j: number) => {
    const a = Math.PI * i / N, q = -1 + 2 * j / M, k = (1 - Math.abs(q) ** 3.2) ** 0.45, vlna = (i + j) % 2 ? 1 : 0.972;
    return [9.25 * mocni(Math.cos(a), 0.75) * (0.55 + 0.45 * k) * vlna, 7.6 * mocni(Math.sin(a), 0.7) * k * vlna, 19 * q];
  };
  for (const parita of [0, 1]) {      // dva odstíny, aby bylo vidět prošívání
    const p: number[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) if ((i + j) % 2 === parita) p.push(...bod(i, j), ...bod(i, j + 1), ...bod(i + 1, j + 1), ...bod(i, j), ...bod(i + 1, j + 1), ...bod(i + 1, j));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); kusy.push(barva(g, parita ? '#f3efea' : '#e2dcd8'));
  }
  return slep(...kusy, kvadr(2.6, 2.6, 2.4, 6.5, 1.3, 18.2, '#c9d2d4'), kvadr(1.1, 2.1, 0.06, 6.5, 1.05, 19.43, '#5d7c86'));
}
// Sedačky na tribuně: pět řad, černá a bílá se střídají, uprostřed jsou schody
const sedacky = () => slep(...[0, 1, 2, 3, 4].flatMap((r) => Array.from({ length: 42 }, (_, i) => i).filter((i) => Math.abs(i - 20.5) > 1.2).map((i) => {
  const x = -12 + (i + 0.5) * 0.571, z = -0.62 - r * 0.8; return kvadr(0.46, 0.44, 0.34, x, 0.35 * (r + 1) + 0.2, z, i % 2 ? BILA : CERNA);
})));
const zabradli = (hex: string, delka: number, vysky: number[], sloupky: number[], t = 0.06) => () => slep(...vysky.map((y) => kvadr(delka, t, t, 0, y, 0, hex)), ...sloupky.map((x) => kvadr(t, vysky[vysky.length - 1], t, x, vysky[vysky.length - 1] / 2, 0, hex)));
const hromada = (hex: string, tma: string) => () => slep(barva(new THREE.ConeGeometry(2.7, 1.9, 7).scale(1.25, 1, 1).translate(0, 0.9, 0), hex), barva(new THREE.ConeGeometry(1.7, 1.3, 6).rotateY(0.6).translate(1.9, 0.6, 0.5), tma));
// Slunečník s pruhy, lehátko a ručník
export const slunecnik = (a: string, b: string) => () => slep(valec(0.03, 0.03, 2.2, 0, 0, 0, '#e9e6dc', 5), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => barva(new THREE.ConeGeometry(1.35, 0.5, 2, 1, true, i * Math.PI / 4, Math.PI / 4).translate(0, 2.25, 0), i % 2 ? a : b)), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const g = new THREE.ConeGeometry(1.34, 0.49, 2, 1, true, i * Math.PI / 4, Math.PI / 4).toNonIndexed(), p = g.getAttribute('position'); for (let k = 0; k < p.count; k += 3) { const q = [p.getX(k), p.getY(k), p.getZ(k)]; p.setXYZ(k, p.getX(k + 1), p.getY(k + 1), p.getZ(k + 1)); p.setXYZ(k + 1, q[0], q[1], q[2]); } return barva(g.translate(0, 2.24, 0), i % 2 ? a : b); }));
const lehatko = (hex: string) => () => slep(kvadr(0.66, 0.06, 1.35, 0, 0.34, 0.25, hex), barva(new THREE.BoxGeometry(0.66, 0.06, 0.72).rotateX(0.75).translate(0, 0.57, -0.66), hex), ...[-0.28, 0.28].flatMap((x) => [-0.3, 0.8].map((z) => kvadr(0.05, 0.34, 0.05, x, 0.17, z, SED))));
// Lidé na ručnících a hlavy plavců: součást okolí, nehýbou se
const lezici = (plavky: string, vlasy: string, rucnik: string) => () => slep(kvadr(0.95, 0.03, 1.95, 0, 0.02, 0, rucnik), kvadr(0.95, 0.035, 0.16, 0, 0.022, 0.75, BILA), kvadr(0.42, 0.2, 0.62, 0, 0.14, -0.22, KUZE), kvadr(0.42, 0.21, 0.26, 0, 0.14, 0.18, plavky), ...[-1, 1].flatMap((s) => [kvadr(0.15, 0.14, 0.72, s * 0.12, 0.11, 0.62, KUZE), kvadr(0.1, 0.1, 0.55, s * 0.3, 0.09, -0.3, KUZE)]), barva(new THREE.IcosahedronGeometry(0.17, 1).translate(0, 0.17, -0.7), KUZE), barva(new THREE.IcosahedronGeometry(0.175, 1).translate(0, 0.2, -0.75), vlasy));
const plavec = (cepice: string) => () => slep(barva(new THREE.IcosahedronGeometry(0.18, 1).translate(0, 0.18, 0), KUZE), barva(new THREE.SphereGeometry(0.2, 8, 4, 0, Math.PI * 2, 0, 1.5).translate(0, 0.2, 0.02), cepice), kvadr(0.46, 0.16, 0.24, 0, -0.03, 0.02, KUZE), barva(new THREE.TorusGeometry(0.42, 0.025, 3, 12).rotateX(Math.PI / 2).translate(0, 0.02, 0), '#dff1f5'));
// Hřebenová střecha pavilonu: pět „vlnek“ vedle sebe
function vlnky() {
  const w = 3.1, v = 0.95, d = 12.6; return slep(...[0, 1, 2, 3, 4].flatMap((i) => {
    const x = (i - 2) * w, deska = (s: number, hex: string) => barva(new THREE.BoxGeometry(Math.hypot(w / 2, v) + 0.06, 0.12, d).rotateZ(-s * Math.atan2(v, w / 2)).translate(x + s * w / 4, v / 2 + 0.05, 0), hex);
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, v);
    return [deska(-1, '#8f4a3a'), deska(1, '#b9705a'), ...[d / 2 - 0.55, -d / 2 + 0.55].map((z) => barva(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }).translate(x, 0, z - 0.04), '#6b4636'))];
  }));
}
// Skákací polštář: žluté a bílé nafouklé pruhy
const polstar = () => slep(...Array.from({ length: 8 }, (_, i) => barva(new THREE.CylinderGeometry(0.8, 0.8, 8.3, 8).rotateZ(Math.PI / 2).scale(1, 0.62, 1.02).translate(0, 0.32, -5.46 + i * 1.56), i % 2 ? '#f4f1e4' : '#f0cf4e')), kvadr(8.5, 0.35, 12.5, 0, 0.12, 0, '#d9b43c'));

export const AREAL: Record<string, () => THREE.BufferGeometry> = {
  nafukovaciHala: hala, tribunaSedacky: sedacky, polstar, strechaVlnky: vlnky,
  zabradliHriste: zabradli('#8a6a5a', 4, [0.55, 1.02], [-1.9, 0.1]), zabradliModre: zabradli(MODRA, 2.5, [0.5, 1.05], [-1.2, 0, 1.2], 0.07),
  // Pětimetrový díl drátěného plotu kolem stadionu a koupaliště
  plotAreal: () => slep(kvadr(0.07, 1.75, 0.07, -2.5, 0.85, 0, '#2c5a43'), ...[0.12, 0.85, 1.62].map((y) => kvadr(5, 0.025, 0.02, 0, y, 0, '#3d7257')), ...[0, 1, 2, 3, 4].flatMap((i) => [-1, 1].map((s) => barva(new THREE.BoxGeometry(1.8, 0.012, 0.012).rotateZ(s * 0.98).translate(-2 + i, 0.86, 0), '#5b8570')))),
  bilaLavicka: () => slep(kvadr(3, 0.07, 0.34, 0, 0.47, 0, BILA), ...[-1.2, 1.2].map((x) => kvadr(0.1, 0.45, 0.28, x, 0.22, 0, '#6d7072'))),
  hromadaSterk: hromada('#8f8b84', '#7f7b75'), hromadaHlina: hromada('#7a6a58', '#8b7a66'),
  reproduktor: () => slep(tyc([0, 0, 0], [0, 7.2, 0], 0.07, '#7a3a34'), kvadr(0.5, 0.4, 0.5, 0, 7.2, 0, '#44494c'), kvadr(0.4, 0.35, 0.3, 0.5, 6.6, 0, '#c9ccc9'), kvadr(0.4, 0.35, 0.3, -0.5, 6.6, 0, '#c9ccc9')),
  kadibudka: () => slep(kvadr(1.15, 2.2, 1.15, 0, 1.1, 0, '#3f78a8'), kvadr(1.2, 0.12, 1.2, 0, 2.28, 0, BILA), kvadr(0.8, 1.9, 0.04, 0, 1.02, 0.59, '#e3e8e8')),
  tenisSit: () => slep(...[-6.4, 6.4].map((x) => kvadr(0.09, 1.1, 0.09, x, 0.55, 0, '#33503f')), kvadr(12.8, 0.08, 0.04, 0, 1.0, 0, BILA), kvadr(12.8, 0.03, 0.03, 0, 0.1, 0, CERNA), ...Array.from({ length: 16 }, (_, i) => kvadr(0.018, 0.9, 0.018, -6 + i * 0.8, 0.55, 0, CERNA)), ...[0.3, 0.5, 0.7, 0.85].map((y) => kvadr(12.8, 0.018, 0.018, 0, y, 0, CERNA))),
  volejbalSit: () => slep(...[-4.9, 4.9].map((x) => tyc([x, 0, 0], [x, 2.55, 0], 0.06, '#e0b13f')), ...[1.5, 2.45].map((y) => kvadr(9.8, 0.08, 0.03, 0, y, 0, BILA)), ...Array.from({ length: 13 }, (_, i) => kvadr(0.015, 0.95, 0.015, -4.5 + i * 0.75, 1.97, 0, CERNA)), ...[1.75, 2, 2.2].map((y) => kvadr(9.8, 0.015, 0.015, 0, y, 0, CERNA))),
  pyramida: () => slep(barva(new THREE.CylinderGeometry(0.9, 3.4, 1.0, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), '#8f9092'), kvadr(1.3, 0.05, 1.3, 0, 1.02, 0, '#a5a6a7')),
  bednaRampa: () => slep(kvadr(2.4, 0.95, 1.6, 0, 0.47, 0, '#7d6a58'), kvadr(2.44, 0.07, 1.64, 0, 0.95, 0, '#b3b5b6')),
  hriskoStan: () => slep(...[-3.8, 3.8].flatMap((x) => [-2.2, 2.2].map((z) => kvadr(0.09, 2.3, 0.09, x, 1.15, z, BILA))), barva(new THREE.CylinderGeometry(0.4, 3.35, 1.2, 4).rotateY(Math.PI / 4).scale(1.72, 1, 1).translate(0, 2.85, 0), '#dcd8e0'), kvadr(1.8, 0.07, 0.8, -1.5, 0.72, 0, '#a97b4f'), kvadr(1.8, 0.07, 0.8, 1.5, 0.72, 0, '#a97b4f')),
  // Koupaliště
  slunecnikCerveny: slunecnik('#d8483a', BILA), slunecnikModry: slunecnik('#3f88b8', BILA), slunecnikZluty: slunecnik('#f0c23f', BILA),
  lehatkoBile: lehatko('#f0eee6'), lehatkoModre: lehatko('#5a9cc4'),
  leziciA: lezici('#d8483a', '#5a3a26', '#3f88b8'), leziciB: lezici('#2f7f63', '#d9b45a', '#e8a33f'), leziciC: lezici('#5a2a5e', '#2b2422', '#e06f8b'),
  plavecA: plavec('#d8483a'), plavecB: plavec('#f0c23f'), plavecC: plavec('#5a3a26'),
  bojka: () => slep(barva(new THREE.IcosahedronGeometry(0.2, 0).translate(0, 0.05, 0), '#d8483a'), ...[-0.9, -0.45, 0.45, 0.9].map((x) => barva(new THREE.IcosahedronGeometry(0.09, 0).translate(x, 0.02, 0), BILA)), kvadr(2.3, 0.025, 0.025, 0, 0.02, 0, '#e9e6dc')),
  kacena: () => slep(barva(new THREE.SphereGeometry(1.1, 10, 7).scale(1, 0.62, 1.3).translate(0, 0.35, 0), '#f5cb3c'), barva(new THREE.SphereGeometry(0.62, 9, 7).translate(0, 1.45, -0.85), '#f5cb3c'), barva(new THREE.ConeGeometry(0.28, 0.6, 6).rotateX(-Math.PI / 2).scale(1.4, 0.6, 1).translate(0, 1.36, -1.6), '#e8742c'), barva(new THREE.ConeGeometry(0.4, 0.8, 5).rotateX(0.8).translate(0, 0.85, 1.35), '#f0bd2c'), ...[-1, 1].flatMap((s) => [barva(new THREE.IcosahedronGeometry(0.1, 0).translate(s * 0.33, 1.6, -1.32), CERNA), barva(new THREE.SphereGeometry(0.55, 7, 5).scale(0.35, 0.6, 1.1).translate(s * 1.0, 0.55, 0.15), '#f0bd2c')])),
  plavcikStolek: () => slep(...[-1, 1].flatMap((s) => [tyc([s * 0.75, 0, -0.7], [s * 0.45, 2, -0.3], 0.05, BILA), tyc([s * 0.75, 0, 0.8], [s * 0.45, 2, 0.35], 0.05, BILA)]), ...[0.5, 1, 1.5].map((y) => kvadr(1.4 - y * 0.25, 0.06, 0.06, 0, y, -0.72 + y * 0.2, BILA)), kvadr(1.05, 0.08, 0.85, 0, 2, 0, '#d8483a'), kvadr(1.05, 0.7, 0.07, 0, 2.4, 0.4, '#d8483a'), barva(new THREE.TorusGeometry(0.33, 0.09, 5, 12).translate(0, 1.15, -0.62), '#e8742c')),
  piknikStul: () => slep(kvadr(1.9, 0.07, 0.75, 0, 0.74, 0, '#a97b4f'), ...[-0.72, 0.72].map((z) => kvadr(1.9, 0.06, 0.28, 0, 0.44, z, '#a97b4f')), ...[-0.65, 0.65].flatMap((x) => [tyc([x, 0, -0.75], [x, 0.74, -0.15], 0.045, '#7d5a3a'), tyc([x, 0, 0.75], [x, 0.74, 0.15], 0.045, '#7d5a3a'), kvadr(0.06, 0.06, 1.5, x, 0.41, 0, '#7d5a3a')])),
  pergola: () => slep(...[-2.7, 2.7].flatMap((x) => [-2.7, 2.7].map((z) => kvadr(0.16, 2.5, 0.16, x, 1.25, z, '#7d5a3a'))), kvadr(6, 0.12, 6.4, 0, 2.62, 0, '#8d8a84'), kvadr(6.1, 0.2, 0.12, 0, 2.5, -3.15, '#7d5a3a'), kvadr(6.1, 0.2, 0.12, 0, 2.5, 3.15, '#7d5a3a')),
  sprcha: () => slep(kvadr(1.2, 0.08, 1.2, 0, 0.04, 0, '#b9b6ae'), tyc([0, 0, 0], [0, 2.3, 0], 0.05, MODRA), tyc([0, 2.3, 0], [0, 2.35, -0.45], 0.04, MODRA), barva(new THREE.CylinderGeometry(0.05, 0.14, 0.1, 7).translate(0, 2.28, -0.48), SED)),
  // Stříkající hřib v brouzdališti
  vodniHrib: () => slep(valec(0.1, 0.14, 2, 0, 0, 0, '#f0c23f'), barva(new THREE.SphereGeometry(1.15, 10, 4, 0, Math.PI * 2, 0, 1.35).scale(1, 0.6, 1).translate(0, 1.85, 0), '#d8483a'), ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566; return barva(new THREE.IcosahedronGeometry(0.17, 0).scale(1, 0.4, 1).translate(Math.cos(a) * 0.65, 2.4, Math.sin(a) * 0.65), BILA); }), ...Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return kvadr(0.03, 1.8, 0.03, Math.cos(a) * 1.14, 1.0, Math.sin(a) * 1.14, '#d6eef5'); })),
  rozcestnik: () => slep(kvadr(0.09, 3.1, 0.09, 0, 1.55, 0, SED), kvadr(1.5, 0.3, 0.05, 0.3, 2.9, 0, '#f4f4f0'), kvadr(1.5, 0.28, 0.05, 0.3, 2.55, 0, '#2458a6'), kvadr(1.3, 0.26, 0.05, 0.2, 2.22, 0, '#7a4a34')),
  zabradliSchody: () => slep(tyc([-1.6, 1.0, 0], [0, 1.0, 0], 0.045, '#2e7a55'), tyc([0, 1.0, 0], [1.8, 0.2, 0], 0.045, '#2e7a55'), tyc([0, 0.5, 0], [1.8, -0.2, 0], 0.045, '#2e7a55'), ...[-1.5, 0, 1.75].map((x) => tyc([x, -0.4, 0], [x, x > 1 ? 0.2 : 1, 0], 0.045, '#2e7a55'))),
};
// Po těchhle věcech se dá vyběhnout i vyjet, proto mají místo krabice přesný tvar
export const SVAHY = /^(hromada|pyramida|klouzacka|piskoviste|skok|podium)/;
// Skákací polštář: stojí na něm někdo? (střed, natočení a půlky stran)
export function naPolstari(x: number, z: number) {
  return veci.bazen.kusy.polstar.some(([px, sever, u]) => { const dx = x - px, dz = z + sever, c = Math.cos(u), s = Math.sin(u); return Math.abs(dx * c - dz * s) < 4.15 && Math.abs(dx * s + dz * c) < 6.15; });
}
export const AREAL_PREKAZKY: Record<string, [number, number, number]> = {
  plotAreal: [5, 1.75, 0.1], nafukovaciHala: [16.5, 7, 37], polstar: [8.3, 0.8, 12.3], zabradliHriste: [4, 1.02, 0.1], zabradliModre: [2.5, 1.05, 0.1], bilaLavicka: [3, 0.5, 0.35], reproduktor: [0.2, 7, 0.2], kadibudka: [1.15, 2.3, 1.15],
  tenisSit: [12.8, 1.02, 0.1], volejbalSit: [9.8, 2.5, 0.08], bednaRampa: [2.4, 0.98, 1.6], plavcikStolek: [1.4, 2, 1.4], piknikStul: [1.9, 0.76, 1.6], kacena: [1.7, 1.2, 2.6], vodniHrib: [0.3, 2.4, 0.3], rozcestnik: [0.12, 3, 0.12], lehatkoBile: [0.66, 0.4, 1.8], lehatkoModre: [0.66, 0.4, 1.8],
};
