// FinanceFlow · smoke test · S30 pokr. · v13.06 A10 filtr peněženky: u platby více způsoby jen podíl peněženky; tlačítko AI kontroly s upozorněním
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const ui = R('ui.js', '../js/ui.js'), pr = R('premium.js', '../js/premium.js');
const grab = (src, n) => { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\n}\n', i) + 2); };
const C = { filtr: '', txCZK: t => t.amount }; C.document = { getElementById: id => id === 'txWalletFilter' ? { value: C.filtr } : null };
vm.createContext(C);
vm.runInContext(['txDalsiPlatby', 'txPodilPenezenky'].map(n => grab(pr, n)).join('\n') + '\n' + ['_txFiltrPenezenka', '_txPodilFiltru', '_txCzkFiltr'].map(n => grab(ui, n)).join('\n')
  .replace(/^function _txCzkFiltr[^\n]*$/m, m => m), C);
if (typeof C._txCzkFiltr !== 'function') vm.runInContext(ui.match(/function _txCzkFiltr\(t, D\) \{[^\n]*\}/)[0], C);
const tx = { amount: 1000, wallet: 'kb', dalsiPlatby: [{ wallet: 'eden', amount: 400 }] };
C.filtr = ''; t('bez filtru celá částka', C._txCzkFiltr(tx) === 1000);
C.filtr = 'eden'; t('filtr Edenred → 400', C._txCzkFiltr(tx) === 400, C._txCzkFiltr(tx));
C.filtr = 'kb'; t('filtr hlavní peněženky → 600', C._txCzkFiltr(tx) === 600, C._txCzkFiltr(tx));
t('obyčejná platba s filtrem beze změny', C._txCzkFiltr({ amount: 250, wallet: 'kb' }) === 250);
t('řádek ukazuje podíl a „z … celkem“, součty seznamu a dne přes podíl', ui.includes('z ${fmtP(_cela)}') && (ui.match(/reduce\(\(a,t\)=>a\+_txCzkFiltr\(t,D\),0\)/g) || []).length === 4);
t('AI kontrola: tlačítko upozorňuje na 1 AI volání', R('ai.js', '../js/ai.js').includes('⚡ spotřebuje 1 AI volání'));
console.log(`smoke_v1306: ${ok} ok, ${bad} chyb`);
process.exit(bad ? 1 : 0);
