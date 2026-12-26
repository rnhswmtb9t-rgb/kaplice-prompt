// Foťák: hledáček přes celý obraz, selfie, přiblížení a foto úkoly. Co je na fotce, se pozná podle toho, co má kamera v záběru.
import * as THREE from 'three';
import data from '../data/nastroje.json';
import { Album } from './album';
import type { SvetNastroju } from './nastroje';
import { jmenoMista } from './pojmenovana';
import { naHrbitove } from './hrbitov';
import texty from '../data/texty.json';
import { cink, cvak } from './zvuky';

const $ = (id: string) => document.getElementById(id)!, T = data.fotak, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)];
type Ukol = { id: string; text: string; typ: string; x?: number; z?: number; y?: number; vyska?: number; r?: number; dal?: number; kdo?: string[] };
const UKOLY = T.seznam as Ukol[], STRANA = 960;      // delší strana uložené fotky v bodech

export class Fotak {
  readonly album: Album; private chce = false; private b = new THREE.Vector3(); private s1 = new THREE.Vector3(); private pozuj = 0; private nahled = 0; private uklada = false;
  constructor(private s: SvetNastroju, private hotove: string[], private uloz: () => void) {
    this.album = new Album({ ui: s.ui, hotove: () => this.hotove, vyfot: () => this.zapni() });
    for (const [id, text, co] of [['foto-spoust', T.vyfot, () => this.vyfot()], ['foto-selfie', T.otoc, () => this.selfie()], ['foto-zoom', T.zvetsi, () => this.zoom()]] as const) { $(id).setAttribute('aria-label', text); $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); co(); }); }
    $('foto-zavri').setAttribute('aria-label', T.zavri); $('foto-zavri').onclick = () => this.vypni();      // až po zvednutí prstu, jinak by klepnutí propadlo na tlačítko mobilu pod ním
    addEventListener('keydown', (e) => { if (this.zapnuto && !e.repeat && !s.ui.otevreno) { if (e.code === 'KeyR' || e.code === 'Enter') this.vyfot(); if (e.code === 'KeyX') this.selfie(); } });
    s.ui.zpet = () => { if (!this.zapnuto || s.ui.otevreno) return false; this.vypni(); return true; };
  }
  get zapnuto() { return !!this.s.kamera.foto; }
  get jeSelfie() { return !!this.s.kamera.foto?.selfie; }
  zapni() { const { jizda, ui, h } = this.s; if (jizda.aktivni) { ui.hlaska(data.texty.vuz, 3); return; } if (h.plave) { ui.hlaska(data.texty.voda, 3); return; } this.s.kamera.zapniFoto({ selfie: false, zvetseni: 1 }); this.zobraz(true); }
  vypni() { if (!this.zapnuto) return; this.s.kamera.zapniFoto(null); this.zobraz(false); }
  private zobraz(ano: boolean) { document.documentElement.classList.toggle('foti', ano); $('hledacek').hidden = !ano; $('foto-nahled').classList.remove('je'); this.popisZoom(); }
  private selfie() { const f = this.s.kamera.foto; if (!f) return; this.s.kamera.zapniFoto({ selfie: !f.selfie, zvetseni: 1 }); this.s.kamera.uhel += Math.PI; this.popisZoom(); }
  private zoom() { const f = this.s.kamera.foto; if (!f || f.selfie) return; f.zvetseni = f.zvetseni < 1.9 ? 2 : f.zvetseni < 3.9 ? 4 : 1; this.popisZoom(); }
  private popisZoom() { const f = this.s.kamera.foto, t = `${(f?.zvetseni ?? 1).toFixed(1).replace('.0', '').replace('.', ',')}×`; if ($('foto-zoom').textContent !== t) $('foto-zoom').textContent = t; $('foto-zoom').hidden = !!f?.selfie; }
  vyfot() { if (this.album.plne) { this.s.ui.hlaska(T.plno, 3); return; } if (!this.uklada) this.chce = true; }

  // --- co je v záběru ---
  // Je bod v obraze, dost velký (r = velikost věci v metrech) a nestojí před ním dům?
  vidi(x: number, y: number, z: number, r: number, dal: number) {
    const { kamera, fyzika } = this.s, oko = kamera.oko, p = this.b.set(x, y, z), d = p.distanceTo(oko.position); if (d > dal * kamera.foto!.zvetseni ** 0.7) return false;
    if (r / (d * Math.tan(oko.fov * Math.PI / 360)) < 0.045) return false;
    this.s1.subVectors(p, oko.position).normalize(); if (d > r + 0.8 && fyzika.volno(oko.position, this.s1, d) < d - r - 0.7) return false;
    p.project(oko); return p.z < 1 && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9;
  }
  private clovek(k: { x: number; y: number; z: number }, dal: number) { return this.vidi(k.x, k.y + 1.55, k.z, 0.5, dal); }
  ukol(id: string) { return UKOLY.find((u) => u.id === id)!; }
  splnuje(u: Ukol) {
    const { mapa, lide, chodci, h, obloha, prusvih, kamera } = this.s, dal = u.dal ?? 20, selfie = this.jeSelfie;
    if (u.typ === 'bod') return !selfie && this.vidi(u.x!, u.vyska ?? mapa.vyska(u.x!, u.z!) + u.y!, u.z!, u.r!, dal);
    if (u.typ === 'clovek') return u.kdo!.every((id) => { const o = lide.osoby.find((q) => q.d.id === id); return !!o && this.clovek(o.f.kde, dal); });
    if (u.typ === 'selfie') return selfie && (lide.osoby.some((o) => this.clovek(o.f.kde, 9)) || chodci.lide.some((c) => c.zije && this.clovek(c, 9)));
    if (u.typ === 'selfieMisto') return selfie && Math.hypot(h.poloha.x - u.x!, h.poloha.z - u.z!) < u.r!;
    if (u.typ === 'tanec') return lide.osoby.some((o) => o.f.gesto?.typ === 'tanec' && this.clovek(o.f.kde, dal)) || chodci.lide.some((c) => c.zije && c.gesto?.typ === 'tanec' && c.gesto.t > 0 && this.clovek(c, dal));
    if (u.typ === 'straznik') return prusvih.stav === 'honi' && this.clovek(prusvih.jezdec.kde, dal);
    if (obloha.hodina < 18 || obloha.hodina > 20) return false;      // západ slunce: slunce musí být v obraze a ne za domem
    const k = kamera.oko.position, s = this.s1.subVectors(obloha.slunce.position, obloha.slunce.target.position).normalize(), volno = this.s.fyzika.volno(k, s, 300) > 299; this.b.copy(k).addScaledVector(s, 500).project(kamera.oko); return volno && this.b.z < 1 && Math.abs(this.b.x) < 0.9 && Math.abs(this.b.y) < 0.9;
  }

  // Volá se hned po vykreslení, dokud je obraz ještě na plátně.
  poRenderu(platno: HTMLCanvasElement) {
    if (!this.chce || !this.zapnuto) return; this.chce = false; this.uklada = true; const { mapa, h, obloha, ui, prusvih, vibruj } = this.s, k = Math.min(1, STRANA / Math.max(platno.width, platno.height)), c = document.createElement('canvas');
    c.width = Math.round(platno.width * k); c.height = Math.round(platno.height * k); c.getContext('2d')!.drawImage(platno, 0, 0, c.width, c.height);
    if (this.s.zvuky()) cvak(); vibruj(30); $('foto-blesk').getAnimations().forEach((a) => a.cancel()); $('foto-blesk').animate([{ opacity: 0.9 }, { opacity: 0 }], 260);
    const nove = UKOLY.filter((u) => !this.hotove.includes(u.id) && this.splnuje(u)), hod = obloha.hodina, { x, z } = h.poloha;
    if (nove.length) {
      this.hotove.push(...nove.map((u) => u.id)); const vse = this.hotove.length === UKOLY.length, kolik = nove.length * T.odmena; prusvih.vydelej(kolik + (vse ? T.bonus : 0)); this.uloz(); if (this.s.zvuky()) cink();
      ui.hlaska(vse ? T.vsechny.replace('{kolik}', String(kolik + T.bonus)) : T.splneno.replace('{co}', nove.map((u) => u.text).join(', ')).replace('{kolik}', String(kolik)), 4);
    }
    const kde = naHrbitove(x, z) ? texty.hrbitov : jmenoMista(x, z) ?? mapa.ulicePobliz(x, z, true).jmeno, cas = `${Math.floor(hod)}:${String(Math.floor((hod % 1) * 60)).padStart(2, '0')}`;
    ($('foto-nahled') as HTMLImageElement).src = c.toDataURL('image/jpeg', 0.6); $('foto-nahled').classList.add('je'); this.nahled = 1.8;
    c.toBlob((obraz) => {
      this.uklada = false; if (!obraz) { ui.hlaska(T.nejde, 3); return; }
      void this.album.pridej({ id: Date.now(), obraz, kde, cas }).then((ok) => { if (!ok) ui.hlaska(T.docasne, 5); else if (!nove.length) ui.hlaska(T.ulozeno, 1.6); });
    }, 'image/jpeg', 0.85);
  }

  obnov(dt: number) {
    if (this.nahled > 0 && (this.nahled -= dt) <= 0) $('foto-nahled').classList.remove('je'); if (!this.zapnuto) return;
    const { h, chodci, lide, kamera, jizda, ui } = this.s; this.popisZoom(); if (jizda.aktivni || h.plave) { this.vypni(); return; }
    if (this.jeSelfie) h.natoceni = kamera.uhel + Math.PI;      // u selfie se postava dívá do foťáku
    // Kdo je blízko v záběru, zastaví se a zapózuje.
    if ((this.pozuj -= dt) < 0) {
      this.pozuj = 0.6; let n = 0; for (const c of chodci.kolem(h.poloha.x, h.poloha.z, 6)) { if (n > 2 || c.jde || !this.clovek(c, 9)) continue; n++; c.stoji = Math.max(c.stoji, 1); if (!c.gesto && Math.random() < 0.25) { chodci.zahraj(c, { typ: 'mavani', t: 0 }); if (Math.random() < 0.5) ui.bublina(vyber(T.usmev), c); } }
      for (const o of lide.osoby) if (!o.f.gesto && Math.hypot(o.f.kde.x - h.poloha.x, o.f.kde.z - h.poloha.z) < 7 && Math.random() < 0.2 && this.clovek(o.f.kde, 9)) { o.f.zahraj({ typ: 'mavani', t: 0 }); if (Math.random() < 0.5) ui.bublina(vyber(T.usmev), o.f.kde); }
    }
  }
}
