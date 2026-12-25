// Skryté okno pro ladění: 5× rychle klepni do levého horního rohu, nebo stiskni F3.
import type { WebGLRenderer } from 'three';

export class Ladeni {
  zapnuto = new URLSearchParams(location.search).has('ladeni'); fps = 60;
  private okno = document.getElementById('ladeni')!; private snimku = 0; private od = performance.now(); private klepnuti: number[] = [];
  constructor() {
    addEventListener('keydown', (e) => { if (e.code === 'F3') { this.zapnuto = !this.zapnuto; e.preventDefault(); } });
    addEventListener('pointerdown', (e) => {
      if (e.clientX > 90 || e.clientY > 110) return;
      const t = performance.now(); this.klepnuti = [...this.klepnuti.filter((k) => t - k < 2000), t];
      if (this.klepnuti.length >= 5) { this.zapnuto = !this.zapnuto; this.klepnuti = []; }
    }, true);
  }
  // Vrací true jednou za půl vteřiny, když je nové číslo FPS.
  obnov(r: WebGLRenderer, p: { x: number; y: number; z: number }): boolean {
    this.snimku++;
    const t = performance.now(); if (t - this.od < 500) return false;
    this.fps = this.snimku * 1000 / (t - this.od); this.snimku = 0; this.od = t;
    this.okno.hidden = !this.zapnuto;
    if (this.zapnuto) this.okno.textContent = `FPS ${this.fps.toFixed(0)}\nvolání ${r.info.render.calls}\ntrojúhelníky ${(r.info.render.triangles / 1000).toFixed(0)} tis.\nx ${p.x.toFixed(1)}  z ${p.z.toFixed(1)}  výška ${p.y.toFixed(1)}\nostrost ${r.getPixelRatio().toFixed(2)}`;
    return true;
  }
}
