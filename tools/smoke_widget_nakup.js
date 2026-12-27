// FinanceFlow · smoke_widget_nakup.js
// S31 (v13.24): 1) widget nákupního seznamu (výtah + vzkazy z telefonu), 2) víc druhů pod jednou zkratkou
// se nesmí ztratit, 3) písmeno sazby DPH za názvem položky. Negativní kontrola: na v13.23 padá.
const fs = require('fs'), path = require('path'), vm = require('vm');
const J = f => fs.readFileSync([path.join(__dirname, f), path.join(__dirname, '..', 'js', f)].find(p => fs.existsSync(p)), 'utf8');
let ok = 0, bad = 0;
const t = (n, p, x) => { if (p) { ok++; console.log('  ✓ ' + n); } else { bad++; console.log('  ✗ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const fn = (src, n) => { let i = src.indexOf('function ' + n + '('); if (i < 0) return ''; if (src.slice(i - 6, i) === 'async ') i -= 6;
  let d = 0, k = src.indexOf(') {', i) + 2; const z = i; for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(z, k + 1); };
const N = J('nakup.js'), E = J('ean-sken.js'), R = J('receipts.js');

(async () => {
  console.log('── widget: výtah a vzkazy ──');
  const zapisy = []; let poslouchac = null, ulozeno = 0;
  const S = { uiCfg: { nakupSeznamy: [{ id: 'sez_a', nazev: 'Cukroví' }] }, nakupList: [
    { id: 'm1', name: 'Mléko', qty: 2, note: 'tajná poznámka', refPrice: 20 }, { id: 'm2', name: 'Chléb', inCart: true, inCartAt: 5000 },
    { id: 'c1', name: 'Mandle', seznam: 'sez_a' }, { id: 'x/y', name: 'Vadné id' }] };
  const c = { console, S, getData: () => S, window: null, NAKUP_HLAVNI: 'hlavni', viewingUid: null, _isLocalMode: false, _dw: { ready: true }, _splitRefs: [], curPage: 'x',
    _currentUser: { uid: 'u1' }, _db: {}, _ref: (d, p) => p, setTimeout, clearTimeout, Date, URL, location: { href: 'https://x/app' }, zar: true,
    _onValue: (r, cb) => { poslouchac = cb; return cb; }, _update: async (r, u) => { zapisy.push([r, JSON.parse(JSON.stringify(u))]); }, save: () => { ulozeno++; }, _ffOdpojeno: () => c.odpojeno };
  c._get = async () => ({ exists: () => c.zar }); c.window = c; vm.createContext(c);
  const od = N.indexOf('const NAKUP_WIDGET_ID');
  vm.runInContext(['nakupSeznamy', 'nakupSeznamPolozky', 'nakupVSeznamu'].map(x => fn(N, x)).join('\n') + '\n' + (od < 0 ? '' : N.slice(od)), c);
  if (od < 0) t('widget v nakup.js existuje', false);
  else {
    const v = c.nakupWidgetVytah(S);
    t('výtah má oba seznamy, položky jen s názvem, počtem a stavem', v.length === 2 && v[0].polozky.length === 2 && v[0].polozky[0].q === 2 && v[1].nazev === 'Cukroví', v);
    t('poznámka ani cena se do telefonu neposílá', !/tajná|refPrice|note/.test(JSON.stringify(v)));
    t('položka s nepovoleným id se vynechá (shodila by zápis)', !/x\/y/.test(JSON.stringify(v)));
    c.zar = false; await c.nakupWidgetStart();
    t('bez spárovaného telefonu se nic nezapisuje ani neposlouchá', !zapisy.length && !poslouchac);
    c.zar = true; await c.nakupWidgetStart(true);
    t('po spárování: poslouchá vzkazy a zapíše výtah', !!poslouchac && zapisy.length === 1 && zapisy[0][0] === 'users/u1/widget' && !!zapisy[0][1].nakup, zapisy);
    const vz = o => poslouchac({ exists: () => !!o, val: () => o });
    vz({ m1: { k: true, at: 9000, dev: 't' }, m2: { k: false, at: 4000, dev: 't' }, pryc: { k: true, at: 9000, dev: 't' } });
    t('odškrtnutí z plochy se propíše do seznamu a uloží', S.nakupList[0].inCart === true && ulozeno === 1);
    t('starší vzkaz nepřebije novější změnu ve webu', S.nakupList[1].inCart === true);
    t('vzkazy se NEsmažou dřív, než je seznam uložený', zapisy.length === 1);
    await c.nakupWidgetZapis();
    const z = zapisy[1] && zapisy[1][1];
    t('po uložení: nový výtah i smazání vzkazů jedním zápisem', z && z.nakup.seznamy[0].polozky[0].k === true && z['akce/m1'] === null && z['akce/m2'] === null && z['akce/pryc'] === null, z);
    vz(null); await c.nakupWidgetZapis();
    t('beze změny se nezapisuje znovu', zapisy.length === 2);
    vz({ m1: { k: false, at: 12000, dev: 't' } }); vz({ m1: { k: true, at: 13000, dev: 't' } }); c._nwAkceTest = 1;
    vm.runInContext("_nwHotove.set('m1', 12000)", c); await c.nakupWidgetZapis();
    t('novější vzkaz, který přišel mezitím, se nesmaže', !zapisy.slice(2).some(x => x[1]['akce/m1'] === null), zapisy.slice(2));
    c.odpojeno = true; S.nakupList.push({ id: 'n9', name: 'Máslo' }); const pred = zapisy.length; await c.nakupWidgetZapis();
    t('bez spojení se nepíše (seznam by v cloudu nebyl)', zapisy.length === pred);
    clearTimeout(vm.runInContext('_nwCekam', c));
  }
  t('app.js: výtah jen po uložení, ne bez spojení', /if\(!jenTx && typeof nakupWidgetZapis==='function'\) nakupWidgetZapis\(\);/.test(J('app.js')));

  console.log('── víc druhů pod jednou zkratkou (jogurty) ──');
  const A = '4000539003004', B = '8594001040124', C = '8594003849626';
  const eanSvet = (receipts, items, druhy) => {
    const S2 = { receipts, transactions: [], uiCfg: { eanDruhy: druhy || {} } };
    const w = { console, S: S2, getData: () => S2, Date, showToast: x => { w.hlaska = x; }, rpRender() {}, save() {}, confirm: () => true, eanZavri() {}, eanDotaz: async () => ({}),
      normalizeStoreName: s => String(s || '').toLowerCase(), normName: s => String(s || '').toLowerCase(), normKey: s => String(s || '').toLowerCase(), eanNazevVyrobku: p => p.n, _eanProdukty: {}, _eanAliasy: {}, _eanStav: {} };
    w.window = w; w._editReceipt = { id: 'r9', store: 'Billa', items }; vm.createContext(w);
    vm.runInContext(['eanKontrola', 'eanAliasKlic', 'eanStaryKodJinde', 'eanDruhy', 'eanDruhyKody', '_eanDruhyUloz', 'eanDruhPridej', '_eanNazevZCache', 'eanZapamatujOdmitnuti', 'eanZrusOdmitnuti', 'eanNechOba', 'eanPrirad'].map(x => fn(E, x)).join('\n'), w);
    w.sken = async (i, kod, dalsi) => { w._eanStav = { cil: { raw: items[i].name, obchod: 'Billa', i, ...(dalsi ? { dalsiDruh: true } : {}) }, vysledek: { ean: kod, produkt: { stav: 'nalezeno', n: 'Jogurt ' + kod.slice(-3) } } }; await w.eanPrirad(); };
    w.kody = () => w.eanDruhyKody(w.eanAliasKlic('Billa', 'JOGURT BIO')).sort(); return w;
  };
  t('testovací kódy jsou platné', [A, B, C].every(k => eanSvet([], [{ name: 'x' }]).eanKontrola(k)));
  let w = eanSvet([], [{ name: 'JOGURT BIO' }, { name: 'JOGURT BIO' }, { name: 'JOGURT BIO' }]);
  await w.sken(0, A); await w.sken(1, B); await w.sken(2, C);
  t('tři řádky se stejným názvem, tři kódy → zkratka vede ke 3 druhům', w.kody().length === 3, w.kody());
  w = eanSvet([{ id: 'r1', store: 'Billa', items: [{ name: 'JOGURT BIO', ean: A }] }], [{ name: 'JOGURT BIO', ean: A }]);
  await w.sken(0, B);
  t('jiný druh než na minulé účtence → přidá se', w.kody().length === 2, w.kody());
  const kl = w.eanAliasKlic('Billa', 'JOGURT BIO');
  w = eanSvet([], [{ name: 'JOGURT BIO', ean: A }], { [kl]: { [A]: { n: 'jahoda', kdy: 1 }, [B]: { n: 'mango', kdy: 2 } } });
  await w.sken(0, C, true);
  t('„📷 Jiný“ ve výběru druhů: přidá třetí, první nezmizí', w.kody().length === 3, w.kody());
  t('editor posílá z „📷 Jiný“ příznak dalšího druhu', /eanSkenuj\(\$\{i\},true\)[^>]*>📷 Jiný/.test(R));
  w = eanSvet([], [{ name: 'JOGURT BIO' }]); await w.sken(0, A); await w.sken(0, B);
  t('jeden řádek, druhý sken = oprava (v13.17 zůstává)', w._editReceipt.items[0].ean === B && w.kody().length === 1, w.kody());
  w.eanNechOba && w.eanNechOba();
  t('„Nechat oba“ vrátí nahrazený kód jako druhý druh', w.kody().length === 2 && !JSON.stringify(w.S.uiCfg.eanOdmitnute || {}).includes(A), w.kody());

  console.log('── písmeno sazby DPH ──');
  const k2 = { console, S: { receipts: [] }, normKey: s => String(s).toLowerCase(), normalizeStoreName: s => String(s).toLowerCase() }; vm.createContext(k2);
  vm.runInContext((R.match(/^const RCPT_DPH_RE.*$/m) || [''])[0] + '\n' + fn(R, 'rcptOdeberPismenoDph'), k2);
  const uct = (n, hist) => { const r = { store: 'Billa', items: n.map(name => ({ name })) }; k2.S.receipts = (hist || []).map(x => ({ store: 'Billa', items: x.map(name => ({ name })) })); const p = k2.rcptOdeberPismenoDph ? k2.rcptOdeberPismenoDph(r) : -1; return { p, n: r.items.map(i => i.name) }; };
  let u = uct(['MLÉKO 1L C', 'ROHLÍK C', 'MÁSLO 250G C', 'TAŠKA']);
  t('většina účtenky má písmeno → odebere se, ostatní beze změny', u.p === 3 && u.n.join('|') === 'MLÉKO 1L|ROHLÍK|MÁSLO 250G|TAŠKA', u);
  u = uct(['ROHLÍK C', 'SÝR', 'ŠUNKA'], [['ROHLÍK']]); t('jedna položka, kterou znáš bez písmene → odebere se', u.n[0] === 'ROHLÍK', u);
  u = uct(['DŽUS C', 'SÝR', 'ŠUNKA']); t('jedna neznámá položka → nechá se být', u.n[0] === 'DŽUS C', u);
  u = uct(['VITAMÍN C', 'VITAMIN C', 'MULTIVITAMIN C'], [['VITAMÍN']]); t('vitamín C zůstane vitamínem C', u.p === 0, u);
  u = uct(['ROHLÍK C', 'MLÉKO C', 'SÝR C'], [['ROHLÍK C']]); t('obchod, kde ho paměť zná i s písmenem → tam zůstane', u.n[0] === 'ROHLÍK C' && u.n[1] === 'MLÉKO', u);
  t('volá se u všech tří cest skenu', (R.match(/rcptPismenoDphHlas\(rcptOdeberPismenoDph\(receipt\)\)/g) || []).length === 2 && /rcptOdeberPismenoDph\(receipt\)/.test(J('offline-sync.js')));
  console.log(`\n${ok} ✓  ${bad} ✗`); process.exit(bad ? 1 : 0);
})();
