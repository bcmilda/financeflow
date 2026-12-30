// FinanceFlow · smoke test · v12.71 (S30) · Milan 24. 11.: typ platby hromadně u starších účtenek,
// sójové kostky → Luštěniny (Druh i taxonomie), Druh nabízí štítky ČSÚ. Negativní kontrola: na v12.70 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const rc = R('receipts.js', '../js/receipts.js');

// 1) Typ platby hromadně
try {
  const D = {
    receipts: [{ addedAt: 1 }, { addedAt: 2, payType: 'cash' }, { addedAt: 3 }],
    transactions: [
      { id: 'a', receiptAddedAt: 1 },                                         // účtenka bez typu
      { id: 'b', receiptAddedAt: 2, payType: 'cash' },                       // ručně nastavená hotovost
      { id: 'c', receiptAddedAt: 3, splitParent: true, rcptSplit: true, splitId: 's3' },
      { id: 'c1', rcptCast: true, splitId: 's3' }, { id: 'c2', rcptCast: true, splitId: 's3' },
      { id: 'x', amount: 50 },                                               // obyčejná transakce – nesahat
    ],
  };
  const C = {}; vm.createContext(C);
  vm.runInContext(grab(rc, 'rcptBezTypuPlatby') + grab(rc, 'rcptTypPlatbyNastavVse') + 'this.bez = rcptBezTypuPlatby; this.f = rcptTypPlatbyNastavVse;', C);
  t('bez typu: 2 účtenky (části se nepočítají, hotovost ano má)', C.bez(D).length === 2, C.bez(D).map(x => x.id));
  const n = C.f(D, 'card'), T = id => D.transactions.find(x => x.id === id);
  t('nastaveno u 2 účtenek', n === 2);
  t('karta u transakce, rozdělené platby i jejích částí', T('a').payType === 'card' && T('c').payType === 'card' && T('c1').payType === 'card' && T('c2').payType === 'card');
  t('ručně nastavená hotovost zůstala', T('b').payType === 'cash' && D.receipts[1].payType === 'cash');
  t('obyčejná transakce bez účtenky se nezměnila', T('x').payType === undefined);
  t('i samotné účtenky dostaly kartu (editor ji pak ukáže)', D.receipts[0].payType === 'card' && D.receipts[2].payType === 'card');
  t('podruhé už nic nechybí', C.bez(D).length === 0 && C.f(D, 'card') === 0);
} catch (e) { bad++; console.log('❌ typ platby hromadně:', e.message); }
t('Historie účtenek: modrý řádek s výběrem a tlačítkem', /html \+= rcptTypPlatbyHromadneHTML\(S\);/.test(rc) && /onclick="rcptTypPlatbyHromadne\(document\.getElementById\('rcptTypHrom'\)\.value\)"/.test(rc));

// 2) Sójové kostky → Luštěniny
try {
  const pg = JSON.parse(R('product-groups.json', '../data/product-groups.json'));
  const C = { normName: s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() };
  vm.createContext(C);
  const pd = R('product-db.js', '../js/product-db.js');
  vm.runInContext('let _productDB = null, _pgKeysSorted = null;\n' + grab(pd, '_pgNorm') + grab(pd, 'productGroupLookup') + 'this.set = j => { _productDB = j; _pgKeysSorted = Object.keys(j.keywords).sort((a, b) => b.length - a.length); }; this.f = productGroupLookup;', C);
  C.set(pg);
  const d = x => (C.f(x) || {}).tag;
  t('Druh: SOJOVE KOSTKY 100G → Luštěniny', d('SOJOVE KOSTKY 100G') === 'Luštěniny', d('SOJOVE KOSTKY 100G'));
  t('Druh: SOJ.KOSTKY → Luštěniny', d('SOJ.KOSTKY') === 'Luštěniny', d('SOJ.KOSTKY'));
  t('Druh: sójové maso → Luštěniny', d('Sójové maso') === 'Luštěniny', d('Sójové maso'));
  t('sójová omáčka zůstala jinde', d('SOJOVA OMACKA') !== 'Luštěniny', d('SOJOVA OMACKA'));
} catch (e) { bad++; console.log('❌ druh sója:', e.message); }
try {
  const T = JSON.parse(R('taxonomie.json', '../data/taxonomie.json'));
  const l = T.oblasti.flatMap(o => o.podkategorie).find(p => p.id === 'lusteniny');
  t('taxonomie 1.4: sójové kostky v Luštěninách s kódem ČSÚ', ['1.4','1.5','1.6','1.7','1.8'].includes(T.meta.verze) && l.nazvy.includes('sójové kostky') && l.c5['sójové kostky'] === '01.1.7.6.9');
} catch (e) { bad++; console.log('❌ taxonomie:', e.message); }
t('nová data se stáhnou (nová verze v adrese)', /taxonomie\.json\?v=1\.(5|6|7|8|9)-2026\d{4}/.test(R('taxonomie.js', '../js/taxonomie.js')) && R('product-db.js', '../js/product-db.js').includes("product-groups.json?v=20261124"));
t('Druh nabízí i štítky ČSÚ', /const csuTagy = \(typeof _productDB !== 'undefined' && _productDB && _productDB\.tags\)/.test(rc));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
