// FinanceFlow · smoke test · S30 pokr. · v13.05 rychlá kontrola AI jen tlačítkem, A10 štítek pod částkou + splátka kreditky = přesun,
// Dluhy skryty bez částky, A16 Firebase obaly bez nekonečné smyčky, A17 SMS import kurzem ČNB dne
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
(async () => {
  // ── A16 ──
  const app = R('app.js', '../js/app.js');
  const a = app.indexOf('let _ffFbHlaseno'), b = app.indexOf('// Stubs overridden', a);
  const W = { showToast: m => { W._t = m; } }; W.window = W; vm.createContext(W);
  vm.runInContext(app.slice(a, b) + ';window._ref=_ref;window._get=_get;window._update=_update;', W);
  let chyba = ''; try { W._ref({}, 'x'); } catch (e) { chyba = e.message; }
  t('A16: bez Firebase srozumitelná chyba, ne nekonečná smyčka', /Firebase se nenačetlo/.test(chyba) && /Firebase/.test(W._t || ''), chyba);
  t('A16: _update bez Firebase nic neudělá', (await W._update({}, {})) === undefined);
  W._ref = (d, p) => 'REF:' + p; t('A16: s Firebase volá skutečnou funkci', vm.runInContext('_ref(0,"a/b")', W) === 'REF:a/b');
  // ── A17 ──
  const sms = R('sms-import.js', '../js/sms-import.js');
  const i = sms.indexOf('async function smsImportSelected'), fn = sms.slice(i, sms.indexOf('\n}\n', i) + 2);
  const C = { viewingUid: null, S: { transactions: [] }, _smsSelected: new Set([0]), genTxId: () => 1, save: () => {}, alert: () => {},
    _smsResults: [{ type: 'expense', amount: 20, currency: 'EUR', date: '2026-12-01', bank: 'Revolut', merchant: 'Shop' }],
    getData: () => ({}), fxRatesForDate: async d => ({ date: d, rates: { EUR: 24.3 } }),
    document: { getElementById: () => null } };
  vm.createContext(C); vm.runInContext(fn, C);
  try { await C.smsImportSelected(); } catch (e) {}
  const tx = C.S.transactions[0] || {};
  t('A17: SMS v eurech – částka v EUR, Kč kurzem ČNB dne', tx.amount === 20 && tx.currency === 'EUR' && tx.amtCZK === 486 && tx.fxRef === 24.3, tx);
  t('A17: žádný pevný kurz 25 / 23 / 29', !/amt \* 25|amt \* 23|amt \* 29/.test(sms));
  // ── AI tip ──
  const ai = R('ai.js', '../js/ai.js');
  t('Rychlá kontrola: bez klepnutí jen tlačítko', /if\(vynutit !== true\) \{ alertEl\.innerHTML = (zdarma \+ )?_aiTipTlacitkoHTML\(\); return; \}/.test(ai) && ai.includes('onclick="aiProactiveCheck(true)"'));
  // ── Dashboard, Budoucí, Příští měsíc ──
  const pr = R('premium.js', '../js/premium.js');
  t('Dashboard: Dluhy skryty bez částky', pr.includes('Dluhy skryty</div>') && !pr.includes('Dluhy skryty · celkový dluh'));
  const bu = R('budouci.js', '../js/budouci.js');
  t('Budoucí platby: štítek pod částkou', /\(c => c \? `<div style="margin-top:4px;display:flex;justify-content:flex-end">\$\{c\}<\/div>` : ''\)\(budouciPayControl\(item, today\)\)/.test(bu));
  t('Příští měsíc: splátka kreditky mezi přesuny', R('pristi.js', '../js/pristi.js').includes("it.isTransfer || it.source === 'karta') sav.push(row)"));
  console.log(`smoke_v1305: ${ok} ok, ${bad} chyb`);
  process.exit(bad ? 1 : 0);
})();
