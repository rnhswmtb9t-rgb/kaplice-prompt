// Nástroje do ruky: nabídka pod tlačítkem s rukou, držení, tlačítko akce a ukládání. Každý nástroj má vlastní soubor.
import * as THREE from 'three';
import data from '../data/nastroje.json';
import { Baterka, KOCKY, modelBaterky } from './baterka';
import type { Chodci } from './chodci';
import { Fotak } from './fotak';
import type { Fyzika } from './fyzika';
import type { Hrac } from './hrac';
import type { Jizda } from './jizda';
import type { Kamera } from './kamera';
import type { Lide } from './lide';
import type { Mapa } from './mapa';
import { Megafon, modelMegafonu } from './megafon';
import { Micek, modelFlorbalky } from './micek';
import type { Obloha } from './obloha';
import type { Naradi, Postava } from './postava';
import type { Prusvih } from './prusvih';
import type { Rozhrani } from './rozhrani';
import { sklad } from './sklad';

export interface SvetNastroju { mapa: Mapa; fyzika: Fyzika; h: Hrac; jizda: Jizda; prusvih: Prusvih; ui: Rozhrani; scena: THREE.Scene; postava: Postava; kamera: Kamera; chodci: Chodci; lide: Lide; obloha: Obloha; naHrbitove: (x: number, z: number) => boolean; vibruj: (ms: number) => void; zvuky: () => boolean }
export const DRUHY = ['fotak', 'florbalka', 'baterka', 'megafon'] as const; export type Druh = (typeof DRUHY)[number]; type VRuce = Exclude<Druh, 'fotak'>;
const $ = (id: string) => document.getElementById(id)!, T = data.texty, ULOZENI = 'kaplice-nastroje';
const IKONY: Record<Druh, string> = {
  fotak: '<path d="M3 7h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="3.6"/>', florbalka: '<path d="M5 3l7.5 13.500c.8 1.5 1.8 2 3.2 2H20"/><circle cx="7" cy="18.5" r="2.2"/>',
  baterka: '<path d="M4 9h9l4-3v12l-4-3H4zM20 8l1.5-1M20.5 12H22M20 16l1.5 1"/>', megafon: '<path d="M3 10v4h4l9 5V5L7 10zM8 14.500V20h3v-4M19 9.500a4 4 0 0 1 0 5"/>',
};
const ikona = (d: Druh) => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[d]}</svg>`;

export class Nastroje {
  drzi: VRuce | null = null; nese: Naradi | null = null;      // nese = věc z mise, když ruka nemá jiný nástroj
  readonly fotak: Fotak; readonly micek: Micek; readonly baterka: Baterka; readonly megafon: Megafon; readonly pamet = { ukoly: [] as string[], kocky: [] as string[], micek: { goly: 0, nejGol: 0 } };
  private modely: Record<VRuce, THREE.Group>; private nabiji = -1; private smi = false; private ukazano = '';

  constructor(private s: SvetNastroju) {
    try {      // poškozené uložení se přeskočí
      const u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}'), jen = (a: unknown, b: string[]) => (Array.isArray(a) ? b.filter((q) => a.includes(q)) : []), cislo = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? (v as number) : 0);
      this.pamet = { ukoly: jen(u?.ukoly, data.fotak.seznam.map((q) => q.id)), kocky: jen(u?.kocky, KOCKY.map((q) => q.jmeno)), micek: { goly: cislo(u?.micek?.goly), nejGol: cislo(u?.micek?.nejGol) } };
    } catch { /* začne se od nuly */ }
    const uloz = () => this.uloz(); this.fotak = new Fotak(s, this.pamet.ukoly, uloz); this.micek = new Micek(s, this.pamet.micek, uloz); this.baterka = new Baterka(s, this.pamet.kocky, uloz); this.megafon = new Megafon(s);
    this.modely = { florbalka: modelFlorbalky(), baterka: modelBaterky(), megafon: modelMegafonu() }; s.postava.hul.add(this.modely.florbalka); s.postava.drzak.add(this.modely.baterka, this.modely.megafon); this.ukazModel();
    for (const d of DRUHY) { const b = document.createElement('button'); b.id = `nastroj-${d}`; b.innerHTML = `${ikona(d)}<span>${T[d]}</span>`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.vezmi(d); }); $('nastroje-rada').append(b); }
    const tl = $('akce-tl'); tl.addEventListener('pointerdown', (e) => { e.preventDefault(); tl.setPointerCapture(e.pointerId); this.stiskni(); }); for (const u of ['pointerup', 'pointercancel'] as const) tl.addEventListener(u, () => this.pust());
    addEventListener('keydown', (e) => { if (e.repeat) return; const d = ({ Digit4: 'fotak', Digit5: 'florbalka', Digit6: 'baterka', Digit7: 'megafon' } as Record<string, Druh>)[e.code]; if (d && this.smi) this.vezmi(d); if (e.code === 'KeyR') this.stiskni(); }); addEventListener('keyup', (e) => { if (e.code === 'KeyR') this.pust(); });
  }
  private uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(this.pamet)); } catch { /* soukromý režim */ } }
  static ikona = ikona;

  // Vezme nástroj do ruky; stejný nástroj podruhé schová.
  vezmi(d: Druh) {
    const { ui, h, jizda, naHrbitove } = this.s; $('gesta').hidden = true; $('gesta-tl').setAttribute('aria-expanded', 'false'); if (jizda.aktivni) { ui.hlaska(T.vuz, 3); return; } if (h.plave) { ui.hlaska(T.voda, 3); return; }
    if (d === 'fotak') { this.fotak.zapni(); return; } if (this.drzi === d) { this.schovej(); return; }
    if (d !== 'baterka' && naHrbitove(h.poloha.x, h.poloha.z)) { ui.hlaska(T.hrbitov, 3); return; }
    this.schovej(); this.drzi = d; if (d === 'florbalka') this.micek.dej(); if (d === 'baterka') this.baterka.sviti = true; ui.hlaska(d === 'baterka' && !this.baterka.noc ? T.navod.baterkaDen : T.navod[d], 4); this.ukazModel();
  }
  schovej() { this.drzi = null; this.nabiji = -1; this.micek.schovej(); this.megafon.otevri(false); this.baterka.sviti = false; this.ukazModel(); }
  private ukazModel() { for (const [d, m] of Object.entries(this.modely)) m.visible = d === this.drzi; }

  // --- tlačítko akce ---
  stiskni() {
    if (!this.smi || !this.drzi || this.fotak.zapnuto) return;
    if (this.drzi === 'baterka') this.baterka.sviti = !this.baterka.sviti; else if (this.drzi === 'megafon') this.megafon.otevri(!!$('hesla').hidden); else if (this.micek.drzim) this.nabiji = 0; else this.micek.dej();
  }
  pust() {
    if (this.nabiji < 0) return; const { h, kamera, postava } = this.s, sila = Math.min(1, this.nabiji / 0.9), u = kamera.rezim === 0 ? kamera.uhel : h.natoceni; this.nabiji = -1; if (!this.smi) return; h.natoceni = u; postava.svih = 1; this.micek.strel(sila, u);
  }

  krok(dt: number) { if (this.drzi === 'florbalka') this.micek.krok(dt); }
  // smi = hráč jde pěšky, nic není otevřené a neplave
  obnov(dt: number, smi: boolean, stoji: boolean) {
    const { h, postava, ui, jizda, naHrbitove } = this.s, foto = this.fotak.zapnuto; if (this.drzi && ((this.drzi !== 'baterka' && !stoji && naHrbitove(h.poloha.x, h.poloha.z)) || h.plave)) { ui.hlaska(h.plave ? T.voda : T.hrbitov, 3); this.schovej(); }
    this.smi = smi && !foto; if (!this.smi) { this.nabiji = -1; if (!$('hesla').hidden) this.megafon.otevri(false); } if (jizda.aktivni && this.micek.sit.visible) this.micek.schovej(); else if (this.drzi === 'florbalka' && !jizda.aktivni && !this.micek.sit.visible) this.micek.dej();
    if (this.nabiji >= 0) this.nabiji += dt; postava.zvednuto = this.drzi === 'megafon' ? Math.min(1, this.megafon.zvednuto * 4) : Math.min(1, Math.max(0, this.nabiji) / 0.9); postava.naradi = foto && this.fotak.jeSelfie ? 'selfie' : this.drzi ?? this.nese;
    postava.drzNastroj(stoji ? 0 : dt); this.micek.obnov(stoji ? 0 : dt); this.baterka.obnov(stoji ? 0 : dt, this.drzi === 'baterka' && !jizda.aktivni); this.megafon.obnov(stoji ? 0 : dt); this.fotak.obnov(stoji ? 0 : dt);
    const tl = $('akce-tl'), text = !this.drzi ? '' : this.drzi === 'florbalka' ? (this.micek.drzim ? T.strela : T.novy) : this.drzi === 'baterka' ? (this.baterka.sviti ? T.sviti : T.nesviti) : T.zakric; tl.hidden = !this.smi || !this.drzi; tl.style.setProperty('--sila', `${Math.round(Math.min(1, Math.max(0, this.nabiji) / 0.9) * 100)}%`);
    if (this.ukazano !== `${this.drzi}${text}`) { this.ukazano = `${this.drzi}${text}`; if (this.drzi) { tl.innerHTML = ikona(this.drzi); tl.setAttribute('aria-label', text); } tl.classList.toggle('sviti', this.drzi === 'baterka' && this.baterka.sviti); for (const d of DRUHY) $(`nastroj-${d}`).setAttribute('aria-pressed', String(d === this.drzi)); }
  }

  // --- batoh ---
  doBatohu() {
    const p = (t: string) => { const e = document.createElement('p'); e.textContent = t; return e; }, rada = document.createElement('div'); rada.className = 'naradi';
    rada.append(...DRUHY.map((d) => { const b = document.createElement('button'), v = this.drzi === d; b.id = `batoh-${d}`; b.innerHTML = `${ikona(d)}<span>${T[d]}</span>`; b.setAttribute('aria-label', (v ? T.schovej : T.vezmi).replace('{co}', T[d])); b.setAttribute('aria-pressed', String(v)); b.onclick = () => { this.s.ui.zavriMobil(); this.vezmi(d); }; return b; }));
    const m = this.pamet.micek; return { nadpis: T.nadpis, obsah: [rada], statistiky: [T.statGoly.replace('{kolik}', String(m.goly)), ...(m.nejGol ? [T.statNej.replace('{kolik}', String(m.nejGol))] : []), T.statKocky.replace('{kolik}', String(this.pamet.kocky.length)).replace('{celkem}', String(KOCKY.length)), T.statFotky.replace('{kolik}', String(this.pamet.ukoly.length)).replace('{celkem}', String(data.fotak.seznam.length))].map(p) };
  }
}
