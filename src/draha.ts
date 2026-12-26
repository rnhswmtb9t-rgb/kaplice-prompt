// Tvar motokrosové dráhy: kudy vede, kde jsou skoky a klopené zatáčky. Počítá podle něj obraz, fyzika i jezdci.
import data from '../data/kotlina.json';
import osa from '../data/kotlina-osa.json';

const B = osa.body as [number, number, number][], N = B.length, KROK = osa.delka / N;
export const DELKA = osa.delka, SIRKA = data.sirka, PUL = data.sirka / 2;
const obal = B.reduce((o, [x, , z]) => [Math.min(o[0], x), Math.max(o[1], x), Math.min(o[2], z), Math.max(o[3], z)], [1e9, -1e9, 1e9, -1e9]);
const mod = (s: number) => ((s % DELKA) + DELKA) % DELKA;

// Křivost po celé dráze, vyhlazená. Kladná = doleva.
const krivost = B.map((_, i) => { const [a, b, c] = [-4, 0, 4].map((k) => B[(i + k + N) % N]), u = Math.atan2(b[0] - a[0], b[2] - a[2]), v = Math.atan2(c[0] - b[0], c[2] - b[2]); return Math.atan2(Math.sin(v - u), Math.cos(v - u)) / (4 * KROK); });
const hladka = krivost.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += krivost[(i + k + N) % N]; return s / 7; });

// Jeden skok jako čára z bodů [vzdálenost, podíl výšky]. Nájezd se zvedá čím dál víc, dopad je pozvolný.
const TVARY: Record<string, [number, number][]> = {
  stul: [[0, 0], [2, 0.12], [4, 0.42], [6, 0.86], [6.8, 1], [12.5, 1], [15.5, 0.66], [19, 0.18], [22, 0]],
  dvojak: [[0, 0], [1.8, 0.14], [3.6, 0.5], [5.2, 1], [6, 1], [8, 0.35], [10, 0.35], [12, 1], [12.8, 1], [15.5, 0.5], [18.5, 0.12], [20.5, 0]],
};
interface Skok { s: number; typ: string; v: number; n?: number }
const SKOKY = data.skoky as Skok[], delkaSkoku = (k: Skok) => (k.typ === 'vlny' ? (k.n ?? 5) * 5 : TVARY[k.typ].at(-1)![0]);
const vyskaSkoku = (s: number) => {
  for (const k of SKOKY) {
    const d = mod(s - k.s); if (d > delkaSkoku(k)) continue; if (k.typ === 'vlny') return k.v * (0.5 - 0.5 * Math.cos(d / 5 * Math.PI * 2));
    const t = TVARY[k.typ]; for (let i = 1; i < t.length; i++) if (d <= t[i][0]) return k.v * (t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (d - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
  }
  return 0;
};

export const naSkoku = (s: number) => vyskaSkoku(s) > 0.05;
export const krivostV = (s: number) => { const q = mod(s) / KROK, i = Math.floor(q), t = q - i; return hladka[i % N] * (1 - t) + hladka[(i + 1) % N] * t; };
// O kolik je dráha zvednutá na boku: v zatáčce je venku val, o který se dá opřít. o = metry od osy doprava.
export const klopeni = (s: number, o: number) => { const k = krivostV(s), ven = k > 0 ? o : -o, b = Math.min(1, Math.max(0, Math.abs(k) - 0.018) * 22) * 1.15; return ven > 0 ? b * Math.min(1.25, ven / PUL) ** 2 : 0; };
export interface Misto { x: number; y: number; z: number; uhel: number }
// Bod na dráze: s = metry od začátku, o = metry od osy doprava.
export function naDraze(s: number, o = 0): Misto {
  const q = mod(s) / KROK, i = Math.floor(q) % N, t = q - Math.floor(q), a = B[i], b = B[(i + 1) % N], p = B[(i - 1 + N) % N], c = B[(i + 2) % N];
  const sx = (b[0] - p[0]) * (1 - t) + (c[0] - a[0]) * t, sz = (b[2] - p[2]) * (1 - t) + (c[2] - a[2]) * t, d = Math.hypot(sx, sz) || 1, ux = sx / d, uz = sz / d;
  return { x: a[0] + (b[0] - a[0]) * t - uz * o, y: a[1] + (b[1] - a[1]) * t + vyskaSkoku(s) + klopeni(s, o), z: a[2] + (b[2] - a[2]) * t + ux * o, uhel: Math.atan2(-ux, -uz) };
}
// Mřížka po 16 metrech: které body osy jsou poblízku. Hledání je pak rychlé.
const OKO = 16, mriz = new Map<number, number[]>(), klic = (x: number, z: number) => Math.floor(x / OKO) * 1000 + Math.floor(-z / OKO);
B.forEach(([x, , z], i) => { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const k = klic(x + a * OKO, z + b * OKO), p = mriz.get(k); if (p) p.push(i); else mriz.set(k, [i]); } });
// Kde na dráze je tenhle bod světa. Mimo okolí dráhy vrací null.
export function kdeNaDraze(x: number, z: number, dosah = PUL + 1.5): { s: number; o: number } | null {
  if (x < obal[0] - 12 || x > obal[1] + 12 || z < obal[2] - 12 || z > obal[3] + 12) return null;
  let k = 0, nej = 1e9; for (const i of mriz.get(klic(x, z)) ?? []) { const d = (B[i][0] - x) ** 2 + (B[i][2] - z) ** 2; if (d < nej) { nej = d; k = i; } }
  if (nej > (dosah + 2) ** 2) return null;
  const p = naDraze(k * KROK), ux = -Math.sin(p.uhel), uz = -Math.cos(p.uhel), dx = x - p.x, dz = z - p.z, o = dz * ux - dx * uz; return Math.abs(o) > dosah ? null : { s: mod(k * KROK + dx * ux + dz * uz), o };
}
// Výška povrchu dráhy, nebo null, když tam dráha není.
export const vyskaDrahy = (x: number, z: number) => { const q = kdeNaDraze(x, z, PUL + 0.6); return q && naDraze(q.s, q.o).y; };
export const vKotline = (x: number, z: number) => x > obal[0] - 45 && x < obal[1] + 25 && z > obal[2] - 25 && z < obal[3] + 25;
