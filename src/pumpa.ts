// Vybavení čerpací stanice KAPKA, parkovišť, policie a sběrného dvora. Kde stojí, je v data/mista-veci.json, skupina „omlenickaDal“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const OR = '#e8642c', FIAL = '#5a2a5e', KREM = '#fff3dc', SED = '#9aa0a3', TMA = '#2b3035', ZEL = '#2f7f63';
const kolo = (x: number, z: number, r = 0.48, w = 0.3) => barva(new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(x, r, z), '#1f2224');
const keriky = (n: number, r: number, delka: number, y: number, hex: string[]) => Array.from({ length: n }, (_, i) => barva(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.6, 0.9).translate((i + 0.5) / n * delka - delka / 2, y, 0), hex[i % hex.length]));

// Kamion s návěsem, dlouhý 14 m, předek míří k −z. Vymyšlený, bez značky.
const kamion = (lak: string, plachta: string) => () => slep(
  kvadr(2.4, 2.3, 1.9, 0, 2.05, -5.9, lak), kvadr(2.3, 0.5, 1.5, 0, 3.4, -5.65, lak), kvadr(2.2, 0.85, 0.06, 0, 2.55, -6.87, TMA), kvadr(2.0, 0.9, 0.06, 0, 1.45, -6.87, '#3d4348'), kvadr(2.42, 0.5, 0.35, 0, 0.62, -6.75, '#3a3f44'),
  ...[-1, 1].flatMap((s) => [kvadr(0.03, 0.75, 0.95, s * 1.205, 2.55, -6.2, TMA), kvadr(0.4, 0.2, 0.06, s * 0.92, 0.75, -6.94, '#fff3cf', true), kvadr(0.12, 0.6, 0.25, s * 1.36, 2.6, -6.75, '#24282b'), kvadr(0.45, 0.5, 1.5, s * 0.95, 0.75, -3.6, '#6d7478'), kvadr(0.3, 0.16, 0.05, s * 0.95, 0.85, 7.05, '#b52a25')]),
  kvadr(2.5, 2.75, 11.4, 0, 2.6, 1.3, plachta), kvadr(2.54, 0.16, 11.44, 0, 1.25, 1.3, '#c9cccb'), kvadr(2.54, 0.12, 11.44, 0, 3.95, 1.3, '#c9cccb'), kvadr(0.9, 0.35, 12, 0, 0.95, 0.6, '#33383d'),
  ...[-1, 1].flatMap((s) => [-5.9, -3.1, 3.6, 4.8, 6.0].map((z) => kolo(s * 1.0, z))));

export const PUMPA: Record<string, () => THREE.BufferGeometry> = {
  // Výdejní stojan na betonovém ostrůvku
  stojanPaliva: () => slep(kvadr(1.3, 0.16, 3.0, 0, 0.08, 0, '#b9b6ae'), kvadr(0.62, 1.15, 1.15, 0, 0.72, 0, KREM), kvadr(0.64, 0.3, 1.17, 0, 0.32, 0, OR), kvadr(0.62, 0.62, 1.15, 0, 1.75, 0, FIAL), kvadr(0.66, 0.1, 1.2, 0, 2.1, 0, OR),
    ...[-1, 1].flatMap((s) => [kvadr(0.02, 0.26, 0.6, s * 0.32, 1.82, 0, '#dfe8d2', true), ...[-0.42, -0.14, 0.14, 0.42].map((z) => kvadr(0.08, 0.3, 0.09, s * 0.35, 1.12, z, TMA)), tyc([s * 0.36, 1.1, 0.42], [s * 0.42, 0.45, 0.62], 0.02, TMA), tyc([s * 0.36, 1.1, -0.42], [s * 0.42, 0.45, -0.62], 0.02, TMA)]),
    kvadr(0.3, 0.75, 0.3, 0, 0.5, 1.15, '#d9d6cc'), kvadr(0.12, 0.8, 0.12, 0, 0.5, -1.3, '#e3b51e')),
  // Zářivky na spodní straně střechy, v noci svítí
  svetlaStrechy: () => slep(...[-3, 0, 3].flatMap((x) => [-5, 0, 5].map((z) => kvadr(1.3, 0.06, 0.5, x, 4.52, z, '#fff6dc', true)))),
  vlajkaKapka: () => slep(tyc([0, 0, 0], [0, 7.6, 0], 0.045, '#d7dadb'), kvadr(0.03, 3.6, 0.95, 0, 5.6, 0.52, OR), kvadr(0.04, 0.5, 0.95, 0, 5.0, 0.52, KREM), kvadr(0.04, 0.12, 1.0, 0, 7.42, 0.52, '#d7dadb')),
  kamion: kamion('#4a4f55', '#a7abaa'), kamionModry: kamion('#34506e', '#d8d9d4'),
  // Oranžový valník: kabina vpředu, vzadu dřevěná korba
  valnik: () => slep(kvadr(1.75, 0.75, 2.3, 0, 0.85, -1.35, '#e2762a'), barva(new THREE.CylinderGeometry(0.98, 1.22, 0.7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.15).translate(0, 1.55, -1.2), '#2c3e4d'), kvadr(1.35, 0.07, 1.5, 0, 1.92, -1.2, '#e2762a'), kvadr(1.76, 0.2, 5.0, 0, 0.45, 0, '#33383d'),
    kvadr(1.85, 0.08, 2.7, 0, 0.88, 1.2, '#8a7358'), ...[-0.9, 0.9].map((x) => kvadr(0.05, 0.42, 2.7, x, 1.1, 1.2, '#5b4a3a')), kvadr(1.85, 0.42, 0.05, 0, 1.1, 2.53, '#5b4a3a'), kvadr(1.4, 0.12, 0.05, 0, 0.82, -2.52, '#f6efd8'), ...[-1, 1].flatMap((s) => [kolo(s * 0.8, -1.6, 0.33, 0.22), kolo(s * 0.8, 1.4, 0.33, 0.22)])),
  // Přístřešek s nákupními vozíky
  voziky: () => slep(kvadr(1.9, 0.06, 4.6, 0, 2.2, 0, '#c9d6d6'), ...[-0.9, 0.9].flatMap((x) => [-2.1, 0, 2.1].map((z) => kvadr(0.06, 2.2, 0.06, x, 1.1, z, SED))), kvadr(0.03, 1.0, 4.4, -0.9, 0.9, 0, '#c4d2d3'), kvadr(0.03, 1.0, 4.4, 0.9, 0.9, 0, '#c4d2d3'),
    ...Array.from({ length: 9 }, (_, i) => -1.7 + i * 0.36).flatMap((z) => [kvadr(0.6, 0.42, 0.05, -0.38, 0.72, z, '#b6bdc0'), kvadr(0.6, 0.06, 0.07, -0.38, 1.02, z, '#2f6b4a')]), kvadr(0.55, 0.08, 3.2, -0.38, 0.4, -0.25, '#9aa2a6')),
  zedPanel: () => slep(kvadr(2.5, 2.0, 0.12, 0, 0.95, 0, '#d6cfbd'), kvadr(2.5, 0.05, 0.14, 0, 1.0, 0, '#bdb6a4'), kvadr(0.16, 2.1, 0.2, -1.25, 1.0, 0, '#c4bdab')),
  cihlovySloup: () => slep(kvadr(0.55, 2.0, 0.55, 0, 1.0, 0, '#8d6a56'), kvadr(0.7, 0.12, 0.7, 0, 2.05, 0, '#6d655d'), ...[0.4, 0.8, 1.2, 1.6].map((y) => kvadr(0.57, 0.03, 0.57, 0, y, 0, '#b3a598'))),
  // Kovový plot a křídlo brány ze svislých tyčí, díl 2,5 m
  plotZeleny: () => slep(kvadr(0.1, 1.9, 0.1, -1.25, 0.95, 0, ZEL), kvadr(2.5, 0.07, 0.05, 0, 0.35, 0, ZEL), kvadr(2.5, 0.07, 0.05, 0, 1.7, 0, ZEL), ...Array.from({ length: 12 }, (_, i) => kvadr(0.045, 1.45, 0.03, -1.12 + i * 0.205, 1.05, 0, '#38906f'))),
  branaSeda: () => slep(...[0.25, 1.65].map((y) => kvadr(5.2, 0.09, 0.07, 0, y, 0, '#aab0b3')), ...[-2.6, 2.6].map((x) => kvadr(0.09, 1.6, 0.09, x, 0.95, 0, '#aab0b3')), ...Array.from({ length: 20 }, (_, i) => kvadr(0.05, 1.4, 0.03, -2.4 + i * 0.253, 0.95, 0, '#b8bdc0'))),
  // Nízký stříhaný plot, po zimě spíš hnědý
  strihanyKer: () => slep(kvadr(2.55, 1.1, 0.95, 0, 0.5, 0, '#6b6a42'), ...keriky(4, 0.5, 2.5, 1.02, ['#767548', '#63623d'])),
  kulatyKer: () => barva(new THREE.IcosahedronGeometry(1.5, 1).scale(1.25, 0.72, 0.85).translate(0, 0.85, 0), '#5f5a3c'),
  // Velký otevřený kontejner na odpad
  ...Object.fromEntries(([['Modry', '#3b6ea5'], ['Zluty', '#d9a92a'], ['Rezavy', '#8a5a44']] as const).map(([b, h]) => [`velkyKontejner${b}`, () => slep(...[-1.15, 1.15].map((x) => kvadr(0.08, 1.6, 5.4, x, 1.0, 0, h)), ...[-2.7, 2.7].map((z) => kvadr(2.3, 1.6, 0.08, 0, 1.0, z, h)), kvadr(2.3, 0.1, 5.4, 0, 0.25, 0, '#3a3f44'),
    ...[-1.8, -0.6, 0.6, 1.8].flatMap((z) => [-1.21, 1.21].map((x) => kvadr(0.06, 1.5, 0.12, x, 1.0, z, h))), ...[[-0.5, -1.7, 0.7], [0.4, -0.6, 0.85], [-0.3, 0.6, 0.75], [0.45, 1.7, 0.7]].map(([x, z, r], i) => barva(new THREE.IcosahedronGeometry(r, 0).translate(x, 1.35, z), ['#9a8a72', '#7f8a86', '#b59a78', '#6f6a63'][i])))])),
  nabijecka: () => slep(kvadr(0.7, 1.9, 0.6, 0, 0.95, 0, '#eef0ee'), kvadr(0.72, 0.16, 0.62, 0, 1.86, 0, '#6fbf4a'), kvadr(0.4, 0.3, 0.02, 0, 1.45, -0.31, '#24303a'), tyc([0.36, 1.2, -0.1], [0.5, 0.4, -0.3], 0.03, TMA), tyc([-0.36, 1.2, -0.1], [-0.5, 0.4, -0.3], 0.03, TMA)),
  // Anténa stojí na střeše policie, proto začíná až ve výšce 8 m.
  antenaStrecha: () => slep(tyc([0, 7.6, 0], [0, 14.2, 0], 0.06, SED), ...[11.2, 12.4, 13.6].map((y) => kvadr(1.3, 0.05, 0.05, 0, y, 0, SED)), ...[-1, 1].flatMap((s) => [tyc([0, 12, 0], [s * 2.2, 7.7, 0.6], 0.015, SED), tyc([0, 12, 0], [s * 0.4, 7.7, s * 1.9], 0.015, SED)])),
  znackaPumpa: () => slep(kvadr(0.07, 2.8, 0.07, 0, 1.4, 0.04, SED), kvadr(0.8, 1.05, 0.03, 0, 2.45, 0, '#2458a6'), kvadr(0.6, 0.62, 0.02, 0, 2.55, -0.02, '#f4f4f0'), kvadr(0.24, 0.36, 0.02, -0.05, 2.52, -0.04, TMA), kvadr(0.05, 0.26, 0.02, 0.15, 2.55, -0.04, TMA), kvadr(0.5, 0.05, 0.02, 0, 2.08, -0.02, '#f4f4f0')),
};
export const PUMPA_PREKAZKY: Record<string, [number, number, number]> = {
  stojanPaliva: [1.0, 2.1, 2.9], vlajkaKapka: [0.15, 7, 0.15], kamion: [2.5, 3.9, 14], kamionModry: [2.5, 3.9, 14], valnik: [1.85, 1.9, 5.1], voziky: [1.95, 2.2, 4.6], zedPanel: [2.52, 2, 0.2], cihlovySloup: [0.6, 2.1, 0.6], plotZeleny: [2.52, 1.9, 0.14], branaSeda: [5.2, 1.7, 0.14],
  strihanyKer: [2.55, 1.2, 0.9], kulatyKer: [2.8, 1.6, 2], velkyKontejnerModry: [2.4, 1.9, 5.5], velkyKontejnerZluty: [2.4, 1.9, 5.5], velkyKontejnerRezavy: [2.4, 1.9, 5.5], nabijecka: [0.7, 1.9, 0.6], znackaPumpa: [0.12, 2.8, 0.12],
};
