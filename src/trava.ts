// Tráva a kytky kolem hráče. Sázejí se po čtvercích, jak hráč chodí, a za ním zase mizí, takže zelené je celé město a telefon to unese.
import * as THREE from 'three';
import type { Mapa } from './mapa';
import { latkaListi, TRSY, uTravaDo } from './stromy';

const KUS = 12, HUSTOTA = 2.6, NEJVIC = [9000, 1400, 1400];
type Ctverec = Float32Array[];      // pro každý druh: x, y, z, velikost, natočení

export class Trava {
  readonly skupina = new THREE.Group(); private site: THREE.Mesh<THREE.InstancedBufferGeometry>[]; private pamet = new Map<number, Ctverec>(); private minule = new THREE.Vector3(1e9); private sx = 0; private sz = 0; private chybi = false; prepocitej = true;
  constructor(private mapa: Mapa, private roste: (x: number, z: number) => boolean) {
    this.site = [TRSY.trava(), TRSY.kopretiny(), TRSY.kvetiny()].map((t, i) => {
      const g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'uv', 'color']) g.setAttribute(n, t.getAttribute(n)); g.setIndex(t.index);
      for (const [n, k] of [['misto', 4], ['uhel', 1]] as const) { const a = new THREE.InstancedBufferAttribute(new Float32Array(NEJVIC[i] * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
      g.instanceCount = 0; const s = new THREE.Mesh(g, latkaListi(2, '#7a6350').m); s.frustumCulled = false; s.receiveShadow = true; this.skupina.add(s); return s;
    });
  }
  // Náhoda se odvozuje od místa, takže je tráva pokaždé na stejném místě.
  private zasad(a: number, b: number): Ctverec {
    let s = ((a * 73856093) ^ (b * 19349663)) & 0x7ffffffe || 7; const nah = () => (s = (s * 16807) % 2147483647) / 2147483647, v: number[][] = [[], [], []], r = this.roste; nah(); nah();
    for (let i = 0; i < KUS * KUS * HUSTOTA; i++) {
      const x = (a + nah()) * KUS, z = (b + nah()) * KUS, w = nah(), u = nah() * 6.283; if (!r(x, z) || !r(x + 0.45, z) || !r(x - 0.45, z) || !r(x, z + 0.45) || !r(x, z - 0.45)) continue;
      const louka = w > 0.86 && Math.sin(x * 0.17 + 2) * Math.cos(z * 0.21) > 0.45; v[louka ? (nah() > 0.4 ? 1 : 2) : 0].push(x, this.mapa.vyska(x, z), z, louka ? 0.7 + nah() * 0.5 : 0.4 + w * w * 0.62, u);
    }
    return v.map((q) => Float32Array.from(q));
  }
  obnov(oko: THREE.Vector3, smer: THREE.Vector3, pulUhlu: number, dosah: number) {
    this.skupina.visible = dosah > 0; if (!dosah) return; uTravaDo.value = dosah;
    const d = Math.hypot(smer.x, smer.z), sx = smer.x / (d || 1), sz = smer.z / (d || 1); if (!this.prepocitej && !this.chybi && oko.distanceToSquared(this.minule) < 9 && sx * this.sx + sz * this.sz > 0.99) return;
    this.prepocitej = this.chybi = false; this.minule.copy(oko); this.sx = sx; this.sz = sz; const mez = d < 0.45 ? -2 : Math.cos(Math.min(3, (pulUhlu + 0.1) / Math.max(0.5, d))), R = Math.ceil((dosah + KUS) / KUS), a0 = Math.floor(oko.x / KUS), b0 = Math.floor(oko.z / KUS), pocty = [0, 0, 0]; let smi = 4;
    const vse: [number, number, number][] = []; for (let b = b0 - R; b <= b0 + R; b++) for (let a = a0 - R; a <= a0 + R; a++) vse.push([Math.hypot((a + 0.5) * KUS - oko.x, (b + 0.5) * KUS - oko.z), a, b]); vse.sort((p, q) => p[0] - q[0]);
    for (const [v, a, b] of vse) {
      if (v > dosah + KUS * 0.7) break; if (v > KUS * 1.3 && (((a + 0.5) * KUS - oko.x) * sx + ((b + 0.5) * KUS - oko.z) * sz) / v < mez - KUS * 0.8 / v) continue;
      const k = (a + 4000) * 10000 + b + 4000; let c = this.pamet.get(k); if (!c) { if (smi-- <= 0) { this.chybi = true; continue; } this.pamet.set(k, c = this.zasad(a, b)); }
      c.forEach((q, i) => { const g = this.site[i].geometry, M = (g.getAttribute('misto') as THREE.BufferAttribute).array, U = (g.getAttribute('uhel') as THREE.BufferAttribute).array; for (let j = 0; j < q.length && pocty[i] < NEJVIC[i]; j += 5) { const n = pocty[i]++; M[n * 4] = q[j]; M[n * 4 + 1] = q[j + 1]; M[n * 4 + 2] = q[j + 2]; M[n * 4 + 3] = q[j + 3]; U[n] = q[j + 4]; } });
    }
    this.site.forEach((s, i) => { s.geometry.instanceCount = pocty[i]; s.visible = pocty[i] > 0; for (const [n, k] of [['misto', 4], ['uhel', 1]] as const) { const t = s.geometry.getAttribute(n) as THREE.InstancedBufferAttribute; t.clearUpdateRanges(); t.addUpdateRange(0, pocty[i] * k); t.needsUpdate = true; } });
    if (this.pamet.size > 400) for (const k of this.pamet.keys()) { if (this.pamet.size <= 250) break; this.pamet.delete(k); }
  }
}
