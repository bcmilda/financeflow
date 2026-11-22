// FinanceFlow · smoke test · v12.60 (S29) · bezpečnostní opravy B1–B7: XSS v Nákupním seznamu, limity AI, kontaktní formulář, profil
// Negativní kontrola: na v12.59 padá (funkce neexistují, pravidla jsou volnější).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } throw new Error('konec ' + n); };
const wk = R('worker.js', '../cloudflare-worker/worker.js'), nk = R('nakup.js', '../js/nakup.js'), ap = R('app.js', '../js/app.js');
const rulesTxt = R('database.rules.json', '../database.rules.json');
const RU = JSON.parse(rulesTxt.replace(/^\s*\/\/.*$/gm, '')).rules;

console.log('── worker: limity AI ──');
const lim = wk.slice(wk.indexOf('const AI_LIMITS = {'), wk.indexOf('};', wk.indexOf('const AI_LIMITS = {')) + 2);
const C = { console }; vm.createContext(C);
vm.runInContext(lim.replace('const AI_LIMITS', 'var AI_LIMITS') + '\n' + ['aiLimitPro', 'htmlOsetri', 'kontaktOsetri', 'chatVstupChyba'].map(n => grab(wk, n)).join('\n') + '\nvar CHAT_MAX_ZPRAV = 40, CHAT_MAX_ZNAKU = 120000;', C);
t('worker jde načíst (syntaxe)', (() => { try { new Function(wk.replace(/^export default/m, 'const __w =').replace(/^import .*$/mg, '')); return true; } catch (e) { return e.message; } })() === true);
t('PDF výpis (bank_statement) má limit: Free 2, trial 5, Premium 5', C.aiLimitPro('free', 'bank_statement') === 2 && C.aiLimitPro('trial', 'bank_statement') === 5 && C.aiLimitPro('premium', 'bank_statement') === 5);
t('typ, který v tabulce není, má limit 0 (dřív 999)', C.aiLimitPro('free', 'neco_noveho') === 0 && C.aiLimitPro('premium', 'neco_noveho') === 0 && C.aiLimitPro('nesmysl', 'chat') === 20 && !/\?\? 999/.test(wk));
t('každý typ, který worker zpracovává, je v tabulce limitů', ['chat', 'receipt', 'bank_statement', 'bank_statement_text', 'wish_url', 'advisor_report', 'price_alert', 'ean_foto', 'report_ai'].every(x => typeof C.AI_LIMITS.free[x] === 'number') && [...wk.matchAll(/else if \(type === '([a-z_]+)'\)/g)].map(m => m[1]).filter(x => x !== 'contact_form').every(x => typeof C.AI_LIMITS.free[x] === 'number'));
t('účet bez e-mailu má limity Free i s trialem; admin ne', C.aiLimitPro('trial', 'receipt', true) === 3 && C.aiLimitPro('trial', 'receipt', false) === 50 && C.aiLimitPro('admin', 'receipt', true) === 9999);
t('worker to u AI volání používá', /checkAndIncrementQuota\(uid, type, env, \{ bezEmailu: !verifyData\.users\[0\]\.email \}\)/.test(wk));
const q = grab(wk, 'checkAndIncrementQuota');
t('souběžná volání: při kolizi se zkusí znovu (4×) a pak odmítne – nikdy „povoleno, nezapočteno“', /for \(let pokus = 0; pokus < 4; pokus\+\+\)/.test(q) && /if \(putRes\.status !== 412\) return \{ ok: true, used: used \+ 1/.test(q) && /return \{ ok: false, used: limit, limit, tier, type, soubeh: true \};/.test(q) && !/status === 412\) return \{ ok: true/.test(q));

console.log('── worker: chat a kontaktní formulář ──');
const dl = n => 'x'.repeat(n);
t('chat: běžná konverzace projde', C.chatVstupChyba([{ role: 'user', content: 'Ahoj' }, { role: 'assistant', content: 'Dobrý den' }, { role: 'user', content: dl(50000) }]) === '');
t('chat: příliš dlouhý vstup, příliš mnoho zpráv, cizí role a ne-text se odmítnou', C.chatVstupChyba([{ role: 'user', content: dl(120001) }]) !== '' && C.chatVstupChyba(Array.from({ length: 41 }, () => ({ role: 'user', content: 'a' }))) !== '' && C.chatVstupChyba([{ role: 'system', content: 'x' }]) !== '' && C.chatVstupChyba([{ role: 'user', content: [{ type: 'image' }] }]) !== '' && C.chatVstupChyba([]) !== '' && C.chatVstupChyba(null) !== '');
t('chat se kontroluje před započtením limitu a před voláním AI', wk.indexOf('const chyba = chatVstupChyba(payload.messages);') > 0 && wk.indexOf('const chyba = chatVstupChyba(payload.messages);') < wk.indexOf('const quota = await checkAndIncrementQuota(uid, type, env,'));
const K = C.kontaktOsetri({ from_name: '<b>Petr</b>', from_email: 'petr@example.com', msg_type: 'bug', message: 'Řádek 1\n<img src=x onerror=alert(1)> & "uvozovky"' });
t('formulář: značky HTML se zneškodní', K.jmeno === '&lt;b&gt;Petr&lt;/b&gt;' && !/[<>]/.test(K.zprava) && /&lt;img/.test(K.zprava) && /&amp;/.test(K.zprava) && /&quot;/.test(K.zprava), K);
t('formulář: délky jsou omezené a typ je jen ze seznamu', C.kontaktOsetri({ message: dl(9000), from_name: dl(500), msg_type: '<script>' }).zprava.length === 5000 && C.kontaktOsetri({ from_name: dl(500) }).jmeno.length === 120 && C.kontaktOsetri({ msg_type: '<script>' }).typ === 'other');
t('formulář: odpověď jde jen na adresu, která vypadá jako e-mail', K.emailPlatny === true && C.kontaktOsetri({ from_email: 'a@b.cz>\r\nBcc: x@y.cz' }).emailPlatny === false && C.kontaktOsetri({ from_email: 'neni-email' }).emailPlatny === false && /reply_to: K\.emailPlatny \? K\.emailSurovy : 'info@financeflow\.cz'/.test(wk));
t('formulář: nejvýš 5 zpráv za hodinu na účet (Milan)', /const KONTAKT_ZA_HODINU = 5;/.test(wk) && /if \(n >= KONTAKT_ZA_HODINU\) return json\(\{ error: 'rate_limit'/.test(wk) && /ff-ratelimit-kontakt\/\$\{uid\}/.test(wk));
t('e-mail se skládá z ošetřených polí', /const K = kontaktOsetri\(payload\);\s*\n\s*const from_name = K\.jmeno, from_email = K\.email, msg_type = K\.typ, message = K\.zprava;/.test(wk));

console.log('── pravidla Firebase ──');
const rec = RU.catalog.prices.$product.$record, v = rec['.validate'];
t('sdílená cena: obchod je text do 60 znaků bez < a >, datum RRRR-MM-DD, cena do 100 000', /newData\.child\('store'\)\.isString\(\)/.test(v) && /child\('store'\)\.val\(\)\.length <= 60/.test(v) && /!newData\.child\('store'\)\.val\(\)\.contains\('<'\)/.test(v) && /!newData\.child\('store'\)\.val\(\)\.contains\('>'\)/.test(v) && /child\('date'\)\.val\(\)\.matches\(\/\^20\[0-9\]\[0-9\]-\[01\]\[0-9\]-\[0-3\]\[0-9\]\$\/\)/.test(v) && /child\('price'\)\.val\(\) < 100000/.test(v));
t('sdílená cena: žádná další pole; zapsat jde jen pod svým uid', rec.$jine['.validate'] === false && /newData\.child\('uid'\)\.val\(\) === auth\.uid/.test(v) && ['price', 'date', 'store', 'uid'].every(k => rec[k]));
const pr = RU.users.$uid.profile;
t('profil už nečte každý přihlášený – jen majitel, admin, partner a člen domácnosti (stejně jako výřez shared)', pr['.read'] !== 'auth != null' && pr['.read'] === RU.users.$uid.shared['.read'] && /auth\.uid === \$uid/.test(pr['.read']) && /child\('partners'\)\.child\(auth\.uid\)\.exists\(\)/.test(pr['.read']) && pr['.write'] === 'auth.uid === $uid');
t('finanční data dál čte jen majitel a admin', /^auth\.uid === \$uid \|\| auth\.uid === '[A-Za-z0-9]+'$/.test(RU.users.$uid.data['.read']) && RU.users.$uid.data['.write'] === 'auth.uid === $uid');

console.log('── appka ──');
t('Nákupní seznam: obchod u sdílené ceny se vypisuje ošetřeně', /\$\{escHtml\(String\(p\.store\)\.slice\(0, 60\)\)\}/.test(nk) && !/\$\{p\.store\}</.test(nk));
t('do profilu se jako jméno neukládá celý e-mail', /displayName: user\.displayName \|\| String\(user\.email \|\| ''\)\.split\('@'\)\[0\] \|\| 'Uživatel'/.test(ap));

console.log(`\n${bad ? '❌' : '✅'} v12.60: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
