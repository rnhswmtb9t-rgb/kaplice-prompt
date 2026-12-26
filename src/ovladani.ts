// Ovládání: joystick pod palcem, otáčení kamery na druhé půlce, klávesnice, myš a gamepad.
export class Ovladani {
  smer = { x: 0, y: 0 };                  // y = dopředu; délka 0 až 1
  pohled = { x: 0, y: 0 }; priblizeni = 0; // kolik se má kamera otočit / přiblížit od minulého snímku
  skok = false; posledniPohled = -10; levak = false;
  plyn = 0; zatacka = 0; drzi = false;      // pro kolo a auto; drzi = držené tlačítko Skok / Smyk
  akce: { kamera?: () => void; pauza?: () => void; nasednout?: () => void; mluv?: () => void; nastroj?: (dolu: boolean) => void } = {}; private stisk: boolean[] = []; private pad = { x: 0, y: 0, plyn: 0, drzi: false }; private prstSkok = false;
  private klavesy = new Set<string>();
  private palec: { id: number; x: number; y: number } | null = null;
  private prsty = new Map<number, { x: number; y: number }>();
  private packa = { x: 0, y: 0 };

  constructor(platno: HTMLElement, private zaklad: HTMLElement, private knoflik: HTMLElement, tlacitkoSkok: HTMLElement) {
    platno.addEventListener('pointerdown', (e) => {
      platno.setPointerCapture(e.pointerId);
      if (e.pointerType !== 'mouse' && (e.clientX < innerWidth / 2) !== this.levak && !this.palec) {
        this.palec = { id: e.pointerId, x: e.clientX, y: e.clientY };
        zaklad.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; zaklad.classList.add('je');
        this.posunPacku(0, 0);
      } else this.prsty.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    platno.addEventListener('pointermove', (e) => {
      if (this.palec?.id === e.pointerId) return this.posunPacku(e.clientX - this.palec.x, e.clientY - this.palec.y);
      const p = this.prsty.get(e.pointerId);
      if (!p) return;
      const druhy = [...this.prsty].find(([id]) => id !== e.pointerId)?.[1];
      if (druhy) {                          // dva prsty = přiblížení
        this.priblizeni += Math.hypot(p.x - druhy.x, p.y - druhy.y) - Math.hypot(e.clientX - druhy.x, e.clientY - druhy.y);
      } else {
        this.pohled.x += e.clientX - p.x; this.pohled.y += e.clientY - p.y;
        this.posledniPohled = performance.now() / 1000;
      }
      p.x = e.clientX; p.y = e.clientY;
    });
    const konec = (e: PointerEvent) => {
      this.prsty.delete(e.pointerId);
      if (this.palec?.id === e.pointerId) this.pustPalec();
    };
    for (const u of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) platno.addEventListener(u, konec);
    platno.addEventListener('wheel', (e) => { this.priblizeni += e.deltaY * 0.3; e.preventDefault(); }, { passive: false });
    tlacitkoSkok.addEventListener('pointerdown', (e) => { this.skok = this.prstSkok = true; e.preventDefault(); });
    for (const u of ['pointerup', 'pointercancel', 'pointerleave'] as const) tlacitkoSkok.addEventListener(u, () => { this.prstSkok = false; });

    addEventListener('keydown', (e) => {
      if (e.code === 'Space') { if (!e.repeat) this.skok = true; e.preventDefault(); }
      if (e.code === 'KeyC' && !e.repeat) this.akce.kamera?.();
      if (e.code === 'KeyE' && !e.repeat) this.akce.nasednout?.();
      if (e.code === 'KeyF' && !e.repeat) this.akce.mluv?.();
      if (e.code.startsWith('Arrow')) e.preventDefault();
      this.klavesy.add(e.code);
    });
    addEventListener('keyup', (e) => this.klavesy.delete(e.code));
    // Když hráč přepne aplikaci, nesmí postava běžet dál sama.
    addEventListener('blur', () => this.pust());
    document.addEventListener('visibilitychange', () => this.pust());
    // Žádné posouvání ani zoomování stránky.
    for (const u of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(u, (e) => e.preventDefault());
  }

  private posunPacku(x: number, y: number) {
    const max = 56, d = Math.hypot(x, y), k = d > max ? max / d : 1;
    this.knoflik.style.transform = `translate(${x * k}px, ${y * k}px)`;
    const mrtva = 6;                        // malinké chvění palce ignorujeme
    const sila = Math.max(0, Math.min(1, (d - mrtva) / (max - mrtva)));
    this.packa = d ? { x: x / d * sila, y: -y / d * sila } : { x: 0, y: 0 };
  }
  private pustPalec() { this.palec = null; this.packa = { x: 0, y: 0 }; this.zaklad.classList.remove('je'); }
  pust() { this.pustPalec(); this.prsty.clear(); this.klavesy.clear(); this.skok = this.prstSkok = false; }

  // Gamepad: levá páčka chůze, pravá kamera, A skok, B promluvit, X nasednout, spouště plyn a brzda, Y kamera, RB nástroj, Start pauza.
  gamepad(dt: number) {
    const g = navigator.getGamepads?.().find((q) => q?.connected);
    if (!g) { this.pad = { x: 0, y: 0, plyn: 0, drzi: false }; return; }
    const osa = (i: number) => { const v = g.axes[i] ?? 0; return Math.abs(v) < 0.16 ? 0 : v; };
    this.pad.x = osa(0); this.pad.y = -osa(1); this.pad.plyn = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0); this.pad.drzi = !!g.buttons[0]?.pressed;
    if (osa(2) || osa(3)) { this.pohled.x += osa(2) * dt * 520; this.pohled.y += osa(3) * dt * 360; this.posledniPohled = performance.now() / 1000; }
    const ted = (i: number) => { const s = !!g.buttons[i]?.pressed, novy = s && !this.stisk[i]; this.stisk[i] = s; return novy; };
    if (ted(0)) this.skok = true; if (ted(2)) this.akce.nasednout?.(); if (ted(1)) this.akce.mluv?.(); const drzel = this.stisk[5]; if (ted(5)) this.akce.nastroj?.(true); else if (drzel && !this.stisk[5]) this.akce.nastroj?.(false); if (ted(3)) this.akce.kamera?.(); if (ted(9)) this.akce.pauza?.();
  }

  // Zavolá se jednou za snímek a spočítá výsledný směr.
  obnov() {
    const k = (...c: string[]) => (c.some((x) => this.klavesy.has(x)) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    this.drzi = this.prstSkok || this.pad.drzi || this.klavesy.has('Space');
    // Řízení: páčka kamkoli nahoru nebo do strany = plyn a zatáčení, dolů = brzda a zpátečka.
    const p = this.pad.x || this.pad.y ? this.pad : this.packa, sila2 = Math.min(1, Math.hypot(p.x, p.y));
    if (x || y) { this.plyn = y; this.zatacka = x; }
    else {
      this.plyn = this.pad.plyn || (sila2 < 0.05 ? 0 : p.y < -0.5 * sila2 ? -sila2 : sila2);
      const s = sila2 ? p.x / Math.max(sila2, 0.35) : 0; this.zatacka = Math.sign(s) * Math.min(1, Math.abs(s) ** 1.35 * 1.1);
    }
    if (x || y) {
      const d = Math.hypot(x, y), sila = k('ShiftLeft', 'ShiftRight') ? 1 : 0.45;
      this.smer = { x: x / d * sila, y: y / d * sila };
    } else if (this.pad.x || this.pad.y) {
      const d = Math.hypot(this.pad.x, this.pad.y); this.smer = { x: this.pad.x / Math.max(1, d), y: this.pad.y / Math.max(1, d) };
    } else this.smer = this.packa;
  }
}
