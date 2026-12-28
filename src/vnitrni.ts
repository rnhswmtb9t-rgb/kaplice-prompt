// Vzhled vnitřků: měkké stíny v koutech a pod nábytkem, teplé světlo lamp a hladké oblé tvary. Každá místnost si to spočítá, když se poprvé staví.
import * as THREE from 'three';
import { spolecne } from './svetlo';
import { ocaruj } from './svetlo';

const N = 160;      // z kolika bodů je mapa stínů pod nábytkem

// Kde na podlaze něco stojí. Červená = těsně nad zemí, zelená = do výšky pasu. Potom se to rozmaže.
export function mapaStinu(g: THREE.BufferGeometry, s: number, h: number) {
  const p = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : p.count, k = [new Float32Array(N * N), new Float32Array(N * N)], kx = N / s, kz = N / h;
  for (let i = 0; i < n; i += 3) {
    const v = [0, 1, 2].map((j) => ix ? ix.getX(i + j) : i + j), Y = v.map((j) => p.getY(j)), dole = Math.min(...Y); if (dole > 1.05 || Math.max(...Y) < 0.05) continue;
    const X = v.map((j) => (p.getX(j) + s / 2) * kx), Z = v.map((j) => (p.getZ(j) + h / 2) * kz), x0 = Math.max(1, Math.floor(Math.min(...X))), x1 = Math.min(N - 2, Math.ceil(Math.max(...X))), z0 = Math.max(1, Math.floor(Math.min(...Z))), z1 = Math.min(N - 2, Math.ceil(Math.max(...Z)));
    const kam = dole < 0.32 ? k : [k[1]], D = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (Math.abs(D) < 0.02) { if ((x1 - x0) * (z1 - z0) < 40) for (const m of kam) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) m[z * N + x] = 1; continue; }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const a = ((X[1] - x) * (Z[2] - z) - (X[2] - x) * (Z[1] - z)) / D, b = ((X[2] - x) * (Z[0] - z) - (X[0] - x) * (Z[2] - z)) / D; if (a > -0.05 && b > -0.05 && a + b < 1.05) for (const m of kam) m[z * N + x] = 1; }
  }
  const rozmaz = (m: Float32Array, r: number, kroku: number) => { const t = new Float32Array(N * N); for (let q = 0; q < kroku * 2; q++) { const [o, u] = q % 2 ? [N, 1] : [1, N]; for (let a = 0; a < N; a++) { let suma = 0; for (let b = -r; b < N; b++) { if (b + r < N) suma += m[a * u + (b + r) * o]; if (b - r - 1 >= 0) suma -= m[a * u + (b - r - 1) * o]; if (b >= 0) t[a * u + b * o] = suma / (2 * r + 1); } } m.set(t); } };
  const r = Math.max(1, Math.round(0.13 * kx)); rozmaz(k[0], r, 2); rozmaz(k[1], r * 2, 2); const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d[i * 4] = k[0][i] * 255; d[i * 4 + 1] = k[1][i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// Oblé věci (hrnky, stolky, koule) dostanou hladký povrch, hrany nad 40 stupňů zůstanou ostré.
export function vyhlad(g: THREE.BufferGeometry, hrana = Math.cos(0.72)) {
  const p = g.getAttribute('position') as THREE.BufferAttribute, n = p.count, P = p.array, F = new Float32Array(n), mapa = new Map<number, number[]>(), ven = new Int8Array(n * 4), K = (v: number) => Math.round(v * 2000);
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z) || 1; F[i] = x / L; F[i + 1] = y / L; F[i + 2] = z / L;
    for (let j = 0; j < 3; j++) { const b = a + j * 3, k = (K(P[b]) * 73856093) ^ (K(P[b + 1]) * 19349663) ^ (K(P[b + 2]) * 83492791), s = mapa.get(k); if (s) s.push(i); else mapa.set(k, [i]); }
  }
  for (let i = 0; i < n; i++) {
    const t = i - i % 3, b = i * 3, k = (K(P[b]) * 73856093) ^ (K(P[b + 1]) * 19349663) ^ (K(P[b + 2]) * 83492791); let x = 0, y = 0, z = 0;
    for (const q of mapa.get(k)!) if (F[q] * F[t] + F[q + 1] * F[t + 1] + F[q + 2] * F[t + 2] > hrana) { x += F[q]; y += F[q + 1]; z += F[q + 2]; } const L = Math.hypot(x, y, z) || 1; ven[i * 4] = x / L * 127; ven[i * 4 + 1] = y / L * 127; ven[i * 4 + 2] = z / L * 127;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(ven, 4, true)); return g;
}
const latka = (druh: 'podlaha' | 'stena' | 'veci', uniformy = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.userData.uniformy = uniformy; ocaruj(m, druh); return m; }, VECI = latka('veci'), STENA = latka('stena');
export function kus(g: THREE.BufferGeometry, druh: 'podlaha' | 'stena' | 'veci', prkno = 1) {
  if (!g.getAttribute('normal')) vyhlad(g.index ? g.toNonIndexed() : g); const m = new THREE.Mesh(g, druh === 'veci' ? VECI : druh === 'stena' ? STENA : latka('podlaha', { uPrkno: { value: prkno } })); m.receiveShadow = true; m.castShadow = druh === 'veci'; return m;
}

// Co musí grafická karta vědět o místnosti, ve které hráč právě je
export interface Svetlost { stred: { x: number; z: number }; s: number; h: number; stin: THREE.Texture | null; lampy: [number, number, number, number][] }
const PRAZDNA = new THREE.DataTexture(new Uint8Array(4), 1, 1); PRAZDNA.needsUpdate = true;
export function rozsvit(p: Svetlost | null, patro = 0) {
  spolecne.uVnitr.value = p ? 1 : 0; spolecne.uKontakt.value = p?.stin ?? PRAZDNA; if (!p) return;
  spolecne.uPokoj.value.set(p.stred.x, patro, p.stred.z); spolecne.uPokojM.value.set(p.s / 2, p.h / 2); spolecne.uSvit.value.forEach((v, i) => { const l = p.lampy[i]; if (l) v.set(...l); else v.set(0, 0, 0, 0); });
}
