// FinanceFlow · smoke test · v12.58 (S29) · Chytré pohledy: Skutečné slevy, Co kdyby zdražilo, Cena talíře, Skutečná hodinová mzda
// Negativní kontrola: na v12.57 padá (chytre.js neexistuje).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const ch = R('chytre.js', '../js/chytre.js'), inf = R('inflace.js', '../js/inflace.js'), rc = R('receipts.js', '../js/receipts.js'), kk = R('kalkulacky.js', '../js/kalkulacky.js'), html = R('app.html', '../app.html');
const RD = Date, TX = [];
const C = { console, Math, Object, Array, String, Number, Date: RD, Intl, isFinite, parseFloat,
  getTx: (m, y) => TX.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) - 1 === m), txCZK: x => x.amount, isTransferTx: x => !!x.transfer };
vm.createContext(C); vm.runInContext(ch.replace(/^const (_ch\w+) =/gm, 'var $1 ='), C);
const den = (s) => new RD(s + 'T12:00:00').getTime();

console.log('── 🏷️ Skutečné slevy ──');
const o = (key, d, cena, ks, akce, store) => ({ key, name: key, store: store || 'Albert', ts: den(d), unitPrice: cena, spend: cena * ks, discounted: !!akce });
const OBS = [o('maslo', '2026-08-10', 60, 1), o('maslo', '2026-09-10', 62, 1), o('maslo', '2026-10-10', 45, 2, 1),
  o('jogurt', '2026-08-10', 15, 2), o('jogurt', '2026-10-10', 15, 1, 1), o('jogurt', '2026-10-20', 16.5, 2, 1),
  o('syr', '2026-11-05', 25, 1, 1), o('kava', '2025-06-01', 100, 1), o('kava', '2025-07-01', 50, 4, 1)];
const X = C.chytreSlevy(OBS, den('2025-11-14'));
t('úspora = (běžná − zaplacená) × kusů; běžná je medián cen bez akce: máslo (61 − 45) × 2 = 32', X.usetreno === 32 && X.nej.length === 1 && X.nej[0].nazev === 'maslo' && X.nej[0].bezna === 61, X.nej);
t('akce za běžnou cenu nebo dráž se nepočítá jako úspora a je vypsaná (jogurt 15 a 16,50 proti běžným 15)', X.pocetFalesnych === 2 && X.falesne[0].zaplaceno === 16.5 && X.falesne[0].navic === 3 && X.falesne[1].navic === 0, X.falesne);
t('akce bez jediné běžné ceny se neposuzuje (sýr)', X.bezSrovnani === 1 && X.posouzeno === 3 && X.akci === 4, [X.bezSrovnani, X.posouzeno, X.akci]);
t('akce starší než 12 měsíců se nepočítají (káva z července 2025)', !X.nej.some(r => r.nazev === 'kava'));
t('bez období se počítá vše (káva: (100 − 50) × 4 = 200)', C.chytreSlevy(OBS).usetreno === 232);
t('sleva do 2 % je ještě „běžná cena“ (59,90 proti 61)', C.chytreSlevy([o('m', '2026-01-01', 61, 1), o('m', '2026-02-01', 59.9, 1, 1)]).pocetFalesnych === 1 && C.chytreSlevy([o('m', '2026-01-01', 61, 1), o('m', '2026-02-01', 59, 1, 1)]).pocetFalesnych === 0);
t('prázdná data nespadnou', (x => x.usetreno === 0 && x.akci === 0)(C.chytreSlevy([])) && C.chytreSlevy(null).akci === 0);

console.log('── 📈 Co kdyby zdražilo ──');
const tx = (d, kc, cat, x) => TX.push(Object.assign({ type: 'expense', amount: kc, date: d, catId: cat }, x || {}));
tx('2026-08-05', 6000, 'jidlo'); tx('2026-09-05', 8000, 'jidlo'); tx('2026-10-05', 7000, 'jidlo'); tx('2026-10-06', 3000, 'auto'); tx('2026-10-07', 999, 'jidlo', { splitParent: true }); tx('2026-10-08', 5000, 'x', { transfer: true });
tx('2026-11-03', 9999, 'jidlo');                                   // běžící měsíc se nepočítá
tx('2026-05-03', 50000, 'auto');                                   // před dírou (červen, červenec bez výdajů)
const D = { categories: [{ id: 'jidlo', name: 'Jídlo', icon: '🛒' }, { id: 'auto', name: 'Doprava' }] };
const K = C.chytreRocniUtrata(D, new RD(2026, 10, 14));
t('průměr 3 dokončených měsíců × 12: jídlo (6 000 + 8 000 + 7 000) ÷ 3 × 12 = 84 000, doprava 12 000', K.mesicu === 3 && Math.round(K.radky[0].rocne) === 84000 && K.radky[0].nazev === 'Jídlo' && Math.round(K.radky[1].rocne) === 12000 && Math.round(K.celkem) === 96000, K);
t('běžící měsíc, rodič rozdělené platby, převod a měsíce před dírou se nepočítají', !K.radky.some(r => r.rocne > 90000) && K.radky.length === 2);
const Dr = C.chytreRocniDruhy([{ spend: 300, ts: den('2026-10-01'), pod: { nazev: 'Pečivo' } }, { spend: 100, ts: den('2026-11-10'), pod: { nazev: 'Pečivo' } }, { spend: 500, ts: den('2026-11-01'), pod: null }, { spend: 900, ts: den('2025-01-01'), pod: { nazev: 'Pečivo' } }], new RD(2026, 10, 14, 12));
t('druhy z účtenek: jen s druhem a z posledního roku, přepočet podle počtu dní s daty (400 Kč za 44 dní)', Dr.radky.length === 1 && Dr.dni === 44 && Math.round(Dr.radky[0].rocne) === Math.round(400 * 365 / 44), Dr);
t('procento jen 5 / 10 / 20, výchozí 10', (/\[5, 10, 20\]\.includes\(\+chytreCfg\(\)\.zdrazeni\) \? \+chytreCfg\(\)\.zdrazeni : 10/.test(ch) || /p >= 1 && p <= 30 \? p : 10/.test(ch)));

console.log('── 🍽️ Cena talíře ──');
const T = C.chytreTalir([{ nazev: 'Kuřecí prsa', utrata: 200, gramy: 1000, kcal: 110, bilkoviny: 23 }, { nazev: 'Čočka', utrata: 40, gramy: 500, kcal: 350, bilkoviny: 24 }, { nazev: 'Čočka', utrata: 40, gramy: 500, kcal: 350, bilkoviny: 24 },
  { nazev: 'Olej', utrata: 50, gramy: 1000, kcal: 900, bilkoviny: 0 }, { nazev: 'Bez váhy', utrata: 99, gramy: 0, kcal: 100, bilkoviny: 10 }, { nazev: 'Bez živin', utrata: 99, gramy: 100, kcal: NaN, bilkoviny: NaN }]);
t('čočka: 80 Kč za 240 g bílkovin → 33,3 Kč / 100 g; kuře 200 Kč za 230 g → 87 Kč', Math.abs(T.bilkLevne[0].naBilk - 80 / 240 * 100) < 1e-9 && T.bilkLevne[0].nazev === 'Čočka' && Math.round(T.bilkLevne[1].naBilk) === 87, T.bilkLevne);
t('olej nemá bílkoviny → v žebříčku bílkovin není, ale je nejlevnější kalorie (50 Kč za 9 000 kcal = 5,6 Kč / 1 000 kcal)', !T.bilkLevne.some(r => r.nazev === 'Olej') && T.kcalLevne[0].nazev === 'Olej' && Math.abs(T.kcalLevne[0].naKcal - 50 / 9000 * 1000) < 1e-9);
t('celek: 330 Kč, 13 600 kcal, 470 g bílkovin; položky bez váhy nebo živin se nepočítají', T.utrata === 330 && T.kcal === 1100 + 3500 + 9000 && T.bilk === 470 && T.polozek === 3 && Math.abs(T.naKcal - 330 / 13600 * 1000) < 1e-9, [T.utrata, T.kcal, T.bilk]);
const P = C.chytreTalirPolozky([{ store: 'A', date: '2026-10-01', total: 1, items: [{ name: 'Banán', w: 1000 }] }, { store: 'A', date: '2026-10-01', total: 1, items: [{ name: 'Banán', w: 1000 }] }, { store: 'B', date: '2026-01-01', total: 2, items: [{ name: 'Starý', w: 500 }] }],
  '2026-08-16', { utrata: () => 30, ziviny: () => ({ zdroj: 'nutri', jedle: 0.64, kcal: 90, bilkoviny: 1.1 }), jeJidlo: () => true, gramy: it => it.w });
t('NutriDatabáze udává hodnoty na jedlý podíl → banán 1 000 g × 64 % = 640 g; duplicitní a staré účtenky se přeskočí', P.length === 1 && P[0].gramy === 640 && P[0].zdroj === 'nutri', P);
t('u hodnot z NutriDatabáze je povinná citace', /zNutri && typeof nutriCitaceHTML === 'function' \? '<br>' \+ nutriCitaceHTML\(\)/.test(ch));

console.log('── ⏱️ Skutečná hodinová mzda ──');
const M = C.chytreMzda({ hodinovka: 200, hodinDen: 8, dni: 21, kmTam: 20, minTam: 30, kcKm: 4 });
t('(33 600 − 3 360) ÷ (168 + 21) = 160 Kč; dojíždění ukrojí 40 Kč = 20 %', M.mzda === 33600 && M.cestaKc === 3360 && M.cestaH === 21 && M.skutecna === 160 && M.rozdil === 40 && M.pct === 20, M);
t('za rok 252 hodin a 40 320 Kč na cestě; denně 60 minut a 160 Kč', M.rocneCestaH === 252 && M.rocneCestaKc === 40320 && M.denCestaMin === 60 && M.denCestaKc === 160);
t('jen čas bez nákladů (MHD s 0 Kč/km): 33 600 ÷ 189 = 177,8', C.chytreMzda({ hodinovka: 200, hodinDen: 8, dni: 21, kmTam: 0, minTam: 30, kcKm: 0 }).skutecna === 177.8);
t('bez dojíždění je skutečná = čistá; bez hodinovky nebo dní nejde počítat', C.chytreMzda({ hodinovka: 200, hodinDen: 8, dni: 21 }).skutecna === 200 && C.chytreMzda({ hodinovka: 0, dni: 21 }) === null && C.chytreMzda({ hodinovka: 200, dni: 0 }) === null);
t('nesmyslné vstupy (záporné, text) se berou jako 0', C.chytreMzda({ hodinovka: 200, hodinDen: 8, dni: 21, kmTam: -5, minTam: 'x', kcKm: 4 }).skutecna === 200);
t('psaní do pole přepočítá jen výsledek (stránka se nepřekresluje)', /oninput="chytreMzdaZmena\(\)"/.test(ch) && /getElementById\('chytreMzdaVysl'\); if \(el\) el\.innerHTML = chytreMzdaVysledek/.test(ch) && !/chytreMzdaZmena[\s\S]{0,700}renderKalkulacky\(\)/.test(ch));

console.log('── zapojení ──');
t('Inflace: karta Skutečné slevy; Co kdyby zdražilo je v Inflaci (v12.58) nebo v Kalkulačkách (od v12.59)', /if \(typeof chytreSlevyCard === 'function'\) h \+= chytreSlevyCard\(all\.obs\)/.test(inf) && (/chytreZdrazeniCard\(getData\(\), all\.obs\)/.test(inf) || /chytreZdrazeniCard\(D, /.test(kk) || /chytreZdrazeniTelo\(D, /.test(kk)));
t('DNA nákupu → Živiny: karta Cena talíře; Kalkulačky: Skutečná hodinová mzda', /\+ \(typeof chytreTalirHTML === 'function' \? chytreTalirHTML\(\) : ''\)/.test(rc) && (/\+ \(typeof chytreMzdaCard === 'function' \? chytreMzdaCard\(D\) : ''\)/.test(kk) || /chytreMzdaTelo\(D\)/.test(kk)));
t('skript chytre.js je v app.html', /<script src="js\/chytre\.js\?v=[0-9a-f]{16}"/.test(html));

console.log(`\n${bad ? '❌' : '✅'} v12.58: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
