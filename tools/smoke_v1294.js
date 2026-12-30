// FinanceFlow · smoke test · v12.94 · Do výplaty: přesuny do úspor/investic/kreditky + schodek z minulých cyklů,
//  stav s projekcí, uzavřený cyklus v mínusu; Podezřelé: podkategorie; opakovaná platba u přesunu;
//  karta výrobku: druh podle názvu (Kešu → kešu, „ořechy“ → druhy podkategorie)
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

console.log('── Do výplaty: odloženo a schodek z minula ──');
const PR = R('js/projects.js');
const c = { console, Math, Date, String };
vm.createContext(c);
vm.runInContext(`
  var isTransferTx=t=>!!(t&&(t.transferId||t.catId==='transfer'||t.category==='transfer'||/^cat_t_/.test(t.catId||'')));
  var txCZK=t=>t.amount||0;
  var getTxByRange=(a,b,D)=>{const f=new Date(a),to=new Date(b);to.setHours(23,59,59,999);return D.transactions.filter(t=>{const d=new Date(t.date);return d>=f&&d<=to;});};
  var incSum=(x)=>x.filter(t=>t.type==='income'&&!isTransferTx(t)).reduce((a,t)=>a+t.amount,0);
  var expSum=(x)=>x.filter(t=>t.type==='expense'&&!isTransferTx(t)).reduce((a,t)=>a+t.amount,0);
  // výplata 9. dne v měsíci
  var radarPaydayInfo=(D,ref)=>{const r=new Date(ref);r.setHours(0,0,0,0);let y=r.getFullYear(),m=r.getMonth();if(r.getDate()<9)m--;return {lastPayday:new Date(y,m,9),nextPayday:new Date(y,m+1,9)};};
` + vyber(PR, 'radarJeVolna') + vyber(PR, 'radarOdlozeno') + vyber(PR, 'radarPrenosSchodku'), c);
const W = [{ id: 'kb', type: 'account' }, { id: 'hot', type: 'cash' }, { id: 'spor', type: 'savings' }, { id: 'kk', type: 'card' }];
const tx = (id, type, date, amount, o) => Object.assign({ id, type, date, amount, catId: 'cat1', wallet: 'kb' }, o || {});
const par = (id, from, to, date, amount) => [tx(id + 'o', 'expense', date, amount, { wallet: from, transferId: id, catId: 'transfer' }), tx(id + 'i', 'income', date, amount, { wallet: to, transferId: id, catId: 'transfer' })];
let D = { wallets: W, transactions: [
  ...par('p1', 'kb', 'spor', '2026-11-12', 2000),          // do úspor → ubírá
  ...par('p2', 'kk', 'kb', '2026-11-15', 3000),            // z kreditky na účet → přidává
  ...par('p3', 'kb', 'hot', '2026-11-16', 500),            // výběr z bankomatu → neutrální
  tx('a1', 'expense', '2026-11-20', 2200, { catId: 'cat_t_pension' }),   // penzijko (přesun do aktiv) → ubírá
] };
let O = c.radarOdlozeno(D.transactions, D);
t('odloženo: do úspor 2 000 + penzijko 2 200 = 4 200; z kreditky zpět 3 000; bankomat neutrální', O.ven === 4200 && O.zpet === 3000 && O.cisty === 1200, O);
t('NEGATIVNÍ: přesun účet → hotovost sám nic neubírá', c.radarOdlozeno(par('x', 'kb', 'hot', '2026-11-16', 500), D).cisty === 0);
t('vklad do 🎯 cíle (jedna noha přesunu) se počítá jako odloženo', c.radarOdlozeno([tx('g', 'expense', '2026-11-12', 700, { transferId: 'gt', category: 'transfer', catId: 'vt' })], D).cisty === 700);
t('NEGATIVNÍ: noha přesunu na spořáku se nepočítá podruhé', c.radarOdlozeno([par('y', 'kb', 'spor', '2026-11-12', 900)[1]], D).cisty === 0);

D = { wallets: W, transactions: [
  tx('s1', 'income', '2026-09-09', 30000), tx('s2', 'expense', '2026-09-20', 28000),     // září +2 000 (nenese se)
  tx('o1', 'income', '2026-10-09', 30000), tx('o2', 'expense', '2026-10-20', 36500),     // říjen −6 500
  tx('n1', 'income', '2026-11-09', 38000), tx('n2', 'expense', '2026-11-20', 32400),
] };
let PZ = c.radarPrenosSchodku(D, { lastPayday: new Date(2026, 10, 9) });
t('listopad: schodek z října −6 500 se přenese (zářijový přebytek ho nepokryje – nese se jen schodek)', PZ.prenos === -6500, PZ);
D.transactions.push(tx('o0', 'income', '2026-10-15', 7000));   // říjen nakonec +500
t('NEGATIVNÍ: říjen v plusu → žádný schodek', c.radarPrenosSchodku(D, { lastPayday: new Date(2026, 10, 9) }).prenos === 0);
D.transactions.pop();
PZ = c.radarPrenosSchodku(D, { lastPayday: new Date(2026, 11, 9) });
t('prosinec: listopad +5 600 pokryje jen část schodku −6 500 → přenese se −900', PZ.prenos === -900, PZ);
t('NEGATIVNÍ: cyklus bez příjmu = začátek dat (výdaje před první výplatou se nenesou)', c.radarPrenosSchodku({ wallets: W, transactions: [tx('z', 'expense', '2026-10-20', 9000), tx('n', 'income', '2026-11-09', 100)] }, { lastPayday: new Date(2026, 10, 9) }).prenos === 0);
const RP = vyber(PR, 'renderRadarPayday');
t('Volné = příjem − utraceno − známé platby − odloženo + schodek', /const freeVypocet=Math\.round\(incomeBase-cycExp-budTotal-ODL\.cisty\+\(P\.closed\?0:PRENOS\.prenos\)\);/.test(RP));
t('stav 🟡 Pozor, když projekce do výplaty vychází v mínusu nebo jsou peněženky pod Volným', /if\(status==='safe' && !P\.closed && \(\(P\.dayInCycle>=3&&incomeBase>0&&projEnd<0\) \|\| malo\)\) status='warn';/.test(RP) && RP.indexOf("status='warn'") > RP.indexOf('const projEnd='));
t('uzavřený cyklus v mínusu: „uzavřen v mínusu“ a schodek se přenese (bez „Při známých platbách (0 Kč)“)', /uzavřen v mínusu/.test(RP) && /Schodek se přenese do dalšího cyklu/.test(RP) && !/Při známých platbách/.test(RP));
t('rozpis 🧮 a upozornění 💳 z peněženek jsou v kartě', /\$\{rozpis\}/.test(RP) && /Podle peněženek máš na účtech a v hotovosti/.test(RP));

console.log('── Podezřelé: podkategorie ──');
const DU = R('js/duplicates.js');
const d = { console, Math, Date, fmt: x => String(Math.round(x)), S: { uiCfg: {} } }; d.window = d; vm.createContext(d);
vm.runInContext(DU, d);
const tt = (id, date, amount, catId, subcat, name) => ({ id, type: 'expense', date, amount, catId, subcat, name, note: '' });
let P = d.dupPary([tt(1, '2026-11-04', 50, 'cat1', 'Pečivo', 'A'), tt(2, '2026-11-04', 50, 'cat1', 'Ovoce', 'B')]);
t('stejná částka a den, jiná podkategorie → 85 % 🟠 a vysvětlení', P.length === 1 && P[0].score === 0.85 && d.dupSemafor(P[0].score).ikona === '🟠' && /jiná podkategorie \(Pečivo \/ Ovoce\)/.test(P[0].reason), P);
P = d.dupPary([tt(1, '2026-11-09', 1000, 'cat1', 'Ovoce', 'A'), tt(2, '2026-11-10', 1010, 'cat1', 'ovoce ', 'B')]);
t('stejná podkategorie (bez ohledu na velikost písmen) → +5 bodů (75 → 80 %)', P.length === 1 && P[0].score === 0.8 && /stejná podkategorie/.test(P[0].reason), P);
P = d.dupPary([tt(1, '2026-11-04', 215, 'cat1', 'Maso', 'A'), tt(2, '2026-11-04', 215, 'cat1', '', 'B')]);
t('NEGATIVNÍ: podkategorie jen u jedné platby → beze změny (100 %)', P.length === 1 && P[0].score === 1, P);

console.log('── Opakovaná platba u přesunu ──');
const DB = R('js/debts.js');
const e = { console, Math, Date, String, parseInt, uid: () => 'u1', ffKonecMinulehoMesice: () => '2026-11-30' }; vm.createContext(e);
vm.runInContext(vyber(DB, 'txOpakSablona'), e);
let s = e.txOpakSablona({ type: 'transfer', name: 'DIP Adam', amount: 500, date: '2026-12-04', walletId: 'kb', walletTo: 'dip' }, 'monthly', '2026-12-04');
t('přesun → šablona typu transfer s oběma peněženkami (měsíčně, tenhle měsíc zapsaný)', s && s.type === 'transfer' && s.wallet === 'kb' && s.walletTo === 'dip' && s.posledniZapis === '2026-12', s);
s = e.txOpakSablona({ type: 'expense', name: 'Penzijko', amount: 1000, date: '2026-12-04', walletId: 'kb', catId: 'cat_t_pension', subcat: 'Doplňkové penzijní spoření' }, 'monthly', '2026-12-04');
t('investice / spoření (výdaj v kategorii přesunu) → šablona s kategorií a podkategorií', s && s.catId === 'cat_t_pension' && s.subcat === 'Doplňkové penzijní spoření' && s.walletTo === null, s);
t('NEGATIVNÍ: přesun bez cílové peněženky → nic', e.txOpakSablona({ type: 'transfer', name: 'X', amount: 5, date: '2026-12-04', walletId: 'kb' }, 'monthly') === null);
t('pole 🔁 Opakovaná platba se ukáže i u Přesunu a uložení přesunu i investice šablonu založí', /type==='transfer'\)\?'block':'none'/.test(DB) && /txOpakZaloz\(\{ type:'transfer', name:txName/.test(DB) && /txOpakZaloz\(Object\.assign\(\{\}, aObj/.test(DB));

console.log('── Karta výrobku: druh ──');
const TX = R('js/taxonomie.js'), EA = R('js/ean-sken.js');
const f = { console, Math, String, Object }; vm.createContext(f);
vm.runInContext((TX.match(/function _taxNorm\([\s\S]*?\n}\n/) || [''])[0] + vyber(TX, 'taxPostavIndex') + vyber(EA, 'eanDruhNorm') + vyber(EA, 'eanDruhNavrhy') + vyber(EA, 'eanDruhZNazvu'), f);
const seznam = Object.values(f.taxPostavIndex(JSON.parse(R('data/taxonomie.json'))));
let r = f.eanDruhNavrhy('Ořechy', seznam, 'Cashews Asian style Kešu Asia style 125g Slay C');
t('„Ořechy“ + účtenka „Kešu Asia style“ → první návrh kešu', r.navrhy[0] && r.navrhy[0].nazev === 'kešu', r.navrhy.map(z => z.nazev));
r = f.eanDruhNavrhy('Ořechy', seznam);
t('„Ořechy“ bez účtenky → nabídne i druhy podkategorie (mandle, kešu)', ['vlašské ořechy', 'lískové ořechy'].every(n => r.navrhy.some(z => z.nazev === n)) && r.navrhy.some(z => z.nazev === 'kešu' || z.nazev === 'mandle'), r.navrhy.map(z => z.nazev));
t('prázdné pole: návrh z názvu „Kešu Asia style 125g Slay C“ → kešu', (f.eanDruhZNazvu('Kešu Asia style 125g Slay C', seznam)[0] || {}).nazev === 'kešu', f.eanDruhZNazvu('Kešu Asia style 125g Slay C', seznam).map(z => z.nazev));
t('NEGATIVNÍ: název bez známého druhu → žádný návrh', f.eanDruhZNazvu('Asia style 125g Slay C', seznam).length === 0, f.eanDruhZNazvu('Asia style 125g Slay C', seznam).map(z => z.nazev));
t('přesný druh „kešu“ → bez varování', !!f.eanDruhNavrhy('kešu', seznam).presne);
t('formulář: druh se zkontroluje hned po otevření i při psaní názvu', /eanKartaDruhKontrola\(\);   \/\/ v12\.94/.test(EA) && /value="\$\{escHtml\(moje \|\| \(nalez \? eanNazevVyrobku\(p, ean\) : ''\)\)\}" oninput="eanKartaDruhKontrola\(\)"/.test(EA));

console.log(`\n${ok} ✅ / ${bad} ❌`);
process.exit(bad ? 1 : 0);
