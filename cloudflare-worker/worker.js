/**
 * FinanceFlow · Cloudflare Worker · v13.30 · 2026-12-29  (S31 v13.30: jen texty e-mailu s reportem („v aplikaci“) · v13.29: /mesic-bonus – 100 bodů, když pozvaný používá aplikaci měsíc; 300 bodů 14 dní po jeho první platbě za Premium · v13.28: Stripe × body – obnovení předplatného nepřepíše měsíce za body, zrušení nechá Premium doběhnout; /partner-bonus – 50 bodů za partnera, každá dvojice jednou · v13.25: čárové kódy – akce 'druh': víc druhů pod jednou zkratkou, každý má vlastní počítadlo potvrzení, odebrat umí i další druh · v13.02:limity chat Free 5 / Premium 40, AI komentář reportu Premium 5 · v13.01:fotka obalu / tabulky živin (ean_foto) Free 0 – jen Premium · v13.00:měsíční limity ean_ai (Free 20, Premium 100, admin 300) a coicop (10/30/60); seznam názvů pro AI v prompt cache (opakované volání za 10 %), náklady počítají i cache · v12.99:AI čítač měří tokeny u všech volání – i fotka obalu, zařazení výrobku z EAN, COICOP, AI komentář reportu a cenový alert; nový čítač volani_<typ>; zápis při souběhu zkusí znovu · AI zařazení výrobku nejvýš 1× za 30 dní na kód (dřív i při každé obnově karty) · karta, kterou Open Food Facts nezná, se po obnově označí kv 3 – appka ji pak neposílá znovu při každém spuštění · S30: 🥗 palmový olej + normalizované složky z OFF, kv 3 · OFF energie i v kJ – pole nutrice.kj; jen kJ → kcal dopočtem · S29: 🥕 /nutri-upresni – potravina upřesněná podle názvu z účtenky · S29 bezpečnost 2: /redeem-points – body za doporučení počítá a Premium zapisuje server · S29 bezpečnost: limit pro bank_statement a 0 pro neznámý typ, souběžná volání se započítají, chat má strop na délku, kontaktní formulář 5 zpráv/hod + ošetřené HTML, účet bez e-mailu má limity Free · S29 audit: /inflace + radaBaze (bazický index ČSÚ po měsících), kontrola čísel AI reportu po typech, komunita – validace záznamů, ořezaný průměr, mediány na spotřební jednotku · 🥕 NutriDatabáze – /nutri, /nutri-mapa, /nutri-nahrat, /nutri-mapa-uloz, data jen v R2 · S28: komunita na spotřební jednotku; /inflace?obnovit=1, průměrná roční míra; účtenka – název doslova + fullName; AI čítač v aiUsage/{uid}; S17.33: číslování sjednoceno s appkou – dřív vlastní řada v8.x)
 * Proxy pro Claude API – ověřuje Firebase token, rate limiting (ADR-041), volá Claude
 * Změny v6: Firebase Admin SDK (JWT/WebCrypto), per-type měsíční kvóty Free/Trial/Premium
 *
 * Environment Variables (nastavte v Cloudflare dashboardu):
 *   ANTHROPIC_API_KEY        = sk-ant-váš-klíč        (Secret)
 *   RESEND_API_KEY           = re_váš-klíč             (Secret)
 *   FIREBASE_SERVICE_ACCOUNT = {...}                   (Secret – Service Account JSON)
 *   FIREBASE_DB_URL          = https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app
 *   CF_ACCOUNT_ID            = ID účtu Cloudflare            (S25 – měsíční report jako PDF)
 *   CF_BR_TOKEN              = API token s právem „Browser Rendering – Edit“ (Secret)
 *
 * Bindings (Settings → Bindings → R2 bucket):
 *   ARCHIV                   = ff-uctenky   (R2 bucket, jurisdikce EU)
 *
 * Variables (Settings → Variables, volitelné):
 *   CSU_VYBER_URL            = odkaz na vlastní výběr v DataStatu ČSÚ (meziroční index, posledních 13+ měsíců)
 */

// === FIREBASE ADMIN – Rate Limiting (ADR-041) ===
// CF Workers nepodporuji firebase-admin npm -> pouzijeme WebCrypto + REST API

let _adminTokenCache = null;
let _adminTokenExpiry = 0;

function pemToArrayBuffer(pem) {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const bin = atob(b64);
  return Uint8Array.from(bin, c => c.charCodeAt(0)).buffer;
}

function b64url(str) {
  return btoa(str).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getFirebaseAdminToken(env) {
  if (_adminTokenCache && Date.now() < _adminTokenExpiry - 300_000) {
    return _adminTokenCache;
  }
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);

  const header  = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    sub: sa.client_email,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'
  }));

  const key = await crypto.subtle.importKey(
    'pkcs8', pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false, ['sign']
  );
  const sigBytes = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5', key,
    new TextEncoder().encode(`${header}.${payload}`)
  );
  const sig = b64url(String.fromCharCode(...new Uint8Array(sigBytes)));
  const jwt = `${header}.${payload}.${sig}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  const data = await res.json();
  _adminTokenCache = data.access_token;
  _adminTokenExpiry = Date.now() + 3600_000;
  return _adminTokenCache;
}

// Limity dle ADR-041 (Free / Trial / Premium)
const AI_LIMITS = {
  //  S24 (v11.16, Milan): Free = 3 naskenované účtenky měsíčně (dřív 15). Appka ukazuje „zbývá X ze 3".
  //  S29 (v12.60, bezpečnostní kontrola B2): typ `bank_statement` (PDF výpis, odpověď až 16 384 tokenů) v tabulce
  //  chyběl a neznámý typ dostával limit 999 → i účet Free mohl volat AI skoro bez omezení. Doplněno; typ, který
  //  v tabulce není, má nově limit 0 (viz checkAndIncrementQuota).
  //  v13.00 (S31, Milan: „musíme taky nastavit limity“): ean_ai = AI zařazení výrobku z čárového kódu (běží samo
  //  na pozadí, dřív bez limitu), coicop = AI zařazení vlastních kategorií (dávka až 20 názvů). Platí i pro admina –
  //  automatická volání nesmí utrácet bez stropu. Po vyčerpání se výrobek uloží bez AI a zkusí se příští měsíc.
  //  v13.01 (Milan): ean_foto Free 0 – čtení fotky obalu / tabulky živin jen Premium, Free zadává ručně.
  //  v13.02 (Milan): chat Free 5 / trial a Premium 40 (dřív 20 / 80), AI komentář reportu Premium 5 (dřív 15).
  free:    { receipt: 3,  bank_statement: 2, bank_statement_text: 2,  chat: 5,  advisor_report: 1, wish_url: 5,  price_alert: 5,  contact_form: 1, ean_foto: 0, report_ai: 0, ean_ai: 20, coicop: 10 },   // S24 v11.24: ean_foto = fotka obalu / tabulky živin
  trial:   { receipt: 50, bank_statement: 5, bank_statement_text: 5,  chat: 40, advisor_report: 5, wish_url: 15, price_alert: 15, contact_form: 3, ean_foto: 30, report_ai: 5, ean_ai: 100, coicop: 30 },
  premium: { receipt: 50, bank_statement: 5, bank_statement_text: 5,  chat: 40, advisor_report: 5, wish_url: 15, price_alert: 15, contact_form: 3, ean_foto: 100, report_ai: 5, ean_ai: 100, coicop: 30 },
  admin:   { receipt: 9999, bank_statement: 9999, bank_statement_text: 9999, chat: 9999, advisor_report: 9999, wish_url: 9999, price_alert: 9999, contact_form: 9999, ean_foto: 9999, report_ai: 9999, ean_ai: 300, coicop: 60 },
};

const ADMIN_UIDS = ['LNEC8VNB2QPwIv6WWQ9lqgR4O5v1'];
async function getPremiumTier(uid, token, env) {
  // Admin má vždy nejvyšší tier (bez free limitů)
  if (ADMIN_UIDS.includes(uid)) return 'admin';
  try {
    const url = `${env.FIREBASE_DB_URL}/users/${uid}/premium.json`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    return tierZPremium(await res.json());
  } catch (e) { return 'free'; }
}
//  S25 (v11.47): OPRAVA – appka, admin i Stripe webhook ukládají `premiumUntil` a `trialUntil`,
//  worker ale četl `validUntil` a `trialEnd` → KAŽDÝ platící uživatel i trial dostal limity Free
//  (třeba 3 účtenky měsíčně). Typ 'pro' se nepočítal vůbec. Stará jména polí zůstávají jako záloha.
function tierZPremium(data) {
  if (!data) return 'free';
  const now = Date.now();
  const doKdy = data.premiumUntil || data.validUntil || 0;
  if ((data.type === 'premium' || data.type === 'pro') && doKdy > now) return 'premium';
  if (data.type === 'trial' && (data.trialUntil || data.trialEnd || 0) > now) return 'trial';
  return 'free';
}

// S28 (audit, 1. 11. 2026): ČÍTAČ AI MIMO users/{uid}. Uživatel smí svůj uzel users/{uid} mazat
//   (smazání dat / účtu), takže si tím dřív vynuloval měsíční limit AI. Nově aiUsage/{uid}/{YYYY-MM},
//   do kterého pravidla uživateli zápis nepustí. V přechodném měsíci se, když nový záznam chybí,
//   převezme stav ze starého místa (aby přesun limit nevynuloval).
async function _aiUsageNacti(env, uid, monthKey, token) {
  const url = `${env.FIREBASE_DB_URL}/aiUsage/${uid}/${monthKey}.json`;
  const getRes = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'X-Firebase-ETag': 'true' } });
  const etag = getRes.headers.get('ETag');
  let curr = await getRes.json();
  if (curr == null) {
    try {
      const o = await fetch(`${env.FIREBASE_DB_URL}/users/${uid}/aiUsage/${monthKey}.json`, { headers: { Authorization: `Bearer ${token}` } });
      curr = o.ok ? await o.json() : null;
    } catch (e) { curr = null; }
  }
  return { url, etag, curr: curr || {} };
}

//  S29 (v12.60, bezpečnostní kontrola):
//   B2 – typ, který není v AI_LIMITS, má limit 0 (dřív 999).
//   B4 – souběžná volání: při kolizi zápisu (412) se dřív vrátilo „povoleno, nezapočteno“, takže kdo poslal
//        víc požadavků naráz, zaplatil limitem jen jeden. Nově se čtení a zápis zkusí až 4× a teprve pak odmítne.
//   B6 – opts.bezEmailu: účet bez e-mailu (anonymní přihlášení) má pro AI vždy limity Free, i když má trial.
//  Limit pro tier a typ – čistá funkce (testy).
function aiLimitPro(tier, type, bezEmailu) {
  const t = (bezEmailu && tier !== 'admin') ? 'free' : tier;
  const v = (AI_LIMITS[t] || AI_LIMITS.free)[type];
  return typeof v === 'number' ? v : 0;
}
const KONTAKT_ZA_HODINU = 5;
//  Text z formuláře bezpečně do HTML e-mailu + omezení délky. Čistá funkce (testy).
function htmlOsetri(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function kontaktOsetri(p) {
  p = p || {};
  const surovy = String(p.from_email || '').trim().slice(0, 200);
  const platny = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(surovy);
  const typ = ['bug', 'feature', 'support', 'other'].includes(p.msg_type) ? p.msg_type : 'other';
  return { jmeno: htmlOsetri(String(p.from_name || '').slice(0, 120)), email: htmlOsetri(surovy), emailSurovy: surovy, emailPlatny: platny, typ,
    zprava: htmlOsetri(String(p.message || '').slice(0, 5000)) };
}
//  Strop pro chat: nejvýš 40 zpráv a 120 000 znaků dohromady (appka posílá nejvýš 11 zpráv + souhrn dat uživatele).
//  Vrací text chyby, nebo '' když je vstup v pořádku.
const CHAT_MAX_ZPRAV = 40, CHAT_MAX_ZNAKU = 120000;
function chatVstupChyba(messages) {
  if (!Array.isArray(messages) || !messages.length) return 'Chybí zprávy';
  if (messages.length > CHAT_MAX_ZPRAV) return 'Konverzace je příliš dlouhá – začni novou.';
  let znaku = 0;
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return 'Neplatná zpráva';
    if (typeof m.content !== 'string') return 'Neplatná zpráva';      // jen text – žádné obrázky ani dokumenty přes chat
    znaku += m.content.length;
  }
  return znaku > CHAT_MAX_ZNAKU ? 'Zpráva je příliš dlouhá.' : '';
}
async function checkAndIncrementQuota(uid, type, env, opts) {
  // Pokud secret neni nastaven -> fail-open (nezablokuj uzivatele)
  if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_DB_URL) return { ok: true, skipped: true };
  try {
    const token = await getFirebaseAdminToken(env);
    const tier  = await getPremiumTier(uid, token, env);
    const limit = aiLimitPro(tier, type, !!(opts && opts.bezEmailu));
    const monthKey = new Date().toISOString().slice(0, 7);
    for (let pokus = 0; pokus < 4; pokus++) {
      const { url, etag, curr } = await _aiUsageNacti(env, uid, monthKey, token);
      const used = curr[type] || 0;

      if (used >= limit) {
        return { ok: false, used, limit, tier, type };
      }

      const updated = {
        ...curr,
        [type]: used + 1,
        total: (curr.total || 0) + 1,
        lastCallAt: Date.now(),
        updatedAt: Date.now()
      };
      const putRes = await fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'if-match': etag
        },
        body: JSON.stringify(updated)
      });
      if (putRes.status !== 412) return { ok: true, used: used + 1, limit, tier };
      //  412 = mezitím zapsal souběžný požadavek → načíst znovu a zkusit započítat
    }
    return { ok: false, used: limit, limit, tier, type, soubeh: true };
  } catch (e) {
    console.log('checkAndIncrementQuota error:', e.message);
    return { ok: true, skipped: true };
  }
}

// Cena Claude Sonnet (USD za 1M tokenů) + kurz USD/CZK pro odhad nakladu
const SONNET_PRICE_IN_USD  = 3.0;   // $3 / 1M input tokenu
const SONNET_PRICE_OUT_USD = 15.0;  // $15 / 1M output tokenu
const USD_CZK = 23.5;

// Zaznamena spotrebu tokenu + odhad nakladu (vola se PO odpovedi Claude, s usage z odpovedi)
async function recordTokens(uid, type, usage, env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_DB_URL) return;
  if (!usage) return;
  try {
    //  v13.00: prompt caching – zápis do cache 1,25× cena vstupu, čtení z cache 0,1×
    const cw = usage.cache_creation_input_tokens || 0, cr = usage.cache_read_input_tokens || 0;
    const tIn  = (usage.input_tokens  || 0) + cw + cr;
    const tOut = usage.output_tokens || 0;
    const costUsd = (((usage.input_tokens || 0) + cw * 1.25 + cr * 0.1) / 1e6) * SONNET_PRICE_IN_USD + (tOut/1e6)*SONNET_PRICE_OUT_USD;
    const costCzk = costUsd * USD_CZK;

    const token = await getFirebaseAdminToken(env);
    const monthKey = new Date().toISOString().slice(0, 7);
    //  v12.99: při souběhu (412 – mezitím zapsal jiný požadavek) se záznam dřív tiše ztratil → až 4 pokusy.
    for (let pokus = 0; pokus < 4; pokus++) {
      const { url, etag, curr } = await _aiUsageNacti(env, uid, monthKey, token);
      const updated = aiUsagePricti(curr, type, tIn, tOut, costCzk);
      const putRes = await fetch(url, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'if-match': etag },
        body: JSON.stringify(updated)
      });
      if (putRes.status !== 412) return;
    }
  } catch (e) { console.log('recordTokens error:', e.message); }
}
//  Čistá funkce (testy): přičte jedno volání k měsíčnímu záznamu. Per-typ rozpad tokens_<typ>, cost_<typ>
//  a v12.99 volani_<typ> – počet volání i u typů bez měsíčního limitu (zařazení výrobku, COICOP).
function aiUsagePricti(curr, type, tIn, tOut, costCzk) {
  curr = curr || {};
  return {
    ...curr,
    tokensIn:  (curr.tokensIn  || 0) + tIn,
    tokensOut: (curr.tokensOut || 0) + tOut,
    tokensTotal: (curr.tokensTotal || 0) + tIn + tOut,
    costCzk: Math.round(((curr.costCzk || 0) + costCzk) * 100) / 100,
    [`tokens_${type}`]: (curr[`tokens_${type}`] || 0) + tIn + tOut,
    [`cost_${type}`]: Math.round(((curr[`cost_${type}`] || 0) + costCzk) * 100) / 100,
    [`volani_${type}`]: (curr[`volani_${type}`] || 0) + 1,
    updatedAt: Date.now()
  };
}

async function refundQuota(uid, type, env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_DB_URL) return;
  try {
    const token = await getFirebaseAdminToken(env);
    const monthKey = new Date().toISOString().slice(0, 7);
    const { url, etag, curr } = await _aiUsageNacti(env, uid, monthKey, token);
    const updated = {
      ...curr,
      [type]: Math.max(0, (curr[type] || 0) - 1),
      total:  Math.max(0, (curr.total  || 0) - 1),
      refunds: (curr.refunds || 0) + 1,
      updatedAt: Date.now()
    };
    await fetch(url, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'if-match': etag },
      body: JSON.stringify(updated)
    });
  } catch (e) { console.log('refundQuota error:', e.message); }
}
// ══════════════════════════════════════════════════════
//  S24 (Milan, TODO-277): ARCHIV FOTEK ÚČTENEK (Cloudflare R2)
//  Fotka dosud jen proletěla workerem k analýze a zmizela. Pro hlídání záruk
//  (spotřebiče) je potřeba ji uschovat. Zvoleno R2, ne Firebase Storage (ADR-156).
//
//  BEZPEČNOST – proč to je postavené takhle:
//   • Klíč v R2 se skládá z uid Z OVĚŘENÉHO TOKENU, nikdy z těla požadavku.
//     Kdyby uid posílal prohlížeč, stačilo by ho přepsat a číst cizí účtenky.
//   • Každý klíč se před čtením i mazáním porovnává s prefixem volajícího.
//   • Bucket zůstává PRIVÁTNÍ (žádná veřejná r2.dev doména). Fotku vydává jen
//     tento endpoint po ověření tokenu.
//   • Kvóty na uživatele drží útratu u nuly i kdyby endpoint někdo našel:
//     ARCHIV_MAX_FILE na soubor, ARCHIV_MAX_FILES na účet.
// ══════════════════════════════════════════════════════
const ARCHIV_MAX_FILE  = 2 * 1024 * 1024;   // 2 MB – appka posílá ~250 kB zmenšenou fotku
const ARCHIV_MAX_FILES = 300;               // Free na uživatele; 300 × 250 kB ≈ 75 MB
//  S25 (v11.50, Milan): Premium a trial 1 000 fotek (≈ 250 MB), admin bez limitu.
const ARCHIV_LIMITY = { free: 300, trial: 1000, premium: 1000, admin: 100000 };
const ARCHIV_R2_ZDARMA = 10 * 1024 * 1024 * 1024;   // Cloudflare R2: 10 GB zdarma, pak ~0,015 USD/GB/měs.
async function archivLimit(uid, env) {
  if (ADMIN_UIDS.includes(uid)) return ARCHIV_LIMITY.admin;
  try {
    const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
    const r = await fetch(`${DB}/users/${uid}/premium.json?auth=${S}`);
    return ARCHIV_LIMITY[tierZPremium(r.ok ? await r.json() : null)] || ARCHIV_MAX_FILES;
  } catch (e) { return ARCHIV_MAX_FILES; }
}
const ARCHIV_MIME = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' };

//  Ověření tokenu + prefix uživatele. Vrací {uid, prefix} nebo {err}.
async function archivAuth(request) {
  const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
  if (!idToken) return { err: json({ error: 'Chybí Authorization header' }, 401) };
  const vr = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) }
  );
  if (!vr.ok) return { err: json({ error: 'Neplatný Firebase token' }, 401) };
  const vd = await vr.json();
  const uid = vd.users?.[0]?.localId;
  if (!uid) return { err: json({ error: 'Uživatel nenalezen' }, 401) };
  //  v13.28: e-mail a jeho ověření (bonus za partnera)
  return { uid, prefix: `u/${uid}/`, email: vd.users[0].email || '', emailOk: vd.users[0].emailVerified === true };
}

//  Klíč smí ukazovat JEN do vlastní složky. Bez téhle kontroly by „../" nebo
//  cizí uid v těle požadavku otevřely cizí archiv.
function archivKeyOk(key, prefix) {
  return typeof key === 'string' && key.startsWith(prefix) && !key.includes('..') && key.length < 200;
}

// ══════════════════════════════════════════════════════
//  S23 (TODO-295): HROMADNÁ ZPRÁVA
//  Posílá se JEN na adresy, které přijdou z adminu (ten filtruje podle
//  souhlasu). Worker navíc:
//   • pustí dál jen admina (ověřený Firebase token + ADMIN_UIDS),
//   • ke každému e-mailu PŘIPOJÍ ODKAZ NA ODHLÁŠENÍ – obchodní sdělení ho
//     musí mít vždy a nesmí záležet na tom, jestli si ho Milan dopsal,
//   • posílá po jednom s malou pauzou (Resend má limit na počet za sekundu)
//     a vrací, kolik skutečně odešlo.
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════
//  S25 (Milan): MĚSÍČNÍ REPORT E-MAILEM JAKO PDF
//  Appka pošle hotové HTML reportu (stejné jako pro tisk), worker ho nechá
//  vytisknout skutečnému Chromu (Browser Rendering REST API → /pdf), takže
//  PDF vypadá stejně jako tisk z appky, a pošle ho přes Resend jako přílohu.
//  • adresát VÝHRADNĚ ověřený e-mail z tokenu – nikdy z těla požadavku
//  • automatické odeslání max. 1× za měsíc (uzel reportMail/{uid}/{YYYY-MM})
//  • ruční odeslání max. 5× denně
// ══════════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════
//  S25 (Milan, katalog krok 4): SDÍLENÉ CENY PO KRAJÍCH
//  Ukládá jen SOUHRN community/ceny/{výrobek}/{kraj}/{měsíc}/{řetězec} =
//  {n, s, min, max, u, j, h}. „h“ = krátké HMAC otisky (sha256 tajemství + uid +
//  cesta) – každý uzel má jiné, takže nejdou spojit s účtem ani mezi výrobky; slouží
//  jen k tomu, aby jeden člověk přispěl k uzlu jednou a „u“ = počet různých lidí.
//  Max 25 údajů na požadavek (limit 50 podpožadavků Workers Free).
// ══════════════════════════════════════════════════════════════════════
const CENY_KRAJE = ['praha', 'stredocesky', 'jihocesky', 'plzensky', 'karlovarsky', 'ustecky', 'liberecky', 'kralovehradecky', 'pardubicky', 'vysocina', 'jihomoravsky', 'olomoucky', 'zlinsky', 'moravskoslezsky', 'slovensko', 'polsko', 'rakousko', 'nemecko', 'madarsko'];
async function handleCeny(request, env, cors) {
  try {
    const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    if (!idToken) return json({ error: 'Chybí Authorization header' }, 401, cors);
    const vr = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    if (!vr.ok) return json({ error: 'Neplatný Firebase token' }, 401, cors);
    const uid = (await vr.json()).users?.[0]?.localId;
    if (!uid) return json({ error: 'Firebase uživatel nenalezen' }, 401, cors);
    const b = await request.json().catch(() => ({}));
    const kraj = String(b.kraj || ''), obchod = String(b.obchod || ''), mesic = String(b.mesic || '');
    if (!CENY_KRAJE.includes(kraj)) return json({ error: 'Neznámý kraj' }, 400, cors);
    if (!/^[a-z0-9_]{2,60}$/.test(obchod)) return json({ error: 'Neplatný obchod' }, 400, cors);
    const ted = new Date(); const min = new Date(ted.getFullYear(), ted.getMonth() - 3, 1).toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(mesic) || mesic > ted.toISOString().slice(0, 7) || mesic < min) return json({ ok: true, ulozeno: 0, pozn: 'mimo období' }, 200, cors);
    const obs = (Array.isArray(b.obs) ? b.obs : []).slice(0, 25).filter(o => o && /^[a-z0-9_]{2,80}$/.test(String(o.k || ''))
      && isFinite(o.c) && o.c > 0 && o.c < 100000 && ['ks', 'kg', 'l'].includes(o.j));
    if (!obs.length) return json({ ok: true, ulozeno: 0 }, 200, cors);
    const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
    const otisk = async (cesta) => { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(S + '|' + uid + '|' + cesta));
      return [...new Uint8Array(d)].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join(''); };
    const patch = {}; let n = 0;
    for (const o of obs) {
      const cesta = `community/ceny/${o.k}/${kraj}/${mesic}/${obchod}`;
      const h = await otisk(cesta);
      const r = await fetch(`${DB}/${cesta}.json?auth=${S}`); const x = (r.ok && await r.json()) || null;
      if (x && x.h && x.h[h]) continue;   // tento člověk už k uzlu přispěl
      const c = Math.round(o.c * 100) / 100;
      patch[cesta] = { n: ((x && x.n) || 0) + 1, s: Math.round((((x && x.s) || 0) + c) * 100) / 100,
        min: x && x.min != null ? Math.min(x.min, c) : c, max: x && x.max != null ? Math.max(x.max, c) : c,
        u: ((x && x.u) || 0) + 1, j: o.j, h: Object.assign({}, (x && x.h) || {}, { [h]: 1 }) };
      n++;
    }
    if (n) await fetch(`${DB}/.json?auth=${S}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    return json({ ok: true, ulozeno: n }, 200, cors);
  } catch (e) {
    console.error('ceny:', e);
    return json({ error: 'Chyba serveru' }, 500, cors);
  }
}

async function handleReportMail(request, env, corsHeaders) {
  try {
    const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    if (!idToken) return json({ error: 'Chybí Authorization header' }, 401, corsHeaders);
    if (!env.RESEND_API_KEY || !env.CF_ACCOUNT_ID || !env.CF_BR_TOKEN)
      return json({ error: 'Report e-mailem zatím není na serveru nastavený' }, 500, corsHeaders);
    const vr = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    if (!vr.ok) return json({ error: 'Neplatný Firebase token' }, 401, corsHeaders);
    const u = (await vr.json()).users?.[0];
    const uid = u?.localId, email = u?.email;
    if (!uid) return json({ error: 'Firebase uživatel nenalezen' }, 401, corsHeaders);
    if (!email) return json({ error: 'Účet nemá e-mail' }, 400, corsHeaders);

    const body = await request.json().catch(() => ({}));
    const mesic = String(body.mesic || '');
    if (!/^\d{4}-\d{2}$/.test(mesic)) return json({ error: 'Chybí měsíc' }, 400, corsHeaders);
    let html = String(body.html || '');
    if (html.length < 200 || html.length > 3_000_000) return json({ error: 'Report má neplatnou velikost' }, 400, corsHeaders);
    html = html.replace(/<script[\s\S]*?<\/script>/gi, '');   // tisk nic spouštět nepotřebuje
    const nazev = String(body.nazev || mesic).slice(0, 40).replace(/[<>]/g, '');
    const auto = !!body.auto;

    const dbUrl = env.FIREBASE_DB_URL || FIREBASE_DB_URL, sec = env.FIREBASE_DB_SECRET;
    const logRes = await fetch(`${dbUrl}/reportMail/${uid}.json?auth=${sec}`);
    const log = (logRes.ok && await logRes.json()) || {};
    if (auto && log[mesic]) return json({ ok: true, dup: true, email }, 200, corsHeaders);
    const dnes = new Date().toISOString().slice(0, 10);
    const dnesN = (log._d && log._d[dnes]) || 0;
    if (!auto && dnesN >= 5) return json({ error: 'Dnes už jsi report poslal 5×, zkus to zítra' }, 429, corsHeaders);

    // HTML → PDF ve skutečném Chromu
    const pr = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/browser-rendering/pdf`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.CF_BR_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ html, gotoOptions: { waitUntil: 'networkidle0', timeout: 30000 },
        pdfOptions: { format: 'a4', printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } } }),
    });
    const ct = pr.headers.get('content-type') || '';
    if (!pr.ok || !ct.includes('pdf')) {
      const t = await pr.text().catch(() => '');
      console.warn('Browser Rendering /pdf:', pr.status, t.slice(0, 300));
      return json({ error: pr.status === 429 ? 'Tiskárna je teď vytížená, zkus to za minutu' : 'PDF se nepodařilo vytvořit' }, 502, corsHeaders);
    }
    const pdf = new Uint8Array(await pr.arrayBuffer());
    let bin = ''; for (let i = 0; i < pdf.length; i += 0x8000) bin += String.fromCharCode.apply(null, pdf.subarray(i, i + 0x8000));
    const b64 = btoa(bin);

    const appUrl = 'https://financeflow.cz/app';
    const mr = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'FinanceFlow <info@financeflow.cz>', to: [email],
        subject: `Tvůj měsíční report – ${nazev}`,
        text: `Ahoj,\n\nv příloze je tvůj měsíční report FinanceFlow za ${nazev}.\n\nCelý report i s dalšími měsíci najdeš v aplikaci: ${appUrl} (Report → Měsíční report).\n\nAutomatické posílání vypneš tamtéž zrušením volby „posílat automaticky každý měsíc“.`,
        html: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#1c2333">
          <p>Ahoj,</p><p>v příloze je tvůj měsíční report FinanceFlow za <b>${nazev}</b>.</p>
          <p><a href="${appUrl}" style="display:inline-block;background:#1F45C8;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Otevřít FinanceFlow</a></p>
          <hr style="border:none;border-top:1px solid #e3e7ee;margin:24px 0">
          <div style="font-size:12px;color:#6b7488">Automatické posílání vypneš v aplikaci: Report → Měsíční report → „posílat automaticky každý měsíc“.</div></div>`,
        attachments: [{ filename: `FinanceFlow-report-${mesic}.pdf`, content: b64 }],
      }),
    });
    if (!mr.ok) { console.warn('Resend report:', mr.status, (await mr.text().catch(() => '')).slice(0, 300)); return json({ error: 'E-mail se nepodařilo odeslat' }, 502, corsHeaders); }

    const zapis = { [`${mesic}`]: { at: Date.now(), auto }, [`_d/${dnes}`]: dnesN + 1 };
    await fetch(`${dbUrl}/reportMail/${uid}.json?auth=${sec}`, { method: 'PATCH', body: JSON.stringify(zapis) }).catch(() => {});
    return json({ ok: true, email }, 200, corsHeaders);
  } catch (e) {
    console.error('report-mail:', e);
    return json({ error: 'Chyba serveru při odesílání reportu' }, 500, corsHeaders);
  }
}

async function handleMassMail(request, env, corsHeaders) {
  try {
    const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    if (!idToken) return json({ error: 'Chybí Authorization header' }, 401, corsHeaders);
    const vr = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) }
    );
    if (!vr.ok) return json({ error: 'Neplatný Firebase token' }, 401, corsHeaders);
    const uid = (await vr.json()).users?.[0]?.localId;
    if (!uid || !ADMIN_UIDS.includes(uid)) return json({ error: 'Jen pro admina' }, 403, corsHeaders);
    if (!env.RESEND_API_KEY) return json({ error: 'RESEND_API_KEY není nastaven' }, 500, corsHeaders);

    const body = await request.json().catch(() => ({}));
    const subject = String(body.subject || '').trim();
    const text = String(body.text || '').trim();
    const to = Array.isArray(body.to) ? body.to.filter(e => typeof e === 'string' && e.includes('@')).slice(0, 200) : [];
    if (!subject || !text) return json({ error: 'Chybí předmět nebo text' }, 400, corsHeaders);
    if (!to.length) return json({ error: 'Žádní příjemci' }, 400, corsHeaders);

    const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const odhlaseni = 'Novinky si vypneš v aplikaci: Nastavení → Novinky a nabídky e-mailem.';
    let odeslano = 0; const chyby = [];
    for (const adresa of to) {
      try {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'FinanceFlow <info@financeflow.cz>',
            to: [adresa],
            subject,
            text: `${text}\n\n—\n${odhlaseni}`,
            html: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#1c2333">
                     ${esc(text).replace(/\n/g, '<br>')}
                     <hr style="border:none;border-top:1px solid #e3e7ee;margin:24px 0">
                     <div style="font-size:12px;color:#6b7488">${esc(odhlaseni)}</div>
                   </div>`,
          }),
        });
        if (r.ok) odeslano++; else chyby.push(`${adresa}: HTTP ${r.status}`);
      } catch (e) { chyby.push(`${adresa}: ${e.message}`); }
      await new Promise(res => setTimeout(res, 120));   // Resend: limit na počet za sekundu
    }
    return json({ ok: true, odeslano, celkem: to.length, chyby: chyby.slice(0, 10) }, 200, corsHeaders);
  } catch (e) {
    return json({ error: 'Hromadná zpráva selhala: ' + ((e && e.message) || e) }, 500, corsHeaders);
  }
}

// ══════════════════════════════════════════════════════
//  S29 (v12.47, Milan): 🥕 NUTRIDATABÁZE (ÚZEI) – živiny nebalených potravin
//  Licence NutriDatabaze.cz čl. 5: datový soubor se nesmí postoupit třetí osobě ani zčásti → leží jen
//  tady v R2 (soukromý bucket ARCHIV), do repa ani na web nejde. Appka dostane hodnoty JEN potravin,
//  které právě potřebuje (max NUTRI_MAX_KODU na požadavek), celý soubor nikdy. Citace čl. 6 jde s daty.
//   POST /nutri            {kody:[…]}           → {verze, citace, potraviny:{kod:{n,e,kcal,…}}}   (přihlášený)
//   POST /nutri-mapa       {}                   → {verze, mapa:{obecnyId:kod}} jen jisté/potvrzené  (přihlášený)
//                          {vse:true} (admin)   → celá mapa (jistota, alternativy) + názvy potravin
//   POST /nutri-nahrat     {verze, potraviny, mapa, prepsatMapu?}  (admin) – nahrání převedeného CSV
//   POST /nutri-mapa-uloz  {tax, k|null}        (admin) – potvrzení / změna / zrušení páru
// ══════════════════════════════════════════════════════
const NUTRI_DATA = 'nutri/data.json', NUTRI_MAPA = 'nutri/mapa.json', NUTRI_MAX_KODU = 60;
const NUTRI_POLE = ['kcal', 'tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'bilkoviny', 'sul'];
const NUTRI_KOD = /^[0-9A-Za-z]{1,8}$/;
let _nutriCache = null;
async function nutriData(env, znovu) {
  if (!znovu && _nutriCache && Date.now() - _nutriCache.t < 600000) return _nutriCache.data;
  const o = await env.ARCHIV.get(NUTRI_DATA);
  const data = o ? await o.json() : null;
  _nutriCache = { t: Date.now(), data };
  return data;
}
async function nutriMapa(env) { const o = await env.ARCHIV.get(NUTRI_MAPA); return o ? await o.json() : null; }
function nutriPotravina(v) {   // jen známá pole, čísla 0–1000, název do 200 znaků
  if (!v || typeof v !== 'object') return null;
  const out = { n: String(v.n || '').slice(0, 200), e: Math.min(1, Math.max(0, Number(v.e) || 1)) };
  NUTRI_POLE.forEach(k => { const x = Number(v[k]); if (v[k] !== null && v[k] !== undefined && v[k] !== '' && isFinite(x) && x >= 0 && x <= 1000) out[k] = x; });
  return out.n ? out : null;
}
//  v12.63: UPŘESNĚNÍ PODLE NÁZVU Z ÚČTENKY. Kandidáti = potraviny se stejným prvním slovem jako výchozí pár
//  (Fazole bílé → všechny „Fazole…“, Knedlík → všechny knedlíky). Slova z účtenky (i zkratky od 3 písmen:
//  „CERV“ → „červené“) se porovnají s jejich názvy; vyhraje kandidát s víc shodami než výchozí. Remíza →
//  „trh“ (koupené) před „modelová receptura“ (vypočtené z receptu), pak výchozí. Bez shody → null (výchozí).
const NUTRI_VATA = new Set(['bio', 'kus', 'kusy', 'cca', 'pack', 'mix', 'akce', 'big', 'mini', 'maxi', 'super', 'extra', 'premium', 'cz', 'cesky', 'ceska', 'ceske', 'balene', 'volne', 'vazene', 'chlaz', 'chlazene', 'cerstve', 'cerstvy', 'kvalit', 'tesco', 'lidl', 'billa', 'albert', 'kaufland', 'penny', 'globus']);
function nutriNorm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function nutriSlova(s) { return nutriNorm(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !/^\d/.test(w) && !NUTRI_VATA.has(w)); }
function nutriUpresni(potraviny, vychozi, nazev) {
  const v = potraviny && potraviny[vychozi]; if (!v) return null;
  const hlava = nutriSlova(v.n)[0]; if (!hlava) return null;
  const kmen = hlava.slice(0, 5);
  const slova = nutriSlova(nazev).filter(w => !(w.slice(0, 5) === kmen || (w.length < 5 && kmen.startsWith(w))));
  if (!slova.length) return null;
  const shoda = (w, x) => w.length >= 5 ? x.slice(0, 5) === w.slice(0, 5) : x.startsWith(w);
  const skore = n => { const sl = nutriSlova(n); return slova.filter(w => sl.some(x => shoda(w, x))).length; };
  const sV = skore(v.n);
  let best = null, bS = sV;
  Object.entries(potraviny).forEach(([k, p]) => {
    if (k === vychozi || !p || !p.n) return;
    const sl = nutriSlova(p.n); if (!sl.length || sl[0].slice(0, 5) !== kmen) return;
    const s = skore(p.n);
    if (s < bS || s === 0) return;
    if (s === bS) {
      if (!best) return;   // remíza s výchozím → výchozí
      const trh = x => /\btrh\b/.test(nutriNorm(x)), b = potraviny[best].n;
      if (!(trh(p.n) && !trh(b)) && !(trh(p.n) === trh(b) && p.n.length < b.length)) return;
    }
    best = k; bS = s;
  });
  return best;
}
async function handleNutri(request, env, cors, path) {
  try {
    if (!env.ARCHIV) return json({ error: 'Úložiště R2 (ARCHIV) není napojené' }, 500, cors);
    const a = await archivAuth(request);
    if (a.err) return json({ error: 'Nepřihlášený uživatel' }, 401, cors);
    const admin = ADMIN_UIDS.includes(a.uid);
    const body = await request.json().catch(() => ({}));
    if (path === '/nutri') {
      const d = await nutriData(env);
      if (!d) return json({ verze: null, potraviny: {} }, 200, cors);
      const kody = (Array.isArray(body.kody) ? body.kody : []).map(String).filter(k => NUTRI_KOD.test(k)).slice(0, NUTRI_MAX_KODU);
      const potraviny = {}; kody.forEach(k => { if (d.potraviny[k]) potraviny[k] = d.potraviny[k]; });
      return json({ verze: d.verze, citace: d.citace, potraviny }, 200, cors);
    }
    if (path === '/nutri-mapa') {
      const m = await nutriMapa(env);
      if (admin && body.vse) {
        const d = await nutriData(env), nazvy = {};
        if (d) Object.entries(d.potraviny).forEach(([k, v]) => { nazvy[k] = v.n; });
        return json({ verze: m ? m.verze : null, mapa: m ? m.mapa : {}, nazvy, pocet: d ? Object.keys(d.potraviny).length : 0, nahrano: d ? d.nahrano : null }, 200, cors);
      }
      const mapa = {};
      if (m) Object.entries(m.mapa || {}).forEach(([t, v]) => { if (v && v.k && (v.j === 'jista' || v.j === 'ok')) mapa[t] = v.k; });
      return json({ verze: m ? m.verze : null, mapa }, 200, cors);
    }
    //  v12.63 (Milan: „fazole – černé, bílé, červené? Spíš by se mělo vycházet z názvu položky z účtenky“):
    //  pro položku {t: obecný název, n: název z účtenky} vrátí kód potraviny upřesněný podle názvu, nebo null
    //  (= platí pár obecného názvu). Vrací jen kódy, žádné hodnoty ani názvy – licence čl. 5.
    if (path === '/nutri-upresni') {
      const d = await nutriData(env), m = await nutriMapa(env);
      const pol = (Array.isArray(body.polozky) ? body.polozky : []).slice(0, NUTRI_MAX_KODU);
      if (!d || !m) return json({ vysledky: pol.map(() => null) }, 200, cors);
      const vysledky = pol.map(p => {
        const par = p && m.mapa && m.mapa[String(p.t || '').slice(0, 80)];
        if (!par || !par.k || !(par.j === 'jista' || par.j === 'ok')) return null;
        return nutriUpresni(d.potraviny, par.k, String(p.n || '').slice(0, 120));
      });
      return json({ vysledky }, 200, cors);
    }
    if (!admin) return json({ error: 'Jen pro admina' }, 403, cors);
    if (path === '/nutri-nahrat') {
      const vstup = body.potraviny && typeof body.potraviny === 'object' ? Object.entries(body.potraviny) : [];
      if (!vstup.length || vstup.length > 5000) return json({ error: 'Žádné nebo příliš mnoho potravin' }, 400, cors);
      const potraviny = {};
      vstup.forEach(([k, v]) => { const p = nutriPotravina(v); if (NUTRI_KOD.test(k) && p) potraviny[k] = p; });
      const verze = String(body.verze || '').slice(0, 20) || '?';
      const data = { verze, nahrano: new Date().toISOString(), citace: `Na základě dat z NutriDatabaze.cz, verze ${verze}, ÚZEI, Praha`, potraviny };
      await env.ARCHIV.put(NUTRI_DATA, JSON.stringify(data), { httpMetadata: { contentType: 'application/json' } });
      _nutriCache = { t: Date.now(), data };
      let mapaUlozena = false;
      const stara = await nutriMapa(env);
      if (body.mapa && typeof body.mapa === 'object' && (!stara || body.prepsatMapu)) {
        const mapa = {};
        Object.entries(body.mapa).forEach(([t, v]) => { if (t.length < 80 && v && NUTRI_KOD.test(String(v.k || '')) && potraviny[v.k])
          mapa[t] = { k: String(v.k), j: v.j === 'jista' ? 'jista' : 'navrh', ...(Array.isArray(v.a) ? { a: v.a.map(String).filter(x => potraviny[x]).slice(0, 5) } : {}) }; });
        await env.ARCHIV.put(NUTRI_MAPA, JSON.stringify({ verze, mapa }), { httpMetadata: { contentType: 'application/json' } });
        mapaUlozena = true;
      }
      return json({ ok: true, verze, potravin: Object.keys(potraviny).length, mapaUlozena }, 200, cors);
    }
    if (path === '/nutri-mapa-uloz') {
      const tax = String(body.tax || '').slice(0, 80);
      if (!tax) return json({ error: 'Chybí obecný název' }, 400, cors);
      const m = (await nutriMapa(env)) || { verze: null, mapa: {} };
      if (body.k === null || body.k === undefined || body.k === '') m.mapa[tax] = { ...(m.mapa[tax] || {}), j: 'ne' };
      else {
        const k = String(body.k), d = await nutriData(env);
        if (!NUTRI_KOD.test(k) || !d || !d.potraviny[k]) return json({ error: 'Neznámý kód potraviny' }, 400, cors);
        m.mapa[tax] = { ...(m.mapa[tax] || {}), k, j: 'ok' };
      }
      await env.ARCHIV.put(NUTRI_MAPA, JSON.stringify(m), { httpMetadata: { contentType: 'application/json' } });
      return json({ ok: true, tax, polozka: m.mapa[tax] }, 200, cors);
    }
    return json({ error: 'Neznámá akce' }, 404, cors);
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500, cors);
  }
}

async function handleArchiv(request, env, corsHeaders, akce) {
  try {
    if (!env.ARCHIV) {
      return json({ error: 'R2 bucket ARCHIV není nabindovaný ve workeru' }, 500, corsHeaders);
    }
    const a = await archivAuth(request);
    if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    let body = {};
    try { body = await request.json(); } catch (e) {}

    // ── NAHRÁNÍ ──
    if (akce === 'upload') {
      const mime = String(body.mime || 'image/jpeg');
      if (!ARCHIV_MIME[mime]) return json({ error: 'Povolené jsou jen JPG, PNG a WebP' }, 400, corsHeaders);

      const b64 = String(body.photo || '').replace(/^data:[^,]+,/, '');
      if (!b64) return json({ error: 'Chybí fotka' }, 400, corsHeaders);
      let bytes;
      try {
        const bin = atob(b64);
        bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      } catch (e) { return json({ error: 'Fotku se nepodařilo dekódovat' }, 400, corsHeaders); }
      if (bytes.length > ARCHIV_MAX_FILE) {
        return json({ error: `Fotka má ${Math.round(bytes.length/1024)} kB, limit je ${ARCHIV_MAX_FILE/1024/1024} MB` }, 413, corsHeaders);
      }

      //  Kvóta – kolik už jich uživatel má. List je Class A operace, ale běží
      //  jen při ukládání, ne při každém čtení.
      const limit = await archivLimit(a.uid, env);
      let pocet = 0, cursor;
      do { const l = await env.ARCHIV.list({ prefix: a.prefix, limit: 1000, cursor }); pocet += l.objects.length; cursor = l.truncated ? l.cursor : null; } while (cursor && pocet < limit);
      if (pocet >= limit) {
        return json({ error: `Úložiště dokladů je plné (${pocet} z ${limit} fotek). Smaž starší doklady${limit < ARCHIV_LIMITY.premium ? ', nebo s Premium máš místo na ' + ARCHIV_LIMITY.premium : ''}.`, full: true, pocet, limit }, 409, corsHeaders);
      }

      const rid = String(body.receiptId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'u';
      const key = `${a.prefix}${Date.now().toString(36)}-${rid}.${ARCHIV_MIME[mime]}`;
      await env.ARCHIV.put(key, bytes, {
        httpMetadata: { contentType: mime, cacheControl: 'private, max-age=31536000' }
      });
      return json({ ok: true, key, size: bytes.length, pocet: pocet + 1, limit }, 200, corsHeaders);
    }

    // ── VÝDEJ FOTKY ──
    //  Vrací binárku, ne JSON. Prohlížeč si z ní udělá blob URL – <img src> sám
    //  Authorization hlavičku poslat neumí, proto to appka tahá fetchem.
    if (akce === 'get') {
      if (!archivKeyOk(body.key, a.prefix)) return json({ error: 'Cizí nebo neplatný klíč' }, 403, corsHeaders);
      const obj = await env.ARCHIV.get(body.key);
      if (!obj) return json({ error: 'Fotka nenalezena' }, 404, corsHeaders);
      return new Response(obj.body, { status: 200, headers: {
        ...corsHeaders,
        'Content-Type': obj.httpMetadata?.contentType || 'image/jpeg',
        'Cache-Control': 'private, max-age=3600'
      }});
    }

    // ── SEZNAM ──
    if (akce === 'list') {
      const obj = []; let cursor;
      do { const l = await env.ARCHIV.list({ prefix: a.prefix, limit: 1000, cursor }); obj.push(...l.objects); cursor = l.truncated ? l.cursor : null; } while (cursor);
      return json({
        ok: true, limit: await archivLimit(a.uid, env), pocet: obj.length,
        bajtu: obj.reduce((s, o) => s + (o.size || 0), 0),
        soubory: body.jenPocet ? [] : obj.map(o => ({ key: o.key, size: o.size, uploaded: o.uploaded }))
      }, 200, corsHeaders);
    }

    // ── S25 (v11.50): PŘEHLED ÚLOŽIŠTĚ PRO ADMINA – celý bucket po uživatelích ──
    if (akce === 'admin-stav') {
      if (!ADMIN_UIDS.includes(a.uid)) return json({ error: 'Jen pro admina' }, 403, corsHeaders);
      const po = {}; let celkem = 0, bajtu = 0, cursor;
      do {
        const l = await env.ARCHIV.list({ prefix: 'u/', limit: 1000, cursor });
        l.objects.forEach(o => {
          const uid = (o.key.split('/')[1] || '?');
          const z = po[uid] || (po[uid] = { uid, soubory: 0, bajtu: 0, posledni: 0 });
          z.soubory++; z.bajtu += o.size || 0; celkem++; bajtu += o.size || 0;
          const t = Date.parse(o.uploaded || '') || 0; if (t > z.posledni) z.posledni = t;
        });
        cursor = l.truncated ? l.cursor : null;
      } while (cursor);
      return json({ ok: true, soubory: celkem, bajtu, zdarmaBajtu: ARCHIV_R2_ZDARMA, limity: ARCHIV_LIMITY,
        uzivatele: Object.values(po).sort((x, y) => y.bajtu - x.bajtu) }, 200, corsHeaders);
    }

    // ── MAZÁNÍ ──
    //  {key} smaže jednu, {all:true} celý archiv volajícího. „all" potřebuje
    //  smazání účtu (FIX-324): nevratné smazání musí uklidit i fotky, jinak by
    //  zůstaly ležet v R2 i po odchodu uživatele.
    if (akce === 'delete') {
      if (body.all === true) {
        let smazano = 0, cursor;
        do {
          const list = await env.ARCHIV.list({ prefix: a.prefix, limit: 1000, cursor });
          if (list.objects.length) {
            await env.ARCHIV.delete(list.objects.map(o => o.key));
            smazano += list.objects.length;
          }
          cursor = list.truncated ? list.cursor : null;
        } while (cursor);
        return json({ ok: true, smazano }, 200, corsHeaders);
      }
      if (!archivKeyOk(body.key, a.prefix)) return json({ error: 'Cizí nebo neplatný klíč' }, 403, corsHeaders);
      await env.ARCHIV.delete(body.key);
      return json({ ok: true, smazano: 1 }, 200, corsHeaders);
    }

    return json({ error: 'Neznámá akce' }, 400, corsHeaders);
  } catch (e) {
    console.log('archiv error:', e.message);
    return json({ error: 'Archiv selhal: ' + e.message }, 500, corsHeaders);
  }
}

// ══════════════════════════════════════════════════════
//  S24 (TODO-306 + TODO-308): ČÁROVÝ KÓD → VÝROBEK
//  POST /ean  {ean, potvrdit?, obchod?, raw?, klic?}   (Firebase token)
//
//  1) Výrobek se hledá nejdřív v community/eanProdukty/{ean} – tam ho uložil
//     worker, když se na kód ptal kdokoli dřív. Na stejný kód se tedy celá
//     komunita ptá databází jen jednou (nalezený 90 dní, nenalezený 14 dní).
//  2) Jinak paralelně 4 databáze Open Food Facts se stejným API. Vyžadují
//     vlastní User-Agent – ten umí nastavit jen server, proto to jde přes worker.
//     Pozor: platný kód, který databáze nezná, vrací HTTP 404 (ne chybu).
//  3) potvrdit:true = uživatel přiřadil kód k položce účtenky → uloží se
//     spojení „obchod + zkratka z účtenky → EAN" (community/eanAliasy),
//     BEZ uid. Počet potvrzení roste jen jednou za uživatele: jeho vlastní
//     záznam leží v users/{uid}/eanAliasy/{klic} a čte ho jen on a server.
//  Klient do komunitních uzlů nezapisuje nikdy (pravidla: .write false).
// ══════════════════════════════════════════════════════
const EAN_DATABAZE = [
  { jm: 'Open Food Facts',     host: 'https://world.openfoodfacts.org' },
  { jm: 'Open Beauty Facts',   host: 'https://world.openbeautyfacts.org' },
  { jm: 'Open Products Facts', host: 'https://world.openproductsfacts.org' },
  { jm: 'Open Pet Food Facts', host: 'https://world.openpetfoodfacts.org' },
];
const EAN_UA = 'FinanceFlow/1.0 (info@financeflow.cz)';
const EAN_PLATNOST_OK  = 90 * 86400000;
const EAN_PLATNOST_NIC = 14 * 86400000;
const EAN_LIMIT_HODINA = 200;
const EAN_POLE = [
  'product_name','product_name_cs','product_name_en','generic_name','generic_name_cs','lang',
  'brands','quantity','product_quantity','product_quantity_unit','categories_hierarchy',
  'image_front_small_url','image_front_url','nutriscore_grade','nova_group','ecoscore_grade',
  'ingredients_text','ingredients_text_cs','allergens_tags','additives_tags','nutriments',
  'labels_tags','countries_tags',
  //  v11.61: bez nich zůstávaly výrobce, původ a obal na kartě vždy prázdné (eanNormalizuj je čte)
  'brand_owner','manufacturing_places','origins','packaging_tags',
  //  v12.86 (Výživa fáze 4): palmový olej / vegan (analýza složení) a normalizované složky
  'ingredients_analysis_tags','ingredients_tags',
].join(',');

function eanPlatny(kod) {
  const s = String(kod || '');
  if (!/^\d+$/.test(s) || ![8, 12, 13, 14].includes(s.length)) return false;
  const c = s.split('').map(Number), k = c.pop();
  let sum = 0; c.reverse().forEach((n, i) => { sum += n * (i % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === k;
}
//  Kódy s prefixem 2 si tiskne obchod sám (vážené zboží, pečivo, často s cenou
//  nebo váhou uvnitř). Mezi obchody nic nespojují → nehledat, nepárovat.
function eanObchodni(s) { return (s.length === 13 || s.length === 8) && s[0] === '2'; }

function eanMnozstvi(p) {
  const zText = (t) => {
    const s = String(t || '').toLowerCase().replace(',', '.');
    const m = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|mg|l|dl|cl|ml)\b/);
    if (!m) return null;
    let h = parseFloat(m[1]), j = m[2];
    if (j === 'kg') { h *= 1000; j = 'g'; } else if (j === 'mg') { h /= 1000; j = 'g'; }
    else if (j === 'l') { h *= 1000; j = 'ml'; } else if (j === 'dl') { h *= 100; j = 'ml'; }
    else if (j === 'cl') { h *= 10; j = 'ml'; }
    return isFinite(h) && h > 0 ? { hodnota: Math.round(h * 100) / 100, jednotka: j } : null;
  };
  //  Pořadí: vyplněné množství → číselné pole → gramáž v názvu výrobku.
  return zText(p.quantity)
    || (p.product_quantity ? zText(p.product_quantity + ' ' + (p.product_quantity_unit || 'g')) : null)
    || zText(p.product_name_cs || p.product_name);
}

function eanCoicop(tagy) {
  const s = (tagy || []).join(' ');
  if (/alcoholic|beers|wines|spirits|tobacco/i.test(s)) return 2;
  if (/beauty|hygiene|cosmetic|personal-care|toothpaste|shampoo|soap/i.test(s)) return 13;
  if (/cleaning|household|laundry|dishwash/i.test(s)) return 5;
  if (/pet-food|cat-food|dog-food/i.test(s)) return 9;
  if (/beverage|drinks|dairy|snack|cereal|meat|fish|fruit|vegetable|plant-based|groceries|bread|sugar|egg|food|sauce|spice|legume|pasta|noodle/i.test(s)) return 1;
  return null;
}
//  „en:red-lentils" → „red lentils". Kategorie jsou anglicky; český překlad
//  má databáze jen u části z nich – do mapy je přeloží admin.
const eanTag = (t) => String(t || '').replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').slice(0, 60);
const eanStr = (t, max) => String(t == null ? '' : t).trim().slice(0, max);

const EAN_STITKY = {
  'en:organic': 'bio', 'en:eu-organic': 'bio', 'en:vegan': 'vegan', 'en:vegetarian': 'vegetariánské',
  'en:no-gluten': 'bez lepku', 'en:gluten-free': 'bez lepku', 'en:no-lactose': 'bez laktózy',
  'en:lactose-free': 'bez laktózy', 'en:fair-trade': 'fair trade', 'en:no-palm-oil': 'bez palmového oleje',
};

function eanNormalizuj(ean, p, zdroj) {
  const kat = (p.categories_hierarchy || []).filter(Boolean);
  const n = p.nutriments || {};
  const cislo = (k) => { const v = parseFloat(n[k]); return isFinite(v) ? Math.round(v * 10) / 10 : null; };
  const nazevCs = eanStr(p.product_name_cs, 100);
  const nazev = nazevCs || eanStr(p.product_name, 100) || eanStr(p.product_name_en, 100);
  const nutrice = {
    kcal: cislo('energy-kcal_100g'), tuky: cislo('fat_100g'), nasycene: cislo('saturated-fat_100g'),
    sacharidy: cislo('carbohydrates_100g'), cukry: cislo('sugars_100g'), vlaknina: cislo('fiber_100g'),
    bilkoviny: cislo('proteins_100g'), sul: cislo('salt_100g'),
    //  v12.85 (Výživa fáze 3): energie v kJ přímo z OFF (je na obalu); bez ní ji appka dopočte ×4,184
    kj: cislo('energy-kj_100g'),
  };
  //  výrobek má jen kJ → kcal dopočítat (jinak by se do živin vůbec nezapočítal)
  if (nutrice.kcal === null && nutrice.kj !== null) nutrice.kcal = Math.round(nutrice.kj / 4.184 * 10) / 10;
  Object.keys(nutrice).forEach(k => { if (nutrice[k] === null) delete nutrice[k]; });
  const grade = (g) => /^[a-e]$/.test(String(g || '')) ? g : null;
  //  v12.86 (Výživa fáze 4): palmový olej z analýzy složení OFF – 'ano' / 'mozna' / 'ne';
  //  „bez palmového oleje“ na obalu (labels) = 'ne'. Neznámé → klíč chybí.
  const an = p.ingredients_analysis_tags || [];
  const palma = an.includes('en:palm-oil') ? 'ano' : an.includes('en:may-contain-palm-oil') ? 'mozna'
    : (an.includes('en:palm-oil-free') || (p.labels_tags || []).includes('en:no-palm-oil')) ? 'ne' : null;
  //  Normalizované složky („en:glucose-fructose-syrup“ → „glucose fructose syrup“) – podle nich se
  //  budou hledat problematické složky spolehlivěji než v textu složení (fáze 5).
  const slozky = [...new Set((p.ingredients_tags || []).filter(t => /^en:/.test(t)).map(eanTag))].slice(0, 40);
  const o = {
    ean, stav: 'nalezeno', zdroj, kdy: Date.now(), kv: 3,
    palma, slozky,
    nazev, nazevCesky: !!nazevCs,
    nazvyJine: [eanStr(p.product_name, 100), eanStr(p.product_name_en, 100), eanStr(p.generic_name, 100)].filter((x, i, a) => x && x !== nazev && a.indexOf(x) === i).slice(0, 3),
    znacka: eanStr(String(p.brands || '').split(',')[0], 60),
    mnozstvi: eanMnozstvi(p),
    kategorie: kat.slice(-6).map(eanTag),
    obecny: kat.length > 1 ? eanTag(kat[kat.length - 2]) : '',
    konkretni: kat.length ? eanTag(kat[kat.length - 1]) : '',
    coicop: eanCoicop(kat),
    foto: eanStr(p.image_front_small_url, 300), fotoVelka: eanStr(p.image_front_url, 300),
    nutriscore: grade(p.nutriscore_grade), ekoskore: grade(p.ecoscore_grade),
    nova: [1, 2, 3, 4].includes(Number(p.nova_group)) ? Number(p.nova_group) : null,
    slozeni: eanStr(p.ingredients_text_cs || p.ingredients_text, 1500),
    slozeniCesky: !!p.ingredients_text_cs,
    alergeny: (p.allergens_tags || []).slice(0, 15).map(eanTag),
    aditiva: (p.additives_tags || []).slice(0, 30).map(t => eanTag(t).split(' ')[0].toUpperCase()),
    nutrice,
    stitky: [...new Set((p.labels_tags || []).map(t => EAN_STITKY[t]).filter(Boolean))],
    //  S25 (Milan, návrh Produktový katalog): další údaje na kartu výrobku
    jazyk: /^[a-z]{2}$/.test(String(p.lang || '')) ? p.lang : null,
    vyrobce: eanStr(p.brand_owner || p.manufacturing_places, 80),
    puvod: eanStr(p.origins, 80),
    zeme: (p.countries_tags || []).slice(0, 6).map(eanTag),
    obal: (p.packaging_tags || []).slice(0, 4).map(eanTag),
  };
  //  Firebase nesnese null ani prázdná pole – vyhodíme je, klient počítá s chybějícím klíčem.
  Object.keys(o).forEach(k => {
    if (o[k] === null || o[k] === '' || (Array.isArray(o[k]) && !o[k].length)
      || (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && !Object.keys(o[k]).length)) delete o[k];
  });
  return o;
}

async function eanZDatabazi(ean) {
  const vys = await Promise.all(EAN_DATABAZE.map(async (db) => {
    try {
      const r = await fetch(`${db.host}/api/v2/product/${ean}.json?fields=${EAN_POLE}`,
        { headers: { 'User-Agent': EAN_UA, 'Accept': 'application/json' } });
      let d = null; try { d = await r.json(); } catch (e) {}
      if (d && d.status === 1 && d.product) return { p: d.product, db };
      if (r.status === 404 || (d && d.status === 0)) return { nic: true };
      return { chyba: true };
    } catch (e) { return { chyba: true }; }
  }));
  const hit = vys.find(v => v.p);
  if (hit) return eanNormalizuj(ean, hit.p, hit.db.jm);
  //  Když všechny databáze selhaly, NEukládat „nenalezeno" – jen dočasný výpadek.
  if (vys.every(v => v.chyba)) return null;
  return { ean, stav: 'nenalezeno', kdy: Date.now() };
}

// ── S24 (v11.23, Milan: „název v němčině, Mapa ukázala Mandle místo čokolády") ──
//  Jednou za komunitu (při prvním dotazu na kód) se AI zeptá na:
//   • ČESKÝ název výrobku, když ho databáze nemá (nazevCs),
//   • OBECNÝ NÁZEV z taxonomie FinanceFlow (obecnyId) – podle něj se výrobek
//     zařadí v Mapě položek i statistikách místo hádání ze zkratky na účtence.
//  Taxonomii čte z webu appky (data/taxonomie.json), drží ji v paměti workeru.
let _eanTax = null;
const eanTaxKlic = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 60);
async function eanTaxonomie() {
  if (_eanTax) return _eanTax;
  const r = await fetch('https://financeflow.cz/data/taxonomie.json?v=ean');
  const T = await r.json();
  const radky = [], nazvy = {};
  (T.oblasti || []).forEach(o => (o.podkategorie || []).forEach(pk => {
    const n = (pk.nazvy || []).map(x => typeof x === 'string' ? x : x.n);
    n.forEach(x => { nazvy[eanTaxKlic(x)] = x; });
    radky.push(`${pk.nazev}: ${n.join(', ')}`);
  }));
  _eanTax = { seznam: radky.join('\n'), nazvy };
  return _eanTax;
}
//  v12.99 (S31, Milan: „došel mi API kredit – co tak polyká?“): AI se ptala znovu při KAŽDÉ obnově karty, když
//  výrobek neměl zařazení (AI ho nenašla nebo neodpověděla). Obnova karty starší verze (kv < 3) přitom u výrobku,
//  který Open Food Facts nezná, běžela při každém spuštění appky. Nově: AI nejvýš 1× za 30 dní na kód
//  (aiKdy = úspěch, aiPokus = neúspěšný pokus). Čistá funkce (testy).
const EAN_AI_ZNOVU = 30 * 86400000;
function eanAiZkusit(p, ted) {
  if (!p || p.stav !== 'nalezeno') return false;
  if (p.aiKdy && p.obecnyId && (p.nazevCs || p.nazevCesky)) return false;   // vše doplněno
  const posledni = Math.max(p.aiKdy || 0, p.aiPokus || 0);
  return !posledni || (ted || Date.now()) - posledni > EAN_AI_ZNOVU;
}
async function eanObohat(env, prod, uid) {
  if (!env.ANTHROPIC_API_KEY || !prod || prod.stav !== 'nalezeno') return prod;
  const pokus = Object.assign({}, prod, { aiPokus: Date.now() });   // neúspěch → příště až za 30 dní
  const tax = await eanTaxonomie();
  const popis = [`Název: ${prod.nazev || '?'}`, prod.nazvyJine && prod.nazvyJine.length ? `Další názvy: ${prod.nazvyJine.join(' | ')}` : '',
    prod.znacka ? `Značka: ${prod.znacka}` : '', prod.kategorie ? `Kategorie (Open Food Facts): ${prod.kategorie.join(', ')}` : '',
    prod.mnozstvi ? `Balení: ${prod.mnozstvi.hodnota} ${prod.mnozstvi.jednotka}` : ''].filter(Boolean).join('\n');
  //  v13.00: měsíční limit ean_ai na uživatele (dřív bez limitu). Vyčerpáno → výrobek bez AI, bez aiPokus (zkusí se příští měsíc).
  if (uid) { const q = await checkAndIncrementQuota(uid, 'ean_ai', env); if (!q.ok) return prod; }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    //  v13.00: seznam názvů (~6 000 tokenů, u všech výrobků stejný) jde do cache – další volání do 5 minut ho platí za 10 %
    body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 300,
      system: [{ type: 'text', cache_control: { type: 'ephemeral' }, text: `Pomáháš české aplikaci na osobní finance zařadit výrobek z čárového kódu.
1) "nazev_cs": krátký ČESKÝ název výrobku, jak by byl na českém obalu (přelož z jiného jazyka; bez gramáže, např. „Mléčná čokoláda s různými náplněmi“). Značka se zobrazuje zvlášť – do názvu ji dej, jen když bez ní název výrobek nevystihne.
2) "obecny": JEDEN obecný název PŘESNĚ z tohoto seznamu (řádek = podkategorie: názvy), nejbližší podle toho, CO výrobek je (ne podle přísady – mléčná čokoláda s mandlemi je čokoláda, ne mandle). Když nic nesedí, "".
${tax.seznam}
Odpověz POUZE JSON: {"nazev_cs":"...","obecny":"..."}` }],
      messages: [{ role: 'user', content: popis }] }),
  });
  if (!r.ok) return pokus;
  const d = await r.json();
  if (uid) { try { await recordTokens(uid, 'ean_ai', d.usage, env); } catch (e) {} }   // v12.99: dřív se neměřilo vůbec
  const text = (d.content || []).map(c => c.text || '').join('');
  let j = null; try { j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) {}
  if (!j) return pokus;
  const o = Object.assign({}, prod, { aiKdy: Date.now() });
  if (!prod.nazevCesky && j.nazev_cs && !prod.nazevCs) { o.nazevCs = eanStr(j.nazev_cs, 100); o.nazevCsZdroj = 'ai'; }
  const k = eanTaxKlic(j.obecny);
  if (k && tax.nazvy[k] && !prod.obecnyId) { o.obecnyId = k; o.obecny = tax.nazvy[k]; }   // v11.61: zařazení se nepřepisuje
  return o;
}

//  S25 (v11.61, ADR-207, Milan: „nechci, aby se cokoliv přepisovalo kvůli stažení dat z Open Food
//  Facts – stará data zůstanou, bude možná ruční úprava, ale ne přepis“). Obnova po 90 dnech už
//  záznam NESTAVÍ znovu: základem je uložená karta a Open Food Facts do ní jen doplňuje.
//   • EAN_OFF_AKTUALIZOVAT – údaje, které sami neověříme (Nutri-Score, alergeny, éčka, jejich
//     vlastní název…): smí je obnovit, pokud je nikdo neupravil ručně.
//   • EAN_OFF_DOPLNIT – značka, gramáž, výrobce, živiny, složení…: jen do prázdného políčka.
//   • všechno ostatní (české názvy, zařazení, ruční živiny, dovozce…) Open Food Facts nemění nikdy.
//  Co upravil člověk, je zamčené (p.rucne[pole] = kdy); hodnotu z Open Food Facts si karta
//  pamatuje vedle (p.offPuvodni[pole]), aby šla ukázat „Open Food Facts uvádí: …“.
//  U karty založené lidmi (ručně / z fotky) se v p.zOff značí políčka doplněná z Open Food Facts.
//  v12.86: + palma, slozky (analýza složení z Open Food Facts – sami je neověřujeme)
const EAN_OFF_AKTUALIZOVAT = ['nazev', 'nazevCesky', 'nazvyJine', 'nutriscore', 'ekoskore', 'nova', 'alergeny', 'aditiva', 'stitky', 'kategorie', 'foto', 'fotoVelka', 'jazyk', 'palma', 'slozky'];
const EAN_OFF_DOPLNIT = ['znacka', 'mnozstvi', 'vyrobce', 'puvod', 'zeme', 'obal', 'nutrice', 'slozeni', 'slozeniCesky', 'obecny', 'konkretni', 'coicop'];
const EAN_LIDSKY_ZDROJ = ['zadáno ručně', 'fotka obalu'];
const eanPrazdne = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
function eanSlouc(stary, novy, ted) {
  ted = ted || Date.now();
  if (!stary || stary.stav !== 'nalezeno') return novy;                       // první načtení
  //  v12.99: + kv – obnova proběhla (OFF nemá co doplnit); bez toho appka kartu posílala znovu při každém spuštění
  if (!novy || novy.stav !== 'nalezeno') return Object.assign({}, stary, { kdy: ted, kv: Math.max(stary.kv || 0, 3) });   // Open Food Facts kód nezná / smazal → karta zůstane
  const o = Object.assign({}, stary, { kdy: ted, kv: Math.max(stary.kv || 0, novy.kv || 0) });
  const rucne = stary.rucne || {};
  const lidska = EAN_LIDSKY_ZDROJ.includes(stary.zdroj);
  const off = Object.assign({}, stary.offPuvodni || {}), zOff = Object.assign({}, stary.zOff || {});
  const zapis = k => { o[k] = novy[k]; if (lidska) zOff[k] = 1; };
  EAN_OFF_AKTUALIZOVAT.concat(EAN_OFF_DOPLNIT).forEach(k => {
    if (eanPrazdne(novy[k])) return;
    if (rucne[k]) { off[k] = novy[k]; return; }                                // zamčeno člověkem
    //  Název karty založené lidmi je jejich (ruční karta, fotka obalu) – jen do prázdného.
    const jenDoplnit = EAN_OFF_DOPLNIT.includes(k) || (lidska && (k === 'nazev' || k === 'nazevCesky'));
    if (jenDoplnit) { if (eanPrazdne(o[k])) zapis(k); return; }
    zapis(k);
  });
  if (Object.keys(off).length) o.offPuvodni = off;
  if (Object.keys(zOff).length) o.zOff = zOff;
  if (lidska) { o.offZdroj = novy.zdroj; o.offKdy = ted; }
  return o;
}

//  Ruční úprava jednoho políčka karty pro všechny (ADR-206: bez schválení – admin schvaluje jen
//  novou kartu a změnu názvu; názvy jdou dál přes akci 'nazev'). Políčko se zamkne proti obnově
//  z Open Food Facts. Kdo co změnil: community/eanUpravyLog/{ean}/{uid}/{pole} (jen pro admina).
const EAN_POLE_RUCNE = { znacka: 60, vyrobce: 100, dovozce: 120, mnozstvi: 20, konkretni: 80, puvod: 80,
  obal: 120, zeme: 160, alergeny: 200, nutriscore: 1, slozeni: 1500 };
const EAN_POLE_SEZNAM = ['obal', 'zeme', 'alergeny'];
function eanPoleHodnota(pole, h) {
  const t = eanStr(h, EAN_POLE_RUCNE[pole]).replace(/\s+/g, ' ').trim();
  if (!t) return { prazdne: true };
  if (pole === 'nutriscore') return /^[a-e]$/i.test(t) ? { v: t.toLowerCase() } : { chyba: 'Nutri-Score je písmeno A až E.' };
  if (pole === 'mnozstvi') { const m = eanMnozstvi({ quantity: t.replace(',', '.') }); return m ? { v: m } : { chyba: 'Napiš balení s jednotkou, např. 150 g nebo 0,5 l.' }; }
  if (EAN_POLE_SEZNAM.includes(pole)) { const s = t.split(/\s*[,;]\s*/).map(x => x.trim()).filter(Boolean).slice(0, 15); return s.length ? { v: s } : { prazdne: true }; }
  if (t.length < 2) return { chyba: 'Příliš krátké.' };
  return { v: t };
}
async function eanAkcePole(uid, ean, body, env, cors) {
  const pole = String(body.pole || '');
  if (!EAN_POLE_RUCNE[pole]) return json({ error: 'Tohle políčko se takhle upravit nedá.' }, 400, cors);
  const h = eanPoleHodnota(pole, body.hodnota);
  if (h.chyba) return json({ error: h.chyba }, 400, cors);
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const url = `${DB}/community/eanProdukty/${ean}.json?auth=${S}`;
  let p = null; try { p = await (await fetch(url)).json(); } catch (e) {}
  if (!p || p.stav !== 'nalezeno') return json({ error: 'Výrobek ještě nemá kartu – nejdřív ji založ (název).' }, 400, cors);
  const kl = pole === 'slozeni' ? 'slozeniObal' : pole;   // složení opsané z obalu má vlastní pole
  const stara = p[kl] == null ? null : p[kl];
  //  hodnota z Open Food Facts se neztratí – karta ji ukáže jako „Open Food Facts uvádí“
  const zOffDosud = !(p.rucne || {})[kl] && EAN_OFF_AKTUALIZOVAT.concat(EAN_OFF_DOPLNIT).includes(kl)
    && (!EAN_LIDSKY_ZDROJ.includes(p.zdroj) || !!(p.zOff || {})[kl]);
  if (stara != null && zOffDosud) p.offPuvodni = Object.assign({}, p.offPuvodni || {}, { [kl]: stara });
  p.rucne = Object.assign({}, p.rucne || {}, { [kl]: Date.now() });
  if (h.prazdne) delete p[kl]; else p[kl] = h.v;
  if (p.zOff) { delete p.zOff[kl]; if (!Object.keys(p.zOff).length) delete p.zOff; }
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
  try { await fetch(`${DB}/community/eanUpravyLog/${ean}/${uid}/${kl}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kdy: Date.now(), stara: stara == null ? '' : stara, nova: h.prazdne ? '' : h.v }) }); } catch (e) {}
  return json({ ok: true, ean, produkt: p }, 200, cors);
}

//  Návrh českého názvu od uživatele. Jeho vlastní název (users/{uid}/eanNazvy)
//  platí hned pro něj; do komunity jde jako anonymní návrh s počtem – admin ho
//  v Mapě položek schválí. Každý uživatel se započítá jednou.
//  S25 (Milan): oprava chybného přiřazení – uživatel odebere kód od zkratky.
//  Ubere JEHO potvrzení spojení „obchod + zkratka → kód“ (jen když ho opravdu dal).
async function eanAkceOdebrat(uid, ean, body, env, cors) {
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); return r.ok ? r.json() : null; };
  const put = (p, v) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
  const del = p => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'DELETE' });
  const klic = String(body.klic || '');
  if (!/^[a-z0-9_,-]{3,150}$/.test(klic)) return json({ error: 'Neplatná položka' }, 400, cors);
  const moje = await get(`users/${uid}/eanAliasy/${klic}`);
  //  v13.25: hlas může být i u dalšího druhu (moje.dalsi)
  const dalsi = Object.assign({}, (moje && moje.dalsi) || {});
  if (!moje || (moje.ean !== ean && !dalsi[ean])) return json({ ok: true, odebrano: false }, 200, cors);
  const stary = await get(`community/eanAliasy/${ean}/${klic}`);
  if (stary && stary.pocet > 1) {
    await fetch(`${DB}/community/eanAliasy/${ean}/${klic}.json?auth=${S}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pocet: stary.pocet - 1 }) });
    await put(`community/eanPodleNazvu/${klic}/${ean}`, stary.pocet - 1);
  } else {
    await del(`community/eanAliasy/${ean}/${klic}`);
    await del(`community/eanPodleNazvu/${klic}/${ean}`);
  }
  //  zbylé druhy si svůj hlas nechávají; odebral-li se hlavní, nastoupí nejstarší další
  delete dalsi[ean];
  const hlavni = moje.ean !== ean ? moje.ean : Object.keys(dalsi).sort((a, b) => dalsi[a] - dalsi[b])[0];
  if (hlavni) { delete dalsi[hlavni]; await put(`users/${uid}/eanAliasy/${klic}`, eanMujAlias(hlavni, dalsi)); }
  else await del(`users/${uid}/eanAliasy/${klic}`);
  return json({ ok: true, odebrano: true }, 200, cors);
}

//  v13.25 (Milan: „pro komunitu by to mělo znamenat stav počítadla +1, +2…“): JEDNA ZKRATKA, VÍC DRUHŮ
//  (jogurt jahoda / mango). Každý druh má v community/eanPodleNazvu/{klic}/{ean} vlastní počítadlo a každý
//  uživatel ho zvedne nejvýš jednou. Kde už hlasoval: users/{uid}/eanAliasy/{klic} = {ean, kdy, dalsi:{ean: kdy}}.
//  Na rozdíl od potvrdit (oprava: starý kód −1, nový +1) se tady ostatním druhům nic neubírá.
function eanMujAlias(ean, dalsi, kdy) {
  const o = { ean, kdy: kdy || Date.now() };
  if (dalsi && Object.keys(dalsi).length) o.dalsi = dalsi;
  return o;
}
async function eanAkceDruh(uid, ean, body, env, cors) {
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); if (!r.ok) throw new Error('db ' + r.status); return r.json(); };
  const put = (p, v) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
  const klic = String(body.klic || '');
  if (!/^[a-z0-9_,-]{3,150}$/.test(klic)) return json({ error: 'Neplatná položka' }, 400, cors);
  const moje = await get(`users/${uid}/eanAliasy/${klic}`);
  const byl = await get(`community/eanAliasy/${ean}/${klic}`);
  const dosud = (byl && byl.pocet) || 0;
  const dalsi = Object.assign({}, (moje && moje.dalsi) || {});
  if (moje && (moje.ean === ean || dalsi[ean])) return json({ ok: true, zapocteno: false, alias: { pocet: dosud } }, 200, cors);
  if (Object.keys(dalsi).length >= 30) return json({ error: 'Příliš mnoho druhů u jedné zkratky' }, 400, cors);
  await put(`community/eanAliasy/${ean}/${klic}`, { obchod: eanStr(body.obchod, 40), raw: eanStr(body.raw, 80), pocet: dosud + 1, kdy: Date.now() });
  await put(`community/eanPodleNazvu/${klic}/${ean}`, dosud + 1);
  if (moje && moje.ean) dalsi[ean] = Date.now();
  await put(`users/${uid}/eanAliasy/${klic}`, moje && moje.ean ? eanMujAlias(moje.ean, dalsi, moje.kdy) : eanMujAlias(ean, dalsi));
  return json({ ok: true, zapocteno: true, alias: { pocet: dosud + 1 } }, 200, cors);
}

async function eanAkceNazev(uid, ean, body, env, cors) {
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); return r.ok ? r.json() : null; };
  const put = (p, v) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
  const nazev = eanStr(body.nazev, 100).replace(/\s+/g, ' ').trim();
  const moje = await get(`users/${uid}/eanNazvy/${ean}`);
  const zrusit = async () => { if (moje && moje.klic) { const st = await get(`community/eanNavrhyNazvu/${ean}/${moje.klic}`);
    if (st) await put(`community/eanNavrhyNazvu/${ean}/${moje.klic}`, st.pocet > 1 ? { nazev: st.nazev, pocet: st.pocet - 1 } : null); } };
  if (!nazev) { await zrusit(); await put(`users/${uid}/eanNazvy/${ean}`, null); return json({ ok: true, nazev: '' }, 200, cors); }
  if (nazev.length < 2) return json({ error: 'Název je příliš krátký' }, 400, cors);
  const klic = eanTaxKlic(nazev).replace(/ /g, '_').slice(0, 60);
  if (!klic) return json({ error: 'Neplatný název' }, 400, cors);
  let pocet = 1;
  if (!moje || moje.klic !== klic) {
    await zrusit();
    const st = await get(`community/eanNavrhyNazvu/${ean}/${klic}`);
    pocet = ((st && st.pocet) || 0) + 1;
    await put(`community/eanNavrhyNazvu/${ean}/${klic}`, { nazev, pocet });
  }
  await put(`users/${uid}/eanNazvy/${ean}`, { nazev, klic, kdy: Date.now() });
  return json({ ok: true, nazev, pocet }, 200, cors);
}

//  Fotka obalu (název, značka, gramáž, zařazení) nebo tabulky živin z českého
//  obalu. Fotka se NIKDE neukládá – AI ji jen přečte, uloží se výsledná data.
//  Limit ean_foto (Free 3 měsíčně).
//  S25 (v11.57, Milan: „název na přední straně a na českém popisku se u zahraničních výrobků
//  liší“): druh 'popisek' = český popisek (nálepka/etiketa dovozce) → nazevPopisek (+ složení, dovozce).
async function eanAkceFoto(uid, ean, body, env, cors) {
  const druh = body.druh === 'ziviny' ? 'ziviny' : body.druh === 'popisek' ? 'popisek' : 'obal';
  const obr = String(body.obrazek || '');
  if (!/^[A-Za-z0-9+/=]{100,}$/.test(obr) || obr.length > 2800000) return json({ error: 'Fotka chybí nebo je příliš velká' }, 400, cors);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI není nastavená' }, 500, cors);
  const q = await checkAndIncrementQuota(uid, 'ean_foto', env);
  if (!q.ok) return json({ error: q.limit === 0 ? '💎 Čtení fotky přes AI je součástí Premium – údaje zadej ručně.' : `Měsíční limit fotek výrobků je vyčerpán (${q.used}/${q.limit}).`,
    used: q.used, limit: q.limit, premium: q.limit === 0 }, 429, cors);   // v13.01: Free 0 – error (appka ukazuje d.error)
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  let zadani;
  let system;   // v13.00: seznam názvů v system s cache (jako u zařazení z čárového kódu)
  if (druh === 'obal') {
    const tax = await eanTaxonomie();
    system = [{ type: 'text', cache_control: { type: 'ephemeral' }, text: `Seznam obecných názvů výrobků (podkategorie: názvy):\n${tax.seznam}` }];
    zadani = `Na fotce je přední strana obalu výrobku. Vrať POUZE JSON:
{"nazev_cs":"krátký český název výrobku jak na českém obalu, bez gramáže (značku jen když bez ní název nic neřekne)","nazev_obal":"název tak, jak je na obalu","znacka":"","mnozstvi":"např. 100 g nebo 0,5 l","obecny":"JEDEN název přesně ze seznamu v systémovém zadání podle toho, CO výrobek je, nebo \"\""}`;
  } else if (druh === 'popisek') {
    zadani = `Na fotce je český popisek výrobku (nálepka nebo etiketa s údaji v češtině, typicky u dovezeného zboží). Vrať POUZE JSON:
{"nazev_cs":"název výrobku přesně tak, jak je napsaný na českém popisku, bez gramáže","slozeni_cs":"složení česky, pokud je na fotce, jinak \"\"","dovozce":"dovozce nebo distributor pro ČR, pokud je uveden, jinak \"\""}`;
  } else {
    zadani = `Na fotce je tabulka výživových údajů z obalu. Přečti hodnoty NA 100 g (nebo 100 ml). Vrať POUZE JSON s čísly (desetinná tečka), chybějící hodnotu vynech:
{"kcal":0,"tuky":0,"nasycene":0,"sacharidy":0,"cukry":0,"vlaknina":0,"bilkoviny":0,"sul":0,"slozeni_cs":"složení, pokud je na fotce česky, jinak \"\""}`;
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 700, ...(system ? { system } : {}), messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: obr } }, { type: 'text', text: zadani }] }] }),
  });
  if (!r.ok) return json({ error: 'AI teď neodpovídá' }, 502, cors);
  const d = await r.json();
  try { await recordTokens(uid, 'ean_foto', d.usage, env); } catch (e) {}   // v12.99: dřív se tokeny fotky obalu neměřily
  const text = (d.content || []).map(c => c.text || '').join('');
  let j = null; try { j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) {}
  if (!j) return json({ error: 'Z fotky se nepodařilo nic přečíst – zkus ostřejší fotku.' }, 422, cors);
  const url = `${DB}/community/eanProdukty/${ean}.json?auth=${S}`;
  let p = null; try { p = await (await fetch(url)).json(); } catch (e) {}
  if (druh === 'obal') {
    const tax = await eanTaxonomie();
    const k = eanTaxKlic(j.obecny);
    const m = eanMnozstvi({ quantity: String(j.mnozstvi || '') });
    if (!p || p.stav !== 'nalezeno') {
      p = { ean, stav: 'nalezeno', zdroj: 'fotka obalu', kdy: Date.now(), nazev: eanStr(j.nazev_obal || j.nazev_cs, 100), nazevCesky: false,
            nazevCs: eanStr(j.nazev_cs, 100), nazevCsZdroj: 'foto', aiKdy: Date.now() };
      if (j.znacka) p.znacka = eanStr(j.znacka, 60);
      if (m) p.mnozstvi = m;
    } else {
      if (!p.nazevCesky && !p.nazevCs && j.nazev_cs) { p.nazevCs = eanStr(j.nazev_cs, 100); p.nazevCsZdroj = 'foto'; }
      //  v11.61 (ADR-207): údaj z fotky obalu je od člověka → zamčený proti Open Food Facts
      if (!p.znacka && j.znacka) { p.znacka = eanStr(j.znacka, 60); p.rucne = Object.assign({}, p.rucne || {}, { znacka: Date.now() }); }
      if (!p.mnozstvi && m) { p.mnozstvi = m; p.rucne = Object.assign({}, p.rucne || {}, { mnozstvi: Date.now() }); }
    }
    if (k && tax.nazvy[k] && !p.obecnyId) { p.obecnyId = k; p.obecny = tax.nazvy[k]; }
    if (j.nazev_obal) p.nazevObal = eanStr(j.nazev_obal, 100);   // S25: název přesně jak je na obalu – samostatné pole
  } else if (druh === 'popisek') {
    if (!j.nazev_cs) return json({ error: 'Na fotce jsem nenašel český název – vyfoť český popisek zblízka a ostře.' }, 422, cors);
    p = p || { ean, stav: 'nalezeno', zdroj: 'fotka obalu', kdy: Date.now(), nazev: eanStr(j.nazev_cs, 100), nazevCesky: false };
    p.nazevPopisek = eanStr(j.nazev_cs, 100);
    if (!p.nazevCesky && !p.nazevCs) { p.nazevCs = p.nazevPopisek; p.nazevCsZdroj = 'foto'; }
    if (j.slozeni_cs && !p.slozeniObal) p.slozeniObal = eanStr(j.slozeni_cs, 1500);
    if (j.dovozce) p.dovozce = eanStr(j.dovozce, 100);
  } else {
    const n = {};
    ['kcal', 'tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'bilkoviny', 'sul'].forEach(x => { const v = parseFloat(j[x]); if (isFinite(v) && v >= 0 && v < 1000) n[x] = Math.round(v * 10) / 10; });
    if (!Object.keys(n).length) return json({ error: 'V tabulce jsem nenašel hodnoty – vyfoť ji zblízka a rovně.' }, 422, cors);
    p = p || { ean, stav: 'nalezeno', zdroj: 'fotka obalu', kdy: Date.now() };
    if (p.nutriceObal) p.nutricePredchozi = p.nutriceObal;   // S25 v11.43: záloha předchozích hodnot
    p.nutriceObal = Object.assign(n, { kdy: Date.now() });
    if (j.slozeni_cs) p.slozeniObal = eanStr(j.slozeni_cs, 1500);
  }
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
  return json({ ok: true, ean, produkt: p, zbyva: q.limit != null ? Math.max(0, q.limit - q.used) : null }, 200, cors);
}

//  S25 (v11.43, Milan): ruční zadání / oprava živin z obalu (bez AI, bez limitu fotek).
//  Kontrola jako v aplikaci: čísla 0–100 g (energie ≤ 900 kcal), „z toho“ ≤ celkem,
//  součet gramů ≤ 100. Nesoulad energie s živinami appka hlásí a uživatel potvrdí –
//  worker ho jen poznačí (nesedi). Předchozí hodnoty se zálohují (nutricePredchozi)
//  a do community/eanZivinyLog/{ean}/{uid} se zapíše, kdo naposledy měnil (pro admina).
const EAN_ZIVINY_KLICE = ['kcal', 'tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'bilkoviny', 'sul'];
function eanZivinyOver(h) {
  const n = {};
  for (const k of EAN_ZIVINY_KLICE) {
    if (h == null || h[k] == null || h[k] === '') continue;
    const v = Number(h[k]);
    if (!isFinite(v) || v < 0 || v > (k === 'kcal' ? 900 : 100)) return { chyba: 'Neplatná hodnota: ' + k };
    n[k] = Math.round(v * 10) / 10;
  }
  if (Object.keys(n).length < 2) return { chyba: 'Vyplň aspoň energii a jednu živinu.' };
  if (n.nasycene != null && n.tuky != null && n.nasycene > n.tuky + 0.05) return { chyba: 'Nasycené tuky nemůžou být víc než tuky celkem.' };
  if (n.cukry != null && n.sacharidy != null && n.cukry > n.sacharidy + 0.05) return { chyba: 'Cukry nemůžou být víc než sacharidy celkem.' };
  if (['tuky', 'sacharidy', 'vlaknina', 'bilkoviny', 'sul'].reduce((a, k) => a + (n[k] || 0), 0) > 101) return { chyba: 'Součet živin je víc než 100 g.' };
  let nesedi = false;
  if (n.kcal != null && n.tuky != null && n.sacharidy != null && n.bilkoviny != null) {
    const v = 9 * n.tuky + 4 * n.sacharidy + 4 * n.bilkoviny + 2 * (n.vlaknina || 0);
    nesedi = Math.abs(n.kcal - v) > Math.max(20, v * 0.15);
  }
  return { n, nesedi };
}
async function eanAkceZiviny(uid, ean, body, env, cors) {
  const o = eanZivinyOver(body.hodnoty);
  if (o.chyba) return json({ error: o.chyba }, 400, cors);
  if (o.nesedi && !body.potvrzeno) return json({ error: 'Energie nesedí s živinami – zkontroluj čísla a potvrď.' }, 400, cors);
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const url = `${DB}/community/eanProdukty/${ean}.json?auth=${S}`;
  let p = null; try { p = await (await fetch(url)).json(); } catch (e) {}
  p = p || { ean, stav: 'nalezeno', zdroj: 'zadáno ručně', kdy: Date.now() };
  if (p.nutriceObal) p.nutricePredchozi = p.nutriceObal;
  const nova = Object.assign({}, o.n, { kdy: Date.now(), zdroj: 'rucne' });
  if (body.na === 'ml') nova.na = 'ml';
  if (o.nesedi) nova.nesedi = true;
  p.nutriceObal = nova;
  const sl = eanStr(body.slozeni, 1500);
  if (sl) p.slozeniObal = sl;
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
  try { await fetch(`${DB}/community/eanZivinyLog/${ean}/${uid}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kdy: Date.now(), hodnoty: nova }) }); } catch (e) {}
  return json({ ok: true, ean, produkt: p }, 200, cors);
}

//  S25 (v11.50, Milan: „samotný EAN k ničemu není – zapiš název nebo založ kartu výrobku“):
//  ruční karta výrobku. Databáze kód nezná → založí se nová karta (zdroj „zadáno ručně“).
//  Databáze ho zná → doplní se jen to, co chybí (český název, značka, gramáž, zařazení);
//  údaje z databáze se nepřepisují. Uživatelův název platí i jako „tvůj název“.
async function eanAkceKarta(uid, ean, body, env, cors) {
  const nazev = eanStr(body.nazev, 100).replace(/\s+/g, ' ').trim();
  if (nazev.length < 2) return json({ error: 'Napiš název výrobku (aspoň 2 znaky).' }, 400, cors);
  const znacka = eanStr(body.znacka, 60).replace(/\s+/g, ' ').trim();
  const m = body.mnozstvi ? eanMnozstvi({ quantity: String(body.mnozstvi) }) : null;
  const tax = await eanTaxonomie();
  const k = body.obecny ? eanTaxKlic(body.obecny) : '';
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const url = `${DB}/community/eanProdukty/${ean}.json?auth=${S}`;
  let p = null; try { p = await (await fetch(url)).json(); } catch (e) {}
  if (!p || p.stav !== 'nalezeno') {
    p = Object.assign({}, p && p.stav !== 'nalezeno' ? {} : p, { ean, stav: 'nalezeno', zdroj: 'zadáno ručně', kdy: Date.now(), kv: 2,
      nazev, nazevCesky: true, rucneKdy: Date.now() });
  } else if (!p.nazevCesky && !p.nazevCs) { p.nazevCs = nazev; p.nazevCsZdroj = 'uzivatel'; }
  //  v11.61 (ADR-207): co zapsal člověk, je zamčené proti obnově z Open Food Facts
  const zamkni = kl => { p.rucne = Object.assign({}, p.rucne || {}, { [kl]: Date.now() }); };
  if (p.zdroj === 'zadáno ručně' && p.rucneKdy && !(p.rucne || {}).nazev) zamkni('nazev');
  if (znacka && !p.znacka) { p.znacka = znacka; zamkni('znacka'); }
  if (m && !p.mnozstvi) { p.mnozstvi = m; zamkni('mnozstvi'); }
  if (k && tax.nazvy[k] && !p.obecnyId) { p.obecnyId = k; p.obecny = tax.nazvy[k]; }
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
  try { await fetch(`${DB}/community/eanKartyLog/${ean}/${uid}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kdy: Date.now(), nazev, znacka, mnozstvi: m || null }) }); } catch (e) {}
  //  i jako uživatelův vlastní název (stejně jako „✎ Opravit český název“)
  try { await eanAkceNazev(uid, ean, { nazev }, env, cors); } catch (e) {}
  return json({ ok: true, ean, produkt: p }, 200, cors);
}

async function handleEan(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const uid = a.uid;
  //  Ochrana před zneužitím: max. EAN_LIMIT_HODINA dotazů za hodinu na uživatele.
  try {
    const cache = caches.default;
    const k = new Request(`https://ff-ratelimit/ean/${uid}/${new Date().toISOString().slice(0, 13)}`);
    const c = await cache.match(k);
    const n = c ? parseInt(await c.text(), 10) || 0 : 0;
    if (n >= EAN_LIMIT_HODINA) return json({ error: 'Příliš mnoho dotazů, zkus to za hodinu.' }, 429, cors);
    await cache.put(k, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
  } catch (e) {}

  let body = {};
  try { body = await request.json(); } catch (e) {}
  const ean = String(body.ean || '').replace(/\D/g, '');
  if (!eanPlatny(ean)) return json({ error: 'Neplatný kód' }, 400, cors);
  if (eanObchodni(ean)) return json({ ok: true, ean, obchodni: true }, 200, cors);
  //  S24 (v11.24): návrh českého názvu a rozpoznání fotky obalu / tabulky živin.
  if (body.akce === 'nazev') return eanAkceNazev(uid, ean, body, env, cors);
  if (body.akce === 'foto') return eanAkceFoto(uid, ean, body, env, cors);
  if (body.akce === 'odebrat') return eanAkceOdebrat(uid, ean, body, env, cors);   // S25
  if (body.akce === 'druh') return eanAkceDruh(uid, ean, body, env, cors);   // S31 v13.25
  if (body.akce === 'ziviny') return eanAkceZiviny(uid, ean, body, env, cors);   // S25 v11.43
  if (body.akce === 'karta') return eanAkceKarta(uid, ean, body, env, cors);   // S25 v11.50
  if (body.akce === 'pole') return eanAkcePole(uid, ean, body, env, cors);     // S25 v11.61 (ADR-207)

  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL;
  const S = env.FIREBASE_DB_SECRET;
  let produkt = null, _eanStary = null;
  try {
    const r = await fetch(`${DB}/community/eanProdukty/${ean}.json?auth=${S}`);
    const ulozeny = r.ok ? await r.json() : null;
    _eanStary = ulozeny;
    if (ulozeny && ulozeny.kdy) {
      const platnost = ulozeny.stav === 'nalezeno' ? EAN_PLATNOST_OK : EAN_PLATNOST_NIC;
      //  S25: výrobek uložený před rozšířením karty (bez kv ≥ 2) se jednou obnoví – doplní
      //  výrobce, původ, země, obal a jazyk. Karta se při tom sloučí, nic se nepřepíše (eanSlouc, ADR-207).
      //  v12.86: kv 3 = palmový olej + normalizované složky → starší karta se při příštím dotazu jednou obnoví
      const stareSchema = ulozeny.stav === 'nalezeno' && !(ulozeny.kv >= 3);
      if (Date.now() - ulozeny.kdy < platnost && !stareSchema) produkt = ulozeny;
    }
  } catch (e) {}
  //  Výrobek uložený před v11.23 ještě nemá český název ani zařazení → doplnit jednou.
  if (produkt && produkt.stav === 'nalezeno' && !produkt.aiKdy && eanAiZkusit(produkt)) {
    try {
      const doplneny = await eanObohat(env, produkt, uid);
      if (doplneny.aiKdy || doplneny.aiPokus) { produkt = doplneny;
        await fetch(`${DB}/community/eanProdukty/${ean}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(produkt) }); }
    } catch (e) {}
  }
  if (!produkt) {
    produkt = await eanZDatabazi(ean);
    if (!produkt && _eanStary && _eanStary.stav === 'nalezeno') produkt = _eanStary;   // S25: obnova selhala → stará data
    //  S25 (v11.61, ADR-207): uložená karta je základ, Open Food Facts jen doplňuje (eanSlouc).
    //  Karta, kterou databáze nezná, ale založili ji lidé, zůstane, jak je (nikdy „nenalezeno“).
    else if (produkt) produkt = eanSlouc(_eanStary, produkt);
    if (!produkt) return json({ error: 'Databáze výrobků teď neodpovídají, zkus to za chvíli.' }, 502, cors);
    //  S24 (v11.23): český název + obecný název z taxonomie – jen když něco chybí (AI stojí peníze
    //  a zařazení od admina/AI se už nemění)
    if (eanAiZkusit(produkt)) {   // v12.99: dřív při každé obnově, když chybělo zařazení
      try { produkt = await eanObohat(env, produkt, uid); } catch (e) {}
    }
    try {
      await fetch(`${DB}/community/eanProdukty/${ean}.json?auth=${S}`,
        { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(produkt) });
    } catch (e) {}
  }

  //  Přiřazení kódu k položce účtenky (TODO-308).
  let alias = null;
  const klic = String(body.klic || '');
  if (body.potvrdit && /^[a-z0-9_,-]{3,150}$/.test(klic)) {
    try {
      const mojeUrl = `${DB}/users/${uid}/eanAliasy/${klic}.json?auth=${S}`;
      const moje = await (await fetch(mojeUrl)).json();
      const aliasUrl = `${DB}/community/eanAliasy/${ean}/${klic}.json?auth=${S}`;
      const byl = await (await fetch(aliasUrl)).json();
      //  v13.25: další druhy (moje.dalsi) si hlas nechávají; byl-li tenhle kód dosud dalším druhem, hlas už má
      const dalsi = Object.assign({}, (moje && moje.dalsi) || {});
      const novy = !moje || (moje.ean !== ean && !dalsi[ean]);
      delete dalsi[ean];
      const pocet = ((byl && byl.pocet) || 0) + (novy ? 1 : 0);
      alias = {
        obchod: eanStr(body.obchod, 40), raw: eanStr(body.raw, 80),
        pocet: Math.max(pocet, 1), kdy: Date.now(),
      };
      await fetch(aliasUrl, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(alias) });
      await fetch(`${DB}/community/eanPodleNazvu/${klic}/${ean}.json?auth=${S}`,
        { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(alias.pocet) });
      //  Uživatel přeřadil zkratku na jiný kód → u starého kódu ubrat jeho potvrzení.
      if (moje && moje.ean && moje.ean !== ean && eanPlatny(moje.ean)) {
        const staryUrl = `${DB}/community/eanAliasy/${moje.ean}/${klic}.json?auth=${S}`;
        const stary = await (await fetch(staryUrl)).json();
        if (stary && stary.pocet > 1) {
          await fetch(staryUrl, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pocet: stary.pocet - 1 }) });
          await fetch(`${DB}/community/eanPodleNazvu/${klic}/${moje.ean}.json?auth=${S}`,
            { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stary.pocet - 1) });
        } else if (stary) {
          await fetch(staryUrl, { method: 'DELETE' });
          await fetch(`${DB}/community/eanPodleNazvu/${klic}/${moje.ean}.json?auth=${S}`, { method: 'DELETE' });
        }
      }
      await fetch(mojeUrl, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eanMujAlias(ean, dalsi)) });
    } catch (e) { alias = null; }
  }
  return json({ ok: true, ean, produkt, alias }, 200, cors);
}

// ══════════════════════════════════════════════════════
//  S24 (Milan, varianta B): AI ZAŘAZENÍ VLASTNÍCH KATEGORIÍ DO COICOP
//  POST /coicop  (Firebase token)
//   {akce:'navrh', nazvy:[{nazev, rodic?}]}  → [{klic, coicop, skupina, stav}]
//   {akce:'hlas',  klic, coicop}             → anonymní hlas (potvrzení / změna)
//
//  • Každý název se ptá AI jen JEDNOU za celou komunitu – odpověď leží
//    v community/coicopNavrhy/{klic} (klic = normalizovaný název).
//  • Schválení adminem (…/schvaleno) má přednost před návrhem AI.
//  • Hlasy a počty uživatelů jsou BEZ uid; každý uživatel se započítá
//    jednou – jeho záznam je v users/{uid}/coicopHlasy/{klic}.
//  • Klient do komunity nezapisuje (pravidla: jen admin a worker).
// ══════════════════════════════════════════════════════
function coicopKlic(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
}
const COICOP_ODDILY = '1 Potraviny a nealkoholické nápoje; 2 Alkoholické nápoje a tabák; 3 Odívání a obuv; 4 Bydlení, voda, energie, paliva; 5 Vybavení domácnosti a běžná údržba; 6 Zdraví; 7 Doprava; 8 Informace a komunikace (telefon, internet, pošta); 9 Rekreace, sport a kultura (vč. mazlíčků, zahrady, knih, dovolených); 10 Vzdělávání; 11 Stravování a ubytování (restaurace, kavárny, hotely); 12 Pojištění a finanční služby; 13 Osobní péče a ostatní zboží a služby; 0 = není spotřební výdaj (příjem, přesun, splátka jistiny, investice, spoření, daně)';

async function coicopAiDotaz(env, polozky, uid) {
  const seznam = polozky.map((p, i) => `${i}. „${p.nazev}"${p.rodic ? ` (podkategorie v „${p.rodic}")` : ''}`).join('\n');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6', max_tokens: 1200,
      system: `Zařazuješ názvy rozpočtových kategorií české osobní finanční aplikace do oddílů COICOP 2018 (klasifikace spotřeby ČSÚ).
Oddíly: ${COICOP_ODDILY}.
Vrať POUZE JSON pole bez dalšího textu: [{"i":0,"coicop":11,"skupina":"11.1"}]. "skupina" je dvouúrovňový kód (např. "07.2") nebo "" když si nejsi jistý. Když název nedává smysl, dej coicop 13.`,
      messages: [{ role: 'user', content: seznam }],
    }),
  });
  if (!r.ok) throw new Error('AI ' + r.status);
  const d = await r.json();
  if (uid) { try { await recordTokens(uid, 'coicop', d.usage, env); } catch (e) {} }   // v12.99: měření
  const text = (d.content || []).map(c => c.text || '').join('').replace(/```json|```/g, '').trim();
  const pole = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
  return pole;
}

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.47, TODO-317 F3, Milan): AI KOMENTÁŘ MĚSÍČNÍHO REPORTU
//  Appka pošle PŘEDPOČÍTANÁ čísla reportu (žádné transakce, jména ani e-mail). Claude
//  napíše shrnutí, hodnocení, 3 postřehy, 2–3 doporučení a komentář k výhledu.
//  AI čísla NEPOČÍTÁ – každé číslo v textu se ověří proti podkladům; text s číslem,
//  které v podkladech není, se zahodí a appka ukáže text spočítaný pravidly.
//  Jen Premium/trial (kvóta report_ai). Výsledek se uloží do users/{uid}/reportAI/{RRRR-MM}
//  s otiskem podkladů – dokud se čísla nezmění, další otevření nic nestojí.
// ══════════════════════════════════════════════════════════════════════
const REPORT_AI_ZNAMKY = ['výborný', 'dobrý', 'průměrný', 'slabý', 'špatný'];
//  Všechna čísla z podkladů (i z textů – „Mléko 1,5 %“) → seznam povolených hodnot.
//  v12.49 (audit S29 A3): hodnoty se navíc třídí na PROCENTA (klíč končí „Pct“, v textu „%“) a OSTATNÍ (částky,
//  počty). Dřív prošlo „Míra úspor 87 %“, protože 87 byl počet transakcí.
function reportAIPovolena(data) {
  const out = /** @type {any} */ ([]); out.pct = []; out.ost = [];
  const pridej = (v, pct) => { out.push(v); (pct ? out.pct : out.ost).push(v); };
  const projdi = (v, pct) => {
    if (typeof v === 'number' && isFinite(v)) pridej(Math.abs(v), pct);
    else if (typeof v === 'string') reportAICisla(v).forEach(c => pridej(c.v, c.pct));
    else if (Array.isArray(v)) v.forEach(x => projdi(x, pct));
    else if (v && typeof v === 'object') Object.keys(v).forEach(k => projdi(v[k], /Pct$/.test(k)));
  };
  projdi(data, false);
  return out;
}
//  Čísla v českém textu: „12 345 Kč“, „1,5 %“, „-3 200“, „12 tis.“ → [{v, pct, kc}]
function reportAICisla(text) {
  const out = [], re = /(\d{1,3}(?:[   ]\d{3})+|\d+)(?:[,.](\d+))?(\s*(?:%|tis\.?|mil\.?|Kč))?/g;
  let m;
  while ((m = re.exec(String(text || '')))) {
    let v = parseFloat(m[1].replace(/[   ]/g, '') + (m[2] ? '.' + m[2] : ''));
    const suf = (m[3] || '').trim();
    if (/^tis/.test(suf)) v *= 1000; else if (/^mil/.test(suf)) v *= 1e6;
    out.push({ v, pct: suf === '%', kc: suf === 'Kč' || /^(tis|mil)/.test(suf) });
  }
  return out;
}
//  Sedí každé číslo v textu? Volná jsou jen malá celá čísla bez jednotky (počty, dny) a roky.
function reportAITextOk(text, povolena) {
  return reportAICisla(text).every(c => {
    if (!c.pct && !c.kc && Number.isInteger(c.v) && (c.v <= 31 || (c.v >= 1990 && c.v <= 2100))) return true;
    //  v12.49 (A3): procento jen proti procentům (±0,15 p. b.; celé číslo = zaokrouhlení ±0,5), částka jen proti
    //  částkám a počtům (±0,5 %, zaokrouhlení na stovky ±50, na tisíce ±500). Dřív ±1 p. b. a ±2 % proti čemukoli.
    if (c.pct && povolena.pct) return povolena.pct.some(a => Math.abs(c.v - a) <= (Number.isInteger(c.v) ? 0.5 : 0.15) + 1e-9);
    const seznam = (c.kc && povolena.ost) ? povolena.ost : povolena;
    const tol = a => c.pct ? 1 : Math.max(1, a * 0.005, c.v % 1000 === 0 ? 500 : c.v % 100 === 0 ? 50 : 0);
    return seznam.some(a => Math.abs(c.v - a) <= tol(a));
  });
}
function reportAIStr(v, max) { return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }
//  Očistí a ověří výstup AI. Vrací { vysledek, vyrazeno }.
function reportAIOver(j, data) {
  const pov = reportAIPovolena(data);
  const ok = t => !t || reportAITextOk(t, pov);
  let vyrazeno = 0;
  const v = { shrnuti: null, hodnoceni: null, postrehy: [], doporuceni: [], vyhled: null };
  const sh = reportAIStr(j && j.shrnuti, 360);
  if (sh) { if (ok(sh)) v.shrnuti = sh; else vyrazeno++; }
  const h = j && j.hodnoceni;
  if (h && REPORT_AI_ZNAMKY.includes(String(h.znamka || '').toLowerCase())) {
    const proc = reportAIStr(h.proc, 160);
    v.hodnoceni = { znamka: String(h.znamka).toLowerCase(), proc: ok(proc) ? proc : '' };
    if (proc && !ok(proc)) vyrazeno++;
  }
  ((j && Array.isArray(j.postrehy)) ? j.postrehy : []).slice(0, 4).forEach(x => {
    const t = reportAIStr(x && x.titulek, 70), tx = reportAIStr(x && x.text, 260);
    if (!t || !tx) return;
    if (ok(t) && ok(tx)) v.postrehy.push({ titulek: t, text: tx }); else vyrazeno++;
  });
  v.postrehy = v.postrehy.slice(0, 3);
  ((j && Array.isArray(j.doporuceni)) ? j.doporuceni : []).slice(0, 4).forEach(x => {
    const t = reportAIStr(x && x.titulek, 70), pr = reportAIStr(x && x.prinos, 60), tx = reportAIStr(x && x.text, 260);
    if (!t || !tx) return;
    if (ok(t) && ok(pr) && ok(tx)) v.doporuceni.push({ titulek: t, prinos: pr, text: tx }); else vyrazeno++;
  });
  v.doporuceni = v.doporuceni.slice(0, 3);
  const vy = reportAIStr(j && j.vyhled, 240);
  if (vy) { if (ok(vy)) v.vyhled = vy; else vyrazeno++; }
  return { vysledek: v, vyrazeno };
}
async function reportAIOtisk(data) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
const REPORT_AI_ZADANI = `Jsi finanční analytik české aplikace FinanceFlow. Komentuješ měsíční report jednoho uživatele z dat v JSON. Píšeš česky, tykáš, věcně a lidsky – bez moralizování, bez obecných frází a bez emoji.
PRAVIDLA:
1. Používej VÝHRADNĚ čísla, která v datech jsou. Nic nepočítej, nesčítej, neodečítej ani nepřepočítávej na rok – když potřebné číslo v datech není, řekni to slovy bez čísla.
2. Částky piš celé s mezerou mezi tisíci a „Kč“ (např. 12 345 Kč), procenta se znakem % (např. 18 %). Nepoužívej zkratky tis. a mil.
3. Žádné investiční, daňové ani právní rady, nejmenuj konkrétní banky ani finanční produkty.
4. Když obdobi.probiha = true, měsíc ještě neskončil – piš o něm jako o rozběhnutém, ne uzavřeném.
5. Postřehy vyber z toho, co je v datech nejzajímavější (odchylky skupin od průměru, rozpočty, osobní inflace z účtenek, míra úspor, dluhy, rezerva). Neopakuj stejnou věc dvakrát.
6. Doporučení musí být konkrétní, proveditelná a vycházet z dat. Pole „prinos“ vyplň jen číslem, které je v datech (např. z pravidelnePlatby.drobneRocne nebo prebytek.polovinaRocne), jinak krátce slovy.
Odpověz POUZE platným JSON, nic jiného:
{"shrnuti":"2–3 věty o měsíci, nejvýš 320 znaků","hodnoceni":{"znamka":"výborný|dobrý|průměrný|slabý|špatný","proc":"jedna věta, nejvýš 140 znaků"},"postrehy":[{"titulek":"nejvýš 60 znaků","text":"nejvýš 220 znaků"}],"doporuceni":[{"titulek":"nejvýš 60 znaků","prinos":"nejvýš 50 znaků","text":"nejvýš 220 znaků"}],"vyhled":"1–2 věty k odhadu příštího měsíce, nejvýš 200 znaků"}
Postřehy přesně 3, doporučení 2 nebo 3.`;

async function handleReportAI(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const uid = a.uid;
  try {
    const cache = caches.default;
    const k = new Request(`https://ff-ratelimit/reportai/${uid}/${new Date().toISOString().slice(0, 13)}`);
    const c = await cache.match(k); const n = c ? parseInt(await c.text(), 10) || 0 : 0;
    if (n >= 20) return json({ error: 'Příliš mnoho požadavků, zkus to za hodinu.' }, 429, cors);
    await cache.put(k, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
  } catch (e) {}
  let body = {}; try { body = await request.json(); } catch (e) {}
  const mesic = String(body.mesic || '');
  if (!/^\d{4}-\d{2}$/.test(mesic)) return json({ error: 'Chybí měsíc' }, 400, cors);
  const data = body.data;
  if (!data || typeof data !== 'object' || JSON.stringify(data).length > 30000) return json({ error: 'Neplatné podklady reportu' }, 400, cors);
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); return r.ok ? r.json() : null; };
  const tier = ADMIN_UIDS.includes(uid) ? 'admin' : tierZPremium(await get(`users/${uid}/premium`));
  if (tier === 'free') return json({ error: 'AI komentář reportu je součástí Premium.', premium: true }, 403, cors);

  const otisk = await reportAIOtisk(data);
  const ulozeny = await get(`users/${uid}/reportAI/${mesic}`);
  if (ulozeny && ulozeny.otisk === otisk && !body.znovu) return json({ ok: true, ai: ulozeny, cache: true }, 200, cors);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI není nastavená' }, 500, cors);
  const q = await checkAndIncrementQuota(uid, 'report_ai', env);
  if (!q.ok) return json({ error: `Měsíční limit AI komentářů je vyčerpán (${q.used}/${q.limit}).`, used: q.used, limit: q.limit }, 429, cors);

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 1500, system: REPORT_AI_ZADANI,
      messages: [{ role: 'user', content: 'Data reportu:\n' + JSON.stringify(data) }] }),
  });
  if (!r.ok) return json({ error: 'AI teď neodpovídá, zkus to později.' }, 502, cors);
  const d = await r.json();
  try { await recordTokens(uid, 'report_ai', d.usage, env); } catch (e) {}   // v12.99: měření
  const text = (d.content || []).map(x => x.text || '').join('');
  let j = null; try { j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) {}
  if (!j) return json({ error: 'AI vrátila nečitelnou odpověď, zkus to znovu.' }, 502, cors);
  const { vysledek, vyrazeno } = reportAIOver(j, data);
  if (!vysledek.shrnuti && !vysledek.postrehy.length && !vysledek.doporuceni.length)
    return json({ error: 'AI komentář neprošel kontrolou čísel – report zůstává s texty spočítanými pravidly.', vyrazeno }, 422, cors);
  const ai = Object.assign(vysledek, { otisk, kdy: Date.now(), model: 'claude-sonnet-4-6', vyrazeno });
  await fetch(`${DB}/users/${uid}/reportAI/${mesic}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ai) });
  return json({ ok: true, ai, cache: false }, 200, cors);
}

async function handleCoicop(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const uid = a.uid;
  try {
    const cache = caches.default;
    const k = new Request(`https://ff-ratelimit/coicop/${uid}/${new Date().toISOString().slice(0, 13)}`);
    const c = await cache.match(k); const n = c ? parseInt(await c.text(), 10) || 0 : 0;
    if (n >= 60) return json({ error: 'Příliš mnoho dotazů, zkus to za hodinu.' }, 429, cors);
    await cache.put(k, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
  } catch (e) {}
  let body = {}; try { body = await request.json(); } catch (e) {}
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); return r.ok ? r.json() : null; };
  const put = (p, v) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });

  if (body.akce === 'hlas') {
    const klic = coicopKlic(body.klic), cc = parseInt(body.coicop, 10);
    if (!klic || !(cc >= 0 && cc <= 13)) return json({ error: 'Neplatný hlas' }, 400, cors);
    const moje = (await get(`users/${uid}/coicopHlasy/${klic}`)) || {};
    const z = await get(`community/coicopNavrhy/${klic}`);
    if (!z) return json({ error: 'Neznámý název' }, 404, cors);
    const hlasy = z.hlasy || {};
    if (moje.hlas != null && moje.hlas !== cc && hlasy[moje.hlas] > 0) hlasy[moje.hlas]--;
    if (moje.hlas !== cc) hlasy[cc] = (hlasy[cc] || 0) + 1;
    Object.keys(hlasy).forEach(x => { if (!hlasy[x]) delete hlasy[x]; });
    await put(`community/coicopNavrhy/${klic}/hlasy`, Object.keys(hlasy).length ? hlasy : null);
    await put(`users/${uid}/coicopHlasy/${klic}`, { hlas: cc, kdy: Date.now() });
    return json({ ok: true, hlasy }, 200, cors);
  }

  const nazvy = (Array.isArray(body.nazvy) ? body.nazvy : []).slice(0, 20)
    .map(x => ({ nazev: String(x.nazev || '').trim().slice(0, 60), rodic: String(x.rodic || '').trim().slice(0, 60) }))
    .filter(x => x.nazev && coicopKlic(x.nazev));
  if (!nazvy.length) return json({ ok: true, vysledky: [] }, 200, cors);
  const vysledky = [], chybi = [];
  for (const x of nazvy) {
    const klic = coicopKlic(x.nazev);
    const z = await get(`community/coicopNavrhy/${klic}`);
    if (z && (z.schvaleno || z.ai)) vysledky.push({ klic, z });
    else if (!chybi.some(c => c.klic === klic)) chybi.push({ klic, ...x });
  }
  //  v13.00: měsíční limit coicop (jedno volání = dávka až 20 názvů). Vyčerpáno → vrátí jen známé, zbytek příště.
  const coicopQ = chybi.length ? await checkAndIncrementQuota(uid, 'coicop', env) : { ok: true };
  if (chybi.length && coicopQ.ok) {
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI není nastavená' }, 500, cors);
    let pole = [];
    try { pole = await coicopAiDotaz(env, chybi, uid); } catch (e) { return json({ error: 'AI teď neodpovídá' }, 502, cors); }
    for (let i = 0; i < chybi.length; i++) {
      const p = pole.find(q => q && Number(q.i) === i); if (!p) continue;
      const cc = parseInt(p.coicop, 10); if (!(cc >= 0 && cc <= 13)) continue;
      const z = { nazev: chybi[i].nazev, ai: { coicop: cc, skupina: /^\d{2}\.\d$/.test(p.skupina || '') ? p.skupina : '' },
        ...(chybi[i].rodic ? { rodic: chybi[i].rodic } : {}), pocet: 0, kdy: Date.now() };
      await put(`community/coicopNavrhy/${chybi[i].klic}`, z);
      vysledky.push({ klic: chybi[i].klic, z });
    }
  }
  //  Počet uživatelů, kteří název mají (jednou za uživatele).
  for (const v of vysledky) {
    try {
      const moje = await get(`users/${uid}/coicopHlasy/${v.klic}`);
      if (!moje) {
        await put(`community/coicopNavrhy/${v.klic}/pocet`, (v.z.pocet || 0) + 1);
        await put(`users/${uid}/coicopHlasy/${v.klic}`, { kdy: Date.now() });
      }
    } catch (e) {}
  }
  return json({ ok: true, vysledky: vysledky.map(v => {
    const s = v.z.schvaleno && v.z.schvaleno.coicop != null ? v.z.schvaleno : null;
    return { klic: v.klic, coicop: s ? s.coicop : v.z.ai.coicop, skupina: s ? (s.skupina || '') : (v.z.ai.skupina || ''), stav: s ? 'schvaleno' : 'navrh' };
  }) }, 200, cors);
}

// ══════════════════════════════════════════════════════
//  S29 (v12.61, bezpečnostní kontrola B10): UPLATNĚNÍ BODŮ ZA DOPORUČENÍ
//  Dřív si appka počítala body sama a stav ukládala do users/{uid}/referral/earned – do uzlu, který si
//  uživatel smí přepsat. Žádost o Premium pak šla adminovi s číslem, které si uživatel mohl napsat sám.
//  Nově body spočítá worker z dat, která uživatel zfalšovat nemůže:
//   • potvrzené konverze v referrals/{kód}/conversions (pravidla: 50 bodů za registraci, potvrdit
//     nejdřív 14 dní po vzniku, vlastní kód si nikdo připsat nemůže),
//   • minus už uplatněné body v referralRedeemed/{uid} (zapisuje jen worker).
//  Kód se ověřuje proti referrals/{kód}/uid – nestačí, co má uživatel ve svém profilu.
//  Premium se prodlouží rovnou, bez ruční aktivace adminem; admin dostane do podpory záznam pro přehled.
// ══════════════════════════════════════════════════════
const REF_BODY_ZA_MESIC = 500;
const REF_MESIC_MS = 30 * 86400000;
//  Čistá funkce (testy): kolik bodů má uživatel k dispozici a na kolik měsíců to stačí.
//  v13.28: bonusy = referralBonus/{uid} (body za partnera, zapisuje jen worker).
//  v13.29: bonus s polem platiOd (300 bodů za Premium pozvaného) platí od toho data bez dalšího potvrzování.
function refZustatek(conversions, redeemed, bonusy, nyni) {
  const ted = nyni || Date.now();
  const potvrzene = o => Object.values(o || {}).reduce((a, c) => a + ((c && (c.confirmed === true || (Number(c.platiOd) > 0 && Number(c.platiOd) <= ted)) && Number(c.points) > 0) ? Number(c.points) : 0), 0);
  const ziskano = potvrzene(conversions) + potvrzene(bonusy);
  const uplatneno = Object.values(redeemed || {}).reduce((a, r) => a + ((r && Number(r.points) > 0) ? Number(r.points) : 0), 0);
  const zbyva = Math.max(0, ziskano - uplatneno);
  return { ziskano, uplatneno, zbyva, mesicu: Math.floor(zbyva / REF_BODY_ZA_MESIC) };
}
//  Čistá funkce (testy): nový stav uzlu premium po přidání N měsíců. Prodlužuje se od pozdějšího z dneška
//  a konce stávajícího Premium.
function refPremiumPo(premium, mesicu, nyni) {
  const p = Object.assign({}, premium || {});
  const konec = ((p.type === 'premium' || p.type === 'pro') && Number(p.premiumUntil) > nyni) ? Number(p.premiumUntil) : nyni;
  p.type = p.type === 'pro' ? 'pro' : 'premium';
  p.premiumUntil = konec + mesicu * REF_MESIC_MS;
  p.zdroj = p.zdroj || 'referral';
  return p;
}
// ══════════════════════════════════════════════════════
//  S31 (v13.28): STRIPE × BODY
//  Stripe při každé platbě nastavoval premiumUntil přesně na konec zaplaceného období, takže měsíce získané za
//  body platícímu zákazníkovi při nejbližším obnovení zmizely (a kdo si koupil předplatné s běžícím Premium za
//  body, přišel o zbytek hned). Nově se čas za body drží zvlášť v premiumBody/{uid} = {ms, sub} – píše jen
//  worker, uživatel na uzel nedosáhne – a přičítá se ZA konec zaplaceného období.
//  Čistá funkce (testy). akt = předplatné už běží; jinak se zbytek Premium za body převede do ms.
// ══════════════════════════════════════════════════════
function stripeBezi(premium, zaznam) {
  const p = premium || {};
  if (zaznam && zaznam.sub) return true;
  //  předplatné založené před v13.28 (bez záznamu): platí, pokud po něm nepřišlo zrušení
  return !!p.stripeSubscriptionId && !(Number(p.canceledAt) > (Number(p.updatedAt) || 0));
}
function stripePremiumPo(premium, zaznam, obdobiDoMs, subId, nyni) {
  const p = premium || {}, konec = Number(obdobiDoMs);
  if (!(konec > 0)) throw new Error('Stripe: chybí konec období');
  const ms = stripeBezi(p, zaznam) ? Math.max(0, Number(zaznam && zaznam.ms) || 0)
    : ((p.type === 'premium' || p.type === 'pro') ? Math.max(0, (Number(p.premiumUntil) || 0) - nyni) : 0);
  return { premiumUntil: konec + ms, zaznam: { ms, sub: String(subId || 'ano') } };
}
//  Konec předplatného: Premium doběhne do konce zaplaceného období (podmínky v legal.html) a k tomu čas za body.
function stripePoZruseni(premium, nyni) {
  const p = premium || {}, bezi = (p.type === 'premium' || p.type === 'pro') && Number(p.premiumUntil) > nyni;
  return bezi ? { type: p.type, premiumUntil: Number(p.premiumUntil), canceledAt: nyni, stripeSubscriptionId: null }
              : { type: 'free', premiumUntil: 0, canceledAt: nyni, stripeSubscriptionId: null };
}
//  Konec zaplaceného období – novější verze Stripe API ho má u položky, ne u předplatného.
function stripeKonecObdobi(sub) {
  const s = Number(sub && sub.current_period_end) || Number(sub && sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_end);
  return s > 0 ? s * 1000 : 0;
}
async function stripeZapis(uid, sub, navic, env) {
  const S = env.FIREBASE_DB_SECRET, nyni = Date.now();
  const cti = async c => { const r = await fetch(`${FIREBASE_DB_URL}/${c}.json?auth=${S}`); if (!r.ok) throw new Error(`Firebase read → ${r.status}`); return r.json(); };
  const premium = await cti(`users/${uid}/premium`), zaznam = await cti(`premiumBody/${uid}`);
  const N = stripePremiumPo(premium, zaznam, stripeKonecObdobi(sub), sub && sub.id, nyni);
  //  Nejdřív záznam času za body, pak Premium: při opakovaném doručení události vyjde stejný výsledek.
  const z = await fetch(`${FIREBASE_DB_URL}/premiumBody/${uid}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(N.zaznam) });
  if (!z.ok) throw new Error(`Firebase write → ${z.status}`);
  await writePremium(uid, { type: planFromPriceId((sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price && sub.items.data[0].price.id) || '', env),
    premiumUntil: N.premiumUntil, stripeSubscriptionId: (sub && sub.id) || null, canceledAt: null, updatedAt: nyni, ...navic }, env);
}

// ══════════════════════════════════════════════════════
//  S31 (v13.28, Milan: „Bonus za partnera: 50 bodů, jednou“): POST /partner-bonus {partner: uid zvoucího}
//  Dřív bonus zapisoval prohlížeč pozvaného do cizího účtu – pravidla to zakazují, takže se nikdy nepřipsal.
//  Volá POZVANÝ. Body dostane ten, kdo pozvánku poslal. Ochrany proti zneužití:
//   • obě strany musí mít toho druhého v partnerech a propojení vzniklo pozvánkou (token),
//   • každá dvojice jednou bez ohledu na směr – partnerBonus/{dvojice}, založení je atomické,
//   • pozvaný má ověřený e-mail; stejný e-mail se u téhož zvoucího počítá jednou (smazaný a znovu založený účet),
//   • body se připíšou až po 14 dnech a 5 transakcích pozvaného,
//   • nejvýš REF_PARTNER_MAX partnerů na účet (jeden měsíc Premium se z toho sám nasbírat nedá).
//  Uzly partnerBonus a referralBonus zapisuje jen worker.
// ══════════════════════════════════════════════════════
const REF_PARTNER_BODY = 50, REF_PARTNER_MAX = 5, REF_PARTNER_CEKA_MS = 14 * 86400000, REF_PARTNER_TX = 5;
//  Čistá funkce (testy): co udělat. v = { ja, partner, uNej, uMne, emailOk, par, zaznam, bonusy, otisk, tx, nyni }
function partnerBonusRozhodni(v) {
  if (!v.partner || v.partner === v.ja) return { stav: 'neplatny' };
  if (!v.uNej || !v.uMne) return { stav: 'nepropojeno' };
  if (v.par) {   // dvojice už bonus má – jde jen potvrdit po čekací době
    if (v.par.owner !== v.partner || v.par.partner !== v.ja) return { stav: 'uz-udelen' };
    if (!v.zaznam) return { stav: 'zaloz' };
    if (v.zaznam.confirmed === true) return { stav: 'hotovo' };
    if (v.nyni < Number(v.zaznam.addedTs) + REF_PARTNER_CEKA_MS || v.tx < REF_PARTNER_TX) return { stav: 'ceka' };
    return { stav: 'potvrd' };
  }
  if (typeof v.uNej !== 'object' || typeof v.uNej.token !== 'string' || !v.uNej.token) return { stav: 'bez-pozvanky' };
  if (!v.emailOk) return { stav: 'neovereny-email' };
  const b = Object.values(v.bonusy || {}).filter(x => x && x.type === 'partner');   // v13.29: v uzlu jsou i bonusy za měsíc a Premium
  if (b.some(x => x.h && x.h === v.otisk)) return { stav: 'uz-udelen' };
  if (b.length >= REF_PARTNER_MAX) return { stav: 'strop' };
  return { stav: 'zaloz' };
}
async function handlePartnerBonus(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  if (!S) return json({ error: 'Server není nastavený' }, 500, cors);
  const body = await request.json().catch(() => ({}));
  const ja = a.uid, partner = String((body && body.partner) || '');
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(partner) || partner === ja) return json({ error: 'Neplatný partner' }, 400, cors);
  const get = async (p, q) => { const r = await fetch(`${DB}/${p}.json?auth=${S}${q || ''}`); if (!r.ok) throw new Error(`čtení ${r.status}`); return r.json(); };
  const put = (p, v, h) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(h || {}) }, body: JSON.stringify(v) });
  try {
    const dvojice = [ja, partner].sort().join('_'), nyni = Date.now();
    const [uNej, uMne, par, bonusy] = await Promise.all([get(`users/${partner}/partners/${ja}`), get(`users/${ja}/partners/${partner}`),
      get(`partnerBonus/${dvojice}`), get(`referralBonus/${partner}`)]);
    const zaznam = (bonusy && bonusy[ja]) || null;
    //  transakce se počítají, jen když na nich záleží
    let tx = 0;
    if (zaznam && zaznam.confirmed !== true && nyni >= Number(zaznam.addedTs) + REF_PARTNER_CEKA_MS)
      tx = Object.keys((await get(`users/${ja}/data/transactions`, '&shallow=true')) || {}).length;
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(S + '|partner|' + String(a.email).toLowerCase()));
    const otisk = [...new Uint8Array(d)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
    const R = partnerBonusRozhodni({ ja, partner, uNej, uMne, emailOk: a.emailOk, par, zaznam, bonusy, otisk, tx, nyni });
    if (R.stav === 'zaloz') {
      if (!par) {
        const c = await put(`partnerBonus/${dvojice}`, { owner: partner, partner: ja, at: nyni }, { 'if-match': 'null_etag' });
        if (c.status === 412) return json({ ok: true, stav: 'uz-udelen' }, 200, cors);   // druhá strana byla rychlejší
        if (!c.ok) return json({ error: 'Bonus se nepodařilo založit' }, 502, cors);
      }
      const w = await put(`referralBonus/${partner}/${ja}`, { points: REF_PARTNER_BODY, type: 'partner', confirmed: false, addedTs: nyni, h: otisk });
      if (!w.ok) return json({ error: 'Bonus se nepodařilo zapsat' }, 502, cors);
      return json({ ok: true, stav: 'ceka' }, 200, cors);
    }
    if (R.stav === 'potvrd') {
      const w = await put(`referralBonus/${partner}/${ja}`, { ...zaznam, confirmed: true, confirmedTs: nyni });
      if (!w.ok) return json({ error: 'Bonus se nepodařilo potvrdit' }, 502, cors);
      return json({ ok: true, stav: 'hotovo' }, 200, cors);
    }
    return json({ ok: true, stav: R.stav }, 200, cors);
  } catch (e) {
    console.error('partner-bonus:', e);
    return json({ error: 'Chyba serveru' }, 502, cors);
  }
}
// ══════════════════════════════════════════════════════
//  S31 (v13.29, Milan: „doprogramuj“): 100 bodů, když pozvaný používá aplikaci měsíc, a 300 bodů, když zaplatí
//  Premium. Aplikace oba bonusy slibovala od začátku, ale nikdy je nepřipsala.
//   • Pozvání se dokládá záznamem referrals/{kód}/conversions/{pozvaný} (hlídají ho pravidla: ověřený e-mail,
//     vlastní kód nejde). Kód v profilu si uživatel může přepsat, sám o sobě tedy nestačí.
//   • Každý pozvaný přinese každý bonus jen jednou, ať má v profilu kterýkoli kód: partnerBonus/mesic_{uid}
//     a premium_{uid}, založení je atomické.
//   • Měsíc = 30 dní od registrace, 20 transakcí, ověřený e-mail; stejný e-mail se u zvoucího počítá jednou;
//     nejvýš REF_MESIC_MAX na účet (falešné účty).
//   • Premium = skutečná platba přes Stripe, platí 14 dní po ní (zákonná lhůta na odstoupení). Zruší-li se
//     předplatné dřív, bonus zmizí.
// ══════════════════════════════════════════════════════
const REF_MESIC_BODY = 100, REF_MESIC_MAX = 10, REF_MESIC_CEKA_MS = 30 * 86400000, REF_MESIC_TX = 20;
const REF_PREMIUM_BODY = 300, REF_PREMIUM_CEKA_MS = 14 * 86400000;
function refDbPristup(env) {
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  return {
    get: async (p, q) => { const r = await fetch(`${DB}/${p}.json?auth=${S}${q || ''}`); if (!r.ok) throw new Error(`čtení ${r.status}`); return r.json(); },
    put: (p, v, h) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(h || {}) }, body: JSON.stringify(v) }),
    smaz: p => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'DELETE' }),
  };
}
//  Kdo uživatele pozval: { owner, od } nebo null.
async function refPozval(uid, db) {
  const rb = await db.get(`users/${uid}/referredBy`), kod = rb && typeof rb.code === 'string' && /^[A-Z0-9]{4,12}$/.test(rb.code) ? rb.code : null;
  if (!kod) return null;
  const [owner, k] = await Promise.all([db.get(`referrals/${kod}/uid`), db.get(`referrals/${kod}/conversions/${uid}`)]);
  if (typeof owner !== 'string' || !owner || owner === uid || !k) return null;
  return { owner, od: Number(k.addedTs) || Date.parse(k.addedAt) || 0 };
}
//  Čistá funkce (testy)
function mesicBonusRozhodni(v) {
  if (!v.pozval || !(v.pozval.od > 0)) return { stav: 'bez-pozvani' };
  if (v.par && v.par.owner !== v.pozval.owner) return { stav: 'uz-udelen' };
  if (v.zaznam) return { stav: 'hotovo' };
  if (!v.emailOk || v.nyni < v.pozval.od + REF_MESIC_CEKA_MS || v.tx < REF_MESIC_TX) return { stav: 'ceka' };
  const b = Object.values(v.bonusy || {}).filter(x => x && x.type === 'mesic');
  if (b.some(x => x.h && x.h === v.otisk)) return { stav: 'uz-udelen' };
  if (b.length >= REF_MESIC_MAX) return { stav: 'strop' };
  return { stav: 'zaloz' };
}
async function handleMesicBonus(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (!env.FIREBASE_DB_SECRET) return json({ error: 'Server není nastavený' }, 500, cors);
  const db = refDbPristup(env), ja = a.uid, nyni = Date.now();
  try {
    const pozval = await refPozval(ja, db);
    if (!pozval) return json({ ok: true, stav: 'bez-pozvani' }, 200, cors);
    const [par, bonusy] = await Promise.all([db.get(`partnerBonus/mesic_${ja}`), db.get(`referralBonus/${pozval.owner}`)]);
    const zaznam = (bonusy && bonusy[ja + '_mesic']) || null;
    const tx = !zaznam && nyni >= pozval.od + REF_MESIC_CEKA_MS ? Object.keys((await db.get(`users/${ja}/data/transactions`, '&shallow=true')) || {}).length : 0;
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.FIREBASE_DB_SECRET + '|mesic|' + String(a.email).toLowerCase()));
    const otisk = [...new Uint8Array(d)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
    const R = mesicBonusRozhodni({ pozval, par, zaznam, bonusy, otisk, tx, emailOk: a.emailOk, nyni });
    if (R.stav !== 'zaloz') return json({ ok: true, stav: R.stav }, 200, cors);
    if (!par) {
      const c = await db.put(`partnerBonus/mesic_${ja}`, { owner: pozval.owner, partner: ja, at: nyni }, { 'if-match': 'null_etag' });
      if (c.status === 412) return json({ ok: true, stav: 'ceka' }, 200, cors);   // souběžná žádost právě zapisuje
      if (!c.ok) return json({ error: 'Bonus se nepodařilo založit' }, 502, cors);
    }
    const w = await db.put(`referralBonus/${pozval.owner}/${ja}_mesic`, { points: REF_MESIC_BODY, type: 'mesic', confirmed: true, addedTs: nyni, h: otisk });
    if (!w.ok) return json({ error: 'Bonus se nepodařilo zapsat' }, 502, cors);
    return json({ ok: true, stav: 'hotovo' }, 200, cors);
  } catch (e) {
    console.error('mesic-bonus:', e);
    return json({ error: 'Chyba serveru' }, 502, cors);
  }
}
//  Po skutečné platbě pozvaného. Chyba bonusu nesmí shodit zpracování platby.
async function premiumBonusZaloz(uid, castka, env) {
  if (!(Number(castka) > 0)) return;
  try {
    const db = refDbPristup(env), par = await db.get(`partnerBonus/premium_${uid}`), nyni = Date.now();
    if (par && par.hotovo) return;
    const owner = par ? par.owner : ((await refPozval(uid, db)) || {}).owner;
    if (!owner) return;
    if (!par) { const c = await db.put(`partnerBonus/premium_${uid}`, { owner, partner: uid, at: nyni }, { 'if-match': 'null_etag' }); if (!c.ok) return; }
    const w = await db.put(`referralBonus/${owner}/${uid}_premium`, { points: REF_PREMIUM_BODY, type: 'premium', confirmed: false, addedTs: nyni, platiOd: nyni + REF_PREMIUM_CEKA_MS });
    if (w.ok) await db.put(`partnerBonus/premium_${uid}/hotovo`, true);
  } catch (e) { console.error('premium bonus:', e); }
}
async function premiumBonusZrus(uid, env) {
  try {
    const db = refDbPristup(env), par = await db.get(`partnerBonus/premium_${uid}`);
    if (!par || !par.owner) return;
    const z = await db.get(`referralBonus/${par.owner}/${uid}_premium`);
    if (z && Number(z.platiOd) > Date.now()) { await db.smaz(`referralBonus/${par.owner}/${uid}_premium`); await db.smaz(`partnerBonus/premium_${uid}`); }
  } catch (e) { console.error('premium bonus:', e); }
}
async function handleRedeemPoints(request, env, cors) {
  const a = await archivAuth(request);
  if (a.err) return new Response(a.err.body, { status: a.err.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const uid = a.uid;
  const DB = env.FIREBASE_DB_URL || FIREBASE_DB_URL, S = env.FIREBASE_DB_SECRET;
  if (!S) return json({ error: 'Server není nastavený' }, 500, cors);
  const get = async p => { const r = await fetch(`${DB}/${p}.json?auth=${S}`); return r.ok ? r.json() : null; };
  const put = (p, v) => fetch(`${DB}/${p}.json?auth=${S}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
  //  Zámek proti dvojímu klepnutí (dvě žádosti naráz by jinak mohly uplatnit tytéž body dvakrát).
  const zamek = new Request(`https://ff-ratelimit-redeem/${uid}`);
  try { if (await caches.default.match(zamek)) return json({ error: 'Žádost se už zpracovává, zkus to za minutu.' }, 429, cors);
        await caches.default.put(zamek, new Response('1', { headers: { 'Cache-Control': 'max-age=60' } })); } catch (e) {}
  const ref = await get(`users/${uid}/referral`);
  const kod = ref && typeof ref.code === 'string' && /^[A-Z0-9]{4,12}$/.test(ref.code) ? ref.code : null;
  if (!kod) return json({ error: 'Nemáš ještě kód pro doporučení.' }, 400, cors);
  const vlastnik = await get(`referrals/${kod}/uid`);
  if (vlastnik !== uid) return json({ error: 'Kód doporučení nepatří tomuto účtu.' }, 403, cors);
  //  Uplatnění z doby před v12.61 (žádost do podpory, Premium aktivoval admin ručně) se jednou přepíše do
  //  referralRedeemed, ať se tytéž body nedají uplatnit podruhé.
  let ledger = (await get(`referralRedeemed/${uid}`)) || {};
  try {
    const sup = (await get('support')) || {};
    for (const [k, v] of Object.entries(sup)) {
      if (!v || v.type !== 'points_redeem' || v.uid !== uid || v.auto === true || !(Number(v.points) > 0)) continue;
      const lk = 'legacy_' + String(k).replace(/[.#$\[\]\/]/g, '_');
      if (ledger[lk]) continue;
      const zaznam = { points: Number(v.points), months: Number(v.months) || 0, kdy: Date.parse(v.date) || 0, legacy: true };
      if ((await put(`referralRedeemed/${uid}/${lk}`, zaznam)).ok) ledger[lk] = zaznam;
    }
  } catch (e) { return json({ error: 'Nepodařilo se ověřit dřívější uplatnění, zkus to později.' }, 502, cors); }
  const Z = refZustatek(await get(`referrals/${kod}/conversions`), ledger, await get(`referralBonus/${uid}`));
  if (Z.mesicu < 1) return json({ error: `Zatím nemáš dost bodů (${Z.zbyva} z ${REF_BODY_ZA_MESIC}).`, ...Z }, 400, cors);
  const nyni = Date.now(), body = Z.mesicu * REF_BODY_ZA_MESIC;
  //  Nejdřív záznam o uplatnění, pak Premium: kdyby druhý krok selhal, body nejdou uplatnit znovu a admin to vidí.
  const zap = await put(`referralRedeemed/${uid}/${nyni}`, { points: body, months: Z.mesicu, kdy: nyni });
  if (!zap.ok) return json({ error: 'Uplatnění se nepodařilo, zkus to znovu.' }, 502, cors);
  const stare = await get(`users/${uid}/premium`), zazBody = await get(`premiumBody/${uid}`);
  const novy = refPremiumPo(stare, Z.mesicu, nyni);
  //  v13.28: kdo platí přes Stripe, má čas za body i v premiumBody, ať ho nejbližší obnovení nepřepíše
  let zb = { ok: true };
  if (stripeBezi(stare, zazBody)) zb = await put(`premiumBody/${uid}`, { ms: Math.max(0, Number(zazBody && zazBody.ms) || 0) + Z.mesicu * REF_MESIC_MS,
    sub: (zazBody && zazBody.sub) || String(stare.stripeSubscriptionId) });
  const zp = zb.ok ? await put(`users/${uid}/premium`, novy) : zb;
  try {
    await put(`support/redeem_${uid}_${nyni}`, { type: 'points_redeem', auto: true, uid, email: '—', date: new Date(nyni).toISOString(), status: zp.ok ? 'done' : 'new',
      message: zp.ok ? `Automaticky aktivováno Premium na ${Z.mesicu} měs. za ${body} bodů (do ${new Date(novy.premiumUntil).toISOString().slice(0, 10)}).`
                     : `POZOR: body ${body} uplatněny, ale zápis Premium selhal – aktivuj ručně ${Z.mesicu} měs.`, points: body, months: Z.mesicu });
  } catch (e) {}
  if (!zp.ok) return json({ error: 'Body jsou uplatněné, ale Premium se nepodařilo zapsat – admin ho aktivuje ručně.' }, 502, cors);
  return json({ ok: true, mesicu: Z.mesicu, body, premiumUntil: novy.premiumUntil, zbyva: Z.zbyva - body }, 200, cors);
}

// ===================================================
export default {
  async fetch(request, env) {

    const origin = request.headers.get('Origin') || '';
    const allowedOrigins = [
      'https://financeflow.cz',
      'https://www.financeflow.cz',
      'https://financeflow-a249c.web.app',
      'https://financeflow-a249c.firebaseapp.com',
      'https://misty-limit-0523.bc-milda.workers.dev',
      'https://bcmilda.github.io',
    ];
    const corsOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

    const corsHeaders = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    //  S22: oficiální inflace z ČSÚ (veřejná, bez klíče).
    //  S23 FIX: volalo se handleInflace(cors) – proměnná `cors` neexistuje, jmenuje
    //  se corsHeaders. ReferenceError shodil worker dřív, než odpověděl, a Cloudflare
    //  vrátil holou 500 bez CORS → prohlížeč hlásil „chybí Access-Control-Allow-Origin".
    //  Oficiální inflace se proto od S22 nenačítala vůbec.
    if (request.method === 'GET' && new URL(request.url).pathname === '/inflace') {
      return handleInflace(corsHeaders, env, request);
    }

    // S14: ČNB denní kurzovní lístek (veřejný, bez klíče) – proxy s denní cache + CORS

    if (request.method === 'GET' && new URL(request.url).pathname === '/cnb') {
      // S19 (TODO-215): volitelný ?date=DD.MM.RRRR → historický lístek pro daný den.
      //   Bez parametru se chová přesně jako dřív (dnešní kurzy).
      return handleCnb(corsHeaders, new URL(request.url).searchParams.get('date'));
    }

    // S17.26 (TODO-153, Milan): Stripe webhook – aktivace/prodloužení/zrušení Premium.
    // Vlastní autentizace (Stripe-Signature), NE Firebase token → musí být PŘED obecnou
    // POST větví níže, která vyžaduje Authorization header s Firebase idToken.
    // TODO-255 (S21): zrušení předplatného při smazání účtu. Klient na to nemá
    //   klíč, umí to jen Worker. Ověřuje se Firebase tokenem – ruší se VÝHRADNĚ
    //   předplatné toho, kdo o to žádá; uid se bere z tokenu, ne z těla požadavku,
    //   aby nešlo zrušit cizí.
    if (request.method === 'POST' && new URL(request.url).pathname === '/cancel-subscription') {
      return handleCancelSubscription(request, env, corsHeaders);
    }

    //  S29 (v12.61): uplatnění bodů za doporučení – body počítá a Premium zapisuje server.
    if (request.method === 'POST' && new URL(request.url).pathname === '/redeem-points') {
      return handleRedeemPoints(request, env, corsHeaders);
    }

    //  S31 (v13.28): bonus za partnera – volá pozvaný, body dostane zvoucí.
    if (request.method === 'POST' && new URL(request.url).pathname === '/partner-bonus') {
      return handlePartnerBonus(request, env, corsHeaders);
    }
    //  S31 (v13.29): 100 bodů pro zvoucího, když pozvaný používá aplikaci měsíc.
    if (request.method === 'POST' && new URL(request.url).pathname === '/mesic-bonus') {
      return handleMesicBonus(request, env, corsHeaders);
    }

    if (request.method === 'POST' && new URL(request.url).pathname === '/stripe-webhook') {
      return handleStripeWebhook(request, env, corsHeaders);
    }

    // S20 (TODO-235): SERVEROVÁ AGREGACE KOMUNITNÍCH DAT.
    //   Dřív četl klient přímo community/{měsíc}/users a průměry si počítal sám –
    //   jenže ten uzel byl klíčovaný uid a čitelný pro KAŽDÉHO přihlášeného.
    //   uid přitom appka sama vybízí sdílet (partnerský odkaz ?partnerOf={uid}),
    //   takže kdokoli, komu jsi poslal pozvánku, si mohl najít tvůj příjem.
    //   Nyní počítá průměry worker přes Database Secret a klient čte už jen
    //   hotový agregát bez uid. Syrové záznamy nevidí nikdo kromě serveru.
    if (request.method === 'POST' && new URL(request.url).pathname === '/community-agg') {
      return handleCommunityAgg(request, env, corsHeaders);
    }

    //  S24 (TODO-277): archiv fotek účtenek v R2. Vlastní ověření tokenu uvnitř
    //  handleArchiv, proto musí být PŘED obecnou POST větví pro Claude API –
    //  ta by požadavek poslala do analýzy účtenky.
    //  S23 (TODO-295): hromadná zpráva uživatelům se souhlasem. Jen pro admina.
    //  S24 (TODO-306): čárový kód → výrobek. Vlastní ověření tokenu, proto
    //  PŘED obecnou POST větví (ta by kód poslala do Claude API).
    if (request.method === 'POST' && new URL(request.url).pathname === '/ean') {
      return handleEan(request, env, corsHeaders);
    }
    //  S24: AI zařazení vlastních kategorií do COICOP (varianta B).
    if (request.method === 'POST' && new URL(request.url).pathname === '/coicop') {
      return handleCoicop(request, env, corsHeaders);
    }

    //  S25: sdílené ceny po krajích – jen souhrny (ceny-kraje.js)
    if (request.method === 'POST' && new URL(request.url).pathname === '/ceny') {
      return handleCeny(request, env, corsHeaders);
    }
    //  S25: měsíční report → PDF (Cloudflare Browser Rendering) → e-mail (Resend).
    if (request.method === 'POST' && new URL(request.url).pathname === '/report-mail') {
      return handleReportMail(request, env, corsHeaders);
    }
    //  S25 (v11.47): AI komentář měsíčního reportu (jen Premium, ověřená čísla)
    if (request.method === 'POST' && new URL(request.url).pathname === '/report-ai') {
      return handleReportAI(request, env, corsHeaders);
    }
    if (request.method === 'POST' && new URL(request.url).pathname === '/mass-mail') {
      return handleMassMail(request, env, corsHeaders);
    }

    {
      const _p = new URL(request.url).pathname;
      //  S29 (v12.47): 🥕 NutriDatabáze (hodnoty jen vyžádaných potravin, admin nahrání a páry)
      if (request.method === 'POST' && (_p === '/nutri' || _p === '/nutri-mapa' || _p === '/nutri-nahrat' || _p === '/nutri-mapa-uloz' || _p === '/nutri-upresni')) {
        return handleNutri(request, env, corsHeaders, _p);
      }
      if (request.method === 'POST' && _p.startsWith('/archiv/')) {
        return handleArchiv(request, env, corsHeaders, _p.slice('/archiv/'.length));
      }
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

    try {
      if (!env.ANTHROPIC_API_KEY) {
        return json({ error: 'ANTHROPIC_API_KEY není nastaven v Cloudflare Variables' }, 500, corsHeaders);
      }

      const authHeader = request.headers.get('Authorization') || '';
      const idToken = authHeader.replace('Bearer ', '').trim();
      if (!idToken) {
        return json({ error: 'Chybí Authorization header' }, 401, corsHeaders);
      }

      const verifyRes = await fetch(
        'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) }
      );

      if (!verifyRes.ok) {
        return json({ error: 'Neplatný Firebase token' }, 401, corsHeaders);
      }
      const verifyData = await verifyRes.json();
      if (!verifyData.users?.[0]) {
        return json({ error: 'Firebase uživatel nenalezen' }, 401, corsHeaders);
      }
      // Základní rate limiting (Cloudflare Cache API)
      const uid = verifyData.users[0].localId;
      const rateCacheKey = new Request(`https://ff-ratelimit/${uid}/${new Date().toISOString().slice(0,13)}`);
      let callCount = 0;
      try {
        const cache = caches.default;
        const cached = await cache.match(rateCacheKey);
        if (cached) callCount = parseInt(await cached.text()) || 0;
        if (callCount >= 60) { // max 60 AI volání za hodinu
          return json({ error: 'Příliš mnoho požadavků. Zkuste za chvíli.' }, 429, corsHeaders);
        }
        const newCount = new Response(String(callCount + 1), { headers: { 'Cache-Control': 'max-age=3600' } });
        await cache.put(rateCacheKey, newCount);
      } catch(e) { /* rate limit selhání - nezablokuj uživatele */ }

      let body;
      try { body = await request.json(); }
      catch(e) { return json({ error: 'Neplatný JSON' }, 400, corsHeaders); }

      const { type, payload } = body;
      if (!type || !payload) return json({ error: 'Chybí type nebo payload' }, 400, corsHeaders);

      //  S29 (v12.60, B3, Milan: „60 volání za hodinu je moc, max 5“): kontaktní formulář neprocházel žádným
      //  limitem kromě obecných 60 volání za hodinu. Nově vlastní počítadlo – nejvýš 5 zpráv za hodinu na účet.
      if (type === 'contact_form') {
        try {
          const klic = new Request(`https://ff-ratelimit-kontakt/${uid}/${new Date().toISOString().slice(0,13)}`);
          const c = await caches.default.match(klic);
          const n = c ? (parseInt(await c.text()) || 0) : 0;
          if (n >= KONTAKT_ZA_HODINU) return json({ error: 'rate_limit', message: `Za hodinu jde poslat nejvýš ${KONTAKT_ZA_HODINU} zpráv. Zkus to později.` }, 429, corsHeaders);
          await caches.default.put(klic, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
        } catch (e) { /* počítadlo selhalo – zprávu z podpory nezahazovat */ }
      }
      //  S29 (v12.60, B5): chat posílal do AI cokoli, bez stropu na délku → jedno volání mohlo být velmi drahé.
      if (type === 'chat') {
        const chyba = chatVstupChyba(payload.messages);
        if (chyba) return json({ error: chyba }, 400, corsHeaders);
      }

      // === QUOTA CHECK (ADR-041) ===
      // contact_form nepoužívá Claude API – kontrolujeme jen AI typy
      if (type !== 'contact_form') {
        //  S29 (v12.60, B6): účet bez e-mailu (anonymní přihlášení) má pro AI limity Free i s trialem
        const quota = await checkAndIncrementQuota(uid, type, env, { bezEmailu: !verifyData.users[0].email });
        if (!quota.ok) {
          if (quota.soubeh) return json({ error: 'rate_limit', message: 'Příliš mnoho požadavků naráz. Zkus to za chvíli.' }, 429, corsHeaders);
          return json({
            error: 'rate_limit',
            message: `Měsíční limit pro ${type} byl vyčerpán (${quota.used}/${quota.limit}). Resetuje se 1. dalšího měsíce.`,
            type, used: quota.used, limit: quota.limit, tier: quota.tier,
            resetAt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString()
          }, 429, corsHeaders);
        }
      }
      // ===============================
      let claudeRequest;

      if (type === 'chat') {
        claudeRequest = {
          model: 'claude-sonnet-4-6',
          // FIX-060 (Session 8): Snížení 8192 → 2048 – chat odpověď je krátká (max ~300 slov),
          // 8192 byla zbytečná rezerva která spotřebovává příliš tokenů per call.
          // 2048 tokenů ≈ 1500 slov = víc než dost pro chat (system prompt vyžaduje max 300 slov).
          max_tokens: 2048,
          system: `Jsi osobní finanční poradce v aplikaci FinanceFlow.
Vždy odpovídej česky, přátelsky ale profesionálně.
Používej konkrétní čísla z dat uživatele – ne obecné rady.
Formátuj: **tučné** pro důležité hodnoty, odrážky pro tipy.
Buď stručný (max 300 slov pokud není požadováno jinak).`,
          messages: payload.messages || []
        };

      } else if (type === 'receipt') {
        const images = payload.images || (payload.imageData ? [{imageData: payload.imageData, mediaType: payload.mediaType}] : []);
        if (!images.length) return json({ error: 'Chybí imageData' }, 400, corsHeaders);

        const imageContent = images.map(img => ({
          type: 'image',
          source: { type: 'base64', media_type: img.mediaType || 'image/jpeg', data: img.imageData }
        }));

        const multiNote = images.length > 1
          ? `Tato účtenka je rozdělena do ${images.length} fotek (části téže účtenky). Analyzuj všechny části dohromady a vrať JEDEN sloučený JSON. DŮLEŽITÉ: pokud se stejná položka objeví na více fotkách, přidej ji pouze JEDNOU (fotky se mohou překrývat). Součet položek musí odpovídat celkové částce na účtence.`
          : '';

        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 8192,
          messages: [{
            role: 'user',
            content: [
              ...imageContent,
              {
                type: 'text',
                text: `${multiNote}
Analyzuj účtenku a vrať POUZE validní JSON bez jakéhokoli dalšího textu:
{"store":"název obchodu","storeAddress":"adresa pobočky z hlavičky (ulice, PSČ město) nebo null","storeCity":"město pobočky nebo null","storeRegion":"kraj pobočky – přesně jeden z: Praha, Středočeský, Jihočeský, Plzeňský, Karlovarský, Ústecký, Liberecký, Královéhradecký, Pardubický, Vysočina, Jihomoravský, Olomoucký, Zlínský, Moravskoslezský; mimo ČR název státu; nebo null","storeIco":"IČO obchodu nebo null","date":"YYYY-MM-DD nebo null","total":číslo,"currency":"CZK","items":[{"name":"TEXT ŘÁDKU PŘESNĚ JAK JE NATIŠTĚNÝ","fullName":"čitelný český název, když je name zkrácený, jinak null","price":CENA,"qty":množství,"unit":"ks nebo kg nebo g nebo l","lineTotal":CELKOVA_CENA_RADKU}],"category":"Jídlo & Nákupy nebo Drogerie nebo Elektronika nebo Restaurace nebo Benzín nebo Jiné"}

!!! KRITICKÁ PRAVIDLA !!!

PRAVIDLO 1 – KUSOVÉ položky: price = cena za 1 ks, qty = počet kusů, lineTotal = cena × qty:
- "Rohlík 43g  6ks × 2,90 Kč/ks  17,40 Kč" → price:2.90, qty:6, unit:"ks", lineTotal:17.40
- "Mléko 1l  1ks  29,90 Kč" → price:29.90, qty:1, unit:"ks", lineTotal:29.90

PRAVIDLO 2 – VÁHOVÉ položky (kg, g): price = cena/kg, qty = hmotnost, lineTotal = zaplaceno (pravý sloupec):
- "Klobása Lucifer  0,180 kg  269,90 Kč/kg  48,58 Kč" → price:269.90, qty:0.180, unit:"kg", lineTotal:48.58
- "Meloun vodní  6,445 kg × 29,90 Kč/kg  192,71 Kč" → price:29.90, qty:6.445, unit:"kg", lineTotal:192.71
KLÍČOVÉ: lineTotal = pravý sloupec na řádku POLOŽKY (ne sleva), price = cena/kg.

PRAVIDLO 3 – SLEVY. OBECNÉ PRAVIDLO: JAKÁKOLI SAMOSTATNÁ ZÁPORNÁ ČÁSTKA hned pod položkou
je sleva k TÉ položce – bez ohledu na to, jak se ten řádek jmenuje. Nerozhoduje slovo "sleva",
rozhoduje ZÁPORNÉ ZNAMÉNKO. Každý řetězec si to pojmenovává jinak:
  "SLEVA VĚRNOSTI" (Penny, Albert) · "Tvoje cena s Kaufland Card" / "Tvoje cena" (Kaufland)
  "Akční cena" · "Klubová cena" (Billa) · "Kupón" · "Sleva %" · a desítky dalších.
Když narazíš na záporný řádek, jehož význam nepoznáš, POŘÁD ho odečti od předchozí položky.
Pokud je sleva SOUČÁSTÍ ŘÁDKU (závorka nebo "SLEVA" na stejném řádku), zahrň ji do lineTotal:
- "Paprika 0,458kg × 99,99  45,75 SLEVA -13,74 (32,01)" → lineTotal:32.01, discount:13.74
Sleva na SAMOSTATNÉM ŘÁDKU hned po položce:
- "Meloun vodní 6,445kg × 29,90 = 192,71" + řádek "SLEVA VĚRNOSTI -64,45" → lineTotal:128.26, discount:64.45
- "OYAKATA Ramen 2 × 49,90 = 99,80" + řádek "Tvoje cena s -49,90" → lineTotal:49.90, discount:49.90
- Takový slevový řádek NEPŘIDÁVEJ jako samostatnou položku do items!
Vždy přidej pole "discount": číslo (kladné, i když na účtence záporné) nebo 0 pokud sleva nebyla.

PRAVIDLO 4 – ČÁSTKY. Účtenka má často DVĚ různá čísla a OBĚ jsou správně:
- "total" = KOLIK BYLO SKUTEČNĚ ZAPLACENO (řádek "CELKEM", "Zaplaceno", "Platba kartou").
  Tohle je částka, která odešla z účtu – i když je zaokrouhlená na koruny.
- "subtotal" = řádek "SOUČET"/"Mezisoučet" (součet položek PŘED zaokrouhlením), je-li natištěn.
- "rounding" = total − subtotal, když jde o zaokrouhlení na koruny (typicky do 1 Kč). Jinak 0.
Příklad: "SOUČET 122,60" + "CELKEM 123,00" → subtotal:122.60, total:123.00, rounding:0.40
Když je natištěné jen jedno číslo, dej ho do "total" a "subtotal" nech null.
NIKDY total nedopočítávej ze součtu položek – když na účtence celková částka není, vrať total:null.

PRAVIDLO 5 – ČÍSLA NIKDY NEUPRAVUJ, ABY SI ODPOVÍDALA. Opiš je tak, jak jsou natištěná.
Když ti sum(items.lineTotal) nesedí se subtotal/total, je to DŮLEŽITÁ INFORMACE pro appku
(nejspíš unikla sleva, záloha na lahve nebo celá položka) – appka si s tím poradí a zeptá se
uživatele. Kdybys čísla srovnal, rozpor zmizí a chyba se nikdy nenajde.

PRAVIDLO 7 – SOUPIS ZÁPORNÝCH ŘÁDKŮ (pojistka). Do JSON přidej navíc pole
"negativeLines": [{"label":"text řádku","amount":ČÍSLO_KLADNĚ,"itemIndex":INDEX_POLOŽKY_V_items}]
a vypiš do něj KAŽDÝ řádek se zápornou částkou, který na účtence vidíš – i ten, který jsi už
promítl do discount/lineTotal podle pravidla 3. itemIndex = pořadí (od 0) položky v items,
ke které řádek patří (ta bezprostředně nad ním). Než odpovíš, projdi účtenku ještě jednou
odshora dolů JEN kvůli záporným částkám: počet záznamů v negativeLines musí odpovídat počtu
záporných řádků na účtence. Kaufland tiskne slevu jako "Tvoje cena s Kaufland Card  -49,90"
malým písmem pod položkou – snadno se přehlédne. Když žádný záporný řádek není, vrať [].

PRAVIDLO 6 – Nezahrnuj do items: záhlaví, daňové řádky (DPH, 21%), platební způsoby, věrnostní body.

PRAVIDLO 8 – NÁZEV POLOŽKY OPIŠ DOSLOVA. "name" = text řádku přesně tak, jak je natištěný: se zkratkami,
tečkami, gramáží, velkými písmeny i bez diakritiky, když ji účtenka nemá. NIC nerozepisuj, neopravuj ani
nepřekládej – appka podle té zkratky pozná výrobek, který už zná (stejný obchod tiskne stejnou zkratku).
- "SUŠENKY POLOM.HOŘKÉ" → name:"SUŠENKY POLOM.HOŘKÉ" (NE "sušenky polomáčené hořké")
- "Smet.jogurt bílý 1kg KK" → name:"Smet.jogurt bílý 1kg KK"
Výklad zkratky dej ZVLÁŠŤ do "fullName" ("sušenky polomáčené hořké", "smetanový jogurt bílý 1 kg").
Když name zkrácený není, fullName:null.`
              }
            ]
          }]
        };

      } else if (type === 'bank_statement') {
        if (!payload.pdfData) return json({ error: 'Chybí pdfData' }, 400, corsHeaders);
        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 16384,
          messages: [{
            role: 'user',
            content: [
              {
                type: 'document',
                source: { type: 'base64', media_type: 'application/pdf', data: payload.pdfData }
              },
              {
                type: 'text',
                text: `Analyzuj tento bankovní výpis a extrahuj VŠECHNY transakce. Vrať POUZE validní JSON bez dalšího textu:
{"bank":"název banky","account":"číslo účtu nebo null","transactions":[{"date":"YYYY-MM-DD","amount":číslo,"name":"název protistrany/popis","note":"doplňující info","category":"odhadnutá kategorie"}]}

Pravidla:
- amount: kladné číslo pro příjmy, záporné pro výdaje
- date: vždy ve formátu YYYY-MM-DD
- name: hlavní popis transakce (protiúčet nebo popis platby)
- category: odhadni z názvu (Jídlo & Nákupy / Doprava / Bydlení / Zdraví / Restaurace / Jiné)
- Pokud není datum čitelné, vynech transakci`
              }
            ]
          }]
        };

      } else if (type === 'bank_statement_text') {
        // Textová varianta – klient extrahoval text z PDF přes pdf.js a posílá ho po dávkách
        if (!payload.text) return json({ error: 'Chybí text' }, 400, corsHeaders);
        const isFirst = payload.batchIndex === 0;
        const hint = isFirst
          ? 'Toto je první část výpisu. Extrahuj název banky a číslo účtu pokud jsou přítomny.'
          : `Toto je část ${payload.batchIndex + 1} z ${payload.totalBatches}. Extrahuj pouze transakce, bank/account nastav na null.`;
        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 16384,
          messages: [{
            role: 'user',
            content: `${hint}
Analyzuj tento text bankovního výpisu a extrahuj VŠECHNY transakce. Vrať POUZE validní JSON bez dalšího textu:
{"bank":"název banky nebo null","account":"číslo účtu nebo null","transactions":[{"date":"YYYY-MM-DD","executionDate":"YYYY-MM-DD","amount":číslo,"name":"název protistrany/popis","note":"doplňující info","category":"odhadnutá kategorie","isBalancing":false}]}

Pravidla:
- amount: kladné číslo pro příjmy, záporné pro výdaje
- date: DATUM ZAÚČTOVÁNÍ (větší datum vlevo v záhlaví transakce) ve formátu YYYY-MM-DD
- executionDate: DATUM PROVEDENÍ (menší datum pod "Datum provedení" v detailu transakce) ve formátu YYYY-MM-DD. Pokud není uveden, použij stejné jako date.
- name: hlavní popis transakce (název obchodníka nebo protistrany)
- note: typ transakce nebo zpráva pro příjemce
- category: odhadni z názvu (Jídlo & Nákupy / Doprava / Bydlení / Zdraví / Restaurace & Kavárny / Jiné)
- isBalancing: true POUZE pro "Vyrovnávací úhrada" záznamy (technické záznamy pro EUR/cizí měnu přepočet). Pro všechny ostatní transakce: false.
- Vrať POUZE JSON, žádný jiný text

KRITICKÁ PRAVIDLA pro speciální typy transakcí:
1. KAŽDÝ ŘÁDEK S ČÁSTKOU JE SAMOSTATNÁ TRANSAKCE - extrahuj je všechny bez výjimky
2. EUR transakce (platby v cizí měně): Komerční banka tvoří 3 záznamy pro 1 EUR platbu:
   a) Původní EUR výdaj (např. "CLAUDE.AI SUBSCRIPTION -21,78 EUR") → isBalancing: false, amount záporný
   b) Vyrovnávací příjem EUR (např. "MILAN MIGDAL +20,78 EUR Vyrovnávací úhrada") → isBalancing: TRUE
   c) Vyrovnávací výdaj CZK (např. "MILAN MIGDAL -525,63 Kč Vyrovnávací úhrada") → isBalancing: TRUE
   Záznamy b) a c) se do statistik příjmů/výdajů nepočítají, ale jsou evidovány.
3. Poplatky banky (poplatek za tarif, poplatek za extra službu) jsou také transakce - extrahuj je.
4. Pokud vidíš "Celkový počet transakcí N" na konci výpisu, extrahuj přesně N transakcí.

TEXT VÝPISU:
${payload.text}`
          }]
        };

      } else if (type === 'wish_url') {
        if (!payload.url) return json({ error: 'Chybí URL' }, 400, corsHeaders);
        let pageText = '';
        try {
          const pageRes = await fetch(payload.url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FinanceFlow/1.0)' },
            redirect: 'follow',
            cf: { cacheTtl: 300, cacheEverything: true }
          });
          if (pageRes.ok) {
            const html = await pageRes.text();
            // Vytáhni strukturovaná data (cena bývá v meta/JSON-LD, ne ve viditelném textu)
            let structured = '';
            const ldMatches = /** @type {string[]} */ (html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || []);
            ldMatches.forEach(m => { structured += ' ' + m.replace(/<[^>]+>/g,' '); });
            const metaMatches = html.match(/<meta[^>]*(price|product|description|og:title)[^>]*>/gi) || [];
            metaMatches.forEach(m => { structured += ' ' + m; });
            const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
            const visible = html
              .replace(/<script[\s\S]*?<\/script>/gi, '')
              .replace(/<style[\s\S]*?<\/style>/gi, '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            pageText = ('TITLE: ' + (titleMatch?titleMatch[1]:'') + ' | META/JSON: ' + structured + ' | TEXT: ' + visible).slice(0, 6000);
          }
        } catch(fetchErr) {
          pageText = '(Stránka nedostupná)';
        }
        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 512,
          messages: [{
            role: 'user',
            content: `Z obsahu produktové stránky e-shopu extrahuj údaje o produktu. Cenu hledej hlavně v JSON-LD (offers.price, lowPrice), meta tazích (og:price:amount, product:price:amount) nebo v textu (čísla u "Kč", "od", "cena"). Pokud je více cen, vrať nejnižší dostupnou. Popis vytvoř krátce z názvu a parametrů.
Vrať POUZE validní JSON bez markdown, bez komentáře:
URL: ${payload.url}
OBSAH: ${pageText}

Formát: {"name":"název produktu","price":číslo_v_CZK_nebo_null,"desc":"stručný popis max 80 znaků","currency":"CZK"}`
          }]
        };

      } else if (type === 'advisor_report') {
        if (!payload.context) return json({ error: 'Chybí context' }, 400, corsHeaders);

        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          system: `Jsi zkušený finanční poradce v ČR. Analyzuješ finanční data klienta a dáváš konkrétní, akční doporučení.
Odpovídej POUZE validním JSON bez markdown bloků, bez preamble:
{"recommendations":[{"title":"krátký název","detail":"1-2 věty co udělat","saving":"odhad úspory nebo přínos (volitelné)"}]}
Maximálně 4 doporučení, seřazená dle priority (nejkritičtější první).
Pravidla: buď konkrétní (čísla, %), nepoužívej obecné rady, zohledni limity ČNB (DSTI max 45%, DTI max 9×), doporučená rezerva 6 měsíců.`,
          messages: [{
            role: 'user',
            content: payload.context
          }]
        };

      } else if (type === 'price_alert') {
        if (!payload.items?.length) return json({ error: 'Chybí items' }, 400, corsHeaders);
        const userName = payload.userName || 'uživatel';
        const itemList = payload.items.map(it => {
          const drop = it.refPrice > 0 ? Math.round((it.refPrice - it.currentPrice) / it.refPrice * 100) : 0;
          return `• ${it.name}: ${it.currentPrice} Kč (pokles −${drop}%, ref: ${it.refPrice} Kč)${it.store ? ` · ${it.store}` : ''}`;
        }).join('\n');

        claudeRequest = {
          model: 'claude-sonnet-4-6',
          max_tokens: 512,
          messages: [{
            role: 'user',
            content: `Napiš krátký přátelský email (česky) uživateli ${userName} o slevě na produkty v nákupním seznamu FinanceFlow.
Produkty se slevou:
${itemList}
Struktura: nadpis "🎉 Sleva na váš nákupní seznam!", 2–3 věty o tom co je ve slevě, výzva k akci.
Formát: jen text emailu bez hlavičky/podpisu.`
          }]
        };

        const claudeRes2 = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify(claudeRequest)
        });
        const d2 = claudeRes2.ok ? await claudeRes2.json() : null;
        if (d2 && d2.usage) { try { await recordTokens(uid, type, d2.usage, env); } catch (e) {} }   // v12.99: měření
        const emailText = d2 ? (d2.content?.[0]?.text || '') : '';

        return json({ ok: true, emailText, items: payload.items }, 200, corsHeaders);

      } else if (type === 'contact_form') {
        //  S29 (v12.60, B3): pole z formuláře se do HTML e-mailu vkládala bez ošetření a bez omezení délky.
        const K = kontaktOsetri(payload);
        const from_name = K.jmeno, from_email = K.email, msg_type = K.typ, message = K.zprava;
        const typeLabel = msg_type==='bug'?'🐛 Chyba':msg_type==='feature'?'💡 Návrh funkce':msg_type==='support'?'❓ Podpora':'📧 Zpráva';

        if (!env.RESEND_API_KEY) {
          return json({ error: 'RESEND_API_KEY není nastaven v Cloudflare Variables' }, 500, corsHeaders);
        }

        let emailSent = false;
        try {
          const resendRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              from: 'FinanceFlow <info@financeflow.cz>',
              to: ['bc.milda@gmail.com'],
              reply_to: K.emailPlatny ? K.emailSurovy : 'info@financeflow.cz',
              subject: `[FinanceFlow] ${typeLabel} od ${from_name||from_email||'Uživatel'}`,
              html: `<h2>${typeLabel}</h2>
                     <p><strong>Od:</strong> ${from_name||'–'} &lt;${from_email}&gt;</p>
                     <p><strong>Typ:</strong> ${msg_type}</p>
                     <hr>
                     <p>${(message||'').replace(/\n/g,'<br>')}</p>
                     <hr>
                     <small>Odesláno z FinanceFlow aplikace</small>`
            })
          });
          if (resendRes.ok) emailSent = true;
          else {
            const err = await resendRes.json().catch(() => ({}));
            console.log('Resend error:', JSON.stringify(err));
          }
        } catch(e) { console.log('Resend fetch error:', e.message); }

        return json({ ok: true, received: true, emailSent }, 200, corsHeaders);

      } else {
        return json({ error: `Neznamy typ: ${type}` }, 400, corsHeaders);
      }

      const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(claudeRequest)
      });

      if (!claudeRes.ok) {
        const err = await claudeRes.json().catch(() => ({}));
        return json({ error: `Claude API chyba (${claudeRes.status}): ${err?.error?.message || 'Neznámá chyba'}` }, 502, corsHeaders);
      }

      const claudeData = await claudeRes.json();
      // Zaznamenej spotrebu tokenu + naklady (per user, per typ). Neblokuje odpoved.
      if (type !== 'contact_form' && claudeData.usage) {
        try { await recordTokens(uid, type, claudeData.usage, env); } catch(_) {}
      }
      return json(claudeData, 200, corsHeaders);

    } catch (e) {
      return json({ error: 'Interni chyba: ' + e.message }, 500, corsHeaders);
    }
  }
};

// S14: stáhne a naparsuje denní kurzovní lístek ČNB → {date, rates:{EUR:25.3,...}}
// Formát ČNB: 1. řádek "DD.MM.RRRR #N", 2. řádek hlavička, dál "země|měna|množství|kód|kurz".
async function handleCnb(cors, forDate) {
  try {
    // S19 (TODO-215): ČNB vrací pro libovolné datum lístek platný v ten den
    //   (o víkendu a svátcích poslední pracovní den) – proto se datum z odpovědi
    //   vrací zpět a NEDOPOČÍTÁVÁ se na klientovi.
    let url = 'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt';
    let ttl = 1800;
    if (forDate && /^\d{2}\.\d{2}\.\d{4}$/.test(forDate)) {
      url += '?date=' + encodeURIComponent(forDate);
      ttl = 604800;   // historický lístek se už nezmění → drž ho týden
    }
    const r = await fetch(url, { cf: { cacheTtl: ttl, cacheEverything: true } });
    if (!r.ok) return json({ error: 'CNB nedostupne', status: r.status }, 502, cors);
    const txt = await r.text();
    const lines = txt.trim().split('\n');
    const dateStr = (lines[0] || '').trim().split(' ')[0]; // 25.06.2026
    const rates = {};
    for (let i = 2; i < lines.length; i++) {
      const p = lines[i].split('|');
      if (p.length < 5) continue;
      const amount = parseInt(p[2], 10) || 1;
      const code = (p[3] || '').trim();
      const rate = parseFloat((p[4] || '').replace(',', '.'));
      if (code && !isNaN(rate)) rates[code] = Math.round((rate / amount) * 10000) / 10000; // Kč za 1 jednotku
    }
    return json({ date: dateStr, rates, source: 'CNB' }, 200, { ...cors, 'Cache-Control': 'no-cache, max-age=0' });
  } catch (e) {
    return json({ error: 'CNB fetch failed', detail: String((e && e.message) || e) }, 502, cors);
  }
}

// ══════════════════════════════════════════════════════
//  S22 (Milan): OFICIÁLNÍ INFLACE Z ČSÚ  →  GET /inflace
//
//  K čemu to je: metrika „Reálný růst příjmu" ve Finančním obrazu potřebuje
//  vědět, KDE JE NULA – tedy o kolik musel příjem vzrůst, aby si člověk koupil
//  totéž co loni. Přidání o 3 % při inflaci 3 % je stání na místě, při inflaci
//  8 % propad. Bez reference by metrika chválila každé přidání.
//
//  Pozor na časté nedorozumění: index spotřebitelských cen nevydává ČNB, ale
//  ČSÚ. ČNB publikuje prognózy a měnovou politiku; tohle je statistika.
//
//  Proč přes Worker a ne rovnou z prohlížeče:
//    1) ČSÚ neposílá CORS hlavičky, prohlížeč by odpověď zahodil,
//    2) soubor je celá časová řada od roku 2000 (jednotky MB) – stahovat ho
//       každému uživateli zvlášť je plýtvání; tady se stáhne jednou a cachuje.
//
//  Cache 7 dní: ČSÚ vydává nová čísla JEDNOU MĚSÍČNĚ, kolem 10.–15. dne za
//  předchozí měsíc. Denní cache by nic nepřinesla, jen zátěž navíc.
//
//  Formát CSV (dokumentace ČSÚ, sada CEN0101E):
//    sloupce idhod, hodnota, stapro_kod, ucel_tep, ucel_cis, ucel_kod,
//            casz_kod, mesic, rok, obdobiod, obdobido, ...
//    casz_kod = C  →  meziroční index (proti stejnému měsíci loni)  ← bereme
//    casz_kod = K  →  podíl klouzavých průměrů (roční „míra inflace")
//    prázdný ucel_kod = SOUHRNNÝ index za všechny oddíly
//    `hodnota` je index v procentech; inflace = hodnota − 100.
//
//  Vracíme meziroční (C), ne klouzavý průměr (K): roční průměr reaguje se
//  zpožděním a pro srovnání s letošním růstem příjmu by zaostával.
//  Oddíly (ucel_kod 1–12) posíláme taky – appka má COICOP v coicop.js, takže
//  půjde říct „tobě potraviny zdražily o 8 %, průměru o 3 %".
// ══════════════════════════════════════════════════════
const CSU_ISC_CSV = 'https://data.csu.gov.cz/opendata/sady/CEN0101E/distribuce/csv';

//  Rozdělí CSV řádek. Položky jsou v uvozovkách, oddělovač čárka – čárka uvnitř
//  uvozovek (názvy oddílů ji obsahují) se nesmí brát jako oddělovač.
function csvRadek(line) {
  const out = [];
  let cur = '', vUvoz = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { vUvoz = !vUvoz; continue; }
    if (ch === ',' && !vUvoz) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

// ══════════════════════════════════════════════════════
//  S23 (TODO-290): OFICIÁLNÍ INFLACE Z DataStatu ČSÚ  →  GET /inflace
//  ČSÚ ukončil Veřejnou databázi; indexy jsou v DataStatu (sada CEN0101E,
//  COICOP 2018 od 1/2026). Celé CSV má přes 48 MB, proto se API ptáme JEN
//  na potřebné řádky (POST /vlastni) – odpověď má pár kB.
//  Kódy ověřeny z katalogu ČSÚ (diagnostika S23, Milan):
//    ukazatel 6134 = Index spotřebitelských cen
//    TYPUDAJE4A  IR = meziroční index (stejný měsíc loni = 100)
//    CZCOICOP2   0 = úhrn, 01–13 = oddíly (shodné s coicop 1–13 v aplikaci)
//    EKAKTIOCDS  0 = domácnosti celkem · UZ02P CZ = Česko · CasM „RRRR-MM"
//  Hodnota je index v %, inflace = hodnota − 100.
//  Vrací: inflace (úhrn, poslední měsíc), rok, mesic, oddily {kod:{mira,nazev}},
//         rada [{obd, inflace}] a radaOddily {kod:[{obd, mira}]} – 13 měsíců.
// ══════════════════════════════════════════════════════
const CSU_ODDILY = ['0','01','02','03','04','05','06','07','08','09','10','11','12','13'];

//  Rozbor CSV podle HLAVIČKY, ne podle pořadí sloupců (ČSÚ ho už jednou
//  změnil). Vrací VŠECHNY řádky s typem indexu; co z nich spočítat, rozhodne
//  csuInflaceZRadku – umí meziroční index (IR) i dopočet z bazického (IZ…).
//  Formát ověřen na předdefinovaném výběru CEN0101ET03 (S23, Milan):
//    "Ukazatel","IndicatorType","Typ indexu","TYPUDAJE4A","Území","UZ02P",
//    "Skupiny domácností","EKAKTIOCDS","Klasifikace COICOP 2018-Oddíl",
//    "CZCOICOP2.CZCOP1","…-Skupina a třída","CZCOICOP2.CZCOP23","Měsíce",
//    "CasM","Hodnota",…   hodnota s desetinnou TEČKOU („100.7").
function csuRozeber(txt) {
  const lines = txt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { chyba: 'prazdna odpoved' };
  const H = csvRadek(lines[0]).map(x => x.trim());
  const najdi = (...vz) => H.findIndex(h => vz.some(v => v.test(h)));
  const iHod = najdi(/^hodnota$/i), iObd = najdi(/^CasM$/i), iObdT = najdi(/^Měsíce$/i);
  const iOdd = najdi(/CZCOP1$/i), iOddT = najdi(/COICOP 2018-Oddíl$/i);
  const iSkup = najdi(/CZCOP23$/i), iSkupT = najdi(/Skupina a třída$/i);
  const iTyp = najdi(/^TYPUDAJE4A$/i), iTypT = najdi(/^Typ indexu$/i);
  const iDom = najdi(/^EKAKTIOCDS$/i), iDomT = najdi(/^Skupiny domácností$/i);
  const iUz = najdi(/^UZ02P$/i), iUzT = najdi(/^Území$/i);
  if (iHod < 0 || (iObd < 0 && iObdT < 0) || (iOdd < 0 && iOddT < 0)) return { chyba: 'neznama hlavicka', hlavicka: H, ukazka: lines.slice(1, 3) };
  const c = (p, i) => i >= 0 ? String(p[i] || '').trim() : '';
  const rows = [];
  for (let k = 1; k < lines.length; k++) {
    const p = csvRadek(lines[k]);
    //  jen oddíly – řádky skupin/tříd (vyplněný CZCOP23) přeskočit
    if (c(p, iSkup) || c(p, iSkupT)) continue;
    if (iDom >= 0 ? c(p, iDom) !== '0' : (iDomT >= 0 && !/celkem/i.test(c(p, iDomT)))) continue;
    if (iUz >= 0 ? c(p, iUz) !== 'CZ' : (iUzT >= 0 && !/^česko$/i.test(c(p, iUzT)))) continue;
    const obd = /^\d{4}-\d{2}$/.test(c(p, iObd)) ? c(p, iObd) : csuMesicZTextu(c(p, iObdT));
    if (!obd) continue;
    const kod = iOdd >= 0 ? c(p, iOdd) : csuOddilZNazvu(c(p, iOddT));
    if (!CSU_ODDILY.includes(kod)) continue;
    let typ = c(p, iTyp);
    if (!typ) { const t = c(p, iTypT); typ = /^meziroční index/i.test(t) ? 'IR' : /bazický index \(2025/i.test(t) ? 'IZ2025' : /bazický index \(2015/i.test(t) ? 'IZ2015' : t; }
    const hod = parseFloat(c(p, iHod).replace(/\s/g, '').replace(',', '.'));
    if (!isFinite(hod)) continue;
    rows.push({ obd, kod, typ, hod, nazev: c(p, iOddT) });
  }
  if (!rows.length) return { chyba: 'zadne radky', hlavicka: H, ukazka: lines.slice(1, 3) };
  return { rows };
}

//  Z řádků udělá meziroční inflaci po měsících a oddílech.
//   1) Když jsou řádky meziročního indexu (IR): inflace = hodnota − 100.
//   2) Jinak z BAZICKÉHO indexu: inflace(m) = I(m) / I(m − 12) × 100 − 100.
//      Předdefinovaný výběr má jen 13 měsíců → spočítá se jen poslední měsíc.
function csuInflaceZRadku(rows) {
  const ir = rows.filter(r => r.typ === 'IR');
  if (ir.length) return { zdroj: 'IR', body: ir.map(r => ({ obd: r.obd, kod: r.kod, nazev: r.nazev, mira: Math.round((r.hod - 100) * 10) / 10, raw: r.hod - 100 })) };
  const baz = ['IZ2025', 'IZ2015'].map(t => rows.filter(r => r.typ === t)).find(x => x.length);
  if (!baz) return { zdroj: null, body: [] };
  const mapa = {}; baz.forEach(r => { (mapa[r.kod] = mapa[r.kod] || {})[r.obd] = r; });
  const minus12 = o => { const [y, m] = o.split('-').map(Number); return `${y - 1}-${String(m).padStart(2, '0')}`; };
  const body = [];
  Object.keys(mapa).forEach(kod => Object.keys(mapa[kod]).forEach(o => {
    const a = mapa[kod][o], z = mapa[kod][minus12(o)];
    if (z && z.hod > 0) body.push({ obd: o, kod, nazev: a.nazev, mira: Math.round((a.hod / z.hod * 100 - 100) * 10) / 10 });
  }));
  return { zdroj: baz[0].typ, body };
}

const CSU_MESICE = ['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
function csuMesicZTextu(t) {                          // „srpen 2026" → „2026-08"
  const m = String(t || '').trim().toLowerCase().match(/^([a-zá-ž]+)\s+(\d{4})$/);
  if (!m) return '';
  const i = CSU_MESICE.indexOf(m[1]); return i < 0 ? '' : `${m[2]}-${String(i + 1).padStart(2, '0')}`;
}
//  Oficiální názvy oddílů CZ-COICOP 2018 → kód (když výběr nemá kódový sloupec).
function csuOddilZNazvu(t) {
  const x = String(t || '').trim().toLowerCase().replace(/^\d{2}\s*/, '');
  if (!x) return '';
  if (/^úhrn|^celkem/.test(x)) return '0';
  /** @type {Array<[string, RegExp]>} */
  const V = [['01',/^potraviny/],['02',/^alkohol/],['03',/^od[ěí]v/],['04',/^bydlení/],['05',/^vybavení/],['06',/^zdraví/],
             ['07',/^doprava/],['08',/^informace/],['09',/^rekreace/],['10',/^vzdělávání/],['11',/^stravov/],['12',/^pojištění/],['13',/^osobní/]];
  const h = V.find(([, re]) => re.test(x)); return h ? h[0] : '';
}

//  ZDROJE (S23, ověřeno Milanem): POST /vlastni vrací z workeru vždy 500
//  „Interní chyba serveru" (9 tvarů dotazu) → nepoužívá se. Funguje GET na výběr:
//   U – VLASTNÍ VÝBĚR v DataStatu (proměnná workeru CSU_VYBER_URL): meziroční
//       index, posledních 13+ měsíců, posouvá se sám → plný graf.
//   P – předdefinovaný výběr CEN0101ET03: bazický index za 13 měsíců →
//       spočítá se jen poslední měsíc (celkem + oddíly).
function csuZdroje(env) {
  const z = /** @type {any} */ ([]);   // pole zdrojů + vlastnost diag (typová poznámka pro editor Cloudflare)
  const u = env && env.CSU_VYBER_URL ? String(env.CSU_VYBER_URL).trim() : '';
  if (u) {
    //  Uživatel vloží buď webový odkaz (…/datastat/data/UZIVATELSKY_VYBER/<id>),
    //  nebo rovnou API odkaz – obojí převedeme na API CSV s kódy.
    const id = (u.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i) || [])[0];
    //  Dokumentace u vlastních výběrů uvádí jen ?format=CSV – kodZvlast nemusí
    //  brát. Zkusíme obojí (s kódy je rozbor jistější, bez nich funguje přes názvy).
    if (id) {
      z.push({ n: 'U1: vlastni vyber (kody)', url: `https://data.csu.gov.cz/api/dotaz/v1/data/vybery/uzivatelske/${id}?format=CSV&kodZvlast=true` });
      z.push({ n: 'U2: vlastni vyber', url: `https://data.csu.gov.cz/api/dotaz/v1/data/vybery/uzivatelske/${id}?format=CSV` });
    }
  } else {
    z.diag = 'CSU_VYBER_URL neni nastavena';
  }
  z.push({ n: 'P: vyber CEN0101ET03', url: 'https://data.csu.gov.cz/api/dotaz/v1/data/vybery/CEN0101ET03?format=CSV&kodZvlast=true' });
  return z;
}

//  S28 (v12.36, audit bod 13): PRŮMĚRNÁ ROČNÍ MÍRA INFLACE (ČSÚ: průměr cen za posledních 12 měsíců proti
//  průměru předchozích 12). Osobní inflace v aplikaci se počítá stejně (12 měsíců proti předchozím 12), meziroční
//  index (měsíc proti stejnému měsíci loni) s ní srovnatelný není – při změně trendu se liší až o půl roku.
//  Z meziročních indexů: Σ I(t) / Σ I(t−12) − 1 = průměr 12 meziročních měr vážený cenovou hladinou před rokem;
//  hladina se během roku mění o jednotky %, takže prostý průměr 12 měr sedí s ČSÚ na desetiny procenta.
//  Pro bod v měsíci t potřebuje 12 měsíců (t−11 … t); 13 bodů grafu = 24 měsíců ve výběru DataStatu.
function csuPrumerRocni(body) {
  const mapa = {};
  body.forEach(b => { (mapa[b.kod] = mapa[b.kod] || {})[b.obd] = b; });
  const zpet = (o, k) => { let [y, m] = o.split('-').map(Number); m -= k; while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; };
  const out = {};
  Object.keys(mapa).forEach(kod => {
    const r = [];
    Object.keys(mapa[kod]).sort().forEach(o => {
      const okno = []; for (let k = 0; k < 12; k++) { const b = mapa[kod][zpet(o, k)]; if (!b) return; okno.push(b.raw != null ? b.raw : b.mira); }
      r.push({ obd: o, mira: Math.round(okno.reduce((a, x) => a + x, 0) / 12 * 10) / 10 });
    });
    out[kod] = r.slice(-13);
  });
  return out;
}

//  v12.49: bazický index úhrnu (kód 0) po měsících – z něj appka počítá meziměsíční změnu a změnu od prosince.
function csuBazeZRadku(rows) {
  const baz = ['IZ2025', 'IZ2015'].map(t => (rows || []).filter(r => r.typ === t && r.kod === '0')).find(x => x.length);
  if (!baz) return [];
  const m = {}; baz.forEach(r => { if (r.hod > 0) m[r.obd] = r.hod; });
  return Object.keys(m).sort().map(o => ({ obd: o, index: m[o] })).slice(-25);
}

async function handleInflace(cors, env, request) {
  //  Cache 24 h přes Cache API; klíč obsahuje zdroj, aby se po vložení
  //  vlastního výběru hned použil a nečekalo se na vypršení staré odpovědi.
  const zdroje = csuZdroje(env);
  const CKEY = new Request('https://cache.financeflow.internal/inflace-v7/' + encodeURIComponent(zdroje[0].url));   // v12.36: + průměrná roční míra
  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  //  v12.37: …/inflace?obnovit=1 načte data od ČSÚ znovu (po úpravě výběru v DataStatu se nečeká 24 h na cache)
  let _obnovit = false;
  try { _obnovit = !!(request && new URL(request.url).searchParams.get('obnovit')); } catch (e) {}
  try {
    if (cache && !_obnovit) { const hit = await cache.match(CKEY); if (hit) { const t = await hit.text(); return new Response(t, { status: 200, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400', 'X-FF-Cache': 'HIT' } }); } }
    const pokusy = [];
    let V = null, pouzity = null, bazeRows = [];
    for (const z of zdroje) {
      let r, txt;
      try { r = await fetch(z.url, { headers: { 'Accept': 'text/csv, application/json', 'Accept-Language': 'cs' } }); txt = await r.text(); }
      catch (e) { pokusy.push({ zdroj: z.n, chyba: String(e && e.message || e) }); continue; }
      if (!r.ok) { pokusy.push({ zdroj: z.n, status: r.status, detail: txt.slice(0, 200) }); continue; }
      const X = csuRozeber(txt);
      if (X.chyba) { pokusy.push({ zdroj: z.n, status: r.status, chyba: X.chyba, hlavicka: X.hlavicka, ukazka: X.ukazka }); continue; }
      const I = csuInflaceZRadku(X.rows);
      if (!I.body.some(b => b.kod === '0')) { pokusy.push({ zdroj: z.n, chyba: 'nelze spocitat mezirocni inflaci', typy: [...new Set(X.rows.map(r => r.typ))], mesice: [...new Set(X.rows.map(r => r.obd))].sort() }); continue; }
      V = I; pouzity = z.n; bazeRows = csuBazeZRadku(X.rows); break;
    }
    if (!V) return json({ error: 'CSU: zadny zdroj neprosel', pokusy }, 502, cors);
    //  v12.49 (S29, Milan: meziměsíční inflace a inflace od začátku roku): bazický index úhrnu po měsících.
    //  Vlastní výběr mívá jen meziroční index → bazický se dočte z předdefinovaného výběru CEN0101ET03 (13 měsíců).
    //  Když se nepovede, appka ukáže jen tvoje čísla bez srovnání – hlavní odpověď se tím neshodí.
    if (!bazeRows.length) {
      try {
        const zp = zdroje[zdroje.length - 1];
        const rb = await fetch(zp.url, { headers: { 'Accept': 'text/csv, application/json', 'Accept-Language': 'cs' } });
        if (rb.ok) { const Xb = csuRozeber(await rb.text()); if (!Xb.chyba) bazeRows = csuBazeZRadku(Xb.rows); }
      } catch (e) { /* bez bazického indexu */ }
    }

    const body = V.body;
    const obdobi = [...new Set(body.map(b => b.obd))].sort();
    const posledni = [...obdobi].reverse().find(o => body.some(b => b.obd === o && b.kod === '0'));
    const rada = obdobi.map(o => { const b = body.find(x => x.obd === o && x.kod === '0'); return b ? { obd: o, inflace: b.mira } : null; }).filter(Boolean).slice(-13);
    const oddily = {}, radaOddily = {};
    body.filter(b => b.kod !== '0').forEach(b => {
      (radaOddily[b.kod] = radaOddily[b.kod] || []).push({ obd: b.obd, mira: b.mira });
      if (b.obd === posledni) oddily[b.kod] = { mira: b.mira, nazev: b.nazev };
    });
    Object.keys(radaOddily).forEach(k => { radaOddily[k].sort((a, b) => a.obd < b.obd ? -1 : 1); radaOddily[k] = radaOddily[k].slice(-13); });
    //  v12.36 (audit bod 13): průměrná roční míra – celkem i po oddílech (jen kde je 12 měsíců za sebou)
    const PR = csuPrumerRocni(body);
    const radaPrumer = (PR['0'] || []).map(x => ({ obd: x.obd, inflace: x.mira }));
    const oddilyPrumer = {}, radaOddilyPrumer = {};
    Object.keys(PR).filter(k => k !== '0').forEach(k => {
      radaOddilyPrumer[k] = PR[k];
      const p = PR[k].find(x => x.obd === posledni); if (p) oddilyPrumer[k] = { mira: p.mira, nazev: (oddily[k] || {}).nazev || '' };
    });
    const out = JSON.stringify({
      inflace: rada[rada.length - 1].inflace, rok: +posledni.slice(0, 4), mesic: +posledni.slice(5, 7), obdobi: posledni,
      oddily, rada, radaOddily, zdroj: pouzity, typIndexu: V.zdroj,
      //  v12.36: průměrná roční míra (srovnatelná s osobní inflací z účtenek); prumerMesicu = kolik bodů grafu
      //  šlo spočítat – 13 chce výběr DataStatu s 24 měsíci meziročního indexu.
      prumerRocni: radaPrumer.length && radaPrumer[radaPrumer.length - 1].obd === posledni ? radaPrumer[radaPrumer.length - 1].inflace : null,
      radaPrumer, oddilyPrumer, radaOddilyPrumer, prumerMesicu: radaPrumer.length,
      radaBaze: bazeRows.length ? bazeRows : undefined,   // v12.49: [{obd, index}] bazický index úhrnu
      mesicuVeVyberu: obdobi.length,
      //  S23: i při úspěchu vrátit, co selhalo – záloha nesmí tiše zakrýt
      //  nefunkční vlastní výběr (přesně to se stalo při prvním nastavení).
      vlastniVyber: zdroje.diag || (pokusy.some(p => /^U/.test(p.zdroj)) ? 'selhal – viz pokusy' : (/^U/.test(pouzity) ? 'ok' : '')),
      pokusy: pokusy.length ? pokusy : undefined,
      //  Předdefinovaný výběr dá jen poslední měsíc – appka podle toho pozná,
      //  že graf vývoje zatím nemá z čeho kreslit.
      radaNeuplna: rada.length < 13,
      source: 'CSU DataStat CEN0101E (COICOP 2018)',
    });
    //  Kešovat jen čistý úspěch prvního zdroje. Záložní odpověď se nekešuje,
    //  aby se opravený vlastní výběr projevil hned a ne až za 24 h.
    if (cache && !pokusy.length) { try { await cache.put(CKEY, new Response(out, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400' } })); } catch (e) {} }
    return new Response(out, { status: 200, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400' } });
  } catch (e) {
    return json({ error: 'CSU fetch failed', detail: String((e && e.message) || e) }, 502, cors);
  }
}

// ══════════════════════════════════════════════════════
//  S17.26 (TODO-153, Milan): STRIPE WEBHOOK → Premium v Firebase
//  Ověří podpis (Stripe-Signature), zjistí uid (client_reference_id), spočítá
//  premiumUntil a zapíše users/{uid}/premium přes Firebase DB Secret (ADR-053, jednodušší
//  varianta z návodu – bez service account/OAuth).
// ══════════════════════════════════════════════════════
const FIREBASE_DB_URL = 'https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app';

async function verifyStripeSignature(payload, sigHeader, secret) {
  if (!sigHeader) return false;
  const parts = Object.fromEntries(sigHeader.split(',').map(p => p.split('=')));
  const t = parts.t, v1 = parts.v1;
  if (!t || !v1) return false;
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`));
  const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
  // Timing-safe porovnání (délka je fixní – SHA-256 hex má vždy 64 znaků)
  if (hex.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}

async function stripeApi(path, env) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });
  if (!res.ok) throw new Error(`Stripe API ${path} → ${res.status}`);
  return res.json();
}

// Určí typ tieru z price ID (Milan doplní své price_... po vytvoření produktů ve Stripe)
// S17.32 (Milan): explicitní mapování price ID → tier. Milan založil i PREMIUM price ID,
// takže je využijeme jako POJISTKU: kdyby v budoucnu přibyl další produkt (např. doplněk),
// nespadne omylem do Premia jen proto, že je to předplatné. Neznámé předplatné = premium
// (zpětná kompatibilita – radši dát přístup navíc než zákazníkovi upřít, co zaplatil).
function planFromPriceId(priceId, env) {
  if (priceId === env.STRIPE_PRICE_PRO_MONTHLY || priceId === env.STRIPE_PRICE_PRO_YEARLY) return 'pro';
  if (priceId === env.STRIPE_PRICE_PREMIUM_MONTHLY || priceId === env.STRIPE_PRICE_PREMIUM_YEARLY) return 'premium';
  if (priceId === env.STRIPE_PRICE_FOUNDER || priceId === env.STRIPE_PRICE_FOUNDER_YEARLY) return 'premium';
  return 'premium';
}

// S17.28 (Milan): NEMĚNNÝ AUDIT LOG plateb. Zapisuje POUZE webhook (přes Database Secret),
// klient do něj nemá zápis ani čtení. Slouží jako serverový zdroj pravdy pro kontrolu,
// jestli Premium v users/{uid}/premium skutečně vzniklo zaplacením.
async function logPremiumEvent(uid, entry, env) {
  try {
    await fetch(`${FIREBASE_DB_URL}/premiumLog/${uid}.json?auth=${env.FIREBASE_DB_SECRET}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...entry, at: Date.now() }),
    });
  } catch (e) { console.error('audit log fail', e); }
}

async function writePremium(uid, data, env) {
  const res = await fetch(`${FIREBASE_DB_URL}/users/${uid}/premium.json?auth=${env.FIREBASE_DB_SECRET}`, {
    method: 'PATCH', // PATCH = merge, nesmaže trialUsed/createdAt
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Firebase write → ${res.status} ${await res.text()}`);
}

// Stripe subscription nemá vlastní metadata.uid (Payment Links to nenastaví), proto se
// při prvním checkoutu uloží mapování customerId→uid, aby ho renewal/cancel eventy (které
// mají jen `customer`, ne `client_reference_id`) mohly dohledat.
async function saveCustomerUidMap(customerId, uid, env) {
  await fetch(`${FIREBASE_DB_URL}/stripeCustomers/${customerId}.json?auth=${env.FIREBASE_DB_SECRET}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uid),
  });
}
async function lookupUidByCustomer(customerId, env) {
  const res = await fetch(`${FIREBASE_DB_URL}/stripeCustomers/${customerId}.json?auth=${env.FIREBASE_DB_SECRET}`);
  if (!res.ok) return null;
  return res.json(); // string uid, nebo null
}

// FIX-306 (S21): SKUTEČNĚ ATOMICKÝ inkrement počítadla zakládajících míst.
//   Původní verze dělala read → +1 → write bez jakékoli ochrany. Komentář se
//   hájil tím, že „webhook běží jen na serveru a platby chodí řídce" – jenže
//   Stripe výslovně dokumentuje, že TÝŽ event může doručit vícekrát, a dva
//   souběžné běhy workeru přečtou stejnou hodnotu a oba zapíšou tutéž +1.
//   Firebase RTDB přes REST transakce nemá, ale UMÍ compare-and-set přes ETag:
//   čtení s hlavičkou X-Firebase-ETag vrátí ETag, zápis s `if-match` projde jen
//   tehdy, když se hodnota mezitím nezměnila (jinak 412 a zkusíme znovu).
async function bumpFounderCount(env) {
  const url = `${FIREBASE_DB_URL}/stats/founderCount.json?auth=${env.FIREBASE_DB_SECRET}`;
  for (let pokus = 0; pokus < 5; pokus++) {
    const r = await fetch(url, { headers: { 'X-Firebase-ETag': 'true' } });
    if (!r.ok) throw new Error(`founderCount read → ${r.status}`);
    const etag = r.headers.get('ETag');
    const cur = (await r.json()) || 0;
    const w = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'if-match': etag },
      body: JSON.stringify(cur + 1),
    });
    if (w.ok) return cur + 1;
    if (w.status !== 412) throw new Error(`founderCount write → ${w.status}`);
    // 412 = někdo nás předběhl, přečti znovu
  }
  throw new Error('founderCount: 5× kolize při zápisu');
}

// FIX-306 (S21): ZABRÁNÍ DVOJÍMU ZPRACOVÁNÍ TÉHOŽ EVENTU.
//   Stripe doručuje at-least-once. `writePremium()` je idempotentní (PATCH stejných
//   dat nic nerozbije), ale `bumpFounderCount()` a `logPremiumEvent()` nejsou –
//   jedna platba by obsadila dvě zakládající místa a zapsala dva řádky do auditu.
//   Zamluvení je atomické: `if-match: null_etag` projde jen tehdy, když uzel
//   ještě neexistuje. Druhé doručení dostane 412 a event se přeskočí.
async function claimStripeEvent(eventId, env) {
  const url = `${FIREBASE_DB_URL}/stripeEvents/${eventId}.json?auth=${env.FIREBASE_DB_SECRET}`;
  const r = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'if-match': 'null_etag' },
    body: JSON.stringify({ at: Date.now() }),
  });
  if (r.status === 412) return false;     // už zpracováno dřív
  if (!r.ok) throw new Error(`claim → ${r.status}`);
  return true;
}

// Když zpracování selže, zámek se musí uvolnit – jinak by Stripe při opakovaném
// pokusu narazil na „už hotovo" a platba by se nikdy nedokončila.
async function releaseStripeEvent(eventId, env) {
  try {
    await fetch(`${FIREBASE_DB_URL}/stripeEvents/${eventId}.json?auth=${env.FIREBASE_DB_SECRET}`,
      { method: 'DELETE' });
  } catch (e) { console.error('release claim fail', e); }
}

async function handleStripeWebhook(request, env, cors) {
  if (!env.STRIPE_WEBHOOK_SECRET || !env.STRIPE_SECRET_KEY || !env.FIREBASE_DB_SECRET) {
    return json({ error: 'Stripe secrets nejsou nastaveny v Cloudflare Worker Variables' }, 500, cors);
  }
  const payload = await request.text();
  const sig = request.headers.get('Stripe-Signature');
  const valid = await verifyStripeSignature(payload, sig, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) return json({ error: 'Neplatný podpis' }, 400, cors);

  let event;
  try { event = JSON.parse(payload); } catch { return json({ error: 'Špatný JSON' }, 400, cors); }

  // FIX-306: zamluvit event dřív, než se cokoli zapíše. Stripe doručuje at-least-once.
  const eventId = String(event.id || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (eventId) {
    let prvni;
    try { prvni = await claimStripeEvent(eventId, env); }
    catch (e) {
      // Zámek nešel založit – radši vrátit chybu a nechat Stripe zopakovat,
      // než zpracovat event bez ochrany proti duplicitě.
      console.error('claim fail', e);
      return json({ error: 'Nelze zamluvit event' }, 500, cors);
    }
    if (!prvni) return json({ received: true, note: 'duplicitní doručení, přeskočeno' }, 200, cors);
  }

  try {
    const obj = event.data && event.data.object;

    if (event.type === 'checkout.session.completed') {
      const uid = obj.client_reference_id;
      if (!uid) return json({ received: true, note: 'chybí client_reference_id' }, 200, cors);

      if (obj.mode === 'subscription' && obj.subscription) {
        const sub = await stripeApi(`subscriptions/${obj.subscription}`, env);
        const priceId = sub.items?.data?.[0]?.price?.id || '';
        await stripeZapis(uid, sub, { stripeCustomerId: obj.customer }, env);   // v13.28: konec období + čas za body
        if (obj.customer) await saveCustomerUidMap(obj.customer, uid, env);
        await logPremiumEvent(uid, { event: 'checkout', priceId, amount: obj.amount_total,
          currency: obj.currency, customer: obj.customer, subscription: obj.subscription }, env);
        // S17.27 (Milan): zakládající cena – navýšit počítadlo obsazených míst.
        // Rozpozná se podle price ID (Milan vloží STRIPE_PRICE_FOUNDER do Worker Secrets).
        // S17.30: zakládající místo obsadí měsíční (99) i roční (990) varianta
        if (priceId && (priceId === env.STRIPE_PRICE_FOUNDER || priceId === env.STRIPE_PRICE_FOUNDER_YEARLY)) {
          await bumpFounderCount(env);
        }
        await premiumBonusZaloz(uid, obj.amount_total, env);   // v13.29: 300 bodů pro toho, kdo zákazníka pozval
      } else {
        // one-time platba (donate) – nesahá na premium
      }
    }

    //  v13.28: novější verze Stripe API má číslo předplatného v parent.subscription_details
    const fakturaSub = obj && (obj.subscription || obj.parent?.subscription_details?.subscription);
    if (event.type === 'invoice.paid' && fakturaSub) {
      const uid = await lookupUidByCustomer(obj.customer, env);
      if (uid) {
        const sub = await stripeApi(`subscriptions/${fakturaSub}`, env);
        const priceId = sub.items?.data?.[0]?.price?.id || '';
        await stripeZapis(uid, sub, {}, env);   // v13.28: konec období + čas za body
        await logPremiumEvent(uid, { event: 'renewal', priceId, amount: obj.amount_paid,
          currency: obj.currency, customer: obj.customer, invoice: obj.id }, env);
        await premiumBonusZaloz(uid, obj.amount_paid, env);   // v13.29: když první platba přišla až s fakturou (sleva 100 % při nákupu)
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const uid = await lookupUidByCustomer(obj.customer, env);
      if (uid) {
        //  v13.28: dřív se Premium vynulovalo hned – i s časem za body. Doběhne do premiumUntil (zaplacené období + body).
        const S = env.FIREBASE_DB_SECRET, cti = async c => { const r = await fetch(`${FIREBASE_DB_URL}/${c}.json?auth=${S}`); if (!r.ok) throw new Error(`Firebase read → ${r.status}`); return r.json(); };
        const p = await cti(`users/${uid}/premium`), z = await cti(`premiumBody/${uid}`);
        //  zrušené STARÉ předplatné nesmí sebrat Premium z nového; smazaný účet (žádný uzel) se znovu nezakládá
        const bezici = (z && z.sub) || (p && p.stripeSubscriptionId);
        if (p && (!bezici || bezici === obj.id || bezici === 'ano')) {
          await fetch(`${FIREBASE_DB_URL}/premiumBody/${uid}.json?auth=${S}`, { method: 'DELETE' });
          await writePremium(uid, stripePoZruseni(p, Date.now()), env);
        }
        await premiumBonusZrus(uid, env);   // v13.29: zrušení do 14 dnů od platby → zvoucí bonus nedostane
        await logPremiumEvent(uid, { event: 'canceled', customer: obj.customer }, env);
      }
    }

    return json({ received: true }, 200, cors);
  } catch (e) {
    console.error('Stripe webhook error:', e);
    // FIX-306: uvolnit zámek, ať Stripe může doručení zopakovat
    if (eventId) await releaseStripeEvent(eventId, env);
    return json({ error: String(e) }, 500, cors);
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' }
  });
}

// ════════════════════════════════════════════════════
//  KOMUNITNÍ AGREGACE (S20, TODO-235)
// ════════════════════════════════════════════════════
// Přečte community/{month}/users (jen server, přes DB Secret), spočítá statistiky
// a zapíše je do community/{month}/aggregate. Žádné uid se do agregátu nedostane.
//
// MEDIÁN místo průměru u částek: jeden člověk s extrémním měsícem by průměr
// posunul tak, že by se s ním ostatní neměli jak srovnávat. Průměr pošleme taky,
// ať si klient může vybrat.
//
// K počtu přispěvatelů (k): Milan v TODO-225 výslovně rozhodl „1 uživatel nebo
// 1000, je to ok" – respektujeme, proto 1. Agregát vždy nese `k`, takže klient
// může říct, z kolika lidí to je.
//
// TRADE-OFF, který stojí za vědomí: při k=1 je „průměr komunity" přímo hodnota
// toho jednoho člověka; při k=2 si druhý může svoje číslo odečíst a dopočítat
// to první. Anonymita tedy začíná fungovat až od několika lidí. Až uživatelů
// přibude, stačí zvednout tuhle konstantu – zbytek kódu už s tím počítá.
const COMMUNITY_MIN_N = 1;

function _median(arr) {
  if (!arr.length) return 0;
  const a = arr.slice().sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

//  v12.49 (audit S29 K3): záznam do komunitních statistik musí dávat smysl.
//  Příjem do 2 mil. Kč/měs, výdaje 0–5 mil., kategorie nezáporné a jejich součet nejvýš výdaje + 5 %.
function communityZaznamOk(u) {
  if (!u || typeof u.income !== 'number' || !isFinite(u.income) || u.income <= 0 || u.income > 2e6) return false;
  if (u.totalExp != null && (typeof u.totalExp !== 'number' || !isFinite(u.totalExp) || u.totalExp < 0 || u.totalExp > 5e6)) return false;
  if (u.savingRate != null && (typeof u.savingRate !== 'number' || !isFinite(u.savingRate) || u.savingRate > 100 || u.savingRate < -1000)) return false;
  let s = 0;
  for (const c of Object.keys(u.cats || {})) { const v = u.cats[c]; if (typeof v !== 'number' || !isFinite(v) || v < 0) return false; s += v; }
  if (typeof u.totalExp === 'number' && s > u.totalExp * 1.05 + 1) return false;
  return true;
}
function communityOrezanyPrumer(a) {
  if (!a || !a.length) return 0;
  const s = a.slice().sort((x, y) => x - y), o = s.length >= 10 ? Math.floor(s.length * 0.1) : 0;
  const v = s.slice(o, s.length - o);
  return Math.round(v.reduce((x, y) => x + y, 0) / v.length);
}

async function handleCommunityAgg(request, env, corsHeaders) {
  try {
    if (!env.FIREBASE_DB_SECRET) {
      return json({ error: 'FIREBASE_DB_SECRET není nastaven' }, 500, corsHeaders);
    }
    // Ověření voláno stejně jako u AI endpointů – endpoint smí spustit jen
    // přihlášený uživatel, ne kdokoli z internetu.
    const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    if (!idToken) return json({ error: 'Chybí Authorization header' }, 401, corsHeaders);
    const vr = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) }
    );
    if (!vr.ok) return json({ error: 'Neplatný Firebase token' }, 401, corsHeaders);
    const vd = await vr.json();
    if (!vd.users?.[0]) return json({ error: 'Uživatel nenalezen' }, 401, corsHeaders);

    let month = '';
    try { month = (await request.json()).month || ''; } catch (e) {}
    if (!/^\d{4}-\d{2}$/.test(month)) {
      const d = new Date();
      month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    }

    // Throttle: přepočítáváme nejvýš 1× za 10 minut. Bez toho by každé uložení
    // každého uživatele spustilo čtení celého uzlu.
    const cacheKey = new Request(`https://ff-comm-agg/${month}`);
    try {
      const cached = await caches.default.match(cacheKey);
      if (cached) return json({ ok: true, skipped: 'throttled', month }, 200, corsHeaders);
    } catch (e) {}

    const url = `${FIREBASE_DB_URL}/community/${month}/users.json?auth=${env.FIREBASE_DB_SECRET}`;
    const res = await fetch(url);
    if (!res.ok) return json({ error: 'Nelze načíst komunitní data' }, 502, corsHeaders);
    const users = (await res.json()) || {};

    const incomes = [], expenses = [], rates = [], incomesJ = [], expensesJ = [];
    const catSums = {}, catCounts = {}, catVals = {}, catValsJ = {};
    let vyrazeno = 0;
    //  S28 (v12.38, audit bod 16): průměr na spotřební jednotku (OECD ekvivalent domácnosti, appka posílá eq 1–10)
    const catSumsJ = {}, catCountsJ = {};
    let k = 0;
    for (const uid of Object.keys(users)) {
      const u = users[uid] || {};
      if (typeof u.income !== 'number' || u.income <= 0) continue;
      //  v12.49 (audit S29 K3): pravidla hodnoty nekontrolují → nesmyslný záznam do statistik nejde
      if (!communityZaznamOk(u)) { vyrazeno++; continue; }
      k++;
      const eq = (typeof u.eq === 'number' && u.eq >= 1 && u.eq <= 10) ? u.eq : null;
      incomes.push(u.income);
      if (typeof u.totalExp === 'number') expenses.push(u.totalExp);
      if (typeof u.savingRate === 'number') rates.push(u.savingRate);
      //  v12.49 (audit S29 K2): příjem a výdaje i na spotřební jednotku – jednotlivec se nesrovnává s rodinou
      if (eq) { incomesJ.push(u.income / eq); if (typeof u.totalExp === 'number') expensesJ.push(u.totalExp / eq); }
      const cats = u.cats || {};
      for (const c of Object.keys(cats)) {
        const v = cats[c];
        if (typeof v !== 'number' || !isFinite(v) || v < 0) continue;
        (catVals[c] = catVals[c] || []).push(v);
        catSums[c] = (catSums[c] || 0) + v;
        catCounts[c] = (catCounts[c] || 0) + 1;
        if (eq) { (catValsJ[c] = catValsJ[c] || []).push(v / eq); catSumsJ[c] = (catSumsJ[c] || 0) + v / eq; catCountsJ[c] = (catCountsJ[c] || 0) + 1; }
      }
    }

    if (k < COMMUNITY_MIN_N) {
      // Nezveřejňovat. Ať nezůstane viset starší agregát z doby, kdy lidí bylo dost.
      await fetch(`${FIREBASE_DB_URL}/community/${month}/aggregate.json?auth=${env.FIREBASE_DB_SECRET}`,
        { method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ k, enough: false, minN: COMMUNITY_MIN_N, updatedAt: Date.now() }) });
      return json({ ok: true, k, enough: false, month }, 200, corsHeaders);
    }

    const cats = {};
    for (const c of Object.keys(catSums)) {
      //  v12.49 (K3): ořezaný průměr – od 10 hodnot bez 10 % nejnižších a nejvyšších (jeden extrém průměr nestrhne)
      cats[c] = { avg: communityOrezanyPrumer(catVals[c]), n: catCounts[c] };
      if (catCountsJ[c]) { cats[c].avgJ = communityOrezanyPrumer(catValsJ[c]); cats[c].nJ = catCountsJ[c]; }
    }

    const aggregate = {
      k,                                   // počet přispěvatelů – bez uid
      enough: true,
      minN: COMMUNITY_MIN_N,
      incomeMedian:  _median(incomes),
      incomeAvg:     Math.round(incomes.reduce((a, b) => a + b, 0) / incomes.length),
      expenseMedian: _median(expenses),
      expenseAvg:    expenses.length ? Math.round(expenses.reduce((a, b) => a + b, 0) / expenses.length) : 0,
      savingRateMedian: _median(rates),
      incomeMedianJ: incomesJ.length ? _median(incomesJ) : undefined,     // v12.49 (K2): na spotřební jednotku
      expenseMedianJ: expensesJ.length ? _median(expensesJ) : undefined,
      nJ: incomesJ.length || undefined,
      vyrazeno: vyrazeno || undefined,
      cats,
      updatedAt: Date.now()
    };

    const put = await fetch(`${FIREBASE_DB_URL}/community/${month}/aggregate.json?auth=${env.FIREBASE_DB_SECRET}`,
      { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aggregate) });
    if (!put.ok) return json({ error: 'Zápis agregátu selhal' }, 502, corsHeaders);

    try {
      await caches.default.put(cacheKey,
        new Response('1', { headers: { 'Cache-Control': 'max-age=600' } }));
    } catch (e) {}

    return json({ ok: true, k, month, updatedAt: aggregate.updatedAt }, 200, corsHeaders);
  } catch (e) {
    return json({ error: 'Agregace selhala: ' + e.message }, 500, corsHeaders);
  }
}

// ══════════════════════════════════════════════════════════════════════
//  TODO-255 · ZRUŠENÍ PŘEDPLATNÉHO (S21)
//  Volá se při smazání účtu. Bez toho by Stripe účtoval dál i poté, co
//  uživatel z appky zmizel – a on by neměl kde to zrušit.
//
//  `cancel_at_period_end=true`, ne okamžité zrušení: uživatel si zaplacené
//  období dočerpá. Okamžité zrušení bez vrácení peněz by bylo horší než nic.
// ══════════════════════════════════════════════════════════════════════
async function handleCancelSubscription(request, env, cors) {
  const idToken = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
  if (!idToken) return json({ error: 'Chybí Authorization header' }, 401, cors);

  // uid VÝHRADNĚ z ověřeného tokenu – nikdy z těla požadavku
  const verifyRes = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyDtEdQw4WccmEzxXzMwPQlenqfnjoiVw4A',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) }
  );
  if (!verifyRes.ok) return json({ error: 'Neplatný Firebase token' }, 401, cors);
  const vd = await verifyRes.json();
  const uid = vd.users?.[0]?.localId;
  if (!uid) return json({ error: 'Firebase uživatel nenalezen' }, 401, cors);

  try {
    // Najdi customera podle uid. `stripeCustomers` je mapa customerId → uid,
    // takže se prochází – uživatelů s platbou je řádově málo.
    const mapRes = await fetch(`${FIREBASE_DB_URL}/stripeCustomers.json?auth=${env.FIREBASE_DB_SECRET}`);
    const mapa = (await mapRes.json()) || {};
    const customerId = Object.keys(mapa).find(cid => {
      const v = mapa[cid];
      return v === uid || (v && v.uid === uid);
    });
    if (!customerId) return json({ ok: true, note: 'žádné předplatné nenalezeno' }, 200, cors);

    // Aktivní subscriptions daného customera
    const subsRes = await fetch(
      `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(customerId)}&status=active&limit=10`,
      { headers: { 'Authorization': 'Bearer ' + env.STRIPE_SECRET_KEY } }
    );
    if (!subsRes.ok) return json({ error: 'Stripe: seznam předplatných selhal' }, 502, cors);
    const subs = await subsRes.json();
    if (!subs.data || !subs.data.length) return json({ ok: true, note: 'žádné aktivní předplatné' }, 200, cors);

    let zruseno = 0;
    for (const sub of subs.data) {
      const r = await fetch(`https://api.stripe.com/v1/subscriptions/${sub.id}`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + env.STRIPE_SECRET_KEY,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'cancel_at_period_end=true',
      });
      if (r.ok) zruseno++;
    }

    // Stopa v auditu – uzel premiumLog přežívá smazání účtu (je mimo users/)
    try {
      await fetch(`${FIREBASE_DB_URL}/premiumLog/${uid}/${Date.now()}.json?auth=${env.FIREBASE_DB_SECRET}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'cancelOnDelete', customerId, zruseno, at: Date.now() }),
      });
    } catch (e) { /* audit je bonus, ne podmínka */ }

    if (zruseno === 0) return json({ error: 'Stripe zrušení selhalo' }, 502, cors);
    return json({ ok: true, zruseno }, 200, cors);
  } catch (e) {
    console.error('cancel-subscription:', e);
    return json({ error: String(e) }, 500, cors);
  }
}
