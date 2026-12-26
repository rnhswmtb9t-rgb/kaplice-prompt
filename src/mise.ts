// Mise: postavy, které je zadávají, rozhovory, průběh, odměny a deník. Obsah je v data/mise.json.
import * as THREE from 'three';
import data from '../data/mise.json';
import mobil from '../data/telefon.json';
import { Figurka } from './figurka';
import type { Fyzika } from './fyzika';
import type { Graf } from './graf';
import type { Hrac } from './hrac';
import type { Jizda } from './jizda';
import type { Kamera } from './kamera';
import type { Mapa } from './mapa';
import { Rozvoz } from './mise-rozvoz';
import type { Postava } from './postava';
import type { Prosba } from './prosba';
import type { Prusvih } from './prusvih';
import { Rozhovor } from './rozhovor';
import type { Rozhrani } from './rozhrani';
import { stanekPizza } from './stanek';
import { barva, dil, slep } from './tvary';
import { Sloupy, Trasa, Vykricnik, type Cil } from './znacky';

export interface Svet { mapa: Mapa; fyzika: Fyzika; graf: Graf; h: Hrac; jizda: Jizda; prusvih: Prusvih; ui: Rozhrani; scena: THREE.Scene; postava: Postava; kamera: Kamera; vibruj: (ms: number) => void; zvuky: () => boolean }
export interface Vysledek { hvezd: number; text: string; opakovane?: string; vydelek: number; cas: number }
// Rozehraná mise. Každý druh mise má vlastní soubor.
export interface Beh { krok(dt: number): Vysledek | null; obnov(dt: number): void; naraz(voda?: boolean): void; cil(): (Cil & { jmeno: string; bod: Cil }) | null; cile(): { x: number; y: number; z: number }[]; konec(): void }
type Zadani = (typeof data.mise)[number]; interface Kousek { text: string; volby: { text: string; jdi?: string; udelej?: string }[] }
const BEHY: Record<string, (s: Svet, z: Zadani) => Beh> = { rozvoz: (s, z) => new Rozvoz(s, z.zadani) };

interface VlastniCil extends Cil { jmeno: string; dosah: number; bod: Cil }
const ULOZENI = 'kaplice-mise', T = data.spolecne, textyMobil = mobil.texty, $ = (id: string) => document.getElementById(id)!;
const cepice = () => { const k = (r: number, r2: number, v: number, y: number) => barva(new THREE.CylinderGeometry(r, r2, v, 9).translate(0, y, 0.01), '#fbf8f0'); return dil(slep(k(0.235, 0.225, 0.2, 1.09), barva(new THREE.IcosahedronGeometry(0.3, 1).scale(1, 0.62, 1).translate(0, 1.29, 0.01), '#fbf8f0'))); };

export class Mise {
  readonly rozhovor: Rozhovor; bezi: { zadani: Zadani; beh: Beh } | null = null; postup: Record<string, { hvezd: number; cas: number }> = {}; maCepici = false; nosi = false;
  private lide: { zadani: Zadani; f: Figurka }[]; private vykricnik = new Vykricnik(); private sloupy = new Sloupy(); private trasa: Trasa; private ukaz: Zadani | null = null; private vlastni: VlastniCil | null = null; private pobliz: Zadani | null = null; private cas = 0; private otoc: number | null = null; private cepice = cepice();

  // Propojení s lidmi (lide.ts): komu patří tlačítko Promluvit, když tu není zadavatel mise, a drobná prosba, která právě běží.
  jinak = () => {}; predMisi = () => {}; naLidi: () => { jmeno: string; x: number; z: number }[] = () => []; prosba: Prosba | null = null;

  constructor(private s: Svet) {
    try { const u = JSON.parse(localStorage.getItem(ULOZENI) ?? '{}'); for (const m of data.mise) { const p = u?.postup?.[m.id]; if (p && [p.hvezd, p.cas].every(Number.isFinite)) this.postup[m.id] = { hvezd: Math.min(3, p.hvezd), cas: p.cas }; } this.maCepici = !!u?.cepice; this.nosi = this.maCepici && !!u?.nosi; } catch { /* poškozené uložení */ }
    this.rozhovor = new Rozhovor(s.zvuky, (o) => { s.ui.otevreno = o; document.documentElement.classList.toggle('mluvi-se', o); if (!o) this.otoc = null; });
    this.trasa = new Trasa(s.mapa, s.fyzika, s.graf); this.lide = data.mise.map((zadani) => { const p = zadani.postava, f = new Figurka(s.scena, s.mapa, p, p.obleceni as object); f.postava.trup.add(cepice()); return { zadani, f }; });
    this.cepice.visible = this.nosi; s.postava.trup.add(this.cepice); s.scena.add(this.vykricnik.sit, this.sloupy.sit, this.trasa.sit, stanekPizza(s.mapa, s.fyzika));
    $('mluv').textContent = T.mluv; $('mluv').addEventListener('pointerdown', (e) => { e.preventDefault(); this.promluv(); });
    s.ui.priOtevreni.denik = () => this.denik();
  }
  private uloz() { try { localStorage.setItem(ULOZENI, JSON.stringify({ postup: this.postup, cepice: this.maCepici, nosi: this.nosi })); } catch { /* soukromý režim */ } }

  // --- rozhovor ---
  promluv() {
    const z = this.pobliz; if (this.s.ui.otevreno) return; if (!z) { if (!this.bezi) this.jinak(); return; }
    const p = z.postava, { x, z: pz } = this.s.h.poloha; this.otoc = Math.atan2(-(p.x - x), -(p.z - pz)) + 0.45; this.kousek(z, this.postup[z.id] ? 'znovu' : 'zacatek');
  }
  otocKameru(u: number) { this.otoc = u; }
  get uZadavatele() { return !!this.pobliz; }
  private kousek(z: Zadani, ktery: string) {
    const k = (z.rozhovor as Record<string, Kousek>)[ktery];
    this.rozhovor.rekni(z.postava.jmeno, k.text, k.volby.map((v) => ({ text: v.text, udelej: () => { if (v.jdi) this.kousek(z, v.jdi); else { this.rozhovor.zavri(); if (v.udelej === 'zacni') this.zacni(z); } } })), z.postava.hlas);
  }

  // --- průběh ---
  zacni(z: Zadani) {
    this.konec(); this.predMisi(); this.ukaz = this.vlastni = null; this.bezi = { zadani: z, beh: BEHY[z.typ](this.s, z) }; const { jizda, h, ui } = this.s, kolo = jizda.vozy.find((v) => v.typ === 'kolo')!.v.poloha;
    if (!jizda.aktivni && Math.hypot(kolo.x - h.poloha.x, kolo.z - h.poloha.z) > 40) this.kKolu(z);
    ui.hlaska(jizda.aktivni ? T.najdi : `${T.kolo} ${T.najdi}`, 5);
  }
  private kKolu(z: Zadani) { const v = this.s.jizda.vozy.find((q) => q.typ === 'kolo')!, [x, kz, u] = z.kolo; this.s.jizda.pristav(v, x, kz, u); this.s.fyzika.nactiOkoli(this.s.h.poloha.x, this.s.h.poloha.z, true); }
  konec() { this.bezi?.beh.konec(); this.bezi = null; }
  vzdej() { if (!this.bezi) return; this.konec(); this.s.ui.hlaska(T.vzdano, 3); }
  private znovu(z: Zadani) {
    const { jizda, h, kamera } = this.s; if (jizda.aktivni) jizda.vystup();
    this.kKolu(z); h.presun(z.start.x, z.start.z); h.natoceni = kamera.uhel = z.start.u; kamera.skoc(h.poloha); this.rozhovor.zavri(); this.zacni(z);
  }
  private vyhodnot(z: Zadani, v: Vysledek) {
    this.konec(); const stare = this.postup[z.id], novaCepice = v.hvezd === 3 && !this.maCepici; if (novaCepice) { this.maCepici = this.nosi = this.cepice.visible = true; this.zmenaCepice(); }
    if (v.hvezd) { this.postup[z.id] = { hvezd: Math.max(v.hvezd, stare?.hvezd ?? 0), cas: stare && stare.hvezd >= v.hvezd ? Math.min(stare.cas, v.cas) || v.cas : v.cas }; } this.uloz();
    const text = (v.hvezd === 3 && !novaCepice && v.opakovane) || v.text, penize = v.vydelek ? ` ${z.zadani.odmena.replace('{kolik}', String(v.vydelek)).replace('{celkem}', String(this.s.prusvih.mince))}` : '';
    const zavri = { text: v.hvezd ? T.diky : T.nechat, udelej: () => this.rozhovor.zavri() }, znovu = { text: T.znovu, udelej: () => this.znovu(z) };
    this.rozhovor.rekni(z.postava.jmeno, text + penize, v.hvezd ? [zavri, znovu] : [znovu, zavri], z.postava.hlas, v.hvezd);
  }
  naraz() { this.bezi?.beh.naraz(); }
  krok(dt: number) { const b = this.bezi; if (!b || this.rozhovor.otevreny) return; const v = b.beh.krok(dt); if (v) this.vyhodnot(b.zadani, v); }

  // --- deník v menu ---
  private denik() {
    const zavri = () => this.s.ui.zavriMobil(), tl = (text: string, f: () => void) => { const b = document.createElement('button'); b.textContent = text; b.onclick = f; return b; }, p = (text: string, trida = '') => { const e = document.createElement('p'); e.textContent = text; e.className = trida; return e; };
    $('denik-mince').textContent = T.mince.replace('{kolik}', String(this.s.prusvih.mince));
    $('denik-seznam').replaceChildren(...data.mise.map((m) => {
      const d = document.createElement('div'), h = document.createElement('h3'), v = this.postup[m.id], bezi = this.bezi?.zadani === m, hv = document.createElement('span'); d.className = 'mise'; h.textContent = m.nazev; hv.className = 'hvezdy'; hv.setAttribute('aria-label', `${v?.hvezd ?? 0} ze 3 hvězd`);
      hv.append(...[0, 1, 2].map((i) => { const s = document.createElement('i'); s.className = i < (v?.hvezd ?? 0) ? 'je' : ''; return s; })); h.append(hv); d.append(h, p(m.popis), p(bezi ? T.bezi : v ? `Nejlepší čas ${Math.floor(v.cas / 60)}:${String(Math.floor(v.cas % 60)).padStart(2, '0')}` : T.nehrano, 'mala'));
      d.append(bezi ? tl(T.vzdat, () => { zavri(); this.vzdej(); }) : tl(T.doved, () => { zavri(); if (!this.bezi) { this.predMisi(); this.ukaz = m; this.vlastni = null; this.s.ui.hlaska(T.najdi, 4); } })); if (!bezi && this.bezi) (d.lastChild as HTMLButtonElement).disabled = true; return d;
    }), p(T.dalsi, 'mala'));
  }
  // --- čepice v batohu ---
  textCepice() { return this.nosi ? T.cepiceNe : T.cepiceAno; }
  zmenaCepice = () => {}; tvarCepice() { return this.cepice.geometry.clone(); }
  prevlecCepici() { this.nosi = this.cepice.visible = this.maCepici && !this.nosi; this.uloz(); this.zmenaCepice(); }

  // --- cíl vybraný na mapě ---
  nastavCil(c: { x: number; z: number; jmeno: string; dosah: number } | null) { if (this.bezi) return; if (this.prosba) this.predMisi(); this.ukaz = null; this.vlastni = c && { ...c, bod: { x: c.x, z: c.z } }; }
  cilCesty(): (Cil & { jmeno: string; bod: Cil; primo?: boolean }) | null { return this.bezi?.beh.cil() ?? this.prosba?.cil() ?? this.vlastni ?? (this.ukaz && { x: this.ukaz.postava.x, z: this.ukaz.postava.z, bod: this.ukaz.postava as Cil, jmeno: this.ukaz.postava.jmeno }); }
  naMapu() { return this.bezi ? [] : data.mise.map((m) => ({ x: m.postava.x, z: m.postava.z, jmeno: `${m.nazev}: ${m.postava.jmeno}` })); }

  // Každý snímek. hraje = neběží úvod ani prolet.
  obnov(dt: number, oko: THREE.PerspectiveCamera, hraje: boolean) {
    const { h, jizda, kamera, ui } = this.s, k = h.poloha, stoji = ui.otevreno, vuz = jizda.aktivni?.v ?? null; this.cas += dt; this.rozhovor.obnov(dt);
    if (this.otoc !== null) { const r = this.otoc - kamera.uhel; kamera.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 5); }
    this.pobliz = null; let znacka: THREE.Vector3 | null = null;
    for (const { zadani, f } of this.lide) {
      f.obnov(dt, k, vuz); if (this.bezi) continue; const d = Math.hypot(f.kde.x - k.x, f.kde.z - k.z); znacka = f.kde; f.mava = d < 25 && d > 5 && !this.rozhovor.otevreny;
      if (d < (vuz ? 5 : 3.4) && h.rychlost < 4 && Math.abs(f.kde.y - k.y) < 2.5) this.pobliz = zadani; if (this.ukaz === zadani && d < 6) this.ukaz = null;
    }
    this.vykricnik.obnov(hraje && !this.rozhovor.otevreny ? znacka : null, oko.position, this.cas); $('mluv').hidden = !this.pobliz || !!this.bezi; if (this.pobliz && $('mluv').textContent !== T.mluv) $('mluv').textContent = T.mluv;
    this.bezi?.beh.obnov(stoji ? 0 : dt); this.sloupy.obnov(hraje ? this.bezi?.beh.cile() ?? this.prosba?.sloupy() ?? [] : [], oko.position);
    const m0 = this.vlastni; if (m0 && Math.hypot(m0.x - k.x, m0.z - k.z) < m0.dosah + (vuz ? 5 : 0)) { this.vlastni = null; ui.hlaska(textyMobil.tady.replace('{co}', m0.jmeno), 4); this.s.vibruj(30); }
    const c = this.cilCesty(); this.trasa.obnov(dt, k, hraje && c && !c.primo ? c.bod : null, jizda.aktivni?.typ === 'auto');
    $('ukol').hidden = !this.bezi && !c; document.documentElement.classList.toggle('ukol', !$('ukol').hidden); $('ukol-prubeh').hidden = !this.bezi;
    if (c) { const s = this.trasa.kSipce ?? c, u = Math.atan2(-(s.x - k.x), -(s.z - k.z)) - kamera.uhel, metru = c.primo ? Math.hypot(c.x - k.x, c.z - k.z) : this.trasa.metru, m = metru < 40 && c.primo ? `${Math.round(metru)} m` : `${Math.round(metru / 10) * 10} m`; $('ukol-sipka').style.transform = `rotate(${(-u).toFixed(2)}rad)`; if ($('ukol-kam').textContent !== c.jmeno) $('ukol-kam').textContent = c.jmeno; if ($('ukol-metru').textContent !== m) $('ukol-metru').textContent = m; }
  }
}
