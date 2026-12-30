// Vyzkouší skutečný společný žebříček podle data/online.json: zapíše zkušební řádek, ověří pravidla a zase ho smaže.
// Spuštění: node nastroje/zkouska-online.mjs
import { readFileSync } from 'node:fs';
const { projekt, klic } = JSON.parse(readFileSync(new URL('../data/online.json', import.meta.url), 'utf8')), K = `https://firestore.googleapis.com/v1/projects/${projekt}/databases/(default)/documents`, U = 'https://identitytoolkit.googleapis.com/v1/accounts';
let spatne = 0; const over = (ok, co) => { console.log(ok ? '✓' : '✗', co); if (!ok) spatne++; };
const zeptej = async (url, telo, zeton, metoda = 'POST') => { const r = await fetch(url, { method: metoda, headers: { 'Content-Type': 'application/json', ...(zeton && { Authorization: `Bearer ${zeton}` }) }, body: telo && JSON.stringify(telo) }), j = await r.json().catch(() => ({})); return { stav: r.status, j, proc: j.error?.message ?? j[0]?.error?.message ?? '' }; };
const novy = () => zeptej(`${U}:signUp?key=${klic}`, { returnSecureToken: true }), a = await novy(), b = await novy(); over(a.stav === 200 && b.stav === 200, `anonymní přihlášení je zapnuté ${a.proc}`); if (a.stav !== 200 || b.stav !== 200) process.exit(1);
const A = a.j.localId, ZA = a.j.idToken, ZB = b.j.idToken, D = 'pozary', moje = `${K}/zebricky/${D}/hraci/${A}-0`, pis = (url, jmeno, hodnota, z) => zeptej(url, { fields: { jmeno: { stringValue: jmeno }, hodnota: { doubleValue: hodnota } } }, z, 'PATCH');
try {
  const z = await pis(moje, 'Zkouška', 1, ZA); over(z.stav === 200, `platný výsledek se uloží ${z.stav} ${z.proc}`); over((await pis(moje, 'Zkouška', 2, ZA)).stav === 200, 'lepší výsledek projde'); over((await pis(moje, 'Zkouška', 1, ZA)).stav === 403, 'horší výsledek neprojde');
  over((await pis(moje, 'Zloděj', 9, ZB)).stav === 403, 'cizí řádek změnit nejde'); over((await pis(moje, 'Zkouška', 1e6, ZA)).stav === 403, 'nemožný výsledek neprojde'); over((await pis(moje, 'Zkouška', 3)).stav === 403, 'bez přihlášení zapsat nejde'); over((await pis(`${K}/neco/${A}-0`, 'Zkouška', 1, ZA)).stav === 403, 'jinam do databáze se zapsat nedá'); over((await zeptej(`${K}/neco/x`, undefined, ZA, 'GET')).stav === 403, 'jinde se nedá ani číst');
  const c = await zeptej(`${K}/zebricky/${D}:runQuery`, { structuredQuery: { from: [{ collectionId: 'hraci' }], orderBy: [{ field: { fieldPath: 'hodnota' }, direction: 'DESCENDING' }], limit: 50 } }); over(c.stav === 200 && c.j.some((q) => q.document?.name.endsWith(`/${A}-0`)), `žebříček jde přečíst ${c.proc}`);
} finally { over((await zeptej(moje, undefined, ZA, 'DELETE')).stav === 200, 'zkušební řádek je smazaný'); for (const t of [ZA, ZB]) await zeptej(`${U}:delete?key=${klic}`, { idToken: t }); }
process.exit(spatne ? 1 : 0);
