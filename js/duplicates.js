// FinanceFlow · v13.30 · duplicates.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  DETEKCE DUPLIKÁTŮ – FinanceFlow v6.37
// ══════════════════════════════════════════════════════

// ── Konfigurace ──
const DUP_CONFIG = {
  EXACT_DAYS:    0,    // stejný datum + částka = přesný duplikát
  FUZZY_DAYS:    5,    // ±5 dní = opožděné zaúčtování
  SABLONA_DAYS:  7,    // v12.73: automaticky zapsaná platba šablony × jiná platba do ±7 dní (zaplaceno po / před splatností)
  NAME_SIM_THR:  0.72, // práh podobnosti názvu (Jaro-Winkler)
  NAME_DAYS:     5,    // v12.50: podobný název jen do 5 dní (dřív do 31 → hlásilo pravidelné platby)
  IGNORE_CATS:   ['transfer'], // přesuny mezi peněženkami ignoruj
  //  v12.93 (Milan: „výplata z banky a o pár korun jiná ručně ve stejný den – Podezřelé nic“): dřív se porovnávaly
  //  jen částky ±1 Kč. Teď i PODOBNÁ částka: stejný typ a kategorie, stejný nebo vedlejší den, rozdíl do 2 %
  //  a nejvýš 150 Kč (u velkých částek by 2 % byly stovky korun = dva různé nákupy).
  PODOBNA_PCT:   2,    // max. rozdíl částek v % (výplata z banky × z výplatnice, kurz, zaokrouhlení)
  PODOBNA_KC:    150,  // a zároveň max. rozdíl v Kč
  PODOBNA_DAYS:  1,
};

//  v12.93 (Milan: „podezřelé transakce v % se semaforem“): každý pár má shodu v % (score × 100)
//  a barvu: 🔴 ≥ 90 % skoro jistě tatáž platba · 🟠 70–89 % pravděpodobně · 🟡 pod 70 % zkontroluj.
function dupSemafor(score) {
  const pct = Math.round((+score || 0) * 100);
  if (pct >= 90) return { pct, ikona: '🔴', barva: 'var(--expense)', slovo: 'skoro jistě duplikát' };
  if (pct >= 70) return { pct, ikona: '🟠', barva: '#fb923c', slovo: 'pravděpodobně duplikát' };
  return { pct, ikona: '🟡', barva: 'var(--debt)', slovo: 'zkontroluj' };
}

// ── Stav ──
let _dupMap = {};        // txId → [{ otherId, score, reason }]
let _dupIgnored = {};    // txId → true (uživatel označil "není duplikát")
let _dupFilterOn = false;

// ══════════════════════════════════════════════════════
//  JARO-WINKLER PODOBNOST NÁZVŮ
// ══════════════════════════════════════════════════════
function jaroSimilarity(s1, s2) {
  if (s1 === s2) return 1;
  const len1 = s1.length, len2 = s2.length;
  if (!len1 || !len2) return 0;
  const matchDist = Math.floor(Math.max(len1, len2) / 2) - 1;
  const s1Matches = new Array(len1).fill(false);
  const s2Matches = new Array(len2).fill(false);
  let matches = 0, transpositions = 0;

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchDist);
    const end   = Math.min(i + matchDist + 1, len2);
    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = s2Matches[j] = true;
      matches++; break;
    }
  }
  if (!matches) return 0;

  let k = 0;
  for (let i = 0; i < len1; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k++]) transpositions++;
  }
  return (matches/len1 + matches/len2 + (matches - transpositions/2)/matches) / 3;
}

function jaroWinkler(s1, s2) {
  const jaro = jaroSimilarity(s1, s2);
  let prefix = 0;
  for (let i = 0; i < Math.min(4, s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) prefix++; else break;
  }
  return jaro + prefix * 0.1 * (1 - jaro);
}

function nameSim(a, b) {
  const n = s => (s||'').toLowerCase()
    .replace(/[,.\-–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return jaroWinkler(n(a), n(b));
}

// ══════════════════════════════════════════════════════
//  HLAVNÍ DETEKČNÍ ENGINE
//  S26 (v11.73): pravidla v jedné funkci (dupPorovnej) – stejná pro měsíc i pro přehled
//  VŠECH měsíců. Porovnávají se jen transakce se stejnou částkou (seřazené podle částky),
//  ne každá s každou – i 10 000 transakcí se projde za pár milisekund.
//  „Není duplikát“ se pamatuje natrvalo (S.uiCfg.dupNeni) – dřív platil jen do překreslení.
// ══════════════════════════════════════════════════════
function dupNeniKlic(a, b) { a = String(a); b = String(b); return a < b ? a + '|' + b : b + '|' + a; }
function dupJeNeni(a, b) {
  const n = (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.dupNeni) || {};
  return !!(n[dupNeniKlic(a, b)] || _dupIgnored[a + '_' + b]);
}
function dupCastka(t) { return (typeof txCZK === 'function') ? txCZK(t) : (t.amount || t.amt || 0); }
function dupZeSablony(t) { return !!t && /^Auto-šablona:/.test(String(t.note || '')); }
function dupPorovnej(a, b, amtA, amtB) {
  if (a.type !== b.type) return null;                       // příjem vs výdaj = nikdy
  if (!amtA || !amtB) return null;
  const dayDiff = Math.abs((new Date(a.date) - new Date(b.date)) / 86400000);
  const kat = (a.catId || a.category) === (b.catId || b.category);
  const rozdil = Math.abs(amtA - amtB);
  if (rozdil > 1) {
    //  v12.93: PODOBNÁ ČÁSTKA – stejná kategorie, stejný / vedlejší den, rozdíl do PODOBNA_PCT %.
    //  Dvě platby téže šablony nejsou duplikát (opakování), stejně jako u ostatních pravidel.
    const rel = rozdil / Math.max(amtA, amtB) * 100;
    if (!kat || !(rel <= (DUP_CONFIG.PODOBNA_PCT || 0)) || !(rozdil <= (DUP_CONFIG.PODOBNA_KC || 0)) || dayDiff > DUP_CONFIG.PODOBNA_DAYS || (dupZeSablony(a) && dupZeSablony(b))) return null;
    const score = Math.max(0.5, Math.round((0.95 - rel / 10 - (dayDiff ? 0.1 : 0)) * 100) / 100);
    const relTxt = rel < 0.1 ? 'pod 0,1' : String(Math.round(rel * 10) / 10).replace('.', ',');
    return { type: 'podobna', score, reason: `Podobná částka ${fmt(amtA)} / ${fmt(amtB)} Kč (rozdíl ${fmt(rozdil)} Kč, ${relTxt} %), ${dayDiff ? 'vedlejší den' : 'stejný den'}, stejná kategorie` };
  }
  if (dayDiff === 0 && kat) return { type: 'exact', score: 1.0, reason: `Stejná částka ${fmt(amtA)} Kč, datum ${a.date}, kategorie` };
  //  v12.73 (Milan: „do Duplikátů bych tuto platbu také označil“): šablona zapsala platbu v den splatnosti,
  //  ale zaplatil jsi o pár dní později / dřív a tutéž platbu přidal z notifikace, výpisu nebo ručně.
  //  Kategorie ani název nemusí sedět (notifikace má název obchodníka). Jen jedna z dvojice je ze šablony –
  //  dvě platby téže šablony jsou opakování, ne duplikát (níž).
  if (dupZeSablony(a) !== dupZeSablony(b) && dayDiff <= DUP_CONFIG.SABLONA_DAYS) {
    const s = dupZeSablony(a) ? a : b, j = s === a ? b : a;
    return { type: 'sablona', score: Math.round((0.9 - dayDiff * 0.04) * 100) / 100,
      reason: `Platba šablony „${String(s.note).replace(/^Auto-šablona:\s*/, '')}“ (zapsána ${s.date}) a platba ${j.date}${dayDiff ? ` – rozdíl ${Math.round(dayDiff)} ${dayDiff === 1 ? 'den' : dayDiff < 5 ? 'dny' : 'dní'}` : ' – stejný den'}` };
  }
  if (dayDiff > 0 && dayDiff <= DUP_CONFIG.FUZZY_DAYS && kat && !(dupZeSablony(a) && dupZeSablony(b)))
    return { type: 'delayed', score: 0.6 + (1 - dayDiff / DUP_CONFIG.FUZZY_DAYS) * 0.3, reason: `Stejná částka ${fmt(amtA)} Kč, rozdíl ${Math.round(dayDiff)} ${dayDiff === 1 ? 'den' : 'dny/dní'}` };
  //  v12.50 (Milan: „Příspěvek na cestu – David“ 4. 10. a 27. 10. – „jde o jiný datum (23 dní)“): stejná částka
  //  a stejný název po týdnech je OPAKOVANÁ platba (předplatné, příspěvek, nájem), ne duplikát. Duplikát vzniká
  //  dvojím zápisem téže platby (ručně + import / účtenka / oznámení) a ten se liší nanejvýš o pár dní.
  //  Podobný název proto platí jen do NAME_DAYS dní. Dvě platby zapsané šablonou nejsou duplikát nikdy.
  if (dupZeSablony(a) && dupZeSablony(b) && dayDiff > 0) return null;
  if (a.name && b.name && dayDiff <= DUP_CONFIG.NAME_DAYS) {
    const sim = nameSim(a.name, b.name);
    if (sim >= DUP_CONFIG.NAME_SIM_THR) return { type: 'fuzzy_name', score: sim * 0.9, reason: `Podobný název "${a.name}" / "${b.name}" (${Math.round(sim * 100)}% shoda)` };
  }
  return null;
}
//  v12.94 (Milan: „zakomponovat podkategorii do podezřelých jako další indikátor“): ve stejné kategorii
//  rozdílné vyplněné podkategorie (Potraviny · Pečivo × Potraviny · Ovoce) shodu sníží o 15 bodů,
//  stejná podkategorie ji zvedne o 5 (nejvýš 100 %). Chybí-li podkategorie u jedné z plateb, nic se nemění.
function dupPodkatUprava(a, b, r) {
  const sa = String(a.subcat || '').trim().toLowerCase(), sb = String(b.subcat || '').trim().toLowerCase();
  if (!r || !sa || !sb || (a.catId || a.category) !== (b.catId || b.category)) return r;
  if (sa === sb) return Object.assign({}, r, { score: Math.min(1, Math.round((r.score + 0.05) * 100) / 100), reason: r.reason + ', stejná podkategorie' });
  return Object.assign({}, r, { score: Math.max(0.3, Math.round((r.score - 0.15) * 100) / 100), reason: r.reason + ` – ale jiná podkategorie (${a.subcat} / ${b.subcat})` });
}
//  Všechny podezřelé páry: [{a, b, type, score, reason}] (a = dřív přidaná)
function dupZastupuje(t) { return (!t.splitParent || !!t.rcptSplit) && !t.rcptCast; }
function dupPary(transactions) {
  //  S28 (v12.34, Milan: „při rozdělení transakce vyskočilo upozornění na jasný duplikát“): rodič rozdělené
  //  platby se neporovnává (jeho částku nesou části – stejně jako přehled Podezřelé, ř. ~266) a části
  //  TÉŽE platby nejsou duplikáty jedna druhé (10 + 10 Kč ve stejné kategorii ze 20 Kč).
  //  v12.35: rozdělenou účtenku zastupuje rodič (celá zaplacená částka) – jako před rozdělením podle kategorií
  const txs = (transactions || []).filter(t => t && dupZastupuje(t) && !DUP_CONFIG.IGNORE_CATS.includes(t.catId) && !DUP_CONFIG.IGNORE_CATS.includes(t.category) && !_dupIgnored[t.id])
    .map(t => ({ t, amt: dupCastka(t) })).filter(x => x.amt).sort((x, y) => x.amt - y.amt);
  const out = [];
  for (let i = 0; i < txs.length; i++) {
    //  v12.93: okno do PODOBNA_PCT % (dřív ±1 Kč) – seřazené podle částky, porovnají se jen blízké
    for (let j = i + 1; j < txs.length && txs[j].amt - txs[i].amt <= Math.max(1, txs[j].amt * (DUP_CONFIG.PODOBNA_PCT || 0) / 100); j++) {
      const A = txs[i], B = txs[j];
      if (A.t.type !== B.t.type) continue;   // v13.18: levná kontrola napřed (dupPorovnej by vrátil null tak jako tak)
      if (A.t.splitId && A.t.splitId === B.t.splitId) continue;   // v12.34: části téže rozdělené platby
      if (dupJeNeni(A.t.id, B.t.id)) continue;
      let r = dupPorovnej(A.t, B.t, A.amt, B.amt); if (!r) continue;
      r = dupPodkatUprava(A.t, B.t, r);   // v12.94
      const [a, b] = dupPridano(A.t) <= dupPridano(B.t) ? [A.t, B.t] : [B.t, A.t];
      out.push(Object.assign({ a, b }, r));
    }
  }
  //  S27 (v11.87, Milan): „naskenoval jsem účtenku z benzínky a pak přidal stejnou transakci –
  //  Podezřelé to neodhalily“. Účtenka 1 022,40 Kč (benzín 988,40 + káva 34) a ručně 988,40 Kč:
  //  částky se liší, proto to žádné pravidlo nevidělo. Nové pravidlo: POLOŽKA účtenky = jiná transakce.
  //  v12.93: tentýž pár může najít i „podobná částka“ (účtenka 998 × ručně 1 022 před slevou) – zůstane
  //  jeden záznam s vysvětlením z účtenky (konkrétnější) a vyšší shodou z obou.
  //  v13.19 (Milan: „objevily se mi přesuny 195,76 EUR, nereálné – nezachytily je ani Podezřelé“): přesuny se
  //  kvůli dvěma nohám neporovnávají (IGNORE_CATS). Stejný přesun (den, částka, z → do, název) zapsaný víckrát
  //  s jiným transferId je ale skoro jistě dvojí zápis – hlásí se jako ↔️ Přesun víckrát (porovnává se odchozí noha).
  dupParyPresuny(transactions).forEach(p => out.push(p));
  dupParyPolozka(transactions).forEach(p => {
    const k = dupNeniKlic(p.a.id, p.b.id), i = out.findIndex(x => x.type === 'podobna' && dupNeniKlic(x.a.id, x.b.id) === k);
    if (i >= 0) { p = Object.assign({}, p, { score: Math.max(p.score, out[i].score) }); out.splice(i, 1); }
    out.push(p);
  });
  return out;
}
function dupParyPresuny(transactions) {
  const nohy = {};
  (transactions || []).forEach(t => { if (t && t.transferId && !_dupIgnored[t.id]) (nohy[t.transferId] = nohy[t.transferId] || []).push(t); });
  const skup = new Map();
  Object.values(nohy).forEach(l => {
    const o = l.find(x => x.type === 'expense'), i = l.find(x => x.type === 'income');
    if (!o) return;
    const k = [o.date, Math.round((parseFloat(o.amount || o.amt) || 0) * 100), o.wallet || '', i ? i.wallet || '' : '', String(o.name || '').trim().toLowerCase()].join('|');
    let g = skup.get(k); if (!g) skup.set(k, g = []); g.push(o);
  });
  const out = [];
  skup.forEach(g => {
    if (g.length < 2) return;
    g.sort((x, y) => dupPridano(x) - dupPridano(y));
    const W = id => { const w = ((typeof S !== 'undefined' && S.wallets) || []).find(x => x && x.id === id); return w ? w.name : '?'; };
    const _zN = g.filter(x => x.zNotifikace).length;   // v13.19: kolik z nich přišlo z Doručených (zbytek např. uložením úpravy)
    for (let j = 1; j < g.length; j++) {
      if (dupJeNeni(g[0].id, g[j].id)) continue;
      const inn = (nohy[g[j].transferId] || []).find(x => x.type === 'income');
      out.push({ a: g[0], b: g[j], type: 'presun', score: 1.0,
        reason: `Stejný přesun ${fmt(g[j].amount || g[j].amt || 0)} z „${W(g[j].wallet)}“ do „${inn ? W(inn.wallet) : '?'}“ zapsaný ${g.length}× ve stejný den${_zN ? ` (z notifikace ${_zN}×)` : ''} – smazáním zmizí obě jeho nohy` });
    }
  });
  return out;
}
//  Transakce bez účtenky, jejíž částka (± 0,50 Kč) se rovná položce účtenky jiné transakce téhož
//  typu ze stejného nebo vedlejšího dne. Celé účtenky řeší pravidla výš (stejná částka).
function dupParyPolozka(transactions) {
  const R = (typeof S !== 'undefined' && S.receipts) || [];
  if (!R.length || typeof dupUctenkaPro !== 'function') return [];
  const txs = (transactions || []).filter(t => t && t.type === 'expense' && dupZastupuje(t) && !DUP_CONFIG.IGNORE_CATS.includes(t.catId || t.category));
  const sUct = [], bez = [];
  txs.forEach(t => { const u = dupUctenkaPro(t); if (u && (u.r.items || []).length) sUct.push({ t, r: u.r }); else if (!u) bez.push(t); });
  const out = [];
  const kc = it => (it && it.lineTotal != null) ? (parseFloat(it.lineTotal) || 0) : (parseFloat(it && it.price) || 0) * (parseFloat(it && it.qty) || 1);
  const sl = it => Math.abs(parseFloat(it && it.discount) || 0);
  //  v13.18 (Milan: „Transakce jsou pomalé“): dřív se každá účtenka porovnala se VŠEMI transakcemi bez účtenky
  //  (účtenky × transakce – s 8 lety dat 90 % doby vykreslení Transakcí). Teď jen se stejným a vedlejším dnem
  //  (přihrádky podle dne). Pořadí kandidátů = pořadí v datech, výsledek beze změny.
  //  Neplatné datum: rozdíl je NaN a „NaN > 1“ neplatí → dřív se porovnávalo se vším, zachováno.
  const DEN = 86400000, prihr = new Map(), bezData = [];
  bez.forEach((b, i) => { const k = Math.floor(new Date(b.date) / DEN); if (k === k) { let l = prihr.get(k); if (!l) prihr.set(k, l = []); l.push(i); } else bezData.push(i); });
  const kandidati = a => { const k = Math.floor(new Date(a.date) / DEN); if (k !== k) return bez;
    const ix = [].concat(prihr.get(k - 1) || [], prihr.get(k) || [], prihr.get(k + 1) || [], bezData); ix.sort((x, y) => x - y); return ix.map(i => bez[i]); };
  sUct.forEach(({ t: a, r }) => {
    const celkem = dupCastka(a), items = r.items || [];
    const slevaCelkem = items.reduce((s, x) => s + sl(x), 0);
    const nejvetsi = items.slice().sort((x, y) => kc(y) - kc(x))[0];
    const den = b => a.date === b.date ? 'stejný den' : 'vedlejší den';
    kandidati(a).forEach(b => {
      const dd = Math.abs((new Date(a.date) - new Date(b.date)) / 86400000); if (dd > 1) return;   // přihrádky ±1 den jsou širší – přesná podmínka jako dřív
      if (b === a || dupJeNeni(a.id, b.id)) return;
      const amtB = dupCastka(b); if (!(amtB > 0) || Math.abs(amtB - celkem) <= 1) return;
      const it = items.length > 1 && items.find(x => Math.abs(kc(x) - amtB) <= 0.5 && dupPolozkaSedi(x, b, a, r));
      if (it) { out.push({ a, b, type: 'polozka', score: 0.75, reason: `Položka účtenky „${it.name || it.raw || '?'}“ ${fmt(kc(it))} Kč = tato transakce (${den(b)})` }); return; }
      //  v12.70 (Milan: „nerozpoznal duplicitu – tankování ve stejný den, jen částka je jednou se slevou a podruhé
      //  bez“): účtenka z MOL 998 Kč (benzín 1 022,50 − sleva 25 + zaokrouhlení) a ručně „Auto · Palivo 1 022 Kč“.
      //  Ručně se často zapíše cena ze stojanu, tedy PŘED slevou. Porovná se i ta – celá účtenka i položka se slevou.
      if (!(slevaCelkem > 0)) return;
      const pred = Math.round((celkem + slevaCelkem) * 100) / 100;
      if (Math.abs(amtB - pred) <= 1 && nejvetsi && dupPolozkaSedi(nejvetsi, b, a, r)) {
        out.push({ a, b, type: 'polozka', score: 0.7, reason: `Účtenka před slevou ${fmt(pred)} Kč (sleva ${fmt(slevaCelkem)} Kč) ≈ tato transakce (${den(b)})` }); return; }
      const itS = items.find(x => sl(x) > 0 && Math.abs(kc(x) + sl(x) - amtB) <= 0.5 && dupPolozkaSedi(x, b, a, r));
      if (itS) out.push({ a, b, type: 'polozka', score: 0.7, reason: `Položka účtenky „${itS.name || itS.raw || '?'}“ před slevou ${fmt(kc(itS) + sl(itS))} Kč ≈ tato transakce (${den(b)})` });
    });
  });
  return out;
}
//  v12.39 (Milan: „nerozumím, proč se mi zobrazují možné duplicity, na pohled jiný obchod, datum i cena“):
//  stačila SHODA ČÁSTKY – „Jabka Dobra 30 Kč“ se hlásila jako položka „Piz.Marg.300gSF 30 Kč“ z Penny,
//  „Hospoda & Bar – Pivo 120 Kč“ jako „YO čer.bez. 0,7 l 120 Kč“ z Kauflandu. Levných položek je na
//  účtenkách hodně, takže shoda samotné ceny skoro nic neznamená. Teď musí sedět ještě něco:
//   1) název transakce (nebo poznámka) je podobný názvu položky nebo obchodu z účtenky (Jaro-Winkler ≥ 0,72), NEBO
//   2) transakce nemá vlastní název (jen kategorie), je ve STEJNÉ kategorii jako položka a jde aspoň o 100 Kč
//      – případ, kvůli kterému pravidlo vzniklo: účtenka z benzínky 1 022,40 (benzín 988,40 + káva) a ručně „Auto · Palivo 988,40“.
const DUP_POLOZKA_BEZ_NAZVU_KC = 100;
function dupPolozkaSedi(it, b, a, r) {
  const nazevIt = String((it && (it.name || it.raw)) || '').trim();
  const katB = b.catId || b.category, catIt = (it && it.itemCatId) || a.catId || a.category;
  const kat = (typeof getData === 'function' ? (getData().categories || []) : []).find(c => c.id === katB);
  const n = x => String(x || '').toLowerCase().replace(/[·–\-]/g, ' ').replace(/\s+/g, ' ').trim();
  const nb = n(b.name);
  const obecny = !nb || (kat && (nb === n(kat.name) || nb === n(kat.name + ' ' + (b.subcat || '')))) || (b.subcat && nb === n(b.subcat));
  if (nazevIt && !obecny && nameSim(nazevIt, b.name) >= DUP_CONFIG.NAME_SIM_THR) return true;
  if (nazevIt && b.note && nameSim(nazevIt, b.note) >= DUP_CONFIG.NAME_SIM_THR) return true;
  const obchod = (r && r.store) || a.receiptStore || '';
  if (obchod && !obecny && nameSim(obchod, b.name) >= DUP_CONFIG.NAME_SIM_THR) return true;   // „MOL 988,40“ vedle účtenky z MOL
  return !!(obecny && catIt === katB && dupCastka(b) >= DUP_POLOZKA_BEZ_NAZVU_KC);
}
//  Kdy byla transakce přidaná: účtenka (receiptAddedAt) nebo čas zakódovaný v id (genTxId = čas × 16)
function dupPridano(t) {
  if (t && t.receiptAddedAt) return +t.receiptAddedAt;
  const n = Number(t && t.id); const ms = n > 1e13 ? Math.floor(n / 16) : 0;
  return ms > 1.5e12 && ms < 2.2e12 ? ms : 0;
}
function detectDuplicates(transactions) {
  const result = {}; // txId → [{otherId, score, reason, type}]
  dupPary(transactions).forEach(p => {
    (result[p.a.id] = result[p.a.id] || []).push({ otherId: p.b.id, score: p.score, reason: p.reason, type: p.type, otherDate: p.b.date, otherName: p.b.name });
    (result[p.b.id] = result[p.b.id] || []).push({ otherId: p.a.id, score: p.score, reason: p.reason, type: p.type, otherDate: p.a.date, otherName: p.a.name });
  });
  Object.values(result).forEach(arr => arr.sort((a, b) => b.score - a.score));
  return result;
}

// ══════════════════════════════════════════════════════
//  SLOUČENÍ / SMAZÁNÍ
// ══════════════════════════════════════════════════════
function dupDen(d) { const x = new Date(String(d || '') + 'T12:00:00'); return isNaN(x) ? String(d || '') : `${x.getDate()}. ${x.getMonth() + 1}. ${x.getFullYear()}`; }
function dupMerge(keepId, deleteId) {
  if (viewingUid) return;
  const D = getData();
  let keep   = (D.transactions||[]).find(t => t.id == keepId);
  let del    = (D.transactions||[]).find(t => t.id == deleteId);
  if (!keep || !del) return;
  //  v12.66: dvě stejné naskenované účtenky a klepl na „Smazat duplikát“ u té, kterou si aplikace nechává?
  //  Nepouštět ho do slepé uličky (🔒 hláška) – smaže se ta druhá kopie, výsledek je stejný.
  let prohozeno = false;
  if (txChranenaUctenkou(del) && !txChranenaUctenkou(keep) && dupUctenkaPro(keep) && dupUctenkaPro(keep).kopie) { const x = keep; keep = del; del = x; prohozeno = true; }
  if (txChranenaHlaska(del)) return;
  const amt = keep.amount || keep.amt || 0;
  const amtD = del.amount || del.amt || 0;
  const u = dupUctenkaPro(del), uK = dupUctenkaPro(keep);
  const popis = (t, a) => `„${t.name || '–'}“ · ${fmtP(a)} Kč · ${dupDen(t.date)}`;
  if (!confirm(`Smazat duplikát?\n\n`
    + (prohozeno ? `Obě transakce jsou ze stejné účtenky naskenované dvakrát. Aplikace si nechává tu, kterou jsi upravoval víc (nebo naskenoval dřív), takže smaže tu druhou – výsledek je stejný.\n\n` : '')
    + `🗑 SMAŽE SE: ${prohozeno ? 'druhá' : 'tato'} transakce ${popis(del, amtD)}${u && u.kopie ? '\n      + její kopie účtenky' : ''}\n`
    + `✅ ZŮSTANE: ${popis(keep, amt)}${uK ? '\n      + účtenka v Historii' : ''}\n\n`
    + `Výsledek: jedna transakce${uK || u ? ' a jedna účtenka' : ''}.`)) return;
  if (!txSmazSUctenkou(del)) return;
  delete _dupMap[keepId]; delete _dupMap[deleteId];
  save(); renderTx(); dupVseObnov();
  showToast('✅ Duplikát smazán');
}

function dupDelete(txId) {
  if (viewingUid) return;
  const D = getData();
  const t = (D.transactions||[]).find(x => x.id == txId);
  if (!t) return;
  if (txChranenaHlaska(t)) return;
  const amt = t.amount || t.amt || 0;
  const u = dupUctenkaPro(t);
  if (!confirm(`Smazat transakci?\n\n🗑 SMAŽE SE: „${t.name || '–'}“ · ${fmtP(amt)} Kč · ${dupDen(t.date)}` + (u ? `\n      + její kopie účtenky (druhá stejná účtenka v Historii zůstane)` : ''))) return;
  if (!txSmazSUctenkou(t)) return;
  delete _dupMap[txId];
  save(); renderTx(); dupVseObnov();
  showToast('✅ Transakce smazána');
}

function dupIgnore(txId, otherId) {
  // Označit pár jako "není duplikát" – S26 (v11.73): natrvalo (dřív jen do překreslení)
  _dupIgnored[txId + '_' + otherId] = true;
  _dupIgnored[otherId + '_' + txId] = true;
  if (!(typeof viewingUid !== 'undefined' && viewingUid) && typeof S !== 'undefined') {
    S.uiCfg = S.uiCfg || {}; S.uiCfg.dupNeni = S.uiCfg.dupNeni || {};
    S.uiCfg.dupNeni[dupNeniKlic(txId, otherId)] = 1;
    if (typeof save === 'function') save();
  }
  if (_dupMap[txId])    _dupMap[txId]    = _dupMap[txId].filter(d => d.otherId != otherId);
  if (_dupMap[otherId]) _dupMap[otherId] = _dupMap[otherId].filter(d => d.otherId != txId);
  if (!_dupMap[txId]?.length)    delete _dupMap[txId];
  if (!_dupMap[otherId]?.length) delete _dupMap[otherId];
  renderTx(); dupVseObnov();
  showToast('👍 Označeno jako unikátní');
}

// ══════════════════════════════════════════════════════
//  S26 (v11.73, Milan: „naskenoval jsem 2 stejné účtenky… z transakcí ji smazat nemůžu,
//  z účtenky by se mi ztratila celá účtenka“). TRANSAKCE Z ÚČTENKY: kdo smaže transakci,
//  smaže i její účtenku, když je to KOPIE (stejný obchod, datum, částka a počet položek jako
//  jiná účtenka) – originál zůstane. Když kopie není, zeptá se zvlášť.
// ══════════════════════════════════════════════════════
function dupUctenkaKlic(r) { return `${typeof normalizeStoreName === 'function' ? normalizeStoreName(r.store) : (r.store || '')}|${r.date}|${Math.round((r.total || 0) * 100)}|${(r.items || []).length}`; }
function dupUctenkaPro(t) {
  const R = (typeof S !== 'undefined' && S.receipts) || [];
  if (!t) return null;
  if (t.rcptCast && typeof rcptRodicTx === 'function') { const p = rcptRodicTx(S, t); if (p) t = p; }   // v12.35: část rozdělené účtenky
  let i = t.receiptAddedAt ? R.findIndex(r => r && r.addedAt === t.receiptAddedAt) : -1;
  if (i < 0 && typeof rcptNajdiTx === 'function' && (t.receiptStore || String(t.note || '').startsWith('📸')))   // starší transakce bez vazby
    i = R.findIndex(r => r && rcptNajdiTx(r, S) === t);
  if (i < 0) return null;
  const k = dupUctenkaKlic(R[i]);
  return { i, r: R[i], kopie: R.some((x, j) => j !== i && x && dupUctenkaKlic(x) === k) };
}
//  S26 (v11.74, Milan: „nechci, aby první naskenovaná účtenka šla smazat pouhým tlačítkem
//  v Transakcích – zůstala by účtenka bez transakce“). CHRÁNĚNÁ = transakce patří k účtence, která
//  zůstává (jediná, nebo ta, kterou si „Smazat duplikáty“ nechá). Ta se maže jen přes účtenku
//  (✎ Upravit účtenku → Historie → ✕). Smazat jde jen transakce bez účtenky (osiřelá – účtenka
//  už neexistuje) nebo transakce KOPIE účtenky (s ní zmizí i ta kopie).
function txChranenaUctenkou(t) {
  const u = dupUctenkaPro(t); if (!u) return null;
  if (u.kopie && typeof rcptDuplikatyPlan === 'function' && rcptDuplikatyPlan(S.receipts || []).smaz.includes(u.r)) return null;
  return u;
}
function txChranenaHlaska(t) {
  const u = txChranenaUctenkou(t); if (!u) return false;
  //  v12.04 (Milan: „ptá se Otevřít účtenku v Historii? – když dám OK, pravděpodobně se transakce smaže?“):
  //  z textu musí být jasné, že teď se NIC nesmaže a co udělá OK / Zrušit
  //  v12.66 (Milan: „dvě různé hlášky, nevím proč a kterou smazat – ať je to jasné každému bez váhání“)
  const _uct = `${u.r.store || ''} ${dupDen(u.r.date)} (${fmtP(u.r.total || 0)} Kč)`.trim();
  if (confirm(`🔒 Tuhle transakci aplikace nesmaže.\n\nPatří k účtence ${_uct}, která v Historii ZŮSTÁVÁ – bez transakce by zůstala osiřelá.`
      + (u.kopie ? `\n\nMáš účtenku naskenovanou dvakrát? Smaž tu DRUHOU transakci (klepni u ní na „Smazat duplikát“). Zmizí i její kopie účtenky a tahle zůstane.` : '')
      + `\n\nChceš smazat účtenku úplně? OK = otevřít ji v Historii, tam ✕ smaže účtenku i transakci.\nZrušit = nic nedělat.`)
      && typeof openReceiptInHistory === 'function') openReceiptInHistory(u.r.date || '', u.r.store || '');
  return true;
}
//  Smaže transakci (ne chráněnou); s transakcí KOPIE zmizí i kopie účtenky. Vrací false, když nesmí.
function txSmazSUctenkou(t) {
  if (!t || txChranenaUctenkou(t)) return false;
  const u = dupUctenkaPro(t);
  if (typeof reverseGoalDepositForTx === 'function') reverseGoalDepositForTx(t.id);
  const sid = t.splitParent && t.splitId ? t.splitId : null;   // v12.35: rozdělená účtenka i se svými částmi
  const tid = t.transferId || null;   // v13.19: přesun = obě nohy (+ poplatek za čerpání kreditky)
  S.transactions = S.transactions.filter(x => x !== t && x.id != t.id && !(sid && x.splitId === sid) && !(tid && (x.transferId === tid || x.poplatekK === tid)));
  if (u) {   // sem se dostane jen kopie (chráněná vypadla výš)
    if (u.r.photoKey && typeof rpFotky === 'function' && typeof archivSmaz === 'function') rpFotky(u.r).forEach(k => archivSmaz(k));
    S.receipts = S.receipts.filter(x => x !== u.r);
  }
  return true;
}
window.dupDen = dupDen; window.txSmazSUctenkou = txSmazSUctenkou; window.dupUctenkaPro = dupUctenkaPro; window.txChranenaUctenkou = txChranenaUctenkou; window.txChranenaHlaska = txChranenaHlaska;

// ══════════════════════════════════════════════════════
//  S26 (v11.73, Milan: „podezřelé transakce musím hledat měsíc po měsíci, chci je vidět najednou“)
//  PŘEHLED VŠECH MĚSÍCŮ · cesta: Transakce → ⚠️ lišta podezřelých → „🔎 Všechny měsíce“
// ══════════════════════════════════════════════════════
let _dupVseFiltr = 'vse', _dupVseCache = null;
function dupParyVse() {
  const tx = (typeof S !== 'undefined' && S.transactions) || [];
  const n = (S.uiCfg && S.uiCfg.dupNeni) ? Object.keys(S.uiCfg.dupNeni).length : 0;
  const podpis = tx.length + '|' + (tx.length ? tx[tx.length - 1].id : '') + '|' + tx.reduce((a, t) => a + (t.amount || t.amt || 0), 0) + '|' + n + '|' + Object.keys(_dupIgnored).length;
  if (_dupVseCache && _dupVseCache.podpis === podpis) return _dupVseCache.pary;
  const pary = dupPary(tx.filter(dupZastupuje)).sort((x, y) => (x.type === 'exact' || x.type === 'presun' ? 0 : 1) - (y.type === 'exact' || y.type === 'presun' ? 0 : 1) || String(y.b.date).localeCompare(String(x.b.date)));
  _dupVseCache = { podpis, pary };
  return pary;
}
function dupVseOtevri() {
  let o = document.getElementById('dupVseOkno');
  if (!o) {
    o = document.createElement('div'); o.id = 'dupVseOkno';
    o.style.cssText = 'position:fixed;inset:0;z-index:10030;background:rgba(8,10,20,.85);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px calc(16px + env(safe-area-inset-bottom))';
    document.body.appendChild(o);
  }
  dupVseKresli();
}
function dupVseZavri() { const o = document.getElementById('dupVseOkno'); if (o) o.remove(); }
function dupVseObnov() { if (typeof document !== 'undefined' && document.getElementById('dupVseOkno')) dupVseKresli(); }
function dupVseFiltr(f) { _dupVseFiltr = f; dupVseKresli(); }
function dupVseKresli() {
  const o = document.getElementById('dupVseOkno'); if (!o) return;
  const vse = dupParyVse(), D = getData(), ro = typeof viewingUid !== 'undefined' && !!viewingUid;
  const pocet = { vse: vse.length, exact: 0, delayed: 0, fuzzy_name: 0, polozka: 0, sablona: 0, podobna: 0, presun: 0 }; vse.forEach(p => pocet[p.type]++);
  const pary = _dupVseFiltr === 'vse' ? vse : vse.filter(p => p.type === _dupVseFiltr);
  const typ = { presun: ['↔️', 'Přesun zapsaný víckrát', 'var(--expense)'], exact: ['🔴', 'Přesný duplikát', 'var(--expense)'], delayed: ['🟡', 'Možný duplikát', 'var(--debt)'], fuzzy_name: ['🟠', 'Podobná transakce', 'var(--debt)'], polozka: ['🧾', 'Položka účtenky', 'var(--debt)'], sablona: ['🔁', 'Platba šablony', 'var(--debt)'], podobna: ['🟠', 'Podobná částka', 'var(--debt)'] };
  const M = typeof CZ_M !== 'undefined' ? CZ_M : [];
  const e = typeof escHtml === 'function' ? escHtml : (x => String(x == null ? '' : x));
  const kat = t => { const c = (D.categories || []).find(x => x.id === (t.catId || t.category)); return c ? (c.icon || '') + ' ' + c.name : ''; };
  const kdy = t => { const ms = dupPridano(t); return ms ? new Date(ms).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''; };
  const radek = (t, pozdejsi) => { const u = dupUctenkaPro(t), chr = txChranenaUctenkou(t);
    return `<div style="display:flex;gap:8px;align-items:center;padding:6px 0">
      <div style="flex:1;min-width:0">
        <div style="font-size:.82rem;font-weight:600;overflow-wrap:anywhere">${e(t.name || '–')} ${u ? '<span title="Z naskenované účtenky">📷</span>' : (t.receiptAddedAt || String(t.note || '').startsWith('📸')) ? '<span title="Účtenka k této transakci už neexistuje" style="font-size:.66rem;color:var(--debt);font-weight:500">📷 účtenka chybí</span>' : ''}</div>
        <div style="font-size:.7rem;color:var(--text2)">${t.type === 'income' ? '+' : '−'}${fmtP(t.amount || t.amt || 0)} Kč · ${e(t.date)} · ${e(kat(t))}${kdy(t) ? ` · přidáno ${kdy(t)}` : ''}${pozdejsi ? ' · <b style="color:var(--debt)">přidaná později</b>' : ''}</div>
      </div>
      ${ro ? '' : chr ? `<span title="Patří k účtence – smaže se jen s ní (✎ Upravit účtenku → Historie → ✕)" style="font-size:.68rem;color:#a8aec8;flex-shrink:0;text-align:right;line-height:1.3">🔒 patří<br>k účtence</span>`
        : `<button class="btn btn-sm" style="font-size:.7rem;padding:3px 9px;background:rgba(248,113,113,.15);color:var(--expense);border:1px solid rgba(248,113,113,.3);flex-shrink:0" onclick="dupDelete('${e(String(t.id))}')">🗑 Smazat${u ? '<br><span style=\'font-size:.6rem\'>i kopii účtenky</span>' : ''}</button>`}
    </div>`; };
  let h = '', mesic = '';
  pary.slice(0, 200).forEach(p => {
    const d = new Date(p.b.date + 'T12:00:00'), mk = isNaN(d) ? '' : `${M[d.getMonth()] || ''} ${d.getFullYear()}`;
    if (mk !== mesic) { mesic = mk; h += `<div style="font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text3);margin:12px 0 4px">${e(mk)}</div>`; }
    const tp = typ[p.type] || typ.delayed, obeUct = dupUctenkaPro(p.a) && dupUctenkaPro(p.b);
    h += `<div style="border:1px solid rgba(251,191,36,.28);background:rgba(251,191,36,.04);border-radius:10px;padding:6px 10px;margin-bottom:8px">
      <div style="font-size:.72rem;font-weight:700;color:${tp[2]}">${dupSemafor(p.score).ikona} ${tp[1]} · <span style="color:${dupSemafor(p.score).barva}">${dupSemafor(p.score).pct} %</span> <span style="font-weight:400;color:var(--text3)">· ${e(p.reason)}</span></div>
      ${radek(p.a, false)}<div style="border-top:1px dashed var(--border)"></div>${radek(p.b, dupPridano(p.b) > dupPridano(p.a))}
      ${obeUct ? '<div style="font-size:.68rem;color:#a8aec8;margin:2px 0 4px">📷 Obě jsou z naskenované účtenky – smazat jde jen kopie (s ní zmizí i kopie účtenky), originál je 🔒 chráněný.</div>' : ''}
      ${ro ? '' : `<button class="btn btn-ghost btn-sm" style="font-size:.7rem;padding:3px 9px;margin:2px 0 4px" onclick="dupIgnore('${e(String(p.a.id))}','${e(String(p.b.id))}')">👍 Není duplikát</button>`}
    </div>`;
  });
  const chip = (k, t) => `<button class="tx-filt-btn${_dupVseFiltr === k ? ' active' : ''}" style="font-size:.72rem" onclick="dupVseFiltr('${k}')">${t} (${pocet[k]})</button>`;
  o.innerHTML = `<div style="width:100%;max-width:560px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px">
    <div style="display:flex;align-items:center;gap:8px"><div style="font-weight:800;font-size:1rem;flex:1">⚠️ Podezřelé páry – všechny měsíce</div>
      <button onclick="dupVseZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
    <div style="font-size:.74rem;color:#a8aec8;margin:4px 0 8px;line-height:1.5">Stejná částka a stejný den, do 5 dní ve stejné kategorii, podobná částka (do 2 %, nejvýš 150 Kč) ve stejné kategorii stejný nebo vedlejší den, nebo podobný název do 5 dní. Shoda v %: 🔴 90 % a víc skoro jistě duplikát · 🟠 70–89 % pravděpodobně · 🟡 pod 70 % zkontroluj. Stejná platba po týdnech (předplatné, příspěvek) se nehlásí. U každého páru smaž tu navíc, nebo potvrď „Není duplikát“ – aplikace si to zapamatuje a pár už neukáže.</div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">${chip('vse', 'Vše')}${pocet.presun ? chip('presun', '↔️ Přesuny') : ''}${chip('exact', '🔴 Přesné')}${chip('delayed', '🟡 Možné')}${chip('fuzzy_name', '🟠 Podobné')}${pocet.polozka ? chip('polozka', '🧾 Z účtenky') : ''}${pocet.sablona ? chip('sablona', '🔁 Šablona') : ''}${pocet.podobna ? chip('podobna', '≈ Podobná částka') : ''}</div>
    ${h || '<div style="padding:24px 0;text-align:center;color:var(--text2);font-size:.84rem">✅ Žádné podezřelé páry</div>'}
    ${pary.length > 200 ? `<div style="font-size:.72rem;color:var(--text3);text-align:center;margin-top:6px">Zobrazeno prvních 200 z ${pary.length}.</div>` : ''}
  </div>`;
}
Object.assign(typeof window !== 'undefined' ? window : {}, { dupParyPresuny, dupVseOtevri, dupVseZavri, dupVseFiltr, dupParyVse, dupPary, dupPorovnej, dupSemafor });

// ══════════════════════════════════════════════════════
//  FILTR "Podezřelé"
// ══════════════════════════════════════════════════════
function toggleDupFilter(btn) {
  _dupFilterOn = !_dupFilterOn;
  _dupFiltrTlacitka();
  renderTx();
}
//  v12.04 (FIX-489, Milan: „po smazání duplicit jsem neviděl žádnou transakci, zrušení filtrů nepomohlo
//  a tlačítko Podezřelé nebylo zaškrtnuté“): filtr zapnutý z lišty „Zobrazit jen podezřelé“ nesvítil na
//  tlačítku ⚠️ Podezřelé a po smazání posledního páru zmizela i lišta → prázdný seznam bez vypínače.
//  Obě tlačítka teď svítí podle filtru; bez podezřelých se filtr sám vypne; ✕ Vymazat ho vypne taky.
function _dupFiltrTlacitka() {
  if (typeof document === 'undefined') return;
  ['filt-dup', 'dupFilterBtn'].forEach(id => {
    const b = document.getElementById(id); if (!b) return;
    b.classList.toggle('active', _dupFilterOn);
    b.style.background = _dupFilterOn ? 'rgba(251,191,36,.2)' : '';
    b.style.color = _dupFilterOn ? 'var(--debt)' : '';
  });
}
function setDupFilter(on) { _dupFilterOn = !!on; _dupFiltrTlacitka(); }
window.setDupFilter = setDupFilter;

function getDupFilterActive() { return _dupFilterOn; }

// ══════════════════════════════════════════════════════
//  BANNER – souhrn pro header stránky Transakce
// ══════════════════════════════════════════════════════
function renderDupBanner(dupMap) {
  const el = document.getElementById('dupBanner'); if (!el) return;
  const count = Object.keys(dupMap).length;
  //  S26 (v11.73): i podezřelé páry v ostatních měsících – přehled všech najednou
  let vse = 0; try { vse = dupParyVse().length; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'duplicates:renderDupBanner');}
  const vseBtn = vse ? `<button class="tx-filt-btn" onclick="dupVseOtevri()" style="white-space:nowrap">🔎 Všechny měsíce (${vse})</button>` : '';
  if (!count && vse) {
    el.style.display = 'block';
    el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:rgba(251,191,36,.06);border:1px solid rgba(251,191,36,.25);border-radius:10px;margin-bottom:12px;flex-wrap:wrap">
      <span style="flex:1;min-width:0;font-size:.78rem;color:var(--text2)">⚠️ V tomto měsíci nic podezřelého, v ostatních měsících <b style="color:var(--debt)">${vse} ${vse === 1 ? 'pár' : vse < 5 ? 'páry' : 'párů'}</b></span>${vseBtn}</div>`;
    return;
  }
  if (!count) { el.style.display = 'none'; return; }

  // Počet unikátních párů (každý pár je 2× v mapě)
  const pairCount = Math.ceil(count / 2);
  const exactCount = Object.values(dupMap).flat().filter(d => d.type === 'exact').length / 2;

  el.style.display = 'block';
  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;
      background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);
      border-radius:10px;margin-bottom:12px;flex-wrap:wrap">
      <span style="font-size:1.1rem">⚠️</span>
      <div style="flex:1;min-width:0">
        <span style="font-size:.84rem;font-weight:600;color:var(--debt)">
          ${pairCount} ${pairCount===1?'podezřelý pár':pairCount<5?'podezřelé páry':'podezřelých párů'}
        </span>
        <span style="font-size:.78rem;color:var(--text3);margin-left:8px">
          ${exactCount > 0 ? `${Math.round(exactCount)} přesných duplikátů · ` : ''}
          Zkontrolujte transakce označené ⚠️
        </span>
      </div>
      <button class="tx-filt-btn ${_dupFilterOn ? 'active' : ''}" id="dupFilterBtn"
        style="${_dupFilterOn ? 'background:rgba(251,191,36,.2);color:var(--debt)' : ''}"
        onclick="toggleDupFilter(this)">
        ⚠️ Zobrazit jen podezřelé
      </button>${vseBtn}
    </div>`;
}

// ══════════════════════════════════════════════════════
//  INLINE BADGE + AKČNÍ TLAČÍTKA (volá buildTxRow)
// ══════════════════════════════════════════════════════
function buildDupBadge(t, dupMap) {
  const dups = dupMap[t.id];
  if (!dups?.length) return '';

  const best = dups[0]; // nejvyšší skóre
  const typeLabels = {
    exact:       { icon: '🔴', label: 'Přesný duplikát',    color: 'var(--expense)' },
    delayed:     { icon: '🟡', label: 'Možný duplikát',     color: 'var(--debt)'    },
    fuzzy_name:  { icon: '🟠', label: 'Podobná transakce',  color: 'var(--debt)'    },
    polozka:     { icon: '🧾', label: 'Položka účtenky',    color: 'var(--debt)'    },
    sablona:     { icon: '🔁', label: 'Platba šablony',     color: 'var(--debt)'    },
    podobna:     { icon: '🟠', label: 'Podobná částka',     color: 'var(--debt)'    },
  };
  const lbl = typeLabels[best.type] || typeLabels.delayed;
  const sem = dupSemafor(best.score);   // v12.93: shoda v % se semaforem

  return `<span class="dup-badge" style="
    display:inline-flex;align-items:center;gap:4px;font-size:.68rem;font-weight:700;
    padding:2px 8px;border-radius:6px;cursor:pointer;
    background:rgba(251,191,36,.15);color:${lbl.color};
    border:1px solid rgba(251,191,36,.3)"
    title="${sem.pct} % – ${sem.slovo}. ${String(best.reason).replace(/"/g, '&quot;')}"
    onclick="event.stopPropagation();openDupDetail('${t.id}')">
    ${sem.ikona} ${lbl.label} · <span style="color:${sem.barva}">${sem.pct} %</span>
  </span>`;
}

function buildDupActions(t, dupMap, ro) {
  const dups = dupMap[t.id];
  if (!dups?.length || ro) return '';

  const best = dups[0];
  return `${typeof dupProtejsekHTML === 'function' ? dupProtejsekHTML(t, dups) : ''}
    <div class="dup-actions" style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px">
      ${/* v12.03 (FIX-488, Milan: „klikl jsem na Smazat duplikát u ruční transakce, upozornění si myslí, že patří k účtence“):
            tlačítka v ŘÁDKU se týkají TOHOTO řádku – „Smazat duplikát“ smaže tenhle, „Zachovat tento“ nechá tenhle
            a smaže druhý. Dřív obráceně (kopie argumentů z okna Detail, kde tlačítka patří ke shodě). */''}
      <button class="btn btn-sm" style="font-size:.7rem;padding:3px 8px;background:rgba(248,113,113,.15);color:var(--expense);border:1px solid rgba(248,113,113,.3)"
        onclick="event.stopPropagation();dupMerge('${best.otherId}','${t.id}')" title="Smazat tuto transakci, druhá zůstane">
        🗑 Smazat duplikát
      </button>
      <button class="btn btn-sm" style="font-size:.7rem;padding:3px 8px;background:rgba(74,222,128,.1);color:var(--income);border:1px solid rgba(74,222,128,.2)"
        onclick="event.stopPropagation();dupMerge('${t.id}','${best.otherId}')" title="Nechat tuto transakci, smazat tu druhou">
        ✅ Zachovat tento
      </button>
      <button class="btn btn-ghost btn-sm" style="font-size:.7rem;padding:3px 8px"
        onclick="event.stopPropagation();dupIgnore('${t.id}','${best.otherId}')">
        👍 Není duplikát
      </button>
    </div>`;
}

//  v12.62 (Milan: „vidím možný duplikát, ale nevidím s čím se duplikuje – chybí druhá transakce?“):
//  přímo v řádku je vidět DRUHÁ transakce páru (název · datum · částka). Když je to část rozdělené
//  platby, řekne to – v seznamu se ukazuje uvnitř své rozdělené platby.
function dupProtejsek(t, dups) {
  const D = typeof getData === 'function' ? getData() : {};
  const vse = D.transactions || [];
  return (dups || []).map(d => {
    const o = vse.find(x => x.id == d.otherId); if (!o) return null;
    const rodic = o.splitId && !o.splitParent ? vse.find(x => x.splitParent && x.splitId === o.splitId) : null;
    return { id: o.id, nazev: o.name || '–', datum: o.date, castka: Math.abs(o.amount || o.amt || 0), rodic: rodic ? (rodic.name || 'rozdělená platba') : '' };
  }).filter(Boolean);
}
function dupProtejsekHTML(t, dups) {
  const p = dupProtejsek(t, dups); if (!p.length) return '';
  const e = typeof escHtml === 'function' ? escHtml : (x => String(x));
  const dat = d => { const x = new Date(String(d) + 'T12:00:00'); return isNaN(x) ? String(d || '') : `${x.getDate()}. ${x.getMonth() + 1}.`; };
  const kc = n => (typeof fmtP === 'function' ? fmtP(n) : String(n)) + ' Kč';
  return p.slice(0, 2).map(x => `<div class="dup-protejsek" style="font-size:.72rem;color:var(--text2);margin-top:4px;cursor:pointer" onclick="event.stopPropagation();openDupDetail('${t.id}')">↔ shoda s: <b style="color:var(--text)">${e(x.nazev)}</b> · ${dat(x.datum)} · ${kc(x.castka)}${x.rodic ? ` <span style="color:var(--text3)">(část platby „${e(x.rodic)}“)</span>` : ''}</div>`).join('')
    + (p.length > 2 ? `<div style="font-size:.68rem;color:var(--text3)">+ další ${p.length - 2} – klepni na štítek</div>` : '');
}
window.dupProtejsek = dupProtejsek;

// ══════════════════════════════════════════════════════
//  DETAIL MODAL – všechny podezřelé páry pro danou tx
// ══════════════════════════════════════════════════════
function openDupDetail(txId) {
  const modal = document.getElementById('modalDupDetail'); if (!modal) return;
  const D = getData();
  const t = (D.transactions||[]).find(x => x.id == txId); if (!t) return;
  const dups = _dupMap[txId] || [];

  const amt = t.amount || t.amt || 0;
  document.getElementById('dupDetailContent').innerHTML = `
    <div style="margin-bottom:14px;padding:10px 12px;background:var(--surface2);border-radius:10px;border:1px solid var(--border)">
      <div style="font-size:.72rem;color:var(--text3);margin-bottom:4px">Vybraná transakce</div>
      <div style="font-weight:700">${t.name||'–'}</div>
      <div style="font-size:.8rem;color:var(--text2)">${fmtP(amt)} Kč · ${t.date}</div>
    </div>
    <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text3);margin-bottom:8px">
      Podezřelé shody (${dups.length})
    </div>
    ${dups.map(dup => {
      const other = (D.transactions||[]).find(x => x.id == dup.otherId);
      if (!other) return '';
      const oAmt = other.amount || other.amt || 0;
      const typeColors = { presun:'var(--expense)', exact:'var(--expense)', delayed:'var(--debt)', fuzzy_name:'var(--debt)', polozka:'var(--debt)', sablona:'var(--debt)', podobna:'var(--debt)' };
      const sem = dupSemafor(dup.score);
      return `<div style="padding:10px 12px;border:1px solid rgba(251,191,36,.25);border-radius:10px;margin-bottom:8px;background:rgba(251,191,36,.04)">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
          <div>
            <div style="font-weight:600;font-size:.86rem">${other.name||'–'}</div>
            <div style="font-size:.76rem;color:var(--text2)">${fmtP(oAmt)} Kč · ${other.date}</div>
            <div style="font-size:.72rem;color:${typeColors[dup.type]||'var(--debt)'};margin-top:3px">ℹ️ ${dup.reason}</div>
          </div>
          <div style="font-size:.78rem;font-weight:700;color:${sem.barva};white-space:nowrap;text-align:right">
            ${sem.ikona} ${sem.pct} %<div style="font-size:.62rem;font-weight:400;color:var(--text3)">${sem.slovo}</div>
          </div>
        </div>
        ${!viewingUid ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm" style="font-size:.72rem;padding:3px 10px;background:rgba(248,113,113,.15);color:var(--expense);border:1px solid rgba(248,113,113,.3)"
            onclick="closeModal('modalDupDetail');dupMerge('${txId}','${dup.otherId}')">
            🗑 Smazat tuto shodu
          </button>
          <button class="btn btn-sm" style="font-size:.72rem;padding:3px 10px;background:rgba(74,222,128,.1);color:var(--income);border:1px solid rgba(74,222,128,.2)"
            onclick="closeModal('modalDupDetail');dupMerge('${dup.otherId}','${txId}')">
            ✅ Zachovat tuto shodu
          </button>
          <button class="btn btn-ghost btn-sm" style="font-size:.72rem;padding:3px 10px"
            onclick="dupIgnore('${txId}','${dup.otherId}');if(!(_dupMap['${txId}']||[]).length)closeModal('modalDupDetail')">
            👍 Není duplikát
          </button>
        </div>` : ''}
      </div>`;
    }).join('')}
  `;
  modal.classList.add('open');
}

// ══════════════════════════════════════════════════════
//  TOAST HELPER (pokud není definován jinde)
// ══════════════════════════════════════════════════════
//  S28 (v12.38, audit bod 23 – Milan: „rozdíly jsou malé, ponech novější verzi“): showToast smazána – platila vždy
//  kopie z nakup.js (načítá se později), tahle se nikdy nespustila.


