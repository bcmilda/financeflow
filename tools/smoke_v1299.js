// FinanceFlow · smoke test · S31 · v12.99 AI čítač (všechna volání, souběh, karta po měsících), AI zařazení výrobku
// nejvýš 1× za 30 dní, karta neznámá Open Food Facts dostane kv 3, kalendář – částka ve dni se zmenší, dokud se nevejde
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };

// ── worker ──
const wsrc = R('worker.js', '../cloudflare-worker/worker.js').replace('export default {', 'globalThis.__w = {');
const anth = []; let putN = 0, put412 = 0, ulozeno = null;
const w = { console, Date, Math, JSON, Promise, URL, setTimeout, TextEncoder, atob, btoa, crypto: globalThis.crypto,
  Request: class {}, Response: class {}, caches: { default: {} },
  fetch: async (u, o) => { u = String(u);
    if (u.includes('financeflow.cz/data/taxonomie.json')) return { ok: true, json: async () => ({ oblasti: [{ podkategorie: [{ nazev: 'Čokoláda', nazvy: ['mléčná čokoláda'] }] }] }) };
    if (u.includes('api.anthropic.com')) { anth.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ text: '{"nazev_cs":"Čokoláda","obecny":""}' }] }) }; }
    if (u.includes('/aiUsage/')) {
      if (o && o.method === 'PUT') { putN++; if (put412 > 0) { put412--; return { status: 412 }; } ulozeno = JSON.parse(o.body); return { status: 200 }; }
      return { ok: true, headers: { get: () => 'e1' }, json: async () => ulozeno };
    }
    throw new Error(u); } };
vm.createContext(w); vm.runInContext(wsrc, w);
const W = w.__w ? w : w;
(async () => {
  //  čistá funkce součtu
  const a = w.aiUsagePricti({ receipt: 2, costCzk: 1, tokens_ean_ai: 10 }, 'ean_ai', 1000, 100, 0.5);
  t('aiUsagePricti: volani_<typ> + tokeny + náklady', a.volani_ean_ai === 1 && a.tokens_ean_ai === 1110 && a.costCzk === 1.5 && a.receipt === 2 && a.cost_ean_ai === 0.5, a);
  //  souběh: 2× 412, pak zápis
  const env = { FIREBASE_SERVICE_ACCOUNT: '{}', FIREBASE_DB_URL: 'https://db' };
  w._adminTokenCache = 'x';
  vm.runInContext('_adminTokenCache = "x"; _adminTokenExpiry = Date.now() + 3600000;', w);
  put412 = 2; putN = 0; ulozeno = null;
  await w.recordTokens('U', 'ean_foto', { input_tokens: 2000, output_tokens: 200 }, env);
  t('recordTokens: při souběhu (412) zkusí znovu a zapíše', putN === 3 && ulozeno && ulozeno.volani_ean_foto === 1, { putN, ulozeno });

  //  eanAiZkusit – nejvýš 1× za 30 dní
  const D = 86400000, ted = 100 * D;
  t('AI: nová karta → ano', w.eanAiZkusit({ stav: 'nalezeno' }, ted) === true);
  t('AI: vše doplněno → ne', w.eanAiZkusit({ stav: 'nalezeno', aiKdy: 1, obecnyId: 'x', nazevCs: 'y' }, ted) === false);
  t('AI: chybí zařazení, AI před 5 dny → ne', w.eanAiZkusit({ stav: 'nalezeno', aiKdy: ted - 5 * D, nazevCs: 'y' }, ted) === false);
  t('AI: chybí zařazení, AI před 40 dny → ano', w.eanAiZkusit({ stav: 'nalezeno', aiKdy: ted - 40 * D, nazevCs: 'y' }, ted) === true);
  t('AI: neúspěšný pokus před 2 dny → ne', w.eanAiZkusit({ stav: 'nalezeno', aiPokus: ted - 2 * D }, ted) === false);
  t('AI: nenalezeno → ne', w.eanAiZkusit({ stav: 'nenalezeno' }, ted) === false);
  //  eanObohat: neúspěch → aiPokus; úspěch měří tokeny pod 'ean_ai'
  ulozeno = null; anth.length = 0;
  const o = await w.eanObohat(Object.assign({ ANTHROPIC_API_KEY: 'k' }, env), { stav: 'nalezeno', nazev: 'Schoko' }, 'U');
  t('eanObohat: úspěch = aiKdy, tokeny pod ean_ai', o.aiKdy > 0 && ulozeno && ulozeno.volani_ean_ai === 1, ulozeno);
  t('worker: handleEan volá AI jen přes eanAiZkusit (obě místa)', (wsrc.match(/eanAiZkusit\(produkt\)/g) || []).length === 2 && !wsrc.includes("!(produkt.aiKdy && produkt.obecnyId && (produkt.nazevCs || produkt.nazevCesky))"));
  //  kv 3 u karty, kterou OFF nezná
  vm.runInContext('globalThis.__s = eanSlouc', w);
  const s = w.__s({ stav: 'nalezeno', zdroj: 'zadáno ručně', kv: 2, nazev: 'Rohlík' }, { stav: 'nenalezeno' }, 9);
  t('eanSlouc: OFF kód nezná → karta zůstane a dostane kv 3', s.nazev === 'Rohlík' && s.kv === 3 && s.kdy === 9, s);
  //  měření u všech volání
  t('worker: tokeny se měří u fotky obalu, COICOP, AI komentáře reportu a cenového alertu',
    wsrc.includes("recordTokens(uid, 'ean_foto'") && wsrc.includes("recordTokens(uid, 'coicop'") && wsrc.includes("recordTokens(uid, 'report_ai'")
    && /d2 && d2\.usage\) \{ try \{ await recordTokens\(uid, type, d2\.usage/.test(wsrc) && wsrc.includes('coicopAiDotaz(env, chybi, uid)'));

  // ── admin karta ──
  const adm = R('admin.js', '../js/admin.js');
  const i = adm.indexOf('const AI_TYPY_POPIS'), j = adm.indexOf('function aiKartaPosun');
  const ctx = {}; vm.createContext(ctx); vm.runInContext(adm.slice(i, j) + ';globalThis.F={aiSpotrebaMesic,AI_TYPY_POPIS};', ctx);
  const users = [
    { uid: 'a1', displayName: 'A', aiUsage: { '2026-11': { receipt: 3, cost_receipt: 2, ean_foto: 4, volani_ean_foto: 4, cost_ean_foto: 1, volani_ean_ai: 7, cost_ean_ai: 0.7, costCzk: 3.7, tokensTotal: 9000 },
                                             '2026-12': { receipt: 1, costCzk: 0.2, tokensTotal: 100 } } },
    { uid: 'b2', displayName: 'B', aiUsage: { '2026-11': { coicop: 0, volani_coicop: 2, cost_coicop: 0.1, costCzk: 0.1 } } },
    { uid: 'c3', displayName: 'C' } ];
  const L = ctx.F.aiSpotrebaMesic(users, '2026-11');
  t('karta: měsíc 2026-11 – volání všech typů (i bez limitu)', L.volani === 16 && L.aktivni === 2 && L.typy.ean_ai.n === 7 && L.typy.coicop.n === 2 && L.typy.ean_foto.n === 4, L);
  t('karta: náklady za měsíc a po typech', Math.abs(L.kc - 3.8) < 1e-9 && L.typy.receipt.kc === 2 && L.uzivatele[0].name === 'A', L);
  const P = ctx.F.aiSpotrebaMesic(users, '2026-12');
  t('karta: jiný měsíc = jiná čísla', P.volani === 1 && P.aktivni === 1, P);
  t('karta: všechny typy mají popisek', ['receipt', 'ean_foto', 'ean_ai', 'bank_statement', 'bank_statement_text', 'chat', 'advisor_report', 'report_ai', 'wish_url', 'price_alert', 'coicop'].every(k => ctx.F.AI_TYPY_POPIS[k]));
  t('karta: měsíc z appky a šipky v kartě', /S\.curYear/.test(adm.slice(adm.indexOf('async function loadCommunityActivity'), adm.indexOf('async function loadCommunityActivity') + 1500)) && adm.includes('aiKartaPosun(-1)') && adm.includes('aiKartaPosun(1)'));
  const hp = R('helpers.js', '../js/helpers.js');
  t('změna měsíce překreslí admin kartu, když je vidět', /adminCommunityActivity[\s\S]{0,120}loadCommunityActivity\(\)/.test(hp.slice(hp.indexOf('function changeMonth'), hp.indexOf('function changeMonth') + 1600)));

  // ── kalendář ──
  const kal = R('kalendar.js', '../js/kalendar.js');
  const k = {}; vm.createContext(k);
  vm.runInContext('const fmt=n=>(n<0?"−":"")+Math.abs(Math.round(n)).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,"\\u00a0");'
    + kal.slice(kal.indexOf('function kalVelikost'), kal.indexOf('function kalPrizpusob'))
    + kal.slice(kal.indexOf('function kalKratce'), kal.indexOf('return t + z') + 14) + '}; globalThis.V=kalVelikost;', k);
  t('kalendář: písmo podle délky textu', k.V(850) === '.82rem' && k.V(-8300) === '.72rem' && k.V(12400) === '.68rem', [k.V(850), k.V(-8300), k.V(12400)]);
  t('kalendář: po vykreslení se částka zmenší, dokud se nevejde', kal.includes('kalPrizpusob(el);') && (kal.match(/data-kfit/g) || []).length >= 3 && kal.includes('createRange'));

  console.log(`smoke_v1299: ${ok} ok, ${bad} chyb`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('❌ výjimka', e); process.exit(1); });
