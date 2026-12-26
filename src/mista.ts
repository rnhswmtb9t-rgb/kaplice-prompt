// Věci kolem míst podle fotek: autobusy a auta bez značek, vitríny, květináče, pomník, sochy, zábradlí. Kde stojí, je v data/mista-veci.json.
import * as THREE from 'three';
import veci from '../data/mista-veci.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { TVARY as NAMESTI, valec } from './namesti';
import { barva, dil, kvadr, modelKola, slep, tyc, vJednom } from './tvary';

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

// Zaparkované auto je jednodušší než to, ve kterém se jezdí, aby plné parkoviště telefon nezpomalilo. Předek míří k −z.
const kabina = (lak: string) => { const g = new THREE.CylinderGeometry(0.86, 1.1, 0.56, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 1.75).translate(0, 1.1, 0.25); return [barva(g, '#2c3e4d'), kvadr(1.24, 0.07, 2.16, 0, 1.41, 0.25, lak)]; };
const auto = (lak: string) => () => slep(kvadr(1.68, 0.44, 4, 0, 0.6, 0, lak), kvadr(1.6, 0.16, 3.9, 0, 0.34, 0, '#33383d'), ...kabina(lak), kvadr(1.5, 0.14, 4.06, 0, 0.7, 0, '#d9d6c8'), kvadr(0.8, 0.16, 4.08, 0, 0.68, 0, '#2b3035'),
  ...[-1.22, 1.22].map((z) => barva(new THREE.CylinderGeometry(0.33, 0.33, 1.76, 8).rotateZ(Math.PI / 2).translate(0, 0.33, z), '#25272b')));
const KAMEN = '#b9b2a2';
// Barokní socha: postava v plášti, zjednodušená
const socha = (y: number) => [valec(0.34, 0.2, 1.1, y, 7, KAMEN), valec(0.2, 0.24, 0.35, y + 1.1, 7, KAMEN), barva(new THREE.IcosahedronGeometry(0.15, 1).translate(0, y + 1.6, 0), KAMEN), kvadr(0.5, 0.14, 0.2, 0.05, y + 1.2, -0.18, KAMEN)];
const zabradli = (hex: string, pricle: number[], vyska: number, sloupky: number[], sirka: number, ryb = 0) => () => slep(...sloupky.map((x) => kvadr(0.1, vyska, 0.1, x, vyska / 2, 0, hex)), ...pricle.map((y) => kvadr(sirka, 0.09, 0.07, 0, y, 0, hex)), ...Array.from({ length: ryb }, (_, i) => kvadr(0.03, vyska - 0.25, 0.03, (i + 0.5) / ryb * sirka - sirka / 2, vyska / 2, 0, hex)));

const popelnice = (hex: string) => () => slep(kvadr(0.52, 0.86, 0.5, 0, 0.53, 0, hex), kvadr(0.58, 0.1, 0.58, 0, 1.0, 0, hex), kvadr(0.5, 0.06, 0.08, 0, 1.0, 0.32, '#24272a'), ...[-0.22, 0.22].map((x) => barva(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 7).rotateZ(Math.PI / 2).translate(x, 0.1, 0.22), '#24272a')));
const kruh = (r: number, y: number, tl: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, tl, 14).rotateX(Math.PI / 2).translate(0, y, -tl / 2), hex);

const TVARY: Record<string, () => THREE.BufferGeometry> = {
  autobus: () => autobus('#dfe3e4'), autobusZeleny: () => autobus('#5fae3c'), stojan: NAMESTI.stojan,
  kosBeton: () => slep(valec(0.3, 0.32, 0.8, 0, 9, '#8f8b84'), valec(0.24, 0.24, 0.02, 0.8, 9, '#33363a')),
  kosDrevo: () => slep(kvadr(0.44, 0.9, 0.44, 0, 0.47, 0, '#7a543c'), kvadr(0.48, 0.06, 0.48, 0, 0.94, 0, '#2b2e32')),
  vitrina: () => slep(...[-0.62, 0.62].map((x) => kvadr(0.08, 2.3, 0.08, x, 1.15, 0, '#c9ced1')), kvadr(1.24, 1.35, 0.12, 0, 1.52, 0, '#c9ced1'), ...[-1, 1].map((s) => kvadr(1.1, 1.2, 0.02, 0, 1.52, s * 0.065, '#41607a')), ...[-1, 1].flatMap((s) => [-0.28, 0.24].map((x) => kvadr(0.4, 0.62, 0.02, x, 1.6, s * 0.075, '#e9ebe6'))), kvadr(1.5, 0.08, 0.4, 0, 2.32, 0, '#5fae3c')),
  velkyKvetinac: () => slep(valec(0.55, 0.92, 1.25, 0, 12, '#cf4a2c'), valec(0.98, 0.98, 0.2, 1.2, 12, '#d9573a'), ...kytky(0.85, 1.45, 14, 0.32)),
  kostka: () => slep(kvadr(0.5, 0.46, 0.5, 0, 0.23, 0, '#cfcac1')),
  betonLavice: () => slep(kvadr(2.4, 0.46, 0.55, 0, 0.23, 0, '#cfcac1')),
  zluteKolo: () => slep(vJednom(modelKola('#e8bf1e').skupina), ...[[0.72, -0.62], [0.95, 0.5]].flatMap(([y, z]) => [kvadr(0.34, 0.2, 0.3, 0, y, z, '#b5653a'), ...kytky(0.18, y + 0.14, 5, 0.1).map((g) => g.translate(0, 0, z))])),
  autoBile: auto('#e9e9e4'), autoStribrne: auto('#a9b0b5'), autoCerne: auto('#2f3338'), autoModre: auto('#3f5f86'), autoCervene: auto('#a5342c'), autoZlute: auto('#dcb023'),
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
  kontejner: () => slep(kvadr(1.36, 0.95, 1.0, 0, 0.72, 0, '#2c3032'), kvadr(1.44, 0.26, 1.08, 0, 1.3, 0, '#24282a'), ...[-0.55, 0.55].flatMap((x) => [-0.38, 0.38].map((z) => kvadr(0.1, 0.24, 0.16, x, 0.12, z, '#15181a')))),
  zlutaZed: () => slep(kvadr(3.9, 3.2, 0.3, 0, 0.9, 0, '#e2a63c'), kvadr(3.9, 0.12, 0.56, 0, 2.54, 0, '#9c4636')),
  krytKanalu: () => slep(barva(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 10).translate(0, 0.035, 0), '#4a4744')),
  bilaZerd: zabradli('#eceae2', [0.62], 0.7, [-1.4], 3), zelenePlot: zabradli('#2e7a55', [0.15, 1.02], 1.1, [-1.15, 1.15], 2.4, 12),
  stromek: () => slep(...[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => kvadr(0.07, 1.5, 0.07, x, 0.75, z, '#c49a5e'))), tyc([0, 0, 0], [0, 3, 0], 0.05, '#6b4f38'), barva(new THREE.IcosahedronGeometry(0.75, 0).scale(1, 1.35, 1).translate(0, 3.4, 0), '#7da556')),
};
// Pevné překážky: šířka, výška, délka
const PREKAZKY: Record<string, [number, number, number]> = { autobus: [2.5, 3, 12], autobusZeleny: [2.5, 3, 12], velkyKvetinac: [1.6, 1.5, 1.6], kosBeton: [0.6, 0.8, 0.6], vitrina: [1.4, 2.3, 0.2], betonLavice: [2.4, 0.46, 0.55], kostka: [0.5, 0.46, 0.5],
  pomnik: [1.3, 2, 0.9], sochaPodstavec: [2.2, 1.6, 2.2], sochaSloup: [1, 4, 1], infotabule: [1.4, 2, 0.2], kriz: [0.7, 2.8, 0.5], stromek: [0.9, 1.5, 0.9], zelenePlot: [2.4, 1.1, 0.12], kontejner: [1.4, 1.4, 1.1], zlutaZed: [3.9, 2.6, 0.3], popelniceZluta: [0.6, 1.05, 0.6], popelniceCerna: [0.6, 1.05, 0.6], bilaZerd: [3, 0.7, 0.12] };
for (const b of ['Bile', 'Stribrne', 'Cerne', 'Modre', 'Cervene', 'Zlute']) PREKAZKY[`auto${b}`] = [1.75, 1.45, 4];
const DOHLED = 240;

export class Mista {
  readonly skupina = new THREE.Group(); private kusy: { m: THREE.Mesh; x: number; z: number }[] = [];
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const mat = new THREE.Matrix4(); let c = 0;
    for (const misto of [veci.nadrazi, veci.kulturak, veci.farske, veci.kostel, veci.pohorska, veci.belidlo, veci.dvur, veci.novohradska]) {
      const g: THREE.BufferGeometry[] = [];
      for (const [co, seznam] of Object.entries(misto.kusy)) {
        const tvar = TVARY[co](), P = PREKAZKY[co];
        for (const [x, sever, u] of seznam) {
          const y = mapa.vyska(x, -sever) + 0.03; g.push(tvar.clone().applyMatrix4(mat.makeRotationY(u).setPosition(x, y, -sever)));
          if (P) fyzika.zaparkuj(`misto-${c++}`, { x, y, z: -sever, uhel: u, sirka: P[0], vyska: P[1], delka: P[2] }, P[2] > 5);
        }
      }
      const m = dil(slep(...g)); m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere!.center;
      this.skupina.add(m); this.kusy.push({ m, x: s.x, z: s.z });
    }
  }
  // Zdálky nejsou vidět, tak je telefon nemusí kreslit.
  obnov(oko: THREE.Vector3) { for (const k of this.kusy) k.m.visible = Math.hypot(oko.x - k.x, oko.z - k.z) < DOHLED; }
}
