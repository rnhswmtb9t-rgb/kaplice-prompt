# KAPLICE: můj hood – pravidla projektu

Webová low-poly 3D hra z města Kaplice, hlavně pro mobil, otevře se odkazem.
Úplné zadání je v `ZADANI.md`, stav prací v `PLAN.md`. Když se shrnutí a zadání liší, platí zadání, kromě pozdějších rozhodnutí autora v `PLAN.md`.

## Spolupráce
- Česky, bez žargonu; nový pojem vysvětlit jednou větou. Autor je úplný začátečník.
- Pracovat po etapách z `PLAN.md`. Po každé se zastavit, ukázat výsledek a počkat na souhlas.
- Na konci etapy napsat: co přibylo, jak to vyzkoušet na mobilu, co zkontrolovat, jedna věc k naučení.
- Technická rozhodnutí dělat samostatně a zdůvodnit jednou větou. Ptát se jen na vzhled, příběh a obsah.
- Neříkat „hotovo“ bez spuštění a ověření. Co ověřit nejde, přiznat.
- O skutečné Kaplici si nic nevymýšlet: zeptat se, nebo označit `[OVĚŘIT]`.
- Po každé funkční změně commit se srozumitelným českým popisem.

## Kód
- TypeScript, Vite, Three.js, fyzika Rapier. Statický web bez vlastního serveru, postup hráče v `localStorage`.
- Ukládá se vždy přes `sklad` (`src/sklad.ts`), nikdy přímo do `localStorage`: každý hráč na telefonu má svoje uložení. Výjimka je společné Nastavení.
- Malé soubory, české komentáře u důležitých míst.
- Obsah (postavy, dialogy, úkoly, předměty) patří do JSON souborů, ne do kódu.
- Hra za běhu nevolá mapové servery; data se stáhnou jednou skriptem.
- Mapa 1:1, metry, počátek souřadnic ve středu náměstí.

- Modely a obrázky v `data/vzhled/` vyrábí Blender, postup je v `nastroje/blender/README.md`. Ručně se neupravují.

## Výkon
- Aspoň 30 FPS na 3–4 roky starém telefonu, 60 na novém; první načtení do 15 MB.
- Orientačně do 150 vykreslovacích volání a 300 000 trojúhelníků v záběru.
- Přednost při škrtání: plynulost > ovládání > poznatelnost Kaplice > vtip > množství obsahu.

## Zákazy
- Google Maps, Google Earth ani Street View nepoužívat k ničemu.
- Žádná skutečná loga a názvy podniků, jen parodie.
- Žádné zbraně, krev, zranění, platby ani reklamy.
- Cizí podklady jen s vyhovující licencí a vždy zapsat do `LICENCE.md` (autor, odkaz).
- Skutečný člověk ve hře jen se souhlasem: bez `souhlas: true` v `data/kamaradi.json` se nezobrazí.
- Žádné tajné klíče v kódu ani v Gitu.
- Autorovy fotky z `podklady/fotky/` nezveřejňovat bez jeho svolení.

## Etapa je hotová, když
- hra běží bez chyb v konzoli a sestavení projde,
- je vyzkoušená v rozlišení mobilu na výšku i na šířku, se snímkem a kritickým pohledem na něj,
- drží výkonové cíle a autor ví, co změřit na skutečném telefonu,
- postava nepropadá, neprochází domy a nikde nezůstane trvale zaseknutá,
- předchozí funkce fungují a `PLAN.md` i `LICENCE.md` jsou aktuální.
