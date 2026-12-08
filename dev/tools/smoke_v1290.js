// FinanceFlow · smoke test · v12.90 · cenové rozpětí a skrytá akce z regálu (Zdražování, Inflace,
//  Slevy), 🎯 Finanční radar → 🛍️ Drobné nákupy a placení kartou, převodník měn bez SKK
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };
const H = R('js/helpers.js'), RC = R('js/receipts.js'), IN = R('js/inflace.js'), PR = R('js/projects.js');
const c = { console, Math, Object, isFinite, Date, JSON, window: {} }; c.window = c; vm.createContext(c);
vm.runInContext(H.slice(H.indexOf('const CENA_AKCE_PRAH'), H.indexOf('window.cenaAkce')), c);
const den = n => Date.UTC(2026, 0, 1) + n * 864e5;
const P = a => a.map(([d, cena, sleva]) => ({ ts: den(d), cena, sleva: !!sleva }));
const roz = a => c.cenaRozpeti(P(a));
const zn = a => roz(a).body.map(x => x.akce ? '*' : '.').join('');

console.log('── skrytá akce z regálu ──');
t('akce uprostřed (49,90 → 39,90 → 49,90) se pozná a zdražení je 0 %', zn([[0, 49.9], [20, 49.9], [40, 39.9], [60, 49.9]]) === '..*.' && roz([[0, 49.9], [20, 49.9], [40, 39.9], [60, 49.9]]).zmena === 0);
t('PRVNÍ nákup v akci neudělá z návratu zdražení (39,90 → 49,90 → 49,90 = 0 %)', zn([[0, 39.9], [20, 49.9], [40, 49.9]]) === '*..' && roz([[0, 39.9], [20, 49.9], [40, 49.9]]).zmena === 0);
t('POSLEDNÍ nákup v akci nezakryje běžnou cenu (49,90 · 49,90 · 39,90 → běžná 49,90)', zn([[0, 49.9], [30, 49.9], [60, 39.9]]) === '..*' && roz([[0, 49.9], [30, 49.9], [60, 39.9]]).bezna === 49.9);
t('skutečné zdražení, které vydrželo (39,90 ×2 přes 40 dní → 49,90 ×2) = +25 %', zn([[0, 39.9], [40, 39.9], [80, 49.9], [100, 49.9]]) === '....' && Math.round(roz([[0, 39.9], [40, 39.9], [80, 49.9], [100, 49.9]]).zmena) === 25);
t('zdražení až posledním nákupem se počítá (dražší cena akce není)', Math.round(roz([[0, 39.9], [40, 39.9], [80, 39.9], [100, 49.9]]).zmena) === 25);
t('trvalé zlevnění (39,90 dvakrát 60 dní od sebe) není akce = −20 %', zn([[0, 49.9], [30, 49.9], [60, 39.9], [120, 39.9]]) === '....' && Math.round(roz([[0, 49.9], [30, 49.9], [60, 39.9], [120, 39.9]]).zmena) === -20);
t('dva nákupy během jedné akce (5 dní) jsou obě akce', zn([[0, 49.9], [20, 39.9], [25, 39.9], [50, 49.9]]) === '.**.');
t('NEGATIVNÍ: pokles o 10 % akce není (hranice 15 %)', zn([[0, 49.9], [20, 44.9], [40, 49.9]]) === '...');
t('NEGATIVNÍ: jen 2 nákupy – akci od zdražení poznat nejde, nic se neoznačí', zn([[0, 39.9], [40, 49.9]]) === '..' && Math.round(roz([[0, 39.9], [40, 49.9]]).zmena) === 25);
t('sleva na účtence je akce vždy', zn([[0, 49.9], [20, 49.9, true], [40, 49.9]]) === '.*.');
const r1 = c.cenaRozpeti([{ ts: den(0), cena: 49.9 }, { ts: den(20), cena: 39.9, qty: 2 }, { ts: den(40), cena: 49.9 }]);
t('rozpětí 39,90 – 49,90, běžná 49,90; odhad úspory (49,90 − 39,90) × 2 = 20 Kč', r1.min === 39.9 && r1.max === 49.9 && r1.bezna === 49.9 && Math.round(r1.usetrenoRegal) === 20);

console.log('── Inflace: první / poslední BĚŽNÁ cena ──');
vm.runInContext('const _median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };' + vyber(IN, '_inflCompute'), c);
const o = (d, cena, extra) => Object.assign({ key: 'maslo|ks', name: 'Máslo', store: 'Lidl', date: '', ts: den(d), unit: 'ks', unitPrice: cena, spend: cena, discounted: false }, extra || {});
const comp = c._inflCompute([o(0, 39.9, { akceRegal: true }), o(20, 49.9), o(40, 49.9)], den(50));
t('první nákup v akci → zdražení 0 % (dřív +25 %)', comp.rows[0].pctFL === 0, comp.rows[0]);
t('řádek ví o akci z regálu', comp.rows[0].akciRegal === 1 && comp.rows[0].anyDisc);
t('NEGATIVNÍ: bez akce dál +25 %', Math.round(c._inflCompute([o(0, 39.9), o(20, 49.9), o(40, 49.9)], den(50)).rows[0].pctFL) === 25);
t('přepínač „Bez akcí“ vynechá i akce z regálu', /const zaklad = _inflInclDiscount \? all\.obs : all\.obs\.filter\(o => !o\.discounted && !o\.akceRegal\);/.test(IN));
t('sběr cen označí akce z regálu (cenaAkce)', /if \(x\.akce === 'regal'\) x\.o\.akceRegal = true;/.test(IN));

console.log('── Zdražování: běžná cena a rozpětí na kartě ──');
t('změna ze společného rozpětí (prvniBezna → bezna)', /const first = _rozpOk \? rozp\.prvniBezna : deduped\[0\]\.price;/.test(RC) && /const last = _rozpOk \? rozp\.bezna : deduped\[deduped\.length-1\]\.price;/.test(RC));
t('karta: rozpětí „nejníž · běžně · nejvýš“ a štítek 🏷️ akce v historii', /běžně \$\{fmtP\(rz\.bezna\)\} Kč/.test(RC) && /🏷️ akce<\/span>/.test(RC));

console.log('── 💸 Slevy: akce z regálu (odhad) ──');
const s2 = { console, Math, Object, isFinite, Date, JSON, normName: x => String(x || '').toLowerCase().replace(/\d+\s*g\b/g, '').trim(), escHtml: x => String(x), fmtP: x => String(x).replace('.', ','), fmtB: x => x + ' Kč', normalizeStoreName: x => x };
vm.createContext(s2);
vm.runInContext(H.slice(H.indexOf('const CENA_AKCE_PRAH'), H.indexOf('window.cenaAkce')) + vyber(RC, 'rcptAkceRegal') + vyber(RC, 'rcptAkceRegalHTML'), s2);
const U = (d, cena, extra) => ({ store: 'Lidl', date: '2026-' + d, items: [Object.assign({ name: 'Máslo 250g', price: cena, qty: 1 }, extra || {})] });
const ucty = [U('09-01', 54.9), U('09-20', 54.9), U('10-05', 39.9), U('10-25', 54.9), U('11-10', 54.9, { discount: 10 })];
const A = s2.rcptAkceRegal(ucty);
t('akce z regálu 5. 10. (39,90 místo 54,90) = ušetřeno 15 Kč', A.length === 1 && A[0].date === '2026-10-05' && A[0].usetreno === 15, A);
t('NEGATIVNÍ: sleva na účtence (11. 10.) se do odhadu nepočítá – je ve slevách na účtence', !A.some(x => x.date === '2026-11-10'));
const AH = s2.rcptAkceRegalHTML(ucty, new Date(2026, 9, 15));
t('karta: „tento měsíc ≈ 15 Kč“ a vysvětlení odhadu', /≈ 15 Kč<\/div><div[^>]*>tento měsíc/.test(AH) && /Je to odhad/.test(AH), AH.slice(0, 500));
t('karta je v záložce 💸 Slevy', /html \+= rcptAkceRegalHTML\(receipts,/.test(RC));

console.log('── 🎯 Finanční radar → 🛍️ Drobné nákupy a karta ──');
const p2 = { console, Math, Object, Date, JSON, isFinite, txCZK: t => t.amount, isTransferTx: () => false, normalizeStoreName: x => x, rpJeZaloha: () => false,
  getPayTypes: () => [{ id: 'cash', name: 'Hotovost' }, { id: 'card', name: 'Platební karta' }, { id: 'p1', name: 'Kreditní karta' }], escHtml: x => String(x), fmtB: x => x + ' Kč' };
vm.createContext(p2);
vm.runInContext('const RADAR_DROBNE = { dni: 90, navstev: 3, polozkaMax: 60, utrataMin: 500 };' + vyber(PR, 'radarDrobneData') + vyber(PR, 'radarDrobneHTML'), p2);
const tx = (d, amount, payType) => ({ type: 'expense', amount, date: d, payType });
const rc = (d, store, total, n, cena) => ({ date: d, store, total, items: Array.from({ length: n }, () => ({ name: 'x', price: cena, qty: 1 })) });
const D = { transactions: [tx('2026-11-02', 900, 'card'), tx('2026-11-10', 50, 'cash'), tx('2026-10-20', 50, 'p1'), tx('2026-11-15', 500)],
  receipts: [rc('2026-08-15', 'Pepco', 300, 6, 50), rc('2026-10-01', 'Pepco', 400, 10, 40), rc('2026-11-01', 'Pepco', 450, 9, 50), rc('2026-11-20', 'Pepco', 350, 7, 50),
    rc('2026-10-05', 'Kaufland', 1500, 12, 125), rc('2026-10-20', 'Kaufland', 1500, 12, 125), rc('2026-11-12', 'Kaufland', 1500, 12, 125),
    rc('2026-11-01', 'Action', 200, 8, 25), rc('2026-11-05', 'Action', 200, 8, 25) ] };
const Rd = p2.radarDrobneData(D, 10, 2026, new Date(2026, 10, 28));
t('kartou 950 z 1 000 Kč s typem platby = 95 % (vlastní typ „Kreditní karta“ se počítá jako karta)', Math.round(Rd.podilKarta * 100) === 95 && Rd.pocetKarta === 2, Rd);
t('výdaj bez typu platby se do podílu nepočítá, ale ví se o něm', Rd.bezTypu === 500 && Rd.sTypem === 1000);
t('Pepco: 3 návštěvy, 1 200 Kč, ø 46 Kč za položku → obchod s drobnými nákupy', Rd.obchody.length === 1 && Rd.obchody[0].obchod === 'Pepco' && Rd.obchody[0].navstev === 3 && Rd.obchody[0].utrata === 1200 && Math.round(Rd.obchody[0].cenaPolozky) === 46, Rd.obchody);
t('trend proti předchozím 90 dnům: 1 200 vs 300 Kč = +300 %', Math.round(Rd.obchody[0].trend) === 300);
t('NEGATIVNÍ: Kaufland (položka 125 Kč) ani Action (2 návštěvy, 400 Kč) do drobných nepatří', !Rd.obchody.some(o => o.obchod !== 'Pepco'));
const Hh = p2.radarDrobneHTML(D, 10, 2026, new Date(2026, 10, 28));
t('karta: podíl karty s upozorněním (≥ 70 %), obchod a odhad za rok', /💳 Kartou <b>95 %<\/b>/.test(Hh) && /Kartou se podle studií utrácí víc/.test(Hh) && /Pepco/.test(Hh) && /4800 Kč ročně/.test(Hh), Hh.slice(0, 600));
t('NEGATIVNÍ: bez plateb s typem a bez drobných obchodů se karta neukáže', p2.radarDrobneHTML({ transactions: [], receipts: [] }, 10, 2026, new Date(2026, 10, 28)) === '');
t('karta je ve Finančním radaru (Měsíc) před Kvartálním přehledem', /\$\{typeof radarDrobneHTML === 'function' \? radarDrobneHTML\(D, S\.curMonth, S\.curYear\) : ''\}\s*<!-- KVARTÁLNÍ PŘEHLED -->/.test(PR));

console.log('── převodník měn bez SKK ──');
const DB = R('js/debts.js'), AP = R('app.html');
t('SKK není v kurzech ani v převodníku', !/SKK:1\.0/.test(DB) && !/value="SKK"/.test(AP) && !/SKK:1\.0/.test(R('js/premium.js')));
const f = { console }; vm.createContext(f);
vm.runInContext(DB.match(/const _FX_RATES = \{[^}]*\};/)[0] + vyber(DB, '_fxToCzk') + ';this.fx=_fxToCzk;', f);
t('starý záznam v SKK se přepočte pevným kurzem (30,126 SKK = 1 €), ne 1:1', Math.abs(f.fx('SKK') - 25.3 / 30.126) < 1e-9 && f.fx('EUR') === 25.3 && f.fx('CZK') === 1);

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
