// Šipky 501 přes celou obrazovku. Nejdřív se tahem prstu zamíří (nahoru, dolů i do stran), pak se klepnutím zastaví síla hodu.
import data from '../data/sipky.json';
import { Mirak, kresliSipku, kresliZed, type Pohled } from './sipky-obraz';
import { TERC, Zapas, cesta, hodSoupere, nahodne, nazev, stredPole, vychyleni, zasah, ZELENA, type Bod, type Ulozeno, type Zasah } from './sipky-pravidla';
import { cink, fanfara, plesk, potlesk, svist, tuk } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, ULOZENI = 'kaplice-sipky', TY = '#ffc928', DRUHY = '#4fa3d8', $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], dosad = (t: string, co: Record<string, string | number>) => Object.entries(co).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t);
type Stav = 'start' | 'miri' | 'sila' | 'leti' | 'mezi' | 'souper' | 'konec';
type Rezim = 'sam' | 'dva' | string;
interface Sipka extends Bod { barva: string; uhel: number }
interface Pamet { vyhry: Record<string, number>; nej: number; rezim: Rezim; naDvojku: boolean; hra: { rezim: Rezim; zapas: Ulozeno } | null }
interface Svet { prusvih: { vydelej: (n: number) => void }; pivo: () => number; zvuky: () => boolean; vibruj: (ms: number) => void; zavreno: () => void }
const LET = 0.3;      // jak dlouho šipka letí

export class Sipky {
  otevreny = false; stav: Stav = 'start'; zapas!: Zapas; zamer: Bod = { x: 0, y: 0 }; sila = 0; p: Pamet = { vyhry: {}, nej: 0, rezim: data.souperi[0].id, naDvojku: true, hra: null }; readonly pohled: Pohled = { s: 1, cx: 0, cy: 0, lupa: 1 };
  private platno = $('sipky-platno') as HTMLCanvasElement; private c = this.platno.getContext('2d')!; private zed: HTMLCanvasElement | null = null; private merak = new Mirak(); private W = 0; private H = 0; private r = 1; private cas = 0; private drzi = 0; private tah: { x: number; y: number; id: number; posun: number } | null = null; private ruka: Bod = { x: 0, y: 0 };
  private vTerci: Sipka[] = []; private leti: { od: Bod; kam: Bod; t: number; barva: string } | null = null; private ceka = 0; private napis = { text: '', t: 9, hex: '#fff', maly: '' }; private otres = 0; private faze = 0; private hodu = 0; private rychle = false; private pakRada = 0; private klavesy = new Set<string>();

  constructor(private s: Svet) {
    try { const u = JSON.parse(sklad.getItem(ULOZENI) ?? 'null') as Partial<Pamet> | null; if (u && typeof u === 'object') { this.p = { ...this.p, ...u }; if (!this.p.vyhry || typeof this.p.vyhry !== 'object') this.p.vyhry = {}; if (!Number.isFinite(this.p.nej)) this.p.nej = 0; if (!Array.isArray(this.p.hra?.zapas?.hraci) || !this.p.hra!.zapas.hraci.length) this.p.hra = null; } } catch { /* soukromý režim nebo poškozený zápis */ }
    const p = this.platno; p.addEventListener('pointerdown', (e) => { e.preventDefault(); this.dolu(e); }); p.addEventListener('pointermove', (e) => this.tahni(e)); for (const k of ['pointerup', 'pointercancel'] as const) p.addEventListener(k, (e) => { const t = this.tah; if (!t || t.id !== e.pointerId) return; this.tah = null; if (k === 'pointerup' && t.posun < 8 && this.stav === 'miri') this.zamer = this.naTerc(e.clientX, e.clientY); });
    $('sipky-tl').addEventListener('pointerdown', (e) => { e.preventDefault(); this.stisk(); }); $('sipky-konec').textContent = T.zpet; $('sipky-konec').onclick = () => this.zavri();
    addEventListener('keydown', (e) => { if (!this.otevreny) return; if (e.code === 'Escape') this.zavri(); else if (e.code === 'Space' && this.stav !== 'start' && this.stav !== 'konec') { e.preventDefault(); if (!e.repeat) this.stisk(); } else if (e.code.startsWith('Arrow') && this.stav === 'miri') { e.preventDefault(); this.klavesy.add(e.code); } }); addEventListener('keyup', (e) => this.klavesy.delete(e.code));
  }

  // --- okno a výběr hry ---
  otevri() { this.otevreny = true; $('sipky').hidden = false; document.documentElement.classList.add('zavod'); this.uvod(); }
  zavri() { if (!this.otevreny) return; this.otevreny = false; this.tah = null; this.klavesy.clear(); $('sipky').hidden = true; document.documentElement.classList.remove('zavod'); this.s.zavreno(); }
  private uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(this.p)); } catch { /* soukromý režim */ } }
  private souper(id = this.p.rezim) { return data.souperi.find((q) => q.id === id); }
  private uvod() {
    this.stav = 'start'; this.vTerci = []; this.leti = null; this.rada(''); this.tlacitko(null); $('sipky-tabule').hidden = true; const k = $('sipky-karta'), tl = (text: string, tridy: string, co: () => void) => { const b = document.createElement('button'); b.className = tridy; b.textContent = text; b.onclick = co; return b; }, odst = (text: string, trida = '') => { const e = document.createElement('p'); e.textContent = text; e.className = trida; return e; }, nadpis = document.createElement('h2'), volby = document.createElement('div'), konec = document.createElement('label'), zatrh = document.createElement('input');
    nadpis.textContent = T.nadpis; volby.className = 'sipky-souperi'; const volba = (id: string, jmeno: string, popis: string, barva: string) => { const b = tl('', '', () => this.zacni(id)), j = document.createElement('b'), t = document.createElement('small'), v = this.p.vyhry[id] ?? 0; b.dataset.id = id; b.style.setProperty('--barva', barva); j.textContent = jmeno; t.textContent = v ? `${popis}, ${dosad(T.vyhry, { kolik: v })}` : popis; b.append(j, t); return b; };
    volby.append(...data.souperi.map((q) => volba(q.id, q.jmeno, q.popis, q.barva)), volba('dva', T.dva, T.dvaPopis, DRUHY), volba('sam', T.sam, T.samPopis, TY)); zatrh.type = 'checkbox'; zatrh.checked = this.p.naDvojku; zatrh.onchange = () => { this.p.naDvojku = zatrh.checked; popisek.textContent = zatrh.checked ? T.naDvojku : T.lehci; this.uloz(); }; const popisek = document.createElement('span'); popisek.textContent = this.p.naDvojku ? T.naDvojku : T.lehci; konec.append(zatrh, popisek);
    k.replaceChildren(nadpis, odst(`${T.pravidla} ${T.pole}`, 'mala'), ...(this.p.hra ? [tl(T.pokracovat, 'zluta', () => this.zacni(this.p.hra!.rezim, this.p.hra!.zapas))] : []), odst(T.skym, 'tucne'), volby, konec, ...(this.p.nej ? [odst(dosad(T.nej, { kolik: this.p.nej }), 'mala')] : []), tl(T.konec, 'bila', () => this.zavri())); this.ukazKartu();
  }
  // Karta chvilku nereaguje, aby ji neproklepl prst, který ještě leží na předchozím tlačítku.
  private ukazKartu() { const k = $('sipky-karta'); k.hidden = false; k.scrollTop = 0; k.classList.add('ceka'); setTimeout(() => k.classList.remove('ceka'), 380); }
  zacni(rezim: Rezim, dal?: Ulozeno) {
    const q = this.souper(rezim); this.p.rezim = rezim; this.zapas = dal ? Zapas.z(structuredClone(dal)) : new Zapas(rezim === 'sam' ? [T.ty] : rezim === 'dva' ? [T.hrac1, T.hrac2] : [T.ty, q?.jmeno ?? T.hrac2], this.p.naDvojku); $('sipky-karta').hidden = true; $('sipky-tabule').hidden = false; this.napis.t = 9; this.zamer = { x: 0, y: 20 }; this.hodu = 0; this.kolo(); if (q && !dal) { this.rada(`${q.jmeno}: ${q.zacatek}`); this.pakRada = 3; }
  }
  private get barva() { return this.zapas.kdo === 0 ? TY : this.souper()?.barva ?? DRUHY; }
  // Začátek kola: rozehraná hra se uloží, takže se dá odejít na pivo a vrátit se.
  private kolo() { this.vTerci = []; this.leti = null; this.p.hra = { rezim: this.p.rezim, zapas: this.zapas.uloz() }; this.uloz(); this.dalsiHod(); }
  private dalsiHod() {
    const z = this.zapas, hrajeSouper = z.kdo === 1 && !!this.souper(); this.drzi = 0; this.faze = Math.random() * 6; this.stav = hrajeSouper ? 'souper' : 'miri'; this.ceka = hrajeSouper ? (z.hody.length ? 0.75 : 0.95) : 0; this.tabule(); this.tlacitko(hrajeSouper ? null : T.zamireno);
    if (hrajeSouper) { if (!z.hody.length) this.rada(dosad(T.hraje, { kdo: z.ted.jmeno })); return; } const c = cesta(z.ted.zbyva, z.zbyvaSipek, z.naDvojku);
    this.rada(c ? dosad(T.tip, { cesta: c.map((q) => nazev(q, T.vedle, T.stred)).join(', ') }) : !this.hodu ? T.zamir : this.s.pivo() > 0 && !z.hody.length ? T.pivo : this.hodu < 3 && !z.hody.length ? T.tipZacatek : this.hodu < 3 ? T.zamir : z.hraci.length > 1 && this.p.rezim === 'dva' && !z.hody.length ? dosad(T.hraje, { kdo: z.ted.jmeno }) : '');
  }
  get tip() { const z = this.zapas; if (!z || (this.stav !== 'miri' && this.stav !== 'sila')) return null; return cesta(z.ted.zbyva, z.zbyvaSipek, z.naDvojku)?.[0] ?? null; }
  private rada(t: string) { this.pakRada = 0; $('sipky-rada').textContent = t; }
  private tlacitko(t: string | null) { const b = $('sipky-tl'); b.hidden = !t; b.textContent = t; b.classList.toggle('ted', t === T.hodit); }
  // Tabule křídou: kolik komu zbývá a co padlo v tomhle kole
  private tabule() {
    const z = this.zapas; $('sipky-tabule').replaceChildren(...z.hraci.map((q, i) => { const d = document.createElement('div'), pis = (tag: string, text: string) => { const e = document.createElement(tag); e.textContent = text; d.append(e); return e; }, hraje = i === z.kdo && this.stav !== 'konec'; d.className = hraje ? 'hraje' : ''; pis('small', q.jmeno); pis('b', String(q.zbyva)); const r = pis('div', ''); if (hraje) for (let n = 0; n < 3; n++) { const e = document.createElement('i'); e.textContent = z.hody[n] ? (z.hody[n].nas ? nazev(z.hody[n], '–', '50').replace(' ', '') : '–') : ''; r.append(e); } else r.textContent = q.kola.length ? dosad(T.prumer, { kolik: Math.round(z.prumer(i)) }) : ' '; return d; }));
  }

  // --- ovládání ---
  private dolu(e: PointerEvent) { if (this.stav === 'sila') { this.stisk(); return; } if (this.stav === 'souper' || this.stav === 'mezi') { this.rychle = true; return; } if (this.stav !== 'miri' || this.tah) return; this.platno.setPointerCapture?.(e.pointerId); this.tah = { x: e.clientX, y: e.clientY, id: e.pointerId, posun: 0 }; }
  private tahni(e: PointerEvent) { const t = this.tah; if (!t || t.id !== e.pointerId || this.stav !== 'miri') return; const dx = e.clientX - t.x, dy = e.clientY - t.y, k = 0.8 / this.pohled.s; t.x = e.clientX; t.y = e.clientY; t.posun += Math.hypot(dx, dy); if (t.posun >= 8) this.namir(dx * k, -dy * k); }
  private namir(dx: number, dy: number) { const z = this.zamer; z.x += dx; z.y += dy; const r = Math.hypot(z.x, z.y), m = TERC.okraj; if (r > m) { z.x *= m / r; z.y *= m / r; } }
  private naTerc(X: number, Y: number): Bod { const { s, cx, cy } = this.pohled, b = { x: (X - cx) / s, y: (cy - Y) / s }, r = Math.hypot(b.x, b.y), k = r > TERC.okraj ? TERC.okraj / r : 1; return { x: b.x * k, y: b.y * k }; }
  // Kam ruka opravdu míří: zaměřený bod plus houpání. Po pivu a po dlouhém míření je houpání větší.
  get cil(): Bod { return { x: this.zamer.x + this.ruka.x, y: this.zamer.y + this.ruka.y }; }
  stisk() { if (this.stav === 'miri') { this.zamer = this.cil; this.ruka = { x: 0, y: 0 }; this.stav = 'sila'; this.faze = 0; this.tah = null; this.klavesy.clear(); this.tlacitko(T.hodit); if (this.hodu < 6) this.rada(T.silaRada); this.s.vibruj(10); } else if (this.stav === 'sila') this.hod(this.sila); }
  hod(sila: number) { const z = this.zamer, o = Math.abs(sila) > ZELENA ? 3 : 1.5; this.hodu++; this.tlacitko(null); this.vypust({ x: z.x + nahodne() * o, y: z.y + vychyleni(sila) + nahodne() * o }, { x: this.W / 2 + 30, y: this.H + 40 }); this.rada(sila > ZELENA + 0.12 ? T.moSilne : sila < -ZELENA - 0.12 ? T.moSlabe : ''); }
  private vypust(kam: Bod, od: Bod) { this.stav = 'leti'; this.leti = { od, kam, t: 0, barva: this.barva }; if (this.s.zvuky()) svist(); }

  // Šipka dorazila
  private dopad(kam: Bod) {
    const z = this.zapas, q = this.souper(), jeSouper = z.kdo === 1 && !!q, co = zasah(kam), pred = z.ted.zbyva, vysledek = z.hod(co), zvuk = this.s.zvuky(); this.vTerci.push({ ...kam, barva: this.barva, uhel: Math.random() * 0.6 - 0.3 }); this.otres = 0.12; if (zvuk) { tuk(co.nas ? 0.9 : 0.5); if (co.nas > 1) cink(); } if (!jeSouper) this.s.vibruj(co.nas > 1 ? 35 : 15);
    this.pis(nazev(co, T.vedle, T.stred), co.nas === 3 || co.cislo === 25 ? '#ffc928' : co.nas === 2 ? '#8fe08a' : co.nas ? '#fff' : '#ff9a8a', co.nas > 1 ? String(co.body) : ''); this.tabule(); if (vysledek === 'dal') { this.dalsiHod(); return; }
    this.stav = 'mezi'; this.rychle = false; this.ceka = jeSouper ? 1.7 : 1.3; const kolo = z.hody.reduce((a: number, b: Zasah) => a + b.body, 0);
    if (vysledek === 'vyhra') { this.p.hra = null; this.uloz(); this.ceka = 1; return; }
    if (vysledek === 'prehoz') { this.pis(T.prehoz, '#ff9a8a', ''); this.rada(jeSouper ? `${q.jmeno}: ${q.prehoz}` : z.naDvojku && pred - co.body >= 0 ? dosad(T.prehozProc, { kolik: pred - co.body }) : ''); if (zvuk) plesk(); this.ceka = 2.2; return; }
    if (kolo === 180) { this.pis(T.sto80, '#ffc928', ''); if (zvuk) potlesk(); this.ceka = 2.4; if (!jeSouper) this.s.prusvih.vydelej(data.odmena.sto80); } else this.ceka += 0.2;
    if (jeSouper) this.rada(`${dosad(T.kolo, { kolik: kolo })}. ${q.jmeno}: ${vyber(kolo >= (q.rozptyl > 35 ? 40 : 60) ? q.dobre : kolo < (q.rozptyl > 35 ? 22 : 40) ? q.spatne : [...q.dobre, ...q.spatne])}`); else this.rada(dosad(T.kolo, { kolik: kolo }));
  }
  private pis(text: string, hex: string, maly: string) { this.napis = { text, hex, maly, t: 0 }; }
  private vysledky() {
    const z = this.zapas, q = this.souper(), i = z.kdo, h = z.ted, radky: string[] = [dosad(T.sipek, { kolik: h.sipek }), dosad(T.prumerKola, { kolik: Math.round(z.prumer(i)) })]; let nadpis = q ? (i ? dosad(T.vyhralJiny, { kdo: h.jmeno }) : T.vyhral) : this.p.rezim === 'sam' ? T.zavreno : dosad(T.vyhralJiny, { kdo: h.jmeno }); this.stav = 'konec'; this.tabule();
    if (this.p.rezim !== 'dva' && !i && z.naDvojku && (!this.p.nej || h.sipek < this.p.nej)) { this.p.nej = h.sipek; radky.push(T.rekord); }
    if (q) { radky.push(`${q.jmeno}: ${i ? q.vyhra : q.prohra}`); if (!i) { const m = q.mince + (this.p.vyhry[q.id] ? 0 : data.odmena.poprve); this.p.vyhry[q.id] = (this.p.vyhry[q.id] ?? 0) + 1; this.s.prusvih.vydelej(m); radky.push(dosad(T.mince, { kolik: m })); } }
    if (this.s.zvuky()) { if (!q || !i) { fanfara(); potlesk(); } } this.uloz(); this.rada(''); const k = $('sipky-karta'), n = document.createElement('h2'), tl = document.createElement('div'), b = (t: string, tr: string, co: () => void) => { const e = document.createElement('button'); e.textContent = t; e.className = tr; e.onclick = co; return e; }; n.textContent = nadpis; tl.className = 'tlacitka'; tl.append(b(T.odveta, 'zluta', () => this.zacni(this.p.rezim)), b(T.jinaHra, 'bila', () => this.uvod()));
    k.replaceChildren(n, ...radky.map((t) => { const e = document.createElement('p'); e.textContent = t; return e; }), tl, b(T.konec, 'bila siroke', () => this.zavri())); this.ukazKartu();
  }

  // --- každý snímek ---
  snimek(dt: number) {
    dt = Math.min(dt, 0.05); this.cas += dt; this.napis.t += dt; this.otres = Math.max(0, this.otres - dt); this.velikost(); const p = this.pohled;
    if (this.pakRada > 0 && (this.pakRada -= dt) <= 0 && this.stav === 'miri') this.rada(T.zamir);
    if (this.stav === 'miri') {
      const k = this.klavesy, v = dt * 90; if (k.size) this.namir(((k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0)) * v, ((k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0)) * v); this.drzi += dt; const a = (6.5 + Math.max(0, Math.min(7, this.drzi - 7))) * (1 + Math.min(1.4, this.s.pivo() / 100)), t = this.cas + this.faze; this.ruka = { x: a * (Math.sin(t * 1.7) * 0.75 + Math.sin(t * 3.3 + 1) * 0.35), y: a * (Math.sin(t * 2.1 + 2) * 0.75 + Math.sin(t * 3.9) * 0.35) };
    } else if (this.stav === 'sila') { this.faze += dt / 1.25; const f = this.faze % 2; this.sila = f < 1 ? -1 + f * 2 : 3 - f * 2; }
    else if (this.stav === 'leti' && this.leti) { this.leti.t += dt / LET; if (this.leti.t >= 1) { const { kam } = this.leti; this.leti = null; this.dopad(kam); } }
    else if (this.stav === 'souper' && (this.ceka -= dt * (this.rychle ? 5 : 1)) <= 0) { const z = this.zapas, q = this.souper()!; this.vypust(hodSoupere(z.ted.zbyva, z.zbyvaSipek, z.naDvojku, q.rozptyl), { x: this.W * 0.72, y: this.H + 40 }); }
    else if (this.stav === 'mezi' && (this.ceka -= dt * (this.rychle ? 3 : 1)) <= 0) { this.rychle = false; if (this.zapas.stav === 'vyhra') this.vysledky(); else { this.zapas.dalsi(); this.kolo(); } }
    const lupa = this.stav === 'sila' ? 1.22 : 1; p.lupa += (lupa - p.lupa) * Math.min(1, dt * 9); this.kresli();
  }
  // Kde je na obrazovce terč, tabule a měřák. Na šířku je tabule vlevo a měřák vpravo.
  private velikost() {
    const W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio || 1, 2); if (this.zed && W === this.W && H === this.H && r === this.r) return; this.W = W; this.H = H; this.r = r; this.platno.width = Math.round(W * r); this.platno.height = Math.round(H * r); const p = this.pohled, sirka = W > H, okraj = TERC.okraj;
    if (sirka) { p.s = Math.min((H - 14) / (okraj * 2), (W * 0.52) / (okraj * 2)); p.cx = W / 2; p.cy = H / 2; } else { p.s = Math.min((W - 18) / (okraj * 2), (H - 372) / (okraj * 2)); p.cx = W / 2; p.cy = 128 + (H - 128 - 240) / 2; } this.merak.umisti(W, H, sirka); this.zed = kresliZed(W, H, r, p);
  }
  // Bod na terči → bod na obrazovce (počítá i s přiblížením při hodu)
  naObraz(b: Bod): Bod { const { s, cx, cy, lupa } = this.pohled, a = this.zamer, A = { x: cx + a.x * s, y: cy - a.y * s }; return { x: A.x + (b.x - a.x) * s * lupa, y: A.y - (b.y - a.y) * s * lupa }; }
  private kresli() {
    const { c, r, pohled: p } = this, o = this.otres > 0 ? Math.sin(this.otres * 90) * this.otres * 14 : 0, A = { x: p.cx + this.zamer.x * p.s, y: p.cy - this.zamer.y * p.s }, l = p.lupa; c.setTransform(r * l, 0, 0, r * l, r * A.x * (1 - l), r * (A.y * (1 - l) + o)); c.drawImage(this.zed!, 0, 0, this.W, this.H); c.setTransform(r, 0, 0, r, 0, r * o);
    const tip = this.tip; if (tip && tip.nas) { const m = this.naObraz(stredPole(tip.cislo, tip.nas)); const R = 17 * p.s * l + 5; for (const [w, hex] of [[8, 'rgba(30,20,20,.55)'], [4.5, `rgba(255,205,50,${0.75 + 0.25 * Math.sin(this.cas * 5)})`]] as const) { c.strokeStyle = hex; c.lineWidth = w; c.beginPath(); c.arc(m.x, m.y, R + Math.sin(this.cas * 5) * 2, 0, 7); c.stroke(); } }
    for (const q of this.vTerci) kresliSipku(c, this.naObraz(q), p.s * l, q.barva, q.uhel);
    if (this.leti) { const { od, kam, t, barva } = this.leti, K = this.naObraz(kam), e = 1 - (1 - Math.min(1, t)) ** 2, x = od.x + (K.x - od.x) * e, y = od.y + (K.y - od.y) * e - Math.sin(Math.PI * e) * this.H * 0.05; kresliSipku(c, { x, y }, p.s * l * (3.6 - 2.6 * e), barva, 0, (1 - e) * 0.9); }
    if (this.stav === 'miri' || this.stav === 'sila') this.zamerovac(); if (this.stav === 'sila') this.merak.kresli(c, this.sila, T); c.setTransform(r, 0, 0, r, 0, 0);
    if (this.napis.t < 1.25 && this.napis.text) { const f = this.napis.t, n = this.napis, v = Math.min(this.W * 0.16, 74) * (n.text.length > 7 ? 0.62 : 1) * (f < 0.12 ? 0.6 + f * 4 : 1.08 - Math.min(0.08, (f - 0.12) * 0.5)); c.save(); c.globalAlpha = Math.min(1, (1.25 - f) * 4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const X = p.cx, Y = p.cy - TERC.okraj * p.s * 0.52 - f * 14, tx = (t: string, y: number, vel: number, hex: string) => { c.font = `900 ${vel}px system-ui, sans-serif`; c.lineWidth = vel * 0.16; c.strokeStyle = '#2b2a33'; c.strokeText(t, X, y); c.fillStyle = hex; c.fillText(t, X, y); }; tx(n.text, Y, v, n.hex); if (n.maly) tx(n.maly, Y + v * 0.86, v * 0.5, '#fff'); c.restore(); }
  }
  private zamerovac() { const { c } = this, m = this.naObraz(this.stav === 'sila' ? this.zamer : this.cil), R = 17; for (const [w, hex] of [[6, 'rgba(30,26,34,.75)'], [2.6, this.stav === 'sila' ? '#8fe08a' : '#ffffff']] as const) { c.lineWidth = w; c.strokeStyle = hex; c.beginPath(); c.arc(m.x, m.y, R, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(m.x + a * 6, m.y + b * 6); c.lineTo(m.x + a * (R + 8), m.y + b * (R + 8)); } c.stroke(); } c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(m.x, m.y, 2.6, 0, 7); c.fill(); }
}
