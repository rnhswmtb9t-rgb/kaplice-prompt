// Průjezdy skrz domy. Každý průjezd je kus prostoru (půdorys a výška stropu), který se vyřízne ze stěn všech domů, co mu stojí v cestě.
export const TUNELY = [];      // { obrys: vypuklý mnohoúhelník proti směru hodin, strop(bod) = výška stropu }

// Které části úsečky p–q leží v průjezdu? Vrací [začátek, konec, strop], začátek a konec v rozsahu 0–1.
export function otvory(p, q) {
  const ven = [];
  for (const t of TUNELY) {
    let a = 0, b = 1;
    t.obrys.forEach((r, i) => {
      const s = t.obrys[(i + 1) % t.obrys.length], v = ([x, y]) => (s[0] - r[0]) * (y - r[1]) - (s[1] - r[1]) * (x - r[0]), vp = v(p), vq = v(q);
      if (vp < 0 && vq < 0) b = -1; else if (vp < 0) a = Math.max(a, vp / (vp - vq)); else if (vq < 0) b = Math.min(b, vp / (vp - vq));
    });
    if (b - a > 1e-4) ven.push([a, b, t.strop]);
  }
  return ven;
}
