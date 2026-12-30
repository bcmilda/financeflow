// FinanceFlow · smoke test · v12.52 (S29) · živá predikce s podkategoriemi, Deník pro všechny, „životní styl 0 %“, grafy (ostré, otáčení, prsty)
// Negativní kontrola: na v12.51 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };
const pj = R('projects.js', '../js/projects.js'), rp = R('report-mesicni.js', '../js/report-mesicni.js'), ch = R('charts.js', '../js/charts.js');

console.log('── predikce × skutečnost: živě a s podkategoriemi ──');
const RD = Date; class FD extends RD { constructor(...a) { a.length ? super(...a) : super(2026, 10, 15, 10); } }
const cats = [{ id: 'mzda', name: 'Výplata', type: 'income', subs: ['Základní plat', 'Prémie'] }, { id: 'jidlo', name: 'Jídlo', type: 'expense', subs: ['Obědy', 'Nákup'] }];
let HIST = { 'mzda|': 30000, 'mzda|Základní plat': 30000, 'jidlo|': 8000, 'jidlo|Obědy': 800, 'jidlo|Nákup': 7200 };
const SK = { 'mzda|': 31680, 'mzda|Základní plat': 31680, 'jidlo|': 9000, 'jidlo|Obědy': 840, 'jidlo|Nákup': 8160 };
const C = { console, Date: FD, Math, Object, S: { diary: {} }, viewingUid: null, escHtml: x => String(x), fmtB: v => v + ' Kč',
  _denikKey: (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`,
  getHistAvg: (id, sub) => HIST[id + '|' + (sub || '')] ?? null, predictCat: (id, sub) => HIST[id + '|' + (sub || '')] ?? null, getActual: (id, sub) => SK[id + '|' + (sub || '')] || 0 };
C.Dd = { categories: cats }; C.window = C; vm.createContext(C);
vm.runInContext(['denikPredikceTabulka', 'denikPredZdrojText', '_denikPredTabHTML'].map(n => grab(pj, n)).join('\n'), C);
C.S.diary['2026-10'] = { createdAt: new RD(2026, 9, 1).getTime(), day: 1, predExp: 6000, predInc: 30000, predKat: { e: { jidlo: 6000 }, i: { mzda: 30000 } } };
let T = C.denikPredikceTabulka(C.Dd, 9, 2026);
t('predikce se počítá živě, ne ze zmrazeného snímku (8 000, ne 6 000)', T.vydaje.pred === 8000 && T.zdroj === 'zivy', T.vydaje);
HIST['jidlo|'] = 8500;   // zpětně doplněná data v předchozích měsících
t('zpětné doplnění starších měsíců predikci upraví', C.denikPredikceTabulka(C.Dd, 9, 2026).vydaje.pred === 8500);
t('snímek ze začátku měsíce zůstává jako poznámka', T.snimek && T.snimek.vydaje === 6000 && T.snimekJiny && /Na začátku měsíce \(snímek 1\. 10\. 2026\) aplikace čekala výdaje 6000 Kč/.test(C.denikPredZdrojText(T)));
t('podkategorie: řádky ↳ s predikcí, skutečností a rozdílem', JSON.stringify(T.prijmy.radky[0].pod) === JSON.stringify([{ nazev: 'Základní plat', pred: 30000, skut: 31680, rozdil: 1680 }]) && T.vydaje.radky[0].pod.map(p => p.nazev).join() === 'Nákup,Obědy');
t('podkategorie bez historie ani útraty se vynechá (Prémie)', !T.prijmy.radky[0].pod.some(p => p.nazev === 'Prémie'));
const h = C._denikPredTabHTML(C.Dd, 9, 2026);
t('Deník ukazuje podkategorie ↳ a živý zdroj', /↳ Základní plat/.test(h) && /↳ Obědy/.test(h) && /přepočítává se živě/.test(h));
const Rr = { Math, Date: FD, _rpE: x => String(x), _rpKc: v => Math.round(v) + ' Kč', _rpTop: () => '', RP_MES: Array(12).fill('říjen'), denikPredZdrojText: C.denikPredZdrojText }; vm.createContext(Rr); vm.runInContext(grab(rp, '_rpProPredikce'), Rr);
const st = Rr._rpProPredikce({ m: 9, y: 2026, _stran: 6, pred: T }, 5);
t('Report: stejná tabulka s podkategoriemi', /↳ Základní plat/.test(st) && /↳ Nákup/.test(st) && /Stejná tabulka je v Deníku/.test(st));
const mnoho = { radky: Array.from({ length: 12 }, (_, i) => ({ nazev: 'K' + i, pred: 100, skut: 110, rozdil: 10, pod: Array.from({ length: 4 }, (_, j) => ({ nazev: `P${i}.${j}`, pred: 25, skut: 27, rozdil: 2 })) })), pred: 1200, skut: 1320, rozdil: 120 };
const s2 = Rr._rpProPredikce({ m: 9, y: 2026, _stran: 5, pred: { vydaje: mnoho, prijmy: { radky: [], pred: 0, skut: 0, rozdil: 0 }, saldoPred: 0, saldoSkut: 0 } }, 4);
t('Report: tabulka výdajů nejvýš 30 řádků (podkategorie jen kam se vejdou) – strana nepřeteče', (s2.match(/<tr/g) || []).length - 2 <= 30 && /↳ P0\.0/.test(s2), (s2.match(/<tr/g) || []).length);

console.log('── Deník pro všechny, životní styl ──');
t('Deník bez omezení na admina (stránka i menu)', !/Deník je zatím dostupný jen pro administrátora/.test(pj) && /if\(denikNav\) denikNav\.style\.display = 'block';/.test(R('spolecne.js', '../js/spolecne.js')) && /<div id="denikNavItem">/.test(R('app.html', '../app.html')));
const cesta = grab(pj, '_denikCestaHTML');
t('„Životní styl spotřebuje X % příjmu“ počítá výdaje podle typu (incSum/expSum), ne podle znaménka', /const inc = incSum\(_tx, D\), exp = expSum\(_tx, D\);/.test(cesta) && !/if\(a>0\) inc\+=a; else exp\+=Math\.abs\(a\);/.test(cesta));
const Z = { S: { curMonth: 9, curYear: 2026 }, Date: FD, Math, getData: () => ({ debts: [], transactions: [] }), getTx: (m) => m, isTransferTx: () => false, txCZK: () => 0,
  incSum: () => 30000, expSum: () => 21000, computeObrazSubmetrics: s => ({ expRatioNow: s[5].exp / s[5].inc, expRatioBase: s[0].exp / s[0].inc }) };
vm.createContext(Z); vm.runInContext(cesta, Z);
t('kladné částky výdajů → 70 % (dřív 0 %)', /spotřebuje <b[^>]*>70 %<\/b>/.test(Z._denikCestaHTML()), Z._denikCestaHTML().slice(0, 300));

console.log('── grafy ──');
const G = { window: { devicePixelRatio: 3 }, Math }; vm.createContext(G); vm.runInContext(grab(ch, 'ffPlatno') + grab(ch, 'ffVyskaGrafu'), G);
let trans = null; const cv = { dataset: {}, style: {}, getAttribute: () => '160', getContext: () => ({ setTransform: (...a) => { trans = a; }, clearRect() {} }) };
G.ffPlatno(cv, 344, 290);
t('plátno ve vyšším rozlišení (DPR 3 → ×4 max), logická velikost v CSS', cv.width === 1376 && cv.height === 1160 && cv.style.width === '344px' && cv.style.height === '290px' && trans[0] === 4);
G.ffPlatno(cv, 2000, 200);
t('široké plátno má strop 4096 px', cv.width <= 4096);
t('velké grafy rostou se šířkou (mobil 290, na šířku 440)', G.ffVyskaGrafu(344, 290, 440) === 290 && G.ffVyskaGrafu(798, 290, 440) === 440);
t('Měsíční přehled a Tempo výdajů používají větší výšku', /const H = ffVyskaGrafu\(W, 290, 440\)/.test(ch) && /const H=ffVyskaGrafu\(W, 270, 420\)/.test(ch) && !/canvas\.height=190/.test(ch) && !/canvas\.height=220/.test(ch));
t('dotyk: přiblížení prsty a posun do stran povolené', /touchAction = 'pan-x pan-y pinch-zoom'/.test(ch) && /ev\.touches\.length > 1\) return/.test(ch));
t('po otočení / změně šířky se grafy překreslí', /_grafResizeBound/.test(ch) && /switchGrafTab\(tab, document\.getElementById\('gtab-' \+ tab\)\)/.test(ch));
t('snímek plátna pro bubliny bere celé plátno v pixelech zařízení', !/getImageData\(0,\s*0,\s*W/.test(ch) && (ch.match(/getImageData\(0,0,ctx\.canvas\.width,ctx\.canvas\.height\)/g) || []).length === 3);

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
