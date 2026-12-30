// FinanceFlow · smoke test · v12.57 (S29) · Deník jako kniha, 3. část: teploměr podle peněženky / aktiva, týdenní list, roční ohlédnutí
// Negativní kontrola: na v12.56 padá (funkce neexistují).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const kn = R('denik-kniha.js', '../js/denik-kniha.js');
const RD = Date, TX = [];
const C = { console, Math, Object, Array, String, Number, Date: RD, Intl, CZ_M: ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'],
  getTx: (m, y) => TX.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) - 1 === m), txCZK: x => x.amount, isTransferTx: () => false,
  incSum: a => a.filter(x => x.type === 'income').reduce((s, x) => s + x.amount, 0), expSum: a => a.filter(x => x.type === 'expense').reduce((s, x) => s + x.amount, 0),
  walletBalanceCZK: id => ({ w1: 18500, w2: -200 }[id]) };
vm.createContext(C); vm.runInContext(kn.replace(/^const (KNIHA_\w+|_kn\w+|KN_IKO) =/gm, 'var $1 =').replace(/^let /gm, 'var '), C);

console.log('── teploměr podle peněženky / aktiva ──');
const D = { wallets: [{ id: 'w1', name: 'Spoření' }, { id: 'w2', name: 'Kreditka' }], assets: [{ id: 'a1', name: 'Fond', value: 42000 }] };
const S1 = C.knihaTeplomerStav({ cil: 60000, zdroj: 'a:a1', hotovo: 2 }, D);
t('aktivum 42 000 z cíle 60 000 → 7 dílků z 10, ručně uložený počet se nepoužije', S1.auto === true && S1.hotovo === 7 && S1.hodnota === 42000 && S1.nazevZdroje === 'Fond', S1);
t('peněženka 18 500 z 60 000 → 3 dílky (zaokrouhluje se dolů)', C.knihaTeplomerStav({ cil: 60000, zdroj: 'w:w1' }, D).hotovo === 3);
t('přesně na hranici dílku (30 000 z 60 000 → 5) a nad cílem nejvýš 10', C.knihaTeplomerStav({ cil: 84000, zdroj: 'a:a1' }, D).hotovo === 5 && C.knihaTeplomerStav({ cil: 10000, zdroj: 'a:a1' }, D).hotovo === 10);
t('záporný zůstatek → 0 dílků, ne záporné číslo', C.knihaTeplomerStav({ cil: 1000, zdroj: 'w:w2' }, D).hotovo === 0);
const S2 = C.knihaTeplomerStav({ cil: 60000, zdroj: 'a:pryc', hotovo: 4 }, D);
t('smazané aktivum → zůstane ruční stav a řekne proč', S2.auto === false && S2.hotovo === 4 && /už neexistuje/.test(S2.duvod), S2);
t('zdroj bez cíle → ruční stav s výzvou doplnit cíl', (x => x.auto === false && /Doplň cíl/.test(x.duvod))(C.knihaTeplomerStav({ cil: 0, zdroj: 'w:w1', hotovo: 1 }, D)));
t('bez zdroje se nic nemění (ruční dílky 0–10)', (x => x.auto === false && x.hotovo === 6 && x.duvod === '')(C.knihaTeplomerStav({ cil: 5, hotovo: 6 }, D)) && C.knihaTeplomerStav({ hotovo: 99 }, D).hotovo === 10);
t('u automatického teploměru nejdou dílky přepsat klepnutím a psaní do polí nezavírá klávesnici', /\$\{ro \|\| auto \? 'disabled' : ''\} onclick="knihaTeplomer\(/.test(kn) && /knihaUloz\(true\);\s*\n\s*setTimeout\(\(\) => \{ const a = document\.activeElement/.test(kn));

console.log('── roční ohlédnutí ──');
const add = (m, d, typ, kc) => TX.push({ type: typ, amount: kc, date: `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
add(8, 8, 'income', 30000); add(8, 10, 'expense', 12000);        // srpen +18 000
add(9, 8, 'income', 30000); add(9, 12, 'expense', 33000);        // září −3 000
add(10, 8, 'income', 30000); add(10, 3, 'expense', 9000); add(10, 20, 'expense', 1000);   // říjen +20 000
add(11, 5, 'expense', 500);                                       // listopad běží
const K = { mesice: { '2026-09': { predsevzeti: 'a', splneno: 'ne', dny: { 1: 'x', 2: 'y' } }, '2026-10': { predsevzeti: 'b', splneno: 'ano' }, '2026-11': { predsevzeti: 'c', dny: { 3: 'z' } } },
  ukoly: [{ id: 1, text: 'u', od: '2026-09', hotovo: '2026-10-02' }, { id: 2, text: 'v', od: '2026-10', hotovo: null }, { id: 3, text: 'w', od: '2025-12', hotovo: '2025-12-30' }], vyzva: { 2026: { 1: 1, 2: 1, 46: 1 } } };
const O = C.knihaRocniOhlednuti({}, 2026, new RD(2026, 10, 14), K);
t('nejlepší a nejtěžší měsíc jen z dokončených (říjen +20 000, září −3 000)', O.nej.m === 9 && O.nej.saldo === 20000 && O.nejhorsi.m === 8 && O.nejhorsi.saldo === -3000 && O.mesicu === 3 && O.vPlusu === 2, [O.nej, O.nejhorsi, O.mesicu]);
t('příjmy a výdaje za rok včetně rozběhnutého měsíce', O.prijmy === 90000 && O.vydaje === 55500 && O.saldo === 34500, [O.prijmy, O.vydaje]);
t('dny bez útraty: srpen 30 z 31, září 29 z 30, říjen 29 z 31, listopad 13 ze 14', O.dniBez === 30 + 29 + 29 + 13 && O.dniProzitych === 31 + 30 + 31 + 14, [O.dniBez, O.dniProzitych]);
t('předsevzetí: 3 napsaná, 1 splněno, 1 ne; hotové úkoly jen z toho roku; dny se zápiskem; týdny výzvy', O.pred.napsanych === 3 && O.pred.ano === 1 && O.pred.ne === 1 && O.pred.napul === 0 && O.ukolyHotove === 1 && O.zapsanychDni === 3 && O.tydnuVyzvy === 3, O);
TX.length = 0; add(10, 8, 'income', 100);
t('jediný dokončený měsíc → nejtěžší se neukazuje (byl by stejný jako nejlepší)', C.knihaRocniOhlednuti({}, 2026, new RD(2026, 10, 14), {}).nejhorsi === null);
t('prázdný rok nespadne', (x => x.mesicu === 0 && x.nej === null && x.dniBez === 0)(C.knihaRocniOhlednuti({}, 2024, new RD(2026, 10, 14), {})));
t('ohlédnutí je v obsahu roku', /onclick="knihaOhlednuti\(\$\{y\}\)"/.test(kn) && /Roční ohlédnutí \$\{y\}/.test(kn));

console.log('── týdenní list ──');
t('list Týden je hned za listem Měsíc', C.KNIHA_LISTY.map(l => l.id).join() === 'mesic,tyden,utraty,cisla,ukoly,dluhy,barvy,obalky,konec,kronika'.replace(C.KNIHA_LISTY.some(l => l.id === 'utraty') ? '' : 'utraty,', ''));
t('výchozí je týden s dneškem; ruční výběr platí jen pro svůj měsíc', /_knihaTyden && _knihaTyden\.ym === ym\) \? _knihaTyden\.i : T\.findIndex\(t => X\.dny\.slice\(t\.od - 1, t\.do\)\.some\(x => x\.dnes\)\)/.test(kn));
t('denní řádek z týdenního listu se ukládá na stejné místo jako z listu Měsíc', /id="\$\{pid\}"[^\n]*onchange="knihaZapisDen\('\$\{ym\}',\$\{x\.d\},this\.value\)"/.test(kn));
t('úkoly týdne: nejdřív s termínem v týdnu, pak nejvýš tři další otevřené', /u\.termin >= iso\(t\.od\) && u\.termin <= iso\(t\.do\)/.test(kn) && /slice\(0, Math\.max\(0, 3 - sTerminem\.length\)\)/.test(kn));
t('skoky z obsahu na Úkolníček a Dlužníček jdou podle názvu listu, ne podle čísla', !/knihaNaList\((2|3)\)"/.test(kn) && /findIndex\(l=>l\.id==='ukoly'\)/.test(kn) && /findIndex\(l=>l\.id==='dluhy'\)/.test(kn));

console.log(`\n${bad ? '❌' : '✅'} v12.57: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
