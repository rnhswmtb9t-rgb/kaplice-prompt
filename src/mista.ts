// Věci kolem míst podle fotek: autobusy a auta bez značek, vitríny, květináče, pomník, sochy, zábradlí. Kde stojí, je v data/mista-veci.json.
import * as THREE from 'three';
import veci from '../data/mista-veci.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { parkoviste } from './auta';
import { TVARY as NAMESTI, valec } from './namesti';
import { AREAL, AREAL_PREKAZKY, SVAHY } from './areal';
import { PUMPA, PUMPA_PREKAZKY } from './pumpa';
import { SIDLISTE, SIDLISTE_PREKAZKY } from './sidliste';
import { PIVOVAR, PIVOVAR_PREKAZKY } from './pivovar';
import { PLAC, PLAC_PREKAZKY } from './plac';
import { SPORT, SPORT_PREKAZKY } from './sport';
import { SBERNA, SBERNA_PREKAZKY } from './sberna';
import { VYHLIDKA, VYHLIDKA_PREKAZKY } from './vyhlidka';
import { LAZNE, LAZNE_PREKAZKY } from './lazne-veci';
import { OBCHVAT, OBCHVAT_PREKAZKY } from './obchvat';
import { POHORSKA_DAL, POHORSKA_DAL_PREKAZKY } from './pohorska-dal';
import { STRIH, STRIH_PREKAZKY } from './strih-veci';
import { UDOLI, UDOLI_PREKAZKY } from './udoli';
import { barva, pevny, kvadr, slep, tyc, vJednom } from './tvary';
import { modelKola } from './stroje';
import { ROSTLINY, kusZelene, zelen } from './zelen';

// Vymyšlený autobus, dlouhý 12 m. Předek míří k −z.
function autobus(pruh: string) {
  const T = '#24303a', L = '#eef0ee', k: THREE.BufferGeometry[] = [
    kvadr(2.5, 1.0, 11.9, 0, 0.88, 0, L), kvadr(2.52, 0.24, 11.92, 0, 1.24, 0, pruh), kvadr(2.44, 1.15, 11.8, 0, 1.92, 0, T), kvadr(2.5, 0.42, 11.9, 0, 2.7, 0, L), kvadr(1.7, 0.22, 4.4, 0, 3.0, 1.2, '#dfe2e0'),
    kvadr(2.3, 1.3, 0.06, 0, 1.92, -5.95, T), kvadr(1.7, 0.24, 0.05, 0, 2.7, -5.97, '#1b1e20'), kvadr(0.9, 0.09, 0.03, 0, 2.7, -6.0, '#f2b23a', true), kvadr(0.55, 0.13, 0.04, 0, 0.55, -5.98, '#f4f4ee'),
    kvadr(2.0, 0.9, 0.06, 0, 2.05, 5.94, T), kvadr(0.55, 0.13, 0.04, 0, 0.7, 5.98, '#f4f4ee'), kvadr(2.3, 0.3, 11.6, 0, 0.34, 0, '#3a3f45'),
  ];
  for (const s of [-1, 1]) {
    k.push(kvadr(0.42, 0.2, 0.06, s * 0.9, 0.78, -5.96, '#fff3cf', true), kvadr(0.24, 0.5, 0.06, s * 1.05, 1.0, 5.96, '#b52a25'), kvadr(0.12, 0.5, 0.2, s * 1.42, 2.25, -5.9, '#2a2f34'));
    for (const z of [-4.3, -1.5, 1.3, 4.1]) k.push(kvadr(0.02, 1.15, 0.1, s * 1.225, 1.92, z, '#10171d'));
    for (const z of [-3.6, 3.1]) k.push(barva(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10).rotateZ(Math.PI / 2).translate(s * 1.12, 0.5, z), '#25272b'), barva(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 8).rotateZ(Math.PI / 2).translate(s * 1.13, 0.5, z), '#c9ccca'));
  }
  for (const z of [-5.1, 0.4]) k.push(kvadr(0.03, 2.0, 1.1, 1.25, 1.42, z, '#33424d'));      // dveře jsou vpravo
  return slep(...k);
}
const kytky = (r: number, y: number, n: number, v: number) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n); return barva(new THREE.IcosahedronGeometry(v * (0.8 + (i % 3) * 0.2), 0).translate(d * Math.cos(a), y + (1 - d / r) * v, d * Math.sin(a)), ['#5d8c46', '#4d7a3c', '#6f9a4e', '#c94f74'][i % 4]); });

const KAMEN = '#b9b2a2';
// Barokní socha: postava v plášti, zjednodušená
const socha = (y: number) => [valec(0.34, 0.2, 1.1, y, 7, KAMEN), valec(0.2, 0.24, 0.35, y + 1.1, 7, KAMEN), barva(new THREE.IcosahedronGeometry(0.15, 1).translate(0, y + 1.6, 0), KAMEN), kvadr(0.5, 0.14, 0.2, 0.05, y + 1.2, -0.18, KAMEN)];
const zabradli = (hex: string, pricle: number[], vyska: number, sloupky: number[], sirka: number, ryb = 0) => () => slep(...sloupky.map((x) => kvadr(0.1, vyska, 0.1, x, vyska / 2, 0, hex)), ...pricle.map((y) => kvadr(sirka, 0.09, 0.07, 0, y, 0, hex)), ...Array.from({ length: ryb }, (_, i) => kvadr(0.03, vyska - 0.25, 0.03, (i + 0.5) / ryb * sirka - sirka / 2, vyska / 2, 0, hex)));

const popelnice = (hex: string) => () => slep(kvadr(0.52, 0.86, 0.5, 0, 0.53, 0, hex), kvadr(0.58, 0.1, 0.58, 0, 1.0, 0, hex), kvadr(0.5, 0.06, 0.08, 0, 1.0, 0.32, '#24272a'), ...[-0.22, 0.22].map((x) => barva(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 7).rotateZ(Math.PI / 2).translate(x, 0.1, 0.22), '#24272a')));
const kontejner = (hex: string, viko: string) => () => slep(kvadr(1.36, 0.95, 1.0, 0, 0.72, 0, hex), kvadr(1.44, 0.26, 1.08, 0, 1.3, 0, viko), ...[-0.55, 0.55].flatMap((x) => [-0.38, 0.38].map((z) => kvadr(0.1, 0.24, 0.16, x, 0.12, z, '#15181a'))));
const kruh = (r: number, y: number, tl: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, tl, 14).rotateX(Math.PI / 2).translate(0, y, -tl / 2), hex);

// Stavební buňka, dlouhá 6 m podél osy x
const bunka = (hex: string) => slep(kvadr(6, 2.4, 2.4, 0, 1.4, 0, hex), kvadr(6.1, 0.14, 2.5, 0, 2.64, 0, '#c9ccca'), kvadr(6.04, 0.16, 2.44, 0, 0.26, 0, '#6d7376'), kvadr(0.85, 2, 0.05, -1.8, 1.32, -1.2, '#d6d8d4'), ...[0.2, 1.9].map((x) => kvadr(1.1, 0.85, 0.05, x, 1.65, -1.2, '#3c5566')), ...[-2.6, 2.6].map((x) => kvadr(0.3, 0.4, 2.2, x, 0.1, 0, '#8d8a83')));

const kolo = (ram: string) => () => slep(vJednom(modelKola(ram, [], true).skupina));

export const TVARY: Record<string, () => THREE.BufferGeometry> = {
  ...SPORT, ...PUMPA, ...AREAL, ...SIDLISTE, ...PLAC, ...PIVOVAR, ...UDOLI, ...SBERNA, ...VYHLIDKA, ...LAZNE, ...OBCHVAT, ...POHORSKA_DAL, ...STRIH,
  autobus: () => autobus('#dfe3e4'), autobusZeleny: () => autobus('#5fae3c'), autobusZajezd: () => autobus('#e8b083'), stojan: NAMESTI.stojan,
  kosBeton: () => slep(valec(0.3, 0.32, 0.8, 0, 9, '#8f8b84'), valec(0.24, 0.24, 0.02, 0.8, 9, '#33363a')),
  kosDrevo: () => slep(kvadr(0.44, 0.9, 0.44, 0, 0.47, 0, '#7a543c'), kvadr(0.48, 0.06, 0.48, 0, 0.94, 0, '#2b2e32')),
  vitrina: () => slep(...[-0.62, 0.62].map((x) => kvadr(0.08, 2.3, 0.08, x, 1.15, 0, '#c9ced1')), kvadr(1.24, 1.35, 0.12, 0, 1.52, 0, '#c9ced1'), ...[-1, 1].map((s) => kvadr(1.1, 1.2, 0.02, 0, 1.52, s * 0.065, '#41607a')), ...[-1, 1].flatMap((s) => [-0.28, 0.24].map((x) => kvadr(0.4, 0.62, 0.02, x, 1.6, s * 0.075, '#e9ebe6'))), kvadr(1.5, 0.08, 0.4, 0, 2.32, 0, '#5fae3c')),
  velkyKvetinac: () => slep(valec(0.55, 0.92, 1.25, 0, 12, '#cf4a2c'), valec(0.98, 0.98, 0.2, 1.2, 12, '#d9573a'), ...kytky(0.85, 1.45, 14, 0.32)),
  kostka: () => slep(kvadr(0.5, 0.46, 0.5, 0, 0.23, 0, '#cfcac1')),
  betonLavice: () => slep(kvadr(2.4, 0.46, 0.55, 0, 0.23, 0, '#cfcac1')),
  zluteKolo: () => slep(vJednom(modelKola('#e8bf1e', [], true).skupina), ...[[0.72, -0.62], [0.95, 0.5]].flatMap(([y, z]) => [kvadr(0.34, 0.2, 0.3, 0, y, z, '#b5653a'), ...kytky(0.18, y + 0.14, 5, 0.1).map((g) => g.translate(0, 0, z))])),
  // Pomník na Farském náměstí: žulový kvádr s tmavou deskou (nápis na desce z fotky nejde přečíst, proto je prázdná)
  pomnik: () => { const k = new THREE.CylinderGeometry(0.62, 0.86, 2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.55).translate(0, 1, 0); return slep(barva(k.toNonIndexed(), '#a59c8e'), kvadr(0.66, 0.95, 0.06, 0, 1.3, -0.3, '#3a3733')); },
  ruze: () => slep(...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, d = 0.75 * Math.sqrt((i + 0.5) / 9); return barva(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.05, 0).translate(d * Math.cos(a), 0.28 + (i % 2) * 0.16, d * Math.sin(a)), i % 3 ? '#d8668b' : '#4d7a3c'); })),
  dlazdeni: () => slep(kvadr(1.7, 0.05, 2.6, 0, 0.02, -0.3, '#8c8a86')),
  sochaPodstavec: () => slep(valec(1.7, 1.7, 0.18, 0, 12, '#a8a294'), valec(1.25, 1.25, 0.2, 0.16, 12, '#b0aa9c'), kvadr(0.95, 1.15, 0.95, 0, 0.9, 0, KAMEN), kvadr(1.15, 0.16, 1.15, 0, 1.5, 0, KAMEN), ...socha(1.56)),
  sochaSloup: () => slep(kvadr(0.8, 1.9, 0.8, 0, 0.9, 0, KAMEN), kvadr(1, 0.18, 1, 0, 1.9, 0, KAMEN), ...socha(1.98)),
  infotabule: () => slep(...[-0.6, 0.6].map((x) => kvadr(0.12, 2, 0.12, x, 1, 0, '#6a4a30')), kvadr(1.2, 1, 0.08, 0, 1.35, 0, '#d8cdb2'), kvadr(1.6, 0.1, 0.6, 0, 2.05, 0, '#5a3c28')),
  lavicka: () => slep(...[-0.6, 0.6].map((x) => kvadr(0.1, 0.42, 0.4, x, 0.21, 0, '#5b5f60')), kvadr(1.6, 0.07, 0.42, 0, 0.45, 0, '#8a6240')),
  kriz: () => slep(kvadr(0.7, 1.1, 0.5, 0, 0.55, 0, KAMEN), kvadr(0.18, 1.7, 0.16, 0, 1.9, 0, KAMEN), kvadr(1, 0.18, 0.16, 0, 2.2, 0, KAMEN)),
  kamenKolik: () => slep(valec(0.1, 0.08, 0.75, 0, 6, '#57534c'), barva(new THREE.IcosahedronGeometry(0.11, 0).translate(0, 0.8, 0), '#57534c')),
  // Dvůr za průjezdem: popelnice, zákaz stání a lampa na zdi
  popelniceZluta: popelnice('#e8c81e'), popelniceCerna: popelnice('#2b2e30'),
  zakazStani: () => slep(kruh(0.36, 2.95, 0.03, '#c22f2c'), kruh(0.27, 2.95, 0.05, '#2458a6'), barva(new THREE.BoxGeometry(0.56, 0.08, 0.02).rotateZ(-0.785).translate(0, 2.95, -0.06), '#c22f2c'), kvadr(0.66, 0.4, 0.03, 0, 2.35, 0, '#f1efe8'), kvadr(0.06, 3.3, 0.06, 0, 1.65, 0.04, '#7a2f2a')),
  lampaKrk: () => slep(tyc([0, 4.1, 0], [0, 4.7, -0.05], 0.035, '#8d9896'), tyc([0, 4.7, -0.05], [0, 4.85, -0.4], 0.035, '#8d9896'), tyc([0, 4.85, -0.4], [0, 4.6, -0.7], 0.035, '#8d9896'), barva(new THREE.CylinderGeometry(0.06, 0.32, 0.3, 9).translate(0, 4.45, -0.72), '#7f918f'), barva(new THREE.IcosahedronGeometry(0.1, 0).translate(0, 4.3, -0.72), '#fff3cf')),
  stropniSvetlo: () => slep(kvadr(0.5, 0.12, 0.5, 0, 3.36, 0, '#fff0c4', true)), stropniSvetloNizke: () => slep(kvadr(0.3, 0.08, 0.7, 0, 2.54, 0, '#fff0c4', true)),
  // Novohradská: velký kontejner a žlutá zahradní zeď s taškami nahoře
  kontejner: kontejner('#2c3032', '#24282a'), kontejnerModry: kontejner('#2440c8', '#1d34a8'), kontejnerHnedy: kontejner('#5a3d2e', '#4c3326'), kontejnerZeleny: kontejner('#3f7a4c', '#7fae8c'), kontejnerZluty: kontejner('#e3c227', '#cfae1c'),
  zlutaZed: () => slep(kvadr(3.9, 3.2, 0.3, 0, 0.9, 0, '#e2a63c'), kvadr(3.9, 0.12, 0.56, 0, 2.54, 0, '#9c4636')),
  // Staveniště: dílec drátěného plotu, buňky, palety, řezivo, písek a míchačka
  plotDilec: () => slep(...[-1.68, 1.68].map((x) => kvadr(0.05, 2, 0.05, x, 1.05, 0, '#b4b9bb')), ...[0.12, 2.02].map((y) => kvadr(3.4, 0.05, 0.05, 0, y, 0, '#b4b9bb')), ...[-1.2, -0.72, -0.24, 0.24, 0.72, 1.2].map((x) => kvadr(0.02, 1.9, 0.02, x, 1.05, 0, '#9da3a6')), kvadr(3.4, 0.02, 0.02, 0, 0.75, 0, '#9da3a6'), kvadr(3.4, 0.02, 0.02, 0, 1.4, 0, '#9da3a6'), kvadr(0.24, 0.14, 0.7, 1.7, 0.07, 0, '#8d8a83')),
  bunkaModra: () => bunka('#3f73ad'), bunkaBila: () => bunka('#e8e8e2'),
  paletaBila: () => slep(kvadr(1.2, 0.14, 1.2, 0, 0.07, 0, '#b98d54'), kvadr(1.15, 0.9, 1.15, 0, 0.6, 0, '#eceae4'), kvadr(1.05, 0.2, 1.05, 0, 1.1, 0, '#e2e0d8')),
  paletaModra: () => slep(kvadr(1.2, 0.14, 1.2, 0, 0.07, 0, '#b98d54'), kvadr(1.18, 1.5, 1.18, 0, 0.88, 0, '#3f8fc4')), paletaCihel: () => slep(kvadr(1.2, 0.14, 1.2, 0, 0.07, 0, '#b98d54'), kvadr(1.12, 1.0, 1.12, 0, 0.64, 0, '#b5573c'), kvadr(1.14, 0.03, 1.14, 0, 0.48, 0, '#8f4430'), kvadr(1.14, 0.03, 1.14, 0, 0.82, 0, '#8f4430')),
  rezivo: () => slep(...[0, 1, 2, 3].map((i) => kvadr(1.3 - i * 0.12, 0.16, 4.2 - (i % 2) * 0.4, (i % 2) * 0.05, 0.22 + i * 0.18, 0, i % 2 ? '#dcb56c' : '#e6c27c')), ...[-1.3, 1.3].map((z) => kvadr(1.3, 0.14, 0.14, 0, 0.07, z, '#a07a48'))),
  pisek: () => slep(barva(new THREE.ConeGeometry(2.4, 1.5, 9).translate(0, 0.7, 0), '#d9bd84')), sterkKopa: () => slep(barva(new THREE.ConeGeometry(2, 1.2, 8).translate(0, 0.55, 0), '#a3a19b')),
  michacka: () => slep(barva(new THREE.CylinderGeometry(0.28, 0.45, 0.8, 9).rotateX(0.6).translate(0, 1.05, 0), '#e8792c'), kvadr(0.08, 1.0, 0.08, -0.5, 0.5, 0, '#4a4f52'), kvadr(0.08, 1.0, 0.08, 0.5, 0.5, 0, '#4a4f52'), kvadr(1.1, 0.08, 0.9, 0, 0.12, 0, '#4a4f52')),
  // Okolí škol: závora, vysoký červený plot u hřiště, bouda na nářadí
  zavora: () => slep(kvadr(0.42, 1.15, 0.42, 0, 0.57, 0, '#b3272b'), kvadr(0.5, 0.06, 0.5, 0, 1.17, 0, '#dfe1df'), ...Array.from({ length: 8 }, (_, i) => kvadr(0.09, 0.56, 0.06, -0.06 * i * 0.56, 1.35 + i * 0.555, -0.24, i % 2 ? '#c6332f' : '#f4f2ec'))),
  zakazVjezdu: () => slep(kruh(0.34, 2.35, 0.03, '#c22f2c'), kruh(0.25, 2.35, 0.05, '#f7f5ef'), kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, '#9aa0a3')),
  cervenyPlot: () => slep(kvadr(0.09, 3.7, 0.09, -1.45, 1.75, 0, '#a5302f'), ...[0.1, 1.22, 2.38, 3.5].map((y) => kvadr(2.9, 0.05, 0.05, 0, y, 0, '#a5302f')), ...[-0.95, -0.45, 0.05, 0.55, 1.05].map((x) => kvadr(0.025, 3.4, 0.025, x, 1.8, 0, '#b04442')), ...[0.65, 1.8, 2.94].map((y) => kvadr(2.9, 0.02, 0.02, 0, y, 0, '#b04442'))),
  cervenaBrana: () => slep(...[-1.7, 1.7].map((x) => kvadr(0.14, 2.6, 0.14, x, 1.3, 0, '#a5302f')), kvadr(3.5, 0.12, 0.12, 0, 2.55, 0, '#a5302f')),
  bouda: () => slep(kvadr(3, 2, 2.4, 0, 1, 0, '#9a6847'), barva(new THREE.CylinderGeometry(1.95, 1.95, 3.3, 3).rotateZ(Math.PI / 2).rotateX(Math.PI).scale(1, 0.36, 0.86).translate(0, 2.2, 0), '#a8764f'), kvadr(1, 1.7, 0.04, 0.4, 0.87, -1.21, '#7d5236')),
  // Linecká: hasičské auto, vlajka, plot školy na kamenné podezdívce, vrata do dvora
  hasicskeAuto: () => slep(kvadr(2.4, 1.9, 4.6, 0, 1.75, 1.1, '#c4261f'), kvadr(2.4, 1.75, 1.9, 0, 1.55, -2.2, '#c4261f'), kvadr(2.2, 0.75, 0.05, 0, 1.95, -3.16, '#26323a'), ...[-1.21, 1.21].flatMap((x) => [kvadr(0.04, 0.7, 1.2, x, 1.95, -2.3, '#26323a'), kvadr(0.04, 0.22, 6.4, x, 1.12, 0.1, '#f4f2ec'), kvadr(0.05, 1.1, 1.2, x, 1.95, 0, '#b9bec1'), kvadr(0.05, 1.1, 1.2, x, 1.95, 1.5, '#b9bec1')]),
    kvadr(2.45, 0.35, 0.3, 0, 0.65, -3.15, '#e9e7e0'), kvadr(2.2, 0.35, 6.3, 0, 0.6, 0.1, '#2b2e30'), ...[-0.75, 0.75].flatMap((x) => [kvadr(0.4, 0.2, 0.4, x, 2.55, -2.2, '#2f7fe0', true), kvadr(0.35, 0.2, 0.05, x, 0.95, -3.17, '#fff3c8', true)]), ...[-0.35, 0.35].map((x) => kvadr(0.07, 0.07, 4.2, x, 2.85, 0.9, '#d3d6d7')), ...[-1, -0.4, 0.2, 0.8, 1.4, 2, 2.6].map((z) => kvadr(0.7, 0.05, 0.06, 0, 2.85, z, '#d3d6d7')),
    ...[-1.05, 1.05].flatMap((x) => [-2.1, 2.1].map((z) => barva(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 10).rotateZ(Math.PI / 2).translate(x, 0.5, z), '#1c1e20')))),
  vlajka: () => slep(kvadr(0.05, 0.05, 1.5, 0, 0, -0.75, '#c9ccca').rotateX(0.6), kvadr(0.02, 0.4, 0.85, 0, 0.35, -0.75, '#f4f2ec'), kvadr(0.02, 0.4, 0.85, 0, -0.05, -0.75, '#cf2f2f'), kvadr(0.03, 0.42, 0.28, 0, 0.15, -0.48, '#2458a6')).translate(0, 4.9, 0),
  plotSkola: () => slep(kvadr(3.02, 1.5, 0.4, 0, 0, 0, '#8a8378'), kvadr(3.02, 0.09, 0.5, 0, 0.78, 0, '#a59e92'), kvadr(0.3, 1.1, 0.3, 1.5, 1.35, 0, '#e4e8ec'), kvadr(2.7, 0.08, 0.05, 0, 1.05, 0.04, '#7a3a24'), kvadr(2.7, 0.08, 0.05, 0, 1.55, 0.04, '#7a3a24'), ...Array.from({ length: 13 }, (_, i) => kvadr(0.15, 0.8, 0.035, -1.26 + i * 0.21, 1.3, 0, i % 3 ? '#a8502f' : '#98452a'))),
  dvorniVrata: () => slep(kvadr(0.4, 2.2, 0.4, -2.1, 1.1, 0, '#8c8272'), kvadr(0.4, 2.2, 0.4, 2.1, 1.1, 0, '#8c8272'), ...[-1.05, 1].map((x) => kvadr(1.8, 1.9, 0.06, x, 1, 0, '#6b7378')), kvadr(3.8, 0.06, 0.09, 0, 1.75, 0, '#565e63')),
  tuje: () => slep(barva(new THREE.ConeGeometry(0.75, 4.4, 7).translate(0, 2.3, 0), '#3f5a33'), barva(new THREE.CylinderGeometry(0.72, 0.6, 1.9, 7).translate(0, 1.1, 0), '#3a5430')),
  // Českobudějovická: zeď z hrubého kamene s pletivem, zeď u parkoviště, dřevěný plot, zábradlí, záhony s okrasnou trávou, balvany a bílé koule
  kamennaZed: () => slep(kvadr(3.02, 2.1, 0.4, 0, 0.3, 0, '#5f5e5a'), kvadr(3.04, 0.1, 0.5, 0, 1.4, 0, '#4b4b49'), ...Array.from({ length: 10 }, (_, i) => kvadr(0.5, 0.24, 0.46, -1.2 + (i % 5) * 0.6 + (i > 4 ? 0.15 : 0), i > 4 ? 1.05 : 0.45, 0, i % 3 ? '#6b6a65' : '#54534f')), kvadr(0.06, 1.2, 0.06, 1.4, 2, 0, '#4d5558'), ...[1.75, 2.15, 2.55].map((y) => kvadr(3.02, 0.025, 0.025, 0, y, 0, '#7d8588'))),
  zedParkoviste: () => slep(kvadr(3.02, 1.7, 0.3, 0, 0.25, 0, '#8f8c85'), kvadr(3.04, 0.08, 0.4, 0, 1.13, 0, '#a5a29a'), ...[-0.75, 0.75].map((x) => kvadr(0.06, 1.2, 0.06, x, 1.75, 0, '#8a3a34')), ...[1.35, 1.8, 2.25].map((y) => kvadr(3.02, 0.03, 0.03, 0, y, 0, '#8a3a34'))),
  tmavyPlot: () => slep(kvadr(3.02, 1.2, 0.3, 0, 0.1, 0, '#e3cf98'), kvadr(0.3, 1.6, 0.34, 1.5, 1.4, 0, '#ece3c8'), ...Array.from({ length: 11 }, (_, i) => kvadr(0.22, 1.3 + 0.25 * Math.sin((i + 0.5) / 11 * Math.PI), 0.04, -1.22 + i * 0.245, 1.35 + 0.125 * Math.sin((i + 0.5) / 11 * Math.PI), 0, i % 2 ? '#3a2c26' : '#32261f'))),
  tujeVelka: () => slep(barva(new THREE.ConeGeometry(1.5, 6.2, 7).translate(0, 3.7, 0), '#43583a'), barva(new THREE.CylinderGeometry(1.45, 1.2, 2.6, 7).translate(0, 1.5, 0), '#3b4f34')),
  bilyPlot: () => slep(kvadr(0.26, 1.15, 0.26, 1.2, 0.55, 0, '#8a7f70'), ...[0.3, 0.8].map((y) => kvadr(2.2, 0.08, 0.05, 0, y, 0.03, '#dfe0dc')), ...Array.from({ length: 11 }, (_, i) => kvadr(0.15, 0.95, 0.03, -1.0 + i * 0.2, 0.58, 0, '#f4f4f0'))),
  zabradliStribrne: zabradli('#b9c0c3', [0.2, 1.0], 1.05, [-1.2, 1.2], 2.5, 8), zabradliZelene: zabradli('#2f6b4a', [0.52, 1.0], 1.05, [-1.2, 1.2], 2.5),
  zahonTravy: () => slep(...[[-1, 0.3, 1.5], [0.2, -0.3, 1.25], [1.1, 0.25, 1.6]].flatMap(([x, z, v]) => [barva(new THREE.CylinderGeometry(0.34, 0.12, v * 0.6, 6, 1, true).translate(x, v * 0.3, z), '#a9924e'), barva(new THREE.ConeGeometry(0.34, v * 0.6, 6, 1, true).translate(x, v * 0.9, z), x > 0.5 ? '#d3b074' : '#dcbf84')]), ...[[-0.4, -0.4, 0.4], [0.7, -0.5, 0.36], [-1.4, -0.3, 0.34], [0.5, 0.6, 0.38], [1.6, -0.2, 0.33]].map(([x, z, r], i) => barva(new THREE.IcosahedronGeometry(r, 0).translate(x, r * 0.7, z), ['#6b4a42', '#7d8a4e', '#5a4038'][i % 3]))),
  balvan: () => slep(barva(new THREE.IcosahedronGeometry(0.85, 0).scale(1.25, 0.75, 0.9).rotateY(0.6).translate(0, 0.42, 0), '#98948b')),
  koule: () => slep(...[[-0.95, 0.62, 0.1], [0.35, 0.85, 0], [1.35, 0.35, -0.3]].flatMap(([x, r, z]) => [...[0, 1, 2, 3].map((i) => barva(new THREE.TorusGeometry(r, 0.03, 3, 12).rotateY(i * Math.PI / 4).translate(x, r + 0.05, z), '#f6f6f2')), barva(new THREE.TorusGeometry(r, 0.03, 3, 12).rotateX(Math.PI / 2).translate(x, r + 0.05, z), '#f6f6f2')])),
  // Kostelní a Masná: světlo na lanech přes ulici, značky, černé sloupky, stolky u kavárny a květináče u hotelu
  lampaLano: () => slep(tyc([-4.7, 6.35, 0], [0, 6.05, 0], 0.018, '#3a3f43'), tyc([0, 6.05, 0], [4.7, 6.35, 0], 0.018, '#3a3f43'), kvadr(1.5, 0.12, 0.26, 0, 6, 0, '#cfd3d2'), kvadr(1.36, 0.05, 0.2, 0, 5.92, 0, '#fff3cf', true)),
  zona30Konec: () => slep(kvadr(0.06, 2.6, 0.06, 0, 1.3, 0.04, '#9aa0a3'), kvadr(0.8, 0.95, 0.03, 0, 2.5, 0, '#f4f4f0'), kruh(0.25, 2.42, 0.04, '#b9bcbc'), kruh(0.18, 2.42, 0.05, '#f7f5ef'), barva(new THREE.BoxGeometry(1.1, 0.07, 0.02).rotateZ(-0.86).translate(0, 2.5, -0.06), '#3a3d40')),
  stop: () => slep(kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, '#9aa0a3'), barva(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 8).rotateY(Math.PI / 8).rotateX(-Math.PI / 2).translate(0, 2.4, 0), '#f7f5ef'), barva(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 8).rotateY(Math.PI / 8).rotateX(-Math.PI / 2).translate(0, 2.4, 0), '#c22f2c'), kvadr(0.52, 0.13, 0.02, 0, 2.4, -0.03, '#f7f5ef'), kvadr(0.5, 0.5, 0.03, 0, 1.7, 0, '#f4f4f0')),
  cernySloupek: () => slep(valec(0.065, 0.055, 0.95, 0, 7, '#24272b'), barva(new THREE.IcosahedronGeometry(0.08, 0).translate(0, 0.98, 0), '#24272b')),
  stolek: () => slep(valec(0.05, 0.05, 0.7, 0, 6, '#3a3d40'), valec(0.36, 0.36, 0.05, 0.7, 10, '#e9dcc0'), barva(new THREE.CylinderGeometry(0.05, 0.035, 0.09, 6).translate(0.1, 0.8, 0.05), '#f7f5ef'), ...[-0.72, 0.72].flatMap((z) => [kvadr(0.38, 0.05, 0.38, 0, 0.45, z, '#8a5a3c'), kvadr(0.38, 0.45, 0.04, 0, 0.7, z * 1.24, '#8a5a3c'), kvadr(0.3, 0.44, 0.3, 0, 0.22, z, '#3a3d40')])),
  zlatyKvetinac: () => slep(kvadr(0.5, 0.75, 0.5, 0, 0.37, 0, '#d9b45a'), barva(new THREE.ConeGeometry(0.3, 1.25, 7).translate(0, 1.35, 0), '#3f6a3f')),
  misaKvetin: () => slep(valec(0.55, 0.28, 0.5, 0, 9, '#33363a'), ...kytky(0.5, 0.6, 7, 0.2)),
  // Nové domovy: zelený plot školky se žlutými sloupky, branka, nástěnka, síťový a živý plot, laťky kolem popelnic, sušák, kola ve stojanu
  plotSkolka: () => slep(kvadr(2.5, 0.5, 0.24, 0, 0, 0, '#8d887c'), valec(0.055, 0.055, 1.75, 0, 6, '#e3cf2a').translate(-1.25, 0, 0), ...[0.42, 1.42].map((y) => kvadr(2.45, 0.06, 0.04, 0, y, 0, '#2f5f45')), ...Array.from({ length: 9 }, (_, i) => kvadr(0.035, 1.12, 0.035, -1.04 + i * 0.26, 0.93, 0, '#35694c'))),
  brankaSkolka: () => slep(...[-0.85, 0.85].map((x) => valec(0.07, 0.07, 1.95, 0, 6, '#e3cf2a').translate(x, 0, 0)), kvadr(0.05, 0.55, 1.3, -0.8, 0.42, 0.68, '#2f5f45'), ...Array.from({ length: 6 }, (_, i) => kvadr(0.03, 0.85, 0.03, -0.8, 1.1, 0.12 + i * 0.23, '#35694c')), kvadr(0.04, 0.05, 1.3, -0.8, 1.52, 0.68, '#2f5f45')),
  tabule: () => slep(kvadr(0.06, 2.3, 0.06, -0.3, 1.15, 0, '#e3cf2a'), kvadr(0.06, 2.3, 0.06, 0.3, 1.15, 0, '#e3cf2a'), kvadr(0.7, 0.5, 0.05, 0, 2.0, 0, '#f1efe6'), ...[-0.16, 0.16].map((x) => kvadr(0.24, 0.34, 0.02, x, 2.0, -0.035, '#b9cbd6'))),
  kere: () => slep(...[[-0.7, 0.75, 0.1], [0.5, 0.9, -0.2], [0.1, 0.65, 0.7], [1.2, 0.6, 0.4]].map(([x, r, z], i) => barva(new THREE.IcosahedronGeometry(r, 0).scale(1, 1.1, 1).translate(x, r * 0.9, z), ['#6f7f4a', '#5f7142', '#7c8a50', '#667846'][i]))),
  plotSit: () => slep(kvadr(2.62, 0.7, 0.3, 0, 0, 0, '#9a958a'), kvadr(0.07, 1.7, 0.07, -1.3, 0.85, 0, '#a5968c'), kvadr(2.6, 1.3, 0.04, 0, 0.98, 0, '#1f3d33'), kvadr(2.6, 0.04, 0.06, 0, 1.63, 0, '#7d8588')),
  zivyPlot: () => slep(barva(new THREE.BoxGeometry(2.15, 1.9, 0.9).translate(0, 0.9, 0), '#4a5f36'), ...[-0.7, 0, 0.7].map((x, i) => barva(new THREE.IcosahedronGeometry(0.62, 0).scale(1, 0.6, 0.85).translate(x, 1.8, 0), i % 2 ? '#546b3d' : '#43572f'))),
  zabradliSede: zabradli('#7d8c94', [0.55, 1.02], 1.05, [-1.2, -0.4, 0.4, 1.2], 2.5),
  znacka12t: () => slep(kruh(0.36, 2.2, 0.035, '#c22f2c'), kruh(0.27, 2.2, 0.05, '#f7f5ef'), ...[[-0.13, 0.05, 0.22], [0.02, 0.05, 0.22], [0.14, 0.05, 0.15]].map(([x, s, v]) => kvadr(s, v, 0.02, x, 2.2, -0.06, '#23262b'))),
  latkovyPlot: () => slep(...[-1.3, 1.3].map((x) => kvadr(0.07, 1.75, 0.07, x, 0.87, 0, '#8d979b')), ...Array.from({ length: 11 }, (_, i) => kvadr(2.6, 0.1, 0.04, 0, 0.2 + i * 0.15, 0, i % 3 ? '#5b3328' : '#6b3d2f'))),
  susak: () => slep(...[-1.7, 1.7].flatMap((x) => [kvadr(0.07, 1.95, 0.07, x, 0.97, 0, '#7d6a5c'), kvadr(0.06, 0.06, 1.1, x, 1.9, 0, '#7d6a5c')]), ...[-0.45, -0.15, 0.15, 0.45].map((z) => kvadr(3.4, 0.015, 0.015, 0, 1.9, z, '#d9d9d2'))),
  koloCervene: kolo('#c23a2e'), koloModre: kolo('#2f6fae'), koloZelene: kolo('#4d9a4a'), koloOranzove: kolo('#e08a2c'),
  stojanKol: () => slep(kvadr(2.7, 0.05, 0.05, 0, 0.05, 0, '#9aa0a3'), kvadr(2.7, 0.04, 0.04, 0, 0.5, 0, '#9aa0a3'), ...Array.from({ length: 9 }, (_, i) => kvadr(0.03, 0.5, 0.03, -1.3 + i * 0.325, 0.27, 0, '#9aa0a3'))),
  tabuleStoj: () => slep(...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.62, 1.05, 0.04).rotateX(s * 0.18).translate(0, 0.53, s * 0.12), '#2b2e2c')), ...[0.7, 0.55, 0.4].map((y, i) => barva(new THREE.BoxGeometry(0.4 - i * 0.07, 0.05, 0.02).rotateX(-0.18).translate(0, y, -0.12 - (0.53 - y) * 0.19), '#e9e7dc'))),
  strisska: () => slep(kvadr(2.0, 0.05, 1.0, 0, 2.65, -0.5, '#bcd0cf'), kvadr(2.04, 0.08, 0.05, 0, 2.65, -1.0, '#e9ecea'), ...[-0.85, 0.85].map((x) => barva(new THREE.BoxGeometry(0.05, 0.05, 1.0).rotateX(-0.5).translate(x, 2.4, -0.42), '#e9ecea')), kvadr(1.5, 0.16, 0.7, 0, 0.06, -0.35, '#b5b0a5')),
  schranky: () => slep(...[0, 1, 2, 3].map((i) => kvadr(0.4, 0.24, 0.12, 0, 0.85 + i * 0.27, 0, '#eceeec'))),
  truhlik: () => slep(valec(0.2, 0.3, 0.26, 0, 8, '#8f5638'), ...kytky(0.26, 0.32, 6, 0.13)),
  // Brána hřbitova: kulatá modrá značka „jen pro pěší“
  jenPesky: () => slep(kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, '#9aa0a3'), kruh(0.34, 2.35, 0.03, '#f4f4f0'), kruh(0.31, 2.35, 0.045, '#2458a6'), kvadr(0.09, 0.2, 0.02, 0, 2.36, -0.055, '#f4f4f0'), kvadr(0.09, 0.09, 0.02, 0, 2.53, -0.055, '#f4f4f0'), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.045, 0.2, 0.02).rotateZ(s * 0.3).translate(s * 0.045, 2.19, -0.055), '#f4f4f0'))),
  // Omlenická a Školní: modrý drátěný plot, betonový plot se vzorem kamene, gabion (kameny v drátěném koši), šedá vrata, zastávka, hranice dřeva
  modryPlot: () => slep(kvadr(2.52, 0.55, 0.16, 0, 0, 0, '#c4bfae'), kvadr(0.08, 2.0, 0.08, -1.25, 1.0, 0, '#2a5fae'), ...[0.4, 0.95, 1.5, 1.88].map((y) => kvadr(2.5, 0.03, 0.03, 0, y, 0, '#3a6fb8')), ...Array.from({ length: 11 }, (_, i) => kvadr(0.018, 1.55, 0.018, -1.04 + i * 0.208, 1.12, 0, '#4678ba'))),
  modraPlachta: () => slep(kvadr(2.52, 0.55, 0.16, 0, 0, 0, '#c4bfae'), kvadr(0.08, 2.0, 0.08, -1.25, 1.0, 0, '#2a5fae'), kvadr(2.5, 1.5, 0.03, 0, 1.08, 0, '#244f8f'), ...[0.4, 1.88].map((y) => kvadr(2.5, 0.04, 0.05, 0, y, 0, '#3a6fb8'))),
  betonPlot: () => slep(kvadr(2.02, 0.7, 0.1, 0, 0.05, 0, '#b8a27c'), kvadr(2.02, 0.5, 0.12, 0, 0.65, 0, '#c4ae86'), kvadr(2.02, 0.5, 0.1, 0, 1.15, 0, '#bba67f'), kvadr(2.02, 0.42, 0.12, 0, 1.6, 0, '#c8b38c'), kvadr(0.16, 1.95, 0.18, 1.0, 0.95, 0, '#ab9671'), ...Array.from({ length: 8 }, (_, i) => kvadr(0.34 + (i % 3) * 0.08, 0.13, 0.15, -0.75 + (i % 4) * 0.48, 0.6 + Math.floor(i / 4) * 0.62 + (i % 2) * 0.22, 0, i % 3 ? '#a8926b' : '#d2bf98'))),
  gabion: () => slep(kvadr(2.52, 2.3, 0.5, 0, 0.6, 0, '#5c6063'), ...Array.from({ length: 18 }, (_, i) => kvadr(0.3 + (i % 4) * 0.05, 0.2, 0.54, -1.05 + (i % 6) * 0.42, 0.35 + Math.floor(i / 6) * 0.5 + (i % 2) * 0.14, 0, ['#484c4f', '#74787a', '#666a6d'][i % 3])), ...[-1.25, 0, 1.25].map((x) => kvadr(0.03, 1.8, 0.58, x, 0.86, 0, '#9aa0a3')), ...[0.6, 1.2, 1.74].map((y) => kvadr(2.52, 0.025, 0.58, 0, y, 0, '#9aa0a3'))),
  sedaVrata: () => slep(kvadr(2.55, 1.55, 0.06, 0, 0.95, 0, '#a5a9ab'), ...[0.45, 0.85, 1.25, 1.6].map((y) => kvadr(2.55, 0.03, 0.08, 0, y, 0, '#8d9294')), kvadr(0.1, 1.85, 0.1, -1.28, 0.9, 0, '#7d8285')),
  pristresek: () => slep(...[-1.9, 1.9].flatMap((x) => [kvadr(0.08, 2.4, 0.08, x, 1.2, 0.6, '#5d666a'), kvadr(0.05, 1.7, 1.0, x, 1.2, 0.1, '#a9c3c6')]), kvadr(3.8, 1.7, 0.05, 0, 1.2, 0.62, '#b4ccce'), kvadr(4.2, 0.09, 1.7, 0, 2.45, -0.05, '#737d81'), kvadr(4.24, 0.16, 0.06, 0, 2.45, -0.9, '#2f5f8f'), kvadr(2.6, 0.07, 0.4, 0, 0.5, 0.36, '#a9713f'), ...[-1, 1].map((x) => kvadr(0.07, 0.5, 0.3, x, 0.25, 0.36, '#5d666a'))),
  oznacnik: () => slep(kvadr(0.07, 2.9, 0.07, 0, 1.45, 0, '#8d9598'), kvadr(0.62, 0.46, 0.05, 0, 2.65, 0, '#f2f0e6'), kvadr(0.62, 0.12, 0.06, 0, 2.94, 0, '#e3b92c'), kvadr(0.34, 0.16, 0.07, 0, 2.66, 0, '#2b4f7f'), kvadr(0.26, 0.05, 0.08, 0, 2.7, 0, '#dfe8ee'), kvadr(0.42, 0.55, 0.05, 0, 1.55, 0, '#e6e8e4')),
  drevo: () => slep(...Array.from({ length: 28 }, (_, i) => barva(new THREE.CylinderGeometry(0.17, 0.17, 1.1 + (i % 3) * 0.08, 6, 1).rotateX(Math.PI / 2).rotateZ(i).translate(-2.1 + (i % 10) * 0.46 + (i > 9 ? 0.2 : 0), 0.16 + Math.floor(i / 10) * 0.3, 0), ['#a9805a', '#c29a6c', '#8f6846'][i % 3])), kvadr(4.5, 0.05, 1.2, 0, 1.02, 0, '#6f5a4c')),
  skrinElektro: () => slep(...[-0.62, 0.62].map((x) => kvadr(1.18, 1.55, 0.45, x, 0.8, 0, '#e8e8e3')), ...[-0.92, -0.32, 0.32, 0.92].map((x) => kvadr(0.5, 1.3, 0.03, x, 0.85, -0.23, '#dcdcd6')), kvadr(2.5, 0.16, 0.5, 0, 0.06, 0, '#8f8f8a')),
  dodavka: () => slep(kvadr(1.9, 1.6, 3.7, 0, 1.25, 0.65, '#eef0ee'), kvadr(1.86, 0.75, 1.35, 0, 0.82, -1.85, '#eef0ee'), barva(new THREE.CylinderGeometry(0.62, 1.3, 0.75, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.75).translate(0, 1.55, -1.45), '#2c3e4d'), kvadr(1.84, 0.2, 5.0, 0, 0.42, 0, '#33383d'), kvadr(1.5, 0.16, 0.05, 0, 0.8, -2.55, '#d9d6c8'), kvadr(1.4, 0.7, 0.04, 0, 1.6, 2.51, '#33424d'), ...[-1.55, 1.5].map((z) => barva(new THREE.CylinderGeometry(0.36, 0.36, 1.94, 8).rotateZ(Math.PI / 2).translate(0, 0.36, z), '#25272b'))),
  zabradliHnede: zabradli('#7a4a34', [0.55, 1.02], 1.05, [-1.2, 0, 1.2], 2.5),
  // Kulatý strom v ostrůvku s keři (roh Horské)
  ostruvek: () => slep(tyc([0, 0, 0], [0, 2, 0], 0.13, '#5b4636'), barva(new THREE.IcosahedronGeometry(2, 1).scale(1.15, 0.62, 1.15).translate(0, 2.9, 0), '#5f8a45'), ...Array.from({ length: 7 }, (_, i) => barva(new THREE.IcosahedronGeometry(0.75, 0).scale(1, 0.8, 1).translate(-2.4 + i * 0.8, 0.45, (i % 2) * 0.7 - 0.3), i % 2 ? '#6d5a3e' : '#5f6f40'))),
  // Lampa s městským rozhlasem
  rozhlas: () => slep(tyc([0, 0, 0], [0, 7.2, 0], 0.08, '#4a565c'), tyc([0, 7.2, 0], [0, 7.7, -1.6], 0.05, '#4a565c'), kvadr(0.3, 0.1, 0.7, 0, 7.7, -1.8, '#c9cdca'), ...[-1, 1].map((s) => barva(new THREE.CylinderGeometry(0.3, 0.08, 0.5, 9).rotateZ(-s * Math.PI / 2).translate(s * 0.4, 4.6, 0), '#a9aea2'))),
  znackaP: () => slep(kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, '#9aa0a3'), kvadr(0.5, 0.75, 0.03, 0, 2.2, 0, '#2458a6'), kvadr(0.07, 0.36, 0.02, 0.1, 2.3, -0.02, '#f4f4f0'), kvadr(0.2, 0.06, 0.02, 0, 2.45, -0.02, '#f4f4f0'), kvadr(0.2, 0.06, 0.02, 0, 2.29, -0.02, '#f4f4f0'), kvadr(0.06, 0.2, 0.02, -0.1, 2.37, -0.02, '#f4f4f0')),
  dejPrednost: () => slep(kvadr(0.06, 2.4, 0.06, 0, 1.2, 0.04, '#9aa0a3'), barva(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 3).rotateX(-Math.PI / 2).translate(0, 2.35, 0), '#c22f2c'), barva(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 3).rotateX(-Math.PI / 2).translate(0, 2.35, 0), '#f7f5ef')),
  zona30: () => slep(kvadr(0.06, 2.6, 0.06, 0, 1.3, 0.04, '#9aa0a3'), kvadr(0.8, 0.8, 0.03, 0, 2.4, 0, '#f4f4f0'), kruh(0.26, 2.3, 0.04, '#c22f2c'), kruh(0.18, 2.3, 0.05, '#f7f5ef'), kvadr(0.5, 0.08, 0.02, 0, 2.68, -0.02, '#2b2e30'), ...[-0.06, 0.06].map((x) => kvadr(0.07, 0.15, 0.02, x, 2.3, -0.055, '#2b2e30'))),
  krytKanalu: () => slep(barva(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 10).translate(0, 0.035, 0), '#4a4744')),
  bilaZerd: zabradli('#eceae2', [0.62], 0.7, [-1.4], 3), zelenePlot: zabradli('#2e7a55', [0.15, 1.02], 1.1, [-1.15, 1.15], 2.4, 12),
  stromek: () => slep(...[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => kvadr(0.07, 1.5, 0.07, x, 0.75, z, '#c49a5e'))), tyc([0, 0, 0], [0, 3, 0], 0.05, '#6b4f38'), barva(new THREE.IcosahedronGeometry(0.75, 0).scale(1, 1.35, 1).translate(0, 3.4, 0), '#7da556')),
};
// Pevné překážky: šířka, výška, délka
export const PREKAZKY: Record<string, [number, number, number]> = { ...STRIH_PREKAZKY, ...POHORSKA_DAL_PREKAZKY, ...OBCHVAT_PREKAZKY, ...SPORT_PREKAZKY, ...PUMPA_PREKAZKY, ...AREAL_PREKAZKY, ...SIDLISTE_PREKAZKY, ...PLAC_PREKAZKY, ...PIVOVAR_PREKAZKY, ...UDOLI_PREKAZKY, ...SBERNA_PREKAZKY, ...VYHLIDKA_PREKAZKY, ...LAZNE_PREKAZKY, modryPlot: [2.5, 2, 0.18], modraPlachta: [2.5, 2, 0.18], betonPlot: [2.05, 1.95, 0.2], gabion: [2.52, 1.8, 0.55], sedaVrata: [2.6, 1.8, 0.15], pristresek: [3.9, 2.4, 0.2], oznacnik: [0.12, 2.8, 0.12], drevo: [4.6, 1.1, 1.2], skrinElektro: [2.5, 1.6, 0.5], dodavka: [1.95, 2.05, 5.1], zabradliHnede: [2.5, 1.05, 0.12],
  plotSkolka: [2.5, 1.7, 0.2], plotSit: [2.62, 1.7, 0.3], zivyPlot: [2.1, 2, 0.8], zabradliSede: [2.5, 1.05, 0.12], znacka12t: [0.12, 2.5, 0.12], jenPesky: [0.12, 2.5, 0.12], latkovyPlot: [2.6, 1.8, 0.12], stojanKol: [2.7, 0.8, 1.4], tabuleStoj: [0.6, 1, 0.4], truhlik: [0.6, 0.5, 0.6],
  kamennaZed: [3.02, 2.6, 0.45], zedParkoviste: [3.02, 2.2, 0.35], tmavyPlot: [3.02, 2.2, 0.35], tujeVelka: [1.6, 5, 1.6], bilyPlot: [2.4, 1.1, 0.2], zabradliStribrne: [2.5, 1.05, 0.12], zabradliZelene: [2.5, 1.05, 0.12], balvan: [1.7, 0.95, 1.2], koule: [2.8, 1.5, 0.9], misaKvetin: [0.9, 0.7, 0.9], ostruvek: [0.4, 3, 0.4], rozhlas: [0.2, 7, 0.2], znackaP: [0.12, 2.5, 0.12], dejPrednost: [0.12, 2.5, 0.12], zona30: [0.12, 2.5, 0.12], zona30Konec: [0.12, 2.5, 0.12], stop: [0.12, 2.5, 0.12], cernySloupek: [0.13, 2.6, 0.13], stolek: [0.7, 0.85, 1.6], zlatyKvetinac: [0.5, 1.6, 0.5], ...Object.fromEntries(['Modry', 'Hnedy', 'Zeleny', 'Zluty'].map((b) => [`kontejner${b}`, [1.4, 1.4, 1.1]])), hasicskeAuto: [2.4, 2.9, 6.5], plotSkola: [3.02, 1.7, 0.45], dvorniVrata: [4.6, 2.2, 0.4], tuje: [1, 4, 1], plotDilec: [3.4, 2.1, 0.15], bunkaModra: [6.1, 2.7, 2.5], bunkaBila: [6.1, 2.7, 2.5], paletaBila: [1.2, 1.2, 1.2], paletaModra: [1.2, 1.6, 1.2], paletaCihel: [1.2, 1.15, 1.2], rezivo: [1.35, 0.85, 4.2], michacka: [1.1, 1.4, 0.9], zavora: [0.45, 1.2, 0.45], cervenyPlot: [2.9, 3.6, 0.12], bouda: [3, 2.6, 2.4], autobus: [2.5, 3, 12], autobusZeleny: [2.5, 3, 12], autobusZajezd: [2.5, 3, 12], velkyKvetinac: [1.6, 1.5, 1.6], kosBeton: [0.6, 0.8, 0.6], vitrina: [1.4, 2.3, 0.2], betonLavice: [2.4, 0.46, 0.55], kostka: [0.5, 0.46, 0.5],
  pomnik: [1.3, 2, 0.9], sochaPodstavec: [2.2, 1.6, 2.2], sochaSloup: [1, 4, 1], infotabule: [1.4, 2, 0.2], kriz: [0.7, 2.8, 0.5], stromek: [0.9, 1.5, 0.9], zelenePlot: [2.4, 1.1, 0.12], kontejner: [1.4, 1.4, 1.1], zlutaZed: [3.9, 2.6, 0.3], popelniceZluta: [0.6, 1.05, 0.6], popelniceCerna: [0.6, 1.05, 0.6], bilaZerd: [3, 0.7, 0.12] };
// Černý sloupek je pro fyziku vyšší než na pohled: kolo na něj jinak vyskočí a zůstane viset.
for (const b of ['Bile', 'Stribrne', 'Cerne', 'Modre', 'Cervene', 'Zlute']) PREKAZKY[`auto${b}`] = [1.75, 1.45, 4];
const LAKY: Record<string, string> = { autoBile: '#e9e9e4', autoStribrne: '#a9b0b5', autoCerne: '#2f3338', autoModre: '#3f5f86', autoCervene: '#a5342c', autoZlute: '#dcb023', dodavka: '#e6e8e6' };
const DOHLED = 170, KUS = 80;      // věci jsou slepené po čtvercích 80 × 80 m, dál než na 170 m se nekreslí
// Tenké a drobné věci nevrhají stín: skoro by nebyl vidět a telefon by je musel kreslit dvakrát.
const BEZ_STINU = /^(strihTyc|strihSvetla|strihTabule|plotLamely|branaMriz|sloupekZlutocerny|plotZelenaSit|zakaz15|merenyUsek|sloupTrubka|smerovySloupek|zelenyBalisek|sipkaZatacka|kruhovyObjezd|prikazVpravo|pozorKrizovatka|znacka70Hola|zelenyMost|zabranaStavba|plotModrobily|plotPlanky|plotRozvodna|kruhNaTabuli|vlajkaGrejp|smerovaDeska|praceNaSilnici|plotPneu|travaSucha|cihlyKupa|florbalBranka|plotHnedy|plotKovovy|plotCerveny|latkaTmava|houpacka|zrcadloSilnice|jednosmerka|kosOranzovy|vysokaSit|vlajkaKapka|svetlaStrechy|plotAreal|tenisSit|volejbalSit|bojka|plavec|lezici|sprcha|plotZeleny|branaSeda|nabijecka|antenaStrecha|pletivo|cervenyNizky|plotSkolka|modryPlot|modraPlachta|oznacnik|brankaSkolka|kolo|stojan|zluteKolo|latkovyPlot|susak|schranky|truhlik|strisska|tabule|plotDilec|bilyPlot|zelenePlot|zabradli|cernySloupek|kamenKolik|ruze|zahonTravy|znacka|zona30|kosDrevo|dlazdeni)/;

export class Mista {
  readonly skupina = new THREE.Group(); private kusy: { m: THREE.Mesh; x: number; z: number }[] = [];
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const mat = new THREE.Matrix4(); let c = 0;
    const kusy = new Map<string, THREE.BufferGeometry[]>(), listy = new Map<string, THREE.BufferGeometry[]>();
    for (const misto of [veci.nadrazi, veci.kulturak, veci.farske, veci.kostel, veci.pohorska, veci.belidlo, veci.dvur, veci.novohradska, veci.skoly, veci.poliklinika, veci.staveniste, veci.linecka, veci.ceskobudejovicka, veci.kostelni, veci.noveDomovy, veci.omlenicka, veci.oval, veci.omlenickaDal, veci.bazen, veci.sumavska, veci.siroka, veci.pivovarska, veci.udoli, veci.sidliste, veci.habadej, veci.stara, veci.lazne, veci.obchvat, veci.pohorskaDal]) {
      for (const [co, seznam] of Object.entries(misto.kusy)) {
        const R = ROSTLINY[co], tvar = LAKY[co] || (R && !R.pevne) ? new THREE.BufferGeometry() : R ? R.pevne!() : TVARY[co](), P = PREKAZKY[co], stin = BEZ_STINU.test(co) ? 'bez' : 'stin';
        for (const [x, sever, u, vyska] of seznam as number[][]) {      // čtvrté číslo = pevná výška, třeba pro věci plovoucí na hladině
          const y = vyska ?? mapa.vyska(x, -sever) + 0.03, klic = `${stin},${Math.floor(x / KUS)},${Math.floor(sever / KUS)}`;
          if (P) fyzika.zaparkuj(`misto-${c++}`, { x, y, z: -sever, uhel: u, sirka: P[0], vyska: P[1], delka: P[2] }, P[2] > 5);
          if (LAKY[co]) { parkoviste.pridej(mapa, x, y, -sever, u, LAKY[co], co === 'dodavka' ? 'dodavka' : undefined); continue; }
          if (R) { const l = klic.slice(klic.indexOf(',') + 1); let g = listy.get(l); if (!g) listy.set(l, g = []); g.push(kusZelene(co, mat.makeRotationY(u).setPosition(x, y, -sever), Math.abs(x * 0.731 + sever * 0.317) % 1)); if (!R.pevne) continue; }
          const kus = tvar.clone().applyMatrix4(mat.makeRotationY(u).setPosition(x, y, -sever)); let g = kusy.get(klic); if (!g) kusy.set(klic, g = []); g.push(kus);
          if (SVAHY.test(co)) { const t = kus.index ? kus.toNonIndexed() : kus, b = Float32Array.from(t.getAttribute('position').array); fyzika.pridejTvar(b, Uint32Array.from({ length: b.length / 3 }, (_, i) => i)); }
        }
      }
    }
    for (const [klic, g] of kusy) { const m = pevny(slep(...g)); m.castShadow = klic.startsWith('stin'); m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere!.center; this.skupina.add(m); this.kusy.push({ m, x: s.x, z: s.z }); }
    for (const g of listy.values()) { const m = zelen(g), s = m.geometry.boundingSphere!.center; this.skupina.add(m); this.kusy.push({ m, x: s.x, z: s.z }); }
  }
  // Zdálky nejsou vidět, tak je telefon nemusí kreslit.
  obnov(oko: THREE.Vector3) { parkoviste.obnov(oko); for (const k of this.kusy) k.m.visible = Math.hypot(oko.x - k.x, oko.z - k.z) < DOHLED; }
}
