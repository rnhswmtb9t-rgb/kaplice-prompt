// Rozhovor: jméno, text, který se postupně vypisuje, odpovědi a legrační žvatlání místo hlasu.
const $ = (id: string) => document.getElementById(id)!;
export interface Odpoved { text: string; udelej: () => void }

let zvuk: AudioContext | null = null;
// Jedna slabika: krátké pípnutí s náhodnou výškou.
function slabika(vyska: number) {
  try {
    zvuk ??= new AudioContext(); if (zvuk.state === 'suspended') void zvuk.resume();
    const t = zvuk.currentTime, o = zvuk.createOscillator(), h = zvuk.createGain(), f = vyska * (0.85 + Math.random() * 0.45);
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (0.8 + Math.random() * 0.5), t + 0.07);
    h.gain.setValueAtTime(0.0001, t); h.gain.exponentialRampToValueAtTime(0.12, t + 0.012); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    o.connect(h).connect(zvuk.destination); o.start(t); o.stop(t + 0.1);
  } catch { /* bez zvuku se hraje taky */ }
}

// Tlesknutí při placáku: kratičký šum.
export function plesk() {
  try {
    zvuk ??= new AudioContext(); if (zvuk.state === 'suspended') void zvuk.resume(); const n = Math.floor(zvuk.sampleRate * 0.07), b = zvuk.createBuffer(1, n, zvuk.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const z = zvuk.createBufferSource(), f = zvuk.createBiquadFilter(), h = zvuk.createGain(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.7; h.gain.value = 0.5; z.buffer = b; z.connect(f).connect(h).connect(zvuk.destination); z.start();
  } catch { /* bez zvuku se hraje taky */ }
}

export class Rozhovor {
  otevreny = false; priOtevreni = () => {}; private text = ''; private kolik = 0; private hlas = 200; private volby: Odpoved[] = [];
  constructor(private zvuky: () => boolean, private zmena: (otevreny: boolean) => void) {
    // Klepnutí na text ho dopíše najednou.
    $('rozhovor').addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button')) this.dopis(); });
    addEventListener('keydown', (e) => { if (!this.otevreny || !['Enter', 'Space', 'KeyE'].includes(e.code) || e.repeat) return; if (document.activeElement?.closest('#rozhovor-volby') && e.code !== 'KeyE') return; e.preventDefault(); if (this.kolik < this.text.length) this.dopis(); else this.volby[0]?.udelej(); });
  }
  rekni(jmeno: string, text: string, volby: Odpoved[], hlas = 200, hvezd = -1) {
    this.text = text; this.kolik = 0; this.hlas = hlas; this.volby = volby; $('rozhovor-jmeno').textContent = jmeno; $('rozhovor-text').textContent = ''; $('rozhovor-mista').textContent = text;
    $('rozhovor-hvezdy').hidden = hvezd < 0; $('rozhovor-hvezdy').setAttribute('aria-label', `${hvezd} ze 3 hvězd`); $('rozhovor-hvezdy').replaceChildren(...[0, 1, 2].map((i) => { const s = document.createElement('i'); s.className = i < hvezd ? 'je' : ''; return s; }));
    $('rozhovor-volby').replaceChildren(...volby.map((v, i) => { const b = document.createElement('button'); b.textContent = v.text; if (!i) b.className = 'hlavni'; b.onclick = () => v.udelej(); return b; }));
    if (!this.otevreny) { this.otevreny = true; $('rozhovor').hidden = false; this.zmena(true); this.priOtevreni(); }
  }
  zavri() { if (!this.otevreny) return; this.otevreny = false; $('rozhovor').hidden = true; this.zmena(false); }
  private dopis() { this.kolik = this.text.length; $('rozhovor-text').textContent = this.text; }
  obnov(dt: number) {
    if (!this.otevreny || this.kolik >= this.text.length) return;
    const pred = Math.floor(this.kolik); this.kolik = Math.min(this.text.length, this.kolik + dt * 48); const po = Math.floor(this.kolik); if (po === pred) return;
    $('rozhovor-text').textContent = this.text.slice(0, po);
    if (this.zvuky() && Math.floor(po / 4) !== Math.floor(pred / 4) && /[\p{L}]/u.test(this.text[po - 1] ?? '')) slabika(this.hlas);
  }
}
