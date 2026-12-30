// FinanceFlow · smoke test · v12.79 · Víc druhů jedné zkratky u sloučených obchodů
//  Milan: „jeden název z obchodu má 2–3 různé druhy, např. jogurt jahoda, mango, smetana. Při objevení zkratky by se měla
//          objevit fajfka a pod položkou možnost výběru konkrétního druhu. Je to tak?“
//  Výběr druhu se dřív hledal jen pod názvem obchodu z této účtenky → u sloučené varianty názvu se neukázal.
const vm = require('vm'), fs = require('fs'), path = require('path');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
const R = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const el = () => ({ style: {}, innerHTML: '', remove() {}, appendChild() {} });
const ctx = { console, document: { getElementById: () => el(), createElement: () => el(), body: { appendChild() {} }, head: { appendChild() {} }, querySelectorAll: () => [] },
  navigator: {}, setTimeout, clearTimeout, URL, Promise, Date, Math, Object, Array, Set, Map, JSON, String, Number,
  fetch: async () => ({ ok: true, status: 200, json: async () => null }) };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(R('helpers.js'), ctx);
const rc = R('receipts.js');
const vyrez = n => { const i = rc.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, k = rc.indexOf('{', i); for (; k < rc.length; k++) { if (rc[k] === '{') d++; else if (rc[k] === '}') { d--; if (!d) break; } } return rc.slice(i, k + 1); };
vm.runInContext(['normalizeStoreName', 'mapaSpojeniKam', '_rpDruhNazev', '_rpDruhKlicVse', '_rpDruhKlic', 'rpDruhyHTML', 'rpDruhyPodRadkem', 'rpDruhVyber'].map(vyrez).join('\n')
  + '\nfunction _mapaSpojeni(){ return (S.uiCfg && S.uiCfg.spojeni) || {}; }\nfunction rpRender(){ window._kresleno = (window._kresleno||0)+1; }', ctx);
vm.runInContext(R('ean-sken.js'), ctx);
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const ean = b => { const c = b.split('').map(Number); let s = 0; c.forEach((n, j) => { s += n * (j % 2 === 0 ? 1 : 3); }); return b + ((10 - s % 10) % 10); };
const JAH = ean('859000000001'), MAN = ean('859000000002'), SME = ean('859000000003');
const A = 'Mlékárna Hlinsko prodejna Kopřivnice', B = 'Mlekarna Hlinsko Koprivnice';
const klA = n => ctx.eanAliasKlic(A, n), ZK = 'JOGURT BILY 150G';
const kod = (z, n) => z.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const S = { uiCfg: { eanDruhy: { [klA(ZK)]: { [JAH]: { n: 'Jogurt jahoda', kdy: 1 }, [MAN]: { n: 'Jogurt mango', kdy: 2 }, [SME]: { n: 'Jogurt smetanový', kdy: 3 } } } },
  transactions: [], receipts: [{ store: A, date: '2026-10-01', items: [{ name: ZK, ean: JAH }] }, { store: B, date: '2026-11-01', items: [{ name: ZK }] }] };
vm.runInContext('S = ' + JSON.stringify(S) + '; _eanHistIdx = null;', ctx);
const it = { name: ZK, price: 18, qty: 1 };
vm.runInContext('window._editReceipt = ' + JSON.stringify({ store: B, items: [it] }), ctx);

console.log('── stejný obchod (A): víc druhů ──');
vm.runInContext('window._editReceipt.store = ' + JSON.stringify(A), ctx);
t('zkratka se 3 druhy: kód se sám NEDOPLNÍ (appka nehádá) → 📷', (() => { const x = [{ name: ZK }]; ctx.eanDoplnSeznam(x, A, {}, {}, {}, null); return !x[0].ean; })());
t('pod položkou výběr „Který druh?“ se všemi 3 druhy', (h => /Který druh\?/.test(h) && /Jogurt jahoda/.test(h) && /Jogurt mango/.test(h) && /Jogurt smetanový/.test(h) && /Nevím/.test(h))(ctx.rpDruhyPodRadkem(vm.runInContext('window._editReceipt.items[0]', ctx), 0)));

console.log('── jiná varianta názvu obchodu (B) ──');
vm.runInContext('window._editReceipt.store = ' + JSON.stringify(B), ctx);
t('NEGATIVNÍ: bez sloučení se výběr druhu u varianty B neukáže (jiný obchod)', ctx.rpDruhyPodRadkem(vm.runInContext('window._editReceipt.items[0]', ctx), 0) === '');
vm.runInContext(`S.uiCfg.obchodAliasy = { ${JSON.stringify(kod(ctx.normalizeStoreName(A, true)))}: 'Mlékárna Hlinsko', ${JSON.stringify(kod(ctx.normalizeStoreName(B, true)))}: 'Mlékárna Hlinsko' }`, ctx);
const h = ctx.rpDruhyPodRadkem(vm.runInContext('window._editReceipt.items[0]', ctx), 0);
t('po sloučení: u varianty B se ukáže výběr ze 3 druhů', /Který druh\?/.test(h) && /zkratka vede k 3 výrobkům/.test(h) && /Jogurt mango/.test(h), h.slice(0, 200));
t('… a kód se sám nedoplní ani přes sloučený obchod (víc druhů)', (() => { const x = [{ name: ZK }]; ctx.eanDoplnSeznam(x, B, {}, {}, {}, null); return !x[0].ean; })());
ctx.rpDruhVyber(0, MAN);
const po = vm.runInContext('window._editReceipt.items[0]', ctx);
t('výběr „mango“: položka dostane kód a název druhu → ✅', po.ean === MAN && po.eanNazev === 'Jogurt mango', po);
t('po výběru zůstane výběr pod položkou (✓ u manga, jde změnit)', /✓ Jogurt mango/.test(ctx.rpDruhyPodRadkem(po, 0)));
console.log(`\n${ok} OK, ${bad} chyb`); if (bad) process.exitCode = 1;
