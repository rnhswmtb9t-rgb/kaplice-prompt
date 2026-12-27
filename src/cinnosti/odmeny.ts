// Hrabání v koších second handu a cvičení, po kterém se venku rychleji běhá.
import { obrazekZbozi, ZBOZI } from '../zbozi';
import { cink, svist } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const kos: Vyrobce = (m, d) => {
  let smula = 0;
  const hrabej = () => {
    const { nakup, hry } = m.s, zbyva = (d.poklady as string[]).filter((id) => !nakup.ma(id)); if (!zbyva.length) { m.rekni(d.kdo, d.vybrano, 5); return; } if (!m.zaplat(d.cena)) return; m.zvuk(svist); m.s.vibruj(35);
    if (smula < 1 && Math.random() < 0.34) { smula++; const [text, vratka] = vyber(d.smetky as [string, number][]); if (vratka) m.s.prusvih.vydelej(vratka); m.hlaska(text, 5); return; }
    smula = 0; const id = vyber(zbyva), z = ZBOZI[id]; nakup.pridej(id); m.zvuk(cink); hry.obrazkem(z.jmeno, obrazekZbozi(id, m.s.venku.kreslic, 384), d.barva, [{ text: d.oblect, udelej: () => { hry.zavri(); m.s.venku.oblec(z.moda![0], z.moda![1]); m.rekni(d.kdo, vyber(d.slusi as string[])); } }, { text: d.nechat, udelej: () => { hry.zavri(); m.hlaska(d.vBatohu, 4); } }], d.nalez.replace('{zbyva}', String(zbyva.length - 1)));
  };
  return { udelej: hrabej, dalsi: (d.kose as [number, number][]).map(([x, z]) => ({ x, z, r: 1.05, text: () => d.text, udelej: hrabej })) };
};
// Cvičení: hvězdy se promění v rychlejší běh, který začne až venku.
export const posila: Vyrobce = (m, d) => {
  let sila = 0; return { udelej: () => m.hra(d.popis, (v) => { if (!v) return; m.rekni(d.kdo, d.komentare[v.hvezd], 5); if (v.hvezd) { sila = Math.max(sila, d.sila[v.hvezd - 1]); m.hlaska(d.ziskano.replace('{kolik}', String(sila)), 5); } }), vstup: () => { sila = 0; }, ven: () => { if (sila) { m.s.h.bonus = sila; m.hlaska(d.venku.replace('{kolik}', String(sila)), 5); } sila = 0; } };
};
