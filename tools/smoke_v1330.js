// FinanceFlow · smoke_v1330.js
// S31 (v13.30): Inflace – vrácený roční průměr, rozdíl a tabulka po měsících · razítka a mise v Deníku · „appka“ → „aplikace“
const fs = require('fs'), path = require('path'), vm = require('vm');
const kde = n => [path.join(__dirname, n), path.join(__dirname, '../js/' + n), path.join(__dirname, '../' + n)].find(f => fs.existsSync(f)), cti = n => fs.readFileSync(kde(n), 'utf8');
let ok = 0, ko = 0; const t = (n, p, x) => { if (p) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const RD = Date, NOW = new Date(2026, 11, 29, 12).getTime();
class FD extends RD { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }
const cist = h => String(h).replace(/<title>[^<]*<\/title>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

console.log('── Inflace: roční průměr ──');
{
  const c = { console, Date: FD, Math, JSON, S: { receipts: [], categories: [], uiCfg: {} }, fmt: String, fmtB: String, czkToBase: x => x, escHtml: String, curSym: () => 'Kč', document: { getElementById: () => null }, setTimeout: () => 0 };
  c.window = c; vm.createContext(c); vm.runInContext(cti('inflace.js'), c);
  const J = ['Mleko 1l', 'Maslo 250g', 'Chleb Sumava', 'Jogurt bily 150g', 'Rohlik', 'Syr eidam'], T = 2026 * 12 + 10;
  //  stálé zdražování 0,5 % měsíčně: průměr 12 měsíců ÷ průměr předchozích 12 = 1,005^12 = +6,17 %
  const uct = (n) => [...Array(n)].map((_, i) => { const d = new RD(2026, 11 - (n - 1) + i, 1), k = Math.pow(1.005, i); return { store: 'Lidl', date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-10`, total: 50 + i, items: J.map((x, j) => ({ name: x, qty: 1, price: 1000 * (j + 1) * k })) }; });
  c.S.receipts = uct(25); let R = c._inflRetez(c._inflCollect().obs, NOW);
  t('24 dokončených měsíců → číslo jako u ČSÚ (+6,17 %)', Math.abs((c._inflRocniPrumer(R, T) || {}).v - 6.17) < .02, c._inflRocniPrumer(R, T));
  c.S.receipts = uct(24); R = c._inflRetez(c._inflCollect().obs, NOW);
  t('o měsíc méně → ještě nejde, nic si nevymýšlí', c._inflRocniPrumer(R, T) === null);
  c.S.cnbInflaceRadaPrumer = [{ obd: '2026-10', inflace: 2.1 }, { obd: '2026-11', inflace: 2 }]; c.S.cnbInflaceRada = [];
  c.S.receipts = uct(6); const obs = c._inflCollect().obs, h = cist(c._inflHlavniCard(obs));
  t('graf ročního průměru z řady ČSÚ', c._inflGrafData(c._inflRetez(obs, NOW), 'prum').map(x => x.csu).join() === '2.1,2');
  t('tabulka měsíc po měsíci s počtem položek', /Měsíc po měsíci v číslech/.test(h) && /listopad 2026 \+ 0,5 % – 6/.test(h), h.slice(-900));
  t('vysvětlené „od první do poslední ceny“', /koupil aspoň dvakrát, se porovná první a poslední cena/.test(cti('inflace.js')));
}

console.log('── mise a razítka ──');
{
  const kn = cti('denik-kniha.js'), rz = cti('razitka.js'), pole = {}, hl = [];
  const c = { console, Date: FD, Math, JSON, Object, Intl, S: { curMonth: 11, curYear: 2026, uiCfg: {} }, viewingUid: null, showToast: x => hl.push(x), save() {}, renderDenik() {}, uid: () => 'id' + (++c.n), n: 0,
    escHtml: x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), fmtB: v => v + ' Kč', CZ_M: ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'],
    getTx: (m, y, D) => D.transactions.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) === m + 1), txCZK: x => x.amount, isTransferTx: x => !!x.prevod, incSum: l => l.filter(x => x.type === 'income').reduce((a, x) => a + x.amount, 0), expSum: l => l.filter(x => x.type === 'expense').reduce((a, x) => a + x.amount, 0),
    radarOdlozeno: l => ({ cisty: l.filter(x => x.prevod).reduce((a, x) => a + x.amount, 0) }), document: { getElementById: i => pole[i] ? { value: pole[i], style: {} } : null }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} } };
  c.window = c; c.getData = () => c.S; vm.createContext(c); vm.runInContext(kn + '\n' + rz, c);
  const tx = (date, catId, subcat, o) => Object.assign({ id: date + catId, date, catId, subcat, type: 'expense', amount: 100, name: 'Platba' }, o);
  const kat = [{ id: 'j', name: 'Jídlo & Pití', type: 'expense', subs: ['Restaurace', 'Kavárna'] }, { id: 'a', name: 'Auto', type: 'expense', subs: ['Palivo'] }, { id: 'n', name: 'Nákup', type: 'expense' }];
  const D = Object.assign(c.S, { categories: kat, transactions: [], receipts: [], wishes: [], debts: [], kniha: {} });
  const ms = (druh, od, doo, o) => Object.assign({ id: druh, druh, od, do: doo }, o), dnes = '2026-12-29', st = (m, d) => c.miseStav(m, D, d || dnes);
  const bez = ms('bez', '2026-12-10', '2026-12-16', { kat: 'j', sub: 'Kavárna' });
  D.transactions = [tx('2026-12-09', 'j', 'Kavárna'), tx('2026-12-12', 'j', 'Restaurace'), tx('2026-12-17', 'j', 'Kavárna')];
  t('týden bez kavárny: platby před, po a za jinou podkategorii nevadí', st(bez).stav === 'splneno' && st(bez).kdy === '2026-12-16', st(bez));
  D.transactions.push(tx('2026-12-13', 'j', 'Kavárna', { name: 'Káva' })); t('dodatečně zapsaná káva misi zruší a řekne která', st(bez).stav === 'nevyslo' && /13\. 12\. Káva/.test(st(bez).pozn), st(bez));
  D.transactions = [tx('2026-12-13', 'j', 'Kavárna', { prevod: true }), tx('2026-12-13', 'j', 'Kavárna', { splitParent: true }), tx('2026-12-13', 'j', 'Kavárna', { type: 'income' })];
  t('přesun, celek rozdělené platby ani příjem misi nezruší', st(bez).stav === 'splneno');
  t('běžící mise ukazuje den', st(ms('bez', '2026-12-26', '2027-01-01', { kat: 'n' })).pozn === 'den 4 z 7' && st(ms('bez', '2026-12-26', '2027-01-01', { kat: 'n' })).stav === 'bezi');
  D.transactions = [tx('2026-12-11', 'j', 'Restaurace')]; t('vařím doma: restaurace ne, kavárna ano', st(ms('doma', '2026-12-10', '2026-12-16')).stav === 'nevyslo' && (D.transactions = [tx('2026-12-11', 'j', 'Kavárna')], st(ms('doma', '2026-12-10', '2026-12-16')).stav === 'splneno'));
  D.transactions = [tx('2026-12-11', 'a', 'Palivo')]; t('po svých: tankování misi zruší', st(ms('pesky', '2026-12-10', '2026-12-16')).stav === 'nevyslo');
  D.transactions = [tx('2026-12-05', 'x', '', { prevod: true, amount: 3000 })];
  t('odložit částku', st(ms('odlozit', '2026-12-01', '2026-12-31', { cil: 3000 })).stav === 'splneno' && st(ms('odlozit', '2026-12-01', '2026-12-31', { cil: 5000 })).stav === 'bezi' && st(ms('odlozit', '2026-12-01', '2026-12-31', { cil: 5000 }), '2027-01-02').stav === 'nevyslo');
  D.receipts = [{ date: '2026-12-01' }, { date: '2026-12-02' }, { date: '2026-11-02' }]; t('účtenky se počítají jen z měsíce mise', st(ms('uctenky', '2026-12-01', '2026-12-31', { cil: 3 })).pozn === '2 z 3');
  //  přidání z formuláře
  Object.assign(pole, { miseDruh: 'bez', miseKat: 'j|' + encodeURIComponent('Kavárna'), miseObdobi: 'tyden' }); c.misePridej('2026-12');
  t('nová mise začíná dnes a trvá 7 dní i přes konec roku', JSON.stringify(D.kniha.mise.map(x => [x.druh, x.od, x.do, x.kat, x.sub])) === JSON.stringify([['bez', '2026-12-29', '2027-01-04', 'j', 'Kavárna']]), D.kniha.mise);
  pole.miseKat = ''; c.misePridej('2026-12'); pole.miseDruh = 'odlozit'; pole.miseCil = 'abc'; c.misePridej('2026-12'); pole.miseDruh = 'vlastni'; c.misePridej('2026-12');
  t('nevyplněné pole misi nezaloží a řekne proč', D.kniha.mise.length === 1 && hl.length === 3, hl);
  pole.miseText = 'Prodat <b>kolo</b>'; c.misePridej('2026-12'); c.misePridej('2026-10'); t('do minulého měsíce misi přidat nejde', D.kniha.mise.length === 2);
  const v = D.kniha.mise[1]; c.miseHotovo(v.id); t('vlastní mise se odškrtne ručně a dá razítko', v.splneno === dnes && c.razitkaMesice(D, 11, 2026).some(x => x.nahore === 'Moje mise'));
  c.miseHotovo(D.kniha.mise[0].id); t('automatickou misi ručně odškrtnout nejde', !D.kniha.mise[0].splneno);
  const h = c.razitkaListHTML(D, 11, 2026); t('text mise je ošetřený', !/<b>kolo/.test(h) && /Prodat &lt;b>kolo/.test(h));
  t('kreslí se turistická razítka s měsícem', (h.match(/class="raz-svg"/g) || []).length === c.razitkaMesice(D, 11, 2026).length && /PROSINEC 2026/.test(h));
  c.miseHotovo(v.id); t('omyl jde vrátit', !v.splneno); c.miseSmaz(v.id); t('a mise smazat', D.kniha.mise.length === 1);
  //  sbírka
  D.kniha.dluhy = [{ id: 'd', kdo: 'brácha', smer: 'dluzim', castka: 500, od: '2026-10-01', splatky: [{ d: '2026-11-20', kc: 200 }, { d: '2026-11-05', kc: 300 }] }]; D.wishes = [{ id: 'w', name: 'Kolo', isGoal: true, done: true, doneAt: new RD(2026, 10, 3).getTime() }];
  t('splacený dluh a splněný cíl jsou ve sbírce v měsíci, kdy se to stalo', c.razitkaMesice(D, 10, 2026).map(x => x.nahore).join() === 'Splaceno,Cíl splněn' && !c.razitkaMesice(D, 11, 2026).some(x => x.nahore === 'Splaceno'), c.razitkaMesice(D, 10, 2026));
  t('měsíc bez jediné transakce nedostane „5 dní bez útraty“', !c.razitkaMesice(D, 2, 2026).length);
  t('Dlužníček: gumové SPLACENO s datem poslední splátky', /SPLACENO[\s\S]{0,400}20\. 11\. 2026/.test(c.knihaListDluhy(D)));
  t('Kronika: sbírka za rok', /Sbírka razítek/.test(c.razitkaSbirkaHTML(D, 2026)) && /Rok 2026: <b>\d+ raz/.test(c.razitkaSbirkaHTML(D, 2026)) && /v roce 2027|V roce 2027/.test(c.razitkaSbirkaHTML(D, 2027)));
  t('každé razítko má obrázek a barvu', Object.values(vm.runInContext('({...RAZ_MESIC,...MISE_DRUHY})', c)).every(x => vm.runInContext('RAZ_MOTIV', c)[x.motiv] && vm.runInContext('RAZ_BARVA', c)[x.barva]) && c.knihaRazitka({}).every(r => vm.runInContext('RAZ_MESIC', c)[r.nazev]));
  c.viewingUid = 'jiny'; const ro = c.razitkaListHTML(D, 11, 2026); t('u partnera jen ke čtení', !/misePridej|miseSmaz|miseHotovo/.test(ro)); c.viewingUid = null;
  const html = cti('app.html'); t('modul je v app.html za Deníkem', /denik-kniha\.js[^\n]*\n<script src="js\/razitka\.js\?v=[0-9a-f]{16}"/.test(html));
}

console.log('── „appka“ → „aplikace“ ──');
{
  const dir = path.dirname(kde('razitka.js')), W = /\b[Aa]pp(?:ka|ky|ce|ku|kou|ko|ek|kám|kách|kami)\b/g, zb = [];
  const soubory = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !/^(smoke|admin|worker|check|test)/.test(f)).map(f => path.join(dir, f)).concat(['app.html', 'index.html', 'napoveda.html', 'legal.html'].map(kde).filter(Boolean));
  soubory.forEach(f => { let s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').split('\n').map(l => /^\s*\/\//.test(l) ? '' : l.replace(/(^|[\s;{},)])\/\/(?![^\n]*['"`]\s*[,;)+]).*$/, '$1')).join('\n'); (s.match(W) || []).forEach(m => zb.push(path.basename(f) + ':' + m)); });
  t('v textech pro uživatele slovo „appka“ není', zb.length === 0, zb.slice(0, 8));
}
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
