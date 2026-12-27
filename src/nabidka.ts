// Tlačítko, které se ukáže na určitém místě ve městě (start závodu, minigolf…). Jedno pro všechna taková místa.
import type { Hrac } from './hrac';

interface Misto { x: number; z: number; r: number; text: string; udelej: () => void }
export class Nabidka {
  readonly mista: Misto[] = []; private ted: Misto | null = null; private tl = document.getElementById('nabidka-tl')!;
  constructor(private h: Hrac) { this.tl.addEventListener('pointerdown', (e) => { e.preventDefault(); this.stisk(); }); }
  stisk() { const m = this.ted; if (!m) return false; this.ted = null; this.tl.hidden = true; m.udelej(); return true; }
  obnov(volno: boolean) {
    const p = this.h.poloha, m = this.ted = volno ? this.mista.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r) ?? null : null; this.tl.hidden = !m; if (!m) return;
    if (this.tl.textContent !== m.text) this.tl.textContent = m.text; document.getElementById('mluv')!.hidden = true;
  }
}
