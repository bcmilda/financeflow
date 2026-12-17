// FinanceFlow · smoke test · v12.49 (S29) · opravy z auditu S29 + 📅 Tvoje inflace po měsících
// Negativní kontrola: na v12.48 padá (podezřelé ceny, řetězový index, přepínač akcí, AI kontext, komunita, kontrola čísel).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };
const bliz = (a, b, e) => a != null && Math.abs(a - b) <= (e || 0.06);

const NOW = new Date(2026, 10, 13, 12).getTime();
const RD = Date; class FD extends RD { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }
const inflSrc = R('inflace.js', '../js/inflace.js');
const mk = () => { const c = { console, Date: FD, Math, JSON, S: { receipts: [], categories: [], uiCfg: {} }, fmt: x => String(x), fmtB: x => String(x), czkToBase: x => x, escHtml: x => String(x), curSym: () => 'Kč', document: { getElementById: () => null }, setTimeout: () => 0 }; c.window = c; vm.createContext(c); vm.runInContext(inflSrc, c); return c; };
const uct = (date, items, store) => ({ date, store: store || 'Lidl', total: items.reduce((a, i) => a + i.price * (i.qty || 1), 0) + date.length, items });

console.log('── I1: podezřelá cena ──');
let c = mk();
c.S.receipts = [uct('2025-03-10', [{ name: 'Jogurt bily 150g', price: 12.9 }, { name: 'Chleb Sumava', price: 39.9 }, { name: 'Rohlik', price: 3.5, qty: 10 }]),
  uct('2026-03-10', [{ name: 'Jogurt bily 150g', price: 129 }, { name: 'Chleb Sumava', price: 41.9 }, { name: 'Rohlik', price: 3.9, qty: 10 }])];
let col = c._inflCollect();
t('12,90 → 129 je podezřelá (novější ze dvou cen)', col.podezrele.length === 1 && col.podezrele[0].unitPrice === 129 && col.podezrele[0].obvykla === 12.9, col.podezrele.map(o => o.unitPrice));
t('podezřelá cena není v pozorováních pro index', !col.obs.some(o => o.unitPrice === 129));
t('index už není +433 % (jen chléb a rohlík)', bliz(c._inflCompute(col.obs, NOW).firstLast, 8.1, 0.2), c._inflCompute(col.obs, NOW).firstLast);
t('karta ⚠️ nabízí otevřít účtenku a potvrdit cenu', /Podezřelá cena/.test(c._inflPodezreleCard(col.podezrele)) && /inflOtevriUctenku\(1\)/.test(c._inflPodezreleCard(col.podezrele)) && /inflPotvrdCenu\(/.test(c._inflPodezreleCard(col.podezrele)));
c.S.uiCfg.inflOk = [col.podezrele[0].key + '|2026-03-10|129'];
t('potvrzená cena se počítá', c._inflCollect().podezrele.length === 0 && c._inflCollect().obs.some(o => o.unitPrice === 129));
c = mk(); c.S.receipts = [uct('2026-01-10', [{ name: 'Maslo 250g', price: 5.49 }]), uct('2026-02-10', [{ name: 'Maslo 250g', price: 54.9 }]), uct('2026-03-10', [{ name: 'Maslo 250g', price: 56.9 }])];
col = c._inflCollect();
t('od 3 cen rozhoduje medián: chybná je ta první (5,49), ne poslední', col.podezrele.length === 1 && col.podezrele[0].unitPrice === 5.49, col.podezrele.map(o => o.unitPrice));
c = mk(); c.S.receipts = [uct('2026-01-10', [{ name: 'Pivo Plzen 0.5l', price: 30 }]), uct('2026-02-10', [{ name: 'Pivo Plzen 0.5l', price: 15, discount: 15 }])];
t('sleva 50 % podezřelá není', c._inflCollect().podezrele.length === 0);

console.log('── I6: shrinkflace ──');
c = mk(); c.gramazNaKgL = it => it.baleni ? { value: parseFloat(it.baleni) / 1000, unit: 'kg' } : null;
c.S.receipts = [uct('2025-03-10', [{ name: 'Kafe Jihlavanka', price: 120, baleni: '500 g' }]), uct('2026-03-10', [{ name: 'Kafe Jihlavanka', price: 120, baleni: '400 g' }])];
let k = c._inflCompute(c._inflCollect().obs, NOW);
t('500 g → 400 g za stejnou cenu = +25 % v indexu', bliz(k.firstLast, 25), k.firstLast);
t('sloupec Změna dál ukazuje cenu balení (0 %)', k.rows[0].pctFL === 0);

console.log('── 📅 řetězový index po měsících ──');
const JM = ['Mleko polotucne 1l', 'Maslo 250g', 'Chleb Sumava', 'Jogurt bily 150g', 'Rohlik', 'Syr eidam 30%'];
const rada = (mesicu, od, n) => { const r = []; for (let m = 0; m < mesicu; m++) { const d = new RD(od[0], od[1] + m, 10); r.push(uct(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-10', JM.slice(0, n || 6).map((x, i) => ({ name: x, price: +((20 + i * 7) * Math.pow(1.06, m / 12)).toFixed(2) })))); } return r; };
c = mk(); c.S.receipts = rada(13, [2025, 10]);      // lis 2025 … lis 2026, +6 % ročně
let Rz = c._inflRetez(c._inflCollect().obs, NOW), T = Rz.konec - 1, C = c._inflTriCisla(Rz, T);
t('meziměsíčně +0,49 % ze 6 položek', C.mom && bliz(C.mom.v, 0.49, 0.03) && C.mom.n === 6, C.mom);
t('od začátku roku (proti prosinci) +4,98 %', C.ytd && C.ytdZProsince && bliz(C.ytd.v, 4.98, 0.05), C.ytd);
t('meziročně k říjnu ještě nejde (data od listopadu) – ne poloviční číslo jako dřív', C.yoy === null);
t('stará metoda 12 proti 12 dává při 13 měsících jen ~3,2 %', bliz(c._inflCompute(c._inflCollect().obs, NOW).yoy, 3.2, 0.15));
t('meziročně k listopadu (13. měsíc dat) = 6,0 %', bliz((c._inflTriCisla(Rz, Rz.konec).yoy || {}).v, 6.0, 0.06), c._inflTriCisla(Rz, Rz.konec).yoy);
c = mk(); c.S.receipts = rada(5, [2026, 6]);         // čvc–lis 2026
Rz = c._inflRetez(c._inflCollect().obs, NOW); C = c._inflTriCisla(Rz, Rz.konec - 1);
t('bez prosince se počítá od prvního měsíce účtenek', C.ytd && !C.ytdZProsince && C.ytdOd === 2026 * 12 + 6 && bliz(C.ytd.v, (Math.pow(1.06, 3 / 12) - 1) * 100, 0.05), C);
c = mk(); c.S.receipts = rada(5, [2026, 6], 4);
Rz = c._inflRetez(c._inflCollect().obs, NOW);
t('méně než 5 položek = číslo se neukáže', c._inflTriCisla(Rz, Rz.konec - 1).mom === null && c._inflTriCisla(Rz, Rz.konec - 1).ytd === null);
c = mk(); c.S.receipts = [uct('2026-06-10', [{ name: 'Maslo 250g', price: 50 }]), uct('2026-09-10', [{ name: 'Maslo 250g', price: 55 }])];
Rz = c._inflRetez(c._inflCollect().obs, NOW);
t('nekoupená položka drží poslední cenu (červenec, srpen 0 %, září +10 %)', Rz.mesice.map(m => m.mom == null ? null : Math.round(m.mom)).slice(0, 4).join() === ',0,0,10', Rz.mesice.map(m => m.mom));
t('po posledním nákupu položka z koše vypadne', Rz.mesice[4].kos === 0);
c = mk(); c.S.receipts = rada(13, [2025, 10]);
c.S.cnbInflaceBaze = [{ obd: '2025-12', index: 100 }, { obd: '2026-09', index: 102 }, { obd: '2026-10', index: 102.3 }]; c.S.cnbInflaceRada = [{ obd: '2026-10', inflace: 2.5 }];
let h = c._inflMesicniCard(c._inflCollect().obs).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
t('karta: tři čísla k říjnu 2026', /Tvoje inflace po měsících k říjnu 2026/.test(h) && /Za měsíc \+0,5 % říjen proti září/.test(h) && /Od začátku roku \+5,0 % proti prosinci 2025/.test(h) && /Meziročně –/.test(h), h.slice(0, 300));
t('karta: ČSÚ ke stejnému měsíci (měsíc +0,3 %, od prosince +2,3 %, meziročně +2,5 %)', /ČSÚ \+0,3 %/.test(h) && /ČSÚ \+2,3 %/.test(h) && /ČSÚ \+2,5 %/.test(h));
t('karta: běžící měsíc zvlášť a tabulka měsíc po měsíci', /Listopad zatím: \+0,5 %/.test(h) && /Měsíc po měsíci/.test(h) && /měsíc ještě běží/.test(h));

console.log('── přepínač akčních cen, názvy ──');
c = mk();
t('výchozí = akční ceny započítat', c._inflAkceNacti() === true && (c.S.uiCfg.inflAkce = 'ne', c._inflAkceNacti()) === false);
h = c._inflPrepinacAkci(7);
t('přepínač nahoře: Započítat / Bez akcí, platí pro celou stránku', /Akční ceny/.test(h) && /Započítat/.test(h) && /Bez akcí/.test(h) && /platí pro celou stránku/.test(h) && /role="radiogroup"/.test(h));
t('render: přepínač a zaklad jdou do všech karet', /_inflPrepinacAkci\(discCount(, regalCount)?\) \+ _inflMesicniCard\(zaklad\)/.test(inflSrc) && /_inflOficialniCard\(zaklad\) \+ _inflPodkategorieCard\(zaklad\)/.test(inflSrc) && !/Počítat i slevněné položky/.test(inflSrc));
t('karta se jmenuje „Pohyb cen“ (Inflace i Report)', /🧭 Pohyb cen/.test(inflSrc) && !/zdražuje nejvíc/.test(inflSrc) && /<h2>Pohyb cen<\/h2>/.test(R('report-mesicni.js', '../js/report-mesicni.js')) && !/Co tě zdražuje/.test(R('report-mesicni.js', '../js/report-mesicni.js')));
t('I7: Finanční obraz volá _inflCompute(_inflCollect().obs)', (R('projects.js', '../js/projects.js').match(/_inflCompute\(_inflCollect\(\)\.obs\)/g) || []).length === 2 && !/_inflCompute\(_inflCollect\(\)\)/.test(R('projects.js', '../js/projects.js')));

(async () => {
  console.log('── AI rádce ──');
  const ai = R('ai.js', '../js/ai.js');
  t('A1: zůstatky přes walletBalanceCZK, ne w.balance', /walletBalanceCZK\(w\.id, D\)/.test(ai) && !/reduce\(\(a,w\)=>a\+\(w\.balance\|\|0\),0\)/.test(ai));
  const a = { console, Math, String, escHtml: undefined, _aiChatHistory: [], WORKER_URL: 'https://w', poslano: null, zpravy: [] };
  a.getAuthToken = async () => 'tok'; a.buildFinanceContext = () => '=== PROFIL ===\nPříjmy 40 000 Kč';
  a.fetch = async (u, o) => { a.poslano = JSON.parse(o.body); return { ok: true, json: async () => ({ content: [{ text: 'ok' }] }) }; };
  const el = { children: [], appendChild(d) { this.children.push(d); }, scrollTop: 0, scrollHeight: 0 };
  a.document = { getElementById: () => el, createElement: () => ({}) };
  vm.createContext(a); vm.runInContext(grab(ai, 'callClaude') + '\n' + grab(ai, 'addAiMsg') + '\n' + grab(ai, 'aiSporeniFV'), a);
  await a.callClaude(a.buildFinanceContext() + '\n\nOtázka uživatele: kolik utrácím?');
  const obsah = a.poslano.payload.messages[0].content;
  t('A5: kontext je ve zprávě právě jednou', obsah.split('=== PROFIL ===').length === 2 && /Otázka uživatele: kolik utrácím\?/.test(obsah), obsah);
  a.addAiMsg('assistant', 'Kategorie <img src=x onerror=alert(1)> má **1 200 Kč**\n- tip');
  const html = el.children[0].innerHTML;
  t('A6: HTML v odpovědi se escapuje, tučné a odrážky zůstávají', !/<img/.test(html) && /&lt;img/.test(html) && /<strong>1 200 Kč<\/strong>/.test(html) && /<li /.test(html), html);
  t('A4: spoření počítá appka (1 000 Kč, 5 %, 10 let = 155 282 Kč; bez úroku 60 000)', a.aiSporeniFV(1000, 5, 10) === 155282 && a.aiSporeniFV(500, 0, 10) === 60000, a.aiSporeniFV(1000, 5, 10));
  t('A4: blok PŘEDPOČÍTÁNO je v kontextu a rychlé akce na něj odkazují', /\$\{aiPredpocty\(D, walletTotal\)\}/.test(ai) && /PŘEDPOČÍTÁNO APLIKACÍ/.test(ai) && (ai.match(/sám nepočítej/g) || []).length >= 3 && /_payoffSim\('avalanche', 0\)/.test(ai));

  console.log('── worker: kontrola čísel, komunita, ČSÚ ──');
  const w = R('worker.js', '../cloudflare-worker/worker.js');
  const W = {}; vm.createContext(W); vm.runInContext(['reportAIPovolena', 'reportAICisla', 'reportAITextOk', 'communityZaznamOk', 'communityOrezanyPrumer', 'csuBazeZRadku'].map(n => grab(w, n)).join('\n'), W);
  const data = { souhrn: { prijmy: 42350, vydaje: 31870, miraUsporPct: 24.7, pocetTransakci: 87 }, uctenky: { osobniInflacePct: 3.2 }, skupiny: [{ nazev: 'Jídlo', utrata: 9850, prumer3Mesice: 8900 }, { nazev: 'Bydlení', utrata: 12400 }] };
  const pov = W.reportAIPovolena(data), T2 = x => W.reportAITextOk(x, pov);
  t('A3: správná čísla projdou („24,7 %“, „asi 25 %“, „32 000 Kč“, „87 transakcí“)', T2('Ušetřil jsi 24,7 % příjmu.') && T2('Ušetřil jsi asi 25 % příjmu.') && T2('Výdaje 32 000 Kč.') && T2('Máš 87 transakcí.'));
  t('A3: „Míra úspor 87 %“ neprojde (87 je počet, ne procento)', !T2('Míra úspor 87 %.'));
  t('A3: „inflace 2,3 %“ neprojde (v podkladech 3,2)', !T2('Tvoje inflace 2,3 % je nízká.'));
  t('A3: „Bydlení 12 600 Kč“ neprojde (12 400)', !T2('Bydlení stálo 12 600 Kč.'));
  t('A3: dopočítaná a vymyšlená částka neprojde', !T2('O 950 Kč víc než průměr.') && !T2('Ročně ušetříš 120 000 Kč.'));
  t('K3: rozumný záznam projde', W.communityZaznamOk({ income: 40000, totalExp: 30000, savingRate: 25, cats: { 1: 9000, 4: 12000 } }));
  t('K3: nesmysly neprojdou (příjem 50 mil., záporná kategorie, kategorie nad výdaje)', !W.communityZaznamOk({ income: 5e7, totalExp: 1 }) && !W.communityZaznamOk({ income: 40000, totalExp: 30000, cats: { 1: -5 } }) && !W.communityZaznamOk({ income: 40000, totalExp: 1000, cats: { 1: 90000 } }));
  t('K3: ořezaný průměr – jeden extrém z 10 průměr nestrhne', W.communityOrezanyPrumer([5000, 5100, 5200, 5300, 5400, 5500, 5600, 5700, 5800, 900000]) === 5450 && W.communityOrezanyPrumer([100, 300]) === 200);
  t('K2: agregát nese medián na spotřební jednotku a appka ho přepočte na domácnost', /incomeMedianJ: incomesJ\.length/.test(w) && /expenseMedianJ/.test(w) && /communityData\.avgIncomeJ \* _eqM/.test(R('spolecne.js', '../js/spolecne.js')));   // v13.15 (A13)
  const bz = W.csuBazeZRadku([{ typ: 'IZ2025', kod: '0', obd: '2026-10', hod: 102.3 }, { typ: 'IZ2025', kod: '0', obd: '2026-09', hod: 102 }, { typ: 'IZ2025', kod: '01', obd: '2026-10', hod: 105 }, { typ: 'IR', kod: '0', obd: '2026-10', hod: 102.5 }]);
  t('ČSÚ: bazický index úhrnu po měsících (radaBaze)', JSON.stringify(bz) === JSON.stringify([{ obd: '2026-09', index: 102 }, { obd: '2026-10', index: 102.3 }]) && /radaBaze: bazeRows\.length/.test(w) && /cnbInflaceBaze = Array\.isArray\(d\.radaBaze\)/.test(R('projects.js', '../js/projects.js')), bz);

  console.log('── komunita: jedna cesta zápisu ──');
  const hp = R('helpers.js', '../js/helpers.js');
  const up = grab(hp, 'uploadCoicopToFirebase');
  t('K1: uploadCoicopToFirebase jen volá publishCommunityStats (žádný vlastní zápis)', /publishCommunityStats\(D \|\| getData\(\)\)/.test(up) && !/_set\(/.test(up));
  const H = { DEFAULT_CATEGORIES: [{ id: 'cat1', coicop: 1 }], isTransferTx: x => !!x.prevod, txCZK: x => x.amount * (x.kurz || 1), Object, Math }; vm.createContext(H); vm.runInContext(grab(hp, 'computeCoicopAggregates'), H);
  const ag = H.computeCoicopAggregates([{ type: 'expense', catId: 'cat1', amount: 25000 }, { type: 'expense', catId: 'cat1', amount: 1000, splitId: 's', splitParent: true }, { type: 'expense', catId: 'cat1', amount: 600, splitId: 's' }, { type: 'expense', catId: 'cat1', amount: 400, splitId: 's' },
    { type: 'expense', catId: 'cat1', amount: 10, kurz: 25 }, { type: 'expense', catId: 'cat1', amount: 5000, prevod: true }], { categories: [] });
  t('K1: rozdělená platba jednou, cizí měna v Kč, přesun ne (26 250, dřív 32 010)', ag.cats[1] === 26250, ag);
  const rul = R('database.rules.json', '../database.rules.json', 'database_rules.json');
  t('K3: pravidla – communityId jen jednou', /"communityId": \{\s*"\.write": "auth\.uid === \$uid && !data\.exists\(\)"/.test(rul));

  console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
})();
