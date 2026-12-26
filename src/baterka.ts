// Baterka: v noci svítí kuželem před postavu (stejné světlo jako u kola a auta). Ve tmě se od ní lesknou oči nočních koček.
import * as THREE from 'three';
import data from '../data/nastroje.json';
import { SBER } from './doplnky';
import type { SvetNastroju } from './nastroje';
import { spolecne } from './svetlo';
import { barva, dil, slep } from './tvary';
import { cink, mnau } from './zvuky';

const T = data.baterka, vyber = (a: string[]) => a[Math.floor(Math.random() * a.length)]; export const KOCKY = T.kocky;
export const modelBaterky = () => { const v = (r: number, r2: number, d: number, z: number, b: string, sviti = false) => barva(new THREE.CylinderGeometry(r, r2, d, 8).rotateX(-Math.PI / 2).translate(0, 0, z), b, sviti), g = new THREE.Group(); g.add(dil(slep(v(0.035, 0.035, 0.24, 0.02, '#c8402f'), v(0.06, 0.04, 0.09, -0.14, '#26272d'), v(0.05, 0.05, 0.015, -0.19, '#fff3cf', true)))); return g; };

export class Baterka {
  sviti = false; private kocky: { d: (typeof KOCKY)[number]; sit: THREE.Mesh; oci: THREE.Mesh; prede: number }[]; private oslni = 0; private uhel = 0;
  constructor(private s: SvetNastroju, private nasel: string[], private uloz: () => void) {
    const oko = new THREE.MeshBasicMaterial({ color: '#d8ff7a', fog: false });
    this.kocky = KOCKY.map((d) => {
      const g = SBER.kocour(), b = g.getAttribute('color').array as Uint8Array, c = parseInt(d.barva.slice(1), 16);      // zrzavý model se přebarví na barvu kočky
      for (let i = 0; i < b.length; i += 4) { const k = b[i] === 217 && b[i + 1] === 130 ? 1 : b[i] === 185 && b[i + 1] === 102 ? 0.8 : 0; if (k) b.set([(c >> 16) * k, ((c >> 8) & 255) * k, (c & 255) * k], i); }
      const sit = dil(g), oci = new THREE.Mesh(slep(...[-0.055, 0.055].map((x) => barva(new THREE.IcosahedronGeometry(0.026, 0).translate(x, 0.475, -0.325), '#ffffff'))), oko); sit.add(oci); sit.position.set(d.x, s.mapa.vyska(d.x, d.z) + 0.04, d.z); sit.scale.setScalar(1.25); sit.visible = false; s.scena.add(sit); return { d, sit, oci, prede: 0 };
    });
  }
  get noc() { const h = this.s.obloha.hodina; return h > 20.4 || h < 5; }
  // vRuce = hráč ji drží a nejede v autě
  obnov(dt: number, vRuce: boolean) {
    const { h, chodci, ui, prusvih, zvuky, vibruj } = this.s, k = h.poloha, svit = vRuce && this.sviti, R = spolecne.uReflektor.value, r = h.natoceni - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 12); this.oslni -= dt;
    const sx = -Math.sin(this.uhel), sz = -Math.cos(this.uhel); if (svit) { R.set(h.kresleni.x - sx * 1.1, h.kresleni.y + 1, h.kresleni.z - sz * 1.1, 0.5); spolecne.uReflSmer.value.set(sx, sz); }      // začátek kuželu je kousek za zády, aby bylo vidět i pod nohy
    const vKuzelu = (x: number, z: number, dal: number) => { const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz); return d < dal && (dx * sx + dz * sz) / (d || 1) > 0.86; };
    for (const q of this.kocky) {
      const d = Math.hypot(q.d.x - k.x, q.d.z - k.z), je = this.noc && d < 70; q.sit.visible = je; if (!je) continue; q.prede -= dt;
      q.oci.visible = Math.sin(performance.now() / 900 + q.d.x) > -0.93; q.oci.scale.setScalar(1); if (d < 14) { const u = Math.atan2(-(k.x - q.d.x), -(k.z - q.d.z)) - q.sit.rotation.y; q.sit.rotation.y += Math.atan2(Math.sin(u), Math.cos(u)) * Math.min(1, dt * 4); }
      if (!svit || q.prede > 0 || !vKuzelu(q.d.x, q.d.z, 7) || ui.otevreno || (d > 1 && this.s.fyzika.volno({ x: k.x, y: k.y + 0.9, z: k.z }, { x: (q.d.x - k.x) / d, y: 0, z: (q.d.z - k.z) / d }, d - 0.5) < d - 0.6)) continue;      // přes zeď se kočka nenajde
      q.prede = 25;
      if (this.nasel.includes(q.d.jmeno)) { ui.bublina(T.zase.replace('{jmeno}', q.d.jmeno), { x: q.sit.position.x, y: q.sit.position.y - 1.2, z: q.sit.position.z }); if (zvuky()) mnau(); continue; }
      this.nasel.push(q.d.jmeno); const vse = this.nasel.length === KOCKY.length, mince = T.mince + (vse ? T.bonus : 0); prusvih.vydelej(mince); this.uloz(); vibruj(40); if (zvuky()) { mnau(); setTimeout(cink, 500); }
      ui.hlaska(vse ? T.vsechny.replace('{mince}', String(mince)) : T.nasel.replace('{jmeno}', q.d.jmeno).replace('{kolik}', String(this.nasel.length)).replace('{celkem}', String(KOCKY.length)).replace('{mince}', String(mince)), 4);
    }
    if (svit && this.noc && this.oslni < 0) { const c = chodci.kolem(k.x, k.z, 5.5).find((q) => vKuzelu(q.x, q.z, 5.5) && !q.jde && q.stoji <= 0); if (c) { this.oslni = 9; c.stoji = 1.6; ui.bublina(vyber(T.oslnil), c); } }
  }
}
