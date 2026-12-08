// FinanceFlow · smoke test · v12.97 · Detektor úspor: předplatné bez vymyšlené úspory, roční platby, benzín
//  Milan: „u předplatného členství nejde ušetřit částečně, zvlášť Patreon… členství Alzy je na celý rok
//  a ne měsíc… U benzínu bych spíš ukázal zdražení u stojanu a kolik to stálo moji peněženku.“
//  cesta: Analýzy → 💡 Detektor úspor
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
const src = R('projects.js', '../js/projects.js');
const pick = n => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('chybí ' + n); let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1) } } };
let ok = 0, bad = 0;
const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n) } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)) } };
const c = { console, Math, JSON, String, Object, Date, isNaN, Number, parseFloat };
c.window = c; vm.createContext(c);
vm.runInContext(R('helpers.js', '../js/helpers.js'), c);
vm.runInContext(['detObdobiPlatby', 'detPalivoNakupy', 'detPalivoZdrazeni'].map(pick).join('\n'), c);
//  palivo z účtenky: zjednodušený tankZUctenky (stejný tvar výstupu jako vozidla.js)
c.tankZUctenky = r => { const it = (r.items || []).find(x => /natural|diesel/i.test(x.name)); if (!it) return null;
  return { nazev: it.name, litry: it.qty, kc: it.price * it.qty, sleva: 0, cenaStojan: it.price, palivo: /diesel/i.test(it.name) ? 'nafta' : 'benzin' }; };

console.log('── 📺 období předplatného ──');
const D = { sablony: [{ id: 's1', name: 'Spotify', type: 'expense', freq: 'monthly' }, { id: 's2', name: 'Pojištění auta', type: 'expense', freq: 'yearly' }],
  transactions: [
    { id: 'a0', type: 'expense', name: 'Google One', date: '2025-11-20', amount: 390 },
    { id: 'a1', type: 'expense', name: 'Google One', date: '2026-11-21', amount: 390 },
    { id: 'p0', type: 'expense', name: 'Patreon*Plechac', date: '2026-10-30', amount: 333 },
    { id: 'p1', type: 'expense', name: 'Patreon*Plechac', date: '2026-11-30', amount: 333 },
  ] };
t('šablona Ročně → /rok', c.detObdobiPlatby({ id: 'x', name: 'Pojištění auta', date: '2026-11-03' }, D, null) === 'rok');
t('šablona Měsíčně → /měs', c.detObdobiPlatby({ id: 'x', name: 'Spotify', date: '2026-11-03' }, D, null) === 'měs');
t('Alza: roční ze slova v tabulce', c.detObdobiPlatby({ id: 'z', name: 'Alza.cz', date: '2026-11-24' }, D, { kw: 'alza', obdobi: 'rok' }) === 'rok');
t('Google One: minulá platba před rokem → /rok', c.detObdobiPlatby(D.transactions[1], D, { kw: 'google one' }) === 'rok');
t('Patreon: minulá platba před měsícem → /měs', c.detObdobiPlatby(D.transactions[3], D, { kw: 'patreon' }) === 'měs');
t('neznámé období → /měs (jako dřív)', c.detObdobiPlatby({ id: 'n', name: 'Netflix', date: '2026-11-05' }, D, { kw: 'netflix' }) === 'měs');

console.log('\n── ⛽ benzín: zdražení a dopad na peněženku ──');
const P = { receipts: [
  { date: '2026-08-12', items: [{ name: 'Natural 95', qty: 40, price: 36.5 }] },
  { date: '2026-09-15', items: [{ name: 'Natural 95', qty: 40, price: 36.9 }] },
  { date: '2026-10-10', items: [{ name: 'Natural 95', qty: 40, price: 37.3 }] },
  { date: '2026-11-08', items: [{ name: 'Natural 95', qty: 30, price: 38.9 }, { name: 'Káva', qty: 1, price: 49 }] },
  { date: '2026-11-22', items: [{ name: 'Natural 95', qty: 20, price: 39.4 }] },
  { date: '2026-11-25', items: [{ name: 'Diesel', qty: 5, price: 36 }] },
] };
const z = c.detPalivoZdrazeni(P, 2026, 10);   // listopad (měsíce od 0)
t('listopad 50 l benzínu (nafta zvlášť)', z && z.litry === 50 && z.druh === 'benzin', z);
t('cena v listopadu 39,10 Kč/l (vážený průměr 30 l × 38,90 + 20 l × 39,40)', z && z.cena === 39.1, z && z.cena);
t('průměr 3 předchozích měsíců 36,90 Kč/l', z && z.cenaRef === 36.9, z && z.cenaRef);
t('dopad: (39,10 − 36,90) × 50 l = +110 Kč', z && z.dopad === 110, z && z.dopad);
t('bez tankování v měsíci → nic', c.detPalivoZdrazeni(P, 2026, 6) === null);
t('bez historie k porovnání → nic', c.detPalivoZdrazeni({ receipts: [P.receipts[3]] }, 2026, 10) === null);
//  tankování zapsané u transakce (Vozidla) se s účtenkou téhož dne nezapočítá dvakrát
c.tankZaznamy = () => [{ datum: '2026-11-08', litry: 30, zaplaceno: 1167, cenaStojan: 38.9, palivo: 'benzin', nazev: 'Natural 95' }];
const n = c.detPalivoNakupy(P).filter(x => x.datum === '2026-11-08');
t('tankování + účtenka téhož dne = 1 nákup', n.length === 1, n);
delete c.tankZaznamy;

console.log('\n── Detektor: předplatné bez úspory, benzín jen jako dopad ──');
t('předplatné nemá saving (žádných 25 %)', /saving: 0,\s*\n\s*prehled: true/.test(src) && !/Math\.round\(amt \* 0\.25\)/.test(src));
t('předplatné se nesčítá do úspor', !/category: '📺 Předplatné'[\s\S]{0,600}totalSavable \+=/.test(src));
t('benzín má dopad, ne úsporu', /category: '⛽ Benzín u stojanu'[\s\S]{0,400}saving: 0,\s*\n\s*dopad: pal\.dopad/.test(src));
t('benzín vyřazen z Častého nákupu i ze Zdražení položek', (src.match(/tankJePalivo==='function' && tankJePalivo\(it\)\) return;/g) || []).length === 2);
t('velký nákup na Alze není členství (maxKc)', /kw:'alza'[^\n]*maxKc:600/.test(src) && /matched\.maxKc && amt > matched\.maxKc/.test(src));

console.log(`\n${ok} ✓  ${bad} ✗`);
process.exit(bad ? 1 : 0);
