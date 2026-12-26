// Cedule se jménem pro místa, kde není žádná ulice: ovál, školní dvůr. Obrysy jsou v data/pojmenovana-mista.json.
import data from '../data/pojmenovana-mista.json';

export function jmenoMista(x: number, z: number): string | undefined {
  const y = -z;
  return data.mista.find(({ obrys: o }) => {
    let uvnitr = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [ax, ay] = o[i], [bx, by] = o[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) uvnitr = !uvnitr; }
    return uvnitr;
  })?.jmeno;
}
