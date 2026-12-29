// Tělocvična u oválu: hřiště, tribuna a házení na koš. Texty a diváci jsou v data/telocvicna.json.
import * as THREE from 'three';
import data from '../data/telocvicna.json';
import type { Fyzika } from './fyzika';
import { KOS_V, Mic, OBRUC, R_MIC, type Kos } from './mic';
import { cedulka, PATRO, Pokoj, type Nekdo } from './pokoj';
import type { Sedatko } from './podnik';
import { barva, dil, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr, Vnitrek } from './vnitrky';
import { gol, svist, tuk } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, S = 30, H = 19, VYSKA = 7.4, KOSE: Kos[] = [{ x: -12.1, z: -1.8, ven: -1 }, { x: 12.1, z: -1.8, ven: 1 }], STRED = -1.8, POLE = [13.6, 7], TROJKA = 6.6, ULOZENI = 'kaplice-basket', DVERE = -12.6, TRAMPOLINA = { x: 9.9, z: -1.8 };
const vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], $ = (id: string) => document.getElementById(id)!, ORANZ = '#ec9440', MODRA = '#1f4f9f', BILA = '#fbf7ee';
const tvarMice = () => slep(barva(new THREE.IcosahedronGeometry(R_MIC, 2), '#d9702a'), ...[0, Math.PI / 2].map((u) => barva(new THREE.TorusGeometry(R_MIC, 0.006, 4, 18).rotateY(u), '#3a2218')), barva(new THREE.TorusGeometry(R_MIC, 0.006, 4, 18).rotateX(Math.PI / 2), '#3a2218'));
// Čára na podlaze: rovná a do oblouku
const cara = (x0: number, z0: number, x1: number, z1: number, hex = BILA, w = 0.07) => { const L = Math.hypot(x1 - x0, z1 - z0); return barva(new THREE.PlaneGeometry(L + w, w).rotateX(-Math.PI / 2).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, 0.012, (z0 + z1) / 2), hex); };
const oblouk = (x: number, z: number, r: number, od: number, kolik: number, hex = BILA) => barva(new THREE.RingGeometry(r - 0.035, r + 0.035, 36, 1, od, kolik).rotateX(-Math.PI / 2).translate(x, 0.013, z), hex);

export class Telocvicna implements Vnitrek {
  readonly pokoj: Pokoj; sedi: Sedatko | null = null; serie = 0; body = 0; rekord = 0; drzi = false; miri = false; readonly mic: Mic; private t = 0; private kouka = 0; private hozeno: { trojka: boolean; cas: number } | null = null; private smec = 0; private M: THREE.Mesh; private site: THREE.Mesh[] = []; private tabule: THREE.Mesh | null = null; private lide: Nekdo[] = []; private odKud = 0;
  constructor(private s: SvetUvnitr, fyzika: Fyzika) {
    const p = this.pokoj = new Pokoj(data.dvere, S, H, DVERE, { podlaha: '#cf9d62', spara: '#a87a48', stena: '#efe9da', pas: ORANZ, pozadi: '#20262c' }, { dlazdice: 0.75, vyska: VYSKA, odstup: 13.5 });
    // Namalované hřiště: obdélník, půlka, kruh, vymezená území a trojkové oblouky
    const [px, pz] = POLE, z = (q: number) => STRED + q, c: THREE.BufferGeometry[] = [cara(-px, z(-pz), px, z(-pz)), cara(-px, z(pz), px, z(pz)), cara(-px, z(-pz), -px, z(pz)), cara(px, z(-pz), px, z(pz)), cara(0, z(-pz), 0, z(pz)), oblouk(0, STRED, 1.8, 0, Math.PI * 2), barva(new THREE.CircleGeometry(1.76, 30).rotateX(-Math.PI / 2).translate(0, 0.01, STRED), ORANZ)];
    for (const q of [-1, 1]) { c.push(barva(new THREE.PlaneGeometry(5.6, 4.8).rotateX(-Math.PI / 2).translate(q * (px - 2.8), 0.009, STRED), '#3f7fb5'), cara(q * px, z(-2.4), q * (px - 5.6), z(-2.4)), cara(q * px, z(2.4), q * (px - 5.6), z(2.4)), cara(q * (px - 5.6), z(-2.4), q * (px - 5.6), z(2.4)), oblouk(q * (px - 5.6), STRED, 1.8, 0, Math.PI * 2), oblouk(q * 12.1, STRED, TROJKA, q > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), cara(q * px, z(-TROJKA), q * 12.1, z(-TROJKA)), cara(q * px, z(TROJKA), q * 12.1, z(TROJKA))); }
    const hriste = dil(slep(...c)); hriste.castShadow = false; p.skupina.add(hriste);
    // Koše: stojan, deska, obroučka a síťka, která se po trefě zhoupne
    for (const k of KOSE) {
      const v = k.ven; p.dej(slep(kvadr(0.7, 0.35, 1.1, v * 1.75, 0.18, 0, MODRA), tyc([v * 1.75, 0, 0], [v * 1.75, 3.1, 0], 0.09, '#5f686c'), tyc([v * 1.75, 3.05, 0], [v * 0.5, 3.45, 0], 0.06, '#5f686c'), kvadr(0.05, 1.1, 1.84, v * (OBRUC + 0.19), KOS_V + 0.45, 0, BILA), ...[[0.06, 1.14], [1.0, 1.14]].map(() => kvadr(0.06, 0.05, 0.62, v * (OBRUC + 0.19), KOS_V + 0.62, 0, '#c8402f')), kvadr(0.06, 0.05, 0.62, v * (OBRUC + 0.19), KOS_V + 0.18, 0, '#c8402f'), ...[-0.31, 0.31].map((q) => kvadr(0.06, 0.46, 0.05, v * (OBRUC + 0.19), KOS_V + 0.4, q, '#c8402f')), barva(new THREE.TorusGeometry(OBRUC, 0.022, 6, 18).rotateX(Math.PI / 2).translate(0, KOS_V, 0), '#e8542c'), kvadr(0.2, 0.05, 0.12, v * (OBRUC + 0.08), KOS_V - 0.01, 0, '#e8542c')), k.x, k.z); p.zed(k.x + v * 1.75, k.z, 0.7, 2.6, 1.1);
      const sit = new THREE.Mesh(new THREE.CylinderGeometry(OBRUC, 0.14, 0.45, 12, 3, true), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.75 })); sit.position.set(k.x, KOS_V - 0.23, k.z); this.site.push(sit); p.skupina.add(sit);
    }
    // Tribuna po celé dlouhé straně: tři řady, mezera jen u dveří
    const od = DVERE + 1.5, delka = S / 2 - 0.1 - od, sx = od + delka / 2, RADY = [[7.35, 0.4], [8.1, 0.8], [8.95, 1.2]]; RADY.forEach(([rz, rv], r) => { p.dej(slep(kvadr(delka, rv, r === 2 ? 1 : 0.8, 0, rv / 2, r === 2 ? 0.05 : 0, r % 2 ? '#a98457' : '#b9925f'), ...Array.from({ length: Math.floor(delka / 0.62) }, (_, i) => slep(kvadr(0.48, 0.06, 0.36, -delka / 2 + 0.36 + i * 0.62, rv + 0.34, 0.12, (i + r) % 5 ? MODRA : ORANZ), kvadr(0.48, 0.3, 0.05, -delka / 2 + 0.36 + i * 0.62, rv + 0.52, 0.31, (i + r) % 5 ? MODRA : ORANZ), kvadr(0.06, 0.32, 0.06, -delka / 2 + 0.36 + i * 0.62, rv + 0.16, 0.15, '#5f686c')))), sx, rz); p.zed(sx, rz + (r === 2 ? 0.05 : 0), delka, rv, r === 2 ? 1 : 0.8); });
    RADY.forEach(([rz, rv], r) => p.misto(sx, rz - 0.15, 0.95, () => (this.sedi || this.drzi ? null : T.sednout), () => this.sedni(r), delka - 1));
    p.dej(slep(tyc([0, 0, -0.9], [0, 1.1, -0.9], 0.035, ORANZ), tyc([0, 1.1, -0.9], [0, 2, 1.2], 0.035, ORANZ), tyc([0, 0, 1.2], [0, 2, 1.2], 0.035, ORANZ)), od - 0.05, 8);
    // Žebřiny, lavičky, švédská bedna, žíněnky, trampolína, stojan s míči, okna nahoře
    for (const x of [-9.4, -7.4, -5.4, 5.4, 7.4, 9.4]) p.dej(slep(...[-0.95, 0.95].map((q) => kvadr(0.08, 3, 0.12, q, 1.5, 0, '#8f6238')), ...Array.from({ length: 13 }, (_, i) => kvadr(1.86, 0.045, 0.045, 0, 0.25 + i * 0.22, 0.05, '#c79a68'))), x, -9.4, 0, [1.9, 3, 0.2]);
    for (const x of [-2.6, 2.6]) p.dej(slep(kvadr(2.6, 0.07, 0.3, 0, 0.4, 0, '#c79a68'), ...[-1.05, 1.05].map((q) => kvadr(0.1, 0.38, 0.28, q, 0.19, 0, '#8f6238'))), x, -9.1, 0, [2.6, 0.45, 0.3]);
    p.dej(slep(...[0, 1, 2, 3].map((i) => kvadr(1.5 - i * 0.07, 0.24, 0.62 - i * 0.06, 0, 0.12 + i * 0.25, 0, i % 2 ? '#c79a68' : '#b98a55')), kvadr(1.28, 0.12, 0.44, 0, 1.05, 0, '#7a4a30')), 13.6, -7.6, 0.3, [1.5, 1.1, 0.65]); p.dej(slep(...[0, 1, 2].map((i) => kvadr(2, 0.16, 1.2, i * 0.04, 0.08 + i * 0.17, 0, i % 2 ? '#c8402f' : MODRA))), 11.2, -8.3, 0, [2, 0.5, 1.2]);
    p.dej(slep(barva(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16).translate(0, 0.27, 0), '#26282b'), barva(new THREE.TorusGeometry(0.66, 0.06, 6, 18).rotateX(Math.PI / 2).translate(0, 0.27, 0), ORANZ), ...[0, 1, 2, 3].map((i) => kvadr(0.05, 0.26, 0.05, Math.cos(i * 1.57 + 0.78) * 0.62, 0.13, Math.sin(i * 1.57 + 0.78) * 0.62, '#5f686c'))), TRAMPOLINA.x, TRAMPOLINA.z);
    p.dej(slep(...[0.35, 0.85].flatMap((y) => [kvadr(1.7, 0.04, 0.05, 0, y, -0.1, '#5f686c'), kvadr(1.7, 0.04, 0.05, 0, y, 0.1, '#5f686c'), ...[0, 1, 2, 3, 4].map((i) => tvarMice().translate(-0.66 + i * 0.33, y + 0.13, 0))]), ...[-0.85, 0.85].map((q) => kvadr(0.06, 1, 0.3, q, 0.5, 0, '#5f686c'))), 0, -8.9, 0, [1.7, 1, 0.35]); p.misto(0, -8.1, 1.1, () => (this.drzi ? null : T.vzit), () => this.vezmi(), 1);
    p.dej(slep(...Array.from({ length: 9 }, (_, i) => slep(kvadr(2.7, 1.5, 0.04, -12 + i * 3, 5.7, 0, '#e9e9e4'), kvadr(2.54, 1.34, 0.05, -12 + i * 3, 5.7, 0.005, '#bfe0ea'), kvadr(0.05, 1.34, 0.06, -12 + i * 3, 5.7, 0.01, '#e9e9e4')))), 0, -9.46); p.napis('KAPLICE HÁZÍ', 0, 4.35, -9.44, 6.4, 0.75, ORANZ, '#ffffff');
    KOSE.forEach((k) => p.misto(k.x - k.ven * 2, k.z, 0, () => null, () => {})); p.misto(TRAMPOLINA.x, TRAMPOLINA.z, 0.9, () => (this.drzi && !this.smec ? T.smec : null), () => this.smecuj());
    this.lide.push(p.clovek({ ...data.lide[0], dal: 1 }, -4.4, -7.9, Math.PI)); for (const [r, x, o, hlasky] of data.divaci as unknown as [number, number, object, string[]][]) { const n = p.clovek({ jmeno: 'Fanoušek', hlas: 190, hlasky, obleceni: o, dal: 1 }, this.sedadlo(x), RADY[r][0], 0); n.f.sedi = true; const kde = n.f.kde, y = PATRO + RADY[r][1] - 0.06; Object.defineProperty(kde, 'y', { get: () => y, set: () => {} }); this.lide.push(n); }
    p.hotovo(fyzika); this.mic = new Mic(S, H, KOSE, (sila) => { if (s.zvuky()) tuk(sila * 0.7); }); this.mic.p.set(2.5, R_MIC, 0.5); this.M = dil(tvarMice()); p.skupina.add(this.M); try { this.rekord = Number(sklad.getItem(ULOZENI)) || 0; } catch { /* soukromý režim */ } this.ukazSkore();
  }
  private sedadlo(x: number) { const zac = DVERE + 1.5 + 0.36; return zac + Math.floor((Math.max(zac, Math.min(S / 2 - 0.7, x)) - zac) / 0.62) * 0.62; }
  private ukazSkore() { const t = cedulka(T.skore.replace('{body}', String(this.body)).replace('{serie}', String(this.serie)), 4.6, 0.62, '#17181c', '#ffce6b'); t.position.set(0, 3.55, -9.43); if (this.tabule) { const l = this.tabule.material as THREE.MeshLambertMaterial; l.map?.dispose(); l.dispose(); this.tabule.geometry.dispose(); this.tabule.removeFromParent(); } this.tabule = t; this.pokoj.skupina.add(t); }

  // --- tribuna ---
  private sedni(r: number) { const { h } = this.s, { stred } = this.pokoj, z = [7.35, 8.1, 8.95][r], y = [0.4, 0.8, 1.2][r]; let x = this.sedadlo(h.poloha.x - stred.x); while (this.lide.some((n) => n.f.sedi && Math.abs(n.f.kde.x - stred.x - x) < 0.95 && Math.abs(n.f.kde.z - stred.z - z) < 1.1)) x += x > 0 ? -0.62 : 0.62;      // obsazená místa se přeskočí
    this.sedi = { x, z, u: 0, y, kam: { x, y: y, z: z - 0.28 } }; h.natoceni = 0; h.rychlost = 0; h.poloha.set(stred.x + x, PATRO + y - 0.06, stred.z + z); }
  vstan() { const q = this.sedi; if (!q) return; this.sedi = null; const { stred } = this.pokoj; this.s.h.postav(stred.x + q.kam!.x, PATRO + q.kam!.y + 0.05, stred.z + q.kam!.z); }

  // --- míč ---
  private vezmi() { this.drzi = true; this.mic.leti = false; this.miri = false; this.t = 0; if (this.s.zvuky()) tuk(0.5); if (!this.body && !this.serie) this.s.ui.hlaska(T.navod, 5); }
  // Nejbližší koš, na který se hráč dívá, a jak je daleko
  private cil() { const q = this.pokoj.uvnitr(this.s.h.poloha), k = KOSE.map((c) => ({ k: c, d: Math.hypot(c.x - q.x, c.z - q.z) })).sort((a, b) => a.d - b.d)[0]; return { ...k, q }; }
  // Čárka na měřáku: jezdí sem a tam, uprostřed je trefa. Zdálky jezdí rychleji.
  get carka() { return Math.sin(this.kouka * (3 + Math.min(12, this.cil().d) * 0.22)); }
  private tlacitko() {
    const { k, d, q } = this.cil(), { h, ui } = this.s; if (!this.miri) { if (d > 14.5) { ui.hlaska(T.daleko, 3); return; } this.miri = true; this.kouka = -1.57 / 3; return; }
    const c = this.carka, dobre = Math.abs(c) < 0.24, chyba = dobre ? c * 0.12 : (c + Math.sign(c) * -0.12) * (0.75 + d * 0.06), bok = dobre ? 0 : (Math.random() - 0.5) * 0.05 * Math.abs(c); this.miri = false; this.drzi = false; h.natoceni = Math.atan2(-(k.x - q.x), -(k.z - q.z));
    this.mic.hod(new THREE.Vector3(q.x - Math.sin(h.natoceni) * 0.35, h.poloha.y - PATRO + 2, q.z - Math.cos(h.natoceni) * 0.35), k, chyba, bok); this.hozeno = { trojka: d > TROJKA, cas: 0 }; h.skoc(); if (this.s.zvuky()) svist(); this.s.vibruj(15);
  }
  private smecuj() { this.smec = 0.001; this.miri = false; const q = this.pokoj.uvnitr(this.s.h.poloha); this.odKud = q.x; if (this.s.zvuky()) svist(); }
  private trefa(kolik: number, texty: string[], k: Kos) {
    this.body += kolik; this.serie++; this.site[KOSE.indexOf(k)].userData.t = 0.7; const { ui, zvuky, vibruj } = this.s, novy = this.serie > this.rekord && this.serie > 2; if (this.serie > this.rekord) { this.rekord = this.serie; try { sklad.setItem(ULOZENI, String(this.serie)); } catch { /* soukromý režim */ } }
    ui.hlaska(novy ? T.rekord.replace('{serie}', String(this.serie)) : vyber(texty), 3); if (zvuky()) gol(); vibruj(40); this.hozeno = null; this.ukazSkore(); for (const n of this.lide) if (!n.f.sedi) n.f.zahraj({ typ: 'tanec', t: -0.2 });
  }
  akce() {
    if (this.sedi) return { hlavni: null, vedlejsi: { text: T.vstat, udelej: () => this.vstan() } }; return null;
  }
  readonly zaneprazdnen = false; zavri() {}
  // Tlačítko s míčem má přednost před vším kromě dveří a trampolíny.
  get prednost() { if (!this.drzi || this.smec) return null; const q = this.pokoj.uvnitr(this.s.h.poloha); if (Math.hypot(q.x - TRAMPOLINA.x, q.z - TRAMPOLINA.z) < 0.9 || (q.z > 7.4 && Math.abs(q.x - DVERE) < 1.3)) return null; return { text: this.miri ? T.hodit : T.mirit, udelej: () => this.tlacitko() }; }

  vstup() { this.serie = 0; this.body = 0; this.ukazSkore(); this.s.bublina(this.lide[0], vyber(data.lide[0].hlasky), 4.5); }
  smiVen() { return true; }
  ven() { this.sedi = null; this.drzi = this.miri = false; this.smec = 0; this.mic.leti = true; $('merak').hidden = true; }
  obnov(dt: number) {
    const { h, postava } = this.s, q = this.pokoj.uvnitr(h.poloha), sin = Math.sin(h.natoceni), cos = Math.cos(h.natoceni), m = this.mic; this.t += dt; if (this.sedi) postava.sedni(dt, h.poloha, 0, 0);
    if (this.smec) {      // odraz z trampolíny, let ke koši a míč shora dovnitř
      this.smec += dt; const k = KOSE[1], t = Math.min(1, this.smec / 0.85), x = this.odKud + (k.x - 0.75 - this.odKud) * t, y = 0.3 + Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.62) * 1.5; h.poloha.set(this.pokoj.stred.x + x, PATRO + y, this.pokoj.stred.z + k.z); h.natoceni = -Math.PI / 2; postava.gesto = null; m.p.set(x + 0.45, y + 1.95, k.z);
      if (t >= 1) { this.smec = 0; this.drzi = false; h.postav(this.pokoj.stred.x + k.x - 0.75, PATRO + y, this.pokoj.stred.z + k.z); m.p.set(k.x, KOS_V + 0.1, k.z); m.v.set(0, -4, 0); m.leti = true; this.trefa(2, T.smecDal, k); }
    } else if (this.drzi) {      // driblování: míč skáče vedle ruky
      this.kouka += dt; const jde = h.rychlost > 0.4 && !this.miri, f = Math.abs(Math.sin(this.t * 7.5)), b = this.miri ? 0 : 0.33; m.p.set(q.x + cos * b - sin * (this.miri ? 0.3 : 0.25), h.poloha.y - PATRO + (this.miri ? 1.75 : jde ? R_MIC + f * 0.72 : 1.0), q.z - sin * b - cos * (this.miri ? 0.3 : 0.25)); if (jde && f < 0.12 && this.s.zvuky() && this.t > this.odKud) { tuk(0.35); this.odKud = this.t + 0.2; } if (this.miri && h.rychlost > 1) this.miri = false;
    } else {
      const k = m.krok(dt); if (k && this.hozeno) this.trefa(this.hozeno.trojka ? 3 : 2, this.hozeno.trojka ? T.trojka : T.dal, k); if (this.hozeno && (this.hozeno.cas += dt) > 2.6) { this.hozeno = null; if (this.serie) { this.serie = 0; this.ukazSkore(); } this.s.ui.hlaska(vyber(T.vedle), 2.2); }
      if (!this.sedi && (!this.hozeno || this.hozeno.cas > 0.7) && m.p.y < 1.9 && Math.hypot(m.p.x - q.x, m.p.z - q.z) < 0.75) { if (this.hozeno) { this.hozeno = null; if (this.serie) { this.serie = 0; this.ukazSkore(); } } this.vezmi(); }
    }
    this.M.position.copy(m.p); this.M.rotation.x += (this.drzi ? 0 : m.v.length()) * dt * 2; this.site.forEach((o) => { const t = o.userData.t = Math.max(0, (o.userData.t ?? 0) - dt); o.scale.set(1 - Math.sin(t * 14) * t * 0.35, 1 + Math.sin(t * 14) * t * 0.6, 1 - Math.sin(t * 14) * t * 0.35); });
    const mk = $('merak'); mk.hidden = !this.miri; if (this.miri) (mk.lastElementChild as HTMLElement).style.left = `${50 + this.carka * 48}%`;
  }
}
