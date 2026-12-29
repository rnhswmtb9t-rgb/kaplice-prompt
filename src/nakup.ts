// Nakoupené věci: co je v batohu, co se stane po snědení a co se tím odemkne. Ukládá se do telefonu.
import data from '../data/obchody.json';
import type { Hrac } from './hrac';
import type { Rozhrani } from './rozhrani';
import { ZBOZI } from './zbozi';
import { krup } from './zvuky';
import { sklad } from './sklad';

const ULOZENI = 'kaplice-nakup', T = data.texty, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)];
export class Nakup {
  veci: Record<string, number> = {}; private uzivano: { id: string; text: string } | null = null;
  constructor(private s: { h: Hrac; ui: Rozhrani; zvuky: () => boolean }, private obrazek: (id: string) => string) {
    try { const u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}'); for (const id of Object.keys(ZBOZI)) if (Number.isInteger(u?.[id]) && u[id] > 0) this.veci[id] = Math.min(99, u[id]); } catch { /* poškozené uložení */ }
  }
  ma(id: string) { return (this.veci[id] ?? 0) > 0; }
  private uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(this.veci)); } catch { /* soukromý režim */ } }
  pridej(id: string, kolik = 1) { this.veci[id] = Math.min(99, (this.veci[id] ?? 0) + kolik); this.uloz(); }
  uber(id: string) { if (!this.ma(id)) return false; if (!--this.veci[id]) delete this.veci[id]; this.uloz(); return true; }

  // Sní, vypije nebo použije jednu věc. Vrátí, co se stalo.
  pouzij(id: string) {
    const z = ZBOZI[id]; if (z.co === 'obleceni' || z.co === 'mit' || !this.uber(id)) return ''; if (this.s.zvuky()) krup(); if (z.ucinek) this.s.h.bonus = z.ucinek.rychlost;
    return `${vyber(z.text)}${z.ucinek ? ` ${T.rychlost.replace('{kolik}', String(z.ucinek.rychlost))}` : ''}`;
  }
  // Část batohu s nákupem
  doBatohu(znovu: () => void) {
    const p = (t: string) => { const e = document.createElement('p'); e.textContent = t; return e; }, mam = Object.keys(this.veci), rady: HTMLElement[] = mam.length ? [] : [p(T.batohPrazdny)];
    if (this.uzivano) { const e = p(this.uzivano.text); e.className = 'snedeno'; rady.unshift(e); this.uzivano = null; }
    for (const id of mam) {
      const z = ZBOZI[id], r = document.createElement('div'), o = document.createElement('img'), j = document.createElement('span'); r.className = 'vec'; r.dataset.id = id; o.src = this.obrazek(id); o.alt = ''; j.textContent = `${z.jmeno}${this.veci[id] > 1 ? ` ×${this.veci[id]}` : ''}`; r.append(o, j);
      if (z.co === 'obleceni' || z.co === 'mit') { const k = document.createElement('small'); k.textContent = z.co === 'mit' ? z.text[0] : T.schovat; r.append(k); } else { const b = document.createElement('button'); b.textContent = (T as unknown as Record<string, string>)[z.co]; b.onclick = () => { this.uzivano = { id, text: this.pouzij(id) }; znovu(); }; r.append(b); }
      rady.push(r);
    }
    return { nadpis: T.batoh, obsah: rady };
  }
}
