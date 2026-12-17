// FinanceFlow · smoke test · S31 · v13.02 limity: chat Free 5 / trial a Premium 40, AI komentář reportu Premium 5
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const wk = R('worker.js', '../cloudflare-worker/worker.js');
const lim = wk.slice(wk.indexOf('const AI_LIMITS = {'), wk.indexOf('};', wk.indexOf('const AI_LIMITS = {')) + 2);
const grab = n => { const i = wk.indexOf('function ' + n + '('); return wk.slice(i, wk.indexOf('\n}\n', i) + 2); };
const C = {}; vm.createContext(C); vm.runInContext(lim.replace('const AI_LIMITS', 'var AI_LIMITS') + '\n' + grab('aiLimitPro'), C);
t('chat: Free 5, trial 40, Premium 40', C.aiLimitPro('free', 'chat') === 5 && C.aiLimitPro('trial', 'chat') === 40 && C.aiLimitPro('premium', 'chat') === 40);
t('AI komentář reportu: Free 0, trial 5, Premium 5', C.aiLimitPro('free', 'report_ai') === 0 && C.aiLimitPro('trial', 'report_ai') === 5 && C.aiLimitPro('premium', 'report_ai') === 5);
t('AI rádce: text s limity', R('app.html', '../app.html').includes('Free 5 zpráv měsíčně, 💎 Premium 40'));
console.log(`smoke_v1302: ${ok} ok, ${bad} chyb`);
process.exit(bad ? 1 : 0);
