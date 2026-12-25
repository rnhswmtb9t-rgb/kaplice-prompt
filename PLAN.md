# Plán

**Stav:** otázky zodpovězené, projekt je uložený na GitHubu. Běží etapa 1, čeká se na schválení hranic herního světa.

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
- [ ] Převod dat na malé soubory pro hru
- [ ] 🛑 Potvrdit hranice světa podle `podklady/mapy/hranice-sveta.jpg` (Blančák a florbal už potvrzené)
- [ ] Kostra projektu, ladicí okno (FPS, volání, souřadnice)
- [ ] Terén, ulice, chodníky, Malše
- [ ] Domy z půdorysů s hrubými střechami, rozdělení na dlaždice
- [ ] Postava, joystick, klávesnice, kamera zezadu, kolize, tlačítko „Zasekl jsem se“
- [ ] Obrazovka „O hře“ se zdroji (licence ji vyžaduje už při prvním zveřejnění)
- [ ] Nasazení na web a zkouška na telefonu autora

## Etapa 2: První wow
- [ ] Vzhled domů (okna, dveře, omítky, typy staveb), stromy, lampy, mlha, stíny
- [ ] Úvodní prolet 12–15 s, přeskočitelný
- [ ] Tři kamery s plynulým přechodem, neprocházejí domy
- [ ] Den a noc (20 minut)
- [ ] Kvalita Nízká / Střední / Vysoká s automatickou volbou
- [ ] Nastavení ovládání, gamepad, přidání na plochu telefonu (PWA)

## Etapa 3: Náměstí
- [ ] 🛑 Fotky: kašna, radnice, dům č. p. 215, obvod náměstí (zepředu, z obou stran, detail)
- [ ] Ruční modely těchto míst a přilehlých ulic

## Etapa 4: Kolo a auto
- [ ] Kolo, auto, uskakující chodci (jednoduchá verze), odlétající lavičky
- [ ] Průšvihoměr a strážník na kole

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
- [ ] Počasí, roční období, hudba a zvuky
- [ ] Sdílený žebříček; při výpadku hra běží dál

## Etapa 8: Velké finále
- [ ] 🛑 Fotky míst druhé priority
- [ ] Ruční modely: kulturní dům, kostely, školy, obchody, park, Blančák, Malše s mostkem
- [ ] Zbytek příběhu, vrtulník, vyladění

## K ověření
- `[OVĚŘIT]` Historické údaje ze zadání, než se objeví ve hře (datace kašny, radnice, města)

## Známá omezení
- iPhone obvykle neumí vibrace z webové stránky; tam budou vibrace vypnuté.
- Kaplice-nádraží je zatím mimo hru, data půjdou později rozšířit.
