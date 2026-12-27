// ZELENÝ STŘIH: vlevo matcha bar, vpravo holičství. Texty a nabídka jsou v data/strih.json, výběr účesu je v satnik.ts.
import * as THREE from 'three';
import data from '../data/strih.json';
import type { Fyzika } from './fyzika';
import { koule, tvarNapoje, valec, type Polozka } from './napoje';
import { Podnik, type Sedatko } from './podnik';
import { PATRO, Pokoj, type Nekdo } from './pokoj';
import { BILA, DREVO, kotouc, kreslo, lahvicky, LATKA, TMAVA, ZELENA, zrcadlo } from './strih-pokojik';
import { barva, dil, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { nuzky, svist } from './zvuky';

const T = data.texty, S = data.strih, NABIDKA = data.nabidka as Polozka[], vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const KRESLO: Sedatko = { x: 2.9, z: -2.35, u: 0, y: 0.08, kam: { x: 2.9, y: 0, z: -1.05 } }, TRVA = 5.2, OTOCKA = 3.9, CHLUPU = 26;

const stolek = () => slep(kotouc(0.44, 0.045, 0, 0.71, 0, DREVO), valec(0.035, 0.035, 0.7, 0.02, BILA, 7), valec(0.23, 0.26, 0.03, 0, BILA), kotouc(0.05, 0.1, 0.24, 0.755, -0.2, BILA, 8), koule(0.07, 0.24, 0.9, -0.2, '#7fa65c'));
const zidle = () => slep(kvadr(0.44, 0.05, 0.42, 0, 0.46, 0, DREVO), kvadr(0.4, 0.04, 0.38, 0, 0.5, 0, ZELENA), ...[0.7, 0.87].map((y) => kvadr(0.44, 0.09, 0.04, 0, y, 0.2, DREVO)), ...[-0.19, 0.19].flatMap((x) => [kvadr(0.04, 0.92, 0.04, x, 0.46, 0.2, BILA), kvadr(0.04, 0.46, 0.04, x, 0.23, -0.18, BILA)]));
const kytka = (v = 1) => slep(valec(0.24, 0.18, 0.4, 0, BILA, 10), kotouc(0.21, 0.02, 0, 0.38, 0, '#5a4636'), ...Array.from({ length: 11 }, (_, i) => barva(new THREE.ConeGeometry(0.1, 0.9 * v, 4).translate(0, 0.45 * v, 0).rotateX(0.18 + (i % 4) * 0.16).rotateY(i * 0.68).translate(0, 0.36, 0), ['#7fa65c', '#6a9150', '#94b86c'][i % 3])));
const lampa = () => slep(tyc([0, 3.1, 0], [0, 2.45, 0], 0.012, TMAVA), barva(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, 1.7).scale(1, 0.8, 1).translate(0, 2.28, 0), DREVO), koule(0.1, 0, 2.24, 0, '#fff3cf'));
const pohovka = () => slep(kvadr(2, 0.16, 0.8, 0, 0.36, 0, LATKA), kvadr(2, 0.5, 0.18, 0, 0.68, 0.33, LATKA), kvadr(2.1, 0.08, 0.86, 0, 0.24, 0, DREVO), ...[-0.95, 0.95].flatMap((x) => [-0.32, 0.32].map((z) => kvadr(0.07, 0.24, 0.07, x, 0.12, z, DREVO))), kvadr(0.4, 0.34, 0.13, -0.68, 0.64, 0.16, '#f3e3c2'), kvadr(0.38, 0.32, 0.13, 0.7, 0.64, 0.16, '#e9b7a5'));
const slehac = () => slep(kvadr(0.62, 0.42, 0.42, 0, 0.21, 0, BILA), kvadr(0.66, 0.06, 0.46, 0, 0.44, 0, ZELENA), kvadr(0.5, 0.03, 0.26, 0, 0.05, 0.2, '#c9ccca'), ...[-0.14, 0.14].map((x) => kotouc(0.05, 0.08, x, 0.07, 0.22, x < 0 ? '#8fb552' : BILA, 9)));
// Robotický vysavač s knírem
const fousek = () => slep(kotouc(0.24, 0.1, 0, 0.03, 0, BILA, 18), kotouc(0.1, 0.03, 0, 0.13, 0, ZELENA, 12), ...[-0.07, 0.07].map((x) => koule(0.028, x, 0.15, -0.17, '#26272d')), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.12, 0.035, 0.03).rotateZ(s * -0.25).translate(s * 0.055, 0.08, -0.245), '#4a3225')));

export class Strih extends Podnik {
  readonly pokoj: Pokoj; private obsluha: Nekdo; private holic: Nekdo; private rec = { cas: 8, ktera: 0, veta: 0 }; private robot = dil(fousek()); private robotCas = 14;
  private krest = dil(kreslo()); private stoji: { t: number; cvak: number; prvni: boolean; rekl: number } | null = null;
  private chlupy = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 0.1), new THREE.MeshLambertMaterial(), CHLUPU); private pada = Array.from({ length: CHLUPU }, () => ({ x: 0, y: -1, z: 0, vx: 0, vz: 0, vy: 0 }));
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, NABIDKA); this.lista = '#5f8f55';
    const p = this.pokoj = new Pokoj(data.dvere, 13, 8.6, -0.4, { podlaha: '#ead7b4', spara: '#d2ba90', stena: BILA, pas: '#d3dfc2', pozadi: '#dfe8d2' }, { dlazdice: 0.5, svetla: ['#ffffff', 1.5, '#ffffff', '#d5dcc8', 2.35] });
    // Matcha bar: pult s lamelami, vitrína se zákusky, police s hrnky a plechovkami
    p.dej(slep(kvadr(4.6, 0.95, 0.7, 0, 0.48, 0, BILA), kvadr(4.7, 0.06, 0.8, 0, 0.98, 0, DREVO), ...Array.from({ length: 23 }, (_, i) => kvadr(0.1, 0.86, 0.04, -2.2 + i * 0.2, 0.47, 0.36, i % 4 === 3 ? ZELENA : DREVO)), kvadr(1.5, 0.03, 0.46, 1.3, 1.29, 0, '#dcecef'), ...[0.56, 2.04].map((x) => kvadr(0.02, 0.28, 0.46, x, 1.15, 0, '#dcecef')), ...[0.85, 1.3, 1.75].map((x, i) => tvarNapoje(NABIDKA[i % 2 ? 5 : 4]).translate(x, 1.02, 0)), slehac().translate(-1.55, 1.01, -0.05), tvarNapoje(NABIDKA[0]).translate(-0.75, 1.01, 0.1), tvarNapoje(NABIDKA[2]).translate(-0.5, 1.01, -0.02)), -3.9, -2.3, 0, [4.7, 1.3, 0.8]);
    p.dej(slep(kvadr(4.4, 0.9, 0.5, 0, 0.45, 0, BILA), kvadr(4.5, 0.05, 0.54, 0, 0.92, 0, DREVO), ...lahvicky(9, 1.6).map((g) => g.translate(-1.2, 0.95, 0)), ...[1.6, 2.1].flatMap((y, r) => [kvadr(3.9, 0.05, 0.28, 0, y, -0.1, DREVO), ...Array.from({ length: 11 }, (_, i) => ((i + r) % 4 === 3 ? slep(kotouc(0.07, 0.1, 0, y + 0.03, -0.1, BILA, 8), koule(0.12, 0, y + 0.2, -0.1, '#7fa65c')) : valec(0.065, 0.055, 0.13, y + 0.03, [ZELENA, BILA, '#e9c7b8', '#5f8f55'][(i * 3 + r) % 4], 9).translate(0, 0, -0.1)).translate(-1.75 + i * 0.35, 0, 0))])), -3.9, -4, 0, [4.4, 1.4, 0.6]);
    p.napis('MATCHA', -3.9, 2.62, -4.26, 2.2, 0.5, BILA, '#5f8f55'); p.napis('HOLIČ', 4, 2.75, -4.26, 1.7, 0.42, BILA, '#5f8f55'); p.napis('ČAJ NAHORU,\nVLASY DOLŮ', 6.46, 2.2, 1.3, 1.9, 0.85, '#5f8f55', '#fbf8f0', -Math.PI / 2);
    // Dřevěná stěna z latí mezi barem a holičem
    p.dej(slep(...Array.from({ length: 9 }, (_, i) => kvadr(0.05, 2.2, 0.09, 0, 1.1, -1.05 + i * 0.26, DREVO)), kvadr(0.12, 0.06, 2.3, 0, 2.22, 0, DREVO), kvadr(0.3, 0.4, 2.3, 0, 0.2, 0, BILA), ...Array.from({ length: 8 }, (_, i) => koule(0.15, (i % 2 ? 0.05 : -0.05), 0.48, -0.98 + i * 0.28, ['#7fa65c', '#94b86c', '#6a9150'][i % 3]))), 1.15, -3.1, 0, [0.32, 2.2, 2.4]);
    // Holičství: světlá dlažba, zrcadla, police, dvě křesla
    p.dej(slep(kvadr(5.1, 0.012, 4, 0, 0.006, 0, '#f1efe7'), ...Array.from({ length: 60 }, (_, i) => kvadr(0.09, 0.004, 0.07, -2.4 + ((i * 37) % 97) / 97 * 4.8, 0.014, -1.85 + ((i * 53) % 89) / 89 * 3.7, ['#cfdcbc', '#e9c7b8', '#d2ba90'][i % 3]))), 3.9, -2.25);
    for (const x of [2.9, 5.1]) p.dej(zrcadlo().translate(0, 1.72, 0), x, -4.24);
    p.dej(slep(kvadr(4.6, 0.08, 0.4, 0, 0.88, 0, DREVO), ...[-1.7, 0, 1.7].map((x) => kvadr(0.5, 0.84, 0.36, x, 0.42, 0, BILA)), ...lahvicky(6, 1).map((g) => g.translate(0, 0.92, 0)), ...lahvicky(3, 0.5).map((g) => g.translate(-1.95, 0.92, 0)), ...lahvicky(3, 0.5).map((g) => g.translate(1.95, 0.92, 0))), 4, -4.05, 0, [4.6, 1, 0.5]);
    p.dej(kreslo(), 5.1, -2.35, 0, [0.8, 1.2, 0.8]); this.krest.position.set(KRESLO.x, 0.012, KRESLO.z); p.skupina.add(this.krest); p.zed(KRESLO.x, KRESLO.z, 0.8, 1.2, 0.8);
    p.dej(slep(kvadr(0.5, 0.7, 0.36, 0, 0.42, 0, BILA), ...[0.2, 0.42, 0.64].map((y) => kvadr(0.46, 0.02, 0.38, 0, y, 0, ZELENA)), ...lahvicky(3, 0.4).map((g) => g.translate(0, 0.78, 0))), 6.1, -3.1, 0, [0.5, 1, 0.4]);
    // Stolky, čekací pohovka, květiny a lampy
    const stul = (x: number, z: number, u0: number) => { p.dej(stolek(), x, z, 0, [0.7, 0.75, 0.7]); for (const u of [u0, u0 + Math.PI]) { const zx = x + Math.sin(u) * 0.86, zz = z + Math.cos(u) * 0.86; p.dej(zidle(), zx, zz, u, [0.4, 0.5, 0.4]); this.sedatko({ x: zx, z: zz, u, stul: { x: x + Math.sin(u) * 0.2, z: z + Math.cos(u) * 0.2, y: 0.755 } }); } };
    stul(-4.7, 0.5, Math.PI / 2); stul(-4.4, 2.7, Math.PI / 2); stul(-2.1, 1.3, Math.PI / 2);
    p.dej(pohovka(), 3.9, 3.6, 0, [2.1, 1, 0.9]); p.dej(slep(kotouc(0.42, 0.05, 0, 0.36, 0, DREVO), valec(0.05, 0.05, 0.36, 0, BILA, 7), kvadr(0.3, 0.015, 0.22, 0.05, 0.42, 0, '#e9b7a5').rotateY(0.3), kvadr(0.3, 0.015, 0.22, -0.02, 0.436, 0.03, '#a9c08a')), 3.9, 2.35, 0, [0.7, 0.4, 0.7]); for (const x of [3.4, 4.4]) this.sedatko({ x, z: 3.45, u: 0, stul: { x: 3.9 + (x - 3.9) * 0.4, z: 2.45, y: 0.41 } });
    for (const [x, z, v] of [[-6, -0.9, 1.2], [-6, 3.8, 1], [6, 3.7, 1.2], [0.6, -3.9, 1], [6, 0.2, 0.8]]) p.dej(kytka(v), x, z, x, [0.45, 1, 0.45]);
    for (const [x, z] of [[-5, -2.3], [-3.9, -2.3], [-2.8, -2.3], [2.9, -2.6], [5.1, -2.6]]) p.dej(lampa(), x, z);
    p.dej(slep(...[-1.4, 1].map((z) => slep(kvadr(0.04, 1.7, 2, 0, 1.8, z, BILA), kvadr(0.05, 1.55, 0.9, 0.005, 1.8, z - 0.48, '#cbe6ec'), kvadr(0.05, 1.55, 0.9, 0.005, 1.8, z + 0.48, '#cbe6ec'), kvadr(0.24, 0.05, 2.1, 0.1, 0.94, z, DREVO), ...[-0.6, 0.6].map((d) => slep(kotouc(0.08, 0.13, 0.12, 0.965, z + d, BILA, 9), koule(0.13, 0.12, 1.2, z + d, '#7fa65c')))))), -6.48, 1.2);
    p.dej(slep(kvadr(1.9, 0.02, 1.2, 0, 0.01, 0, '#cfdcbc'), kvadr(1.7, 0.024, 1, 0, 0.012, 0, '#f3ead2')), 3.9, 2.4);

    this.obsluha = p.clovek(data.obsluha, -3.7, -3.15, Math.PI); p.misto(-3.9, -1.4, 1, T.objednat, () => this.nabidka()); p.mista.at(-1)!.w = 3.8;
    this.holic = p.clovek(data.holic, 3.78, -2.15, Math.PI); this.holic.dal = 1; p.misto(KRESLO.x, -1.45, 1.05, () => (this.stoji ? null : S.misto), () => this.ostrihat());
    const host = (i: number, x: number, z: number, u: number, dal = 1) => { const n = p.clovek(data.hoste[i], x, z, u); n.f.sedi = true; n.dal = dal; const m = p.mista.findIndex((q) => Math.hypot(q.x - x, q.z - z) < 0.3); if (m >= 0) p.mista.splice(m, 1); };
    host(0, 5.1, -2.35, 0); host(1, -5.56, 0.5, -Math.PI / 2); host(2, -3.54, 2.7, Math.PI / 2);
    p.dej(slep(kvadr(0.36, 0.02, 0.26, 0, 0.77, 0, '#c9ccca'), barva(new THREE.BoxGeometry(0.36, 0.25, 0.02).rotateX(-0.25).translate(0, 0.89, -0.16), '#c9ccca'), kvadr(0.06, 0.06, 0.012, 0, 0.9, -0.177, ZELENA)), -4.85, 0.5, -Math.PI / 2); p.dej(tvarNapoje(NABIDKA[2], 1).translate(0, 0.755, 0), -4.3, 2.72);
    p.hotovo(fyzika);
    this.robot.castShadow = false; p.skupina.add(this.robot); this.chlupy.frustumCulled = false; this.chlupy.visible = false; p.skupina.add(this.chlupy);
  }

  // --- stříhání ---
  private ostrihat() {
    if (this.ma) { this.s.ui.hlaska(T.mam, 3); return; } const holic = this.s.holic(), prvni = !holic.strihu; this.sedni(KRESLO);
    holic.uHolice((ano) => {
      if (!ano) { this.vstan(); this.s.bublina(this.holic, vyber(S.rozmyslel), 3.5); return; }
      this.stoji = { t: 0, cvak: 0, prvni, rekl: 0 }; this.chlupy.visible = true; for (const c of this.pada) c.y = -1; this.s.bublina(this.holic, vyber(S.zacatek), 2.2);
    });
    this.barvaVlasu = holic.vzhled.strih === 'plesata' ? holic.vzhled.kuze : holic.vzhled.vlasy;
  }
  private barvaVlasu = '#5a3a26'; private oznam: { za: number; text: string } | null = null;      // zpráva, která počká, až holič domluví
  private strihej(dt: number) {
    const q = this.stoji!, { s } = this, holic = s.holic(), f = this.holic.f; q.t += dt;
    if (q.t < OTOCKA) {
      if ((q.cvak -= dt) < 0) { q.cvak = 0.34; if (s.zvuky()) nuzky(); if (!this.holic.f.gesto) f.zahraj({ typ: 'mavani', t: 0.2 }); for (let i = 0; i < 4; i++) { const c = this.pada.find((h) => h.y < 0); if (!c) break; const a = Math.random() * 6.28; Object.assign(c, { x: KRESLO.x + Math.sin(a) * 0.22, y: 1.5 + Math.random() * 0.25, z: KRESLO.z + Math.cos(a) * 0.22, vx: Math.sin(a) * 0.35, vz: Math.cos(a) * 0.35, vy: 0.4 }); } }
      if (q.t > OTOCKA * 0.55 && q.rekl < 1) { q.rekl = 1; holic.plast(false); s.bublina(this.holic, vyber(S.behem), 2); }
    } else if (q.rekl < 2) { q.rekl = 2; f.postava.gesto = null; if (s.zvuky()) svist(); }
    // Křeslo se na konci otočí, aby byl účes vidět
    const k = Math.max(0, Math.min(1, (q.t - OTOCKA) / 0.9)), u = Math.PI * k * k * (3 - 2 * k); this.krest.rotation.y = u; this.sedi = { ...KRESLO, u }; s.h.natoceni = u;
    if (q.t > TRVA) { this.stoji = null; holic.hotovo(); s.bublina(this.holic, vyber(S.konec), 4); this.oznam = { za: 4.2, text: q.prvni ? S.prvni : S.hlaska }; s.vibruj(30); }
  }
  private kresliChlupy(dt: number) {
    if (!this.chlupy.visible) return; const m = new THREE.Object3D(), barvy = new THREE.Color(this.barvaVlasu); let zije = false;
    this.pada.forEach((c, i) => { if (c.y >= 0) { zije = true; if (c.y > 0.03) { c.vy -= dt * 4; c.y = Math.max(0.03, c.y + Math.max(-1.6, c.vy) * dt); c.x += c.vx * dt; c.z += c.vz * dt; } else if (!this.stoji && (c.y -= dt * 0.012) < 0.005) c.y = -1; } m.position.set(c.x, c.y, c.z); m.rotation.set(c.y * 5, i, c.y * 7); m.scale.setScalar(c.y < 0 ? 0 : 1); m.updateMatrix(); this.chlupy.setMatrixAt(i, m.matrix); this.chlupy.setColorAt(i, barvy); });
    this.chlupy.instanceMatrix.needsUpdate = true; this.chlupy.instanceColor!.needsUpdate = true; if (!zije && !this.stoji) this.chlupy.visible = false;
  }

  get zaneprazdnen() { return this.otevreno || !!this.stoji; }
  vstan() { super.vstan(); this.krest.rotation.y = 0; }
  vstup() { const h = this.s.hodina(); this.rec = { cas: 8, ktera: Math.floor(Math.random() * data.reci.length), veta: 0 }; this.s.bublina(this.obsluha, h < 7 || h >= 20 ? data.noc : vyber(data.obsluha.hlasky), 4.5); }
  ven() { this.oznam = null; if (this.stoji) { this.stoji = null; this.s.holic().hotovo(); } this.krest.rotation.y = 0; super.ven(); }
  obnov(dt: number) {
    if (this.stoji) this.strihej(dt); this.kresliChlupy(dt); if (this.oznam && (this.oznam.za -= dt) < 0) { this.s.ui.hlaska(this.oznam.text, 5); this.oznam = null; } super.obnov(dt); const { h, ui } = this.s, { stred } = this.pokoj;
    // Fousek jezdí kolem dokola mezi stolky a holičem a uhýbá před nohama
    const a = this.t * 0.35, x = 1.15 + Math.sin(a) * 1.15, z = 0.75 + Math.sin(a * 2) * 0.75, b = a + 0.02, dx = Math.sin(b) * 1.15 - Math.sin(a) * 1.15, dz = Math.sin(b * 2) * 0.75 - Math.sin(a * 2) * 0.75; this.robot.position.set(x, 0, z); this.robot.rotation.y = Math.atan2(-dx, -dz);
    const blizko = Math.hypot(h.poloha.x - stred.x - x, h.poloha.z - stred.z - z) < 1.1; if ((this.robotCas -= dt) < 0 && blizko && !this.stoji) { this.robotCas = 16; ui.bublina(vyber(data.robot), new THREE.Vector3(stred.x + x, PATRO - 1.1, stred.z + z), 3.5); }
    // Majda a Fáďa si povídají přes celou místnost
    if (!this.stoji && !this.otevreno && (this.rec.cas -= dt) < 0) { const d = data.reci[this.rec.ktera % data.reci.length]; if (this.rec.veta >= d.length) this.rec = { cas: 11, ktera: this.rec.ktera + 1, veta: 0 }; else { ui.bublina(d[this.rec.veta], (this.rec.veta % 2 ? this.holic : this.obsluha).f.kde, 3); this.rec.veta++; this.rec.cas = 3.3; } }
  }
}
