// Oblékání hasiče na čas: věci leží na přeházených háčcích a musí se brát ve správném pořadí.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, sekund, zamichej } from './kresba';
import type { Vyrob } from './panel';
const OBLEK = new Set(['kalhoty', 'boty', 'kabat', 'kukla', 'rukavice', 'helma']);      // hasičské kusy mají vlastní obrázky, ostatní věci se berou podle jména

export const oblekani: Vyrob = (api) => {
  const d = api.data as { veci: [string, string][]; prahy: number[]; konec: string; rada: string }; let ruzne = zamichej(d.veci), mam = 0, cas = 0, chyba = 0, spatna = '', mista: { x: number; y: number; w: number; h: number; id: string }[] = []; api.rada(d.rada); const ma = (id: string) => d.veci.findIndex((v) => v[0] === id) < mam;
  return {
    get dalsi() { return d.veci[mam]?.[0]; }, get mista() { return mista; },
    dole(x: number, y: number) { const q = mista.find((m) => x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h); if (!q || ma(q.id)) return; if (q.id === d.veci[mam][0]) { mam++; api.hraj(cink); api.vibruj(15); if (mam >= d.veci.length) api.konec(hvezdPodle(-cas, d.prahy.map((p) => -p)), d.konec.replace('{cas}', sekund(cas)), undefined, cas); else if (mam === 3) ruzne = zamichej(ruzne); } else { chyba = 1; spatna = q.id; cas += 2; api.hraj(() => tuk(1)); api.vibruj(60); } },
    kresli(g, W, H, dt) {
      cas += dt; chyba = Math.max(0, chyba - dt * 2); api.stav(sekund(cas)); const sirka = W > H * 1.1, sl = 3, bx = sirka ? W * 0.42 : 8, bw = (W - bx - 8) / sl, bh = sirka ? (H - 12) / 2 : mez(H * 0.2, 76, 130), by = sirka ? 6 : H - bh * 2 - 4; mista = ruzne.map(([id], i) => ({ id, x: bx + (i % sl) * bw + 4, y: by + Math.floor(i / sl) * bh + 4, w: bw - 8, h: bh - 8 }));
      const vys = sirka ? H : by, m = Math.min(vys / 330, W / 330), cx = sirka ? W * 0.21 : W / 2, z = (vys + 270 * m) / 2, kuze = '#e8b48f'; g.save(); g.translate(cx, z); g.scale(m, m); const K = '#26354d', P = '#e6e04a';
      for (const s of [-1, 1]) { box(g, s * 21 - 15, -92, 30, 78, 8, ma('kalhoty') ? K : '#f1ead8'); if (ma('kalhoty')) box(g, s * 21 - 15, -44, 30, 9, 0, P); box(g, s * 23 - 17, -24, 34, 24, 8, ma('boty') ? '#2c2d33' : kuze); if (ma('boty')) box(g, s * 23 - 17, -24, 34, 6, 0, P); box(g, s * 52 - 11, -172, 22, 76, 10, ma('kabat') ? K : kuze); if (ma('kabat')) box(g, s * 52 - 11, -124, 22, 9, 0, P); kruh(g, s * 52, -92, 12, ma('rukavice') ? '#c8553d' : kuze); } box(g, -40, -178, 80, 92, 14, ma('kabat') ? K : '#c8402f'); if (ma('kabat')) { box(g, -40, -122, 80, 10, 0, P); box(g, -3, -178, 6, 92, 0, P); }
      kruh(g, 0, -212, 34, ma('kukla') ? '#3c4046' : kuze); if (ma('kukla')) kruh(g, 0, -208, 24, kuze); else box(g, -34, -248, 68, 26, 12, '#5a3a26'); for (const s of [-1, 1]) kruh(g, s * 11, -210, 4, INK); g.beginPath(); g.arc(0, -203, 10, 0.3, 2.8); g.strokeStyle = '#a5473a'; g.lineWidth = 3; g.stroke(); if (ma('helma')) { g.beginPath(); g.arc(0, -220, 40, Math.PI, 0); g.closePath(); g.fillStyle = '#f0c545'; g.fill(); g.strokeStyle = INK; g.stroke(); box(g, -46, -224, 92, 10, 5, '#f0c545', INK, 2); box(g, -8, -250, 16, 18, 4, '#c8402f'); } g.restore();
      for (const q of mista) { const je = ma(q.id), zle = chyba > 0 && spatna === q.id; box(g, q.x + (zle ? Math.sin(chyba * 40) * 6 : 0), q.y, q.w, q.h, 14, je ? 'rgb(255 255 255 / .25)' : zle ? '#f6d3cb' : PAPIR, zle ? CERVENA : INK, je ? 1 : 3); if (je) continue; const o = api.obrazek(OBLEK.has(q.id) ? `h-${q.id}` : q.id), s = Math.min(q.w, q.h - 26) * 0.98; if (o.complete && o.naturalWidth) g.drawImage(o, q.x + (q.w - s) / 2, q.y + 1, s, s); psat(g, d.veci.find((v) => v[0] === q.id)![1], q.x + q.w / 2, q.y + q.h - 15, 16, INK, 'center', q.w - 10); }
    },
  } as ReturnType<Vyrob>;
};
