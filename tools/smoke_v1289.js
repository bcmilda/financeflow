// FinanceFlow · smoke test · v12.89 · Dashboard → Čistý majetek si pamatuje skrytí dluhů a aktiv,
//  🧮 Kalkulačky → 💥 Nečekaný výdaj (rezerva / karta / splátky)
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

console.log('── Dashboard → Čistý majetek: paměť skrytí ──');
const pr = R('js/premium.js');
let ulozeno = 0, ls = {};
const c = { console, Object, S: { uiCfg: {} }, save: () => { ulozeno++; }, renderNetWorth: () => {},
  localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } } };
vm.createContext(c);
vm.runInContext('let _networthShowDebt = true; let _networthShowAssets = true;' + vyber(pr, 'nwSkryto') + vyber(pr, '_nwSkrytUloz') + vyber(pr, 'toggleNetworthDebt') + vyber(pr, 'toggleNetworthAssets') + ';this.stav=()=>[_networthShowDebt,_networthShowAssets];', c);
c.toggleNetworthDebt(); c.toggleNetworthAssets();
t('skrytí dluhů i aktiv se uloží do nastavení účtu (S.uiCfg.nwSkryt) a pošle se save()', JSON.stringify(c.S.uiCfg.nwSkryt) === '{"dluhy":1,"aktiva":1}' && ulozeno === 2, c.S.uiCfg);
t('po novém přihlášení (nová stránka, jiné zařízení) se volba přečte z účtu', c.nwSkryto('dluhy') === true && c.nwSkryto('aktiva') === true);
c.toggleNetworthDebt();
t('znovu zobrazit → uloží 0 (ne smazáním)', c.S.uiCfg.nwSkryt.dluhy === 0 && c.nwSkryto('dluhy') === false);
c.S.uiCfg = {}; ls = { ff_nw_assets: '0' };
t('starší volba aktiv z tohoto zařízení (localStorage) platí, dokud není v účtu', c.nwSkryto('aktiva') === true && c.nwSkryto('dluhy') === false);
c.S.uiCfg = { nwSkryt: { aktiva: 0 } };
t('NEGATIVNÍ: volba z účtu má přednost před zařízením', c.nwSkryto('aktiva') === false);
t('renderNetWorth čte volbu z účtu při každém vykreslení', /function renderNetWorth\(\) \{\s*const el = document\.getElementById\('networthCard'\); if\(!el\) return;\s*_networthShowDebt = !nwSkryto\('dluhy'\); _networthShowAssets = !nwSkryto\('aktiva'\);/.test(pr));

console.log('── 🧮 Nečekaný výdaj ──');
const k = { console, Math, Intl, Date, JSON, Object, window: {}, localStorage: { getItem: () => null, setItem() {} } };
k.window = k; vm.createContext(k);
vm.runInContext(R('js/kalkulacky.js'), k);
const r = k.kalkNecekany({ castka: 15000, uspory: 40000, prebytek: 5000, vydaje: 20000, vynos: 4, mesicu: 6, kartaRpsn: 24, kartaBezur: 45, splatkyRpsn: 15, poplatek: 0 });
const a = k.kalkAnuita(15000, 24, 6);
t('anuita: 15 000 Kč na 6 měsíců při RPSN 24 % → splátka ≈ 2 661 Kč, úrok ≈ 964 Kč', Math.round(a.splatka) === 2661 && Math.round(a.urok) === 964, a);
t('karta (splácení 6 měsíců > bezúročné období) = anuita 24 %', Math.round(r.karta.urok) === 964 && !r.karta.bezur);
t('splátky 15 % → úrok ≈ 621 Kč (levnější než karta)', Math.round(r.splatky.urok) === 621);
t('rezerva: doplnění 15 000 / 5 000 = 3 měsíce, ušlý úrok 15 000 × 4 % × 3/12 ÷ 2 = 75 Kč', r.rez.doplneniMes === 3 && Math.round(r.rez.naklad) === 75);
t('rezerva klesne z 2 na 1,25 měsíce výdajů', r.rez.mesicuPred === 2 && r.rez.mesicuPo === 1.25);
const r1 = k.kalkNecekany({ castka: 15000, uspory: 40000, prebytek: 5000, mesicu: 1, kartaRpsn: 24, kartaBezur: 45, splatkyRpsn: 15 });
t('karta splacená do 1 měsíce (v bezúročném období) = 0 Kč', r1.karta.urok === 0 && r1.karta.bezur);
const r2 = k.kalkNecekany({ castka: 50000, uspory: 20000, prebytek: 0, mesicu: 12, kartaRpsn: 24, kartaBezur: 45, splatkyRpsn: 15, poplatek: 500 });
t('NEGATIVNÍ: rezerva nestačí → chybí 30 000 Kč; bez přebytku se úrok neodhaduje', !r2.rez.staci && r2.rez.chybi === 30000 && r2.rez.naklad === null);
t('poplatek za splátky se přičte k přeplatku', Math.round(r2.splatky.urok) === Math.round(k.kalkAnuita(50000, 15, 12).urok + 500));
t('RPSN 0 % → bez úroku (dělení splátek)', Math.round(k.kalkAnuita(12000, 0, 12).splatka) === 1000 && k.kalkAnuita(12000, 0, 12).urok === 0);

console.log('── 🧮 Nečekaný výdaj: karta v Kalkulačkách ──');
k.getData = () => ({ transactions: [
  { type: 'income', amount: 30000, date: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 5).toISOString() },
  { type: 'expense', amount: 24000, date: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 9).toISOString() }], wallets: [{ id: 'w', type: 'account', name: 'Účet', balance: 40000 }] });
k.walletBalanceCZK = () => 40000; k.fmtB = v => new Intl.NumberFormat('cs-CZ').format(v) + ' Kč';
const V = vm.runInContext('_kalkNecekanyVypocet(getData())', k);
t('přebytek z dat: příjmy 30 000 − výdaje 24 000 = 6 000 Kč/měs', V.prebytek === 6000, V.prebytek);
t('rezerva z peněženek 40 000 Kč, výchozí výdaj 15 000 Kč', V.uspory === 40000 && V.castka === 15000);
k.window._kalk.necekany.kartaRpsn = null;
t('NEGATIVNÍ: prázdné políčko RPSN = výchozí 24 %, ne 0 %', vm.runInContext('_kalkNecekanyVypocet(getData())', k).p.kartaRpsn === 24);
const tel = vm.runInContext('_kalkNecekanyTelo(_kalkNecekanyVypocet(getData()))', k);
t('tělo: tři cesty (🛟 rezerva, 💳 karta, 🧾 splátky) + doporučení', /🛟 Z rezervy/.test(tel) && /💳 Kreditní kartou/.test(tel) && /🧾 Na splátky/.test(tel) && /💡 /.test(tel));
t('karta je v seznamu kalkulaček', /\{ id: 'necekany', ikona: '💥', nazev: 'Nečekaný výdaj'/.test(R('js/kalkulacky.js')));

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
