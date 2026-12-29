// FinanceFlow · v13.30 · kalkulacky.js · 2026-12-29
// ══════════════════════════════════════════════════════════════════════
//  🧮 KALKULAČKY (TODO-356 + TODO-355, Session 27)
//  cesta: menu → Nástroje → 🧮 Kalkulačky
//
//  Jedna stránka, která se bude rozvíjet. Každá kalkulačka je rozklikávací karta
//  (Milan, S27: styl dlaždic s ikonou, názvem, popiskem a tlačítkem „Otevřít →"):
//    · sbalená ukazuje hlavní výsledek z tvých dat (dá se přečíst bez klepnutí),
//    · otevřená ukáže vstupy předvyplněné z dat, vějíř Monte Carlo, tabulku a postup.
//  Otevřená je vždy jen jedna karta (rozbaluje se v kartě, ne v okně – vzor ADR-223).
//
//  Výsledek není jedno číslo, ale pásmo: appka si 2 000× „přehraje" budoucnost
//  s tím, jak se tvoje výdaje skutečně měnily (Monte Carlo). Pevný seed → při každém
//  překreslení stejná čísla, v testech přesně ověřitelná.
//
//  Výpočty jsou čisté funkce (kalkRezerva, kalkInvestice, kalkDoVyplaty, kalk*Data),
//  vykreslení zvlášť (render*). Ruční hodnoty jsou jen pohodlí jednoho prohlížeče
//  (localStorage `ffKalkStav`) – null = „z tvých dat".
//  Kalkulačky počítají k DNEŠKU, ne ke zvolenému měsíci (šipky měsíce jsou skryté).
// ══════════════════════════════════════════════════════════════════════

const KALK_N = 2000;                  // počet simulací
const KALK_SEED = 2026;               // pevný seed – stejné vstupy = stejný výsledek
const KALK_LIKVIDNI = ['cash', 'account', 'savings', 'other'];   // bez investic a kreditních karet
const KALK_ZLOZVYK_VZOR = /(pivo|alkohol|hospod|\bbar\b|cigaret|tabák|tabak|vape|sázk|sazk|loter|kasino|energy|energet)/i;
const MC_PCT = [5, 25, 50, 75, 95];

// ══════════════════════════════════════════════════════════════════════
//  MONTE CARLO – jádro
// ══════════════════════════════════════════════════════════════════════
//  mulberry32 – malý rychlý generátor s pevným seedem (Math.random seed nemá)
function mcRng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
//  normální rozdělení N(0,1) – Box-Muller
function mcNormal(rng) {
  let u = 0; while (u <= 1e-12) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}
//  percentil z SEŘAZENÉHO pole, lineární interpolace (P50 ze [1,2,3,4] = 2,5)
function mcPercentil(serazene, p) {
  if (!serazene || !serazene.length) return null;
  const i = (serazene.length - 1) * p / 100, lo = Math.floor(i), hi = Math.ceil(i);
  return serazene[lo] + (serazene[hi] - serazene[lo]) * (i - lo);
}
function _mcPcts(hodnoty) {
  const s = hodnoty.slice().sort((a, b) => a - b), o = {};
  MC_PCT.forEach(p => { o['p' + p] = mcPercentil(s, p); });
  return o;
}
//  mcSimuluj(n, krok, opt) → { n, hodnoty (seřazené), p5…p95, kroky: [{p5…p95}] }
//    krok(rng, i) vrací číslo (jen konečný výsledek), pole (cesta, výsledek = poslední
//    hodnota) nebo { cesta, hodnota } (cesta pro graf, hodnota pro percentily).
function mcSimuluj(n, krok, opt) {
  opt = opt || {};
  const rng = mcRng(opt.seed != null ? opt.seed : KALK_SEED);
  const konce = [], cesty = [];
  for (let i = 0; i < n; i++) {
    const r = krok(rng, i);
    if (Array.isArray(r)) { cesty.push(r); konce.push(r[r.length - 1]); }
    else if (r && typeof r === 'object') { if (r.cesta) cesty.push(r.cesta); konce.push(r.hodnota); }
    else konce.push(r);
  }
  const out = Object.assign({ n, hodnoty: konce.slice().sort((a, b) => a - b) }, _mcPcts(konce));
  if (cesty.length) {
    const L = Math.max.apply(null, cesty.map(c => c.length));
    out.kroky = [];
    for (let k = 0; k < L; k++) out.kroky.push(_mcPcts(cesty.map(c => c[Math.min(k, c.length - 1)])));
  }
  return out;
}
//  podíl simulací, které splní podmínku (0–1)
function mcPodil(hodnoty, podminka) {
  if (!hodnoty || !hodnoty.length) return 0;
  let k = 0; hodnoty.forEach(v => { if (podminka(v)) k++; });
  return k / hodnoty.length;
}

// ══════════════════════════════════════════════════════════════════════
//  DATA Z APPKY (stejná pravidla jako zbytek appky: txCZK, bez přesunů,
//  rozpadů a vyrovnání – SKILL 20)
// ══════════════════════════════════════════════════════════════════════
function _kalkStat(t) {
  return t && !t.splitParent && !t.isBalancing && !(typeof isTransferTx === 'function' && isTransferTx(t));
}
function _kalkCZK(t, D) { return typeof txCZK === 'function' ? txCZK(t, D) : (t.amount || t.amt || 0); }
function _kalkDen(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function _kalkDenKlic(d) { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }

//  Měsíční výdaje za UZAVŘENÉ měsíce (bez rozběhnutého aktuálního), nejvýš `max` zpět.
//  Měsíce bez jediného výdaje se vynechají – nezapsaný měsíc není měsíc za 0 Kč (SKILL 82).
function kalkMesicniVydaje(D, dnes, max) {
  max = max || 12; dnes = dnes ? new Date(dnes) : new Date();
  const sumy = {};
  (D.transactions || []).forEach(t => {
    if (t.type !== 'expense' || !_kalkStat(t)) return;
    const d = new Date(t.date); if (isNaN(d)) return;
    const k = d.getFullYear() * 12 + d.getMonth();
    sumy[k] = (sumy[k] || 0) + _kalkCZK(t, D);
  });
  const ted = dnes.getFullYear() * 12 + dnes.getMonth(), out = [];
  for (let i = 1; i <= max; i++) {
    const k = ted - i;
    if (sumy[k] > 0) out.push({ y: Math.floor(k / 12), m: k % 12, v: Math.round(sumy[k]) });
  }
  return out.reverse();
}

//  Úspory k dispozici = zůstatky nearchivovaných peněženek typu hotovost / běžný / spořicí / jiné.
//  Zůstatek přes walletBalanceCZK (zná zůstatek ke dni i cizí měny) – stejné číslo jako v Peněženkách.
function kalkUspory(D) {
  const pen = (D.wallets || []).filter(w => !w.archived && KALK_LIKVIDNI.includes(w.type || 'other')).map(w => ({
    nazev: w.name || 'Peněženka',
    kc: Math.round(typeof walletBalanceCZK === 'function' ? walletBalanceCZK(w.id, D) : (w.balance || 0)),
  }));
  return { celkem: pen.reduce((a, p) => a + p.kc, 0), penezenky: pen };
}

//  Čistá hodinovka z výplatnic (posledních nejvýš 6): čistá mzda ÷ (odpracováno + dovolená),
//  stejně jako řada „Čistého na placenou hodinu" v megagrafu. Bez pásek odhad z příjmu ÷ 160 h.
function kalkHodinovka(D) {
  const pasky = ((D && D.payslips) || (typeof S !== 'undefined' && S.payslips) || []).slice()
    .sort((a, b) => String(a.m).localeCompare(String(b.m))).slice(-6);
  let cisty = 0, hod = 0;
  if (typeof vyplDopocet === 'function' && typeof vyplHodinyZPasky === 'function') {
    pasky.forEach(z => {
      const h = vyplHodinyZPasky(z), c = vyplDopocet(z).cisty, hh = (h.odprac || 0) + (h.dovolenaH || 0);
      if (hh > 0 && c > 0) { cisty += c; hod += hh; }
    });
  }
  if (hod > 0) return { kc: Math.round(cisty / hod), zdroj: 'vyplatnice', pasek: pasky.length };
  const prijem = typeof computeBaseIncome === 'function' ? (computeBaseIncome(D) || 0) : 0;
  if (prijem > 0) return { kc: Math.round(prijem / 160), zdroj: 'odhad' };
  return { kc: 0, zdroj: 'nic' };
}

//  S27 (v11.91, Milan: „spíše na účtenky, případně obojí“): zlozvyk se hledá i v POLOŽKÁCH účtenek.
//  Pivo z nákupu v Penny je v transakci „Nákupy potravin“ – podle kategorie transakce ho nenajdeš.
//  Položka sedí, když má vybranou kategorii položky (itemCatId / itemSubcat), nebo když její název
//  obsahuje hledané slovo (od začátku slova, bez diakritiky: „pivo“ najde „PIVO RADEGAST 0,5L“).
//  Dvojí započtení: účtenka, jejíž transakce už se započítala podle kategorie, se přeskočí celá.
const KALK_ZLOZVYK_SLOVA = ['pivo', 'radler', 'vino', 'sekt', 'prosecco', 'vodka', 'rum', 'whisk', 'slivovic', 'fernet', 'becher', 'liker', 'tequila',
  'cigaret', 'tabak', 'iqos', 'heets', 'terea', 'marlboro', 'camel', 'petra', 'energy', 'monster', 'red bull', 'redbull', 'semtex', 'big shock'];
function _kalkBezDiak(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function kalkSlovaZTextu(txt) {
  return String(txt || '').split(/[,;\n]/).map(x => _kalkBezDiak(x).trim()).filter(x => x.length >= 2);
}
//  Krátké slovo (do 4 písmen) musí sedět na CELÉ slovo – jinak „rum“ najde „Rumunský salát“
//  a „vino“ „vinný ocet“. Delší stačí od začátku slova („cigaret“ → „cigarety“, „becher“ → „becherovka“).
//  Víceslovné („red bull“) se hledá jako sousední slova.
function _kalkSlovoVNazvu(nazev, slova) {
  if (!slova || !slova.length) return '';
  const tok = _kalkBezDiak(nazev).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  return slova.find(w => {
    const ws = _kalkBezDiak(w).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    if (!ws.length) return false;
    for (let i = 0; i + ws.length <= tok.length; i++) {
      if (ws.every((x, j) => { const t = tok[i + j], posl = j === ws.length - 1; return posl && x.length >= 5 ? t.startsWith(x) : t === x; })) return true;
    }
    return false;
  }) || '';
}
function _kalkUctenky(D) {
  const r = D.receipts || (typeof S !== 'undefined' && S && S.receipts) || [];
  return typeof rcptUnikatni === 'function' ? rcptUnikatni(r) : r;
}
//  Všechny položky účtenek s částkou v Kč a transakcí účtenky (je-li).
function _kalkPolozky(D, dnes) {
  const out = [];
  _kalkUctenky(D).forEach(r => {
    if (!r || !r.date) return;
    const d = _kalkDen(r.date); if (isNaN(d) || d > dnes) return;
    const tx = typeof rcptNajdiTx === 'function' ? rcptNajdiTx(r, D) : null;
    //  cizí měna: poměr Kč / nominál z transakce účtenky
    const fx = tx && (tx.amount || 0) ? _kalkCZK(tx, D) / tx.amount : 1;
    (r.items || []).forEach(it => {
      const kc = (typeof lineAmt === 'function' ? lineAmt(it) : ((parseFloat(it.lineTotal) || (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1)))) * fx;
      if (!kc) return;
      out.push({ it, r, tx, d, kc, cat: it.itemCatId || '', sub: it.itemSubcat || '', nazev: String(it.name || '') });
    });
  });
  return out;
}
//  Byla transakce účtenky už započtena podle kategorie? (rozdělená platba: kterákoli část)
function _kalkTxZapoctena(tx, D, sedi) {
  if (!tx || tx.type !== 'expense') return false;
  if (tx.splitParent && tx.splitId) return (D.transactions || []).some(x => x.splitId === tx.splitId && !x.splitParent && sedi(x));
  return _kalkStat(tx) && sedi(tx);
}

//  Výdajové kategorie a podkategorie, za které se za poslední rok utrácelo (pro výběr zlozvyku).
//  Počítají se transakce i položky účtenek (kategorie položky); položka účtenky, jejíž transakce
//  už má stejnou kategorii, se nepřičte.
function kalkZlozvykMoznosti(D, dnes) {
  dnes = dnes ? _kalkDen(dnes) : _kalkDen(new Date());
  const od = new Date(dnes); od.setDate(od.getDate() - 365);
  const sum = {};
  const pridej = (c, sub, a) => { if (!c) return; sum[c + '|'] = (sum[c + '|'] || 0) + a; if (sub) sum[c + '|' + sub] = (sum[c + '|' + sub] || 0) + a; };
  (D.transactions || []).forEach(t => {
    if (t.type !== 'expense' || !_kalkStat(t)) return;
    const d = new Date(t.date); if (d < od || d > dnes) return;
    pridej(t.catId || t.category, t.subcat, _kalkCZK(t, D));
  });
  _kalkPolozky(D, dnes).forEach(p => {
    if (p.d < od || !p.cat) return;
    const tc = p.tx ? (p.tx.catId || p.tx.category) : '';
    if (p.tx && !p.tx.splitParent && tc === p.cat) return;   // už je v transakci se stejnou kategorií
    if (p.tx && p.tx.rcptSplit) return;   // v12.35: rozdělená účtenka – položky už nesou její části (kategorie položek)
    pridej(p.cat, p.sub, p.kc);
  });
  return Object.keys(sum).map(k => {
    const [cat, sub] = k.split('|');
    const c = (D.categories || []).find(x => x.id === cat);
    const nazev = (c ? ((c.icon ? c.icon + ' ' : '') + c.name) : cat) + (sub ? ' › ' + sub : '');
    return { klic: k, cat, sub: sub || '', nazev, kc: Math.round(sum[k]), vzor: KALK_ZLOZVYK_VZOR.test((c ? c.name : '') + ' ' + (sub || '')) };
  }).sort((a, b) => b.kc - a.kc);
}
//  Výchozí výběr: kategorie / podkategorie, jejichž název připomíná alkohol, tabák, sázky…
//  Když se trefí celá kategorie, její podkategorie se už nepřidávají (počítaly by se dvakrát).
function kalkZlozvykVychozi(moznosti) {
  const kat = moznosti.filter(x => x.vzor && !x.sub).map(x => x.klic);
  const sub = moznosti.filter(x => x.vzor && x.sub && !kat.includes(x.cat + '|')).map(x => x.klic);
  return kat.concat(sub);
}
//  Útrata za vybrané klíče „cat|sub" („cat|" = celá kategorie) + položky účtenek (kategorie
//  položky nebo slovo v názvu). Každá transakce i položka se počítá jen jednou.
function kalkZlozvykData(D, vyber, dnes, slova) {
  dnes = dnes ? _kalkDen(dnes) : _kalkDen(new Date());
  const rokOd = new Date(dnes); rokOd.setDate(rokOd.getDate() - 365);
  const sediK = (c0, s0) => (vyber || []).some(k => { const [c, s] = k.split('|'); return c0 === c && (!s || s0 === s); });
  const sedi = t => sediK(t.catId || t.category, t.subcat);
  let rok = 0, celkem = 0, pocet = 0, prvni = null, prvniVse = null;
  const zapocti = (d, a) => { celkem += a; if (d > rokOd) rok += a; if (!prvni || d < prvni) prvni = d; };
  (D.transactions || []).forEach(t => {
    const d = new Date(t.date); if (isNaN(d) || d > dnes) return;
    if (!prvniVse || d < prvniVse) prvniVse = d;
    if (t.type !== 'expense' || !_kalkStat(t) || !sedi(t)) return;
    pocet++; zapocti(d, _kalkCZK(t, D));
  });
  //  položky účtenek
  const u = { rok: 0, celkem: 0, pocet: 0, uctenek: 0 }, top = {}, uSet = new Set();
  _kalkPolozky(D, dnes).forEach(p => {
    if (!prvniVse || p.d < prvniVse) prvniVse = p.d;
    if (_kalkTxZapoctena(p.tx, D, sedi)) return;
    const podleKat = p.cat && sediK(p.cat, p.sub), slovo = podleKat ? '' : _kalkSlovoVNazvu(p.nazev, slova);
    if (!podleKat && !slovo) return;
    zapocti(p.d, p.kc);
    u.celkem += p.kc;
    if (p.d > rokOd) {
      u.rok += p.kc; u.pocet++; uSet.add(p.r);
      const k = _kalkBezDiak(p.nazev).replace(/\s+/g, ' ').trim();
      const x = top[k] || (top[k] = { nazev: p.nazev.trim(), kc: 0, ks: 0, proc: podleKat ? 'kategorie položky' : '„' + slovo + '“' });
      x.kc += p.kc; x.ks += Math.max(1, Math.round(Math.abs(parseFloat(p.it.qty) || 1)));
    }
  });
  u.uctenek = uSet.size;
  u.rok = Math.round(u.rok); u.celkem = Math.round(u.celkem);
  u.top = Object.values(top).sort((a, b) => b.kc - a.kc).slice(0, 8).map(x => Object.assign(x, { kc: Math.round(x.kc) }));
  //  měsíční průměr z posledního roku – když data začínají později, dělí se skutečným počtem měsíců
  const mesicuDat = prvniVse ? Math.max(1, Math.min(12, Math.round((dnes - prvniVse) / (30.44 * 86400000)))) : 12;
  return { rok: Math.round(rok), celkem: Math.round(celkem), pocet: pocet + u.pocet, transakci: pocet, uctenky: u, prvni, mesicuDat, mesicne: Math.round(rok / mesicuDat) };
}

//  Do výplaty – stejný základ jako Finanční radar → 💸 Do výplaty (renderRadarPayday):
//  volné = příjmy od výplaty − výdaje od výplaty − známé budoucí platby do další výplaty.
//  Denní útrata pro simulaci = nefixní výdaje (bez kategorií s charakterem „fixní", ty kryjí
//  budoucí platby) za posledních 90 dní, den po dni včetně dní bez útraty.
function kalkDoVyplatyData(D, dnes) {
  dnes = dnes ? _kalkDen(dnes) : _kalkDen(new Date());
  if (typeof radarPaydayInfo !== 'function') return null;
  const P = radarPaydayInfo(D, dnes);
  const vCyklu = (typeof getTxByRange === 'function' ? getTxByRange(P.lastPayday, P.today, D) : []);
  const prijem = typeof incSum === 'function' ? incSum(vCyklu, D) : 0;
  const vydaje = typeof expSum === 'function' ? expSum(vCyklu, D) : 0;
  const bud = (typeof budouciGetAll === 'function' ? budouciGetAll(D, P.daysLeft + 1) : [])
    .filter(b => { const bd = _kalkDen(b.date); return bd < P.nextPayday; });
  const budouci = Math.round(bud.reduce((a, b) => a + (b.amount || 0), 0));
  const minRez = (typeof _settings !== 'undefined' && _settings) ? Math.max(0, parseInt(_settings.minReserve) || 0) : 0;
  const chOf = typeof vydajCharakterFn === 'function' ? vydajCharakterFn(D)
    : (t => ((D.categories || []).find(c => c && c.id === (t.catId || t.category)) || {}).expenseChar || '');   // v13.08: i charakter podkategorie
  const od = new Date(dnes); od.setDate(od.getDate() - 90);
  let prvni = null; const sumy = {};
  (D.transactions || []).forEach(t => {
    const d = _kalkDen(t.date); if (isNaN(d)) return;
    if (!prvni || d < prvni) prvni = d;
    if (t.type !== 'expense' || !_kalkStat(t) || d < od || d >= dnes) return;
    if (chOf(t) === 'regular') return;
    const k = _kalkDenKlic(d); sumy[k] = (sumy[k] || 0) + _kalkCZK(t, D);
  });
  const denni = [];
  const start = prvni && prvni > od ? prvni : od;
  for (let d = new Date(start); d < dnes; d.setDate(d.getDate() + 1)) denni.push(Math.round(sumy[_kalkDenKlic(d)] || 0));
  return { P, prijem: Math.round(prijem), vydaje: Math.round(vydaje), budouci, volne: Math.round(prijem - vydaje - budouci), minRez, denni };
}

// ══════════════════════════════════════════════════════════════════════
//  VÝPOČTY KALKULAČEK (čisté funkce)
// ══════════════════════════════════════════════════════════════════════
//  🛟 Rezerva: každý měsíc náhodně jeden ze skutečných měsíců výdajů (× měřítko,
//  − omezení v krizi) mínus příjem během výpadku. Výsledek = kolik měsíců úspory vydrží.
function kalkRezerva(v) {
  const vyd = (v.vydaje || []).filter(x => x > 0);
  if (!vyd.length) return null;
  const H = v.horizont || 60, mer = v.meritko || 1, omez = Math.min(0.9, Math.max(0, v.omezeni || 0)), prij = v.prijem || 0;
  const sim = mcSimuluj(v.n || KALK_N, rng => {
    let b = v.uspory || 0, vydrzi = null; const cesta = [b];
    if (b <= 0) vydrzi = 0;
    for (let k = 1; k <= H; k++) {
      const e = vyd[Math.floor(rng() * vyd.length)] * mer * (1 - omez) - prij;
      const pred = b; b -= e; cesta.push(Math.round(b));
      if (vydrzi === null && b < 0) vydrzi = (k - 1) + (e > 0 ? Math.max(0, pred) / e : 0);
    }
    return { cesta, hodnota: vydrzi === null ? H : vydrzi };
  }, { seed: v.seed });
  return {
    sim, horizont: H,
    median: sim.p50, p10: mcPercentil(sim.hodnoty, 10),
    pst3: mcPodil(sim.hodnoty, x => x >= 3), pst6: mcPodil(sim.hodnoty, x => x >= 6),
    prumer: vyd.reduce((a, x) => a + x, 0) / vyd.length * mer * (1 - omez),
  };
}

//  📈 „Kdyby se investovalo": měsíčně vklad, roční výnos s rozptylem (normální rozdělení
//  měsíčních výnosů). Cesta po letech (rok 0 = 0 Kč).
function kalkInvestice(v) {
  const let_ = Math.max(1, Math.min(40, Math.round(v.let || 10))), mes = v.mesicne || 0;
  const mu = (v.vynos || 0) / 100 / 12, sd = (v.volatilita || 0) / 100 / Math.sqrt(12);
  const sim = mcSimuluj(v.n || KALK_N, rng => {
    let b = 0; const cesta = [0];
    for (let m = 1; m <= let_ * 12; m++) {
      const r = Math.max(-0.95, mu + sd * mcNormal(rng));
      b = b * (1 + r) + mes;
      if (m % 12 === 0) cesta.push(Math.round(b));
    }
    return cesta;
  }, { seed: v.seed });
  const vlozeno = []; for (let r = 0; r <= let_; r++) vlozeno.push(Math.round(mes * 12 * r));
  return { sim, let: let_, vlozeno };
}

//  📅 Do výplaty: z volných peněz se každý zbývající den odečte náhodný skutečný den útraty.
function kalkDoVyplaty(v) {
  const den = (v.denni || []);
  if (!den.length) return null;
  const dni = Math.max(0, Math.round(v.dni || 0)), mer = v.meritko || 1;
  const sim = mcSimuluj(v.n || KALK_N, rng => {
    let b = v.volne || 0; const cesta = [Math.round(b)];
    for (let d = 1; d <= dni; d++) { b -= den[Math.floor(rng() * den.length)] * mer; cesta.push(Math.round(b)); }
    return cesta;
  }, { seed: v.seed });
  return {
    sim, dni,
    pstVyjdes: mcPodil(sim.hodnoty, x => x >= 0),
    pstRezerva: mcPodil(sim.hodnoty, x => x >= (v.minRez || 0)),
    p10: mcPercentil(sim.hodnoty, 10), median: sim.p50,
    denniPrumer: den.reduce((a, x) => a + x, 0) / den.length * mer,
  };
}

// ══════════════════════════════════════════════════════════════════════
//  STAV (ruční hodnoty) – jen pohodlí v tomto prohlížeči
// ══════════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════
//  v12.89 · 💥 NEČEKANÝ VÝDAJ (Milan: „kalkulačka neočekávaného výdaje – to zní dobře“)
//  Kolik tě stojí stejný nečekaný výdaj (pračka, oprava auta, zubař), když ho zaplatíš
//  a) z rezervy, b) kreditní kartou, c) na splátky. Čistá funkce, bez DOM.
//  Měsíční sazba z ročního RPSN: (1 + RPSN)^(1/12) − 1 (RPSN je efektivní roční sazba).
// ══════════════════════════════════════════════════════════════════════
function kalkAnuita(jistina, rocniPct, mesicu) {
  const n = Math.max(1, Math.round(mesicu || 1));
  const r = Math.pow(1 + (rocniPct || 0) / 100, 1 / 12) - 1;
  const splatka = r > 0 ? jistina * r / (1 - Math.pow(1 + r, -n)) : jistina / n;
  return { splatka, celkem: splatka * n, urok: splatka * n - jistina, mesicu: n };
}
function kalkNecekany(v) {
  const castka = Math.max(0, +v.castka || 0), uspory = +v.uspory || 0, prebytek = +v.prebytek || 0, vydaje = +v.vydaje || 0;
  const mesicu = Math.max(1, Math.round(+v.mesicu || 1));
  //  a) z rezervy – peníze nic nestojí, ale přijdeš o úrok, dokud rezervu z přebytku nedoplníš
  const doplneni = prebytek > 0 ? castka / prebytek : null;
  const rez = {
    staci: castka <= uspory, chybi: Math.max(0, castka - uspory),
    doplneniMes: doplneni,
    naklad: doplneni != null ? castka * (+v.vynos || 0) / 100 * doplneni / 12 / 2 : null,   // ÷2 – rezerva se doplňuje postupně
    mesicuPred: vydaje > 0 ? uspory / vydaje : null, mesicuPo: vydaje > 0 ? Math.max(0, uspory - castka) / vydaje : null,
  };
  //  b) kreditní karta – zaplatíš-li celé v bezúročném období, je zdarma; jinak úrok od nákupu
  const bezur = (+v.kartaBezur || 0) >= mesicu * 30;
  const karta = bezur ? { splatka: castka / mesicu, celkem: castka, urok: 0, mesicu, bezur: true } : Object.assign(kalkAnuita(castka, +v.kartaRpsn || 0, mesicu), { bezur: false });
  //  c) na splátky – úvěr s RPSN + jednorázový poplatek
  const spl = kalkAnuita(castka, +v.splatkyRpsn || 0, mesicu);
  spl.poplatek = +v.poplatek || 0; spl.celkem += spl.poplatek; spl.urok += spl.poplatek;
  return { castka, mesicu, rez, karta, splatky: spl };
}

// ══════════════════════════════════════════════════════════════════════
//  📉 NIŽŠÍ SAZBA (v12.92, Milan: „zrušit odkaz na stránku Najdeme vám lepší úvěr
//  a přesměrovat do Kalkulačky – nová karta podobná html stránce bez formuláře“)
//  Kolik ušetří převod zbytku půjčky na nižší úrok: a) stejná doba → nižší splátka,
//  b) stejná splátka → splaceno dřív. Poplatky za převod se přičtou. Bez nabídek bank
//  a bez sběru kontaktů – FinanceFlow úvěry nezprostředkovává. Čistá funkce, bez DOM.
//  Úrok p. a. je nominální (měsíční sazba = úrok ÷ 12), stejně jako splátkový kalendář půjček.
// ══════════════════════════════════════════════════════════════════════
function _kalkDoba(jistina, rocniPct, splatka) {
  //  počet měsíců do splacení a celkem zaplaceno; null = splátka nepokryje úrok
  const r = (rocniPct || 0) / 100 / 12;
  if (!(jistina > 0)) return { mesicu: 0, celkem: 0 };
  if (!(splatka > 0) || splatka <= jistina * r) return null;
  let zb = jistina, n = 0, celkem = 0;
  while (zb > 0.005 && n < 1200) { const u = zb * r, sp = Math.min(splatka, zb + u); zb = zb + u - sp; celkem += sp; n++; }
  return n >= 1200 ? null : { mesicu: n, celkem };
}
function kalkSazba(v) {
  const dluh = Math.max(0, +v.dluh || 0), urok = Math.max(0, +v.urok || 0), splatka = Math.max(0, +v.splatka || 0);
  const novy = Math.max(0, +v.novyUrok || 0), poplatek = Math.max(0, +v.poplatek || 0);
  const ted = _kalkDoba(dluh, urok, splatka);
  if (!ted) return { dluh, urok, novy, poplatek, splatka, nesplatitelna: true };
  const n = ted.mesicu;
  //  a) stejná doba, nižší splátka – srovnání anuit na stejných n měsíců (stará × nová sazba),
  //     jinak by poslední zkrácená splátka dnešní půjčky vyrobila „úsporu“ i při stejné sazbě
  const anu = pct => { const q = pct / 100 / 12; return n > 0 ? (q > 0 ? dluh * q / (1 - Math.pow(1 + q, -n)) : dluh / n) : 0; };
  const spA = anu(novy), spTed = anu(urok);
  const a = { splatka: spA, mesicu: n, celkem: spA * n + poplatek };
  a.uspora = (spTed - spA) * n - poplatek; a.mesicne = splatka - spA;   // o kolik méně proti tvé dnešní splátce
  a.navratnost = poplatek > 0 && a.mesicne > 0 ? Math.ceil(poplatek / a.mesicne) : 0;
  //  b) stejná splátka, kratší doba
  const db = _kalkDoba(dluh, novy, splatka);
  const b = db ? { splatka, mesicu: db.mesicu, celkem: db.celkem + poplatek } : null;
  if (b) { b.uspora = ted.celkem - b.celkem; b.drive = n - b.mesicu; }
  return { dluh, urok, novy, poplatek, splatka, ted, a, b, nesplatitelna: false };
}

function _kalkStavVychozi() {
  return {
    otevrena: null,
    rezerva: { uspory: null, vydaje: null, omezeni: 0, prijem: 0 },
    zlozvyk: { vyber: null, slova: null, hodinovka: null, let: 10, vynos: 6, volatilita: 15 },
    vyplata: { volne: null, dni: null, denni: null },
    necekany: { castka: null, uspory: null, prebytek: null, vynos: 4, mesicu: 6, kartaRpsn: 24, kartaBezur: 45, splatkyRpsn: 15, poplatek: 0 },
    sazba: { dluhId: null, dluh: null, urok: null, splatka: null, novyUrok: null, poplatek: null },
  };
}
function _kalkStavNacti() {
  const v = _kalkStavVychozi();
  try {
    const s = JSON.parse(localStorage.getItem('ffKalkStav') || 'null');
    if (s && typeof s === 'object') {
      v.otevrena = s.otevrena || null;
      ['rezerva', 'zlozvyk', 'vyplata', 'necekany', 'sazba'].forEach(k => { if (s[k] && typeof s[k] === 'object') Object.assign(v[k], s[k]); });
    }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'kalkulacky:_kalkStavNacti');}
  return v;
}
function _kalkStavUloz() { try { localStorage.setItem('ffKalkStav', JSON.stringify(window._kalk)); } catch (e) {} }
window._kalk = window._kalk || _kalkStavNacti();

// ══════════════════════════════════════════════════════════════════════
//  FORMÁTOVÁNÍ
// ══════════════════════════════════════════════════════════════════════
function _kalkKc(v) { return typeof fmtB === 'function' ? fmtB(Math.round(v || 0)) : (Math.round(v || 0) + ' Kč'); }
function _kalkDes(v, des) { return new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: des, maximumFractionDigits: des }).format(v || 0); }
function _kalkPct(p) { return Math.round((p || 0) * 100) + ' %'; }
function _kalkMesicu(x) {
  const r = Math.round(x * 10) / 10;
  const t = Number.isInteger(r) ? String(r) : _kalkDes(r, 1);
  if (Number.isInteger(r) && r === 1) return '1 měsíc';
  if (Number.isInteger(r) && r >= 2 && r <= 4) return t + ' měsíce';
  return t + (Number.isInteger(r) ? ' měsíců' : ' měsíce');
}
function _kalkOsaKc(v) {
  const a = Math.abs(v);
  if (a >= 1e6) return (v < 0 ? '−' : '') + _kalkDes(a / 1e6, a >= 1e7 ? 0 : 1) + ' mil.';
  if (a >= 1000) return (v < 0 ? '−' : '') + _kalkDes(a / 1000, a >= 1e4 ? 0 : 1) + ' tis.';
  return (v < 0 ? '−' : '') + Math.round(a);
}
function _kalkEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ══════════════════════════════════════════════════════════════════════
//  GRAF – VĚJÍŘ (pravidla grafů: osy s jednotkou, mřížka, legenda, výpis klepnutím,
//  tabulka pod grafem; pevný viewBox + max-width + preserveAspectRatio)
//  Barvy: jeden odstín (modrá appky), pásma průhledností – ověřeno validátorem
//  dataviz na tmavém pozadí #1a1d27.
// ══════════════════════════════════════════════════════════════════════
const KALK_BARVY = { vnejsi: 'rgba(96,165,250,.18)', vnitrni: 'rgba(96,165,250,.55)', median: '#bfdbfe', cara: '#e879f9', nula: '#f87171', mrizka: '#2e3347', text: '#a8aec8' };
window._kalkGrafy = window._kalkGrafy || {};

function _kalkKrokOsy(rozsah) {
  const hrub = rozsah / 4, mag = Math.pow(10, Math.floor(Math.log10(Math.max(hrub, 1e-9))));
  const n = hrub / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}
//  o = { id, kroky:[{p5…p95}], xPopisek(i), xNazev, yNazev, svisle:[{x,popisek}], cara:{body:[], popisek},
//        tabulkaKazdy (n), tabulkaHlavicka }
function kalkVejir(o) {
  const K = o.kroky || []; if (K.length < 2) return '';
  const W = 360, H = 230, L = 62, Rm = 18, T = 12, B = 44, pw = W - L - Rm, ph = H - T - B;
  const vse = []; K.forEach(k => { vse.push(k.p5, k.p95); }); if (o.cara) vse.push.apply(vse, o.cara.body);
  let ymin = Math.min(0, Math.min.apply(null, vse)), ymax = Math.max(0, Math.max.apply(null, vse));
  if (ymax === ymin) ymax = ymin + 1;
  const krok = _kalkKrokOsy(ymax - ymin);
  ymin = Math.floor(ymin / krok) * krok; ymax = Math.ceil(ymax / krok) * krok;
  const X = i => L + i / (K.length - 1) * pw, Y = v => T + (1 - (v - ymin) / (ymax - ymin)) * ph;
  const pas = (a, b) => K.map((k, i) => `${X(i).toFixed(1)},${Y(k[a]).toFixed(1)}`).join(' ') + ' '
    + K.map((k, i) => [i, k]).reverse().map(([i, k]) => `${X(i).toFixed(1)},${Y(k[b]).toFixed(1)}`).join(' ');
  let svg = '';
  for (let v = ymin; v <= ymax + 1e-9; v += krok) {
    svg += `<line x1="${L}" x2="${W - Rm}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${KALK_BARVY.mrizka}" stroke-width="1"/>`
      + `<text x="${L - 6}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="${KALK_BARVY.text}">${_kalkOsaKc(v)}</text>`;
  }
  if (ymin < 0) svg += `<line x1="${L}" x2="${W - Rm}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="${KALK_BARVY.nula}" stroke-width="1.2" stroke-dasharray="4 3"/>`
    + `<text x="${W - Rm}" y="${(Y(0) - 4).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${KALK_BARVY.nula}">0 Kč – došly peníze</text>`;
  (o.svisle || []).forEach(s => {
    if (s.x <= 0 || s.x >= K.length - 1) return;
    svg += `<line x1="${X(s.x).toFixed(1)}" x2="${X(s.x).toFixed(1)}" y1="${T}" y2="${T + ph}" stroke="${KALK_BARVY.text}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>`
      + `<text x="${(X(s.x) + 3).toFixed(1)}" y="${T + 10}" font-size="9.5" fill="${KALK_BARVY.text}">${_kalkEsc(s.popisek)}</text>`;
  });
  svg += `<polygon points="${pas('p95', 'p5')}" fill="${KALK_BARVY.vnejsi}"/>`
    + `<polygon points="${pas('p75', 'p25')}" fill="${KALK_BARVY.vnitrni}"/>`
    + `<polyline points="${K.map((k, i) => `${X(i).toFixed(1)},${Y(k.p50).toFixed(1)}`).join(' ')}" fill="none" stroke="${KALK_BARVY.median}" stroke-width="2" stroke-linejoin="round"/>`;
  if (o.cara) svg += `<polyline points="${o.cara.body.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${KALK_BARVY.cara}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  //  osa X: nejvýš ~6 popisků
  const kazdy = Math.max(1, Math.ceil((K.length - 1) / 6));
  for (let i = 0; i < K.length; i += kazdy) svg += `<text x="${X(i).toFixed(1)}" y="${T + ph + 15}" text-anchor="${i > 0 && i >= K.length - 1 - kazdy / 2 ? 'end' : 'middle'}" font-size="10" fill="${KALK_BARVY.text}">${_kalkEsc(o.xPopisek(i))}</text>`;
  svg += `<line x1="${L}" x2="${W - Rm}" y1="${T + ph}" y2="${T + ph}" stroke="${KALK_BARVY.text}" stroke-width="1" opacity=".6"/>`
    + `<line x1="${L}" x2="${L}" y1="${T}" y2="${T + ph}" stroke="${KALK_BARVY.text}" stroke-width="1" opacity=".6"/>`
    + `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="${KALK_BARVY.text}">${_kalkEsc(o.xNazev)}</text>`
    + `<text x="9" y="${T + ph / 2}" text-anchor="middle" font-size="10.5" fill="${KALK_BARVY.text}" transform="rotate(-90 9 ${T + ph / 2})">${_kalkEsc(o.yNazev)}</text>`;
  //  klepací plochy (větší než značka) – výpis hodnot pro daný bod
  const sir = pw / (K.length - 1);
  K.forEach((k, i) => { svg += `<rect x="${(X(i) - sir / 2).toFixed(1)}" y="${T}" width="${sir.toFixed(1)}" height="${ph}" fill="transparent" style="cursor:pointer" onclick="kalkTip('${o.id}',${i})" onmouseenter="kalkTip('${o.id}',${i})"/>`; });
  svg += `<line id="kalkKurzor_${o.id}" x1="0" x2="0" y1="${T}" y2="${T + ph}" stroke="#e8eaf2" stroke-width="1" opacity="0"/>`;
  window._kalkGrafy[o.id] = { K, X, cara: o.cara, xPopisek: o.xPopisek };

  const leg = (bar, txt, styl) => `<span style="display:inline-flex;align-items:center;gap:6px;margin:0 12px 4px 0"><span style="display:inline-block;width:18px;height:${styl ? 0 : 10}px;${styl || 'background:' + bar};border-radius:3px"></span>${txt}</span>`;
  const legenda = `<div style="font-size:.72rem;color:#c2c7da;margin-top:6px;line-height:1.5">`
    + leg(KALK_BARVY.vnejsi, '9 z 10 případů') + leg(KALK_BARVY.vnitrni, 'polovina případů')
    + leg('', 'medián (prostřední případ)', `border-top:2px solid ${KALK_BARVY.median}`)
    + (o.cara ? leg('', _kalkEsc(o.cara.popisek), `border-top:2px dashed ${KALK_BARVY.cara}`) : '') + `</div>`;

  //  tabulka pod grafem
  const kt = o.tabulkaKazdy || kazdy, radky = [];
  for (let i = 0; i < K.length; i += kt) radky.push(i);
  if (radky[radky.length - 1] !== K.length - 1) radky.push(K.length - 1);
  const td = 'padding:5px 6px;text-align:right;white-space:nowrap';
  const tab = `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">📋 Tabulka hodnot</summary>
    <div style="overflow-x:auto;margin-top:6px"><table style="width:100%;border-collapse:collapse;font-size:.72rem;color:#e8eaf2">
    <tr style="color:#a8aec8"><th style="padding:5px 6px;text-align:left">${_kalkEsc(o.tabulkaHlavicka || '')}</th><th style="${td}">horších 5 %</th><th style="${td}">25 %</th><th style="${td}">medián</th><th style="${td}">75 %</th><th style="${td}">lepších 5 %</th>${o.cara ? `<th style="${td}">${_kalkEsc(o.cara.popisek)}</th>` : ''}</tr>
    ${radky.map(i => { const k = K[i]; return `<tr style="border-top:1px solid var(--border)"><td style="padding:5px 6px;white-space:nowrap">${_kalkEsc(o.xPopisek(i))}</td><td style="${td}">${_kalkKc(k.p5)}</td><td style="${td}">${_kalkKc(k.p25)}</td><td style="${td};font-weight:700">${_kalkKc(k.p50)}</td><td style="${td}">${_kalkKc(k.p75)}</td><td style="${td}">${_kalkKc(k.p95)}</td>${o.cara ? `<td style="${td}">${_kalkKc(o.cara.body[i])}</td>` : ''}</tr>`; }).join('')}
    </table></div></details>`;

  return `<div style="position:relative">
    <div id="kalkTip_${o.id}" style="min-height:2.6em;font-size:.74rem;color:#c2c7da;line-height:1.45;margin-bottom:4px">Klepni do grafu pro hodnoty v daném bodě.</div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="width:100%;max-width:640px;height:auto;display:block" role="img" aria-label="${_kalkEsc(o.yNazev)} – vějíř možných výsledků">${svg}</svg>
    ${legenda}${tab}</div>`;
}
function kalkTip(id, i) {
  const g = window._kalkGrafy[id]; if (!g) return;
  const k = g.K[i], el = document.getElementById('kalkTip_' + id), kur = document.getElementById('kalkKurzor_' + id);
  if (el) el.innerHTML = `<strong style="color:#e8eaf2">${_kalkEsc(g.xPopisek(i))}</strong> · medián <strong style="color:#e8eaf2">${_kalkKc(k.p50)}</strong>`
    + ` · polovina ${_kalkKc(k.p25)} až ${_kalkKc(k.p75)} · 9 z 10 ${_kalkKc(k.p5)} až ${_kalkKc(k.p95)}`
    + (g.cara ? ` · ${_kalkEsc(g.cara.popisek)} ${_kalkKc(g.cara.body[i])}` : '');
  if (kur) { kur.setAttribute('x1', g.X(i)); kur.setAttribute('x2', g.X(i)); kur.setAttribute('opacity', '.5'); }
}
window.kalkTip = kalkTip;

// ══════════════════════════════════════════════════════════════════════
//  VYKRESLENÍ
// ══════════════════════════════════════════════════════════════════════
const KALK_KARTY = [
  { id: 'rezerva', ikona: '🛟', nazev: 'Rezerva', popis: 'Na kolik měsíců vystačí úspory, kdyby přestal chodit příjem.' },
  { id: 'zlozvyk', ikona: '🚬', nazev: 'Cena zlozvyku', popis: 'Kolik stojí alkohol, cigarety, sázky nebo cokoli si vybereš – v korunách, hodinách práce a kdyby se peníze investovaly.' },
  { id: 'vyplata', ikona: '📅', nazev: 'Do výplaty s pravděpodobností', popis: 'S jakou pravděpodobností peníze vystačí do další výplaty a kolik by v horším případě chybělo.' },
  { id: 'sazba', ikona: '📉', nazev: 'Nižší sazba', popis: 'Kolik ušetříš, když zbytek půjčky převedeš na nižší úrok – nižší splátka, nebo splaceno dřív.' },
  { id: 'necekany', ikona: '💥', nazev: 'Nečekaný výdaj', popis: 'Kolik tě stojí nečekaná platba (pračka, oprava auta), když ji zaplatíš z rezervy, kartou, nebo na splátky.' },
];

//  Vstupní políčko: prázdné = hodnota z dat (placeholder), ručně zadané má ↺ zpět na data.
function _kalkPole(karta, klic, popisek, hodnota, zDat, jed, pozn, vychozi) {
  const rucne = hodnota != null && hodnota !== '';
  const zDatTxt = typeof zDat === 'number' ? new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 }).format(zDat) : zDat;
  return `<div class="fg" style="margin-bottom:10px"><label>${popisek}</label>
    <div style="display:flex;gap:6px;align-items:center">
      <input class="fi" type="number" inputmode="decimal" style="flex:1;min-width:0" value="${rucne ? _kalkEsc(hodnota) : ''}" placeholder="${_kalkEsc(zDatTxt)}" oninput="kalkVstup('${karta}','${klic}',this)">
      <span style="font-size:.78rem;color:#a8aec8;white-space:nowrap">${jed}</span>
      ${rucne ? `<button class="btn btn-ghost btn-sm" title="Zpět na hodnotu z dat" onclick="kalkVstupZpet('${karta}','${klic}')">↺</button>` : ''}
    </div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:3px">${rucne ? '✍️ ručně zadáno · ' + (vychozi ? 'výchozí ' : 'z dat ') + _kalkEsc(zDatTxt) + ' ' + jed : (vychozi ? '⚙️ výchozí hodnota' : '📊 z tvých dat')}${pozn ? ' · ' + pozn : ''}</div></div>`;
}
function _kalkVolba(karta, klic, popisek, hodnota, moznosti) {
  return `<div class="fg" style="margin-bottom:10px"><label>${popisek}</label>
    <select class="fi" onchange="kalkVstup('${karta}','${klic}',this)">${moznosti.map(([v, t]) => `<option value="${v}"${String(v) === String(hodnota) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
}
function _kalkCislo(v) { return v == null || v === '' ? null : (isFinite(+v) ? +v : null); }
function _kalkChip(ikona, hodnota, popis, barva) {
  return `<div style="flex:1;min-width:96px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px">
    <div style="font-size:.68rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.04em">${ikona} ${popis}</div>
    <div style="font-size:1.05rem;font-weight:800;color:${barva || '#e8eaf2'};margin-top:3px">${hodnota}</div></div>`;
}
function _kalkPrazdne(co, proc) {
  return `<div style="padding:12px;border-radius:10px;background:var(--surface2);border-left:3px solid var(--debt);font-size:.8rem;color:#c9cede;line-height:1.55">${co}<br><span style="color:#a8aec8">${proc}</span></div>`;
}

// ── 🛟 Rezerva ─────────────────────────────────────────────────────────
function _kalkRezervaVypocet(D) {
  const s = window._kalk.rezerva, us = kalkUspory(D), mv = kalkMesicniVydaje(D, new Date(), 12);
  const histPrumer = mv.length ? mv.reduce((a, x) => a + x.v, 0) / mv.length : 0;
  const uspory = _kalkCislo(s.uspory) != null ? +s.uspory : us.celkem;
  const prumer = _kalkCislo(s.vydaje) != null ? +s.vydaje : histPrumer;
  const r = mv.length ? kalkRezerva({ uspory, vydaje: mv.map(x => x.v), meritko: histPrumer > 0 ? prumer / histPrumer : 1,
    omezeni: (+s.omezeni || 0) / 100, prijem: +s.prijem || 0 }) : null;
  return { s, us, mv, histPrumer, uspory, prumer, r };
}
function _kalkRezervaTeaser(V) {
  if (!V.r) return { hlavni: '–', pod: 'Chybí aspoň jeden uzavřený měsíc výdajů' };
  const plus = V.r.median >= V.r.horizont;
  return { hlavni: plus ? `${V.r.horizont}+ měsíců` : `≈ ${_kalkMesicu(V.r.median)}`, pod: `6 měsíců vydržíš s ${_kalkPct(V.r.pst6)} · 3 měsíce s ${_kalkPct(V.r.pst3)}` };
}
function _kalkRezervaVysledek(V) {
  if (!V.r) return _kalkPrazdne('Zatím nemám z čeho počítat.', `Hledal jsem uzavřené měsíce s výdaji za poslední rok a žádný jsem nenašel. Počítání začne po prvním celém měsíci zápisů – nebo zadej průměrné výdaje ručně.`);
  const r = V.r, H = r.horizont;
  const vetaMed = r.median >= H ? `úspory v polovině případů vydrží déle než ${H} měsíců` : `úspory v polovině případů vydrží ${_kalkMesicu(r.median)}`;
  const vetaP10 = r.p10 >= H ? '' : `, i v horších 10 % aspoň ${_kalkMesicu(r.p10)}`;
  const graf = Math.max(6, Math.min(36, Math.ceil(mcPercentil(r.sim.hodnoty, 95)) + 2));
  return `<div style="font-size:.9rem;color:#e8eaf2;line-height:1.55;margin-bottom:10px">Bez příjmu ${vetaMed}${vetaP10}. Šest měsíců (doporučená rezerva) to vychází s <strong>${_kalkPct(r.pst6)}</strong>.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      ${_kalkChip('⏳', r.median >= H ? H + '+ m.' : _kalkMesicu(r.median), 'medián')}
      ${_kalkChip('3️⃣', _kalkPct(r.pst3), '3 měsíce', r.pst3 >= 0.8 ? 'var(--income)' : r.pst3 >= 0.5 ? 'var(--debt)' : 'var(--expense)')}
      ${_kalkChip('6️⃣', _kalkPct(r.pst6), '6 měsíců', r.pst6 >= 0.8 ? 'var(--income)' : r.pst6 >= 0.5 ? 'var(--debt)' : 'var(--expense)')}
    </div>
    ${kalkVejir({ id: 'rezerva', kroky: r.sim.kroky.slice(0, graf + 1), xPopisek: i => i === 0 ? 'dnes' : i + '. m.', xNazev: 'měsíce bez příjmu', yNazev: 'zbývající úspory (Kč)',
      svisle: [{ x: 3, popisek: '3 m.' }, { x: 6, popisek: '6 m.' }], tabulkaHlavicka: 'Po měsících', tabulkaKazdy: graf > 12 ? 3 : 1 })}`;
}
function _kalkRezervaTelo(V) {
  const s = V.s;
  return `<div class="frow">
      ${_kalkPole('rezerva', 'uspory', 'Úspory k dispozici', s.uspory, Math.round(V.us.celkem), 'Kč', V.us.penezenky.length ? `${V.us.penezenky.length} ${V.us.penezenky.length === 1 ? 'peněženka' : V.us.penezenky.length < 5 ? 'peněženky' : 'peněženek'} bez investic` : 'žádná peněženka')}
      ${_kalkPole('rezerva', 'vydaje', 'Průměrné měsíční výdaje', s.vydaje, Math.round(V.histPrumer), 'Kč', V.mv.length ? `${V.mv.length} uzavřených měsíců` : 'zatím žádný uzavřený měsíc')}
    </div><div class="frow">
      ${_kalkVolba('rezerva', 'omezeni', 'V krizi omezím výdaje o', s.omezeni || 0, [[0, 'nic – utrácím jako dosud'], [10, '10 %'], [20, '20 %'], [30, '30 %'], [40, '40 %'], [50, '50 %']])}
      ${_kalkPole('rezerva', 'prijem', 'Příjem během výpadku', s.prijem || null, 0, 'Kč/měs', 'např. podpora v nezaměstnanosti', true)}
    </div>
    <div id="kalkVysl_rezerva">${_kalkRezervaVysledek(V)}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">ℹ️ Jak to počítám</summary>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6;margin-top:6px">
      Úspory = zůstatky peněženek typu hotovost, běžný účet, spořicí a jiné (stejně jako v Peněženkách; investice a kreditní karty ne)${V.us.penezenky.length ? ': ' + V.us.penezenky.map(p => _kalkEsc(p.nazev) + ' ' + _kalkKc(p.kc)).join(', ') : ''}.<br>
      Každý simulovaný měsíc vezme náhodně jeden z tvých skutečných měsíců výdajů${V.mv.length ? ' (' + V.mv.map(x => (typeof CZ_M !== 'undefined' ? CZ_M[x.m].slice(0, 3) : x.m + 1) + ' ' + _kalkOsaKc(x.v)).join(', ') + ')' : ''} – drahé i levné měsíce se střídají tak, jak se u tebe opravdu střídaly. Přesuny mezi peněženkami se nepočítají.<br>
      2 000 takových budoucností dá vějíř: modrá čára je prostřední případ, tmavší pás polovina případů, světlejší 9 z 10.</div></details>`;
}

// ── 🚬 Cena zlozvyku ───────────────────────────────────────────────────
function _kalkZlozvykVypocet(D) {
  const s = window._kalk.zlozvyk, moz = kalkZlozvykMoznosti(D, new Date());
  const vyber = Array.isArray(s.vyber) ? s.vyber : kalkZlozvykVychozi(moz);
  //  slova pro položky účtenek: null = výchozí seznam, '' = nehledat v položkách
  const slova = s.slova == null ? KALK_ZLOZVYK_SLOVA : kalkSlovaZTextu(s.slova);
  const z = kalkZlozvykData(D, vyber, new Date(), slova), hod = kalkHodinovka(D);
  const hodKc = _kalkCislo(s.hodinovka) != null ? +s.hodinovka : hod.kc;
  const inv = z.mesicne > 0 ? kalkInvestice({ mesicne: z.mesicne, let: +s.let || 10, vynos: _kalkCislo(s.vynos) != null ? +s.vynos : 6, volatilita: _kalkCislo(s.volatilita) != null ? +s.volatilita : 15 }) : null;
  return { s, moz, vyber, slova, auto: !Array.isArray(s.vyber), z, hod, hodKc, inv };
}
function _kalkZlozvykTeaser(V) {
  if (!V.vyber.length && !V.slova.length) return { hlavni: '–', pod: 'Vyber, co chceš sledovat' };
  if (!V.z.rok) return { hlavni: '0 Kč', pod: 'Za poslední rok žádná útrata za vybrané' };
  return { hlavni: `${_kalkKc(V.z.rok)} za rok`, pod: V.hodKc > 0 ? `= ${_kalkDes(V.z.rok / V.hodKc, 0)} hodin práce` : `${_kalkKc(V.z.mesicne)} měsíčně` };
}
function _kalkZlozvykVysledek(V) {
  if (!V.vyber.length && !V.slova.length) return _kalkPrazdne('Není vybraná žádná kategorie ani slovo pro účtenky.', 'Hledal jsem kategorie a podkategorie s názvem jako pivo, alkohol, cigarety, tabák, sázky, energy drinky – žádná taková nemá za poslední rok výdaje. Vyber nahoře kategorii, nebo napiš slova, která se mají hledat v položkách účtenek.');
  const z = V.z;
  if (!z.pocet) return _kalkPrazdne('Za vybrané zatím nejsou žádné výdaje.', 'Prošel jsem transakce ve vybraných kategoriích a položky naskenovaných účtenek (kategorie položky i slova v názvu) do dneška – nic nesedí.');
  const hodiny = V.hodKc > 0 ? z.rok / V.hodKc : null;
  const inv = V.inv, roky = inv ? inv.let : 0, k = inv ? inv.sim.kroky[inv.sim.kroky.length - 1] : null;
  return `<div style="font-size:.9rem;color:#e8eaf2;line-height:1.55;margin-bottom:10px">Za poslední rok ${_kalkKc(z.rok)}${hodiny != null ? `, to je <strong>${_kalkDes(hodiny, 0)} hodin práce</strong>` : ''}.`
    + (inv ? ` Kdyby se ${_kalkKc(z.mesicne)} měsíčně ${roky} let investovalo, v polovině případů by to bylo <strong>${_kalkKc(k.p50)}</strong> (vloženo ${_kalkKc(inv.vlozeno[roky])}).` : '') + `</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      ${_kalkChip('📅', _kalkKc(z.mesicne), 'měsíčně')}
      ${_kalkChip('⏱️', hodiny != null ? _kalkDes(hodiny, 0) + ' h' : '–', 'hodin práce za rok')}
      ${_kalkChip('🗂️', _kalkKc(z.celkem), z.prvni ? 'od ' + z.prvni.toLocaleDateString('cs-CZ', { month: 'numeric', year: 'numeric' }) : 'celkem')}
    </div>
    ${_kalkZlozvykUctenky(z)}
    ${inv ? kalkVejir({ id: 'zlozvyk', kroky: inv.sim.kroky, xPopisek: i => i === 0 ? 'dnes' : i + '. rok', xNazev: 'roky investování', yNazev: 'hodnota investice (Kč)',
      cara: { body: inv.vlozeno, popisek: 'vloženo' }, tabulkaHlavicka: 'Po letech', tabulkaKazdy: roky > 12 ? 5 : roky > 6 ? 2 : 1 }) : ''}`;
}
//  Rozpis: kolik z toho jsou transakce a kolik položky účtenek + nejčastější položky.
function _kalkZlozvykUctenky(z) {
  const u = z.uctenky || {};
  const txRok = Math.max(0, z.rok - (u.rok || 0));
  const radek = (ik, txt, kc) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--border);font-size:.8rem;color:#e8eaf2"><span>${ik} ${txt}</span><strong style="white-space:nowrap">${_kalkKc(kc)}</strong></div>`;
  return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px">
    <div style="font-size:.68rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">Odkud to je · poslední rok</div>
    ${radek('💳', `transakce ve vybraných kategoriích (${z.transakci || 0})`, txRok)}
    ${radek('🧾', `položky účtenek (${u.pocet || 0} z ${u.uctenek || 0} ${u.uctenek === 1 ? 'účtenky' : 'účtenek'})`, u.rok || 0)}
    ${u.top && u.top.length ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:.76rem;color:#c2c7da">🧾 Nejvíc z účtenek</summary>
      <div style="overflow-x:auto;margin-top:6px"><table style="width:100%;border-collapse:collapse;font-size:.74rem;color:#e8eaf2">
      <tr style="color:#a8aec8"><th style="text-align:left;padding:4px 6px">Položka</th><th style="text-align:right;padding:4px 6px">ks</th><th style="text-align:right;padding:4px 6px">Kč</th><th style="text-align:left;padding:4px 6px">našlo podle</th></tr>
      ${u.top.map(x => `<tr style="border-top:1px solid var(--border)"><td style="padding:4px 6px">${_kalkEsc(x.nazev)}</td><td style="padding:4px 6px;text-align:right">${x.ks}</td><td style="padding:4px 6px;text-align:right;white-space:nowrap">${_kalkKc(x.kc)}</td><td style="padding:4px 6px;color:#a8aec8">${_kalkEsc(x.proc)}</td></tr>`).join('')}
      </table></div></details>` : ''}
  </div>`;
}
function kalkZlozvykSlova(el) {
  window._kalk.zlozvyk.slova = String(el.value || '');
  _kalkStavUloz(); kalkPrepocti('zlozvyk');
}
function kalkZlozvykSlovaZpet() { window._kalk.zlozvyk.slova = null; _kalkStavUloz(); _kalkKartaZnovu('zlozvyk'); }
function _kalkZlozvykTelo(V) {
  const s = V.s, vybrane = V.vyber.map(k => V.moz.find(x => x.klic === k) || { klic: k, nazev: k.replace('|', ' › '), kc: 0 });
  const volne = V.moz.filter(x => !V.vyber.includes(x.klic) && !(x.sub && V.vyber.includes(x.cat + '|')));
  return `<div class="fg" style="margin-bottom:10px"><label>Co sleduji${V.auto ? ' · vybráno automaticky podle názvu' : ''}</label>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">${vybrane.length ? vybrane.map(x => `<span style="display:inline-flex;align-items:center;gap:6px;background:var(--surface2);border:1px solid var(--border2);border-radius:999px;padding:4px 6px 4px 10px;font-size:.78rem;color:#e8eaf2">${_kalkEsc(x.nazev)} <span style="color:#a8aec8">${_kalkKc(x.kc)}/rok</span><button class="btn btn-ghost btn-sm" style="padding:0 6px" title="Odebrat" onclick="kalkZlozvykOdeber('${_kalkEsc(x.klic)}')">✕</button></span>`).join('') : '<span style="font-size:.78rem;color:#a8aec8">nic</span>'}</div>
      <select class="fi" onchange="kalkZlozvykPridej(this.value)"><option value="">➕ Přidat kategorii nebo podkategorii…</option>${volne.map(x => `<option value="${_kalkEsc(x.klic)}">${_kalkEsc(x.nazev)} · ${_kalkKc(x.kc)}/rok</option>`).join('')}</select>
      ${V.auto ? '' : `<button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="kalkZlozvykAuto()">↺ Vybrat automaticky podle názvu</button>`}
    </div>
    <div class="fg" style="margin-bottom:10px"><label>🧾 Hledat v položkách účtenek</label>
      <textarea class="fi" rows="2" style="width:100%;resize:vertical;font-size:.82rem" placeholder="${_kalkEsc(KALK_ZLOZVYK_SLOVA.join(', '))}" oninput="kalkZlozvykSlova(this)">${V.s.slova == null ? '' : _kalkEsc(V.s.slova)}</textarea>
      <div style="font-size:.7rem;color:#a8aec8;margin-top:3px">${V.s.slova == null ? '⚙️ výchozí slova (napiš vlastní, oddělená čárkou)' : V.slova.length ? '✍️ vlastní slova: ' + V.slova.length : '✍️ prázdné = v názvech položek nehledám'} · hledá se od začátku slova bez diakritiky, „pivo“ najde „PIVO RADEGAST 0,5L“. Položky s vybranou kategorií se počítají vždy.
        ${V.s.slova == null ? '' : `<button class="btn btn-ghost btn-sm" style="padding:0 6px" onclick="kalkZlozvykSlovaZpet()">↺ výchozí</button>`}</div>
    </div>
    <div class="frow">
      ${_kalkPole('zlozvyk', 'hodinovka', 'Čistá hodinovka', s.hodinovka, V.hod.kc || '', 'Kč/h', V.hod.zdroj === 'vyplatnice' ? 'z výplatnic' : V.hod.zdroj === 'odhad' ? 'odhad: příjem ÷ 160 h' : 'zadej ručně')}
      ${_kalkVolba('zlozvyk', 'let', 'Investovat po dobu', s.let || 10, [[5, '5 let'], [10, '10 let'], [20, '20 let'], [30, '30 let']])}
    </div><div class="frow">
      ${_kalkPole('zlozvyk', 'vynos', 'Průměrný roční výnos', s.vynos === 6 ? null : s.vynos, 6, '%', 'akciový fond dlouhodobě', true)}
      ${_kalkPole('zlozvyk', 'volatilita', 'Kolísání (volatilita)', s.volatilita === 15 ? null : s.volatilita, 15, '% ročně', 'čím víc, tím širší vějíř', true)}
    </div>
    <div id="kalkVysl_zlozvyk">${_kalkZlozvykVysledek(V)}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">ℹ️ Jak to počítám</summary>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6;margin-top:6px">
      Útrata = výdaje ve vybraných kategoriích a podkategoriích (bez přesunů a rozpadů, cizí měny přepočtené) + položky naskenovaných účtenek, které mají vybranou kategorii položky nebo hledané slovo v názvu. Účtenka, jejíž transakce už je ve vybrané kategorii, se nepřičítá podruhé. Měsíčně = poslední rok ÷ ${V.z.mesicuDat} ${V.z.mesicuDat === 1 ? 'měsíc' : V.z.mesicuDat < 5 ? 'měsíce' : 'měsíců'} s daty.<br>
      Hodiny práce = útrata ÷ čistá hodinovka${V.hod.zdroj === 'vyplatnice' ? ' (čistá mzda ÷ odpracované hodiny a dovolená z posledních výplatnic)' : ''}.<br>
      Investice: každý měsíc vklad a náhodný výnos kolem zadaného průměru s daným kolísáním; 2 000 průběhů dá vějíř. Není to doporučení investovat – jen „co by kdyby“. Nepočítá daně, poplatky ani inflaci.</div></details>`;
}

// ── 📅 Do výplaty ──────────────────────────────────────────────────────
function _kalkVyplataVypocet(D) {
  const s = window._kalk.vyplata, d = kalkDoVyplatyData(D, new Date());
  if (!d) return { s, d: null, r: null };
  const histDen = d.denni.length ? d.denni.reduce((a, x) => a + x, 0) / d.denni.length : 0;
  const volne = _kalkCislo(s.volne) != null ? +s.volne : d.volne;
  const dni = _kalkCislo(s.dni) != null ? +s.dni : d.P.daysLeft;
  const den = _kalkCislo(s.denni) != null ? +s.denni : histDen;
  const r = d.denni.length ? kalkDoVyplaty({ volne, dni, denni: d.denni, meritko: histDen > 0 ? den / histDen : 1, minRez: d.minRez }) : null;
  return { s, d, histDen, volne, dni, den, r };
}
function _kalkVyplataTeaser(V) {
  if (!V.r) return { hlavni: '–', pod: 'Chybí výdaje za poslední dny' };
  if (V.r.dni === 0) return { hlavni: 'Výplata je dnes', pod: 'Další cyklus začíná' };
  return { hlavni: `S ${_kalkPct(V.r.pstVyjdes)} vyjdeš`, pod: `do výplaty ${V.r.dni} ${V.r.dni === 1 ? 'den' : V.r.dni < 5 ? 'dny' : 'dní'} · ${V.r.p10 < 0 ? 'v horších 10 % chybí ' + _kalkKc(-V.r.p10) : 'i v horších 10 % zbude ' + _kalkKc(V.r.p10)}` };
}
function _kalkVyplataVysledek(V) {
  if (!V.d) return _kalkPrazdne('Do výplaty teď nejde spočítat.', 'Chybí výpočet cyklu výplaty (Finanční radar).');
  if (!V.r) return _kalkPrazdne('Zatím nemám z čeho počítat.', 'Hledal jsem výdaje za posledních 90 dní (bez fixních plateb a přesunů) a žádné jsem nenašel.');
  const r = V.r, d = V.d;
  if (r.dni === 0) return _kalkPrazdne('Výplata je dnes.', 'Nový cyklus začne s novou výplatou – zítra už se počítá z ní.');
  const veta = r.p10 < 0 ? `v nejhorších 10 % by chybělo aspoň ${_kalkKc(-r.p10)}` : `i v nejhorších 10 % zbude aspoň ${_kalkKc(r.p10)}`;
  return `<div style="font-size:.9rem;color:#e8eaf2;line-height:1.55;margin-bottom:10px">S <strong>${_kalkPct(r.pstVyjdes)}</strong> vyjdeš do výplaty (${d.P.nextPayday.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}), ${veta}. V prostředním případě zbude ${_kalkKc(r.median)}.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      ${_kalkChip('✅', _kalkPct(r.pstVyjdes), 'vyjdeš', r.pstVyjdes >= 0.85 ? 'var(--income)' : r.pstVyjdes >= 0.6 ? 'var(--debt)' : 'var(--expense)')}
      ${d.minRez > 0 ? _kalkChip('🛡️', _kalkPct(r.pstRezerva), 'rezerva zůstane') : _kalkChip('📆', r.dni + ' ' + (r.dni === 1 ? 'den' : r.dni < 5 ? 'dny' : 'dní'), 'do výplaty')}
      ${_kalkChip('🧾', _kalkKc(r.denniPrumer), 'průměr na den')}
    </div>
    ${kalkVejir({ id: 'vyplata', kroky: r.sim.kroky, xPopisek: i => { if (i === 0) return 'dnes'; const x = new Date(); x.setDate(x.getDate() + i); return x.getDate() + '. ' + (x.getMonth() + 1) + '.'; },
      xNazev: 'dny do výplaty', yNazev: 'zbývá peněz (Kč)', tabulkaHlavicka: 'Den', tabulkaKazdy: r.dni > 14 ? 3 : r.dni > 7 ? 2 : 1 })}`;
}
function _kalkVyplataTelo(V) {
  const s = V.s, d = V.d;
  if (!d) return `<div id="kalkVysl_vyplata">${_kalkVyplataVysledek(V)}</div>`;
  return `<div class="frow">
      ${_kalkPole('vyplata', 'volne', 'Volné peníze do výplaty', s.volne, d.volne, 'Kč', 'jako ve Finančním radaru')}
      ${_kalkPole('vyplata', 'dni', 'Dní do výplaty', s.dni, d.P.daysLeft, 'dní', 'výplata ' + d.P.nextPayday.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' }))}
    </div>
    ${_kalkPole('vyplata', 'denni', 'Průměrná denní útrata', s.denni, Math.round(V.histDen), 'Kč/den', `nefixní výdaje za ${d.denni.length} dní`)}
    <div id="kalkVysl_vyplata">${_kalkVyplataVysledek(V)}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">ℹ️ Jak to počítám</summary>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6;margin-top:6px">
      Volné peníze = příjmy od výplaty ${_kalkKc(d.prijem)} − výdaje od výplaty ${_kalkKc(d.vydaje)} − známé platby do další výplaty ${_kalkKc(d.budouci)} (stejně jako Finanční radar → 💸 Do výplaty).<br>
      Každý zbývající den vezme náhodně jeden z tvých skutečných dnů za posledních ${d.denni.length} dní – i dny bez útraty. Fixní výdaje (kategorie s charakterem „fixní“) se nepočítají, ty už jsou ve známých platbách.${d.minRez > 0 ? `<br>Nedotknutelná rezerva z Nastavení: ${_kalkKc(d.minRez)}.` : ''}</div></details>`;
}

// ── 💥 Nečekaný výdaj (v12.89) ─────────────────────────────────────────
//  Přebytek = průměr (příjmy − výdaje) za posledních 6 uzavřených měsíců bez přesunů a vyrovnání.
function kalkMesicniPrebytek(D, dnes, max) {
  max = max || 6; dnes = dnes ? new Date(dnes) : new Date();
  const p = {}, v = {};
  (D.transactions || []).forEach(t => {
    if (!_kalkStat(t) || (t.type !== 'income' && t.type !== 'expense')) return;
    const d = new Date(t.date); if (isNaN(d)) return;
    const k = d.getFullYear() * 12 + d.getMonth(), x = _kalkCZK(t, D);
    if (t.type === 'income') p[k] = (p[k] || 0) + x; else v[k] = (v[k] || 0) + x;
  });
  const ted = dnes.getFullYear() * 12 + dnes.getMonth(), out = [];
  for (let i = 1; i <= max; i++) { const k = ted - i; if (p[k] || v[k]) out.push((p[k] || 0) - (v[k] || 0)); }
  return out.length ? out.reduce((a, x) => a + x, 0) / out.length : null;
}
function _kalkNecekanyVypocet(D) {
  const s = window._kalk.necekany, us = kalkUspory(D), mv = kalkMesicniVydaje(D, new Date(), 12);
  const histVydaje = mv.length ? mv.reduce((a, x) => a + x.v, 0) / mv.length : 0;
  const histPreb = kalkMesicniPrebytek(D, new Date(), 6);
  const castka = _kalkCislo(s.castka) != null ? +s.castka : 15000;
  const uspory = _kalkCislo(s.uspory) != null ? +s.uspory : us.celkem;
  const prebytek = _kalkCislo(s.prebytek) != null ? +s.prebytek : Math.max(0, Math.round(histPreb || 0));
  const hod = kalkHodinovka(D);
  //  prázdné políčko = výchozí hodnota (ne 0 %)
  const c = (v, vych) => _kalkCislo(v) != null ? +v : vych;
  const p = { vynos: c(s.vynos, 4), mesicu: c(s.mesicu, 6), kartaRpsn: c(s.kartaRpsn, 24), kartaBezur: c(s.kartaBezur, 45), splatkyRpsn: c(s.splatkyRpsn, 15), poplatek: c(s.poplatek, 0) };
  const r = kalkNecekany(Object.assign({ castka, uspory, prebytek, vydaje: histVydaje }, p));
  return { s, p, us, histVydaje, histPreb, castka, uspory, prebytek, hod, r };
}
function _kalkNecekanyTeaser(V) {
  const r = V.r;
  return { hlavni: `${_kalkKc(r.castka)}: kartou +${_kalkKc(r.karta.urok)}`, pod: `na splátky +${_kalkKc(r.splatky.urok)} · z rezervy ${r.rez.staci ? (r.rez.naklad != null ? '≈ ' + _kalkKc(r.rez.naklad) + ' ušlého úroku' : 'bez úroku') : 'nestačí'}` };
}
function _kalkNecekanyVysledek(V) {
  const r = V.r, h = V.hod.kc;
  const hod = kc => h > 0 && kc > 0 ? ` <span style="color:#a8aec8;font-weight:400">= ${_kalkDes(kc / h, kc / h < 10 ? 1 : 0)} h práce</span>` : '';
  const radek = (ikona, nazev, naklad, barva, pod) => `<div style="padding:10px 12px;border-radius:12px;background:var(--surface2);border-left:3px solid ${barva}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="color:#e8eaf2">${ikona} ${nazev}</b><b style="color:${barva};white-space:nowrap">${naklad}</b></div>
      <div style="font-size:.74rem;color:#c2c7da;line-height:1.5;margin-top:3px">${pod}</div></div>`;
  const z = r.rez;
  const rezTxt = !z.staci
    ? `Rezerva nestačí – chybí ${_kalkKc(z.chybi)}. Zbytek bys musel dát kartou nebo na splátky.`
    : `Nic nepřeplatíš, jen ${z.doplneniMes != null ? `rezervu doplníš z přebytku ${_kalkKc(V.prebytek)}/měs za ≈ ${_kalkMesicu(z.doplneniMes)} a mezitím přijdeš o úrok ze spořicího účtu (${_kalkDes(V.p.vynos, 1)} % ročně)` : 'nemáš měsíční přebytek, ze kterého by se rezerva doplnila'}.${z.mesicuPred != null ? ` Rezerva klesne z ${_kalkMesicu(z.mesicuPred)} na ${_kalkMesicu(z.mesicuPo)} výdajů.` : ''}`;
  const k = r.karta, sp = r.splatky;
  const kartaTxt = k.bezur
    ? `Splatíš do ${V.p.kartaBezur} dní – v bezúročném období, tedy zdarma. Musíš ale mít ${_kalkKc(r.castka)} do splatnosti karty.`
    : `${k.mesicu}× ${_kalkKc(k.splatka)}, celkem ${_kalkKc(k.celkem)} (RPSN ${_kalkDes(V.p.kartaRpsn, 1)} %). Bezúročné období platí jen při splacení celé částky – při splácení se úročí od nákupu.`;
  const splTxt = `${sp.mesicu}× ${_kalkKc(sp.splatka)}, celkem ${_kalkKc(sp.celkem)} (RPSN ${_kalkDes(V.p.splatkyRpsn, 1)} %${sp.poplatek ? ', poplatek ' + _kalkKc(sp.poplatek) : ''}).`;
  const nejlevnejsi = [['rezerva', z.staci ? (z.naklad || 0) : Infinity], ['karta', k.urok], ['splatky', sp.urok]].sort((a, b) => a[1] - b[1])[0][0];
  const doporuceni = { rezerva: 'Nejlevněji vychází zaplatit z rezervy a pak ji doplnit – na to rezerva je.', karta: k.bezur ? 'Nejlevněji vychází karta, pokud ji opravdu splatíš v bezúročném období.' : 'Kartou to vychází nejlevněji – ale ohlídej splátky.', splatky: 'Splátky vycházejí nejlevněji – porovnej ale RPSN konkrétní nabídky.' }[nejlevnejsi];
  return `<div style="display:flex;flex-direction:column;gap:8px">
      ${radek('🛟', 'Z rezervy', z.staci ? (z.naklad != null ? '≈ ' + _kalkKc(z.naklad) : '0 Kč') + (z.naklad ? hod(z.naklad) : '') : 'nestačí', z.staci ? 'var(--income)' : 'var(--expense)', rezTxt)}
      ${radek('💳', 'Kreditní kartou', '+' + _kalkKc(k.urok) + hod(k.urok), k.urok > 0 ? 'var(--debt)' : 'var(--income)', kartaTxt)}
      ${radek('🧾', 'Na splátky', '+' + _kalkKc(sp.urok) + hod(sp.urok), sp.urok > 0 ? 'var(--expense)' : 'var(--income)', splTxt)}
    </div>
    <div style="font-size:.8rem;color:#e8eaf2;margin-top:10px;line-height:1.5">💡 ${doporuceni}</div>`;
}
function _kalkNecekanyTelo(V) {
  const s = V.s;
  return `<div class="frow">
      ${_kalkPole('necekany', 'castka', 'Nečekaný výdaj', s.castka, 15000, 'Kč', 'např. pračka, oprava auta, zubař', true)}
      ${_kalkVolba('necekany', 'mesicu', 'Splácet (kartou / na splátky)', s.mesicu || 6, [[1, '1 měsíc'], [3, '3 měsíce'], [6, '6 měsíců'], [12, '12 měsíců'], [24, '24 měsíců'], [36, '36 měsíců']])}
    </div><div class="frow">
      ${_kalkPole('necekany', 'uspory', 'Rezerva (úspory)', s.uspory, Math.round(V.us.celkem), 'Kč', 'jako v kalkulačce Rezerva')}
      ${_kalkPole('necekany', 'prebytek', 'Měsíční přebytek', s.prebytek, Math.max(0, Math.round(V.histPreb || 0)), 'Kč/měs', V.histPreb != null ? 'příjmy − výdaje, průměr 6 měsíců' : 'zatím žádný uzavřený měsíc')}
    </div><div class="frow">
      ${_kalkPole('necekany', 'kartaRpsn', 'RPSN kreditní karty', s.kartaRpsn === 24 ? null : s.kartaRpsn, 24, '%', 'typicky 20–30 %', true)}
      ${_kalkPole('necekany', 'kartaBezur', 'Bezúročné období', s.kartaBezur === 45 ? null : s.kartaBezur, 45, 'dní', 'typicky 45–55', true)}
    </div><div class="frow">
      ${_kalkPole('necekany', 'splatkyRpsn', 'RPSN splátek / půjčky', s.splatkyRpsn === 15 ? null : s.splatkyRpsn, 15, '%', 'najdeš ve smlouvě', true)}
      ${_kalkPole('necekany', 'vynos', 'Úrok spořicího účtu', s.vynos === 4 ? null : s.vynos, 4, '% ročně', 'o ten přijdeš při čerpání rezervy', true)}
    </div>
    <div id="kalkVysl_necekany">${_kalkNecekanyVysledek(V)}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">ℹ️ Jak to počítám</summary>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6;margin-top:6px">
      Splátky kartou i úvěrem = anuita (stejná měsíční splátka), měsíční sazba z RPSN: (1 + RPSN)^(1/12) − 1. Karta je zdarma jen při splacení celé částky v bezúročném období.<br>
      Z rezervy: ušlý úrok = částka × úrok spořicího účtu × doba doplnění ÷ 2 (rezerva se doplňuje postupně z měsíčního přebytku).${V.hod.kc > 0 ? `<br>Hodiny práce: přeplatek ÷ čistá hodinovka ${_kalkKc(V.hod.kc)}/h (${V.hod.zdroj === 'vyplatnice' ? 'z výplatnic' : 'odhad z příjmu'}).` : ''}</div></details>`;
}

// ── 📉 Nižší sazba ─────────────────────────────────────────────────────
//  Aktivní půjčky (nesplacené) – předvyplní dluh, úrok a měsíční splátku.
function _kalkSazbaPujcky(D) {
  const mes = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
  return (D.debts || []).filter(d => d && (d.remaining == null || d.remaining > 0)).map(d => ({
    id: d.id, nazev: d.name || 'Půjčka', zbyva: +d.remaining || 0, urok: +d.interest || 0,
    splatka: typeof debtMesicniSplatka === 'function' ? debtMesicniSplatka(d, mes) : (+d.payment || 0),
  }));
}
function _kalkSazbaVypocet(D) {
  const s = window._kalk.sazba, pujcky = _kalkSazbaPujcky(D);
  //  vybraná půjčka, jinak ta s nejvyšším úrokem (tam se převod vyplatí nejvíc)
  const vyber = pujcky.find(p => String(p.id) === String(s.dluhId)) || pujcky.slice().sort((x, y) => y.urok - x.urok)[0] || null;
  const z = { dluh: vyber ? Math.round(vyber.zbyva) : 200000, urok: vyber ? vyber.urok : 11, splatka: vyber ? Math.round(vyber.splatka) : 4500 };
  const c = (v, vych) => _kalkCislo(v) != null ? +v : vych;
  const dluh = c(s.dluh, z.dluh), urok = c(s.urok, z.urok), splatka = c(s.splatka, z.splatka);
  const novyZ = Math.max(1, Math.round((urok - 2) * 10) / 10);
  const novyUrok = c(s.novyUrok, novyZ), poplatek = c(s.poplatek, 0);
  return { s, pujcky, vyber, z, novyZ, r: kalkSazba({ dluh, urok, splatka, novyUrok, poplatek }) };
}
function _kalkSazbaTeaser(V) {
  const r = V.r;
  if (r.nesplatitelna) return { hlavni: 'Splátka nepokryje úrok', pod: 'zvyš splátku nebo zkontroluj úrok' };
  const nej = Math.max(r.a.uspora, r.b ? r.b.uspora : -Infinity);
  if (!(nej > 0)) return { hlavni: 'Při ' + _kalkDes(r.novy, 1) + ' % se nevyplatí', pod: 'ani po poplatcích nic neušetříš' };
  return { hlavni: 'Ušetříš až ' + _kalkKc(nej), pod: `při ${_kalkDes(r.novy, 1)} % místo ${_kalkDes(r.urok, 1)} %${V.vyber ? ' · ' + _kalkEsc(V.vyber.nazev) : ''}` };
}
function _kalkSazbaVysledek(V) {
  const r = V.r;
  if (r.nesplatitelna) return `<div style="padding:10px 12px;border-radius:12px;background:var(--surface2);border-left:3px solid var(--expense);font-size:.8rem;color:#e8eaf2">Se splátkou ${_kalkKc(r.splatka)} se dluh ${_kalkKc(r.dluh)} při úroku ${_kalkDes(r.urok, 1)} % nikdy nesplatí – splátka nepokryje ani úrok. Zkontroluj zadané hodnoty.</div>`;
  const radek = (ikona, nazev, castka, barva, pod) => `<div style="padding:10px 12px;border-radius:12px;background:var(--surface2);border-left:3px solid ${barva}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="color:#e8eaf2">${ikona} ${nazev}</b><b style="color:${barva};white-space:nowrap">${castka}</b></div>
      <div style="font-size:.74rem;color:#c2c7da;line-height:1.5;margin-top:3px">${pod}</div></div>`;
  const usp = u => u > 0 ? '−' + _kalkKc(u) : '+' + _kalkKc(-u);
  const barva = u => u > 0 ? 'var(--income)' : 'var(--expense)';
  const a = r.a, b = r.b;
  const tedTxt = `Při ${_kalkDes(r.urok, 1)} % a splátce ${_kalkKc(r.splatka)}/měs splatíš za ${_kalkMesicu(r.ted.mesicu)} a zaplatíš ještě ${_kalkKc(r.ted.celkem)}, z toho úroky ${_kalkKc(r.ted.celkem - r.dluh)}.`;
  const aTxt = `Splátka ${_kalkKc(a.splatka)}/měs (o ${_kalkKc(a.mesicne)} méně), stejná doba ${_kalkMesicu(a.mesicu)}${r.poplatek && a.navratnost ? `, poplatky se vrátí za ${_kalkMesicu(a.navratnost)}` : ''}.`;
  const bTxt = b ? `Splátka zůstane ${_kalkKc(b.splatka)}/měs, splaceno o ${_kalkMesicu(b.drive)} dřív (za ${_kalkMesicu(b.mesicu)}).` : '';
  return `<div style="display:flex;flex-direction:column;gap:8px">
      ${radek('📌', 'Teď', _kalkKc(r.ted.celkem), 'var(--debt)', tedTxt)}
      ${radek('⬇️', 'Nižší splátka', usp(a.uspora), barva(a.uspora), aTxt)}
      ${b ? radek('⏩', 'Splaceno dřív', usp(b.uspora), barva(b.uspora), bTxt) : ''}
    </div>
    <div style="font-size:.78rem;color:#c2c7da;margin-top:10px;line-height:1.55">💡 Nabídku si vyžádej přímo u své banky i u jiných bank a porovnávej <b>RPSN</b> (zahrnuje poplatky), ne jen úrok. Zeptej se i na poplatek za předčasné splacení stávající půjčky. FinanceFlow úvěry nezprostředkovává.</div>`;
}
function _kalkSazbaTelo(V) {
  const s = V.s;
  const vyberPole = V.pujcky.length ? _kalkVolba('sazba', 'dluhId', 'Půjčka', V.vyber ? V.vyber.id : '', V.pujcky.map(p => [_kalkEsc(p.id), _kalkEsc(p.nazev) + ' · ' + _kalkDes(p.urok, 1) + ' %'])) : '';
  return `${vyberPole}<div class="frow">
      ${_kalkPole('sazba', 'dluh', 'Zbývá splatit', s.dluh, V.z.dluh, 'Kč', V.vyber ? 'z půjčky' : 'zadej zbytek dluhu', !V.vyber)}
      ${_kalkPole('sazba', 'splatka', 'Měsíční splátka', s.splatka, V.z.splatka, 'Kč/měs', '', !V.vyber)}
    </div><div class="frow">
      ${_kalkPole('sazba', 'urok', 'Současný úrok', s.urok, V.z.urok, '% p. a.', '', !V.vyber)}
      ${_kalkPole('sazba', 'novyUrok', 'Nabídnutý úrok', s.novyUrok, V.novyZ, '% p. a.', 'sazba z nabídky banky', true)}
    </div><div class="frow">
      ${_kalkPole('sazba', 'poplatek', 'Poplatky za převod', s.poplatek, 0, 'Kč', 'sjednání nové půjčky + předčasné splacení staré', true)}
    </div>
    <div id="kalkVysl_sazba">${_kalkSazbaVysledek(V)}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:.78rem;color:#c2c7da">ℹ️ Jak to počítám</summary>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6;margin-top:6px">
      Splácení měsíc po měsíci, měsíční úrok = roční úrok ÷ 12. „Nižší splátka“ = stejná splátka každý měsíc (anuita) na stejný počet měsíců s nabídnutým úrokem. „Splaceno dřív“ = stejná splátka jako teď, kratší doba. Poplatky se přičtou k ceně nové půjčky. Úspora = kolik zaplatíš teď − kolik zaplatíš po převodu.</div></details>`;
}
window.kalkSazba = kalkSazba;

// ── karty a stránka ────────────────────────────────────────────────────
const KALK_VYPOCET = { rezerva: _kalkRezervaVypocet, zlozvyk: _kalkZlozvykVypocet, vyplata: _kalkVyplataVypocet, necekany: _kalkNecekanyVypocet, sazba: _kalkSazbaVypocet };
const KALK_TEASER = { rezerva: _kalkRezervaTeaser, zlozvyk: _kalkZlozvykTeaser, vyplata: _kalkVyplataTeaser, necekany: _kalkNecekanyTeaser, sazba: _kalkSazbaTeaser };
const KALK_TELO = { rezerva: _kalkRezervaTelo, zlozvyk: _kalkZlozvykTelo, vyplata: _kalkVyplataTelo, necekany: _kalkNecekanyTelo, sazba: _kalkSazbaTelo };
const KALK_VYSLEDEK = { rezerva: _kalkRezervaVysledek, zlozvyk: _kalkZlozvykVysledek, vyplata: _kalkVyplataVysledek, necekany: _kalkNecekanyVysledek, sazba: _kalkSazbaVysledek };

function _kalkTeaserHTML(t) {
  return `<div style="font-size:1.35rem;font-weight:800;color:#e8eaf2;font-family:Syne,sans-serif;line-height:1.2">${t.hlavni}</div>
    <div style="font-size:.8rem;color:#c2c7da;margin-top:3px">${t.pod}</div>`;
}
//  v12.69 (Milan: „karty kalkulaček užší, obdélníkové a rozklikávací; Skutečná hodinová mzda a Co kdyby zdražilo
//  taky jako rozklikávací karta s grafem a posuvníkem“): mřížka dlaždic, celá hlavička je tlačítko, otevřená dlaždice
//  se roztáhne přes celou šířku a ukáže kalkulačku pod sebou.
const KALK_EXTRA = {
  zdrazeni: { ikona: '📈', nazev: 'Co kdyby zdražilo', popis: 'O kolik víc bys ročně zaplatil, kdyby ceny vyskočily – podle kategorií i druhů zboží.',
    teaser: D => typeof chytreZdrazeniTeaser === 'function' ? chytreZdrazeniTeaser(D) : { hlavni: '–', pod: '' },
    telo: D => typeof chytreZdrazeniTelo === 'function' ? chytreZdrazeniTelo(D, (typeof _inflCollect === 'function' ? _inflCollect().obs : [])) : '' },
  mzda: { ikona: '⏱️', nazev: 'Skutečná hodinová mzda', popis: 'Kolik si za hodinu opravdu odneseš, když započítáš cestu do práce.',
    teaser: D => typeof chytreMzdaTeaser === 'function' ? chytreMzdaTeaser(D) : { hlavni: '–', pod: '' },
    telo: D => typeof chytreMzdaTelo === 'function' ? chytreMzdaTelo(D) : '' },
  //  v12.72 (Milan: „Simulace života → celou kartu přemísti do Kalkulačky, název Simulace života“):
  //  formulář a výpočet beze změny (projects.js simulaceFormHTML / runSimulace / simCompute), jen bydlí tady.
  simulace: { ikona: '🧭', nazev: 'Simulace života', popis: 'Tvoje finanční budoucnost až do důchodu ve třech scénářích: nechat na účtu, investovat, nebo splatit dluh dřív.',
    teaser: D => typeof simulaceTeaser === 'function' ? simulaceTeaser(D) : { hlavni: '–', pod: '' },
    telo: D => typeof simulaceFormHTML === 'function' ? simulaceFormHTML(D) : '',
    po: () => { if (typeof runSimulace === 'function') runSimulace(); } },   // výsledek a graf až po vložení do stránky
};
//  Po vložení otevřené dlaždice do stránky (kalkulačka, která kreslí do hotového DOM).
function _kalkPo(id) {
  const X = KALK_EXTRA[id];
  if (X && X.po && window._kalk.otevrena === id) { try { X.po(); } catch (e) { console.error('[kalkulacky]', id, e); } }
}
function _kalkDlazdice(id, ikona, nazev, popis, t, teloFn) {
  const otevrena = window._kalk.otevrena === id;
  let telo = '';
  if (otevrena) { try { telo = teloFn(); } catch (e) { console.error('[kalkulacky]', id, e); telo = '<div style="font-size:.8rem;color:#a8aec8">Výpočet selhal.</div>'; } }
  return `<div class="card kalk-dl${otevrena ? ' otevrena' : ''}" id="kalkK_${id}">
    <button type="button" class="kalk-dl-hl" aria-expanded="${otevrena}" aria-controls="kalkTelo_${id}" onclick="kalkOtevri('${id}')"${otevrena ? ' aria-label="Zavřít kalkulačku"' : ''}>
      <span class="kalk-dl-ik" aria-hidden="true">${ikona}</span>
      <span class="kalk-dl-tx"><b>${nazev}</b><span>${popis}</span></span>
      <span class="kalk-dl-sip" aria-hidden="true">${otevrena ? '✕' : '▾'}</span>
    </button>
    <div id="kalkTeaser_${id}" class="kalk-dl-vysl">${_kalkTeaserHTML(t)}</div>
    ${otevrena ? `<div id="kalkTelo_${id}" class="kalk-dl-telo">${telo}</div>` : ''}
  </div>`;
}
function _kalkKartaHTML(k, D) {
  const X = KALK_EXTRA[k.id];
  if (X) { let t; try { t = X.teaser(D); } catch (e) { t = { hlavni: '–', pod: 'Výpočet selhal' }; } return _kalkDlazdice(k.id, X.ikona, X.nazev, X.popis, t, () => X.telo(D)); }
  let V = null, t;
  try { V = KALK_VYPOCET[k.id](D); t = KALK_TEASER[k.id](V); }
  catch (e) { console.error('[kalkulacky]', k.id, e); t = { hlavni: '–', pod: 'Výpočet selhal' }; }
  return _kalkDlazdice(k.id, k.ikona, k.nazev, k.popis, t, () => V ? KALK_TELO[k.id](V) : '');
}
const KALK_CSS = `<style id="kalkCss">
.kalk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;align-items:start;margin-bottom:14px}
.kalk-dl{margin:0!important;border-radius:16px;overflow:hidden}
.kalk-dl.otevrena{grid-column:1/-1;border-color:var(--border2)}
.kalk-dl-hl{display:flex;gap:12px;align-items:center;width:100%;padding:12px 14px 6px;background:none;border:0;color:inherit;text-align:left;cursor:pointer;font:inherit;min-height:44px}
.kalk-dl-ik{width:40px;height:40px;border-radius:12px;background:var(--surface2);border:1px solid var(--border2);display:flex;align-items:center;justify-content:center;font-size:1.25rem;flex:none}
.kalk-dl-tx{flex:1;min-width:0;display:flex;flex-direction:column}
.kalk-dl-tx b{font-size:.95rem;color:#e8eaf2}
.kalk-dl-tx span{font-size:.74rem;color:#a8aec8;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.kalk-dl.otevrena .kalk-dl-tx span{-webkit-line-clamp:unset}
.kalk-dl-sip{color:#a8aec8;font-size:1rem}
.kalk-dl-vysl{margin:4px 14px 12px;padding:9px 12px;border-radius:10px;background:var(--surface2)}
.kalk-dl-vysl>div:first-child{font-size:1.1rem!important}
.kalk-dl-telo{padding:12px 14px 16px;border-top:1px solid var(--border)}
.kalk-dl-hl:focus-visible{outline:2px solid #60a5fa;outline-offset:-2px}
/* v12.80 (Milan: „Kalkulačky otevírat v samostatném okně“): otevřená kalkulačka = okno nad stránkou */
.kalk-zavoj{position:fixed;inset:0;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);z-index:440}
.kalk-zavoj[hidden]{display:none}
.kalk-dl.otevrena{position:fixed;z-index:450;top:24px;left:0;right:0;margin:0 auto!important;width:min(780px,calc(100vw - 24px));max-height:calc(100dvh - 48px);overflow-y:auto;overscroll-behavior:contain;box-shadow:0 24px 80px rgba(0,0,0,.6);grid-column:auto}
.kalk-dl.otevrena .kalk-dl-hl{position:sticky;top:0;z-index:2;background:var(--surface);padding-bottom:10px;border-bottom:1px solid var(--border)}
.kalk-dl.otevrena .kalk-dl-sip{font-size:1.1rem;width:36px;height:36px;border-radius:10px;background:var(--surface2);display:flex;align-items:center;justify-content:center;flex:none}
@media(max-width:640px){.kalk-dl.otevrena{top:0;width:100vw;height:100dvh;max-height:100dvh;border-radius:0!important}}
</style>`;

function renderKalkulacky() {
  const el = document.getElementById('kalkulackyContent'); if (!el) return;
  //  počítá se k dnešku – šipky měsíce tu nic nemění, tak je schovat (SKILL 95)
  const mn = document.querySelector('.month-nav'); if (mn) mn.style.display = 'none';
  const D = getData();
  //  Píše-li se právě do políčka kalkulačky, nepřestavovat stránku (zmizel by kurzor a klávesnice),
  //  jen přepočítat výsledek otevřené karty s novými daty.
  const ae = document.activeElement;
  if (ae && el.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) { if (window._kalk.otevrena) kalkPrepocti(window._kalk.otevrena); return; }
  el.innerHTML = (typeof tabIntro === 'function' ? tabIntro('kalkulacky', '🧮', 'Kalkulačky',
      'Každá kalkulačka se předvyplní z tvých dat a hodnoty jde ručně změnit. Výsledek není jedno číslo, ale pásmo: aplikace si 2 000× „přehraje“ budoucnost tak, jak se tvoje výdaje skutečně měnily (metoda Monte Carlo). Počítá se k dnešku. Další kalkulačky budou přibývat.') : '')
    + KALK_CSS + `<div id="kalkZavoj" class="kalk-zavoj" onclick="kalkZavri()"${window._kalk.otevrena ? '' : ' hidden'}></div>` + '<div class="kalk-grid">'
    + KALK_KARTY.concat(Object.keys(KALK_EXTRA).map(id => ({ id }))).map(k => _kalkKartaHTML(k, D)).join('')   // v12.59/v12.58: 📈 Co kdyby zdražilo, ⏱️ Skutečná hodinová mzda
    + '</div>'
    + `<div style="font-size:.74rem;color:#a8aec8;text-align:center;margin:4px 0 18px">Chystá se: 🏖️ finanční nezávislost · 🏠 hypotéka vs. nájem · 🚗 auto vlastní vs. leasing · 👵 penzijko a DIP · 📉 inflace úspor</div>`;
  if (window._kalk.otevrena) _kalkPo(window._kalk.otevrena);   // v12.72
}

//  Přepočítá jen výsledek a souhrn karty – políčka zůstanou (kurzor, klávesnice).
function kalkPrepocti(id) {
  if (KALK_EXTRA[id]) { const t = document.getElementById('kalkTeaser_' + id); if (t) t.innerHTML = _kalkTeaserHTML(KALK_EXTRA[id].teaser(getData())); return; }
  if (!KALK_VYPOCET[id]) return;
  try {
    const V = KALK_VYPOCET[id](getData());
    const t = document.getElementById('kalkTeaser_' + id); if (t) t.innerHTML = _kalkTeaserHTML(KALK_TEASER[id](V));
    const v = document.getElementById('kalkVysl_' + id); if (v) v.innerHTML = KALK_VYSLEDEK[id](V);
  } catch (e) { console.error('[kalkulacky]', id, e); }
}
function _kalkKartaZnovu(id) {
  const k = KALK_KARTY.find(x => x.id === id) || (KALK_EXTRA[id] ? { id } : null), el = document.getElementById('kalkK_' + id);
  if (!k || !el) { renderKalkulacky(); return; }
  const tmp = document.createElement('div'); tmp.innerHTML = _kalkKartaHTML(k, getData());
  el.replaceWith(tmp.firstElementChild);
  _kalkPo(id);   // v12.72
}
function kalkOtevri(id) {
  const predtim = window._kalk.otevrena;
  window._kalk.otevrena = predtim === id ? null : id;
  _kalkStavUloz();
  if (predtim && predtim !== id) _kalkKartaZnovu(predtim);
  _kalkKartaZnovu(id);
  //  v12.80: okno – závoj pod ním, začít nahoře, fokus na záhlaví (✕ / Esc zavře)
  const z = document.getElementById('kalkZavoj'); if (z) z.hidden = !window._kalk.otevrena;
  if (window._kalk.otevrena) { const el = document.getElementById('kalkK_' + id); if (el) { el.scrollTop = 0; const b = el.querySelector('.kalk-dl-hl'); if (b && b.focus) b.focus({ preventScroll: true }); } }
}
function kalkZavri() { if (window._kalk && window._kalk.otevrena) kalkOtevri(window._kalk.otevrena); }
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !window._kalk || !window._kalk.otevrena) return;
  const pg = document.getElementById('page-kalkulacky'); if (pg && !pg.classList.contains('active')) return;
  kalkZavri();
});
function kalkVstup(karta, klic, el) {
  const st = window._kalk[karta]; if (!st) return;
  const raw = String(el.value || '').replace(',', '.').trim();
  //  v12.92: výběr půjčky v 📉 Nižší sazba – ID je text; nová půjčka = hodnoty znovu z ní
  if (klic === 'dluhId') { st.dluhId = String(el.value || '') || null; st.dluh = st.urok = st.splatka = null; _kalkStavUloz(); _kalkKartaZnovu(karta); return; }
  st[klic] = raw === '' ? null : (isFinite(+raw) ? +raw : st[klic]);
  _kalkStavUloz();
  //  výběr (select) a ↺ mění i popisky políček → celá karta; psaní čísla jen výsledek
  if (el.tagName === 'SELECT') _kalkKartaZnovu(karta); else kalkPrepocti(karta);
}
function kalkVstupZpet(karta, klic) {
  const st = window._kalk[karta]; if (!st) return;
  st[klic] = _kalkStavVychozi()[karta][klic];
  _kalkStavUloz(); _kalkKartaZnovu(karta);
}
function kalkZlozvykPridej(klic) {
  if (!klic) return;
  const V = _kalkZlozvykVypocet(getData());
  let vyber = V.vyber.slice();
  //  celá kategorie nahradí své podkategorie (jinak by se počítaly dvakrát)
  if (klic.endsWith('|')) vyber = vyber.filter(k => !k.startsWith(klic));
  if (!vyber.includes(klic)) vyber.push(klic);
  window._kalk.zlozvyk.vyber = vyber; _kalkStavUloz(); _kalkKartaZnovu('zlozvyk');
}
function kalkZlozvykOdeber(klic) {
  const V = _kalkZlozvykVypocet(getData());
  window._kalk.zlozvyk.vyber = V.vyber.filter(k => k !== klic); _kalkStavUloz(); _kalkKartaZnovu('zlozvyk');
}
function kalkZlozvykAuto() { window._kalk.zlozvyk.vyber = null; _kalkStavUloz(); _kalkKartaZnovu('zlozvyk'); }

window.renderKalkulacky = renderKalkulacky;
window.kalkOtevri = kalkOtevri; window.kalkZavri = kalkZavri; window.kalkVstup = kalkVstup; window.kalkVstupZpet = kalkVstupZpet; window.kalkPrepocti = kalkPrepocti;
window.kalkZlozvykPridej = kalkZlozvykPridej; window.kalkZlozvykSlova = kalkZlozvykSlova; window.kalkZlozvykSlovaZpet = kalkZlozvykSlovaZpet; window.kalkZlozvykOdeber = kalkZlozvykOdeber; window.kalkZlozvykAuto = kalkZlozvykAuto;
window.mcSimuluj = mcSimuluj; window.mcPercentil = mcPercentil; window.kalkNecekany = kalkNecekany; window.kalkAnuita = kalkAnuita;
//  název stránky v hlavičce (PAGE_TITLES je v app.js – doplnit odsud, ať se app.js nemusí měnit)
try { if (typeof PAGE_TITLES !== 'undefined' && !PAGE_TITLES.kalkulacky) PAGE_TITLES.kalkulacky = '🧮 Kalkulačky'; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'kalkulacky:start');}
