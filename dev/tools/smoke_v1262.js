// FinanceFlow · smoke test · v12.62 (S29) · Milanův průchod 19. 11.
// Negativní kontrola: na v12.61 padá (žádné auto-potvrzení štítků, Deník bez linek v predikcích,
// radar s mezerou, kalendář bez odpoledního příplatku, simulace bez odpolední, duplikát bez protějšku,
// Stálo to za to? s povinnými platbami a bez rozbalení).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } throw new Error('nedokončená ' + n); };

console.log('── 1) zelené štítky: automatické potvrzení ──');
const ad = R('admin.js', '../js/admin.js');
const A = { S: { uiCfg: {} }, Number, String, Object, Array }; vm.createContext(A);
vm.runInContext("const MAPA_AUTO_JISTOTY=['presne','past','slova','tvar'];" + grab(ad, 'mapaAutoCfg') + grab(ad, 'mapaAutoKandidati'), A);
const navrh = s => ({ mléko: { info: { id: 'mleko' }, jistota: 'presne' }, 'jogurt bily': { info: { id: 'jogurt bily' }, jistota: 'slova' }, rohl: { info: { id: 'rohlik' }, jistota: 'zkratka' } })[s] || null;
const it = (k, tagy) => ({ itemKey: k, tagList: tagy.map(([tag, cnt]) => ({ tag, cnt })) });
const items = [
  it('a', [['mléko', 3], ['sýr', 1]]),          // 75 % a 3 hlasy → ano
  it('b', [['mléko', 1]]),                      // jen 1 hlas → ne (práh 2)
  it('c', [['mléko', 2], ['sýr', 2]]),          // 50 % → ne
  it('d', [['mléko', 4]]),                      // už potvrzené ručně → ne
  it('e', [['jogurt_bily', 2]]),                // víceslovný štítek → ano
  it('f', [['rohl', 5]]),                       // jen zkratka → ne
  it('g', [['mléko', 2], ['sýr', 3]]),          // sýr odmítnutý → mléko 2/2 → ano
];
const K = A.mapaAutoKandidati(items, { d: { obecnyId: 'mleko' } }, { g: { 'sýr': { status: 'rejected' } } }, A.mapaAutoCfg(), navrh);
t('výchozí práh 2 hlasy a 60 %', JSON.stringify(A.mapaAutoCfg()) === JSON.stringify({ zapnuto: true, min: 2, podil: 0.6 }));
t('potvrdí a, e, g (ne b, c, d, f)', K.map(x => x.klic).join() === 'a,e,g', K.map(x => x.klic));
t('podtržítko ve štítku = mezera pro taxonomii', (K.find(x => x.klic === 'e') || {}).tag === 'jogurt_bily');
A.S.uiCfg.mapaAuto = { min: 1 };
t('práh 1 potvrdí i b', A.mapaAutoKandidati(items, { d: { obecnyId: 'mleko' } }, {}, A.mapaAutoCfg(), navrh).some(x => x.klic === 'b'));
t('banner, filtr 🤖 a zápis auto:true', /mapaAutoBannerHTML\(_auto\)/.test(ad) && /🤖 Automaticky/.test(ad) && /status: 'approved', auto: true/.test(ad) && /await mapaAutoPotvrd\(items, idToken\)/.test(ad));
t('řádek nespadne bez _mapaValData (izolovaný test)', /typeof _mapaValData !== 'undefined'/.test(ad));

console.log('── 2) Deník: linky v predikcích ──');
const pj = R('projects.js', '../js/projects.js'), css = R('styles.css', '../css/styles.css');
t('tabulka predikcí má třídu denik-tab', /class="denik-tab"/.test(pj));
t('tečkované linky v CSS', /\.denik-tab td\{border-bottom:1px dotted/.test(css) && /\.kniha\[data-papir="1"\] \.denik-tab td/.test(css));

console.log('── 3) Radar: zelená čára navazuje ──');
t('plná čára začíná u týdne před výplatou', /path\(Math\.max\(0,nPre-1\),lastReal\)/.test(pj));

console.log('── 4) Pracovní kalendář: odpolední ──');
const ka = R('kalendar.js', '../js/kalendar.js');
const days = {};
const C = { S: { workCal: { days } }, window: { _workSim: { on: true, days: {} } }, renderKalendar() {}, showToast() {}, Object, Math, Date, String, Set, Array };
C.window.S = C.S; vm.createContext(C);
vm.runInContext('const _ck=(y,m,d)=>y+"-"+(m+1)+"-"+d; const _czHolidays=()=>new Set(); const _workDay=(y,m,d)=>S.workCal.days[y+"-"+(m+1)+"-"+d];'
  + grab(ka, '_workCfg') + grab(ka, '_workVacH') + grab(ka, '_workHodiny') + grab(ka, 'workSimMaOdpoledni') + grab(ka, 'workSimKlik'), C);
const cfg = C._workCfg();
t('výchozí odpolední příplatek 0 %', cfg.bonusPM === 0);
days['2026-11-3'] = { type: 'smena', hours: 8, shift: 'odpoledni' };
days['2026-11-4'] = { type: 'smena', hours: 8, shift: 'ranni' };
C.S.workCal.bonusPM = 20; const cfg2 = C._workCfg();
const h = C._workHodiny(cfg2, 2026, 10);
t('odpolední hodiny se sčítají (7,5 h bez přestávky)', h.pmH === 7.5, h.pmH);
t('vážené hodiny = 15 + 7,5 × 20 %', Math.abs(h.weightedH - (15 + 1.5)) < 1e-9, h.weightedH);
delete days['2026-11-3'];   // v kalendáři teď žádná odpolední → dřív by v simulaci chyběla
const klik = () => { C.workSimKlik(5, 10, 2026); const d = C.window._workSim.days['2026-11-5']; return d ? d.shift : null; };
t('simulace i bez odpoledních v kalendáři: ranní → odpolední → noční → zrušit', [klik(), klik(), klik(), klik()].join() === 'ranni,odpoledni,nocni,');
t('políčko 🌇 Odpolední v nastavení a uložení', /id="workBonusPM"/.test(ka) && /bonusPM: Math\.max\(0, num\('workBonusPM',0\)\)/.test(ka));
t('nápověda simulace vždy se 4 kroky', /1× ranní přesčas \(\$\{cfg\.hpd\} h\), 2× odpolední, 3× noční, 4× zrušit/.test(ka));
const vy = R('vyplatnice.js', '../js/vyplatnice.js');
t('odhad výplaty počítá odpolední příplatek', /pm: c\.bonusPM != null/.test(vy) && /dej\('odpoledni'/.test(vy) && /pmH: hm\.pmH/.test(vy));

console.log('── 5) Duplikáty: druhá transakce páru ──');
const du = R('duplicates.js', '../js/duplicates.js'), ui = R('ui.js', '../js/ui.js');
const txs = [
  { id: '1', name: 'Lidl', date: '2026-11-03', amount: 250 },
  { id: '2', name: 'Účtenka Lidl', date: '2026-11-03', amount: 500, splitParent: true, splitId: 'S' },
  { id: '3', name: 'Lidl – potraviny', date: '2026-11-03', amount: 250, splitId: 'S' },
];
const U = { getData: () => ({ transactions: txs }), escHtml: x => String(x), fmtP: x => String(x), Math, Date, String }; vm.createContext(U);
vm.runInContext(grab(du, 'dupProtejsek') + grab(du, 'dupProtejsekHTML'), U);
const p = U.dupProtejsek(txs[0], [{ otherId: '3' }]);
t('protějšek: název, částka a rozdělená platba', p.length === 1 && p[0].nazev === 'Lidl – potraviny' && p[0].castka === 250 && p[0].rodic === 'Účtenka Lidl', p);
t('v řádku „↔ shoda s“ + datum', /↔ shoda s: <b[^>]*>Lidl – potraviny<\/b> · 3\. 11\. · 250 Kč/.test(U.dupProtejsekHTML(txs[0], [{ otherId: '3' }])));
t('řádek duplikátu ukazuje protějšek', /dupProtejsekHTML\(t, dups\)/.test(du));
t('filtr Podezřelé pustí i rodiče rozdělené platby', /_rod\.has\(t\.splitId\)/.test(ui));

console.log('── 6) Stálo to za to? ──');
const rv = R('review.js', '../js/review.js');
const Dd = { categories: [{ id: 'cat3', name: 'Bydlení' }, { id: 'cat36', name: 'Telefon' }, { id: 'cat1', name: 'Jídlo & Nákupy' }, { id: 'x', name: 'Nájem garáže', povinna: false }, { id: 'y', name: 'Kroužky', povinna: true }],
  transactions: [] };
const V = { getData: () => Dd, S: { curMonth: 10, curYear: 2026, receipts: [] }, save() { V.ulozeno = (V.ulozeno || 0) + 1; }, renderReview() {}, isTransferTx: () => false,
  fmtB: x => String(x), escHtml: x => String(x), window: {}, Set, Math, Date, String, Object, Array, JSON }; vm.createContext(V);
const gr = rv.slice(rv.indexOf('const REV_GROUPS'), rv.indexOf('function _revGroupOf'));
const st = rv.slice(rv.indexOf('let _revMode'), rv.indexOf('const REV_FACES'));
vm.runInContext(st + gr + ['_revGroupOf', '_revCollect', '_revSummarize', 'revRate', '_revGroupRatingPresne', '_revGroupRating', '_revFaces', '_revClenoveHTML'].map(n => grab(rv, n)).join('')
  + "const REV_FACES=[{v:5,ico:'5',col:'#0'},{v:1,ico:'1',col:'#1'}];", V);
const tx = (id, catId, name, amount, o) => Object.assign({ id, type: 'expense', catId, name, amount, date: '2026-11-05' }, o || {});
t('Bydlení je povinné', V.revPovinna(tx('a', 'cat3', 'Nájem', 9000), Dd));
t('Telefon (tarif) povinný, nový telefon ne', V.revPovinna(tx('b', 'cat36', 'O2', 500), Dd) && !V.revPovinna(tx('c', 'cat36', 'iPhone', 20000, { subcat: 'Nový telefon' }), Dd));
t('splátka podle názvu i v jiné kategorii', V.revPovinna(tx('d', 'cat1', 'Splátka půjčky', 3000), Dd));
t('jídlo povinné není', !V.revPovinna(tx('e', 'cat1', 'Rohlíky', 30), Dd));
t('ruční přepínač kategorie má přednost', !V.revPovinna(tx('f', 'x', 'Garáž', 1000), Dd) && V.revPovinna(tx('g', 'y', 'Tenis', 800), Dd));
Dd.transactions = [tx('a', 'cat3', 'Nájem', 9000), tx('p1', 'cat1', 'Pivo Plzeň', 50), tx('p2', 'cat1', 'Pivo Kozel', 45, { date: '2026-11-07' }), tx('p3', 'cat1', 'Pivo Radegast', 40)];
V.S.receipts = [{ id: 'R1', store: 'Lidl', date: '2026-11-06', total: 120, items: [{ name: 'Šunka výběrová', price: 60, qty: 1 }, { name: 'Salám Vysočina', price: 60, qty: 1 }] }];
const data = V._revCollect();
t('povinné platby vyřazené z hodnocení (zvlášť v data.povinne)', data.txs.length === 3 && data.povinne.length === 1 && data.povinne[0].id === 'a');
const gs = V._revSummarize(data), piv = gs.find(g => g.key === 'pivo'), maso = gs.find(g => g.key === 'maso');
t('skupina nese jednotlivé útraty (3× pivo, od největší)', piv && piv.clenove.length === 3 && piv.clenove[0].id === 'p1', piv && piv.clenove);
t('položky z účtenky jsou členové s id účtenka:index', maso && maso.clenove.map(c => c.id).join() === 'R1:0,R1:1', maso && maso.clenove);
V.revRate('group', 'maso', 4);
t('skupina jen z účtenek po kliknutí svítí (průměr z položek)', V._revGroupRating('maso', V._revCollect()) === 4);
V.revRate('item', 'R1:1', 2);
const pr = V._revGroupRatingPresne('maso', V._revCollect());
t('jednotlivá položka se dá ohodnotit, průměr 3,0 ze 2', pr && pr.avg === 3 && pr.n === 2, pr);
V.revRate('tx', 'p2', 1);
t('jednotlivá transakce v rozbalení', Dd.transactions.find(x => x.id === 'p2').priority === 1);
const hh = V._revClenoveHTML(V._revSummarize(V._revCollect()).find(g => g.key === 'pivo'));
t('rozbalovací seznam <details> s hodnocením každé útraty', /<details class="rev-clenove"/.test(hh) && (hh.match(/revRate\('tx','p\d'/g) || []).length === 6);
t('banner povinných plateb + průměr v hlavičce skupiny', /revPovinneHTML\(data\)/.test(rv) && /Ø \$\{pr\.avg\.toFixed\(1\)/.test(rv));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
