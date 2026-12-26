// Mise „koza“: najít Amálku na náměstí, uklidnit ji zelím a dovést ji do zahrádky u hospody. Cestou ji láká všechno k snědku.
import * as THREE from 'three';
import type { Beh, Svet, Vysledek } from './mise';
import { hlavka, Koza } from './koza';
import { dil } from './tvary';
import { cink, krup, mekot } from './zvuky';

export interface ZadaniKozy { start: number[]; uteky: number[][]; veci: number; odmena3: number; utika: string[]; chycena: string; laka: string[]; sezrala: string[]; sedla: string[]; vstala: string[]; auto: string; daleko: string; doma: string; konec: string[]; opakovane: string; mince: number[]; popisy: Record<string, string> }
const vyber = <T>(p: T[]) => p[Math.floor(Math.random() * p.length)], $ = (id: string) => document.getElementById(id)!;
interface Bod { x: number; y: number; z: number }

export class KozaNaNamesti implements Beh {
  readonly koza = new Koza(); stav: 'ceka' | 'utika' | 'jde' | 'zere' | 'sedi' | 'nasycena' | 'doma' = 'ceka'; readonly kde = new THREE.Vector3(); sezrano = 0; private uhel = 0; private v = 0; private uteklo = 0; stopa: Bod[] = []; private cas = 0; private trva = 0; private uslo = 0; private dalsi = 40; private druh = 0; private zeli = dil(hlavka(0.17, 0, 0, 0)); private dozni = 0; private posledni = new THREE.Vector3(); private reklo = 0;
  constructor(private s: Svet, private z: ZadaniKozy) {
    const [x, kz] = z.start; this.kde.set(x, s.mapa.vyska(x, kz), kz); s.scena.add(this.koza.skupina); s.vic.zahradka.bydli = false; this.zeli.position.set(0, -0.08, -0.12); s.postava.drzak.add(this.zeli); s.vic.nastroje.nese = 'baterka'; if (s.vic.nastroje.drzi) s.vic.nastroje.schovej();
    $('ukol-krabice').replaceChildren(...Array.from({ length: z.veci }, () => { const i = document.createElement('i'); i.className = 'cela'; return i; })); this.koza.zere = true;
  }
  private branka() { return this.s.vic.zahradka.svet(0, 3); }
  cil() {
    const p = this.z.popisy; if (this.stav === 'jde' || this.stav === 'doma') { const b = this.branka(); return { ...b, bod: b, jmeno: p.domu }; }
    const k = { x: this.kde.x, z: this.kde.z }, d = Math.hypot(k.x - this.s.h.poloha.x, k.z - this.s.h.poloha.z); return { ...k, bod: k, primo: d < 45, jmeno: p[this.stav] };
  }
  cile() { if (this.stav === 'jde') { const b = this.branka(), p = this.s.h.poloha; return Math.hypot(b.x - p.x, b.z - p.z) > 12 ? [{ ...b, y: this.s.mapa.vyska(b.x, b.z) }] : []; } return this.stav === 'doma' || Math.hypot(this.kde.x - this.s.h.poloha.x, this.kde.z - this.s.h.poloha.z) < 12 ? [] : [this.kde]; }
  naraz() { /* koze je to jedno */ }
  private rekni(t: string, cas = 3) { this.s.ui.bublina(t, { x: this.kde.x, y: this.kde.y - 0.55, z: this.kde.z }, cas); if (this.s.zvuky()) mekot(); }

  // Ujde kousek po stopě. Vrací true, když je na konci.
  private jdi(dt: number, v: number) {
    let zbyva = v * dt; this.v = v; while (this.stopa.length && zbyva > 0) { const b = this.stopa[0], dx = b.x - this.kde.x, dz = b.z - this.kde.z, d = Math.hypot(dx, dz); if (d > 0.05) { const r = Math.atan2(-dx, -dz) - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 9); } if (d <= zbyva) { this.kde.set(b.x, b.y, b.z); this.stopa.shift(); zbyva -= d; } else { const k = zbyva / d; this.kde.x += dx * k; this.kde.z += dz * k; this.kde.y += (b.y - this.kde.y) * k; zbyva = 0; } }
    return !this.stopa.length;
  }
  private delka() { let d = 0, a: { x: number; z: number } = this.kde; for (const b of this.stopa) { d += Math.hypot(b.x - a.x, b.z - a.z); a = b; } return d; }

  krok(dt: number): Vysledek | null {
    const { h, jizda, ui, prusvih, vibruj, zvuky, vic, mapa } = this.s, k = h.poloha, d = Math.hypot(k.x - this.kde.x, k.z - this.kde.z), z = this.z; this.cas += dt; this.v = 0; this.reklo -= dt;
    if (this.dozni > 0) { if ((this.dozni -= dt) > 0) return null; const hvezd = this.sezrano <= z.odmena3 ? 3 : this.sezrano < z.veci ? 2 : 1, vydelek = z.mince[hvezd - 1]; prusvih.vydelej(vydelek); return { hvezd, text: z.konec[hvezd - 1], opakovane: z.opakovane, vydelek, cas: this.cas }; }
    if (this.stav === 'ceka') {
      if (d < 2.4 && Math.abs(k.y - this.kde.y) < 2) { this.chyt(); return null; }
      // Kdo se plíží, toho si nevšimne. Kdo běží, toho uvidí na osm metrů. Po třetím útěku už nemůže.
      if (d < (jizda.aktivni ? 14 : 8) && h.rychlost > 3.6 && this.uteklo < z.uteky.length) { const [x, kz] = z.uteky[this.uteklo++], c = vic.chodniky.cesta(this.kde, { x, z: kz }); if (c.length) { this.stopa = c.map((b) => ({ ...b, y: mapa.vyska(b.x, b.z) })); this.stav = 'utika'; this.koza.zere = false; this.koza.lekni(); this.rekni(z.utika[(this.uteklo - 1) % z.utika.length]); } }
      return null;
    }
    if (this.stav === 'utika') { if (d < 1.5) { this.chyt(); return null; } if (this.jdi(dt, 7.9)) { this.stav = 'ceka'; this.koza.zere = true; } return null; }
    if (this.stav === 'doma') { if (this.jdi(dt, 2)) { this.koza.zere = true; this.dozni = 2.6; ui.hlaska(z.doma, 3); if (zvuky()) cink(); vibruj(60); } return null; }
    const skok = Math.hypot(k.x - this.posledni.x, k.z - this.posledni.z); if (this.stav === 'jde') {
      if (skok > 6) { this.stopa = []; this.zmen('nasycena'); } else if (skok > 0.6) { this.stopa.push({ x: k.x, y: k.y, z: k.z }); this.uslo += skok; this.posledni.copy(k); }
      const b = this.branka(), kBrance = Math.hypot(b.x - this.kde.x, b.z - this.kde.z), delka = this.delka();
      if (kBrance < 7 && d < 9) { const u = vic.zahradka.svet(0, 0.6), v = (q: { x: number; z: number }) => ({ ...q, y: mapa.vyska(q.x, q.z) }); this.stopa = [v(b), v(u)]; this.stav = 'doma'; return null; }
      if (jizda.aktivni?.typ === 'auto') { if (this.reklo < 0) { this.reklo = 9; this.rekni(z.auto, 4); } this.stopa = []; this.zmen('nasycena'); return null; }
      if (delka > 26) { this.zmen('zere'); ui.hlaska(z.daleko, 3); return null; }
      if (this.uslo > this.dalsi && kBrance > 40) { this.uslo = 0; this.dalsi = 42 + Math.random() * 26; this.zmen(++this.druh % 3 ? 'zere' : 'sedi'); this.rekni(vyber(this.koza.zere ? z.laka : z.sedla), 4); return null; }
      if (delka > 2.1) this.jdi(dt, Math.min(8.4, (delka - 1.8) * 2.2)); return null;
    }
    // Zastavila se: žere, sedí, nebo už má snědeno a čeká. Stačí se k ní vrátit.
    this.trva += dt; if (this.stav === 'zere' && this.trva > 6) { this.sezrano++; const i = [...$('ukol-krabice').children].find((e) => e.className === 'cela'); if (i) i.className = 'mackla'; if (zvuky()) krup(); vibruj(50); ui.hlaska(vyber(z.sezrala), 3.5); this.zmen('nasycena'); return null; }
    if (d < 2.9 && !(jizda.aktivni?.typ === 'auto') && Math.abs(k.y - this.kde.y) < 2.5 && this.trva > (this.koza.sedi ? 1.2 : 0.4)) { if (this.stav === 'sedi') this.rekni(vyber(z.vstala)); this.zmen('jde'); }
    return null;
  }
  private zmen(s: KozaNaNamesti['stav']) { this.stav = s; this.trva = 0; this.stopa = []; this.koza.zere = s === 'zere'; this.koza.sedi = s === 'sedi'; if (s === 'jde') { this.posledni.copy(this.s.h.poloha); this.stopa.push({ x: this.posledni.x, y: this.posledni.y, z: this.posledni.z }); if (this.s.zvuky()) krup(); } }
  private chyt() { this.zmen('jde'); this.uslo = 0; this.rekni(this.z.chycena, 4); this.s.vibruj(40); }

  obnov(dt: number) {
    const { ui, vic, jizda } = this.s; this.koza.obnov(dt, this.kde, this.uhel, ui.otevreno ? 0 : this.v); this.zeli.visible = !vic.nastroje.drzi && !jizda.aktivni;
    const t = this.stav === 'zere' ? Math.max(0, 1 - this.trva / 6) : 1; $('ukol-teplo').style.transform = `scaleX(${t.toFixed(3)})`; $('ukol-teplo').style.background = this.stav === 'zere' ? '#d8482c' : '#5d9a55'; const p = this.z.popisy[`${this.stav}Stav`]; if ($('ukol-stav').textContent !== p) $('ukol-stav').textContent = p;
  }
  konec() { this.koza.odeber(); this.zeli.removeFromParent(); this.zeli.geometry.dispose(); this.s.vic.nastroje.nese = null; }
}
