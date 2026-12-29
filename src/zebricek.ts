// Žebříčky: výsledky se čtou přímo z uložení jednotlivých hráčů, takže platí i pro rekordy z dřívějška.
import data from '../data/zebricky.json';
import { hraci, sklad } from './sklad';

export interface Disciplina { id: string; jmeno: string; druh: string; mene?: boolean; od: number; do: number }
const VYKONY = 'kaplice-vykony', MINI = data.mini as Record<string, Omit<Disciplina, 'id' | 'jmeno'>>;
export const HLAVNI = data.hlavni as Disciplina[];
export const prosty = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const cisloHry = (hra: string, nadpis: string) => `${hra}-${prosty(nadpis).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
export const lepsi = (d: { mene?: boolean }, a: number, b: number) => (d.mene ? a < b : a > b);
const platny = (d: Disciplina, v: number) => Number.isFinite(v) && v >= d.od && v <= d.do;

const json = (hrac: string, klic: string): any => { try { return JSON.parse(sklad.cizi(hrac, klic) ?? 'null') ?? {}; } catch { return {}; } };      // eslint-disable-line @typescript-eslint/no-explicit-any
const soucet = (o: unknown) => Object.values((o ?? {}) as Record<string, unknown>).reduce<number>((s, v) => s + (Number(typeof v === 'object' ? (v as { hvezd?: number } | null)?.hvezd : v) || 0), 0);
const CTI: Record<string, (h: string) => number> = {
  stovka: (h) => Number(json(h, 'kaplice-stovka').nej), kotlina: (h) => Number(sklad.cizi(h, 'kaplice-kotlina')), skok: (h) => Number(sklad.cizi(h, 'kaplice-rekord-plac')), kose: (h) => Number(sklad.cizi(h, 'kaplice-basket')), golf: (h) => Number(sklad.cizi(h, 'kaplice-golf')),
  sipky: (h) => Number(json(h, 'kaplice-sipky').nej), mise: (h) => soucet(json(h, 'kaplice-mise').postup), hry: (h) => soucet(json(h, 'kaplice-hry')), pozary: (h) => Number(sklad.cizi(h, 'kaplice-pozary')),
};
type Mini = Record<string, { n: string; v: number }>;      // číslo hry → název a nejlepší výkon
const mini = (h: string): Mini => json(h, VYKONY);
const popisMini = (id: string, n: string): Disciplina | null => { const m = MINI[id.split('-')[0]]; return m ? { id, jmeno: n, ...m } : null; };

export const vykon = (hrac: string, d: Disciplina): number | null => { const v = CTI[d.id] ? CTI[d.id](hrac) : Number(mini(hrac)[d.id]?.v); return platny(d, v) ? v : null; };
// Hry v budovách, které už někdo na telefonu hrál
export const hraneHry = (): Disciplina[] => { const m = new Map<string, Disciplina>(); for (const h of hraci.vsichni) for (const [id, q] of Object.entries(mini(h.id))) { const d = popisMini(id, String(q?.n ?? '')); if (d && d.jmeno) m.set(id, d); } return [...m.values()].sort((a, b) => a.jmeno.localeCompare(b.jmeno, 'cs')); };
export const jmenoHrace = (h: { id: string; jmeno: string }) => h.jmeno || data.hraci.bez.replace('{n}', String(hraci.vsichni.findIndex((q) => q.id === h.id) + 1));
export const mistni = (d: Disciplina) => hraci.vsichni.map((h) => ({ jmeno: jmenoHrace(h), hodnota: vykon(h.id, d), ja: h.id === hraci.ja.id })).filter((r): r is { jmeno: string; hodnota: number; ja: boolean } => r.hodnota !== null).sort((a, b) => (d.mene ? a.hodnota - b.hodnota : b.hodnota - a.hodnota));
export const vsechnyVykony = (hrac: string) => Object.fromEntries([...HLAVNI, ...hraneHry()].map((d) => [d.id, vykon(hrac, d)] as const).filter((q): q is [string, number] => q[1] !== null));

export function napis(d: Disciplina, v: number) {
  const [vzor, mist] = (data.druhy as unknown as Record<string, [string, number]>)[d.druh], c = (n: number, m: number) => n.toFixed(m).replace('.', ',');
  return vzor.replace('{}', d.druh === 'kolo' ? `${Math.floor(v / 60)}:${c(v % 60, mist).padStart(5, '0')}` : c(v, mist));
}
// Dohraná hra v budově: uloží nejlepší výkon a vrátí větu pod výsledek
export function zapisHru(hra: string, nadpis: string, hodnota: number): string {
  const id = cisloHry(hra, nadpis), d = popisMini(id, nadpis), T = data.texty; if (!d) return ''; const v = Math.round(hodnota * 100) / 100, moje = mini(hraci.ja.id), pred = vykon(hraci.ja.id, d); if (!platny(d, v)) return pred === null ? '' : T.nejlepsi.replace('{kolik}', napis(d, pred));
  const novy = pred === null || lepsi(d, v, pred); if (novy) { moje[id] = { n: nadpis, v }; try { sklad.setItem(VYKONY, JSON.stringify(moje)); } catch { /* soukromý režim */ } }
  const t = mistni(d), prvni = t[0], vede = t.length > 1 && prvni ? (prvni.ja ? T.vedes : T.vede.replace('{kdo}', prvni.jmeno).replace('{kolik}', napis(d, prvni.hodnota))) : '';
  return [novy ? (pred === null ? '' : T.rekord) : T.nejlepsi.replace('{kolik}', napis(d, pred!)), vede].filter(Boolean).join(' ');
}

// Kontrola přezdívky: vrátí upravenou přezdívku, nebo důvod, proč nejde
export function zkontroluj(text: string, krome?: string): { jmeno?: string; chyba?: string } {
  const jmeno = text.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 14).trim(), T = data.hraci; if (jmeno.length < 2) return { chyba: T.kratka }; if (!/^[\p{L}\p{N} .\-_]+$/u.test(jmeno) || !/[\p{L}\p{N}]/u.test(jmeno)) return { chyba: T.znaky };
  const p = prosty(jmeno).replace(/[013457]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c]!), holy = p.replace(/[^a-z]/g, ''); if (data.zakazane.some((z) => (z[0] === '^' ? holy.startsWith(z.slice(1)) : holy.includes(z)))) return { chyba: T.sprosta };
  if (hraci.vsichni.some((h) => h.id !== krome && prosty(h.jmeno) === prosty(jmeno))) return { chyba: T.obsazena }; return { jmeno };
}
