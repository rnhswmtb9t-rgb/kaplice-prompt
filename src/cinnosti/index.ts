// Seznam činností podle jména, které se píše do dat místnosti (co).
import { autobus } from './autobus';
import { foto } from './foto';
import { tyc } from './hasici';
import { kolo } from './kolo';
import { svicka } from './kostel';
import { kvetinac } from './kvetiny';
import { obraz } from './obraz';
import { kos, posila } from './odmeny';
import { fronta, zakazka } from './posta';
import { ulovkovaKniha } from './ryby';
import { cela, pokuta, razitka, vyhled } from './urady';
import { automat, drobnost, hra, knihovna, kniha, nabidka, rozhovor, type Vyrobce } from './zakladni';

export const CINNOSTI: Record<string, Vyrobce> = { autobus, automat, cela, drobnost, foto, fronta, hra, kniha, knihovna, kolo, kos, kvetinac, nabidka, obraz, pokuta, posila, razitka, rozhovor, svicka, tyc, ulovkovaKniha, vyhled, zakazka };
