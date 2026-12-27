// Zakázky z pošty a z KANCLu: dojet na jedno nebo víc míst ve městě, nejlíp včas. Vedou k nim stejné šipky jako k místům na mapě.
import texty from '../data/mistnosti-texty.json';
import type { Hrac } from './hrac';
import type { Mise } from './mise';
import type { Prusvih } from './prusvih';
import type { Rozhrani } from './rozhrani';
import { cink, fanfara } from './zvuky';

export interface Zakazka { nazev: string; kroky: { x: number; z: number; jmeno: string; hlaska: string }[]; cas: number; odmena: number; bonus: number; konec: string; pozde: string }
const T = texty.zakazka;
export class Zakazky {
  bezi: Zakazka | null = null; private i = 0; private zbyva = 0; private jmeno = ''; private oznam: { za: number; text: string } | null = null;
  constructor(private s: { h: Hrac; mise: Mise; prusvih: Prusvih; ui: Rozhrani; zvuky: () => boolean; vibruj: (ms: number) => void }) {}
  zacni(z: Zakazka) { this.bezi = z; this.i = 0; this.zbyva = z.cas; this.dalsi(); }
  private popis() { return `${this.bezi!.kroky[this.i].jmeno} · ${this.zbyva > 0 ? T.zbyva.replace('{kolik}', String(Math.ceil(this.zbyva))) : T.poCase}`; }
  // dosah pod nulou = doručení hlídá zakázka sama, ne obyčejné „jsi na místě“
  private dalsi() { const k = this.bezi!.kroky[this.i]; this.jmeno = this.popis(); this.s.mise.nastavCil({ x: k.x, z: k.z, jmeno: this.jmeno, dosah: -10 }); }
  obnov(dt: number, hraje: boolean) {
    if (this.oznam && (this.oznam.za -= dt) < 0) { this.s.ui.hlaska(this.oznam.text, 5); this.oznam = null; } const b = this.bezi; if (!b || !hraje) return; const { h, mise, prusvih, ui, zvuky, vibruj } = this.s, k = b.kroky[this.i];
    if (mise.jmenoCile !== this.jmeno) { this.bezi = null; ui.hlaska(T.zruseno, 4); return; }      // hráč si vybral jiný cíl nebo začal misi
    this.zbyva -= dt; const t = this.popis(); if (t !== this.jmeno) { this.jmeno = t; mise.prejmenujCil(t); }
    if (Math.hypot(h.poloha.x - k.x, h.poloha.z - k.z) > 6.5) return; vibruj(30); if (zvuky()) cink(); ui.hlaska(k.hlaska, 5); if (++this.i < b.kroky.length) { this.dalsi(); return; }
    const vcas = this.zbyva > 0, kolik = b.odmena + (vcas ? b.bonus : 0); mise.nastavCil(null); prusvih.vydelej(kolik); if (zvuky() && vcas) fanfara(); this.bezi = null; this.oznam = { za: 4.5, text: `${vcas ? b.konec : b.pozde} ${T.odmena.replace('{kolik}', String(kolik))}` };
  }
}
