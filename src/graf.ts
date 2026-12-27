// Síť ulic: body po 8 metrech a kam se z nich dá jít dál. Používají ji chodci a strážník.
import pruchodnost from '../data/pruchodnost.json';
import type { Mapa } from './mapa';

const KUS = 12;
export class Graf {
  readonly n: number; readonly x: Float32Array; readonly z: Float32Array; readonly strana: Float32Array; readonly dal: number[][]; readonly puvodni: number[][]; readonly bylo: { x: Float32Array; z: Float32Array };
  private uzke = new Set<number>();        // úseky, kam se nevejde auto
  private mrizka = new Map<number, number[]>();
  private klic(x: number, z: number) { return Math.floor(x / KUS) * 4096 + Math.floor(z / KUS); }

  constructor(mapa: Mapa) {
    const u = mapa.ulice, n = this.n = u.length / 3;
    this.x = Float32Array.from({ length: n }, (_, i) => u[i * 3] / 10); this.z = Float32Array.from({ length: n }, (_, i) => -u[i * 3 + 1] / 10);
    this.strana = Float32Array.from(mapa.strany, (s) => s / 10); this.dal = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) { const k = this.klic(this.x[i], this.z[i]); let s = this.mrizka.get(k); if (!s) this.mrizka.set(k, s = []); s.push(i); }
    const spoj = (a: number, b: number) => { if (a !== b && !this.dal[a].includes(b)) { this.dal[a].push(b); this.dal[b].push(a); } };
    for (let i = 0; i + 1 < n; i++) if (u[i * 3 + 2] === u[i * 3 + 5] && this.delka(i, i + 1) < 9) spoj(i, i + 1);
    for (let i = 0; i < n; i++) for (const j of this.poblizku(this.x[i], this.z[i], 6)) if (j > i + 1) spoj(i, j);      // křižovatky
    for (const m of mapa.h.mosty) { const a = this.nejblizsi(m.od[0], -m.od[1], 14), b = this.nejblizsi(m.do[0], -m.do[1], 14); if (a >= 0 && b >= 0) spoj(a, b); }
    // Co jsme do města postavili, mapa ulic neví: zazděné úseky vyhodíme, úzké si zapamatujeme.
    this.puvodni = this.dal.map((d) => [...d]); this.bylo = { x: this.x.slice(), z: this.z.slice() }; const bod = new Map<string, number[]>(); for (let i = 0; i < n; i++) { const k = `${Math.round(this.x[i] * 10)},${Math.round(this.z[i] * 10)}`; bod.set(k, [...bod.get(k) ?? [], i]); }      // na křižovatce je bodů víc na stejném místě
    const useky = (p: number[], co: (a: number, b: number) => void) => { for (let k = 0; k + 3 < p.length; k += 4) { for (const a of bod.get(`${p[k]},${p[k + 1]}`) ?? []) for (const b of bod.get(`${p[k + 2]},${p[k + 3]}`) ?? []) co(a, b); } };
    for (let k = 0; k + 3 < pruchodnost.posun.length; k += 4) { for (const i of bod.get(`${pruchodnost.posun[k]},${pruchodnost.posun[k + 1]}`) ?? []) { this.x[i] = pruchodnost.posun[k + 2] / 10; this.z[i] = pruchodnost.posun[k + 3] / 10; } }
    useky(pruchodnost.zed, (a, b) => { this.dal[a] = this.dal[a].filter((q) => q !== b); this.dal[b] = this.dal[b].filter((q) => q !== a); });
    useky(pruchodnost.uzke, (a, b) => { this.uzke.add(a * n + b).add(b * n + a); });
  }
  delka(a: number, b: number) { return Math.hypot(this.x[a] - this.x[b], this.z[a] - this.z[b]); }
  poblizku(x: number, z: number, r: number) {
    const ven: number[] = [], k = Math.ceil(r / KUS);
    for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (const i of this.mrizka.get(this.klic(x + a * KUS, z + b * KUS)) ?? []) if (Math.hypot(this.x[i] - x, this.z[i] - z) <= r) ven.push(i);
    return ven;
  }
  nejblizsi(x: number, z: number, r = 40) {
    let nej = -1, d = Infinity;
    for (const i of this.poblizku(x, z, r)) { const q = Math.hypot(this.x[i] - x, this.z[i] - z); if (q < d) { d = q; nej = i; } }
    return nej;
  }
  // Nejbližší bod sítě, ze kterého se dá někam jít. Do polí a na kopec ulice nevedou, tam hledá dál.
  pobliz(c: { x: number; z: number }) { let nej = -1, d = Infinity; for (const r of [90, 250, 700]) { if (nej >= 0) break; for (const i of this.poblizku(c.x, c.z, r)) { const q = Math.hypot(this.x[i] - c.x, this.z[i] - c.z); if (q < d && this.dal[i].length) { d = q; nej = i; } } } return nej; }
  // Nejkratší cesta (postup A*). Když cíl nenajde včas, vrátí cestu k nejbližšímu místu, kam došel.
  cesta(od: number, kam: number, nejvic = 1500, auto = false, pesina = 1.6): number[] {
    if (od < 0 || kam < 0) return [];
    const g = new Map([[od, 0]]), z = new Map<number, number>(), hotovo = new Set<number>(), otevrene = [{ i: od, f: this.delka(od, kam) }];
    let nej = od, nejD = Infinity;
    for (let krok = 0; otevrene.length && krok < nejvic; krok++) {
      let k = 0; for (let i = 1; i < otevrene.length; i++) if (otevrene[i].f < otevrene[k].f) k = i;
      const { i } = otevrene[k]; otevrene[k] = otevrene[otevrene.length - 1]; otevrene.pop();
      if (hotovo.has(i)) continue; hotovo.add(i);
      const d = this.delka(i, kam); if (d < nejD) { nejD = d; nej = i; } if (i === kam) break;
      for (const j of this.dal[i]) { const c = g.get(i)! + this.delka(i, j) * (this.uzke.has(i * this.n + j) ? (auto ? 12 : 2) : auto && !this.strana[j] ? pesina : 1); if (c < (g.get(j) ?? Infinity)) { g.set(j, c); z.set(j, i); otevrene.push({ i: j, f: c + this.delka(j, kam) }); } }
    }
    const ven = [nej]; while (z.has(ven[0])) ven.unshift(z.get(ven[0])!);
    return ven;
  }
}
