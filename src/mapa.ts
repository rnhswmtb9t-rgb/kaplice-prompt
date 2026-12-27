import mapaUrl from '../data/mesto.mapa?url';
import { rozbal, type Zabaleno } from './rozbaleni';

// Načte soubor mesto.mapa a umí odpovědět na otázky: jak vysoko je zem, kde je ulice, kde končí svět.
type Kus = [zacatek: number, pocet: number];
interface SitZapis { b: Kus; c: Kus; i: Kus; n: number; m: number; o?: Kus; d?: Kus }
export interface Cedule { x: number; y: number; smer: number; bok: number }
// Místo na průčelí: x = východ, y = sever, z = výška, u = kam se zeď dívá
export interface Misto { x: number; y: number; z: number; u: number }
export interface Napis extends Misto { t: string; v: number; b: string; p: string | null }
interface Hlava {
  x0: number; y0: number; krok: number; nx: number; ny: number; dilek: number; sloupcu: number; radku: number;
  hranice: [number, number][]; jmena: string[]; cedule: Cedule[]; napisy: Napis[]; hodiny: Misto[]; sgrafito: Misto & { s: number; v: number }; barvyZeme: [number, number, number][]; dno: number; bazeny: { obrys: [number, number][]; hladina: number }[];
  teren: Kus; druh: Kus; ulice: Kus; strany: Kus; mosty: { od: [number, number]; do: [number, number]; jmeno: string; stred: [number, number] }[]; stromy: Kus; lampy: Kus; lavicky: Kus;
  dily: { domy: SitZapis; povrch: SitZapis; detail: number; konec: number }[]; zabaleno: Zabaleno[];
}
export interface Sit { body: Int16Array; barvy: Uint8Array; indexy: Uint16Array; okna: Int16Array; druhy: Uint8Array }

// Osy hry: x = východ, y = nahoru, z = jih. V mapě je y = sever, proto se na pár místech mění znaménko.
export class Mapa {
  readonly teren: Int16Array; readonly druh: Uint8Array; readonly ulice: Int16Array; readonly strany: Uint8Array;
  readonly stromy: Int16Array; readonly lampy: Int16Array; readonly lavicky: Int16Array;
  private constructor(readonly h: Hlava, private data: ArrayBuffer, private od: number) {
    this.teren = new Int16Array(data, od + h.teren[0], h.teren[1]);
    this.druh = new Uint8Array(data, od + h.druh[0], h.druh[1]);
    this.strany = new Uint8Array(data, od + h.strany[0], h.strany[1]);
    const cisla = (k: Kus) => new Int16Array(data, od + k[0], k[1]);
    this.ulice = cisla(h.ulice); this.stromy = cisla(h.stromy); this.lampy = cisla(h.lampy); this.lavicky = cisla(h.lavicky);
  }

  static async nacti(postup: (cast: number) => void): Promise<Mapa> {
    const odpoved = await fetch(mapaUrl);
    if (!odpoved.ok || !odpoved.body) throw new Error('Mapa se nestáhla');
    const celkem = Number(odpoved.headers.get('content-length')) || 4e6;
    let mame = 0;
    const pocitadlo = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(kus, dal) { mame += kus.length; postup(Math.min(1, mame / celkem)); dal.enqueue(kus); },
    });
    const rozbaleno = odpoved.body.pipeThrough(pocitadlo).pipeThrough(new DecompressionStream('gzip'));
    const data = await new Response(rozbaleno).arrayBuffer();
    const delka = new DataView(data).getUint32(0, true);
    const h: Hlava = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, delka)));
    rozbal(data, 4 + delka, h.zabaleno);
    return new Mapa(h, data, 4 + delka);
  }

  sit(s: SitZapis): Sit {
    return {
      body: new Int16Array(this.data, this.od + s.b[0], s.b[1]),
      barvy: new Uint8Array(this.data, this.od + s.c[0], s.c[1]),
      indexy: new Uint16Array(this.data, this.od + s.i[0], s.i[1]),
      okna: new Int16Array(this.data, this.od + (s.o?.[0] ?? 0), s.o?.[1] ?? 0),
      druhy: new Uint8Array(this.data, this.od + (s.d?.[0] ?? 0), s.d?.[1] ?? 0),
    };
  }

  private bunka(x: number, z: number) {
    const { x0, y0, krok, nx, ny } = this.h;
    const fx = Math.max(0, Math.min(nx - 1.001, (x - x0) / krok)), fy = Math.max(0, Math.min(ny - 1.001, (-z - y0) / krok));
    const i = Math.floor(fx), j = Math.floor(fy);
    return { k: j * nx + i, a: fx - i, b: fy - j };
  }
  // Výška, po které se chodí a jezdí: na motokrosu povrch dráhy, jinde země.
  povrch: (x: number, z: number) => number | null = () => null;
  vyska(x: number, z: number): number { return this.povrch(x, z) ?? this.vyskaZeme(x, z); }
  vyskaZeme(x: number, z: number): number {
    const { k, a, b } = this.bunka(x, z), t = this.teren, nx = this.h.nx;
    const v = a >= b
      ? t[k] + (t[k + 1] - t[k]) * a + (t[k + nx + 1] - t[k + 1]) * b
      : t[k] + (t[k + nx + 1] - t[k + nx]) * a + (t[k + nx] - t[k]) * b;
    return v / 100;
  }
  jeVoda(x: number, z: number): boolean {
    const { k, a, b } = this.bunka(x, z);
    return this.druh[k + (a > 0.5 ? 1 : 0) + (b > 0.5 ? this.h.nx : 0)] === this.h.dno;
  }

  // Výška hladiny na koupališti. Mimo bazén vrací null (Malše je mělká, ta se jen brodí).
  hladina(x: number, z: number): number | null {
    for (const { obrys: o, hladina } of this.h.bazeny) {
      let uvnitr = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [ax, ay] = o[i], [bx, by] = o[j]; if (ay > -z !== by > -z && x < (bx - ax) * (-z - ay) / (by - ay) + ax) uvnitr = !uvnitr; }
      if (uvnitr) return this.vyska(x, z) < hladina ? hladina : null;
    }
    return null;
  }

  // Nejbližší bod na ulici. Se jmennou = true hledá jen pojmenované ulice.
  ulicePobliz(x: number, z: number, jmenna = false) {
    let nej = Infinity, kde = 0;
    for (let i = 0; i < this.ulice.length; i += 3) {
      if (jmenna && !this.ulice[i + 2]) continue;
      const dx = this.ulice[i] / 10 - x, dz = -this.ulice[i + 1] / 10 - z, d = dx * dx + dz * dz;
      if (d < nej) { nej = d; kde = i; }
    }
    return { x: this.ulice[kde] / 10, z: -this.ulice[kde + 1] / 10, jmeno: this.h.jmena[this.ulice[kde + 2]], vzdalenost: Math.sqrt(nej) };
  }

  // Jak daleko za okrajem světa jsme (0 = uvnitř) a kterým směrem je to zpátky.
  zaOkrajem(x: number, z: number) {
    const y = -z, b = this.h.hranice;
    let uvnitr = false, nej = Infinity, zx = 0, zy = 0;
    for (let i = 0, j = b.length - 1; i < b.length; j = i++) {
      const [ax, ay] = b[i], [bx, by] = b[j];
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) uvnitr = !uvnitr;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      const px = ax + (bx - ax) * t - x, py = ay + (by - ay) * t - y, d = Math.hypot(px, py);
      if (d < nej) { nej = d; zx = px; zy = py; }
    }
    return uvnitr || nej < 0.01 ? { kolik: 0, x: 0, z: 0 } : { kolik: nej, x: zx / nej, z: -zy / nej };
  }
}
