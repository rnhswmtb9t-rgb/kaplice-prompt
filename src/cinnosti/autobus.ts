// Odjezdy z nádraží: vybere se zastávka, zaplatí jízdné a jede se. Samotná jízda je v src/autobus.ts.
import type { Vyrobce } from './zakladni';

export const autobus: Vyrobce = (m, d) => ({ udelej: () => { const { zastavky, zacni } = m.s.venku.linka; m.otazka(d.kdo, d.uvod.replace('{cena}', String(d.cena)), [...zastavky().map((z) => ({ text: z.jmeno, udelej: () => { m.zavriRozhovor(); if (m.zaplat(d.cena)) zacni(z); } })), { text: d.ne, udelej: () => m.zavriRozhovor() }]); } });
