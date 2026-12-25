# Plán

**Stav:** etapa 2 je schválená autorem. Etapa 4 je na přání autora udělaná dřív, vyzkoušená v prohlížeči a čeká na zkoušku na telefonu a schválení. Etapa 3 čeká na fotky náměstí.

Značky: `[ ]` čeká, `[x]` hotovo a ověřeno, 🛑 potřebuje odpověď nebo schválení autora.

## Rozhodnutí autora
- Název hry: **KAPLICE: můj hood**
- Blančák = Suchý vrch, 591 m (48.74166, 14.50227), asi 710 m od kašny, součást hlavní mapy
- Florbal: silniční smyčka mezi bytovkami u Šumavské (přibližně 48.73433, 14.49533), „A?“ v `podklady/mapy/sumavska.png`
- Kód veřejně na GitHubu, hra zveřejněná přes GitHub Pages; fotky se nenahrávají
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
- [ ] 🛑 Fotky: kašna, radnice, dům č. p. 215, obvod náměstí (zepředu, z obou stran, detail)
- [ ] Ruční modely těchto míst a přilehlých ulic
- [ ] Opravit výšky domů: některé jsou ve hře přízemní, ale ve skutečnosti mají víc pater (postřeh autora). Příčina: mapa u nich uvádí 1 patro a hra jí dává přednost před změřenou výškou; ze 403 takových domů je jich 145 změřeno aspoň o 1,5 m vyšších

## Etapa 4: Kolo a auto
- [x] Kolo a auto: smyk, skoky, nasedání, přivolání z menu, světlomety, kamera za vozidlem
- [x] Uskakující chodci (jednoduchá verze), odlétající lavičky a popelnice
- [x] Průšvihoměr a strážník na kole, kázání a pokuta v mincích
- [x] Dřevěné skokánky (9 ks, místa v `data/skokanky.json`)
- [ ] 🛑 Schválení autora a zkouška na telefonu

## Etapa 5: Živé město
- [ ] 🛑 Před začátkem: rozepsat příběhy A–D (3 dějství, asi 10 úkolů), autor vybere
- [ ] 15–30 chodců podle výkonu, 10–15 hlavních postav s režimem dne a pamětí
- [ ] Dialogy s volbou a žvatláním, deník, první dějství
- [ ] Průběžné ukládání příběhu

## Etapa 6: Zábava
- [ ] 🛑 Trasa Večerního běhu ke schválení na mapě
- [ ] Večerní běh, ovál, kolo na čas, honička a schovávaná, rybaření, florbal
- [ ] Mince a obchod, 30 skrytých předmětů, 20 razítek s ověřenými zajímavostmi
- [ ] Editor postavy, uložení celé hry

## Etapa 7: Atmosféra a kamarádi
- [ ] 🛑 Seznam 30 místních vtípků, autor vybere aspoň 15
- [ ] 🛑 Kamarádi: přezdívky, vzhled, schválené hlášky a souhlas
- [ ] Počasí, roční období, hudba a zvuky, hlasitosti v nastavení
- [ ] Sdílený žebříček; při výpadku hra běží dál

## Etapa 8: Velké finále
- [ ] 🛑 Fotky míst druhé priority
- [ ] Ruční modely: kulturní dům, kostely, školy, obchody, park, Blančák, Malše s mostkem
- [ ] Zbytek příběhu, vrtulník, vyladění

## K ověření
- `[OVĚŘIT]` Historické údaje ze zadání, než se objeví ve hře (datace kašny, radnice, města)

## Známá omezení
- Chodníky podél pojmenovaných ulic jsou zjednodušené (stejně široké po obou stranách), OSM je většinou neuvádí.
- Výškový model je z let 2009–2013; výška novějších domů je odhad podle typu.
- Šířka Malše je všude 12 m (odhad), střechy na náměstí nemusí mít správný směr. Opraví se v etapě 3 podle fotek.
- Věž radnice zatím chybí, ve výškovém modelu není vidět.
- iPhone obvykle neumí vibrace z webové stránky; tam budou vibrace vypnuté.
- Okna, dveře, barvy omítek a typy střech jsou vymyšlené podle druhu a velikosti domu, nejsou podle skutečnosti.
- Stromy jsou z výškového modelu (2009–2013), druh a tvar je náhodný. Lampy jsou až na 16 odhadnuté podél ulic, lavičky a přechody z OSM.
- Na Vysokou kvalitu může být na náměstí a v proletu víc než 300 tisíc trojúhelníků (až asi 400 tisíc); automatika na ni přejde jen na rychlém telefonu.
- Popelnice a skokánky jsou vymyšlené, stojí na volných místech. Tři skokánky jsou v motokrosovém areálu podle OSM.
- Mince zatím nejde vydělat (přijde v etapě 6), hráč začíná se stem a pokuta nikdy nejde do mínusu.
- Zvuky motoru, zvonku a klaksonu přijdou v etapě 7.
- Kaplice-nádraží je zatím mimo hru, data půjdou později rozšířit.
