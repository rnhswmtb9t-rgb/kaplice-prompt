// Pomocná geometrie v rovině: ořezávání, plochy, pásy podél čar.
import earcut from 'earcut';

export const plochaSeZnamenkem = (b) => {
  let s = 0;
  for (let i = 0, j = b.length - 1; i < b.length; j = i++) s += b[j][0] * b[i][1] - b[i][0] * b[j][1];
  return s / 2;
};
export const bezPosledniho = (b) =>
  (b.length > 1 && b[0][0] === b.at(-1)[0] && b[0][1] === b.at(-1)[1] ? b.slice(0, -1) : b);

export function uvnitr([x, y], b) {
  let ano = false;
  for (let i = 0, j = b.length - 1; i < b.length; j = i++) {
    if ((b[i][1] > y) !== (b[j][1] > y) && x < (b[j][0] - b[i][0]) * (y - b[i][1]) / (b[j][1] - b[i][1]) + b[i][0]) ano = !ano;
  }
  return ano;
}

export const obal = (b) => b.reduce((o, [x, y]) =>
  [Math.min(o[0], x), Math.min(o[1], y), Math.max(o[2], x), Math.max(o[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);

// Ponechá část mnohoúhelníku, kde n·p + d >= 0.
export function orizni(b, nx, ny, d) {
  const ven = [];
  for (let i = 0; i < b.length; i++) {
    const p = b[i], q = b[(i + 1) % b.length];
    const hp = nx * p[0] + ny * p[1] + d, hq = nx * q[0] + ny * q[1] + d;
    if (hp >= 0) ven.push(p);
    if ((hp > 0 && hq < 0) || (hp < 0 && hq > 0)) {
      const t = hp / (hp - hq);
      ven.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return ven;
}

// Rozdělí libovolnou plochu (i s dírami) na trojúhelníky orientované proti směru hodin.
export function trojuhelniky(obrys, diry = []) {
  const vse = [...obrys], zac = [];
  for (const d of diry) { zac.push(vse.length); vse.push(...d); }
  const t = earcut(vse.flat(), zac), ven = [];
  for (let i = 0; i < t.length; i += 3) {
    const tri = [vse[t[i]], vse[t[i + 1]], vse[t[i + 2]]], p = plochaSeZnamenkem(tri);
    if (Math.abs(p) > 0.001) ven.push(p > 0 ? tri : tri.reverse());
  }
  return ven;
}

// Z čáry (osa ulice) udělá pás dané šířky. Vrací vypuklé dílky.
export function pas(body, sirka) {
  const necham = body.map((p, i) => !i || Math.hypot(p[0] - body[i - 1][0], p[1] - body[i - 1][1]) > 0.05), b = body.filter((_, i) => necham[i]);
  if (b.length < 2) return [];
  // sirka = jedno číslo, nebo [vlevo, vpravo] se vzdáleností kraje v každém bodě
  const [vlevo, vpravo] = Array.isArray(sirka) ? sirka.map((k) => k.filter((_, i) => necham[i])) : [b.map(() => sirka / 2), b.map(() => sirka / 2)], L = [], P = [];
  const smer = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
  for (let i = 0; i < b.length; i++) {
    const s1 = smer(b[Math.max(0, i - 1)], b[Math.max(1, i)]), s2 = smer(b[Math.min(i, b.length - 2)], b[Math.min(i + 1, b.length - 1)]);
    let nx = -(s1[1] + s2[1]), ny = s1[0] + s2[0];
    const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    const k = 1 / Math.max(0.5, nx * -s1[1] + ny * s1[0]), kl = vlevo[i] * k, kp = vpravo[i] * k;   // roztažení v zatáčce
    L.push([b[i][0] + nx * kl, b[i][1] + ny * kl]); P.push([b[i][0] - nx * kp, b[i][1] - ny * kp]);
  }
  const ven = [];
  for (let i = 0; i + 1 < b.length; i++) {
    for (const t of [[P[i], P[i + 1], L[i + 1]], [P[i], L[i + 1], L[i]]]) if (plochaSeZnamenkem(t) > 0.001) ven.push(t);
  }
  // Kulaté konce, aby na křižovatkách nevznikly zářezy.
  for (const i of [0, b.length - 1]) {
    const [x, y] = b[i], w = Math.min(vlevo[i], vpravo[i]);
    ven.push(Array.from({ length: 8 }, (_, i) => [x + w * Math.cos((i + 0.5) * Math.PI / 4), y + w * Math.sin((i + 0.5) * Math.PI / 4)]));
  }
  return ven;
}

// Nejmenší natočený obdélník kolem tvaru: směr delší strany, střed, délka, šířka.
export function obdelnik(b) {
  let nej = null;
  for (let i = 0; i < b.length; i++) {
    const p = b[i], q = b[(i + 1) % b.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < 0.3) continue;
    const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d;
    let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
    for (const [x, y] of b) {
      const a = x * ux + y * uy, c = -x * uy + y * ux;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c);
    }
    const pl = (a1 - a0) * (c1 - c0);
    if (nej && pl >= nej.plocha - 0.01) continue;
    const sa = (a0 + a1) / 2, sc = (c0 + c1) / 2, stred = [sa * ux - sc * uy, sa * uy + sc * ux];
    nej = a1 - a0 >= c1 - c0
      ? { plocha: pl, stred, u: [ux, uy], delka: a1 - a0, sirka: c1 - c0 }
      : { plocha: pl, stred, u: [-uy, ux], delka: c1 - c0, sirka: a1 - a0 };
  }
  return nej;
}
