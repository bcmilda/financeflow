// FinanceFlow · smoke test · v12.72 (S30) · Milan 24. 11.: Propojit s transakcí hledá i v poznámkách a tazích,
// opakovaná platba ukáže splatnost, podkategorie v Doručených, tlačítko FinanceFlow Inbox, zalomení v Nastavení,
// Simulace života v Kalkulačkách, 🔗 Moje spojení kódů. Negativní kontrola: na v12.71 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const ui = R('ui.js', '../js/ui.js'), db = R('debts.js', '../js/debts.js'), ib = R('inbox.js', '../js/inbox.js'), es = R('ean-sken.js', '../js/ean-sken.js');
const kk = R('kalkulacky.js', '../js/kalkulacky.js'), pj = R('projects.js', '../js/projects.js'), st = R('settings.js', '../js/settings.js'), app = R('app.html', '../app.html');

// 1) Propojit s transakcí: hledání v poznámkách, tazích, kategorii, datu
try {
  const D = { categories: [{ id: 'k1', name: 'Doprava' }], transactions: [
    { id: 1, type: 'income', name: 'Vrácení', amount: 1800.61, date: '2026-11-21' },
    { id: 2, type: 'expense', name: 'Vanocni stromek', note: 'reklamace jehličí', tags: ['vanoce'], amount: 1800.61, date: '2026-11-20', catId: 'k1', subcat: 'Vlak' },
    { id: 3, type: 'expense', name: 'Penny', amount: 88, date: '2026-11-19', receiptItems: [{ name: 'ROHLIK', poznamka: 'pro babičku' }] },
    { id: 4, type: 'expense', name: 'Lidl', amount: 50, date: '2026-10-01' } ] };
  const C = { getData: () => D, _txPropId: x => String(x), isTransferTx: () => false }; vm.createContext(C);
  const hel = R('helpers.js', '../js/helpers.js');
  vm.runInContext(['parseTxTags', 'txTagyPolozek', 'txVsechnyTagy', 'txHledanyText'].map(n => grab(hel, n)).join('') + grab(ui, 'txPropojText') + grab(ui, 'txPropojKandidati') + 'this.k = txPropojKandidati;', C);
  const ids = q => C.k(D.transactions[0], D, q).map(x => x.id);
  t('hledá v poznámce', ids('reklamace').join() === '2', ids('reklamace'));
  t('hledá v tagu (i s #)', ids('vanoce').join() === '2' && ids('#vanoce').join() === '2');
  t('hledá v položkách účtenky a jejich poznámce', ids('babičku').join() === '3');
  t('hledá kategorii a podkategorii', ids('doprava').join() === '2' && ids('vlak').join() === '2');
  t('hledá datum 19. 11.', ids('19. 11.').join() === '3');
  t('bez hledání víc než 8 výsledků (12)', /\.slice\(0, qq \? 30 : 12\)/.test(ui));
} catch (e) { bad++; console.log('❌ propojit:', e.message); }

// 2) Opakovaná platba – splatnost
try {
  const C = {}; vm.createContext(C);
  vm.runInContext(grab(db, 'txOpakKdyText') + 'this.f = txOpakKdyText;', C);
  const r = C.f('2026-11-21', 'yearly');
  t('ročně: každý rok 21. listopadu, další 21. 11. 2027', /každý rok 21\. listopadu/.test(r) && /21\. 11\. 2027/.test(r), r);
  t('měsíčně 31. 1. → další 28. 2.', /28\. 2\. 2026/.test(C.f('2026-01-31', 'monthly')), C.f('2026-01-31', 'monthly'));
  t('čtvrtletně 15. 11. → 15. 2. 2027', /15\. 2\. 2027/.test(C.f('2026-11-15', 'quarterly')));
  t('týdně: den v týdnu', /každý týden v sobotu/.test(C.f('2026-11-21', 'weekly')));
  t('bez data nic', C.f('', 'yearly') === '');
} catch (e) { bad++; console.log('❌ splatnost:', e.message); }
t('formulář: řádek se splatností a přepočet při změně data i frekvence', /id="txOpakKdy"/.test(app) && /id="txOpakFreq" onchange="txOpakKdy\(\)"/.test(app) && /txOpakKdy\(\)">/.test(app));

// 3) Doručené: podkategorie, Inbox tlačítko
try {
  const D = { categories: [{ id: 'f', name: 'Jídlo', subs: ['Supermarket', 'Řeznictví'] }, { id: 'g', name: 'Dárky', subs: [] }] };
  const C = { getData: () => D }; vm.createContext(C);
  vm.runInContext(grab(ib, 'inboxPodkatOpt') + 'this.f = inboxPodkatOpt;', C);
  const h = C.f(D, 'f', 'Řeznictví');
  t('podkategorie vybrané kategorie, zapamatovaná předvybraná', /value="Supermarket"/.test(h) && /value="Řeznictví" selected/.test(h));
  t('přesun a kategorie bez podkategorií', /Podkategorie…/.test(C.f(D, 'presun:w1')) && /bez podkategorií/.test(C.f(D, 'g')));
} catch (e) { bad++; console.log('❌ podkategorie:', e.message); }
t('Doručené: podkategorie se uloží i zapamatuje u protiúčtu', /if \(subcat\) tx\.subcat = subcat;/.test(ib) && /if \(subcat\) v\.subcat = subcat;/.test(ib) && /id="ib_sub_\$\{esc\(id\)\}"/.test(ib));
t('tlačítko „Stáhnout FinanceFlow Inbox pro Android“ s ikonou', /⬇️ Stáhnout <b>FinanceFlow Inbox<\/b> pro Android/.test(ib) && /<img src="icons\/icon-192\.png"/.test(ib));

// 4) Nastavení
t('Novinky e-mailem: popis pod nadpisem (sloupec), ne vedle', /<div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">\$\{\/\* v12\.72[^]*?Novinky a nabídky e-mailem/.test(st));

// 5) Simulace života v Kalkulačkách
t('Kalkulačky: dlaždice 🧭 Simulace života s formulářem a výpočtem po vložení', /simulace: \{ ikona: '🧭', nazev: 'Simulace života'/.test(kk) && /po: \(\) => \{ if \(typeof runSimulace === 'function'\) runSimulace\(\); \}/.test(kk) && /_kalkPo\(id\);/.test(kk));
t('menu bez stránky Simulace života, stará stránka přesměruje', !/showPage\('simulace',this\)/.test(app) && /function renderSimulace\(\) \{\s*try \{ if \(window\._kalk\) \{ window\._kalk\.otevrena = 'simulace'/.test(pj));
try {
  const D = { debts: [{ remaining: 10000, interest: 10, payment: 1000 }], wallets: [{ type: 'savings', balance: 5000 }] };
  const C = { getData: () => D, computeBaseIncome: () => 30000, expSum: () => 18000, getTx: () => [], S: { curMonth: 10, curYear: 2026 }, fmtB: x => x + ' Kč' }; vm.createContext(C);
  vm.runInContext(grab(pj, 'simulaceVychozi') + grab(pj, 'simulaceTeaser') + grab(pj, 'simulaceFormHTML') + 'this.v = simulaceVychozi; this.t = simulaceTeaser; this.f = simulaceFormHTML;', C);
  const v = C.v(D);
  t('předvyplnění z dat jako dřív', v.baseIncome === 30000 && v.baseExp === 18000 && v.totalDebt === 10000 && v.currentSavings === 5000 && v.monthlyPayments === 1000, v);
  t('dlaždice: přebytek 11 000 Kč/měs', C.t(D).hlavni === '11000 Kč/měs', C.t(D));
  const f = C.f(D);
  t('formulář má všechna pole, výsledek a graf', ['simAge', 'simIncome', 'simDebtRate', 'simInvestPct', 'simulaceResult', 'simulaceChart'].every(id => f.includes('id="' + id + '"')));
  t('formulář má vyvážené <div>', (f.match(/<div/g) || []).length === (f.match(/<\/div>/g) || []).length);
} catch (e) { bad++; console.log('❌ simulace:', e.message); }

// 6) 🔗 Moje spojení kódů
try {
  const C = {}; vm.createContext(C);
  vm.runInContext(grab(es, 'eanSpojeniSeznam') + 'this.f = eanSpojeniSeznam;', C);
  const A = { 'kaufland__mleko_1,5': { ean: '8594001021499', kdy: 1 }, 'penny__rohlik': { ean: '859', kdy: 2 }, 'kaufland__k-classic_maslo': { ean: '4337185', kdy: 3 }, 'x': null };
  const l = C.f(A, '');
  t('rozluštěný obchod a text z účtenky, seřazeno', l.length === 3 && l[0].obchod === 'kaufland' && l[0].zkratka === 'k-classic maslo' && l[1].zkratka === 'mleko 1.5', l);
  t('hledání „Kaufland“ najde jen Kaufland', C.f(A, 'Kaufland').length === 2 && C.f(A, '8594001').length === 1);
} catch (e) { bad++; console.log('❌ spojení:', e.message); }
t('Mapa položek: sekce 🔗 Moje spojení kódů', /\$\{typeof eanSpojeniHTML === 'function' \? eanSpojeniHTML\(\) : ''\}/.test(R('receipts.js', '../js/receipts.js')));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
