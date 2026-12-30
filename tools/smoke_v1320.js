// FinanceFlow · v13.20 · smoke_v1320.js · 2026-12-19
//  Ruční účtenka: „Kategorie všem položkám“ platí i pro nové položky; prázdná cena místo 0.
const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (a, b) => [path.join(__dirname, a), path.join(__dirname, b)].find(f => fs.existsSync(f));
const rc = fs.readFileSync(najdi('receipts.js', '../js/receipts.js'), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const vyber = (od, po) => rc.slice(rc.indexOf(od), rc.indexOf(po, rc.indexOf(od)));
const ctx = { console, window: {}, document: { getElementById: () => null },
  S: {}, getData: () => ({ categories: [{ id: 'cat23', name: 'Nákup', type: 'expense' }, { id: 'jidlo', name: 'Jídlo', type: 'expense', subs: ['Nákup potravin', 'Restaurace'] }] }) };
vm.createContext(ctx);
vm.runInContext(vyber('function rpNakupCat(D)', 'window.rpNakupCat') + vyber('function rpHromadneVolba', 'function rpHromadneKat(') + ';this.ns={rpNovaPolozka,rpHromadneUlozVolbu,rpHromadneVolba};', ctx);
const { rpNovaPolozka, rpHromadneUlozVolbu } = ctx.ns;
console.log('── nová položka ──');
const r = { items: [{ name: '', price: 0, qty: 1, itemCatId: 'cat23', itemCat: 'Nákup' }, { name: 'Rohlík', price: 3, qty: 1, itemCatId: 'cat23', itemCat: 'Nákup' }] };
ctx.window._editReceipt = r; ctx.rpEditor = () => r; ctx.rpRender = () => {};
t('bez volby → 🛍️ Nákup jako dřív', rpNovaPolozka(r).itemCatId === 'cat23');
rpHromadneUlozVolbu('jidlo', 'Nákup potravin');
const n = rpNovaPolozka(r);
t('Milanův případ: Jídlo › Nákup potravin → nová položka má Jídlo › Nákup potravin', n.itemCatId === 'jidlo' && n.itemSubcat === 'Nákup potravin' && n._hromadne, n);
t('prázdný řádek se přepne s volbou', r.items[0].itemCatId === 'jidlo' && r.items[0].itemSubcat === 'Nákup potravin', r.items[0]);
t('vyplněná položka zůstane, dokud nedáš „Použít na všechny“', r.items[1].itemCatId === 'cat23');
rpHromadneUlozVolbu('', '');
t('zrušená volba → prázdný řádek zpět na Nákup', r.items[0].itemCatId === 'cat23' && !r.items[0]._hromadne);
console.log('── napojení ──');
t('➕ Přidat položku i 📷 Přidat skenem berou rpNovaPolozka', /items\.push\(rpNovaPolozka\(window\._editReceipt\)\)/.test(rc) && /r\.items\.push\(rpNovaPolozka\(r\)\);/.test(rc));
t('podkategorie se pamatuje při výběru', /id="rp_h_sub"[^>]*onchange="rpHromadneSub\(this\.value\)"/.test(rc));
t('🧠 paměť výrobku má u nové položky přednost', /else if \(it\._hromNova && typeof guessItemCatId === 'function'\)/.test(rc));
t('cena: prázdné pole se šedou 0 místo hodnoty 0', /value="\$\{vaz \? \(kc \? Math\.round\(kc \* 100\) \/ 100 : ''\) : \(parseFloat\(it\.price\) \? it\.price : ''\)\}" placeholder="0"/.test(rc));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
