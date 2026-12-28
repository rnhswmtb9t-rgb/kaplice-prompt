// Zvuky hry. Všechny se počítají přímo v prohlížeči, žádné nahrávky se nestahují.
let zvuk: AudioContext | null = null;
// Jedna slabika: krátké pípnutí s náhodnou výškou.
export function slabika(vyska: number) {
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

// Zvuk zapneme, až když je potřeba. Prohlížeč ho dovolí teprve po klepnutí.
function hraj(co: (z: AudioContext, t: number) => void) { try { zvuk ??= new AudioContext(); if (zvuk.state === 'suspended') void zvuk.resume(); co(zvuk, zvuk.currentTime); } catch { /* bez zvuku se hraje taky */ } }
// Jeden tón: z jaké výšky do jaké, jak dlouho a jak nahlas.
function ton(z: AudioContext, t: number, typ: OscillatorType, od: number, doVysky: number, delka: number, sila: number, kam: AudioNode = z.destination) {
  const o = z.createOscillator(), h = z.createGain(); o.type = typ; o.frequency.setValueAtTime(od, t); o.frequency.exponentialRampToValueAtTime(doVysky, t + delka);
  h.gain.setValueAtTime(0.0001, t); h.gain.exponentialRampToValueAtTime(sila, t + 0.015); h.gain.exponentialRampToValueAtTime(0.0001, t + delka); o.connect(h).connect(kam); o.start(t); o.stop(t + delka + 0.02);
}
export const cvak = () => hraj((z, t) => { ton(z, t, 'square', 1900, 900, 0.03, 0.08); ton(z, t + 0.07, 'square', 1300, 600, 0.04, 0.08); });
export const tuk = (sila = 1) => hraj((z, t) => ton(z, t, 'triangle', 950, 420, 0.06, 0.05 + 0.2 * Math.min(1, sila)));
export const gol = () => hraj((z, t) => [523, 659, 784, 1047].forEach((f, i) => ton(z, t + i * 0.11, 'triangle', f, f, i === 3 ? 0.5 : 0.16, 0.16)));
export const mnau = () => hraj((z, t) => { ton(z, t, 'sawtooth', 520, 860, 0.16, 0.05); ton(z, t + 0.15, 'sawtooth', 860, 430, 0.34, 0.05); });
export const cink = () => hraj((z, t) => { ton(z, t, 'triangle', 988, 988, 0.09, 0.13); ton(z, t + 0.09, 'triangle', 1319, 1319, 0.32, 0.13); });
export const pip = (za = 0) => hraj((z, t) => ton(z, t + za, 'square', 1480, 1480, 0.07, 0.05));      // čtečka u pokladny
export const krup = () => hraj((z, t) => { for (let i = 0; i < 3; i++) ton(z, t + i * 0.12, 'sawtooth', 300 - i * 30, 90, 0.06, 0.12); });
export const srk = () => hraj((z, t) => { ton(z, t, 'sine', 240, 520, 0.28, 0.07); ton(z, t + 0.02, 'triangle', 700, 1200, 0.24, 0.02); });
export const zvonek = () => hraj((z, t) => { ton(z, t, 'sine', 1568, 1568, 0.4, 0.12); ton(z, t + 0.12, 'sine', 1319, 1319, 0.5, 0.1); });
// Megafon: zapraskání a pár plechových slabik.
export const megafon = (slabik: number) => hraj((z, t) => {
  const f = z.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.6; f.connect(z.destination); ton(z, t, 'square', 2400, 2300, 0.07, 0.1, f);
  for (let i = 0; i < Math.min(9, slabik); i++) { const v = 210 + Math.random() * 130; ton(z, t + 0.13 + i * 0.14, 'sawtooth', v, v * (0.75 + Math.random() * 0.5), 0.13, 0.5, f); }
});
// Zvuky misí: koza, auto, světýlko a vzlet talíře.
export const mekot = () => hraj((z, t) => { for (let i = 0; i < 5; i++) ton(z, t + i * 0.075, 'sawtooth', 430 - i * 18, 360 - i * 18, 0.07, 0.07); });
export const klakson = () => hraj((z, t) => { for (const [f, d] of [[392, 0], [494, 0], [392, 0.28], [494, 0.28]]) ton(z, t + d, 'square', f, f, 0.2, 0.05); });
export const pipnuti = () => hraj((z, t) => { [880, 1320, 1760].forEach((f, i) => ton(z, t + i * 0.08, 'sine', f, f * 1.3, 0.12, 0.1)); });
export const vznos = () => hraj((z, t) => { ton(z, t, 'sine', 90, 620, 5.5, 0.12); ton(z, t, 'triangle', 135, 940, 5.5, 0.05); for (let i = 0; i < 14; i++) ton(z, t + i * 0.36, 'sine', 700 + i * 60, 900 + i * 70, 0.16, 0.05); });
// Zvuk motoru, který trvá: volá se každý snímek s výškou a hlasitostí. Když volání přestane, sám utichne.
const motory: Record<number, { o: OscillatorNode; p: OscillatorNode; h: GainNode }> = {};
export const motor = (ktery: number, vyska: number, sila: number) => hraj((z, t) => {
  const m = motory[ktery] ??= (() => { const o = z.createOscillator(), p = z.createOscillator(), h = z.createGain(), f = z.createBiquadFilter(); o.type = 'sawtooth'; p.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; h.gain.value = 0; o.connect(f); p.connect(f); f.connect(h).connect(z.destination); o.start(); p.start(); return { o, p, h }; })();
  m.o.frequency.setTargetAtTime(vyska, t, 0.05); m.p.frequency.setTargetAtTime(vyska * 0.502, t, 0.05); m.h.gain.cancelScheduledValues(t); m.h.gain.setTargetAtTime(sila, t, 0.06); m.h.gain.setTargetAtTime(0, t + 0.3, 0.08);
});
export const zblunk = () => hraj((z, t) => { ton(z, t, 'sine', 520, 130, 0.16, 0.16); ton(z, t + 0.12, 'sine', 300, 620, 0.14, 0.1); ton(z, t + 0.22, 'sine', 380, 760, 0.12, 0.06); });
export const pistalka = () => hraj((z, t) => { for (const [d, k] of [[0, 0.14], [0.2, 0.55]]) for (let i = 0; i < k * 30; i++) ton(z, t + d + i / 30, 'square', i % 2 ? 2350 : 2520, i % 2 ? 2350 : 2520, 0.04, 0.05); });
export const startPip = () => hraj((z, t) => { ton(z, t, 'square', 1320, 1320, 0.45, 0.12); ton(z, t, 'triangle', 660, 660, 0.45, 0.12); });
// Šumění vody nebo praskání ohně. Volá se každý snímek, samo utichne.
let sumeni: { f: BiquadFilterNode; h: GainNode } | null = null;
export const sum = (sila: number, vyska: number) => hraj((z, t) => {
  sumeni ??= (() => { const n = z.sampleRate, b = z.createBuffer(1, n, n), d = b.getChannelData(0), s = z.createBufferSource(), f = z.createBiquadFilter(), h = z.createGain(); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.6; h.gain.value = 0; s.connect(f).connect(h).connect(z.destination); s.start(); return { f, h }; })();
  sumeni.f.frequency.setTargetAtTime(vyska, t, 0.1); sumeni.h.gain.cancelScheduledValues(t); sumeni.h.gain.setTargetAtTime(sila, t, 0.08); sumeni.h.gain.setTargetAtTime(0, t + 0.3, 0.1);
});
// Klavír v hotelu: n = o kolik půltónů výš než střední C.
export const tonKlaviru = (n: number, za = 0, sila = 1) => hraj((z, t) => { const f = 261.63 * 2 ** (n / 12); ton(z, t + za, 'triangle', f, f, 0.7, 0.14 * sila); ton(z, t + za, 'sine', f * 2, f * 2, 0.35, 0.05 * sila); });
// Potlesk: spousta krátkých plácnutí, která postupně řídnou
export const potlesk = () => hraj((z, t) => { for (let i = 0; i < 46; i++) { const f = 900 + Math.random() * 900; ton(z, t + (i / 46) ** 1.5 * 2.6 + Math.random() * 0.05, 'square', f, f * 0.4, 0.025, 0.035); } });
export const fanfara = () => hraj((z, t) => [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4]].forEach(([f, d]) => ton(z, t + d, 'square', f, f, 0.22, 0.05)));
// Svist hodu: krátký šum přes filtr.
export const svist = () => hraj((z, t) => { ton(z, t, 'sine', 300, 900, 0.18, 0.05); ton(z, t, 'triangle', 500, 1400, 0.14, 0.02); });
// Jedna osmina taneční hudby v baru: kopák na každou dobu, činel mezi nimi a basa podle not skladby.
export const doba = (krok: number, nota: number) => hraj((z, t) => {
  if (krok % 2 === 0) ton(z, t, 'sine', 150, 42, 0.2, 0.3); else ton(z, t, 'square', 7800, 6200, 0.03, 0.008);
  const f = 55 * 2 ** (nota / 12); ton(z, t, 'triangle', f, f, 0.2, 0.16); if (krok % 16 === 6 || krok % 16 === 11) ton(z, t, 'triangle', f * 8, f * 8, 0.16, 0.03);
});
// Zvony: pár úderů, každý z několika tónů, které dlouho doznívají.
export const zvony = () => hraj((z, t) => { for (let i = 0; i < 7; i++) { const f = i % 2 ? 294 : 349, d = t + i * 0.62; for (const [k, s] of [[0.5, 0.05], [1, 0.08], [2.4, 0.03], [2.98, 0.018]]) ton(z, d, 'sine', f * k, f * k, 2.4 / k ** 0.4, s); } });
// Nůžky: dvě rychlá kovová cvaknutí
export const nuzky = () => hraj((z, t) => { ton(z, t, 'square', 3600, 1700, 0.03, 0.035); ton(z, t + 0.07, 'square', 2500, 1300, 0.035, 0.045); });
// Varhany: tón z několika píšťal, pomalý nástup a dlouhý konec
export const tonVarhan = (n: number, za = 0, delka = 1.1, sila = 1) => hraj((z, t) => { const f = 130.81 * 2 ** (n / 12); for (const [k, s] of [[1, 0.09], [2, 0.07], [3, 0.03], [4, 0.035], [6, 0.012]]) ton(z, t + za, 'sine', f * k, f * k, delka, s * sila); });
// Školní zvonek
export const skolniZvonek = () => hraj((z, t) => { for (let i = 0; i < 34; i++) ton(z, t + i * 0.055, 'square', i % 2 ? 1900 : 2250, i % 2 ? 1900 : 2250, 0.05, 0.035); });
// Kovové bouchnutí: automat, skříňka, mříž
export const bouch = () => hraj((z, t) => { ton(z, t, 'square', 210, 70, 0.14, 0.12); ton(z, t + 0.02, 'triangle', 900, 240, 0.1, 0.06); });
export const navijak = () => hraj((z, t) => ton(z, t, 'square', 1500, 1200, 0.015, 0.025));
export const razitko = () => hraj((z, t) => { ton(z, t, 'triangle', 190, 60, 0.12, 0.35); ton(z, t + 0.01, 'square', 700, 200, 0.04, 0.06); });
// Pejsek a hejno holubů, které se zvedne ze země
export const haf = () => hraj((z, t) => { for (const d of [0, 0.2]) { ton(z, t + d, 'sawtooth', 340, 150, 0.1, 0.06); ton(z, t + d, 'square', 620, 260, 0.05, 0.03); } });
export const tleskotKridel = () => hraj((z, t) => { for (let i = 0; i < 26; i++) ton(z, t + i * 0.036 + Math.random() * 0.02, 'triangle', 320 + Math.random() * 180, 90, 0.035, 0.07 * (1 - i / 30)); });
