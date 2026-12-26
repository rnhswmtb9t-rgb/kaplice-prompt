// Jezdci na motokrosu: brzdí před zatáčkou, skáčou, vyhýbají se sobě i hráči a za sebou nechávají prach.
import * as THREE from 'three';
import data from '../data/kotlina.json';
import { DELKA, krivostV, naDraze, type Misto } from './draha';
import { jezdecNaMotorce } from './motorka';
import type { Vzhled } from './postava';
import { latkaPrachu } from './prach';

interface Kdo { jmeno: string; um: number; lak: string; druha: string; obleceni: object }
interface Jezdec { kdo: Kdo; m: THREE.Mesh; s: number; o: number; chciO: number; v: number; y: number; vy: number; vzduch: number; sklon: number; naklon: number; kde: THREE.Vector3; cas: number; nej: number; d: number }
const TIZE = 15, NAPRED = 6, vyber = <T>(p: T[]) => p[Math.floor(Math.random() * p.length)];

export class Jezdci {
  readonly skupina = new THREE.Group(); readonly vsichni: Jezdec[]; nejbliz: { kde: THREE.Vector3; d: number; v: number; vzduch: boolean } | null = null;
  private prach: THREE.InstancedMesh; private obl: { x: number; y: number; z: number; t: number }[] = Array.from({ length: 48 }, () => ({ x: 0, y: -99, z: 0, t: 9 })); private kolikaty = 0; private sype = 0; private M = new THREE.Matrix4();

  constructor() {
    this.vsichni = (data.jezdci as Kdo[]).map((kdo, i) => {
      const m = jezdecNaMotorce(kdo.lak, kdo.druha, kdo.obleceni as Partial<Vzhled>), s = DELKA * (0.1 + i * 0.155), p = naDraze(s); this.skupina.add(m); m.rotation.order = 'YXZ';
      return { kdo, m, s, o: 0, chciO: (i % 3 - 1) * 1.6, v: 9, y: p.y, vy: 0, vzduch: 0, sklon: 0, naklon: 0, kde: new THREE.Vector3(p.x, p.y, p.z), cas: -1, nej: 0, d: 999 };
    });
    this.prach = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), latkaPrachu(), this.obl.length); this.prach.frustumCulled = false; this.skupina.add(this.prach); this.kresliPrach(0);
  }

  // Jak rychle se tu dá jet: podle nejbližší zatáčky, před kterou se musí stihnout zabrzdit.
  private rychlost(j: Jezdec) {
    let v = 19 * j.kdo.um; for (let d = 0; d < 34; d += 3) { const r = Math.min(19, Math.sqrt(11.5 / Math.max(0.02, Math.abs(krivostV(j.s + d))))) * j.kdo.um; v = Math.min(v, Math.sqrt(r * r + 2 * 9 * d)); } return Math.max(5, v);
  }
  // hrac = kde na dráze je hráč (nebo null)
  obnov(dt: number, oko: THREE.Vector3, hrac: { s: number; o: number; v: number } | null) {
    dt = Math.min(dt, 0.05); let nej: Jezdec | null = null; const pred = (a: number, b: number) => ((b - a + DELKA * 1.5) % DELKA) - DELKA / 2;
    for (const j of this.vsichni) {
      // Kdo je přede mnou v cestě, toho objedu. Když to nejde, přibrzdím.
      let chci = this.rychlost(j), uhyb = 0; for (const q of [...this.vsichni, hrac]) {
        if (!q || q === j) continue; const d = pred(j.s, q.s); if (d < -0.4 || d > NAPRED + j.v * 0.55 || Math.abs(q.o - j.o) > 1.5) continue; uhyb = q.o > j.chciO - 0.01 && q.o > -1.2 ? -1 : 1; if (Math.abs(q.o) > 1.2) uhyb = -Math.sign(q.o);
        if (d < 3.2 && Math.abs(q.o - j.o) < 1) chci = Math.min(chci, Math.max(3.5, q.v * 0.92));
      }
      if (uhyb) j.chciO = Math.max(-2.7, Math.min(2.7, j.chciO + uhyb * dt * 7)); else { const k = krivostV(j.s + 12), stopa = Math.abs(k) > 0.05 ? -Math.sign(k) * 1.4 : ((this.vsichni.indexOf(j) % 3) - 1) * 1.7; j.chciO += (stopa - j.chciO) * Math.min(1, dt * 0.8); }
      if (!j.vzduch) j.v += Math.max(-13 * dt, Math.min(7.5 * j.kdo.um * dt, chci - j.v)); j.o += Math.max(-3.4 * dt, Math.min(3.4 * dt, (j.chciO - j.o) * dt * 3)) * (j.vzduch ? 0.3 : 1);
      const posun = j.v * dt, sPred = j.s; j.s = (j.s + posun) % DELKA; if (j.cas >= 0) j.cas += dt; if (sPred < data.cil && j.s >= data.cil) { if (j.cas > 20 && (!j.nej || j.cas < j.nej)) j.nej = j.cas; j.cas = 0; }

      // Země pod koly: dokud ji motorka stíhá, drží se jí; když uteče pryč, letí.
      const p = naDraze(j.s, j.o), zadni = naDraze(j.s - 0.7, j.o), predni = naDraze(j.s + 0.7, j.o), sklon = Math.atan2(predni.y - zadni.y, 1.4);
      if (j.vzduch) { j.vzduch += dt; j.vy -= TIZE * dt; j.y += j.vy * dt; if (j.y <= p.y) { if (j.vzduch > 0.25) this.oblak(p, 3); j.y = p.y; j.vzduch = 0; } }
      else { const vy = (p.y - zadni.y) / 0.7 * j.v, t = 0.7 / Math.max(3, j.v); j.y = p.y; if (vy > 0.8 && p.y + vy * t - TIZE / 2 * t * t > predni.y + 0.04) { j.vzduch = 0.001; j.vy = vy; } }
      const cil = j.vzduch ? Math.atan2(j.vy * 0.5, j.v) : sklon; j.sklon += (cil - j.sklon) * Math.min(1, dt * (j.vzduch ? 4 : 14)); const k = krivostV(j.s);
      j.naklon += (Math.max(-0.75, Math.min(0.75, k * j.v * j.v * 0.055)) - j.naklon) * Math.min(1, dt * 6);
      j.kde.set(p.x, j.y, p.z); j.m.position.copy(j.kde); const kroutit = j.vzduch > 0.3 ? Math.sin((j.vzduch - 0.3) * 4) * 0.35 * j.kdo.um : 0; j.m.rotation.set(j.sklon, p.uhel - (j.chciO - j.o) * 0.08 + kroutit * 0.6, j.naklon + kroutit);
      j.d = Math.hypot(p.x - oko.x, j.y - oko.y, p.z - oko.z); j.m.visible = j.d < 330 && j.d > 3.2; j.m.castShadow = j.d < 60; if (!nej || j.d < nej.d) nej = j;
    }
    this.nejbliz = nej && { kde: nej.kde, d: nej.d, v: nej.v, vzduch: nej.vzduch > 0 };
    if ((this.sype -= dt) < 0) { this.sype = 0.09; for (const j of this.vsichni) if (!j.vzduch && j.v > 7 && j.d < 130) this.oblak(naDraze(j.s - 0.9, j.o), 1); if (hrac && hrac.v > 7) this.oblak(naDraze(hrac.s - 1, hrac.o), 1); }
    this.kresliPrach(dt);
  }
  private oblak(p: Misto, kolik: number) { for (let i = 0; i < kolik; i++) { const b = this.obl[this.kolikaty = (this.kolikaty + 1) % this.obl.length]; b.x = p.x + (Math.random() - 0.5) * 0.7; b.y = p.y + 0.15; b.z = p.z + (Math.random() - 0.5) * 0.7; b.t = 0; } }
  private kresliPrach(dt: number) {
    this.obl.forEach((b, i) => { b.t += dt; b.y += dt * 0.7; const v = b.t < 0.75 ? Math.sin(Math.min(1, b.t / 0.75) * Math.PI) * (0.16 + b.t * 0.35) : 0; this.M.makeRotationY(i).scale(new THREE.Vector3(v, v, v)).setPosition(b.x, b.y, b.z); this.prach.setMatrixAt(i, this.M); }); this.prach.instanceMatrix.needsUpdate = true;
  }
  nejKolo() { const j = this.vsichni.filter((q) => q.nej).sort((a, b) => a.nej - b.nej)[0]; return j ? { jmeno: j.kdo.jmeno, cas: j.nej } : null; }
  hlaska(pesky: boolean) { return vyber(pesky ? data.texty.pesky : data.texty.jezdci); }
}
