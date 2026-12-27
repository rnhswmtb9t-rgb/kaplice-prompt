// Kulička na minigolfové dráze: valí se, brzdí ji tráva a písek a od zdí se odráží pod stejným úhlem, pod jakým přiletí.
export type B2 = [number, number];
export interface Prekazka { body?: number[][]; kruh?: number[]; barva: string; kachna?: number; pohyb?: number[] }
export interface Jamka { jmeno: string; rada: string; par: number; start: number[]; jamka: number[]; obrys: number[][]; prekazky: Prekazka[]; pisek: number[][][]; voda: number[][][] }
export const MICEK = 0.17, DIRA = 0.36, NEJRYCHLEJI = 17;
const ODRAZ = 0.86, TRENI = 2.6, ODPOR = 0.34, KROK = 1 / 240;

export const uvnitr = (p: number[][], x: number, y: number) => { let je = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[i], [bx, by] = p[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) je = !je; } return je; };
// Kde je zrovna pohyblivá překážka
export const posun = (p: Prekazka, t: number): B2 => { if (!p.pohyb) return [0, 0]; const [a, b, T] = p.pohyb, s = Math.sin(t / T * Math.PI * 2); return [a * s, b * s]; };

export class Kulicka {
  x: number; y: number; vx = 0; vy = 0; t = 0; stav: 'stoji' | 'jede' | 'vjamce' | 'voda' = 'stoji'; odrazu = 0; naraz = 0; private od: B2; private zbytek = 0;
  constructor(readonly j: Jamka) { [this.x, this.y] = j.start; this.od = [this.x, this.y]; }
  // uhel ve stupních radiánu, sila 0 až 1
  odpal(uhel: number, sila: number) { this.od = [this.x, this.y]; this.vx = Math.cos(uhel) * sila * NEJRYCHLEJI; this.vy = Math.sin(uhel) * sila * NEJRYCHLEJI; this.stav = 'jede'; this.odrazu = 0; }
  zVody() { [this.x, this.y] = this.od; this.vx = this.vy = 0; this.stav = 'stoji'; }
  // Posune hru o dt. Překážky se hýbou, i když kulička stojí.
  krok(dt: number) { for (this.zbytek += dt; this.zbytek >= KROK; this.zbytek -= KROK) this.dilek(); }
  private dilek() {
    this.t += KROK; const { j } = this;
    if (this.stav === 'stoji') { for (const p of j.prekazky) if (p.pohyb) this.srazka(p); if (Math.hypot(this.vx, this.vy) > 0.3) this.stav = 'jede'; return; }
    if (this.stav !== 'jede') return; this.x += this.vx * KROK; this.y += this.vy * KROK; const v = Math.hypot(this.vx, this.vy), pisek = j.pisek.some((q) => uvnitr(q, this.x, this.y)), k = Math.max(0, v - (TRENI * (pisek ? 5 : 1) + v * ODPOR) * KROK) / (v || 1); this.vx *= k; this.vy *= k;
    this.hrany(j.obrys, 0, 0, 0, 0); for (const p of j.prekazky) this.srazka(p);
    if (j.voda.some((q) => uvnitr(q, this.x, this.y))) { this.stav = 'voda'; return; }
    // Do jamky spadne, když nejede moc rychle. Pomalou si jamka lehce přitáhne.
    const dx = j.jamka[0] - this.x, dy = j.jamka[1] - this.y, d = Math.hypot(dx, dy); if (d < DIRA && v < 8.5) { this.stav = 'vjamce'; this.x = j.jamka[0]; this.y = j.jamka[1]; this.vx = this.vy = 0; return; }
    if (d < DIRA * 1.7 && v < 3) { this.vx += dx / d * 9 * KROK; this.vy += dy / d * 9 * KROK; }
    if (v < 0.12) { this.vx = this.vy = 0; this.stav = 'stoji'; }
  }
  private srazka(p: Prekazka) {
    const [ox, oy] = posun(p, this.t); let vx = 0, vy = 0; if (p.pohyb) { const [a, b] = posun(p, this.t + 0.01); vx = (a - ox) * 100; vy = (b - oy) * 100; }
    if (p.kruh) { const [x, y, r] = p.kruh; this.odraz(this.x - x - ox, this.y - y - oy, r + MICEK, vx, vy); } else this.hrany(p.body!, ox, oy, vx, vy);
  }
  private hrany(b: number[][], ox: number, oy: number, vx: number, vy: number) {
    for (let i = 0; i < b.length; i++) { const [ax, ay] = b[i], [bx, by] = b[(i + 1) % b.length], ex = bx - ax, ey = by - ay, k = Math.max(0, Math.min(1, ((this.x - ox - ax) * ex + (this.y - oy - ay) * ey) / (ex * ex + ey * ey))); this.odraz(this.x - ox - ax - ex * k, this.y - oy - ay - ey * k, MICEK, vx, vy); }
  }
  private odraz(dx: number, dy: number, r: number, vx: number, vy: number) {
    const d = Math.hypot(dx, dy); if (d >= r || d < 1e-6) return; const nx = dx / d, ny = dy / d; this.x += nx * (r - d); this.y += ny * (r - d); const v = (this.vx - vx) * nx + (this.vy - vy) * ny; if (v >= 0) return; this.vx -= (1 + ODRAZ) * v * nx; this.vy -= (1 + ODRAZ) * v * ny; this.odrazu++; this.naraz = Math.max(this.naraz, -v);
  }
}

// Nápověda při míření: kudy kulička poletí k první zdi a kousek po odrazu.
export function drahaMireni(k: Kulicka, uhel: number): B2[] {
  const q = new Kulicka(k.j), body: B2[] = [[k.x, k.y]]; q.x = k.x; q.y = k.y; q.t = k.t; q.vx = Math.cos(uhel) * 14; q.vy = Math.sin(uhel) * 14; q.stav = 'jede'; let po = 0;
  for (let i = 0; i < 900 && po < 26 && q.stav === 'jede'; i++) { const v = q.odrazu; q.t = k.t - KROK; q.krok(KROK * 1.001); const s = Math.hypot(q.vx, q.vy) || 1; q.vx *= 14 / s; q.vy *= 14 / s; if (q.odrazu > v) { if (q.odrazu > 1) break; body.push([q.x, q.y]); } if (q.odrazu) po++; }
  body.push([q.x, q.y]); return body;
}
