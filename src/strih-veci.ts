// Posezení před matcha barem a holičstvím ZELENÝ STŘIH: stolky, slunečníky, truhlíky, tabule, holičská tyč a světýlka. Kde stojí, je v data/mista-veci.json.
import * as THREE from 'three';
import { slunecnik } from './areal';
import { barva, kvadr, slep, tyc } from './tvary';

type G = THREE.BufferGeometry;
const DREVO = '#d2a873', BILA = '#fbf8f0', ZELENA = '#a9c08a', TMAVA = '#3b4640';
const valec = (r0: number, r1: number, v: number, x: number, y: number, z: number, hex: string, n = 10, sviti = false) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(x, y + v / 2, z), hex, sviti);
const koule = (r: number, x: number, y: number, z: number, hex: string, sviti = false) => barva(new THREE.IcosahedronGeometry(r, 0).translate(x, y, z), hex, sviti);

// Židle se dívá ke stolku. Nohy jdou kousek pod zem, protože se tu ulice svažuje.
const zidle = (z: number) => { const s = Math.sign(z); return slep(kvadr(0.44, 0.05, 0.42, 0, 0.47, z, DREVO), kvadr(0.44, 0.09, 0.04, 0, 0.88, z + s * 0.2, DREVO), kvadr(0.44, 0.09, 0.04, 0, 0.72, z + s * 0.2, DREVO), kvadr(0.4, 0.04, 0.38, 0, 0.51, z, ZELENA), ...[-0.19, 0.19].flatMap((x) => [kvadr(0.04, 1.05, 0.04, x, 0.4, z + s * 0.19, BILA), kvadr(0.04, 0.6, 0.04, x, 0.17, z - s * 0.18, BILA)])); };

// Holičská tyč: krémový válec se šikmými zelenými pruhy
function tycHolice(): G {
  const k: G[] = [valec(0.1, 0.1, 0.9, 0, 0, 0, BILA, 12), valec(0.13, 0.13, 0.07, 0, -0.07, 0, TMAVA, 12), valec(0.13, 0.13, 0.07, 0, 0.9, 0, TMAVA, 12), koule(0.1, 0, 1.03, 0, '#fff3cf', true), kvadr(0.05, 0.05, 0.24, 0, -0.03, 0.12, TMAVA), kvadr(0.05, 0.05, 0.24, 0, 0.93, 0.12, TMAVA)];
  for (const [f, hex] of [[0, '#5f8f55'], [Math.PI, '#c9604a']] as const) for (let i = 0; i < 18; i++) { const a = f + i * 0.5, b = a + 0.5, y = i * 0.05 + 0.005; k.push(tyc([Math.cos(a) * 0.1, y, Math.sin(a) * 0.1], [Math.cos(b) * 0.1, y + 0.05, Math.sin(b) * 0.1], 0.028, hex)); }
  return slep(...k);
}
// Šňůra se žárovkami, dlouhá 8 m podél osy x, uprostřed prověšená
function svetla(): G {
  const y = (x: number) => 3.35 - 0.55 * (1 - (2 * x / 8 - 1) ** 2), k: G[] = [];
  for (let i = 0; i < 12; i++) { const a = i * 8 / 12, b = (i + 1) * 8 / 12; k.push(tyc([a, y(a), 0], [b, y(b), 0], 0.012, TMAVA)); if (i) k.push(koule(0.075, a, y(a) - 0.1, 0, '#ffe9b0', true)); }
  return slep(...k);
}

export const STRIH: Record<string, () => G> = {
  strihStolek: () => slep(valec(0.4, 0.4, 0.045, 0, 0.72, 0, DREVO, 14), valec(0.03, 0.03, 0.9, 0, -0.16, 0, BILA, 6), valec(0.05, 0.04, 0.13, 0.17, 0.765, 0.1, '#dfeee6', 8), valec(0.045, 0.036, 0.08, 0.17, 0.77, 0.1, '#8fb45a', 8), valec(0.05, 0.04, 0.09, -0.15, 0.765, -0.06, BILA, 7), koule(0.07, -0.15, 0.9, -0.06, '#6f9d55'), zidle(-0.74), zidle(0.74)),
  strihSlunecnik: () => slep(slunecnik(BILA, ZELENA)(), valec(0.28, 0.3, 0.3, 0, -0.18, 0, '#8d8f88', 10)),
  strihTruhlik: () => slep(kvadr(1.3, 0.7, 0.4, 0, 0.25, 0, BILA), kvadr(1.18, 0.04, 0.3, 0, 0.6, 0, '#5a4636'), ...Array.from({ length: 13 }, (_, i) => barva(new THREE.ConeGeometry(0.055, 0.5 + (i % 3) * 0.12, 4).translate(0, 0.28, 0).rotateZ(((i * 5) % 7 - 3) * 0.07).translate(-0.54 + i * 0.09, 0.58, ((i * 3) % 5 - 2) * 0.05), ['#7fa65c', '#97b96f', '#6a9150'][i % 3]))),
  strihTabule: () => slep(...[1, -1].map((s) => slep(kvadr(0.62, 1.05, 0.04, 0, 0.5, 0, DREVO), kvadr(0.52, 0.86, 0.02, 0, 0.58, 0.025, BILA), valec(0.1, 0.075, 0.17, 0, 0.62, 0.03, '#8fb45a', 8), kvadr(0.3, 0.05, 0.015, 0, 0.92, 0.035, TMAVA), ...[0.5, 0.41, 0.32].map((y, i) => kvadr(0.36 - i * 0.06, 0.025, 0.015, 0, y, 0.035, i ? '#9aa39a' : '#5f8f55'))).rotateX(-0.18).translate(0, 0, 0.12).rotateY(s < 0 ? Math.PI : 0))),
  strihTyc: tycHolice, strihSvetla: svetla,
  strihSchudky: () => slep(kvadr(1.5, 0.9, 0.5, 0, 0.09, 0, '#c9c5b8'), kvadr(1.5, 0.7, 0.45, 0, -0.01, -0.45, '#c9c5b8')),
};
export const STRIH_PREKAZKY: Record<string, [number, number, number]> = { strihStolek: [0.8, 0.95, 1.85], strihTruhlik: [1.3, 0.8, 0.4], strihTabule: [0.6, 1, 0.45] };
