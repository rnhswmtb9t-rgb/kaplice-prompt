// Album: fotky se ukládají jen v telefonu hráče (IndexedDB, větší úložiště prohlížeče) a nikam se neposílají.
import data from '../data/nastroje.json';
import { hraci } from './sklad';
import type { Rozhrani } from './rozhrani';

const $ = (id: string) => document.getElementById(id)!, T = data.fotak, NEJVIC = 60;
export interface Fotka { id: number; obraz: Blob; kde: string; cas: string }

// Úložiště fotek. Když ho prohlížeč nedovolí, drží se fotky jen v paměti.
class Uloziste {
  private db: Promise<IDBDatabase | null> = new Promise((hotovo) => {
    try { const z = indexedDB.open(hraci.album, 1); z.onupgradeneeded = () => z.result.createObjectStore('fotky', { keyPath: 'id' }); z.onsuccess = () => hotovo(z.result); z.onerror = z.onblocked = () => hotovo(null); } catch { hotovo(null); }
  });
  private async delej<V>(rezim: IDBTransactionMode, co: (s: IDBObjectStore) => IDBRequest<V>): Promise<V | null> {
    const db = await this.db; if (!db) return null;
    return new Promise((hotovo) => { try { const t = db.transaction('fotky', rezim), r = co(t.objectStore('fotky')); t.oncomplete = () => hotovo(r.result ?? (true as V)); t.onerror = t.onabort = () => hotovo(null); } catch { hotovo(null); } });
  }
  vsechny() { return this.delej<Fotka[]>('readonly', (s) => s.getAll()); }
  pridej(f: Fotka) { return this.delej('readwrite', (s) => s.put(f)); }
  smaz(id: number) { return this.delej('readwrite', (s) => s.delete(id) as IDBRequest<unknown>); }
}

export class Album {
  fotky: Fotka[] = []; readonly pripraveno: Promise<void>; private kde = new Uloziste(); private adresy: string[] = []; private hrozilo = false;
  constructor(private s: { ui: Rozhrani; hotove: () => string[]; vyfot: () => void }) {
    this.pripraveno = this.kde.vsechny().then((f) => { this.fotky = [...(Array.isArray(f) ? f : []), ...this.fotky].sort((a, b) => b.id - a.id); });
    s.ui.priOtevreni.album = () => this.ukaz(); $('album-vyfot').textContent = T.vyfot; $('album-vyfot').onclick = () => { s.ui.zavriMobil(); s.vyfot(); };
    $('album-detail').onclick = (e) => { if (e.target === $('album-detail') || e.target === $('album-obraz')) this.zavriDetail(); }; $('album-detail-zavri').onclick = () => this.zavriDetail();
  }
  get plne() { return this.fotky.length >= NEJVIC; }
  // Vrací false, když se fotka udrží jen do zavření hry.
  async pridej(f: Fotka) { await this.pripraveno; this.fotky.unshift(f); const ok = !!(await this.kde.pridej(f)), poprve = !ok && !this.hrozilo; if (!ok) this.hrozilo = true; return !poprve; }

  private adresa(f: Fotka) { const a = URL.createObjectURL(f.obraz); this.adresy.push(a); return a; }
  private zavriDetail() { $('album-detail').hidden = true; }
  async ukaz() {
    await this.pripraveno; this.zavriDetail(); this.adresy.forEach((a) => URL.revokeObjectURL(a)); this.adresy = []; const hotove = this.s.hotove();
    const el = (co: string, text = '', trida = '') => { const e = document.createElement(co); e.textContent = text; e.className = trida; return e; };
    const ukoly = el('ul', '', 'ukoly'); ukoly.append(...T.seznam.map((u) => { const l = el('li', u.text, hotove.includes(u.id) ? 'je' : ''); if (hotove.includes(u.id)) l.setAttribute('aria-label', `${u.text}: ${T.hotovo}`); return l; }));
    const mrizka = el('div', '', 'fotky'); mrizka.append(...this.fotky.map((f) => { const b = el('button') as HTMLButtonElement, i = document.createElement('img'); i.src = this.adresa(f); i.alt = `${f.kde}, ${f.cas}`; i.loading = 'lazy'; b.append(i); b.onclick = () => this.detail(f, i.src); return b; }));
    const nadpis = el('h3', `${T.ukoly} (${hotove.length}/${T.seznam.length})`); $('album-obsah').replaceChildren(...(this.fotky.length ? [el('h3', T.fotky), mrizka] : [el('p', T.prazdno)]), nadpis, ukoly);
  }
  private detail(f: Fotka, adresa: string) {
    ($('album-obraz') as HTMLImageElement).src = adresa; ($('album-obraz') as HTMLImageElement).alt = f.kde; $('album-popis').textContent = `${f.kde}, ${f.cas}`; $('album-detail').hidden = false;
    const stahni = $('album-stahni'), smaz = $('album-smaz'); stahni.textContent = T.stahni; smaz.textContent = T.smaz; stahni.onclick = () => this.stahni(f, adresa);
    smaz.onclick = () => { if (smaz.textContent === T.smaz) { smaz.textContent = T.opravdu; return; } this.fotky = this.fotky.filter((q) => q !== f); void this.kde.smaz(f.id).then(() => this.ukaz()); };      // maže se až na druhé klepnutí
  }
  // Na mobilu se otevře nabídka sdílení (odtud jde fotka uložit), na počítači se stáhne soubor.
  private stahni(f: Fotka, adresa: string) {
    const soubor = new File([f.obraz], `kaplice-${f.id}.jpg`, { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [soubor] })) { navigator.share({ files: [soubor] }).catch(() => { /* hráč sdílení zavřel */ }); return; }
    const a = document.createElement('a'); a.href = adresa; a.download = soubor.name; a.click();
  }
}
