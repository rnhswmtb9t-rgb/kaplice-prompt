// Skládání pizzy podle objednávky.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, cara, hvezdPodle, INK, kruh, mez, PAPIR, psat, vyber, ZELENA, type G } from './kresba';
import type { Vyrob } from './panel';

const TVAR: Record<string, (g: G, r: number) => void> = {
  sunka: (g, r) => { box(g, -r * 0.8, -r * 0.55, r * 1.6, r * 1.1, r * 0.35, '#e79a94', '#b96a64', 1.5); }, houby: (g, r) => { box(g, -r * 0.25, 0, r * 0.5, r * 0.8, 3, '#eadfc8', '#a08a68', 1.5); g.beginPath(); g.arc(0, 0, r * 0.8, Math.PI, 0); g.closePath(); g.fillStyle = '#cbb391'; g.fill(); g.strokeStyle = '#8f7a58'; g.lineWidth = 1.5; g.stroke(); },
  olivy: (g, r) => kruh(g, 0, 0, r * 0.45, '', '#2f3a2a', r * 0.38), rajce: (g, r) => { kruh(g, 0, 0, r * 0.8, '#d8483a', '#a52f24', 2); for (let i = 0; i < 5; i++) kruh(g, Math.cos(i * 1.257) * r * 0.42, Math.sin(i * 1.257) * r * 0.42, r * 0.15, '#f5a38a'); }, kukurice: (g, r) => { for (const [x, y] of [[-0.45, 0], [0.4, -0.3], [0.15, 0.5]]) kruh(g, x * r, y * r, r * 0.33, '#f5c93a', '#c4952a', 1.5); }, brambora: (g, r) => { g.beginPath(); g.ellipse(0, 0, r * 0.85, r * 0.6, 0.4, 0, 7); g.fillStyle = '#f0d58a'; g.fill(); g.strokeStyle = '#b98a3a'; g.lineWidth = 2; g.stroke(); },
};
export const pizza: Vyrob = (api) => {
  const d = api.data as { prisady: [string, string][]; zakaznici: string[]; kol: number; cas: number; prahy: number[]; konec: string; dobre: string[]; spatne: string; pec: string; znovu: string }; let cas = d.cas, kolo = 0, ok = 0, kusy: string[] = [], objednavka: [string, number][] = [], kdo = '', pece = 0, hlas = '', dobra = false, tl: { x: number; y: number; w: number; h: number; id: string }[] = [];
  const nova = () => { const n = 2 + Math.min(2, Math.floor((kolo + 1) / 2)), ids = [...d.prisady].sort(() => Math.random() - 0.5).slice(0, n); objednavka = ids.map(([id]) => [id, 1 + Math.floor(Math.random() * 4)]); kdo = vyber(d.zakaznici); kusy = []; hlas = ''; }; nova();
  const peceme = () => { if (pece > 0 || !kusy.length) return; dobra = d.prisady.every(([id]) => kusy.filter((k) => k === id).length === (objednavka.find((o) => o[0] === id)?.[1] ?? 0)); if (dobra) ok++; hlas = dobra ? vyber(d.dobre) : d.spatne; pece = 1.3; api.hraj(dobra ? cink : () => tuk(1)); api.vibruj(dobra ? 20 : 60); };
  api.volby([{ text: d.znovu, udelej: () => { if (pece <= 0) kusy = []; } }, { text: d.pec, udelej: peceme }]);
  return {
    get objednavka() { return objednavka; }, get tlacitka() { return tl; }, get pece() { return pece; },
    dole(x: number, y: number) { const t = tl.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (t && pece <= 0 && kusy.length < 18) { kusy.push(t.id); api.hraj(() => tuk(0.4)); api.vibruj(8); } },
    kresli(g, W, H, dt) {
      cas -= dt; api.stav(`${kolo + 1}/${d.kol} · ${Math.max(0, Math.ceil(cas))} s`); if (pece > 0 && (pece -= dt) <= 0) { kolo++; if (kolo < d.kol) nova(); } if (kolo >= d.kol || cas <= 0) { api.konec(hvezdPodle(ok, d.prahy), d.konec.replace('{kolik}', String(ok)).replace('{z}', String(d.kol)), undefined, ok); return; }
      const sirka = W > H * 1.2, lx = sirka ? W * 0.42 : W / 2, listek = { x: 10, y: 4, w: sirka ? W * 0.27 : W - 20, h: sirka ? H - 12 : 34 + Math.ceil(objednavka.length / 2) * 30 }; box(g, listek.x, listek.y, listek.w, listek.h, 8, PAPIR, INK, 2); psat(g, kdo, listek.x + listek.w / 2, listek.y + 18, 17, '#8a3a2a', 'center', listek.w - 16);
      objednavka.forEach(([id, n], i) => { const sl = sirka ? 1 : 2, x = listek.x + 28 + (i % sl) * listek.w / 2, y = listek.y + 48 + Math.floor(i / sl) * (sirka ? 36 : 30), mam = kusy.filter((k) => k === id).length; g.save(); g.translate(x, y); TVAR[id](g, 12); g.restore(); psat(g, `${n}× ${d.prisady.find((p) => p[0] === id)![1]}`, x + 20, y, 16, mam === n ? ZELENA : mam > n ? CERVENA : INK, 'left', listek.w / sl - 54); });
      const radek = sirka ? 2 : 3, bw = sirka ? W * 0.31 / radek : (W - 16) / radek, bh = sirka ? (H - 12) / 3 : mez(H * 0.12, 54, 84), by = sirka ? 4 : H - bh * 2 - 6; tl = d.prisady.map(([id], i) => ({ id, x: (sirka ? W * 0.68 : 8) + (i % radek) * bw + 3, y: by + Math.floor(i / radek) * bh + 3, w: bw - 6, h: bh - 6 }));
      const horni = sirka ? 0 : listek.h + 8, dolni = sirka ? H : by, r = Math.min((dolni - horni) * 0.46, W * (sirka ? 0.17 : 0.4)), cy = (horni + dolni) / 2, u = pece > 0 && dobra ? (1.3 - pece) * W * 1.1 : 0; g.save(); g.translate(lx + u, cy); kruh(g, 0, 0, r, '#dba55c', '#a8702f', 4); kruh(g, 0, 0, r * 0.88, '#c8402f'); kruh(g, 0, 0, r * 0.84, '#f3d27a'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; cara(g, [[Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84], [-Math.cos(a) * r * 0.84, -Math.sin(a) * r * 0.84]], 'rgb(168 112 47 / .35)', 2); }
      kusy.forEach((id, i) => { g.save(); const a = i * 2.4 + 0.6, k = r * 0.74 * Math.sqrt((i + 0.6) / 18); g.translate(Math.cos(a) * k, Math.sin(a) * k); g.rotate(i * 1.7); TVAR[id](g, mez(r * 0.15, 9, 20)); g.restore(); }); g.restore(); if (hlas && pece > 0) psat(g, hlas, W / 2, cy, 22, dobra ? ZELENA : CERVENA, 'center', W - 40);
      tl.forEach((q, i) => { box(g, q.x, q.y, q.w, q.h, 12, PAPIR, INK, 2); g.save(); g.translate(q.x + q.w / 2, q.y + q.h * 0.36); TVAR[q.id](g, mez(q.h * 0.2, 11, 18)); g.restore(); psat(g, d.prisady[i][1], q.x + q.w / 2, q.y + q.h * 0.78, 14, INK, 'center', q.w - 8); });
    },
  } as ReturnType<Vyrob>;
};
