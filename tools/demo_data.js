// FinanceFlow · v12.91 · tools/demo_data.js · 2026-12-01
// ══════════════════════════════════════════════════════
//  UKÁZKOVÁ DATA PRO REVIEW ÚČET (Google Play)
// ══════════════════════════════════════════════════════
//  Milan (v12.91): recenzent Google má v appce vidět v každé kartě něco –
//  transakce, demo půjčku, aktiva, účtenky, šablony, projekt, narozeniny, cíl.
//  Uživatelé appky tenhle soubor nikdy nevidí – nahrává se ručně do review
//  účtu přes Nastavení → Automatické zálohy → 📂 Obnovit ze souboru.
//
//  Spuštění:  node tools/demo_data.js [YYYY-MM-DD] > financeflow-demo.json
//    datum = „dnes" pro výpočet (výchozí dnešek); data jsou 3 celé měsíce před ním.
//
//  Jen vymyšlená data: žádná skutečná jména, účty ani částky z reálného účtu.
//  Kategorie = výchozí sada appky (DEFAULT_CATEGORIES z app.js), aby obnova
//  nepřepsala účet kategoriemi, které by appka neznala.

const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');

const DNES = (process.argv[2] && /^\d{4}-\d{2}-\d{2}$/.test(process.argv[2])) ? process.argv[2]
  : (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();

// ── výchozí kategorie a výpočet splátkového kalendáře z kódu appky ──
const APP = R('app.js', '../js/app.js'), DEBTS = R('debts.js', '../js/debts.js');
const blok = (src, zac) => { const i = src.indexOf(zac); if (i < 0) throw new Error('nenalezeno: ' + zac);
  let d = 0, k = src.indexOf('[', i); for (; k < src.length; k++) { if (src[k] === '[') d++; else if (src[k] === ']') { d--; if (!d) break; } }
  return src.slice(i, k + 1) + ';'; };
const fn = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('nenalezeno: ' + n);
  let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } }
  return src.slice(i, k + 1); };
const ctx = { Math, Date, String, Number, Object, JSON };
vm.createContext(ctx);
vm.runInContext(blok(APP, 'const DEFAULT_CATEGORIES = [').replace('const DEFAULT_CATEGORIES', 'var DEFAULT_CATEGORIES'), ctx);
vm.runInContext(['calcAnnuity', 'debtStartStr', 'debtDatumSplatky', 'generateSchedule'].map(n => fn(DEBTS, n)).join('\n')
  + `\nfunction _debtDnes(){ return ${JSON.stringify(DNES)}; }`, ctx);

// ── pomocné ──
const p2 = n => String(n).padStart(2, '0');
const [Y, M] = DNES.split('-').map(Number);
//  tři celé měsíce před aktuálním: [{y, m}] (m = 1–12), nejstarší první
const MESICE = [3, 2, 1].map(k => { const d = new Date(Y, M - 1 - k, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; });
const datum = (mes, den) => { const max = new Date(mes.y, mes.m, 0).getDate(); return `${mes.y}-${p2(mes.m)}-${p2(Math.min(den, max))}`; };
const ms = iso => new Date(iso + 'T10:00:00').getTime();
let _txN = 0;
const txId = iso => (ms(iso) + (_txN++) * 1000) * 16;   // stejný tvar jako genTxId() v appce (číslo), jedinečné

const W_UCET = 'iddemo_ucet', W_HOT = 'iddemo_hotovost', W_SPOR = 'iddemo_sporici';
const DEBT = 'iddemo_uver', PROJ = 'iddemo_vanoce';

const transactions = [];
function tx(o) {
  const t = Object.assign({ id: txId(o.date), note: '' }, o);
  t.amt = t.amount;
  t.category = t.catId;
  if (t.type === 'expense' || t.type === 'income') t.amtCZK = null;
  transactions.push(t);
  return t;
}
const vydaj = (date, name, amount, catId, subcat, extra) => tx(Object.assign({ type: 'expense', date, name, amount, catId, subcat, wallet: W_UCET, payType: 'card' }, extra || {}));
const prijem = (date, name, amount, catId, subcat, extra) => tx(Object.assign({ type: 'income', date, name, amount, catId, subcat, wallet: W_UCET, payType: 'transfer' }, extra || {}));

// ── účtenky (stejné položky v různých nákupech → Zdražování, Inflace, rozpětí cen) ──
const P = (name, price, qty, cat, sub, unit) => ({ name, price, qty: qty || 1, unit: unit || 'ks', cat: cat || 'cat1', sub: sub || 'Supermarket' });
const UCTENKY = [
  { mes: 0, den: 6, store: 'Albert', items: [P('Rohlík 43g', 3.9, 6), P('Mléko polotučné 1l', 24.9, 2), P('Máslo 250g', 54.9), P('Vejce M 10ks', 69.9), P('Chléb kmínový 1200g', 39.9), P('Banány', 32.9, 1.2, 'cat1', 'Supermarket', 'kg'), P('Kuřecí prsní řízky', 189.9, 0.6, 'cat1', 'Supermarket', 'kg'), P('Toaletní papír 8 rolí', 89.9, 1, 'cat17', 'Čisticí prostředky')] },
  { mes: 1, den: 4, store: 'Lidl', items: [P('Rohlík 43g', 3.9, 8), P('Mléko polotučné 1l', 25.9, 2), P('Máslo 250g', 44.9), P('Jogurt bílý 150g', 12.9, 4), P('Rajčata', 59.9, 0.8, 'cat1', 'Supermarket', 'kg'), P('Sýr Eidam 30% plátky 100g', 24.9, 2), P('Těstoviny penne 500g', 29.9), P('Prací gel 1,5l', 149, 1, 'cat17', 'Prací prostředky')] },
  { mes: 2, den: 8, store: 'Albert', items: [P('Rohlík 43g', 4.2, 6), P('Mléko polotučné 1l', 26.9, 2), P('Máslo 250g', 56.9), P('Vejce M 10ks', 74.9), P('Chléb kmínový 1200g', 42.9), P('Banány', 34.9, 1, 'cat1', 'Supermarket', 'kg'), P('Káva mletá 250g', 129.9)] },
  { mes: 2, den: 22, store: 'Lidl', items: [P('Rohlík 43g', 4.2, 10), P('Mléko polotučné 1l', 26.9, 3), P('Máslo 250g', 57.9), P('Jogurt bílý 150g', 13.9, 4), P('Kuřecí prsní řízky', 199.9, 0.7, 'cat1', 'Supermarket', 'kg'), P('Těstoviny penne 500g', 31.9, 2)] },
];
const receipts = [];
UCTENKY.forEach((u, i) => {
  const date = datum(MESICE[u.mes], u.den);
  const addedAt = ms(date) + 3600000 + i;
  const items = u.items.map(it => ({
    name: it.name, price: it.price, qty: it.qty, unit: it.unit,
    lineTotal: Math.round(it.price * it.qty * 100) / 100,
    discount: 0, tag: '', itemCatId: it.cat, itemSubcat: it.sub,
  }));
  const total = Math.round(items.reduce((a, it) => a + it.lineTotal, 0) * 100) / 100;
  const nazvy = items.map(it => it.name).join(', ');
  receipts.push({ id: 'rcdemo' + (i + 1), addedAt, date, store: u.store, total, subtotal: total, payType: 'card', wallet: W_UCET, items: items.map(it => Object.assign({}, it)) });
  tx({
    type: 'expense', date, name: u.store, amount: total, catId: 'cat1', subcat: 'Supermarket', wallet: W_UCET, payType: 'card',
    receiptAddedAt: addedAt, receiptItems: items, receiptDate: date, receiptStore: u.store, receiptRounding: 0, tags: '',
    note: `📸 Naskenováno · ${items.length} pol.: ${nazvy.slice(0, 60)}${nazvy.length > 60 ? '…' : ''}`,
  });
});

// ── transakce za 3 měsíce ──
const NAKUPY = [[2, 'Kaufland', 1240], [13, 'Albert', 865], [17, 'Penny', 412], [27, 'Billa', 1090]];
MESICE.forEach((mes, i) => {
  const d = den => datum(mes, den);
  prijem(d(10), 'Výplata', 42500, 'cat7', 'Základní plat');
  vydaj(d(15), 'Nájem', 13900, 'cat3', 'Nájem', { payType: 'transfer' });
  vydaj(d(20), 'Záloha na energie', 2150, 'cat3', 'Energie', { payType: 'transfer' });
  vydaj(d(5), 'Internet', 499, 'cat3', 'Internet', { payType: 'transfer' });
  vydaj(d(8), 'Mobilní tarif', 399, 'cat36', 'Tarif');
  vydaj(d(12), 'Netflix', 259, 'cat30', 'Netflix');
  vydaj(d(18), 'Spotify', 169, 'cat30', 'Spotify');
  vydaj(d(16), 'Splátka: Spotřebitelský úvěr', 3150, 'cat35', 'Splátka úvěru', { payType: 'transfer', debtId: DEBT });
  vydaj(d(11), 'Spoření', 3000, 'cat_t_savings', 'Spořicí účet', { payType: 'transfer' });
  vydaj(d(11), 'Investice – ETF', 2000, 'cat_t_invest', 'ETF', { payType: 'transfer' });
  NAKUPY.forEach(([den, obchod, c], k) => { if ((k + i) % 4 !== 3) vydaj(d(den), obchod, c + i * 37, 'cat1', 'Supermarket'); });
  vydaj(d(9), 'Shell', 1420 + i * 30, 'cat11', 'Palivo');
  vydaj(d(24), 'OMV', 1380 + i * 25, 'cat11', 'Palivo');
  vydaj(d(14), 'Restaurace U Lípy', 480 + i * 60, 'cat20', 'Restaurace');
  vydaj(d(21), 'Kavárna', 95, 'cat20', 'Kavárna', { wallet: W_HOT, payType: 'cash' });
  vydaj(d(26), 'Pizzerie', 620, 'cat20', 'Pizza');
  vydaj(d(7), 'Lékárna', 189 + i * 40, 'cat4', 'Léky');
  vydaj(d(19), 'dm drogerie', 340, 'cat47', 'Kosmetika & drogerie');
  vydaj(d(3), 'Trh – zelenina', 120, 'cat1', 'Tržnice', { wallet: W_HOT, payType: 'cash' });
  vydaj(d(23), 'Pekárna', 68, 'cat1', 'Supermarket', { wallet: W_HOT, payType: 'cash' });
  if (i === 1) {
    prijem(d(22), 'Freelance – web', 3500, 'cat8', 'Freelance');
    vydaj(d(17), 'Kino', 360, 'cat5', 'Kino/Kultura');
  }
  if (i === 2) {
    vydaj(d(12), 'Zimní boty', 1290, 'cat24', 'Boty');
    vydaj(d(25), 'Dárek – narozeniny', 800, 'cat6', 'Narozeniny');
    prijem(d(28), 'Cashback', 86, 'cat13', 'Cashback karta', { payType: 'card' });
    vydaj(d(27), 'Vánoční dárky', 1290, 'cat6', 'Vánoce', { projectId: PROJ });
    vydaj(d(29), 'Vánoční výzdoba', 450, 'cat17', 'Dekorace', { projectId: PROJ });
  }
});
//  hotovost: výběr z bankomatu = přesun mezi peněženkami (není výdaj)
{ const d0 = datum(MESICE[0], 2), tid = 'trdemo1';
  tx({ type: 'expense', date: d0, name: 'Převod: Běžný účet → Hotovost', amount: 2000, catId: 'transfer', wallet: W_UCET, transferId: tid, note: 'Přesun' });
  tx({ type: 'income', date: d0, name: 'Převod: Běžný účet → Hotovost', amount: 2000, catId: 'transfer', wallet: W_HOT, transferId: tid, note: 'Přesun' }); }

// ── půjčka ──
const prvni = MESICE[0];
const keDni = (() => { const d = new Date(prvni.y, prvni.m - 1, 0); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; })();   // poslední den před prvním ukázkovým měsícem
const debt = {
  id: DEBT, name: 'Spotřebitelský úvěr', total: 150000, remaining: 98000, interest: 8.9, payment: 3150,
  creditor: 'Moje banka', freq: 'monthly', priority: 'high', type: 'personal', gracePeriod: 0, alertDays: 7,
  penaltyPct: 0, penaltyFixed: 0, poplatekSjednani: 0, poplatekMesicni: 0, pojisteniMesicni: 0,
  startDate: `${prvni.y - 2}-${p2(prvni.m)}-16`, dueDate: null, zmeny: [],
  zbyvaKeDni: { den: keDni, castka: 98000 },
};
//  zbytek po třech splátkách (jistina = splátka − úrok) – appka ho po obnově přepočte sama (debtPrepocitejVse)
let zb = 98000; for (let k = 0; k < 3; k++) zb = Math.round((zb - (3150 - zb * 0.089 / 12)) * 100) / 100;
debt.remaining = zb;
debt.schedule = ctx.generateSchedule(debt);
debt._kalV2 = true;

// ── šablony (opakované platby) – zapsané do konce minulého měsíce, další se zapíšou samy ──
const konecMin = datum(MESICE[2], 31), zal = datum(MESICE[0], 1);
const sab = (o) => Object.assign({ auto: true, freq: 'monthly', endDate: null, walletTo: null, note: '', zalozeno: zal, zapsanoDo: konecMin, posledniZapis: konecMin }, o);
const sablony = [
  sab({ id: 'iddemo_sab_vyplata', name: 'Výplata', amount: 42500, type: 'income', catId: 'cat7', subcat: 'Základní plat', den: 10, wallet: W_UCET, payType: 'transfer' }),
  sab({ id: 'iddemo_sab_najem', name: 'Nájem', amount: 13900, type: 'expense', catId: 'cat3', subcat: 'Nájem', den: 15, wallet: W_UCET, payType: 'transfer' }),
  sab({ id: 'iddemo_sab_netflix', name: 'Netflix', amount: 259, type: 'expense', catId: 'cat30', subcat: 'Netflix', den: 12, wallet: W_UCET, payType: 'card' }),
  sab({ id: 'iddemo_sab_splatka', name: 'Splátka: Spotřebitelský úvěr', amount: 3150, type: 'expense', catId: '', debtId: DEBT, den: 16, wallet: W_UCET, payType: 'transfer' }),
];

const vysledek = {
  transactions: transactions.sort((a, b) => a.date.localeCompare(b.date)),
  categories: ctx.DEFAULT_CATEGORIES.map(c => JSON.parse(JSON.stringify(c))),
  wallets: [
    { id: W_UCET, name: 'Běžný účet', type: 'account', currency: 'CZK', balance: 18500, balanceDate: keDni, balanceSetAt: ms(keDni), color: '#60a5fa' },
    { id: W_HOT, name: 'Hotovost', type: 'cash', currency: 'CZK', balance: 1500, balanceDate: keDni, balanceSetAt: ms(keDni), color: '#4ade80' },
    { id: W_SPOR, name: 'Spořicí účet', type: 'savings', currency: 'CZK', balance: 40000, balanceDate: keDni, balanceSetAt: ms(keDni), color: '#818cf8' },
  ],
  payTypes: [],
  debts: [debt],
  assets: [
    { id: 'iddemo_auto', name: 'Auto – rodinné kombi', note: 'Koupeno 2021', icon: '🚗', type: 'vehicle', invested: 0, value: 185000, valueManual: true, valueBaseline: 185000, investedAtBaseline: 0, updatedAt: ms(keDni) },
  ],
  receipts: receipts.sort((a, b) => b.addedAt - a.addedAt),
  sablony,
  projects: [{ id: PROJ, name: 'Vánoce ' + Y, type: 'other', start: datum(MESICE[2], 1), end: `${Y}-12-31`, budget: 8000, desc: 'Dárky a výzdoba', color: '#f87171', closed: false }],
  birthdays: [
    { id: 'iddemo_bday1', name: 'Maminka', day: 14, month: 12, gift: 1500, note: 'Má ráda kytky', druh: 'narozeniny' },
    { id: 'iddemo_bday2', name: 'Petr', day: 22, month: 2, gift: 800, note: '', druh: 'narozeniny' },
  ],
  wishes: [
    { id: 'iddemo_cil1', addedAt: ms(zal), name: 'Dovolená u moře', desc: 'Léto ' + (Y + 1), targetAmount: 40000, monthlyTarget: 3000, deadline: `${Y + 1}-06-30`, icon: '🏖️', priority: 'mid', isGoal: true },
    { id: 'iddemo_prani1', name: 'Bezdrátová sluchátka', desc: '', price: 2490, monthlyTarget: 0, deadline: '', icon: '🎧', priority: 'low', isGoal: false, done: false },
  ],
  nakupList: [],
  bank: { startBalance: 0 },
};

const out = JSON.stringify(vysledek, null, 2);
if (require.main === module) process.stdout.write(out + '\n');
module.exports = { vysledek, DNES, MESICE };
