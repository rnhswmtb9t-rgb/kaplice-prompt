// Minigolf na koupališti: dráhy v parku a hra při pohledu shora. Míří se tahem prstu dozadu jako prakem.
import * as THREE from 'three';
import data from '../data/golf.json';
import type { Fyzika } from './fyzika';
import { DIRA, Kulicka, MICEK, drahaMireni, posun, type Jamka, type Prekazka } from './golf-fyzika';
import type { Mapa } from './mapa';
import type { Prusvih } from './prusvih';
import { tabule } from './rekord';
import { barva, dil, kvadr, slep, tyc } from './tvary';
import { cink, fanfara, tuk, zblunk } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, JAMKY = data.jamky as unknown as Jamka[], PAR = JAMKY.reduce((s, j) => s + j.par, 0), ULOZENI = 'kaplice-golf', $ = (id: string) => document.getElementById(id)!;
interface Svet { mapa: Mapa; fyzika: Fyzika; prusvih: Prusvih; scena: THREE.Scene; zvuky: () => boolean; vibruj: (ms: number) => void; zavreno: () => void }

export class Golf {
  otevreny = false; ktera = 0; udery: number[] = []; nej = 0; k!: Kulicka; readonly skupina = new THREE.Group(); private platno = $('golf-platno') as HTMLCanvasElement; private c = this.platno.getContext('2d')!; private tah: { x: number; y: number; dx: number; dy: number } | null = null; private ceka = 0; private cas = 0; private otoc = false; private m = 1; private sx = 0; private sy = 0; private krouzky: { x: number; y: number; t: number }[] = [];

  constructor(private s: Svet) {
    try { const n = Number(sklad.getItem(ULOZENI) ?? 0); if (Number.isFinite(n) && n >= JAMKY.length) this.nej = n; } catch { /* soukromý režim */ }
    this.postavVParku(); const p = this.platno, bod = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
    p.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.k.stav !== 'stoji' || this.ceka > 0 || !$('golf-vysledek').hidden) return; p.setPointerCapture?.(e.pointerId); this.tah = { ...bod(e), dx: 0, dy: 0 }; });
    p.addEventListener('pointermove', (e) => { if (this.tah) { const q = bod(e); this.tah.dx = q.x - this.tah.x; this.tah.dy = q.y - this.tah.y; } });
    p.addEventListener('pointerup', () => { const z = this.zamer(); this.tah = null; if (z) this.odpal(z.uhel, z.sila); }); p.addEventListener('pointercancel', () => { this.tah = null; });
    $('golf-konec').textContent = $('golf-stacilo').textContent = T.konec; $('golf-dal').textContent = T.dal; $('golf-konec').onclick = $('golf-stacilo').onclick = () => this.zavri(); $('golf-dal').onclick = () => this.dalsi(); addEventListener('keydown', (e) => { if (this.otevreny && e.code === 'Escape') this.zavri(); });
  }
  // --- pět malých drah na trávě u bazénku ---
  private postavVParku() {
    const { mapa, fyzika, scena } = this.s, M = data.misto, z = -M.sever, y0 = mapa.vyska(M.x, z), kusy: THREE.BufferGeometry[] = [];
    M.drahy.forEach((dx, i) => {
      const x = M.x + dx, L = M.delka, y = mapa.vyska(x, z), dej = (...g: THREE.BufferGeometry[]) => kusy.push(...g.map((q) => q.translate(dx, y - y0 + 0.02, 0)));
      dej(kvadr(1.3, 0.1, L, 0, 0.03, 0, '#4fa35a'), kvadr(0.1, 0.24, L + 0.2, -0.68, 0.09, 0, '#b5793f'), kvadr(0.1, 0.24, L + 0.2, 0.68, 0.09, 0, '#b5793f'), kvadr(1.46, 0.24, 0.1, 0, 0.09, -L / 2 - 0.05, '#b5793f'), kvadr(1.46, 0.24, 0.1, 0, 0.09, L / 2 + 0.05, '#b5793f'));
      dej(barva(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 10).translate(0, 0.09, L / 2 - 0.7), '#1d1f22'), tyc([0, 0.08, L / 2 - 0.7], [0, 1.15, L / 2 - 0.7], 0.018, '#e9e7e0'), kvadr(0.32, 0.2, 0.02, 0.16, 1.04, L / 2 - 0.7, ['#d8432f', '#ffc928', '#3d7ea6', '#e07a5f', '#8a5a94'][i]), barva(new THREE.IcosahedronGeometry(0.06, 1).translate(0.1, 0.14, -L / 2 + 0.6), '#ffffff'));
      dej(...[[kvadr(0.9, 0.2, 0.12, 0, 0.18, 0.2, '#e07a5f').rotateY(0.5)], [kvadr(0.75, 0.2, 0.12, -0.27, 0.18, 0.3, '#e07a5f')], [kvadr(0.7, 0.2, 0.12, -0.3, 0.18, -0.8, '#3d7ea6'), kvadr(0.7, 0.2, 0.12, 0.3, 0.18, 0.9, '#3d7ea6')], [barva(new THREE.IcosahedronGeometry(0.17, 1).scale(1, 0.8, 1.4).translate(-0.2, 0.2, 0.1), '#ffc928'), barva(new THREE.IcosahedronGeometry(0.1, 1).translate(-0.2, 0.42, -0.08), '#ffc928'), barva(new THREE.ConeGeometry(0.04, 0.1, 5).rotateX(-Math.PI / 2).translate(-0.2, 0.41, -0.21), '#e8792c')], [barva(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 12).translate(0, 0.09, -0.2), '#5db7d6'), kvadr(0.6, 0.2, 0.1, 0, 0.18, 1.5, '#8a5a94')]][i]);
      fyzika.zaparkuj(`golf ${i}`, { x, y, z, uhel: 0, sirka: 1.46, vyska: 0.22, delka: L + 0.2 });
    });
    const s = dil(slep(...kusy)); s.position.set(M.x, y0, z); this.skupina.add(s);
    const C = data.cedule, cy = mapa.vyska(C.x, -C.sever), pis = (k: CanvasRenderingContext2D, W: number, V: number) => { k.fillStyle = '#2f7d5b'; k.fillRect(0, 0, W, V); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `800 ${V * 0.46}px system-ui, sans-serif`; k.fillText(T.cedule, W / 2, V * 0.36); k.fillStyle = '#ffe9a8'; k.font = `600 ${V * 0.17}px system-ui, sans-serif`; k.fillText(T.ceduleDole, W / 2, V * 0.78, W * 0.94); };
    for (const u of [0, Math.PI]) { const t = tabule(3, 0.95, pis); t.m.position.set(C.x, cy + 2.35, -C.sever); t.m.rotation.y = u; t.m.translateZ(0.05); this.skupina.add(t.m); }
    const st = dil(slep(kvadr(3.1, 1.05, 0.08, 0, 2.35, 0, '#e9e7e0'), ...[-1.35, 1.35].map((x) => kvadr(0.09, 2.8, 0.09, x, 1.4, 0, '#7a5a3a')), kvadr(0.7, 0.9, 0.35, 2.1, 0.45, 0, '#b5793f'), ...[1.95, 2.1, 2.25].map((x) => tyc([x, 0.8, 0], [x + 0.06, 1.35, 0.03], 0.02, '#c9ced1')))); st.position.set(C.x, cy, -C.sever); this.skupina.add(st);
    for (const [i, x, w] of [[0, -1.35, 0.15], [1, 1.35, 0.15], [2, 2.1, 0.7]]) fyzika.zaparkuj(`golf cedule ${i}`, { x: C.x + x, y: cy, z: -C.sever, uhel: 0, sirka: w, vyska: 1.4, delka: 0.3 }); scena.add(this.skupina);
  }
  vidi(oko: THREE.Vector3) { this.skupina.visible = Math.hypot(oko.x - data.misto.x, oko.z + data.misto.sever) < 170; }

  // --- hra ---
  otevri() { this.otevreny = true; $('golf').hidden = false; document.documentElement.classList.add('zavod'); this.udery = []; this.jamka(0); }
  zavri() { if (!this.otevreny) return; this.otevreny = false; this.tah = null; $('golf').hidden = true; document.documentElement.classList.remove('zavod'); this.s.zavreno(); }
  jamka(i: number) { this.ktera = i; this.udery[i] = 0; this.k = new Kulicka(JAMKY[i]); this.ceka = 0; this.tah = null; this.krouzky = []; $('golf-vysledek').hidden = true; $('golf-rada').textContent = i ? JAMKY[i].rada : `${JAMKY[0].rada} ${T.navod}`; this.napis(); }
  private napis() { const j = JAMKY[this.ktera]; $('golf-jmeno').textContent = T.jamka.replace('{ktera}', String(this.ktera + 1)).replace('{jmeno}', j.jmeno); $('golf-udery').textContent = `${T.uder.replace('{kolik}', String(this.udery[this.ktera]))}, ${T.par.replace('{par}', String(j.par))}`; }
  odpal(uhel: number, sila: number) { if (this.k.stav !== 'stoji' || this.ceka > 0) return; this.udery[this.ktera]++; this.k.odpal(uhel, sila); $('golf-rada').textContent = ''; if (this.s.zvuky()) tuk(sila); this.s.vibruj(15); this.napis(); }
  // Tah prstu dozadu: směr je opačný, délka je síla.
  private zamer() { const t = this.tah; if (!t) return null; const d = Math.hypot(t.dx, t.dy), max = Math.min(innerWidth, innerHeight) * 0.42; if (d < 14) return null; const [x, y] = this.otoc ? [-t.dy, -t.dx] : [-t.dx, t.dy]; return { uhel: Math.atan2(y, x), sila: Math.min(1, Math.max(0.06, (d - 10) / max)) }; }
  private vJamce() {
    const j = JAMKY[this.ktera], u = this.udery[this.ktera], posledni = this.ktera === JAMKY.length - 1; this.ceka = 0; const radky: string[] = []; let nadpis = this.k.stav !== 'vjamce' ? T.dost : u === 1 ? T.napoprve : u < j.par ? T.podPar : u === j.par ? T.par0 : T.nadPar;
    radky.push(`${T.uder.replace('{kolik}', String(u))}, ${T.par.replace('{par}', String(j.par))}`);
    if (posledni) {
      const { prusvih } = this.s, celkem = this.udery.reduce((a, b) => a + b, 0), poprve = !this.nej, rekord = poprve || celkem < this.nej, mince = (poprve ? data.odmena.poprve : data.odmena.znovu) + (celkem <= PAR && (poprve || this.nej > PAR) ? data.odmena.podPar : 0); nadpis = T.vysledky; radky.unshift(...JAMKY.map((q, i) => `${q.jmeno}: ${this.udery[i]} (${T.par.replace('{par}', String(q.par))})`)); radky.pop();
      radky.push(T.celkem.replace('{kolik}', String(celkem)).replace('{par}', String(PAR))); if (rekord) { this.nej = celkem; radky.push(T.rekord); try { sklad.setItem(ULOZENI, String(celkem)); } catch { /* soukromý režim */ } } else radky.push(T.nej.replace('{kolik}', String(this.nej))); prusvih.vydelej(mince); radky.push(T.mince.replace('{kolik}', String(mince))); if (this.s.zvuky()) fanfara();
    }
    $('golf-nadpis').textContent = nadpis; $('golf-radky').replaceChildren(...radky.map((t) => { const e = document.createElement('p'); e.textContent = t; return e; })); $('golf-dal').textContent = posledni ? T.znovu : T.dal; $('golf-vysledek').hidden = false;
  }
  private dalsi() { if (this.ktera === JAMKY.length - 1) { this.udery = []; this.jamka(0); } else this.jamka(this.ktera + 1); }

  snimek(dt: number) {
    const { k } = this, zvuk = this.s.zvuky(); this.cas += dt; const pred = k.stav; if ($('golf-vysledek').hidden) k.krok(dt); if (k.naraz > 1.2 && zvuk) tuk(Math.min(0.8, k.naraz / 14)); if (k.naraz > 6) this.s.vibruj(10); k.naraz = 0;
    if (pred === 'jede' && k.stav === 'vjamce') { this.ceka = 0.9; if (zvuk) cink(); this.s.vibruj(50); } else if (pred === 'jede' && k.stav === 'voda') { this.udery[this.ktera]++; this.krouzky.push({ x: k.x, y: k.y, t: 0 }); this.ceka = 0.9; $('golf-rada').textContent = T.voda; if (zvuk) zblunk(); this.napis(); } else if (pred === 'jede' && k.stav === 'stoji' && this.udery[this.ktera] >= data.nejvic) this.ceka = 0.5;
    if (this.ceka > 0 && (this.ceka -= dt) <= 0) { if (k.stav === 'voda') { k.zVody(); if (this.udery[this.ktera] >= data.nejvic) this.vJamce(); } else this.vJamce(); }
    for (const q of this.krouzky) q.t += dt; this.krouzky = this.krouzky.filter((q) => q.t < 1.2); this.kresli();
  }

  // --- kreslení ---
  private cesta(b: number[][], ox = 0, oy = 0) { const { c } = this; c.beginPath(); b.forEach(([x, y], i) => { if (i) c.lineTo(x + ox, y + oy); else c.moveTo(x + ox, y + oy); }); c.closePath(); }
  private kresli() {
    const { c, platno: p, k } = this, j = k.j, r = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight; if (p.width !== Math.round(W * r) || p.height !== Math.round(H * r)) { p.width = Math.round(W * r); p.height = Math.round(H * r); }
    const xs = j.obrys.map((b) => b[0]), ys = j.obrys.map((b) => b[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); this.otoc = W > H; const nahore = this.otoc ? 62 : 128, dole = this.otoc ? 42 : 92, w = this.otoc ? y1 - y0 : x1 - x0, h = this.otoc ? x1 - x0 : y1 - y0; this.m = Math.min((W - 44) / (w + 0.8), (H - nahore - dole) / (h + 0.8)); this.sx = W / 2; this.sy = nahore + (H - nahore - dole) / 2;
    // Od téhle chvíle se kreslí v krocích na dráze. Na šířku je dráha otočená o čtvrt otáčky.
    c.setTransform(r, 0, 0, r, 0, 0); this.podklad(W, H); const m = this.m * r, X = this.sx * r, Y = this.sy * r, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (this.otoc) c.setTransform(0, m, m, 0, X - cy * m, Y - cx * m); else c.setTransform(m, 0, 0, -m, X - cx * m, Y + cy * m);
    const stin = this.otoc ? [0.14, 0.14] : [0.14, -0.14]; c.lineJoin = 'round';
    c.save(); c.translate(stin[0], stin[1]); this.cesta(j.obrys); c.lineWidth = 0.72; c.strokeStyle = 'rgba(30,40,50,.28)'; c.stroke(); c.restore();
    this.cesta(j.obrys); c.lineWidth = 0.72; c.strokeStyle = '#7d4f28'; c.stroke(); c.lineWidth = 0.6; c.strokeStyle = '#b5793f'; c.stroke(); c.fillStyle = '#4fa35a'; c.fill();
    c.save(); this.cesta(j.obrys); c.clip(); c.fillStyle = '#58ad63'; for (let y = Math.floor(y0); y < y1; y += 2) c.fillRect(x0 - 1, y, x1 - x0 + 2, 1); c.lineWidth = 0.16; c.strokeStyle = 'rgba(20,50,30,.35)'; this.cesta(j.obrys); c.stroke();
    for (const q of j.pisek) { this.cesta(q); c.fillStyle = '#e8d29a'; c.fill(); c.lineWidth = 0.1; c.strokeStyle = '#c9ae70'; c.stroke(); c.fillStyle = '#cdb273'; for (let i = 0; i < 14; i++) { const [a, b] = q[0], [d, e] = q[2]; c.fillRect(a + (d - a) * ((i * 0.37) % 0.9 + 0.05), b + (e - b) * ((i * 0.61) % 0.9 + 0.05), 0.07, 0.07); } }
    for (const q of j.voda) { this.cesta(q); c.lineWidth = 0.42; c.strokeStyle = '#efe8d8'; c.stroke(); c.fillStyle = '#4cb1d4'; c.fill(); c.save(); this.cesta(q); c.clip(); c.lineWidth = 0.07; c.strokeStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 7; i++) { const y = q[0][1] + 0.35 + i * 0.58; c.beginPath(); for (let x = q[0][0] - 0.6; x < q[1][0] + 0.8; x += 0.25) c.lineTo(x, y + Math.sin(x * 2.6 + this.cas * 1.8 + i) * 0.1); c.stroke(); } for (const o of this.krouzky) { c.beginPath(); c.arc(o.x, o.y, 0.2 + o.t * 1.1, 0, 7); c.strokeStyle = `rgba(255,255,255,${1 - o.t / 1.2})`; c.lineWidth = 0.1; c.stroke(); } c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(j.start[0], j.start[1], 0.42, 0, 7); c.fill();
    const [jx, jy] = j.jamka; c.fillStyle = '#e6efe4'; c.beginPath(); c.arc(jx, jy, DIRA + 0.07, 0, 7); c.fill(); c.fillStyle = '#17261b'; c.beginPath(); c.arc(jx, jy, DIRA, 0, 7); c.fill(); c.restore();
    for (const q of j.prekazky) this.prekazka(q, stin);
    // míření
    const z = this.zamer(); if (z && k.stav === 'stoji') { const b = drahaMireni(k, z.uhel); c.lineWidth = 0.09; c.setLineDash([0.22, 0.2]); c.strokeStyle = '#fff'; c.beginPath(); b.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); c.setLineDash([]); const l = 0.6 + z.sila * 2.2, ux = Math.cos(z.uhel), uy = Math.sin(z.uhel); c.strokeStyle = c.fillStyle = z.sila > 0.75 ? '#d8432f' : z.sila > 0.4 ? '#f08a2c' : '#ffc928'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(k.x + ux * 0.3, k.y + uy * 0.3); c.lineTo(k.x + ux * l, k.y + uy * l); c.stroke(); c.beginPath(); c.moveTo(k.x + ux * (l + 0.4), k.y + uy * (l + 0.4)); c.lineTo(k.x + ux * l - uy * 0.3, k.y + uy * l + ux * 0.3); c.lineTo(k.x + ux * l + uy * 0.3, k.y + uy * l - ux * 0.3); c.fill(); }
    if (k.stav !== 'voda') { const s = k.stav === 'vjamce' ? 0.8 : 1; c.fillStyle = 'rgba(20,40,30,.35)'; c.beginPath(); c.arc(k.x + stin[0] * 0.5, k.y + stin[1] * 0.5, MICEK * s, 0, 7); c.fill(); c.fillStyle = k.stav === 'vjamce' ? '#c9d2cb' : '#fff'; c.beginPath(); c.arc(k.x, k.y, MICEK * s, 0, 7); c.fill(); }
    if (k.stav === 'stoji' && !this.tah && !this.ceka) { c.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(this.cas * 4)})`; c.lineWidth = 0.07; c.beginPath(); c.arc(k.x, k.y, 0.42 + Math.sin(this.cas * 4) * 0.05, 0, 7); c.stroke(); }
    // vlajka stojí vždycky svisle na obrazovce
    c.setTransform(r, 0, 0, r, 0, 0); const [fx, fy] = this.naObraz(jx, jy, cx, cy), v = this.m; if (k.stav !== 'vjamce') { c.strokeStyle = '#f4f1e8'; c.lineWidth = Math.max(2, v * 0.07); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - v * 1.3); c.stroke(); c.fillStyle = '#d8432f'; c.beginPath(); c.moveTo(fx, fy - v * 1.32); c.lineTo(fx + v * (0.75 + Math.sin(this.cas * 3) * 0.05), fy - v * 1.08); c.lineTo(fx, fy - v * 0.84); c.fill(); }
  }
  // Kde na obrazovce leží bod dráhy (pro vlajku a zkoušky)
  naObraz(x: number, y: number, cx: number, cy: number): [number, number] { return this.otoc ? [this.sx + (y - cy) * this.m, this.sy + (x - cx) * this.m] : [this.sx + (x - cx) * this.m, this.sy - (y - cy) * this.m]; }
  private podklad(W: number, H: number) { const { c } = this; c.fillStyle = '#e6dcc6'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(150,130,95,.28)'; c.lineWidth = 1.5; const d = 46; c.beginPath(); for (let x = (W / 2) % d; x < W; x += d) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = (H / 2) % d; y < H; y += d) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); }
  private prekazka(q: Prekazka, stin: number[]) {
    const { c, k } = this, [ox, oy] = posun(q, k.t), tvar = (a: number, b: number) => { if (q.kruh) { c.beginPath(); c.arc(q.kruh[0] + ox + a, q.kruh[1] + oy + b, q.kruh[2], 0, 7); } else this.cesta(q.body!, ox + a, oy + b); };
    if (q.kachna) { const [[ax, ay], , [bx, by]] = q.body!, x = (ax + bx) / 2 + ox, y = (ay + by) / 2 + oy, s = Math.sign(posun(q, k.t + 0.02)[0] - ox) || q.kachna, w = (bx - ax) / 2; c.fillStyle = 'rgba(20,40,30,.3)'; c.beginPath(); c.ellipse(x + stin[0], y + stin[1], w, w * 0.62, 0, 0, 7); c.fill(); c.fillStyle = '#f0b400'; c.beginPath(); c.ellipse(x, y, w, w * 0.62, 0, 0, 7); c.fill(); c.fillStyle = q.barva; c.beginPath(); c.ellipse(x - s * 0.08, y, w * 0.82, w * 0.46, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + s * w * 0.5, y, w * 0.44, 0, 7); c.fill(); c.fillStyle = '#e8792c'; c.beginPath(); c.ellipse(x + s * w * 0.98, y, w * 0.2, w * 0.15, 0, 0, 7); c.fill(); c.fillStyle = '#2b2a33'; for (const o of [-1, 1]) { c.beginPath(); c.arc(x + s * w * 0.66, y + o * w * 0.2, 0.07, 0, 7); c.fill(); } return; }
    c.fillStyle = 'rgba(20,40,30,.3)'; tvar(stin[0], stin[1]); c.fill(); c.fillStyle = q.barva; tvar(0, 0); c.fill(); c.lineWidth = 0.09; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(); if (q.kruh) { c.fillStyle = '#d8432f'; c.beginPath(); c.arc(q.kruh[0], q.kruh[1], q.kruh[2] * 0.5, 0, 7); c.fill(); }
  }
}
