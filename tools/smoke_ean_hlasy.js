// FinanceFlow · smoke_ean_hlasy.js
// S31 (v13.25): komunitní počítadlo u víc druhů pod jednou zkratkou (jogurt jahoda / mango).
//  • worker: akce 'druh' (+1, ostatním nic neubírá), oprava (starý −1, nový +1), odebrat i dalšího druhu
//  • appka: komunitní druh až od 2 hlasů, omyl s +1 se nenabídne, ✅ místo 📷, když je na výběr víc druhů
const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (...m) => m.map(x => path.join(__dirname, x)).find(p => fs.existsSync(p));
const W = fs.readFileSync(najdi('worker.js', '../cloudflare-worker/worker.js'), 'utf8').replace('export default {', 'globalThis.__w = {');
const E = fs.readFileSync(najdi('ean-sken.js', '../js/ean-sken.js'), 'utf8'), R = fs.readFileSync(najdi('receipts.js', '../js/receipts.js'), 'utf8');
let ok = 0, bad = 0;
const t = (n, p, x) => { if (p) { ok++; console.log('  ✓ ' + n); } else { bad++; console.log('  ✗ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const fn = (src, n) => { let i = src.indexOf('function ' + n + '('); if (i < 0) return ''; if (src.slice(i - 6, i) === 'async ') i -= 6;
  let d = 0, k = src.indexOf(') {', i) + 2; const z = i; for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(z, k + 1); };

const A = '4000539003004', B = '8594001040124', X = '8594003849626', K = 'billa__jogurt_bio';
const db = { community: { eanProdukty: {} } }; let uid = 'U1';
[A, B, X].forEach(e => { db.community.eanProdukty[e] = { ean: e, stav: 'nalezeno', nazev: 'Jogurt ' + e.slice(-3), nazevCesky: true, obecnyId: 'jogurt', aiKdy: 1, kv: 3, kdy: Date.now() }; });
const get = p => p.split('/').filter(Boolean).reduce((o, k) => o && o[k], db);
const set = (p, v) => { const ks = p.split('/').filter(Boolean); let o = db; ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; };
const odp = (st, b) => ({ ok: st < 400, status: st, json: async () => JSON.parse(JSON.stringify(b)), text: async () => JSON.stringify(b) });
const ctx = { console, URL, atob, btoa, crypto: globalThis.crypto, TextEncoder, setTimeout, Date, Math, JSON, Promise,
  Request: class { constructor(u) { this.url = u; } }, Response: class { constructor(b, o = {}) { this.body = b; this.status = o.status || 200; } async text() { return String(this.body); } async json() { return JSON.parse(this.body); } },
  caches: { default: { match: async () => undefined, put: async () => {} } },
  fetch: async (u, o = {}) => { u = String(u);
    if (u.includes('identitytoolkit')) return odp(200, { users: [{ localId: uid }] });
    if (!u.includes('firebasedatabase')) throw new Error('neznámé ' + u);
    const p = decodeURIComponent(u.split('.app/')[1].split('.json')[0]), m = o.method || 'GET';
    if (m === 'GET') return odp(200, get(p) ?? null);
    if (m === 'PUT') set(p, JSON.parse(o.body)); if (m === 'PATCH') set(p, { ...(get(p) || {}), ...JSON.parse(o.body) }); if (m === 'DELETE') set(p, null);
    return odp(200, {}); } };
vm.createContext(ctx); vm.runInContext(W, ctx);
const volej = async b => { const r = await ctx.handleEan({ method: 'POST', url: 'https://w/ean', json: async () => b, headers: { get: h => h === 'Origin' ? 'https://financeflow.cz' : h === 'Authorization' ? 'Bearer T' : null } }, { FIREBASE_DB_SECRET: 'S' }, {}); return r.json(); };
const pocty = () => Object.assign({}, get('community/eanPodleNazvu/' + K) || {});

//  Appka jednoho člověka nad stejným workerem
const clovek = id => {
  const S = { receipts: [], transactions: [], uiCfg: {} };
  const w = { console, S, getData: () => S, Date, hlaska: '', confirm: () => true, eanZavri() {}, rpRender() {}, save() {}, eanDotaz: async b => { uid = id; return volej(b); },
    normalizeStoreName: s => String(s || '').toLowerCase(), normName: s => String(s || '').toLowerCase(), normKey: s => String(s || '').toLowerCase(), eanNazevVyrobku: p => p.nazev, _eanProdukty: db.community.eanProdukty,
    _eanAliasy: {}, _eanKomunita: {}, _eanZamky: {}, _eanStav: {}, eanStaryKodJinde: () => 0, eanAliasKlic: () => K, _eanKlic: () => K, eanProduktZCache: e => db.community.eanProdukty[e], escHtml: String, fmtP: String, nutriNebalene: () => false };
  w.showToast = x => { w.hlaska = x; }; w.window = w; vm.createContext(w);
  vm.runInContext('const _eanHlasy = new Set();\n' + ['eanKontrola', '_eanOdmitnute', '_eanOdmitnutoMa', 'eanKomunitaSilne', 'eanDruhy', 'eanDruhyKody', 'eanJeViceDruhu', '_eanDruhyUloz', 'eanDruhPridej', 'eanDruhOdeber', '_eanNazevZCache', 'eanZapamatujOdmitnuti', 'eanZrusOdmitnuti', 'eanHlasDruhu', 'eanHlasOdeber', 'eanNechOba', 'eanPrirad', 'eanKodProKlic'].map(x => fn(E, x)).join('\n')
    + '\n' + ['_rpDruhNazev', '_rpDruhKlicVse', '_rpDruhKlic', 'rpKodIkona', 'rpDruhVyber', 'rpDruhOdeber', 'rpDruhyHTML'].map(x => fn(R, x)).join('\n'), w);
  w.uctenka = (...ean) => { w._editReceipt = { id: 'r' + Math.random(), store: 'Billa', items: ean.map(e => Object.assign({ name: 'JOGURT BIO' }, e ? { ean: e } : {})) }; };
  w.sken = async (i, kod, dalsi) => { w._eanStav = { cil: { raw: 'JOGURT BIO', obchod: 'Billa', i, ...(dalsi ? { dalsiDruh: true } : {}) }, vysledek: { ean: kod, produkt: db.community.eanProdukty[kod] } }; await w.eanPrirad(); };
  w.komunita = () => { w._eanKomunita = { [K]: pocty() }; };
  return w;
};

(async () => {
  console.log('── jeden člověk: víc druhů a omyl ──');
  const m = clovek('U1'); m.uctenka(null, null, null);
  await m.sken(0, A); await m.sken(1, B);
  t('dva druhy → každý má +1', pocty()[A] === 1 && pocty()[B] === 1, pocty());
  await m.sken(1, B); m._eanHlasy && 0; uid = 'U1'; await volej({ ean: B, akce: 'druh', klic: K });
  t('stejný člověk počítadlo podruhé nezvedne', pocty()[B] === 1, pocty());
  await m.sken(2, X); await m.sken(2, A);
  t('omyl (X) hned opravený správným kódem → X nemá žádný hlas, správné zůstaly', !pocty()[X] && pocty()[A] === 1 && pocty()[B] === 1, pocty());
  t('omyl zmizel i z výběru druhů', !m.eanDruhyKody(K).includes(X), m.eanDruhyKody(K));

  console.log('── oprava jediného kódu a „Nechat oba“ ──');
  const o = clovek('U2'); o.uctenka(null);
  await o.sken(0, X); await o.sken(0, A);
  t('překlep a oprava: starý −1, nový +1', !pocty()[X] && pocty()[A] === 2, pocty());
  o.uctenka(null); const o2 = clovek('U3'); o2.uctenka(null);
  await o2.sken(0, A); await o2.sken(0, B);
  t('druhý sken jednoho řádku = oprava: A zpátky na 2, B na 2', pocty()[A] === 2 && pocty()[B] === 2, pocty());
  o2.eanNechOba(); await new Promise(r => setTimeout(r, 30));
  t('„Nechat oba“ vrátí prvnímu jeho hlas: A 3, B 2', pocty()[A] === 3 && pocty()[B] === 2, pocty());

  console.log('── další člověk, který zkratku ještě nezná ──');
  const n = clovek('U4'); uid = 'U9'; await volej({ ean: X, akce: 'druh', klic: K }); n.uctenka(null); n.komunita();
  t('omyl s jedním hlasem se nenabídne, dva potvrzené druhy ano', n.eanDruhyKody(K).sort().join() === [A, B].sort().join(), n.eanDruhyKody(K));
  t('appka sama nehádá, který z druhů to je', n.eanKodProKlic(K, {}, n._eanKomunita, {}, {}) === null);
  const it = n._editReceipt.items[0], ik = n.rpKodIkona(it);
  t('místo 📷 zelená ✅ a pod položkou výběr druhu', ik.ikona === '✅' && ik.dalsi === true && n._rpDruhKlic(it) === K, ik);
  n._rpDruhOtevren = '0|' + A;
  t('v podrobnostech druhu je počítadlo komunity', /komunita potvrdila 3×/.test(n.rpDruhyHTML(it, 0, K)));
  n.rpDruhVyber(0, B); await new Promise(r => setTimeout(r, 30));
  t('výběr druhu = potvrzení (+1) a druhy mu zůstanou i příště', pocty()[B] === 3 && n.eanDruhyKody(K, true).length === 2, pocty());
  await n.rpDruhOdeber(0, B);
  t('✕ Odebrat ze zkratky vezme svůj hlas zpátky', pocty()[B] === 2, pocty());

  console.log('── zachované chování ──');
  const j = clovek('U5'); j.uctenka(null); j._eanKomunita = { [K]: { [A]: 5, [X]: 1 } };
  t('jeden jasný druh + omyl s +1 → doplní se sám jako dřív', (j.eanKodProKlic(K, {}, j._eanKomunita, {}, {}) || {}).ean === A);
  t('a ikona zůstává 📷, dokud kód nemá', j.rpKodIkona(j._editReceipt.items[0]).ikona === '📷');
  j._eanKomunita = { [K]: { [A]: 40, [X]: 3 } };
  t('3 omyly proti 40 hlasům nejsou další druh', j.eanDruhyKody(K).length === 0, j.eanDruhyKody(K));
  j._eanKomunita = { [K]: { [A]: 5, [B]: 4 } }; j._eanZamky = { [K]: { ean: A } };
  t('zámek od admina má přednost před výběrem', (j.eanKodProKlic(K, {}, j._eanKomunita, {}) || {}).ean === A && j.eanDruhyKody(K).length === 0);
  console.log(`\n${ok} ✓  ${bad} ✗`); process.exit(bad ? 1 : 0);
})();
