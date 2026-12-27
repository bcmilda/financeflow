// FinanceFlow · v13.23 · inflace.js · 2026-12-23
// S19 (TODO-219, Milan): částky se přepočítávají do základní měny, ale symbol
//   se NEOPAKUJE v každé buňce – je jednou v popisku karty. Výjimka: sloupec
//   „Za kg/l" symbol nese, protože je to JINÁ JEDNOTKA (cena za kilo, ne za kus)
//   a bez ní by se čísla ve dvou různých jednotkách pletla.
const _iNum = v => fmt(Math.round(czkToBase(v)));

// ══════════════════════════════════════════════════════
//  INFLACE (TODO-185, S17.11, Milan) – vlastní inflace z účtenek.
//  Dva nezávislé indexy nad stejnými daty:
//    1) YoY index  = medián ceny za posledních 12 měs vs. předchozích 12 měs (vážený podílem výdaje)
//    2) První→poslední = první vs. poslední pozorovaná cena položky (vážený stejně)
//  Ceny se berou JEDNOTKOVĚ (Kč/kg, Kč/l, jinak Kč/ks). Slevněné položky se značí a
//  do indexu se ve výchozím stavu NEpočítají (lze zapnout přepínačem – akce zkreslují trend,
//  ale někdy je „sleva" dražší než původní cena → proto je vidět obojí).
// ══════════════════════════════════════════════════════

// Extrakce hmotnosti/objemu z názvu (vlastní kopie – v receipts.js je vnořená, není globální).
// Drží se stejné logiky, aby Kč/kg a Kč/l vycházely shodně s Analýzou účtenek.
function _inflExtractUnit(name) {
  if (!name) return null;
  const n = name.toLowerCase();
  let m = n.match(/(\d+[.,]?\d*)\s*(kg)\b/);
  if (m) return { value: parseFloat(m[1].replace(',', '.')), unit: 'kg' };
  m = n.match(/(\d+[.,]?\d*)\s*(g)\b/);
  if (m) return { value: parseFloat(m[1].replace(',', '.')) / 1000, unit: 'kg' };
  m = n.match(/(\d+[.,]?\d*)\s*(l)\b/);
  if (m) return { value: parseFloat(m[1].replace(',', '.')), unit: 'l' };
  m = n.match(/(\d+[.,]?\d*)\s*(ml)\b/);
  if (m) return { value: parseFloat(m[1].replace(',', '.')) / 1000, unit: 'l' };
  return null;
}

let _inflStores = [];       // multifiltr obchodů (prázdné = vše)
let _inflItems = [];        // multifiltr položek (prázdné = vše)
//  v12.49 (S29, Milan: přepínač akčních cen „skrytý a lehce přehlédnutelný“): přepínač je nahoře a platí pro
//  CELOU stránku (dřív jen pro kartu 🧮 a tabulky pod ní – horní karty akce počítaly vždy → dvě různá čísla
//  „Tvoje inflace“). Výchozí = započítat (zaplacená cena, stejně jako HICP); volba se pamatuje v S.uiCfg.inflAkce.
let _inflInclDiscount = true;
function _inflAkceNacti() { try { _inflInclDiscount = !(S.uiCfg && S.uiCfg.inflAkce === 'ne'); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inflace:_inflAkceNacti');} return _inflInclDiscount; }
//  v12.49 (audit S29 I1): PODEZŘELÁ CENA. Jedna špatně přečtená cena (12,90 → 129) udělala z indexu +433 %.
//  Cena víc než 2,5× vyšší nebo nižší než obvyklá cena téže položky se do inflace NEPOČÍTÁ a nabídne se ke kontrole.
//  Obvyklá cena = medián cen položky (od 3 cen); u 2 cen se za podezřelou bere ta novější.
//  Uživatel ji může potvrdit („Cena je správně“) → S.uiCfg.inflOk (pole otisků; tečka v klíči by Firebase odmítl).
const INFL_SKOK_MAX = 2.5;
const _inflOtisk = o => o.key + '|' + o.date + '|' + o.unitPrice;
function _inflOznacPodezrele(obs) {
  const ok = new Set((S.uiCfg && Array.isArray(S.uiCfg.inflOk)) ? S.uiCfg.inflOk : []);
  const sk = {}; obs.forEach(o => { (sk[o.key] = sk[o.key] || []).push(o); });
  const mimo = (a, b) => b > 0 && (a / b > INFL_SKOK_MAX || a / b < 1 / INFL_SKOK_MAX);
  const pod = [];
  Object.keys(sk).forEach(k => {
    const l = sk[k].sort((a, b) => a.ts - b.ts);
    //  v12.49 (audit I6, shrinkflace): když má KAŽDÝ nákup známou gramáž, srovnává se cena za kg/l –
    //  káva 500 g → 400 g za stejnou cenu je zdražení o 25 %, ne 0 %.
    const vseKg = l.every(o => o.perKg != null);
    l.forEach(o => { o.cmp = vseKg ? (o.perKgRaw != null ? o.perKgRaw : o.perKg) : o.unitPrice; });
    if (l.length < 2) return;
    const med = l.length >= 3 ? _median(l.map(o => o.cmp)) : null;
    l.forEach((o, i) => {
      const proti = med != null ? med : (i === l.length - 1 ? l[0].cmp : null);
      if (proti == null || !mimo(o.cmp, proti) || ok.has(_inflOtisk(o))) return;
      o.podezrela = true; o.obvykla = vseKg ? Math.round(proti * (o.unitPrice / o.cmp) * 100) / 100 : proti; pod.push(o);
    });
  });
  return pod;
}
let _inflSort = 'impact';

// ── Sběr pozorování cen z účtenek ──
// Vrací: { obs: [{key,name,store,date,ts,unit,unitPrice,spend,discounted}], stores:[], items:[] }
function _inflCollect() {
  const receipts = S.receipts || [];
  const seen = new Set(), obs = [];
  let obecne = 0;   // S25 (TODO-276): položky s obecným názvem (oddělení, ne výrobek)
  //  S23 (TODO-290): oddíl COICOP 1–13 z kategorie položky (fallback kategorie
  //  účtenky) – aby šla osobní inflace porovnat s oficiální po oddílech.
  const _cats = S.categories || [];
  //  S24 (v11.26, T4 krok 2): oddíl a podkategorie nejdřív z TAXONOMIE položky
  //  (komunitní mapa / čárový kód / název) – přesný kód ČSÚ. Dřív se oddíl bral
  //  z rozpočtové kategorie, takže drogerie koupená v Albertu skončila v „Potravinách".
  const _tax = it => (typeof rpMapaNavrh === 'function') ? ((rpMapaNavrh(it.name || '', S, it.ean) || {}).tax || null) : null;
  const _oddil = (it, r, tax) => {
    if (tax && tax.coicop) { const n = parseInt(String(tax.coicop).slice(0, 2), 10); if (n >= 1 && n <= 13) return n; }
    const c = (it && it.itemCatId && _cats.find(x => x.id === it.itemCatId)) || _cats.find(x => x.name === r.category);
    const n = c && c.coicop != null ? parseInt(c.coicop, 10) : NaN;
    return (n >= 1 && n <= 13) ? n : null;
  };
  receipts.forEach((r, ri) => {
    // deduplikace účtenek (stejná logika jako v Analýze účtenek)
    const store = (typeof normalizeStoreName === 'function') ? normalizeStoreName(r.store) : (r.store || '');
    const sig = `${store}|${r.date}|${Math.round((r.total || 0) * 100)}|${(r.items || []).length}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    (r.items || []).forEach(it => {
      // ── FIX-268 (S19, nahlásil Milan): KLÍČ SLUČOVAL RŮZNÉ PRODUKTY ──
      //  Původně: název BEZ čísel a jednotek, oříznutý na 25 znaků.
      //    'mléko polotučné 1,5% 1l' → 'mléko %'
      //    'mléko plnotučné 3,5% 1l' → 'mléko %'      ← STEJNÝ KLÍČ
      //  Dvě různá zboží splynula v jedno a rozdíl jejich cen se tvářil jako inflace.
      //
      //  Proč se čísla původně odstraňovala: aby se spároval „Mléko 1l" a „Mléko".
      //  Jenže právě to číslo je často JEDINÝ rozlišovací znak (1,5 % vs. 3,5 %).
      //
      //  Nová úvaha: NEROZPOZNANÁ SHODA JE NESROVNATELNĚ MENŠÍ ŠKODA NEŽ FALEŠNÁ.
      //    • rozdělí-li se položka na dvě, každá má jedinou cenu → z indexu VYPADNE
      //      (rows.single) a index se jen opře o míň dat
      //    • sloučí-li se dvě různé, index si VYMYSLÍ zdražení, které neexistuje
      //  Proto se čísla ZACHOVÁVAJÍ a klíč se neořezává na 25 znaků.
      //
      //  Normalizuje se jen to, co je bezpečné: diakritika, velikost písmen,
      //  interpunkce a vícenásobné mezery – tím se spáruje „MLEKO POLOTUC. 1,5%"
      //  s „Mléko polotučné 1,5%", aniž by se ztratil rozlišovací údaj.
      const rawName = (it.name || '').toLowerCase().trim();
      //  Účtenky zkracují slova ('POLOTUC.' místo 'polotučné'), proto se každé
      //  slovo delší než 5 znaků ořízne na 5 – tím se zkratka spáruje s plným
      //  tvarem, ale ČÍSLA A PROCENTA zůstávají nedotčená.
      const key = rawName
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // diakritika pryč
        .replace(/(\d),(\d)/g, '$1.$2')                      // 1,5 → 1.5 (sjednocení zápisu)
        .replace(/[^a-z0-9%.]+/g, ' ')                       // interpunkce → mezera
        .replace(/\s+/g, ' ').trim()
        .split(' ')
        .map(w => /\d/.test(w) ? w : w.slice(0, 5))          // slova zkrátit, čísla ne
        .join(' ');
      if (key.length < 3) return;
      //  S25 (TODO-276): „Pečivo“, „Uzeniny 21 %“ = oddělení, ne výrobek. Pod jedním
      //  názvem je jednou rohlík, jindy celý nákup → falešné „zdražení“ o stovky %.
      //  Stejné pravidlo jako Zdražování v Analýze účtenek (FIX-357).
      if (typeof rpIsGenericName === 'function' && rpIsGenericName(it.name)) { obecne++; return; }
      if (typeof rpJeZaloha === 'function' && rpJeZaloha(it.name)) return;   // v12.05: záloha za láhev není zboží

      // ── FIX-269 (S19, nahlásil Milan): SLEVA SE DO CENY NEPROMÍTALA ──
      //  Bralo se `it.price`, tedy cena PŘED slevou. Zbytek aplikace používá
      //  lineAmt() = lineTotal ?? price × qty, protože `lineTotal` slevu obsahuje.
      //  Inflace tak u zlevněné položky počítala jinou cenu než Analýza účtenek
      //  a akce se v indexu neprojevila vůbec – přitom uživatel reálně zaplatil míň.
      const qtyRaw = Math.max(0.001, it.qty || 1);
      const lineTot = (it.lineTotal != null && it.lineTotal > 0) ? it.lineTotal : null;
      //  Skutečně zaplacená cena za jednotku. U váženého zboží je qty hmotnost,
      //  takže lineTotal/qty vyjde Kč/kg – stejná jednotka jako it.price. ✔
      const price = lineTot != null ? (lineTot / qtyRaw) : (it.price || 0);
      if (price <= 0) return;
      const date = it.date || r.date || '';
      if (!date) return;
      const ts = new Date(date).getTime();
      if (!ts || isNaN(ts)) return;

      // S17.18 (FIX-216, Milan): CENA ZA BALENÍ je hlavní metrika – rohlík stojí 3,50 Kč,
      // ne „81 Kč/kg". Přepočet na Kč/kg se dělá JEN u zboží skutečně prodávaného na váhu
      // (it.unit = kg/l, např. volné banány). U balených položek slouží Kč/kg pouze jako
      // DOPLŇKOVÝ údaj pro odhalení shrinkflace (balení se zmenší, cena zůstane).
      //  v12.05 (Milan: „v Inflaci je víc EVO 95 – jen 1 cena, přitom jich je naskenovaných víc“):
      //  palivo se prodává na litry, i když účtenka (nebo čtení) jednotku nevyplní → jinak se
      //  tatáž položka rozpadla na řádek „za l“ a „za balení“, každý s jedinou cenou.
      const _palivo = typeof tankJePalivo === 'function' && tankJePalivo(it);
      const weighed = (it.unit === 'kg' || it.unit === 'l' || _palivo);
      if (_palivo && it.unit !== 'l') it = Object.assign({}, it, { unit: 'l' });
      //  S26 (v11.66): gramáž z pole Balení / karty výrobku / zkratky (gramazNaKgL), ne jen z názvu
      const ui = (typeof gramazNaKgL === 'function') ? gramazNaKgL(it) : _inflExtractUnit(it.name || '');
      const unit = weighed ? it.unit : 'ks';
      const unitPrice = price;                       // u váženého = Kč/kg, u baleného = Kč/balení
      if (!(unitPrice > 0)) return;
      // doplňková cena za kilo/litr z hmotnosti v názvu (jen u balených položek)
      const perKg = (!weighed && ui && ui.value > 0) ? Math.round(price / ui.value * 100) / 100 : null;
      const perKgUnit = (!weighed && ui) ? ui.unit : null;

      const qty = qtyRaw;
      const spend = lineTot != null ? lineTot : price * qty;
      const _t = _tax(it);
      obs.push({
        // klíč obsahuje jednotku – tatáž položka může být jednou vážená a jindy balená
        //  S26 (v11.64): klíč zůstává zkratka z účtenky (FIX-268). Název výrobku z kódu
        //  se ukáže jen u řádku, kde mají VŠECHNY nákupy stejný kód (viz _inflCompute).
        ri, rStore: r.store || '',
        key: key + '|' + unit, name: (it.name || '').trim(), ean: it.ean || '', nazevVyrobku: (it.eanNazev || '').trim(), store, date, ts, unit,
        unitPrice: Math.round(unitPrice * 100) / 100,
        perKg, perKgUnit, perKgRaw: (!weighed && ui && ui.value > 0) ? price / ui.value : null,
        spend, discounted: !!(it.discount && it.discount > 0),
        oddil: _oddil(it, r, _t),
        pod: _t ? { id: _t.podId, nazev: _t.podNazev, ikona: _t.ikona, coicop: _t.coicop } : null,
      });
    });
  });
  const podezrele = _inflOznacPodezrele(obs);
  const cisto = podezrele.length ? obs.filter(o => !o.podezrela) : obs;
  //  v12.90 (Milan: akce z regálu na účtence vidět není): skrytá akce = krátký propad ≥ 15 % pod běžnou
  //  cenu (cenaAkce v helpers.js). Označí se o.akceRegal – „Bez akcí“ ji vynechá a zdražení ji obejde.
  if (typeof cenaAkce === 'function') {
    const sk = {}; cisto.forEach(o => { (sk[o.key] = sk[o.key] || []).push(o); });
    Object.values(sk).forEach(l => {
      const vseKg = l.every(o => o.perKgRaw != null);
      cenaAkce(l.map(o => ({ ts: o.ts, cena: vseKg ? o.perKgRaw : o.unitPrice, sleva: o.discounted, o })))
        .forEach(x => { if (x.akce === 'regal') x.o.akceRegal = true; });
    });
  }
  const stores = [...new Set(obs.map(o => o.store).filter(Boolean))].sort();
  const items = [...new Set(obs.map(o => o.key))].sort();  // klíč obsahuje |jednotku
  return { obs: cisto, stores, items, obecne, podezrele };
}

const _inflC = o => o.cmp != null ? o.cmp : o.unitPrice;   // v12.49: srovnávací cena (Kč/kg u balení se známou gramáží)
const _median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ── Jádro: spočítá oba indexy nad zadanou množinou pozorování ──
// Vrací {yoy, firstLast, rows:[{key,name,unit,firstP,lastP,pctFL,medOld,medNew,pctYoY,spend,n,stores,anyDisc}]}
//  S23: volitelný `nowTs` – spočítá osobní inflaci K ZADANÉMU DATU (pro graf
//  po měsících). Bez něj se chová přesně jako dřív.
function _inflCompute(obs, nowTs) {
  const _inflC = o => o.cmp != null ? o.cmp : o.unitPrice;   // lokálně – testy si funkci vytahují samostatně
  const now = nowTs || Date.now(), Y = 365 * 86400000;
  if (nowTs) obs = obs.filter(o => o.ts <= nowTs);
  const byItem = {};
  obs.forEach(o => { (byItem[o.key] = byItem[o.key] || []).push(o); });

  const rows = [];
  Object.keys(byItem).forEach(k => {
    const list = byItem[k].sort((a, b) => a.ts - b.ts);
    // S17.20 (Milan): položky s JEDINOU cenou se dřív úplně zahodily → po výběru ve filtru
    // se ukázalo „Žádné položky" bez vysvětlení. Nově se zobrazí označené jako „jen 1 cena"
    // (do indexu nevstupují, protože nemají s čím porovnávat).
    const spend = list.reduce((a, o) => a + o.spend, 0);
    //  v12.90: první a poslední BĚŽNÁ cena (mimo slevu na účtence i akci z regálu) – nákup v akci
    //  na začátku nebo na konci z položky neudělá zdražení / zlevnění. Bez 2 běžných cen jako dřív.
    const _reg = list.filter(o => !o.discounted && !o.akceRegal), fl = _reg.length >= 2 ? _reg : list;
    const firstP = fl[0].unitPrice, lastP = fl[fl.length - 1].unitPrice;
    const pctFL = firstP > 0 ? (lastP - firstP) / firstP * 100 : null;
    const _cf = _inflC(fl[0]), _cl = _inflC(fl[fl.length - 1]);
    const pctFLi = _cf > 0 ? (_cl - _cf) / _cf * 100 : null;      // v12.49 (I6): do indexu jde změna srovnávací ceny
    // YoY: medián posledních 12 měs vs. medián předchozích 12 měs
    const newer = list.filter(o => now - o.ts <= Y).map(_inflC);
    const older = list.filter(o => now - o.ts > Y && now - o.ts <= 2 * Y).map(_inflC);
    const medNew = newer.length ? _median(newer) : null;
    const medOld = older.length ? _median(older) : null;
    const pctYoY = (medNew != null && medOld != null && medOld > 0) ? (medNew - medOld) / medOld * 100 : null;
    rows.push({
      single: list.length < 2,
      key: k, name: (() => { const e = new Set(list.map(o => o.ean || ''));
        const nv = list.map(o => o.nazevVyrobku).filter(Boolean).pop();
        return (e.size === 1 && list[0].ean && nv) ? nv : (list[list.length - 1].name || k); })(), unit: list[0].unit,
      firstP, lastP, pctFL, pctFLi, medOld, medNew, pctYoY, spend, n: list.length,
      // S17.18: doplňková cena za kg/l – když balení zdraží jinak než cena za kilo, jde o shrinkflaci
      perKgFirst: (list.find(o=>o.perKg!=null)||{}).perKg ?? null,
      perKgLast: ([...list].reverse().find(o=>o.perKg!=null)||{}).perKg ?? null,
      perKgUnit: (list.find(o=>o.perKgUnit)||{}).perKgUnit || null,
      firstDate: list[0].date, lastDate: list[list.length - 1].date,
      stores: [...new Set(list.map(o => o.store))],
      anyDisc: list.some(o => o.discounted || o.akceRegal),
      akciRegal: list.filter(o => o.akceRegal).length,
    });
  });

  // vážený index (váha = podíl na výdaji), počítá jen z položek, kde je hodnota k dispozici
  const wIdx = (sel) => {
    const valid = rows.filter(r => !r.single && sel(r) != null && isFinite(sel(r)));
    const W = valid.reduce((a, r) => a + r.spend, 0);
    if (!W) return null;
    return valid.reduce((a, r) => a + sel(r) * r.spend, 0) / W;
  };
  return {
    yoy: wIdx(r => r.pctYoY),
    firstLast: wIdx(r => r.pctFLi != null ? r.pctFLi : r.pctFL),
    yoyCount: rows.filter(r => !r.single && r.pctYoY != null).length,
    flCount: rows.filter(r => !r.single && r.pctFL != null).length,
    rows,
  };
}

// ── S24 (v11.26, T4 krok 2): osobní inflace PO PODKATEGORIÍCH taxonomie ──
//  Index se dál počítá po jednotlivých položkách (FIX-268 – různé výrobky se
//  nesčítají), jen se položky seskupí podle podkategorie (Pečivo, Maso…). Řadí
//  se podle DOPADU = změna ceny × kolik za podkategorii utrácíš.
function _inflPodlePodkategorii(obs) {
  const sk = {};
  obs.forEach(o => { if (o.pod) (sk[o.pod.id] = sk[o.pod.id] || { pod: o.pod, obs: [] }).obs.push(o); });
  return Object.values(sk).map(g => {
    const c = _inflCompute(g.obs);
    const zmena = c.yoy != null ? c.yoy : c.firstLast;
    return { pod: g.pod, zmena, typ: c.yoy != null ? 'yoy' : 'fl', polozek: c.rows.filter(r => !r.single).length,
      spend: g.obs.reduce((a, o) => a + o.spend, 0) };
  }).filter(x => x.zmena != null && x.polozek > 0)
    .sort((a, b) => Math.abs(b.zmena * b.spend) - Math.abs(a.zmena * a.spend));
}
window._inflPodlePodkategorii = _inflPodlePodkategorii;
function _inflPodkategorieCard(obs) {
  const r = _inflPodlePodkategorii(obs);
  const vTax = obs.filter(o => o.pod).reduce((a, o) => a + o.spend, 0), vse = obs.reduce((a, o) => a + o.spend, 0);
  if (!r.length) return '';
  const mx = Math.max(1, ...r.map(x => Math.abs(x.zmena)));
  const f1 = v => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' %';
  return `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🧭 Pohyb cen</span><span style="font-size:.7rem;color:#a8aec8">po podkategoriích</span></div><div class="card-body">
    <div style="font-size:.72rem;color:#a8aec8;margin-bottom:8px;line-height:1.5">O kolik se změnily ceny toho, co kupuješ – <span style="color:var(--expense)">+ zdražilo</span>, <span style="color:var(--income)">− zlevnilo</span>. Seřazeno podle dopadu na peněženku (změna ceny × kolik za to utrácíš). Taxonomie pokrývá ${vse ? Math.round(vTax / vse * 100) : 0} % útraty z účtenek.</div>
    ${r.slice(0, 10).map(x => `<div style="display:grid;grid-template-columns:minmax(0,1.6fr) 1fr 64px;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--border);font-size:.78rem">
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(x.pod.ikona + ' ' + x.pod.nazev)} <span style="font-size:.64rem;color:#8b93ad">${x.polozek} pol.${x.typ === 'yoy' ? '' : ' · od první ceny'}</span></span>
      <div style="height:6px;border-radius:3px;background:var(--border);overflow:hidden"><div style="height:100%;width:${Math.max(3, Math.abs(x.zmena) / mx * 100).toFixed(0)}%;background:${x.zmena > 0 ? '#f87171' : '#34d399'}"></div></div>
      <span style="text-align:right;font-weight:700;color:${x.zmena > 0 ? 'var(--expense)' : 'var(--income)'}" title="${x.typ === 'yoy' ? 'meziročně' : 'první vs. poslední cena'}">${f1(x.zmena)}</span></div>`).join('')}
    <div style="font-size:.64rem;color:#8b93ad;margin-top:6px">Meziročně (12 měsíců proti předchozím 12), kde jsou data za 2 roky. Řádky s poznámkou „od první ceny“ porovnávají první a poslední cenu – při krátké historii kolísají.</div>
  </div></div>`;
}

// ── Per-obchod indexy ──
function _inflByStore(obs) {
  const stores = [...new Set(obs.map(o => o.store).filter(Boolean))];
  return stores.map(s => {
    const sub = obs.filter(o => o.store === s);
    const c = _inflCompute(sub);
    return { store: s, yoy: c.yoy, firstLast: c.firstLast, items: c.rows.length, spend: sub.reduce((a, o) => a + o.spend, 0) };
  }).filter(x => x.items > 0).sort((a, b) => b.spend - a.spend);
}

// ══════════════════════════════════════════════════════
//  S23 (TODO-290, Milan: „verze s grafem"): TVOJE INFLACE VS. OFICIÁLNÍ (ČSÚ)
//  Oficiální meziroční inflace z DataStatu ČSÚ (worker /inflace) za 13 měsíců
//  a vedle ní osobní inflace z účtenek spočítaná ke konci každého měsíce.
//  Osobní čára se kreslí jen tam, kde je aspoň 5 srovnatelných položek –
//  méně je šum, ne měření (stejný práh jako obrazInflaceRef).
//  Po oddílech COICOP: oficiální vs. tvoje (od 3 položek v oddílu).
// ══════════════════════════════════════════════════════
const INFL_MIN_POLOZEK = 5, INFL_MIN_ODDIL = 3;
//  S28 (v12.36, audit bod 13): tvoje inflace = medián ceny položky za posledních 12 měsíců proti předchozím 12
//  → odpovídá PRŮMĚRNÉ ROČNÍ MÍŘE ČSÚ, ne meziroční inflaci (měsíc proti stejnému měsíci loni). Dřív graf kreslil
//  meziroční: září 2026 ČSÚ 2,5 % meziročně vs. 2,0 % průměrná roční – při stejných cenách by vyšlo „zdražuje ti to
//  méně než průměru“. Teď se srovnává s průměrnou roční mírou (worker v12.36); bez ní meziroční jen orientačně.
function _inflOficialniCard(allObs) {
  const _pr = Array.isArray(S.cnbInflaceRadaPrumer) && S.cnbInflaceRadaPrumer.length ? S.cnbInflaceRadaPrumer : null;
  const rada = _pr || S.cnbInflaceRada;
  const f1 = v => v == null ? '–' : (v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toLocaleString('cs-CZ') + ' %';
  const hlav = `<div class="card-header"><span class="card-title">🇨🇿 Tvoje inflace vs. oficiální</span><span style="font-size:.7rem;color:#a8aec8">${_pr ? 'ČSÚ · průměrná roční míra' : 'ČSÚ · meziročně (orientačně)'}</span></div>`;
  if (!Array.isArray(rada) || !rada.length) {
    if (!S.cnbInflaceChyba && typeof nactiInflaciCSU === 'function') nactiInflaciCSU();
    return `<div class="card" style="margin-bottom:14px">${hlav}<div class="card-body"><div style="font-size:.78rem;color:#a8aec8;line-height:1.55">
      ${S.cnbInflaceChyba ? '⚠️ Oficiální data ČSÚ se teď nepodařilo načíst. Zkusím to znovu při příštím otevření.' : '⏳ Načítám oficiální data ČSÚ…'}</div></div></div>`;
  }
  const MES = ['led','úno','bře','dub','kvě','čvn','čvc','srp','zář','říj','lis','pro'];
  const body = rada.map(x => {
    const [y, m] = x.obd.split('-').map(Number);
    const konec = new Date(y, m, 0, 23, 59, 59).getTime();
    const c = allObs.length ? _inflCompute(allObs, konec) : null;
    const osobni = (c && c.yoy != null && isFinite(c.yoy) && c.yoyCount >= INFL_MIN_POLOZEK) ? c.yoy : null;
    return { obd: x.obd, lbl: `${MES[m - 1]} ${String(y).slice(2)}`, oficialni: x.inflace, osobni };
  });
  const posl = body[body.length - 1];
  const tedC = allObs.length ? _inflCompute(allObs) : null;
  const ted = (tedC && tedC.yoy != null && tedC.yoyCount >= INFL_MIN_POLOZEK) ? tedC.yoy : null;

  // ── graf (SVG) ──
  const W = 640, Hh = 210, pl = 40, pr = 12, pt = 16, pb = 26, cw = W - pl - pr, ch = Hh - pt - pb;
  const vals = body.flatMap(b => [b.oficialni, b.osobni]).filter(v => v != null);
  const mx = Math.max(1, ...vals) + 0.5, mn = Math.min(0, ...vals) - 0.5;
  const X = i => pl + (body.length < 2 ? cw / 2 : i / (body.length - 1) * cw), Y = v => pt + (mx - v) / (mx - mn) * ch;
  const cara = (key, col, w, dash) => {
    let d = '', pen = false;
    body.forEach((b, i) => { const v = b[key]; if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; pen = true; });
    const tecky = body.map((b, i) => b[key] == null ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(b[key]).toFixed(1)}" r="2.6" fill="${col}"/>`).join('');
    return d ? `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>${tecky}` : '';
  };
  const mrizka = [mn + 0.5, (mx + mn) / 2, mx - 0.5].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--border)"/><text x="${pl - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#a8aec8">${(Math.round(v * 10) / 10).toLocaleString('cs-CZ')} %</text>`).join('');
  const nula = (mn < 0 && mx > 0) ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="#a8aec8" stroke-dasharray="2 3" opacity=".6"/>` : '';
  const popisky = body.map((b, i) => (i % 2 === 0 || i === body.length - 1) ? `<text x="${X(i).toFixed(1)}" y="${Hh - 8}" text-anchor="middle" font-size="10" fill="#a8aec8">${b.lbl}</text>` : '').join('');
  const maOsobni = body.some(b => b.osobni != null);
  //  S23 (TODO-293): když ČSÚ dal jen poslední měsíc (záložní zdroj), graf
  //  s jedním bodem nic neřekne – radši napsat proč.
  const kratka = body.length < 3;
  const svg = `<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><svg viewBox="0 0 ${W} ${Hh}" style="width:100%;min-width:420px;height:auto;display:block" role="img" aria-label="Oficiální a osobní inflace za 13 měsíců">
    ${mrizka}${nula}${cara('oficialni', '#60a5fa', 2.4)}${cara('osobni', '#fb923c', 2.2, true)}${popisky}</svg></div>`;

  // ── oddíly ── (v12.36: průměrná roční míra, když ji worker dal)
  const odd = (_pr && S.cnbInflaceOddilyPrumer) || S.cnbInflaceOddily || {};
  const nazevOdd = n => { const g = (typeof COICOP_GROUPS_DEF !== 'undefined' ? COICOP_GROUPS_DEF : []).find(x => x.id === n); return g ? `${g.icon} ${g.name}` : ((odd[String(n).padStart(2, '0')] || {}).nazev || `Oddíl ${n}`); };
  const radkyOdd = Object.keys(odd).map(k => {
    const n = parseInt(k, 10);
    const sub = allObs.filter(o => o.oddil === n);
    const c = sub.length ? _inflCompute(sub) : null;
    const tv = (c && c.yoy != null && c.yoyCount >= INFL_MIN_ODDIL) ? c.yoy : null;
    return { n, of: odd[k].mira, tv, pol: c ? c.yoyCount : 0 };
  }).filter(x => x.of != null).sort((a, b) => (b.tv != null) - (a.tv != null) || b.of - a.of);
  const mxO = Math.max(1, ...radkyOdd.flatMap(x => [Math.abs(x.of), Math.abs(x.tv || 0)]));
  const bar = (v, col) => v == null ? '' : `<div style="height:5px;border-radius:3px;background:${col};width:${Math.max(2, Math.abs(v) / mxO * 100).toFixed(0)}%;opacity:${v < 0 ? .5 : 1}"></div>`;
  const tabOdd = radkyOdd.map(x => `<div style="display:grid;grid-template-columns:minmax(0,1.5fr) 1fr 62px 62px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:.74rem">
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e8eaf2">${nazevOdd(x.n)}</span>
      <div style="display:flex;flex-direction:column;gap:3px">${bar(x.of, '#60a5fa')}${bar(x.tv, '#fb923c')}</div>
      <span style="text-align:right;color:#60a5fa;font-weight:600">${f1(x.of)}</span>
      <span style="text-align:right;color:${x.tv == null ? 'var(--text3)' : '#fb923c'};font-weight:600" title="${x.tv == null ? 'Málo srovnatelných položek v tomto oddílu' : x.pol + ' položek'}">${f1(x.tv)}</span>
    </div>`).join('');

  const rozdil = (ted != null && posl.oficialni != null) ? ted - posl.oficialni : null;
  const tile = (lab, val, sub, col) => `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:10px 12px;min-width:0">
      <div style="font-size:.66rem;color:#a8aec8">${lab}</div><div class="stat-value-h" style="color:${col}">${val}</div><div style="font-size:.64rem;color:#a8aec8">${sub}</div></div>`;
  const [py, pm] = posl.obd.split('-').map(Number);
  const _mzPosl = (S.cnbInflaceRada || []).find(x => x.obd === posl.obd);   // meziroční ke stejnému měsíci (pro informaci)
  return `<div class="card" style="margin-bottom:14px">${hlav}<div class="card-body">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px">
      ${tile('Oficiální inflace ČSÚ', f1(posl.oficialni), _pr ? `průměrná roční · ${MES[pm - 1]} ${py}${_mzPosl ? ` (meziročně ${f1(_mzPosl.inflace)})` : ''}` : `${MES[pm - 1]} ${py} proti ${MES[pm - 1]} ${py - 1}`, '#60a5fa')}
      ${tile('Tvoje inflace', f1(ted), ted == null ? 'málo srovnatelných položek' : `${tedC.yoyCount} položek · 12 měsíců proti předchozím 12`, ted == null ? 'var(--text3)' : '#fb923c')}
      ${tile('Rozdíl', rozdil == null ? '–' : f1(rozdil), rozdil == null ? 'až bude tvoje inflace' : !_pr ? 'orientačně – oficiální číslo je meziroční' : rozdil > 0 ? 'zdražuje ti to víc než průměru' : 'zdražuje ti to méně než průměru', rozdil == null ? 'var(--text3)' : !_pr ? '#a8aec8' : rozdil > 0 ? 'var(--expense)' : 'var(--income)')}
    </div>
    ${kratka ? `<div style="background:var(--surface2);border-radius:10px;padding:12px 14px;font-size:.74rem;color:#a8aec8;line-height:1.55">
      📉 ${_pr ? `Vývoj průměrné roční míry za 13 měsíců se ukáže, až bude ve výběru ČSÚ 24 měsíců – teď jde spočítat ${body.length} ${body.length === 1 ? 'měsíc' : 'měsíce'}.` : 'Vývoj za 13 měsíců se ukáže, jakmile appka dostane od ČSÚ celou řadu — teď má k dispozici jen poslední měsíc.'}
    </div>` : svg}
    ${_pr ? '' : `<div style="font-size:.7rem;color:#a8aec8;line-height:1.5;margin:6px 0 2px">ℹ️ Tvoje inflace porovnává 12 měsíců s předchozími 12 (jako průměrná roční míra ČSÚ), oficiální číslo je meziroční (měsíc proti stejnému měsíci loni). Při zrychlování nebo zpomalování cen se liší, rozdíl ber orientačně.</div>`}
    <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.68rem;color:#a8aec8;margin:6px 0 4px;${kratka?'display:none':''}">
      <span><span style="display:inline-block;width:16px;border-top:2.4px solid #60a5fa;vertical-align:middle"></span> oficiální (ČSÚ${_pr ? ', průměrná roční' : ', meziroční'})</span>
      <span><span style="display:inline-block;width:16px;border-top:2.2px dashed #fb923c;vertical-align:middle"></span> tvoje z účtenek</span>
    </div>
    ${maOsobni ? '' : `<div style="font-size:.7rem;color:#a8aec8;line-height:1.5;margin-top:4px">Tvoje čára se objeví, až budeš mít ceny aspoň ${INFL_MIN_POLOZEK} stejných položek za posledních 12 měsíců i za 12 měsíců před nimi – tvoje inflace porovnává ceny stejných položek v obou obdobích.</div>`}
    ${tabOdd ? `<div style="font-size:.78rem;font-weight:700;color:#c9cede;margin:14px 0 4px">Po skupinách výdajů (COICOP)</div>
      <div style="display:grid;grid-template-columns:minmax(0,1.5fr) 1fr 62px 62px;gap:8px;font-size:.64rem;color:#a8aec8;padding-bottom:4px">
        <span>Skupina</span><span></span><span style="text-align:right">ČSÚ</span><span style="text-align:right">Ty</span></div>
      ${tabOdd}` : ''}
    <div style="font-size:.64rem;color:#8b93ad;margin-top:8px;line-height:1.5">Zdroj: ČSÚ, sada CEN0101E (COICOP 2018). ${_pr ? 'Průměrná roční míra inflace – o kolik byly ceny za posledních 12 měsíců v průměru vyšší než za předchozích 12 (spočítaná z meziročních indexů ČSÚ).' : 'Meziroční index – o kolik jsou ceny dražší než ve stejném měsíci před rokem.'} ČSÚ vydává nová čísla kolem 10. dne za předchozí měsíc. Tvoje inflace: medián ceny každé položky z tvých účtenek za posledních 12 měsíců proti předchozím 12, vážený tím, kolik za položku utrácíš – stejná metoda jako průměrná roční míra.</div>
  </div></div>`;
}

// ══════════════════════════════════════════════════════
//  v12.49 (S29, Milan: „čekat 24 měsíců na data nelze… zjistit i roční inflaci od začátku roku a i tu
//  meziměsíční, ať máme co zanést do grafu“): ŘETĚZOVÝ INDEX PO MĚSÍCÍCH – stejný princip jako ČSÚ.
//   • cena položky v měsíci = medián jejích cen v tom měsíci (srovnávací cena, viz _inflC)
//   • položka je v koši od měsíce po prvním nákupu do měsíce posledního nákupu; v měsíci, kdy se nekoupila,
//     drží poslední známou cenu (změna 0 % – ČSÚ chybějící cenu dopočítává stejně)
//   • měsíční změna koše = průměr změn položek vážený útratou za položku; změny se řetězí do indexu
//  Z indexu: meziměsíčně (od 2. měsíce dat), od začátku roku (proti prosinci, jinak od prvního měsíce dat),
//  meziročně (po 13 měsících, ne po 24). Číslo se ukáže, jen když stojí aspoň na INFL_MIN_POLOZEK položkách.
// ══════════════════════════════════════════════════════
const _inflYm = ts => { const d = new Date(ts); return d.getFullYear() * 12 + d.getMonth(); };
const _inflObd = ym => Math.floor(ym / 12) + '-' + String(ym % 12 + 1).padStart(2, '0');
const _inflZObd = obd => { const [y, m] = String(obd).split('-').map(Number); return y * 12 + m - 1; };
function _inflRetez(obs, nowTs) {
  const now = nowTs || Date.now(), sk = {};
  obs.forEach(o => { if (o.ts <= now) (sk[o.key] = sk[o.key] || []).push(o); });
  const items = [];
  Object.keys(sk).forEach(k => {
    const mes = {}; let spend = 0;
    sk[k].forEach(o => { const y = _inflYm(o.ts); (mes[y] = mes[y] || []).push(_inflC(o)); spend += o.spend; });
    const m = Object.keys(mes).map(Number).sort((a, b) => a - b);
    if (m.length < 2) return;                                   // cena jen v jednom měsíci = není s čím srovnat
    const ceny = {}; m.forEach(x => { ceny[x] = _median(mes[x]); });
    items.push({ key: k, m, ceny, spend, od: m[0], do: m[m.length - 1] });
  });
  if (!items.length) return { mesice: [], items, start: null, konec: _inflYm(now) };
  const start = Math.min(...items.map(i => i.od)), konec = _inflYm(now);
  let index = 100;
  const mesice = [{ ym: start, obd: _inflObd(start), index: 100, mom: null, n: 0, kos: 0 }];
  for (let t = start + 1; t <= konec; t++) {
    let W = 0, Sm = 0, n = 0, kos = 0;
    items.forEach(i => {
      if (t <= i.od || t > i.do) return;
      let r = 1;
      if (i.ceny[t] != null) { let p = t - 1; while (i.ceny[p] == null) p--; r = i.ceny[t] / i.ceny[p]; n++; }
      W += i.spend; Sm += i.spend * r; kos++;
    });
    const f = W ? Sm / W : 1; index *= f;
    mesice.push({ ym: t, obd: _inflObd(t), index, mom: W ? (f - 1) * 100 : null, n, kos });
  }
  return { mesice, items, start, konec };
}
//  Změna indexu mezi dvěma měsíci + na kolika položkách stojí (cena do základního měsíce i po něm).
function _inflRetezZmena(R, zakladYm, cilYm) {
  if (!R || R.start == null || zakladYm < R.start || cilYm > R.konec || cilYm <= zakladYm) return null;
  const a = R.mesice[zakladYm - R.start], b = R.mesice[cilYm - R.start];
  if (!a || !b) return null;
  const n = R.items.filter(i => i.od <= zakladYm && i.m.some(x => x > zakladYm && x <= cilYm)).length;
  return { v: (b.index / a.index - 1) * 100, n };
}
//  Tři čísla k měsíci `cilYm`: meziměsíčně, od začátku roku, meziročně (null = nejde spočítat / málo položek).
function _inflTriCisla(R, cilYm) {
  const ok = z => (z && z.n >= INFL_MIN_POLOZEK) ? z : null;
  const m = R && R.start != null ? R.mesice[cilYm - R.start] : null;
  const mom = (m && m.mom != null && m.n >= INFL_MIN_POLOZEK) ? { v: m.mom, n: m.n } : null;
  const prosinec = Math.floor(cilYm / 12) * 12 - 1;
  const zaklad = (R && R.start != null && prosinec >= R.start) ? prosinec : (R && R.start != null && R.start < cilYm ? R.start : null);
  const ytd = zaklad == null ? null : ok(_inflRetezZmena(R, zaklad, cilYm));
  const yoy = ok(_inflRetezZmena(R, cilYm - 12, cilYm));
  return { mom, ytd, ytdOd: zaklad, ytdZProsince: zaklad === prosinec, yoy, mesicuDat: R && R.start != null ? cilYm - R.start + 1 : 0, mMes: m };
}
window._inflRetez = _inflRetez; window._inflTriCisla = _inflTriCisla;
//  Totéž z bazického indexu ČSÚ (worker v12.49: radaBaze [{obd, index}]).
function _inflCsuZmena(obdZaklad, obdCil) {
  const B = Array.isArray(S.cnbInflaceBaze) ? S.cnbInflaceBaze : [];
  const a = B.find(x => x.obd === obdZaklad), b = B.find(x => x.obd === obdCil);
  return (a && b && a.index > 0) ? (b.index / a.index - 1) * 100 : null;
}
const _INFL_MES = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const _INFL_MES_DL = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const _INFL_MES_2G = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const _INFL_MES_2P = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'];
function _inflMesicniCard(obs) {
  const R = _inflRetez(obs);
  const f1 = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 10) / 10).toLocaleString('cs-CZ', { minimumFractionDigits: 1 }) + ' %';
  const col = v => v == null ? 'var(--text3)' : v > 0.05 ? 'var(--expense)' : v < -0.05 ? 'var(--income)' : 'var(--text)';
  const T = R.konec - 1;                                         // poslední DOKONČENÝ měsíc
  const C = _inflTriCisla(R, T), mT = T % 12, yT = Math.floor(T / 12), obdT = _inflObd(T);
  //  ČSÚ ke stejnému měsíci (meziročně z řady meziročních indexů, ostatní z bazického indexu)
  const csuMom = _inflCsuZmena(_inflObd(T - 1), obdT);
  const csuYtd = C.ytdOd != null ? _inflCsuZmena(_inflObd(C.ytdOd), obdT) : _inflCsuZmena(_inflObd(yT * 12 - 1), obdT);
  const csuYoyR = (S.cnbInflaceRada || []).find(x => x.obd === obdT);
  const csuYoy = csuYoyR ? csuYoyR.inflace : _inflCsuZmena(_inflObd(T - 12), obdT);
  const csu = v => `<div style="font-size:.66rem;color:#60a5fa;margin-top:3px">ČSÚ ${v == null ? '–' : f1(v)}</div>`;
  const tile = (lab, z, sub, csuV, proc) => `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:10px 12px;min-width:0">
      <div style="font-size:.66rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.04em">${lab}</div>
      <div class="stat-value-h" style="color:${col(z ? z.v : null)}">${z ? f1(z.v) : '–'}</div>
      <div style="font-size:.64rem;color:#a8aec8;line-height:1.4">${z ? sub + ' · ' + z.n + ' pol.' : proc}</div>${csu(csuV)}</div>`;
  const chybi = Math.max(0, 13 - C.mesicuDat);
  const ytdLab = (C.ytdOd == null || C.ytdZProsince) ? 'Od začátku roku' : `Od ${_INFL_MES_2G[C.ytdOd % 12]}`;
  const dlazdice = `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px">
      ${tile('Za měsíc', C.mom, `${_INFL_MES_DL[mT]} proti ${_INFL_MES_2P[(mT + 11) % 12]}`, csuMom, C.mesicuDat < 2 ? 'potřebuje 2 měsíce účtenek' : `málo stejných položek (${C.mMes ? C.mMes.n : 0} z ${INFL_MIN_POLOZEK})`)}
      ${tile(ytdLab, C.ytd, C.ytdZProsince ? `proti prosinci ${yT - 1}` : C.ytdOd != null ? `účtenky máš od ${_INFL_MES[C.ytdOd % 12]} ${String(Math.floor(C.ytdOd / 12)).slice(2)}` : '', csuYtd, 'málo stejných položek')}
      ${tile('Meziročně', C.yoy, `proti ${_INFL_MES_2P[mT]} ${yT - 1}`, csuYoy, chybi ? `za ${chybi} ${chybi === 1 ? 'měsíc' : chybi < 5 ? 'měsíce' : 'měsíců'} · potřebuje 13 měsíců účtenek` : 'málo stejných položek')}
    </div>`;
  //  běžící měsíc – zatím (Milan: „aspoň to vidíš online“)
  const bezi = R.start != null ? R.mesice[R.konec - R.start] : null;
  const beziHTML = (bezi && bezi.mom != null && bezi.n >= INFL_MIN_POLOZEK) ? `<div style="font-size:.74rem;color:#c9cede;margin-bottom:10px">⏳ ${_INFL_MES_DL[R.konec % 12].charAt(0).toUpperCase() + _INFL_MES_DL[R.konec % 12].slice(1)} zatím: <b style="color:${col(bezi.mom)}">${f1(bezi.mom)}</b> proti ${_INFL_MES_2P[(R.konec + 11) % 12]} <span style="color:#a8aec8">(${bezi.n} pol., měsíc ještě běží)</span></div>` : '';
  // ── graf: o kolik zdražil koš od základního měsíce (ty vs. ČSÚ) ──
  let graf = '';
  if (R.start != null && T > R.start) {
    const B = Math.max(R.start, T - 12), body = [];
    for (let t = B; t <= T; t++) {
      const z = t === B ? { v: 0 } : _inflRetezZmena(R, B, t);
      body.push({ t, lbl: `${_INFL_MES[t % 12]} ${String(Math.floor(t / 12)).slice(2)}`, osobni: z ? z.v : null, oficialni: t === B ? (Array.isArray(S.cnbInflaceBaze) && S.cnbInflaceBaze.some(x => x.obd === _inflObd(B)) ? 0 : null) : _inflCsuZmena(_inflObd(B), _inflObd(t)) });
    }
    const W = 640, Hh = 190, pl = 44, pr = 12, pt = 14, pb = 26, cw = W - pl - pr, ch = Hh - pt - pb;
    const vals = body.flatMap(b => [b.osobni, b.oficialni]).filter(v => v != null);
    const mx = Math.max(1, ...vals) + 0.5, mn = Math.min(0, ...vals) - 0.5;
    const X = i => pl + (body.length < 2 ? cw / 2 : i / (body.length - 1) * cw), Y = v => pt + (mx - v) / (mx - mn) * ch;
    const cara = (key, c, w, dash) => {
      let d = '', pen = false;
      body.forEach((b, i) => { const v = b[key]; if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; pen = true; });
      return d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>` + body.map((b, i) => b[key] == null ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(b[key]).toFixed(1)}" r="2.6" fill="${c}"/>`).join('') : '';
    };
    const mrizka = [mn + 0.5, (mx + mn) / 2, mx - 0.5].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--border)"/><text x="${pl - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#a8aec8">${(Math.round(v * 10) / 10).toLocaleString('cs-CZ')} %</text>`).join('');
    const krokP = body.length > 7 ? 2 : 1;
    const popisky = body.map((b, i) => (i % krokP === 0 || i === body.length - 1) ? `<text x="${X(i).toFixed(1)}" y="${Hh - 8}" text-anchor="${i === body.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}" font-size="10" fill="#a8aec8">${b.lbl}</text>` : '').join('');
    const maCsu = body.some((b, i) => i > 0 && b.oficialni != null);
    graf = `<div style="font-size:.74rem;font-weight:700;color:#c9cede;margin:4px 0 2px">O kolik zdražil tvůj koš od ${_INFL_MES[B % 12]} ${String(Math.floor(B / 12)).slice(2)}</div>
      <div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><svg viewBox="0 0 ${W} ${Hh}" style="width:100%;min-width:340px;height:auto;display:block" role="img" aria-label="Vývoj cen tvého koše po měsících proti ČSÚ">
      ${mrizka}${cara('oficialni', '#60a5fa', 2.4)}${cara('osobni', '#fb923c', 2.2, true)}${popisky}</svg></div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.68rem;color:#a8aec8;margin:4px 0">
        <span><span style="display:inline-block;width:16px;border-top:2.2px dashed #fb923c;vertical-align:middle"></span> tvoje z účtenek</span>
        ${maCsu ? '<span><span style="display:inline-block;width:16px;border-top:2.4px solid #60a5fa;vertical-align:middle"></span> oficiální (ČSÚ)</span>' : '<span>oficiální čára: měsíční index ČSÚ zatím není načtený</span>'}
      </div>`;
  }
  // ── tabulka posledních měsíců ──
  let tab = '';
  if (R.start != null && R.mesice.length > 1) {
    const rad = R.mesice.slice(1).slice(-6).reverse().map(m => {
      const ofi = _inflCsuZmena(_inflObd(m.ym - 1), m.obd), malo = m.n < INFL_MIN_POLOZEK;
      return `<div style="display:grid;grid-template-columns:minmax(0,1.3fr) 62px 62px 70px;gap:8px;padding:5px 0;border-top:1px solid var(--border);font-size:.74rem">
        <span>${_INFL_MES_DL[m.ym % 12]} ${Math.floor(m.ym / 12)}${m.ym === R.konec ? ' <span style="color:#a8aec8;font-size:.64rem">běží</span>' : ''}</span>
        <span style="text-align:right;font-weight:700;color:${malo ? 'var(--text3)' : col(m.mom)}">${malo ? '–' : f1(m.mom)}</span>
        <span style="text-align:right;color:#60a5fa">${ofi == null ? '–' : f1(ofi)}</span>
        <span style="text-align:right;color:#a8aec8">${m.n} pol.</span></div>`;
    }).join('');
    tab = `<div style="font-size:.74rem;font-weight:700;color:#c9cede;margin:10px 0 2px">Měsíc po měsíci</div>
      <div style="display:grid;grid-template-columns:minmax(0,1.3fr) 62px 62px 70px;gap:8px;font-size:.64rem;color:#a8aec8;padding-bottom:3px"><span>proti předchozímu měsíci</span><span style="text-align:right">Ty</span><span style="text-align:right">ČSÚ</span><span style="text-align:right">nové ceny</span></div>${rad}`;
  }
  return `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">📅 Tvoje inflace po měsících</span><span style="font-size:.7rem;color:#a8aec8">k ${_INFL_MES_2P[mT]} ${yT}</span></div><div class="card-body">
    ${R.start == null ? `<div style="font-size:.78rem;color:#a8aec8;line-height:1.55">Čísla se objeví, jakmile koupíš aspoň ${INFL_MIN_POLOZEK} stejných položek ve dvou různých měsících.</div>` : dlazdice + beziHTML + graf + tab}
    <div style="font-size:.64rem;color:#8b93ad;margin-top:8px;line-height:1.5">Počítá se jako u ČSÚ: každý měsíc se porovná cena stejných položek s jejich poslední známou cenou (vážené tím, kolik za ně utrácíš) a měsíční změny se řetězí. Položka, kterou jsi v měsíci nekoupil, drží poslední cenu. Číslo se ukáže od ${INFL_MIN_POLOZEK} položek; z mála položek měsíční čísla kolísají.</div>
  </div></div>`;
}
//  Karta podezřelých cen (I1) – nepočítají se, dokud je neopravíš nebo nepotvrdíš.
function _inflPodezreleCard(pod) {
  if (!pod || !pod.length) return '';
  const kc = v => (Math.round(v * 100) / 100).toLocaleString('cs-CZ', { minimumFractionDigits: 2 }) + ' Kč';
  return `<div class="card" style="margin-bottom:14px;border-color:rgba(251,191,36,.45)"><div class="card-header"><span class="card-title">⚠️ Podezřelá cena – zkontroluj</span><span style="font-size:.7rem;color:#a8aec8">${pod.length}× · do inflace se nepočítá</span></div><div class="card-body">
    <div style="font-size:.72rem;color:#a8aec8;line-height:1.5;margin-bottom:6px">Cena je víc než ${String(INFL_SKOK_MAX).replace('.', ',')}× jiná než obvykle u téže položky – často jde o chybu čtení účtenky (chybějící čárka, špatné množství). Oprav ji v účtence, nebo potvrď, že je správně.</div>
    ${pod.slice(0, 12).map(o => `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--border);font-size:.78rem">
      <div style="flex:1;min-width:150px"><div style="color:#e8eaf2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(o.name)}</div>
        <div style="font-size:.68rem;color:#a8aec8">${escHtml(o.store || '')} · ${o.date} · <b style="color:var(--debt)">${kc(o.unitPrice)}</b> · obvykle ${kc(o.obvykla)}</div></div>
      <button type="button" class="btn btn-ghost btn-sm" onclick="inflOtevriUctenku(${o.ri})">Otevřít účtenku</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="inflPotvrdCenu('${encodeURIComponent(_inflOtisk(o))}')">Cena je správně</button></div>`).join('')}
    ${pod.length > 12 ? `<div style="font-size:.68rem;color:#a8aec8;margin-top:6px">… a dalších ${pod.length - 12}</div>` : ''}
  </div></div>`;
}
function inflOtevriUctenku(ri) { const r = (S.receipts || [])[ri]; if (r && typeof openReceiptInHistory === 'function') openReceiptInHistory(r.date, r.store, ri); }
function inflPotvrdCenu(enc) {
  const o = decodeURIComponent(enc); S.uiCfg = S.uiCfg || {};
  const a = Array.isArray(S.uiCfg.inflOk) ? S.uiCfg.inflOk : []; if (!a.includes(o)) a.push(o);
  S.uiCfg.inflOk = a.slice(-200); if (typeof save === 'function') save(); renderInflace();
}
//  Přepínač akčních cen – nahoře, platí pro celou stránku.
function _inflPrepinacAkci(pocet, regal) {
  const b = (on, lbl, v) => `<button type="button" role="radio" aria-checked="${on}" onclick="inflToggleDiscount(${v})" style="font:inherit;font-size:.78rem;font-weight:${on ? 700 : 500};min-height:36px;padding:0 14px;border-radius:9px;border:none;cursor:pointer;background:${on ? 'var(--border)' : 'transparent'};color:${on ? '#fff' : '#a8aec8'}">${lbl}</button>`;
  return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:14px;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:8px 12px">
    <span style="font-size:.8rem;font-weight:700">🏷️ Akční ceny</span>
    <div role="radiogroup" aria-label="Akční ceny" style="display:flex;gap:4px;background:var(--bg);border:1px solid var(--border);border-radius:11px;padding:3px">${b(_inflInclDiscount, 'Započítat', 'true')}${b(!_inflInclDiscount, 'Bez akcí', 'false')}</div>
    <span style="font-size:.7rem;color:#a8aec8;flex:1;min-width:150px">${pocet} cen se slevou na účtence${regal ? ` · ${regal} akcí z regálu (cena ≥ 15 % pod běžnou a hned se vrátila)` : ''} · platí pro celou stránku. Zdražení se vždy počítá z běžných cen.</span></div>`;
}

// ══ RENDER ══
function renderInflace() {
  //  S26 (v11.64): nejdřív doplnit kódy známým výrobkům (spojení obchod + zkratka),
  //  ať se zobrazí název výrobku místo zkratky. Běží jednou za 10 minut na pozadí.
  if (typeof eanAutoDoplnVse === 'function') setTimeout(() => eanAutoDoplnVse(), 300);
  const el = document.getElementById('inflaceContent'); if (!el) return;
  const all = _inflCollect();
  _inflAkceNacti();
  if (!all.obs.length) {
    el.innerHTML = _inflPodezreleCard(all.podezrele) + _inflOficialniCard([]) + `<div class="card"><div class="card-body"><div class="empty" style="padding:24px">
      <div class="ei">🧾</div><div class="et">Zatím žádné účtenky</div>
      <div style="font-size:.76rem;color:#a8aec8;margin-top:8px;line-height:1.5">Inflace se počítá z položek na účtenkách. Naskenuj pár účtenek v <strong>Analýze účtenek</strong> – čím delší historie, tím spolehlivější číslo. Plnou vypovídací hodnotu má index po roce nákupů.</div>
    </div></div></div>`;
    return;
  }

  // aplikace filtrů
  //  v12.49: přepínač akčních cen platí pro VŠECHNY karty (zaklad), filtry obchodů a položek jen pro 🧮 a tabulky
  const zaklad = _inflInclDiscount ? all.obs : all.obs.filter(o => !o.discounted && !o.akceRegal);   // v12.90: i akce z regálu
  let obs = zaklad;
  if (_inflStores.length) obs = obs.filter(o => _inflStores.includes(o.store));
  if (_inflItems.length) obs = obs.filter(o => _inflItems.includes(o.key));

  const comp = _inflCompute(obs);
  const byStore = _inflByStore(obs);
  const discCount = all.obs.filter(o => o.discounted).length, regalCount = all.obs.filter(o => o.akceRegal).length;

  const pct = v => v == null ? '–' : (v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toLocaleString('cs-CZ') + ' %';
  const col = v => v == null ? 'var(--text3)' : v > 0.5 ? 'var(--expense)' : v < -0.5 ? 'var(--income)' : 'var(--debt)';

  // ── hlavní čísla ──
  //  S23: nahoře srovnání s oficiální inflací ČSÚ (počítá se ze VŠECH účtenek,
  //  filtry níže se ho netýkají – oficiální číslo je taky za celý koš).
  let h = _inflPrepinacAkci(discCount, regalCount) + _inflMesicniCard(zaklad) + _inflPodezreleCard(all.podezrele) + _inflOficialniCard(zaklad) + _inflPodkategorieCard(zaklad) + `<div class="card" style="margin-bottom:14px">
    <div class="card-header">
      <span class="card-title">🧮 Tvoje inflace</span>
      <span style="font-size:.7rem;color:#a8aec8">z ${obs.length} cen · ${comp.rows.length} položek</span>
    </div>
    <div class="card-body">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
        <div style="background:var(--surface2);border-radius:10px;padding:12px;border:1px solid var(--border);min-width:0">
          <div style="font-size:.68rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em">Meziročně (YoY)</div>
          <div class="stat-value-h" style="color:${col(comp.yoy)}">${pct(comp.yoy)}</div>
          <div style="font-size:.66rem;color:#a8aec8">medián 12 měs vs. předchozích 12 · ${comp.yoyCount} položek</div>
        </div>
        <div style="background:var(--surface2);border-radius:10px;padding:12px;border:1px solid var(--border);min-width:0">
          <div style="font-size:.68rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em">První → poslední cena</div>
          <div class="stat-value-h" style="color:${col(comp.firstLast)}">${pct(comp.firstLast)}</div>
          <div style="font-size:.66rem;color:#a8aec8">celá tvá historie · ${comp.flCount} položek</div>
        </div>
        <div style="background:var(--surface2);border-radius:10px;padding:12px;border:1px solid var(--border);min-width:0">
          <div style="font-size:.68rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em">Rozdíl indexů</div>
          <div class="stat-value-h" style="color:${(comp.yoy!=null&&comp.firstLast!=null)?col(comp.firstLast-comp.yoy):'var(--text3)'}">${(comp.yoy!=null&&comp.firstLast!=null)?pct(comp.firstLast-comp.yoy):'–'}</div>
          <div style="font-size:.66rem;color:#a8aec8">první→poslední mínus YoY</div>
        </div>
      </div>
      <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Obě čísla jsou vážená podílem položky na tvých výdajích. <strong>YoY</strong> porovnává mediány (odolné vůči jednorázovým výkyvům), <strong>první→poslední</strong> bere krajní ceny – bývá citlivější a u krátké historie kolísá. Ceny se srovnávají jednotkově (Kč/kg, Kč/l, jinak Kč/ks).</div>
    </div>
  </div>`;

  // ── filtry ──
  const chip = (active, label, onclick, cnt) => `<button onclick="${onclick}" style="padding:5px 11px;border-radius:14px;font-size:.72rem;font-weight:600;cursor:pointer;border:1px solid ${active ? 'var(--income)' : 'var(--border)'};background:${active ? 'rgba(74,222,128,.16)' : 'transparent'};color:${active ? 'var(--income)' : '#c9cede'};white-space:nowrap">${label}${cnt != null ? ` <span style="opacity:.7">${cnt}</span>` : ''}</button>`;
  //  v12.58: 🏷️ Skutečné slevy (chytre.js) – počítá ze všech pozorování, na filtrech nezávisí
  //  v12.59 (Milan): 📈 Co kdyby zdražilo se přestěhovalo do Kalkulaček
  if (typeof chytreSlevyCard === 'function') h += chytreSlevyCard(all.obs);
  h += `<div class="card" style="margin-bottom:14px"><div class="card-body">
    <div style="font-size:.72rem;color:#a8aec8;margin-bottom:6px">🏪 Obchody <span style="opacity:.7">(bez výběru = všechny)</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${chip(!_inflStores.length, 'Vše', 'inflClearStores()')}
      ${all.stores.map(s => chip(_inflStores.includes(s), s, `inflToggleStore('${s.replace(/'/g, "\\'")}')`)).join('')}
    </div>
    <div style="font-size:.72rem;color:#a8aec8;margin-bottom:6px">🛒 Položky ${_inflItems.length ? `<span style="color:var(--income)">(${_inflItems.length} vybráno)</span>` : '<span style="opacity:.7">(bez výběru = všechny)</span>'}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input type="text" id="inflItemSearch" placeholder="🔍 hledat položku…" oninput="renderInflaceItemPicker()"
        style="flex:1;min-width:160px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:7px 10px;color:#e8eaf2;font-size:.8rem">
      ${_inflItems.length ? chip(true, '✕ zrušit výběr', 'inflClearItems()') : ''}
    </div>
    <div id="inflItemPicker" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;max-height:132px;overflow-y:auto"></div>
    ${all.obecne ? `<div style="font-size:.68rem;color:#8b93ad;margin-top:6px;line-height:1.5" title="Na účtence je jen oddělení (např. „Pečivo“, „Uzeniny 21 %“), ne konkrétní výrobek – pod jedním názvem je pokaždé jiný nákup, cena se nedá porovnat.">Vynecháno ${all.obecne} ${all.obecne === 1 ? 'položka' : all.obecne < 5 ? 'položky' : 'položek'} s obecným názvem oddělení (např. „Pečivo“) – nejsou to výrobky, jejich cena se nedá porovnávat.</div>` : ''}
  </div></div>`;

  // ── S17.20 (Milan): JEDNA POLOŽKA NAPŘÍČ OBCHODY ──
  //  Zobrazí se, když je vybraná právě jedna položka. Ukáže, kde ji kupuješ nejdráž,
  //  a odděleně běžnou a akční cenu – z tabulky per obchod to poznat nešlo.
  if (_inflItems.length === 1) {
    const k = _inflItems[0];
    const mine = all.obs.filter(o => o.key === k);
    if (mine.length) {
      const byStore = {};
      mine.forEach(o => { (byStore[o.store] = byStore[o.store] || []).push(o); });
      const srows = Object.keys(byStore).map(s => {
        const l = byStore[s].sort((a,b)=>a.ts-b.ts);
        const norm = l.filter(o=>!o.discounted), disc = l.filter(o=>o.discounted);
        const avg = a => a.length ? a.reduce((x,o)=>x+o.unitPrice,0)/a.length : null;
        const perKgLast = ([...l].reverse().find(o=>o.perKg!=null)||{}).perKg ?? (l[0].unit!=='ks' ? l[l.length-1].unitPrice : null);
        return { store:s, n:l.length, first:l[0].unitPrice, last:l[l.length-1].unitPrice,
                 normAvg:avg(norm), discAvg:avg(disc), perKgLast, unit:l[0].unit,
                 perKgUnit:(l.find(o=>o.perKgUnit)||{}).perKgUnit || l[0].unit };
      }).sort((a,b)=>(b.last||0)-(a.last||0));
      const cheapest = Math.min(...srows.map(r=>r.last).filter(v=>v>0));
      h += `<div class="card" style="margin-bottom:14px">
        <div class="card-header"><span class="card-title">🔎 ${k.split('|')[0]} – napříč obchody</span>
          <span style="font-size:.7rem;color:#a8aec8">${srows.length} obchodů · ${mine.length} cen</span></div>
        <div class="card-body" style="overflow-x:auto">
          <table class="stat-table" style="width:100%;min-width:620px;font-size:.76rem">
            <thead><tr><th style="text-align:left">Obchod</th><th style="text-align:right">První</th><th style="text-align:right">Poslední</th>
              <th style="text-align:right" title="Průměr cen bez akce">Běžná Ø</th>
              <th style="text-align:right" title="Průměr akčních cen">Akční Ø</th>
              <th style="text-align:right">Za kg/l</th><th style="text-align:right">Cen</th></tr></thead>
            <tbody>${srows.map(r=>`<tr>
              <td style="text-align:left;white-space:nowrap">${r.store}${r.last===cheapest?' <span style="font-size:.62rem;background:var(--income-bg);color:var(--income);padding:1px 5px;border-radius:4px">nejlevnější</span>':''}</td>
              <td style="text-align:right;color:#a8aec8">${_iNum(r.first)}</td>
              <td style="text-align:right;font-weight:700;color:${r.last===cheapest?'var(--income)':'#e8eaf2'}">${_iNum(r.last)}</td>
              <td style="text-align:right;color:#c9cede">${r.normAvg!=null?_iNum(r.normAvg):'–'}</td>
              <td style="text-align:right;color:${r.discAvg!=null?'var(--debt)':'#5a6078'}">${r.discAvg!=null?_iNum(r.discAvg):'–'}</td>
              <td style="text-align:right;color:#a8aec8">${r.perKgLast!=null?fmtB(Math.round(r.perKgLast))+'/'+(r.perKgUnit||'kg'):'–'}</td>
              <td style="text-align:right;color:#a8aec8">${r.n}</td>
            </tr>`).join('')}</tbody>
          </table>
          <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5"><strong>Běžná Ø</strong> = průměr cen bez akce, <strong>Akční Ø</strong> = průměr akčních cen. Když se akční cena blíží běžné (nebo ji převyšuje), sleva je jen marketingová. Vyber ve filtru jednu položku a uvidíš tuhle tabulku pro ni.</div>
        </div></div>`;
    }
  }

  // ── per obchod ──
  if (byStore.length) {
    h += `<div class="card" style="margin-bottom:14px">
      <div class="card-header"><span class="card-title">🏪 Inflace podle obchodu</span><span style="font-size:.7rem;color:#a8aec8">${byStore.length} obchodů · útrata v ${curSym()}</span></div>
      <div class="card-body" style="overflow-x:auto">
        <table class="stat-table" style="width:100%;min-width:520px;table-layout:auto;font-size:.76rem">
          <thead><tr><th style="text-align:left;white-space:nowrap">Obchod</th><th style="text-align:right;white-space:nowrap">YoY</th><th style="text-align:right;white-space:nowrap">První→posl.</th><th style="text-align:right;white-space:nowrap">Položek</th><th style="text-align:right;white-space:nowrap">Útrata</th></tr></thead>
          <tbody>${byStore.map(s => `<tr>
            <td style="text-align:left;white-space:nowrap;padding-right:14px">${s.store}</td>
            <td style="text-align:right;font-weight:700;white-space:nowrap;color:${col(s.yoy)}">${pct(s.yoy)}</td>
            <td style="text-align:right;font-weight:700;white-space:nowrap;color:${col(s.firstLast)}">${pct(s.firstLast)}</td>
            <td style="text-align:right;color:#a8aec8;white-space:nowrap">${s.items}</td>
            <td style="text-align:right;color:#a8aec8;white-space:nowrap">${_iNum(s.spend)}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div></div>`;
  }

  // ── položky ──
  const sorted = [...comp.rows].sort((a, b) => {
    if (_inflSort === 'impact') return b.spend - a.spend;
    if (_inflSort === 'up') return (b.pctFL ?? -999) - (a.pctFL ?? -999);
    if (_inflSort === 'down') return (a.pctFL ?? 999) - (b.pctFL ?? 999);
    return b.n - a.n;
  }).slice(0, 120);

  const sortBtn = (id, label) => `<button onclick="inflSort('${id}')" style="padding:4px 10px;border-radius:8px;font-size:.71rem;font-weight:600;cursor:pointer;border:1px solid ${_inflSort === id ? 'rgba(139,124,246,.5)' : 'var(--border)'};background:${_inflSort === id ? 'rgba(139,124,246,.14)' : 'transparent'};color:${_inflSort === id ? '#b9aefc' : '#a8aec8'}">${label}</button>`;

  h += `<div class="card">
    <div class="card-header"><span class="card-title">🛒 Položky a jejich ceny</span>
      <span style="display:flex;gap:5px;flex-wrap:wrap">${sortBtn('impact', 'Dle útraty')}${sortBtn('up', 'Nejvíc zdražilo')}${sortBtn('down', 'Zlevnilo')}${sortBtn('n', 'Nejčastější')}</span></div>
    <div class="card-body" style="overflow-x:auto">
      ${sorted.length ? `<table class="stat-table" style="width:100%;min-width:760px;font-size:.75rem">
        <thead><tr>
          <th style="text-align:left">Položka</th>
          <th style="text-align:right" title="Cena za balení / za kg u váženého zboží">První cena</th><th style="text-align:right">Poslední cena</th>
          <th style="text-align:right">Změna</th>
          <th style="text-align:right" title="Cena přepočtená na kilo/litr – odhalí zdražení i když pokaždé koupíš jinou hmotnost">Za kg/l</th>
          <th style="text-align:right">YoY</th>
          <th style="text-align:right">Cen</th><th style="text-align:left">Obchody</th>
        </tr></thead>
        <tbody>${sorted.map(r => `<tr>
          <td style="text-align:left;max-width:210px">
            <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e8eaf2">${String(r.name||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}${r.single?' <span style="font-size:.62rem;background:rgba(148,163,184,.2);color:#c9cede;padding:1px 5px;border-radius:4px">jen 1 cena</span>':''}${r.anyDisc ? ' <span style="font-size:.62rem;background:rgba(251,191,36,.18);color:var(--debt);padding:1px 5px;border-radius:4px">slevněno</span>' : ''}</div>
            <div style="font-size:.65rem;color:#a8aec8">${r.firstDate} → ${r.lastDate} · ${r.unit==='ks'?'za balení':'za '+r.unit}</div>
          </td>
          <td style="text-align:right;color:#a8aec8">${_iNum(r.firstP)}</td>
          <td style="text-align:right;color:#c9cede;font-weight:600">${_iNum(r.lastP)}</td>
          <td style="text-align:right;font-weight:800;color:${col(r.pctFL)}">${pct(r.pctFL)}</td>
          <td style="text-align:right">${(()=>{
            // vážené zboží: cena UŽ JE za kg (ADR-059) → beru přímo hlavní cenu
            const isW = r.unit!=='ks';
            const f = isW ? r.firstP : r.perKgFirst;
            const l = isW ? r.lastP  : r.perKgLast;
            const u = isW ? r.unit : (r.perKgUnit||'kg');
            if(f==null||l==null||!(f>0)) return '<span style="color:#5a6078">–</span>';
            const p = Math.round((l-f)/f*1000)/10;
            const shrink = !isW && Math.abs(p-(r.pctFL??0))>3;
            return `<div style="font-weight:700;color:${col(p)};white-space:nowrap">${p>0?'+':''}${p} %</div>
              <div style="font-size:.63rem;color:#a8aec8;white-space:nowrap">${fmtB(Math.round(l))}/${u}</div>
              ${shrink?'<div style="font-size:.6rem;color:var(--debt);white-space:nowrap" title="Cena za kilo roste jinak než cena balení – nejspíš se zmenšilo balení.">⚠ shrinkflace</div>':''}`;
          })()}</td>
          <td style="text-align:right;font-weight:700;color:${col(r.pctYoY)}">${pct(r.pctYoY)}</td>
          <td style="text-align:right;color:#a8aec8">${r.n}</td>
          <td style="text-align:left;font-size:.68rem;color:#a8aec8;max-width:150px"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.stores.join(', ')}</div></td>
        </tr>`).join('')}</tbody>
      </table>
      <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Zobrazeno ${sorted.length} z ${comp.rows.length} položek (aspoň 2 ceny). Ceny jsou <strong>za balení</strong> (u zboží na váhu za kg/l) – tedy to, co reálně zaplatíš. Sloupec <strong>Za kg/l</strong> ukazuje cenu přepočtenou na kilo/litr – u váženého zboží je to přímo jeho cena (proto nevadí, že pokaždé koupíš jinou hmotnost), u baleného dopočet z hmotnosti v názvu. Když se cena za kilo mění jinak než cena balení, označíme to jako <strong>⚠ shrinkflace</strong> (balení se zmenšilo). <strong>Slevněno</strong> = u položky byla někdy sleva – pozor, „akční" cena bývá občas stejná nebo vyšší než běžná, proto si u takových položek srovnej první a poslední cenu.</div>`
      : `<div class="empty" style="padding:20px"><div class="et">Žádné položky pro tento filtr</div><div style="font-size:.74rem;color:#a8aec8;margin-top:6px">Zkus zrušit filtry nebo nahoře přepnout Akční ceny na „Započítat“. Index potřebuje aspoň 2 ceny téže položky.</div></div>`}
    </div></div>`;

  el.innerHTML = h;
  renderInflaceItemPicker();
}

// výběr položek (chipy dle hledání)
function renderInflaceItemPicker() {
  const box = document.getElementById('inflItemPicker'); if (!box) return;
  const q = (document.getElementById('inflItemSearch')?.value || '').toLowerCase().trim();
  const all = _inflCollect();
  let keys = all.items;
  if (q) keys = keys.filter(k => k.includes(q));
  keys = keys.slice(0, 60);
  box.innerHTML = keys.map(k => {
    const on = _inflItems.includes(k);
    return `<button onclick="inflToggleItem('${k.replace(/'/g, "\\'")}')" title="${k}" style="padding:4px 10px;border-radius:12px;font-size:.7rem;cursor:pointer;border:1px solid ${on ? 'var(--income)' : 'var(--border)'};background:${on ? 'rgba(74,222,128,.16)' : 'transparent'};color:${on ? 'var(--income)' : '#c9cede'};white-space:nowrap">${k.split('|')[0]} <span style="opacity:.7">${k.split('|')[1]||''}</span></button>`;
  }).join('') || '<span style="font-size:.72rem;color:#a8aec8">Nic nenalezeno</span>';
}

function inflToggleStore(s) { const i = _inflStores.indexOf(s); if (i >= 0) _inflStores.splice(i, 1); else _inflStores.push(s); renderInflace(); }
function inflClearStores() { _inflStores = []; renderInflace(); }
function inflToggleItem(k) { const i = _inflItems.indexOf(k); if (i >= 0) _inflItems.splice(i, 1); else _inflItems.push(k); renderInflace(); }
function inflClearItems() { _inflItems = []; renderInflace(); }
function inflToggleDiscount(v) { _inflInclDiscount = !!v; S.uiCfg = S.uiCfg || {}; S.uiCfg.inflAkce = v ? 'ano' : 'ne'; if (typeof save === 'function') save(); renderInflace(); }
function inflSort(id) { _inflSort = id; renderInflace(); }
