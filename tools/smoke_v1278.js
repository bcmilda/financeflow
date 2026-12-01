// FinanceFlow · smoke test · v12.78 · Čárové kódy u sloučených obchodů + rychlý našeptávač
//  Milan: „sloučíš názvy obchodů, ale paměť EAN bude dál patřit špatně zapsanému názvu? Potřebuji, aby se i název
//          obchodu spároval s čárovým kódem, i když se název špatně přenese (Kaufland vs Kaufland Česká republika v.o.s.)“
//         „našeptávač je strašně pomalý a dlouho naskakuje, první písmeno ok, po přidání dalšího zamrzává“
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
vm.runInContext(['normalizeStoreName', '_ffNasNorm', 'ffNasZdroj', 'ffNasFiltr'].map(vyrez).join('\n') + '\nconst _ffNasData = {};\nfunction _mapaSpojeni(){ return (S.uiCfg && S.uiCfg.spojeni) || {}; }\n' + vyrez('mapaSpojeniKam'), ctx);
vm.runInContext(R('ean-sken.js'), ctx);
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const set = S => vm.runInContext('S = ' + JSON.stringify(S) + '; _eanHistIdx = null;', ctx);
const KYTA = '8590000000008';
const dopln = (store, nazev, moje) => { const it = [{ name: nazev, price: 100, qty: 1 }]; ctx.eanDoplnSeznam(it, store, moje || {}, {}, ctx._eanOdmitnute(), null); return it[0].ean || ''; };

console.log('── řetězce: pevná pravidla ──');
t('Kaufland × „Kaufland Česká republika v.o.s.“ mají stejný klíč kódu (bez jakéhokoli slučování)', ctx.eanAliasKlic('Kaufland', 'MLEKO 1L') === ctx.eanAliasKlic('Kaufland Česká republika v.o.s.', 'MLEKO 1L'));

console.log('── sloučený malý obchod ──');
const A = { uiCfg: {}, transactions: [], receipts: [
  { store: 'Nakupní Centrum Řeznictví Groh Lubomír', date: '2026-09-29', items: [{ name: 'VEPR KYTA', ean: KYTA }] },
  { store: 'Řeznictví Groh Lubomír', date: '2026-10-20', items: [{ name: 'ROHLIK' }] }] };
set(A);
const kStary = ctx.eanAliasKlic('Nakupní Centrum Řeznictví Groh Lubomír', 'VEPR KYTA');
const moje = { [kStary]: { ean: KYTA } };
t('NEGATIVNÍ: bez sloučení se kód z jiné varianty názvu nedoplní (jiný obchod)', dopln('Řeznictví Groh Lubomír', 'VEPR KYTA', moje) === '');
A.uiCfg.obchodAliasy = { [ctx.normalizeStoreName('Nakupní Centrum Řeznictví Groh Lubomír', true).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()]: 'Řeznictví Groh',
  'reznictvi groh lubomir': 'Řeznictví Groh' };
set(A);
t('sesterské názvy: k „Řeznictví Groh Lubomír“ patří „Nakupní Centrum…“', ctx.eanObchodySestry('Řeznictví Groh Lubomír').includes('Nakupní Centrum Řeznictví Groh Lubomír'), ctx.eanObchodySestry('Řeznictví Groh Lubomír'));
t('po sloučení: kód z tvého spojení u jiné varianty názvu se doplní ✅', dopln('Řeznictví Groh Lubomír', 'VEPR KYTA', moje) === KYTA);
t('… i z dřívější účtenky (paměť historie) bez spojení', dopln('Řeznictví Groh Lubomír', 'VEPR KYTA', {}) === KYTA);
t('… eanAliasPro taky', (vm.runInContext('_eanAliasy = ' + JSON.stringify(moje), ctx), ctx.eanAliasPro('Řeznictví Groh Lubomír', 'VEPR KYTA')) === KYTA);
t('nový, ještě neviděný zápis názvu sloučeného obchodu nic nerozbije', dopln('Neznámý obchod', 'VEPR KYTA', moje) === '');
t('klíč spojení se nemění (komunita)', ctx.eanAliasKlic('Řeznictví Groh Lubomír', 'VEPR KYTA') !== kStary);
t('komunita se načítá i pro klíče sloučených variant', (() => { const k = ctx._eanKliceBezKodu({ receipts: [{ store: 'Řeznictví Groh Lubomír', items: [{ name: 'VEPR KYTA' }] }], transactions: [] }); return k.has(kStary); })());

console.log('── našeptávač ──');
ctx.ffNasZdroj('x', ['Řeznictví Groh', 'Kaufland', 'Kafe zrnkové', 'Mléko', 'Groh pekárna', 'Kaufland']);
t('bez diakritiky: „rez“ najde Řeznictví', ctx.ffNasFiltr('x', 'rez').join() === 'Řeznictví Groh');
t('nejdřív to, co tak začíná, pak co to obsahuje', ctx.ffNasFiltr('x', 'groh').join('|') === 'Groh pekárna|Řeznictví Groh', ctx.ffNasFiltr('x', 'groh'));
t('duplicitní položka jen jednou, přesná shoda se nenabízí', ctx.ffNasFiltr('x', 'ka').join('|') === 'Kaufland|Kafe zrnkové|Groh pekárna' && ctx.ffNasFiltr('x', 'kaufland').length === 0, ctx.ffNasFiltr('x', 'ka'));
const velky = Array.from({ length: 20000 }, (_, i) => 'Položka ' + i + ' čokoláda');
ctx.ffNasZdroj('v', velky);
const t0 = Date.now(); for (let i = 0; i < 200; i++) ctx.ffNasFiltr('v', 'pol' + (i % 10)); const ms = (Date.now() - t0) / 200;
t('20 000 návrhů: filtr pod 5 ms na písmeno', ms < 5, ms);
t('editor účtenky už nepoužívá <datalist> (obchod, názvy, druh)', !/<datalist id="rp_(store_list|nazvy_list|tag_suggestions)"/.test(rc) && /ffNasInput\(this,'obchody'\)/.test(rc) && /ffNasInput\(this,'nazvy'\)/.test(rc) && /ffNasInput\(this,'druhy'\)/.test(rc));
const ui = R('ui.js');
t('našeptávač názvu / poznámky transakce: seznam se nepočítá z celé historie při každém písmenu', /_txFreqCache/.test(ui) && /c\.n===txs\.length/.test(ui));
console.log(`\n${ok} OK, ${bad} chyb`); if (bad) process.exitCode = 1;
