# Plán

**Stav:** etapy 1 až 4 jsou schválené autorem. Etapa 5 běží. Autor chce před dalšími misemi nejdřív funkce hráče (26. 12. 2026), viz níže.

Značky: `[ ]` čeká, `[x]` hotovo a ověřeno, 🛑 potřebuje odpověď nebo schválení autora.

## Rozhodnutí autora
- Název hry: **KAPLICE: můj hood**
- Blančák = Suchý vrch, 591 m (48.74166, 14.50227), asi 710 m od kašny, součást hlavní mapy
- Florbal: silniční smyčka mezi bytovkami u Šumavské (přibližně 48.73433, 14.49533), „A?“ v `podklady/mapy/sumavska.png`
- Kód veřejně na GitHubu, hra zveřejněná přes GitHub Pages; fotky se nenahrávají
- Místo jednoho dlouhého příběhu budou **samostatné mise** (nahrazuje kapitolu 9 zadání): hráč narazí na postavu nebo místo, zapne misi a za splnění něco dostane. Vybrané mise jsou níže.
- Strážník se jmenuje **Klimeš**
- V „O hře“ je věta, že postavy i jména jsou vymyšlené a shoda je náhodná. Až přibudou kamarádi se souhlasem (etapa 7), doplnit o ně výjimku.
- Nejslabší cílový telefon: běžný, 3–4 roky starý

## Etapa 1: Procházka hrubým městem
- [x] Odpovědi na úvodní otázky
- [x] Účet na GitHubu a veřejný repozitář
- [x] Ověřit verze knihoven a licence datových sad, založit `LICENCE.md`
- [x] Skript na stažení dat (`nastroje/stahni-data.mjs`)
- [x] Převod dat na malé soubory pro hru
- [x] Potvrdit hranice světa podle `podklady/mapy/hranice-sveta.jpg` (Blančák a florbal už potvrzené)
- [x] Kostra projektu, ladicí okno (FPS, volání, souřadnice)
- [x] Terén, ulice, chodníky, Malše
- [x] Domy z půdorysů s hrubými střechami, rozdělení na dlaždice
- [x] Postava, joystick, klávesnice, kamera zezadu, kolize, tlačítko „Zasekl jsem se“
- [x] Obrazovka „O hře“ se zdroji (licence ji vyžaduje už při prvním zveřejnění)
- [x] Nasazení na web a zkouška na telefonu autora

## Etapa 2: První wow
- [x] Vzhled domů (okna, dveře, omítky, typy staveb), stromy, lampy, mlha, stíny
- [x] Úvodní prolet 12–15 s, přeskočitelný
- [x] Tři kamery s plynulým přechodem, neprocházejí domy
- [x] Den a noc (20 minut)
- [x] Kvalita Nízká / Střední / Vysoká s automatickou volbou
- [x] Nastavení ovládání, gamepad, přidání na plochu telefonu (PWA)
- [ ] Změřit FPS na telefonu autora (náměstí, Blančák, běh) a podle toho doladit kvalitu

## Etapa 3: Náměstí
- [x] Fotky: použity volně dostupné z Wikimedia Commons (seznam v `LICENCE.md`)
- [x] Radnice s věží, kašna, dům č. p. 215 a dalších 18 domů po obvodu podle fotek (`data/namesti-domy.json`)
- [x] Hodiny na věži ukazují herní čas, do kašny se dá skočit
- [x] Mladé stromy, záhony, sloupky, knihobudka, stojany a zaparkovaná auta (`data/namesti-veci.json`)
- [x] Opravit výšky domů: kde měření ukázalo aspoň o 1,5 m vyšší dům než mapa, platí měření (315 domů)
- [ ] Přilehlé ulice podle fotek: na Wikimedii k nim fotky nejsou, čeká na fotky od autora
- [ ] `[OVĚŘIT]` u autora: barvy domů (fotky jsou z let 2011 až 2025), zadní strany domů, druhy obchodů (štíty jsou vymyšlené)
- [x] Schválení autora

## Etapa 4: Kolo a auto
- [x] Kolo a auto: smyk, skoky, nasedání, přivolání z menu, světlomety, kamera za vozidlem
- [x] Uskakující chodci (jednoduchá verze), odlétající lavičky a popelnice
- [x] Průšvihoměr a strážník na kole, kázání a pokuta v mincích
- [x] Dřevěné skokánky (9 ks, místa v `data/skokanky.json`)
- [x] Schválení autora (jízda autem i na kole vyhovuje)

## Etapa 5: Živé město a mise
- [ ] 15–30 chodců podle výkonu, 10–15 hlavních postav s režimem dne a pamětí
- [x] Dialogy s volbou a žvatláním, deník misí v menu
- [x] Systém misí: vykřičník nad postavou nebo místem, přijmout nebo odmítnout, 2–5 minut, při nezdaru hned znovu, odměna
- [x] Ukládání postupu: nejlepší hvězdy, čas, mince a čepice (rozehraná mise se po zavření hry neuloží)
- [x] Navigace: žluté šipky po ulicích, vyhnou se plotům a domům (`nastroje/pruchodnost.mjs`, po změně mapy spustit znovu)
- [x] Mise 1: Teplá pizza (`data/mise.json`, `src/mise-rozvoz.ts`)
- [ ] 🛑 Teplá pizza: schválení autora a výběr další mise
- [ ] Autor vymyslí i vlastní mise

### Funkce hráče (pořadí a obsah vybral autor 26. 12. 2026)
- [x] 1. Menu jako mobil v ruce: Mapa, Mise, Batoh, Odvoz, Nastavení, O hře (`src/telefon.ts`, texty a místa v `data/telefon.json`)
- [x] Mapa celé Kaplice: posun a přiblížení prsty, 30 míst, kolo, auto a mise, klepnutí na místo a navedení žlutými šipkami (`src/mapka.ts`, obrysy vyrábí `nastroje/mapka.mjs`)
- [x] Síť cest pro šipky je propojená: přibyly polní cesty a konce ulic, takže se dá navést i na Blančák a na motokros
- [x] 🛑 Mobil s mapou: schválení autora
- [x] 2. Postavy: 12 hlavních postaviček s pamětí a drobnou prosbou (`src/lide.ts`, `src/prosba.ts`, texty v `data/postavy.json`)
  - Od autora: pan učitel Hajný (u branky na ovál), fotbalista Zdeněk Hruška (hřiště), pan Baron (u KANCLu, místní šéf, kterému každý dluží laskavost), hasič (jméno Vendelín vymyšlené), Matěj a Michal (majitelé bistra U DVOU M v kině, pořád se o něco hádají), myslivec na Blančáku (jen s dalekohledem). Všichni jsou vymyšlení.
  - Doplněno: paní Zvěstová (přes den náměstí, večer u kavárny), děda Kapřík u Malše, školník Klíčník, opravář Řetízek, trenérka Blažena
- [x] Pokec s kýmkoli na ulici: podle denní doby, místa, kola a čepice; umí vtip a poradí cestu (`data/kolemjdouci.json`)
- [x] Gesta: zamávat, placák, tanec; lidé kolem reagují, na hřbitově se netancuje (`src/gesta.ts`)
- [x] Aplikace Lidi v mobilu: koho hráč zná, kde stojí, cesta k němu, stav prosby
- [x] Bistro U DVOU M před kinem místo kavárny (`src/bistro.ts`)
- [x] 🛑 Postavy: schválení autora
- [x] 3. Nástroje do ruky: nabídka pod tlačítkem s rukou i v Batohu, tlačítko akce vedle skoku (`src/nastroje.ts`, texty a místa v `data/nastroje.json`)
  - Foťák: pohled očima postavy, selfie, přiblížení, 12 foto úkolů za mince (`src/fotak.ts`). Fotky zůstávají jen v telefonu hráče, nejvýš 60 (`src/album.ts`).
  - Florbalka: míček se odráží od zdí, gól platí do každé branky ve městě, trefený člověk ho vrátí (`src/micek.ts`)
  - Baterka: svítí v noci, najde se s ní 8 koček (`src/baterka.ts`)
  - Megafon: čtyři hesla, lidé reagují, strážník taky (`src/megafon.ts`)
- [x] Postavy a chodci mají oči a pusu, aby byly na fotkách vidět výrazy
- [ ] 🛑 Nástroje: schválení autora

### Noční várka (zadal autor 26. 12. 2026, vzhled a vtipy nechal na nás)
- [x] Plynulejší náměstí: dlaždice kolem hráče se kreslí po čtvrtkách (na střední kvalitu 287 místo 326 tisíc trojúhelníků)
- [x] Lidé chodí po chodnících a silnici jen přejdou (`src/chodniky.ts`, mapu vyrábí `npm run chodniky`, po změně mapy spustit znovu)
- [x] Vnitřek supermarketu ALFRÉD a potravin na náměstí, nakupování s košíkem a pokladnou (`src/obchod.ts`, zboží v `data/obchody.json`)
- [x] Vnitřek kavárny KAPUČÍNO: posadit se a dát si kávu (`src/kavarna.ts`, texty v `data/kavarna.json`)
- [x] Úprava postavičky jako v simulátoru života (`src/satnik.ts`, možnosti v `data/postavicka.json`, oblečení z ALFRÉDA se odemkne koupí)
- [x] Mise Koza na náměstí: zadá ji hospodský Pípa, Amálka se objeví až potom a odvede se do hospody U ŽÍZNIVÉ KOZY na Šumavské, kde má zahrádku plnou zelí (`src/mise-koza.ts`, `src/koza.ts`, `src/zahradka.ts`)
- [x] Mise Šumavská liga: zadá ji trenérka Blažena, devět nájezdů na tři brankáře, občas projede auto (`src/mise-liga.ts`)
- [x] Mise Co svítí na Blančáku? Zadá ji paní Zvěstová, v noci s baterkou (`src/mise-svetlo.ts`, `src/talir.ts`)
- [x] 🛑 Noční várka: autor schválil (26. 12. 2026)

### Velká várka (zadal autor 26. 12. 2026)
- [x] 1. KOTLINA: motokrosová dráha podle mapy a leteckého snímku, skoky, tribuna u rovinky (domek pod startem), jezdci, volná motorka a ježdění s nimi; do budoucna závody
- [x] 2. Vnitřek hotelu KORUNA s lobby
- [x] 3. Vnitřek čerpací stanice KAPKA
- [x] 4. Tělocvična, vchod z oválu: po celé delší straně u oválu tribuna se třemi řadami, basketbalové koše a hřiště, háže se míčem
- [x] 5. Bar DŽUNGLE v podzemí (jméno vybral autor), vchod v průjezdu na náměstí vedle nápisu BAR: tmavý moderní noční bar, DJ, stěna z rostlin
- [x] 6. Požár: vznikne, vyjedou hasiči (auto a pět hasičů), hadice, voda, uhašení. Kdy a kde má hořet, se s autorem ještě doladí
- [x] 7. Závod na 100 metrů na oválu: běh podle rychlosti klepání, náhodný start, předčasný start je neplatný pokus
- [x] 8. Minigolf na koupališti: pět jamek na odrazy, pohled shora
- [x] 9. Bistro U DVOU M uvnitř budovy kina (pivo, drinky, káva, polévka, tortilla), z něj vchod do kina, sezení a film o vzniku hry (autor je ve filmu jen „autor“)
- [ ] 🛑 Velká várka: schválení autora

### Cesta kolem řeky a sídliště (fotky z 27. 12. 2026)
- [x] Českobudějovická od růžového domu a Malšské údolí podle fotek 9488–9499
- [x] Cesta podél řeky lesem a řada garáží (9500–9504)
- [x] Nové šedé domky s garážemi a stoupání na sídliště (9505, 9506)
- [x] Sídliště: ulice Míru a 1. máje, paneláky podle čísel (9507–9519)
- [x] Konec ulice Míru: šedozelený a cihlový panelák, č. 366 (9520–9523)
- [x] Českobudějovická od severu: potrubí přes silnici, sběrný dvůr s vraky, pivovar, komíny, vila u mostu (9524–9529)
- [x] Vymyšlená jména schválil autor (27. 12. 2026): pivovar HABADĚJ, supermarkety LEVÍK a HALÍŘ, řeznictví U KRKOVIČKY, HAFANDA
- [x] Stará Vyhlídka: supermarket č. 924, paneláky 496 až 499, potraviny s restaurací, garáže (9530–9535)
- [x] Stará Vyhlídka: paneláky č. 500 až 529 a 541 až 543 ve správných barvách a s čísly, řeznictví, trafostanice (9536–9545)
- [x] Druhý supermarket č. 734 s parkovištěm a zastávkou, výdejna plynu, věžička (9546–9551)
- [x] Hlavní silnice kolem č. 734 k rybníku: svodidla, šrafy, značky, stromy a vymyšlené billboardy (9552, 9553)
- [ ] 🛑 Cesta kolem řeky a sídliště: schválení autora
- [x] Lázně v neobydleném sídle pod Blančákem (č. 102), rovnou celé a bez předběžné tabule (rozhodl autor): venku teplý bazén, sudové sauny a lehátka, uvnitř bazén, vířivka, sauna, ledová káď, masáž, pramen a lázeňská karta na šest razítek
- [x] Jméno LÁZNĚ POD BLANČÁKEM schválil autor (27. 12. 2026)
- [x] E55 na jih od Omlenické: plné krajní čáry, šrafy, směrové sloupky, betonárna, dlouhá hala, dílny u bříz, žlutá hala, čerpací stanice a borovice (9555 až 9559)
- [x] Velký kruhový objezd s kopcem, šipkami, svodidly a lampami, obchvat na východ se zeleným mostem a značkami (9560 až 9563)
- [x] Druhý kruhový objezd, rozvodna, domy kolem a hala s červenými střechami (9564 až 9567), vedení vysokého napětí podle otevřené mapy
- [x] Pohorská od druhého kruhového objezdu k Arše: cestáři, billboard, bytový dům se žlutými pruhy, vila s balkonem, řada domů a zahrad, garáže pod lipami, trafověž, střední škola, továrna a zářez s kaštany (9571 až 9583)
- [x] Vymyšlená jména TERMOSKA, KREDENC, KANYSTR, DÍLNY U BŘÍZ, GREJP, CESTÁŘI, PLECHÁRNA a POVIDLÁRNA schválil autor (27. 12. 2026)

### Hospoda HAFANDA a šipky (zadal autor 27. 12. 2026)
- [x] Vnitřek HAFANDY: stará česká hospoda, skoro pajzl. Výčep s pivem a jídlem, dlouhé stoly, štamgasti, pes Škvarek u kamen (`src/hospoda.ts`, `data/hospoda.json`)
- [x] Šipky 501: nejdřív se zamíří nahoru, dolů i do stran, pak se klepnutím zastaví síla. Slabý hod spadne, silný přeletí. Zavírá se dvojkou, dá se zapnout i lehčí konec (`src/sipky.ts`, `src/sipky-pravidla.ts`, `src/sipky-obraz.ts`, `data/sipky.json`)
- [x] Soupeři Lojza, Tonda Futro a Paní Zdena, hra dvou lidí na jednom mobilu a trénink; rozehraná hra se pamatuje
- [ ] 🛑 Hospoda a šipky: schválení autora (hlavně jestli se dobře hází a jak silní mají být soupeři)

### Velký úklid města (zadal autor 26. 12. 2026 večer, má přednost před zbytkem várky)
- [x] Zkouška, která sama projde celé město: díry a schody v silnicích, nenavazující silnice, překážky ve vozovce, věci trčící do silnice nebo z domů
- [x] Opravit nalezené chyby na silnicích a chodnících
- [x] Opravit věci, které visí ve vzduchu, jsou v zemi nebo v domech
- [x] Projít město pohledem shora i z ulice a zkontrolovat obrázky
- [ ] 🛑 Úklid města: schválení autora

### Mise Svatba nestíhá
- [x] Zadá ji svědkyně Božka na sídlišti: vzbudit ženicha voláním nebo klaksonem, naložit ho do auta, v HAFANDĚ vzít prstýnky, v květinářství kytku a dojet ke kostelu (`src/mise-svatba.ts`, `src/svatba-veci.ts`, texty a místa v `data/mise.json`)
- [x] Oblek mačkají nárazy, skoky, voda a ostré zatáčky; čas 4 a půl minuty (robot jedoucí 43 km/h potřebuje necelé 3 minuty)
- [x] Obřad s květinovou bránou, hosty a zvony, za tři hvězdy Cylindr do Postavičky
- [ ] 🛑 Svatba nestíhá: schválení autora

### Matcha bar a holičství ZELENÝ STŘIH (zadal autor 27. 12. 2026)

- [x] Rohový dům Horská × Českobudějovická za třemi květináči: ve skutečnosti obyčejný okrový dům, ve hře světlý dům s prosklenou matcha kavárnou a holičstvím v přízemí a byty nahoře (`data/ceskobudejovicka-domy.json`, dům 116172683). Název, lidé i podnik jsou vymyšlené
- [x] Posezení venku: tři stolky, slunečníky, truhlíky, tabule, holičská tyč a večer svítící žárovky (`src/strih-veci.ts`)
- [x] Vnitřek: matcha bar, stolky, pohovka, dvě holičská křesla, Majda, Fáďa, tři hosté a robotický vysavač Fousek (`data/strih.json`, `src/strih.ts`)
- [x] Stříhání: výběr účesu, barvy a vousů v křesle, první střih zdarma, další za 12 mincí. Osm nových účesů a dvoje vousy, které jinde nejsou. Co je jednou zaplacené, jde pak nasadit i v Postavičce
- [ ] 🛑 ZELENÝ STŘIH: schválení autora (název, vzhled domu, účesy)

### Vnitřky významných budov (autor 27. 12. 2026: „Udělej vše, velký projekt“)
Všechno uvnitř (lidé, nápisy, názvy, činnosti) je vymyšlené, není podle skutečných provozoven. Místnosti se píší do `data/mistnosti/*.json`, nábytek je v `src/nabytek.ts`, činnosti v `src/cinnosti/`, minihry v `src/hry/`. Zkouška každou místnost projde sama (`nastroje/zkouska-mistnosti.mjs`).

- [x] Společný základ: stavebnice místností, 60 kusů nábytku, 16 miniher, pochůzky po městě
- [x] 1. várka: pošta (třídírna, fronta, doručování, pohled), květinářství (zasadit a zalévat kytku, darovat ji někomu), hasiči (poplach na čas, skluz po tyči)
- [x] 2. várka: policie (ztráty a nálezy, pokuta předem, cela na pět minut), radnice (bludiště razítek, výhled z věže), KANCL (laskavosti pro pana Barona, trezor), pivovar HABADĚJ (vaření, ochutnávka), kulturní dům s knihovnou (klavír, příběhy)
- [x] 3. várka: ZŠ Fantova (kreslení na tabuli, písemka, zvonek), KŘÍŽEK (přelakovat kolo, blatníky, košík, zvonek, vlaječka), ÚSMĚV FOTO (šest pozadí, fotka do alba), SECOND HAND (deset kousků oblečení do Postavičky), POSILOVNA (činka do rytmu, pak rychlejší běh), umělecká škola (malování na zeď, klavír), hostinec U KOTLE (guláš, prší s dědou Esem), U ŽÍZNIVÉ KOZY (stolní fotbálek), pizzerie (pečení podle objednávek), řeznictví U KRKOVIČKY (krájení na deka)
- [x] 4. várka: poliklinika (oční tabule, drby z čekárny, váha) a lékárna (sto zásuvek, nákup), autobusové nádraží (linka 7½ na šest zastávek, vystoupit jde kdykoliv, `src/autobus.ts`, `data/autobus.json`), rybářské potřeby (prut a chytání osmi druhů na třech místech, úlovková kniha, `src/rybareni.ts`, `data/ryby.json`), pneuservis (přezouvání na čas), LEVÍK (zrcadlově otočený obchod, koutek pro leváky) a HALÍŘ (pokaždé jiná věc v akci), kostel sv. Petra a Pavla (svíčka, varhany, kniha návštěv, klid)
- [ ] [OVĚŘIT] Vnitřky jsou vymyšlené: skutečné uspořádání místností neznáme. Vchod do kostela jižní předsíní je odhad
- [ ] 🛑 Vnitřky: schválení autora (co přidat, co ubrat, která minihra je moc lehká nebo těžká)

### Nový vzhled „živý polorealismus“ (zadal autor 28. 12. 2026, na noc dal volnou ruku)
- [x] Povrchy, stromy, tráva, mraky, měkké světlo a odlesky z Blenderu v celém městě
- [x] Postavy s klouby, mrkáním a novou chůzí, 20 účesů a 5 druhů vousů z pramenů, chodci
- [x] Auta: pět typů, zaparkovaná stojí i ve svahu
- [x] Voda: vlnky, odraz oblohy, kruhy a cákání, plavání kraulem
- [x] Vchody: návod v mobilu a na úvodní obrazovce
- [x] Automatická kvalita má pět stupňů, poslední vypne nové povrchy
- [x] Jízda autem, na motorce a na kole: houpání na pérách, naklánění, prach, hezčí motorka a kolo (`nastroje/blender/kola.py`)
- [x] Vnitřky v novém vzhledu: lampy, stíny pod nábytkem, omítka a dlažba (`src/vnitrni.ts`)
- [x] Zvířata a drobný život (ptáci, motýli, psi), hezčí květiny a pouliční věci z Blenderu
- [x] Hezčí kašna na náměstí podle fotek (`nastroje/blender/kasna.py`), voda s kruhy a pěnou, kostky kolem
- [x] Vnitřky u míst s nápisem: 24 nových (banka, pojišťovna, hodinářství, elektro, počítače, sport, optika, vinotéka, bazar, sedací soupravy, dětské oblečení, opravna, čistírna peří, hospoda s kuželnou, pracovní potřeby, účetní, bistro, rehabilitace, domov pro seniory, školka, obchodní středisko a další)
- [x] Chybějící provozovny podle OpenStreetMap: pekárna, domácí potřeby, drogerie, burgrárna, trafika, večerka, dvě pizzerie, hospoda U VÁZY, železářství, zverimex, potraviny v Pohorské (`data/provozovny-domy.json`, názvy vymyšlené)
- [x] Nové minihry: pexeso, burger do nebe, Amálka skáče, dráty, kuželky, drobné na pokladně, míchání barev; spoření v bance, posouvání času v hodinářství, lakování auta a motorky
- [x] Vnitřky tam, kde byl na domě jen nápis: továrny, dílny, školy, družina, šatny na koupališti a další (23 nových, popsané v `data/mistnosti/`)
- [x] Další provozovny podle OpenStreetMap: noviny, autodíly, smíšené zboží, penzion, masáže, pizzerie pod strání, nápoje, zahradní centrum (názvy a vnitřky vymyšlené)
- [x] Další minihry: kontrola na běžícím pásu, jeřáb s drapákem, roznáška na kole, zalévání sazenic
- [x] Úzké kouty mezi nábytkem se samy zacpou, aby se v nich hráč nezasekl (`src/zatky.ts`)
- [ ] Průčelí provozoven bez autorovy fotky ověřit (v datech označeno [OVĚŘIT])
- [ ] 🛑 Nový vzhled: schválení autora

### Vchody, hráči, žebříček a uvítání (zadal autor 29. 12. 2026)
- [x] Vchody: tenký bílý obrys přesně podle dveří na domě (`src/vchody.ts`, tvary píše `nastroje/mapa/vchody.mjs` do `data/vchody.json`), zelený rám a plovoucí cedulky pryč
- [x] Hráči: až 12 na jednom telefonu, každý má svoje uložení, dosavadní postup patří prvnímu (`src/sklad.ts`, `src/ucty.ts`)
- [x] Žebříček v mobilu: stovka, Kotlina, skok, koše, minigolf, šipky, hvězdy, požáry a hry v budovách (`src/zebricek.ts`, `data/zebricky.json`)
- [x] Obrazovka „Kdo hraje?“ při každém otevření, bez jména se dál nedá, pak teprve „Jdu ven“ (`src/kdo.ts`, zadal autor 30. 12. 2026)
- [x] Uvítání při prvním spuštění: co je to za hru, co se dá dělat, odkaz na Návod a kino (`src/vitej.ts`)
- [x] Společný žebříček přes internet je připravený a vypnutý (`src/online.ts`, pravidla `nastroje/firestore.rules`, vyzkoušeno proti emulátoru)
- [ ] 🛑 Autor společný žebříček chce. Založí bezplatný projekt Firebase podle `ZEBRICEK.md` a pošle dvě hodnoty do `data/online.json`
- [ ] Autor řekne, jestli bílý obrys sedí, nebo ho ještě zjemnit

### Mise vybrané autorem
| Mise | O co jde |
|---|---|
| Teplá pizza | Rozvézt pět krabic, než vystydnou. Každý náraz jednu rozmačká. |
| Svatba nestíhá | Ženich zaspal. Dovézt ho přes celé město a nezmuchlat mu oblek. |
| Král motokrosu | Nasbírat na skokáncích 100 metrů ve vzduchu. |
| Koza na náměstí | Odchytit ji a odvést domů. Jí všechno, co potká. |
| Strážník na jeden den | Hráč si půjčí kolo a čepici a pokuty rozdává sám. |
| Co svítí na Blančáku? | V noci tam bliká světlo a nikdo neví proč. |
| Kašna zmizela | Kašna chodí po městě a hráč ji hledá (nejlepší kus z příběhu A). |
| Šumavská liga | Nájezdy na florbal, občas projede auto (minihra Florbal z etapy 6). |
| Večerní běh | Závod o nejlepší čas (minihra z etapy 6, trasu schvaluje autor). |

## Etapa 6: Zábava
- [ ] 🛑 Trasa Večerního běhu ke schválení na mapě
- [ ] Večerní běh, ovál, kolo na čas, honička a schovávaná, rybaření, florbal
- [ ] Mince a obchod, 30 skrytých předmětů, 20 razítek s ověřenými zajímavostmi
- [ ] Editor postavy, uložení celé hry

## Etapa 7: Atmosféra a kamarádi
- [ ] 🛑 Seznam 30 místních vtípků, autor vybere aspoň 15
- [ ] 🛑 Kamarádi: přezdívky, vzhled, schválené hlášky a souhlas
- [ ] Počasí, roční období, hudba a zvuky, hlasitosti v nastavení
- [ ] Sdílený žebříček; při výpadku hra běží dál (hotový kód, čeká na projekt Firebase, viz `ZEBRICEK.md`)

## Etapa 8: Velké finále
- [ ] 🛑 Fotky míst druhé priority
- [x] Autobusové nádraží a kulturní dům podle fotek z Wikimedia (předběhnuto na přání autora 26. 12. 2026)
- [ ] 🛑 Nádraží a kulturní dům: schválení autora
- [x] Kostel sv. Petra a Pavla, kostelík sv. Floriána, Farské náměstí, část Pohorské, Archa s parkovištěm a Bělidlo podle fotek z Wikimedia (autor poslal poslední fotky 26. 12. 2026)
- [ ] 🛑 Kostely, Farské náměstí, Archa a Bělidlo: schválení autora
- [ ] Další na řadě, pokud autor bude chtít: starý pivovar (fotky jsou), školy a ovál (fotky pořídí autor)
- [x] Průjezd domem č. 206, dvůr s druhým východem a Novohradská ulice podle autorových fotek (26. 12. 2026)
- [ ] 🛑 Průjezd, dvůr a Novohradská: schválení autora
- [x] ZŠ Fantova, ZŠ Školní, poliklinika, lékárna, školka, obchody Na Vyhlídce, panelák s anténami, nové bytovky a staveniště s otáčecím jeřábem podle autorových fotek (`data/skoly-domy.json`, 26. 12. 2026)
- [x] Školy, poliklinika a staveniště: autor pokračuje dál bez připomínek
- [x] Linecká: hasiči, kino s kavárnou, velký žlutý dům se štítem, krémová škola s dřevěným plotem, celá severní řada domů, posilovna a květinářství (`data/linecka-domy.json`, 26. 12. 2026)
- [x] 🛑 Linecká: autor neměl připomínky a poslal fotky k další části
- [x] Českobudějovická: domy od náměstí po Horskou, bistro, parkoviště se záhony, dům č. 920, oranžové bytovky v Pod Vyhlídkou, trafostanice (`data/ceskobudejovicka-domy.json`, 26. 12. 2026)
- [x] 🛑 Českobudějovická: autor neměl připomínky a chce pokračovat misemi
- [ ] Autor chce postavit všechny části, pořadí nechal na Claudovi. Malba na žluté školce pořád čeká na fotku zepředu
- [x] Pivovarská a Pohorská u Archy podle fotek 9405 a 9406 (26. 12. 2026)
- [x] Nové domovy podle fotek 9452–9459: umělecká škola s mříží, prodejna kol KŘÍŽEK (jméno vymyšlené), zelené a béžové bytovky, školka se dvěma žirafami, parkoviště a kruhový plácek
- [x] Hřbitov jako klidné místo bez vtipů a úkolů: kamenná zeď, asi 900 hrobů beze jmen, v noci svíčky. Jen pro pěší: auto ani kolo dovnitř nevjede, přivolané vozidlo stojí venku, strážník na hřbitov nejede
- [x] Výkon: drobné věci na ulicích se kreslí po menších kusech, jen do 170 m, a tenké věci nevrhají stín. Drobnosti na domech se počítají jen blíž u hráče
- [ ] Hřbitovní kaple, obřadní síň, průčelí Linecká 2 a rozmístění hrobů jsou jen odhad z leteckého snímku [OVĚŘIT], stačí fotka od brány
- [x] 🛑 Nové domovy a hřbitov: autor schválil, na jeho telefonu všude 60 FPS (26. 12. 2026)
- [x] Omlenická od kruhového objezdu a Školní až ke škole podle fotek 9460–9474: škola č. 436 s nápisem, zastávka, bytovky, výdejní schránky KRABIČÁRNA a BALÍKOMAT, velký bílý dům, fotofirma ÚSMĚV FOTO, továrna s pilovitou střechou, panelák s ptáky, garáže, parkoviště (`data/omlenicka-domy.json`)
- [x] ZŠ Školní od jihu opravená podle fotek 9470 a 9472: vchod se stříškou na sloupech a schody, modře orámovaný vchod
- [x] Nový druh stromu: bříza (v datech stromů `"briza"`)
- [ ] Zadní strany domů, tovární dvůr, sklad č. 742 a hala za garážemi jsou jen odhad z leteckého snímku [OVĚŘIT]
- [x] 🛑 Omlenická a Školní: autor schválil (26. 12. 2026)
- [x] Ovál podle fotek 9477–9480 a čar na leteckém snímku: čtyři dráhy dokola, šest na cílové rovince s čísly, tráva s brankami, hřiště s koši, vysoké sítě, skok daleký, střídačky, živý plot, smrkový lesík (`data/oval-domy.json`, předměty v `src/sport.ts`)
- [x] Dvůr ZŠ Školní podle fotek 9475–9477: hlavní vchod, žlutozelené pruhy mezi okny, hala s oranžovým vchodem a přístřeškem s modrými sedačkami, plácek, ploty a brány
- [x] Cedule se jménem i pro místa bez ulice: Ovál, Školní dvůr (`data/pojmenovana-mista.json`)
- [ ] Obchod s červenou střechou za hřištěm má podle fotky jen zadní stranu, asfaltová plocha severně od oválu je jen naznačená (podle OSM dopravní hřiště), zadní a jižní strana haly jsou odhad [OVĚŘIT]
- [x] 🛑 Ovál a školní dvůr: autor neměl připomínky a pokračuje dál (26. 12. 2026)
- [x] Omlenická dál od centra podle fotek 9481–9487 a leteckého snímku: pneuservis, modrý dům, bytovky č. 298 a 316, čerpací stanice KAPKA, policie, supermarket ALFRÉD s parkovištěm, dílny, červená hala s vrátnicí, sběrný dvůr (`data/omlenicka-dal-domy.json`, předměty v `src/pumpa.ts`)
- [x] Mapa se stahuje v poloviční velikosti (4,1 MB místo 8,4 MB): ukládají se rozdíly mezi čísly (`nastroje/mapa/baleni.mjs`, `src/rozbaleni.ts`)
- [x] Vozidla se už na silnicích nezastavují sama od sebe: kola se chytala o neviditelné spáry ve vozovce. 54 zaparkovaných aut a dodávek odsunuto z jízdního pruhu ke kraji a roh, který auto jen lízne, ho lehce odkloní, místo aby ho zastavil (`src/fyzika.ts`, `src/vozidlo.ts`)
- [x] Robot, který projede všechny ulice autem, na kole i na motorce a vypíše místa, kde vozidlo něco zdrží (`nastroje/projed-ulice.mjs`); E55, Bělidlo a uličky u náměstí hlídá i běžná zkouška (část `prujezd`)
- [x] Obrázek s nápisy se zvětšuje podle potřeby, nápisy se už nemůžou ztratit
- [ ] Vymyšlené nápisy k potvrzení autorem: reklama KAPKY, „ÚSMĚV 0,00“ na ceníku, VYRÁBÍME VĚCI na hale, červený motýlek u ALFRÉDA
- [ ] Odhad z leteckého snímku [OVĚŘIT]: zadní strany domů, dům č. 174 vedle pneuservisu, vnitřek sběrného dvora, vchod do myčky, nedostavěná budova za supermarketem
- [x] 🛑 Omlenická dál od centra: autor neměl připomínky a pokračuje dál (26. 12. 2026)
- [x] Bělidlo od Farského náměstí podle fotek 9429–9444 a leteckého snímku: domy č. 97, 98, 101, 107 až 110 a 116, žlutý dům se dvěma barokními štíty, lávka (`data/belidlo-domy.json`, předměty v `src/areal.ts`)
- [x] Stadion SPARŤÁK KAPLICE: tribuna, na kterou se dá vylézt, klubovna s terasou, hřiště s čarami a brankami, zábradlí, hromady štěrku k přejíždění, nafukovací hala, tenisové kurty, basket a skejt
- [x] Napuštěné koupaliště: rovná hladina, v hloubce postava plave, písečná pláž, plošina, občerstvení, brouzdaliště, volejbal a skákací polštář, který opravdu vyhazuje
- [ ] Odhad z leteckého snímku [OVĚŘIT]: co je žlutobíle pruhovaný obdélník na koupališti (ve hře skákací polštář), vnitřek areálu a pavilon zepředu, zadní strany domů, hřiště za tribunou. Kachny, lehátka a plavci jsou přidaní navíc
- [ ] Aktivity na koupališti a na hřišti: vymyslet s autorem
- [x] 🛑 Bělidlo, stadion a koupaliště: schválení autora (26. 12. 2026)
- [x] Šumavská a Luční podle fotek 9407–9428 a leteckého snímku: deset růžových bytovek č. 886 až 895 kolem dvora, bílé se zelenými poli č. 730 a 731, krémové s hnědými balkony č. 732 a 733, dům č. 665, 112 rodinných a řadových domů, 38 garáží (`data/sumavska-domy.json`, předměty v `src/sidliste.ts`)
- [x] Hospoda U ŽÍZNIVÉ KOZY s terasou, stolky a kozou na sudu, plácek na fotbal s brankami u oprýskané zdi
- [x] Šumavský dvůr s parkovištěm a místem na florbal, hřiště s lanovou pyramidou, klouzačkou, pískovištěm a houpačkou
- [x] Úspora pro telefon: jemné hrany domů se na nízké a střední kvalitě kreslí jen zblízka (nejhorší pohled 324 tisíc trojúhelníků, skoro všude do 300 tisíc)
- [x] 🛑 Šumavská a Luční: schválení autora (26. 12. 2026)
- [x] Pošta podle fotek 9403 a 9404: betonová budova s lamelami mezi okny, skládanou střechou a rampou, parkoviště, Široká č. 185, 186 a 190, Dlouhá č. 173, 175, 176 a 347, roh č. 219 (`data/siroka-domy.json`)
- [x] Posilovna v Tržní 736 otočená správně: průčelí do ulice, žlutá zeď s oranžovým spodkem k plácku
- [x] Plácek za poštou: plot na pneumatikách s dírami, dvojskok, stůl, vlnky a prkno na kole, gauč, vrak, sud s ohněm (hoří jen v noci) a stánek KNEDLÍKY POD RUKOU (`src/plac.ts`)
- [x] Rekord plácku: hra měří skoky na kole a nejdelší napíše křídou na tabuli (`src/rekord.ts`, texty a místa v `data/plac.json`)
- [x] Kolo se ze strmého skoku odráží naplno, délka skoku se měří od odrazu
- [x] Oprava: kolo po poskoku nezůstane viset na černém sloupku (našla ji zkouška u hřbitovní brány)
- [x] 🛑 Pošta a Široká: schválení autora (26. 12. 2026)
- [x] Pivovarská podle fotky 9405: domky č. 207–212, na č. 206 křídlo s hostincem, věž hvozdu a cihlový komín, pódia, dodávka, popelnice a značky (`data/pivovarska-domy.json`, `src/pivovar.ts`)
- [x] Pohorská u Archy podle fotky 9406: bílo-žlutý dům s vraty, růžový č. 289, stodola s oprýskaným štítem, papírnictví s čistírnou peří v č. 142
- [ ] 🛑 Pivovarská a Pohorská u Archy: schválení autora
- Plácek za poštou je podle autora „temnější místo“ a hodí se do příběhu. Ve hře tam jsou jen směšně zakázané věci, žádné drogy ani skutečné nelegální zboží.
- [x] Kostelní a začátek Masné podle fotek 9445–9451, včetně oprav počtu pater. Oprýskaný dům č. 75 má podle autora nápis KANCL, kavárna v Masné se jmenuje KAPUČÍNO
- [x] Hotel KORUNA naproti kavárně: vymyslel ho autor (pět podlaží, přízemí jako zrcadlo), skutečný dům na tom místě vypadá jinak
- [ ] 🛑 Kostelní a Masná: schválení autora
- [ ] Vánoční světýlka nad Kostelní: autor je zatím nechce, možná později jako časově omezená novinka
- [ ] Ruční modely: obchody, park, Blančák, Malše s mostkem
- [ ] Další mise, vrtulník, vyladění (autor chce nejdřív dostavět město, pak další mise)

### Fotky míst mimo náměstí (Wikimedia Commons, prohledáno 26. 12. 2026)
- Jsou: autobusové nádraží, kulturní dům, kostel sv. Petra a Pavla, kostelík sv. Floriána (hlavně v noci), Archa, starý pivovar, dům označený jako „škola“ na Farském náměstí a jeho okolí, park s rybníkem, kusy ulic Linecká, Horská, Pohorská, Tržní, Novohradská a jedna fotka Šumavské.
- Nejsou: ZŠ Fantova, gymnázium, poliklinika, obchody u školy, florbalové místo. Potřebují fotky od autora.
- `[OVĚŘIT]` co je dnes v domě označeném jako „škola“ na Farském náměstí

## K ověření
- `[OVĚŘIT]` Strany kostelů, Archy a domů, které fotky neukazují: jižní bok kostela sv. Petra a Pavla, východní konec sv. Floriána, zadní strany domů na Farském náměstí
- `[OVĚŘIT]` Kde přesně stojí cihlový komín za bílo-červeným domem v Bělidle (z jedné fotky jen odhad) a jestli dům i truhlárna vypadají stejně i dnes (fotka je z roku 2023)
- `[OVĚŘIT]` Co je dnes ve žlutém rohovém domě č. p. 81 na Farském náměstí (na fotce označený jako škola) a co je napsané na desce pomníku
- `[OVĚŘIT]` Sochy u kostelů jsou zjednodušené, nevíme, kdo na nich je; místo kamenného kříže je odhad
- `[OVĚŘIT]` Kam vede druhý východ ze dvora č. 206 a jestli jím jezdí auta (ve hře úzký průchod do Dlouhé, odhad podle fotky a leteckého snímku)
- `[OVĚŘIT]` Šumavská, Luční, Zahradní a Jabloňová: barvy zdí, okna a ploty domů, které na fotkách nejsou (tvar je z výškového modelu, barva střechy z leteckého snímku, zbytek odhad), zadní strany bytovek a hospody
- `[OVĚŘIT]` Zadní a boční strany pošty, domů v Široké a Dlouhé, dům č. 173 a bok č. 219 do Široké (na fotkách nejsou). Skoky, harampádí, tabule, stánek a výdejní schránky u pošty jsou vymyšlené.
- `[OVĚŘIT]` Florbalové branky a čáry ve dvoře jsou přidané kvůli budoucí Šumavské lize, na fotkách nejsou
- `[OVĚŘIT]` Strana domu č. 206 do Dlouhé a domy v Novohradské zezadu (bez fotek, jen jednoduché zdi)
- `[OVĚŘIT]` Pivovarská: průčelí č. 210–212 jsou na fotce jen zdálky a zešikma, okna, dveře a barvy jsou odhad
- `[OVĚŘIT]` Pohorská: výška bílo-žlutého domu s vraty (výškový model tam má prázdno), jeho strana do Dlouhé a strana růžového č. 289 do Tržní
- `[OVĚŘIT]` Zadní strany obou škol, polikliniky, bytovek a obchodů (bez fotek, odhad podle viditelných stran), motiv malby na školce, rozestavěný dům na staveništi je vymyšlený
- `[OVĚŘIT]` Českobudějovická: nárožní dům 116178674, průčelí velkého žlutého domu 116172798 a zadní strany domů jsou odhad
- `[OVĚŘIT]` Linecká: domy č. 390 a 414 jsou odhad (na fotkách nejsou vidět), zadní strany také; hasičské auto před hasiči je přidané navíc
- `[OVĚŘIT]` Kulturní dům zboku a zezadu a boky nádraží, které fotky neukazují (ve hře jen jednoduché zdi s pár okny)
- `[OVĚŘIT]` Čísla stanovišť na nástupišti a velká šedá hala v Tržní naproti nádraží
- `[OVĚŘIT]` Historické údaje ze zadání, než se objeví ve hře (datace kašny, radnice, města)

## Známá omezení
- Chodníky podél pojmenovaných ulic jsou zjednodušené (stejně široké po obou stranách), OSM je většinou neuvádí.
- Výškový model je z let 2009–2013; výška novějších domů je odhad podle typu.
- Šířka Malše je všude 12 m (odhad).
- iPhone obvykle neumí vibrace z webové stránky; tam budou vibrace vypnuté.
- Okna, dveře, barvy omítek a typy střech jsou vymyšlené podle druhu a velikosti domu, nejsou podle skutečnosti.
- Stromy jsou z výškového modelu (2009–2013), druh a tvar je náhodný. Lampy jsou až na 16 odhadnuté podél ulic, lavičky a přechody z OSM.
- Na náměstí naležato a v proletu může být víc než 300 tisíc trojúhelníků (až asi 400 tisíc i se stíny); automatika na pomalejším telefonu podrobnosti ubere.
- Popelnice a skokánky jsou vymyšlené, stojí na volných místech. Tři skokánky jsou v motokrosovém areálu podle OSM.
- Mince se vydělávají misemi, ale zatím je není za co utratit (obchod přijde v etapě 6). Hráč začíná se stem a pokuta nikdy nejde do mínusu.
- Stánek s pizzou na náměstí je vymyšlený.
- Zvuky motoru, zvonku a klaksonu přijdou v etapě 7.
- Kaplice-nádraží je zatím mimo hru, data půjdou později rozšířit.
