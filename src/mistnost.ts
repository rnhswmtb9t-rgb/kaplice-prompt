// Místnost postavená z popisu v data/mistnosti: nábytek, lidé, nápisy, sezení, nabídka a věci, které se tam dají dělat.
// Samotné činnosti jsou ve složce cinnosti. Úhly jsou ve stupních: 0 = zády ke dveřím, 180 = čelem k hráči u dveří.
import * as THREE from 'three';
import spolecne from '../data/mistnosti-texty.json';
import { CINNOSTI } from './cinnosti';
import type { Fyzika } from './fyzika';
import type { Popis, Vysledek } from './hry/panel';
import { NABYTEK, type Par } from './nabytek';
import type { Polozka } from './napoje';
import { Podnik, type Sedatko, type TextyPodniku } from './podnik';
import { Pokoj, type Nastaveni, type Nekdo } from './pokoj';
import type { Odpoved } from './rozhovor';
import type { SvetUvnitr } from './vnitrky';
import { cink } from './zvuky';

export interface Cinnost { co: string; x: number; z: number; r?: number; w?: number; otoc?: number; text: string; [k: string]: any }      // eslint-disable-line @typescript-eslint/no-explicit-any
interface Osoba { id: string; jmeno: string; hlas?: number; hlasky: string[]; obleceni: object; dal?: number; x: number; z: number; u: number; sedi?: boolean; y?: number }
export interface DataMistnosti {
  jmeno: string; dvere: { x: number; z: number; u: number; plus?: number }; posun?: [number, number]; rozmer: [number, number, number]; barvy: { podlaha: string; spara: string; stena: string; pas: string; pozadi: string }; nastaveni?: Nastaveni; lista?: string; texty?: Partial<TextyPodniku>;
  nabytek: [string, number, number, number?, (Par & { bez?: number })?][]; napisy?: [string, number, number, number, number, number, string, string, number?][]; lide: Osoba[]; nabidka?: Polozka[]; objednat?: { x: number; z: number; w?: number; otoc?: number }; pozdrav: string[]; noc?: string; reci?: [string, string][][]; cinnosti: Cinnost[];
}
// Co umí jedna činnost. text = nápis na tlačítku (null = teď nic), bezi = hráč se kvůli ní zrovna nesmí hýbat.
export interface Umi { text?: () => string | null; udelej: () => void; obnov?: (dt: number) => void; vstup?: () => void; ven?: () => void; bezi?: () => boolean; smiVen?: () => boolean; dalsi?: { x: number; z: number; r?: number; w?: number; otoc?: number; text: () => string | null; udelej: () => void }[] }
export interface NaVyber { id: string; jmeno: string; cena?: number; obrazek: string; tl?: string; udelej: () => void }

const rad = (u = 0) => u * Math.PI / 180, vyber = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)], $ = (id: string) => document.getElementById(id)!;
const SEZENI: Record<string, (q: Par) => number[]> = { zidle: () => [0], stolicka: () => [0], kreslo: () => [0], pohovka: () => [-0.45, 0.45], lavice: ({ w = 2 }) => Array.from({ length: Math.max(1, Math.floor(w / 0.9)) }, (_, i, ) => (i - (Math.max(1, Math.floor(w / 0.9)) - 1) / 2) * 0.8), kostelniLavice: ({ w = 2.6 }) => [-w / 4, w / 4], cekarna: ({ n = 4 }) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 0.56) }, STOLY = ['stul', 'stolek', 'psaci', 'skolniLavice'];

export class Mistnost extends Podnik {
  readonly pokoj: Pokoj; readonly osoby = new Map<string, Nekdo>(); readonly umi: { d: Cinnost; u: Umi }[] = []; private rec = { cas: 9, ktera: 0, veta: 0 }; private oznam: { za: number; text: string }[] = [];
  constructor(readonly s: SvetUvnitr, fyzika: Fyzika, readonly d: DataMistnosti) {
    super(s, { ...spolecne.podnik, ...d.texty } as TextyPodniku, d.nabidka ?? []); if (d.lista) this.lista = d.lista;
    const [w, h, dv] = d.rozmer, p = this.pokoj = new Pokoj({ x: d.dvere.x + (d.posun?.[0] ?? 0), z: d.dvere.z + (d.posun?.[1] ?? 0) }, w, h, dv, d.barvy, d.nastaveni);
    const stoly = d.nabytek.filter(([k]) => STOLY.includes(k)), obsazeno = d.lide.filter((o) => o.sedi);
    for (const [k, x, z, u, q = {}] of d.nabytek) {
      const kus = NABYTEK[k]; if (!kus) throw new Error(`Neznámý nábytek: ${k}`); const uhel = rad(u); p.dej(kus.tvar(q), x, z, uhel, kus.zed?.(q));
      if (q.bez) continue; for (const o of SEZENI[k]?.(q) ?? []) {      // na židli, lavici nebo křesle se dá sedět; když je před ním stůl, odkládá se pití na něj
        const sx = x + Math.cos(uhel) * o, sz = z - Math.sin(uhel) * o; if (obsazeno.some((c) => Math.hypot(c.x - sx, c.z - sz) < 0.4)) continue; const px = sx - Math.sin(uhel) * 0.8, pz = sz - Math.cos(uhel) * 0.8, st = stoly.find(([, a, b]) => Math.hypot(a - px, b - pz) < 0.75), dx = st ? st[1] - sx : 0, dz = st ? st[2] - sz : 0, L = Math.hypot(dx, dz) || 1;
        this.sedatko({ x: sx, z: sz, u: uhel, ...(st && { stul: { x: sx + dx / L * 0.62, z: sz + dz / L * 0.62, y: 0.77 } }) } as Sedatko);
      }
    }
    for (const [t, x, y, z, a, b, pozadi, pismo, u] of d.napisy ?? []) p.napis(t, x, y, z, a, b, pozadi, pismo, rad(u));
    for (const o of d.lide) { const n = p.clovek(o, o.x, o.z, rad(o.u)); n.f.sedi = !!o.sedi; this.osoby.set(o.id, n); }
    if (d.objednat) { const o = d.objednat; p.misto(o.x, o.z, 1, this.T.objednat, () => this.nabidka(), o.w, rad(o.otoc)); }
    for (const c of d.cinnosti) {
      const f = CINNOSTI[c.co]; if (!f) throw new Error(`Neznámá činnost: ${c.co}`); const u = f(this, c); this.umi.push({ d: c, u });
      p.misto(c.x, c.z, c.r ?? 1, u.text ?? (() => c.text), () => u.udelej(), c.w, rad(c.otoc)); for (const q of u.dalsi ?? []) p.misto(q.x, q.z, q.r ?? 1, q.text, q.udelej, q.w, rad(q.otoc));
    }
    p.hotovo(fyzika, true);
  }

  // --- pomůcky pro činnosti ---
  osoba(id?: string) { return this.osoby.get(id ?? '') ?? [...this.osoby.values()][0]; }
  rekni(kdo: string | undefined, text: string | string[], cas = 4) { const n = this.osoba(kdo), t = typeof text === 'string' ? text : vyber(text); if (n && t) { this.s.bublina(n, t, cas); this.rec.cas = Math.max(this.rec.cas, cas + 3); } }
  hlaska(t: string, cas = 4) { this.s.ui.hlaska(t, cas); }
  // Zpráva, která počká, až se dořekne předchozí
  potom(za: number, text: string) { this.oznam.push({ za, text }); }
  zvuk(f: () => void) { if (this.s.zvuky()) f(); }
  otazka(kdo: string | undefined, text: string, volby: Odpoved[], jmeno?: string) { const n = this.osoba(kdo); this.s.rozhovor.rekni(jmeno ?? n?.jmeno ?? this.d.jmeno, text, volby, jmeno ? 300 : n?.hlas ?? 200); }
  zavriRozhovor() { this.s.rozhovor.zavri(); }
  zaplat(kolik: number) { const { prusvih, ui } = this.s; if (prusvih.mince < kolik) { ui.hlaska(spolecne.chudy.replace('{kolik}', String(kolik)), 4); return false; } prusvih.vydelej(-kolik); this.zvuk(cink); return true; }
  hra(popis: Popis, hotovo?: (v: Vysledek | null) => void) { this.s.hry.otevri(popis, hotovo); }
  // Karta s obrázky na výběr (barvy kola, pozadí fotek, semínka…). Cenu strhne sama, `udelej` už platit nesmí.
  vyberZ(nadpis: string, veci: NaVyber[], hex = this.lista, stav = '') {
    this.otevreno = true; $('regal').hidden = false; $('regal-mince').textContent = String(this.s.prusvih.mince); $('regal-jmeno').textContent = nadpis; $('regal').style.setProperty('--regal', hex); $('regal-stav').textContent = stav;
    $('regal-zbozi').replaceChildren(...veci.map((n) => { const e = document.createElement('div'), o = document.createElement('img'), j = document.createElement('b'), c = document.createElement('small'), b = document.createElement('button'); e.className = 'zbozi'; e.dataset.id = n.id; o.src = n.obrazek; o.alt = ''; j.textContent = n.jmeno; c.textContent = n.cena ? this.T.cena.replace('{kolik}', String(n.cena)) : spolecne.zdarma; b.textContent = n.tl ?? spolecne.vybrat; b.setAttribute('aria-label', `${b.textContent}: ${n.jmeno}`); b.onclick = () => { if (n.cena && !this.zaplat(n.cena)) return; this.zavri(); n.udelej(); }; e.append(o, j, c, b); return e; }));
  }
  koupit(polozky: Polozka[], nadpis: string, hex?: string) { this.nabidka(polozky, nadpis, hex); }
  // Přidá do místnosti kus, který se hýbe nebo mění
  pridej(o: THREE.Object3D, x: number, y: number, z: number, u = 0) { o.position.set(x, y, z); o.rotation.y = u; this.pokoj.skupina.add(o); return o; }

  // --- chod místnosti ---
  get zaneprazdnen() { return this.otevreno || this.umi.some(({ u }) => u.bezi?.()); }
  vstup() {
    const h = this.s.hodina(), { d } = this; this.rec = { cas: 9, ktera: Math.floor(Math.random() * (d.reci?.length ?? 1)), veta: 0 }; if (d.lide[0] && d.pozdrav.length) this.s.bublina(this.osoba(), d.noc && (h < 6.5 || h >= 20.5) ? d.noc : vyber(d.pozdrav), 4.5); for (const { u } of this.umi) u.vstup?.();
  }
  smiVen() { return this.umi.every(({ u }) => u.smiVen?.() ?? true); }
  ven() { for (const { u } of this.umi) u.ven?.(); this.oznam = []; super.ven(); }
  obnov(dt: number) {
    for (const { u } of this.umi) u.obnov?.(dt); super.obnov(dt); for (const o of this.oznam) if ((o.za -= dt) < 0) this.hlaska(o.text, 5); this.oznam = this.oznam.filter((o) => o.za >= 0);
    const { reci } = this.d; if (!reci?.length || this.zaneprazdnen || this.s.ui.otevreno || (this.rec.cas -= dt) > 0) return; const r = reci[this.rec.ktera % reci.length], v = r[this.rec.veta];
    if (!v) { this.rec = { cas: 12, ktera: this.rec.ktera + 1, veta: 0 }; return; } this.s.bublina(this.osoba(v[0]), v[1], 3.6); this.rec.veta++; this.rec.cas = 3.9;
  }
}
