// FinanceFlow · smoke test · v12.65 (S29) · Milan 22. 11.: „Horký nápoj 2 ks × 5 Kč, sleva 10 – celkem 10 Kč,
// rozdíl s účtenkou a kategorie 338 místo 328.“ Položka se slevou, ale bez řádkové částky (lineTotal):
// sleva se v součtu ignorovala. Negativní kontrola: na v12.64 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const rc = R('receipts.js', '../js/receipts.js');
const C = { Math }; vm.createContext(C); vm.runInContext(grab(rc, 'lineAmt'), C);
const napoj = { name: 'Horky napoj aktivita', price: 5, qty: 2, discount: 10 };
t('2 × 5 Kč − sleva 10 = 0 Kč (nápoj zdarma)', C.lineAmt(napoj) === 0, C.lineAmt(napoj));
t('sleva 3 Kč z 2 × 5 = 7 Kč', C.lineAmt({ price: 5, qty: 2, discount: 3 }) === 7);
t('s řádkovou částkou platí ta (sleva už v ní je)', C.lineAmt({ price: 10, qty: 2, discount: 10, lineTotal: 10 }) === 10);
t('bez slevy beze změny', C.lineAmt({ price: 12.5, qty: 2 }) === 25);
t('vratka (záporná) se slevou nehýbe', C.lineAmt({ price: -3, qty: 2, discount: 1 }) === -6);
t('sleva větší než cena → 0, ne záporně', C.lineAmt({ price: 5, qty: 1, discount: 8 }) === 0);
const pol = [napoj].concat(Array.from({ length: 9 }, (_, i) => ({ price: [89, 40, 15, 30, 25, 45, 20, 34, 30][i], qty: 1 })));
t('součet položek = účtenka 328 Kč (dřív 338)', pol.reduce((a, it) => a + C.lineAmt(it), 0) === 328, pol.reduce((a, it) => a + C.lineAmt(it), 0));
t('AI: sleva bez řádkové částky se dopočítá', /if \(disc && o\.lineTotal == null && price > 0\) o\.lineTotal = Math\.round\(\(price \* o\.qty - Math\.min\(disc, price \* o\.qty\)\) \* 100\) \/ 100;/.test(rc));
const vsude = [['receipts.js', /const a = \(typeof lineAmt === 'function' \? lineAmt\(it\)/g, 2], ['vozidla.js', /if \(typeof lineAmt === 'function'\) return lineAmt\(it\);/g, 1], ['denik-kniha.js', /typeof lineAmt === 'function' && it \? lineAmt\(it\)/g, 1], ['report-mesicni.js', /const v = typeof lineAmt === 'function' \? lineAmt\(it\)/g, 1], ['temata.js', /typeof lineAmt === 'function' \? lineAmt\(it\)/g, 1], ['projects.js', /typeof lineAmt === 'function' \? lineAmt\(x\)/g, 1]];
vsude.forEach(([f, re, n]) => t('i ' + f + ' počítá přes lineAmt', (R(f, '../js/' + f).match(re) || []).length === n));
console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
