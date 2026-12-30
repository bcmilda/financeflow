// FinanceFlow · smoke test · v12.98 · TODO-409 / ADR-306: 🎟️ sleva na celý nákup jako samostatný řádek + 1+1
//  cesta: Analýza účtenek → účtenka → ✎ · 💸 Slevy · Transakce (části účtenky podle kategorií)
const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0;
const t = (n, p, x) => { if (p) { ok++; console.log('  ✅ ' + n); } else { bad++; console.log('  ❌ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 300))); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, k = src.indexOf('{', i);
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };
const radek = (src, z) => { const i = src.indexOf(z); if (i < 0) throw new Error('chybí ' + z); return src.slice(i, src.indexOf('\n', i)); };
const RC = R('receipts.js', '../js/receipts.js');
const c = { S: {}, Math, JSON, Object, Array, String, Number, Set, Map, isFinite, parseFloat, viewingUid: null };
c.txCZK = x => x.amount || 0;
c.window = c; vm.createContext(c);
vm.runInContext(R('helpers.js', '../js/helpers.js'), c);
vm.runInContext(['RCPT_CAST_POLE', 'RCPT_CAST_START', '_rcptKc2', '_rcptItKc', 'RCPT_SLEVA_NAKUP_RE', 'RCPT_JEDNA_PLUS_RE'].map(n => radek(RC, 'const ' + n + ' ')).join('\n') + '\n'
  + ['lineAmt', 'rpJeZaloha', 'rcptJeZaokrouhleni', 'rcptJeSlevaNakup', 'receiptSlevaNakup', 'rcptJednaPlusJedna', 'receiptSavings',
     '_rcptHash', 'rcptCastiTx', 'rcptJeRozdelitelna', 'rcptRozdelTx'].map(n => vyber(RC, n)).join('\n'), c);

console.log('── 🎟️ co je sleva na celý nákup ──');
const r = n => ({ name: n, price: -100, qty: 1, lineTotal: -100 });
t('„Sleva na nákup“, „Kupón 100 Kč“, „Body Penny“, „Sleva nad 1 500 Kč“ = sleva na nákup',
  ['Sleva na nákup', 'Kupón 100 Kč', 'Body Penny', 'Sleva nad 1 500 Kč', 'Voucher'].every(n => c.rcptJeSlevaNakup(r(n))));
t('NEGATIVNÍ: vratná láhev, zaokrouhlení, „Sleva 1+1“ ani kladná položka nejsou', !c.rcptJeSlevaNakup(r('Záloha láhev')) && !c.rcptJeSlevaNakup({ name: 'Zaokrouhlení', price: -0.4, lineTotal: -0.4 })
  && !c.rcptJeSlevaNakup(r('Sleva 1+1')) && !c.rcptJeSlevaNakup({ name: 'Sleva na nákup', price: 50, lineTotal: 50 }));
t('ruční příznak _slevaNakup přebije název', c.rcptJeSlevaNakup({ name: 'Oprava', price: -30, lineTotal: -30, _slevaNakup: true }) && !c.rcptJeSlevaNakup({ name: 'Kupón', price: -30, lineTotal: -30, _slevaNakup: false }));
const U = { items: [{ name: 'Mléko', price: 25, qty: 2, lineTotal: 45, discount: 5 }, { name: 'Kupón Penny', price: -100, qty: 1, lineTotal: -100 }] };
t('ušetřeno = sleva u položky 5 + kupón 100', c.receiptSlevaNakup(U) === 100 && c.receiptSavings(U) === 105);

console.log('\n── 1+1 → 50 % na oba kusy ──');
let u = { items: [{ name: 'Kofila 42g', price: 10.9, qty: 1, lineTotal: 10.9 }, { name: 'Kofila 42g', price: 0, qty: 1, lineTotal: 0 }] };
t('druhý kus za 0 Kč → oba 5,45 Kč, sleva 5,45 u každého', c.rcptJednaPlusJedna(u) === 1 && u.items.every(x => x.lineTotal === 5.45 && x.discount === 5.45 && x.price === 10.9), u.items);
u = { items: [{ name: 'Jogurt', price: 19.9, qty: 1, lineTotal: 19.9 }, { name: 'Jogurt', price: 19.9, qty: 1, lineTotal: 19.9 }, { name: 'Sleva 1+1', price: -19.9, qty: 1, lineTotal: -19.9 }] };
c.rcptJednaPlusJedna(u);
t('řádek „Sleva 1+1“ zmizí a oba jogurty mají 9,95 Kč', u.items.length === 2 && u.items.every(x => x.lineTotal === 9.95), u.items);
u = { items: [{ name: 'Pivo', price: 24.9, qty: 2, lineTotal: 49.8 }, { name: 'Druhý za 0 Kč', price: -24.9, qty: 1, lineTotal: -24.9 }] };
c.rcptJednaPlusJedna(u);
t('jeden řádek 2 × 24,90 + „Druhý za 0“ → řádek 24,90 se slevou 24,90', u.items.length === 1 && u.items[0].lineTotal === 24.9 && u.items[0].discount === 24.9, u.items);
u = { items: [{ name: 'Rohlík', price: 3.5, qty: 1, lineTotal: 3.5 }, { name: 'Chléb', price: 0, qty: 1, lineTotal: 0 }] };
t('NEGATIVNÍ: různé výrobky se nespojí', c.rcptJednaPlusJedna(u) === 0 && u.items[0].lineTotal === 3.5);

console.log('\n── do kategorií poměrem (ne do největší) ──');
const pol = (name, kc, cat) => ({ name, price: kc, qty: 1, lineTotal: kc, itemCatId: cat, itemSubcat: '' });
const tx = { id: 9, type: 'expense', name: 'Penny', amount: 900, amt: 900, date: '2026-12-08', wallet: 'w', catId: 'jidlo', category: 'jidlo', receiptAddedAt: 5,
  receiptItems: [pol('Potraviny', 600, 'jidlo'), pol('Drogerie', 400, 'drog'), { name: 'Kupón 100 Kč', price: -100, qty: 1, lineTotal: -100 }] };
c.S = { transactions: [tx] };
c.rcptRozdelTx(c.S, tx);
const casti = c.S.transactions.filter(x => x.rcptCast);
const kc = id => (casti.find(x => x.catId === id) || {}).amount;
t('zaplaceno 900: potraviny 540, drogerie 360 (kupón poměrem 60 % / 40 %)', kc('jidlo') === 540 && kc('drog') === 360, casti.map(x => [x.catId, x.amount]));
t('kupón zůstane u účtenky (v položkách části), nemá vlastní kategorii', casti.length === 2 && casti.some(x => (x.receiptItems || []).some(i => /Kupón/.test(i.name))));

console.log('\n── editor a Slevy ──');
t('editor: tlačítko 🎟️ Sleva na nákup u rozdílu', /onclick="rpPridejSlevuNakup\(\)"/.test(RC));
t('uložení účtenky rozloží 1+1', /rcptJednaPlusJedna\(r\);   \/\/ v12\.98/.test(RC));
t('💸 Slevy: řádek „Kupóny a slevy na nákup“', /Kupóny a slevy na nákup<\/b>/.test(RC));

console.log(`\n${ok} ✓  ${bad} ✗`);
process.exit(bad ? 1 : 0);
