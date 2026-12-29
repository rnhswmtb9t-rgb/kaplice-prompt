// Co si pamatují vnitřky domů: vypěstované kytky, obrazy na zdech, barva kola, úlovky… Ukládá se do telefonu.
import { sklad } from './sklad';
const ULOZENI = 'kaplice-vnitrky';
export class Pamet {
  private v: Record<string, unknown> = {};
  constructor() { try { const u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}'); if (u && typeof u === 'object' && !Array.isArray(u)) this.v = u; } catch { /* poškozené uložení */ } }
  // Vrátí uloženou hodnotu, ale jen když má stejný druh jako výchozí (poškozené uložení tak nic nerozbije).
  vem<X>(klic: string, vychozi: X): X { const h = this.v[klic]; return h !== undefined && h !== null && typeof h === typeof vychozi && Array.isArray(h) === Array.isArray(vychozi) ? h as X : vychozi; }
  dej(klic: string, h: unknown) { this.v[klic] = h; try { sklad.setItem(ULOZENI, JSON.stringify(this.v)); return true; } catch { return false; } }
}
