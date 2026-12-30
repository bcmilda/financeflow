// FinanceFlow · smoke test · v12.51 (S29) · Predikce × skutečnost po kategoriích (Deník → Report), Verze na konci adminu
// Negativní kontrola: na v12.50 padá (denikPredikceTabulka neexistuje, Report nemá stranu Predikce).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };
const pj = R('projects.js', '../js/projects.js'), rp = R('report-mesicni.js', '../js/report-mesicni.js'), ad = R('admin.js', '../js/admin.js');

const RD = Date; class FD extends RD { constructor(...a) { a.length ? super(...a) : super(2026, 10, 14, 10); } static now() { return new RD(2026, 10, 14, 10).getTime(); } }
const cats = [{ id: 'jidlo', name: 'Jídlo', type: 'expense', icon: '🛒' }, { id: 'byd', name: 'Bydlení', type: 'expense' }, { id: 'nova', name: 'Nová', type: 'expense' }, { id: 'nic', name: 'Nic', type: 'expense' }, { id: 'mzda', name: 'Výplata', type: 'income' }];
const PRED = { jidlo: 8000, byd: 12000, mzda: 30000 }, HIST = { jidlo: 7900, byd: 12000, mzda: 30000 };   // nova: bez historie
let SKUT = { jidlo: 9000, byd: 12000, nova: 500, mzda: 31680 };
const C = { console, Date: FD, Math, Object, S: { diary: {} }, viewingUid: null, escHtml: x => String(x), fmtB: v => v + ' Kč', getData: () => C.Dd,
  _denikKey: (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`,
  predictCat: (id) => PRED[id] ?? null, getHistAvg: (id) => HIST[id] ?? null, getActual: (id) => SKUT[id] || 0 };
C.Dd = { categories: cats, transactions: [] }; C.window = C; vm.createContext(C);
vm.runInContext(['denikPredKat', 'denikPredikceTabulka', 'denikPredZdrojText', '_denikPredTabHTML'].map(n => grab(pj, n)).join('\n'), C);

console.log('── snímek a tabulka ──');
const pk = C.denikPredKat(C.Dd, 9, 2026);
t('snímek nese predikci po kategoriích (e = výdaje, i = příjmy), jen kladné', JSON.stringify(pk) === JSON.stringify({ e: { jidlo: 8000, byd: 12000 }, i: { mzda: 30000 } }), pk);
t('_denikBuildSnap ukládá predKat', /predKat: denikPredKat\(D,m,y\)/.test(pj));
let T = C.denikPredikceTabulka(C.Dd, 9, 2026);
t('bez snímku: predikce živě z historie (v12.52)', T.zdroj === 'zivy' && T.snimek === null);
t('řádky seřazené podle velikosti, kategorie bez predikce i útraty vynechaná', T.vydaje.radky.map(x => x.id).join() === 'byd,jidlo,nova');
t('rozdíl = skutečnost − predikce (Jídlo +1 000)', T.vydaje.radky[1].rozdil === 1000 && T.vydaje.radky[0].rozdil === 0);
t('kategorie bez historie má predikci 0 (ne „přesnou“ z téhož měsíce)', T.vydaje.radky[2].pred === 0 && T.vydaje.radky[2].skut === 500);
t('součty a saldo', T.vydaje.pred === 20000 && T.vydaje.skut === 21500 && T.prijmy.skut === 31680 && T.saldoPred === 10000 && T.saldoSkut === 10180, [T.vydaje, T.saldoPred, T.saldoSkut]);
C.S.diary['2026-10'] = { createdAt: new RD(2026, 9, 1).getTime(), day: 1, predExp: 21000, predKat: { e: { jidlo: 9500, byd: 11500 }, i: { mzda: 29000 } } };
T = C.denikPredikceTabulka(C.Dd, 9, 2026);
t('se snímkem: predikce dál živá, snímek jen jako poznámka (v12.52)', T.zdroj === 'zivy' && T.vydaje.radky.find(x => x.id === 'jidlo').pred === 8000 && T.snimek.vydaje === 21000);
SKUT = Object.assign({}, SKUT, { jidlo: 9700 });
t('skutečnost je živá – doplněná transakce se promítne', C.denikPredikceTabulka(C.Dd, 9, 2026).vydaje.radky.find(x => x.id === 'jidlo').skut === 9700);
C.S.diary['2026-11'] = { createdAt: new RD(2026, 10, 9).getTime(), day: 9, predExp: 1, predKat: { e: { jidlo: 8000 }, i: {} } };
T = C.denikPredikceTabulka(C.Dd, 10, 2026);
t('běžící měsíc je označený', T.bezi);
t('budoucí měsíc: jen predikce, skutečnost 0', (x => x.budouci && x.vydaje.skut === 0 && x.vydaje.pred === 20000)(C.denikPredikceTabulka(C.Dd, 11, 2026)));
t('starší snímek běžícího měsíce se doplní o predKat', /!S\.diary\[key\]\.predKat\)\{ S\.diary\[key\]\.predKat=denikPredKat\(D,m,y\)/.test(pj));

console.log('── Deník ──');
const h = C._denikPredTabHTML(C.Dd, 9, 2026);
t('list v Deníku: Predikce / Skutečnost / Rozdíl, Výdaje i Příjmy, Celkem', /Predikce a skutečnost po kategoriích/.test(h) && /Výdaje/.test(h) && /Příjmy/.test(h) && (h.match(/Celkem/g) || []).length === 2 && /8000 Kč/.test(h) && /9700 Kč/.test(h));
t('list říká, odkud predikce je, a že skutečnost je živá', /přepočítává se živě/.test(h) && /aplikace čekala výdaje 21000 Kč/.test(h) && /Skutečnost se počítá živě/.test(h));
t('list je zapojený do stránky Deníku', /\$\{_denikPredTabHTML\(D,m,y\)\}/.test(pj));

console.log('── Report ──');
const Rr = { Math, Date: FD, _rpE: x => String(x), _rpKc: v => Math.round(v) + ' Kč', _rpTop: () => '', RP_MES: Array(12).fill('říjen'), denikPredZdrojText: C.denikPredZdrojText }; vm.createContext(Rr); vm.runInContext(grab(rp, '_rpProPredikce'), Rr);
const strana = Rr._rpProPredikce({ m: 9, y: 2026, _stran: 6, pred: C.denikPredikceTabulka(C.Dd, 9, 2026) }, 5);
t('strana Predikce a skutečnost: nadpis říká výsledek, tabulky výdajů a příjmů, číslo strany', /Výdaje 22200 Kč – o 11 % víc, než čekala predikce \(20000 Kč\)/.test(strana) && (strana.match(/<table>/g) || []).length === 2 && /5 \/ 6/.test(strana), strana.slice(0, 400));
t('prázdná tabulka = žádná strana', Rr._rpProPredikce({ pred: { prazdna: true } }, 5) === '' && Rr._rpProPredikce({ pred: null }, 5) === '');
const mnoho = { radky: Array.from({ length: 25 }, (_, i) => ({ nazev: 'K' + i, pred: 100, skut: 110, rozdil: 10 })), pred: 2500, skut: 2750, rozdil: 250 };
const s2 = Rr._rpProPredikce({ m: 9, y: 2026, _stran: 5, pred: { vydaje: mnoho, prijmy: { radky: [], pred: 0, skut: 0, rozdil: 0 }, zdroj: 'prepocet', saldoPred: 0, saldoSkut: 0 } }, 4);
t('dlouhá tabulka se sbalí do „Ostatní (8 kategorií)“ – vejde se na stranu', /Ostatní \(10 kategorií\)/.test(s2) && (s2.match(/<tr/g) || []).length <= 34);
t('Report bere tabulku z Deníku a počítá stránky', /pred = denikPredikceTabulka\(D, m, y\)/.test(rp) && /predStr \? _rpProPredikce\(rd, obchStr \? 5 : 4\)/.test(rp) && /rd\._stran = pro \? 4 \+ \(obchStr \? 1 : 0\) \+ \(predStr \? 1 : 0\) : 2/.test(rp));

console.log('── admin ──');
const tabs = [...ad.matchAll(/id="atab-([a-z]+)"\s+onclick="switchAdminTab/g)].map(m => m[1]);
t('Verze je poslední záložka admin panelu', tabs[tabs.length - 1] === 'verze' && tabs.includes('nutri'), tabs.slice(-3));

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
