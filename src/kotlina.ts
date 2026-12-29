// KOTLINA: motokrosový areál. Staví dráhu, tribunu a cíl, pouští po dráze jezdce a měří kola.
import * as THREE from 'three';
import data from '../data/kotlina.json';
import { DELKA, kdeNaDraze, krivostV, naDraze, naSkoku, PUL } from './draha';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { Jezdci } from './jezdci';
import { cedulka } from './pokoj';
import { Postava, OBLEK } from './postava';
import type { Rozhrani } from './rozhrani';
import { barva, dil, kvadr, slep, tyc, vJednom } from './tvary';
import type { Vozidlo } from './vozidlo';
import { cink, motor } from './zvuky';
import { sklad } from './sklad';

const ULOZENI = 'kaplice-kotlina', T = data.texty, CIL = data.cil, USEKU = 8, DOHLED = 430;
type G = THREE.BufferGeometry;
export const casKola = (cas: number) => { const s = Math.round(cas * 10) / 10; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; };

export class Kotlina {
  readonly draha = { DELKA, naDraze, kdeNaDraze, krivostV };
  readonly skupina = new THREE.Group(); readonly jezdci: Jezdci; nej = 0; cas = -1; private dalsi = 0; private minule = -1; private rika = 0;
  constructor(private mapa: Mapa, fyzika: Fyzika, private ui: Rozhrani, private zvuky: () => boolean) {
    const pevne: G[] = []; this.hlina(pevne); this.areal(pevne);
    for (const g of pevne) { const o = g.index ? g.toNonIndexed() : g, b = o.getAttribute('position').array as Float32Array; fyzika.pridejTvar(b, Uint32Array.from({ length: b.length / 3 }, (_, i) => i)); }
    this.jezdci = new Jezdci(); this.skupina.add(this.jezdci.skupina);
    try { const n = Number(sklad.getItem(ULOZENI)); if (n > 20) this.nej = n; } catch { /* soukromý režim */ }
  }

  // Hliněný pás po kouscích: uprostřed vyjeté koleje, na krajích valy, okraje zapuštěné do země.
  private hlina(pevne: G[]) {
    const KRAJE = [-6.4, -4.4, -PUL, -1.7, -0.7, 0.7, 1.7, PUL, 4.4, 6.4], BARVY = ['#98965c', '#b08f62', '#c49d6c', '#a97f52', '#c9a473', '#a97f52', '#c49d6c', '#b08f62', '#98965c'], n = Math.round(DELKA), kusu = 9;
    const rez = (s: number) => KRAJE.map((o) => { const p = naDraze(s, o), k = Math.abs(o); if (k > 6) p.y = this.mapa.vyskaZeme(p.x, p.z) - 0.5; else if (k > 4) p.y = Math.max(this.mapa.vyskaZeme(p.x, p.z) + 0.12, p.y - 0.12); return [p.x, p.y, p.z]; });
    for (let q = 0; q < kusu; q++) {
      const od = Math.round(n * q / kusu), po = Math.round(n * (q + 1) / kusu), pasy: number[][] = BARVY.map(() => []), S = naDraze((od + po) / 2 * DELKA / n);
      for (let i = od, a = rez(od * DELKA / n); i < po; i++) { const b = rez((i + 1) * DELKA / n); for (let k = 0; k < BARVY.length; k++) pasy[k].push(...a[k], ...a[k + 1], ...b[k + 1], ...a[k], ...b[k + 1], ...b[k]); a = b; }
      const tvary = pasy.map((b, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.map((v, i) => v - [S.x, S.y, S.z][i % 3]), 3)); return barva(g, BARVY[k]); });
      const m = dil(slep(...tvary)); m.position.set(S.x, S.y, S.z); m.castShadow = false; this.skupina.add(m);
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pasy.flat(), 3)); pevne.push(f);
    }
    // Šachovnice na cílové čáře
    const cara: G[] = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) { const p = naDraze(CIL + r * 0.7, -3.15 + i * 0.7); cara.push(barva(new THREE.BoxGeometry(0.7, 0.04, 0.7).rotateY(p.uhel).translate(p.x, p.y + 0.015, p.z), (i + r) % 2 ? '#f6f3ea' : '#26272b')); }
    this.skupina.add(dil(slep(...cara)));
  }

  private areal(pevne: G[]) {
    const { x, z } = data.tribuna, y = this.mapa.vyskaZeme(x + 2.5, z), m = new THREE.Matrix4().makeTranslation(x, y, z), kusy: G[] = [], HNEDA = '#7d5140', STENA = '#e9dfc6', KOV = '#8b9196';
    // Domek s časomírou nahoře, pod ním čtyři řady sedadel k trati (+x) a střecha nad diváky
    const zed = kvadr(4, 7.2, 16, -2, 2.4, 0, STENA); kusy.push(zed, kvadr(4.1, 1.4, 16.1, -2, -0.5, 0, '#9d958a'), kvadr(0.08, 1.3, 10, 0.02, 4.55, 0, '#33505f'), ...[-3, -1, 1, 3].map((k) => kvadr(0.12, 1.3, 0.12, 0.05, 4.55, k * 1.25 * 1, STENA)), kvadr(10, 0.22, 17.4, 0.6, 6.05, 0, HNEDA), kvadr(9.6, 0.12, 17, 0.6, 5.9, 0, '#d8c9a8'));
    kusy.push(kvadr(0.06, 2, 1, -4.03, 1.1, 3, '#5a4030'), ...[-5, -1, 1.2, 5.5].map((k) => kvadr(0.06, 0.9, 1.2, -4.03, 4.4, k, '#33505f')));
    for (const k of [-8.2, 0, 8.2]) kusy.push(tyc([5.2, -0.6, k], [5.2, 5.9, k], 0.08, KOV));
    pevne.push(new THREE.BoxGeometry(4, 9, 16).translate(-2, 1.5, 0));
    for (let i = 0; i < 4; i++) {
      const v = 1.9 - i * 0.45, sx = 0.55 + i * 1.1; kusy.push(kvadr(1.1, v + 1.2, 16, sx, (v - 1.2) / 2, 0, '#b9b2a4')); pevne.push(new THREE.BoxGeometry(1.1, v + 1.2, 16).translate(sx, (v - 1.2) / 2, 0));
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) kusy.push(kvadr(0.45, 0.1, 0.72, sx - 0.2, v + 0.36, s * (1.25 + k * 0.86), (k + i) % 2 ? '#f07f1a' : '#f4f1e6'), kvadr(0.3, 0.32, 0.1, sx - 0.2, v + 0.16, s * (1.25 + k * 0.86), KOV));
    }
    // Schůdky z obou boků, aby se dalo vylézt nahoru
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const g = [1.1, 1.8 - i * 0.36 + 0.9, 0.42] as const; kusy.push(kvadr(g[0], g[1], g[2], 0.55, g[1] / 2 - 0.9, s * (8.2 + i * 0.42), '#a39c8f')); pevne.push(new THREE.BoxGeometry(...g).translate(0.55, g[1] / 2 - 0.9, s * (8.2 + i * 0.42))); }
    for (const g of pevne.slice(9)) g.applyMatrix4(m); const dum = slep(...kusy).applyMatrix4(m);
    // Diváci: slepení do jednoho kusu
    const d = new THREE.Group(), lidi: Postava[] = []; data.divaci.forEach(([rada, misto, o]) => { const p = new Postava({ ...OBLEK, batoh: null, ...(o as object) }); p.sedni(0, new THREE.Vector3(x + 0.35 + (rada as number) * 1.1, y + 1.9 - (rada as number) * 0.45 + 0.02, z + (misto as number)), -Math.PI / 2, 0); lidi.push(p); d.add(p.telo); });
    const obecenstvo = dil(vJednom(d)); lidi.forEach((p) => p.odeber());

    // Cílová brána, startovní rošt, pneumatiky a balíky slámy v zatáčkách
    const veci: G[] = [], L = naDraze(CIL, -5.3), P = naDraze(CIL, 5.3), hore = Math.max(L.y, P.y) + 5.2; for (const q of [L, P]) { veci.push(tyc([q.x, q.y - 1, q.z], [q.x, hore + 0.5, q.z], 0.12, '#f07f1a')); pevne.push(new THREE.CylinderGeometry(0.16, 0.16, 7, 5).translate(q.x, q.y + 2.5, q.z)); }
    veci.push(barva(new THREE.BoxGeometry(11, 1.1, 0.16).rotateY(L.uhel).translate((L.x + P.x) / 2, hore, (L.z + P.z) / 2), '#f07f1a'));
    const pneu = (px: number, pz: number, py: number, n: number) => { for (let i = 0; i < n; i++) veci.push(barva(new THREE.TorusGeometry(0.3, 0.12, 5, 9).rotateX(Math.PI / 2).translate(px, py + 0.12 + i * 0.23, pz), i % 2 ? '#f4f1e6' : '#26282b')); };
    for (let s = 0; s < DELKA; s += 2.4) {
      const k = krivostV(s); if (Math.abs(k) < 0.055 || naSkoku(s)) continue; const uvnitr = naDraze(s, k > 0 ? -4.9 : 4.9), venku = naDraze(s, k > 0 ? 5.6 : -5.6);
      pneu(uvnitr.x, uvnitr.z, this.mapa.vyskaZeme(uvnitr.x, uvnitr.z), 3); if (Math.round(s / 2.4) % 2) veci.push(barva(new THREE.BoxGeometry(0.7, 0.6, 1.5).rotateY(venku.uhel).translate(venku.x, this.mapa.vyskaZeme(venku.x, venku.z) + 0.45, venku.z), '#dcb95a'));
    }
    const [[ax, az], [bx, bz]] = data.start, kolik = 20; for (let i = 0; i < kolik; i++) { const t = (i + 0.5) / kolik, px = ax + (bx - ax) * t, pz = az + (bz - az) * t, py = this.mapa.vyskaZeme(px, pz), u = Math.atan2(ax - bx, az - bz) + Math.PI / 2; veci.push(barva(new THREE.BoxGeometry(1.6, 0.06, 0.5).rotateX(0.5).rotateY(u).translate(px, py + 0.2, pz), i % 2 ? '#f4f1e6' : '#e2ded2')); }
    const VLAJKY = ['#f07f1a', '#2f7d6b', '#f0c23a', '#c8402f']; for (let i = 0; i < 12; i++) { const s = i * DELKA / 12 + 9, q = naDraze(s, krivostV(s) > 0 ? 6.6 : -6.6), py = this.mapa.vyskaZeme(q.x, q.z); veci.push(tyc([q.x, py - 0.3, q.z], [q.x, py + 3.4, q.z], 0.03, '#e8e6de'), barva(new THREE.BoxGeometry(0.03, 2, 0.6).translate(0, 0, 0.32).rotateY(q.uhel).translate(q.x, py + 2.3, q.z), VLAJKY[i % 4])); }
    this.skupina.add(dil(dum), obecenstvo, dil(slep(...veci)));

    const c = (t: string, w: number, v: number, px: number, py: number, pz: number, u: number, a: string, b: string) => { const q = cedulka(t, w, v, a, b); q.position.set(px, py, pz); q.rotation.y = u; this.skupina.add(q); };
    c(T.nazev, 7, 1.3, x + 5.62, y + 6.75, z, Math.PI / 2, '#f07f1a', '#fff8e6'); const o = L.uhel, sx = (L.x + P.x) / 2, sz = (L.z + P.z) / 2;
    c(T.brana, 8, 0.9, sx + Math.sin(o) * 0.1, hore, sz + Math.cos(o) * 0.1, o, '#f07f1a', '#fff8e6'); c(T.brana, 8, 0.9, sx - Math.sin(o) * 0.1, hore, sz - Math.cos(o) * 0.1, o + Math.PI, '#f07f1a', '#fff8e6');
    data.reklamy.forEach(([s, strana, text, a, b]) => { const q = naDraze(s as number, (strana as number) * 7.6), py = this.mapa.vyskaZeme(q.x, q.z); c(text as string, 4.4, 1.1, q.x, py + 0.95, q.z, q.uhel + (strana as number) * -Math.PI / 2, a as string, b as string); });
  }

  // vuz = na čem hráč jede; na = dopředu se jede jen se spuštěnou hrou
  obnov(dt: number, oko: THREE.Vector3, hrac: THREE.Vector3, vuz: Vozidlo | null, bezi: boolean) {
    const vidi = Math.hypot(oko.x - 960, oko.z + 460) < DOHLED + 90; this.skupina.visible = vidi; if (!vidi) { this.cas = -1; this.minule = -1; return; }
    const kde = kdeNaDraze(hrac.x, hrac.z), zemni = kde && Math.abs(hrac.y - naDraze(kde.s, kde.o).y) < 5 ? kde : null; if (!bezi) return;
    this.jezdci.obnov(dt, oko, zemni && { ...zemni, v: vuz?.v ?? 0 });
    const n = this.jezdci.nejbliz; if (this.zvuky() && n && n.d < 90) motor(1, 60 + n.v * 9 + (n.vzduch ? 70 : 0), 0.05 * (1 - n.d / 90) ** 1.5);
    this.rika -= dt; if (n && this.rika < 0 && n.d < 16) { this.rika = 9 + Math.random() * 8; this.ui.bublina(this.jezdci.hlaska(!!zemni && !vuz), n.kde, 2); }
    this.merKolo(dt, zemni, vuz);
  }
  private merKolo(dt: number, kde: { s: number } | null, vuz: Vozidlo | null) {
    if (!vuz) { this.cas = -1; this.minule = -1; return; } if (this.cas >= 0) this.cas += dt; if (this.cas > 400) this.cas = -1; if (!kde) return;
    const r = (kde.s - CIL + DELKA) % DELKA, usek = Math.floor(r / DELKA * USEKU); if (usek === this.dalsi) this.dalsi++;
    if (this.minule > DELKA * 0.9 && r < DELKA * 0.1) {
      if (this.cas > 20 && this.dalsi >= USEKU) {
        const rekord = !this.nej || this.cas < this.nej, J = this.jezdci.nejKolo(); if (rekord) { this.nej = this.cas; try { sklad.setItem(ULOZENI, this.cas.toFixed(2)); } catch { /* soukromý režim */ } if (this.zvuky()) cink(); }
        this.ui.hlaska(`${(rekord ? T.rekord : T.kolo).replace('{cas}', casKola(this.cas)).replace('{nej}', casKola(this.nej))} ${J ? (this.cas < J.cas ? T.porazen : T.rychlejsi).replace('{kdo}', J.jmeno).replace('{cas}', casKola(J.cas)) : ''}`, 6);
      } else this.ui.hlaska(T.start, 3);
      this.cas = 0; this.dalsi = 1;
    }
    this.minule = r;
  }
  // Text k tachometru: jak dlouho už kolo trvá.
  get stopky() { return this.cas >= 0 ? casKola(this.cas) : ''; }
}

