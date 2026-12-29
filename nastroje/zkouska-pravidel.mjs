// Vyzkouší pravidla společného žebříčku proti Firestore emulátoru (potřebuje Javu):
// java -jar cloud-firestore-emulator.jar --port 8085 --rules nastroje/firestore.rules, potom: node nastroje/zkouska-pravidel.mjs
const P = 'zkouska', K = `${process.env.EMULATOR ?? 'http://127.0.0.1:8085'}/v1/projects/${P}/databases/(default)/documents/zebricky`, b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), ted = Math.floor(Date.now() / 1000);
export const zeton = (uid) => `${b({ alg: 'none', typ: 'JWT' })}.${b({ sub: uid, user_id: uid, iat: ted, auth_time: ted, exp: ted + 3600, iss: `https://securetoken.google.com/${P}`, aud: P, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
let spatne = 0; const over = (ok, co) => { console.log(ok ? '✓' : '✗', co); if (!ok) spatne++; };
const pis = async (cesta, jmeno, hodnota, uid, navic = {}) => (await fetch(`${K}/${cesta}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...(uid && { Authorization: `Bearer ${zeton(uid)}` }) }, body: JSON.stringify({ fields: { jmeno: { stringValue: jmeno }, hodnota: typeof hodnota === 'number' ? { doubleValue: hodnota } : { stringValue: hodnota }, ...navic } }) })).status;
const smaz = async (cesta, uid) => (await fetch(`${K}/${cesta}`, { method: 'DELETE', headers: { ...(uid && { Authorization: `Bearer ${zeton(uid)}` }) } })).status;
const cti = async (d, limit, smer = 'ASCENDING') => { const r = await fetch(`${K}/${d}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'hraci' }], orderBy: [{ field: { fieldPath: 'hodnota' }, direction: smer }], ...(limit && { limit }) } }) }); return { stav: r.status, radky: r.ok ? (await r.json()).filter((q) => q.document).map((q) => q.document.fields.jmeno.stringValue) : [] }; };
const A = `a${ted}`, B = `b${ted}`;
over(await pis(`stovka/hraci/${A}-0`, 'Franta', 12.5, A) === 200, 'platný výsledek projde');
over(await pis(`stovka/hraci/${A}-0`, 'Franta', 11.9, A) === 200, 'lepší čas přepíše horší');
over(await pis(`stovka/hraci/${A}-0`, 'Franta', 14, A) === 403, 'horší čas lepší nepřepíše');
over(await pis(`stovka/hraci/${A}-0`, 'Fanda', 11.9, A) === 200, 'přezdívku jde změnit');
over(await pis(`stovka/hraci/${A}-1`, 'Bára', 13, A) === 200, 'druhý hráč na stejném telefonu má svůj řádek');
over(await pis(`stovka/hraci/${A}-0`, 'Zloděj', 10, B) === 403, 'cizí řádek změnit nejde'); over(await smaz(`stovka/hraci/${A}-0`, B) === 403, 'cizí řádek smazat nejde');
over(await pis(`stovka/hraci/${B}-0`, 'Nikdo', 12, '') === 403, 'bez anonymního čísla zapsat nejde');
over(await pis(`stovka/hraci/${B}-0`, 'Raketa', 3.2, B) === 403, 'nemožný čas neprojde'); over(await pis(`stovka/hraci/${B}-0`, 'Text', 'deset', B) === 403, 'výsledek musí být číslo');
over(await pis(`stovka/hraci/${B}-0`, 'Kokot', 12, B) === 403, 'sprostá přezdívka neprojde'); over(await pis(`stovka/hraci/${B}-0`, 'Přezdívka moc dlouhá', 12, B) === 403, 'dlouhá přezdívka neprojde'); over(await pis(`stovka/hraci/${B}-0`, 'a@b.cz', 12, B) === 403, 'e-mail místo přezdívky neprojde'); over(await pis(`stovka/hraci/${B}-0`, 'Sekunda', 12, B) === 200, 'slušná přezdívka projde');
over(await pis(`stovka/hraci/${B}-1`, 'Navíc', 12, B, { telefon: { stringValue: '1' } }) === 403, 'nic jiného než přezdívka a výsledek se uložit nedá');
const kv = []; for (const v of [8, 9, 7]) kv.push(await pis(`kviz-pisemka-z-kaplice/hraci/${A}-0`, 'Fanda', v, A)); over(kv.join() === '200,200,403', `v kvízu se počítá víc bodů (${kv})`); over(await pis(`neznama/hraci/${A}-0`, 'Fanda', 8, A) === 403, 'neznámá disciplína neprojde');
const c = await cti('stovka', 20); over(c.stav === 200 && c.radky.indexOf('Fanda') < c.radky.indexOf('Sekunda') && c.radky.indexOf('Sekunda') < c.radky.indexOf('Bára'), `žebříček přečte každý a je seřazený (${c.radky.slice(0, 5).join(', ')})`); over((await cti('stovka', 0)).stav === 403, 'najednou jde přečíst nejvýš 50 řádků');
over(await smaz(`stovka/hraci/${A}-1`, A) === 200, 'svůj řádek jde smazat'); process.exit(spatne ? 1 : 0);
