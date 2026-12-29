// Z data/zebricky.json napíše pravidla pro společný žebříček (nastroje/firestore.rules). Pravidla se pak vloží do služby Firebase, viz ZEBRICEK.md.
// Spuštění: node nastroje/pravidla-zebricku.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const kde = (f) => new URL(f, import.meta.url), { hlavni, mini, zakazane } = JSON.parse(readFileSync(kde('../data/zebricky.json'), 'utf8'));
const mez = (o, h) => `[${o.od}, ${o.do}, ${o.mene ? -1 : 1}, ${h}]`, meze = [...hlavni.map((d) => [d.id, mez(d, 1)]), ...Object.entries(mini).map(([k, v]) => [k, mez(v, 0)])].map(([k, v]) => `'${k}': ${v}`).join(', ');
writeFileSync(kde('./firestore.rules'), `rules_version = '2';
// Vytvořil nastroje/pravidla-zebricku.mjs, neupravovat ručně.
// Číst žebříček smí každý. Zapisovat jen telefon s anonymním číslem, jen svoje řádky, jen možné výsledky a jen když se zlepší.
service cloud.firestore {
  match /databases/{db}/documents {
    // nejmenší výsledek, největší výsledek, 1 = víc je líp a -1 = míň je líp, 1 = pevná disciplína a 0 = hry v budovách (za názvem druhu mají pomlčku a jméno)
    function meze() { return { ${meze} }; }
    function moje(h) { return request.auth != null && h.matches('^' + request.auth.uid + '-[0-9]{1,2}$'); }
    function jmeno(j) { return j is string && j.size() >= 2 && j.size() <= 14 && j.matches('^[^<>&"\\\\\\\\/@:]+$') && !j.lower().matches('.*(${zakazane.filter((z) => z[0] !== '^').join('|')}).*'); }
    // Služba dovolí nejvýš 1000 kroků na jedno ověření, proto se tabulka mezí čte jen jednou.
    function platne(d) {
      let n = request.resource.data; let druh = d.split('-')[0]; let m = meze()[druh];
      return (m[3] == 1 ? d == druh : d.matches('^[a-z]+(-[a-z0-9]+)+$') && d.size() <= 80) && n.keys().hasOnly(['jmeno', 'hodnota']) && jmeno(n.jmeno)
        && n.hodnota is number && n.hodnota >= m[0] && n.hodnota <= m[1] && (resource == null || n.hodnota * m[2] >= resource.data.hodnota * m[2]);
    }
    match /zebricky/{d}/hraci/{h} {
      allow get: if true;
      allow list: if request.query.limit <= 50;
      allow create, update: if moje(h) && platne(d);
      allow delete: if moje(h);
    }
  }
}
`);
