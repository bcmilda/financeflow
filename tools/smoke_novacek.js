// FinanceFlow · smoke_novacek.js
// S31 (v13.27, TODO-421 / audit A9): 🌱 Cesta nováčka, štítek „Sbírám data“ a základ příjmu nováčka.
const fs = require('fs'), path = require('path'), vm = require('vm');
const J = f => fs.readFileSync([path.join(__dirname, f), path.join(__dirname, '..', 'js', f), path.join(__dirname, '..', f), path.join(__dirname, '..', 'data', f)].find(p => fs.existsSync(p)), 'utf8');
let ok = 0, bad = 0; const t = (n, p, x) => { if (p) { ok++; console.log('  ✓ ' + n); } else { bad++; console.log('  ✗ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const fn = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf(') {', i) + 2; if (k < 2 + i) k = src.indexOf('{', i); const z = i; for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(z, k + 1); };
const O = J('onboarding.js'), P = J('projects.js'), DNES = new Date(2026, 11, 28);
const el = {}, ls = {};
const c = { console, S: { curMonth: 11, curYear: 2026 }, viewingUid: null, _settings: {}, escHtml: x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
  localStorage: { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = v; } }, document: { getElementById: id => el[id] || (el[id] = { innerHTML: '', style: {} }) },
  isTransferTx: x => !!x.transferId, txCZK: x => x.amount, pruvodceKapitola() {}, showToast() {}, renderPage() {}, save() { c.ulozeno = (c.ulozeno || 0) + 1; } };
c.window = c; c.getData = () => c.S; c.incSum = l => l.filter(x => x.type === 'income' && !x.transferId && !x.splitParent && !x.isBalancing).reduce((a, x) => a + x.amount, 0);
c.getTx = (m, y, D) => D.transactions.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) - 1 === m);
vm.createContext(c); vm.runInContext(O + '\n' + ['catVahaPrijmu', 'prijemOkno', 'computeBaseIncome'].map(n => fn(P, n)).join('\n'), c);
const D0 = () => ({ curMonth: 11, curYear: 2026, transactions: [], wallets: [{ id: 'w', balance: 0 }], receipts: [], categories: [{ id: 'vyp', name: 'Výplata "A"', type: 'income', stable: true }, { id: 'a', name: 'Jídlo', type: 'expense' }] });
const prij = (d, a, o) => Object.assign({ id: d, type: 'income', amount: a, date: d, catId: 'vyp' }, o), vyd = d => ({ id: 'v' + d, type: 'expense', amount: 500, date: d, catId: 'a' });

console.log('── základ příjmu ──');
const zaklad = tx => { const D = D0(); D.transactions = tx; c.S = D; return c.computeBaseIncome(D); };
t('výplata 42 000 za jediný ukončený měsíc → 42 000 (dřív 14 000)', zaklad([prij('2026-11-10', 42000)]) === 42000);
t('dva měsíce 42 000 a 40 000 → 41 000', zaklad([prij('2026-10-10', 42000), prij('2026-11-10', 40000)]) === 41000);
t('úplně první měsíc → skutečně přijatý příjem', zaklad([prij('2026-12-10', 42000)]) === 42000);
t('zavedený uživatel: průměr 3 měsíců beze změny', zaklad(['06', '07', '08', '09', '10', '11'].map((m, i) => prij('2026-' + m + '-10', 30000 + i * 1000))) === 34000);
t('ztráta práce: měsíc bez příjmu se počítá jako nula (průměr klesne)', zaklad([prij('2026-05-10', 30000), prij('2026-09-10', 30000), prij('2026-10-10', 30000)]) === 20000);
t('první měsíc s příjmem přesunem z jiného účtu se nepočítá', zaklad([prij('2026-09-10', 9000, { transferId: 'x' }), prij('2026-11-10', 42000)]) === 42000);
t('bez příjmu → 0', zaklad([vyd('2026-11-01')]) === 0);

console.log('── sběr dat a štítek ──');
const st = tx => c.novacekStav({ transactions: tx }, DNES);
t('běžící měsíc není ukončený', st([vyd('2026-12-01')]).mesicu === 0 && st([vyd('2026-12-01')]).sbira);
let s = st([vyd('2026-11-01'), vyd('2026-11-05'), vyd('2026-12-01')]);
t('listopad + běžící prosinec: 1 měsíc, plná čísla po 31. 1.', s.mesicu === 1 && s.konec.getMonth() === 0 && s.konec.getDate() === 31 && s.zbyva === 34 && s.zapisu === 3, s);
s = st([vyd('2026-10-01'), vyd('2026-11-05')]); t('dva měsíce: chybí jen prosinec, zbývají 3 dny', s.mesicu === 2 && s.zbyva === 3 && s.konec.getMonth() === 11, s);
t('tři ukončené měsíce → konec sbírání', !st([vyd('2026-09-01'), vyd('2026-10-01'), vyd('2026-11-05')]).sbira);
t('přesun ani budoucí platba se nepočítají', st([{ ...vyd('2026-10-01'), transferId: 'x' }, vyd('2027-02-01')]).mesicu === 0);
t('rozdělená účtenka (celek + 3 části) je jeden zápis', st([{ ...vyd('2026-10-01'), splitId: 's', splitParent: true }, ...[1, 2, 3].map(i => ({ ...vyd('2026-10-01'), id: 'c' + i, splitId: 's' }))]).zapisu === 1);
const N = D0(); N.transactions = [prij('2026-11-10', 42000), vyd('2026-11-12')]; c.S = N;
t('štítek u nováčka vede na Cestu', /Sbírám data · 1 ze 3/.test(c.novacekStitek(N, DNES)) && /showPage\('cesta'\)/.test(c.novacekStitek(N, DNES)));
c.viewingUid = 'p'; t('u partnera žádný štítek ani pruh', c.novacekStitek(N, DNES) === '' && c.novacekPruhHTML(N, DNES) === ''); c.viewingUid = null;
t('štítky jsou na skóre, v reportu i u finančního zdraví', /novacekStitek\(D\)/.test(J('premium.js')) && /novacekReportHTML\(\)/.test(P) && /Celkové finanční zdraví \$\{typeof novacekStitek/.test(P));

console.log('── kroky ──');
let k = c.novacekKroky(N, DNES);
t('šest kroků, peněženka bez zůstatku ještě není hotová', k.length === 6 && !k[0].done && k[1].done, k.map(x => x.done));
t('pruh ukazuje krok a co je další', /krok 2 ze 6/.test(c.novacekPruhHTML(N, DNES)) && /Další: Peněženky/.test(c.novacekPruhHTML(N, DNES)));
t('hlavní příjem jde označit jedním klepnutím', /novacekOznacHlavni\('vyp'\)/.test(k[2].go)); c.novacekOznacHlavni('vyp');
t('po označení je krok hotový a uloží se', c.novacekKroky(N, DNES)[2].done && c.ulozeno === 1);
c.renderCesta(DNES); const h = el.cestaContent.innerHTML;
t('stránka: sběr dat, kroky, co appka umí, doladění', ['Sběr dat', 'KROKY · 2 ZE 6', 'CO UŽ APPKA Z TVÝCH DAT UMÍ', 'DOLADĚNÍ', 'předběžně'].every(x => h.includes(x)));
t('uvozovky v názvu kategorie stránku nerozbijí', !/Výplata "A"/.test(h) && /Výplata &quot;A&quot;/.test(h));
t('zbylé úkoly z karty Začínáme se neztratily', ['pravidelné platby', 'den výplaty', 'nedotknutelnou rezervu', 'půjčku nebo hypotéku', 'charakter výdajů', 'stabilitu u příjmových', 'složení domácnosti', 'úvodní nastavení'].every(x => h.includes(x)));
N.categories.push({ id: 'bri', name: 'Brigáda', type: 'income' }); N.transactions.push(prij('2026-11-20', 900, { catId: 'bri' })); c.renderCesta(DNES);
t('stabilita příjmů hlásí vlastní kategorii bez nastavení', /chybí u „Brigáda“/.test(el.cestaContent.innerHTML));
c.S = { ...D0(), transactions: ['07', '08', '09', '10', '11'].map(m => vyd('2026-' + m + '-01')) }; c.novacekMenu(); c.renderCesta(DNES);
t('zavedený uživatel: v menu není, stránka řekne, že dat je dost', el.navCesta.style.display === 'none' && /Dat už je dost/.test(el.cestaContent.innerHTML));
ls.ff_onboardHide2 = '1'; t('kdo starou kartu skryl, nový pruh nevidí', c.novacekPruhHTML(N, DNES) === '');
t('směs ořechů je mezi druhy a má kód COICOP', (() => { const x = JSON.parse(J('taxonomie.json').length ? J('taxonomie.json') : '{}'); let r = false; JSON.stringify(x, (kk, v) => { if (v && v.id === 'orechy-susene') r = v.nazvy.includes('směs ořechů') && !!v.c5['směs ořechů']; return v; }); return r; })());
console.log(`\n${ok} ✓  ${bad} ✗`); process.exit(bad ? 1 : 0);
