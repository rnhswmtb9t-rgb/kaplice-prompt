// Drobní pomocníci na kreslení do plochy miniher.
export type G = CanvasRenderingContext2D;
export const INK = '#2b2a33', PAPIR = '#fffaf0', ZLUTA = '#ffc928', ZELENA = '#3f9a4a', CERVENA = '#c8402f';
export const vyber = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
export const zamichej = <X>(a: readonly X[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const mez = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function box(g: G, x: number, y: number, w: number, h: number, r: number, barva: string, okraj = '', tl = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = barva; g.fill(); if (okraj) { g.strokeStyle = okraj; g.lineWidth = tl; g.stroke(); } }
export function kruh(g: G, x: number, y: number, r: number, barva: string, okraj = '', tl = 2) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (barva) { g.fillStyle = barva; g.fill(); } if (okraj) { g.strokeStyle = okraj; g.lineWidth = tl; g.stroke(); } }
export function cara(g: G, body: number[][], barva: string, tl = 3) { g.beginPath(); body.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = barva; g.lineWidth = tl; g.stroke(); }
export function psat(g: G, t: string, x: number, y: number, vel: number, barva = INK, zar: CanvasTextAlign = 'center', sirka = 0) { g.font = `800 ${vel}px system-ui, sans-serif`; if (sirka) { const w = g.measureText(t).width; if (w > sirka) g.font = `800 ${Math.max(11, vel * sirka / w)}px system-ui, sans-serif`; } g.fillStyle = barva; g.textAlign = zar; g.textBaseline = 'middle'; g.fillText(t, x, y); }
// Delší text zalomený do řádků; vrátí, kolik jich bylo.
export function odstavec(g: G, t: string, x: number, y: number, sirka: number, vel: number, barva = INK) { g.font = `700 ${vel}px system-ui, sans-serif`; const radky: string[] = []; for (const cast of t.split('\n')) { let r = ''; for (const s of cast.split(' ')) { if (r && g.measureText(`${r} ${s}`).width > sirka) { radky.push(r); r = s; } else r = r ? `${r} ${s}` : s; } radky.push(r); } g.fillStyle = barva; g.textAlign = 'center'; g.textBaseline = 'middle'; radky.forEach((r, i) => g.fillText(r, x, y + (i - (radky.length - 1) / 2) * vel * 1.3)); return radky.length; }
export const hvezdPodle = (v: number, [a, b, c]: number[]) => (v >= c ? 3 : v >= b ? 2 : v >= a ? 1 : 0);
export const sekund = (n: number) => `${n.toFixed(1).replace('.', ',')} s`;
