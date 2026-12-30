// FinanceFlow · v13.23 · smoke_soucty_pravidlo.js · 2026-12-23
//  Hlídač v kódu: kdo sčítá transakce podle t.type === 'expense' / 'income', musí vyřadit přesuny a rozdělené
//  platby (incSum / expSum / txDoSouctu / isTransferTx + splitParent). Nové místo bez toho = test spadne.
//  Celou appku v prohlížeči kontroluje tools/beh_soucty.py (spustit před každým vydáním).
const fs = require('fs'), path = require('path');
const dir = [path.join(__dirname, '../js'), __dirname].find(d => fs.existsSync(path.join(d, 'helpers.js')));
//  Prověřená místa, kde to nevadí: soubor + kus řádku + proč
const VYJIMKY = [
  ['import.js', 'realRows.filter', 'náhled řádků z výpisu, ještě to nejsou transakce'],
  ['assets.js', 'groups[key].invested', 'počítá vklady do investic = přesuny schválně'],
  ['helpers.js', "sign*amt", 'součet přesunů do investic a rezerv schválně'],
  ['projects.js', "sum: tx.filter", 'projekt: projPocita a getProjectTxs'],
  ['ai.js', 'const pspent', 'projekt: getProjectTxs vrací rozdělenou účtenku jednou'],
  ['kalendar.js', 'perDay[d].', 'pricti() se volá jen po txDoSouctu(t)'],
  ['projects.js', 'months[i].', 'osa života: _osaZivotaData vyřazuje hned nahoře'],
  ['report-mesicni.js', 'const avgPBezSab', 'isTransferTx je na dalším řádku'],
  ['projects.js', "ven+=a", 'pohyb přesunů schválně'],
];
//  Obsah slovníku `smi` = čím se přesun / rozdělená platba vyřadí (stačí v okolí 14 řádků nad součtem)
const presun = /isTransferTx|txDoSouctu|transferId|_statTx|projPocita|incSum|expSum|jeP\(|_bezPresunu/, rozdelena = /splitParent|txDoSouctu|_statTx|projPocita|incSum|expSum|kalRadek|rcptCast|splitId/;
const nalezy = [];
fs.readdirSync(dir).filter(f => f.endsWith('.js') && !/^(smoke|test_|check_|beh_|admin)/.test(f)).forEach(f => {
  const r = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  r.forEach((x, i) => {
    if (/^\s*(\/\/|\*)/.test(x) || !/\bt\.type\s*===?\s*['"](expense|income)['"]/.test(x)) return;
    if (!/(\+=|reduce\()/.test(x) || !/(txCZK|amount|amt|castka|\ba\b)/.test(x)) return;
    if (VYJIMKY.some(([s, k]) => s === f && x.includes(k))) return;
    const okoli = r.slice(Math.max(0, i - 14), i + 1).filter(y => !/^\s*\/\//.test(y)).join('\n');
    if (!presun.test(okoli) || !rozdelena.test(okoli)) nalezy.push(`${f}:${i + 1} ${!presun.test(okoli) ? '[přesuny]' : ''}${!rozdelena.test(okoli) ? '[rozdělené]' : ''} ${x.trim().slice(0, 130)}`);
  });
});
if (nalezy.length) { console.log('  ❌ součet bez vyřazení přesunů nebo rozdělených plateb:'); nalezy.forEach(n => console.log('     ' + n)); }
else console.log('  ✅ každý součet příjmů a výdajů vyřazuje přesuny a rozdělené platby');
process.exit(nalezy.length ? 1 : 0);
