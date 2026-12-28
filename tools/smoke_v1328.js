// FinanceFlow · smoke_v1328.js
// S31 (v13.28): Finanční obraz – nezměřené = 0, rezerva jako ve Finančním skóre · výchozí charakter výdajů ·
// Stripe × body · bonus za partnera (worker běží proti napodobené databázi, včetně pokusů o zneužití)
const fs = require('fs'), path = require('path'), vm = require('vm');
const cti = n => fs.readFileSync([path.join(__dirname, n), path.join(__dirname, '../js/' + n), path.join(__dirname, '../cloudflare-worker/' + n), path.join(__dirname, '../' + n)].find(f => fs.existsSync(f)), 'utf8');
let ok = 0, ko = 0; const t = (n, p, x) => { if (p) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const DEN = 86400000;

(async () => {
console.log('── Finanční obraz: rezerva ──');
{
  const src = cti('projects.js'), i = src.indexOf('function obrazDopadStylu('), fn = src.slice(i, src.indexOf('\n}\n', i) + 2);
  const volani = [], c = { S: { curMonth: 3, curYear: 2026 }, getData: () => ({}), _obrazOkno: () => 6, mscInterpV2: (k, x) => x, _OBRAZ_V1: { styl: [] },
    _obrazPrumer: (D, n, posun) => ({ prumer: posun ? 20000 : 25000, mesicu: 6 }), _s3Rezerva: (D, m, y, v) => { volani.push([m, y, v]); return { castka: 100000 }; } };
  vm.createContext(c); vm.runInContext(fn + ';this.f=obrazDopadStylu;', c);
  const r = c.f({}, 6);
  t('rezervu dodá stejný výpočet jako ve Finančním skóre, pro vybraný měsíc', volani.length === 1 && volani[0].join() === '3,2026,25000', volani);
  t('100 000 Kč: dřív 5 měsíců, teď 4 → −1', r.avail && Math.abs(r.zmena + 1) < 1e-9, r);
  c._s3Rezerva = () => ({ castka: 0 }); t('bez rezervy se složka neměří', c.f({}, 6).avail === false);
}

console.log('── výchozí charakter výdajů ──');
{
  const src = cti('stats.js'), i = src.indexOf('const EXPENSE_CHAR_LABELS'), c = { window: {} };
  vm.createContext(c); vm.runInContext(src.slice(i, src.indexOf('Object.assign(window,{catSubCharMapa', i)) + ';this.K=catCharakter;this.F=vydajCharakterFn;', c);
  const f = c.F({ categories: [{ id: 'b', name: 'Bydlení', type: 'expense' }, { id: 'a', name: 'Auto', type: 'expense' }, { id: 'v', name: 'Moje věc', type: 'expense' },
    { id: 'm', name: 'Auto', type: 'expense', expenseChar: 'irregular' }, { id: 'n', name: 'Splátka', type: 'expense', expenseChar: 'none' }, { id: 's', name: 'Auto', type: 'expense', subChar: [{ s: 'STK', c: 'onetime' }] }] });
  t('Bydlení a nájem pravidelné, kominík nepravidelný', f({ catId: 'b' }) === 'regular' && f({ catId: 'b', subcat: 'Nájem' }) === 'regular' && f({ catId: 'b', subcat: 'Kominík' }) === 'irregular');
  t('Auto: palivo variabilní, pojištění pravidelné', f({ catId: 'a', subcat: 'Palivo' }) === 'variable' && f({ catId: 'a', subcat: 'Pojištění auta' }) === 'regular');
  t('vlastní kategorie zůstává neurčená', f({ catId: 'v' }) === '');
  t('vlastní nastavení má přednost, i u podkategorií', f({ catId: 'm' }) === 'irregular' && f({ catId: 'm', subcat: 'Pojištění auta' }) === 'irregular');
  t('„Neurčeno“ nastavené ručně se nepřepíše', f({ catId: 'n' }) === 'none');
  t('jen vlastní podkategorie: zbytek výchozí', f({ catId: 's', subcat: 'STK' }) === 'onetime' && f({ catId: 's', subcat: 'Palivo' }) === 'variable');
  t('u příjmu se nic nepředvyplňuje', c.K({ name: 'Auto', type: 'income' }).c === '');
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
c.globalThis = c; vm.createContext(c); vm.runInContext(wk + ';globalThis.__f={stripePremiumPo,stripeBezi,stripePoZruseni,stripeKonecObdobi,partnerBonusRozhodni,refZustatek,handleStripeWebhook};', c);
const env = { FIREBASE_DB_SECRET: 'taj', STRIPE_WEBHOOK_SECRET: 'wh', STRIPE_SECRET_KEY: 'sk', STRIPE_PRICE_PREMIUM_MONTHLY: 'pm' };
const post = async (cast, token, body) => { const r = await c.__W.fetch({ method: 'POST', url: 'https://w.dev' + cast, headers: { get: h => h === 'Authorization' && token ? 'Bearer ' + token : null }, json: async () => body, text: async () => body }, env); return { s: r.status, d: await r.json() }; };

console.log('── bonus za partnera ──');
{
  const ucet = (id, o) => { UCTY['t_' + id] = Object.assign({ localId: id, email: id + '@x.cz', emailVerified: true }, o); };
  const spoj = (zv, poz, token) => { uloz(['users', zv, 'partners', poz], token === undefined ? { via: 'invite', token: 'tok' } : token); uloz(['users', poz, 'partners', zv], { via: 'partnerLink' }); };
  const pb = (kdo, komu) => post('/partner-bonus', 't_' + kdo, { partner: komu });
  const bodu = id => c.__f.refZustatek(null, null, (DB.referralBonus || {})[id]).ziskano;
  const pouziva = (id, n) => uloz(['users', id, 'data', 'transactions'], Object.fromEntries([...Array(n)].map((_, i) => ['t' + i, true])));
  ['Milan1', 'Zena01', 'Cizi01'].forEach(x => ucet(x));
  t('bez přihlášení nic', (await post('/partner-bonus', null, { partner: 'Milan1' })).s === 401);
  t('sám sobě ne', (await pb('Milan1', 'Milan1')).s === 400);
  t('nepropojení lidé nic nedostanou', (await pb('Zena01', 'Milan1')).d.stav === 'nepropojeno' && !DB.referralBonus);
  spoj('Milan1', 'Zena01');
  t('po přijetí pozvánky bonus čeká, body ještě nejsou', (await pb('Zena01', 'Milan1')).d.stav === 'ceka' && bodu('Milan1') === 0 && DB.referralBonus.Milan1.Zena01.points === 50);
  t('zvoucí si bonus nemůže potvrdit sám', (await pb('Milan1', 'Zena01')).d.stav === 'uz-udelen' && bodu('Milan1') === 0 && !DB.referralBonus.Zena01);
  ted += 13 * DEN; pouziva('Zena01', 20);
  t('13. den pořád čeká', (await pb('Zena01', 'Milan1')).d.stav === 'ceka' && bodu('Milan1') === 0);
  ted += 2 * DEN; pouziva('Zena01', 4);
  t('po 14 dnech bez aktivity (4 transakce) pořád čeká', (await pb('Zena01', 'Milan1')).d.stav === 'ceka' && bodu('Milan1') === 0);
  pouziva('Zena01', 5);
  t('po 14 dnech a 5 transakcích se připíše 50 bodů', (await pb('Zena01', 'Milan1')).d.stav === 'hotovo' && bodu('Milan1') === 50);
  t('opakované volání nepřidá nic', (await pb('Zena01', 'Milan1')).d.stav === 'hotovo' && bodu('Milan1') === 50);
  spoj('Zena01', 'Milan1');
  t('opačná pozvánka téže dvojice už nic nedá', (await pb('Milan1', 'Zena01')).d.stav === 'uz-udelen' && bodu('Zena01') === 0);
  ucet('Zena02', { email: 'ZENA01@x.cz' }); spoj('Milan1', 'Zena02');
  t('smazaný a znovu založený účet se stejným e-mailem nic nedá', (await pb('Zena02', 'Milan1')).d.stav === 'uz-udelen' && Object.keys(DB.referralBonus.Milan1).length === 1);
  ucet('Anonym', { email: undefined, emailVerified: false }); spoj('Milan1', 'Anonym');
  t('účet bez ověřeného e-mailu nic nedá', (await pb('Anonym', 'Milan1')).d.stav === 'neovereny-email');
  spoj('Milan1', 'Cizi01', true);
  t('propojení bez pozvánky (ruční ID) nic nedá', (await pb('Cizi01', 'Milan1')).d.stav === 'bez-pozvanky');
  for (let i = 1; i <= 8; i++) { ucet('Fales' + i); spoj('Milan1', 'Fales' + i); await pb('Fales' + i, 'Milan1'); }
  t('strop 5 partnerů na účet → nejvýš 250 bodů, měsíc Premium z toho není', Object.keys(DB.referralBonus.Milan1).length === 5, DB.referralBonus.Milan1);
  ucet('AAAAAA'); ucet('BBBBBB'); spoj('AAAAAA', 'BBBBBB'); spoj('BBBBBB', 'AAAAAA');
  await Promise.all([pb('AAAAAA', 'BBBBBB'), pb('BBBBBB', 'AAAAAA')]);
  t('dvě žádosti naráz z obou stran → jeden bonus', Object.keys(DB.referralBonus.AAAAAA || {}).length + Object.keys(DB.referralBonus.BBBBBB || {}).length === 1);
  ucet('CCCCCC'); ucet('DDDDDD'); spoj('CCCCCC', 'DDDDDD'); spadni = (p, m) => m === 'PUT' && p[0] === 'referralBonus';
  const v = await pb('DDDDDD', 'CCCCCC'); spadni = null;
  t('výpadek zápisu bonus nezahodí – příště se dokončí', v.s === 502 && (await pb('DDDDDD', 'CCCCCC')).d.stav === 'ceka' && DB.referralBonus.CCCCCC.DDDDDD.points === 50);
}

console.log('── Stripe × body ──');
{
  const F = c.__f, N0 = ted;
  const podpis = async pl => { const k = await c.crypto.subtle.importKey('raw', new TextEncoder().encode('wh'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); const s = await c.crypto.subtle.sign('HMAC', k, new TextEncoder().encode('1.' + pl)); return 't=1,v1=' + [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, '0')).join(''); };
  let n = 0; const udalost = async (type, object, id) => { const pl = JSON.stringify({ id: id || 'evt_' + (++n), type, data: { object } }), sig = await podpis(pl);
    const r = await F.handleStripeWebhook({ text: async () => pl, headers: { get: h => h === 'Stripe-Signature' ? sig : null } }, env, {}); return { s: r.status, d: await r.json() }; };
  const sub = (id, konec) => { SUBS[id] = { id, current_period_end: Math.round(konec / 1000), items: { data: [{ price: { id: 'pm' } }] } }; };
  const P = id => DB.users[id].premium, dnu = id => Math.round((P(id).premiumUntil - ted) / DEN);
  const body = async (id, mes) => { UCTY['t_' + id] = { localId: id, email: id + '@x.cz', emailVerified: true }; uloz(['users', id, 'referral'], { code: 'KOD' + id }); uloz(['referrals', 'KOD' + id], { uid: id, conversions: { m: { points: 500 * mes, confirmed: true } } }); kes.clear(); return post('/redeem-points', 't_' + id, {}); };

  uloz(['users', 'U1', 'premium'], { type: 'free', trialUsed: true });
  sub('s1', ted + 30 * DEN); await udalost('checkout.session.completed', { client_reference_id: 'U1', mode: 'subscription', subscription: 's1', customer: 'c1', amount_total: 9900 });
  t('nákup: Premium přesně na zaplacené období, trialUsed zůstal', dnu('U1') === 30 && P('U1').type === 'premium' && P('U1').trialUsed === true);
  t('platící uplatní 500 bodů → +30 dní', (await body('U1', 1)).d.ok === true && dnu('U1') === 60);
  ted += 30 * DEN; sub('s1', ted + 30 * DEN); await udalost('invoice.paid', { subscription: 's1', customer: 'c1', amount_paid: 9900 });
  t('obnovení předplatného body NEsmaže (dřív zmizely)', dnu('U1') === 60, dnu('U1'));
  await udalost('invoice.paid', { subscription: 's1', customer: 'c1', amount_paid: 9900 });
  t('druhá událost téhož období nic nepřičte', dnu('U1') === 60);
  ted += 30 * DEN; await udalost('customer.subscription.deleted', { id: 's1', customer: 'c1' });
  t('po zrušení doběhne ještě měsíc za body (dřív 0)', P('U1').type === 'premium' && dnu('U1') === 30 && !P('U1').stripeSubscriptionId && !DB.premiumBody.U1);
  ted += 10 * DEN; sub('s2', ted + 30 * DEN); await udalost('checkout.session.completed', { client_reference_id: 'U1', mode: 'subscription', subscription: 's2', customer: 'c1' });
  t('nové předplatné se zbytkem 20 dní za body → 50 dní', dnu('U1') === 50, dnu('U1'));
  await udalost('customer.subscription.deleted', { id: 's1', customer: 'c1' });
  t('opožděné zrušení starého předplatného nové nezruší', dnu('U1') === 50 && P('U1').stripeSubscriptionId === 's2');

  uloz(['users', 'U2', 'premium'], { type: 'free' }); uloz(['stripeCustomers', 'c2'], 'U2');
  sub('s3', ted + 30 * DEN); await udalost('checkout.session.completed', { client_reference_id: 'U2', mode: 'subscription', subscription: 's3', customer: 'c2' });
  ted += 30 * DEN; await udalost('customer.subscription.deleted', { id: 's3', customer: 'c2' });
  t('bez bodů končí Premium s koncem období', P('U2').type === 'free' && P('U2').premiumUntil === 0);
  const opak = await udalost('invoice.paid', { subscription: 's3', customer: 'c2' }, 'evt_1');
  t('dvakrát doručená událost se přeskočí', /duplicitní/.test(opak.d.note || ''));

  uloz(['users', 'U3', 'premium'], { type: 'premium', premiumUntil: ted + 5 * DEN, stripeSubscriptionId: 's4', updatedAt: ted - 25 * DEN }); uloz(['stripeCustomers', 'c3'], 'U3');
  t('předplatné z doby před v13.28: body se přičtou a přežijí obnovení', (await body('U3', 1)).d.ok === true && dnu('U3') === 35);
  ted += 5 * DEN; SUBS.s4 = { id: 's4', items: { data: [{ price: { id: 'pm' }, current_period_end: Math.round((ted + 30 * DEN) / 1000) }] } };
  await udalost('invoice.paid', { customer: 'c3', parent: { subscription_details: { subscription: 's4' } } });
  t('novější tvar dat ze Stripe (konec období u položky)', dnu('U3') === 60, dnu('U3'));

  uloz(['users', 'U4', 'premium'], { type: 'free', premiumUntil: 0, stripeSubscriptionId: 'podvrh', ms: 9e15, bodyMs: 9e15 });
  sub('s5', ted + 30 * DEN); await udalost('checkout.session.completed', { client_reference_id: 'U4', mode: 'subscription', subscription: 's5', customer: 'c4' });
  t('podvržený čas v uzlu, kam smí uživatel psát, se neuplatní', dnu('U4') === 30, dnu('U4'));
  sub('s6', NaN); SUBS.s6.current_period_end = null; const chyba = await udalost('checkout.session.completed', { client_reference_id: 'U4', mode: 'subscription', subscription: 's6', customer: 'c4' });
  t('bez konce období se nic nezapíše a Stripe to zkusí znovu', chyba.s === 500 && dnu('U4') === 30);
  const pred = JSON.stringify(DB.users); uloz(['stripeCustomers', 'c9'], 'Smazany'); await udalost('customer.subscription.deleted', { id: 'x', customer: 'c9' });
  t('zrušení u smazaného účtu účet znovu nezaloží', JSON.stringify(DB.users) === pred);
  void N0;
}

console.log('── pravidla a appka ──');
{
  const R = JSON.parse(cti('database.rules.json').replace(/^\s*\/\/.*$/gm, '')).rules, sh = cti('share.js');
  t('body za partnera a čas za body píše jen worker', R.referralBonus.$uid['.write'] === false && R.partnerBonus['.write'] === false && R.premiumBody['.write'] === false && R.premiumBody['.read'] === false);
  t('appka čte uzly, které v pravidlech jsou (partner_bonus už ne)', !/`partner_bonus/.test(sh));
  t('pozvánka se nejdřív zeptá, teprve pak zpřístupní finance', sh.indexOf("confirm('Pozvánka k propojení účtů") > 0 && sh.indexOf("confirm('Pozvánka k propojení účtů") < sh.indexOf('users/${myUid}/partners/${partnerOfUid}`),\n'));
  t('doporučovací odkaz účty nepropojuje', !/pairPartners\(/.test(sh));
  t('appka neposílá body do cizího účtu', !/users\/\$\{partnerOfUid\}\/referral/.test(sh) && !/users\/\$\{ownerUid\}\/referral/.test(sh));
  t('stejný bonus v appce i workeru', /PARTNER_BONUS_PTS = 50/.test(sh) && /REF_PARTNER_BODY = 50/.test(wk));
}
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error('❌ test spadl', e); process.exit(1); });
