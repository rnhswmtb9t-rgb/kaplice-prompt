// Společné trvání gest pro hráče, postavy i chodce.
export type Gesto = 'mavani' | 'placak' | 'tanec';
export const TRVA: Record<Gesto, number> = { mavani: 1.9, placak: 1, tanec: 4.2 };
// Rozehrané gesto. Záporný čas = ještě chvilku počká, aby reakce nepřišla ve stejnou chvíli.
export interface Hraje { typ: Gesto; t: number }
