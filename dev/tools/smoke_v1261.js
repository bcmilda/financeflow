// FinanceFlow · smoke test · v12.61 (S29) · bezpečnost 2: body za doporučení počítá a Premium zapisuje server (B10),
// trial jen s ověřeným e-mailem (B6), kód domácnosti (B8), omezené zápisy (B9). Pravidla testuje test_pravidla_firebase.js.
// Negativní kontrola: na v12.60 padá (funkce neexistují).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } throw new Error('konec ' + n); };
const wk = R('worker.js', '../cloudflare-worker/worker.js'), sh = R('share.js', '../js/share.js'), fb = R('firebase.js', '../js/firebase.js'), nk = R('nakup.js', '../js/nakup.js');
const RU = JSON.parse(R('database.rules.json', '../database.rules.json').replace(/^\s*\/\/.*$/gm, '')).rules;
const C = { console, Object, Math, Number, Date }; vm.createContext(C);
vm.runInContext('var REF_BODY_ZA_MESIC = 500, REF_MESIC_MS = 30 * 86400000;\n' + ['refZustatek', 'refPremiumPo'].map(n => grab(wk, n)).join('\n') + '\n' + grab(sh, 'refBody'), C);

console.log('── body za doporučení ──');
const conv = { a: { points: 50, confirmed: true }, b: { points: 50, confirmed: false }, c: { points: 50 }, d: { points: 400, type: 'manual', confirmed: true }, e: { points: 50, confirmed: true } };
const Z = C.refZustatek(conv, { r1: { points: 0 } });
t('počítají se jen potvrzené konverze (dřív i ty bez příznaku)', Z.ziskano === 500 && Z.mesicu === 1 && Z.zbyva === 500, Z);
t('uplatněné body se odečtou, nejde do minusu', C.refZustatek(conv, { r1: { points: 500 } }).zbyva === 0 && C.refZustatek(conv, { r1: { points: 9999 } }).zbyva === 0 && C.refZustatek(conv, { r1: { points: 300 } }).mesicu === 0);
t('prohlížeč počítá body stejně jako server', (b => b.earned === 500 && b.conversions === 3)(C.refBody(conv, null)) && C.refBody(conv, { x: { points: 500 } }).earned === C.refZustatek(conv, { x: { points: 500 } }).zbyva && C.refBody(null, null).earned === 0);
t('stejná cena: 500 bodů = 1 měsíc v appce i ve workeru', /const POINTS_PER_PREMIUM_MONTH = 500;/.test(sh) && /const REF_BODY_ZA_MESIC = 500;/.test(wk));
const N = Date.UTC(2026, 10, 17);
t('Premium se prodlouží od konce stávajícího', C.refPremiumPo({ type: 'premium', premiumUntil: N + 10 * 864e5 }, 2, N).premiumUntil === N + 70 * 864e5);
t('z trialu nebo free se Premium počítá od dneška; trialUsed zůstane', (p => p.type === 'premium' && p.premiumUntil === N + 30 * 864e5 && p.trialUsed === true)(C.refPremiumPo({ type: 'trial', trialUntil: N + 5 * 864e5, trialUsed: true }, 1, N)) && C.refPremiumPo(null, 1, N).premiumUntil === N + 30 * 864e5);
t('vypršelé Premium se prodlužuje od dneška, typ pro zůstane pro', C.refPremiumPo({ type: 'premium', premiumUntil: N - 864e5 }, 1, N).premiumUntil === N + 30 * 864e5 && C.refPremiumPo({ type: 'pro', premiumUntil: N }, 1, N).type === 'pro');

console.log('── worker /redeem-points ──');
const h = grab(wk, 'handleRedeemPoints');
t('trasa /redeem-points je zapojená', /pathname === '\/redeem-points'\) \{\s*return handleRedeemPoints\(request, env, corsHeaders\);/.test(wk));
t('uid z ověřeného tokenu, kód musí patřit volajícímu', /const a = await archivAuth\(request\);/.test(h) && /const uid = a\.uid;/.test(h) && /const vlastnik = await get\(`referrals\/\$\{kod\}\/uid`\);\s*if \(vlastnik !== uid\) return json/.test(h));
t('body bere z potvrzených konverzí a vlastní evidence uplatnění, ne z čísla od uživatele', /refZustatek\(await get\(`referrals\/\$\{kod\}\/conversions`\), ledger, await get\(`referralBonus\/\$\{uid\}`\)\)/.test(h) && !/referral\/earned/.test(h) && !/request\.json\(\)/.test(h));
t('nejdřív zápis o uplatnění, pak Premium', h.indexOf('referralRedeemed/${uid}/${nyni}') > 0 && h.indexOf('referralRedeemed/${uid}/${nyni}') < h.indexOf('put(`users/${uid}/premium`'));
t('zámek proti dvojímu klepnutí', /ff-ratelimit-redeem\/\$\{uid\}/.test(h) && /Žádost se už zpracovává/.test(h));
t('dřívější ruční uplatnění (žádosti v podpoře) se započtou jednou', /v\.type !== 'points_redeem' \|\| v\.uid !== uid \|\| v\.auto === true/.test(h) && /if \(ledger\[lk\]\) continue;/.test(h) && /auto: true, uid/.test(h));

console.log('── appka ──');
const rd = grab(sh, 'redeemPointsForPremium');
t('tlačítko Aktivovat Premium volá worker a už neodečítá body samo', /\/redeem-points'/.test(rd) && /Authorization: 'Bearer ' \+ token/.test(rd) && !/support\/redeem_/.test(rd) && !/earned: remaining/.test(rd));
t('nové konverze nesou čas ze serveru', (sh.match(/addedTs: \(window\._serverTime \? window\._serverTime\(\) : Date\.now\(\)\)/g) || []).length === 2 && /window\._serverTime = \(\) => serverTimestamp\(\);/.test(fb) && /increment, serverTimestamp,/.test(fb));
t('potvrzení konverze až 14 dní po vzniku (stejně jako pravidla)', /typeof conv\.addedTs === 'number'\) \? \(Date\.now\(\) >= conv\.addedTs \+ REFERRAL_MIN_DAYS \* 86400000\)/.test(sh) && /now >= data\.child\('addedTs'\)\.val\(\) \+ 1209600000/.test(RU.referrals.$refCode.conversions.$cuid['.write']));
t('obchod u „naposledy viděno“ se vypisuje ošetřeně', /' v '\+escHtml\(String\(catItem\.latestStore\)\.slice\(0,60\)\)/.test(nk));

console.log('── pravidla (tvar) ──');
t('trial s e-mailem jen po ověření; účet bez e-mailu jako dosud', /auth\.token\.email == null \|\| auth\.token\.email_verified === true && newData/.test(RU.users.$uid.premium['.write']));
t('uplatněné body zapisuje jen worker', RU.referralRedeemed.$uid['.write'] === false);
t('kód domácnosti čte jen majitel a admin', /^auth\.uid === \$uid \|\| auth\.uid === '[A-Za-z0-9]+'$/.test(RU.users.$uid.householdId['.read']));

console.log(`\n${bad ? '❌' : '✅'} v12.61: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
