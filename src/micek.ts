// Florbalový míček: drží se hokejky, letí, odráží se od zdí, kutálí se z kopce a pozná gól do kterékoliv branky ve městě.
import * as THREE from 'three';
import data from '../data/nastroje.json';
import veci from '../data/mista-veci.json';
import type { SvetNastroju } from './nastroje';
import { barva, dil, tyc } from './tvary';
import { gol, tuk } from './zvuky';

const R = 0.075, T = data.micek, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)];
// Branky: šířka a výška otvoru. Otevřená strana míří k −z modelu.
const ROZMERY: Record<string, [number, number]> = { branka: [7.3, 2.44], brankaMala: [3.2, 2], florbalBranka: [1.6, 1.15] };
export interface Branka { x: number; z: number; s: number; c: number; sirka: number; vyska: number }
export const BRANKY: Branka[] = Object.values(veci).flatMap((m) => (typeof m === 'object' && 'kusy' in m ? Object.entries(m.kusy as Record<string, number[][]>).flatMap(([co, kde]) => (ROZMERY[co] ? kde.map(([x, sever, u]) => ({ x, z: -sever, s: Math.sin(u), c: Math.cos(u), sirka: ROZMERY[co][0], vyska: ROZMERY[co][1] })) : [])) : []));
const SKODOVKY = (veci.sumavska.kusy as Record<string, number[][]>).autoCerne.map(([x, y]) => ({ x, z: -y }));
export const modelFlorbalky = () => { const g = new THREE.Group(), cepel = barva(new THREE.BoxGeometry(0.05, 0.09, 0.3).rotateY(0.25).translate(0.3, -0.74, -0.95), '#f0e23a'); g.add(dil(tyc([0.12, 0.42, -0.24], [0.28, -0.7, -0.82], 0.019, '#26272d')), dil(tyc([0.12, 0.42, -0.24], [0.155, 0.18, -0.36], 0.026, '#c8402f')), dil(cepel)); return g; };

export class Micek {
  readonly sit = dil(barva(new THREE.IcosahedronGeometry(R, 1), '#fdfdf6')); readonly p = new THREE.Vector3(); readonly v = new THREE.Vector3(); drzim = false; vSiti = 0; private volny = 0; private vraceno = false; private odkud = { x: 0, z: 0 }; private toc = 0; private skoda = 0; private smer = new THREE.Vector3();
  // Šumavská liga: brankář, který může míček chytit, a co se má stát při ráně a gólu.
  brankar: ((x: number, z: number, p: THREE.Vector3) => boolean) | null = null; naGol: ((b: Branka) => void) | null = null; naStrelu: (() => void) | null = null; get dobaLetu() { return this.volny; }
  // O kolik do strany od středu branky by míček letěl, kdyby šel z místa x, z směrem u.
  bokV(b: Branka, x: number, z: number, u: number) { const sx = -Math.sin(u), sz = -Math.cos(u), k = sx * b.s + sz * b.c, lz = (x - b.x) * b.s + (z - b.z) * b.c; if (k < 0.2) return 0; const d = -lz / k; return (x + sx * d - b.x) * b.c - (z + sz * d - b.z) * b.s; }
  constructor(private s: SvetNastroju, private pocty: { goly: number; nejGol: number }, private uloz: () => void) { this.sit.visible = false; s.scena.add(this.sit); }
  // Nový míček k noze.
  dej() { this.drzim = true; this.vSiti = this.volny = 0; this.v.set(0, 0, 0); this.uHole(1); this.sit.visible = true; }
  schovej() { this.sit.visible = this.drzim = false; }

  // Vystřelí tam, kam se dívá kamera. sila 0 až 1. Když je poblízku branka, ránu trochu srovná.
  strel(sila: number, uhel: number) {
    if (!this.drzim) return; const { h, zvuky } = this.s, k = h.poloha; let u = uhel;
    // Při lize se rána jen přidrží mezi tyčemi, trefit se vedle brankáře musí hráč sám.
    if (this.brankar) for (const b of BRANKY) { const o = this.bokV(b, k.x, k.z, uhel), d = Math.hypot(b.x - k.x, b.z - k.z); if (o && d < 20 && Math.abs(o) < 2.2) { const l = Math.max(-0.62, Math.min(0.62, o)); u = Math.atan2(-(b.x + b.c * l - this.p.x), -(b.z - b.s * l - this.p.z)); } }
    else for (const b of BRANKY) { const dx = b.x + b.s * 0.4 - k.x, dz = b.z + b.c * 0.4 - k.z, d = Math.hypot(dx, dz), r = Math.atan2(-dx, -dz) - uhel, o = Math.atan2(Math.sin(r), Math.cos(r)); if (d < 32 && Math.abs(o) < 0.24 && dx * b.s + dz * b.c > 0) u = uhel + o * 0.85; }
    const v = 9 + sila * 17; this.v.set(-Math.sin(u) * v, 1.2 + sila * 2.6, -Math.cos(u) * v); this.drzim = this.vraceno = false; this.volny = 0; this.odkud = { x: k.x, z: k.z }; if (zvuky()) tuk(0.5 + sila / 2); this.naStrelu?.();
  }
  // Míček u čepele: při běhu se ťuká ze strany na stranu.
  private uHole(dt: number) {
    const { h, fyzika, mapa } = this.s, k = h.poloha, u = h.natoceni; this.toc += h.rychlost * dt; const bok = 0.3 + Math.sin(this.toc * 1.9) * 0.13 * Math.min(1, h.rychlost / 3), x = -Math.sin(u), z = -Math.cos(u), dal = Math.min(0.95, fyzika.volno({ x: k.x, y: k.y + 0.5, z: k.z }, { x, y: 0, z }, 1.1) - 0.12);
    const cx = k.x + x * dal - z * bok, cz = k.z + z * dal + x * bok, o = Math.min(1, dt * 22); this.p.x += (cx - this.p.x) * o; this.p.z += (cz - this.p.z) * o; this.p.y = this.zem(this.p.x, k.y + 0.4, this.p.z, mapa.vyska(cx, cz)) + R;
  }
  private zem(x: number, y: number, z: number, jinak: number) { const q = this.s.fyzika.paprsek({ x, y: y + 0.3, z }, { x: 0, y: -1, z: 0 }, 6); return q ? y + 0.3 - q.d : jinak; }

  // Pevný krok. hraje = hráč drží florbalku.
  krok(dt: number) {
    if (!this.sit.visible) return; const { h, fyzika, mapa, ui, zvuky } = this.s, { p, v } = this, k = h.poloha; this.skoda -= dt;
    if (this.drzim) { this.uHole(dt); return; }
    this.volny += dt; const px = p.x, pz = p.z, dh = Math.hypot(p.x - k.x, p.z - k.z);
    if (this.vSiti > 0) { this.vSiti += dt; v.x *= 0.9; v.z *= 0.9; if (this.vSiti > 1.6 && dh > 2.6) { this.dej(); return; } }
    else if (this.volny > 0.35 && dh < 1 && Math.abs(p.y - k.y) < 1 && v.length() < 14) { this.dej(); return; }
    if (this.volny > 14 || dh > 75) { this.dej(); return; }
    if (this.brankar && !this.vSiti && this.brankar(px, pz, this.smer.set(px + v.x * dt, p.y, pz + v.z * dt))) { v.multiplyScalar(-0.25); v.y = 1; return; }
    v.y -= 14 * dt; const vh = Math.hypot(v.x, v.z), krokem = vh * dt;
    if (krokem > 1e-4 && !this.vSiti) {
      this.smer.set(v.x / vh, 0, v.z / vh); const o = krokem + R + 0.06; if (this.golem(px, p.y, pz, px + this.smer.x * o, pz + this.smer.z * o)) return;
      const q = fyzika.paprsek({ x: px, y: p.y + 0.02, z: pz }, this.smer, krokem + R);
      if (q && q.n.y < 0.55 && q.d > 0) {
        const nl = Math.hypot(q.n.x, q.n.z) || 1, nx = q.n.x / nl, nz = q.n.z / nl, vn = v.x * nx + v.z * nz; p.addScaledVector(this.smer, Math.max(0, q.d - R)); if (vn < 0) { v.x -= 1.62 * vn * nx; v.z -= 1.62 * vn * nz; v.x *= 0.92; v.z *= 0.92; } if (zvuky() && vh > 2) tuk(vh / 18);
        if (vh > 5 && this.skoda < 0 && SKODOVKY.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 2.7)) { this.skoda = 15; ui.hlaska(T.skodovka, 3.5); }
      } else { p.x += v.x * dt; p.z += v.z * dt; }
    } else { p.x += v.x * dt; p.z += v.z * dt; }
    // svisle: země, schody, lavičky
    const q = fyzika.paprsek({ x: p.x, y: p.y + 0.35, z: p.z }, { x: 0, y: -1, z: 0 }, 0.35 + R + Math.max(0.03, -v.y * dt)), teren = mapa.vyska(p.x, p.z) - 0.4; p.y += v.y * dt;
    const dno = q && !this.vSiti ? p.y - v.y * dt + 0.35 - q.d : null, y = dno ?? (p.y < teren + 0.4 ? teren + 0.4 : null);
    if (y !== null && p.y - R <= y + 0.02 && v.y <= 0) {
      p.y = y + R; if (v.y < -1.6) { if (zvuky()) tuk(-v.y / 25); v.y *= -0.52; } else { v.y = 0; if (q && q.n.y > 0.5) { v.x += q.n.x * 8 * dt; v.z += q.n.z * 8 * dt; } const r = Math.hypot(v.x, v.z), b = Math.max(0, r - 2.1 * dt) / (r || 1); v.x *= b; v.z *= b; }
    }
    if (mapa.jeVoda(p.x, p.z) && p.y < mapa.vyska(p.x, p.z) + 0.5 || (mapa.hladina(p.x, p.z) ?? -1e9) > p.y) { ui.hlaska(T.voda, 3); this.dej(); return; }
    if (vh > 2.5 && this.volny > 0.12 && !this.vraceno) this.doLidi();      // každou ránu vrátí člověk jen jednou, jinak by se mohla odrážet mezi ním a autem pořád dokola
  }
  // Přeletěl míček přední rovinu branky mezi tyčemi?
  private golem(x: number, y: number, z: number, x2: number, z2: number) {
    const { mapa, ui, h, zvuky, vibruj } = this.s;
    for (const b of BRANKY) {
      if (Math.abs(x - b.x) > 5 || Math.abs(z - b.z) > 5) continue; const lz = (x - b.x) * b.s + (z - b.z) * b.c, lz2 = (x2 - b.x) * b.s + (z2 - b.z) * b.c, t = (-0.34 - lz) / (lz2 - lz || 1), predni = b.vyska < 1.5 ? -0.34 : -0.08;      // florbalová branka má pevnou překážku už kousek před tyčemi
      if (lz > predni || lz2 < predni) continue; const lx = ((x + (x2 - x) * Math.min(1, Math.max(0, t))) - b.x) * b.c - ((z + (z2 - z) * Math.min(1, Math.max(0, t))) - b.z) * b.s; if (Math.abs(lx) > b.sirka / 2 - R || y > mapa.vyska(b.x, b.z) + b.vyska - R) continue;
      this.p.set(x2 + b.s * 0.45, y, z2 + b.c * 0.45); this.v.multiplyScalar(0.12); this.vSiti = 0.001; const dal = Math.round(Math.hypot(this.odkud.x - b.x, this.odkud.z - b.z)), prvni = !this.pocty.goly, rekord = dal > this.pocty.nejGol && !prvni; this.pocty.goly++; this.pocty.nejGol = Math.max(dal, this.pocty.nejGol); this.uloz();
      if (this.naGol) this.naGol(b); else ui.hlaska((rekord ? T.rekord : vyber(T.gol)).replace('{kolik}', String(dal)) + (prvni ? ` ${T.prvni.replace('{kolik}', String(T.odmena))}` : ''), 3); if (prvni) this.s.prusvih.vydelej(T.odmena); if (zvuky()) gol(); vibruj(60); this.oslava(h.poloha); return true;
    }
    return false;
  }
  private oslava(k: { x: number; z: number }) {
    const { chodci, lide, ui } = this.s; chodci.kolem(k.x, k.z, 25).slice(0, 6).forEach((c, i) => chodci.zahraj(c, { typ: i % 2 ? 'mavani' : 'tanec', t: -0.3 - i * 0.15 }));
    for (const o of lide.osoby) if (Math.hypot(o.f.kde.x - k.x, o.f.kde.z - k.z) < 60) { o.f.zahraj({ typ: 'tanec', t: -0.3 }); const t = (T.fandi as Record<string, string>)[o.d.id]; if (t) setTimeout(() => { if (!ui.otevreno) ui.bublina(t, o.f.kde, 3); }, 900); }
  }
  // Trefí člověka: tomu se nic nestane a míček mu vrátí.
  private doLidi() {
    const { chodci, lide, ui, h, zvuky } = this.s, p = this.p, blizko = (k: { x: number; y: number; z: number }) => Math.hypot(k.x - p.x, k.z - p.z) < 0.5 && p.y > k.y - 0.2 && p.y < k.y + 1.9;
    const c = chodci.kolem(p.x, p.z, 0.6).find(blizko), o = c ? null : lide.osoby.find((q) => blizko(q.f.kde)); if (!c && !o) return;
    if (c) { c.stoji = 1.6; c.gesto = null; } else o!.f.zahraj({ typ: 'mavani', t: 0 }); ui.bublina(vyber(T.trefa), c ?? o!.f.kde); if (zvuky()) tuk(0.4);
    const dx = h.poloha.x - p.x, dz = h.poloha.z - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(13, 4 + d * 0.8); p.x += dx / d * 0.55; p.z += dz / d * 0.55; this.v.set(dx / d * v, 1.6, dz / d * v); this.volny = -0.3; this.vraceno = true;
  }
  obnov(dt: number) { if (!this.sit.visible) return; this.sit.position.copy(this.p); const v = this.drzim ? this.s.h.rychlost : this.v.length(); this.sit.rotation.x -= v * dt / R * 0.3; this.sit.rotation.z += v * dt; }
}
