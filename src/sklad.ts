// Ukládání postupu. Každý hráč na telefonu má svoje uložení: první hráč má původní názvy, další mají před názvem „kaplice-hrac:číslo:“.
// Společné pro celý telefon je jen Nastavení a seznam hráčů.
export interface Hrac { id: string; jmeno: string }      // id prvního hráče je prázdné
const KLIC = 'kaplice-hraci', SPOLECNE = ['kaplice-hraci', 'kaplice-nastaveni', 'kaplice-online'];
export const MAX_HRACU = 12;

const nacti = (): { aktivni: string; hraci: Hrac[] } => {
  try {
    const u = JSON.parse(localStorage.getItem(KLIC) ?? 'null'), hraci = (Array.isArray(u?.hraci) ? u.hraci : []).filter((h: Hrac) => typeof h?.id === 'string' && /^\d{0,2}$/.test(h.id) && typeof h.jmeno === 'string') as Hrac[];
    if (hraci.length) return { aktivni: hraci.some((h) => h.id === u.aktivni) ? u.aktivni : hraci[0].id, hraci };
  } catch { /* poškozený seznam nebo soukromý režim: hraje první hráč */ }
  return { aktivni: '', hraci: [{ id: '', jmeno: '' }] };
};
const stav = nacti();
const uloz = () => { try { localStorage.setItem(KLIC, JSON.stringify(stav)); } catch { /* soukromý režim */ } };
const predpona = (id: string) => (id ? `kaplice-hrac:${id}:` : '');
// Kdo hraje, se určí při startu. Přepnutí hráče stránku znovu načte, takže se uložení nikdy nepomíchají.
const TED = stav.aktivni, P = predpona(TED);
let zamceno = false;      // po přepnutí hráče už starý hráč nic neukládá

export const sklad = {
  getItem: (k: string) => localStorage.getItem(P + k),
  setItem: (k: string, v: string) => { if (!zamceno) localStorage.setItem(P + k, v); },
  removeItem: (k: string) => localStorage.removeItem(P + k),
  // Uložení jiného hráče na stejném telefonu, jen ke čtení (pro žebříček)
  cizi: (id: string, k: string) => { try { return localStorage.getItem(predpona(id) + k); } catch { return null; } },
};

export const hraci = {
  get vsichni(): readonly Hrac[] { return stav.hraci; }, get ja(): Hrac { return stav.hraci.find((h) => h.id === TED) ?? stav.hraci[0]; },
  album: `kaplice-album${TED ? `-${TED}` : ''}`,
  praveVybrany: (() => { try { const a = sessionStorage.getItem('kaplice-vybrano') === '1'; sessionStorage.removeItem('kaplice-vybrano'); return a; } catch { return false; } })(),      // stránka se načetla znovu kvůli přepnutí hráče
  prejmenuj(jmeno: string, id = TED) { const h = stav.hraci.find((q) => q.id === id); if (h) h.jmeno = jmeno; uloz(); },
  pridej(jmeno: string): Hrac | null {
    if (stav.hraci.length >= MAX_HRACU) return null; let n = 1; while (stav.hraci.some((h) => h.id === String(n))) n++;
    const h = { id: String(n), jmeno }; hraci.vycisti(h.id); stav.hraci.push(h); uloz(); return h;
  },
  // Před přepnutím se musí postup uložit. Pak už tahle stránka nic nezapíše a znovu se načte s novým hráčem.
  prepni(id: string) { zamceno = true; stav.aktivni = id; uloz(); try { sessionStorage.setItem('kaplice-vybrano', '1'); } catch { /* soukromý režim */ } location.reload(); },
  vycisti(id: string) {
    try {
      const klice = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => (id ? k.startsWith(predpona(id)) : k.startsWith('kaplice-') && !k.startsWith('kaplice-hrac:') && !SPOLECNE.includes(k)));
      for (const k of klice) localStorage.removeItem(k); indexedDB.deleteDatabase(`kaplice-album${id ? `-${id}` : ''}`);
    } catch { /* soukromý režim */ }
  },
  smaz(id: string) { if (id === TED) return; hraci.vycisti(id); stav.hraci = stav.hraci.filter((h) => h.id !== id); uloz(); },
};
