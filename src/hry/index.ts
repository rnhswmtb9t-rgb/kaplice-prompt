// Seznam všech miniher podle jména, které používají data místností.
import { fotbalek } from './fotbalek';
import { hledani } from './hledani';
import { jerab } from './jerab';
import { karty } from './karty';
import { klavir } from './klavir';
import { krajeni } from './krajeni';
import { kresleni } from './kresleni';
import { kuzelky } from './kuzelky';
import { kviz } from './kviz';
import { obvod } from './obvod';
import { michani } from './michani';
import { oblekani } from './oblekani';
import type { Vyrob } from './panel';
import { pas } from './pas';
import { pexeso } from './pexeso';
import { pizza } from './pizza';
import { pokladna } from './pokladna';
import { rytmus } from './rytmus';
import { ryby } from './ryby';
import { skokan } from './skokan';
import { srouby } from './srouby';
import { teplota } from './teplota';
import { trezor } from './trezor';
import { trideni } from './trideni';
import { vez } from './vez';
import { zrak } from './zrak';

export const HRY: Record<string, Vyrob> = { fotbalek, hledani, jerab, karty, klavir, krajeni, kresleni, kuzelky, kviz, michani, oblekani, obvod, pas, pexeso, pizza, pokladna, rytmus, ryby, skokan, srouby, teplota, trezor, trideni, vez, zrak };
