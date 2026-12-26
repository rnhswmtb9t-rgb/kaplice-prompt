// Podnik, kde se dá něco objednat, posadit se a v klidu to dopít. Staví na něm kavárna, hotel, čerpací stanice, bar i bistro.
import * as THREE from 'three';
import { JIDLO, tvarNapoje, type Polozka } from './napoje';
import { PATRO, type Pokoj } from './pokoj';
import { dil } from './tvary';
import type { SvetUvnitr, Vnitrek } from './vnitrky';
import { tvarZbozi } from './zbozi';
import { cink, krup, srk } from './zvuky';

const $ = (id: string) => document.getElementById(id)!;
export interface TextyPodniku { objednat: string; nabidka: string; dat: string; cena: string; sednout: string; vstat: string; upit: string; kousnout: string; mam: string; chudy: string; nesu: string; bezKavy?: string; odpocinek: string; rychlost: string; nedopito: string; alko?: string; zabaleno?: string }
// stul = kam se odloží pití, kam = kam se postavit při vstávání (když to není hned vedle)
export interface Sedatko { x: number; z: number; u: number; y?: number; stul?: { x: number; z: number; y: number }; kam?: { x: number; y: number; z: number } }

export abstract class Podnik implements Vnitrek {
  abstract readonly pokoj: Pokoj; sedi: Sedatko | null = null; ma: { n: Polozka; dousku: number } | null = null; protected otevreno = false; protected lista = '#7a4a30';
  private napoj = new THREE.Group(); private para: THREE.Mesh[] = []; private zvedni = 0; protected t = 0;
  constructor(protected s: SvetUvnitr, protected T: TextyPodniku, protected NABIDKA: Polozka[]) {
    const latka = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), latka); this.para.push(m); this.napoj.add(m); }
  }
  protected sedatko(q: Sedatko, text = this.T.sednout) { this.pokoj.misto(q.x, q.z, 0.95, () => (this.sedi ? null : text), () => this.sedni(q)); }

  // Bez stolu drží pití ve vzduchu před sedícím.
  private stul(q: Sedatko) { return q.stul ?? { x: q.x - Math.sin(q.u) * 0.42, z: q.z - Math.cos(q.u) * 0.42, y: 0.78 }; }

  // --- objednávka ---
  // Otevře nabídku. nazev a hex = nadpis a barva karty
  protected nabidka(polozky = this.NABIDKA, nazev = this.T.nabidka, hex = this.lista) {
    const T = this.T; if (this.ma && !polozky[0].zbozi) { this.s.ui.hlaska(T.mam, 3); return; } this.otevreno = true; $('regal').hidden = false; $('regal-mince').textContent = String(this.s.prusvih.mince); $('regal-jmeno').textContent = nazev; $('regal').style.setProperty('--regal', hex); $('regal-stav').textContent = '';
    $('regal-zbozi').replaceChildren(...polozky.map((n) => { const d = document.createElement('div'), o = document.createElement('img'), j = document.createElement('b'), c = document.createElement('small'), b = document.createElement('button'); d.className = 'zbozi'; d.dataset.id = n.id; o.src = this.s.obrazekTvaru(n.zbozi ? `zbozi-${n.id}` : `kava-${n.id}`, () => (n.zbozi ? tvarZbozi(n.zbozi) : tvarNapoje(n))); o.alt = ''; j.textContent = n.jmeno; c.textContent = T.cena.replace('{kolik}', String(n.cena)); b.textContent = T.dat; b.setAttribute('aria-label', `${T.dat}: ${n.jmeno}`); b.onclick = () => this.kup(n); d.append(o, j, c, b); return d; }));
  }
  private kup(n: Polozka) {
    const T = this.T, { prusvih, ui, zvuky } = this.s; if (prusvih.mince < n.cena) { ui.hlaska(T.chudy, 4); return; }
    prusvih.vydelej(-n.cena); if (zvuky()) cink();
    if (n.zbozi) { this.s.nakup.pridej(n.zbozi); $('regal-mince').textContent = String(prusvih.mince); $('regal-stav').textContent = (T.zabaleno ?? '{co}').replace('{co}', n.jmeno); return; }
    this.zavri(); this.ma = { n, dousku: n.dousek.length }; this.kresliNapoj(); ui.hlaska(T.nesu, 4);
  }
  zavri() { this.otevreno = false; $('regal').hidden = true; }
  get zaneprazdnen() { return this.otevreno; }
  private kresliNapoj() {
    for (const m of [...this.napoj.children]) if (!this.para.includes(m as THREE.Mesh)) { (m as THREE.Mesh).geometry.dispose(); m.removeFromParent(); } const { postava } = this.s, m = this.ma; if (!m) { this.napoj.removeFromParent(); if (postava.naradi === 'salek') postava.naradi = null; return; }
    this.napoj.add(dil(tvarNapoje(m.n, m.dousku / m.n.dousek.length))); if (this.sedi) { const stul = this.stul(this.sedi), { stred } = this.pokoj; this.pokoj.scena.add(this.napoj); this.napoj.position.set(stred.x + stul.x, PATRO + stul.y, stred.z + stul.z); postava.naradi = null; } else { postava.drzak.add(this.napoj); this.napoj.position.set(-0.12, 0.02, -0.1); postava.naradi = 'salek'; }
  }

  // --- sezení ---
  sedni(q: Sedatko) {
    const { h } = this.s, { stred } = this.pokoj; this.sedi = q; h.natoceni = q.u; h.poloha.set(stred.x + q.x, PATRO + (q.y ?? 0), stred.z + q.z); h.rychlost = 0; if (this.ma) this.kresliNapoj(); else if (this.T.bezKavy) this.s.ui.hlaska(this.T.bezKavy, 4);
  }
  vstan() { const q = this.sedi; if (!q) return; const { stred } = this.pokoj, b = q.kam ? undefined : [[0, 0.75], [1.1, 0.4], [-1.1, 0.4], [1.1, -0.3], [-1.1, -0.3], [0, -1.7], [0, 1.2]].map(([a, v]) => ({ x: stred.x + q.x + Math.cos(q.u) * a + Math.sin(q.u) * v, z: stred.z + q.z - Math.sin(q.u) * a + Math.cos(q.u) * v })).find((m) => this.s.volno(m.x, m.z)); this.sedi = null; if (b) this.s.h.postav(b.x, PATRO + 0.05, b.z); else this.s.h.postav(stred.x + (q.kam?.x ?? 0), PATRO + 0.05 + (q.kam?.y ?? 0), stred.z + (q.kam?.z ?? 2.6)); if (this.ma) this.kresliNapoj(); }
  private upij() {
    const m = this.ma; if (!m || this.zvedni > 0) return; const i = m.n.dousek.length - m.dousku, pije = !JIDLO.includes(m.n.druh); this.zvedni = 1.1; m.dousku--; if (this.s.zvuky()) (pije ? srk : krup)(); this.kresliNapoj(); const T = this.T, { ui, h } = this.s;
    if (m.dousku) { ui.bublina(m.n.dousek[i], h.poloha, 3.2); return; } ui.bublina(m.n.konec, h.poloha, 4.5); if (m.n.rychlost) h.bonus = m.n.rychlost + 4; if (m.n.alko) h.pivo = Math.min(240, h.pivo + 90); ui.hlaska(m.n.alko ? T.alko! : m.n.rychlost ? T.rychlost.replace('{kolik}', String(m.n.rychlost)) : T.odpocinek, 4); this.ma = null; this.kresliNapoj();
  }
  // Hrnek jede s rukou k puse a zpátky.
  private kPuse(k: number) {
    if (!this.sedi || this.napoj.parent !== this.pokoj.scena) return; const { x, z, u } = this.sedi, stul = this.stul(this.sedi), { stred } = this.pokoj; this.napoj.position.set(stred.x + stul.x + (x - Math.sin(u) * 0.3 - stul.x) * k, PATRO + stul.y + (1.22 - stul.y) * k, stred.z + stul.z + (z - Math.cos(u) * 0.3 - stul.z) * k);
  }
  // Co nabízí tlačítka, když se sedí
  akce() { const m = this.ma, T = this.T; if (!this.sedi) return null; return { hlavni: m ? { text: JIDLO.includes(m.n.druh) ? T.kousnout : T.upit, udelej: () => this.upij() } : null, vedlejsi: { text: T.vstat, udelej: () => this.vstan() } }; }

  abstract vstup(): void;
  smiVen(_odejdi?: () => void) { return true; }
  ven() { this.zavri(); if (this.ma) this.s.ui.hlaska(this.T.nedopito, 4); this.sedi = null; this.ma = null; this.kresliNapoj(); }
  obnov(dt: number) {
    this.t += dt; this.zvedni = Math.max(0, this.zvedni - dt); const n = this.ma?.n, kour = !!n && (n.teply || ['hrnek', 'hrnicek'].includes(n.druh));
    this.para.forEach((m, i) => { m.visible = kour; const f = (this.t * 0.45 + i / 4) % 1; m.position.set(Math.sin(this.t * 1.7 + i * 2) * 0.025, 0.14 + f * 0.26, Math.cos(this.t * 1.3 + i) * 0.02); m.scale.setScalar(0.6 + f * 1.1 - Math.max(0, f - 0.7) * 5); });
    if (this.sedi) { const k = this.zvedni > 0 ? Math.sin((1.1 - this.zvedni) / 1.1 * Math.PI) : 0; this.s.postava.sedni(dt, this.s.h.poloha, this.s.h.natoceni, k); this.kPuse(k); }
  }
}
