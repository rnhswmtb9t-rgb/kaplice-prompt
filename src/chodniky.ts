// Mapa chodníků po metru (vyrábí ji nastroje/chodniky.mjs) a hledání cesty po ní. Podle ní chodí lidé po městě.
import adresa from '../data/chodniky.mapa?url';

const OKNO = 144, CENA = [0, 1, 2.6, 8];      // cena jednoho metru: chodník a přechod, krajnice, silnice. Silnice je drahá, tak se přechází napříč a radši po přechodu.
const R2 = Math.SQRT2, SMERY = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, R2], [1, -1, R2], [-1, 1, R2], [-1, -1, R2]];
export interface Bod { x: number; z: number }

export class Chodniky {
  private x0: number; private z0: number; private w: number; private h: number; private data: Uint8Array;
  private g = new Float32Array(OKNO * OKNO); private odkud = new Int32Array(OKNO * OKNO); private hal: number[] = []; private f = new Float32Array(OKNO * OKNO);
  constructor(b: ArrayBuffer) { const d = new DataView(b); this.x0 = d.getInt32(0, true); this.z0 = d.getInt32(4, true); this.w = d.getInt32(8, true); this.h = d.getInt32(12, true); this.data = new Uint8Array(b, 16); }
  static async nacti() { const o = await fetch(adresa); if (!o.ok || !o.body) throw new Error('Mapa chodníků se nestáhla'); return new Chodniky(await new Response(o.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }

  // 0 = sem ne, 1 = chodník nebo přechod, 2 = krajnice, 3 = silnice
  co(x: number, z: number) { return this.bunka(Math.floor(x - this.x0), Math.floor(z - this.z0)); }
  private bunka(a: number, b: number) { if (a < 0 || b < 0 || a >= this.w || b >= this.h) return 0; const i = b * this.w + a; return (this.data[i >> 2] >> ((i & 3) * 2)) & 3; }
  // Náhodné místo na chodníku mezi vzdálenostmi od a do. Když žádné nenajde, vrátí null (v polích nikdo není).
  nahodne(x: number, z: number, od: number, dal: number, pokusu = 24): Bod | null {
    for (let i = 0; i < pokusu; i++) { const u = Math.random() * Math.PI * 2, d = Math.sqrt(od * od + Math.random() * (dal * dal - od * od)), a = Math.floor(x + Math.cos(u) * d) + 0.5, b = Math.floor(z + Math.sin(u) * d) + 0.5; if (this.co(a, b) === 1) return { x: a, z: b }; }
    return null;
  }
  private nejblizsi(a: number, b: number) { for (let r = 0; r < 9; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && this.bunka(a + i, b + j)) return [a + i, b + j]; return null; }

  // Cesta z místa na místo (postup A*). Prázdná = nejde to, nebo by se muselo moc po silnici.
  cesta(od: Bod, kam: Bod): Bod[] {
    const s = this.nejblizsi(Math.floor(od.x - this.x0), Math.floor(od.z - this.z0)), c = this.nejblizsi(Math.floor(kam.x - this.x0), Math.floor(kam.z - this.z0)); if (!s || !c) return [];
    const rx = Math.round((s[0] + c[0] - OKNO) / 2), rz = Math.round((s[1] + c[1] - OKNO) / 2), k = (q: number[]) => (q[1] - rz) * OKNO + q[0] - rx, zac = k(s), kon = k(c), cx = c[0] - rx, cz = c[1] - rz; if ([s, c].some((q) => q[0] < rx + 1 || q[1] < rz + 1 || q[0] > rx + OKNO - 2 || q[1] > rz + OKNO - 2)) return [];
    const { g, f, odkud, hal } = this; g.fill(Infinity); hal.length = 0; g[zac] = 0; f[zac] = 0; odkud[zac] = -1; hal.push(zac); let nasel = false;
    for (let krok = 0; hal.length && krok < 9000; krok++) {
      const i = this.vyndej(); if (i === kon) { nasel = true; break; } const x = i % OKNO, z = (i - x) / OKNO; if (x < 1 || z < 1 || x > OKNO - 2 || z > OKNO - 2) continue;
      for (const [dx, dz, d] of SMERY) {
        const t = this.bunka(rx + x + dx, rz + z + dz); if (!t || (d > 1 && (!this.bunka(rx + x + dx, rz + z) || !this.bunka(rx + x, rz + z + dz)))) continue;
        const n = g[i] + d * (CENA[t] + (t === 1 && this.uSilnice(rx + x + dx, rz + z + dz) ? 0.35 : 0)), j = i + dx + dz * OKNO; if (n >= g[j] - 1e-4) continue; g[j] = n; odkud[j] = i; f[j] = n + Math.hypot(x + dx - cx, z + dz - cz); this.vloz(j);
      }
    }
    if (!nasel) return []; const p: Bod[] = [], ceny: number[] = []; for (let i = kon; i >= 0; i = odkud[i]) { p.unshift({ x: rx + i % OKNO + this.x0 + 0.5, z: rz + Math.floor(i / OKNO) + this.z0 + 0.5 }); ceny.unshift(g[i]); }
    // Schodovité zatáčky se narovnají, kde to jde stejnou cenou i přímo.
    const ven = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = Math.min(p.length - 1, i + 30); while (j > i + 1 && this.primo(p[i], p[j]) > ceny[j] - ceny[i] + 0.4) j--; ven.push(p[j]); i = j; }
    return ven;
  }
  private uSilnice(a: number, b: number) { return this.bunka(a + 1, b) === 3 || this.bunka(a - 1, b) === 3 || this.bunka(a, b + 1) === 3 || this.bunka(a, b - 1) === 3; }
  private primo(a: Bod, b: Bod) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d * 2); let c = 0; for (let i = 0; i <= n; i++) { const t = this.co(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (!t) return Infinity; c += CENA[t] * d / (n + 1); } return c; }
  // halda: nejlevnější místo je vždycky první
  private vloz(j: number) { const { hal: H, f } = this; let i = H.push(j) - 1; while (i) { const r = (i - 1) >> 1; if (f[H[r]] <= f[j]) break; H[i] = H[r]; i = r; } H[i] = j; }
  private vyndej() { const { hal: H, f } = this, prvni = H[0], j = H.pop()!; if (!H.length) return prvni; let i = 0; for (;;) { let d = i * 2 + 1; if (d >= H.length) break; if (d + 1 < H.length && f[H[d + 1]] < f[H[d]]) d++; if (f[H[d]] >= f[j]) break; H[i] = H[d]; i = d; } H[i] = j; return prvni; }
}
