// Megafon: čtyři hesla a reakce celého okolí. Kdo křičí moc často nebo v noci, přivolá strážníka.
import * as THREE from 'three';
import data from '../data/nastroje.json';
import type { SvetNastroju } from './nastroje';
import { barva, dil, kvadr, slep } from './tvary';
import { megafon } from './zvuky';

const $ = (id: string) => document.getElementById(id)!, T = data.megafon, DOSLECH = 45, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)];
export const modelMegafonu = () => { const v = (r: number, r2: number, d: number, z: number, b: string) => barva(new THREE.CylinderGeometry(r, r2, d, 10).rotateX(-Math.PI / 2).translate(0, 0.06, z), b), g = new THREE.Group(); g.add(dil(slep(v(0.05, 0.05, 0.1, 0.1, '#2b2a33'), v(0.15, 0.05, 0.28, -0.08, '#f2efe6'), v(0.165, 0.15, 0.05, -0.24, '#c8402f'), kvadr(0.04, 0.12, 0.05, 0, -0.03, 0.06, '#2b2a33')))); return g; };

export class Megafon {
  zvednuto = 0; pauza = 0; private za: { cas: number; udelej: () => void }[] = [];
  constructor(private s: SvetNastroju) { for (const q of T.hesla) { const b = document.createElement('button'); b.id = `heslo-${q.id}`; b.textContent = q.tlacitko; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.otevri(false); this.zakric(q.id); }); $('hesla').append(b); } }
  otevri(ano: boolean) { if (ano) this.s.ui.hlaska('', 0); $('hesla').hidden = !ano; }
  zakric(id: string) {
    const { h, chodci, lide, ui, prusvih, vibruj, zvuky, obloha } = this.s, q = T.hesla.find((e) => e.id === id)!, k = h.poloha; if (this.pauza > 0 || ui.otevreno) return; this.pauza = 2.2; this.zvednuto = 1.7; if (zvuky()) megafon(q.text.length / 2.2); vibruj(50);
    ui.bublina(q.text, k, 1.5); const kolem = chodci.kolem(k.x, k.z, DOSLECH), blizci = lide.osoby.filter((o) => Math.hypot(o.f.kde.x - k.x, o.f.kde.z - k.z) < DOSLECH);
    kolem.forEach((c, i) => {
      const dx = c.x - k.x, dz = c.z - k.z, d = Math.hypot(dx, dz) || 1, zpozdeni = -0.4 - d * 0.02;
      if (id === 'ahoj') chodci.zahraj(c, { typ: 'mavani', t: zpozdeni }); else if (id === 'tanec') chodci.zahraj(c, { typ: 'tanec', t: zpozdeni });
      else if (id === 'pizza') { const u = Math.atan2(dz, dx) + (i % 2 ? 0.25 : -0.25), r = 1.9 + (i % 3) * 0.7; chodci.posli(c, k.x + Math.cos(u) * r, k.z + Math.sin(u) * r, 3.4); } else chodci.posli(c, c.x + dx / d * 22, c.z + dz / d * 22, 0.2);
    });
    blizci.forEach((o, i) => { if (id !== 'rozchod') o.f.zahraj({ typ: id === 'tanec' ? 'tanec' : 'mavani', t: -0.5 - i * 0.2 }); });
    // Odpoví nejdřív postava se jménem, jinak někdo z kolemjdoucích.
    const o = blizci.filter((b) => Math.hypot(b.f.kde.x - k.x, b.f.kde.z - k.z) < 22)[0]; this.za = [{ cas: 1.6, udelej: () => { if (o) ui.bublina((T.postavy as Record<string, string>)[o.d.id], o.f.kde, 3); else if (kolem[0]) ui.bublina(vyber(q.odpoved), kolem[0]); else ui.hlaska(T.nikdo, 3); } }];
    if (id === 'pizza' && kolem.length) this.za.push({ cas: 6.5, udelej: () => { const c = kolem.find((e) => e.zije); if (c) ui.bublina(vyber(q.zklamani!), c); } });
    const noc = obloha.hodina > 22 || obloha.hodina < 6; if (kolem.length || blizci.length) prusvih.pridej(noc ? 22 : 13, true);
  }
  obnov(dt: number) { this.pauza -= dt; this.zvednuto = Math.max(0, this.zvednuto - dt); for (const z of [...this.za]) if ((z.cas -= dt) <= 0) { this.za.splice(this.za.indexOf(z), 1); if (!this.s.ui.otevreno) z.udelej(); } }
}
