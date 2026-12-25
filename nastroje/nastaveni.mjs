// Společné nastavení pro všechny skripty, které připravují mapu.

// Střed herního světa: kašna na náměstí (podle OpenStreetMap).
export const STRED = { lat: 48.73889, lon: 14.49355 };

// Oblast ke stažení. Schválně je větší než herní svět, ať jde hranice posouvat.
export const OBLAST = { zapad: 14.455, jih: 48.715, vychod: 14.535, sever: 48.765 };

export const SLOZKA_DAT = new URL('../podklady/mapova-data/', import.meta.url);

// Převod stupňů na metry. Na ploše pár kilometrů je tahle jednoduchá verze
// přesná zhruba na decimetry. x = na východ, y = na sever.
const RAD = Math.PI / 180;
const METRU_NA_STUPEN_LAT = 111132.95 - 559.85 * Math.cos(2 * STRED.lat * RAD) + 1.17 * Math.cos(4 * STRED.lat * RAD);
const METRU_NA_STUPEN_LON = 111412.88 * Math.cos(STRED.lat * RAD) - 93.5 * Math.cos(3 * STRED.lat * RAD);

export const naMetry = (lat, lon) => [
  (lon - STRED.lon) * METRU_NA_STUPEN_LON,
  (lat - STRED.lat) * METRU_NA_STUPEN_LAT,
];
export const naStupne = (x, y) => [STRED.lat + y / METRU_NA_STUPEN_LAT, STRED.lon + x / METRU_NA_STUPEN_LON];
