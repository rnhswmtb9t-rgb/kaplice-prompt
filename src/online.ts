// Společný žebříček přes internet: Firestore od Firebase, voláme ho přímo přes fetch, takže není potřeba žádná knihovna.
// Posílá se jen přezdívka a výsledek. Když služba nejede nebo není nastavená, hra běží dál.
import nastaveni from '../data/online.json';
import { sklad } from './sklad';

export interface Radek { jmeno: string; hodnota: number; ja: boolean }
interface Ucet { uid: string; obnova: string; poslano: Record<string, string> }
const ULOZENI = 'kaplice-online', ladi = new URLSearchParams(location.search).has('ladeni');
// Ve zkušebním režimu (?ladeni) je společný žebříček vypnutý, aby do něj zkoušky nepsaly. Můžou si podstrčit vlastní adresu.
const cfg = { projekt: ladi ? '' : nastaveni.projekt, klic: ladi ? '' : nastaveni.klic, data: 'https://firestore.googleapis.com/v1', ucet: 'https://identitytoolkit.googleapis.com/v1', obnova: 'https://securetoken.googleapis.com/v1' };
if (ladi) try { Object.assign(cfg, JSON.parse(sklad.cizi('', 'kaplice-zkouska-online') ?? '{}')); } catch { /* bez zkušební adresy */ }

const zeptej = async (url: string, telo?: unknown, hlavicky: Record<string, string> = {}, metoda = 'POST') => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
  try { const r = await fetch(url, { method: metoda, signal: stop.signal, headers: { 'Content-Type': 'application/json', ...hlavicky }, body: telo ? JSON.stringify(telo) : undefined }); if (!r.ok) throw Object.assign(new Error(`žebříček ${r.status}`), { kod: r.status }); return await r.json(); } finally { clearTimeout(t); }
};

class Online {
  readonly zapnuto = !!cfg.projekt && !!cfg.klic; private u: Ucet = { uid: '', obnova: '', poslano: {} }; private zeton = ''; private plati = 0; private bezi = false; private pauza = 0;
  constructor() { try { const z = JSON.parse(localStorage.getItem(ULOZENI) ?? 'null'); if (z?.uid && z?.obnova) this.u = { uid: z.uid, obnova: z.obnova, poslano: z.poslano ?? {} }; } catch { /* soukromý režim */ } }
  private uloz() { try { localStorage.setItem(ULOZENI, JSON.stringify(this.u)); } catch { /* soukromý režim */ } }
  private koren = `${cfg.data}/projects/${cfg.projekt}/databases/(default)/documents/zebricky`;
  // Telefon dostane anonymní číslo. Díky němu může měnit jen svoje výsledky, nikdo se neregistruje.
  private async prihlas() {
    if (this.zeton && Date.now() < this.plati) return this.zeton;
    if (this.u.obnova) try { const r = await zeptej(`${cfg.obnova}/token?key=${cfg.klic}`, { grant_type: 'refresh_token', refresh_token: this.u.obnova }); this.zeton = r.id_token; this.u.obnova = r.refresh_token; this.plati = Date.now() + (Number(r.expires_in) - 120) * 1000; this.uloz(); return this.zeton; } catch (e) { if (((e as { kod?: number }).kod ?? 0) !== 400) throw e; }
    const r = await zeptej(`${cfg.ucet}/accounts:signUp?key=${cfg.klic}`, { returnSecureToken: true }); this.u = { uid: r.localId, obnova: r.refreshToken, poslano: {} }; this.zeton = r.idToken; this.plati = Date.now() + (Number(r.expiresIn) - 120) * 1000; this.uloz(); return this.zeton;
  }
  private cislo = (hrac: string) => `${this.u.uid}-${hrac || '0'}`;
  // Pošle výsledky, které se od minula změnily. Volá se často, pracuje jen když je co poslat.
  async posli(hrac: string, jmeno: string, vykony: Record<string, number>) {
    if (!this.zapnuto || this.bezi || !jmeno || Date.now() < this.pauza) return; const nove = Object.entries(vykony).filter(([d, v]) => this.u.poslano[`${hrac}/${d}`] !== `${v}/${jmeno}`); if (!nove.length) return;
    this.bezi = true;
    try {
      for (const [d, v] of nove.slice(0, 30)) {
        const z = await this.prihlas();
        try { await zeptej(`${this.koren}/${d}/hraci/${this.cislo(hrac)}`, { fields: { jmeno: { stringValue: jmeno }, hodnota: { doubleValue: v } } }, { Authorization: `Bearer ${z}` }, 'PATCH'); } catch (e) { if ((e as { kod?: number }).kod !== 403) throw e; }      // 403 = pravidla výsledek odmítla, znovu ho neposílat
        this.u.poslano[`${hrac}/${d}`] = `${v}/${jmeno}`; this.uloz();
      }
    } catch { this.pauza = Date.now() + 60_000; } finally { this.bezi = false; }
  }
  async nacti(disciplina: string, mene: boolean, hrac: string, kolik = 20): Promise<Radek[]> {
    const r = await zeptej(`${this.koren}/${disciplina}:runQuery`, { structuredQuery: { from: [{ collectionId: 'hraci' }], orderBy: [{ field: { fieldPath: 'hodnota' }, direction: mene ? 'ASCENDING' : 'DESCENDING' }], limit: kolik } }) as { document?: { name: string; fields: Record<string, { stringValue?: string; doubleValue?: number; integerValue?: string }> } }[];
    return r.filter((q) => q.document).map(({ document: d }) => ({ jmeno: d!.fields.jmeno?.stringValue ?? '', hodnota: Number(d!.fields.hodnota?.doubleValue ?? d!.fields.hodnota?.integerValue), ja: !!this.u.uid && d!.name.endsWith(`/${this.cislo(hrac)}`) }));
  }
  // Smazaný hráč zmizí i ze společného žebříčku
  async smaz(hrac: string) {
    if (!this.zapnuto) return; for (const k of Object.keys(this.u.poslano).filter((q) => q.startsWith(`${hrac}/`))) { try { await zeptej(`${this.koren}/${k.slice(hrac.length + 1)}/hraci/${this.cislo(hrac)}`, undefined, { Authorization: `Bearer ${await this.prihlas()}` }, 'DELETE'); } catch { /* zkusí se při dalším smazání */ } delete this.u.poslano[k]; } this.uloz();
  }
}
export const online = new Online();
