// Požár: občas někde chytne věc, na které nezáleží. Přijedou hasiči, uhasí ji a hráč jim může pomoct.
import * as THREE from 'three';
import data from '../data/pozar.json';
import type { Fyzika } from './fyzika';
import type { Graf } from './graf';
import { Ceta, HasicskeAuto } from './hasici';
import type { Hrac } from './hrac';
import type { Jizda } from './jizda';
import type { Mapa } from './mapa';
import type { Mise } from './mise';
import type { Nastroje } from './nastroje';
import { Ohen, type Proud } from './ohen';
import type { Postava } from './postava';
import type { Prusvih } from './prusvih';
import type { Rozhrani } from './rozhrani';
import { cink, fanfara, motor, pip, sum } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, ULOZENI = 'kaplice-pozary', $ = (id: string) => document.getElementById(id)!;
const vyber = <X>(p: X[]) => p[Math.floor(Math.random() * p.length)];
interface Misto { x: number; sever: number; co: string }
interface Svet { mapa: Mapa; fyzika: Fyzika; graf: Graf; h: Hrac; jizda: Jizda; mise: Mise; prusvih: Prusvih; ui: Rozhrani; nastroje: Nastroje; postava: Postava; scena: THREE.Scene; zvuky: () => boolean; vibruj: (ms: number) => void }

export class Pozar {
  stav: 'klid' | 'hori' | 'jedou' | 'hasi' | 'hotovo' | 'bali' | 'odjezd' = 'klid'; za = data.casy.prvni; uhaseno = 0; drzi = false; readonly auto: HasicskeAuto; readonly ceta: Ceta; readonly ohen: Ohen;
  private misto: Misto | null = null; private cas = 0; private pomohl = 0; private hlasi = 0; private hadicePo = 0; private horko = 0; private vMape: { x: number; z: number } | null = null; private kam = new THREE.Vector3(); private akce: (() => void) | null = null; private tryska: THREE.Vector3 | null = null; private cviceni = false;

  constructor(private s: Svet) {
    this.auto = new HasicskeAuto(s.mapa, s.fyzika); this.ceta = new Ceta(s.mapa); this.ohen = new Ohen(s.mapa); s.scena.add(this.proudnice, this.auto.skupina, this.ceta.skupina, this.ohen.skupina);
    try { const n = Number(sklad.getItem(ULOZENI) ?? 0); if (Number.isFinite(n) && n > 0) this.uhaseno = Math.floor(n); } catch { /* soukromý režim */ }
    $('pozar-tl').addEventListener('pointerdown', (e) => { e.preventDefault(); this.stisk(); });
  }
  // Před čím mají chodci uskočit
  get vuz() { return this.auto.jede ? this.auto : null; }
  stisk() { if (!this.akce || this.s.ui.otevreno) return false; this.akce(); return true; }
  private d(o: { x: number; z: number }) { const p = this.s.h.poloha; return Math.hypot(o.x - p.x, o.z - p.z); }

  // --- začátek ---
  zapal(m: Misto, cviceni = false) {
    const { mise, ui, mapa, fyzika } = this.s; this.uklid(); this.misto = m; this.cviceni = cviceni; const x = m.x, z = -m.sever, co = data.veci[m.co as keyof typeof data.veci]; this.ohen.zapal(x, z, m.co); fyzika.zaparkuj('pozar', { x, y: mapa.vyska(x, z), z, uhel: 0, sirka: 2.2, vyska: 1.6, delka: 2.2 }, true);
    this.stav = 'hori'; this.cas = 0; this.pomohl = 0; ui.hlaska((cviceni ? T.cviceni : T.hori).replace('{co}', cviceni ? co[0].toUpperCase() + co.slice(1) : co).replace('{ulice}', mapa.ulicePobliz(x, z, true).jmeno), 6); this.s.vibruj(40);
    if (!mise.cilCesty() && this.d({ x, z }) > 24) { this.vMape = { x, z }; mise.nastavCil({ x, z, jmeno: T.cil, dosah: 13 }); }
  }
  private nahodne() { const m = data.mista.filter((q) => { const d = this.d({ x: q.x, z: -q.sever }); return d > 38 && d < 230; }); if (m.length) this.zapal(vyber(m)); else this.za = 25; }
  cvicny() { this.zapal(data.cvicny, true); this.zavolej(true); }
  get smiCvicit() { return this.stav === 'klid' && !this.s.mise.bezi; }

  // --- hasiči ---
  zavolej(sami = false) {
    if (this.stav !== 'hori') return; const { ui, prusvih, zvuky } = this.s; this.stav = 'jedou'; this.cas = 0;
    if (!sami) { if (zvuky()) { pip(); pip(0.16); pip(0.32); } prusvih.vydelej(data.odmena.zavolani); ui.hlaska(T.volas.replace('{mince}', String(data.odmena.zavolani)), 5); } else if (!this.cviceni) ui.hlaska(T.samiVolaji, 4);
    this.auto.vyjed(this.trasa());
  }
  // Cesta od stanice. Když je moc dlouhá nebo krátká, auto vyrazí z ulice opodál, ať se nečeká věčnost.
  private trasa() {
    const { graf: G } = this.s, m = this.misto!, kam = G.nejblizsi(m.x, -m.sever, 60), bod = (i: number) => ({ x: G.x[i], z: G.z[i] }), dojede = (c: number[]) => c.length > 1 && Math.hypot(G.x[c[c.length - 1]] - m.x, G.z[c[c.length - 1]] + m.sever) < 26, delka = (c: number[]) => c.reduce((s, b, i) => s + (i ? G.delka(b, c[i - 1]) : 0), 0);
    let c = G.cesta(G.nejblizsi(data.stanice.x, -data.stanice.sever, 40), kam, 5000, true);
    if (!dojede(c) || delka(c) < 110) { const o = G.poblizku(m.x, -m.sever, 230).filter((i) => G.dal[i].length && Math.hypot(G.x[i] - m.x, G.z[i] + m.sever) > 120); for (let i = 0; i < 8 && o.length; i++) { const q = G.cesta(vyber(o), kam, 3000, true); if (dojede(q) && delka(q) < 420) { c = q; break; } } }
    if (!c.length) c = [kam]; while (delka(c) > 330) c.shift(); return c.map(bod);
  }
  private zacniHasit() {
    const { auto, ceta } = this, m = this.misto!, x = m.x, z = -m.sever, a = auto.poloha, k = Math.atan2(a.x - x, a.z - z), D = Math.hypot(a.x - x, a.z - z), obsazeno: { x: number; z: number }[] = [], volno = (q: { x: number; z: number }) => this.s.fyzika.jeVolno(q.x, this.s.mapa.vyska(q.x, q.z), q.z) && obsazeno.every((w) => Math.hypot(w.x - q.x, w.z - q.z) > 1.1);
    // Když na místě něco stojí, hasič si najde jiné kousek vedle.
    const naOhen = (u: number, r: number) => { const mozna = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].flatMap((o) => [r, r - 1.2].map((q) => ({ x: x + Math.sin(k + u + o) * q, z: z + Math.cos(k + u + o) * q }))), q = mozna.find(volno) ?? mozna[0]; obsazeno.push(q); return { ...q, u: Math.atan2(-(x - q.x), -(z - q.z)) }; };
    const r = Math.min(6.2, D - 2.6), bok = auto.bod(1, 0, 0), strana = Math.hypot(bok.x - x, bok.z - z) < Math.hypot(auto.bod(-1, 0, 0).x - x, auto.bod(-1, 0, 0).z - z) ? 1 : -1; this.strana = strana; const u = auto.bod(1.9 * strana, 0, 1.6);
    ceta.vybehni([auto.bod(1.7 * strana, 0, -2), auto.bod(1.7 * strana, 0, 0)], [naOhen(-0.62, r), naOhen(0, r), naOhen(0.62, r), naOhen(0.3, Math.min(9, D - 2.2)), { x: u.x, z: u.z, u: Math.atan2(-(x - u.x), -(z - u.z)) }]);
    this.stav = 'hasi'; this.cas = 0; this.hlasi = 5; this.rekni(vyber(data.velitel.prijezd));
  }
  private strana = 1;
  private rekni(t: string) { const c = this.ceta.lide[3]; if (this.d(c) < 45) this.s.ui.bublina(t, { x: c.x, y: this.s.mapa.vyska(c.x, c.z), z: c.z }, 3.2); }
  private cerpadlo(i: number) { return this.auto.bod(1.25 * this.strana, 0.85, 0.9 + i * 0.45); }

  // --- hráčova hadice ---
  private vezmi() { this.drzi = true; this.s.nastroje.schovej(); this.s.ui.hlaska(T.mas, 4); this.s.vibruj(25); }
  pust(text = '') { if (!this.drzi) return; this.drzi = false; this.tryska = null; this.ohen.polozHadice(1, []); if (text) this.s.ui.hlaska(text, 3); }
  private uhas() {
    const { prusvih, ui, zvuky } = this.s; this.stav = 'hotovo'; this.cas = 0; this.ohen.zar = 0; this.uhaseno++; try { sklad.setItem(ULOZENI, String(this.uhaseno)); } catch { /* soukromý režim */ }
    this.pust(); this.ohen.polozHadice(0, []); this.ceta.vsichni('mava'); this.zrusCil(); if (this.d(this.ohen.stred) > 60) return;
    if (this.pomohl > 2) { prusvih.vydelej(data.odmena.pomoc); ui.hlaska(T.uhasenoPomoc.replace('{mince}', String(data.odmena.pomoc)).replace('{kolik}', String(this.uhaseno)), 5); if (zvuky()) fanfara(); } else { ui.hlaska(T.uhaseno, 4); if (zvuky()) cink(); } this.rekni(vyber(data.velitel.konec));
  }
  private zrusCil() { const { mise } = this.s, c = this.vMape, m = mise.cilCesty(); if (c && m && m.jmeno === T.cil) mise.nastavCil(null); this.vMape = null; }
  uklid() { this.pust(); this.zrusCil(); this.ohen.uklid(); this.auto.schovej(); this.ceta.schovej(); this.s.fyzika.zaparkuj('pozar'); this.stav = 'klid'; this.misto = null; const [a, b] = data.casy.dalsi; this.za = a + Math.random() * (b - a); this.tlacitko(null); }
  private tlacitko(text: string | null, akce: (() => void) | null = null) { const e = $('pozar-tl'); e.hidden = !text; if (text && e.textContent !== text) e.textContent = text; this.akce = text ? akce : null; if (text) $('mluv').hidden = true; }

  obnov(dt: number, volno: boolean) {
    const { h, jizda, mise, prusvih, ui, zvuky } = this.s, k = h.poloha;
    if (this.stav === 'klid') { if (volno && !mise.bezi && !mise.prosba && prusvih.stav === 'klid' && (this.za -= dt) < 0) this.nahodne(); this.tlacitko(null); return; }
    const m = this.misto!, d = this.d(this.ohen.stred), pesky = !jizda.aktivni; this.cas += dt; if (d > 420 || !m) { this.uklid(); return; }
    this.auto.obnov(dt, k, this.stav !== 'odjezd'); this.ceta.obnov(dt); const proudy: Proud[] = []; let hasi = 0;
    if (this.stav === 'hori') { this.ohen.zar = Math.min(1, this.ohen.zar + dt * 0.06); if (this.cas > data.casy.samiVolaji) this.zavolej(true); }
    else if (this.stav === 'jedou') { this.ohen.zar = Math.min(1, this.ohen.zar + dt * 0.06); if (!this.auto.jede) this.zacniHasit(); }
    else if (this.stav === 'hasi') {
      const strikaji = this.ceta.lide.slice(0, 3).map((c, i) => (c.stav === 'strika' ? i : -1)).filter((i) => i >= 0), t = this.cas;
      for (const i of strikaji) { proudy.push({ od: this.ceta.tryska(i), kam: this.kam.clone().copy(this.ohen.stred).add(new THREE.Vector3(Math.sin(t * 1.3 + i * 2) * 0.5, 0.1 + Math.sin(t * 2 + i) * 0.2, Math.cos(t * 1.1 + i) * 0.5)) }); hasi++; }
      if ((this.hadicePo -= dt) < 0) { this.hadicePo = 0.12; this.ohen.polozHadice(0, this.ceta.lide.slice(0, 3).filter((c) => c.stav === 'strika' || c.stav === 'bezi' && c.ceka <= 0).map((c, i) => ({ od: this.cerpadlo(i), kam: new THREE.Vector3(c.x, this.s.mapa.vyska(c.x, c.z) + 1.1, c.z), bok: (i - 1) * 1.6 + 0.4 }))); }
      let sila = strikaji.length * 0.0095;
      if (this.drzi) {
        const s = Math.sin(h.natoceni), c = Math.cos(h.natoceni), od = new THREE.Vector3(k.x - s * 0.75, k.y + 1.25, k.z - c * 0.75), dx = this.ohen.stred.x - k.x, dz = this.ohen.stred.z - k.z, trefa = d < 15 && (-dx * s - dz * c) / (d || 1) > 0.5; this.tryska = od;
        const kam = trefa ? this.ohen.stred.clone().add(new THREE.Vector3(Math.sin(t * 3) * 0.3, 0.1, Math.cos(t * 3) * 0.3)) : new THREE.Vector3(k.x - s * 9, this.s.mapa.vyska(k.x - s * 9, k.z - c * 9), k.z - c * 9); proudy.push({ od, kam }); if (trefa) { hasi++; sila += 0.045; this.pomohl += dt; }
        this.ohen.polozHadice(1, [{ od: this.cerpadlo(3), kam: new THREE.Vector3(k.x, k.y + 1.05, k.z), bok: 1.2 }]); if (!pesky || Math.hypot(this.auto.poloha.x - k.x, this.auto.poloha.z - k.z) > 26 || h.plave) this.pust(T.kratka);
      }
      this.ohen.zar -= dt * sila; if ((this.hlasi -= dt) < 0) { this.hlasi = 7 + Math.random() * 4; this.rekni(vyber(data.velitel.hasi)); } if (this.ohen.zar <= 0) this.uhas();
    } else if (this.stav === 'hotovo') { if (this.cas > data.casy.mavani) { this.stav = 'bali'; this.ceta.zpatky([this.auto.bod(1.6 * this.strana, 0, -2), this.auto.bod(1.6 * this.strana, 0, 0)]); } }
    else if (this.stav === 'bali') { if (this.ceta.vAute) { this.ceta.schovej(); const G = this.s.graf, c = G.cesta(G.nejblizsi(this.auto.poloha.x, this.auto.poloha.z), G.nejblizsi(data.stanice.x, -data.stanice.sever, 40), 5000, true); this.auto.pokracuj((c.length > 3 ? c.slice(1) : c).map((i) => ({ x: G.x[i], z: G.z[i] }))); this.stav = 'odjezd'; this.cas = 0; } }
    else if (this.auto.skupina.visible && (this.d(this.auto.poloha) > 130 || !this.auto.jede)) this.auto.schovej();
    if (this.stav === 'odjezd' && !this.auto.skupina.visible && d > 90) { this.uklid(); return; }
    this.ohen.obnov(dt, proudy, hasi);
    // zvuky: siréna podle vzdálenosti auta, praskání a voda podle vzdálenosti ohně
    if (zvuky() && !ui.otevreno && dt > 0) { const a = this.d(this.auto.poloha); if (this.stav === 'jedou' && a < 190) motor(5, this.cas % 1.3 < 0.65 ? 435 : 580, 0.05 * (1 - a / 200) ** 1.5); if (d < 45 && (this.ohen.zar > 0.02 || hasi)) sum(0.05 * (1 - d / 45) * (hasi ? 1.3 : 0.6), hasi ? 2600 : 700); }
    this.horko -= dt; if (this.ohen.zar > 0.2 && d < 2.6 && this.horko < 0) { this.horko = 7; ui.hlaska(T.horko, 3); }
    if (!volno) this.tlacitko(null); else if (this.stav === 'hori' && d < 26) this.tlacitko(T.zavolat, () => this.zavolej()); else if (this.drzi) this.tlacitko(T.pustit, () => this.pust()); else if (this.stav === 'hasi' && pesky && this.ceta.naMistech && d < 15) this.tlacitko(T.vzit, () => this.vezmi()); else this.tlacitko(null);
  }
  // Postava drží hadici oběma rukama. Volá se až po běžném pohybu.
  drzeni() { if (this.drzi) this.s.postava.drzHadici(); this.proudnice.visible = this.drzi; const t = this.tryska; if (this.drzi && t) { this.proudnice.position.copy(t); this.proudnice.rotation.y = this.s.h.natoceni; } }
  readonly proudnice = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 6).rotateX(Math.PI / 2).translate(0, 0, 0.3), new THREE.MeshLambertMaterial({ color: '#b3261f' }));
}
