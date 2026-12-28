// Rozhovor: jméno, text, který se postupně vypisuje, odpovědi a legrační žvatlání místo hlasu.
import { slabika } from './zvuky';

const $ = (id: string) => document.getElementById(id)!;
export interface Odpoved { text: string; udelej: () => void }

export class Rozhovor {
  otevreny = false; priOtevreni = () => {}; priPsani = () => {}; private text = ''; private kolik = 0; private hlas = 200; private volby: Odpoved[] = [];
  constructor(private zvuky: () => boolean, private zmena: (otevreny: boolean) => void) {
    // Klepnutí na text ho dopíše najednou.
    $('rozhovor').addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button')) this.dopis(); });
    addEventListener('keydown', (e) => { if (!this.otevreny || !['Enter', 'Space', 'KeyE'].includes(e.code) || e.repeat) return; if (document.activeElement?.closest('#rozhovor-volby') && e.code !== 'KeyE') return; e.preventDefault(); if (this.kolik < this.text.length) this.dopis(); else this.volby[0]?.udelej(); });
  }
  rekni(jmeno: string, text: string, volby: Odpoved[], hlas = 200, hvezd = -1) {
    this.text = text; this.kolik = 0; this.hlas = hlas; this.volby = volby; $('rozhovor-jmeno').textContent = jmeno; $('rozhovor-text').textContent = ''; $('rozhovor-mista').textContent = text;
    $('rozhovor-hvezdy').hidden = hvezd < 0; $('rozhovor-hvezdy').setAttribute('aria-label', `${hvezd} ze 3 hvězd`); $('rozhovor-hvezdy').replaceChildren(...[0, 1, 2].map((i) => { const s = document.createElement('i'); s.className = i < hvezd ? 'je' : ''; return s; }));
    $('rozhovor-volby').replaceChildren(...volby.map((v, i) => { const b = document.createElement('button'); b.textContent = v.text; if (!i) b.className = 'hlavni'; b.onclick = () => v.udelej(); return b; }));
    if (!this.otevreny) { this.otevreny = true; $('rozhovor').hidden = false; this.zmena(true); this.priOtevreni(); }
  }
  zavri() { if (!this.otevreny) return; this.otevreny = false; $('rozhovor').hidden = true; this.zmena(false); }
  private dopis() { this.kolik = this.text.length; $('rozhovor-text').textContent = this.text; }
  obnov(dt: number) {
    if (!this.otevreny || this.kolik >= this.text.length) return;
    this.priPsani(); const pred = Math.floor(this.kolik); this.kolik = Math.min(this.text.length, this.kolik + dt * 48); const po = Math.floor(this.kolik); if (po === pred) return;
    $('rozhovor-text').textContent = this.text.slice(0, po);
    if (this.zvuky() && Math.floor(po / 4) !== Math.floor(pred / 4) && /[\p{L}]/u.test(this.text[po - 1] ?? '')) slabika(this.hlas);
  }
}
