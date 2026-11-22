// FinanceFlow · smoke test · v12.66 (S29) · Milan 22. 11.: „dvě různé hlášky u duplikátu – nevím, kterou smazat“
// a „některé transakce nejde swipnout → Upravit“. Negativní kontrola: na v12.65 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const du = R('duplicates.js', '../js/duplicates.js'), ui = R('ui.js', '../js/ui.js');
try {
  const txs = [{ id: 'A', name: 'RADEGASTOVA CHALUPA', amount: 927, date: '2026-11-06' }, { id: 'B', name: 'RADEGASTOVA CHALUPA', amount: 927, date: '2026-11-06' }];
  const rc = { store: 'RADEGASTOVA CHALUPA', date: '2026-11-06', total: 927 };
  const C = { viewingUid: null, getData: () => ({ transactions: txs }), fmtP: x => String(x), _dupMap: {}, save() {}, renderTx() {}, dupVseObnov() {}, showToast() {},
    txChranenaUctenkou: t => t.id === 'A' ? { r: rc } : null, dupUctenkaPro: t => ({ r: rc, kopie: true }), txChranenaHlaska: t => { C.zamek = (C.zamek || 0) + 1; return t.id === 'A'; },
    txSmazSUctenkou: t => { C.smazano = t.id; return true; }, confirm: m => { C.text = m; return true; }, String, Date, isNaN };
  vm.createContext(C); vm.runInContext(grab(du, 'dupDen') + grab(du, 'dupMerge'), C);
  C.dupMerge('B', 'A');   // „Smazat duplikát“ u chráněné A
  t('klepnutí u chráněné → smaže se kopie B, žádná 🔒 slepá ulička', C.smazano === 'B', { smazano: C.smazano });
  t('hláška říká, co se smaže a co zůstane, a proč', /🗑 SMAŽE SE: druhá transakce/.test(C.text) && /✅ ZŮSTANE:/.test(C.text) && /Výsledek: jedna transakce a jedna účtenka\./.test(C.text) && /naskenované dvakrát/.test(C.text), C.text);
  t('datum česky (6. 11. 2026)', /6\. 11\. 2026/.test(C.text));
  C.smazano = null; C.dupMerge('A', 'B');
  t('klepnutí u kopie → smaže se kopie bez prohození', C.smazano === 'B' && /🗑 SMAŽE SE: tato transakce/.test(C.text));
} catch (e) { bad++; console.log('❌ dupMerge:', e.message); }
t('🔒 hláška: „aplikace nesmaže“, kterou smazat, co udělá OK / Zrušit', /Tuhle transakci aplikace nesmaže/.test(du) && /Smaž tu DRUHOU transakci/.test(du) && /Zrušit = nic nedělat/.test(du));
t('swipe → Upravit má každá upravitelná transakce (i rozdělená účtenka)', /const _swipeUpr = !ro && !isVirtualTransfer && \(!isSplitParent \|\| !!t\.rcptSplit\);/.test(ui) && /const _swipeRow = _coarse && _swipeUpr;/.test(ui));
t('swipe otevře úpravu přes editTx (účtenka → editor účtenky)', /const _swipeBtn = \(vel\) => `<button onclick="event\.stopPropagation\(\);editTx\('\$\{t\.id\}'\)"/.test(ui) && (ui.match(/\$\{_swipeBtn\('/g) || []).length === 2);
console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
