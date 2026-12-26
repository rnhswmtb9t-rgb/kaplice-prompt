// Hřbitov u Nových domovů: kamenná zeď s cihlovou stříškou, sloupky brány, věžička kaple a kříž. Rozměry jsou v data/hrbitov.json.
// Hroby samotné kreslí až hra (src/hrbitov.ts), aby je zdálky nemusela vůbec řešit.
import * as B from './barvy.mjs';
import { BEZ } from './pruceli.mjs';

const b = (h) => B.odstin(h, 0), DROB = { ...BEZ, drob: true };
const KAMENY = ['#8f8573', '#9a8f7a', '#867d6d', '#948872'], SKVRNY = ['#a99d86', '#756c5d', '#b3a78e', '#9c7a5e', '#6d675c'], TASKA = '#ad573b';
const nah = (n) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };

// Hranol: rohy proti směru hodin, dole a nahoře může mít každý roh jinou výšku.
function hranolek(rohy, dole, hore, hex, ven, co = BEZ, strop = true) {
  const c = b(hex), n = rohy.length;
  rohy.forEach((p, i) => { const j = (i + 1) % n, q = rohy[j]; ven([[...p, dole[i]], [...q, dole[j]], [...q, hore[j]]], c, co); ven([[...p, dole[i]], [...q, hore[j]], [...p, hore[i]]], c, co); });
  if (strop) for (let i = 1; i + 1 < n; i++) ven([[...rohy[0], hore[0]], [...rohy[i], hore[i]], [...rohy[i + 1], hore[i + 1]]], c, co);
}
const ctverec = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
const kvadr = (x, y, r, z0, z1, hex, ven, co) => hranolek(ctverec(x, y, r), Array(4).fill(z0), Array(4).fill(z1), hex, ven, co);

export function postavHrbitov(H, zem, doDomu) {
  const T = 0.24, V = 1.95; let k = 0;
  for (const cara of H.zed) for (let i = 0; i + 1 < cara.length; i++) {
    const [p, q] = [cara[i], cara[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 3)), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], v = [-u[1], u[0]];
    for (let j = 0; j < n; j++, k++) {
      const s0 = L * j / n - (j ? 0 : T), s1 = L * (j + 1) / n + (j + 1 < n ? 0 : T), bod = (s, o) => [p[0] + u[0] * s + v[0] * o, p[1] + u[1] * s + v[1] * o], a = bod(s0, 0), c = bod(s1, 0), za = zem(...a), zc = zem(...c), ven = doDomu((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
      const obrys = (o) => [bod(s0, -o), bod(s1, -o), bod(s1, o), bod(s0, o)], vys = (h) => [za + h, zc + h, zc + h, za + h];
      hranolek(obrys(T), vys(-0.8), vys(V), KAMENY[k % 4], ven);
      // Stříška z tašek: dvě šikmé plochy
      const w = T + 0.14, h = 0.24, t = b(TASKA), A = bod(s0, 0), C = bod(s1, 0);
      for (const o of [-w, w]) { const P = [...bod(s0, o), za + V - 0.03], Q = [...bod(s1, o), zc + V - 0.03], R = [...C, zc + V + h], S = [...A, za + V + h], f = o < 0 ? [P, Q, R, S] : [Q, P, S, R]; ven([f[0], f[1], f[2]], t, BEZ); ven([f[0], f[2], f[3]], t, BEZ); const g = [...f[0]], e = [...f[1]]; g[2] -= 0.1; e[2] -= 0.1; ven([g, e, f[1]], b('#8f4631'), DROB); ven([g, f[1], f[0]], b('#8f4631'), DROB); }
      // Jednotlivé kameny jako barevné skvrny, vidět jen zblízka
      for (let m = 0; m < 18; m++) {
        const o = m % 2 ? T + 0.012 : -T - 0.012, r = k * 31 + m * 7.3, s = s0 + (s1 - s0) * (0.08 + 0.84 * nah(r)), z = 0.1 + 1.65 * nah(r + 1.7), sw = 0.16 + 0.2 * nah(r + 3.1), sh = 0.08 + 0.1 * nah(r + 5.3), zz = za + (zc - za) * (s - s0) / (s1 - s0) + z, d = o < 0 ? 1 : -1;
        const f = [[...bod(s - sw * d, o), zz - sh], [...bod(s + sw * d * 0.8, o), zz - sh * 0.8], [...bod(s + sw * d, o), zz + sh], [...bod(s - sw * d * 0.7, o), zz + sh * 0.9]], hex = b(SKVRNY[Math.floor(nah(r + 8.8) * 5)]);
        ven([f[0], f[1], f[2]], hex, DROB); ven([f[0], f[2], f[3]], hex, DROB);
      }
    }
  }
  // Vyšší cihlové kusy zdi s obloukovým výklenkem
  for (const [x, y] of H.vyklenky) {
    const [p, q] = [H.obrys[1], H.obrys[0]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], v = [-u[1], u[0]], z = zem(x, y), ven = doDomu(x, y), bod = (s, o) => [x + u[0] * s + v[0] * o, y + u[1] * s + v[1] * o];
    const oblouk = (r, od, vys) => [[-r, od], ...Array.from({ length: 9 }, (_, i) => { const w = Math.PI * (1 - i / 8); return [r * Math.cos(w), vys + r * 0.8 * Math.sin(w)]; }), [r, od]];
    for (const [r, od, vys, o, hex] of [[1.5, -0.6, 1.95, 0.4, '#a5654a'], [1.1, 0.4, 1.7, 0.42, '#6e6558']]) for (const d of [1, -1]) { const c = b(hex), t = oblouk(r, od, vys).map(([s, h]) => [...bod(s * d, -o * d), z + h]).reverse(), m = [...bod(0, -o * d), z + 1.2]; t.forEach((P, i) => ven([m, P, t[(i + 1) % t.length]], c, BEZ)); }
    const t = oblouk(1.5, -0.6, 1.95), c = b('#8f4631'); for (let i = 0; i + 1 < t.length; i++) { const [a, e] = [t[i], t[i + 1]], F = [[...bod(a[0], -0.4), z + a[1]], [...bod(e[0], -0.4), z + e[1]], [...bod(e[0], 0.4), z + e[1]], [...bod(a[0], 0.4), z + a[1]]]; ven([F[0], F[1], F[2]], c, BEZ); ven([F[0], F[2], F[3]], c, BEZ); }
  }
  // Brána: dva kamenné sloupky s čepičkou a otevřená kovaná křídla
  const [g0, g1] = H.brana, gl = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]), gu = [(g1[0] - g0[0]) / gl, (g1[1] - g0[1]) / gl], gv = [-gu[1], gu[0]], vg = doDomu(...g0);
  for (const [g, d] of [[g0, 1], [g1, -1]]) {
    const z = zem(...g); kvadr(...g, 0.32, z - 0.6, z + 2.5, '#a59c8a', vg); kvadr(...g, 0.42, z + 2.5, z + 2.64, '#8f8776', vg); kvadr(...g, 0.2, z + 2.64, z + 2.86, '#a59c8a', vg);
    for (let i = 0; i < 9; i++) { const s = 0.4 + i * 0.24, x = g[0] + gu[0] * d * 0.36 + gv[0] * s, y = g[1] + gu[1] * d * 0.36 + gv[1] * s; kvadr(x, y, 0.022, z + 0.12, z + 1.75 + 0.25 * Math.sin(i / 8 * Math.PI / 2), '#2d3133', vg); }
    for (const h of [0.2, 1.0, 1.65]) { const a = [g[0] + gu[0] * d * 0.36 + gv[0] * 0.36, g[1] + gu[1] * d * 0.36 + gv[1] * 0.36], c = [a[0] + gv[0] * 2, a[1] + gv[1] * 2], w = 0.03; hranolek([[a[0] - gu[0] * w, a[1] - gu[1] * w], [a[0] + gu[0] * w, a[1] + gu[1] * w], [c[0] + gu[0] * w, c[1] + gu[1] * w], [c[0] - gu[0] * w, c[1] - gu[1] * w]], Array(4).fill(z + h), Array(4).fill(z + h + 0.07), '#2d3133', vg); }
  }
  // Věžička kaple sv. Josefa a Barbory: osmiboká lucerna a špička s křížkem
  const [vx, vy, vz, vh] = H.vezicka, vv = doDomu(vx, vy), osm = (r) => Array.from({ length: 8 }, (_, i) => [vx + r * Math.cos((i + 0.5) * Math.PI / 4), vy + r * Math.sin((i + 0.5) * Math.PI / 4)]), pas = (r0, z0, r1, z1, hex) => { const a = osm(r0), e = osm(r1), c = b(hex); a.forEach((p, i) => { const j = (i + 1) % 8; vv([[...p, z0], [...a[j], z0], [...e[j], z1]], c, BEZ); if (r1 > 0.02) vv([[...p, z0], [...e[j], z1], [...e[i], z1]], c, BEZ); }); };
  const Z = vz + vh; pas(0.95, Z - 1.6, 0.8, Z + 0.5, '#5b4a40'); pas(0.52, Z + 0.4, 0.52, Z + 1.7, '#3c3a3a'); pas(0.85, Z + 1.65, 0.62, Z + 2.0, '#5a5f5c'); pas(0.62, Z + 2.0, 0.12, Z + 2.7, '#5a5f5c'); pas(0.12, Z + 2.7, 0.01, Z + 4.1, '#5a5f5c'); kvadr(vx, vy, 0.035, Z + 3.9, Z + 4.9, '#c9b26a', vv); hranolek([[vx - 0.03, vy - 0.24], [vx + 0.03, vy - 0.24], [vx + 0.03, vy + 0.24], [vx - 0.03, vy + 0.24]], Array(4).fill(Z + 4.45), Array(4).fill(Z + 4.52), '#c9b26a', vv);
  // Křížek na hřbitovní kapli
  const [kx, ky, kz, kh] = H.krizKaple, vk = doDomu(kx, ky); kvadr(kx, ky, 0.06, kz + kh - 0.3, kz + kh + 1.2, '#3a3d40', vk); hranolek([[kx - 0.38, ky - 0.2], [kx + 0.4, ky + 0.12], [kx + 0.36, ky + 0.22], [kx - 0.42, ky - 0.1]], Array(4).fill(kz + kh + 0.65), Array(4).fill(kz + kh + 0.77), '#3a3d40', vk);
}
