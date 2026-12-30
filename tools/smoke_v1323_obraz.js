// FinanceFlow · v13.23 · smoke_v1323_obraz.js · 2026-12-23
//  Finanční obraz, varianta B: jedno skóre 0–200, vývoj po měsících, příspěvky složek, české názvy (Milan).
const fs = require('fs'), path = require('path'), vm = require('vm');
const cti = n => fs.readFileSync([path.join(__dirname, n), path.join(__dirname, '../js/' + n)].find(f => fs.existsSync(f)), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const src = cti('projects.js');
const S = { curMonth: 1, curYear: 2027 };
const videno = [];
const ctx = { console, Math, Object, S, fmtB: n => n + ' Kč', escHtml: x => x, CZ_M: ['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'],
  computeObrazV1: (D, n) => { videno.push(S.curYear + '-' + (S.curMonth + 1)); if (D.pad && S.curMonth === 0) throw new Error('x'); const h = D.h[S.curYear * 12 + S.curMonth]; return { hodnota: h == null ? null : h, pokryti: h == null ? 0 : 100, znamka: { label: 'L', emoji: 'E', color: '#4ade80' } }; } };
vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('const OBRAZ_HIST_MAX'), src.indexOf('function renderObraz() {')).replace(/^const /, 'var ') + ';this.ns={obrazV1Historie,obrazV1Prispevky,_obrazV1Card,_obrazSlozkaPopis};', ctx);
const { obrazV1Historie, obrazV1Prispevky, _obrazV1Card } = ctx.ns;
console.log('── vývoj po měsících ──');
const k = (y, m) => y * 12 + m, D = { h: { [k(2027,1)]: 128, [k(2027,0)]: 121, [k(2026,11)]: 117, [k(2026,10)]: 112, [k(2026,9)]: 108, [k(2026,8)]: 94, [k(2026,7)]: 90 } };
const H = obrazV1Historie(D, 6, 7);
t('sedm bodů přes přelom roku, od nejstaršího', H.map(x => x.hodnota).join() === '90,94,108,112,117,121,128' && videno[0] === '2026-8', videno);
t('vybraný měsíc se po výpočtu vrátí', S.curMonth === 1 && S.curYear === 2027);
obrazV1Historie(Object.assign({ pad: 1 }, D), 6, 3);
t('i když výpočet některého měsíce spadne', S.curMonth === 1 && S.curYear === 2027);
console.log('── příspěvky složek ──');
const v1 = (hod, subs, o) => Object.assign({ hodnota: hod, zaklad: 100, bonus: 0, mesicu: 6, pokryti: 100, chybi: [], znamka: { label: 'Zlepšuješ se', emoji: '📈', color: '#60a5fa' },
  slozky: [['prijem', 30], ['styl', 25], ['jmeni', 30], ['koncentrace', 15]].map(([klic, vaha], i) => ({ klic, vaha, nazev: klic, avail: subs[i] != null, sub: subs[i], duvod: 'proč', detail: subs[i] == null ? null : { avail: true, sub: subs[i], realny: 4.2, hruby: 7, zmena: 0.3, delta: 26000, podil: 28, kategorie: 'Bydlení', popisInflace: 'r' } })) }, o);
const soucet = v => v.zaklad + (v.bonus || 0) + Object.values(obrazV1Prispevky(v)).reduce((a, x) => a + x.body, 0);
let chyb = 0; for (let i = 0; i < 4000; i++) { const s = [0,0,0,0].map(() => Math.random() < .12 ? null : Math.random() * 200 - 100), W = [30,25,30,15], z = s.map((x, j) => x == null ? 0 : W[j]).reduce((a, b) => a + b, 0); if (!z) continue; const b = Math.floor(Math.random() * 15), hod = Math.round(100 + s.reduce((a, x, j) => a + (x == null ? 0 : W[j] * x), 0) / 100 + b); if (soucet(v1(hod, s, { bonus: b })) !== hod) chyb++; }
t('součet složek + 100 + práce navíc = zobrazené skóre (4 000 náhodných případů)', chyb === 0, chyb);
t('nejvýš ±30 / ±25 / ±30 / ±15', Object.values(obrazV1Prispevky(v1(100, [0, 0, 0, 0]))).map(x => x.strop).join() === '30,25,30,15');
t('chybí-li složka, ostatním se váha nezvýší (v13.28)', obrazV1Prispevky(v1(100, [0, null, 0, 0])).prijem.strop === 30);
console.log('── karta ──');
D.h[k(2027,1)] = 128; const h = _obrazV1Card(D, 6, '', v1(128, [40, -20, 60, 20])), txt = h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
t('6M = 6 sloupců (ne 3)', (h.match(/z 200 · /g) || []).length === 6, (h.match(/z 200 · /g) || []).length);
t('před 6 měs. 90 → dnes 128, +38 bodů', /90 před 6 měs\. → 128 dnes \+38 bodů za 6 měsíců/.test(txt), txt.slice(0, 200));
t('pod grafem Měsíční skóre a 6měsíční skóre trendu', txt.indexOf('Měsíční skóre') > txt.indexOf('Vývoj po měsících') && /6měsíční skóre trendu za 6 měsíců \+38 bodů · stabilní růst/.test(txt), txt);
t('Z čeho se skládá: základ 100, žádné ±15 na 0–100', /Základ je 100 bodů a k tomu čtyři složky/.test(txt) && !/Základ 50/.test(src));
D.h[k(2027,1)] = null; t('bez dat karta nespadne', /Až budeš mít pár měsíců/.test(_obrazV1Card(D, 6, '', v1(null, [null, null, null, null], { chybi: ['x'] }))));
console.log('── názvy podle Milana ──');
[['Měsíční skóre'], ['6měsíční'], ['💎 Tempo růstu čistého jmění'], ['🚀 Růst majetku'], ['🏖️ Míra finanční nezávislosti'], ["_sub('Dynamika příjmů'"], ["_sub('Kontrola výdajů'"], ["_sub('Míra zachycení přírůstku příjmu'"], ["_sub('Tempo snižování dluhu'"]].forEach(([x]) => t(x, src.includes(x)));
t('anglické názvy ve Finančním obrazu nejsou', !/>[^<\n]*(Monthly Score|Momentum|Freedom Ratio|Expense Ratio|Income Capture)[^<\n]*</.test(src.replace(/^\s*\/\/.*$/gm, '')));
t('zachycení přírůstku vysvětluje příklad 5 000 / 1 500 → 70 %', /příjem vzroste o 5 000 Kč a výdaje o 1 500 Kč → zůstalo 3 500 Kč, tedy 70 %/.test(src));
t('minulý měsíc bere čisté jmění ze svého snímku, ne dnešní', /const ted = _minuly \? nwAt\(0\)/.test(src));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
