// FinanceFlow · smoke test · v12.63 (S29) · Milanův průchod 19. 11. večer
// Negativní kontrola: na v12.62 padá (žádné upřesnění NutriDatabáze podle názvu, pád u řádku bez páru,
// skener bez čtení číslic, příjem v Radaru dvakrát jinak, cyklus bez zpoždění výplaty, COICOP bez seznamu,
// čárka v tazích zachycená).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } throw new Error('nedokončená ' + n); };
const sekce = (n, f) => { console.log('── ' + n + ' ──'); try { f(); } catch (e) { bad++; console.log('❌ ' + n + ':', e.message); } };

sekce('1) NutriDatabáze: upřesnění podle názvu z účtenky (worker)', () => {
  const W = R('worker.js', '../cloudflare-worker/worker.js');
  const C = { Set, Object, String }; vm.createContext(C);
  vm.runInContext(W.slice(W.indexOf('const NUTRI_VATA'), W.indexOf('function nutriNorm')) + grab(W, 'nutriNorm') + grab(W, 'nutriSlova') + grab(W, 'nutriUpresni'), C);
  const P = { A1: { n: 'Fazole bílé, sušené' }, A2: { n: 'Fazole červené, sterilované' }, A3: { n: 'Fazole černé, sušené' },
    K1: { n: 'Knedlík bramborový, trh' }, K2: { n: 'Knedlík bramborový, modelová receptura' }, K3: { n: 'Knedlík houskový, modelová receptura' }, K4: { n: 'Knedlík houskový, trh' },
    M1: { n: 'Mléko acidofilní, min. 3 % tuku' }, M2: { n: 'Mléko plnotučné' }, C1: { n: 'Chléb pšeničný celozrnný, Graham' } };
  const u = (k, n) => C.nutriUpresni(P, k, n);
  t('„FAZOLE CERV.STERIL“ → červené', u('A1', 'FAZOLE CERV.STERIL 400G') === 'A2');
  t('„FAZOLE CERNE“ → černé (ne červené)', u('A1', 'FAZOLE CERNE 500G') === 'A3');
  t('„FAZOLE BILE“ → výchozí (null)', u('A1', 'FAZOLE BILE') === null);
  t('jen „FAZOLE 500G“ → výchozí', u('A1', 'FAZOLE 500G') === null);
  t('„KNEDLIK HOUSKOVY“ → houskový „trh“ před modelovou recepturou', u('K1', 'KNEDLIK HOUSKOVY 400G') === 'K4');
  t('„KNEDL.BRAMB.“ → výchozí bramborový', u('K1', 'KNEDL.BRAMB.') === null);
  t('jiné první slovo se nenabízí (acidofilní mléko × chléb)', u('M1', 'ACIDOFILNI MLEKO') === null && u('C1', 'GRAHAM ROHLIK') === null);
  t('obchod v názvu nevadí („LIDL FAZOLE CERVENE“)', u('A1', 'LIDL FAZOLE CERVENE') === 'A2');
  t('endpoint /nutri-upresni napojený, vrací jen kódy', /_p === '\/nutri-upresni'/.test(W) && /if \(path === '\/nutri-upresni'\)/.test(W) && /return json\(\{ vysledky \}/.test(W));
});

sekce('2) NutriDatabáze: appka', () => {
  const N = R('nutri.js', '../js/nutri.js');
  const ls = {}; const C = { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: k => { delete ls[k]; } }, Object, String, Date, JSON, Map, Set, Math, Number, console };
  vm.createContext(C);
  vm.runInContext(N.slice(N.indexOf('const NUTRI_CITACE'), N.indexOf('//  Položka smí dostat')) + grab(N, 'nutriKodPro') + grab(N, 'nutriProTax') + 'this._s = () => ({ _nutriUpr, _nutriUprChybi, _nutriMapa, _nutriHodnoty });', C);
  const st = C._s(); C.nutriKodPro('x');   // příprava
  vm.runInContext("_nutriMapa = { fazole: 'A1' }; _nutriHodnoty = { A1: { n: 'Fazole bílé', e: 1, kcal: 300 }, A2: { n: 'Fazole červené', e: 1, kcal: 100 } }; _nutriUpr = {};", C);
  const a = C.nutriProTax('fazole', 'FAZOLE CERVENE');
  t('bez upřesnění zatím výchozí a zapíše si dotaz', a && a.kod === 'A1' && C._s()._nutriUprChybi.size === 1);
  vm.runInContext("_nutriUpr['fazole|fazole cervene'] = 'A2';", C);
  t('s upřesněním červené', C.nutriProTax('fazole', 'FAZOLE CERVENE').kod === 'A2');
  vm.runInContext("_nutriUpr['fazole|fazole 500g'] = '';", C);
  t('prázdné upřesnění = výchozí', C.nutriProTax('fazole', 'FAZOLE 500G').kod === 'A1');
  t('položka posílá do upřesnění svůj název', /return nutriProTax\(nutriTaxPolozky\(it, D\), it\.name \|\| ''\)/.test(N));
  t('admin: řádek bez páru nespadne (r.p && r.p.j)', /ok: r\.p && r\.p\.j === 'jista'/.test(N));
  t('admin: vysvětlení trh / modelová receptura', /<b>trh<\/b> = vzorky koupené v obchodě/.test(N) && /modelová receptura<\/b> = hodnoty spočtené/.test(N));
});

sekce('3) Skener: číslice pod čarami (v telefonu)', () => {
  const E = R('ean-sken.js', '../js/ean-sken.js');
  const C = { String, Number, Set }; vm.createContext(C);
  vm.runInContext(grab(E, 'eanKontrola') + grab(E, 'eanCislaZTextu'), C);
  const dopln = s => { for (let k = 0; k < 10; k++) if (C.eanKontrola(s + k)) return s + k; };
  const ean = dopln('859400123456'), e8 = dopln('9638507');
  t('EAN-13 po skupinách „8 594001 234565“', C.eanCislaZTextu(`${ean[0]} ${ean.slice(1, 7)} ${ean.slice(7)}`) === ean, ean);
  t('EAN-13 slitý v jednom kusu + šum na dalším řádku', C.eanCislaZTextu(`12 7\n${ean}\n3`) === ean);
  t('EAN-8 „9638 5074“', C.eanCislaZTextu(`${e8.slice(0, 4)} ${e8.slice(4)}`) === e8);
  t('šum bez platné kontrolní číslice → nic', C.eanCislaZTextu('1234567890123') === null && C.eanCislaZTextu('12 34\n567') === null);
  t('žádné posuvné okno přes rozpůlenou skupinu', C.eanCislaZTextu('99' + ean + '7') === null);
  t('Tesseract z CDN až při potřebě, jen číslice, kontrola', /EAN_TESS_JS = \['https:\/\/cdn\.jsdelivr\.net\/npm\/tesseract\.js@5\.1\.1/.test(E) && /tessedit_char_whitelist: '0123456789 '/.test(E));
  t('živé čtení: po 6 s číslice v pozadí', /Date\.now\(\) - _eanStav\.start > 6000 && !_eanStav\.ocrBezi/.test(E));
  t('fotka: po neúspěchu čar číslice', /kod = await eanCislaZFotky\(soubor\)/.test(E));
});

sekce('4) Radar → Měsíc: jeden příjem', () => {
  const P = R('projects.js', '../js/projects.js');
  const txs = [];
  const C = { D: null, getTx: (m, y) => txs.filter(t => { const d = new Date(t.date); return d.getMonth() === m && d.getFullYear() === y; }),
    txCZK: t => t.amount, isTransferTx: () => false, _settings: { firstDay: 10 }, Math, Date, Set };
  vm.createContext(C);
  vm.runInContext(grab(P, 'hlavniPrijmyKat') + grab(P, 'radarAdjustWeekend') + 'function radarPaydayInfo(){ return { anchor: 10, source: "setting" }; } function radarDetectPaydayDay(){ return 10; }' + grab(P, 'radarPrijemMesice'), C);
  const D = { categories: [{ id: 'mzda', type: 'income', hlavniPrijem: true }, { id: 'jine', type: 'income' }] };
  const tx = (date, amount, catId) => ({ type: 'income', date, amount, catId });
  txs.push(tx('2026-08-10', 30000, 'mzda'), tx('2026-09-10', 30000, 'mzda'), tx('2026-10-09', 33000, 'mzda'), tx('2026-10-20', 600, 'jine'));
  let r = C.radarPrijemMesice(D, 10, 2026, new Date(2026, 10, 5));
  t('před výplatou: odhad = průměr 3 měsíců (31 200)', r.stav === 'odhad' && r.castka === 31200, r);
  txs.push(tx('2026-11-03', 200, 'jine'));
  r = C.radarPrijemMesice(D, 10, 2026, new Date(2026, 10, 16));
  t('6 dní po očekávané (10. 11.) ještě odhad', r.stav === 'odhad' && r.cekamDo.getDate() === 16, r);
  r = C.radarPrijemMesice(D, 10, 2026, new Date(2026, 10, 17));
  t('7. den: výplata nepřišla → jen skutečnost', r.stav === 'neprislo' && r.castka === 200, r);
  txs.push(tx('2026-11-11', 31680, 'mzda'));
  r = C.radarPrijemMesice(D, 10, 2026, new Date(2026, 10, 19));
  t('po výplatě skutečnost i s ostatními (31 880), výplata zvlášť', r.stav === 'skutecnost' && r.castka === 31880 && r.castkaHlavni === 31680 && r.ostatni === 200, r);
  t('karta Příjmy i „volně utratit“ ze stejné částky', /const expectedIncMonth = isCurrentMonth \? prijemM : totalInc;/.test(P) && /<div class="stat-value up">\$\{PR\.stav==='neprislo'\?'⚠️ ':''\}\$\{fmtB\(prijemM\)\}/.test(P));
  t('projekce konce měsíce ze stejného příjmu', /projectedSaldo = prijemM - projectedExp;/.test(P));
  t('druhá zelená čára „vč. ostatních“ + ostrý graf (devicePixelRatio)', /'vč\. ostatních '/.test(P) && /ctx\.setTransform\(dpr,0,0,dpr,0,0\)/.test(P) && /const scaleX=\(canvas\._W\|\|canvas\.width\)\/rect\.width/.test(P));
});

sekce('5) Do výplaty', () => {
  const P = R('projects.js', '../js/projects.js');
  t('výplata = ⭐ hlavní zdroj z okna', /const candH=typeof radarVyplatyZOkna==='function'\?radarVyplatyZOkna\(cand, D\):\(typeof jenHlavniPrijmy==='function'\?jenHlavniPrijmy\(cand, D\):cand\);   \/\/ v12\.98\n  if\(candH\.length\)\{/.test(P));
  t('zpoždění výplaty: starý cyklus běží až 6 dní', /if\(!paydayReal && !_bezZpozdeni && today\.getTime\(\)===_dnes\.getTime\(\)\)/.test(P) && /zpozdeni:true,cekamDo/.test(P));
  t('karty: Příjem · Utraceno · Projekce, pod nimi Volné · Denní limit', (() => { const i = P.indexOf('Příjem v cyklu'), j = P.indexOf('Utraceno v cyklu', i), k = P.indexOf("'Projekce do výplaty'", j), l = P.indexOf('Volné do výplaty</div>', k), m = P.indexOf("'Denní limit'", l); return i > 0 && j > i && k > j && l > k && m > l; })());
});

sekce('6) COICOP: kde chybí', () => {
  const H = R('helpers.js', '../js/helpers.js');
  const C = { DEFAULT_CATEGORIES: [{ id: 'cat1', coicop: 1 }], isTransferTx: () => false, txCZK: t => t.amount, Math, Object, String };
  vm.createContext(C);
  vm.runInContext(grab(H, 'computeCoicopAggregates'), C);
  const D = { categories: [{ id: 'cat1', name: 'Jídlo' }, { id: 'moje', name: 'Hobby', icon: '🎣' }, { id: 'spl', name: 'Splátky', coicopMimo: true }] };
  const e = (id, catId, amount) => ({ id, type: 'expense', catId, amount, name: 'x' + id, date: '2026-11-02' });
  const a = C.computeCoicopAggregates([e(1, 'cat1', 100), e(2, 'moje', 300), e(3, 'moje', 200), e(4, '', 50), e(5, 'spl', 4000), e(6, 'smazana', 70)], D);
  t('nezařazené: Hobby 500, bez kategorie 50, smazaná 70', a.unassigned === 620 && a.chybi[0].nazev === 'Hobby' && a.chybi[0].castka === 500 && a.chybi[0].pocet === 2, a.chybi);
  t('mimo spotřebu se nepočítá do „chybí“', a.mimo === 4000);
  t('bez kategorie a smazaná kategorie se nedají přiřadit tady', a.chybi.find(z => z.nazev === 'Bez kategorie').lzePriradit === false && a.chybi.find(z => z.nazev === 'Smazaná kategorie').lzePriradit === false);
  const S = { D: { categories: [{ id: 'moje', name: 'Hobby' }] }, ulozeno: 0 };
  const C2 = { getData: () => S.D, save: () => S.ulozeno++, Object, parseInt }; vm.createContext(C2);
  vm.runInContext(grab(H, 'coicopPriradit'), C2);
  C2.coicopPriradit('moje', '9');
  t('výběr oddílu se uloží ke kategorii a AI se už neptá', S.D.categories[0].coicop === 9 && S.D.categories[0].coicopAi.kat === 'potvrzeno' && S.ulozeno === 1);
  C2.coicopPriradit('moje', '0');
  t('„mimo spotřebu“', S.D.categories[0].coicopMimo === true && S.D.categories[0].coicop === undefined);
  const ad = R('spolecne.js', '../js/spolecne.js');   // v13.15 (A13): Komunita je v spolecne.js
  t('seznam pod hláškou v Komunitním přehledu', /coicopChybiHTML\(getData\(\), \(V && V\.mesice\) \|\| \[\], \(V && V\.n\) \|\| 1\)/.test(ad));
});

sekce('7) Modré tagy: čárka', () => {
  const ad = R('spolecne.js', '../js/spolecne.js'), html = R('app.html', '../app.html');   // v13.15 (A13): tagy v spolecne.js
  const C = { document: { getElementById: () => ({ style: {} }) } }; vm.createContext(C);
  vm.runInContext(grab(ad, 'tagsKeyHandler'), C);
  let zabrano = false; C.tagsKeyHandler({ key: ',', preventDefault: () => { zabrano = true; } });
  t('čárka se napíše', !zabrano);
  zabrano = false; C.tagsKeyHandler({ key: 'Enter', preventDefault: () => { zabrano = true; } });
  t('Enter dál neodešle formulář', zabrano);
  t('tlačítko „＋ další tag“', /onclick="tagsDalsi\(\)">＋ další tag<\/button>/.test(html) && /function tagsDalsi\(\)/.test(ad));
});

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
