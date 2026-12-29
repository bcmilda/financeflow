// FinanceFlow · smoke_v1329.js
// S31 (v13.29): Inflace – jedna karta s jedním grafem místo tří, Pohyb cen a Skutečné slevy ve sloupcích ·
// 100 bodů za měsíc používání a 300 bodů za Premium pozvaného (worker proti napodobené databázi)
const fs = require('fs'), path = require('path'), vm = require('vm');
const cti = n => fs.readFileSync([path.join(__dirname, n), path.join(__dirname, '../js/' + n), path.join(__dirname, '../cloudflare-worker/' + n), path.join(__dirname, '../' + n)].find(f => fs.existsSync(f)), 'utf8');
let ok = 0, ko = 0; const t = (n, p, x) => { if (p) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const DEN = 86400000;

(async () => {
console.log('── Inflace: jedna karta, jeden graf ──');
{
  const NOW = new Date(2026, 11, 29, 12).getTime(), RD = Date;
  class FD extends RD { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }
  const el = { innerHTML: '' };
  const c = { console, Date: FD, Math, JSON, S: { receipts: [], categories: [{ id: 'j', name: 'Jídlo', coicop: 1 }], uiCfg: {} }, fmt: String, fmtB: x => x + ' Kč', czkToBase: x => x, escHtml: x => String(x).replace(/</g, '&lt;'), curSym: () => 'Kč',
    document: { getElementById: i => i === 'inflGraf' ? el : null }, setTimeout: () => 0, COICOP_GROUPS_DEF: [{ id: 1, name: 'Potraviny', icon: '🛒' }] };
  c.window = c; vm.createContext(c); vm.runInContext(cti('inflace.js') + ';globalThis._zisk=()=>_inflGraf;', c);
  const J = ['Mleko polotucne 1l', 'Maslo 250g', 'Chleb Sumava', 'Jogurt bily 150g', 'Rohlik', 'Syr eidam 30%'];
  const uct = (y, m, n, k) => ({ store: 'Lidl', date: `${y}-${String(m).padStart(2, '0')}-10`, total: 100 + m + y, category: 'Jídlo', items: J.slice(0, n).map((x, i) => ({ name: x, qty: 1, price: +((20 + i * 5) * k).toFixed(4) })) });
  const cist = h => h.replace(/<title>[^<]*<\/title>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  //  únor–červenec jen 2 položky, od srpna 6 → základ musí být srpen
  c.S.receipts = [2, 3, 4, 5, 6, 7].map(m => uct(2026, m, 2, m === 6 ? .8 : 1)).concat([8, 9, 10, 11, 12].map((m, i) => uct(2026, m, 6, 1 + i / 100)));
  c.S.cnbInflaceBaze = [...Array(13)].map((_, i) => { const d = new RD(2025, 10 + i, 1); return { obd: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, index: 100 + i / 10 }; });
  c.S.cnbInflaceRada = c.S.cnbInflaceBaze.map((x, i) => ({ obd: x.obd, inflace: 2 + i / 10 })); c.S.cnbInflacePrumer = 2; c.S.cnbInflaceRadaPrumer = c.S.cnbInflaceBaze.map((x, i) => ({ obd: x.obd, inflace: 2.6 - i * .05 })); c.S.cnbInflaceOddily = { '01': { mira: 3.4 } };
  const obs = c._inflCollect().obs, h = c._inflHlavniCard(obs), x = cist(h);
  t('jeden graf a čtyři dlaždice (v13.30 vrácen roční průměr)', (h.match(/<svg/g) || []).length === 1 && (h.match(/data-infl-pohled=/g) || []).length === 4);
  t('základ = první měsíc s dost položkami (srpen), ne únor se 2 položkami', /Od srpna do listopadu ČSÚ od začátku roku \+ 1,1 % 6 položek Ty \+ 3,0 %/.test(x), x.slice(0, 400));
  t('ČSÚ za stejné období (srpen → listopad)', /Od srpna do listopadu ČSÚ od začátku roku \+ 1,1 % 6 položek Ty \+ 3,0 % ČSÚ \+ 0,3 %/.test(x));
  t('řekne, proč se nezačíná od února', /Účtenky máš od února, ale aspoň 5 stejných položek k porovnání až od srpna/.test(x));
  t('meziročně: ČSÚ 3,2 %, tvoje číslo za 3 měsíce', /Meziročně proti listopadu 2025 tvoje číslo za 3 měsíce Ty – ČSÚ \+ 3,2 %/.test(x), x.slice(0, 500));
  t('dlaždice a graf ukazují stejné číslo', /O kolik zdražil tvůj koš od srpna 2026 Listopad 2026 Ty \+ 3,0 % ČSÚ \+ 0,3 % o 2,7 bodu víc než ČSÚ 6 položek/.test(x), x.slice(400, 900));
  t('roční průměr má jasné jméno a období', /Roční průměr 12 měsíců proti předchozím 12 tvoje číslo za 14 měsíců Ty – ČSÚ \+ 2,0 %/.test(x));
  c.inflGrafVyber(1); t('klepnutí na měsíc ukáže jeho čísla', /Září 2026 Ty \+ 1,0 % ČSÚ \+ 0,1 %/.test(cist(el.innerHTML)), cist(el.innerHTML).slice(0, 200));
  c.inflGrafPohled('mes'); t('přepnutí na změnu po měsících (sloupce), běžící prosinec je vidět', /Změna proti předchozímu měsíci Listopad 2026/.test(cist(el.innerHTML)) && /pro 26/.test(el.innerHTML) && /<rect[^>]*fill="#fb923c"/.test(el.innerHTML));
  t('měsíce s málo položkami sloupec nemají', !/úno 26|dub 26|čvc 26/.test(el.innerHTML));
  c.inflGrafPohled('rok'); t('meziročně: 13 měsíců ČSÚ, tvoje čára později', (el.innerHTML.match(/<circle[^>]*stroke="#60a5fa"/g) || []).length === 13 && /Tvoje čára přibude/.test(el.innerHTML));
  c.inflGrafPohled('nesmysl'); t('neznámý pohled nic nezmění', c._zisk().pohled === 'rok');
  t('skupiny: dokud nemáš 13 měsíců, sloupec „Ty“ se neukazuje', /Potraviny \+ 3,4 %/.test(x) && /Tvoje čísla po skupinách přibudou/.test(x));
  c.S.receipts = [...Array(14)].map((_, i) => { const d = new RD(2025, 10 + i, 1); return uct(d.getFullYear(), d.getMonth() + 1, 6, 1 + i / 200); });
  c.inflGrafPohled('od'); const h2 = cist(c._inflHlavniCard(c._inflCollect().obs));
  t('13 měsíců účtenek stačí na meziroční číslo (ne 24)', /Meziročně proti listopadu 2025 6 položek Ty \+ 6,0 %/.test(h2), h2.slice(0, 500));
  t('… i po skupinách', /Potraviny \+ 3,4 % \+ 6,0 %/.test(h2));
  t('od začátku roku proti prosinci', /Od začátku roku proti prosinci 2025 6 položek/.test(h2));
  c.S.receipts = []; let nacita = 0; c.nactiInflaciCSU = () => nacita++; c.S.cnbInflaceRada = null; c.S.cnbInflaceBaze = null;
  const p = cist(c._inflHlavniCard([])); t('bez účtenek a bez ČSÚ nespadne a zkusí načíst data', nacita === 1 && /Tvoje čísla se objeví/.test(p));
  const inf = cti('inflace.js');
  t('třetí „Tvoje inflace“ zmizela, první → poslední cena je u výběru', !/🧮 Tvoje inflace</.test(inf) && !/Rozdíl indexů/.test(inf) && /Od první do poslední ceny/.test(inf));
}
console.log('── Pohyb cen a Skutečné slevy ──');
{
  const inf = cti('inflace.js'), ch = cti('chytre.js');
  t('počet výrobků ve vlastním sloupci jako „3×“', /\$\{x\.polozek\}×<\/span>/.test(inf) && /Výrobků<\/span>/.test(inf));
  t('„od první ceny“ už není na každém řádku', !/· od první ceny/.test(inf) && /Porovnává se první a poslední cena/.test(inf));
  const c = { console, Math, Intl, Date, fmtB: v => v + ' Kč', escHtml: x => String(x).replace(/</g, '&lt;') }; c.window = c; vm.createContext(c); vm.runInContext(ch, c);
  const o = (k, p, d, dni) => ({ key: k, name: k + ' <b>', store: 'Penny', ts: Date.now() - dni * DEN, unitPrice: p, spend: p, discounted: d });
  const h = c.chytreSlevyCard([o('ramen', 50, false, 40), o('ramen', 40, true, 20), o('banan', 24.7, false, 40), o('banan', 24.9, true, 20)]);
  t('cena je ve vlastním sloupci, ne nalepená za názvem', /ramen &lt;b><\/span><span style="text-align:right[^>]*>50,00 Kč/.test(h) && !/běžně /.test(h), h.slice(0, 200));
  t('nadpisy oddílů výrazné', (h.match(/font-size:1rem;font-weight:800/g) || []).length === 2);
}
//  ── napodobená databáze a Stripe pro worker ──
const wk = cti('worker.js').replace(/^export default \{/m, 'globalThis.__W = {');
const DB = {}; let ted = Date.UTC(2026, 11, 28, 12);
const cesta = u => decodeURIComponent(new URL(u).pathname).replace(/\.json$/, '').split('/').filter(Boolean);
const vem = p => p.reduce((o, k) => (o == null ? null : (o[k] === undefined ? null : o[k])), DB);
const uloz = (p, v) => { let o = DB; p.slice(0, -1).forEach(k => { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }); const k = p[p.length - 1]; if (v === null) delete o[k]; else o[k] = JSON.parse(JSON.stringify(v)); };
const UCTY = {}, SUBS = {}; let spadni = null;
const odp = (b, s) => ({ ok: (s || 200) < 300, status: s || 200, headers: { get: () => 'e' }, json: async () => JSON.parse(JSON.stringify(b === undefined ? null : b)), text: async () => JSON.stringify(b) });
async function fakeFetch(u, o) {
  o = o || {}; const m = o.method || 'GET';
  if (/accounts:lookup/.test(u)) { const x = UCTY[JSON.parse(o.body).idToken]; return x ? odp({ users: [x] }) : odp({}, 400); }
  if (/api\.stripe\.com/.test(u)) return odp(SUBS[u.split('/').pop()]);
  const p = cesta(u); if (spadni && spadni(p, m)) return odp({}, 500);
  if (m === 'GET') return odp(vem(p));
  if (m === 'DELETE') { uloz(p, null); return odp(null); }
  const b = JSON.parse(o.body);
  if (o.headers && o.headers['if-match'] === 'null_etag' && vem(p) != null) return odp(null, 412);
  if (m === 'POST') { uloz(p.concat('n' + Math.random()), b); return odp({}); }
  if (m === 'PATCH') { Object.entries(b).forEach(([k, v]) => uloz(p.concat(k), v)); return odp(b); }
  uloz(p, b); return odp(b);
}
class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(ted); } static now() { return ted; } }
const kes = new Map();
const c = { console: { log() {}, warn() {}, error() {} }, fetch: fakeFetch, URL, Request: class { constructor(u) { this.url = u; } }, Response, TextEncoder, crypto: globalThis.crypto || require('crypto').webcrypto, Date: FakeDate, setTimeout, btoa, atob,
  caches: { default: { match: async r => kes.get(r.url), put: async (r, v) => { kes.set(r.url, v); } } } };
c.globalThis = c; vm.createContext(c); vm.runInContext(wk + ';globalThis.__f={stripePremiumPo,stripeBezi,stripePoZruseni,stripeKonecObdobi,partnerBonusRozhodni,refZustatek,handleStripeWebhook,mesicBonusRozhodni};', c);
const env = { FIREBASE_DB_SECRET: 'taj', STRIPE_WEBHOOK_SECRET: 'wh', STRIPE_SECRET_KEY: 'sk', STRIPE_PRICE_PREMIUM_MONTHLY: 'pm' };
const post = async (cast, token, body) => { const r = await c.__W.fetch({ method: 'POST', url: 'https://w.dev' + cast, headers: { get: h => h === 'Authorization' && token ? 'Bearer ' + token : null }, json: async () => body, text: async () => body }, env); return { s: r.status, d: await r.json() }; };

console.log('── 100 bodů za měsíc používání ──');
const ucet = (id, x) => { UCTY['t_' + id] = Object.assign({ localId: id, email: id + '@x.cz', emailVerified: true }, x); };
const F = c.__f, bodu = id => F.refZustatek(null, null, (DB.referralBonus || {})[id], ted).ziskano;
const pouziva = (id, n) => uloz(['users', id, 'data', 'transactions'], Object.fromEntries([...Array(n)].map((_, i) => ['t' + i, true])));
const pozvi = (kdo, koho, kod) => { ucet(koho); uloz(['referrals', kod, 'uid'], kdo); uloz(['referrals', kod, 'conversions', koho], { points: 50, confirmed: false, addedTs: ted }); uloz(['users', koho, 'referredBy'], { code: kod }); };
const mb = id => post('/mesic-bonus', 't_' + id, {});
{
  t('bez přihlášení nic', (await post('/mesic-bonus', null, {})).s === 401);
  ucet('Sam001'); t('kdo nebyl pozvaný, nic nepřinese', (await mb('Sam001')).d.stav === 'bez-pozvani');
  uloz(['referrals', 'KODMILAN', 'uid'], 'Milan1'); uloz(['users', 'Sam001', 'referredBy'], { code: 'KODMILAN' });
  t('kód připsaný do profilu bez skutečné registrace nestačí', (await mb('Sam001')).d.stav === 'bez-pozvani' && !DB.referralBonus);
  pozvi('Milan1', 'Petr01', 'KODMILAN'); pouziva('Petr01', 50);
  t('první den se čeká', (await mb('Petr01')).d.stav === 'ceka' && bodu('Milan1') === 0);
  ted += 31 * DEN; pouziva('Petr01', 19); t('po 30 dnech s 19 transakcemi pořád ne', (await mb('Petr01')).d.stav === 'ceka');
  pouziva('Petr01', 20); t('30 dní a 20 transakcí → 100 bodů zvoucímu', (await mb('Petr01')).d.stav === 'hotovo' && bodu('Milan1') === 100);
  await mb('Petr01'); t('podruhé už nic', bodu('Milan1') === 100);
  uloz(['referrals', 'JINYKOD', 'uid'], 'Jiny01'); uloz(['referrals', 'JINYKOD', 'conversions', 'Petr01'], { points: 50, addedTs: ted - 99 * DEN }); uloz(['users', 'Petr01', 'referredBy'], { code: 'JINYKOD' });
  t('přepsání kódu v profilu nepřinese body dalšímu', (await mb('Petr01')).d.stav === 'uz-udelen' && bodu('Jiny01') === 0);
  pozvi('Milan1', 'Petr02', 'KODMILAN'); ucet('Petr02', { email: 'PETR01@x.cz' }); pouziva('Petr02', 30); ted += 31 * DEN;
  t('znovu založený účet se stejným e-mailem nic', (await mb('Petr02')).d.stav === 'uz-udelen' && bodu('Milan1') === 100);
  pozvi('Milan1', 'Bezmai', 'KODMILAN'); ucet('Bezmai', { emailVerified: false }); pouziva('Bezmai', 30); ted += 31 * DEN;
  t('bez ověřeného e-mailu nic', (await mb('Bezmai')).d.stav === 'ceka' && bodu('Milan1') === 100);
  for (let i = 0; i < 12; i++) { pozvi('Milan1', 'Fales' + (10 + i), 'KODMILAN'); pouziva('Fales' + (10 + i), 25); } ted += 31 * DEN;
  for (let i = 0; i < 12; i++) await mb('Fales' + (10 + i));
  t('strop 10 lidí na účet', bodu('Milan1') === 1000, bodu('Milan1'));
  spadni = (p, m) => m === 'PUT' && p[0] === 'referralBonus'; pozvi('Alena1', 'Petra1', 'KODALENA'); pouziva('Petra1', 25); ted += 31 * DEN; const v = await mb('Petra1'); spadni = null;
  t('výpadek zápisu se příště dokončí', v.s === 502 && (await mb('Petra1')).d.stav === 'hotovo' && bodu('Alena1') === 100);
}
console.log('── 300 bodů za Premium pozvaného ──');
{
  const podpis = async pl => { const k = await c.crypto.subtle.importKey('raw', new TextEncoder().encode('wh'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); const s = await c.crypto.subtle.sign('HMAC', k, new TextEncoder().encode('1.' + pl)); return 't=1,v1=' + [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, '0')).join(''); };
  let n = 0; const udalost = async (type, object, id) => { const pl = JSON.stringify({ id: id || 'evt_' + (++n), type, data: { object } }), sig = await podpis(pl);
    const r = await F.handleStripeWebhook({ text: async () => pl, headers: { get: h => h === 'Stripe-Signature' ? sig : null } }, env, {}); return { s: r.status, d: await r.json() }; };
  const sub = (id, konec) => { SUBS[id] = { id, current_period_end: Math.round(konec / 1000), items: { data: [{ price: { id: 'pm' } }] } }; };
  pozvi('Zvouci', 'Platic', 'KODZVOUC'); uloz(['users', 'Platic', 'premium'], { type: 'free' }); uloz(['stripeCustomers', 'cp'], 'Platic');
  sub('sp', ted + 30 * DEN); await udalost('checkout.session.completed', { client_reference_id: 'Platic', mode: 'subscription', subscription: 'sp', customer: 'cp', amount_total: 0 });
  t('nákup za 0 Kč bonus nedá', !((DB.referralBonus || {}).Zvouci));
  await udalost('invoice.paid', { subscription: 'sp', customer: 'cp', amount_paid: 14900 });
  t('po platbě bonus čeká 14 dní', DB.referralBonus.Zvouci.Platic_premium.points === 300 && bodu('Zvouci') === 0);
  ted += 15 * DEN; t('po 14 dnech platí sám, bez dalšího kroku', bodu('Zvouci') === 300);
  ted += 15 * DEN; sub('sp', ted + 30 * DEN); await udalost('invoice.paid', { subscription: 'sp', customer: 'cp', amount_paid: 14900 });
  t('další platby už nic nepřidají', bodu('Zvouci') === 300 && Object.keys(DB.referralBonus.Zvouci).length === 1);
  await udalost('customer.subscription.deleted', { id: 'sp', customer: 'cp' }); t('zrušení později bonus nebere', bodu('Zvouci') === 300);
  pozvi('Zvouci', 'Rychly', 'KODZVOUC'); uloz(['users', 'Rychly', 'premium'], { type: 'free' }); uloz(['stripeCustomers', 'cr'], 'Rychly'); sub('sr', ted + 30 * DEN);
  await udalost('checkout.session.completed', { client_reference_id: 'Rychly', mode: 'subscription', subscription: 'sr', customer: 'cr', amount_total: 9900 }); ted += 3 * DEN;
  await udalost('customer.subscription.deleted', { id: 'sr', customer: 'cr' }); ted += 20 * DEN;
  t('zrušení do 14 dnů → bonus zmizí', bodu('Zvouci') === 300 && !DB.referralBonus.Zvouci.Rychly_premium);
  spadni = p => p[0] === 'partnerBonus'; pozvi('Zvouci', 'Vypade', 'KODZVOUC'); uloz(['users', 'Vypade', 'premium'], { type: 'free' }); sub('sv', ted + 30 * DEN);
  const v = await udalost('checkout.session.completed', { client_reference_id: 'Vypade', mode: 'subscription', subscription: 'sv', customer: 'cv', amount_total: 9900 }); spadni = null;
  t('chyba bonusu nikdy neshodí platbu', v.s === 200 && DB.users.Vypade.premium.type === 'premium');
  const sh = cti('share.js'), k = { Object, Number, Date }; vm.createContext(k); vm.runInContext(sh.slice(sh.indexOf('function refBody('), sh.indexOf('async function refNactiBody')), k);
  t('appka počítá body stejně jako worker', [DB.referralBonus.Zvouci, DB.referralBonus.Milan1, DB.referralBonus.Alena1].every(b => k.refBody(null, null, b, ted).earned === F.refZustatek(null, null, b, ted).zbyva));
  t('stejné částky v appce i workeru', /month1:\s+100,/.test(sh) && /premium:\s+300,/.test(sh) && /REF_MESIC_BODY = 100/.test(wk) && /REF_PREMIUM_BODY = 300/.test(wk));
}
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error('❌ test spadl', e); process.exit(1); });
