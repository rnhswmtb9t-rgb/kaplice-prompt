// Jízda kola a auta. Vozidlo jsou pro fyziku dvě nápravy; každá se posouvá zvlášť, takže nikdy neprojede domem
// a sama se nakloní do kopce.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import { naHrbitove } from './hrbitov';
import type { Mapa } from './mapa';

export const DRUHY = {
  kolo: { r: 0.36, pul: 0.45, d: 0.5, max: 11.5, zpet: 2.4, zrych: 6.5, brzda: 15, zatac: 2.7, drzi: 14, smyk: 5, skok: 5.4 },
  motorka: { r: 0.38, pul: 0.43, d: 0.62, max: 22, zpet: 2.4, zrych: 11.5, brzda: 19, zatac: 2.35, drzi: 10, smyk: 4, skok: 4.2 },
  auto: { r: 0.78, pul: 0.05, d: 1.24, max: 23, zpet: 7, zrych: 9.5, brzda: 22, zatac: 1.95, drzi: 7.5, smyk: 1.2, skok: 0 },
};
export type Typ = keyof typeof DRUHY;
export interface Povely { plyn: number; zatacka: number; smyk: boolean; skok: boolean }
const TIZE = 17;

const UHYBA = [0.25, -0.25, 0.5, -0.5];      // o kolik metrů do strany se smí uhnout rohu

export class Vozidlo {
  readonly p; readonly poloha = new THREE.Vector3(); uhel = 0; v = 0; bok = 0; naZemi = true; naraz = 0; veVode = false; zaOkrajem = 0; marne = 0; draha = 0; toci = 0; letel = 0; dopad = 0; uBrany = false;
  private nap = [new THREE.Vector3(), new THREE.Vector3()]; private vy = [0, 0]; private naKolech = [true, true];
  private minula = new THREE.Vector3(); private minulyUhel = 0; private minulySklon = 0; private sklon = 0; private naklon = 0;
  readonly kde = new THREE.Vector3(); readonly otoceni = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(readonly typ: Typ, private mapa: Mapa, private fyzika: Fyzika) { this.p = { ...DRUHY[typ] }; }

  presun(x: number, z: number, uhel: number, y?: number) {
    this.uhel = this.minulyUhel = uhel; this.v = this.bok = this.toci = this.naraz = this.marne = this.letel = 0; this.vy = [0, 0];
    const s = Math.sin(uhel), c = Math.cos(uhel);
    this.nap.forEach((n, i) => { const k = (i ? 1 : -1) * this.p.d, nx = x + s * k, nz = z + c * k; n.set(nx, Math.max(y ?? -1e9, this.mapa.vyska(nx, nz)) + 0.08, nz); });
    this.poloha.addVectors(this.nap[0], this.nap[1]).multiplyScalar(0.5); this.minula.copy(this.poloha);
    this.sklon = this.minulySklon = Math.atan2(this.nap[0].y - this.nap[1].y, 2 * this.p.d); this.naklon = 0; this.dopocti(1, 0);
  }

  // Kolo jen líznulo roh domu nebo zaparkované auto a kousek vedle je volno: vozidlo se o pár centimetrů uhne a jede dál.
  private uhni(n: THREE.Vector3, d: { x: number; y: number; z: number }, m: { x: number; z: number }, jede: boolean) {
    const L = Math.hypot(d.x, d.z), p = this.p; if (!jede || L < 0.05 || m.x * d.x + m.z * d.z > L * L * 0.8) return null;
    const ux = d.x / L, uz = d.z / L, dal = Math.max(L, 0.3);
    for (const b of UHYBA) {
      const v = this.fyzika.posunNapravu(p.r, p.pul, n, { x: -uz * b, y: 0, z: ux * b }, false); if ((-v.x * uz + v.z * ux) * Math.sign(b) < Math.abs(b) * 0.9) continue;
      const t = this.fyzika.posunNapravu(p.r, p.pul, { x: n.x + v.x, y: n.y + v.y, z: n.z + v.z }, { x: ux * dal, y: 0, z: uz * dal }, false); if (t.x * ux + t.z * uz < dal * 0.95) continue;
      const kus = Math.sign(b) * Math.min(Math.abs(b), 0.15); return this.fyzika.posunNapravu(p.r, p.pul, n, { x: m.x - uz * kus, y: d.y, z: m.z + ux * kus }, false);
    }
    return null;
  }

  krok(dt: number, o: Povely) {
    const p = this.p; this.minula.copy(this.poloha); this.minulyUhel = this.uhel; this.minulySklon = this.sklon; this.naraz = 0;
    const zeme = this.mapa.vyska(this.poloha.x, this.poloha.z);
    this.veVode = this.mapa.jeVoda(this.poloha.x, this.poloha.z) && this.poloha.y < zeme + 0.8;
    const max = p.max * (this.veVode ? 0.22 : 1);

    // --- plyn a brzda ---
    if (this.naZemi) {
      if (o.plyn > 0.05) this.v += (this.v < 0 ? p.brzda : p.zrych * Math.max(-1, 1 - (this.v / (max * Math.max(0.3, o.plyn))) ** 2)) * dt;
      else if (o.plyn < -0.05) this.v = this.v > 0.4 ? this.v - p.brzda * dt : Math.max(-p.zpet, this.v - p.zrych * 0.7 * dt);
      else this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (2.2 + Math.abs(this.v) * 0.12) * dt);
      if (o.smyk) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 5 * dt);
      if (this.v > max) this.v += (max - this.v) * Math.min(1, dt * 3);
    }
    // --- zatáčení: ve vyšší rychlosti jemnější, s ruční brzdou prudší ---
    const chciTocit = -o.zatacka * p.zatac * Math.min(1, Math.abs(this.v) / 4.5) * Math.sign(this.v || 1) * (1 - 0.5 * Math.min(1, Math.abs(this.v) / p.max)) * (o.smyk ? 1.45 : 1);
    this.toci += (chciTocit - this.toci) * Math.min(1, dt * (this.naZemi ? 10 : 1.5));
    let s = Math.sin(this.uhel), c = Math.cos(this.uhel);
    let vx = -s * this.v + c * this.bok, vz = -c * this.v - s * this.bok;
    const uhel = this.uhel + this.toci * dt; s = Math.sin(uhel); c = Math.cos(uhel);
    if (this.naZemi) {                     // směr jízdy se dorovnává k předku; s ruční brzdou pomalu = smyk
      const celkem = Math.hypot(vx, vz), vpred = -vx * s - vz * c, b = (vx * c - vz * s) * Math.exp(-(o.smyk ? p.smyk : p.drzi) * dt);
      const nove = Math.sign(vpred || 1) * Math.sqrt(Math.max(0, celkem * celkem - b * b)); this.v = vpred + (nove - vpred) * 0.6; this.bok = b;
      vx = -s * this.v + c * b; vz = -c * this.v - s * b;
      if (o.skok && p.skok) this.vy = [p.skok, p.skok * 0.92];
    }
    // Za okrajem světa jde jízda ven čím dál hůř.
    const kraj = this.mapa.zaOkrajem(this.poloha.x, this.poloha.z); this.zaOkrajem = kraj.kolik;
    if (kraj.kolik > 0) { const ven = -(vx * kraj.x + vz * kraj.z); if (ven > 0) { const b = ven * Math.min(1, kraj.kolik / 22); vx += kraj.x * b; vz += kraj.z * b; } }

    // --- posun obou náprav ---
    const cx = this.poloha.x + vx * dt, cz = this.poloha.z + vz * dt, drz = Math.abs(this.v) < 5;
    let zem = 0; const pred = this.nap.map((n) => n.toArray()), puvodni = this.uhel, venku = !naHrbitove(this.poloha.x, this.poloha.z); let uhnulo = false;
    this.nap.forEach((n, i) => {
      const k = (i ? 1 : -1) * p.d; this.vy[i] = Math.max(-32, this.vy[i] - TIZE * dt);
      const d = { x: cx + s * k - n.x, y: this.vy[i] * dt, z: cz + c * k - n.z }; let m = this.fyzika.posunNapravu(p.r, p.pul, n, d, drz && this.vy[i] <= 0);
      const u = this.uhni(n, d, m, this.naZemi); if (u) { m = u; uhnulo = true; }
      n.x += m.x; n.y += m.y; n.z += m.z;
      const nahoru = this.vy[i] > 2 && !(this.typ !== 'auto' && this.v > 6 && m.naZemi && m.y > this.vy[i] * dt + 0.002);      // právě odskočil; rozjeté kolo, které skok ještě tlačí vzhůru, ale pořád nabírá odraz
      this.naKolech[i] = m.naZemi && !nahoru;
      if (this.naKolech[i]) {
        if (this.vy[i] < -7) this.dopad = Math.max(this.dopad, -this.vy[i]);
        zem++; const stoupa = Math.max(-10, Math.min(7, m.y / dt)); this.vy[i] = this.vy[i] < -1.5 ? 0 : this.vy[i] + (stoupa - this.vy[i]) * 0.22;
      } else if (m.y < this.vy[i] * dt * 0.5 && this.vy[i] > 0) this.vy[i] = 0;
      const z = this.mapa.vyska(n.x, n.z); if (n.y < z - 0.5 || !Number.isFinite(n.y)) { n.y = z + 0.1; this.vy[i] = 0; }   // pojistka proti propadnutí
    });
    // Na hřbitov se nejezdí: vozidlo se u brány zastaví. Couvnout pryč může vždycky.
    if (venku && this.nap.some((n, i) => { const k = (i ? 1 : -1) * p.r; return naHrbitove(n.x + s * k, n.z + c * k); })) { this.nap.forEach((n, i) => n.fromArray(pred[i])); this.uhel = puvodni; this.v *= -0.2; this.bok = this.toci = 0; this.vy = [0, 0]; this.uBrany = true; }
    this.letel = zem ? 0 : this.letel + dt; this.naZemi = zem > 0;
    const F = this.nap[0], R = this.nap[1], dx = F.x - R.x, dz = F.z - R.z, roztec = Math.hypot(dx, dz);
    if (roztec > p.d * 0.8) this.uhel = Math.atan2(-dx, -dz);
    this.poloha.addVectors(F, R).multiplyScalar(0.5);

    // --- náraz: rychlost se srovná podle toho, kam se vozidlo opravdu pohnulo ---
    const ax = (this.poloha.x - this.minula.x) / dt, az = (this.poloha.z - this.minula.z) / dt, ztrata = Math.hypot(vx - ax, vz - az), chtel = Math.hypot(vx, vz);
    if (uhnulo) this.v *= 0.99;
    else if (ztrata > 0.6 + chtel * 0.12) {
      s = Math.sin(this.uhel); c = Math.cos(this.uhel); this.naraz = ztrata;
      this.v = (-ax * s - az * c) * 0.95; this.bok = (ax * c - az * s) * 0.6;
      if (ztrata > 4 && Math.abs(this.v) < chtel * 0.4) this.v = -Math.sign(o.plyn || 1) * Math.min(2.5, ztrata * 0.16);        // odskočí od zdi
    }
    this.marne = Math.abs(o.plyn) > 0.4 && Math.hypot(ax, az) < 0.3 && !kraj.kolik ? this.marne + dt : 0;
    this.draha += this.v * dt;
    this.sklon = Math.atan2(F.y - R.y, 2 * p.d);
  }

  // Poloha pro kreslení mezi dvěma kroky fyziky.
  dopocti(cast: number, dt: number) {
    this.kde.lerpVectors(this.minula, this.poloha, cast);
    const du = Math.atan2(Math.sin(this.uhel - this.minulyUhel), Math.cos(this.uhel - this.minulyUhel)), uhel = this.minulyUhel + du * cast;
    let chci = 0;
    if (this.typ !== 'auto') chci = Math.max(-0.6, Math.min(0.6, this.toci * this.v * 0.055));
    else {
      const s = Math.sin(uhel), c = Math.cos(uhel), { x, y, z } = this.kde;
      if (this.naZemi && Math.abs(y - this.mapa.vyska(x, z)) < 0.5) chci = Math.atan2(this.mapa.vyska(x + c * 0.75, z - s * 0.75) - this.mapa.vyska(x - c * 0.75, z + s * 0.75), 1.5);
      chci -= Math.max(-0.09, Math.min(0.09, this.toci * this.v * 0.006));
    }
    this.naklon += (chci - this.naklon) * Math.min(1, dt * 9);
    this.otoceni.set(this.minulySklon + (this.sklon - this.minulySklon) * cast, uhel, this.naklon);
    return this.kde;
  }
}
