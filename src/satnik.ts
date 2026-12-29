// Úprava postavičky: pokojíček, kde se vybírá vzhled jako v simulátoru života. Možnosti jsou v data/postavicka.json, tvary v postava-tvary.ts.
import * as THREE from 'three';
import data from '../data/postavicka.json';
import type { Mise } from './mise';
import type { Nakup } from './nakup';
import { PATRO, Pokoj } from './pokoj';
import { OBLEK, Postava, type Vzhled } from './postava';
import { dohromady, tvarHlavy, tvarRuky, tvarTrupu, VYSOKE } from './postava-tvary';
import type { Prusvih } from './prusvih';
import type { Rozhrani } from './rozhrani';
import { spolecne } from './svetlo';
import { barva, kvadr, slep } from './tvary';
import { holicstvi } from './strih-pokojik';
import { fotkaTvaru, ZBOZI } from './zbozi';
import { cink } from './zvuky';
import { sklad } from './sklad';

interface Radek { klic: string; jmeno: string; barvy?: string; bez?: boolean; obrazky?: string; volby?: [string | number | boolean, string, string?][] }
interface Zalozka { id: string; jmeno: string; pohled: string; radky: Radek[] }
const T = data.texty, ZALOZKY = data.zalozky as unknown as Zalozka[], BARVY = data.barvy as Record<string, string[]>, ULOZENI = 'kaplice-postava', $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
const RADKY = ZALOZKY.flatMap((z) => z.radky);
// U holiče se mění jen hlava a jeho vlastní střihy jsou v nabídce první
const U_HOLICE: Zalozka = { id: 'holic', jmeno: '', pohled: 'hlava', radky: ['strih', 'vlasy', 'vous'].map((k) => { const r = RADKY.find((q) => q.klic === k)!, jeho = (v: unknown[]) => String(v[2] ?? '').startsWith('holic:'); return r.volby ? { ...r, volby: [...r.volby.filter(jeho), ...r.volby.filter((v) => !jeho(v))] } : r; }) }, ULOZENI_HOLIC = 'kaplice-holic';
const HOLE = { pokryvka: 'zadna', krk: 'zadny', batoh: null, doplnky: ['plast'] };

function pokojicek() {
  const p = new Pokoj({ x: 0, z: 0 }, 6.4, 4.6, 30, { podlaha: '#c79a68', spara: '#8a5f3c', stena: '#cfdfe2', pas: '#e9e2d0', pozadi: '#2b3a44' }, 0.4), kruh = (r: number, y: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, 0.02, 22).translate(0, y, 0), hex);
  p.dej(slep(kruh(1.15, 0.01, '#a8443a'), kruh(0.95, 0.015, '#f0d9a8'), kruh(0.72, 0.02, '#a8443a')), 0, 0.2);
  p.dej(slep(kvadr(1.5, 2.2, 0.6, 0, 1.1, 0, '#8a5a38'), ...[-0.37, 0.37].map((x) => kvadr(0.68, 2, 0.03, x, 1.1, 0.31, '#a8744a')), ...[-0.08, 0.08].map((x) => kvadr(0.04, 0.2, 0.04, x, 1.1, 0.34, '#f0c545'))), -2.2, -1.95);
  p.dej(slep(kvadr(0.9, 2, 0.06, 0, 1.1, 0, '#f0d58a'), kvadr(0.76, 1.86, 0.02, 0, 1.1, 0.03, '#bfe0ea'), barva(new THREE.PlaneGeometry(0.12, 1.5).rotateZ(-0.35).translate(-0.1, 1.15, 0.045), '#e9f6fa')), -0.75, -2.2);
  p.dej(slep(kvadr(1.7, 0.3, 1, 0, 0.2, 0, '#8a5a38'), kvadr(1.66, 0.2, 0.96, 0, 0.42, 0, '#f6f1e2'), kvadr(1.2, 0.24, 1, 0.24, 0.42, 0, '#3f7fb5'), kvadr(0.4, 0.14, 0.7, -0.6, 0.58, 0, '#ffffff'), kvadr(0.08, 0.9, 1, -0.86, 0.45, 0, '#8a5a38')), 2.1, -1.7);
  p.dej(slep(barva(new THREE.IcosahedronGeometry(0.2, 1).translate(0, 0.2, 0), '#f5f4ef'), ...[[0, 0.38, 0.06], [0.16, 0.24, 0.1], [-0.13, 0.22, 0.14]].map(([x, y, z]) => barva(new THREE.IcosahedronGeometry(0.05, 0).translate(x, y, z), '#26272d'))), 1.5, -0.7);
  p.napis('MŮJ HOOD', 1.5, 2.2, -2.27, 1.6, 0.5, '#a8231f', '#ffffff'); p.hotovo(); return p;
}

export class Satnik {
  otevreny = false; vzhled: Vzhled = { ...OBLEK }; private pokoj: Pokoj | null = null; private figura = new Postava(); private oko = new THREE.PerspectiveCamera(34, 1, 0.1, 60); private zalozka = ZALOZKY[0]; private uhel = 0; private cilUhel = 0; private blizko = 0; private kde = new THREE.Vector3(0, PATRO, 0.2); private prst: number | null = null; private drive = 0; private mava = 0;
  // Návštěva holiče: puvodni = vzhled před stříháním, konec = co udělat po výběru
  private holic: { puvodni: Vzhled; konec: (ostrihat: boolean) => void } | null = null; private holicstvi: Pokoj | null = null; private stary: Vzhled | null = null; strihu = 0; private odemceno = new Set<string>();
  constructor(private s: { prusvih: Prusvih; zvuky: () => boolean; postava: Postava; nakup: Nakup; mise: Mise; ui: Rozhrani; kreslic: THREE.WebGLRenderer; hlaska: (t: string) => void }) {
    try { const u = JSON.parse(sklad.getItem(ULOZENI_HOLIC) ?? 'null'); if (u) { this.strihu = Number(u.strihu) || 0; this.odemceno = new Set(u.umi); } } catch { /* poškozené uložení */ }
    try { const u = JSON.parse(sklad.getItem(ULOZENI) ?? 'null'); if (u) for (const r of RADKY) { const v = u[r.klic], ok = r.barvy ? BARVY[r.barvy].includes(v) || (r.bez && v === null) || v === (OBLEK as unknown as Record<string, unknown>)[r.klic] : r.volby!.some((q) => q[0] === v && this.smi(q[2])); if (ok) (this.vzhled as unknown as Record<string, unknown>)[r.klic] = v; } } catch { /* poškozené uložení */ }
    this.obleceni(); s.mise.zmenaCepice = () => this.obleceni(); const p = $('satnik-pohled');
    p.addEventListener('pointerdown', (e) => { this.prst = e.pointerId; this.drive = e.clientX; p.setPointerCapture(e.pointerId); }); p.addEventListener('pointermove', (e) => { if (e.pointerId !== this.prst) return; this.cilUhel += (e.clientX - this.drive) * 0.012; this.drive = e.clientX; }); for (const u of ['pointerup', 'pointercancel'] as const) p.addEventListener(u, () => { this.prst = null; });
    $('satnik-nahoda').onclick = () => (this.holic ? this.prekvap() : this.nahoda()); $('satnik-hotovo').onclick = () => (this.holic ? this.ostrihat() : this.zavri()); this.lista();
  }
  // Horní lišta a tlačítka: záložky doma, u holiče jen cesta zpátky
  private lista() {
    $('satnik-nahoda').textContent = this.holic ? T.holic.nahoda : T.nahoda; $('satnik-hotovo').textContent = T.hotovo; ($('satnik-hotovo') as HTMLButtonElement).disabled = false;
    if (this.holic) { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = T.holic.jmeno; b.textContent = T.holic.zpet; b.dataset.id = 'zpet'; b.onclick = () => this.odHolice(false); $('satnik-zalozky').replaceChildren(n, b); return; }
    $('satnik-zalozky').replaceChildren(...ZALOZKY.map((z) => { const b = document.createElement('button'); b.textContent = z.jmeno; b.dataset.id = z.id; b.onclick = () => { this.zalozka = z; this.kresli(); $('satnik-volby').scrollTop = 0; }; return b; }));
  }
  private get kuchar() { return !this.holic && this.s.mise.nosi; }
  private smi(klic?: string) { return !klic || (klic.startsWith('holic:') ? !!this.holic || this.odemceno.has(klic.slice(6)) : klic.startsWith('mise:') ? this.s.mise.postup[klic.slice(5)]?.hvezd === 3 : klic === 'kuchar' ? this.s.mise.maCepici : this.s.nakup.ma(klic)); }
  // Kuchařská čepice patří misi. Když ji má hráč na hlavě, jiná pokrývka se schová.
  private obleceni(): Vzhled { if (this.holic) return { ...this.vzhled, ...HOLE }; const o = this.kuchar ? { ...this.vzhled, pokryvka: 'zadna', strih: VYSOKE.includes(this.vzhled.strih) ? 'kratke' : this.vzhled.strih } : this.vzhled; this.s.postava.oblec(o); return o; }
  private uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(Object.fromEntries(RADKY.map((r) => [r.klic, (this.vzhled as unknown as Record<string, unknown>)[r.klic]])))); } catch { /* soukromý režim */ } }

  otevri() {
    this.pokoj ??= pokojicek(); this.figura.pridejDo(this.pokoj.scena); this.zobraz();
  }
  private zobraz() {
    this.otevreny = this.s.ui.otevreno = true; $('satnik').hidden = false; document.documentElement.classList.add('v-satniku'); this.uhel = this.cilUhel = 0; this.mava = 1.6; this.figura.oblec(this.obleceni()); this.kresli();
  }
  private skryj() { this.otevreny = this.s.ui.otevreno = false; $('satnik').hidden = true; document.documentElement.classList.remove('v-satniku'); this.oko.clearViewOffset(); }
  zavri() { this.skryj(); this.uloz(); this.s.hlaska(vyber(T.hlasky)); }
  nahoda() {
    const v = this.vzhled as unknown as Record<string, unknown>; for (const r of RADKY) { if (r.klic === 'vyska' || r.klic === 'sirka') { v[r.klic] = vyber(r.volby!)[0]; continue; } const m = r.barvy ? BARVY[r.barvy].slice(0, r.klic === 'kuze' ? 6 : undefined) : r.volby!.filter((q) => q[2] !== 'kuchar' && this.smi(q[2])).map((q) => q[0]); v[r.klic] = ['vous', 'bryle', 'pokryvka', 'krk', 'pihy'].includes(r.klic) && Math.random() < 0.6 ? m[0] : r.bez && Math.random() < 0.3 ? null : vyber(m); }
    if (this.kuchar) this.s.mise.prevlecCepici(); this.zmena(); this.cilUhel += Math.PI * 2;
  }
  private nastav(klic: string, v: unknown) { const kuchar = klic === 'pokryvka' && v === 'kuchar'; if (klic === 'pokryvka' && kuchar !== this.kuchar) this.s.mise.prevlecCepici(); if (!kuchar) (this.vzhled as unknown as Record<string, unknown>)[klic] = v; this.zmena(); }
  // Rovnou si něco obléknout odjinud (z koše v second handu)
  oblec(klic: string, v: string) { (this.vzhled as unknown as Record<string, unknown>)[klic] = v; if (klic === 'pokryvka' && this.kuchar) this.s.mise.prevlecCepici(); this.obleceni(); this.uloz(); }
  private zmena() { this.figura.oblec(this.obleceni()); if (!this.holic) this.uloz(); this.kresli(); }

  // --- holič ---
  // Otevře výběr střihu. Když se zaplatí, nový vzhled se hned uloží, ale na postavě je vidět až po hotovo().
  uHolice(konec: (ostrihat: boolean) => void) {
    this.holic = { puvodni: { ...this.vzhled }, konec }; this.stary = { ...this.vzhled }; this.plast(); this.holicstvi ??= holicstvi(); this.zalozka = U_HOLICE; this.blizko = 1; this.lista(); this.figura.pridejDo(this.holicstvi.scena); this.zobraz(); $('satnik-volby').scrollTop = 0;
  }
  // Plášť přes ramena. stary = ještě s původními vlasy
  plast(stary = true) { this.s.postava.oblec({ ...(stary && this.stary ? this.stary : this.vzhled), ...HOLE }); }
  // Sundá plášť a ukáže hotový účes.
  hotovo() { this.stary = null; this.obleceni(); }
  get cena() { return this.strihu ? data.cenaStrihu : 0; }
  private get zmeneno() { return !!this.holic && U_HOLICE.radky.some((r) => (this.vzhled as unknown as Record<string, unknown>)[r.klic] !== (this.holic!.puvodni as unknown as Record<string, unknown>)[r.klic]); }
  private prekvap() { const v = this.vzhled as unknown as Record<string, unknown>; for (const r of U_HOLICE.radky) { const m = r.barvy ? BARVY[r.barvy] : r.volby!.map((q) => q[0]); v[r.klic] = r.klic === 'vous' && Math.random() < 0.5 ? this.holic!.puvodni.vous : vyber(m); } this.zmena(); this.cilUhel += Math.PI * 2; }
  private ostrihat() {
    const { prusvih } = this.s, cena = this.cena; if (!this.zmeneno) return; if (prusvih.mince < cena) { this.rada(T.holic.chudy.replace('{kolik}', String(cena))); return; }
    if (cena) { prusvih.vydelej(-cena); if (this.s.zvuky()) cink(); } this.strihu++; for (const r of U_HOLICE.radky) for (const [h, , klic] of r.volby ?? []) if (klic?.startsWith('holic:') && (this.vzhled as unknown as Record<string, unknown>)[r.klic] === h) this.odemceno.add(klic.slice(6));
    try { sklad.setItem(ULOZENI_HOLIC, JSON.stringify({ strihu: this.strihu, umi: [...this.odemceno] })); } catch { /* soukromý režim */ } this.odHolice(true);
  }
  private odHolice(ano: boolean) {
    const { puvodni, konec } = this.holic!; this.holic = null; if (ano) { this.vzhled.pokryvka = 'zadna'; if (this.kuchar) this.s.mise.prevlecCepici(); this.uloz(); this.plast(); } else { this.vzhled = puvodni; this.hotovo(); }
    this.zalozka = ZALOZKY[0]; this.blizko = 0; this.lista(); this.skryj(); konec(ano);
  }
  private rada(text: string) { $('satnik-rada').textContent = text; $('satnik-rada').classList.add('je'); clearTimeout(this.radaZa); this.radaZa = window.setTimeout(() => $('satnik-rada').classList.remove('je'), 3500); }

  // --- nabídka ---
  private obrazek(druh: string, zmena: Partial<Vzhled>, kuchar: boolean) {
    const o = { ...this.vzhled, batoh: null, ...(this.holic ? HOLE : {}), ...zmena }, hlava = druh === 'hlava', klic = `${druh}${kuchar}${JSON.stringify(hlava ? [o.kuze, o.vlasy, o.strih, o.pusa, o.vous, o.bryle, o.pihy, o.pokryvka, o.barva2] : [o.kuze, o.vrch, o.barva2, o.triko, o.krk, o.kalhoty === 'sukne' && o.spodek])}`;
    return fotkaTvaru(klic, () => dohromady(...(hlava ? tvarHlavy(o) : [...tvarTrupu(o), ...[-1, 1].flatMap((s) => tvarRuky(o, s).map((g) => g.rotateZ(0.2 * s).translate(0.28 * s, 0.6, 0)))]), ...(kuchar ? [this.s.mise.tvarCepice()] : [])).rotateY(Math.PI + 0.1), this.s.kreslic, 0.25);
  }
  private kresli() {
    if (this.holic) { const b = $('satnik-hotovo') as HTMLButtonElement; b.disabled = !this.zmeneno; b.textContent = !this.zmeneno ? T.holic.vyber : this.cena ? T.holic.cena.replace('{kolik}', String(this.cena)) : T.holic.zdarma; }
    for (const b of $('satnik-zalozky').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.id === this.zalozka.id)); const v = this.vzhled as unknown as Record<string, unknown>;
    $('satnik-volby').replaceChildren(...this.zalozka.radky.map((r) => {
      const d = document.createElement('section'), h = document.createElement('h3'), rada = document.createElement('div'); h.textContent = r.jmeno; rada.className = r.barvy ? 'barvy' : r.obrazky ? 'obrazky' : 'texty'; d.append(h, rada);
      if (r.barvy) for (const hex of [...(r.bez ? [null] : []), ...BARVY[r.barvy]]) { const b = document.createElement('button'); b.dataset.v = `${r.klic}:${hex}`; if (hex) b.style.background = hex; else b.className = 'bez'; b.setAttribute('aria-label', `${r.jmeno}: ${hex ?? T.bez}`); b.setAttribute('aria-pressed', String(v[r.klic] === hex)); b.onclick = () => this.nastav(r.klic, hex); rada.append(b); }
      else for (const [hodnota, jmeno, koupit] of r.volby!) {
        const b = document.createElement('button'), smi = this.smi(koupit), kuchar = hodnota === 'kuchar', je = r.klic === 'pokryvka' && this.kuchar ? kuchar : v[r.klic] === hodnota; b.dataset.v = `${r.klic}:${hodnota}`; b.setAttribute('aria-pressed', String(je)); if (!smi) b.classList.add('zamek');
        if (r.obrazky) { const i = document.createElement('img'); i.alt = ''; i.src = this.obrazek(r.obrazky, kuchar ? { pokryvka: 'zadna', strih: 'kratke' } : { [r.klic]: hodnota }, kuchar); b.append(i); } const s = document.createElement('span'); s.textContent = jmeno; b.append(s);
        b.onclick = () => { if (smi) this.nastav(r.klic, hodnota); else this.rada(kuchar ? T.kuchar : koupit!.startsWith('holic:') ? T.zaStrih : koupit!.startsWith('mise:') ? T.zaMisi.replace('{co}', this.s.mise.nazev(koupit!.slice(5))) : `${ZBOZI[koupit!].jmeno}: ${ZBOZI[koupit!].cena ? T.zamceno.replace('{kolik}', String(ZBOZI[koupit!].cena)) : T.zaKos}`); }; rada.append(b);
      }
      return d;
    }));
  }
  private radaZa = 0;

  snimek(dt: number) {
    const { kreslic } = this.s, W = innerWidth, H = innerHeight, sirka = W > H, o = this.oko; spolecne.uNoc.value = 0; spolecne.uVyrez.value = 0; this.mava -= dt; this.uhel += (this.cilUhel - this.uhel) * Math.min(1, dt * 6); this.figura.stoj(dt, this.kde, Math.PI + this.uhel, this.mava > 0, PATRO + 0.03);
    // Kamera: celá postava, nebo jen hlava. Postava stojí v té části obrazu, kterou nezakrývá nabídka.
    this.blizko += ((this.zalozka.pohled === 'hlava' ? 1 : 0) - this.blizko) * Math.min(1, dt * 5); const b = this.blizko, v = this.vzhled.vyska, vyska = 2.65 * Math.max(1, v) * (1 - b) + 0.98 * b, stred = 1.02 * v * (1 - b) + 1.72 * v * b, podil = sirka ? 1 : $('satnik-panel').getBoundingClientRect().top / H, d = vyska / podil / 2 / Math.tan(o.fov * Math.PI / 360);
    o.aspect = W / H; o.position.set(0, PATRO + stred + d * 0.1, 0.2 + d); o.lookAt(0, PATRO + stred, 0.2); if (sirka) o.setViewOffset(W, H, $('satnik-panel').offsetWidth / 2, 0, W, H); else o.setViewOffset(W, H, 0, H * (1 - podil) / 2 - 14, W, H); o.updateMatrixWorld();
    const p = this.holic ? this.holicstvi! : this.pokoj!; for (const n of p.lide) n.f.obnov(dt, this.kde, null); kreslic.info.reset(); kreslic.render(p.scena, o);
  }
}
