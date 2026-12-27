// Vnitřek obchodu: regály, košík a pokladna. Zboží, ceny a texty jsou v data/obchody.json.
import * as THREE from 'three';
import data from '../data/obchody.json';
import type { Fyzika } from './fyzika';
import { Pokoj, type Tvar } from './pokoj';
import type { Vnitrek, SvetUvnitr } from './vnitrky';
import { barva, dil, kvadr, slep, tyc } from './tvary';
import { tvarZbozi, ZBOZI } from './zbozi';
import { cink, pip, tuk } from './zvuky';

const T = data.texty, REGALY = data.regaly as Record<string, { jmeno: string; barva: string; zbozi: string[] }>, VEJDE_SE = 12, $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
export type IdObchodu = keyof typeof data.obchody;
// Velký supermarket si píše barvy a cedule do dat. zrcadlo = všechno je obráceně, sleva = při každé návštěvě je něco za půlku.
interface Supermarket { barvy: { podlaha: string; spara: string; stena: string; pas: string; pozadi: string }; cedule: [string, number, number, string, string][]; zvlastni: string; zrcadlo?: boolean; sleva?: { oznam: string; cena: string } }

// --- nábytek ---
// Zboží v řadě: každá věc má svůj díl police.
const rada = (zbozi: string[], w: number, y: number, z: number, posun: number, rozestup = 0.3) => { const n = Math.floor(w / rozestup), kusy: Tvar[] = []; for (let i = 0; i < n; i++) { if ((i * 7 + posun * 3) % 11 === 5) continue; const id = zbozi[Math.floor((i / n + posun / 3) * zbozi.length) % zbozi.length]; kusy.push(tvarZbozi(id).rotateY(((i * 5) % 7 - 3) * 0.09).translate(-w / 2 + (i + 0.5) * rozestup, y, z)); } return kusy; };
const regal = (w: number, zbozi: string[], hex: string, drevo = false) => { const k = drevo ? '#a87a4c' : '#e9e8e2', p = drevo ? '#8f6238' : '#c9cac6'; return slep(kvadr(w, 1.6, 0.06, 0, 0.8, -0.3, k), kvadr(w, 0.16, 0.7, 0, 0.08, 0, p), ...[-1, 1].map((s) => kvadr(0.05, 1.6, 0.62, s * w / 2, 0.8, -0.02, k)), ...[0.6, 1.08].map((y) => kvadr(w - 0.06, 0.04, 0.5, 0, y, -0.05, p)), ...[0.19, 0.61, 1.09].map((y) => kvadr(w - 0.06, 0.05, 0.02, 0, y - 0.03, y < 0.3 ? 0.36 : 0.21, hex)), kvadr(w + 0.05, 0.1, 0.2, 0, 1.64, -0.24, hex), ...rada(zbozi, w - 0.2, 0.16, 0.08, 0), ...rada(zbozi, w - 0.2, 0.62, -0.02, 1), ...rada(zbozi, w - 0.2, 1.1, -0.02, 2)); };
// Bedýnky na ovoce a zeleninu, nakloněné k zákazníkovi
const bedynky = (w: number, zbozi: string[]) => { const n = zbozi.length, k = w / n; return slep(kvadr(w, 0.5, 0.9, 0, 0.25, -0.05, '#8f6238'), ...zbozi.flatMap((id, i) => { const x = -w / 2 + (i + 0.5) * k, b: Tvar[] = [kvadr(k - 0.08, 0.06, 0.9, x, 0.62, 0, '#c9a06a'), kvadr(k - 0.08, 0.2, 0.05, x, 0.68, 0.45, '#c9a06a'), kvadr(k - 0.08, 0.2, 0.05, x, 0.68, -0.45, '#c9a06a'), ...[-1, 1].map((s) => kvadr(0.05, 0.2, 0.9, x + s * (k / 2 - 0.05), 0.68, 0, '#b98a55'))]; for (let a = 0; a < Math.floor((k - 0.2) / 0.24); a++) for (let c = 0; c < 3; c++) b.push(tvarZbozi(id).rotateY(a + c * 2).translate(x - k / 2 + 0.22 + a * 0.24, 0.64 + ((a + c) % 2) * 0.03, -0.27 + c * 0.27)); return b; })); };
const lednice = (w: number, zbozi: string[]) => slep(kvadr(w, 2.1, 0.7, 0, 1.05, -0.1, '#dfe6ea'), kvadr(w - 0.16, 1.74, 0.02, 0, 1.06, 0.26, '#a9cfe0'), ...[0.22, 0.78, 1.34].flatMap((y, i) => [kvadr(w - 0.16, 0.04, 0.24, 0, y - 0.02, 0.36, '#f4f7f8'), ...rada(zbozi, w - 0.3, y, 0.37, i)]), kvadr(w, 0.24, 0.5, 0, 2.02, 0.12, '#3f7fb5'));
const mrazak = (w: number, zbozi: string[]) => slep(kvadr(w, 0.72, 1, 0, 0.36, 0, '#e8eef1'), kvadr(w + 0.04, 0.08, 1.04, 0, 0.72, 0, '#2f6f9f'), kvadr(w - 0.2, 0.02, 0.8, 0, 0.765, 0, '#cfe6f2'), ...[-0.2, 0.2].flatMap((z, i) => rada(zbozi, w - 0.4, 0.77, z, i, 0.36)));
const vesak = (zbozi: string[]) => slep(kvadr(1.5, 0.12, 0.7, 0, 0.06, 0, '#5b4a3a'), kvadr(1.4, 0.05, 0.5, 0, 0.62, 0, '#a87a4c'), kvadr(1.4, 0.05, 0.34, 0, 1.1, -0.06, '#a87a4c'), kvadr(1.4, 1.5, 0.05, 0, 0.8, -0.24, '#c9501f'), ...rada(zbozi, 1.4, 0.65, 0.02, 0, 0.34), ...rada(zbozi, 1.4, 1.13, -0.04, 2, 0.34));
const pokladna = (drevo = false) => { const k = drevo ? '#8f6238' : '#d9dad5'; return slep(kvadr(0.9, 0.86, 2.7, 0, 0.43, 0, k), kvadr(0.94, 0.05, 2.74, 0, 0.88, 0, drevo ? '#b98a55' : '#4a4d52'), kvadr(0.6, 0.02, 1.5, -0.06, 0.915, 0.45, drevo ? '#cfa878' : '#26272d'), kvadr(0.4, 0.2, 0.34, 0.16, 1.0, -0.75, '#3a3d42'), barva(new THREE.BoxGeometry(0.03, 0.26, 0.34).rotateZ(-0.25).translate(0.08, 1.22, -0.75), '#26272d'), barva(new THREE.BoxGeometry(0.01, 0.2, 0.28).rotateZ(-0.25).translate(0.105, 1.22, -0.75), '#7fc7a0'), tyc([0.36, 0.9, -1.2], [0.36, 2.2, -1.2], 0.025, '#8b8f92')); };
const kosik = (KOSIK = '#a8231f') => slep(kvadr(0.44, 0.03, 0.3, 0, 0.015, 0, KOSIK), ...[-1, 1].flatMap((s) => [kvadr(0.02, 0.2, 0.32, s * 0.23, 0.11, 0, KOSIK), kvadr(0.46, 0.2, 0.02, 0, 0.11, s * 0.16, KOSIK)]), tyc([-0.23, 0.2, 0], [-0.13, 0.4, 0], 0.013, '#26272d'), tyc([0.23, 0.2, 0], [0.13, 0.4, 0], 0.013, '#26272d'), tyc([-0.13, 0.4, 0], [0.13, 0.4, 0], 0.016, '#26272d'));
const taska = () => slep(kvadr(0.34, 0.36, 0.2, 0, 0.18, 0, '#d2a56d'), kvadr(0.2, 0.1, 0.205, 0, 0.2, 0, '#a8231f'), ...[-1, 1].map((s) => tyc([s * 0.08, 0.36, 0], [s * 0.05, 0.5, 0], 0.012, '#8f6238')), tyc([-0.05, 0.5, 0], [0.05, 0.5, 0], 0.012, '#8f6238'), tvarZbozi('rohlik').rotateZ(1.2).translate(0.08, 0.36, 0));

export class Obchod implements Vnitrek {
  readonly pokoj: Pokoj; kosik: string[] | null = null; private o; private vRuce = new THREE.Group(); private veci = new THREE.Group(); private zaplaceno = false; private pokladni; private otevreny: string | null = null; private sleva: Supermarket['sleva']; private vAkci = '';
  constructor(readonly id: IdObchodu, private s: SvetUvnitr, fyzika: Fyzika) {
    const o = this.o = data.obchody[id], velky = (o as { velky?: Supermarket }).velky, k = velky?.zrcadlo ? -1 : 1; this.sleva = velky?.sleva;
    const p = this.pokoj = velky ? new Pokoj({ x: o.dvere.x, z: o.dvere.z }, 17, 13, -4.6 * k, velky.barvy) : new Pokoj(o.dvere, 9, 8, -2.6, { podlaha: '#c9a67a', spara: '#8a6a48', stena: '#f3e6c8', pas: '#b9553f', pozadi: '#3a2a22' }, 0.5);
    // Regál i s cedulí a místem, odkud se z něj bere
    const dej = (r: string, g: Tvar, x: number, z: number, w: number, otoc: number, hloubka: number, vyska: number) => {
      x *= k; otoc *= k;
      const { jmeno, barva: hex } = REGALY[r], s = Math.sin(otoc), c = Math.cos(otoc), pred = hloubka / 2 + 0.55; p.dej(g, x, z, otoc, [w, vyska, hloubka]);
      const n = p.napis(jmeno.toUpperCase(), x - s * 0.1, vyska + 0.36, z - c * 0.1, Math.min(w, 0.6 + jmeno.length * 0.17), 0.36, hex, '#ffffff', otoc); n.rotation.order = 'YXZ'; n.rotation.x = -0.35;
      p.misto(x + s * pred, z + c * pred, 1, T.regal.replace('{co}', jmeno), () => this.otevri(r)); const m = p.mista.at(-1)!; m.w = w; m.otoc = otoc;
    };
    const zb = (r: string) => REGALY[r].zbozi;
    if (velky) {
      dej('pecivo', regal(5.6, zb('pecivo'), REGALY.pecivo.barva, true), -5.7, -6.05, 5.6, 0, 0.8, 1.7); dej('mlecne', lednice(6.4, zb('mlecne')), 5.3, -6.05, 6.4, 0, 0.9, 2.15);
      dej('piti', regal(5.4, zb('piti'), REGALY.piti.barva), -3.6, -2.9, 5.4, 0, 0.8, 1.7); dej('sladke', regal(5.4, zb('sladke'), REGALY.sladke.barva), 4.2, -2.9, 5.4, 0, 0.8, 1.7);
      dej('mrazene', mrazak(4.4, zb('mrazene')), -3.6, 0.2, 4.4, 0, 1, 0.85); dej('domacnost', regal(4.2, zb('domacnost'), REGALY.domacnost.barva), 4.6, 0.2, 4.2, 0, 0.8, 1.7);
      dej('zelenina', bedynky(3.6, zb('zelenina')), -7.8, 2.2, 3.6, Math.PI / 2, 1, 0.9); dej(velky.zvlastni, vesak(zb(velky.zvlastni)), -0.2, 3, 1.5, 0, 0.7, 1.6);
      for (const x of [2.6, 6]) p.dej(pokladna(), x * k, 4, k < 0 ? Math.PI : 0, [0.95, 1, 2.7]);
      p.napis('POKLADNA 1', 2.96 * k, 2.3, 2.8, 1.3, 0.3, '#2f7d4f', '#ffffff'); p.napis('ZAVŘENO', 6.36 * k, 2.3, 2.8, 1.3, 0.3, '#a8231f', '#ffffff');
      velky.cedule.forEach(([t, w, v, pozadi, pismo], i) => p.napis(t, [0, -8.45, 8.45][i] * k, [2.62, 2.1, 2.1][i], [-6.46, -2.6, -1.4][i], w, v, pozadi, pismo, [0, Math.PI / 2, -Math.PI / 2][i] * k));
      this.pokladni = p.clovek(o.pokladni, 3.5 * k, 3.7, Math.PI / 2 * k); p.misto(1.7 * k, 4, 1.1, () => (this.kosik?.length ? T.zaplatit : T.promluvit), () => this.zaplat()); p.mista.at(-1)!.w = 2.4; p.mista.at(-1)!.otoc = Math.PI / 2;
      p.clovek({ ...o.lide[0], dal: 1 }, 2.4 * k, -4.7, 0.3 * k); p.clovek({ ...o.lide[1]!, dal: 1 }, -0.2 * k, -1.4, 1.2 * k);
      this.hromadka(-2.4 * k, 5.1);
    } else {
      dej('pecivo', regal(3.4, zb('pecivo'), REGALY.pecivo.barva, true), -2.4, -3.55, 3.4, 0, 0.8, 1.7); dej('piti', regal(3.4, zb('piti'), REGALY.piti.barva, true), 2, -3.55, 3.4, 0, 0.8, 1.7);
      dej('sladke', regal(3, zb('sladke'), REGALY.sladke.barva, true), -4.05, -0.4, 3, Math.PI / 2, 0.8, 1.7); dej('zelenina', bedynky(2.4, zb('zelenina')), -0.7, -0.5, 2.4, 0, 1, 0.9); dej('mlecne', lednice(2, zb('mlecne')), 4, -1.15, 2, -Math.PI / 2, 0.9, 2.15);
      p.dej(pokladna(true), 2.2, 1.65, 0, [0.95, 1, 2.7]); p.dej(slep(...['#f0c545', '#c9382f', '#6fae5a'].map((c, i) => slep(barva(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8).translate(0, 1.02, i * 0.22), '#dcebf0'), barva(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 7).translate(0, 1.13, i * 0.22), c)))), 2.46, 1.85);
      p.napis('POTRAVINY', 0, 2.6, -3.96, 2.6, 0.5, '#a8342c', '#ffffff'); p.napis('NA DLUH JEN\nPOČASÍ', -4.45, 2.35, 2.4, 1.6, 0.7, '#f4f1e6', '#3a2a22', Math.PI / 2); p.napis('DNES: ROHLÍKY\nZÍTRA: TAKY', 4.45, 2.3, 1.7, 1.9, 0.8, '#26302c', '#f4f1e6', -Math.PI / 2);
      this.pokladni = p.clovek(o.pokladni, 3.15, 1.6, Math.PI / 2); p.misto(1.3, 1.65, 1.1, () => (this.kosik?.length ? T.zaplatit : T.promluvit), () => this.zaplat()); p.mista.at(-1)!.w = 2.4; p.mista.at(-1)!.otoc = Math.PI / 2;
      p.clovek({ ...o.lide[0], dal: 1 }, -0.2, -3.45, Math.PI); this.hromadka(-0.9, 3.4);
    }
    p.hotovo(fyzika); this.vRuce.position.set(0.1, -0.5, 0); this.vRuce.add(dil(kosik()), dil(taska()), this.veci); this.ukazVRuce();
  }
  private hromadka(x: number, z: number) {
    const p = this.pokoj; p.dej(slep(...[0, 1, 2, 3, 4].map((i) => kosik(i % 2 ? '#7d1a17' : '#b52a24').translate(0, i * 0.13, 0))), x, z, 0.15, [0.5, 0.9, 0.4]);
    p.misto(x, z, 1.25, () => (this.zaplaceno ? null : this.kosik ? (this.kosik.length ? null : T.vratitKosik) : T.vzitKosik), () => { this.kosik = this.kosik ? null : []; this.zmena(); if (this.s.zvuky()) tuk(0.6); });
  }

  // --- košík ---
  private cena() { return (this.kosik ?? []).reduce((a, id) => a + this.zaKolik(id), 0); }
  private zaKolik(id: string) { return id === this.vAkci ? Math.ceil(ZBOZI[id].cena / 2) : ZBOZI[id].cena; }
  private ukazVRuce() {
    const [k, t] = this.vRuce.children; k.visible = !!this.kosik; t.visible = !this.kosik && this.zaplaceno; this.veci.visible = k.visible; for (const m of [...this.veci.children]) { (m as THREE.Mesh).geometry.dispose(); m.removeFromParent(); }
    (this.kosik ?? []).forEach((id, i) => { const m = dil(tvarZbozi(id)); m.position.set((i % 4 - 1.5) * 0.095, 0.03 + Math.floor(i / 8) * 0.1, i % 8 < 4 ? -0.07 : 0.07); m.scale.setScalar(0.62); m.rotation.y = i * 1.3; this.veci.add(m); });
  }
  private zmena() {
    const k = this.kosik, n = k?.length ?? 0; $('kosik').hidden = !k; $('kosik').textContent = n ? T.kosik.replace('{kusu}', String(n)).replace('{cena}', String(this.cena())) : T.prazdny; this.s.postava.naradi = k || this.zaplaceno ? 'kosik' : null; this.ukazVRuce(); if (this.otevreny) this.kresliRegal();
  }
  private ukazMince() { $('regal-mince').textContent = String(this.s.prusvih.mince); }
  private otevri(r: string) { if (!this.kosik) { this.s.ui.hlaska(vyber(T.bezKosiku), 3); return; } this.otevreny = r; $('regal').hidden = false; this.kresliRegal(); }
  zavri() { this.otevreny = null; $('regal').hidden = true; }
  get zaneprazdnen() { return !!this.otevreny; }
  private kresliRegal() {
    const r = REGALY[this.otevreny!]; this.ukazMince(); $('regal-jmeno').textContent = r.jmeno; $('regal').style.setProperty('--regal', r.barva); $('regal-stav').textContent = this.kosik!.length ? T.kosik.replace('{kusu}', String(this.kosik!.length)).replace('{cena}', String(this.cena())) : T.prazdny;
    $('regal-zbozi').replaceChildren(...r.zbozi.map((id) => {
      const z = ZBOZI[id], d = document.createElement('div'), o = document.createElement('img'), j = document.createElement('b'), c = document.createElement('small'), rada = document.createElement('div'), mam = this.kosik!.filter((q) => q === id).length; d.className = 'zbozi'; d.dataset.id = id; o.src = this.s.obrazek(id); o.alt = ''; j.textContent = z.jmeno; c.textContent = (id === this.vAkci ? this.sleva!.cena : T.cena).replace('{kolik}', String(this.zaKolik(id))); d.classList.toggle('akce', id === this.vAkci);
      const tl = (text: string, popis: string, f: () => void, vypni = false) => { const b = document.createElement('button'); b.textContent = text; b.setAttribute('aria-label', popis); b.disabled = vypni; b.onclick = f; return b; };
      const pocet = document.createElement('span'); pocet.textContent = String(mam); pocet.setAttribute('aria-label', T.mam.replace('{kolik}', String(mam)));
      rada.append(tl('−', `${T.zpatky}: ${z.jmeno}`, () => { this.kosik!.splice(this.kosik!.lastIndexOf(id), 1); this.zmena(); }, !mam), pocet, tl('+', `${T.doKosiku}: ${z.jmeno}`, () => { if (this.kosik!.length >= VEJDE_SE) { this.s.ui.hlaska(T.plny, 2.5); return; } this.kosik!.push(id); if (this.s.zvuky()) tuk(0.4); this.s.vibruj(12); this.zmena(); })); d.append(o, j, c, rada); return d;
    }));
  }

  // --- pokladna ---
  private rekni(text: string, volby: { text: string; udelej: () => void }[]) { const k = this.o.pokladni; this.s.rozhovor.rekni(k.jmeno, text, volby, k.hlas); }
  private zaplat() {
    const { rozhovor, prusvih, zvuky, nakup, ui } = this.s, k = this.kosik, zavri = () => rozhovor.zavri(); if (!k?.length) { this.rekni(k ? T.prazdnaPokladna : vyber(this.o.pokladni.hlasky), [{ text: 'Dobře', udelej: zavri }]); return; }
    const cena = this.cena(), pocty = new Map<string, number>(); for (const id of k) pocty.set(id, (pocty.get(id) ?? 0) + 1); const jmena = [...pocty].map(([id, n]) => `${ZBOZI[id].jmeno}${n > 1 ? ` ${n}×` : ''}`), zbytek = [...pocty.values()].slice(3).reduce((a, b) => a + b, 0);
    if (cena > prusvih.mince) { this.rekni(T.chudy.replace('{kolik}', String(cena)).replace('{mince}', String(prusvih.mince)), [{ text: T.chudyTl, udelej: zavri }]); return; }
    if (zvuky()) k.forEach((_, i) => pip(i * 0.16));
    this.rekni(T.ucet.replace('{seznam}', jmena.slice(0, 3).join(', ') + (zbytek ? ` ${T.ucetDal.replace('{kolik}', String(zbytek))}` : '')).replace('{kolik}', String(cena)), [
      { text: T.zaplat.replace('{kolik}', String(cena)), udelej: () => { prusvih.vydelej(-cena); for (const id of k) nakup.pridej(id); this.kosik = null; this.zaplaceno = true; this.zmena(); if (zvuky()) cink(); this.s.vibruj(30); ui.hlaska(T.zaplaceno, 3.5); this.rekni(vyber(this.o.diky), [{ text: 'Nashle!', udelej: zavri }]); } },
      { text: T.jeste, udelej: zavri }]);
  }

  // --- příchod a odchod ---
  vstup() {
    if (this.sleva) { this.vAkci = vyber(Object.keys(REGALY).slice(0, 7).flatMap((r) => REGALY[r].zbozi)); this.s.ui.hlaska(this.sleva.oznam.replace('{co}', ZBOZI[this.vAkci].jmeno).replace('{kolik}', String(this.zaKolik(this.vAkci))), 6); }
    this.kosik = null; this.zaplaceno = false; this.s.postava.drzak.add(this.vRuce); this.zmena(); const h = this.s.hodina(); this.s.bublina(this.pokladni, h < 7 || h >= 20 ? this.o.noc : vyber(this.o.pokladni.hlasky), 4.5);
  }
  smiVen(odejdi: () => void) {
    if (!this.kosik?.length) return true;
    this.s.rozhovor.rekni(T.nezaplacenoKdo, T.nezaplacenoText, [{ text: T.jdeKPokladne, udelej: () => this.s.rozhovor.zavri() }, { text: T.vsechnoVratit, udelej: () => { this.s.rozhovor.zavri(); this.s.ui.hlaska(T.nezaplaceno, 3); odejdi(); } }], 420); return false;
  }
  ven() { this.zavri(); this.kosik = null; this.zaplaceno = false; this.zmena(); $('kosik').hidden = true; this.vRuce.removeFromParent(); }
  obnov() {}
}
