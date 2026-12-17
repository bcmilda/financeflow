// FinanceFlow · smoke test · v12.98 · Do výplaty: výplata ≠ cashback, karty Odloženo/Schodek, strop zůstatkem;
//  Detektor: předplatné podle kategorie; 💳 kreditka podle výpisu banky (6.–5. → výpis 5. → splatit do 20.)
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };
const PR = R('js/projects.js'), PM = R('js/premium.js');

console.log('── 💸 Do výplaty: co je výplata (Milan: „proč je v prosinci začátek cyklu už 4. 12.?“) ──');
const c = { console, Math, Date, String, Set, Object };
vm.createContext(c);
vm.runInContext(`
  var isTransferTx=t=>!!(t&&(t.transferId||t.catId==='transfer'));
  var txCZK=t=>t.amount||0;
  var HL=new Set();
  var hlavniPrijmyKat=()=>HL;
` + vyber(PR, 'radarVyplatyZOkna'), c);
const D = { transactions: [
  { id: 's9', type: 'income', date: '2026-09-08', amount: 38000, catId: 'vyplata' },
  { id: 's10', type: 'income', date: '2026-10-08', amount: 39500, catId: 'vyplata' },
  { id: 's11', type: 'income', date: '2026-11-09', amount: 40156, catId: 'vyplata' },
  { id: 'cb', type: 'income', date: '2026-11-21', amount: 1800, catId: 'cashback' },
] };
const okno = [{ id: 'cb12', type: 'income', date: '2026-12-04', amount: 1800, catId: 'cashback' }];
t('bez ⭐: cashback 1 800 Kč v okně výplaty NENÍ výplata (obvyklá výplata ~39 500)', c.radarVyplatyZOkna(okno, D).length === 0);
t('bez ⭐: skutečná výplata v okně projde', c.radarVyplatyZOkna([...okno, { id: 'v12', type: 'income', date: '2026-12-08', amount: 39000, catId: 'vyplata' }], D).map(x => x.id).join() === 'v12');
vm.runInContext('HL.add("vyplata")', c);
t('s ⭐ Výplata: v okně jen cashback → výplata ještě nepřišla (žádný kandidát)', c.radarVyplatyZOkna(okno, D).length === 0);
t('s ⭐: menší ⭐ příjem (záloha mzdy) se počítá – rozhoduje kategorie', c.radarVyplatyZOkna([{ id: 'z', type: 'income', date: '2026-12-05', amount: 5000, catId: 'vyplata' }], D).length === 1);
vm.runInContext('HL.clear()', c);
t('bez historie: nechá všechny (nic lepšího nevím)', c.radarVyplatyZOkna(okno, { transactions: [] }).length === 1);
t('radarPaydayInfo i minulý cyklus používají radarVyplatyZOkna', (PR.match(/\?radarVyplatyZOkna\(cand, D\):/g) || []).length === 2);

console.log('\n── 💸 karty a strop zůstatkem ──');
t('karty Odloženo · Schodek z minula · Na účtech', /stat-label">Odloženo</.test(PR) && /stat-label">Schodek z minula</.test(PR) && /stat-label">Na účtech</.test(PR));
t('Volné = min(výpočet cyklu, zůstatek účtů − známé platby)', /const stropUcty=naUctech!==null\?Math\.round\(naUctech-budTotal\):null;/.test(PR) && /const free=omezeno\?stropUcty:freeVypocet;/.test(PR));
t('schodek z minula i u uzavřeného cyklu (karta), Zbylo bez něj', /const PRENOS=radarPrenosSchodku\(D, P\);/.test(PR) && /\(P\.closed\?0:PRENOS\.prenos\)/.test(PR));

console.log('\n── 📺 Detektor: předplatné podle kategorie (Milan: „ne podle částky“) ──');
vm.runInContext(vyber(PR, 'detJePredplatne'), c);
const DK = { categories: [{ id: 'pr', name: 'Předplatné' }, { id: 'el', name: 'Elektronika' }, { id: 'zab', name: 'Zábava', subs: ['Členství'] }] };
t('Alza.cz v kategorii Předplatné = předplatné', c.detJePredplatne({ name: 'Alza.cz', catId: 'pr', amount: 299 }, DK));
t('Alza.cz v Elektronice = nákup, ne předplatné (i za 299 Kč)', !c.detJePredplatne({ name: 'Alza.cz', catId: 'el', amount: 299 }, DK));
t('podkategorie Členství = předplatné', c.detJePredplatne({ name: 'Patreon*Plechac', catId: 'zab', subcat: 'Členství', amount: 333 }, DK));
t('Netflix bez kategorie Předplatné se nehlásí', !c.detJePredplatne({ name: 'Netflix', catId: 'el' }, DK));

console.log('\n── 💳 kreditka podle výpisu banky ──');
const fns = ['txDalsiPlatby', 'txDalsiMa', 'txNaPenezence', 'txPodilPenezenky', '_walletTxZnak', '_txVytvorenoMs', '_walletTxPoStavu', 'findWallet', 'computeWalletBalance',
  '_kartaIsoPlus', '_kartaDniMezi', '_kartaDatum', 'kartaVypisASplatnost', 'presunPar', 'kartaStav', 'kartaInfoHTML', 'kartyUpozorneni', 'kartySplatkyBudouci'];
let DATA = null, _id = 0;
const k = { console, Math, Date, String, Object, Array, parseFloat, parseInt, isFinite, getData: () => DATA, uid: () => 'u' + (++_id), fmtP: x => String(x), fmtB: x => Math.round(x) + ' Kč',
  escHtml: x => String(x), ffDnes: () => '2026-12-08', getWallets: D => (D.wallets || []).filter(w => !w.archived), _walletCur: () => 'CZK', _fxToCzk: () => 1, document: { getElementById: () => null } };
k.window = k; vm.createContext(k);
vm.runInContext(fns.map(n => vyber(PM, n)).join('\n'), k);
const KK = { id: 'kk', type: 'card', balance: 0, limit: 20000, poplatekPct: 1, vypisDen: 5, splatnostDen: 20, urokPct: 22.9, autoPlatba: true };
const vs = d => k.kartaVypisASplatnost(KK, d);
t('čerpání 10. 11. → výpis 5. 12. → splatnost 20. 12. je neděle → pátek 18. 12. (jak píše banka)', vs('2026-11-10').vypis === '2026-12-05' && vs('2026-11-10').splatnost === '2026-12-18', vs('2026-11-10'));
t('čerpání 5. 12. (den výpisu) → ještě na výpis 5. 12.', vs('2026-12-05').vypis === '2026-12-05');
t('čerpání 6. 12. → až výpis 5. 1. → splatnost 20. 1. 2027 (středa)', vs('2026-12-06').vypis === '2027-01-05' && vs('2026-12-06').splatnost === '2027-01-20', vs('2026-12-06'));
t('splatnost na začátku měsíce (výpis 25., splatit do 10.) → až další měsíc', k.kartaVypisASplatnost({ vypisDen: 25, splatnostDen: 10 }, '2026-11-20').splatnost === '2026-12-10');
DATA = { wallets: [{ id: 'kb', type: 'account', balance: 0 }, KK], categories: [], transactions: [
  ...k.presunPar({ from: 'kk', to: 'kb', amt: 3000, date: '2026-11-10', name: 'Čerpání' }),
  ...k.presunPar({ from: 'kk', to: 'kb', amt: 1000, date: '2026-11-28', name: 'Čerpání' }),
  ...k.presunPar({ from: 'kk', to: 'kb', amt: 2000, date: '2026-12-07', name: 'Čerpání' }),
] };
let st = k.kartaStav(KK, DATA, '2026-12-08');
t('k úhradě 18. 12.: 4 000 Kč (čerpání 6. 11.–5. 12.), za 10 dní, na výpisu', st.nejblizsi && st.nejblizsi.datum === '2026-12-18' && st.nejblizsi.castka === 4000 && st.nejblizsi.dni === 10 && st.nejblizsi.naVypisu === true, st.nejblizsi);
t('čerpání 7. 12. až na lednovém výpisu (splatnost 20. 1.)', st.otevrene.some(x => x.d === '2026-12-07' && x.splatnost === '2027-01-20'));
const info = k.kartaInfoHTML(KK, DATA);
t('řádek karty: 🤖 automaticky se strhne 4 000 Kč 18. 12. + výpis 5. · splatnost 20. · úrok 22,9 %', /automaticky se strhne/.test(info) && /4000 Kč/.test(info) && /výpis 5\. · splatnost 20\. · úrok 22,9 % p\.a\./.test(info), info);
t('Dashboard: upozornění na automatickou platbu (do 5 dní)', /automaticky strhne 4000 Kč/.test(k.kartyUpozorneni(DATA).join()) === false && k.kartaStav(KK, DATA, '2026-12-15').nejblizsi.dni === 3 && /automaticky strhne/.test((() => { k.ffDnes = () => '2026-12-15'; return k.kartyUpozorneni(DATA).join(); })()));
st = k.kartaStav(KK, DATA, '2027-01-04');
t('po splatnosti bez úhrady: úrok ≈ 4 000 × 22,9 % × dny ÷ 365 (55 + 37 dní → 133 Kč)', st.urok === Math.round(3000 * 0.229 * 55 / 365 + 1000 * 0.229 * 37 / 365), st.urok);
DATA.transactions.push(...k.presunPar({ from: 'kb', to: 'kk', amt: 4000, date: '2026-12-18', name: 'Automatická platba' }));
st = k.kartaStav(KK, DATA, '2027-01-04');
t('po automatické platbě 18. 12. žádný úrok, další splátka 2 000 do 20. 1.', st.urok === 0 && st.nejblizsi.datum === '2027-01-20' && st.nejblizsi.castka === 2000, st);
const bez = Object.assign({}, KK, { vypisDen: undefined, splatnostDen: undefined, splatnostDni: 45 });
t('NEGATIVNÍ: bez výpisu dál 45 dní od čerpání (v12.95)', k.kartaStav(bez, { wallets: [bez], transactions: DATA.transactions.slice(0, 2) }, '2026-12-08').nejblizsi.datum === '2026-12-25');

console.log(`\n${ok} ✓  ${bad} ✗`);
process.exit(bad ? 1 : 0);
