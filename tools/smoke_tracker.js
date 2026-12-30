// FinanceFlow · smoke test · v12.48 (S29) · 📍 Tracker (tracker.js + napojení app.html/ui.js/app.js/pruvodce.js)
// Negativní kontrola: na v12.47 padá (tracker.js neexistuje, chybí stránka i položka v Měřidlech).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };

const RealDate = Date;
class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(2026, 10, 13, 10, 0, 0); } static now() { return new RealDate(2026, 10, 13, 10).getTime(); } }
const els = {}; const el = () => ({ style: {}, innerHTML: '', value: '', focus() {} });
const ls = {}; const volani = [];
let fetchOk = true;
const ctx = {
  console, Date: FakeDate, Math, JSON, Object, Array, String, Number, parseInt, parseFloat, isFinite, setTimeout: () => 0, Promise,
  localStorage: { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = v; } },
  document: { getElementById: id => els[id] || (els[id] = el()), querySelector: () => null, scrollingElement: null },
  navigator: {}, confirm: () => true, showToast: m => { ctx._toast = m; },
  fetch: async (url, o) => { volani.push({ url, o }); return { ok: fetchOk, json: async () => null }; }
};
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(R('tracker.js', '../js/tracker.js'), ctx);
const C = ctx;
const DNES = '2026-11-13';

console.log('── hodnota dne a klepnutí ──');
const ano = { id: 'a', nazev: 'Holič', rezim: 'ano', z: { '2026-11-10': 1, '2026-10-20': 3 } };
const poc = { id: 'p', nazev: 'Pivo', rezim: 'pocet', z: { '2026-11-13': 1, '2026-11-11': 2, '2026-11-07': 1, '2026-11-06': 3, '2026-10-30': 1 } };
t('ano/ne: počet >1 se bere jako 1', C.trkHodnota(ano, '2026-10-20') === 1 && C.trkHodnota(ano, '2026-11-01') === 0);
t('počet: hodnota je počet', C.trkHodnota(poc, '2026-11-06') === 3);
t('ano/ne: klepnutí přepíná 0 → 1 → 0', C.trkPoKlepnuti(ano, '2026-11-13') === 1 && C.trkPoKlepnuti(ano, '2026-11-10') === 0);
t('počet: klepnutí přidá 1', C.trkPoKlepnuti(poc, DNES) === 2 && C.trkPoKlepnuti(poc, '2026-11-01') === 1);

console.log('── datum ──');
t('rozdíl dnů přes konec letního času (25. 10.)', C.trkRozdil('2026-10-24', '2026-10-26') === 2);
t('posun přes měsíc', C.trkPosun('2026-11-01', -1) === '2026-10-31');
t('krátké datum jako v náčrtu', C.trkDatumKratce('2026-10-09') === '9. 10.');

console.log('── statistiky ──');
const s = C.trkStat(poc, DNES);
t('tento měsíc = součet počtů', s.tentoMesic === 7, s.tentoMesic);
t('minulý měsíc', s.minulyMesic === 1, s.minulyMesic);
t('naposledy dnes, předtím 11. 11.', s.naposledy === DNES && s.predtim === '2026-11-11');
t('průměrný odstup (30. 10. → 13. 11. = 14 dní / 4 mezery)', Math.abs(s.prumOdstup - 3.5) < 1e-9, s.prumOdstup);
t('nejdelší pauza 31. 10.–5. 11.', s.pauza.dni === 6 && s.pauza.od === '2026-10-31' && s.pauza.do === '2026-11-05', s.pauza);
t('série (6. a 7. 11. jsou 2 dny, ale nekončí dnes) – dnes 1', s.serie === 1, s.serie);
const ser = { rezim: 'ano', z: { '2026-11-12': 1, '2026-11-11': 1, '2026-11-10': 1, '2026-11-08': 1 } };
t('série končící včera se počítá', C.trkStat(ser, DNES).serie === 3);
t('jediný záznam = bez průměru', C.trkStat({ rezim: 'ano', z: { '2026-11-01': 1 } }, DNES).prumOdstup === null);
t('budoucí dny se nepočítají', C.trkStat({ rezim: 'ano', z: { '2026-11-20': 1 } }, DNES).celkem === 0);
t('řádek pod čárou: „tento měsíc 7×“ a průměr', JSON.stringify(C.trkStatRadek(poc, DNES)) === JSON.stringify(['tento měsíc 7×', 'průměrně každé 3,5 dne']), C.trkStatRadek(poc, DNES));
t('čeština odstupu: každé 3,5 dne · každých 23 dní · každých 5,5 dne', C.trkKazde(3.5) === 'každé 3,5 dne' && C.trkKazde(23) === 'každých 23 dní' && C.trkKazde(5.5) === 'každých 5,5 dne');
t('datum z loňska nese rok', C.trkDatumRok('2025-11-20', DNES) === '20. 11. 2025' && C.trkDatumRok('2026-11-02', DNES) === '2. 11.');
t('řádek bez záznamu', C.trkStatRadek({ rezim: 'ano', z: {} }, DNES)[1] === 'klepni na Dnes');
t('řádek se sérií', C.trkStatRadek(ser, DNES)[1] === 'série 3 dny', C.trkStatRadek(ser, DNES));

console.log('── čára s výstupky ──');
const c30 = C.trkCara(poc, DNES, 30);
const pts = c30.body.split(' ').map(p => p.split(',').map(Number));
const piky = pts.filter(p => p[1] < 44);
t('čára začíná a končí na základně', pts[0][0] === 0 && pts[0][1] === 44 && pts[pts.length - 1][0] === 218 && pts[pts.length - 1][1] === 44);
t('5 dnů s výskytem = 5 výstupků', piky.length === 5, piky.length);
t('vyšší počet = vyšší výstupek (3× nad 1×)', Math.min(...piky.map(p => p[1])) === 44 - 34 && Math.max(...piky.map(p => p[1])) === 44 - 21);
t('dnešní výstupek je úplně vpravo', Math.abs(piky[piky.length - 1][0] - (4 + 29.5 * 7)) < 0.11, piky[piky.length - 1]);
t('datum nad posledním výstupkem kromě dneška (11. 11.)', c30.datum && c30.datum.text === '11. 11.', c30.datum);
t('za 30 dní 8×', c30.pocet === 8, c30.pocet);
const c365 = C.trkCara(poc, DNES, 365);
t('rok = po týdnech (méně výstupků, sečtené)', c365.pocet === 8 && c365.body.split(' ').filter(p => +p.split(',')[1] < 44).length <= 4, c365);
t('rok: dnešek ve stejném týdnu nepřebije datum 11. 11.', c365.datum && c365.datum.text === '11. 11.', c365.datum);
t('prázdný tracker = rovná čára', C.trkCara({ rezim: 'ano', z: {} }, DNES, 30).body === '0,44 218,44');

console.log('── grafy detailu ──');
const m = C.trkMesice(poc, DNES, 12);
t('12 měsíců, poslední listopad 7×, říjen 1×', m.length === 12 && m[11].ym === '2026-11' && m[11].n === 7 && m[10].n === 1 && m[0].ym === '2025-12', m.slice(-2));
const ty = C.trkTyden(poc, DNES);
t('dny v týdnu (pá 13.+6.=4, so 7.=1, st 11.=2, pá 30.10=1)', ty[4] === 5 && ty[5] === 1 && ty[2] === 2, ty);
const kal = C.trkKalendar(poc, '2026-11');
t('listopad 2026 začíná v neděli = 6 prázdných polí', kal.slice(0, 6).every(x => x === null) && kal[6].d === 1 && kal.length === 36);

(async () => {
  console.log('── úložiště ──');
  C._isLocalMode = true; ls.ff_tracker = JSON.stringify({ p: poc });
  vm.runInContext('_trackery = null', ctx);
  await C.loadTrackery();
  t('lokální režim čte ff_tracker', C.trackerySeznam().length === 1);
  await C.trkNastavDen('p', DNES, 2);
  t('lokální režim ukládá', JSON.parse(ls.ff_tracker).p.z[DNES] === 2);

  C._isLocalMode = false;
  ctx._currentUser = { uid: 'u1', getIdToken: async () => 'tok' };
  vm.runInContext("_trackery = { p: " + JSON.stringify(poc) + " }", ctx);
  volani.length = 0;
  C.trkKlikDnes('p');
  await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  const v = volani[0] || {};
  t('klepnutí Dnes zapíše jen den: PUT …/tracker/p/z/2026-11-13 = 2', /users\/u1\/tracker\/p\/z\/2026-11-13\.json/.test(v.url) && v.o.method === 'PUT' && v.o.body === '2', v);
  volani.length = 0;
  await C.trkNastavDen('p', '2026-11-07', 0);
  t('nula = DELETE dne', volani[0] && volani[0].o.method === 'DELETE' && /z\/2026-11-07\.json/.test(volani[0].url));
  fetchOk = false;
  await C.trkNastavDen('p', '2026-11-01', 1);
  t('neuložený zápis se vrátí zpět a hlásí chybu', !vm.runInContext("_trackery.p.z['2026-11-01']", ctx) && /Nepodařilo/.test(ctx._toast));
  fetchOk = true;
  // úprava trackeru = PATCH bez z (dny se nepřepíšou)
  volani.length = 0;
  C.trkUpravit('p'); els.trkNazev = { value: 'Pivko' };
  await C.trkFormUloz();
  const u = volani[0] || {};
  t('úprava = PATCH jen názvu, barvy a režimu', u.o && u.o.method === 'PATCH' && /tracker\/p\.json/.test(u.url) && !('z' in JSON.parse(u.o.body)) && JSON.parse(u.o.body).nazev === 'Pivko', u);
  t('po úpravě zůstanou dny', Object.keys(vm.runInContext('_trackery.p.z', ctx)).length >= 4);
  // nový tracker
  volani.length = 0;
  C.trkNovy('Holič'); els.trkNazev = { value: 'Holič' };
  await C.trkFormUloz();
  const n = volani[0] || {}; const telo = n.o ? JSON.parse(n.o.body) : {};
  t('nový tracker = PUT s id, rezim ano, barva', n.o && n.o.method === 'PUT' && telo.id && telo.rezim === 'ano' && /^#[0-9a-f]{6}$/.test(telo.barva) && telo.nazev === 'Holič', telo);
  t('návrh Pivo předvolí „Počet za den“', (C.trkNovy('Pivo'), vm.runInContext('_trkView.form.rezim', ctx)) === 'pocet');
  C.trkZpet();
  els.trkNazev = { value: '   ', focus() {} }; C.trkNovy(); volani.length = 0; await C.trkFormUloz();
  t('prázdný název se neuloží', volani.length === 0 && /název/.test(ctx._toast));

  console.log('── vykreslení ──');
  C.trkZpet(); C.renderTrackerPage();
  let h = els.trackerContent.innerHTML;
  t('přehled: řádek s názvem, čárou a koulí Dnes', /class="trk-nazev"/.test(h) && /<polyline points="0,44 /.test(h) && /class="trk-koule[^"]*zapsano/.test(h) && />Dnes<span>2×<\/span>/.test(h));
  t('přehled: přepínač období', /30 dní/.test(h) && /3 měsíce/.test(h) && /Rok/.test(h));
  C.trkOtevri('p'); h = els.trackerContent.innerHTML;
  t('detail: kalendář, měsíční graf, dny v týdnu, Upravit', /Listopad 2026/.test(h) && /Výskyt po měsících/.test(h) && /Podle dne v týdnu/.test(h) && /trkUpravit\('p'\)/.test(h));
  t('detail: budoucí dny jsou zablokované a další měsíc nejde', /disabled[^>]*aria-label="20\. 11\./.test(h) && /aria-label="Další měsíc" disabled/.test(h));
  C.trkVyberDen('2026-11-06'); h = els.trackerContent.innerHTML;
  t('detail: vybraný den má − 3× +', /<b>3×<\/b>/.test(h) && /trkNastavDen\('p','2026-11-06',2\)/.test(h) && /trkNastavDen\('p','2026-11-06',4\)/.test(h));
  vm.runInContext("_trackery.x = {id:'x', nazev:'<img src=x onerror=alert(1)>', barva:'red;}</style>', rezim:'ano', kdy: 1, z:{}}", ctx);
  C.trkZpet(); h = els.trackerContent.innerHTML;
  t('název se escapuje, nesmyslná barva nahradí výchozí', !/<img src=x/.test(h) && /&lt;img/.test(h) && !/red;}/.test(h));
  vm.runInContext('_trackery = {}', ctx); C.renderTrackerPage(); h = els.trackerContent.innerHTML;
  t('prázdný stav: návrhy Holič, Pivo, Běh', /trkNovy\('Holič'\)/.test(h) && /trkNovy\('Pivo'\)/.test(h) && /Sleduj, jak často/.test(h));
  // bez přihlášení žádná smyčka (v12.46)
  ctx._currentUser = null; vm.runInContext('_trackery = null', ctx); volani.length = 0;
  C.renderTrackerPage(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  t('bez přihlášení: žádný dotaz a žádné opakované načítání', volani.length === 0 && /Načítám/.test(els.trackerContent.innerHTML));

  console.log('── napojení ──');
  const app = R('app.html', '../app.html'), ui = R('ui.js', '../js/ui.js'), aj = R('app.js', '../js/app.js'), pr = R('pruvodce.js', '../js/pruvodce.js');
  const mer = app.slice(app.indexOf('<div class="nav-label">Měřidla</div>'), app.indexOf('<div class="nav-label">Plánování</div>'));
  t('menu: Měřidla → 📍 Tracker', /showPage\('tracker',this\)/.test(mer));
  t('stránka #page-tracker s #trackerContent', /id="page-tracker"[\s\S]{0,80}id="trackerContent"/.test(app));
  t('skript tracker.js s hashem', /js\/tracker\.js\?v=[0-9a-f]{16}/.test(app));
  t('renderPage volá renderTrackerPage', /curPage==='tracker'&&typeof renderTrackerPage==='function'/.test(ui));
  t('titulek stránky', /tracker:'📍 Tracker'/.test(aj));
  t('Průvodce: kapitola Tracker s Otevřít', /id: 'tracker'[\s\S]{0,2500}page: 'tracker'/.test(pr));
  const rul = R('test_pravidla_firebase.js', '../tools/test_pravidla_firebase.js', 'sub/test_pravidla_firebase.js');
  t('test pravidel kryje users/u1/tracker', /'tracker'/.test(rul));

  console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
})();
