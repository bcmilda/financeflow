// FinanceFlow · smoke test · v12.50 (S29) · drobné opravy z Milanova průchodu appkou 14. 11.
// Negativní kontrola: na v12.49 padá (duplikáty do 31 dní, simulace bez odpolední, tagy bez rozlišení, radar…).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };

console.log('── duplikáty ──');
const du = R('duplicates.js', '../js/duplicates.js');
const D = { console, Math, Date, String, fmt: x => String(x), S: { uiCfg: {} } }; vm.createContext(D);
vm.runInContext(du.slice(du.indexOf('const DUP_CONFIG'), du.indexOf('// ── Stav ──')) + ['jaroSimilarity', 'jaroWinkler', 'nameSim', 'dupZeSablony', 'dupPorovnej'].map(n => grab(du, n)).join('\n'), D);
const tx = (name, date, o) => Object.assign({ type: 'income', name, date, catId: 'c1' }, o || {});
const P = (a, b) => D.dupPorovnej(a, b, 20, 20);
t('stejný název a částka po 23 dnech NENÍ duplikát (Příspěvek na cestu 4. 10. a 27. 10.)', P(tx('Příspěvek na cestu – David', '2026-10-04', { catId: 'a' }), tx('Příspěvek na cestu – David', '2026-10-27', { catId: 'b' })) === null);
t('ani ve stejné kategorii po 23 dnech', P(tx('Netflix', '2026-10-04'), tx('Netflix', '2026-10-27')) === null);
t('podobný název do 5 dní (jiná kategorie) se dál hlásí', (P(tx('Lidl nákup', '2026-10-04', { catId: 'a' }), tx('LIDL nakup', '2026-10-07', { catId: 'b' })) || {}).type === 'fuzzy_name');
t('stejný den, částka a kategorie = přesný duplikát', (P(tx('Hospoda – Pivo', '2026-10-05'), tx('U Medvěda', '2026-10-05')) || {}).type === 'exact');
t('do 5 dní ve stejné kategorii = možný', (P(tx('A', '2026-10-05'), tx('B', '2026-10-08')) || {}).type === 'delayed');
const sab = (d) => tx('Kapesné', d, { note: 'Auto-šablona: Kapesné' });
t('dvě platby ze šablony (týdenní i po 3 dnech) nejsou duplikát', P(sab('2026-10-05'), sab('2026-10-12')) === null && P(sab('2026-10-05'), sab('2026-10-08')) === null);
t('šablona + ruční zápis téže platby se dál hlásí', !!P(sab('2026-10-05'), tx('Kapesné', '2026-10-06')));
t('text okna už neříká „do měsíce“', !/název do měsíce/.test(du) && /podobný název do 5 dní/.test(du));

console.log('── simulace směny ──');
const ka = R('kalendar.js', '../js/kalendar.js');
const K = { S: { workCal: { days: {} } }, window: { _workSim: { on: true, days: {} } }, _workCfg: () => ({ hpd: 11 }), renderKalendar() {}, showToast() {}, Object }; K.window.S = K.S; vm.createContext(K);
vm.runInContext('const _ck=(y,m,d)=>y+"-"+(m+1)+"-"+d;' + grab(ka, 'workSimMaOdpoledni') + grab(ka, 'workSimKlik'), K);
const klik = () => { K.workSimKlik(5, 10, 2026); const d = K.window._workSim.days['2026-11-5']; return d ? d.shift : null; };
t('bez odpoledních směn: ranní → noční → zrušit (v12.50) nebo vždy s odpolední (od v12.62)', [klik(), klik(), klik()].join() === 'ranni,nocni,' || (K.window._workSim.days = {}, [klik(), klik(), klik(), klik()].join() === 'ranni,odpoledni,nocni,'));
K.S.workCal.days['2026-10-01'] = { type: 'smena', shift: 'odpoledni' };
t('kdo má v kalendáři odpolední: ranní → odpolední → noční → zrušit', [klik(), klik(), klik(), klik()].join() === 'ranni,odpoledni,nocni,');

console.log('── tagy, čísla v dlaždicích, menu ──');
const ad = R('spolecne.js', '../js/spolecne.js') + '\n' + R('admin.js', '../js/admin.js'), hp = R('helpers.js', '../js/helpers.js');
const T = { escHtml: x => String(x), Set, Array }; vm.createContext(T); vm.runInContext(grab(ad, 'tagyDruhyTx') + grab(ad, 'tagChipHTML') + grab(hp, 'ffCisloStyl'), T);
t('druh položky z účtenky = zelený štítek 🏷️, ostatní modrý #tag', /🏷️ Pečivo/.test(T.tagChipHTML('Pečivo', true)) && /rgba\(74,222,128/.test(T.tagChipHTML('Pečivo', true)) && /#dovolená/.test(T.tagChipHTML('dovolená', false)) && /var\(--bank\)/.test(T.tagChipHTML('dovolená', false)));
t('druhy transakce = it.tag položek', [...T.tagyDruhyTx({ receiptItems: [{ tag: 'Pečivo' }, { tag: 'Máslo', tagy: ['akce'] }, {}] })].join() === 'Pečivo,Máslo');
t('Tagy: legenda a rozlišení v obou seznamech', /druh položky z účtenky/.test(ad) && /tagChipHTML\(tag\.name, tag\.druhN \* 2 > tag\.count, true/.test(ad) && /tagChipHTML\(tag, _dr\.has\(tag\)\)/.test(ad));
const st = n => parseFloat(T.ffCisloStyl(n, 1.1).match(/,([\d.]+)cqi/)[1]);
t('delší číslo = menší písmo, vždy na jeden řádek', st('−1 234 567 Kč') < st('20 620 Kč') && st('20 620 Kč') < st('0 Kč') && /white-space:nowrap/.test(T.ffCisloStyl('1', 1)));
t('Finanční aktiva: dlaždice bez desetin a bez „…“', /ffCisloStyl\(fmtB\(Math\.round\(cd\.val\)\), \.84\)/.test(R('assets.js', '../js/assets.js')) && !/text-overflow:ellipsis">\$\{fmtBP\(cd\.val\)\}/.test(R('assets.js', '../js/assets.js')));
t('Komunitní přehled: Moje výdaje a ČSÚ se nezalamují', (ad.match(/container-type:inline-size">\s*<div style="font-family:Syne;font-weight:800;color:var\(--(expense|bank)\);\$\{ffCisloStyl\(/g) || []).length === 2);
const app = R('app.html', '../app.html');
t('menu: odznaky NOVÉ / BETA zarovnané vpravo', (app.match(/margin-left:auto;flex-shrink:0;white-space:nowrap">(NOVÉ|BETA)/g) || []).length >= 6 && !/margin-left:6px">NOVÉ/.test(app));
t('Tracker: viditelné tlačítko do detailu', /class="trk-detail-btn"[^>]*onclick="trkOtevri\('\$\{t\.id\}'\)">📊 Kalendář, grafy a statistiky/.test(R('tracker.js', '../js/tracker.js')) && /\.trk-detail-btn\{/.test(R('styles.css', '../css/styles.css')));

console.log('── Příští měsíc, Radar, Report ──');
const pr = R('pristi.js', '../js/pristi.js'), pj = R('projects.js', '../js/projects.js'), rp = R('report-mesicni.js', '../js/report-mesicni.js');
t('Příští měsíc: v režimu Od výplaty nadpis = období cyklu a vysvětlení, vybraný režim zeleně', /_pristiMode === 'pay' \? `💸 \$\{_pDay\(W\.from\)\} – \$\{_pDay\(W\.to\)\}`/.test(pr) && /Proti kalendářnímu měsíci se mění období/.test(pr) && /aria-pressed="\$\{_pristiMode === id\}"/.test(pr));
t('Radar → Do výplaty: 🎯 a stav 🟢 / 🟡 / 🔴 Riziko!', /status==='safe'\?'🟢 V pohodě':status==='warn'\?'🟡 Pozor':'🔴 Riziko!'/.test(pj));
const karta = grab(pj, 'radarPaydayDailyCard');
t('graf den po dni: sloupečky útraty, týden před výplatou, klepnutí', /útrata dne/.test(karta) && /týden před výplatou/.test(karta) && /radarPdPick\(event/.test(karta) && /H=330/.test(karta));
t('okno nese týden před výplatou (pre)', /dP\.slice\(-7\)\.forEach\(x=>pre\.push\(x\)\)/.test(pj) && /return \{start, end, now, paydays, days, weeks, pre,/.test(pj));
t('týdny: 💰 má vlastní řádek stejné výšky (sloupce neuskakují)', /<span style="display:inline-block;height:1\.2em"[^>]*>\$\{w\.payday\?'💰':''\}<\/span>/.test(pj));
// vodopád: výdaje nad příjmy
const Wf = { Math, _rpT: x => String(Math.round(x)), _rpE: x => x }; vm.createContext(Wf); vm.runInContext(grab(rp, '_rpWaterfall'), Wf);
const svg = Wf._rpWaterfall({ inc: 35693, vyd: 39304, bil: -3611, karty: [{ n: 'Bydlení', v: 10810, c: '#1' }, { n: 'Jídlo', v: 10649, c: '#2' }, { n: 'Ostatní', v: 8603, c: '#3' }, { n: 'Předplatné', v: 4806, c: '#4' }, { n: 'Doprava', v: 3267, c: '#5' }, { n: 'Nákupy', v: 1021, c: '#6' }, { n: 'Zábava', v: 150, c: '#7' }] });
const rects = [...svg.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g)].map(m => +m[1] + +m[2]);
t('vodopád: žádný sloupec nezasahuje pod plochu grafu (dřív při výdajích nad příjmy)', Math.max(...rects) <= 156.01, Math.max(...rects));
const popisky = [...svg.matchAll(/<text x="[\d.]+" y="([\d.]+)" font-size="9\.3" text-anchor="middle" fill="#334155">−/g)].map(m => +m[1]);
t('vodopád: popisky částek nezasahují do názvů skupin (y ≤ 156)', popisky.length === 7 && Math.max(...popisky) <= 156, popisky);

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
