// Seznam všech miniher podle jména, které používají data místností.
import { fotbalek } from './fotbalek';
import { hledani } from './hledani';
import { karty } from './karty';
import { klavir } from './klavir';
import { krajeni } from './krajeni';
import { kresleni } from './kresleni';
import { kviz } from './kviz';
import { oblekani } from './oblekani';
import type { Vyrob } from './panel';
import { pizza } from './pizza';
import { rytmus } from './rytmus';
import { ryby } from './ryby';
import { srouby } from './srouby';
import { teplota } from './teplota';
import { trezor } from './trezor';
import { trideni } from './trideni';
import { zrak } from './zrak';

export const HRY: Record<string, Vyrob> = { fotbalek, hledani, karty, klavir, krajeni, kresleni, kviz, oblekani, pizza, rytmus, ryby, srouby, teplota, trezor, trideni, zrak };
