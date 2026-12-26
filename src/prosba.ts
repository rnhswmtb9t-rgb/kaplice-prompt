// Drobná prosba: pár krátkých kroků za sebou (sesbírat věci, dojít za někým, oběhnout ovál, zatančit…). Zadání jsou v data/postavy.json.
import * as THREE from 'three';
import data from '../data/postavy.json';
import { uBistra } from './bistro';
import { SBER } from './doplnky';
import type { Chodec, Chodci } from './chodci';
import type { Gesto } from './gesta-pohyb';
import type { Graf } from './graf';
import type { Hrac } from './hrac';
import type { Jizda } from './jizda';
import type { Mapa } from './mapa';
import type { Rozhrani } from './rozhrani';
import { dil } from './tvary';

export type Kdo = Omit<(typeof data.lide)[number], 'prosba'> & { prosba: { tlacitko: string; nabidka: string; hotovo: string; odmena: number; zpet: boolean; cas?: number; cim?: string; kolo?: number[]; kroky: Krok[] } };
interface Krok { typ: string; text?: string; co?: string; body?: number[][]; kdo?: string; hlaska?: string; gesto?: string; pocet?: number; dosah?: number; x?: number; z?: number; bistro?: number[] }
interface Bod { x: number; z: number }
export interface SvetProsby { mapa: Mapa; graf: Graf; h: Hrac; jizda: Jizda; ui: Rozhrani; chodci: Chodci; scena: THREE.Scene; vibruj: (ms: number) => void; kdeJe: (id: string) => Bod; jmeno: (id: string) => string }
const T = data.texty;

export class Prosba {
  cas = 0; hotova = false; propadla = false; private i = -1; private n = 0; private cile: Bod[] = []; private veci: THREE.Mesh[] = []; private uz = new Set<Chodec | string>(); private kroky: Krok[]; private rikalo = 0; private mimoUlice = false;
  constructor(private s: SvetProsby, readonly kdo: Kdo) {
    this.kroky = kdo.prosba.zpet ? [...kdo.prosba.kroky, { typ: 'zpet' }] : kdo.prosba.kroky; this.dalsi();
    if (kdo.prosba.kolo && s.jizda.aktivni?.typ !== 'kolo') { const [x, z, u] = kdo.prosba.kolo; s.jizda.pristav(s.jizda.vozy.find((v) => v.typ === 'kolo')!, x, z, u); }
  }
  get krokTed(): Krok | undefined { return this.kroky[this.i]; }
  private dalsi() {
    this.uklid(); this.i++; this.n = 0; this.uz.clear(); const k = this.krokTed; if (!k) { this.hotova = true; return; }
    if (k.typ === 'zpet') this.cile = [this.s.kdeJe(this.kdo.id)]; else if (k.typ === 'clovek') this.cile = [this.s.kdeJe(k.kdo!)];
    else if (k.bistro) this.cile = [uBistra(k.bistro[0], k.bistro[1])]; else if (k.body) this.cile = k.body.map(([x, z]) => ({ x, z })); else if (k.x !== undefined) this.cile = [{ x: k.x, z: k.z! }];
    // Postava, která stojí dál od ulice (hřiště, kopec): zblízka na ni šipka ukazuje rovně, po ulicích by vedla oklikou.
    const { graf } = this.s, c0 = this.cile[0], g = c0 ? graf.pobliz(c0) : -1; this.mimoUlice = g >= 0 && Math.hypot(graf.x[g] - c0.x, graf.z[g] - c0.z) > 12;
    if (k.typ === 'seber') for (const c of this.cile) { const m = dil(SBER[k.co!]()); m.position.set(c.x, this.s.mapa.vyska(c.x, c.z), c.z); m.scale.setScalar(1.3); this.s.scena.add(m); this.veci.push(m); }
  }
  private uklid() { for (const m of this.veci) { m.removeFromParent(); m.geometry.dispose(); } this.veci = []; this.cile = []; }
  konec() { this.uklid(); this.i = this.kroky.length; }

  // Hráč s někým mluvil nebo mu ukázal gesto.
  udalost(co: 'pokec' | Gesto, koho: Chodec | string | null) {
    const k = this.krokTed; if (!k) return; const je = k.typ === 'pokec' ? co === 'pokec' : k.typ === 'gesto' && co === k.gesto; if (!je) return;
    if (k.gesto === 'tanec') { const c = this.cile[0], p = this.s.h.poloha; if (c && Math.hypot(c.x - p.x, c.z - p.z) > (k.dosah ?? 8)) return; } else { if (!koho || this.uz.has(koho)) return; this.uz.add(koho); }
    if (++this.n >= (k.pocet ?? 1)) this.dalsi(); this.s.vibruj(25);
  }

  krok(dt: number) {
    const k = this.krokTed; if (!k) return; const { h, jizda, ui, vibruj } = this.s, { cim, cas } = this.kdo.prosba, p = h.poloha, typ = jizda.aktivni?.typ ?? 'pesky'; this.rikalo -= dt;
    for (const m of this.veci) { m.rotation.y += dt * 1.6; m.position.y = this.s.mapa.vyska(m.position.x, m.position.z) + 0.12 + Math.abs(Math.sin(performance.now() / 380 + m.position.x)) * 0.16; }
    if (cas && (this.cas > 0 || k.typ !== 'trasa' || this.n > 0)) { this.cas += dt; if (this.cas > cas) { this.propadla = true; return; } }
    const blizko = (c: Bod, d: number) => Math.hypot(c.x - p.x, c.z - p.z) < d + (typ === 'pesky' ? 0 : 2.5);
    if (cim && typ !== cim && k.typ !== 'zpet') { if (this.cile.some((c) => blizko(c, 9)) && this.rikalo < 0) { this.rikalo = 6; ui.hlaska(cim === 'kolo' ? T.naKole : T.pesky, 3); } return; }
    if (k.typ === 'seber') { const i = this.cile.findIndex((c) => blizko(c, 1.7)); if (i < 0) return; this.cile.splice(i, 1); const [m] = this.veci.splice(i, 1); m.removeFromParent(); m.geometry.dispose(); this.n++; vibruj(20); if (!this.cile.length) this.dalsi(); }
    else if (k.typ === 'trasa') { if (!blizko(this.cile[0], 6.5)) return; this.cile.shift(); this.n++; vibruj(12); if (!this.cile.length) this.dalsi(); }
    else if (k.typ === 'bod' || k.typ === 'clovek' || k.typ === 'zpet') { if (!blizko(this.cile[0], k.dosah ?? 3.4)) return; if (k.hlaska) ui.hlaska(k.hlaska, 4); vibruj(25); this.dalsi(); }
  }

  // Kam ukazuje šipka. „primo“ = vzdušnou čarou, ne po ulicích.
  private nejblizsi() { const p = this.s.h.poloha; return this.cile.reduce<Bod | null>((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), null); }
  cil(): (Bod & { jmeno: string; bod: Bod; primo: boolean }) | null {
    const k = this.krokTed; if (!k) return null; const p = this.s.h.poloha; let c = k.typ === 'trasa' ? this.cile[0] : this.nejblizsi(), kolik = '';
    if (k.typ === 'pokec' || (k.typ === 'gesto' && k.gesto === 'placak')) { c = this.s.chodci.kolem(p.x, p.z, 90).find((q) => !this.uz.has(q)) ?? null; kolik = ` ${this.n}/${k.pocet ?? 1}`; } else if (k.body && k.body.length > 1) kolik = ` ${this.n}/${k.body.length}`;
    const zbyva = this.kdo.prosba.cas && this.cas > 0 ? ` · ${T.sekund.replace('{kolik}', String(Math.ceil(this.kdo.prosba.cas - this.cas)))}` : '', jmeno = (k.typ === 'zpet' ? T.zpatky.replace('{kdo}', this.kdo.jmeno) : k.text ?? '') + kolik + zbyva;
    if (!c) return { x: p.x, z: p.z, jmeno: `${jmeno} (${T.nikdo})`, bod: p, primo: true };
    return { x: c.x, z: c.z, jmeno, bod: c, primo: ['seber', 'trasa', 'pokec', 'gesto'].includes(k.typ) || (this.mimoUlice && Math.hypot(c.x - p.x, c.z - p.z) < 60) };
  }
  // Světelné sloupy nad věcmi a místy; u kolečka po oválu jen nad příštími dvěma.
  sloupy() { const k = this.krokTed; if (!k || k.typ === 'pokec') return []; const p = this.s.h.poloha; return (k.typ === 'trasa' ? this.cile.slice(0, 2) : this.cile).filter((c) => Math.hypot(c.x - p.x, c.z - p.z) > (k.typ === 'gesto' ? k.dosah ?? 6 : 4)).map((c) => ({ x: c.x, y: this.s.mapa.vyska(c.x, c.z), z: c.z })); }
}
