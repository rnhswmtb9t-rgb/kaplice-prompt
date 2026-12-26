// Plácek za poštou: hliněné skoky na kolo, plot na pneumatikách a harampádí. K tomu pár věcí ze Široké a od pošty.
// Kde co stojí, je v data/mista-veci.json, skupina „siroka“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const HLINA = '#8a6f52', HLINA2 = '#77604a', GUMA = '#25272a', SED = '#9aa0a3', REZ = '#8a5238', CERNA = '#2a2c30';
type G = THREE.BufferGeometry;
// Hliněný val: profil [z, výška] vytažený do šířky. Jede se k −z. Boky jsou zešikmené, spodek je kousek pod zemí.
function val(profil: [number, number][], w: number, hex = HLINA, bok = HLINA2) {
  const dno = -0.5, p: number[] = [], q: number[] = [], sir = (v: number) => w / 2 - v * 0.35, ctyr = (kam: number[], a: number[], b: number[], c: number[], d: number[]) => kam.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i + 1 < profil.length; i++) {
    const [z0, v0] = profil[i], [z1, v1] = profil[i + 1], a = sir(v0), b = sir(v1), K = w / 2 + 0.18;
    ctyr(p, [-a, v0, z0], [a, v0, z0], [b, v1, z1], [-b, v1, z1]); ctyr(q, [a, v0, z0], [K, dno, z0], [K, dno, z1], [b, v1, z1]); ctyr(q, [-K, dno, z0], [-a, v0, z0], [-b, v1, z1], [-K, dno, z1]);
  }
  const g = (b: number[], c: string) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(b, 3)); t.computeVertexNormals(); return barva(t, c); };
  return slep(g(p, hex), g(q, bok));
}
const pneu = (x: number, y: number, z: number, r = 0.34, sikmo = 0) => barva(new THREE.TorusGeometry(r, 0.13, 5, 10).rotateX(Math.PI / 2 + sikmo).translate(x, y, z), GUMA);
// Díl pletiva na sloupku zabetonovaném v pneumatice. Povis = o kolik je síť uprostřed spadlá.
const pletivo = (povis: number) => () => {
  const y = (x: number) => 1.75 - povis * Math.sin((x + 1.25) / 2.5 * Math.PI), k: G[] = [tyc([-1.25, 0, 0], [-1.2, 2.2, 0.03], 0.035, SED), pneu(-1.25, 0.13, 0)];
  for (let i = 0; i < 4; i++) { const a = -1.25 + i * 0.625, b = a + 0.625; for (const t of [0.04, 0.5, 1]) k.push(tyc([a, y(a) * t, 0], [b, y(b) * t, 0], 0.01, '#8b9194')); k.push(tyc([a, 0.05, 0], [b, y(b), 0], 0.008, '#8b9194'), tyc([b, 0.05, 0], [a, y(a), 0], 0.008, '#8b9194')); }
  return slep(...k);
};
// Skládaná betonová střecha pošty, 9 „harmonik“ podél osy x
function harmonika() {
  const n = 9, w = 1.52, D = 5.7, v = 0.85, t = 0.16, horni: number[] = [], dolni: number[] = [], celo: number[] = [];
  const c = (kam: number[], ...b: number[][]) => kam.push(...b[0], ...b[1], ...b[2], ...b[0], ...b[2], ...b[3]);
  for (let i = 0; i < n * 2; i++) {
    const x0 = (i - n) * w / 2, x1 = x0 + w / 2, y0 = i % 2 ? v : 0, y1 = i % 2 ? 0 : v;
    c(horni, [x0, y0 + t, D], [x1, y1 + t, D], [x1, y1 + t, -D], [x0, y0 + t, -D]); c(dolni, [x0, y0, -D], [x1, y1, -D], [x1, y1, D], [x0, y0, D]);
    c(celo, [x0, y0, D], [x1, y1, D], [x1, y1 + t, D], [x0, y0 + t, D]); c(celo, [x1, y1, -D], [x0, y0, -D], [x0, y0 + t, -D], [x1, y1 + t, -D]);
  }
  const g = (b: number[], hex: string) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(b, 3)); q.computeVertexNormals(); return barva(q, hex); };
  return slep(g(horni, '#a9a8a2'), g(dolni, '#4f4e4a'), g(celo, '#8b8a84'));
}
// Vrak bez kol na cihlách
const vrak = () => slep(kvadr(1.65, 0.5, 3.9, 0, 0.62, 0, REZ), kvadr(1.67, 0.16, 1.3, 0, 0.66, 0.6, '#6f7f86'), kvadr(1.4, 0.45, 1.9, 0, 1.08, 0.25, '#7a4630'), ...[-0.71, 0.71].map((x) => kvadr(0.02, 0.32, 1.6, x, 1.1, 0.25, CERNA)), ...[-0.72, 1.22].map((z) => kvadr(1.2, 0.32, 0.02, 0, 1.1, z, CERNA)),
  ...[-0.6, 0.6].flatMap((x) => [-1.3, 1.3].map((z) => kvadr(0.34, 0.38, 0.3, x, 0.19, z, '#b5573c'))), barva(new THREE.BoxGeometry(1.5, 0.05, 1.1).rotateX(0.55).translate(0, 1.15, -1.25), REZ), ...[-0.5, 0.5].map((x) => kvadr(0.3, 0.16, 0.04, x, 0.66, -1.96, '#2f3134')));
const gauc = () => slep(kvadr(2, 0.42, 0.85, 0, 0.3, 0, '#6d5a7a'), kvadr(2, 0.6, 0.24, 0, 0.72, 0.36, '#5f4d6b'), ...[-1, 1].map((s) => kvadr(0.24, 0.62, 0.9, s * 0.98, 0.42, 0, '#5f4d6b')), kvadr(0.8, 0.14, 0.62, -0.42, 0.56, -0.06, '#7d698b'), barva(new THREE.BoxGeometry(0.8, 0.14, 0.62).rotateZ(0.16).translate(0.44, 0.58, -0.06), '#7d698b'), kvadr(0.3, 0.01, 0.2, 0.3, 0.66, -0.2, '#d8cda8'));
// Sud, ve kterém v noci hoří oheň (plameny přidává rekord.ts)
const ohnivySud = () => slep(barva(new THREE.CylinderGeometry(0.31, 0.3, 0.9, 9, 1, true).translate(0, 0.45, 0), '#6a4434'), barva(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 9).translate(0, 0.74, 0), '#1d1a18'), ...[0.3, 0.62].map((y) => barva(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 9).translate(0, y, 0), '#53362a')), ...[0, 2.1, 4.2].map((a) => tyc([0.1 * Math.cos(a), 0.7, 0.1 * Math.sin(a)], [0.3 * Math.cos(a), 1.15, 0.3 * Math.sin(a)], 0.035, '#3a2c22')));
const vozik = () => slep(...[-0.26, 0.26].map((x) => kvadr(0.02, 0.42, 0.8, x, 0.78, 0, '#b9bec0')), ...[-0.4, 0.4].map((z) => kvadr(0.52, 0.42, 0.02, 0, 0.78, z, '#b9bec0')), kvadr(0.52, 0.02, 0.8, 0, 0.57, 0, '#9da3a6'), tyc([-0.26, 1.05, 0.5], [0.26, 1.05, 0.5], 0.03, '#c8402f'), ...[-0.24, 0.24].flatMap((x) => [tyc([x, 1.05, 0.5], [x, 0.12, 0.36], 0.018, '#b9bec0'), kvadr(0.05, 0.14, 0.14, x, 0.07, 0.36, CERNA), kvadr(0.05, 0.14, 0.14, x, 0.07, -0.36, CERNA)]));
// Pokoutní stánek: skládací stolek, hrnec knedlíků a krabice
const stanek = () => slep(kvadr(1.7, 0.05, 0.75, 0, 0.8, 0, '#d8d2c2'), ...[-0.75, 0.75].flatMap((x) => [tyc([x, 0.8, -0.3], [x, 0, 0.3], 0.02, SED), tyc([x, 0.8, 0.3], [x, 0, -0.3], 0.02, SED)]), barva(new THREE.CylinderGeometry(0.24, 0.22, 0.3, 10).translate(-0.45, 0.98, 0), '#7f8b92'), ...[[-0.52, 0.05], [-0.38, 0.03], [-0.45, -0.09]].map(([x, z]) => barva(new THREE.IcosahedronGeometry(0.1, 1).translate(x, 1.16, z), '#f1ead6')),
  ...[0, 1, 2].map((i) => barva(new THREE.CylinderGeometry(0.09, 0.09, 0.36, 8).rotateZ(Math.PI / 2).translate(0.28, 0.92 + (i === 2 ? 0.15 : 0), i === 2 ? 0 : i * 0.2 - 0.1), '#efe6cf')), kvadr(0.6, 0.45, 0.5, 1.25, 0.22, 0.1, '#b98f5e'), kvadr(0.5, 0.38, 0.45, 1.25, 0.64, 0.12, '#c79d6b'), kvadr(0.62, 0.42, 0.5, -1.3, 0.21, 0.05, '#b98f5e'));
const S = (n: number, l: number, v: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = i / n; return [-l * t, v * t ** 1.8]; });      // odraz: čím dál strmější
const posun = (p: [number, number][], o: number) => p.map(([z, v]): [number, number] => [z + o, v]);

export const PLAC: Record<string, () => G> = {
  // skoky: jméno začíná „skok“, fyzika podle něj použije přesný tvar
  skokDvoj: () => slep(val([...posun(S(6, 3.4, 1.35), 4.7), [1.05, 0]], 2.6), val([[-2.2, 0], [-2.6, 0.95], [-3.4, 0.85], [-6.6, 0]], 3.1)),
  skokStul: () => val([...posun(S(6, 3.3, 1.25), 4.7), [-1.4, 1.2], [-5.4, 0]], 3.2, '#8f7456'),
  skokVlna: () => val(Array.from({ length: 19 }, (_, i): [number, number] => [4.5 - i * 0.5, 0.21 * (1 - Math.cos(i / 6 * Math.PI * 2))]), 2.4, '#94795b'),
  // Klopená zatáčka: osm klínů do oblouku, vnější okraj nahoře
  skokKlopena: () => {
    const b: number[] = [], n = 9, bod = (i: number, r: number, y: number) => { const a = -Math.PI * i / n; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) for (const [r0, y0, r1, y1] of [[2.2, 0, 3.6, 0.35], [3.6, 0.35, 4.5, 1.0], [4.5, 1.0, 4.9, 1.0], [4.9, 1.0, 5.5, -0.4]]) b.push(...bod(i, r0, y0), ...bod(i, r1, y1), ...bod(i + 1, r1, y1), ...bod(i, r0, y0), ...bod(i + 1, r1, y1), ...bod(i + 1, r0, y0));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b, 3)); g.computeVertexNormals(); return barva(g, '#86694c');
  },
  skokPrkno: () => slep(barva(new THREE.BoxGeometry(1.5, 0.07, 3).rotateX(Math.asin(1.08 / 3)).translate(0, 0.51, 0), '#c39a63'), ...[-0.55, 0, 0.55].map((x) => barva(new THREE.BoxGeometry(0.03, 0.075, 3).rotateX(Math.asin(1.08 / 3)).translate(x, 0.514, 0), '#a17c4c')), ...[0, 1, 2].flatMap((i) => [-0.38, 0.38].map((x) => pneu(x, 0.13 + i * 0.26, -1.0)))),
  plotPneu: pletivo(0.12), plotPneuDira: pletivo(1.05), gauc, vrak, ohnivySud, vozikKose: vozik, stanekPodRukou: stanek, stresniHarmonika: harmonika,
  pneuKupa: () => slep(pneu(0, 0.13, 0), pneu(0.05, 0.38, 0.03), pneu(-0.03, 0.62, -0.02), pneu(0.85, 0.13, 0.2), pneu(0.45, 0.42, 0.65, 0.34, 0.9)),
  cihlyKupa: () => slep(...Array.from({ length: 9 }, (_, i) => barva(new THREE.BoxGeometry(0.29, 0.14, 0.14).rotateY(i * 1.3).translate(Math.cos(i * 2.4) * 0.12 * i ** 0.75, 0.07 + (i < 3 ? 0.13 : 0), Math.sin(i * 2.4) * 0.12 * i ** 0.75), i % 3 ? '#b0593f' : '#c9c2b6'))),
  travaSucha: () => slep(...Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, r = 0.16 * i ** 0.6; return barva(new THREE.ConeGeometry(0.07, 0.42 + (i % 3) * 0.14, 3).rotateZ(Math.cos(a) * 0.35).rotateX(Math.sin(a) * 0.35).translate(Math.cos(a) * r, 0.2, Math.sin(a) * r), i % 2 ? '#b59a4e' : '#9a9350'); })),
  sloupekPruhy: () => slep(...Array.from({ length: 8 }, (_, i) => kvadr(0.12, 0.3, 0.12, 0, 0.15 + i * 0.3, 0, i % 2 ? CERNA : '#f0c419'))),
  parkomat: () => slep(kvadr(0.4, 1.5, 0.32, 0, 0.75, 0, '#33373b'), kvadr(0.44, 0.12, 0.4, 0, 1.56, 0, '#33373b'), kvadr(0.26, 0.3, 0.02, 0, 1.2, -0.17, '#8fb4c4'), kvadr(0.24, 0.24, 0.02, 0, 0.82, -0.17, '#2458a6')),
  balikomat: () => slep(kvadr(3, 2.15, 0.7, 0, 1.08, 0, '#e9ebea'), kvadr(3.1, 0.1, 0.95, 0, 2.2, -0.08, '#3a3d41'), kvadr(0.6, 2.05, 0.02, 0.35, 1.05, -0.36, '#33363a'), kvadr(0.3, 0.24, 0.02, 0.35, 1.45, -0.375, '#8fd0c0'), ...[-1.05, -0.35, 1.05].flatMap((x) => [0.35, 0.8, 1.25, 1.7].map((y) => kvadr(0.62, 0.39, 0.02, x, y, -0.36, '#d3d7d6')))),
};
export const PLAC_PREKAZKY: Record<string, [number, number, number]> = {
  plotPneu: [2.5, 1.8, 0.14], gauc: [2.1, 0.95, 0.9], vrak: [1.7, 1.3, 3.9], ohnivySud: [0.62, 1, 0.62], vozikKose: [0.56, 1.05, 0.95], stanekPodRukou: [3, 0.9, 0.8], pneuKupa: [1.6, 0.75, 1.2], sloupekPruhy: [0.14, 2.4, 0.14], parkomat: [0.44, 1.6, 0.4], balikomat: [3.05, 2.2, 0.8],
};
