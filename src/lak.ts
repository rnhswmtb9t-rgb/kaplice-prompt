// Barva hráčova auta a motorky z BAREV A OMÍTEK. Pamatuje se v telefonu.
import type { Jizda } from './jizda';
import type { Pamet } from './pamet';
import { modelMotorky } from './stroje';
import { modelAuta } from './tvary';

export type CoLakovat = 'auto' | 'motorka';
export const PUVODNI: Record<CoLakovat, string> = { auto: '#4d97b8', motorka: '#f07f1a' };
export class Lak {
  barvy: Record<CoLakovat, string>;
  constructor(private pamet: Pamet, private jizda: Jizda) {
    const u = pamet.vem<Partial<Record<CoLakovat, string>>>('lak', {}), dobra = (b: unknown, z: string) => (typeof b === 'string' && /^#[0-9a-f]{6}$/i.test(b) ? b : z); this.barvy = { auto: dobra(u.auto, PUVODNI.auto), motorka: dobra(u.motorka, PUVODNI.motorka) };
    for (const co of ['auto', 'motorka'] as const) if (this.barvy[co] !== PUVODNI[co]) this.nasad(co);
  }
  zmen(co: CoLakovat, barva: string) { this.barvy[co] = barva; this.pamet.dej('lak', this.barvy); this.nasad(co); }
  // Nový model převezme místo starého. Co na autě viselo navíc (stín pod podvozkem), přejde s ním.
  private nasad(co: CoLakovat) {
    const v = this.jizda.vozy.find((q) => q.typ === co)!, stary = v.model, novy = co === 'auto' ? modelAuta(this.barvy.auto) : modelMotorky(this.barvy.motorka), rodic = stary.skupina.parent; if (co === 'auto') novy.skupina.add(this.jizda.stin);
    novy.skupina.position.copy(stary.skupina.position); novy.skupina.quaternion.copy(stary.skupina.quaternion); novy.skupina.visible = stary.skupina.visible; stary.skupina.removeFromParent(); stary.skupina.traverse((o) => (o as { geometry?: { dispose(): void } }).geometry?.dispose()); rodic?.add(novy.skupina); v.model = novy;
  }
}
