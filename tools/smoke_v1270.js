// FinanceFlow · smoke test · v12.70 (S30) · Milan 23. 11.: datum a typ platby v editoru účtenky, zaokrouhlení
// jako položka, mezisoučet skupiny po opravě ceny, našeptávač, duplicita tankování se slevou, Vozidla po měsících
// a úprava příspěvků na cestu. Negativní kontrola: na v12.69 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const rc = R('receipts.js', '../js/receipts.js'), dp = R('duplicates.js', '../js/duplicates.js'), vz = R('vozidla.js', '../js/vozidla.js'), css = R('styles.css', '../css/styles.css');

// 1) Datum, zaokrouhlení, kategorie zaokrouhlení
try {
  const C = { fmtP: x => String(x) }; vm.createContext(C);
  vm.runInContext(['lineAmt', 'rcptDatumPlatne', 'rcptJeZaokrouhleni', 'rcptZaokrRozdil', 'rcptZaokrKat'].map(n => grab(rc, n)).join('') + 'this.f = { rcptDatumPlatne, rcptZaokrRozdil, rcptZaokrKat };', C);
  const f = C.f;
  t('datum: prázdné / nesmyslné neprojde, skutečné projde', !f.rcptDatumPlatne('') && !f.rcptDatumPlatne(null) && !f.rcptDatumPlatne('2026-02-30') && f.rcptDatumPlatne('2026-08-12'));
  const mol = { printedTotal: 998, items: [{ name: 'EVO 95', price: 40.9, qty: 25, discount: 25, lineTotal: 997.5 }] };
  t('MOL: zaplaceno 998, položky 997,50 → zaokrouhlení +0,50', f.rcptZaokrRozdil(mol) === 0.5, f.rcptZaokrRozdil(mol));
  const groh = { printedTotal: 218, items: [{ name: 'Mléč.výr', price: 218.4, qty: 1 }] };
  t('dolů: zaplaceno 218, položky 218,40 → −0,40', f.rcptZaokrRozdil(groh) === -0.4, f.rcptZaokrRozdil(groh));
  t('účtenka už s položkou Zaokrouhlení → nic nenabízet', f.rcptZaokrRozdil({ printedTotal: 998, items: mol.items.concat([{ name: 'Zaokrouhleni', price: 0.5, qty: 1, lineTotal: 0.5 }]) }) === null);
  t('rozdíl 1,50 Kč není zaokrouhlení', f.rcptZaokrRozdil({ printedTotal: 999, items: mol.items }) === null);
  t('ruční účtenka bez natištěné částky → nic', f.rcptZaokrRozdil({ items: mol.items }) === null);
  t('zvolená částka (zámek) má přednost před natištěnou', f.rcptZaokrRozdil({ printedTotal: 311.41, total: 311, _totalLocked: true, items: [{ name: 'x', price: 311.41, qty: 1 }] }) === -0.41);
  const k = f.rcptZaokrKat({ categories: [{ id: 'cat42', name: 'Poplatky', type: 'expense', subs: ['Kolky', 'Zaokrouhlení ceny na celé koruny'] }] });
  t('zaokrouhlení jde do Poplatky › tvoje podkategorie se „zaokrouhl…“', k.catId === 'cat42' && /Zaokrouhlení ceny/.test(k.subcat), k);
} catch (e) { bad++; console.log('❌ zaokrouhlení:', e.message); }
t('Zaokrouhlení se nepočítá do porovnání cen (obecný název)', /'zaokrouhleni','zaokrouhleni ceny'/.test(rc));
t('nabídka zaokrouhlení v kontrole účtenky s tlačítkem', /onclick="rpPridejZaokrouhleni\(\)">➕ Přidat Zaokrouhlení/.test(rc));

// 2) Uložení bez data, typ platby
t('rpSave: bez platného data se neuloží', /function rpSave\(\)[\s\S]{0,700}if\(!rcptDatumPlatne\(r\.date\)\)[\s\S]{0,500}return;/.test(rc));
t('editor: červené pole a věta, když datum chybí', /id="rp_date_warn"/.test(rc) && /function rpCheckFutureDate\(\)[\s\S]{0,400}rp_date_warn/.test(rc));
t('typ platby v editoru, do nové transakce i při úpravě', /\$\{rcptTypPlatbyHTML\(r\)\}/.test(rc) && /\.\.\.\(receipt\.payType \? \{ payType: receipt\.payType \} : \{\}\)/.test(rc)
  && /if\(r\.payType\) t\.payType = r\.payType; else if\(r\._payTypeZmena\) delete t\.payType;/.test(rc));
try {
  const S = { uiCfg: {}, transactions: [{ id: 'a', receiptAddedAt: 5, payType: 'cash' }, { id: 'b', receiptAddedAt: 6 }] };
  const C = { S }; vm.createContext(C);
  vm.runInContext(grab(rc, 'rcptNajdiTx') + grab(rc, 'rcptTypPlatbyVychozi') + 'this.f = rcptTypPlatbyVychozi;', C);
  t('nová účtenka: karta, pak naposledy použitý typ', C.f({}) === 'card' && (S.uiCfg.rcptPayType = 'cash', C.f({})) === 'cash');
  t('starší účtenka: typ z její transakce, bez typu nic nevnucovat', C.f({ addedAt: 5 }) === 'cash' && C.f({ addedAt: 6 }) === '');
} catch (e) { bad++; console.log('❌ typ platby:', e.message); }

// 3) Mezisoučet skupiny se přepočítá s cenou (218,40 vs 288,40)
try {
  const els = [];
  const mk = (cls, ix) => { const e = { dataset: { rpSkup: ix }, classList: { contains: c => c === cls }, textContent: 'staré', style: {} }; els.push(e); return e; };
  const sum = mk('rp-skup-sum', '0,1'), sl = mk('rp-skup-sleva', '0,1');
  const document = { getElementById: () => null, querySelectorAll: s => /data-rp-skup/.test(s) ? els : [] };
  const C = { document, fmtP: x => (Math.round(x * 100) / 100).toFixed(2).replace('.', ','), window: {} }; vm.createContext(C);
  vm.runInContext(grab(rc, 'lineAmt') + grab(rc, 'rcptJeZaokrouhleni') + grab(rc, 'receiptSavings') + 'function rpKc(x){return x}\nfunction rpSlevaPct(){return 0}\n' + grab(rc, 'rpUpdateTotal') + 'this.f = rpUpdateTotal;', C);
  C.window._editReceipt = { items: [{ name: 'Mléč.výr', price: 67.3, qty: 1 }, { name: 'Šunka', price: 151.1, qty: 1, discount: 0 }] };
  C.f();
  t('po opravě ceny mezisoučet skupiny = součet položek (218,40)', sum.textContent === '218,40 Kč', sum.textContent);
  t('bez slevy se „−sleva“ skupiny schová', sl.style.display === 'none');
} catch (e) { bad++; console.log('❌ mezisoučet:', e.message); }
t('hlavička skupiny nese indexy svých položek', /class="rp-skup-sum" data-rp-skup="\$\{group\.items\.map\(x => x\.i\)\.join\(','\)\}"/.test(rc));

// 4) Našeptávač
try {
  const D = { receipts: [{ store: 'Kaufland', items: [{ name: 'MLEKO 1,5%' }] }, { store: 'KAUFLAND Česká republika v.o.s.', items: [{ name: 'MLEKO 1,5%' }, { name: 'ROHLIK' }] }, { store: 'Řeznictví Groh', items: [{ name: 'Zaokrouhlení' }, { name: 'Šunka', nazev: 'Šunka od kosti' }] }] };
  const C = { normalizeStoreName: s => /kaufland/i.test(s) ? 'KAUFLAND' : s }; vm.createContext(C);
  vm.runInContext(grab(rc, 'rcptObchodyNaseptavac') + grab(rc, 'rcptNazvyNaseptavac') + 'this.o = rcptObchodyNaseptavac; this.n = rcptNazvyNaseptavac;', C);
  const ob = C.o(D), nz = C.n(D, 'Řeznictví Groh');
  t('obchody: Kaufland jen jednou a první (2 nákupy)', ob[0] && /kaufland/i.test(ob[0]) && ob.filter(x => /kaufland/i.test(x)).length === 1, ob);
  t('položky: z vybraného obchodu první, tvůj název, bez zaokrouhlení', nz[0] === 'Šunka od kosti' && !nz.some(x => /zaokrouhl/i.test(x)) && nz.includes('MLEKO 1,5%'), nz);
} catch (e) { bad++; console.log('❌ našeptávač:', e.message); }
t('ruční účtenka: název položky = text z účtenky, když chybí', /if \(_r && _r\.rucne && v && !String\(it\.name \|\| ''\)\.trim\(\)\) \{\s*it\.name = v;/.test(rc));
t('obchod má našeptávač (v12.78 vlastní místo datalistu)', /ffNasInput\(this,'obchody'\)/.test(rc) && /ffNasZdroj\('obchody', rcptObchodyNaseptavac\(\)\)/.test(rc));
t('pole Druh a našeptávače: tmavý vzhled bez bílého rámečku', /\.rp-k-druh input,\.rp-naseptavac\{color-scheme:dark\}/.test(css) && /\.rp-k-druh input\{-webkit-appearance:none;appearance:none;background:transparent !important/.test(css));

// 5) Duplicita: tankování se slevou (MOL 998 z účtenky × ručně 1 022)
try {
  const cats = [{ id: 'auto', name: 'Auto', subs: ['Palivo'] }, { id: 'pop', name: 'Poplatky' }];
  const S = { uiCfg: {}, receipts: [{ store: 'MOL Česká republika, s.r.o.', date: '2026-08-28', total: 998, addedAt: 77,
    items: [{ name: 'EVO 95', price: 40.9, qty: 25, discount: 25, lineTotal: 997.5, itemCatId: 'auto' }, { name: 'Zaokrouhlení', price: 0.5, qty: 1, lineTotal: 0.5, itemCatId: 'pop' }] }],
    transactions: [] };
  S.transactions = [
    { id: 'p', type: 'expense', amount: 998, date: '2026-08-28', receiptAddedAt: 77, splitParent: true, rcptSplit: true, splitId: 's1', catId: 'auto', name: 'MOL Česká republika, s.r.o.' },
    { id: 'p1', type: 'expense', amount: 997.5, date: '2026-08-28', rcptCast: true, splitId: 's1', catId: 'auto', subcat: 'Palivo' },
    { id: 'p2', type: 'expense', amount: 0.5, date: '2026-08-28', rcptCast: true, splitId: 's1', catId: 'pop' },
    { id: 'm', type: 'expense', amount: 1022, date: '2026-08-28', catId: 'auto', subcat: 'Palivo', name: 'Auto – Palivo' },
  ];
  const C = { S, window: {}, getData: () => ({ categories: cats }), fmt: x => String(Math.round(x)), fmtP: x => String(x), confirm: () => false, rcptRodicTx: (D, x) => D.transactions.find(y => y.splitParent && y.splitId === x.splitId) };
  vm.createContext(C);
  vm.runInContext(dp + '\nthis.pary = dupPary;', C);
  const p = C.pary(S.transactions).filter(x => (x.a.id === 'p' && x.b.id === 'm') || (x.a.id === 'm' && x.b.id === 'p'));
  t('účtenka 998 (před slevou 1 023) × ručně 1 022 stejný den = podezřelé', p.length === 1 && /před slevou/.test(p[0].reason), p.map(x => x.reason));
  S.transactions[3].amount = 640; S.transactions[3].name = 'Auto – Palivo';
  t('jiná částka (640) se nehlásí', !C.pary(S.transactions).some(x => x.a.id === 'm' || x.b.id === 'm'));
} catch (e) { bad++; console.log('❌ duplicita:', e.message); }

// 6) Vozidla: po měsících + úprava příspěvku
try {
  const C = {}; vm.createContext(C);
  vm.runInContext('const _vozCislo = v => { const n = parseFloat(String(v == null ? \'\' : v).replace(\',\', \'.\').replace(/\\s/g, \'\')); return isFinite(n) ? n : null; };' + grab(vz, '_tankSPocatkem') + grab(vz, 'tankUseky') + grab(vz, 'tankMesice') + 'this.u = tankUseky; this.m = tankMesice;', C);   // v13.13: úseky s počátkem
  const z = [
    { datum: '2026-06-03', tachometr: 80000, litry: 40, zaplaceno: 1600 },
    { datum: '2026-06-20', tachometr: 80600, litry: 38, zaplaceno: 1520 },
    { datum: '2026-08-28', tachometr: 81500, litry: 25, zaplaceno: 998 },
  ];
  const m = C.m(C.u(z));
  t('červen: najeto 600 km, 78 l, 3 120 Kč, 2× tankování', m[0].mesic === '2026-06' && m[0].km === 600 && m[0].litry === 78 && m[0].kc === 3120 && m[0].pocet === 2, m[0]);
  t('červenec bez tankování = 0 (graf nepřeskakuje), srpen 900 km', m.length === 3 && m[1].mesic === '2026-07' && m[1].km === 0 && m[2].km === 900, m.map(x => x.mesic + ':' + x.km));
  t('součet km po měsících = rozdíl tachometru (jako dlaždice Najeto)', m.reduce((a, x) => a + x.km, 0) === 1500);
} catch (e) { bad++; console.log('❌ tankMesice:', e.message); }
t('detail vozidla: přepínač Najeto / Natankováno / Zaplaceno, graf s průměrem a tabulka', /\$\{tankMesiceHTML\(us, jed, 'tankMesGraf'\)\}/.test(vz) && /prumer: \{ v: prumer, label: 'Ø '/.test(vz) && /onclick="tankMesNastav\('\$\{k\}'\)"/.test(vz));
t('příspěvek na cestu: řádek je tlačítko s úpravou a smazáním', /onclick="vozPrUprav\('\$\{_vozEsc\(p\.id\)\}'\)"/.test(vz) && /function vozPrUlozUpravu\(txId\)/.test(vz) && /function vozPrSmaz\(txId\)/.test(vz));
try {
  const S = { transactions: [{ id: 'x', type: 'income', name: 'Příspěvek na cestu – Petr', amount: 200, amt: 200, date: '2026-10-04', vozPrispevek: { vozidloId: 'v1', od: 'Petr' } }] };
  const vals = { vozPrEDatum: '2026-10-05', vozPrECastka: '250', vozPrEOd: 'David' };
  const C = { S, document: { getElementById: id => vals[id] != null ? { value: vals[id] } : null }, save: () => {}, showToast: () => {}, vozidloDetail: () => {}, _vozDetailId: 'v1' };
  vm.createContext(C);
  vm.runInContext("const _vozCislo = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.').replace(/\\s/g, '')); return isFinite(n) ? n : null; };\nlet _vozPrUpravId = 'x';\n" + grab(vz, 'vozPrUlozUpravu') + 'this.f = vozPrUlozUpravu;', C);
  C.f('x'); const x = S.transactions[0];
  t('úprava příspěvku: datum, částka, od koho i název transakce', x.date === '2026-10-05' && x.amount === 250 && x.amt === 250 && x.vozPrispevek.od === 'David' && x.vozPrispevek.vozidloId === 'v1' && x.name === 'Příspěvek na cestu – David', x);
} catch (e) { bad++; console.log('❌ příspěvek:', e.message); }

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
