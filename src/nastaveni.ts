// Nastavení hráče. Ukládá se v telefonu, nikam se neposílá.
export type Uroven = 'nizka' | 'stredni' | 'vysoka';
export interface Volby { kvalita: 'auto' | Uroven; doba: 'plyne' | 'rano' | 'den' | 'vecer' | 'noc'; citlivost: number; levak: boolean; vibrace: boolean; vetsi: boolean; zvuky: boolean }
const KLIC = 'kaplice-nastaveni';
const VYCHOZI: Volby = { kvalita: 'auto', doba: 'plyne', citlivost: 1, levak: false, vibrace: true, vetsi: false, zvuky: true };
export const HODINY = { plyne: null, rano: 6.9, den: 12, vecer: 19, noc: 22.5 } as const;

export function nactiVolby(): Volby {
  const v = { ...VYCHOZI };
  try {
    const u = JSON.parse(localStorage.getItem(KLIC) ?? '{}');
    for (const k of Object.keys(v) as (keyof Volby)[]) if (typeof u?.[k] === typeof v[k]) Object.assign(v, { [k]: u[k] });
    if (!['auto', 'nizka', 'stredni', 'vysoka'].includes(v.kvalita)) v.kvalita = 'auto';
    if (!(v.doba in HODINY)) v.doba = 'plyne';
    v.citlivost = Math.min(2, Math.max(0.4, v.citlivost || 1));
  } catch { /* poškozené nastavení = výchozí */ }
  return v;
}
export const ulozVolby = (v: Volby) => { try { localStorage.setItem(KLIC, JSON.stringify(v)); } catch { /* soukromý režim */ } };

// Co znamenají jednotlivé úrovně kvality.
export const KVALITA = {
  nizka: { ostrost: 1, zrcadlo: 320, stin: 0, dosahStinu: 0, dohled: 900, stromyBlizko: 70, stromyDaleko: 380, teren: 200, drobnosti: 10, chodci: 8 },
  stredni: { ostrost: 1.5, zrcadlo: 512, stin: 1024, dosahStinu: 60, dohled: 980, stromyBlizko: 90, stromyDaleko: 560, teren: 150, drobnosti: 10, chodci: 14 },
  vysoka: { ostrost: 2, zrcadlo: 768, stin: 2048, dosahStinu: 95, dohled: 1500, stromyBlizko: 170, stromyDaleko: 850, teren: 330, drobnosti: 25, chodci: 20 },
} as const;
