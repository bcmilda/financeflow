// FinanceFlow · smoke test · v12.92 · 🧮 Kalkulačky → 📉 Nižší sazba místo stránky lepsi-uver.html
//  (formulář na kontakty + nabídky bank = zprostředkování úvěru), odkaz na APK Inboxu skrytý v appce z Google Play
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
const E = f => fs.existsSync(path.join(__dirname, path.basename(f))) || fs.existsSync(path.join(__dirname, '..', f));
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

const KA = R('js/kalkulacky.js'), DE = R('js/debts.js'), IN = R('js/inbox.js'), HT = R('app.html'), I18 = R('js/i18n.js');

console.log('── kalkSazba: výpočet ──');
const c = { Math, console }; vm.createContext(c);
vm.runInContext(vyber(KA, '_kalkDoba') + '\n' + vyber(KA, 'kalkSazba'), c);
const S = v => c.kalkSazba(v);
const r = S({ dluh: 100000, urok: 12, splatka: 3000, novyUrok: 8, poplatek: 0 });
t('teď: 100 000 Kč při 12 % a 3 000 Kč/měs → 41 měsíců, úroky ≈ 21 tis.', r.ted && r.ted.mesicu === 41 && Math.abs(r.ted.celkem - 100000 - 21300) < 1500, r.ted);
t('nižší splátka: stejná doba, splátka nižší, úspora > 0, „o kolik méně“ proti dnešní splátce', r.a.mesicu === 41 && r.a.splatka < 3000 && r.a.uspora > 5000 && Math.abs(r.a.mesicne - (3000 - r.a.splatka)) < 0.01, r.a);
t('splaceno dřív: stejná splátka, o pár měsíců dřív, úspora > 0', r.b && r.b.drive >= 2 && r.b.uspora > 5000, r.b);
const rp = S({ dluh: 100000, urok: 12, splatka: 3000, novyUrok: 8, poplatek: 3000 });
t('poplatky snižují úsporu přesně o svou výši a mají návratnost', Math.abs((r.a.uspora - rp.a.uspora) - 3000) < 0.01 && rp.a.navratnost > 0);
const r0 = S({ dluh: 100000, urok: 10, splatka: 3000, novyUrok: 10, poplatek: 0 });
t('NEGATIVNÍ: stejná sazba bez poplatků → úspora ≈ 0', Math.abs(r0.a.uspora) < 1 && Math.abs(r0.b.uspora) < 1, [r0.a.uspora, r0.b.uspora]);
const rv = S({ dluh: 100000, urok: 8, splatka: 3000, novyUrok: 12, poplatek: 0 });
t('NEGATIVNÍ: vyšší nabídnutá sazba → úspora záporná', rv.a.uspora < 0);
t('splátka nepokryje úrok → nesplatitelná (bez nekonečné smyčky)', S({ dluh: 1000000, urok: 12, splatka: 5000, novyUrok: 8 }).nesplatitelna === true);
t('nulový úrok → dluh ÷ splátka', S({ dluh: 12000, urok: 0, splatka: 1000, novyUrok: 0 }).ted.mesicu === 12);

console.log('── karta v Kalkulačkách ──');
t('karta „📉 Nižší sazba" v KALK_KARTY + výpočet, souhrn, tělo, výsledek', /\{ id: 'sazba', ikona: '📉', nazev: 'Nižší sazba'/.test(KA) && /sazba: _kalkSazbaVypocet/.test(KA) && /sazba: _kalkSazbaTeaser/.test(KA) && /sazba: _kalkSazbaTelo/.test(KA) && /sazba: _kalkSazbaVysledek/.test(KA));
t('stav karty se ukládá (výchozí stav + načtení)', /sazba: \{ dluhId: null, dluh: null, urok: null, splatka: null, novyUrok: null, poplatek: null \}/.test(KA) && /\['rezerva', 'zlozvyk', 'vyplata', 'necekany', 'sazba'\]/.test(KA));
t('výběr půjčky: ID je text, nová půjčka vynuluje ručně zadané hodnoty', /if \(klic === 'dluhId'\) \{ st\.dluhId = String\(el\.value \|\| ''\) \|\| null; st\.dluh = st\.urok = st\.splatka = null;/.test(vyber(KA, 'kalkVstup')));
//  předvyplnění z půjček: vybere se ta s nejvyšším úrokem
const c2 = { Math, console, window: { _kalk: { sazba: { dluhId: null, dluh: null, urok: null, splatka: null, novyUrok: null, poplatek: null } } }, Intl, String, Date, debtMesicniSplatka: d => d.payment };
vm.createContext(c2);
vm.runInContext(['_kalkDoba', 'kalkSazba', '_kalkCislo', '_kalkSazbaPujcky', '_kalkSazbaVypocet'].map(n => vyber(KA, n)).join('\n'), c2);
const D = { debts: [{ id: 'a', name: 'Hypo', remaining: 2000000, interest: 4.5, payment: 12000 }, { id: 'b', name: 'Úvěr', remaining: 90000, interest: 13.9, payment: 3200 }, { id: 'c', name: 'Splaceno', remaining: 0, interest: 20, payment: 1000 }] };
const V = c2._kalkSazbaVypocet(D);
t('předvyplní půjčku s nejvyšším úrokem (ne splacenou) a nabídne úrok o 2 p. b. nižší', V.vyber && V.vyber.id === 'b' && V.z.dluh === 90000 && V.z.splatka === 3200 && V.novyZ === 11.9 && V.pujcky.length === 2, V.vyber);
c2.window._kalk.sazba.dluhId = 'a';
t('vybraná půjčka má přednost', c2._kalkSazbaVypocet(D).vyber.id === 'a');
t('karta neobsahuje nabídky bank ani sběr kontaktů, jen radu porovnat RPSN', !/Česká spořitelna|Raiffeisen|mBank|leadPhone|telefon \*/i.test(vyber(KA, '_kalkSazbaVysledek') + vyber(KA, '_kalkSazbaTelo')) && /FinanceFlow úvěry nezprostředkovává/.test(vyber(KA, '_kalkSazbaVysledek')));

console.log('── stránka lepsi-uver.html zrušena ──');
t('lepsi-uver.html už v repu není', !E('lepsi-uver.html'));
const ob = vyber(DE, 'openBetterLoanPage');
t('openBetterLoanPage otevře 🧮 Kalkulačky → 📉 Nižší sazba (žádný window.open na cizí stránku)', /showPage\('kalkulacky'/.test(ob) && /kalkOtevri\('sazba'\)/.test(ob) && !/window\.open|lepsi-uver/.test(ob));
t('z okna „Kolik tě stojí odkládání" předá vybranou půjčku a okno zavře', /getElementById\('delayDebtId'\)/.test(ob) && /closeModal\('modalDelayCost'\)/.test(ob));
t('tlačítka přejmenovaná na „📉 Kolik ušetřím při nižší sazbě? →"', /📉 Kolik ušetřím při nižší sazbě\? →/.test(DE) && /onclick="openBetterLoanPage\(\)">📉 Kolik ušetřím při nižší sazbě\? →/.test(HT) && !/Najdeme vám výhodnější refinancování|Najít lepší úvěr/.test(DE + HT));
const RU = R('database.rules.json');
t('Firebase rules: zápis do leads zavřený (čtení jen admin)', /"leads": \{\s*"\.read": "auth\.uid === '[^']+'",\s*"\$leadId": \{\s*"\.write": false,/.test(RU));
t('anglický slovník: nové texty karty, staré odkazy pryč', /"Kolik ušetřím při nižší sazbě\? →": "How much will I save at a lower rate\? →"/.test(I18) && /"Nižší sazba": "Lower rate"/.test(I18) && !/Find a better loan/.test(I18));

console.log('── FinanceFlow Inbox v appce z Google Play ──');
const mk = play => { const x = { console, isPlayApp: () => play }; vm.createContext(x); vm.runInContext(IN.match(/const INBOX_APK_URL = [^\n]+/)[0] + '\n' + vyber(IN, '_inboxStahnoutHTML'), x); return x._inboxStahnoutHTML(false); };
const web = mk(false), play = mk(true);
t('web: odkaz na stažení APK zůstává', /financeflow-inbox\.apk/.test(web) && /Stáhnout <b>FinanceFlow Inbox<\/b>/.test(web));
t('appka z Play: žádný odkaz na APK, žádný návod obcházet Play Protect, jen text a propojení', !/\.apk|href=|Play Protect|neznámé aplikace/.test(play) && /připravujeme pro Google Play/.test(play) && /propoj ho kódem níže/.test(play));

console.log(`\n${ok} ✅ · ${bad} ❌`);
process.exit(bad ? 1 : 0);
