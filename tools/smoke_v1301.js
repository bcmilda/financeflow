// FinanceFlow · smoke test · S31 · v13.01 čtení fotky obalu / tabulky živin jen Premium (Free zadává ručně)
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const wk = R('worker.js', '../cloudflare-worker/worker.js');
const lim = wk.slice(wk.indexOf('const AI_LIMITS = {'), wk.indexOf('};', wk.indexOf('const AI_LIMITS = {')) + 2);
const grab = n => { const i = wk.indexOf('function ' + n + '('); return wk.slice(i, wk.indexOf('\n}\n', i) + 2); };
const C = {}; vm.createContext(C); vm.runInContext(lim.replace('const AI_LIMITS', 'var AI_LIMITS') + '\n' + grab('aiLimitPro'), C);
t('worker: fotka obalu Free 0, trial 30, Premium 100', C.aiLimitPro('free', 'ean_foto') === 0 && C.aiLimitPro('trial', 'ean_foto') === 30 && C.aiLimitPro('premium', 'ean_foto') === 100);
t('worker: při limitu 0 hláška o Premium v error (appka ukazuje d.error)', wk.includes("error: q.limit === 0 ? '💎 Čtení fotky přes AI je součástí Premium"));
const es = R('ean-sken.js', '../js/ean-sken.js');
const ctx = { document: { getElementById: () => null }, showToast: m => { ctx._t = m; }, showPaywall: () => { ctx._p = 1; }, setTimeout: f => f(), escHtml: x => x,
  eanMaZiviny: () => true, eanBezZivin: () => false };
vm.createContext(ctx);
const kus = es.slice(es.indexOf('function eanFotoPovolena'), es.indexOf('//  Tlačítka pro kartu výrobku.'))
  + es.slice(es.indexOf('function eanFotoTlacitkaHTML'), es.indexOf('Object.assign(window, { eanNactiMojeNazvy'));
ctx.eanFotoKartaZap = () => true; ctx.eanFotoZivinyZap = () => true;   // v13.17: focení je skryté – testuje se zapnutá cesta
vm.runInContext(kus + ';globalThis.F={eanFoto,eanFotoTlacitkaHTML,eanFotoPovolena};', ctx);
ctx.hasPremiumAccess = () => false;
ctx.F.eanFoto('123', 'ziviny');
t('Free: fotka se neodešle, ukáže se Premium a nabídka', /Premium/.test(ctx._t || '') && ctx._p === 1);
t('Free: tlačítka fotky mají 💎, ruční zadání zůstává', /Vyfotit tabulku živin 💎/.test(ctx.F.eanFotoTlacitkaHTML('123', { stav: 'nalezeno', nazevCs: 'x', obecnyId: 'y' }, 'null', true)) && /Zadat živiny ručně/.test(ctx.F.eanFotoTlacitkaHTML('123', null, 'null', true)));
ctx.hasPremiumAccess = () => true;
t('Premium: tlačítka bez 💎', !/💎/.test(ctx.F.eanFotoTlacitkaHTML('123', null, 'null', true).split('Fotka se neukládá')[0]));
console.log(`smoke_v1301: ${ok} ok, ${bad} chyb`);
process.exit(bad ? 1 : 0);
