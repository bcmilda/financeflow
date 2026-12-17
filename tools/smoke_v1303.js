// FinanceFlow · smoke test · S31 · v13.03 audit A1 (unikátní id při importu + pojistka v synchronizaci), A2 (PIN: Zpět ho nezavře,
// obsah zakrytý), A3 (splátka půjčky 1×, když je k ní šablona Dluh/Splátka), A6 (Sentry bez e-mailu), chat – kratší historie
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const hp = R('helpers.js', '../js/helpers.js'), app = R('app.js', '../js/app.js');
// ── A1 ──
const A = { Date, Math, S: { transactions: [] } }; vm.createContext(A);
const gi = hp.indexOf('let _genTxIdPosledni'); vm.runInContext(hp.slice(gi, hp.indexOf('\n', hp.indexOf('function genTxId', gi)) + 1), A);
const di = app.indexOf('function _dwTxObj'); vm.runInContext(app.slice(di, app.indexOf('\n}\n', di) + 3), A);
const ids = new Set(); for (let i = 0; i < 2000; i++) ids.add(A.genTxId());
t('A1: 2000 id za sebou – všechna různá', ids.size === 2000);
A.S.transactions = [{ id: 5, n: 'a' }, { id: 5, n: 'b' }, { id: 6, n: 'c' }];
const o = vm.runInContext('_dwTxObj()', A);
t('A1: synchronizace – stejné id se nepřepíše, druhá transakce dostane nové', Object.keys(o).length === 3 && o['5'].n === 'a' && A.S.transactions[1].id !== 5, Object.keys(o));
// ── A2 ──
const st = R('settings.js', '../js/settings.js');
t('A2: PIN zakryje obsah a odkryje až po správném PINu', /function openPinVerify\(\) \{[\s\S]{0,120}ffPinZamkni\(\);/.test(st) && /enteredHash === _pin\) \{\s*_pinAttempts = 0;\s*ffPinOdemkni\(\);/.test(st));
t('A2: Zpět okno PINu nezavře', /ffPinOtevreny\(\)\) return hotovo\(\);\s*if \(ffZpetZavriVrchni\(\)\)/.test(hp));
t('A2: PIN hned, ne po 800 ms; zámek už při přihlášení', !/openPinVerify\(\);\s*\}, 800\)/.test(app) && app.includes("localStorage.getItem('ff_pin_hash') && typeof ffPinZamkni === 'function'"));
// ── A3 ──
const bu = R('budouci.js', '../js/budouci.js');
const B = { Date, Math, JSON, console, FREQ_LABELS: { monthly: 'měsíčně' } }; vm.createContext(B);
vm.runInContext(bu.replace(/^\s*Object\.assign\(window[^\n]*$/mg, '') + ';globalThis.F={budouciGetAll};', B);
const D = { sablony: [{ id: 's1', name: 'Splátka: Úvěr', amount: 3150, freq: 'monthly', den: 16, type: 'expense', debtId: 'd1' }],
  debts: [{ id: 'd1', name: 'Úvěr', remaining: 50000, payment: 3150, schedule: [{ date: '2026-12-16', payment: 3150 }, { date: '2027-01-16', payment: 3150 }] },
          { id: 'd2', name: 'Jiný', remaining: 9000, payment: 1000, schedule: [{ date: '2026-12-20', payment: 1000 }] }],
  goals: [], wallets: [], transactions: [], people: [] };
let I = []; try { I = B.F.budouciGetAll(D, 60, '2026-12-10'); } catch (e) { t('A3: budouciGetAll běží', false, e.message); }
const dec = I.filter(i => i.dateStr && i.dateStr.startsWith('2026-12') && /Úvěr/.test(i.name));
t('A3: úvěr se šablonou v prosinci jen 1× (šablona)', dec.length === 1 && dec[0].source === 'sablona', I.map(i => [i.source, i.name, i.dateStr]));
t('A3: půjčka bez šablony zůstane z kalendáře', I.some(i => i.source === 'debt' && /Jiný/.test(i.name)));
// ── A6 + chat ──
t('A6: Sentry bez e-mailu', !/Sentry\.setUser\(\{[^}]*email/.test(app) && !/Sentry\.setUser\(\{[^}]*email/.test(R('firebase.js', '../js/firebase.js')));
t('chat: posílá 6 posledních zpráv', R('ai.js', '../js/ai.js').includes('_aiChatHistory.slice(-6)'));
console.log(`smoke_v1303: ${ok} ok, ${bad} chyb`);
process.exit(bad ? 1 : 0);
