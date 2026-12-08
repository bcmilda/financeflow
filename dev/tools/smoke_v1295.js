// FinanceFlow · smoke test · v12.95 · Peněženky a karty: 🎁 benefitní karta, ➕ zaplaceno více způsoby,
//  💳 kreditka (limit, poplatek 1 % hned při čerpání, splatnost 45 dní od čerpání), 👶 spoření pro děti
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

const PM = R('js/premium.js');
const fns = ['txDalsiPlatby', 'txDalsiMa', 'txNaPenezence', 'txPodilPenezenky', '_walletTxZnak', '_txVytvorenoMs', '_walletTxPoStavu', 'findWallet', 'computeWalletBalance', 'walletBalanceAt',
  '_kartaIsoPlus', '_kartaDniMezi', 'kartaPoplatekTx', 'presunPar', 'presunParSPoplatkem', 'kartaStav', 'kartaInfoHTML', 'kartyUpozorneni', 'kartySplatkyBudouci', 'txDalsiZFormulare'];
let DATA = null, _id = 0;
const c = { console, Math, Date, String, Object, Array, parseFloat, parseInt, isFinite, getData: () => DATA, uid: () => 'u' + (++_id), fmtP: x => String(x), fmtB: x => Math.round(x) + ' Kč',
  escHtml: x => String(x), ffDnes: () => '2026-12-04', getWallets: D => (D.wallets || []).filter(w => !w.archived), _walletCur: () => 'CZK', _fxToCzk: () => 1, document: { getElementById: () => null } };
c.window = c; vm.createContext(c);
vm.runInContext(fns.map(n => { const f = vyber(PM, n); if (!f) throw new Error('chybí ' + n); return f; }).join('\n'), c);

console.log('── ➕ Zaplaceno více způsoby ──');
const W = [{ id: 'kb', type: 'account', balance: 1000 }, { id: 'ed', type: 'benefit', balance: 500 }, { id: 'kk', type: 'card', balance: 0, limit: 20000, poplatekPct: 1, splatnostDni: 45 }];
DATA = { wallets: W, categories: [{ id: 'cat12', name: 'Banka', type: 'expense', subs: ['Poplatky za účet', 'Poplatky za kartu'] }], transactions: [
  { id: 1, type: 'expense', amount: 512, date: '2026-12-01', wallet: 'kb', catId: 'cat1', dalsiPlatby: [{ wallet: 'ed', amount: 300 }] },
] };
t('nákup 512: KB −212, Edenred −300 (statistiky drží jednu transakci 512)', c.computeWalletBalance('kb', DATA) === 788 && c.computeWalletBalance('ed', DATA) === 200, [c.computeWalletBalance('kb', DATA), c.computeWalletBalance('ed', DATA)]);
t('zůstatek ke dni počítá podíl i u Edenredu', c.walletBalanceAt('ed', DATA, '2026-11-30') === 500 && c.walletBalanceAt('ed', DATA, '2026-12-01') === 200);
t('transakce patří i k druhé peněžence (filtr, počet použití)', c.txNaPenezence(DATA.transactions[0], 'ed') && !c.txNaPenezence(DATA.transactions[0], 'kk'));
t('NEGATIVNÍ: bez dalších plateb beze změny (celá částka z hlavní)', c.txPodilPenezenky({ amount: 100, wallet: 'kb' }, 'kb') === 100 && c.txPodilPenezenky({ amount: 100, wallet: 'kb' }, 'ed') === 0);
t('NEGATIVNÍ: neplatná druhá platba (0 Kč / bez peněženky) se ignoruje', c.txPodilPenezenky({ amount: 100, wallet: 'kb', dalsiPlatby: [{ wallet: 'ed', amount: 0 }, { amount: 5 }] }, 'kb') === 100);
const UI = R('js/ui.js'), DB = R('js/debts.js'), RC = R('js/receipts.js'), HT = R('app.html');
t('formulář: blok jen u výdaje, kontrola před zápisem, uložení i úprava (null smaže)', /db\.style\.display=type==='expense'\?'block':'none'/.test(DB) && /if\(_dalsi&&_dalsi\.chyba\)\{alert\(_dalsi\.chyba\);return;\}/.test(DB) && /txObj\.dalsiPlatby = Array\.isArray\(_dalsi\) \? _dalsi : null;/.test(DB) && /txDalsiNacti\(t\)/.test(UI) && /id="txDalsiBox"/.test(HT));
t('seznam: štítek ➕, filtr peněženky i zůstatek po transakci pro druhou peněženku', /_txDalsiStitek\(t, D\)/.test(UI) && /txDalsiMa\(t, walletFilter\)/.test(UI) && /mapa\[t\.id \+ '@' \+ w\.id\] = v/.test(UI));
t('účtenka: editor ➕ a propsání do transakce účtenky (rodič)', /\$\{rpDalsiHTML\(r, ws\)\}/.test(RC) && /if \(typeof rpDalsiPlatne === 'function'\) \{ const dp = rpDalsiPlatne\(r, t\.wallet,/.test(RC));

console.log('── 💳 Kreditka ──');
const f = c.kartaPoplatekTx('kk', 3000, '2026-11-20', 'tr1', DATA);
t('čerpání 3 000 z karty → poplatek 30 Kč hned, Banka → Poplatky za kartu, na kartě', f && f.amount === 30 && f.wallet === 'kk' && f.catId === 'cat12' && f.subcat === 'Poplatky za kartu' && f.date === '2026-11-20' && f.poplatekK === 'tr1' && !f.transferId, f);
t('NEGATIVNÍ: přesun z běžného účtu poplatek nemá', c.kartaPoplatekTx('kb', 3000, '2026-11-20', 'x', DATA) === null);
c.S = DATA;
t('šablona přesunu z kreditky → pár + poplatek', c.presunParSPoplatkem({ from: 'kk', to: 'kb', amt: 1000, date: '2026-12-01', name: 'x' }).length === 3 && c.presunParSPoplatkem({ from: 'kb', to: 'ed', amt: 1000, date: '2026-12-01', name: 'x' }).length === 2);
DATA.transactions = [
  ...c.presunPar({ from: 'kk', to: 'kb', amt: 3000, date: '2026-11-20', name: 'Čerpání' }), f,
  ...c.presunPar({ from: 'kk', to: 'kb', amt: 2000, date: '2026-11-28', name: 'Čerpání 2' }),
];
let k = c.kartaStav(W[2], DATA, '2026-12-04');
t('stav: vyčerpáno 5 030 z 20 000, volné 14 970', k.vycerpano === 5030 && k.limit === 20000 && k.volne === 14970, k);
t('nejbližší lhůta: 3 030 (čerpání + poplatek 20. 11.) do 4. 1. 2027, za 31 dní', k.nejblizsi && k.nejblizsi.datum === '2027-01-04' && k.nejblizsi.castka === 3030 && k.nejblizsi.dni === 31, k.nejblizsi);
DATA.transactions.push(...c.presunPar({ from: 'kb', to: 'kk', amt: 3500, date: '2026-12-02', name: 'Splátka' }));
k = c.kartaStav(W[2], DATA, '2026-12-04');
t('splátka 3 500 umoří nejstarší čerpání (FIFO) → zbývá 1 530 do 12. 1.', k.vycerpano === 1530 && k.nejblizsi.datum === '2027-01-12' && k.nejblizsi.castka === 1530, k);
c.ffDnes = () => '2027-01-09';
t('upozornění 5 dní před koncem lhůty (9. 1. → do 12. 1., za 3 dní)', /splať 1530 Kč do 12\. 1\. \(za 3 dní\)/.test(c.kartyUpozorneni(DATA).join('')), c.kartyUpozorneni(DATA));
c.ffDnes = () => '2027-01-15';
t('po splatnosti → 🔴 hrozí úrok', /po splatnosti od 12\. 1\./.test(c.kartyUpozorneni(DATA).join('')), c.kartyUpozorneni(DATA));
c.ffDnes = () => '2026-12-04';
t('NEGATIVNÍ: lhůta za víc než 5 dní → žádné upozornění', c.kartyUpozorneni(DATA).length === 0, c.kartyUpozorneni(DATA));
const B = c.kartySplatkyBudouci(DATA, '2026-12-04', '2027-02-01');
t('Budoucí platby: splátka kreditky 1 530 k 12. 1.', B.length === 1 && B[0].castka === 1530 && B[0].datum === '2027-01-12', B);
t('řádek karty v Peněženkách: vyčerpáno, volné, splať do', /vyčerpáno <b[^>]*>1530 Kč<\/b> z 20000 Kč · volné 18470 Kč/.test(c.kartaInfoHTML(W[2], DATA)) && /splať <b[^>]*>1530 Kč do 12\. 1\.<\/b>/.test(c.kartaInfoHTML(W[2], DATA)), c.kartaInfoHTML(W[2], DATA));
t('NEGATIVNÍ: karta bez nastavení → žádný řádek', c.kartaInfoHTML({ id: 'x', type: 'card' }, DATA) === '');
const BU = R('js/budouci.js');
t('budoucí platby kreditky: bez tlačítka „Zapsat“ (splácí se přesunem)', /kartySplatkyBudouci\(D, _bIso\(today\), _bIso\(horizon\)\)/.test(BU) && /item\.source !== 'karta'\)\) return '';/.test(BU));
t('čerpání z formuláře i z Peněženek zapíše poplatek; smazání převodu smaže i poplatek', /kartaPoplatekTx\(from, amt, date, transferId\)/.test(DB) && /kartaPoplatekTx\(from, txOut\.amount, date, txOut\.transferId\)/.test(PM) && /x\.poplatekK===_t\.transferId/.test(UI));
t('okno peněženky: typ 🎁 Benefitní karta a pole kreditky', /<option value="benefit">🎁 Benefitní karta \/ stravenky<\/option>/.test(HT) && /id="walletLimit"/.test(HT) && /id="walletPoplatek"/.test(HT) && /id="walletSplatnost"/.test(HT) && /w\.poplatekPct=pop/.test(PM));

console.log('── 👶 Spoření pro děti ──');
const AS = R('js/assets.js');
const a = { console, Math, Date, String, Object, txCZK: x => x.amount, fmtB: x => x + ' Kč', escHtml: x => x }; vm.createContext(a);
vm.runInContext(vyber(AS, 'detiSporeni') + vyber(AS, 'detiSporeniHTML'), a);
const DD = { transactions: [
  { type: 'expense', amount: 500, date: '2026-11-05', subcat: 'Dětské spoření – Adam' }, { type: 'expense', amount: 500, date: '2026-12-05', subcat: 'Dětské spoření – Adam' },
  { type: 'expense', amount: 300, date: '2026-12-05', subcat: 'Dětské spoření - Ema' }, { type: 'expense', amount: 999, date: '2026-12-05', subcat: 'Kroužky' },
] };
const r = a.detiSporeni(DD, 11, 2026);
t('dvě děti: Adam 1 000 (prosinec +500), Ema 300', r.length === 2 && r[0].nazev === 'Adam' && r[0].celkem === 1000 && r[0].mesic === 500 && r[1].nazev === 'Ema' && r[1].celkem === 300, r);
t('blok na Dashboardu i v Aktivech, „nepočítá se do tvého majetku“', /👶 Spoření pro děti/.test(a.detiSporeniHTML(DD, 11, 2026)) && /nepočítá do tvého majetku/.test(a.detiSporeniHTML(DD, 11, 2026)) && /detiSporeniHTML\(D, S\.curMonth, S\.curYear\)/.test(AS) && /detiSporeniHTML\(D, S\.curMonth, S\.curYear\)/.test(UI));
t('NEGATIVNÍ: bez dětského spoření žádný blok', a.detiSporeniHTML({ transactions: [DD.transactions[3]] }, 11, 2026) === '');

console.log(`\n${ok} ✅ / ${bad} ❌`);
process.exit(bad ? 1 : 0);
