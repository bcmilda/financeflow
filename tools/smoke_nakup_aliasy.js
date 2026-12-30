// FinanceFlow · smoke test · v12.97 · Nákupní seznam: jeden výrobek = všechny jeho názvy z účtenek
//  Milan: „Kofila oplatka byla nedávno zakoupena za 7,90 Kč, ale sleva ji nezachytila kvůli názvu,
//  který se neshodoval. Koukni na propojení.“
//  cesta: Nákupy → 🛒 Nákupní seznam (🎉 Sleva, cena, 📊 Historie cen)
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0;
const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n) } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)) } };
const pred = d => { const x = new Date(); x.setDate(x.getDate() - d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') };

const EAN = '8590000123456';           // vymyšlený kód
const RECEIPTS = [
  { store: 'Můj obchod', date: '2026-10-06', items: [{ name: 'Orion Kofila Oplatka 42g', price: 10.9, ean: EAN }] },
  { store: 'Můj obchod', date: '2026-11-14', items: [{ name: '12 ORION KOFILA OPLATKA 42G', price: 10.9, ean: EAN }] },
  { store: 'Penny Market', date: pred(3), items: [{ name: 'Oplatka Kofila 42g Orion C', price: 7.9, ean: EAN }] },
  //  jiný výrobek bez kódu, ručně spojená zkratka (🔗 Spojit se stejným výrobkem)
  { store: 'Lidl', date: '2026-11-02', items: [{ name: 'Brambory konzumní', price: 19.9 }, { name: 'BRAMB.KONZ.VOL', price: 17.9 }] },
  { store: 'Lidl', date: '2026-11-02', items: [{ name: 'Mléko polotučné 1l', price: 21.9 }] },
];
const S = { nakupList: [], uiCfg: { spojeni: {} }, receipts: RECEIPTS };
const c = { console, Math, JSON, String, Object, Map, Set, WeakMap, Array, Promise, Date, isNaN, S, viewingUid: null,
  getData: () => S, save() {}, document: { getElementById: () => null }, fmtP: v => String(v), _db: {},
  _get: async (r) => ({ exists: () => !!c._db[r], val: () => c._db[r] }), _ref: (db, p) => p };
c.window = c; vm.createContext(c);
vm.runInContext(R('helpers.js', '../js/helpers.js'), c);
vm.runInContext(R('nakup.js', '../js/nakup.js') + '\n;this._setKat=k=>{_nakupCatalog=k};this._kat=()=>_nakupCatalog;', c);
const nn = c.normName;
c.mapaSpojeniKam = kn => S.uiCfg.spojeni[kn] || '';
S.uiCfg.spojeni[nn('BRAMB.KONZ.VOL')] = nn('Brambory konzumní');

const K1 = nn('Orion Kofila Oplatka 42g'), K2 = nn('Oplatka Kofila 42g Orion C'), K3 = nn('12 ORION KOFILA OPLATKA 42G');
const KAT = [
  { key: K1, name: 'Orion Kofila Oplatka 42g', latestPrice: 10.9, latestDate: '2026-10-06', latestStore: 'Můj obchod' },
  { key: K3, name: '12 ORION KOFILA OPLATKA 42G', latestPrice: 10.9, latestDate: '2026-11-14', latestStore: 'Můj obchod' },
  { key: K2, name: 'Oplatka Kofila 42g Orion C', latestPrice: 7.9, latestDate: pred(3), latestStore: 'PENNY MARKET' },
  { key: nn('Brambory konzumní'), name: 'Brambory konzumní', latestPrice: 19.9, latestDate: pred(20) },
  { key: nn('BRAMB.KONZ.VOL'), name: 'BRAMB.KONZ.VOL', latestPrice: 14.9, latestDate: pred(1), latestStore: 'Lidl' },
  { key: nn('Mléko polotučné 1l'), name: 'Mléko polotučné 1l', latestPrice: 15.9, latestDate: pred(1) },
];
c._setKat(KAT);

console.log('── Kofila: tři názvy, jeden kód ──');
const kofila = { id: 'k', name: 'ORION KOFILA OPLATKA 42G', catalogKey: K1, refPrice: 10.9, alertPct: 20 };
const klice = c.nakupKliceVyrobku(kofila);
t('klíče výrobku obsahují všechny 3 názvy', [K1, K2, K3].every(k => klice.has(k)), [...klice]);
const akt = c.nakupKatalogPolozky(kofila);
t('aktuální cena = nejnovější 7,90 z Penny (jiný název)', akt && akt.latestPrice === 7.9 && akt.latestStore === 'PENNY MARKET', akt);
t('🎉 sleva se spustí (10,90 → 7,90 = −28 %, práh 20 %)', c.nakupIsTriggered(kofila) === true);
t('pokles v kartě −28 %', c.nakupGetDrop(kofila) === 28, c.nakupGetDrop(kofila));

console.log('\n── ručně spojená zkratka bez kódu ──');
const brambory = { id: 'b', name: 'Brambory konzumní', catalogKey: nn('Brambory konzumní'), refPrice: 19.9, alertPct: 20 };
t('zkratka BRAMB.KONZ.VOL patří k bramborám', c.nakupKliceVyrobku(brambory).has(nn('BRAMB.KONZ.VOL')));
t('🎉 sleva ze zkratky (19,90 → 14,90 = −25 %)', c.nakupIsTriggered(brambory) === true);

console.log('\n── nic se nesmí slít s jiným výrobkem ──');
const mleko = { id: 'm', name: 'Mléko polotučné 1l', catalogKey: nn('Mléko polotučné 1l'), refPrice: 15.9, alertPct: 10 };
const km = c.nakupKliceVyrobku(mleko);
t('mléko má jen svůj název', km.size === 1 && km.has(nn('Mléko polotučné 1l')), [...km]);
t('mléko bez slevy', c.nakupIsTriggered(mleko) === false);
const neznamy = { id: 'x', name: 'Rohlík', catalogKey: '', refPrice: 3, alertPct: 10 };
t('položka bez katalogu nespadne', c.nakupKatalogPolozky(neznamy) === null && c.nakupIsTriggered(neznamy) === false);

console.log('\n── stará cena se dál nepočítá (TODO-229) ──');
c._setKat(KAT.map(x => x.key === K2 ? Object.assign({}, x, { latestDate: pred(12) }) : x));
t('Penny před 12 dny → nejnovější je ta, Sleva se nehlásí', c.nakupIsTriggered(kofila) === false);
c._setKat(KAT);

console.log('\n── 📊 Historie cen ze všech názvů ──');
c._db = {
  ['catalog/prices/' + K1]: { a: { price: 10.9, date: '2026-07-18', store: 'Můj obchod', uid: 'u1' }, b: { price: 10.9, date: '2026-10-06', store: 'Můj obchod', uid: 'u1' } },
  ['catalog/prices/' + K3]: { c: { price: 10.9, date: '2026-11-14', store: 'Můj obchod', uid: 'u1' } },
  ['catalog/prices/' + K2]: { d: { price: 7.9, date: pred(3), store: 'PENNY MARKET', uid: 'u1' } },
};
const el = { modalNakupHistory: { classList: { add() {} } }, nakupHistoryTitle: {}, nakupHistoryContent: { innerHTML: '' } };
c.document.getElementById = id => el[id] || null;
c.fmtBP = v => String(v).replace('.', ',') + ' Kč'; c.fmtD = d => d; c.escHtml = s => s;
c.requestAnimationFrame = f => 0; c.setTimeout = () => 0;
vm.runInContext('_nakupItems = [' + JSON.stringify(kofila) + '];', c);
(async () => {
  try { await c.openNakupPriceHistory('k'); } catch (e) { /* kreslení grafu v testu není */ }
  const h = el.nakupHistoryContent.innerHTML;
  t('historie má 4 záznamy (3 názvy)', /Historie \(4 záznamů\)/.test(h), (h.match(/Historie \([^)]*\)/) || [])[0]);
  t('minimum 7,90 z Penny je v historii', /7,90 Kč/.test(h));
  t('průměr na haléře (10,90 ×3 + 7,90 → 10,15 Kč, ne zaokrouhlené na celé)', /10,15 Kč/.test(h), (h.match(/[\d,]+ Kč<\/div>\s*<div[^>]*>Průměr/) || [])[0]);
  console.log(`\n${ok} ✓  ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
