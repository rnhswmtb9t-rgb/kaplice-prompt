// Návod ke hře: kapitoly z data/navod.json vloží do mobilu.
import navod from '../data/navod.json';

const IKONY: Record<string, string> = {
  dvere: '<path d="M13 3h6v18h-6M3 12h10M9 8l4 4-4 4"/>', chuze: '<circle cx="13" cy="4.5" r="1.8"/><path d="M12.5 8 10 13l3 2.5 1 5M10 13l-2.5 7M12.5 8 9 9.5 7.5 13M12.5 8l2.5 3 3 .8"/>',
  volant: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="M3.5 10.5 9.7 11.4M20.5 10.5l-6.2.9M12 14.4V21"/>', lide: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-4 2.7-6 6-6s6 2 6 6M18 4v7M18 15v.1"/>',
  pohar: '<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3.5c0 3 1.5 5 4 5M17 5h3.5c0 3-1.5 5-4 5M12 14v4M8 21h8M9.5 18h5"/>',
  mince: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5c0-1.5 6-1.5 6 .3 0 2.2-6 2-6 4.4 0 1.8 6 1.8 6 .3"/>', pomoc: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3c.2-3.4 5.6-3.2 5.4.1-.1 2-2.7 2.2-2.7 4.2M12 17v.1"/>',
};
export const ikona = (co: string) => { const i = document.createElement('i'); i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[co]}</svg>`; return i; };
export function postavNavod() {
  const kam = document.getElementById('navod-text')!;
  for (const k of navod.kapitoly) {
    const s = document.createElement('section'), h = document.createElement('h3'), u = document.createElement('ul'), i = ikona(k.ikona); s.className = `navod-${k.ikona}`;
    h.append(i, k.nadpis); for (const b of k.body) { const l = document.createElement('li'); l.textContent = b; u.append(l); } s.append(h, u); kam.append(s);
  }
  document.getElementById('uvod-navod')!.textContent = navod.tlacitko;
}
