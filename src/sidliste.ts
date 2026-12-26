// Vybavení sídliště v Šumavské a Luční: dětské hřiště, florbalové branky, zídky, ploty a věci kolem hospody. Kde stojí, je v data/mista-veci.json, skupina „sumavska“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const BILA = '#f2f2ec', CERNA = '#26292c', SED = '#9aa0a3', CERV = '#c23a32', HNEDA = '#4e382c', DREVO = '#a97b4f';
type G = THREE.BufferGeometry;
// Tenké lano: jen tři boky, aby jich telefon zvládl hodně
const lano = (a: number[], b: number[], r: number, hex: string) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 3, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  return barva(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
};
// Lanová pyramida na šplhání
function pyramida() {
  const N = 6, V = 4.1, k: G[] = [tyc([0, 0, 0], [0, V + 0.25, 0], 0.09, SED), barva(new THREE.IcosahedronGeometry(0.16, 0).translate(0, V + 0.3, 0), CERNA)];
  const bod = (i: number, t: number) => { const a = i * Math.PI * 2 / N, r = 2.7 * (1 - t) ** 1.25 + 0.06; return [Math.cos(a) * r, V * t, Math.sin(a) * r]; }, T = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1];
  for (let i = 0; i < N; i++) for (let j = 0; j < T.length - 1; j++) { k.push(lano(bod(i, T[j]), bod(i, T[j + 1]), 0.028, j ? CERNA : '#c9ccc9')); if (j) k.push(lano(bod(i, T[j]), bod(i + 1, T[j]), 0.022, j % 2 ? CERV : CERNA)); }
  return slep(...k);
}
// Klouzačka: žebřík, plošina a červený skluz, po kterém se dá vyběhnout nahoru. Skluz jede k −z.
function klouzacka() {
  const skluz = new THREE.BoxGeometry(0.62, 0.08, 3.65).rotateX(-Math.atan2(1.4, 3.35)).translate(0, 0.76, -2.4);
  return slep(barva(skluz, CERV), ...[-0.34, 0.34].map((x) => barva(new THREE.BoxGeometry(0.06, 0.24, 3.65).rotateX(-Math.atan2(1.4, 3.35)).translate(x, 0.86, -2.4), '#d8574c')), kvadr(1.1, 1.42, 1.1, 0, 0.73, -0.1, '#2f5f9a'), kvadr(1.16, 0.07, 1.16, 0, 1.46, -0.1, DREVO),
    ...[-0.52, 0.52].map((x) => kvadr(0.08, 0.7, 1.0, x, 1.85, -0.1, '#e6b93a')), ...[0, 1, 2, 3].map((i) => kvadr(0.9, 0.36 * (4 - i) * 0.98, 0.32, 0, 0.18 * (4 - i), 0.6 + i * 0.32, '#8d9396')));
}
const houpacka = () => slep(...[-1.7, 1.7].flatMap((x) => [tyc([x, 0, -0.9], [x, 2.2, 0], 0.06, DREVO), tyc([x, 0, 0.9], [x, 2.2, 0], 0.06, DREVO)]), tyc([-1.8, 2.2, 0], [1.8, 2.2, 0], 0.07, DREVO), ...[-0.8, 0.8].flatMap((x) => [...[-0.22, 0.22].map((d) => lano([x + d, 0.52, 0], [x + d, 2.2, 0], 0.012, CERNA)), kvadr(0.5, 0.05, 0.22, x, 0.5, 0, CERNA)]));
const pruzinovka = () => slep(kvadr(0.3, 0.42, 0.3, 0, 0.21, 0, CERNA), kvadr(0.24, 0.3, 0.8, 0, 0.6, 0, '#e6b93a'), kvadr(0.18, 0.42, 0.2, 0, 0.86, -0.4, '#e6b93a'), kvadr(0.5, 0.06, 0.06, 0, 0.9, -0.36, CERV));
const piskoviste = () => slep(kvadr(3.2, 0.16, 2.4, 0, 0.1, 0, '#dfcb94'), ...[-1.6, 1.6].map((x) => kvadr(0.2, 0.3, 2.6, x, 0.15, 0, DREVO)), ...[-1.2, 1.2].map((z) => kvadr(3.4, 0.3, 0.2, 0, 0.15, z, DREVO)));
// Florbalová branka 1,6 × 1,15 m, otevřená k −z
const florbal = () => slep(...[-0.8, 0.8].flatMap((x) => [kvadr(0.06, 1.15, 0.06, x, 0.575, 0, CERV), kvadr(0.05, 0.05, 0.62, x, 0.03, 0.31, CERV), lano([x, 1.12, 0], [x, 0.03, 0.62], 0.016, BILA)]), kvadr(1.66, 0.06, 0.06, 0, 1.13, 0, CERV), kvadr(1.6, 0.05, 0.05, 0, 0.03, 0.62, CERV),
  ...Array.from({ length: 7 }, (_, i) => lano([-0.72 + i * 0.24, 1.1, 0], [-0.72 + i * 0.24, 0.05, 0.6], 0.008, BILA)), ...[0.25, 0.5, 0.75].map((t) => lano([-0.78, 1.1 - 1.05 * t, 0.6 * t], [0.78, 1.1 - 1.05 * t, 0.6 * t], 0.008, BILA)));
// Koza na pivním sudu: maskot hospody U ŽÍZNIVÉ KOZY
const sud = (y: number) => [barva(new THREE.CylinderGeometry(0.46, 0.4, 0.5, 10).translate(0, y + 0.75, 0), '#8a5a34'), barva(new THREE.CylinderGeometry(0.4, 0.46, 0.5, 10).rotateX(Math.PI).translate(0, y + 0.25, 0), '#8a5a34'), ...[0.12, 0.5, 0.88].map((v) => barva(new THREE.CylinderGeometry(v === 0.5 ? 0.48 : 0.44, v === 0.5 ? 0.48 : 0.44, 0.07, 10).translate(0, y + v, 0), '#4a4d50'))];
function koza() {
  const S = '#efeae0', T = '#cfc6b6', y = 1.02;
  return slep(...sud(0), ...[-0.13, 0.13].flatMap((x) => [-0.3, 0.3].map((z) => kvadr(0.09, 0.46, 0.09, x, y + 0.23, z, T))), kvadr(0.38, 0.4, 0.86, 0, y + 0.62, 0, S), barva(new THREE.BoxGeometry(0.2, 0.5, 0.24).rotateX(-0.45).translate(0, y + 0.98, -0.46), S), kvadr(0.22, 0.24, 0.46, 0, y + 1.22, -0.68, S),
    kvadr(0.12, 0.2, 0.05, 0, y + 1.02, -0.82, T), kvadr(0.09, 0.14, 0.06, 0, y + 0.86, 0.45, T), ...[-1, 1].flatMap((s) => [kvadr(0.2, 0.06, 0.1, s * 0.2, y + 1.28, -0.52, T), kvadr(0.03, 0.05, 0.05, s * 0.115, y + 1.27, -0.74, CERNA), tyc([s * 0.07, y + 1.32, -0.54], [s * 0.12, y + 1.6, -0.36], 0.035, '#6d5a48'), tyc([s * 0.12, y + 1.6, -0.36], [s * 0.15, y + 1.62, -0.16], 0.025, '#6d5a48')]),
    barva(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 8).translate(0.02, y + 0.13, -0.62).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0.18)), '#e8b13a'), barva(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 8).translate(0.02, y + 0.3, -0.44), BILA));
}
// Zídky a ploty u rodinných domů, díl dlouhý 2,5 m podél osy x
const kameny = (v: number, barvy: string[], kus: number, z = 0.3) => Array.from({ length: Math.round(v / kus) }, (_, r) => Array.from({ length: 3 }, (_, i) => { const x0 = -1.25 + i * 0.83 + (r % 2 ? 0.3 : 0), x1 = i === 2 ? 1.25 : x0 + 0.83, a = i === 0 ? -1.25 : x0; return kvadr(x1 - a, kus - 0.015, z, (a + x1) / 2, kus * (r + 0.5), 0, barvy[(i * 3 + r * 5) % barvy.length]); })).flat();
const cesky = (hex: string) => () => slep(kvadr(2.5, 0.35, 0.22, 0, 0.17, 0, '#8d8a84'), kvadr(0.08, 1.45, 0.08, -1.25, 0.72, 0, hex), ...[0.5, 1.38].map((y) => kvadr(2.5, 0.06, 0.05, 0, y, 0, hex)), ...Array.from({ length: 7 }, (_, i) => kvadr(0.035, 0.88, 0.03, -0.93 + i * 0.31, 0.94, 0, hex)));

export const SIDLISTE: Record<string, () => G> = {
  lanovaPyramida: pyramida, klouzacka, houpacka, pruzinovka, piskoviste, florbalBranka: florbal, kozaNaSudu: koza, sudPivni: () => slep(...sud(0)),
  kosOranzovy: () => slep(kvadr(0.07, 0.9, 0.07, 0, 0.45, 0.1, SED), kvadr(0.4, 0.55, 0.32, 0, 0.78, -0.05, '#e8762c'), kvadr(0.44, 0.12, 0.36, 0, 1.1, -0.05, '#d9641f'), kvadr(0.26, 0.09, 0.02, 0, 0.98, -0.22, CERNA)),
  latkaTmava: () => slep(...[-1.2, 0, 1.2].map((x) => kvadr(0.07, 1.95, 0.07, x, 0.97, 0.05, SED)), ...Array.from({ length: 8 }, (_, i) => kvadr(2.45, 0.15, 0.03, 0, 0.2 + i * 0.235, 0, HNEDA))),
  zrcadloSilnice: () => slep(kvadr(0.08, 3, 0.08, 0, 1.5, 0.08, SED), kvadr(0.94, 0.74, 0.05, 0, 2.6, 0, BILA), ...[-1, 1].flatMap((s) => [kvadr(0.2, 0.1, 0.06, s * 0.32, 2.6 + 0.33, 0, CERV), kvadr(0.2, 0.1, 0.06, s * 0.32, 2.6 - 0.33, 0, CERV), kvadr(0.1, 0.22, 0.06, s * 0.43, 2.6, 0, CERV)]), kvadr(0.76, 0.56, 0.06, 0, 2.6, -0.02, '#bcd3dc')),
  jednosmerka: () => slep(kvadr(0.06, 2.6, 0.06, 0, 1.3, 0.04, SED), kvadr(0.56, 0.56, 0.03, 0, 2.35, 0, '#2458a6'), kvadr(0.1, 0.3, 0.04, 0, 2.28, 0, BILA), barva(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 3).rotateX(Math.PI / 2).rotateZ(0).translate(0, 2.45, 0), BILA)),
  zidkaObklad: () => slep(...kameny(1.05, ['#a08a6c', '#c2ab88', '#8a7660', '#b59b78', '#d1bd9b'], 0.26), kvadr(2.5, 0.07, 0.42, 0, 1.08, 0, '#b9b1a2')),
  zidkaTmava: () => slep(...kameny(0.6, ['#5b5f63', '#6b6f73', '#4f5356'], 0.2), kvadr(0.34, 1.6, 0.34, -1.2, 0.8, 0, '#5b5f63'), ...Array.from({ length: 6 }, (_, i) => kvadr(0.33, 0.95, 0.04, -0.84 + i * 0.375, 1.1, 0, '#5a4334'))),
  zidkaKvadry: () => slep(...kameny(1.5, ['#a39476', '#b3a486', '#93866c', '#aa9a80'], 0.3, 0.36)),
  zedTasky: () => slep(kvadr(2.5, 1.7, 0.3, 0, 0.85, 0, '#efeeea'), kvadr(2.5, 0.09, 0.42, 0, 1.75, 0, '#e4e2da'), ...[0.98, 1.5].map((y) => kvadr(2.26, 0.2, 0.34, 0.03, y, 0, '#a14b32')), ...Array.from({ length: 7 }, (_, i) => kvadr(0.035, 0.17, 0.36, -0.93 + i * 0.32, 1.5, 0, '#5d2a1c'))),
  plotHnedy: cesky('#5a3a30'), plotKovovy: cesky('#3b4044'), plotCerveny: cesky('#8a3a32'),
  drevoPlachta: () => slep(kvadr(3.9, 0.95, 0.95, 0, 0.5, 0, '#b08a5e'), ...Array.from({ length: 18 }, (_, i) => barva(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 6).rotateX(Math.PI / 2).translate(-1.75 + (i % 9) * 0.43, 0.3 + (i > 8 ? 0.36 : 0), 0.485), '#d8b98a')), barva(new THREE.BoxGeometry(4.1, 0.05, 1.2).rotateX(0.12).translate(0, 1.06, 0), '#2f74c0'), kvadr(4.1, 0.3, 0.03, 0, 0.86, 0.6, '#2a68ad')),
};
export const SIDLISTE_PREKAZKY: Record<string, [number, number, number]> = {
  lanovaPyramida: [0.5, 4, 0.5], houpacka: [3.6, 2.2, 0.5], pruzinovka: [0.35, 1, 0.8], florbalBranka: [1.66, 1.15, 0.62], kozaNaSudu: [0.95, 2.6, 0.95], sudPivni: [0.92, 1, 0.92], kosOranzovy: [0.42, 1.15, 0.4], latkaTmava: [2.45, 1.95, 0.15],
  zrcadloSilnice: [0.12, 3, 0.12], jednosmerka: [0.12, 2.6, 0.12], zidkaObklad: [2.5, 1.1, 0.4], zidkaTmava: [2.5, 1.55, 0.34], zidkaKvadry: [2.5, 1.5, 0.36], zedTasky: [2.5, 1.8, 0.4], plotHnedy: [2.5, 1.45, 0.2], plotKovovy: [2.5, 1.45, 0.2], plotCerveny: [2.5, 1.45, 0.2], drevoPlachta: [4, 1.1, 1.1],
};
