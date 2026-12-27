// Z čeho se skládá panáček: hlava, účesy, vousy, oblečení a boty. Stejné tvary používá hráč i všichni lidé ve městě.
// Trup je v souřadnicích těla: krk zhruba 0,7 m, střed hlavy 0,88 m, obličej míří k −z.
import * as THREE from 'three';
import { DOPLNKY } from './doplnky';
import { barva, kvadr, slep, tyc } from './tvary';

export interface Vzhled {
  kuze: string; vrch: string; spodek: string; boty: string; vlasy: string; batoh: string | null; cepice: string | null; vesta: string | null; doplnky: string[];
  strih: string; vous: string; bryle: string; pusa: string; pihy: boolean; triko: string; barva2: string; kalhoty: string; obuv: string; pokryvka: string; krk: string; sirka: number; vyska: number;
}
export const OBLEK: Vzhled = { kuze: '#e8b48f', vrch: '#c8402f', spodek: '#33475f', boty: '#f2efe6', vlasy: '#5a3a26', batoh: '#e0b13f', cepice: null, vesta: null, doplnky: [], strih: 'kratke', vous: 'zadny', bryle: 'zadne', pusa: 'usmev', pihy: false, triko: 'svetr', barva2: '#f1ead8', kalhoty: 'kalhoty', obuv: 'tenisky', pokryvka: 'zadna', krk: 'zadny', sirka: 1, vyska: 1 };

type G = THREE.BufferGeometry;
const PI = Math.PI, valec = (r0: number, r1: number, v: number, y: number, hex: string, n = 9, z = 0.01) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(0, y, z), hex);
const koule = (r: number, x: number, y: number, z: number, hex: string, s = [1, 1, 1], d = 1) => barva(new THREE.IcosahedronGeometry(r, d).scale(s[0], s[1], s[2]).translate(x, y, z), hex);
const cast = (r: number, uhel: number, naklon: number, y: number, z: number, hex: string) => barva(new THREE.SphereGeometry(r, 8, 5, 0, PI * 2, 0, uhel).rotateX(naklon).translate(0, y, z), hex);
const stin = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

export const STRIHY: Record<string, (v: string) => G[]> = {
  kratke: (v) => [cast(0.225, 1.75, 0.25, 0.92, 0.03, v)],
  patka: (v) => [cast(0.225, 1.75, 0.3, 0.92, 0.03, v), barva(new THREE.BoxGeometry(0.3, 0.09, 0.1).rotateZ(0.22).translate(0.02, 1.06, -0.16), v), koule(0.09, -0.12, 1.1, -0.12, v, [1.2, 0.7, 1], 0)],
  jezek: (v) => [cast(0.215, 1.5, 0.3, 0.92, 0.03, v), ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / 13) * 0.95; return barva(new THREE.ConeGeometry(0.055, 0.17, 4).translate(0, 0.26, 0).rotateX(r).rotateY(a).translate(0, 0.91, 0.04), v); })],
  dlouhe: (v) => [cast(0.23, 1.72, 0.2, 0.92, 0.03, v), barva(new THREE.CylinderGeometry(0.215, 0.24, 0.42, 9, 1, true, -PI * 0.36 + 0, PI * 0.72).translate(0, 0.73, 0.02), v), koule(0.2, 0, 0.6, 0.13, v, [1.05, 0.7, 0.5]), ...[-1, 1].map((s) => kvadr(0.07, 0.36, 0.12, s * 0.2, 0.76, -0.04, v))],
  mikado: (v) => [cast(0.235, 1.7, 0.2, 0.92, 0.03, v), ...[-1, 1].map((s) => kvadr(0.075, 0.25, 0.26, s * 0.2, 0.84, 0.02, v)), kvadr(0.36, 0.24, 0.09, 0, 0.84, 0.18, v), kvadr(0.3, 0.07, 0.06, 0, 1.02, -0.185, v)],
  culik: (v) => [cast(0.225, 1.75, 0.25, 0.92, 0.03, v), koule(0.06, 0, 1.0, 0.25, '#c8402f', [1, 1, 1], 0), koule(0.1, 0, 0.92, 0.31, v, [0.8, 1.2, 0.8]), koule(0.08, 0, 0.76, 0.34, v, [0.8, 1.6, 0.8])],
  culiky: (v) => [cast(0.225, 1.75, 0.25, 0.92, 0.03, v), ...[-1, 1].flatMap((s) => [koule(0.04, s * 0.23, 0.96, 0.04, '#e0b13f', [1, 1, 1], 0), koule(0.085, s * 0.29, 0.89, 0.04, v), koule(0.065, s * 0.32, 0.76, 0.05, v, [1, 1.4, 1])])],
  drdol: (v) => [cast(0.225, 1.75, 0.25, 0.92, 0.03, v), koule(0.115, 0, 1.17, 0.08, v), barva(new THREE.TorusGeometry(0.07, 0.018, 4, 9).rotateX(PI / 2).translate(0, 1.1, 0.07), '#c8402f')],
  afro: (v) => [koule(0.34, 0, 1.0, 0.09, v, [1.05, 0.95, 0.9]), ...[-0.2, 0, 0.2].map((x) => koule(0.11, x, 1.13, -0.1, v))],
  ciro: (v) => [barva(new THREE.BoxGeometry(0.06, 0.16, 0.42).translate(0, 1.13, 0.04), v), barva(new THREE.BoxGeometry(0.05, 0.12, 0.2).translate(0, 1.02, 0.2), v), cast(0.207, 1.4, 0.3, 0.9, 0.02, stin(v, 0.55))],
  kudrny: (v) => [cast(0.22, 1.7, 0.25, 0.92, 0.03, v), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.1 + Math.sqrt(i / 16) * 1.45; return koule(0.075, Math.sin(a) * Math.sin(r) * 0.21, 0.94 + Math.cos(r) * 0.2, 0.05 + Math.max(-0.17, Math.cos(a) * Math.sin(r) * 0.21), v, [1, 1, 1], 0); })],
  // Moderní střihy od holiče Fádi (odemykají se v holičství)
  fade: (v) => [cast(0.207, 1.7, 0.3, 0.905, 0.025, stin(v, 0.6)), koule(0.17, 0, 1.03, 0.01, v, [1.02, 0.66, 1.08]), barva(new THREE.BoxGeometry(0.24, 0.08, 0.1).rotateX(-0.3).translate(0, 1.075, -0.125), v)],
  undercut: (v) => [cast(0.207, 1.65, 0.3, 0.905, 0.025, stin(v, 0.6)), koule(0.175, 0, 1.05, 0.01, v, [0.95, 0.5, 1.12]), koule(0.12, 0.03, 1.09, -0.1, v, [1.1, 0.5, 0.8]), koule(0.13, 0, 0.98, 0.17, v, [1.05, 1.05, 0.6])],
  pompadur: (v) => [cast(0.222, 1.72, 0.28, 0.915, 0.03, v), koule(0.15, 0, 1.085, -0.105, v, [1.2, 0.68, 0.72]), koule(0.15, 0, 1.08, 0.04, v, [1.1, 0.55, 1.1])],
  mulet: (v) => [cast(0.224, 1.6, 0.2, 0.92, 0.02, v), kvadr(0.24, 0.06, 0.05, 0, 1.025, -0.185, v), koule(0.17, 0, 0.8, 0.14, v, [1.05, 1, 0.6]), koule(0.15, 0, 0.63, 0.17, v, [1.1, 1.05, 0.45])],
  hribek: (v) => [cast(0.25, 1.42, 0, 0.945, 0.005, v), barva(new THREE.CylinderGeometry(0.2475, 0.25, 0.05, 8, 1, true).translate(0, 0.958, 0.005), v), kvadr(0.4, 0.14, 0.1, 0, 0.88, 0.14, stin(v, 0.7))],
  vlny: (v) => [cast(0.224, 1.72, 0.25, 0.92, 0.03, v), ...[-0.15, -0.06, 0.04, 0.14].map((z, i) => koule(0.075, (i % 2 ? 1 : -1) * 0.03, 0.895 + Math.sqrt(0.052 - z * z * 0.9), z - 0.01, v, [1.75, 0.8, 0.85])), ...[-1, 1].map((s) => koule(0.07, s * 0.175, 0.97, 0.03, v, [0.8, 1, 1.6]))],
  dredy: (v) => [cast(0.225, 1.6, 0.2, 0.92, 0.03, v), ...Array.from({ length: 13 }, (_, i) => { const a = -1.8 + i * 3.6 / 12, x = Math.sin(a) * 0.195, z = 0.03 + Math.cos(a) * 0.195; return tyc([x, 0.99, z], [x * 1.15, 0.6 + (i % 3) * 0.05, z * 1.1 + 0.02], 0.034, i % 4 === 1 ? stin(v, 1.35) : v); }), koule(0.11, 0, 1.1, 0.06, v, [1.2, 0.6, 1.1])],
  tocena: (v) => [cast(0.224, 1.6, 0.2, 0.92, 0.03, v), ...[[0.19, 1.06], [0.15, 1.15], [0.105, 1.23], [0.06, 1.3]].map(([r, y], i) => barva(new THREE.CylinderGeometry(r * 0.8, r, 0.1, 9).rotateX(i % 2 ? 0.14 : -0.14).translate(0, y, 0.02), i % 2 ? stin(v, 0.88) : v)), barva(new THREE.ConeGeometry(0.035, 0.1, 6).rotateZ(-0.4).translate(0.02, 1.38, 0.02), v)],
  plesata: () => [],
};
const VOUSY: Record<string, (v: string) => G[]> = {
  zadny: () => [], knir: (v) => [-1, 1].map((s) => barva(new THREE.BoxGeometry(0.095, 0.04, 0.035).rotateZ(s * -0.25).translate(s * 0.043, 0.833, -0.192), v)),
  licousy: (v) => [-1, 1].flatMap((s) => [kvadr(0.05, 0.16, 0.12, s * 0.168, 0.855, -0.05, v), kvadr(0.075, 0.075, 0.1, s * 0.125, 0.785, -0.095, v)]), knize: (v) => [-1, 1].flatMap((s) => [barva(new THREE.BoxGeometry(0.1, 0.04, 0.035).rotateZ(s * -0.15).translate(s * 0.045, 0.832, -0.192), v), tyc([s * 0.09, 0.83, -0.185], [s * 0.12, 0.868, -0.175], 0.012, v)]).concat(kvadr(0.045, 0.07, 0.04, 0, 0.74, -0.155, v)),
  bradka: (v) => [kvadr(0.08, 0.08, 0.05, 0, 0.735, -0.155, v), kvadr(0.12, 0.022, 0.03, 0, 0.832, -0.19, v)], plnovous: (v) => [koule(0.165, 0, 0.765, -0.075, v, [1.05, 0.72, 0.78]), kvadr(0.15, 0.035, 0.035, 0, 0.835, -0.19, v)],
};
const PUSY: Record<string, () => G[]> = {
  usmev: () => [kvadr(0.066, 0.016, 0.02, 0, 0.8, -0.178, '#8a4a3c'), ...[-1, 1].map((s) => kvadr(0.02, 0.018, 0.02, s * 0.039, 0.811, -0.177, '#8a4a3c'))],
  zuby: () => [kvadr(0.1, 0.045, 0.02, 0, 0.803, -0.18, '#7a3a30'), kvadr(0.09, 0.022, 0.02, 0, 0.813, -0.184, '#ffffff')], vazna: () => [kvadr(0.085, 0.015, 0.02, 0, 0.803, -0.178, '#8a4a3c')],
  uzas: () => [barva(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8).rotateX(PI / 2).scale(1, 1.25, 1).translate(0, 0.798, -0.18), '#7a3a30')], jazyk: () => [kvadr(0.08, 0.018, 0.02, 0, 0.808, -0.178, '#8a4a3c'), kvadr(0.036, 0.045, 0.025, 0.014, 0.785, -0.186, '#e0707c')],
};
const POKRYVKY: Record<string, (o: Vzhled) => G[]> = {
  zadna: () => [], ksiltovka: (o) => [cast(0.243, 1.5, 0, 0.95, 0.01, o.barva2), kvadr(0.26, 0.025, 0.17, 0, 0.965, -0.27, stin(o.barva2, 0.7)), koule(0.025, 0, 1.195, 0.01, stin(o.barva2, 0.7), [1, 0.6, 1], 0)],
  kulich: () => DOPLNKY.kulich(), slamak: () => DOPLNKY.slamak(), prilba: (o) => [cast(0.262, 1.35, -0.12, 0.96, 0.01, o.barva2), ...[-0.09, 0, 0.09].map((x) => kvadr(0.03, 0.03, 0.3, x, 1.2 - Math.abs(x) * 0.4, 0.01, '#26272d')), ...[-1, 1].map((s) => tyc([s * 0.215, 0.95, 0], [s * 0.05, 0.7, -0.1], 0.01, '#26272d'))], rohy: () => [cast(0.226, 1.2, 0.1, 0.95, 0.02, '#6d5a48'), ...[-1, 1].flatMap((s) => [tyc([s * 0.1, 1.1, -0.04], [s * 0.19, 1.33, 0.03], 0.05, '#8a7460'), tyc([s * 0.19, 1.33, 0.03], [s * 0.23, 1.38, 0.24], 0.034, '#6d5a48'), barva(new THREE.BoxGeometry(0.2, 0.05, 0.1).rotateZ(s * -0.4).translate(s * 0.27, 0.99, 0.02), '#cfc6b6')])],
  antenky: () => [valec(0.234, 0.234, 0.04, 1.02, '#33403c', 11), ...[-1, 1].flatMap((s) => [tyc([s * 0.1, 1.06, 0], [s * 0.19, 1.4, -0.03], 0.012, '#33403c'), barva(new THREE.IcosahedronGeometry(0.06, 1).translate(s * 0.19, 1.43, -0.03), '#7dffc8', true)])],
  cylindr: (o) => [valec(0.31, 0.31, 0.025, 1.02, '#26272d', 12), valec(0.205, 0.2, 0.36, 1.2, '#26272d', 12), valec(0.206, 0.206, 0.07, 1.06, o.barva2, 12)],
  celenka: (o) => [valec(0.234, 0.234, 0.06, 0.99, o.barva2, 11)],
  // Poklady z košů v second handu
  baret: (o) => [barva(new THREE.SphereGeometry(0.27, 10, 5).scale(1, 0.34, 1).rotateZ(-0.16).translate(0.045, 1.08, 0.02), o.barva2), valec(0.222, 0.226, 0.05, 1.0, stin(o.barva2, 0.7), 11), koule(0.022, 0.06, 1.18, 0.02, stin(o.barva2, 0.7), [1, 1.4, 1], 0)],
  beranice: () => [cast(0.246, 1.45, 0.1, 0.96, 0.02, '#6d4a32'), barva(new THREE.BoxGeometry(0.34, 0.14, 0.07).rotateX(-0.15).translate(0, 1.06, -0.2), '#c9a877'), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.07, 0.3, 0.2).rotateZ(s * 0.12).translate(s * 0.235, 0.87, 0.03), '#c9a877'))],
  kovboj: () => [barva(new THREE.CylinderGeometry(0.37, 0.35, 0.03, 14).scale(0.82, 1, 1.05).translate(0, 1.03, 0.01), '#8a5a34'), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.09, 0.03, 0.5).rotateZ(s * 0.75).translate(s * 0.31, 1.075, 0.01), '#8a5a34')), valec(0.17, 0.215, 0.22, 1.14, '#9a683e', 10), valec(0.219, 0.222, 0.05, 1.06, '#3a2418', 10)],
  korunka: () => [barva(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 12, 1, true).translate(0, 1.07, 0.01), '#f0c545'), barva(new THREE.CylinderGeometry(0.196, 0.196, 0.088, 12).translate(0, 1.068, 0.01), '#d9a92f'), ...Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3; return [barva(new THREE.ConeGeometry(0.055, 0.13, 4).translate(Math.sin(a) * 0.18, 1.16, 0.01 + Math.cos(a) * 0.18), '#f0c545'), koule(0.022, Math.sin(a) * 0.18, 1.235, 0.01 + Math.cos(a) * 0.18, i % 2 ? '#c8402f' : '#3f7fb5', [1, 1, 1], 0)]; }).flat()],
  usi: () => [valec(0.23, 0.23, 0.035, 1.0, '#f1ead8', 11), ...[-1, 1].flatMap((s) => [koule(0.075, s * 0.1, 1.28, 0.02, '#f1ead8', [0.75, 2.4, 0.4]), koule(0.05, s * 0.1, 1.27, -0.005, '#e59aa8', [0.7, 2.3, 0.4])])],
};
const DLOUHE_RUKAVY = ['sobi', 'svetr', 'mikina', 'pruhy', 'kosile', 'bunda'];
// Účesy, které se pod čepici nevejdou
export const VYSOKE = ['patka', 'jezek', 'afro', 'drdol', 'ciro', 'kudrny', 'fade', 'undercut', 'pompadur', 'hribek', 'vlny', 'tocena'];

const hvezdneBryle = () => [...[-1, 1].flatMap((s) => [...[0, 1, 2, 3, 4].map((i) => barva(new THREE.ConeGeometry(0.03, 0.055, 3).translate(0, 0.045, 0).rotateZ(i * PI * 0.4).scale(1, 1, 0.35).translate(s * 0.08, 0.9, -0.21), '#e0508a')), koule(0.036, s * 0.08, 0.9, -0.205, '#3a1f4a', [1, 1, 0.5]), kvadr(0.012, 0.015, 0.2, s * 0.17, 0.9, -0.1, '#e0508a')]), kvadr(0.05, 0.014, 0.014, 0, 0.905, -0.21, '#e0508a')];
export function tvarHlavy(o: Vzhled): G[] {
  const strih = (o.pokryvka !== 'zadna' && o.pokryvka !== 'celenka') || o.cepice ? (VYSOKE.includes(o.strih) ? 'kratke' : o.strih) : o.strih, k = [koule(0.2, 0, 0.88, 0, o.kuze), ...(STRIHY[strih] ?? STRIHY.kratke)(o.vlasy)];
  for (const x of [-0.075, 0.075]) k.push(kvadr(0.034, 0.05, 0.02, x, 0.9, -0.186, '#2b2a33'));      // oči
  k.push(...(PUSY[o.pusa] ?? PUSY.usmev)(), ...(VOUSY[o.vous] ?? VOUSY.zadny)(o.vlasy), ...(POKRYVKY[o.pokryvka] ?? POKRYVKY.zadna)(o));
  if (o.pihy) for (const s of [-1, 1]) for (const [x, y] of [[0.075, 0.855], [0.105, 0.865], [0.095, 0.835]]) k.push(kvadr(0.012, 0.012, 0.02, s * x, y, -0.172 + Math.abs(x - 0.075) * 0.5, stin(o.kuze, 0.55)));
  if (o.bryle === 'hvezdy') k.push(...hvezdneBryle()); else if (o.bryle !== 'zadne') k.push(...DOPLNKY[o.bryle === 'slunecni' ? 'bryle' : 'brylky']());
  if (o.cepice) k.push(barva(new THREE.CylinderGeometry(0.27, 0.23, 0.13, 8).translate(0, 1.08, 0.01), o.cepice), kvadr(0.3, 0.03, 0.16, 0, 1.02, -0.25, '#1d2229'));
  return k;
}
export function tvarTrupu(o: Vzhled): G[] {
  const telo = (r0: number, r1: number, v: number, y: number, hex: string, n = 7) => barva(new THREE.CylinderGeometry(r0, r1, v, n).scale(1, 1, 0.75).translate(0, y, 0), hex), k = [telo(0.2, 0.25, 0.62, 0.36, o.vrch)], b = o.barva2;
  if (o.triko === 'mikina') k.push(koule(0.15, 0, 0.64, 0.12, stin(o.vrch, 0.82), [1.25, 0.6, 0.8]), kvadr(0.26, 0.13, 0.03, 0, 0.2, -0.18, stin(o.vrch, 0.82)), ...[-0.05, 0.05].map((x) => kvadr(0.014, 0.16, 0.014, x, 0.54, -0.165, b)));
  if (o.triko === 'pruhy') for (const y of [0.14, 0.3, 0.46]) k.push(telo(0.259 - y * 0.08 + 0.002, 0.262 - y * 0.075 + 0.002, 0.07, y, b));
  if (o.triko === 'kosile') k.push(kvadr(0.05, 0.56, 0.02, 0, 0.36, -0.18, stin(o.vrch, 1.25)), ...[0.16, 0.3, 0.44].map((y) => kvadr(0.022, 0.022, 0.02, 0, y, -0.192, b)), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.1, 0.045, 0.05).rotateZ(s * 0.5).translate(s * 0.06, 0.65, -0.14), b)));
  if (o.triko === 'bunda') k.push(kvadr(0.13, 0.56, 0.03, 0, 0.37, -0.172, b), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.05, 0.6, 0.03).rotateZ(s * -0.06).translate(s * 0.085, 0.36, -0.185), stin(o.vrch, 0.75))), koule(0.13, 0, 0.66, 0.02, stin(o.vrch, 0.75), [1.3, 0.35, 1.1]));
  if (o.triko === 'dres') k.push(kvadr(0.05, 0.2, 0.02, 0.06, 0.4, -0.178, b), kvadr(0.12, 0.045, 0.02, -0.06, 0.48, -0.178, b), kvadr(0.045, 0.2, 0.02, -0.06, 0.4, -0.178, b), kvadr(0.12, 0.04, 0.02, -0.06, 0.31, -0.178, b), telo(0.243, 0.247, 0.05, 0.1, b), telo(0.208, 0.211, 0.04, 0.61, b), kvadr(0.2, 0.2, 0.02, 0, 0.42, 0.172, b));
  if (o.triko === 'triko') k.push(kvadr(0.13, 0.13, 0.02, 0, 0.42, -0.172, b));
  if (o.triko === 'saty' || o.kalhoty === 'sukne') { const hex = o.triko === 'saty' ? o.vrch : o.spodek; k.push(barva(new THREE.CylinderGeometry(0.225, 0.37, 0.46, 10).scale(1, 1, 0.85).translate(0, -0.08, 0), hex), barva(new THREE.CylinderGeometry(0.366, 0.374, 0.035, 10).scale(1, 1, 0.86).translate(0, -0.28, 0), b)); if (o.triko === 'saty') k.push(telo(0.239, 0.244, 0.05, 0.14, b)); }
  if (o.triko === 'havaj') for (const [x, y, c] of [[-0.12, 0.2, 0], [0.1, 0.16, 1], [0.02, 0.32, 0], [-0.13, 0.42, 1], [0.13, 0.36, 0], [-0.03, 0.52, 1], [0.12, 0.52, 0]]) for (const s of [-1, 1]) k.push(koule(0.042, x * s, y, s * (0.183 - y * 0.05 - Math.abs(x) * 0.28), c ? '#f6f1e2' : b, [1, 1, 0.35], 0), koule(0.017, x * s, y, s * (0.198 - y * 0.05 - Math.abs(x) * 0.28), '#f0c545', [1, 1, 0.5], 0));
  if (o.triko === 'sobi') k.push(telo(0.249, 0.254, 0.05, 0.12, b), telo(0.211, 0.215, 0.05, 0.56, b), kvadr(0.12, 0.09, 0.02, 0.01, 0.33, -0.186, b), kvadr(0.05, 0.06, 0.02, -0.075, 0.4, -0.184, b), ...[-0.03, 0.05].map((x) => kvadr(0.018, 0.08, 0.02, x, 0.26, -0.188, b)), ...[-0.09, -0.06].map((x) => kvadr(0.012, 0.07, 0.02, x, 0.46, -0.178, b)), koule(0.016, -0.105, 0.395, -0.19, '#c8402f', [1, 1, 1], 0));
  if (o.krk === 'retez') k.push(barva(new THREE.TorusGeometry(0.15, 0.022, 5, 14).scale(0.95, 1.15, 0.6).rotateX(-0.25).translate(0, 0.57, -0.13), '#f0c545'), barva(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10).rotateX(PI / 2).translate(0, 0.39, -0.195), '#f0c545'), koule(0.022, 0, 0.39, -0.21, '#c8402f', [1, 1, 0.6], 0));
  if (o.batoh) k.push(kvadr(0.3, 0.36, 0.16, 0, 0.4, 0.24, o.batoh));
  if (o.krk === 'motylek') k.push(...DOPLNKY.motylek()); if (o.krk === 'kravata') k.push(kvadr(0.06, 0.32, 0.02, 0, 0.46, -0.19, b), kvadr(0.05, 0.05, 0.03, 0, 0.63, -0.17, stin(b, 0.75))); if (o.krk === 'sala') k.push(barva(new THREE.TorusGeometry(0.13, 0.055, 5, 10).rotateX(PI / 2).translate(0, 0.68, 0), b), kvadr(0.09, 0.32, 0.04, 0.09, 0.5, -0.19, b), kvadr(0.09, 0.05, 0.045, 0.09, 0.37, -0.19, stin(b, 0.7)));
  if (o.vesta) k.push(barva(new THREE.CylinderGeometry(0.225, 0.26, 0.4, 7).scale(1, 1, 0.78).translate(0, 0.42, 0), o.vesta), barva(new THREE.CylinderGeometry(0.25, 0.257, 0.07, 7).scale(1, 1, 0.8).translate(0, 0.4, 0), '#f2f2ea'));
  for (const d of o.doplnky) k.push(...DOPLNKY[d]()); return k;
}
export function tvarNohy(o: Vzhled) {
  const hole = o.triko === 'saty' || o.kalhoty === 'sukne', b = o.obuv === 'bosky' ? o.kuze : o.boty, k: G[] = hole ? [kvadr(0.13, 0.74, 0.15, 0, -0.37, 0, o.kuze)] : o.kalhoty === 'kratasy' ? [kvadr(0.18, 0.4, 0.2, 0, -0.2, 0, o.spodek), kvadr(0.13, 0.36, 0.15, 0, -0.56, 0, o.kuze)] : [kvadr(0.17, 0.74, 0.19, 0, -0.37, 0, o.spodek)];
  if (o.kalhoty === 'teplaky' && !hole) k.push(...[-1, 1].map((s) => kvadr(0.01, 0.72, 0.045, s * 0.086, -0.37, 0, o.barva2))); if (o.kalhoty === 'zvony' && !hole) k.push(barva(new THREE.CylinderGeometry(0.1, 0.19, 0.3, 4).rotateY(PI / 4).translate(0, -0.6, 0), o.spodek), barva(new THREE.CylinderGeometry(0.183, 0.193, 0.04, 4).rotateY(PI / 4).translate(0, -0.72, 0), o.barva2)); k.push(kvadr(0.18, 0.1, 0.3, 0, -0.79, -0.05, b)); if (o.obuv === 'holinky') k.push(kvadr(0.2, 0.32, 0.22, 0, -0.6, 0, b), kvadr(0.21, 0.04, 0.23, 0, -0.45, 0, stin(b, 0.75))); if (o.obuv === 'tenisky') k.push(kvadr(0.184, 0.03, 0.304, 0, -0.826, -0.05, '#f4f2ea')); return slep(...k);
}
// Jeden kus oblečení samostatně, na obrázek do batohu: klic je řádek z postavicka.json (pokryvka, triko…)
export function kusMody(klic: string, hodnota: string, a: string, b: string) {
  const o = { ...OBLEK, batoh: null, vrch: a, spodek: a, barva2: b, [klic]: hodnota } as Vzhled, [y, k, casti] = klic === 'pokryvka' ? [0.95, 0.42, POKRYVKY[hodnota](o)] : klic === 'bryle' ? [0.82, 0.75, hvezdneBryle()] : klic === 'kalhoty' ? [-0.78, 0.33, [tvarNohy(o).translate(-0.11, 0, 0), tvarNohy(o).translate(0.11, 0, 0)]] : [0.06, 0.42, [...tvarTrupu(o), ...(klic === 'triko' ? [-1, 1].map((s) => tvarRuky(o).scale(1, 0.72, 1).rotateZ(0.35 * s).translate(0.25 * s, 0.6, 0)) : [])]] as [number, number, G[]];
  return slep(...(casti as G[])).translate(0, -(y as number), 0).scale(k as number, k as number, k as number).rotateY(PI);
}
export function tvarRuky(o: Vzhled) {
  const k: G[] = DLOUHE_RUKAVY.includes(o.triko) ? [kvadr(0.12, 0.44, 0.14, 0, -0.22, 0, o.vrch)] : [kvadr(0.13, 0.18, 0.15, 0, -0.09, 0, o.vrch), kvadr(0.1, 0.28, 0.12, 0, -0.31, 0, o.kuze)]; if (o.triko === 'pruhy') for (const y of [-0.12, -0.28]) k.push(kvadr(0.126, 0.06, 0.146, 0, y, 0, o.barva2));
  k.push(kvadr(0.11, 0.14, 0.12, 0, -0.5, 0, o.kuze)); return slep(...k);
}
