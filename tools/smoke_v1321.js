// FinanceFlow · v13.21 · smoke_v1321.js · 2026-12-21
//  Ruční účtenka: 🪙 Zaokrouhlit na celé koruny (do 0,49 dolů, od 0,50 nahoru), úprava a odebrání.
const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (a, b) => [path.join(__dirname, a), path.join(__dirname, b)].find(f => fs.existsSync(f));
const rc = fs.readFileSync(najdi('receipts.js', '../js/receipts.js'), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const vyber = (od, po) => rc.slice(rc.indexOf(od), rc.indexOf(po, rc.indexOf(od)));
let toast = '';
const ctx = { console, Math, window: {}, showToast: m => { toast = m; }, rpRender: () => {}, fmtP: n => String(n).replace('.', ','),
  lineAmt: it => Math.round((parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1) * 100) / 100,
  getData: () => ({ categories: [{ id: 'cat42', name: 'Poplatky', type: 'expense', subs: ['Bankovní', 'Zaokrouhlení'] }] }) };
vm.createContext(ctx);
vm.runInContext(vyber('function rcptJeZaokrouhleni', 'Object.assign(window, { rcptDatumPlatne') + ';this.ns={rcptZaokrRucne,rpZaokrRucneHTML,rpPridejZaokrouhleni,rcptZaokrRozdil};', ctx);
const { rcptZaokrRucne, rpZaokrRucneHTML, rpPridejZaokrouhleni } = ctx.ns;
const uct = (...ceny) => ({ rucne: true, items: ceny.map((p, i) => ({ name: 'P' + i, price: p, qty: 1 })) });
const zk = r => r.items.filter(x => /^Zaokrouhl/.test(x.name));
t('28,80 → 29 Kč (+0,20)', JSON.stringify(rcptZaokrRucne(uct(3.9, 24.9))) === '{"d":0.2,"cil":29}', rcptZaokrRucne(uct(3.9, 24.9)));
t('311,41 → 311 Kč (−0,41)', rcptZaokrRucne(uct(311.41)).d === -0.41);
t('0,50 nahoru: 29,50 → 30', rcptZaokrRucne(uct(29.5)).cil === 30);
t('0,49 dolů: 29,49 → 29', rcptZaokrRucne(uct(29.49)).cil === 29);
t('celé koruny → nic nenabízí', rcptZaokrRucne(uct(10, 19)) === null);
t('jen u ruční účtenky', rcptZaokrRucne(Object.assign(uct(3.9), { rucne: false })) === null);
t('vlastní (ručně napsané) zaokrouhlení se nechá být', rcptZaokrRucne({ rucne: true, items: [{ name: 'A', price: 3.9 }, { name: 'Zaokrouhlení', price: 0.1 }, { name: 'B', price: 1.25 }] }) === null);
t('tlačítko pod Celkem', /🪙 Zaokrouhlit na 29 Kč \(\+0,2 Kč\)/.test(rpZaokrRucneHTML(uct(3.9, 24.9))), rpZaokrRucneHTML(uct(3.9, 24.9)));
const r = uct(3.9, 24.9); ctx.window._editReceipt = r;
rpPridejZaokrouhleni();
t('přidá položku Zaokrouhlení +0,20 do Poplatky › Zaokrouhlení', zk(r).length === 1 && zk(r)[0].price === 0.2 && zk(r)[0].itemCatId === 'cat42' && zk(r)[0].itemSubcat === 'Zaokrouhlení' && zk(r)[0]._zaokrRucne, zk(r));
t('pak už nic nenabízí', rcptZaokrRucne(r) === null);
r.items[0].price = 4.5;
t('po změně ceny nabídne „Upravit zaokrouhlení“', /Upravit zaokrouhlení na 29 Kč/.test(rpZaokrRucneHTML(r)), rpZaokrRucneHTML(r));
rpPridejZaokrouhleni();
t('úprava přepíše tu samou položku (−0,40), žádná druhá', zk(r).length === 1 && zk(r)[0].price === -0.4, zk(r));
r.items[0].price = 4.1;
t('položky dají celou korunu → „Odebrat zaokrouhlení“', /Odebrat zaokrouhlení/.test(rpZaokrRucneHTML(r)));
rpPridejZaokrouhleni();
t('a odebere ho', zk(r).length === 0);
t('tlačítko se obnovuje při psaní cen', /const zr = document\.getElementById\('rp_zaokr_r'\); if \(zr\) zr\.innerHTML = r\.rucne \? rpZaokrRucneHTML\(r\) : '';/.test(rc));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
