// Promítačka v kině: odpočet, název, záběry s pomalým posunem, prolínání a závěrečné titulky. Scénář je v data/film.json.
import * as THREE from 'three';
import data from '../data/film.json';

const OBRAZKY = import.meta.glob<string>('../data/film/*.webp', { eager: true, query: '?url', import: 'default' }), PX = 768, PY = 432, ODPOCET = 3, NAZEV = 5.5, PROLNUTI = 0.7;
interface Zaber { obr: string; cas: number; text: string }
const ZABERY = data.zabery as Zaber[], DELKA = ZABERY.reduce((s, z) => s + z.cas, 0);
type Kresli = (c: CanvasRenderingContext2D, W: number, H: number) => void;

export class Film {
  readonly skupina = new THREE.Group(); stav: 'ceka' | 'bezi' | 'konec' = 'ceka'; cas = 0; ktery = -1; readonly barva = new THREE.Color('#fff4dc');
  private obr: Record<string, { t: THREE.Texture; barva: THREE.Color }> = {}; private platna: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]; private karta: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; private c: CanvasRenderingContext2D; private napsano = ''; private horni = 0; private od = 0; private prazdno = new THREE.Texture();
  constructor(readonly w: number, readonly v: number) {
    const nahraj = new THREE.TextureLoader(), g = new THREE.PlaneGeometry(w, v), latka = () => new THREE.MeshBasicMaterial({ color: '#000', transparent: true, fog: false });
    for (const jm of new Set(ZABERY.map((z) => z.obr))) {
      // Z každého obrázku se zjistí průměrná barva: tou pak plátno svítí do sálu.
      const o = { t: this.prazdno, barva: new THREE.Color('#99a4b5') }; this.obr[jm] = o; o.t = nahraj.load(OBRAZKY[`../data/film/${jm}.webp`], (t) => { const p = document.createElement('canvas'); p.width = p.height = 1; const c = p.getContext('2d')!; c.drawImage(t.image as HTMLImageElement, 0, 0, 1, 1); const [r, z, b] = c.getImageData(0, 0, 1, 1).data; o.barva.setRGB(r / 255, z / 255, b / 255, THREE.SRGBColorSpace); }); o.t.colorSpace = THREE.SRGBColorSpace;
    }
    this.platna = [0, 1].map((i) => { const m = new THREE.Mesh(g, latka()); m.position.z = 0.01 + i * 0.01; m.renderOrder = i + 1; m.material.opacity = 0; this.skupina.add(m); return m; });
    const p = document.createElement('canvas'); p.width = PX; p.height = PY; this.c = p.getContext('2d')!; const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; this.karta = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, fog: false, transparent: true })); this.karta.position.z = 0.03; this.karta.renderOrder = 3; this.skupina.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#000', fog: false })), this.karta); this.napis('ceka', () => {}, '#e9e4d6');
  }
  // Karta s nápisem se kreslí jen tehdy, když se změní.
  private napis(klic: string, kresli: Kresli, pozadi = '#17141d') { if (this.napsano === klic) return; this.napsano = klic; const { c } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = pozadi; c.fillRect(0, 0, PX, PY); c.textAlign = 'center'; c.textBaseline = 'middle'; kresli(c, PX, PY); this.karta.material.map!.needsUpdate = true; }

  pust() { this.stav = 'bezi'; this.cas = 0; this.ktery = -1; this.horni = 0; this.od = 0; for (const p of this.platna) p.material.opacity = 0; }
  zastav() { this.stav = 'ceka'; this.ktery = -1; for (const p of this.platna) p.material.opacity = 0; this.karta.visible = true; this.karta.material.opacity = 1; this.napis('ceka', () => {}, '#e9e4d6'); this.barva.set('#fff4dc'); }
  // Skok na další záběr (nebo z titulků na konec)
  dal() { if (this.stav !== 'bezi') return; const z = ODPOCET + NAZEV; if (this.cas < ODPOCET) this.cas = ODPOCET; else if (this.cas < z) this.cas = z; else { let s = z; for (const q of ZABERY) { s += q.cas; if (this.cas < s) { this.cas = s; return; } } this.cas = s + data.titulkyCas; } }
  // Věta, která se má právě číst pod plátnem
  get text() { return this.stav === 'bezi' && this.cas >= ODPOCET + NAZEV && this.ktery >= 0 && this.ktery < ZABERY.length ? ZABERY[this.ktery].text : ''; }
  get svetlo() { return this.stav === 'bezi' ? 0.86 + 0.14 * Math.sin(this.cas * 23) * Math.sin(this.cas * 7.3) : 0.5; }

  // Vrací true ve chvíli, kdy film právě skončil.
  obnov(dt: number) {
    if (this.stav !== 'bezi') return false; this.cas += dt; const t = this.cas, { karta } = this;
    if (t < ODPOCET) { const n = 3 - Math.floor(t); this.barva.set('#d9cfb4'); this.napis(`odpocet ${n}`, (c, W, H) => { c.strokeStyle = '#3b3428'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); for (const r of [150, 176]) { c.beginPath(); c.arc(W / 2, H / 2, r, 0, 7); c.stroke(); } c.fillStyle = '#d9cfb4'; c.beginPath(); c.arc(W / 2, H / 2, 118, 0, 7); c.fill(); c.fillStyle = '#26221b'; c.font = '800 210px system-ui, sans-serif'; c.fillText(String(n), W / 2, H / 2 + 12); }, '#d9cfb4'); return false; }
    if (t < ODPOCET + NAZEV) { this.barva.set('#4a3a34'); this.napis('nazev', (c, W, H) => { c.fillStyle = '#ffc928'; c.font = '800 112px system-ui, sans-serif'; c.fillText(data.nazev[0], W / 2, H * 0.32, W * 0.9); c.fillStyle = '#fff'; c.font = '800 84px system-ui, sans-serif'; c.fillText(data.nazev[1], W / 2, H * 0.58); c.fillStyle = '#d9cfb4'; c.font = '600 34px system-ui, sans-serif'; c.fillText(data.podnazev, W / 2, H * 0.8, W * 0.92); }); karta.material.opacity = Math.min(1, (ODPOCET + NAZEV - t) * 1.6); this.zaber(0); return false; }
    let s = ODPOCET + NAZEV; for (let i = 0; i < ZABERY.length; i++) { if (t < s + ZABERY[i].cas) { karta.visible = false; this.od = t - s; this.zaber(i); this.prolni(ZABERY[i]); return false; } s += ZABERY[i].cas; }
    const k = (t - s) / data.titulkyCas; if (k < 1) { this.ktery = ZABERY.length; karta.visible = true; karta.material.opacity = Math.min(1, (t - s) * 1.5); this.barva.set('#3a3644'); this.titulky(k); return false; }
    this.stav = 'konec'; this.barva.set('#fff4dc'); for (const p of this.platna) p.material.opacity = 0; return true;
  }
  private zaber(i: number) {
    if (this.ktery === i) return; const prvni = this.ktery < 0; this.ktery = i; this.od = 0; this.horni = 1 - this.horni; const p = this.platna[this.horni], q = this.platna[1 - this.horni]; p.material.map = this.obr[ZABERY[i].obr].t; p.material.color.set('#fff'); p.material.needsUpdate = true; p.material.opacity = prvni ? 1 : 0; q.material.opacity = prvni ? 0 : 1; p.position.z = 0.02; p.renderOrder = 2; q.position.z = 0.01; q.renderOrder = 1;
  }
  private prolni(z: Zaber) {
    const p = this.platna[this.horni], k = this.od / z.cas; p.material.opacity = Math.min(1, this.od / PROLNUTI); if (p.material.opacity >= 1) this.platna[1 - this.horni].material.opacity = 0; this.barva.lerp(this.obr[z.obr].barva, 0.08);
    // Pomalý posun a přiblížení. Krátké záběry stojí, aby šlo porovnat stejné místo.
    const t = p.material.map!, i = this.ktery, stoji = z.cas < 5.2 && z.obr.startsWith('namesti'), m = stoji ? 1 : i % 2 ? 0.9 + 0.1 * k : 1 - 0.1 * k; t.repeat.set(m, m); t.offset.set((1 - m) * (i % 3 === 0 ? 0.2 : i % 3 === 1 ? 0.8 : 0.5), (1 - m) * 0.5);
  }
  private titulky(k: number) {
    const N = data.titulky.length, R = 118, cely = N * R + PY * 0.62; this.napis(`titulky ${Math.round(k * data.titulkyCas * 30)}`, (c, W, H) => { data.titulky.forEach((r, i) => { const [co, kdo] = r.split('|'), y = i === N - 1 ? Math.max(H / 2, H + 60 + i * R - k * 1.12 * cely) : H + 60 + i * R - k * 1.12 * cely; if (y < -70 || y > H + 70) return; c.fillStyle = '#b9ae95'; c.font = '600 27px system-ui, sans-serif'; c.fillText(co, W / 2, y - 22); c.fillStyle = i === N - 1 ? '#ffc928' : '#fff'; c.font = `800 ${i === N - 1 ? 84 : 40}px system-ui, sans-serif`; c.fillText(kdo, W / 2, y + 20, W * 0.94); }); });
  }
  static readonly DELKA = ODPOCET + NAZEV + DELKA + data.titulkyCas;
}
