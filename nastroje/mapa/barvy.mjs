// Barvy hrubé verze města. Čísla jsou v běžném zápisu #RRGGBB.
export const POVRCHY = {
  trava: '#8fb573', louka: '#a3bd74', pole: '#cdb983', les: '#5f8a55', mesto: '#b3bb92', lom: '#b9ae9c', dno: '#7d8a72',
};
export const CESTY = {
  silnice: '#6d6f76', obytna: '#7c7d82', sluzebni: '#87888a', chodnik: '#c9c1b0', pesina: '#c2a97f', dlazba: '#cbc3b5',
  tartan: '#b85a4c', dlazbaSeda: '#a7a297',
  parkoviste: '#85868a', hriste: '#6fa56a', piskoviste: '#dcc58c', voda: '#5b9fc0', bazen: '#3fb4c6', most: '#a9a49a',
};
export const OMITKY = ['#ecd9a8', '#f0e4cc', '#e3bf8e', '#d9a58a', '#cfd6bd', '#e6cfc0', '#dcc7a0', '#f3ead9', '#c9c4b4', '#e8c98a'];
export const PANELAKY = ['#e9e2d2', '#dfc9a4', '#cdd8dc', '#e6c7b0', '#d6dcc6'];
export const HALY = ['#b9bfc4', '#a9b3b8', '#c6c1b6'];
export const STRECHY = ['#a8513a', '#b4614a', '#94473a', '#8a5a4a', '#7a5650'];
export const PLOCHE = ['#8f8c86', '#9a958c', '#85847f'];
export const KAMEN = '#b8b1a3';

// Plynulá drobná změna odstínu, ať vedle sebe nestojí dva úplně stejné domy.
export function odstin(hex, kolik) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.max(0, Math.min(255, Math.round(c * (1 + kolik)))));
}
