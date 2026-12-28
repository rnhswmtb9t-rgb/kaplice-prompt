// Úpravy hráčova kola z KŘÍŽKU: barva rámu, blatníky, košík, zvonek a vlaječka. Pamatuje se v telefonu.
import type { Chodci } from './chodci';
import type { Jizda } from './jizda';
import type { Pamet } from './pamet';
import { modelKola } from './stroje';
import { zvonek } from './zvuky';

export interface Vybava { ram: string; dily: string[] }
export const DILY = ['blatniky', 'kosik', 'zvonek', 'vlajka'];
export class UpravaKola {
  vybava: Vybava; private ticho = 0;
  constructor(private pamet: Pamet, private jizda: Jizda) {
    const u = pamet.vem<Partial<Vybava>>('kolo', {}); this.vybava = { ram: typeof u.ram === 'string' && /^#[0-9a-f]{6}$/i.test(u.ram) ? u.ram : '#d8483a', dily: Array.isArray(u.dily) ? DILY.filter((d) => u.dily!.includes(d)) : [] };
    if (u.ram || this.vybava.dily.length) this.nasad();
  }
  zmen(z: Partial<Vybava>) { Object.assign(this.vybava, z); this.pamet.dej('kolo', this.vybava); this.nasad(); }
  // Starý model kola se ve scéně vymění za nový na stejném místě.
  private nasad() {
    const k = this.jizda.vozy.find((v) => v.typ === 'kolo')!, stary = k.model, novy = modelKola(this.vybava.ram, this.vybava.dily), rodic = stary.skupina.parent; novy.skupina.position.copy(stary.skupina.position); novy.skupina.quaternion.copy(stary.skupina.quaternion); novy.skupina.visible = stary.skupina.visible;
    stary.skupina.removeFromParent(); stary.skupina.traverse((o) => (o as { geometry?: { dispose(): void } }).geometry?.dispose()); rodic?.add(novy.skupina); k.model = novy;
  }
  // Kdo má zvonek, cinkne na lidi před sebou sám od sebe.
  obnov(dt: number, chodci: Chodci, zvuky: boolean) {
    this.ticho -= dt; const v = this.jizda.aktivni; if (this.ticho > 0 || v?.typ !== 'kolo' || v.v.v < 4 || !zvuky || !this.vybava.dily.includes('zvonek')) return;
    const { x, z } = v.v.poloha, fx = -Math.sin(v.v.uhel), fz = -Math.cos(v.v.uhel); this.ticho = 0.25; if (chodci.kolem(x + fx * 5, z + fz * 5, 3.2).length) { zvonek(); this.ticho = 6; }
  }
}
