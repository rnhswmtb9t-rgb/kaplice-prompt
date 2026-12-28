// Zátky: úzké kouty mezi nábytkem, kam by se hráč vešel jen natěsno a pak nemohl ven, se zavřou neviditelnou překážkou.
// Místnost se rozdělí na čtverečky. Od dveří se rozlije „pohodlná cesta“ (kudy projde o kousek širší postava) a co ta širší postava cestou nezamete, to se zacpe.
import * as THREE from 'three';
import { POLOMER } from './fyzika';

const K = 0.12, VOLNE = POLOMER + 0.09, DROBNE = 0.1;      // čtvereček, jak široká je „širší postava“, skulinky užší než DROBNE nevadí

export function zatky(pevne: THREE.BufferGeometry[], s: number, h: number, dvere: number): THREE.BufferGeometry[] {
  const nx = Math.round(s / K), nz = Math.round(h / K), X = (i: number) => (i + 0.5) * s / nx - s / 2, Z = (j: number) => (j + 0.5) * h / nz - h / 2, vzd = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) vzd[j * nx + i] = Math.min(s / 2 - Math.abs(X(i)), h / 2 - Math.abs(Z(j)));
  for (const g of pevne) {
    const p = g.getAttribute('position'), r: [number, number][] = []; let y0 = 9, y1 = -9;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); y0 = Math.min(y0, p.getY(k)); y1 = Math.max(y1, p.getY(k)); if (!r.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.001)) r.push([x, z]); }
    if (y1 < 0.3 || y0 > 1.7 || r.length !== 4) continue; if (y1 < 0.9) for (let k = 0; k < p.count; k++) if (p.getY(k) > y0 + 0.01) p.setY(k, 0.9);      // na stoličku se nemá vykročit jako na schod
    const cx = (r[0][0] + r[1][0] + r[2][0] + r[3][0]) / 4, cz = (r[0][1] + r[1][1] + r[2][1] + r[3][1]) / 4; r.sort((a, b) => Math.atan2(a[1] - cz, a[0] - cx) - Math.atan2(b[1] - cz, b[0] - cx));
    const m = 0.6, xs = r.map((q) => q[0]), zs = r.map((q) => q[1]), mez = (v: number, n: number) => Math.max(0, Math.min(n - 1, v)), i0 = mez(Math.floor((Math.min(...xs) - m + s / 2) / s * nx), nx), i1 = mez(Math.ceil((Math.max(...xs) + m + s / 2) / s * nx), nx), j0 = mez(Math.floor((Math.min(...zs) - m + h / 2) / h * nz), nz), j1 = mez(Math.ceil((Math.max(...zs) + m + h / 2) / h * nz), nz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X(i), z = Z(j); let d = 9, uvnitr = true;
      for (let k = 0; k < 4; k++) { const [ax, az] = r[k], [bx, bz] = r[(k + 1) % 4], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); if (ux * (z - az) - uz * (x - ax) < 0) uvnitr = false; d = Math.min(d, Math.hypot(ax + ux * t - x, az + uz * t - z)); }
      const q = j * nx + i; vzd[q] = Math.min(vzd[q], uvnitr ? 0 : d);
    }
  }
  // Rozlití pohodlné cesty od dveří a pak ještě kousek na všechny strany
  const cesta = new Uint8Array(nx * nz), fronta: number[] = []; for (let j = nz - 1; j > nz - 14 && !fronta.length; j--) for (let o = 0; o < 6 && !fronta.length; o++) for (const z of [-o, o]) { const i = Math.round((dvere + s / 2) / s * nx) + z, q = j * nx + i; if (i >= 0 && i < nx && vzd[q] >= VOLNE) { cesta[q] = 1; fronta.push(q); break; } }
  if (!fronta.length) return [];
  for (let k = 0; k < fronta.length; k++) { const q = fronta[k], i = q % nx; for (const n of [i ? q - 1 : -1, i < nx - 1 ? q + 1 : -1, q - nx, q + nx]) if (n >= 0 && n < cesta.length && !cesta[n] && vzd[n] >= VOLNE) { cesta[n] = 1; fronta.push(n); } }
  const zamete = new Uint8Array(nx * nz), R = Math.ceil(VOLNE / K); for (const q of fronta) { const i = q % nx, j = (q - i) / nx; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if ((a * a + b * b) * K * K <= VOLNE * VOLNE && i + a >= 0 && i + a < nx && j + b >= 0 && j + b < nz) zamete[(j + b) * nx + i + a] = 1; }
  const ven: THREE.BufferGeometry[] = [], plna = (i: number, j: number) => !zamete[j * nx + i] && vzd[j * nx + i] > DROBNE;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!plna(i, j)) continue; let k = i; while (k < nx && plna(k, j)) k++; ven.push(new THREE.BoxGeometry((k - i) * K, 1.8, K).translate((X(i) + X(k - 1)) / 2, 0.9, Z(j))); i = k; }
  return ven;
}
