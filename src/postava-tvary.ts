// Z čeho se skládá panáček: hlava, účesy, vousy, oblečení a boty. Stejné tvary používá hráč i všichni lidé ve městě.
// Trup je v souřadnicích těla: krk zhruba 0,7 m, střed hlavy 0,88 m, obličej míří k −z.
import * as THREE from 'three';
import { DOPLNKY } from './doplnky';
import type { Modely } from './modely';
import { barva, tyc } from './tvary';

export interface Vzhled {
  kuze: string; vrch: string; spodek: string; boty: string; vlasy: string; batoh: string | null; cepice: string | null; vesta: string | null; doplnky: string[];
  strih: string; vous: string; bryle: string; pusa: string; pihy: boolean; triko: string; barva2: string; kalhoty: string; obuv: string; pokryvka: string; krk: string; sirka: number; vyska: number;
}
export const OBLEK: Vzhled = { kuze: '#e8b48f', vrch: '#c8402f', spodek: '#33475f', boty: '#f2efe6', vlasy: '#5a3a26', batoh: '#e0b13f', cepice: null, vesta: null, doplnky: [], strih: 'kratke', vous: 'zadny', bryle: 'zadne', pusa: 'usmev', pihy: false, triko: 'svetr', barva2: '#f1ead8', kalhoty: 'kalhoty', obuv: 'tenisky', pokryvka: 'zadna', krk: 'zadny', sirka: 1, vyska: 1 };

type G = THREE.BufferGeometry;
// Tělo, hlava, ruce a boty jsou z Blenderu (nastroje/blender/postavy.py), oblečení a účesy se na ně skládají z jednoduchých tvarů.
let MODELY: Modely = {};
// Zdálky stačí jednodušší díly (přípona -d) a hrubší koule
export const zdalky = { ano: false };
export const nastavTvary = (m: Modely) => { MODELY = m; };
// Jeden díl z Blenderu v dané barvě. zrcadlo = pro druhou stranu těla, dole = [výška, barva] pro podrážku
export function kus(jmeno: string, hex: string, zrcadlo = false, dole?: [number, string]) {
  const m = (zdalky.ano && MODELY[`${jmeno}-d`]) || MODELY[jmeno], P = m.getAttribute('position') as THREE.BufferAttribute, N = m.getAttribute('normal') as THREE.BufferAttribute, n = P.count, g = new THREE.BufferGeometry(), p = (P.array as Float32Array).slice(), q = new Float32Array(n * 3), c = new Uint8Array(n * 4), I = (m.index!.array as Uint16Array).slice(), cti = (x: string) => { const h = parseInt(x.slice(1), 16); return [h >> 16, (h >> 8) & 255, h & 255, 255]; }, A = cti(hex), B = dole && cti(dole[1]), S = m.getAttribute('color');      // S = přitmavené kouty z Blenderu
  for (let i = 0; i < n; i++) { q.set([zrcadlo ? -N.getX(i) : N.getX(i), N.getY(i), N.getZ(i)], i * 3); if (zrcadlo) p[i * 3] *= -1; const b = B && p[i * 3 + 1] < dole![0] ? B : A; for (let k = 0; k < 3; k++) c[i * 4 + k] = b[k] * (S ? S.getComponent(i, k) : 1); c[i * 4 + 3] = 255; }
  if (zrcadlo) for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// Kvádr se zaoblenými hranami; drobnosti (knoflíky, proužky) zůstanou obyčejné, stejně by to nikdo neviděl.
function kvadr(s: number, v: number, h: number, x: number, y: number, z: number, hex: string, sviti = false) {
  const nej = Math.min(s, v, h), g = new THREE.BoxGeometry(s, v, h, ...(nej < 0.045 || zdalky.ano ? [1, 1, 1] : [3, 3, 3]) as [number, number, number]);
  if (nej >= 0.045 && !zdalky.ano) {
    const r = nej * 0.42, p = g.getAttribute('position'), q = new THREE.Vector3(), m = [s / 2, v / 2, h / 2];
    for (let i = 0; i < p.count; i++) { m.forEach((e, k) => { const a = p.getComponent(i, k); q.setComponent(k, Math.abs(a) > e * 0.9 ? Math.sign(a) : 0); }); q.normalize().multiplyScalar(r); m.forEach((e, k) => p.setComponent(i, k, Math.sign(p.getComponent(i, k)) * (e - r) + q.getComponent(k))); }
  }
  return barva(g.translate(x, y, z), hex, sviti);
}
// Sešije díly do jednoho modelu: hladké plochy vyhladí, ostré hrany nechá.
// kosti = ke kterým kloubům bod patří: [první, druhý, podíl druhého, třetí, podíl třetího]
export type Kosti = (x: number, y: number, z: number) => [number, number, number, number?, number?];
export function sesij(dily: { g: G; kosti?: Kosti; m?: THREE.Matrix4 }[]) {
  const P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [], SI: number[] = [], SW: number[] = [], kosti = dily.some((d) => d.kosti), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { g, kosti: k, m } of dily) {
    const p = g.getAttribute('position'), c = g.getAttribute('color'), od = P.length / 3; let n = g.getAttribute('normal') as THREE.BufferAttribute | undefined, ix = g.index ? Array.from(g.index.array) : null, poradi = Array.from({ length: p.count }, (_, i) => i), normaly: Float32Array | null = null;
    if (!n) {      // spočítá, kam se které místo natáčí, a stejné body spojí
      const F = p.count / 3, fn = new Float32Array(F * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), kde = new Map<number, number[]>(), klic = (i: number) => (Math.round(p.getX(i) * 4000) + 9000) * 4e8 + (Math.round(p.getY(i) * 4000) + 9000) * 2e4 + Math.round(p.getZ(i) * 4000) + 9000, klice = new Float64Array(p.count);
      for (let f = 0; f < F; f++) { a.fromBufferAttribute(p, f * 3); b.fromBufferAttribute(p, f * 3 + 1).sub(a); d.fromBufferAttribute(p, f * 3 + 2).sub(a); b.cross(d); fn.set([b.x, b.y, b.z], f * 3); for (let j = 0; j < 3; j++) { const q = klice[f * 3 + j] = klic(f * 3 + j), s = kde.get(q); if (s) s.push(f); else kde.set(q, [f]); } }
      normaly = new Float32Array(p.count * 3); const spolecne = new Map<string, number>(); ix = []; poradi = [];
      for (let i = 0; i < p.count; i++) {
        const f = Math.floor(i / 3); a.fromArray(fn, f * 3); const la = a.length() || 1; d.set(0, 0, 0); for (const j of kde.get(klice[i])!) { b.fromArray(fn, j * 3); if (b.dot(a) > 0.62 * la * b.length()) d.add(b); } d.normalize();
        const q = `${klice[i]} ${Math.round(d.x * 12)} ${Math.round(d.y * 12)} ${Math.round(d.z * 12)}`; let j = spolecne.get(q); if (j === undefined) { j = poradi.length; spolecne.set(q, j); poradi.push(i); normaly.set([d.x, d.y, d.z], j * 3); } ix.push(j);
      }
      n = undefined;
    }
    if (m) nm.setFromMatrix4(m);
    poradi.forEach((i, j) => {
      const w = k?.(p.getX(i), p.getY(i), p.getZ(i)); v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z);
      if (n) v.fromBufferAttribute(n, i); else v.fromArray(normaly!, j * 3); if (m) v.applyMatrix3(nm); v.normalize(); N.push(v.x, v.y, v.z); C.push(...[0, 1, 2, 3].map((e) => Math.round(c.getComponent(i, e) * 255))); if (kosti) { const [x, y, t, z = 0, u = 0] = w ?? [0, 0, 0]; SI.push(x, y, z, 0); SW.push((1 - t) * (1 - u), t * (1 - u), u, 0); }
    });
    for (const i of ix!) I.push(i + od);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Uint8BufferAttribute(C, 4, true)); if (kosti) { o.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); } o.setIndex(I); return o;
}
export const dohromady = (...g: G[]) => sesij(g.map((x) => ({ g: x })));
const PI = Math.PI, valec = (r0: number, r1: number, v: number, y: number, hex: string, n = 9, z = 0.01) => barva(new THREE.CylinderGeometry(r0, r1, v, zdalky.ano ? 8 : Math.max(16, n)).translate(0, y, z), hex);
const koule = (r: number, x: number, y: number, z: number, hex: string, s = [1, 1, 1], d = 1) => barva(new THREE.IcosahedronGeometry(r, zdalky.ano ? 0 : r > 0.09 ? 2 : r > 0.03 ? 1 : d).scale(s[0], s[1], s[2]).translate(x, y, z), hex);
const cast = (r: number, uhel: number, naklon: number, y: number, z: number, hex: string) => barva(new THREE.SphereGeometry(r, 16, 8, 0, PI * 2, 0, uhel).rotateX(naklon).translate(0, y, z), hex);
export const stin = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

// Účesy a vousy z Blenderu (nastroje/blender/vlasy.py). Barvu dostanou tady, rýhy mezi prameny jsou přitmavené už v modelu.
const vlas = (jmeno: string, hex: string) => kus(`vl-${jmeno}`, hex);
const ucesy = (...j: string[]) => Object.fromEntries(j.map((q) => [q, (v: string): G[] => [vlas(q, v)]]));
const gumicka = (x: number, y: number, z: number, hex: string) => barva(new THREE.TorusGeometry(0.03, 0.013, 6, 12).translate(x, y, z), hex);
const VYSTRIHANE = (j: string) => (v: string) => [vlas('holo', stin(v, 0.62)), vlas(j, v)];      // po stranách jen strniště
export const STRIHY: Record<string, (v: string) => G[]> = {
  ...ucesy('kratke', 'patka', 'jezek', 'kudrny', 'mikado', 'dlouhe', 'afro', 'pompadur', 'mulet', 'hribek', 'vlny', 'dredy', 'tocena'),
  culik: (v) => [vlas('culik', v), gumicka(0, 0.99, 0.25, '#c8402f')], drdol: (v) => [vlas('drdol', v), barva(new THREE.TorusGeometry(0.075, 0.014, 6, 16).rotateX(PI / 2).translate(0, 1.115, 0.08), '#c8402f')],
  culiky: (v) => [vlas('culiky', v), ...[-1, 1].map((s) => barva(new THREE.TorusGeometry(0.027, 0.013, 6, 12).rotateY(PI / 2).translate(s * 0.225, 0.96, 0.05), '#e0b13f'))],
  ciro: VYSTRIHANE('ciro'), fade: VYSTRIHANE('fade'), undercut: VYSTRIHANE('undercut'), plesata: () => [],
};
// Pod čepicí se vlasy přimáčknou k hlavě, aby neprolezly látkou.
const podCepici = (g: G) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.965) continue; const m = Math.sqrt(Math.max(0.0004, 0.0445 - (Math.min(1.1, y) - 0.905) ** 2 * 0.9)), x = p.getX(i), z = p.getZ(i) - 0.012, r = Math.hypot(x, z), k = Math.min(1, m / r); p.setXYZ(i, x * k, Math.min(1.1, y), 0.012 + z * k); } return g; };
const VOUSY: Record<string, (v: string) => G[]> = { zadny: () => [], ...ucesy('knir', 'licousy', 'knize', 'bradka', 'plnovous') };
const PUSY: Record<string, () => G[]> = {
  usmev: () => [barva(new THREE.TorusGeometry(0.05, 0.0075, 5, 10, 1.9).rotateZ(-PI / 2 - 0.95).translate(0, 0.853, -0.181), '#a65a4c')],
  zuby: () => [kvadr(0.1, 0.045, 0.02, 0, 0.803, -0.18, '#7a3a30'), kvadr(0.09, 0.022, 0.02, 0, 0.813, -0.184, '#ffffff')], vazna: () => [kvadr(0.085, 0.015, 0.02, 0, 0.803, -0.178, '#a65a4c')],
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
// Díly obličeje, které se umí hýbat, mají značku: o = oči (mrkání), p = pusa (mluvení), b = obočí
const znacka = (z: string, g: G[]) => { for (const x of g) x.userData.kloub = z; return g; };
const oblicej = (o: Vzhled) => [...znacka('o', [-1, 1].flatMap((s) => [koule(0.032, s * 0.071, 0.9, -0.163, '#fbfaf6', [0.92, 1.05, 0.72], 1), koule(0.019, s * 0.068, 0.899, -0.1795, '#3a2a22', [0.95, 1.15, 0.5], 1), koule(0.0065, s * 0.068 - 0.006, 0.907, -0.1885, '#ffffff', [1, 1, 0.5], 0)])),
  ...znacka('b', [-1, 1].map((s) => barva(new THREE.CapsuleGeometry(0.0085, 0.046, 3, 7).rotateZ(PI / 2 - s * 0.13).rotateY(s * -0.3).translate(s * 0.074, 0.962, -0.178), stin(o.strih === 'plesata' ? '#5a4636' : o.vlasy, 0.72))))];
export function tvarHlavy(o: Vzhled): G[] {
  const strih = (o.pokryvka !== 'zadna' && o.pokryvka !== 'celenka') || o.cepice ? (VYSOKE.includes(o.strih) ? 'kratke' : o.strih) : o.strih, k = [kus('hlava', o.kuze), ...(STRIHY[strih] ?? STRIHY.kratke)(o.vlasy).map((g) => (o.pokryvka !== 'zadna' && o.pokryvka !== 'celenka') || o.cepice ? podCepici(g) : g), ...oblicej(o)];
  k.push(...znacka('p', (PUSY[o.pusa] ?? PUSY.usmev)()), ...(VOUSY[o.vous] ?? VOUSY.zadny)(o.vlasy), ...(POKRYVKY[o.pokryvka] ?? POKRYVKY.zadna)(o));
  if (o.pihy) for (const s of [-1, 1]) for (const [x, y] of [[0.075, 0.855], [0.105, 0.865], [0.095, 0.835]]) k.push(kvadr(0.012, 0.012, 0.02, s * x, y, -0.172 + Math.abs(x - 0.075) * 0.5, stin(o.kuze, 0.55)));
  if (o.bryle === 'hvezdy') k.push(...hvezdneBryle()); else if (o.bryle !== 'zadne') k.push(...DOPLNKY[o.bryle === 'slunecni' ? 'bryle' : 'brylky']());
  if (o.cepice) k.push(barva(new THREE.CylinderGeometry(0.27, 0.23, 0.13, 8).translate(0, 1.08, 0.01), o.cepice), kvadr(0.3, 0.03, 0.16, 0, 1.02, -0.25, '#1d2229'));
  return k;
}
// Spodní lem trička: rovně zastřižený a trochu odstává
export const lem = (g: G) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const t = Math.min(1, -y / 0.16), r = Math.hypot(p.getX(i) / 0.246, p.getZ(i) / 0.186) || 1, k = 1 + (1.04 / r - 1) * Math.min(1, t * 2.2) * (r > 0.35 ? 1 : 0); p.setXYZ(i, p.getX(i) * k, -Math.min(t, 0.62) * 0.13, p.getZ(i) * k); } } return g; };
export function tvarTrupu(o: Vzhled): G[] {
  const telo = (r0: number, r1: number, v: number, y: number, hex: string, n = 7) => barva(new THREE.CylinderGeometry(r0, r1, v, zdalky.ano ? 9 : Math.max(18, n), 1, true).scale(1, 1, 0.78).translate(0, y, 0), hex), k = [lem(kus('trup', o.vrch)), kus('boky', o.triko === 'saty' ? o.vrch : o.spodek)], b = o.barva2;
  if (['svetr', 'pruhy', 'mikina'].includes(o.triko)) k.push(barva(new THREE.TorusGeometry(0.092, 0.02, 7, 18).rotateX(PI / 2 - 0.12).scale(1.05, 0.9, 1).translate(0, 0.69, 0.004), stin(o.vrch, 0.86)));      // límec
  if (o.triko === 'mikina') k.push(koule(0.15, 0, 0.64, 0.12, stin(o.vrch, 0.82), [1.25, 0.6, 0.8]), kvadr(0.26, 0.13, 0.03, 0, 0.2, -0.18, stin(o.vrch, 0.82)), ...[-0.05, 0.05].map((x) => kvadr(0.014, 0.16, 0.014, x, 0.54, -0.165, b)));
  if (o.triko === 'pruhy') for (const y of [0.14, 0.3, 0.46]) k.push(telo(0.259 - y * 0.08 + 0.002, 0.262 - y * 0.075 + 0.002, 0.07, y, b));
  if (o.triko === 'kosile') k.push(kvadr(0.05, 0.56, 0.02, 0, 0.36, -0.18, stin(o.vrch, 1.25)), ...[0.16, 0.3, 0.44].map((y) => kvadr(0.022, 0.022, 0.02, 0, y, -0.192, b)), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.1, 0.045, 0.05).rotateZ(s * 0.5).translate(s * 0.06, 0.65, -0.14), b)));
  if (o.triko === 'bunda') k.push(kvadr(0.13, 0.56, 0.03, 0, 0.37, -0.172, b), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.05, 0.6, 0.03).rotateZ(s * -0.06).translate(s * 0.085, 0.36, -0.185), stin(o.vrch, 0.75))), koule(0.13, 0, 0.66, 0.02, stin(o.vrch, 0.75), [1.3, 0.35, 1.1]));
  if (o.triko === 'dres') k.push(kvadr(0.05, 0.2, 0.02, 0.06, 0.4, -0.178, b), kvadr(0.12, 0.045, 0.02, -0.06, 0.48, -0.178, b), kvadr(0.045, 0.2, 0.02, -0.06, 0.4, -0.178, b), kvadr(0.12, 0.04, 0.02, -0.06, 0.31, -0.178, b), telo(0.243, 0.247, 0.05, 0.1, b), telo(0.208, 0.211, 0.04, 0.61, b), kvadr(0.2, 0.2, 0.02, 0, 0.42, 0.172, b));
  if (o.triko === 'triko') k.push(kvadr(0.13, 0.13, 0.02, 0, 0.42, -0.172, b));
  if (o.triko === 'saty' || o.kalhoty === 'sukne') { const hex = o.triko === 'saty' ? o.vrch : o.spodek; k.push(barva(new THREE.CylinderGeometry(0.225, 0.37, 0.46, 20, 4, true).scale(1, 1, 0.85).translate(0, -0.08, 0), hex), barva(new THREE.CylinderGeometry(0.366, 0.374, 0.035, 20, 1, true).scale(1, 1, 0.86).translate(0, -0.28, 0), b)); if (o.triko === 'saty') k.push(telo(0.239, 0.244, 0.05, 0.14, b)); }
  if (o.triko === 'havaj') for (const [x, y, c] of [[-0.12, 0.2, 0], [0.1, 0.16, 1], [0.02, 0.32, 0], [-0.13, 0.42, 1], [0.13, 0.36, 0], [-0.03, 0.52, 1], [0.12, 0.52, 0]]) for (const s of [-1, 1]) k.push(koule(0.042, x * s, y, s * (0.183 - y * 0.05 - Math.abs(x) * 0.28), c ? '#f6f1e2' : b, [1, 1, 0.35], 0), koule(0.017, x * s, y, s * (0.198 - y * 0.05 - Math.abs(x) * 0.28), '#f0c545', [1, 1, 0.5], 0));
  if (o.triko === 'sobi') k.push(telo(0.249, 0.254, 0.05, 0.12, b), telo(0.211, 0.215, 0.05, 0.56, b), kvadr(0.12, 0.09, 0.02, 0.01, 0.33, -0.186, b), kvadr(0.05, 0.06, 0.02, -0.075, 0.4, -0.184, b), ...[-0.03, 0.05].map((x) => kvadr(0.018, 0.08, 0.02, x, 0.26, -0.188, b)), ...[-0.09, -0.06].map((x) => kvadr(0.012, 0.07, 0.02, x, 0.46, -0.178, b)), koule(0.016, -0.105, 0.395, -0.19, '#c8402f', [1, 1, 1], 0));
  if (o.krk === 'retez') k.push(barva(new THREE.TorusGeometry(0.15, 0.022, 5, 14).scale(0.95, 1.15, 0.6).rotateX(-0.25).translate(0, 0.57, -0.13), '#f0c545'), barva(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10).rotateX(PI / 2).translate(0, 0.39, -0.195), '#f0c545'), koule(0.022, 0, 0.39, -0.21, '#c8402f', [1, 1, 0.6], 0));
  if (o.batoh) k.push(kvadr(0.3, 0.36, 0.16, 0, 0.4, 0.24, o.batoh));
  if (o.krk === 'motylek') k.push(...DOPLNKY.motylek()); if (o.krk === 'kravata') k.push(kvadr(0.06, 0.32, 0.02, 0, 0.46, -0.19, b), kvadr(0.05, 0.05, 0.03, 0, 0.63, -0.17, stin(b, 0.75))); if (o.krk === 'sala') k.push(barva(new THREE.TorusGeometry(0.13, 0.055, 5, 10).rotateX(PI / 2).translate(0, 0.68, 0), b), kvadr(0.09, 0.32, 0.04, 0.09, 0.5, -0.19, b), kvadr(0.09, 0.05, 0.045, 0.09, 0.37, -0.19, stin(b, 0.7)));
  if (o.vesta) k.push(barva(new THREE.CylinderGeometry(0.236, 0.262, 0.4, 18).scale(1, 1, 0.8).translate(0, 0.42, 0), o.vesta), barva(new THREE.CylinderGeometry(0.254, 0.262, 0.07, 18).scale(1, 1, 0.81).translate(0, 0.4, 0), '#f2f2ea'));
  for (const d of o.doplnky) k.push(...DOPLNKY[d]()); return k;
}
// Jedna noha od kyčle dolů. s = strana (−1 levá, 1 pravá)
export function tvarNohy(o: Vzhled): G[] {
  const hole = o.triko === 'saty' || o.kalhoty === 'sukne', b = o.obuv === 'bosky' ? o.kuze : o.boty, k: G[] = hole ? [kus('lytko', o.kuze)] : o.kalhoty === 'kratasy' ? [kus('nohavice', o.spodek), kus('lytko', o.kuze)] : [kus('noha', o.spodek)];
  if (o.kalhoty === 'teplaky' && !hole) k.push(...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.012, 0.66, 0.036, 1, 6, 1).rotateZ(s * -0.045).translate(s * 0.083, -0.39, 0), o.barva2))); if (o.kalhoty === 'zvony' && !hole) k.push(barva(new THREE.CylinderGeometry(0.068, 0.135, 0.3, 16, 2, true).translate(0, -0.6, 0), o.spodek), barva(new THREE.CylinderGeometry(0.129, 0.138, 0.04, 16, 1, true).translate(0, -0.72, 0), o.barva2));
  k.push(kus('bota', b, false, [-0.826, o.obuv === 'tenisky' ? '#f4f2ea' : stin(b, 0.6)])); if (o.obuv === 'holinky') k.push(valec(0.088, 0.078, 0.32, -0.61, b, 14, 0), valec(0.094, 0.092, 0.035, -0.455, stin(b, 0.75), 14, 0)); return k;
}
// Jeden kus oblečení samostatně, na obrázek do batohu: klic je řádek z postavicka.json (pokryvka, triko…)
export function kusMody(klic: string, hodnota: string, a: string, b: string) {
  const o = { ...OBLEK, batoh: null, vrch: a, spodek: a, barva2: b, [klic]: hodnota } as Vzhled, [y, k, casti] = klic === 'pokryvka' ? [0.95, 0.42, POKRYVKY[hodnota](o)] : klic === 'bryle' ? [0.82, 0.75, hvezdneBryle()] : klic === 'kalhoty' ? [-0.78, 0.33, [...tvarNohy(o).map((g) => g.translate(-0.11, 0, 0)), ...tvarNohy(o).map((g) => g.translate(0.11, 0, 0))]] : [0.06, 0.42, [...tvarTrupu(o), ...(klic === 'triko' ? [-1, 1].flatMap((s) => tvarRuky(o, s).map((g) => g.scale(1, 0.72, 1).rotateZ(0.35 * s).translate(0.25 * s, 0.6, 0))) : [])]] as [number, number, G[]];
  return dohromady(...(casti as G[])).translate(0, -(y as number), 0).scale(k as number, k as number, k as number).rotateY(PI);
}
// Jedna ruka od ramene dolů
export function tvarRuky(o: Vzhled, s = 1): G[] {
  const z = s > 0, k: G[] = DLOUHE_RUKAVY.includes(o.triko) ? [kus('rukav', o.vrch, z)] : [kus('rukavek', o.vrch, z), kus('paze', o.kuze, z)];
  if (o.triko === 'pruhy') for (const [y, r] of [[-0.12, 0.066], [-0.32, 0.058]]) k.push(barva(new THREE.CylinderGeometry(r + 0.001, r - 0.002, 0.055, 14, 1, true).scale(1, 1, 1.09).translate(0, y, 0), o.barva2));
  if (DLOUHE_RUKAVY.includes(o.triko)) k.push(barva(new THREE.CylinderGeometry(0.051, 0.05, 0.05, 14, 1, true).scale(1, 1, 1.09).translate(0, -0.455, 0), stin(o.vrch, 0.84)));      // manžeta
  k.push(kus('dlan', o.kuze, z)); return k;
}
