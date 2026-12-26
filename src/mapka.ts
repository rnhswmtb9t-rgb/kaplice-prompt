// Kreslená mapa v mobilu: posouvání prstem, přiblížení dvěma prsty, klepnutí na místo. Obrysy města jsou v data/mapka.json.
import mapkaUrl from '../data/mapka.json?url';
import data from '../data/telefon.json';

export interface Bod { x: number; z: number }
export interface Znacka extends Bod { druh: 'kolo' | 'auto' | 'motorka' | 'mise' | 'misto'; jmeno: string; barva?: string; v?: number }
export interface CoJeNaMape { hrac: Bod & { uhel: number }; znacky: Znacka[]; cil: Bod | null; cesta: Bod[] }
interface Soubor { hranice: number[]; vrstvy: Record<string, number[][]>; jmena: [string, number, number, number, number][] }

// Pořadí = co je pod čím. [vrstva, barva, šířka čáry v metrech]; bez šířky se plocha vyplní.
const VRSTVY: [string, string, number?][] = [['pole', '#e9e4c4'], ['trava', '#cfe0b2'], ['les', '#a9c68d'], ['hrbitov', '#c3cfae'], ['hriste', '#b9d99a'], ['potok', '#9cc8de', 2.5], ['reka', '#8fc0da', 13], ['voda', '#8fc0da'], ['parkoviste', '#e3ded3'],
  ['pesina', '#d9c9a5', 1.8], ['ulice', '#ffffff', 6], ['hlavni', '#ffe3a0', 8.5], ['domy', '#cdb9a0']];
const PISMO = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif', MIN = 0.12, MAX = 7;
// Ikony 24 × 24, stejné jako na ploše mobilu
const IKONY = { kolo: 'M6 12.5a4 4 0 1 0 .01 0M18 12.5a4 4 0 1 0 .01 0M6 16.5l3.5-8h6l2.5 8M9.5 8.5l4 8M8 6.5h3M15.5 8.5V6h2.5', motorka: 'M6 12.5a4 4 0 1 0 .01 0M18 12.5a4 4 0 1 0 .01 0M6 16.5l4-6h5l3 6M4 8.5l6 2M14 10.5 16 6.5h2.5M10 16h4', auto: 'M3 16v-4l2.5-1 2-4.5h9l2 4.5L21 12v4zM6.5 16v2M17.5 16v2M6 11.5h12' };

export class Mapka {
  x = 0; z = 0; meritko = 1.4;                 // střed obrazu a kolik bodů obrazovky má metr
  naKlepnuti: (kde: Bod, znacka: Znacka | null) => void = () => {};
  private g: CanvasRenderingContext2D; private cesty = new Map<string, Path2D>(); private okraj = new Path2D(); private jmena: Soubor['jmena'] = []; private slibeno: Promise<void> | null = null;
  private prsty = new Map<number, { x: number; y: number }>(); private hnulo = 0; private ceka = false; private co: CoJeNaMape = { hrac: { x: 0, z: 0, uhel: 0 }, znacky: [], cil: null, cesta: [] };

  constructor(readonly platno: HTMLCanvasElement) {
    this.g = platno.getContext('2d')!;
    const kde = (e: PointerEvent) => { const r = platno.getBoundingClientRect(), k = platno.clientWidth / (r.width || 1); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
    platno.addEventListener('pointerdown', (e) => { platno.setPointerCapture(e.pointerId); if (!this.prsty.size) this.hnulo = 0; this.prsty.set(e.pointerId, kde(e)); if (this.prsty.size > 1) this.hnulo = 99; });
    platno.addEventListener('pointermove', (e) => {
      const byl = this.prsty.get(e.pointerId); if (!byl) return; const je = kde(e), druhy = [...this.prsty].find(([id]) => id !== e.pointerId)?.[1];
      this.hnulo += Math.hypot(je.x - byl.x, je.y - byl.y); this.prsty.set(e.pointerId, je);
      if (druhy) this.zvetsi(Math.hypot(je.x - druhy.x, je.y - druhy.y) / (Math.hypot(byl.x - druhy.x, byl.y - druhy.y) || 1), (je.x + druhy.x) / 2, (je.y + druhy.y) / 2);
      if (this.hnulo > 8) { const k = druhy ? 0.5 : 1; this.posun((byl.x - je.x) * k / this.meritko, (byl.y - je.y) * k / this.meritko); }
    });
    const pust = (e: PointerEvent, klep: boolean) => { const b = this.prsty.get(e.pointerId); this.prsty.delete(e.pointerId); if (b && klep && this.hnulo <= 8 && !this.prsty.size) this.klepnuto(b.x, b.y); };
    platno.addEventListener('pointerup', (e) => pust(e, true)); platno.addEventListener('pointercancel', (e) => pust(e, false));
    platno.addEventListener('wheel', (e) => { e.preventDefault(); const r = platno.getBoundingClientRect(); this.zvetsi(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    new ResizeObserver(() => this.kresli()).observe(platno);
  }

  // Obrysy se stáhnou až při prvním otevření, ať nezdržují start hry.
  nacti(): Promise<void> {
    return this.slibeno ??= fetch(mapkaUrl).then((o) => { if (!o.ok) throw new Error('Mapka se nestáhla'); return o.json() as Promise<Soubor>; }).then((s) => {
      const pridej = (p: Path2D, c: number[], zavrit: boolean) => { let x = 0, z = 0; for (let i = 0; i < c.length; i += 2) { x += c[i]; z += c[i + 1]; if (i) p.lineTo(x / 2, z / 2); else p.moveTo(x / 2, z / 2); } if (zavrit) p.closePath(); };
      for (const [jmeno, , sirka] of VRSTVY) { const p = new Path2D(); for (const c of s.vrstvy[jmeno]) pridej(p, c, !sirka); this.cesty.set(jmeno, p); }
      pridej(this.okraj, s.hranice, true); this.jmena = s.jmena; this.kresli();
    }).catch((e) => { this.slibeno = null; throw e; });
  }
  get nactena() { return this.cesty.size > 0; }

  ukaz(co: CoJeNaMape) { this.co = co; this.kresli(); }
  stred(b: Bod, meritko = this.meritko) { this.meritko = meritko; this.x = b.x; this.z = b.z; this.posun(0, 0); }
  // Celou cestu najednou: z obrazu se ubere místo, které zabírá karta (dole nebo vlevo, v bodech).
  naCestu(body: Bod[], dole: number, vlevo: number) {
    const xs = body.map((b) => b.x), zs = body.map((b) => b.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), W = this.platno.clientWidth - vlevo, H = this.platno.clientHeight - dole;
    this.meritko = Math.max(MIN, Math.min(3, (W - 150) / (x1 - x0 + 1), (H - 110) / (z1 - z0 + 1))); this.x = (x0 + x1) / 2 - vlevo / 2 / this.meritko; this.z = (z0 + z1) / 2 + dole / 2 / this.meritko; this.posun(0, 0);
  }
  private posun(dx: number, dz: number) { this.x = Math.max(-1150, Math.min(1280, this.x + dx)); this.z = Math.max(-1100, Math.min(1310, this.z + dz)); this.kresli(); }
  zvetsi(kolik: number, px = this.platno.clientWidth / 2, py = this.platno.clientHeight / 2) {
    const m = Math.max(MIN, Math.min(MAX, this.meritko * kolik)), dx = px - this.platno.clientWidth / 2, dy = py - this.platno.clientHeight / 2, k = 1 / this.meritko - 1 / m; this.meritko = m; this.posun(dx * k, dy * k);      // místo pod prsty zůstane pod prsty
  }
  naObraz(b: Bod) { return { x: (b.x - this.x) * this.meritko + this.platno.clientWidth / 2, y: (b.z - this.z) * this.meritko + this.platno.clientHeight / 2 }; }
  private videt(v = 1) { return v === 1 || this.meritko > (v === 2 ? 0.45 : 1.1); }
  private klepnuto(px: number, py: number) {
    let nej: Znacka | null = null, d = 26; for (const q of this.co.znacky) { if (!this.videt(q.v)) continue; const p = this.naObraz(q), k = Math.hypot(p.x - px, p.y - py) + (q.druh === 'misto' ? 4 : 0); if (k < d) { d = k; nej = q; } }
    this.naKlepnuti({ x: (px - this.platno.clientWidth / 2) / this.meritko + this.x, z: (py - this.platno.clientHeight / 2) / this.meritko + this.z }, nej);
  }

  // Víc změn najednou se nakreslí jen jednou.
  private kresli() { if (this.ceka) return; this.ceka = true; requestAnimationFrame(() => { this.ceka = false; this.nakresli(); }); }
  private nakresli() {
    const { g, platno, meritko: m } = this, W = platno.clientWidth, H = platno.clientHeight, dpr = Math.min(2.5, devicePixelRatio || 1); if (!W || !H) return;
    if (platno.width !== Math.round(W * dpr) || platno.height !== Math.round(H * dpr)) { platno.width = Math.round(W * dpr); platno.height = Math.round(H * dpr); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d8d3c3'; g.fillRect(0, 0, platno.width, platno.height); g.lineJoin = g.lineCap = 'round';
    if (!this.nactena) return;
    g.setTransform(dpr * m, 0, 0, dpr * m, dpr * (W / 2 - this.x * m), dpr * (H / 2 - this.z * m));
    g.save(); g.clip(this.okraj); g.fillStyle = '#f3eddb'; g.fill(this.okraj);
    for (const [jmeno, hex, sirka] of VRSTVY) {
      const p = this.cesty.get(jmeno)!; if (jmeno === 'pesina' && m < 0.35) continue;
      if (!sirka) { g.fillStyle = hex; g.fill(p); continue; }
      // Ulice mají tmavší okraj, aby byly vidět i na světlém podkladu.
      if (jmeno === 'ulice' || jmeno === 'hlavni') { g.strokeStyle = '#c4b698'; g.lineWidth = Math.max(sirka, 2.2 / m) + 1.6 / m; g.stroke(p); }
      g.strokeStyle = hex; g.lineWidth = Math.max(sirka, (jmeno === 'pesina' ? 1 : 2.2) / m); g.stroke(p);
    }
    g.restore(); g.strokeStyle = '#a8231f'; g.lineWidth = 2.5 / m; g.setLineDash([9 / m, 7 / m]); g.stroke(this.okraj); g.setLineDash([]);
    // Cesta k cíli
    if (this.co.cesta.length > 1) { const p = new Path2D(); this.co.cesta.forEach((b, i) => (i ? p.lineTo(b.x, b.z) : p.moveTo(b.x, b.z))); g.strokeStyle = '#2b2a33'; g.lineWidth = 8 / m; g.stroke(p); g.strokeStyle = '#ffc928'; g.lineWidth = 5 / m; g.stroke(p); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); this.popisky(W, H);
  }

  // Popisky a značky mají pořád stejnou velikost. Co by se překrývalo, to se vynechá.
  private popisky(W: number, H: number) {
    const { g, meritko: m } = this, obsazeno: number[][] = [], volno = (x: number, y: number, w: number, v: number) => { const r = [x - w / 2, y - v / 2, x + w / 2, y + v / 2]; if (r[2] < 0 || r[0] > W || r[3] < 0 || r[1] > H || obsazeno.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return false; obsazeno.push(r); return true; };
    const napis = (t: string, x: number, y: number, hex: string) => { g.lineWidth = 3.5; g.strokeStyle = 'rgb(255 252 242 / .92)'; g.strokeText(t, x, y); g.fillStyle = hex; g.fillText(t, x, y); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const { hrac, cil, znacky } = this.co, ja = this.naObraz(hrac); obsazeno.push([ja.x - 16, ja.y - 16, ja.x + 16, ja.y + 16]);
    const serazene = [...znacky].sort((a, b) => (a.druh === 'misto' ? a.v ?? 1 : 0) - (b.druh === 'misto' ? b.v ?? 1 : 0)), mista = serazene.filter((q) => q.druh === 'misto' && this.videt(q.v));
    for (const q of serazene) if (q.druh !== 'misto') { const p = this.naObraz(q); obsazeno.push([p.x - 15, p.y - 15, p.x + 15, p.y + 15]); }
    for (const q of mista) { const p = this.naObraz(q); obsazeno.push([p.x - 6, p.y - 6, p.x + 6, p.y + 6]); }
    g.font = `700 13px ${PISMO}`;
    for (const q of mista) {
      const p = this.naObraz(q); if (p.x < -60 || p.x > W + 60 || p.y < -30 || p.y > H + 30) continue; const w = g.measureText(q.jmeno).width;
      g.beginPath(); g.arc(p.x, p.y, 5.5, 0, 7); g.fillStyle = q.barva!; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      if (volno(p.x, p.y + 16, w + 8, 17)) napis(q.jmeno, p.x, p.y + 16, q.barva!);
    }
    // Názvy ulic. Kde vede žlutá cesta, uhne název vedle ní, aby ji nepřekryl.
    if (m > 0.5) {
      g.font = `600 12px ${PISMO}`; const cesta = this.co.cesta.map((b) => this.naObraz(b));
      const naCeste = (x: number, y: number, u: number, w: number) => { for (let i = 0; i + 1 < cesta.length; i++) { const a = cesta[i], b = cesta[i + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6) || 1; if (n > 400) continue; for (let k = 0; k <= n; k++) { const dx = a.x + (b.x - a.x) * k / n - x, dy = a.y + (b.y - a.y) * k / n - y; if (Math.abs(dx * Math.cos(u) + dy * Math.sin(u)) < w / 2 + 4 && Math.abs(dy * Math.cos(u) - dx * Math.sin(u)) < 11) return true; } } return false; };
      for (const [t, x, z, u, L] of this.jmena) {
        const p = this.naObraz({ x, z }), w = g.measureText(t).width; if (w > L * m * 1.15 || p.x < -90 || p.x > W + 90 || p.y < -90 || p.y > H + 90) continue;
        const o = [0, 12, -12, 20, -20].find((q) => !naCeste(p.x - Math.sin(u) * q, p.y + Math.cos(u) * q, u, w)); if (o === undefined) continue; p.x -= Math.sin(u) * o; p.y += Math.cos(u) * o;
        if (!volno(p.x, p.y, Math.abs(Math.cos(u)) * w + 14, Math.abs(Math.sin(u)) * w + 14)) continue; g.save(); g.translate(p.x, p.y); g.rotate(u); napis(t, 0, 0, '#5a5148'); g.restore();
      }
    }
    for (const q of serazene) {
      if (q.druh === 'misto') continue; const p = this.naObraz(q); g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.fillStyle = q.druh === 'mise' ? '#ffc928' : q.druh === 'kolo' ? '#2f7d4f' : q.druh === 'motorka' ? '#d06a12' : '#2f6f9f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = q.druh === 'mise' ? '#2b2a33' : '#fff'; g.stroke();
      if (q.druh === 'mise') { g.font = `800 17px ${PISMO}`; g.fillStyle = '#2b2a33'; g.fillText('!', p.x, p.y + 1); } else { g.save(); g.translate(p.x - 9, p.y - 9); g.scale(0.75, 0.75); g.lineWidth = 2; g.stroke(new Path2D(IKONY[q.druh])); g.restore(); }
    }
    if (cil) { const p = this.naObraz(cil); g.beginPath(); g.moveTo(p.x, p.y); g.bezierCurveTo(p.x - 4, p.y - 10, p.x - 12, p.y - 14, p.x - 12, p.y - 23); g.arc(p.x, p.y - 23, 12, Math.PI, 0); g.bezierCurveTo(p.x + 12, p.y - 14, p.x + 4, p.y - 10, p.x, p.y); g.fillStyle = '#a8231f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(p.x, p.y - 23, 4.5, 0, 7); g.fillStyle = '#fff'; g.fill(); }
    // Hráč: šipka ukazuje, kam se dívá
    g.save(); g.translate(ja.x, ja.y); g.rotate(-hrac.uhel); g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6.5); g.lineTo(-11, 12); g.closePath(); g.fillStyle = '#d5291f'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fill(); g.restore();
  }
}
export const MISTA: Znacka[] = data.mista.map((m) => ({ druh: 'misto', jmeno: m.jmeno, x: m.x, z: m.z, v: m.v, barva: (data.druhy as Record<string, string>)[m.d] }));
