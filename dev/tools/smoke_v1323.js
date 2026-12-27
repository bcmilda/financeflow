// FinanceFlow · v13.23 · smoke_v1323.js · 2026-12-23
//  Přesuny a rozdělené účtenky se nepočítají do příjmů a výdajů (Milan: „tak velké příjmy ani výdaje nemám“).
const fs = require('fs'), path = require('path'), vm = require('vm');
const cti = n => fs.readFileSync([path.join(__dirname, n), path.join(__dirname, '../js/' + n)].find(f => fs.existsSync(f)), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const kal = cti('kalendar.js'), hlp = cti('helpers.js'), prj = cti('projects.js'), st = cti('stats.js'), tr = cti('transactions.js'), ui = cti('ui.js'), ai = cti('ai.js');
const fce = (src, jm) => { const i = src.indexOf('function ' + jm + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } };
const radek = (src, zac) => src.slice(src.indexOf(zac), src.indexOf('\n', src.indexOf(zac)));
const S = { curMonth: 11, curYear: 2026, transactions: [], calNotes: {}, categories: [] };
const ctx = { console, Math, Object, Set, Date, S, window: {}, getData: () => S, fmt: n => String(Math.round(n)), fmtB: n => Math.round(n) + ' Kč', kalKratce: n => String(Math.round(n)), kalVelikost: () => '1rem',
  _calNote: () => null, txCZK: x => x.amtCZK != null ? x.amtCZK : x.amount, getTx: () => S.transactions };
vm.createContext(ctx);
vm.runInContext([radek(hlp, 'const isTransferTx=').replace('const', 'var'), radek(hlp, 'const incSum=').replace('const', 'var'), radek(hlp, 'const txDoSouctu=').replace('const', 'var'), radek(hlp, 'const expSum=').replace('const', 'var'),
  fce(kal, 'kalRadek'), fce(kal, '_renderKalFinance'), fce(kal, '_weeklyStatsHTML'), fce(prj, 'getProjectTxs'), fce(prj, 'projPocita'), fce(prj, 'projCasti')].join('\n'), ctx);
const tx = (id, type, amount, den, o) => Object.assign({ id, type, amount, date: `2026-12-${String(den).padStart(2, '0')}` }, o);
S.transactions = [tx('v', 'income', 42500, 10)];
for (let i = 0; i < 9; i++) ['expense', 'income'].forEach(ty => S.transactions.push(tx('p' + i + ty, ty, 195.76, 10, { amtCZK: 4794.16, transferId: 'T' + i, category: 'transfer' })));
S.transactions.push(tx('r0', 'expense', 1000, 11, { splitId: 's', splitParent: true, projectId: 'x', catId: 'a' }), tx('r1', 'expense', 700, 11, { splitId: 's', projectId: 'x', catId: 'a' }), tx('r2', 'expense', 300, 11, { splitId: 's', projectId: 'x', catId: 'b' }),
  tx('b', 'income', 999, 12, { isBalancing: true }));
const h = ctx._renderKalFinance(S, 11, 2026), txt = h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
t('Milanův případ: 9 přesunů 195,76 € nezvedne příjmy ani výdaje', /Příjmy \+42500 Kč/.test(txt) && /Výdaje -1000 Kč/.test(txt) && /Saldo \+41500 Kč/.test(txt), txt.slice(0, 120));
const den = d => { const a = h.indexOf(`showKalendarDay(${d},`); return h.slice(a, h.indexOf('showKalendarDay(', a + 20)).replace(/^[^>]*>/, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); };
t('den 10: jen výplata, bez ▲▼', /\b1 \+42500/.test(den(10)) && !/▲/.test(den(10)), den(10));
t('den 11: rozdělená účtenka jednou (−1000, 1 řádek)', /11 1 -1000/.test(den(11)), den(11));
t('týdenní přehled počítá řádky, ne nohy přesunů', /Celkem měsíc 2 transakcí/.test(txt), txt.match(/Celkem měsíc.{0,30}/));
const P = ctx.getProjectTxs('x', S);
t('projekt: rozdělená účtenka jednou, kategorie podle částí', P.length === 1 && P[0].id === 'r0' && ctx.projCasti(P[0], S).map(x => x.id).join() === 'r1,r2');
t('projekt: přesun není útrata', !ctx.projPocita({ transferId: 'T' }) && ctx.projPocita({ id: 1 }));
console.log('── stejné pravidlo i jinde ──');
t('Statistiky: minulý rok a „za vše“ bez přesunů', (st.match(/&&!t\.splitParent&&!t\.isBalancing&&!isTransferTx\(t\)\)\.reduce/g) || []).length === 3);
t('Sezonalita a Tempo útraty bez přesunů', (tr.match(/!isTransferTx\(t\)\)\.forEach/g) || []).length >= 3 && !/filter\(t=>t\.type==='expense'&&!t\.isBalancing\)\.forEach/.test(tr));
t('Radar: denní graf bez přesunů', /!t\.splitParent && !isTransferTx\(t\)\) dailyExp\[d\]\+=/.test(prj));
t('Dashboard: „Ostatní“ v mapě výdajů bez přesunů', /!t\.splitParent&&!isTransferTx\(t\)&&!knownCatIds\.has\(t\.catId\)/.test(ui));
t('AI rádce bere projekty stejně', /getProjectTxs\(p\.id, D\)/.test(ai));
t('detail dne: přesun jednou, na konci a bez znaménka', /const radky = txs\.filter\(t => kalRadek\(t\)/.test(kal) && /nepočítá se do příjmů ani výdajů/.test(kal));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
