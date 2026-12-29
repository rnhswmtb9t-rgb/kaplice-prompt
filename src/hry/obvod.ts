// Zapojování drátů: klepnutím se dílek otočí. Všechno musí být spojené se zásuvkou, pak se rozsvítí žárovky.
import { cink, cvak } from '../zvuky';
import { box, cara, hvezdPodle, INK, kruh, sekund, zamichej } from './kresba';
import type { Vyrob } from './panel';

const SM = [[0, -1], [1, 0], [0, 1], [-1, 0]];      // nahoru, doprava, dolů, doleva
interface Dilek { cile: boolean[]; o: number; vid: number; proud: boolean }
export const obvod: Vyrob = (api) => {
  const d = api.data as { pole: [number, number][]; prahy: number[]; konec: string; rada: string[] }; let kolo = 0, cas = 0, hotovo = 0, S = 0, R = 0, dilky: Dilek[] = [], zdroj = 0, x0 = 0, y0 = 0, c = 0, blik = 0;
  const ma = (q: Dilek, s: number) => q.cile[(s - q.o + 8) % 4], soused = (i: number, s: number) => { const x = i % S + SM[s][0], y = Math.floor(i / S) + SM[s][1]; return x < 0 || y < 0 || x >= S || y >= R ? -1 : y * S + x; };
  // Kam všude teče proud od zásuvky
  const proud = () => { for (const q of dilky) q.proud = false; const f = [zdroj]; dilky[zdroj].proud = true; while (f.length) { const i = f.pop()!; for (let s = 0; s < 4; s++) { const j = soused(i, s); if (j >= 0 && !dilky[j].proud && ma(dilky[i], s) && ma(dilky[j], (s + 2) % 4)) { dilky[j].proud = true; f.push(j); } } } return dilky.every((q) => q.proud); };
  // Nejdřív se vymyslí správné zapojení (strom bez smyček), pak se dílky pootáčejí.
  const novy = () => {
    [S, R] = d.pole[kolo]; if (innerWidth > innerHeight && S < R) [S, R] = [R, S]; dilky = Array.from({ length: S * R }, () => ({ cile: [false, false, false, false], o: 0, vid: 0, proud: false })); zdroj = Math.floor(R / 2) * S + Math.floor(S / 2); const v = new Set([zdroj]), kraj = [zdroj];
    while (kraj.length) { const k = Math.random() < 0.7 ? kraj.length - 1 : Math.floor(Math.random() * kraj.length), i = kraj[k], s = zamichej([0, 1, 2, 3]).find((s) => { const j = soused(i, s); return j >= 0 && !v.has(j) && dilky[i].cile.filter(Boolean).length < 3; }); if (s === undefined) { kraj.splice(k, 1); continue; } const j = soused(i, s); dilky[i].cile[s] = dilky[j].cile[(s + 2) % 4] = true; v.add(j); kraj.push(j); }
    if (v.size < S * R) { novy(); return; } do for (const q of dilky) q.vid = q.o = Math.floor(Math.random() * 4); while (proud()); api.rada(d.rada[kolo % d.rada.length]);
  }; novy();
  return {
    get dilky() { return dilky; }, kdeJe: (i: number) => ({ x: x0 + (i % S + 0.5) * c, y: y0 + (Math.floor(i / S) + 0.5) * c }), spatne: () => dilky.findIndex((q) => q.cile.some((_, s) => q.cile[s] !== ma(q, s))), get volno() { return !hotovo; },
    dole(x, y) { const a = Math.floor((x - x0) / c), b = Math.floor((y - y0) / c); if (hotovo || a < 0 || b < 0 || a >= S || b >= R) return; dilky[b * S + a].o++; api.hraj(cvak); api.vibruj(12); if (proud()) { hotovo = 1.3; api.hraj(cink); api.vibruj(40); } },
    kresli(g, W, H, dt) {
      blik += dt; if (!hotovo) cas += dt; else if ((hotovo -= dt) <= 0) { if (++kolo >= d.pole.length) { api.konec(hvezdPodle(-cas, d.prahy.map((p) => -p)), d.konec.replace('{cas}', sekund(cas)), undefined, cas); return; } hotovo = 0; novy(); }
      api.stav(`${kolo + 1}/${d.pole.length} · ${Math.floor(cas)} s`); c = Math.min((W - 20) / S, (H - 16) / R, 116); x0 = (W - c * S) / 2; y0 = (H - c * R) / 2; box(g, x0 - 8, y0 - 8, c * S + 16, c * R + 16, 16, '#2f3b46', INK, 3);
      dilky.forEach((q, i) => {
        const x = x0 + (i % S + 0.5) * c, y = y0 + (Math.floor(i / S) + 0.5) * c, r = c / 2, cesty = q.cile.filter(Boolean).length; q.vid += (q.o - q.vid) * Math.min(1, dt * 18); box(g, x - r + 3, y - r + 3, c - 6, c - 6, 9, q.proud ? '#4a5a66' : '#3d4a55'); g.save(); g.translate(x, y); g.rotate(q.vid * Math.PI / 2);
        for (let s = 0; s < 4; s++) if (q.cile[s]) { cara(g, [[0, 0], [SM[s][0] * (r - 2), SM[s][1] * (r - 2)]], '#1c242b', c * 0.2); } for (let s = 0; s < 4; s++) if (q.cile[s]) { cara(g, [[0, 0], [SM[s][0] * (r - 2), SM[s][1] * (r - 2)]], q.proud ? '#ffcf3a' : '#8a959c', c * 0.12); } g.restore();
        if (i === zdroj) { box(g, x - r * 0.52, y - r * 0.52, r * 1.04, r * 1.04, 8, '#fffaf0', INK, 3); for (const o of [-1, 1]) kruh(g, x + o * r * 0.2, y + r * 0.06, r * 0.1, INK); box(g, x - 3, y - r * 0.38, 6, r * 0.22, 2, '#b9bfc4'); }
        else if (cesty === 1) { if (q.proud) { g.globalAlpha = 0.32 + 0.1 * Math.sin(blik * 6 + i); kruh(g, x, y, r * 0.82, '#ffe27a'); g.globalAlpha = 1; } kruh(g, x, y, r * 0.42, q.proud ? '#fff2a8' : '#aeb8be', INK, 3); box(g, x - r * 0.17, y + r * 0.3, r * 0.34, r * 0.24, 3, '#6a757c', INK, 2); cara(g, [[x - r * 0.12, y], [x - r * 0.04, y - r * 0.12], [x + r * 0.04, y], [x + r * 0.12, y - r * 0.12]], q.proud ? '#e08a1f' : '#6a757c', 2.5); }
      });
    },
  } as ReturnType<Vyrob>;
};
