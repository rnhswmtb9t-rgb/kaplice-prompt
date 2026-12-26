// Gesta hráče: tlačítko s nabídkou, zamávání, placák a tanec a to, jak na ně lidé kolem reagují.
import data from '../data/kolemjdouci.json';
import type { Chodec, Chodci } from './chodci';
import type { Figurka } from './figurka';
import type { Gesto } from './gesta-pohyb';
import type { Hrac } from './hrac';
import type { Postava } from './postava';
import { plesk } from './zvuky';
import type { Rozhrani } from './rozhrani';

const $ = (id: string) => document.getElementById(id)!, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)], G = data.gesta;
export interface Clovek { id: string; f: Figurka; hlasky: Record<Gesto, string> }
interface Svet { h: Hrac; postava: Postava; chodci: Chodci; ui: Rozhrani; vibruj: (ms: number) => void; zvuky: () => boolean; lide: () => Clovek[]; naHrbitove: (x: number, z: number) => boolean; stalo: (g: Gesto, koho: Chodec | string | null) => void }

export class Gesta {
  private za: { cas: number; udelej: () => void }[] = []; private jde = false;
  constructor(private s: Svet) {
    const nabidka = $('gesta'), tl = $('gesta-tl'); tl.setAttribute('aria-label', data.gestaNazvy.otevri);
    tl.addEventListener('pointerdown', (e) => { e.preventDefault(); this.otevri(!!nabidka.hidden); });
    for (const g of ['mavani', 'placak', 'tanec'] as const) { const b = document.createElement('button'); b.id = `gesto-${g}`; b.textContent = data.gestaNazvy[g]; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.otevri(false); this.udelej(g); }); $('gesta-rada').append(b); }
    addEventListener('keydown', (e) => { const g = ({ Digit1: 'mavani', Digit2: 'placak', Digit3: 'tanec' } as Record<string, Gesto>)[e.code]; if (g && !e.repeat) this.udelej(g); });
  }
  otevri(ano: boolean) { $('gesta').hidden = !ano; $('gesta-tl').setAttribute('aria-expanded', String(ano)); }

  // hned = gesto vybrané v rozhovoru, který se právě zavřel
  udelej(g: Gesto, hned = false) {
    const { h, postava, chodci, ui, vibruj } = this.s, p = h.poloha; if (!(this.jde || hned) || ui.otevreno || postava.gesto) return;
    if (g === 'tanec' && this.s.naHrbitove(p.x, p.z)) { ui.hlaska(G.hrbitov, 3); return; }
    postava.gesto = { typ: g, t: 0 }; const od = (q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z), dosah = g === 'placak' ? 2.8 : g === 'tanec' ? 9 : 15;
    const lide = this.s.lide().filter((q) => od(q.f.kde) < dosah && Math.abs(q.f.kde.y - p.y) < 3).sort((a, b) => od(a.f.kde) - od(b.f.kde)), kolem = chodci.kolem(p.x, p.z, dosah).filter((q) => Math.abs(q.y - p.y) < 3);
    const prvni = lide[0] && (!kolem[0] || od(lide[0].f.kde) <= od(kolem[0]) + 1) ? lide[0] : null, prvniChodec = prvni ? null : kolem[0] ?? null, kde = prvni?.f.kde ?? prvniChodec;
    const rekni = (cas: number) => this.za.push({ cas, udelej: () => { if (kde) ui.bublina(prvni ? prvni.hlasky[g] : vyber(G[g]), kde); } });
    if (g === 'placak') {
      if (!kde) { this.za.push({ cas: 0.5, udelej: () => ui.hlaska(vyber(G.nikdoPlacak), 2.5) }); this.s.stalo(g, null); return; }
      h.natoceni = Math.atan2(-(kde.x - p.x), -(kde.z - p.z)); const r = { typ: g, t: -0.05 }; if (prvni) prvni.f.zahraj(r, p); else chodci.zahraj(prvniChodec!, r, p);
      this.za.push({ cas: 0.24, udelej: () => { if (this.s.zvuky()) plesk(); vibruj(45); } }); rekni(0.45);
    } else {
      lide.forEach((q, i) => q.f.zahraj({ typ: g, t: -0.35 - i * 0.2 })); let n = lide.length;
      kolem.forEach((c, i) => { if (g === 'mavani' && i > 4) return; chodci.zahraj(c, { typ: g, t: -0.4 - (i % 5) * 0.22 }); n++; }); if (kde) rekni(0.7); else if (g === 'tanec') this.za.push({ cas: 1.4, udelej: () => ui.hlaska(vyber(G.nikdoTanec), 3) });
      if (g === 'tanec' && n >= 4) this.za.push({ cas: 3, udelej: () => { if (kde) ui.bublina(G.davem, kde); } });
    }
    this.s.stalo(g, prvni ? prvni.id : prvniChodec);
  }

  obnov(dt: number, smi: boolean) {
    this.jde = smi; if (!smi && !$('gesta').hidden) this.otevri(false); $('gesta-tl').hidden = !smi;
    const g = this.s.postava.gesto; if (g && ((g.typ !== 'mavani' && this.s.h.rychlost > 1.2 && g.t > 0.15) || !this.s.h.naZemi || this.s.h.plave)) this.s.postava.gesto = null;      // rozejde se = konec tance
    for (const z of [...this.za]) if ((z.cas -= dt) <= 0) { this.za.splice(this.za.indexOf(z), 1); if (!this.s.ui.otevreno) z.udelej(); }
  }
}
