// FinanceFlow · smoke test · v12.56 (S29) · Deník jako kniha, 2. část: vybarvování, obálky, účtenky, tisk, zámek, termín úkolu, papír starých karet
// Negativní kontrola: na v12.55 padá (funkce neexistují).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const kn = R('denik-kniha.js', '../js/denik-kniha.js');
const RD = Date, TX = [];
const C = { console, Math, Object, Array, String, Number, Date: RD, Intl, CZ_M: ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'],
  getTx: (m, y) => TX.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) - 1 === m), txCZK: x => x.amount, isTransferTx: x => !!x.transfer,
  incSum: a => a.filter(x => x.type === 'income').reduce((s, x) => s + x.amount, 0), expSum: a => a.filter(x => x.type === 'expense').reduce((s, x) => s + x.amount, 0),
  computeBaseIncome: () => 30000, catLimitVydaju: (c, b) => c.healthAmt || (c.healthPct ? b * c.healthPct / 100 : 0) };
vm.createContext(C); vm.runInContext(kn.replace(/^const (KNIHA_\w+|_kn\w+|KN_IKO) =/gm, 'var $1 =').replace(/^let /gm, 'var '), C);
const add = (d, kc, x) => TX.push(Object.assign({ type: 'expense', amount: kc, date: '2026-11-' + String(d).padStart(2, '0'), catId: 'jidlo' }, x || {}));
add(1, 300); add(3, 500); add(3, 200); add(5, 100, { splitParent: true }); add(6, 900, { transfer: true }); add(9, 400, { catId: 'auto' }); add(13, 250);

console.log('── dny bez útraty, týdny, razítka ──');
const X = C.knihaDnyBezUtraty({}, 10, 2026, new RD(2026, 10, 14));
t('14 prožitých dní, výdaj 1., 3., 9., 13. → 10 dní bez útraty (rodič rozdělené platby a převod se nepočítají)', X.prozito === 14 && X.bez === 10 && X.dny[4].stav === 'bez' && X.dny[5].stav === 'bez' && X.dny[2].utr === 700, [X.bez, X.dny[4], X.dny[5]]);
t('budoucí dny měsíce jsou „pak“, dnešek je označený', X.dny[14].stav === 'pak' && X.dny[13].dnes === true && X.dny[12].dnes === false);
t('nejdelší řada bez útraty (4.–8. 11. = 5 dní)', X.nejRada === 5, X.nejRada);
t('1. listopad 2026 je neděle → šest prázdných polí před ním', X.prvniDen === 6);
const T = C.knihaTydnyMesice(X, 10, 2026);
t('týdny po–ne: 1. | 2.–8. | 9.–15. | … | 30.', T.map(w => w.od + '-' + w.do).join() === '1-1,2-8,9-15,16-22,23-29,30-30' && T[1].utr === 700 && T[1].bez === 6 && T[3].zije === false, T.slice(0, 3));
t('uzavřený měsíc bez výdajů je celý bez útraty; budoucí měsíc nemá prožité dny', C.knihaDnyBezUtraty({}, 8, 2026, new RD(2026, 10, 14)).bez === 30 && C.knihaDnyBezUtraty({}, 11, 2026, new RD(2026, 10, 14)).prozito === 0);
const Rz = o => C.knihaRazitka(Object.assign({ uzavreny: false, saldo: 0, bez: 0, nejRada: 0, splneno: '', ukolu: 0, otevrenych: 0, prozito: 14, zapsanychDni: 0 }, o)).filter(r => r.ma).map(r => r.nazev).join();
t('razítka: V plusu jen za uzavřený měsíc v plusu', Rz({ saldo: 5000 }) === '' && Rz({ uzavreny: true, saldo: 5000 }) === 'V plusu');
t('razítka: dny bez útraty, řada, předsevzetí, úkoly, psaní', Rz({ bez: 5, nejRada: 3, splneno: 'ano', ukolu: 2, otevrenych: 0, zapsanychDni: 14 }) === '5 dní bez útraty,3 dny bez útraty v řadě,Předsevzetí splněno,Úkoly hotové,Psal jsem každý den' && Rz({ ukolu: 2, otevrenych: 1 }) === '' && Rz({ ukolu: 0, otevrenych: 0 }) === '');

console.log('── obálky, termín, teploměr, výzva ──');
const O = C.knihaObalky({ categories: [{ id: 'jidlo', name: 'Jídlo', healthAmt: 8000 }, { id: 'auto', name: 'Doprava', healthPct: 1 }, { id: 'x', name: 'Bez limitu' }, { id: 'p', name: 'Výplata', type: 'income', healthAmt: 5 }] }, 10, 2026);
t('obálka = kategorie s limitem; zbývá = limit − útrata měsíce; přečerpaná první', O.length === 2 && O[0].nazev === 'Doprava' && O[0].limit === 300 && O[0].zbyva === -100 && O[1].zbyva === 8000 - 1250, O);
t('termín úkolu: text a příznak po termínu jen u otevřeného', JSON.stringify([C.knihaTerminText({ termin: '2026-12-10' }, '2026-11-14'), C.knihaTerminText({ termin: '2026-11-10' }, '2026-11-14'), C.knihaTerminText({ termin: '2026-11-10', hotovo: '2026-11-12' }, '2026-11-14'), C.knihaTerminText({}, '2026-11-14')]) === '[{"text":"do 10. 12.","po":false},{"text":"do 10. 11. · po termínu","po":true},{"text":"do 10. 11.","po":false},{"text":"","po":false}]');
t('teploměr: klepnutí na poslední vybarvený dílek ho vrátí', /K\.teplomer\.hotovo = \(K\.teplomer\.hotovo === i \+ 1\) \? i : i \+ 1;/.test(kn));
t('výzva 52 týdnů: týden N = N × 10 Kč, celkem 13 780 Kč', Array.from({ length: 52 }, (_, i) => (i + 1) * 10).reduce((a, b) => a + b, 0) === 13780 && /\(\+w\) \* 10/.test(kn) && /13 780 Kč/.test(kn));

console.log('── zámek, tisk, vzhled ──');
t('zámek: bez / PIN aplikace / vlastní PIN (bez uloženého hashe se nezamyká)', C.knihaCfgZ({}).zamek === 'ne' && C.knihaCfgZ({ kniha: { zamek: 'app' } }).zamek === 'app' && C.knihaCfgZ({ kniha: { zamek: 'vlastni' } }).zamek === 'ne' && C.knihaCfgZ({ kniha: { zamek: 'vlastni', zamekHash: 'ab' } }).zamek === 'vlastni');
t('PIN se nikdy neukládá čitelně – jen hash, ověřuje se proti hashi PINu aplikace nebo vlastnímu', /c\.zamekHash = await knihaHash\(a\)/.test(kn) && /if \(cfg\.zamek === 'app'\) return \(typeof _pin !== 'undefined' && _pin\) \? _pin : ''/.test(kn) && !/zamekPin\s*[:=]/.test(kn));
t('zamčená kniha nevykreslí obsah', /if \(knihaZamceno\(\)\) \{ el\.innerHTML = knihaZamekHTML\(cfg\); return; \}/.test(kn) || /if \(knihaZamceno\(\) \|\| \(!_knihaOtevrena && !knihaJenCteni\(\)\)\) \{ el\.innerHTML = knihaObalkaHTML\(cfg, y\); return; \}/.test(kn));
t('tisk: formát A5, tiskne se jen kniha, po tisku se uklidí', /@page\{size:A5;margin:12mm\}/.test(kn) && /body>\*:not\(#knihaTisk\)\{display:none!important\}/.test(kn) && /addEventListener\('afterprint', uklid\)/.test(kn));
t('starší karty Deníku přebírají světlý papír; Starobylá kniha a Noční je nechávají pergamenové', /data-papir="\$\{cfg\.skin !== 'starobyla' && !KNIHA_SKINY\[cfg\.skin\]\.tmavy \? 1 : 0\}"/.test(kn) && /\.kniha\[data-papir="1"\] \.denik-page,\.kniha\[data-papir="1"\] \.denik-sheet\{background:var\(--kp-bg\)/.test(kn));
t('listy v pořadí Měsíc, (od v12.57 Týden), Čísla … Vybarvování, Obálky, Vyhodnocení, Kronika', /^mesic,(tyden,(utraty,)?)?cisla,ukoly,dluhy,barvy,obalky,konec,kronika$/.test(C.KNIHA_LISTY.map(l => l.id).join()));

console.log(`\n${bad ? '❌' : '✅'} v12.56: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
