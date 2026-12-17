// FinanceFlow · smoke test · S31 · v13.00 měsíční limity automatických AI volání (ean_ai, coicop), seznam názvů v prompt cache,
// náklady počítají i čtení a zápis cache
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => fs.readFileSync(najdi(...c), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const wsrc = R('worker.js', '../cloudflare-worker/worker.js').replace('export default {', 'globalThis.__w = {');
const anth = []; let ulozeno = null, tier = null;
const w = { console, Date, Math, JSON, Promise, URL, setTimeout, TextEncoder, atob, btoa, crypto: globalThis.crypto,
  Request: class {}, Response: class {}, caches: { default: {} },
  fetch: async (u, o) => { u = String(u);
    if (u.includes('financeflow.cz/data/taxonomie.json')) return { ok: true, json: async () => ({ oblasti: [{ podkategorie: [{ nazev: 'Čokoláda', nazvy: ['mléčná čokoláda'] }] }] }) };
    if (u.includes('api.anthropic.com')) { anth.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ usage: { input_tokens: 100, cache_read_input_tokens: 6000, output_tokens: 50 }, content: [{ text: '{"nazev_cs":"Čokoláda","obecny":"mléčná čokoláda"}' }] }) }; }
    if (u.includes('/premium.json')) return { ok: true, json: async () => tier };
    if (u.includes('/aiUsage/')) {
      if (o && o.method === 'PUT') { ulozeno = JSON.parse(o.body); return { status: 200 }; }
      return { ok: true, headers: { get: () => 'e1' }, json: async () => ulozeno };
    }
    throw new Error(u); } };
vm.createContext(w); vm.runInContext(wsrc, w);
vm.runInContext('_adminTokenCache = "x"; _adminTokenExpiry = Date.now() + 3600000;', w);
const env = { ANTHROPIC_API_KEY: 'k', FIREBASE_SERVICE_ACCOUNT: '{}', FIREBASE_DB_URL: 'https://db' };
(async () => {
  t('limity: zařazení výrobku Free 20 / Premium 100 / admin 300', w.aiLimitPro('free', 'ean_ai') === 20 && w.aiLimitPro('premium', 'ean_ai') === 100 && w.aiLimitPro('admin', 'ean_ai') === 300);
  t('limity: COICOP Free 10 / Premium 30 / admin 60', w.aiLimitPro('free', 'coicop') === 10 && w.aiLimitPro('trial', 'coicop') === 30 && w.aiLimitPro('admin', 'coicop') === 60);
  //  vyčerpaný limit → žádné volání AI, výrobek beze změny (bez aiPokus – zkusí se příští měsíc)
  ulozeno = { ean_ai: 20 }; anth.length = 0;
  const p = { stav: 'nalezeno', nazev: 'Schoko' };
  const o = await w.eanObohat(env, p, 'U');
  t('limit vyčerpán: AI se nevolá a výrobek zůstane, jak byl', anth.length === 0 && o === p && !o.aiPokus);
  //  v limitu → AI, seznam názvů v cache, započítá se limit i tokeny
  ulozeno = { ean_ai: 3 }; anth.length = 0;
  const o2 = await w.eanObohat(env, { stav: 'nalezeno', nazev: 'Schoko' }, 'U');
  const sys = anth[0] && anth[0].system;
  t('v limitu: AI zavolána, seznam názvů v system s cache_control', anth.length === 1 && Array.isArray(sys) && sys[0].cache_control && sys[0].cache_control.type === 'ephemeral' && sys[0].text.includes('mléčná čokoláda') && o2.obecnyId === 'mlecna cokolada', anth[0]);
  t('v limitu: započítá se limit (ean_ai) i tokeny včetně cache', ulozeno.ean_ai === 4 && ulozeno.volani_ean_ai === 1 && ulozeno.tokens_ean_ai === 6150, ulozeno);
  //  cena: 100 vstup + 6000 z cache (×0,1) + 50 výstup = (100 + 600) × 3 $/M + 50 × 15 $/M = 0,00285 $ → × 23,5 = 0,067 Kč
  t('náklady: čtení z cache za 10 % ceny vstupu', Math.abs(ulozeno.cost_ean_ai - 0.07) < 0.006, ulozeno.cost_ean_ai);
  t('worker: fotka obalu posílá seznam názvů v system s cache', /system = \[\{ type: 'text', cache_control: \{ type: 'ephemeral' \}/.test(wsrc) && wsrc.includes('...(system ? { system } : {})'));
  t('worker: COICOP – AI jen v limitu', wsrc.includes("checkAndIncrementQuota(uid, 'coicop', env)") && wsrc.includes('if (chybi.length && coicopQ.ok)'));
  console.log(`smoke_v1300: ${ok} ok, ${bad} chyb`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('❌ výjimka', e); process.exit(1); });
