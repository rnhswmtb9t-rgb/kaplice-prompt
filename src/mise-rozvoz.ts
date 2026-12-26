// Mise „rozvoz“: rozvézt krabice zákazníkům, než vystydnou. Náraz jednu rozmáčkne.
import * as THREE from 'three';
import { Figurka } from './figurka';
import type { Beh, Svet, Vysledek } from './mise';
import { barva, dil, kvadr, slep } from './tvary';

interface Zakaznik { kdo: string; kam: string; x: number; z: number; u: number; cela: string; mackla: string; obleceni: object }
export interface ZadaniRozvozu { cas: number; zaCelou: number; zaRozmackanou: number; teplaOd: number; stupne: string[]; krup: string[]; voda: string; zakaznici: Zakaznik[]; konec: string[]; opakovane: string; vystydly: string }
const vyber = <T>(p: T[]) => p[Math.floor(Math.random() * p.length)], $ = (id: string) => document.getElementById(id)!;

const pizza = (z: number) => { const kolo = (r: number, h: number, x: number, y: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, h, 9).rotateX(Math.PI / 2).translate(x, y, z), hex); return [kolo(0.17, 0.03, 0, 0, '#d9953f'), kolo(0.14, 0.05, 0, 0, '#f6cf62'), ...[[0.05, 0.05], [-0.06, 0.02], [0.01, -0.07]].map(([x, y]) => kolo(0.035, 0.07, x, y, '#b8382c'))]; };
const taska = () => dil(slep(kvadr(0.52, 0.5, 0.44, 0, 0, 0, '#c8402f'), kvadr(0.54, 0.07, 0.46, 0, 0.24, 0, '#8f2a20'), ...pizza(0.225)));
const krabice = () => dil(slep(kvadr(0.44, 0.06, 0.44, 0, 0, 0, '#efe3c8'), kvadr(0.3, 0.02, 0.3, 0, 0.035, 0, '#c8402f')));

export class Rozvoz implements Beh {
  private lide: { z: Zakaznik; f: Figurka; hotovo: boolean }[]; private celych: number; private macklych = 0; private stav: ('cela' | 'mackla' | 'hotovo' | 'hotovoMackla')[];
  private zbyva: number; private klid = 1; private dozni = 0; private vydelek = 0; private naZada = taska(); private naStrechu = taska(); private cilTed: Rozvoz['lide'][number] | null = null;

  constructor(private s: Svet, private z: ZadaniRozvozu) {
    this.lide = z.zakaznici.map((q) => { const f = new Figurka(s.scena, s.mapa, q, q.obleceni); f.mava = true; return { z: q, f, hotovo: false }; });
    this.celych = z.zakaznici.length; this.stav = z.zakaznici.map(() => 'cela'); this.zbyva = z.cas;
    this.naZada.position.set(0, 0.42, 0.4); this.naStrechu.position.set(0, 1.74, 0.25); s.postava.trup.add(this.naZada); s.jizda.vozy.find((v) => v.typ === 'auto')!.model.skupina.add(this.naStrechu); this.naStrechu.visible = false;
    $('ukol-krabice').replaceChildren(...this.stav.map(() => document.createElement('i'))); this.krabicky();
  }
  private krabicky() { [...$('ukol-krabice').children].forEach((e, i) => { e.className = this.stav[i]; }); }

  naraz(voda = false) {
    if (this.klid > 0 || !this.celych) return;
    this.klid = voda ? 4 : 1.3; this.celych--; this.macklych++; this.stav[this.stav.lastIndexOf('cela')] = 'mackla'; this.krabicky(); this.s.ui.hlaska(voda ? this.z.voda : vyber(this.z.krup), 2.4); this.s.vibruj(60);
  }
  // Nejbližší zákazník. Dokud není jiný o dost blíž, cíl se nemění.
  cil() {
    const { x, z } = this.s.h.poloha, d = (q: Rozvoz['lide'][number]) => Math.hypot(q.z.x - x, q.z.z - z), cekaji = this.lide.filter((q) => !q.hotovo); if (!cekaji.length) return null;
    const nej = cekaji.reduce((a, b) => (d(b) < d(a) ? b : a)); if (!this.cilTed || this.cilTed.hotovo || d(nej) < d(this.cilTed) * 0.55) this.cilTed = nej;
    return { ...this.kde(this.cilTed), jmeno: this.cilTed.z.kam };
  }
  private kde(q: Rozvoz['lide'][number]) { return { bod: q.z, x: q.z.x, z: q.z.z }; }
  cile() { return this.lide.filter((q) => !q.hotovo && Math.hypot(q.z.x - this.s.h.poloha.x, q.z.z - this.s.h.poloha.z) > 9).map((q) => ({ x: q.z.x, y: this.s.mapa.vyska(q.z.x, q.z.z), z: q.z.z })); }

  krok(dt: number): Vysledek | null {
    const { h, jizda, ui, prusvih } = this.s; this.klid -= dt;
    if (this.dozni > 0) { if ((this.dozni -= dt) > 0) return null; const teplo = this.zbyva / this.z.cas, hvezd = !this.macklych && teplo >= this.z.teplaOd ? 3 : this.macklych <= 2 ? 2 : 1; return { hvezd, text: this.z.konec[hvezd - 1], opakovane: this.z.opakovane, vydelek: this.vydelek, cas: this.z.cas - this.zbyva }; }
    if ((this.zbyva -= dt) <= 0) return { hvezd: 0, text: this.z.vystydly, vydelek: this.vydelek, cas: this.z.cas };
    if (h.veVode) this.naraz(true);
    if (h.rychlost < 3.2) for (const q of this.lide) {
      if (q.hotovo || Math.hypot(q.z.x - h.poloha.x, q.z.z - h.poloha.z) > (jizda.aktivni ? 6 : 4.2) || Math.abs(h.poloha.y - q.f.kde.y) > 3) continue;
      // Nejdřív se předávají celé krabice.
      const cela = this.celych > 0, k = this.stav.indexOf(cela ? 'cela' : 'mackla'), penize = cela ? this.z.zaCelou : this.z.zaRozmackanou; if (cela) this.celych--; this.stav[k] = cela ? 'hotovo' : 'hotovoMackla'; this.krabicky();
      q.hotovo = true; q.f.mava = false; const b = krabice(); b.position.set(0, 0.3, -0.42); q.f.postava.trup.add(b); q.f.postava.drzi = true;
      prusvih.vydelej(penize); this.vydelek += penize; ui.bublina(`${cela ? q.z.cela : q.z.mackla} +${penize} mincí`, q.f.kde, 4.5); this.s.vibruj(25);
      if (this.lide.every((c) => c.hotovo)) this.dozni = 3.4;
      break;
    }
    return null;
  }
  obnov(dt: number) {
    const a = this.s.jizda.aktivni; for (const q of this.lide) q.f.obnov(dt, this.s.h.poloha, a?.v ?? null);
    const nese = this.stav.some((s) => !s.startsWith('hotovo')); this.naStrechu.visible = nese && a?.typ === 'auto'; this.naZada.visible = nese && a?.typ !== 'auto';
    const t = Math.max(0, this.zbyva / this.z.cas); $('ukol-teplo').style.transform = `scaleX(${t.toFixed(3)})`; $('ukol-teplo').style.background = t > 0.6 ? '#d8482c' : t > 0.25 ? '#e39a2d' : '#4f8fc0';
    const s = this.z.stupne[Math.min(3, Math.floor((1 - t) * 4))]; if ($('ukol-stav').textContent !== s) $('ukol-stav').textContent = s;
  }
  konec() { for (const q of this.lide) q.f.odeber(); this.naZada.removeFromParent(); this.naStrechu.removeFromParent(); }
}
