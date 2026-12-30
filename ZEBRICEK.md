# Společný žebříček přes internet

Bez tohohle nastavení má každý telefon svůj žebříček. Aby se spolu srovnávali kamarádi na různých telefonech, musí výsledky někde na internetu ležet. K tomu slouží **Firebase** (úložiště od Googlu, na malou hru stačí verze zdarma a nechce platební kartu).

Založit ji musíš ty, pod svým účtem Google. Trvá to asi 10 minut. Názvy tlačítek se můžou časem trochu změnit.

1. Otevři https://console.firebase.google.com a přihlas se. Založ nový projekt (**Create a project**), pojmenuj ho třeba `kaplice-muj-hood`. Google Analytics **vypni**, není potřeba.
2. Vlevo otevři **Databases & Storage** → **Firestore** → založ databázi. Vyber **Standard edition**, název databáze nech `(default)`, umístění v Evropě (třeba `eur3`) a režim **Production mode**.
3. Ve Firestore otevři záložku **Rules**, všechno smaž a vlož celý obsah souboru `nastroje/firestore.rules`. Klepni na **Publish**.
4. Vlevo otevři **Security** → **Authentication** → **Get started**. V záložce **Sign-in method** vyber **Anonymous**, zapni ho a ulož. Hráči se nikde neregistrují, telefon jen dostane náhodné číslo.
5. Klepni na ozubené kolečko (**Settings**) → **General** → dole **Your apps** → ikona **</>** (web). Název libovolný, Hosting nezapínej. Ukáže se kousek kódu, ve kterém je `apiKey` a `projectId`.
6. Tyhle dvě hodnoty pošli Claudovi. Zapíše je do `data/online.json` a společný žebříček se zapne. Klíč webu (`apiKey`) **není tajný**, je vidět v každé stránce, která Firebase používá. Přístup hlídají pravidla z kroku 3.

## Co se posílá a kdo to vidí

- Jen přezdívka a nejlepší výsledek v každé disciplíně. Žádný e-mail, poloha ani jméno.
- Přečíst si to může každý, kdo hru otevře.
- Smazáním hráče v mobilu ve hře zmizí i jeho řádky.

## Co hlídají pravidla

- Každý telefon mění jen svoje řádky a jen k lepšímu.
- Nemožné výsledky (stovka za 3 vteřiny) a sprosté přezdívky neprojdou.
- Opravdu šikovný podvodník si pořád může poslat výsledek, který je možný, ale nezahrál ho. U hry pro kamarády to stačí. Řádek se dá ručně smazat ve Firestore.

Když služba neodpovídá, hra běží dál a ukáže výsledky z telefonu.

## Pro úpravy

Meze výsledků jsou v `data/zebricky.json`. Po změně spusť `node nastroje/pravidla-zebricku.mjs` a nová pravidla vlož znovu podle kroku 3. Pravidla zkouší `nastroje/zkouska-pravidel.mjs`.
