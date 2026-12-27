// Vyrovná zem pod cestami. Výšková mřížka má krok 5 m, takže by silnice jinak byly nakloněné ze strany na stranu a plné hrbolů.
// Každá cesta dostane plynulý podélný profil, křižovatky společnou výšku a zem se k vozovce z obou stran přitáhne.
const VZOREK = 2.5;       // po kolika metrech se cesta počítá
const ROVNE = 3.5;        // jak daleko od kraje vozovky je zem ještě přesně ve výšce silnice (jedna buňka mřížky)
const CHODNIK = 1.8;      // o kolik je rovný pás u silnic širší, aby se do něj vešel i chodník
const DOBEH = 5.5;        // na kolika metrech pak plynule přejde do původního terénu
const DRZI = 0.035;       // jak moc se profil drží skutečné výšky (menší číslo = hladší silnice)

export function pripravVozovky(cesty, sirka, zem, strop = () => Infinity) {
  const vys = [], puv = [], soused = [], drzi = [], snizene = [], uzly = new Map(), useky = [];
  const bod = (x, y, n) => {
    const s = (zem(x + n[0], y + n[1]) + 2 * zem(x, y) + zem(x - n[0], y - n[1])) / 4;
    const m = strop(x, y), v = Math.min(s, m);      // pod mostem musí zůstat místo na průjezd
    vys.push(v); puv.push(v); soused.push([]); drzi.push(m < s ? 0.4 : DRZI); if (m < s) snizene.push(vys.length - 1); return vys.length - 1;
  };
  for (const c of cesty) {
    const w = sirka(c); let minuly = -1, mx = 0, my = 0;
    for (let i = 0; i < c.body.length; i++) {
      const [x, y] = c.body[i], [ax, ay] = c.body[Math.max(0, i - 1)], [bx, by] = c.body[Math.min(c.body.length - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, n = [-(by - ay) / d * w / 2, (bx - ax) / d * w / 2];
      const spoj = (k, px, py) => { if (minuly >= 0) { soused[minuly].push(k); soused[k].push(minuly); useky.push([mx, my, px, py, minuly, k, w]); } minuly = k; mx = px; my = py; };
      if (i) { const kusu = Math.max(1, Math.round(Math.hypot(x - ax, y - ay) / VZOREK)), e = Math.hypot(x - ax, y - ay) || 1, m = [-(y - ay) / e * w / 2, (x - ax) / e * w / 2]; for (let k = 1; k < kusu; k++) { const px = ax + (x - ax) * k / kusu, py = ay + (y - ay) * k / kusu; spoj(bod(px, py, m), px, py); } }
      let k = uzly.get(c.uzly[i]); if (k === undefined) uzly.set(c.uzly[i], k = bod(x, y, n)); spoj(k, x, y);
    }
  }
  soused.forEach((s, k) => { if (s.length < 2) drzi[k] = 0.35; });      // konce cest zůstanou, kde jsou
  let kolem = snizene; const videno = new Set(snizene);      // pod mostem se silnice sníží pozvolna už pár desítek metrů předem
  for (let r = 0; r < 14; r++) { const dal = []; for (const k of kolem) for (const j of soused[k]) if (!videno.has(j)) { videno.add(j); drzi[j] = Math.min(drzi[j], 0.006); dal.push(j); } kolem = dal; }
  for (let krok = 0; krok < 220; krok++) for (let k = krok % 2; k < vys.length; k++) {
    const s = soused[k]; if (!s.length) continue; let p = 0; for (const j of s) p += vys[j];
    vys[k] = (1 - drzi[k]) * p / s.length + drzi[k] * puv[k];
  }
  const DEL = 20, mriz = new Map(), klic = (i, j) => i * 100000 + j;
  for (const u of useky) { const o = u[6] / 2 + CHODNIK + ROVNE + DOBEH; for (let i = Math.floor((Math.min(u[0], u[2]) - o) / DEL); i <= Math.floor((Math.max(u[0], u[2]) + o) / DEL); i++) for (let j = Math.floor((Math.min(u[1], u[3]) - o) / DEL); j <= Math.floor((Math.max(u[1], u[3]) + o) / DEL); j++) { const k = klic(i, j); let m = mriz.get(k); if (!m) mriz.set(k, m = []); m.push(u); } }
  // Nejbližší místa na cestách kolem bodu: jak daleko je kraj vozovky a jakou má mít výšku
  return (x, y) => {
    let kraj = 99, pasu = 99, vaha = 0, soucet = 0, vahaP = 0, soucetP = 0, silnice = 99, mez = 0;      // …P = pěšiny
    for (const [ax, ay, bx, by, a, b, w] of mriz.get(klic(Math.floor(x / DEL), Math.floor(y / DEL))) ?? []) {
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y), e = d - w / 2;
      const f = w > 3 ? e - CHODNIK : e; if (f > ROVNE + DOBEH) continue;
      kraj = Math.min(kraj, e); pasu = Math.min(pasu, f); if (f < ROVNE) mez = Math.max(mez, w > 3 ? 2.5 : 1.1); const v = w * w / (0.6 + Math.max(0, e)) ** 4 / (1 + d * d * 0.2), h = v * (vys[a] + (vys[b] - vys[a]) * t);
      if (w > 3) { vaha += v; soucet += h; silnice = Math.min(silnice, e); } else { vahaP += v; soucetP += h; }
    }
    if (pasu > ROVNE + DOBEH) return null;
    const P = Math.max(0.004, Math.min(1, (silnice - 2) / 2.5)) ** 2; vaha += vahaP * P; soucet += soucetP * P;      // těsně u silnice rozhoduje silnice, chodník se jí přizpůsobí
    const t = Math.max(0, Math.min(1, 1 - (pasu - ROVNE) / DOBEH));
    const z = zem(x, y), v = z + Math.max(-(mez || 1.1), Math.min(mez || 1.1, soucet / vaha - z));      // pěšinu ve stráni kvůli rovnosti nezahrabeme ani nepostavíme na hráz
    return { kraj, vyska: v, sila: t * t * (3 - 2 * t) };
  };
}
