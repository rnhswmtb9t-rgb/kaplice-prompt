// Rozbalí mapu zmenšenou v nastroje/mapa/baleni.mjs: z rozdílů složí zpátky původní čísla, na stejném místě v paměti.
export type Zabaleno = [zacatek: number, pocet: number, sloupcu: number, bajtu: number];
export function rozbal(data: ArrayBuffer, od: number, seznam: Zabaleno[]) {
  for (const [zacatek, n, sloupcu, bajtu] of seznam) {
    const b = new Uint8Array(data, od + zacatek, n * bajtu).slice(); let q = 0;
    const ven = bajtu === 2 ? new Uint16Array(data, od + zacatek, n) : new Uint8Array(data, od + zacatek, n);
    for (let c = 0; c < sloupcu; c++) for (let i = c, v = 0; i < n; i += sloupcu, q++) {
      if (bajtu === 2) { const d = b[q] | (b[q + n] << 8); v += (d >> 1) ^ -(d & 1); } else v += b[q];
      ven[i] = v;
    }
  }
}
