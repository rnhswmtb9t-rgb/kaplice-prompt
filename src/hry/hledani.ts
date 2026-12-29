// Hledání v hromadě: ukáže se, co se hledá, a hráč na to musí v nepořádku klepnout.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, mez, PAPIR, psat, vyber, zamichej } from './kresba';
import type { Vyrob } from './panel';

export const hledani: Vyrob = (api) => {
  const d = api.data as { veci: [string, string][]; kol: number; cas: number; kdo?: string[]; konec: string; pozde: string }; let cas = d.cas, kolo = 0, chyba = 0, W0 = 0, H0 = 0;
  const hromada = zamichej(d.veci).slice(0, 24).map(([id, jmeno]) => ({ id, jmeno, x: 0, y: 0, u: Math.random() * 6.28, je: true, k: Math.random(), l: Math.random(), pryc: 0 })), poradi = zamichej(hromada).slice(0, d.kol); let kdo = d.kdo ? vyber(d.kdo) : '', r = 34;
  const rozloz = (W: number, H: number) => { W0 = W; H0 = H; const hore = 92, vys = H - hore - 6, n = hromada.length, sl = Math.max(4, Math.round(Math.sqrt(n * W / vys))), ra = Math.ceil(n / sl), a = W / sl, b = vys / ra; r = mez(Math.min(a, b) * 0.62, 28, 62); hromada.forEach((q, i) => { q.x = mez((i % sl + 0.5 + (q.k - 0.5) * 0.5) * a, r * 0.8, W - r * 0.8); q.y = hore + mez((Math.floor(i / sl) + 0.5 + (q.l - 0.5) * 0.5) * b, r * 0.8, vys - r * 0.8); }); };
  return {
    get cil() { return poradi[kolo]; },
    dole(x: number, y: number) {
      const t = hromada.filter((q) => q.je && Math.hypot(q.x - x, q.y - y) < r * 1.05).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)), c = poradi[kolo]; if (!t.length || !c) return;
      if (t[0] === c || (t.includes(c) && Math.hypot(c.x - x, c.y - y) < r * 0.8)) { c.je = false; c.pryc = 1; kolo++; if (d.kdo) kdo = vyber(d.kdo); api.vibruj(15); api.hraj(cink); } else { cas -= 3; chyba = 1; api.vibruj(50); api.hraj(() => tuk(0.8)); }
    },
    kresli(g, W, H, dt) {
      if (W !== W0 || H !== H0) rozloz(W, H); cas -= dt; chyba = Math.max(0, chyba - dt * 2); api.stav(`${kolo}/${d.kol} · ${Math.max(0, Math.ceil(cas))} s`);
      if (kolo >= d.kol) { api.konec(hvezdPodle(cas / d.cas, [0, 0.3, 0.5]), d.konec.replace('{kolik}', String(d.kol)).replace('{cas}', String(Math.ceil(d.cas - cas))), undefined, d.cas - cas); return; } if (cas <= 0) { api.konec(kolo >= d.kol / 2 ? 1 : 0, d.pozde.replace('{kolik}', String(kolo))); return; }
      box(g, 8, 86, W - 16, H - 90, 18, 'rgb(0 0 0 / .16)'); for (const q of hromada) if (q.je || q.pryc > 0) { q.pryc -= dt * 3; const m = q.je ? 1 : 1 + (1 - q.pryc) * 0.8; g.save(); g.globalAlpha = q.je ? 1 : Math.max(0, q.pryc); g.translate(q.x, q.y); g.rotate(q.u); g.scale(m, m); const o = api.obrazek(q.id); if (o.complete && o.naturalWidth) g.drawImage(o, -r, -r, r * 2, r * 2); g.restore(); }
      const c = poradi[kolo]; box(g, 10, 4, W - 20, 76, 14, chyba > 0 ? '#f6d3cb' : PAPIR, chyba > 0 ? CERVENA : INK); const o = api.obrazek(c.id); if (o.complete && o.naturalWidth) g.drawImage(o, 16, 8, 68, 68); psat(g, c.jmeno, 92, kdo ? 54 : 42, 22, INK, 'left', W - 120); if (kdo) psat(g, kdo, 92, 26, 15, '#6b5a34', 'left', W - 120);
    },
  } as ReturnType<Vyrob>;
};
