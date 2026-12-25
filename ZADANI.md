# Zadání: 3D hra z města Kaplice

## 1. Tvoje role a jak se mnou pracovat

Jsi zkušený herní vývojář a můj učitel. Já jsem úplný začátečník v programování. Hru tvořím pro kamarády z Kaplice, pro zábavu, kvůli wow efektu a abych se u toho něco naučil.

Pravidla spolupráce:

- Mluv na mě česky a bez žargonu. Nový pojem vysvětli jednou větou.
- Pracuj po etapách z kapitoly 12. Na konci každé etapy se zastav, ukaž mi výsledek a počkej na můj souhlas.
- Na konci etapy napiš: co přibylo, jak si to vyzkouším na mobilu, co mám zkontrolovat a jednu věc, kterou jsem se mohl naučit.
- Technická rozhodnutí dělej sám a zdůvodni je jednou větou. Ptej se jen na věci, které mění vzhled, příběh nebo obsah hry.
- Kód piš přehledně, v malých souborech, s českými komentáři u důležitých míst. Obsah (postavy, dialogy, úkoly, předměty) drž v samostatných JSON souborech, abych ho mohl upravovat sám.
- Po každé funkční změně udělej commit v Gitu se srozumitelným českým popisem, abychom se mohli vrátit.
- Než řekneš, že je něco hotové, spusť to a ověř. Když něco ověřit nemůžeš, řekni to.
- Když o skutečné Kaplici něco nevíš, nevymýšlej si to. Zeptej se mě nebo to označ `[OVĚŘIT]`.

**První krok:** nic zatím neprogramuj. Přečti celé zadání, založ soubor `CLAUDE.md` se shrnutím pravidel, soubor `PLAN.md` s etapami a napiš mi nejvýš 5 otázek, které opravdu potřebuješ zodpovědět před etapou 1. Potom počkej.

## 2. Hra v kostce

Webová 3D hra v low-poly stylu, která se hraje hlavně na mobilu a otevře se obyčejným odkazem. Hráč s volitelným panáčkem volně chodí, jezdí na kole a autem a později létá vrtulníkem po zmenšené, ale poznatelné Kaplici. Řeší záhadu, potkává místní postavičky, závodí a sbírá.

Pocit ze hry: svoboda jako v GTA, ale přátelská a vtipná. Žádné zbraně, krev ani zabíjení. Místní má během první minuty říct: „Ty jo, vždyť tohle je naše náměstí!“

Pracovní název: `KAPLICE: Město v pohybu` (navrhni 5 dalších).

## 3. Technologie

- TypeScript, Vite, Three.js a fyzika Rapier. Před instalací ověř aktuální stabilní verze a dokumentaci.
- Čistě statický web bez vlastního serveru. Žebříček řeš až v etapě 7.
- Postup hráče ukládej do `localStorage`.
- Hra má jít přidat na plochu telefonu (PWA).
- Od etapy 1 ji nasazuj na bezplatný statický hosting, abych ji mohl zkoušet na svém telefonu. Založením účtu mě proveď krok za krokem.

Výkonové cíle:

- aspoň 30 snímků za sekundu na běžném telefonu starém 3 až 4 roky, 60 na novém
- první načtení do 15 MB
- orientačně do 150 vykreslovacích volání a 300 000 trojúhelníků v záběru
- město rozděl na čtvercové dlaždice, vzdálené zjednodušuj, opakované objekty (stromy, lampy, lavičky) kresli hromadně přes instancing
- nastavení kvality Nízká / Střední / Vysoká s automatickou volbou
- skryté ladicí okno s FPS, počtem volání a souřadnicemi

## 4. Město a mapová data

Už první verze má obsahovat **hrubé celé město**. Detaily se doplňují postupně.

Rozsah: souvislá zástavba Kaplice, náměstí, obě základní školy, městský park, Šumavská a Horská ulice, řeka Malše s okolím a Suchý vrch („Blančák“). Pokud leží Suchý vrch dál od zástavby, připoj ho jako samostatnou oblast s cestou, po které se dá dojet. Kaplice-nádraží zatím vynech, ale nech možnost ji přidat. Hranice světa řeš přirozeně (les, pole, vtipná cedule), ne neviditelnou zdí.

Zdroje:

- **OpenStreetMap** (přes Overpass API): ulice, půdorysy budov, chodníky, voda, zeleň, hřiště. Licence ODbL.
- **ČÚZK, otevřená data CC BY 4.0**: výškopis DMR 5G pro kopcovitý terén, DMP 1G pro odhad výšky budov, ZABAGED a ortofoto jako kontrola. U každé sady ověř licenci na jejím detailu.
- **Moje vlastní fotky** ve složce `podklady/fotky/`.

Postup:

1. Napiš skript, který data jednou stáhne, převede do metrické soustavy s počátkem ve středu náměstí a uloží jako optimalizované soubory. Hra za běhu mapové servery nevolá.
2. Výšku domu urči v pořadí: údaj z OSM, výpočet z výškových modelů, odhad podle typu budovy.
3. Domy vytvoř z půdorysů, se sedlovou nebo valbovou střechou podle tvaru, s okny, dveřmi, soklem a paletou omítek typickou pro jihočeské město. Paneláky, řadovky, rodinné domy a haly mají vypadat odlišně.
4. Silnice, chodníky a budovy usaď na terén, aby nic neviselo ve vzduchu.
5. Měřítko 1:1. Pokud bude chůze zdlouhavá, uprav rychlost postavy, ne mapu.
6. V menu bude obrazovka „O hře“ s uvedením zdrojů (© přispěvatelé OpenStreetMap, ČÚZK a autoři ostatních podkladů).

**Zakázané podklady:** nepoužívej Google Maps, Google Earth ani Street View k obkreslování, měření, texturám nebo tvorbě modelů. Fotky z internetu použij jen tehdy, když mají licenci, která to dovoluje (například Wikimedia Commons), a zapiš je do `LICENCE.md` s autorem a odkazem.

## 5. Důležitá místa

Tato místa modeluj ručně, s vyšším detailem. U každého si nejdřív vyžádej moje fotky (zepředu, z obou stran, detail).

**Priorita 1, náměstí:**

- Kamenná kašna z roku 1646, v jejím středu sloup považovaný za pranýř. Stojí uprostřed náměstí.
- Radnice, původně renesanční, s hranolovou věží z roku 1555, přestavěná v roce 1839. Západním průčelím hledí do náměstí.
- Měšťanský dům se sgrafity na západní straně náměstí, č. p. 215.
- Celý obvod náměstí a přilehlé ulice.

**Priorita 2:**

- Kulturní dům.
- Dvojice kostelů vedle sebe: sv. Petra a Pavla a menší sv. Floriána, u nich socha sv. Jana Nepomuckého.
- ZŠ Fantova („Fantovka“) a ZŠ Školní, jejich běžecký ovál a hřiště.
- Obchody u školy.
- Městský park.
- Florbal na Šumavské: hraje se venku, na kruhovém objezdu mezi bytovkami. Přesné místo najdi v mapových datech a nech si ho ode mě potvrdit na snímku mapy `[OVĚŘIT]`.
- „Blančák“: místní přezdívka pro Suchý vrch, kde se konají akce. Polohu najdi v mapových datech a potvrď si ji se mnou `[OVĚŘIT]`. Ve hře je to vyhlídka na celé město, večer s ohněm, světýlky a hudbou, a později přistávací místo vrtulníku.
- Řeka Malše s místy k rybaření a kamenný mostek.

Skutečné obchody a podniky nahraď parodickými názvy a vlastními logy (například „Pení Market“ a „Lýdl“). Loga a přesný vzhled značek nekopíruj.

## 6. Ovládání a kamera

Mobil, na šířku i na výšku:

- levá polovina displeje: joystick, který se objeví pod palcem; malé vychýlení je chůze, velké běh
- pravá polovina: tažením otáčení kamery, dvěma prsty přiblížení
- vpravo dole: skok a jedno kontextové tlačítko, které samo mění význam (Mluvit, Sebrat, Nasednout, Rybařit)
- vpravo nahoře: mapa, deník, přepnutí kamery, pauza
- tlačítka aspoň 48 px, respektuj výřezy displeje, zabraň posouvání a zoomování stránky

Počítač: WASD nebo šipky, myš, Shift běh, mezerník skok, E akce, C kamera, M mapa. Podpoř i gamepad.

Kamera má tři režimy s plynulým přechodem: zezadu, šikmo shora, přímo shora. Nesmí procházet domy. Když je v cestě dům, přiblíží se nebo ho zprůhlední.

Nastavení: citlivost, prohození stran pro leváky, vibrace, hlasitost hudby a zvuků zvlášť, větší písmo.

## 7. Postava a pohyb

- Editor postavy: tělo, pleť, účes, vousy, oblečení, barvy, čepice, brýle, batoh. Tlačítko „Náhodně“.
- Animace: stání, chůze, běh, skok, dopad, šlapání na kole, řízení, rybaření, mávání.
- Pohyb má být svižný a poslušný: krátký rozjezd, tolerantní skok, automatické vykročení na obrubník a schod.
- **Kolo:** rychlé, naklání se v zatáčkách, zvládne park i zkratky.
- **Auto:** zábavná arkáda se smyky a skoky. Chodci vždy komicky uskočí, nikdy se nezraní. Lavičky a popelnice odlétají a za chvíli se vrátí na místo.
- **Vrtulník:** velká odměna pozdější části hry. Jednoduché ovládání (joystick a dvě tlačítka výšky), přistání na označených místech.
- Tlačítko „Zasekl jsem se“ vrátí hráče na nejbližší ulici.

**Průšvihoměr:** namísto hvězd z GTA se při divoké jízdě plní ukazatel průšvihu. Honí tě vymyšlený přehnaně svědomitý strážník na kole. Když tě chytí, dostaneš vtipné kázání a pokutu v herních mincích.

## 8. Obyvatelé (NPC)

Postavy jsou pro mě jedna z nejdůležitějších částí. Město musí působit živě.

- **Obyčejní chodci:** 15 až 30 kolem hráče podle výkonu telefonu, s různým vzhledem. Chodí po chodnících, sedí na lavičkách, venčí psy, večer jich ubývá.
- **Hlavní postavy:** 10 až 15 s jménem, osobností, denním režimem, vlastními hláškami a úkoly. Pamatují si, co hráč udělal.
- **Moji kamarádi:** skuteční lidé z Kaplice, ale jen ti, kteří mi dali souhlas. Mají přezdívku, stylizovaný vzhled a hlášky, které mi sami schválí. Načítej je z `data/kamaradi.json` a přidej položku `souhlas: true`. Bez ní se postava ve hře nezobrazí. Každého musí jít snadno odebrat.
- Ostatní postavy jsou **vymyšlené typy**, ne konkrétní občané, učitelé nebo úředníci: paní, která ví všechno první; věčný opravář kola; trenér florbalu; rybář s neuvěřitelnými historkami; běžec, který pořád trénuje na večerní běh; školník s obřím svazkem klíčů.

Dialogy: bublina s českým textem, možnost výběru z odpovědí, místo dabingu legrační žvatlání s jinou výškou hlasu pro každou postavu. Texty krátké, vtipné, hovorová čeština. Humor laskavý, nikoho neponižuje.

## 9. Příběh: záhada ve městě

Před etapou 5 mi podrobně rozepiš tyto varianty a nech mě vybrat. Každou rozděl na 3 dějství a zhruba 10 úkolů, které přirozeně provedou hráče celým městem.

- **A. Kašna šla na procházku (doporučená).** Ráno je uprostřed náměstí jen díra a mokré stopy. Každý den kašnu někdo zahlédne jinde: na oválu, v parku, u Malše. Vychází ze skutečnosti: na začátku druhé světové války byla kašna přesunuta na severní okraj náměstí a na své místo se vrátila až v roce 2013. Pointa: kašna se chce sama podívat na město, které od roku 1646 zná jen z jednoho místa.
- **B. Den, který neskončil.** Čas ve městě se zasekl a všichni opakují totéž. Jen hráč si pamatuje předchozí den.
- **C. Ztracený pohár.** Před velkým turnajem zmizela florbalová trofej. Stopy vedou přes obě školy, park a akci na Blančáku. Každý má alibi a každý trochu lže.
- **D. Popletené město.** Někdo přes noc prohodil cedule, sochy i lavičky. Hráč skládá město zpět a odhaluje, kdo a proč.

Úkoly nesmí být jen „dojdi a přines“. Střídej stopování, honičku, fotografování, přesvědčování, hádanky z místní historie, rozvoz a průzkum. Hráč může příběh kdykoliv ignorovat a jen se toulat.

Další skutečnosti pro hádanky: první písemná zmínka o městě je z roku 1257, na město byla Kaplice povýšena v roce 1358 a ležela na obchodní stezce mezi Horním Rakouskem a jižními Čechami.

## 10. Minihry, sbírání a odměny

- **Večerní běh Kaplicí:** večerní trať městem, kontrolní body, svítící čelovky, soupeři a duch mého nejlepšího času. Trasa vede kolem náměstí a Horskou ulicí. Delší varianta pokračuje do městského parku. Přesný průběh mi před stavbou ukaž na mapě ke schválení.
- **Ovál:** krátký závod na čas u školy.
- **Kolo na čas:** trať se zkratkami.
- **Honička a schovávaná:** v areálu škol a na náměstí.
- **Rybaření na Malši:** nahození, záběr, zdolávání. Různé ryby podle počasí a denní doby, plus nesmysly typu stará bota.
- **Florbalové nájezdy:** krátká bonusová hra na kruhovém objezdu mezi bytovkami na Šumavské. Občas projede auto a všichni musí uhnout.

Sbírání:

- **Mince** na oblečení, kola, laky na auto a drobnosti
- **Skryté předměty:** 30 kusů na chytře schovaných místech
- **Razítka:** 20 míst, turistický deník s krátkou ověřenou zajímavostí a procentem objeveného města

Hra nemá skutečné platby ani reklamy.

## 11. Atmosféra, vzhled a zvuk

**Vzhled:** čistý low-poly, teplé barvy, měkké stíny, lehká mlha v dálce, sjednocená paleta. Vyhni se směsi nesourodých modelů z internetu. Rozhraní má vlastní charakter inspirovaný turistickými razítky a starými cedulemi, písmo s českou diakritikou.

**Úvodní prolet (hlavní wow moment):** kamera začne vysoko nad mraky, prolétne podél Malše, přeletí kostely a věž radnice, sklouzne nad střechami na náměstí a plynule skončí za zády postavy, kterou hráč hned ovládá. Bez střihu a načítání, 12 až 15 sekund, jde přeskočit.

**Den a noc:** jeden den trvá asi 20 minut. V noci svítí lampy a některá okna.

**Počasí:** jasno, oblačno, déšť s kalužemi, mlha, bouřka, sníh. Přechody jsou plynulé.

**Roční období:** jaro, léto, podzim, zima. Mění stromy, barvy, oblečení lidí a výzdobu. V prosinci vánoční náměstí. Výchozí období odpovídá skutečnému datu, v nastavení jde změnit.

**Zvuk:** klidná lo-fi hudba, která se mění podle denní doby. Zvony, ptáci, kašna, řeka, vítr, kroky podle povrchu, řetěz kola, motor. Používej jen vlastní, generované nebo volně licencované zvuky a zapisuj je do `LICENCE.md`. Zvuk spusť až po prvním dotyku.

**Místní vtípky:** aspoň 15 skrytých drobností. Navrhni jich 30 a já vyberu.

## 12. Etapy

Každá etapa končí hratelnou verzí na mém telefonu.

1. **Procházka hrubým městem:** data, terén, domy, ulice, Malše, postava, joystick, kamera zezadu, kolize. Zatím bez ozdob.
2. **První wow:** vzhled, světlo, úvodní prolet, tři kamery, den a noc.
3. **Náměstí:** ručně modelovaná místa první priority podle mých fotek.
4. **Kolo a auto:** včetně průšvihoměru.
5. **Živé město:** chodci, hlavní postavy, dialogy, deník, první dějství příběhu.
6. **Zábava:** závody, honička, rybaření, sbírání, obchod, editor postavy, uložení hry.
7. **Atmosféra a kamarádi:** počasí, roční období, zvuk, sdílený žebříček časů.
8. **Velké finále:** zbytek příběhu, vrtulník, místa druhé priority, vyladění.

Žebříček v etapě 7: jen přezdívka a čas, bez registrace a osobních údajů. Použij bezplatnou službu s bezpečně nastavenými pravidly přístupu, žádný tajný klíč nesmí být v kódu stránky. Odfiltruj nemožné časy a sprosté přezdívky. Když služba nefunguje, hra běží dál.

## 13. Kdy je etapa hotová

- Hra se spustí bez chyb v konzoli a sestavení projde.
- Vyzkoušel jsi ji v rozlišení mobilu na výšku i na šířku a pořídil snímek obrazovky, který sis sám kriticky prohlédl.
- Drží výkonové cíle z kapitoly 3. Skutečný telefon ověřím já, řekni mi přesně, co mám změřit.
- Postava nepropadá zemí, neprochází domy a nikde se natrvalo nezasekne.
- Předchozí funkce stále fungují.
- `PLAN.md` a `LICENCE.md` jsou aktuální.

Kdyby bylo potřeba něco obětovat, platí pořadí: plynulost na mobilu, dobrý pocit z ovládání, poznatelnost Kaplice, vtip, množství obsahu.
