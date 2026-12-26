// Zmenšení mapy: místo čísel se uloží rozdíl od předchozího čísla ve stejném sloupci (x od x, y od y…)
// a nižší a vyšší bajty zvlášť. Rozdíly jsou malé a opakují se, takže je gzip stlačí asi na polovinu.
// Opačný postup je v src/rozbaleni.ts.
export function zabal(pole, sloupcu) {
  const n = pole.length, dva = pole.BYTES_PER_ELEMENT === 2, ven = Buffer.alloc(n * (dva ? 2 : 1)); let q = 0;
  for (let c = 0; c < sloupcu; c++) for (let i = c, minule = 0; i < n; i += sloupcu) {
    let d = pole[i] - minule; minule = pole[i];
    if (dva) { d = (d << 16) >> 16; d = ((d << 1) ^ (d >> 15)) & 65535; ven[q] = d & 255; ven[q + n] = d >> 8; } else ven[q] = d & 255;      // záporná čísla na lichá, ať je vyšší bajt nula
    q++;
  }
  return ven;
}
