// Základní činnosti, které používá skoro každá místnost: minihra, čtení, povídání, nákup a drobná hláška.
import type { Vysledek } from '../hry/panel';
import type { Cinnost, Mistnost, Umi } from '../mistnost';
import * as zvuky from '../zvuky';

export type Vyrobce = (m: Mistnost, d: Cinnost) => Umi;
export const vyber = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
// Zvuky, které se dají napsat do dat jménem
export const ZVUKY: Record<string, () => void> = { cink: zvuky.cink, bouch: zvuky.bouch, tuk: () => zvuky.tuk(1), srk: zvuky.srk, krup: zvuky.krup, svist: zvuky.svist, zvonek: zvuky.zvonek, skolni: zvuky.skolniZvonek, potlesk: zvuky.potlesk, cvak: zvuky.cvak, klakson: zvuky.klakson, sum: zvuky.zblunk };

// Minihra. Po ní někdo okomentuje výsledek podle hvězd (komentare: [bez hvězdy, jedna, dvě, tři]).
export const hra: Vyrobce = (m, d) => ({ udelej: () => { if (d.cena && !m.zaplat(d.cena)) return; m.hra(d.popis, (v: Vysledek | null) => { if (v && d.komentare) m.rekni(d.kdo, d.komentare[v.hvezd], 4.5); }); } });
export const kniha: Vyrobce = (m, d) => { let i = 0; return { udelej: () => { const k = d.knihy ? d.knihy[i++ % d.knihy.length] : d; m.s.hry.kniha(k.nadpis, k.strany, d.barva); } }; };
// Víc knih na výběr
export const knihovna: Vyrobce = (m, d) => ({ udelej: () => m.otazka(d.kdo, d.uvod, [...d.knihy.map((k: { nadpis: string; strany: string[] }) => ({ text: k.nadpis, udelej: () => { m.zavriRozhovor(); m.s.hry.kniha(k.nadpis, k.strany, d.barva); } })), { text: d.konec, udelej: () => m.zavriRozhovor() }]) });
// Povídání s otázkami na výběr
export const rozhovor: Vyrobce = (m, d) => ({ udelej: () => { const ukaz = (t: string) => m.otazka(d.kdo, t, [...d.otazky.map(([o, a]: [string, string | string[]]) => ({ text: o, udelej: () => ukaz(typeof a === 'string' ? a : vyber(a)) })), { text: d.konec, udelej: () => m.zavriRozhovor() }]); ukaz(vyber(d.uvod)); } });
export const nabidka: Vyrobce = (m, d) => ({ udelej: () => m.koupit(d.polozky, d.nadpis, d.barva) });
// Jen se něco stane: zvuk a věta (automat, zvonek, exponát…). Věty jdou po řadě.
export const drobnost: Vyrobce = (m, d) => { let i = 0; return { udelej: () => { if (d.zvuk) m.zvuk(ZVUKY[d.zvuk]); m.s.vibruj(20); const t = d.vety[i++ % d.vety.length]; if (d.kdo) m.rekni(d.kdo, t); else m.hlaska(t, 4.5); if (d.odpoved) m.rekni(d.odpovi, d.odpoved, 4); } }; };
// Automat na mince: někdy jen spolkne minci.
export const automat: Vyrobce = (m, d) => { let pokus = 0; return { udelej: () => { if (!m.zaplat(d.cena)) return; m.zvuk(zvuky.bouch); m.s.vibruj(40); if (++pokus % 3 !== 0) { m.hlaska(vyber(d.sezral as string[]), 4.5); if (d.kdo) m.rekni(d.kdo, d.utecha, 4); return; } const id = vyber(d.veci as string[]); m.s.nakup.pridej(id); m.hlaska(d.vydal, 5); } }; };
