// FinanceFlow · v13.30 · report-mesicni.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  S24 (v11.27, TODO-317 F2, Milan): MĚSÍČNÍ REPORT NA SKUTEČNÝCH DATECH
//  cesta: Report (🗂️) → „📄 Měsíční report"   (matice kategorií = druhá záložka)
//  Design ze schváleného návrhu report-nahled-v4 (ADR-182): bílý papír A4,
//  IBCS notace, nadpis grafu = sdělení. Free: 2 strany, Premium: 4 strany.
//  Postřehy a doporučení počítají pravidla; v Premium je od v11.47 (F3) nahradí AI texty
//  z workeru /report-ai – jen když projdou kontrolou čísel (viz AI VRSTVA REPORTU níže).
//  Všechna čísla z jednoho objektu `rd` (mesReportData) – sedí na sebe.
// ══════════════════════════════════════════════════════

const RP_KARTY_BARVY = { bydleni:'#0072B2', jidlo:'#E69F00', doprava:'#56B4E9', nakupy:'#CC79A7', zabava:'#009E73', predplatne:'#8C6BB1', ostatni:'#A0A7B4' };
const RP_MES = ['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
const RP_MES2 = ['led','úno','bře','dub','kvě','čvn','čvc','srp','zář','říj','lis','pro'];
const RP_MES6 = ['lednu','únoru','březnu','dubnu','květnu','červnu','červenci','srpnu','září','říjnu','listopadu','prosinci'];
const _rpE = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const _rpKc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
const _rpKcz = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('cs-CZ') + ' Kč';
const _rpPct = (a, b) => b ? (a - b) / b * 100 : 0;
const _rpP0 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' %';
const _rpP1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',') + ' %';
const _rpT = v => (Math.round(v / 100) / 10).toLocaleString('cs-CZ') + ' tis.';
const _rpMinus = (m, y, k) => { let mm = m - k, yy = y; while (mm < 0) { mm += 12; yy--; } return [mm, yy]; };

// ── DATA ────────────────────────────────────────────────────────────
function mesReportData(D, m, y) {
  D = D || getData();
  const tx = getTx(m, y, D);
  const inc = incSum(tx, D), vyd = expSum(tx, D), bil = inc - vyd;
  const mesic = (k) => { const [mm, yy] = _rpMinus(m, y, k); const t = getTx(mm, yy, D); return { m: mm, y: yy, tx: t, p: incSum(t, D), v: expSum(t, D) }; };
  const pm = mesic(1), a3 = [1, 2, 3].map(mesic);
  const avg = { p: a3.reduce((a, x) => a + x.p, 0) / 3, v: a3.reduce((a, x) => a + x.v, 0) / 3 };
  const ly = (() => { const t = getTx(m, y - 1, D); return { p: incSum(t, D), v: expSum(t, D) }; })();
  const rok = []; for (let k = 11; k >= 0; k--) { const x = mesic(k); rok.push({ l: RP_MES2[x.m], p: x.p, v: x.v }); }
  // skupiny (karty Reportu, účtenky po položkách)
  const sk0 = (typeof reportKartySoucty === 'function') ? reportKartySoucty(tx, D) : {};
  const skMM = (typeof reportKartySoucty === 'function') ? reportKartySoucty(pm.tx, D) : {};
  const skA = a3.map(x => (typeof reportKartySoucty === 'function') ? reportKartySoucty(x.tx, D) : {});
  const karty = (typeof REPORT_KARTY !== 'undefined' ? REPORT_KARTY : []).map(k => ({
    id: k.id, n: k.n, c: RP_KARTY_BARVY[k.id] || '#A0A7B4',
    v: (sk0[k.id] || {}).celkem || 0, mm: (skMM[k.id] || {}).celkem || 0,
    avg: skA.reduce((a, s) => a + ((s[k.id] || {}).celkem || 0), 0) / 3,
    top: Object.entries((sk0[k.id] || {}).kat || {}).sort((a, b) => b[1] - a[1]).slice(0, 2),
  })).filter(k => k.v > 0 || k.mm > 0 || k.avg > 0);
  // příjmy podle kategorie
  const pk = {}; tx.filter(t => t.type === 'income' && !t.isBalancing && !t.splitParent && !isTransferTx(t)).forEach(t => {
    const c = (D.categories || []).find(x => x.id === (t.catId || t.category)); const n = c ? c.name : 'Ostatní';
    pk[n] = (pk[n] || 0) + txCZK(t, D); });
  const prijmy = Object.entries(pk).sort((a, b) => b[1] - a[1]);
  // den po dni
  const dni = new Date(y, m + 1, 0).getDate(), dV = Array(dni).fill(0), dP = Array(dni).fill(0);
  tx.forEach(t => { if (t.isBalancing || t.splitParent || isTransferTx(t)) return; const d = new Date(t.date).getDate() - 1; if (d < 0 || d >= dni) return;
    if (t.type === 'expense') dV[d] += txCZK(t, D); else if (t.type === 'income') dP[d] += txCZK(t, D); });
  const kumNet = []; dV.reduce((a, v, i) => (kumNet[i] = a + dP[i] - v), 0);
  // S25: ZŮSTATEK všech peněženek na konci každého dne (Kč) – místo pohybu peněz, když má uživatel peněženky
  let zust = null;
  try {
    const ws = typeof getWallets === 'function' ? getWallets(D) : [];
    if (ws.length && typeof walletBalanceAt === 'function') {
      const mm = String(m + 1).padStart(2, '0');
      zust = Array.from({ length: dni }, (_, i) => { const den = `${y}-${mm}-${String(i + 1).padStart(2, '0')}`;
        return ws.reduce((a, w) => { const b = walletBalanceAt(w.id, D, den); return a + (typeof toCZK === 'function' ? toCZK(b, w.currency || 'CZK') : b); }, 0); });
    }
  } catch (e) { zust = null; }
  // rozpočty (limit finančního zdraví)
  //  S28 (v12.31, audit bod 6): limit stejně jako Finanční zdraví a skóre – % ze ZÁKLADU PŘÍJMU (váhy stability),
  //  ne z prostého průměru všech příjmů. Základ ke zvolenému měsíci reportu.
  const _zaklad = typeof computeBaseIncome === 'function' ? computeBaseIncome(D, m, y) : avg.p;
  const _lim = c => typeof catLimitVydaju === 'function' ? catLimitVydaju(c, _zaklad)
    : (c.healthAmt > 0 ? (c.healthPct > 0 ? Math.min(c.healthAmt, c.healthPct / 100 * _zaklad) : c.healthAmt) : c.healthPct / 100 * _zaklad);
  const rozp = (D.categories || []).filter(c => (c.type === 'expense' || c.type === 'both') && (c.healthAmt > 0 || c.healthPct > 0)).map(c => {
    const lim = _lim(c);
    const v = tx.filter(t => t.type === 'expense' && (t.catId || t.category) === c.id && !t.isBalancing && !t.splitParent && !isTransferTx(t)).reduce((a, t) => a + txCZK(t, D), 0);
    return { n: c.name, ikona: c.icon || '', c: c.color || '#1E293B', lim, v };
  }).filter(r => r.lim > 0).sort((a, b) => (b.v / b.lim) - (a.v / a.lim)).slice(0, 6);
  // největší výdaje
  const nejvetsi = tx.filter(t => t.type === 'expense' && !t.isBalancing && !t.splitParent && !isTransferTx(t))
    .map(t => { const c = (D.categories || []).find(x => x.id === (t.catId || t.category)); return { d: t.date, n: t.name || (c && c.name) || 'Výdaj', k: c ? c.name : '', v: txCZK(t, D) }; })
    .sort((a, b) => b.v - a.v).slice(0, 5);
  // pravidelné platby (šablony) + příští měsíc
  //  S28 (v12.36, audit bod 7): výskyty a částky šablon STEJNĚ jako Budoucí platby a Příští měsíc –
  //  budouciGetOccurrences (frekvence + první splatnost) a sablonaCastka (rozpis záloh z měřidla).
  //  Dřív „Příští měsíc“ v reportu bral jen MĚSÍČNÍ šablony (roční pojistka 9 000 Kč 15. 11. chyběla, obrazovka
  //  Příští měsíc ji měla) a všude pevnou částku šablony místo zálohy platné v daném měsíci.
  const sab = (D.sablony || []).filter(s => s && !s.paused && (!s.endDate || new Date(s.endDate) >= new Date(y, m, 1)));
  const fN = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, quarterly: 1 / 3, halfyearly: 1 / 6, yearly: 1 / 12, once: 0 };
  const _iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const _kc = (s, d) => (typeof sablonaCastka === 'function' ? sablonaCastka(s, _iso(d)) : s.amount) || 0;
  const _vyskyty = (s, od, dO) => {
    const f = s.freq || 'monthly';
    if (s.endDate && new Date(s.endDate) < od) return [];
    if (f === 'once') {
      const x = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s.onceDate || '')); if (!x || s.done) return [];
      const d = new Date(+x[1], +x[2] - 1, +x[3]); return d >= od && d <= dO ? [d] : [];
    }
    if (typeof budouciGetOccurrences !== 'function')
      return f === 'monthly' ? [new Date(od.getFullYear(), od.getMonth(), Math.min(s.den || 1, new Date(od.getFullYear(), od.getMonth() + 1, 0).getDate()))] : [];
    return budouciGetOccurrences(f, s.den || 1, new Date(od.getTime() - 86400000), dO, s.prvni)
      .filter(d => d >= od && d <= dO && (!s.endDate || d <= new Date(s.endDate)));
  };
  const _konecM = new Date(y, m + 1, 0);
  const pravidelne = sab.filter(s => s.type !== 'income' && (s.freq || 'monthly') !== 'once')
    .map(s => { const v = _kc(s, _konecM); return { n: s.name || 'Platba', v, mes: v * (fN[s.freq || 'monthly'] ?? 1), den: s.den || 1, freq: s.freq || 'monthly' }; })
    .sort((a, b) => b.mes - a.mes);
  const [nm, ny] = [m === 11 ? 0 : m + 1, m === 11 ? y + 1 : y];
  const _odN = new Date(ny, nm, 1), _doN = new Date(ny, nm + 1, 0);
  const pristi = [];
  sab.forEach(s => _vyskyty(s, _odN, _doN).forEach(d => pristi.push({ d: d.getDate(), n: s.name || '', v: (s.type === 'income' ? 1 : -1) * _kc(s, d),
    freq: s.freq || 'monthly', typ: s.type || 'expense' })));
  pristi.sort((a, b) => a.d - b.d);
  // skóre
  let skore = null, skoreMM = null;
  try { const sc = computeFinancialScore(D, m, y); const z = scoreZobrazeni(sc); skore = { tot: z.tot, max: z.max, comps: sc.components, grade: sc.grade };
        const sp = computeFinancialScore(D, pm.m, pm.y); skoreMM = scoreZobrazeni(sp).tot; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportData');}
  // peněženky dnes, dluhy, cíle
  //  S28 (v12.14, FIX-495): b = zůstatek v MĚNĚ peněženky, bk = v Kč (součty a AI podklady sčítaly
  //  eura s korunami: 100 € + 10 000 Kč = „10 100 Kč“).
  const penezenky = (typeof getWallets === 'function' ? getWallets(D) : []).map(w => { let b = 0; try { b = computeWalletBalance(w.id, D); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportData');}
    const cur = w.currency || 'CZK'; return { n: w.name, b, cur, bk: cur !== 'CZK' && typeof toCZK === 'function' ? toCZK(b, cur) : b }; });
  //  S28 (v12.31, audit bod 8): splátka přes sdílený výpočet (rozpis splátek, týdenní frekvence) – dřív jen
  //  d.payment, takže půjčka se splátkami v rozpisu měla v Reportu i AI shrnutí 0 Kč (skóre počítalo 4 500 Kč).
  const _mesR = `${y}-${String(m + 1).padStart(2, '0')}`;
  const dluhy = (D.debts || []).filter(d => (d.remaining || 0) > 0).map(d => ({ n: d.name || d.creditor || 'Půjčka', zb: d.remaining || 0, puv: d.total || d.remaining || 0,
    spl: typeof debtMesicniSplatka === 'function' ? debtMesicniSplatka(d, _mesR) : (d.payment || 0), urok: d.interest || 0 }));
  const cile = (D.wishes || []).filter(w => w && !w.done && (w.price || w.target)).map(w => ({ n: w.name || 'Cíl', ma: w.savedAmount || 0, cil: w.price || w.target })).slice(0, 3);
  // účtenky
  const pref = `${y}-${String(m + 1).padStart(2, '0')}`;
  const ucty = (D.receipts || []).filter(r => (r.date || '').startsWith(pref));
  const polozky = ucty.flatMap(r => (r.items || []).map(it => Object.assign({}, it, { date: r.date, store: r.store })));
  const vsePol = (D.receipts || []).flatMap(r => (r.items || []).map(it => Object.assign({}, it, { date: r.date, store: r.store })));
  let ucet = null;
  if (polozky.length) {
    const ut = typeof taxUtrataPodkategorie === 'function' ? taxUtrataPodkategorie(polozky, D) : null;
    let infl = null, inflPod = [];
    try { const col = _inflCollect(); const c = _inflCompute(col.obs); infl = c.yoy != null ? { v: c.yoy, typ: 'meziročně' } : (c.firstLast != null ? { v: c.firstLast, typ: 'od první ceny' } : null); inflPod = _inflPodlePodkategorii(col.obs).slice(0, 6); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportData');}
    const ceny = typeof taxCenyVyvoj === 'function' ? taxCenyVyvoj(vsePol, D).polozky.filter(p => p.zmena != null).slice(0, 6) : [];
    const shr = typeof taxShrinkflace === 'function' ? taxShrinkflace(vsePol, D) : [];
    const ob = {}; ucty.forEach(r => { ob[r.store || 'Ostatní'] = (ob[r.store || 'Ostatní'] || 0) + (parseFloat(r.total) || 0); });
    const obS = Object.values(ob).reduce((a, b) => a + b, 0) || 1;
    ucet = { n: ucty.length, celkem: ut ? ut.celkem : 0, ut, infl, inflPod, ceny, shr,
      obchody: Object.entries(ob).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => [n, Math.round(v / obS * 100)]) };
    //  v12.07 (Milan: „Report 2 – trend od začátku roku, max 12 měsíců“): obchody měsíce + trend od ledna
    try { if (typeof obchodyReportData === 'function') ucet.obch = obchodyReportData(D, m, y); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportData');}
    //  v12.12 (Milan: „porovnání s minulým měsícem + 3 největší celkové nákupy a 3 nejmenší (obchody)“)
    try { ucet.nakupy = rpReportNakupy(D, m, y); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportData');}
  }
  // výhled příštího měsíce (pravidla): příjmy ze šablon / průměr, výdaje průměr 3M, pásmo = výkyv 6 měsíců
  const v6 = rok.slice(-6).map(x => x.v), mean6 = v6.reduce((a, b) => a + b, 0) / 6;
  const sd = Math.sqrt(v6.reduce((a, b) => a + (b - mean6) ** 2, 0) / 6);
  //  v12.36: měsíční šablony příjmů jdou přes strop proti dvojímu započtení, čtvrtletní / roční příjem šablony
  //  (prémie, dividenda) se přičte navíc – v průměru 3 měsíců obvykle není.
  const sabPrijMes = pristi.filter(x => x.v > 0 && x.freq === 'monthly').reduce((a, x) => a + x.v, 0);
  const sabPrijJine = pristi.filter(x => x.v > 0 && x.freq !== 'monthly').reduce((a, x) => a + x.v, 0);
  const sabPrij = sabPrijMes;
  //  S28 (v12.31, audit bod 4): příjmy příštího měsíce = šablony příjmů + průměr OSTATNÍCH příjmů.
  //  Dřív: jakmile existovala aspoň jedna šablona příjmu, výhled vzal JEN šablony a průměr zahodil –
  //  výplata 40 000 Kč bez šablony + šablona podnájmu 2 000 Kč → výhled příjmů 2 000 Kč, bilance hluboko
  //  v mínusu (i v AI shrnutí). Teď se z průměru 3 měsíců vynechají jen příjmy, které šablona pokrývá
  //  (stejný název nebo kategorie jako aktivní měsíční šablona příjmu, nebo zápis „Auto-šablona“), a šablony se
  //  přičtou. Pojistka proti dvojímu započtení (příjem bez názvu / z importu banky se šabloně nepřiřadí):
  //  výhled nikdy nepřesáhne větší z (průměr všech příjmů, šablony) – šablona tak buď doplní jiné příjmy,
  //  nebo nahradí příjem, který už v průměru je.
  const _sabPrij = sab.filter(s => s.type === 'income' && (s.freq || 'monthly') === 'monthly');
  const _sabPrijNazvy = new Set(sab.filter(s => s.type === 'income').map(s => String(s.name || '').trim().toLowerCase()).filter(Boolean));
  const _sabPrijKat = new Set(_sabPrij.map(s => s.catId).filter(Boolean));
  const _zeSablony = t => t && t.type === 'income' && (_sabPrijNazvy.has(String(t.name || '').trim().toLowerCase())
    || _sabPrijKat.has(t.catId || t.category) || /Auto-šablona/.test(String(t.note || '')));
  //  v12.34 (Milan: „jednorázové prodeje ani cashbacky se do průměru výplaty nebo příjmu nepočítají – má to být
  //  definováno v kartě: jednorázový typ, váha 0 %“): ostatní příjmy se váží VÁHOU STABILITY jejich kategorie
  //  (stejně jako základ příjmu, ADR-044) – prodej auta ani cashback s váhou 0 výhled nezvednou. Když žádná
  //  kategorie váhu nemá, platí prostý průměr (jako u základu příjmu).
  const _cats = D.categories || [];
  const _vahy = typeof catVahaPrijmu === 'function' && _cats.some(c => (c.type === 'income' || c.type === 'both') && catVahaPrijmu(c) > 0);
  const _vaha = t => { if (!_vahy) return 1; const c = _cats.find(x => x.id === (t.catId || t.category)); return catVahaPrijmu(c); };
  const avgPBezSab = a3.reduce((a, x) => a + x.tx.filter(t => t.type === 'income' && !t.isBalancing && !t.splitParent
    && !(typeof isTransferTx === 'function' && isTransferTx(t)) && !_zeSablony(t)).reduce((b, t) => b + txCZK(t, D) * _vaha(t), 0), 0) / 3;
  const _fcSoucet = sabPrij + avgPBezSab, _fcStrop = Math.max(avg.p, sabPrij);
  //  v12.36 (audit bod 7): výdaje = vážený průměr BEZ plateb čtvrtletních / ročních / jednorázových šablon
  //  + jejich skutečné výskyty v příštím měsíci (roční pojistka v listopadu se do výhledu listopadu přičte,
  //  v ostatních měsících se do průměru nerozpustí).
  const _neMes = new Set(sab.filter(s => s.type !== 'income' && s.type !== 'transfer' && (s.freq || 'monthly') !== 'monthly' && (s.freq || 'monthly') !== 'weekly' && (s.freq || 'monthly') !== 'biweekly')
    .map(s => String(s.name || '').trim().toLowerCase()).filter(Boolean));
  const _bezNeMes = list => _neMes.size ? list.filter(t => !(t.type === 'expense' && _neMes.has(String(t.name || '').trim().toLowerCase()))) : list;
  const _vydB = expSum(_bezNeMes(tx), D), _avgVB = a3.reduce((a, x) => a + expSum(_bezNeMes(x.tx), D), 0) / 3;
  const vNeMes = pristi.filter(x => x.v < 0 && x.typ !== 'transfer' && x.freq !== 'monthly' && x.freq !== 'weekly' && x.freq !== 'biweekly').reduce((a, x) => a - x.v, 0);
  const fcP = Math.min(_fcSoucet, _fcStrop) + sabPrijJine, fcV = (_vydB + _avgVB * 2) / 3 + vNeMes;
  //  v12.51 (Milan): tabulka Predikce × skutečnost po kategoriích – Report ji přebírá z Deníku (jeden zdroj).
  let pred = null;
  try { if (typeof denikPredikceTabulka === 'function') pred = denikPredikceTabulka(D, m, y); } catch (e) { pred = null; }
  return { m, y, nm, ny, inc, vyd, bil, mira: inc ? bil / inc * 100 : 0, pm, avg, ly, rok, karty, prijmy, dni, dV, dP, kumNet, zust,
    rozp, nejvetsi, pravidelne, pristi, skore, skoreMM, penezenky, dluhy, cile, ucet, pred,
    fc: { p: fcP, v: fcV, b: fcP - fcV, pasmo: Math.max(sd, fcV * 0.05), pSab: sabPrij, pOst: avgPBezSab, pStrop: _fcSoucet > _fcStrop, pJine: sabPrijJine, vNeMes }, txN: tx.length };
}
window.mesReportData = mesReportData;

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.47, TODO-317 F3): AI VRSTVA REPORTU
//  Podklady = jen předpočítaná čísla a názvy skupin/kategorií (žádné transakce,
//  jména lidí ani e-mail). Worker /report-ai napíše shrnutí, hodnocení, postřehy,
//  doporučení a komentář k výhledu a OVĚŘÍ, že každé číslo v textu je v podkladech.
//  Uloženo v users/{uid}/reportAI/{RRRR-MM} s otiskem podkladů → bez změny dat se
//  znovu negeneruje. Uzavřený měsíc se napíše sám, běžící jen na tlačítko (data se denně mění).
// ══════════════════════════════════════════════════════════════════════
const _rpR = v => Math.round(v || 0), _rpR100 = v => Math.round((v || 0) / 100) * 100;
function mesReportAIPodklady(rd) {
  const dnes = new Date(), probiha = rd.y === dnes.getFullYear() && rd.m === dnes.getMonth();
  const mira = (p, v) => p ? _rpR((p - v) / p * 100) : 0;
  const drobne = rd.pravidelne.filter(x => x.mes > 0 && x.mes < 1500), drobneM = drobne.reduce((a, x) => a + x.mes, 0);
  const pravM = rd.pravidelne.reduce((a, x) => a + x.mes, 0);
  const dluhZb = rd.dluhy.reduce((a, d) => a + d.zb, 0), dluhSpl = rd.dluhy.reduce((a, d) => a + (d.spl || 0), 0);
  const penez = rd.penezenky.reduce((a, w) => a + (w.bk != null ? w.bk : w.b), 0);   // FIX-495: v Kč
  const u = rd.ucet;
  return {
    obdobi: { mesic: RP_MES[rd.m], rok: rd.y, dalsiMesic: RP_MES[rd.nm], probiha, ...(probiha ? { den: dnes.getDate(), dnuVMesici: rd.dni } : {}) },
    souhrn: { prijmy: _rpR(rd.inc), vydaje: _rpR(rd.vyd), bilance: _rpR(rd.bil), miraUsporPct: _rpR(rd.mira), pocetTransakci: rd.txN },
    minulyMesic: { prijmy: _rpR(rd.pm.p), vydaje: _rpR(rd.pm.v), bilance: _rpR(rd.pm.p - rd.pm.v), miraUsporPct: mira(rd.pm.p, rd.pm.v) },
    prumer3Mesice: { prijmy: _rpR(rd.avg.p), vydaje: _rpR(rd.avg.v), bilance: _rpR(rd.avg.p - rd.avg.v), miraUsporPct: mira(rd.avg.p, rd.avg.v) },
    loni: { prijmy: _rpR(rd.ly.p), vydaje: _rpR(rd.ly.v) },
    rozdily: { vydajeProtiMinulemu: _rpR(rd.vyd - rd.pm.v), vydajeProtiPrumeru: _rpR(rd.vyd - rd.avg.v), bilanceProtiMinulemu: _rpR(rd.bil - (rd.pm.p - rd.pm.v)) },
    skupinyVydaju: rd.karty.map(k => ({ nazev: k.n, utrata: _rpR(k.v), minulyMesic: _rpR(k.mm), prumer3Mesice: _rpR(k.avg),
      rozdilProtiPrumeru: _rpR(k.v - k.avg), podilPct: rd.vyd ? _rpR(k.v / rd.vyd * 100) : 0,
      nejvic: (k.top || []).map(t => ({ kategorie: t[0], utrata: _rpR(t[1]) })) })),
    prijmyPodleKategorie: rd.prijmy.slice(0, 4).map(([n, v]) => ({ kategorie: n, castka: _rpR(v) })),
    rozpocty: rd.rozp.map(r => ({ kategorie: r.n, utrata: _rpR(r.v), limit: _rpR(r.lim), cerpaniPct: r.lim ? _rpR(r.v / r.lim * 100) : 0,
      ...(r.v > r.lim ? { prekrocenoO: _rpR(r.v - r.lim) } : { zbyva: _rpR(r.lim - r.v) }) })),
    nejvetsiVydaje: rd.nejvetsi.map(r => ({ kategorie: r.k || 'jiné', castka: _rpR(r.v) })),
    pravidelnePlatby: { pocet: rd.pravidelne.length, mesicne: _rpR(pravM), rocne: _rpR(pravM * 12),
      drobne: drobne.slice(0, 5).map(x => ({ nazev: x.n, mesicne: _rpR(x.mes) })), drobneMesicne: _rpR(drobneM), drobneRocne: _rpR(drobneM * 12) },
    ...(rd.bil > 1000 ? { prebytek: { mesicne: _rpR(rd.bil), polovina: _rpR100(rd.bil / 2), polovinaRocne: _rpR100(rd.bil / 2) * 12 } } : {}),
    skore: rd.skore ? { body: rd.skore.tot, max: rd.skore.max, znamka: (rd.skore.grade && rd.skore.grade.label) || '', minulyMesic: rd.skoreMM } : null,
    penezenkyCelkem: _rpR(penez), rezervaMesicu: rd.avg.v > 0 ? Math.round(penez / rd.avg.v * 10) / 10 : null,
    dluhy: rd.dluhy.length ? { pocet: rd.dluhy.length, zbyva: _rpR(dluhZb), splatkyMesicne: _rpR(dluhSpl),
      nejvyssiUrokPct: Math.max(0, ...rd.dluhy.map(d => d.urok || 0)) } : null,
    cile: rd.cile.map(c => ({ nazev: c.n, nasporeno: _rpR(c.ma), cil: _rpR(c.cil), splnenoPct: c.cil ? _rpR(c.ma / c.cil * 100) : 0 })),
    uctenky: u ? { pocet: u.n, utrataZUctenek: _rpR(u.celkem),
      osobniInflacePct: u.infl ? Math.round(u.infl.v * 10) / 10 : null, inflaceTyp: u.infl ? u.infl.typ : null,
      nejvicZdrazuje: (u.inflPod || []).slice(0, 3).map(x => ({ skupina: x.pod && x.pod.nazev, zmenaPct: Math.round((x.zmena || 0) * 10) / 10 })),
      vyrobkySeZmenouCeny: (u.ceny || []).slice(0, 4).map(x => ({ vyrobek: x.nazev, zmenaPct: x.zmena })),
      skryteZdrazeni: (u.shr || []).length } : null,
    vyhledPristiMesic: { prijmy: _rpR(rd.fc.p), vydaje: _rpR(rd.fc.v), bilance: _rpR(rd.fc.b), bilanceOd: _rpR(rd.fc.b - rd.fc.pasmo), bilanceDo: _rpR(rd.fc.b + rd.fc.pasmo) },
  };
}
window.mesReportAIPodklady = mesReportAIPodklady;

//  Stejný otisk jako ve workeru (SHA-256 z JSON podkladů, prvních 16 znaků).
async function mesReportAIOtisk(data) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
const _rpAI = {};        // RRRR-MM → { json, ai } – jen když AI patří přesně k těmto podkladům
const _rpAIStav = {};    // RRRR-MM → { stav: 'nacitam'|'pise'|'chyba'|'zastarale'|'nic', text, kdy }
const _rpYm = (m, y) => `${y}-${String(m + 1).padStart(2, '0')}`;
function mesReportAIPro(rd) {
  const e = _rpAI[_rpYm(rd.m, rd.y)];
  return e && e.json === JSON.stringify(mesReportAIPodklady(rd)) ? e.ai : null;
}
//  Zajistí AI k reportu: paměť → uložený výsledek (Firebase) → případně vygeneruje.
//  generovat: true = zavolej worker, když uložené chybí nebo nesedí. Vrací ai nebo null.
async function mesReportAIZajisti(rd, generovat, znovu) {
  const ym = _rpYm(rd.m, rd.y), data = mesReportAIPodklady(rd), json = JSON.stringify(data);
  if (!znovu && _rpAI[ym] && _rpAI[ym].json === json) return _rpAI[ym].ai;
  const u = window._currentUser;
  if (!u || !u.getIdToken || u.uid === 'local') return null;
  const otisk = await mesReportAIOtisk(data);
  let ulozeny = null;
  try { if (window._db && window._get && window._ref) { const sn = await window._get(window._ref(window._db, `users/${u.uid}/reportAI/${ym}`)); ulozeny = sn.exists() ? sn.val() : null; } } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'report-mesicni:mesReportAIZajisti');}
  if (!znovu && ulozeny && ulozeny.otisk === otisk) { _rpAI[ym] = { json, ai: ulozeny }; return ulozeny; }
  if (!generovat) { if (!(_rpAIStav[ym] && _rpAIStav[ym].stav === 'chyba')) _rpAIStav[ym] = ulozeny ? { stav: 'zastarale', kdy: ulozeny.kdy } : { stav: 'nic' }; return null; }
  _rpAIStav[ym] = { stav: 'pise' };
  const wu = (typeof WORKER_URL !== 'undefined' && WORKER_URL) || 'https://misty-limit-0523.bc-milda.workers.dev';
  const r = await fetch(`${wu}/report-ai`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + await u.getIdToken() },
    body: JSON.stringify({ mesic: ym, data, znovu: !!znovu }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ai) { _rpAIStav[ym] = { stav: 'chyba', text: d.error || ('HTTP ' + r.status) }; return null; }
  _rpAI[ym] = { json, ai: d.ai }; _rpAIStav[ym] = { stav: 'hotovo', kdy: d.ai.kdy };
  return d.ai;
}
window.mesReportAIZajisti = mesReportAIZajisti;

// ── SVG helpery ─────────────────────────────────────────────────────
//  S26 (v11.69, Milan: „karty s grafem nejsou dobré, šedé písmo je špatně čitelné"):
//  místo čárového sparklinu MINI SLOUPCE za 6 měsíců s popisky měsíců (HTML, ne SVG –
//  písmo má pak skutečnou velikost v bodech a nezmenšuje se se šířkou karty).
//  Tento měsíc barevně, minulost šedě; u bilance sloupce nad i pod nulou.
function _rpMini(vals, lbls, col, colNeg) {
  if (!vals || vals.length < 2) return '';
  const mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), r = (mx - mn) || 1, z = (0 - mn) / r * 100;
  return `<div class="mini">${vals.map((v, i) => { const last = i === vals.length - 1, h = Math.abs(v) / r * 100, b = v >= 0 ? z : z - h;
    return `<div class="mc${last ? ' cur' : ''}"><div class="mb">${mn < 0 ? `<i class="z" style="bottom:${z.toFixed(1)}%"></i>` : ''}<i style="bottom:${b.toFixed(1)}%;height:${Math.max(v ? 2 : 0, h).toFixed(1)}%;background:${last ? (v < 0 && colNeg ? colNeg : col) : (v < 0 && colNeg ? '#F1C9B8' : '#CBD5E1')}"></i></div><span>${_rpE(lbls[i] || '')}</span></div>`; }).join('')}</div>`;
}
function _rpKruh(tot, max, d) {
  const p = max ? Math.max(0, Math.min(1, tot / max)) : 0, r = 15.5, o = 2 * Math.PI * r;
  const col = p >= .66 ? '#16A34A' : p >= .4 ? '#B7791F' : '#C8501E';
  return `<svg width="${d}mm" height="${d}mm" viewBox="0 0 40 40" style="flex-shrink:0"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#E7ECF2" stroke-width="5"/>`
    + `<circle cx="20" cy="20" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(o * p).toFixed(2)} ${o.toFixed(2)}" transform="rotate(-90 20 20)"/>`
    + '</svg>';
}
//  Kalendář útraty: týdny pod sebou (Po–Ne), čím tmavší, tím víc. kompakt = menší buňky (Premium str. 1).
function _rpKal(rd, kompakt) {
  const mx = Math.max(1, ...rd.dV), prvni = (new Date(rd.y, rd.m, 1).getDay() + 6) % 7;
  const bunky = Array(prvni).fill('<div class="e"></div>').concat(rd.dV.map((v, i) => { const a = v ? Math.min(1, v / mx) : 0;
    return `<div style="background:${v ? `rgba(234,88,12,${(0.1 + a * 0.78).toFixed(2)})` : '#F7F9FC'};color:${a > .5 ? '#fff' : '#1F2937'}"><b>${i + 1}</b><span>${v ? (v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + 'k' : Math.round(v)) : ''}</span></div>`; }));
  return `<div class="kal${kompakt ? ' k' : ''}">${['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map(d => `<div class="h">${d}</div>`).join('')}${bunky.join('')}</div>`;
}
function _rpKalSouhrn(rd) {
  const v = rd.dV, mx = Math.max(...v), dny = v.filter(x => x > 0).length;
  return mx > 0 ? `Nejvíc ${v.indexOf(mx) + 1}. den (${_rpKc(mx)}) · bez útraty ${v.length - dny} ${v.length - dny === 1 ? 'den' : v.length - dny >= 2 && v.length - dny <= 4 ? 'dny' : 'dní'} · průměr ${_rpKc(rd.vyd / v.length)} na den` : 'Žádná útrata';
}
//  Logo jako ikona appky: tmavý čtverec, zelené F a sloupečky.
const RP_LOGO = '<svg width="6.4mm" height="6.4mm" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#15171C"/><rect x="10" y="10" width="7" height="28" rx="3.5" fill="#4ADE80"/><rect x="10" y="10" width="22" height="7" rx="3.5" fill="#4ADE80"/><rect x="10" y="21.5" width="16" height="6.5" rx="3.2" fill="#4ADE80"/><rect x="21" y="32" width="4.5" height="6" rx="2" fill="#4ADE80"/><rect x="28" y="27.5" width="4.5" height="10.5" rx="2" fill="#4ADE80"/><rect x="35" y="22" width="4.5" height="16" rx="2" fill="#60A5FA"/></svg>';
const RP_FONTY = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&family=Syne:wght@800&display=swap';
function _rpTrend(rok) {
  const t = rok.slice(-6), W = 470, H = 170, P = [46, 8, 22, 24], mx = Math.max(1, ...t.map(x => Math.max(x.p, x.v))) * 1.08, bw = (W - P[0] - P[1]) / t.length;
  const Y = v => P[2] + (1 - v / mx) * (H - P[2] - P[3]);
  let s = [0, mx / 2.16, mx / 1.08].map(v => `<line x1="${P[0]}" x2="${W - P[1]}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EEF1F5"/><text x="${P[0] - 4}" y="${Y(v) + 3}" font-size="9.8" text-anchor="end" fill="#5F6B7A">${_rpT(v)}</text>`).join('');
  t.forEach((x, i) => { const last = i === t.length - 1, x0 = P[0] + i * bw + bw * .18, w = bw * .3, b = x.p - x.v;
    s += `<rect x="${x0}" y="${Y(x.p)}" width="${w}" height="${Y(0) - Y(x.p)}" fill="${last ? '#1E293B' : '#CBD5E1'}"/>`
      + `<rect x="${x0 + w + 2}" y="${Y(x.v)}" width="${w}" height="${Y(0) - Y(x.v)}" fill="${last ? '#1E293B' : '#CBD5E1'}" opacity=".55"/>`
      + `<text x="${x0 + w + 1}" y="${H - 10}" font-size="9.8" text-anchor="middle" fill="${last ? '#0F172A' : '#5F6B7A'}" font-weight="${last ? 600 : 400}">${x.l}</text>`
      + (x.p || x.v ? `<text x="${x0 + w + 1}" y="${Y(Math.max(x.p, x.v)) - 5}" font-size="9.2" text-anchor="middle" fill="${b >= 0 ? '#0F8C6E' : '#C8501E'}">${_rpKcz(b).replace(' Kč', '')}</text>` : ''); });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
function _rpKum(rd) {
  const W = 330, H = 150, P = [34, 8, 10, 20], a = rd.kumNet, n = a.length, mn = Math.min(0, ...a), mx = Math.max(1, ...a) * 1.08;
  const X = i => P[0] + i / (n - 1) * (W - P[0] - P[1]), Y = v => P[2] + (mx - v) / (mx - mn) * (H - P[2] - P[3]);
  const iMin = a.indexOf(Math.min(...a));
  let s = `<line x1="${P[0]}" x2="${W - P[1]}" y1="${Y(0)}" y2="${Y(0)}" stroke="#94A3B8"/>`;
  s += `<polyline fill="none" stroke="#0F172A" stroke-width="1.8" points="${a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  s += `<circle cx="${X(iMin)}" cy="${Y(a[iMin])}" r="2.6" fill="#B7791F"/><text x="${X(iMin) + 4}" y="${Y(a[iMin]) - 5}" font-size="9.2" fill="#B7791F">${iMin + 1}. den ${_rpKcz(a[iMin])}</text>`;
  s += `<text x="${X(n - 1)}" y="${Y(a[n - 1]) - 6}" font-size="9.8" text-anchor="end" font-weight="600">${_rpKcz(a[n - 1])}</text>`;
  [1, 10, 20, n].forEach(d => s += `<text x="${X(d - 1)}" y="${H - 6}" font-size="9.3" text-anchor="middle" fill="#5F6B7A">${d}.</text>`);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
//  S25: zůstatek všech peněženek den po dni (absolutní hodnota, ne kumulovaný pohyb)
function _rpZust(rd, H = 150) {
  const W = 330, P = [54, 8, 10, 20], a = rd.zust, n = a.length;
  let mn = Math.min(...a), mx = Math.max(...a); const pad = (mx - mn) * 0.12 || Math.abs(mx) * 0.05 || 1; mn -= pad; mx += pad;
  const X = i => P[0] + i / Math.max(1, n - 1) * (W - P[0] - P[1]), Y = v => P[2] + (mx - v) / (mx - mn) * (H - P[2] - P[3]);
  const iMin = a.indexOf(Math.min(...a));
  let s = mn < 0 && mx > 0 ? `<line x1="${P[0]}" x2="${W - P[1]}" y1="${Y(0)}" y2="${Y(0)}" stroke="#C8501E" stroke-dasharray="3 2"/>` : '';
  [mx - pad, mn + pad].forEach(v => s += `<text x="${P[0] - 4}" y="${Y(v) + 3}" font-size="8.5" text-anchor="end" fill="#5F6B7A">${_rpT(v)}</text>`);
  s += `<polyline fill="none" stroke="#0F8C6E" stroke-width="1.8" points="${a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  s += `<circle cx="${X(iMin)}" cy="${Y(a[iMin])}" r="2.6" fill="#B7791F"/><text x="${X(iMin) + 4}" y="${Y(a[iMin]) + 10}" font-size="9.2" fill="#B7791F">${iMin + 1}. den ${_rpKc(a[iMin])}</text>`;
  s += `<text x="${X(n - 1)}" y="${Y(a[n - 1]) - 6}" font-size="9.8" text-anchor="end" font-weight="600">${_rpKc(a[n - 1])}</text>`;
  [1, 10, 20, n].forEach(d => s += `<text x="${X(d - 1)}" y="${H - 6}" font-size="9.3" text-anchor="middle" fill="#5F6B7A">${d}.</text>`);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
function _rpWaterfall(rd) {
  const W = 700, H = 190, P = [44, 10, 12, 34], s0 = rd.karty.filter(k => k.v > 0).slice().sort((a, b) => b.v - a.v), n = s0.length + 2, bw = (W - P[0] - P[1]) / n;
  //  v12.50 (Milan: „graf ve spodní části zasahuje do popisků osy“): při výdajích nad příjmy šly sloupce pod nulu
  //  a mimo plochu grafu. Osa teď počítá i se záporným zůstatkem a popisek částky se přesune NAD sloupec,
  //  kdyby pod ním zasahoval do názvů skupin.
  const top = Math.max(rd.inc, rd.vyd) * 1.05 || 1, dno = Math.min(0, rd.bil) * 1.08, Y = v => P[2] + (top - v) / (top - dno) * (H - P[2] - P[3]);
  const plochaDno = H - P[3];
  let s = '', run = rd.inc;
  s += `<rect x="${P[0] + bw * .15}" y="${Y(rd.inc)}" width="${bw * .7}" height="${Y(0) - Y(rd.inc)}" fill="#1E293B"/><text x="${P[0] + bw * .5}" y="${Y(rd.inc) - 4}" font-size="9.8" text-anchor="middle" font-weight="600">${_rpT(rd.inc)}</text><text x="${P[0] + bw * .5}" y="${H - 20}" font-size="9.5" text-anchor="middle" fill="#334155">Příjmy</text>`;
  s0.forEach((x, i) => { const x0 = P[0] + (i + 1) * bw, y1 = Y(run), y2 = Y(run - x.v);
    s += `<line x1="${x0 - bw * .15}" x2="${x0 + bw * .15}" y1="${y1}" y2="${y1}" stroke="#94A3B8"/><rect x="${x0 + bw * .15}" y="${Math.min(y1, y2)}" width="${bw * .7}" height="${Math.abs(y2 - y1)}" fill="${x.c}"/>`
      + `<text x="${x0 + bw * .5}" y="${Math.max(y1, y2) + 10 > plochaDno - 1 ? Math.min(y1, y2) - 3 : Math.max(y1, y2) + 10}" font-size="9.3" text-anchor="middle" fill="#334155">−${(x.v / 1000).toFixed(1).replace('.', ',')}</text>`
      + `<text x="${x0 + bw * .5}" y="${H - 20}" font-size="9.3" text-anchor="middle" fill="#334155">${_rpE(x.n)}</text><text x="${x0 + bw * .5}" y="${H - 10}" font-size="8.5" text-anchor="middle" fill="#5F6B7A">${rd.inc ? Math.round(x.v / rd.inc * 100) + ' % příjmů' : ''}</text>`; run -= x.v; });
  const xe = P[0] + (n - 1) * bw, col = rd.bil >= 0 ? '#0F8C6E' : '#C8501E';
  s += `<rect x="${xe + bw * .15}" y="${Math.min(Y(rd.bil), Y(0))}" width="${bw * .7}" height="${Math.abs(Y(0) - Y(rd.bil))}" fill="${col}"/><text x="${xe + bw * .5}" y="${Y(Math.max(rd.bil, 0)) - 4}" font-size="9.8" text-anchor="middle" font-weight="600" fill="${col}">${_rpT(rd.bil)}</text><text x="${xe + bw * .5}" y="${H - 20}" font-size="9.5" text-anchor="middle" fill="${col}" font-weight="600">${rd.bil >= 0 ? 'Ušetřeno' : 'Schodek'}</text>`;
  s += `<line x1="${P[0]}" x2="${W - P[1]}" y1="${Y(0)}" y2="${Y(0)}" stroke="#1E293B"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}
function _rpDev(karty) {
  const s = karty.map(x => ({ ...x, d: x.v - x.avg })).sort((a, b) => a.d - b.d), W = 330, H = Math.max(80, 20 * s.length + 10), L = 70, R = 44;
  const mx = Math.max(1, ...s.map(x => Math.abs(x.d))) * 1.1, rh = (H - 10) / Math.max(1, s.length), X = v => L + (W - L - R) / 2 + v / mx * (W - L - R) / 2;
  let g = `<line x1="${X(0)}" x2="${X(0)}" y1="2" y2="${H - 4}" stroke="#1E293B"/>`;
  s.forEach((x, i) => { const y = 6 + i * rh, ok = Math.abs(_rpPct(x.v, x.avg)) < 5 || Math.abs(x.d) < 300;
    g += `<text x="0" y="${y + rh / 2 + 3}" font-size="9.8" fill="#0F172A">${_rpE(x.n)}</text><rect x="${Math.min(X(0), X(x.d))}" y="${y + rh * .22}" width="${Math.max(1, Math.abs(X(x.d) - X(0)))}" height="${rh * .56}" fill="${ok ? '#CBD5E1' : x.d > 0 ? '#C8501E' : '#0F8C6E'}"/>`
      + `<text x="${x.d > 0 ? X(x.d) + 3 : X(x.d) - 3}" y="${y + rh / 2 + 3}" font-size="9.3" text-anchor="${x.d > 0 ? 'start' : 'end'}" fill="${ok ? '#5F6B7A' : x.d > 0 ? '#C8501E' : '#0F8C6E'}">${ok ? '≈' : _rpKcz(x.d).replace(' Kč', '')}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${g}</svg>`;
}
function _rpFc(rd) {
  const r = rd.rok.slice(-6).map(x => ({ l: x.l, b: x.p - x.v })), f = rd.fc, W = 700, H = 160, P = [44, 10, 14, 22];
  const all = [...r.map(x => x.b), f.b + f.pasmo, f.b - f.pasmo, 0], mn = Math.min(...all), mx = Math.max(...all), sp = (mx - mn) || 1;
  const n = r.length + 1, bw = (W - P[0] - P[1]) / n, Y = v => P[2] + (mx - v) / sp * (H - P[2] - P[3]);
  let s = `<defs><pattern id="rpH" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="5" stroke="#1E293B" stroke-width="1.4"/></pattern></defs>`;
  s += `<line x1="${P[0]}" x2="${W - P[1]}" y1="${Y(0)}" y2="${Y(0)}" stroke="#94A3B8"/>`;
  r.forEach((x, i) => { const x0 = P[0] + i * bw + bw * .25, last = i === r.length - 1;
    s += `<rect x="${x0}" y="${Math.min(Y(0), Y(x.b))}" width="${bw * .5}" height="${Math.abs(Y(0) - Y(x.b))}" fill="${last ? '#1E293B' : '#CBD5E1'}"/><text x="${x0 + bw * .25}" y="${H - 8}" font-size="9.8" text-anchor="middle" fill="#5F6B7A">${x.l}</text>`
      + `<text x="${x0 + bw * .25}" y="${Y(Math.max(0, x.b)) - 4}" font-size="9" text-anchor="middle" fill="${x.b >= 0 ? '#0F8C6E' : '#C8501E'}">${_rpKcz(x.b).replace(' Kč', '')}</text>`; });
  const x0 = P[0] + r.length * bw + bw * .25;
  s += `<rect x="${x0}" y="${Math.min(Y(0), Y(f.b))}" width="${bw * .5}" height="${Math.abs(Y(0) - Y(f.b))}" fill="url(#rpH)" stroke="#1E293B" stroke-width="1"/>`
    + `<line x1="${x0 + bw * .25}" x2="${x0 + bw * .25}" y1="${Y(f.b + f.pasmo)}" y2="${Y(f.b - f.pasmo)}" stroke="#1E293B" stroke-width="1.4"/>`
    + `<line x1="${x0 + bw * .12}" x2="${x0 + bw * .38}" y1="${Y(f.b + f.pasmo)}" y2="${Y(f.b + f.pasmo)}" stroke="#1E293B"/><line x1="${x0 + bw * .12}" x2="${x0 + bw * .38}" y1="${Y(f.b - f.pasmo)}" y2="${Y(f.b - f.pasmo)}" stroke="#1E293B"/>`
    + `<text x="${x0 + bw * .25}" y="${H - 8}" font-size="9.8" text-anchor="middle" font-weight="600">${RP_MES2[rd.nm]} (odhad)</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}

// ── STRANY ──────────────────────────────────────────────────────────
function _rpTop(rd, pod, pro) {
  const jm = (window._currentUser && window._currentUser.displayName) || '';
  return `<div class="c12 top"><div class="brand">${RP_LOGO}<span>Finance<em>Flow</em></span></div><div class="meta">${pod}${jm ? ' · ' + _rpE(jm) : ''}<br><span class="tier${pro ? ' pro' : ''}">${pro ? 'Premium' : 'Free'}</span></div></div>`;
}
function _rpKpi(l, v, d, cls, extra) { return `<div><div class="l">${l}</div><div class="v">${v}</div><div class="d ${cls || ''}">${d}</div>${extra || ''}</div>`; }
//  S26 (v11.69): karta s grafem – název, změna proti minulému měsíci, hodnota, 6 měsíců, popis.
function _rpChg(cur, prev, inv) {
  if (!prev) return '';
  const p = _rpPct(cur, prev);
  if (Math.abs(p) < 1) return '<b class="chg faint">≈ beze změny</b>';
  return `<b class="chg ${(p > 0) !== !!inv ? 'up' : 'down'}">${p > 0 ? '▲' : '▼'} ${_rpP0(p).replace(/^[+−]/, '')}</b>`;
}
function _rpKarta(l, v, chg, graf, pod) { return `<div class="kc"><div class="kh"><span>${l}</span>${chg || ''}</div><div class="v">${v}</div>${graf || ''}<div class="d">${pod || ''}</div></div>`; }
function _rpKarty4(rd) {
  const mm = rd.pm, b0 = mm.p - mm.v, r6 = rd.rok.slice(-6), L = r6.map(x => x.l), M = RP_MES6[mm.m];
  return [
    _rpKarta('Příjmy', _rpKc(rd.inc), _rpChg(rd.inc, mm.p), _rpMini(r6.map(x => x.p), L, '#0F8C6E'), `v ${M} ${_rpKc(mm.p)}`),
    _rpKarta('Výdaje', _rpKc(rd.vyd), _rpChg(rd.vyd, mm.v, true), _rpMini(r6.map(x => x.v), L, '#C8501E'), `v ${M} ${_rpKc(mm.v)}`),
    _rpKarta('Bilance', `<span class="${rd.bil >= 0 ? 'up' : 'down'}">${_rpKcz(rd.bil)}</span>`, '', _rpMini(r6.map(x => x.p - x.v), L, '#0F8C6E', '#C8501E'), `v ${M} ${_rpKcz(b0)}`),
    _rpKarta('Míra úspor', Math.round(rd.mira) + ' %', '', _rpMini(r6.map(x => x.p ? Math.round((x.p - x.v) / x.p * 100) : 0), L, '#16A34A', '#C8501E'), `v ${M} ${mm.p ? Math.round(b0 / mm.p * 100) : 0} %`)];
}
function _rpLead(rd) {
  const M = RP_MES[rd.m], Mv = M.charAt(0).toUpperCase() + M.slice(1);
  if (!rd.txN) return `${Mv} zatím nemá žádné transakce.`;
  const nej = Math.max(...rd.rok.slice(0, 11).map(x => x.p - x.v));
  return rd.bil >= 0 ? `${Mv} skončil v plusu ${_rpKc(rd.bil)}, ušetřil jsi ${Math.round(rd.mira)} % příjmů${rd.bil > nej && rd.rok.slice(0, 11).some(x => x.p) ? ' – nejvíc za poslední rok' : ''}.`
    : `${Mv} skončil ve schodku ${_rpKc(-rd.bil)} – výdaje převýšily příjmy.`;
}
function _rpFree1(rd) {
  const mm = rd.pm, b0 = mm.p - mm.v, kat = rd.karty.slice().sort((a, b) => b.v - a.v), mxK = Math.max(1, ...kat.map(x => x.v));
  const r = [...kat.filter(k => k.v > 0).map(k => ({ n: k.n, c: k.c, v: k.v })), ...(rd.bil > 0 ? [{ n: 'Zůstalo', c: '#0F8C6E', v: rd.bil }] : [])];
  const tot = r.reduce((a, x) => a + x.v, 0) || 1;
  const nejSk = kat.map(k => ({ ...k, d: k.v - k.mm })).sort((a, b) => a.d - b.d);
  const penSum = rd.penezenky.reduce((a, w) => a + (w.bk != null ? w.bk : w.b), 0);   // FIX-495: v Kč
  //  FIX-495: cizí měna v řádku v měně peněženky (100 €), součet nahoře v Kč
  const _rpPen = w => (w.cur && w.cur !== 'CZK')
    ? (Math.round(w.b * 100) / 100).toLocaleString('cs-CZ', Number.isInteger(Math.round(w.b * 100) / 100) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + ({ EUR: '€', USD: '$', GBP: '£', PLN: 'zł' }[w.cur] || w.cur)
    : _rpKc(w.b);
  return `<section class="page" aria-label="Strana 1">${_rpTop(rd, `Měsíční report · ${RP_MES[rd.m]} ${rd.y}`, false)}
  <div class="c12 title"><div><h1>${RP_MES[rd.m].charAt(0).toUpperCase() + RP_MES[rd.m].slice(1)} ${rd.y}</h1><p class="lead">${_rpLead(rd)}</p></div>
    <div class="verdict-box" style="border-color:${rd.bil >= 0 ? '#0F8C6E' : '#C8501E'}"><b>${_rpKcz(rd.bil)} na konci měsíce</b>${b0 || mm.p ? `${rd.bil >= b0 ? 'o ' + _rpKc(rd.bil - b0) + ' víc' : 'o ' + _rpKc(b0 - rd.bil) + ' méně'} než v ${RP_MES6[mm.m]}` : 'první měsíc s daty'}</div></div>
  <div class="c12 kgrid" style="grid-template-columns:repeat(4,1fr)">${_rpKarty4(rd).join('')}</div>
  ${r.length ? `<div class="c12 sec river"><h2>${rd.bil > 0 ? `Z každých 100 Kč příjmu ti zůstalo ${Math.round(rd.bil / rd.inc * 100)} Kč` : 'Kam šly peníze'}</h2><div class="sub">Výdaje podle skupin${rd.bil > 0 ? ' a co zůstalo' : ''}</div>
    <div class="band">${r.map(x => `<div style="flex:${x.v};background:${x.c}">${x.v / tot >= .06 ? Math.round(x.v / (rd.inc || tot) * 100) + ' Kč' : ''}</div>`).join('')}</div>
    <div class="leg" style="grid-template-columns:repeat(${Math.min(8, r.length)},1fr)">${r.slice(0, 8).map(x => `<div style="border-color:${x.c}"><b>${_rpE(x.n)}</b>${_rpKc(x.v)}</div>`).join('')}</div></div>` : ''}
  <div class="c8 sec"><h2>${rd.vyd <= rd.avg.v ? 'Výdaje pod průměrem posledních 3 měsíců' : 'Výdaje nad průměrem posledních 3 měsíců'}</h2><div class="sub">Příjmy (tmavší) a výdaje (světlejší) za 6 měsíců, nad sloupci bilance</div>${_rpTrend(rd.rok)}</div>
  <div class="c4 sec"><h2>Peněženky</h2><div class="sub">Stav dnes</div><div style="font-size:19pt;font-weight:600;line-height:1.1">${_rpKc(penSum)}</div>
    <ul class="list" style="margin-top:2mm">${rd.penezenky.slice(0, 4).map(w => `<li><span>${_rpE(w.n)}</span><b>${_rpPen(w)}</b></li>`).join('')}</ul></div>
  <div class="c12 sec"><h2>${nejSk.length && nejSk[0].d < -300 ? `Nejvíc ušetřilo: ${_rpE(nejSk[0].n.toLowerCase())}` : 'Výdaje podle skupin'}${nejSk.length && nejSk.at(-1).d > 300 ? `, nejvíc přibylo: ${_rpE(nejSk.at(-1).n.toLowerCase())}` : ''}</h2><div class="sub">Změna proti ${RP_MES6[mm.m]}</div>
    <table><tr><th class="t">Skupina</th><th class="t" style="width:44%"></th><th>${RP_MES2[rd.m]}</th><th>Podíl</th><th>${RP_MES2[mm.m]}</th><th>Změna</th></tr>
    ${kat.map(x => { const d = x.v - x.mm, ok = Math.abs(d) < 300; return `<tr><td class="t"><span class="dot" style="background:${x.c}"></span>${_rpE(x.n)}</td><td class="t"><div class="bar" style="height:3mm"><i style="width:${x.v / mxK * 100}%;background:${x.c}"></i></div></td>
      <td><b>${_rpKc(x.v)}</b></td><td class="faint">${rd.vyd ? Math.round(x.v / rd.vyd * 100) : 0} %</td><td class="faint">${_rpKc(x.mm)}</td><td class="${ok ? 'faint' : d > 0 ? 'down' : 'up'}">${ok ? '≈ beze změny' : (d > 0 ? '▲ ' : '▼ ') + _rpKcz(d)}</td></tr>`; }).join('')}
    <tr class="sum"><td class="t">Celkem</td><td></td><td>${_rpKc(rd.vyd)}</td><td>100 %</td><td>${_rpKc(mm.v)}</td><td class="${rd.vyd <= mm.v ? 'up' : 'down'}">${_rpKcz(rd.vyd - mm.v)}</td></tr></table></div>
  <div class="foot"><span>Vygenerováno z tvých transakcí ${new Date().toLocaleDateString('cs-CZ')}</span><span>1 / ${rd._stran}</span></div></section>`;
}
function _rpFree2(rd, pro) {
  const predSum = rd.pravidelne.reduce((a, x) => a + x.mes, 0);
  const over = rd.rozp.filter(r => r.v > r.lim);
  return `<section class="page" aria-label="Strana 2">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · rozpočty a platby`, pro)}
  <div class="c7 sec"><h2>${rd.rozp.length ? `${over.length} z ${rd.rozp.length} rozpočtů překročeno` : 'Rozpočty'}</h2><div class="sub">Plán obrysem, skutečnost plně · barva jen u překročení</div>
    ${rd.rozp.length ? rd.rozp.map(x => { const mx = Math.max(x.v, x.lim) * 1.12, p = x.v / x.lim * 100, ov = x.v > x.lim, near = !ov && p >= 85;
      return `<div style="display:grid;grid-template-columns:32mm 1fr 40mm;gap:3mm;align-items:center;padding:1.8mm 0;border-bottom:1px solid #F0F3F7"><span>${_rpE(x.ikona + ' ' + x.n)}</span>
       <svg viewBox="0 0 200 18" width="100%" height="18"><rect x=".5" y="2.5" width="${x.lim / mx * 200}" height="13" fill="none" stroke="#1E293B"/><rect x="0" y="5.5" width="${Math.min(x.v, x.lim) / mx * 200}" height="7" fill="#1E293B"/>${ov ? `<rect x="${x.lim / mx * 200}" y="5.5" width="${(x.v - x.lim) / mx * 200}" height="7" fill="#C8501E"/>` : ''}</svg>
       <span class="num"><b>${Math.round(p)} %</b> <span class="${ov ? 'down' : near ? 'warn' : 'faint'}" style="font-size:7.8pt">${ov ? 'přes o ' + _rpKc(x.v - x.lim) : 'zbývá ' + _rpKc(x.lim - x.v)}</span></span></div>`; }).join('')
      : '<div class="faint" style="font-size:8pt">Zatím žádný rozpočet. Nastavíš ho v Kategoriích (limit finančního zdraví).</div>'}</div>
  <div class="c5 sec"><h2>Pět největších výdajů</h2><div class="sub">Jednotlivé platby</div><table><tr><th class="t">Den</th><th class="t">Za co</th><th>Částka</th></tr>
    ${rd.nejvetsi.map(r => `<tr><td class="faint">${new Date(r.d).getDate()}. ${rd.m + 1}.</td><td class="t">${_rpE(r.n)}<div class="faint" style="font-size:7.6pt">${_rpE(r.k)}</div></td><td><b>${_rpKc(r.v)}</b></td></tr>`).join('') || '<tr><td colspan="3" class="faint">Žádné výdaje</td></tr>'}</table></div>
  <div class="c6 sec"><h2>${rd.pravidelne.length ? `Pravidelné platby: ${_rpKc(predSum)} měsíčně` : 'Pravidelné platby'}</h2><div class="sub">Z opakovaných šablon · přepočet na měsíc a rok</div>
    ${rd.pravidelne.length ? `<table><tr><th class="t">Platba</th><th>Měsíčně</th><th>Ročně</th></tr>${rd.pravidelne.slice(0, 8).map(r => `<tr><td class="t">${_rpE(r.n)}</td><td>${_rpKc(r.mes)}</td><td class="faint">${_rpKc(r.mes * 12)}</td></tr>`).join('')}
      <tr class="sum"><td class="t">Celkem ${rd.pravidelne.length}</td><td>${_rpKc(predSum)}</td><td>${_rpKc(predSum * 12)}</td></tr></table>` : '<div class="faint" style="font-size:8pt">Žádné šablony. Opakované platby si založíš v Opakovaných šablonách.</div>'}</div>
  <div class="c6 sec"><h2>Co tě čeká v ${RP_MES6[rd.nm]}</h2><div class="sub">Měsíční šablony – příjmy a pevné výdaje</div>
    ${rd.pristi.length ? `<table><tr><th class="t">Kdy</th><th class="t">Co</th><th>Částka</th></tr>${rd.pristi.slice(0, 8).map(r => `<tr><td class="faint">${r.d}. ${rd.nm + 1}.</td><td class="t">${_rpE(r.n)}</td><td class="${r.v > 0 ? 'up' : ''}">${_rpKcz(r.v)}</td></tr>`).join('')}
      <tr class="sum"><td></td><td class="t">Pevné výdaje celkem</td><td>${_rpKcz(rd.pristi.filter(r => r.v < 0).reduce((a, r) => a + r.v, 0))}</td></tr></table>` : '<div class="faint" style="font-size:8pt">Bez šablon nevím, co přijde.</div>'}</div>
  <div class="c12 sec"><h2>Kalendář útraty</h2><div class="sub">Čím tmavší, tím víc · ${_rpKalSouhrn(rd)}</div>${_rpKal(rd, false)}</div>
  ${pro ? '' : `<div class="c12 teaser"><div class="blur"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4mm"><div class="ai"><h3>Rozbor výdajů</h3><p>Vodopád od příjmu k úspoře…</p></div><div class="ai"><h3>Účtenky</h3><p>Tvoje inflace košíku…</p></div><div class="ai"><h3>Výhled</h3><p>Odhad příštího měsíce…</p></div></div></div>
    <div class="over"><b>V Premium reportu je rozbor na 4 strany</b><span>Vodopád od příjmu k úspoře, odchylky od průměru, finanční skóre, výhled příštího měsíce a doporučení.${rd.ucet ? ` Z tvých ${rd.ucet.n} účtenek uvidíš, co ti zdražilo, a svou osobní inflaci.` : ''}</span></div></div>`}
  <div class="foot"><span>Report nenahrazuje finanční poradenství.</span><span>2 / ${rd._stran}</span></div></section>`;
}
function _rpPostrehy(rd) {
  const out = [];
  const k = rd.karty.map(x => ({ ...x, d: x.v - x.avg })).filter(x => x.avg > 0);
  const dol = k.slice().sort((a, b) => a.d - b.d)[0], nah = k.slice().sort((a, b) => b.d - a.d)[0];
  if (dol && dol.d < -300) out.push([`${dol.n} ${_rpKcz(dol.d)} pod průměrem`, `Utratil jsi ${_rpKc(dol.v)} proti obvyklým ${_rpKc(dol.avg)} (${_rpP0(_rpPct(dol.v, dol.avg))}).${dol.top[0] ? ' Největší položka: ' + _rpE(dol.top[0][0]) + '.' : ''}`, 'Viz graf 2.2']);
  if (nah && nah.d > 300) out.push([`${nah.n} ${_rpKcz(nah.d)} nad průměrem`, `${_rpKc(nah.v)} proti obvyklým ${_rpKc(nah.avg)} (${_rpP0(_rpPct(nah.v, nah.avg))}).${nah.top[0] ? ' Nejvíc: ' + _rpE(nah.top[0][0]) + ' ' + _rpKc(nah.top[0][1]) + '.' : ''}`, 'Viz graf 2.2']);
  const a3m = rd.avg.p ? (rd.avg.p - rd.avg.v) / rd.avg.p * 100 : 0;
  out.push([`Míra úspor ${Math.round(rd.mira)} %`, `V průměru posledních 3 měsíců ${Math.round(a3m)} %. ${rd.mira >= a3m ? 'Měsíc byl lepší než obvykle.' : 'Měsíc byl slabší než obvykle.'}`, 'Viz graf 2.1']);
  if (rd.ucet && rd.ucet.infl) out.push([`Tvůj košík ${_rpP1(rd.ucet.infl.v)}`, `Osobní inflace z účtenek (${rd.ucet.infl.typ}).${rd.ucet.inflPod[0] ? ' Nejvíc táhne: ' + _rpE(rd.ucet.inflPod[0].pod.nazev) + ' ' + _rpP1(rd.ucet.inflPod[0].zmena) + '.' : ''}`, 'Viz strana 3']);
  return out.slice(0, 3);
}
function _rpPro1(rd) {
  const mm = rd.pm, ly = rd.ly, a = rd.avg, bA = a.p - a.v, bL = ly.p - ly.v;
  const dluhSum = rd.dluhy.reduce((s, d) => s + d.zb, 0), dluhPuv = rd.dluhy.reduce((s, d) => s + (d.puv || d.zb), 0), dluhSpl = rd.dluhy.reduce((s, d) => s + (d.spl || 0), 0);
  const sc = rd.skore;
  //  S26 (v11.69): stejné karty jako Free + průměr 3 měsíců a loňský měsíc, skóre s kroužkem a dluhy.
  const k = _rpKarty4(rd);
  const doplnek = (h, t) => h.replace(/<div class="d">[^]*?<\/div><\/div>$/, `<div class="d">${t}</div></div>`);
  k[0] = doplnek(k[0], `Ø 3 měs. ${_rpKc(a.p)}${ly.p ? ` · loni ${_rpKc(ly.p)}` : ''}`);
  k[1] = doplnek(k[1], `Ø 3 měs. ${_rpKc(a.v)}${ly.v ? ` · loni ${_rpKc(ly.v)}` : ''}`);
  k[2] = doplnek(k[2], `v ${RP_MES6[mm.m]} ${_rpKcz(mm.p - mm.v)} · Ø 3 měs. ${_rpKcz(bA)}`);
  k[3] = doplnek(k[3], `Ø 3 měs. ${a.p ? Math.round(bA / a.p * 100) : 0} %${ly.p ? ` · loni ${Math.round(bL / ly.p * 100)} %` : ''}`);
  k.push(_rpKarta('Finanční skóre', sc ? `<span style="display:flex;align-items:center;gap:2.6mm">${_rpKruh(sc.tot, sc.max, 13)}<span>${sc.tot}<small> / ${sc.max}</small></span></span>` : '—',
    sc && rd.skoreMM != null && rd.skoreMM !== sc.tot ? `<b class="chg ${sc.tot > rd.skoreMM ? 'up' : 'down'}">${sc.tot > rd.skoreMM ? '▲' : '▼'} ${Math.abs(sc.tot - rd.skoreMM)} b.</b>` : '', '',
    sc ? `${_rpE(sc.grade && sc.grade.label || '')}${rd.skoreMM != null ? ` · v ${RP_MES6[mm.m]} ${rd.skoreMM}` : ''}` : ''));
  k.push(_rpKarta('Dluhy', dluhSum ? _rpKc(dluhSum) : 'žádné', '',
    dluhSum ? `<div class="bar" style="height:2.6mm;margin:1.6mm 0 .6mm"><i style="width:${dluhPuv ? Math.round((1 - dluhSum / dluhPuv) * 100) : 0}%;background:#16A34A"></i></div><div class="d">splaceno ${dluhPuv ? Math.round((1 - dluhSum / dluhPuv) * 100) : 0} %</div>` : '',
    dluhSum ? `${rd.dluhy.length} ${rd.dluhy.length === 1 ? 'půjčka' : rd.dluhy.length < 5 ? 'půjčky' : 'půjček'}${dluhSpl ? ` · splátky ${_rpKc(dluhSpl)} měsíčně` : ''}` : 'Bez půjček 👍'));
  return `<section class="page" aria-label="Premium strana 1">${_rpTop(rd, `Měsíční report · ${RP_MES[rd.m]} ${rd.y}`, true)}
  <div class="c12 title"><div><h1>${RP_MES[rd.m].charAt(0).toUpperCase() + RP_MES[rd.m].slice(1)} ${rd.y}</h1><p class="lead">${rd.ai && rd.ai.shrnuti ? _rpE(rd.ai.shrnuti) : _rpLead(rd)}</p></div>
    <div class="verdict-box" style="border-color:${rd.bil >= 0 ? '#0F8C6E' : '#C8501E'}">${rd.ai && rd.ai.hodnoceni ? `<div style="font-size:7.8pt;color:#6D4AFF;margin-bottom:1mm">✨ Hodnocení: <b style="display:inline;font-size:inherit;color:inherit">${_rpE(rd.ai.hodnoceni.znamka)} měsíc</b>${rd.ai.hodnoceni.proc ? ` – ${_rpE(rd.ai.hodnoceni.proc)}` : ''}</div>` : ''}<b>Míra úspor ${Math.round(rd.mira)} %</b>proti ${a.p ? Math.round(bA / a.p * 100) : 0} % v průměru 3 měsíců</div></div>
  <div class="c12 kgrid" style="grid-template-columns:repeat(3,1fr)">${k.join('')}</div>
  <div class="c5" style="display:flex;flex-direction:column;gap:3.6mm"><div class="sec"><h2>Z čeho je skóre</h2><div class="sub">Stejné jako na Dashboardu</div>
    ${sc ? (sc.comps || []).map(c => `<div style="display:grid;grid-template-columns:24mm 1fr 12mm;gap:2mm;align-items:center;font-size:8.2pt;margin:1.5mm 0"><span>${_rpE(c.label.replace(/^\S+\s/, ''))}</span>
        <div class="bar" style="height:2.6mm"><i style="width:${c.max ? c.score / c.max * 100 : 0}%;background:${c.avail === false ? '#E2E8F0' : '#16A34A'}"></i></div><span class="num">${c.avail === false ? '–' : c.score + '/' + c.max}</span></div>`).join('') : '<div class="faint">Skóre se nepodařilo spočítat.</div>'}</div>
    <div class="sec"><h2>Kalendář útraty</h2><div class="sub">${_rpKalSouhrn(rd)}</div>${_rpKal(rd, true)}</div></div>
  <div class="c7 sec"><h2>Co stojí za pozornost</h2><div class="sub">${rd.ai && rd.ai.postrehy && rd.ai.postrehy.length ? '✨ Napsala AI z tvých čísel · každé číslo ověřené aplikací' : 'Spočítané z tvých čísel'}</div>
    <div style="display:grid;gap:2.4mm">${(rd.ai && rd.ai.postrehy && rd.ai.postrehy.length ? rd.ai.postrehy.map(x => [_rpE(x.titulek), _rpE(x.text), '✨ AI', 1]) : _rpPostrehy(rd)).map(p => `<div class="ai${p[3] ? '' : ' pz'}"><h3>${p[0]}</h3><p>${p[1]}</p><div class="ft"><span>${p[2]}</span></div></div>`).join('')}</div></div>
  ${/* zůstatek den po dni je na straně 2 (Graf 2.3) */''}
  <div class="foot"><span>Čísla spočítala aplikace z tvých transakcí. Nejde o investiční doporučení.</span><span>1 / ${rd._stran}</span></div></section>`;
}
function _rpPro2(rd) {
  const s = rd.karty.slice().sort((a, b) => b.v - a.v);
  return `<section class="page" aria-label="Premium strana 2">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · rozbor výdajů`, true)}
  <div class="c12 sec"><h2>Z ${_rpKc(rd.inc)} příjmů ${rd.bil >= 0 ? 'zůstalo ' + _rpKc(rd.bil) : 'chybělo ' + _rpKc(-rd.bil)}${s[0] ? ', nejvíc ubralo ' + _rpE(s[0].n.toLowerCase()) : ''}</h2><div class="sub">Graf 2.1 · Od příjmu k úspoře</div>${_rpWaterfall(rd)}</div>
  <div class="c6 sec"><h2>Odchylky od průměru</h2><div class="sub">Graf 2.2 · Proti průměru 3 měsíců v Kč</div>${_rpDev(rd.karty)}</div>
  ${rd.zust ? `<div class="c6 sec"><h2>Zůstatek den po dni</h2><div class="sub">Graf 2.3 · Všechny peněženky v Kč</div>${_rpZust(rd)}</div>` : `<div class="c6 sec"><h2>Pohyb peněz den po dni</h2><div class="sub">Graf 2.3 · Příjmy − výdaje kumulovaně</div>${_rpKum(rd)}</div>`}
  <div class="c12 sec"><h2>Skupiny výdajů</h2><div class="sub">Tabulka 2.4 · proti minulému měsíci a průměru 3 měsíců, 2 největší položky</div>
    <table><tr><th class="t">Skupina</th><th>${RP_MES2[rd.m]}</th><th>vs ${RP_MES2[rd.pm.m]}</th><th>vs Ø3M</th><th class="t">Největší položky</th></tr>
    ${s.map(x => { const d1 = _rpPct(x.v, x.mm), d3 = _rpPct(x.v, x.avg), c = d => Math.abs(d) < 5 ? 'faint' : d > 0 ? 'down' : 'up';
      return `<tr><td class="t"><span class="dot" style="background:${x.c}"></span>${_rpE(x.n)}</td><td><b>${_rpKc(x.v)}</b></td><td class="${c(d1)}">${x.mm ? _rpP0(d1) : '–'}</td><td class="${c(d3)}">${x.avg ? _rpP0(d3) : '–'}</td>
        <td class="t faint" style="font-size:7.8pt">${x.top.map(([n, v]) => _rpE(n) + ' ' + _rpKc(v)).join(' · ')}</td></tr>`; }).join('')}
    <tr class="sum"><td class="t">Celkem</td><td>${_rpKc(rd.vyd)}</td><td>${_rpP0(_rpPct(rd.vyd, rd.pm.v))}</td><td>${_rpP0(_rpPct(rd.vyd, rd.avg.v))}</td><td></td></tr></table></div>
  <div class="foot"><span>Plně = tento měsíc, šedě = minulost, šrafa = odhad.</span><span>2 / ${rd._stran}</span></div></section>`;
}
//  v12.12: účtenky měsíce – 3 největší a 3 nejmenší nákupy (obchod, datum, částka) a srovnání s minulým
//  měsícem (útrata z položek a počet účtenek). Kopie účtenek se nepočítají. Čistá funkce (test).
function rpReportNakupy(D, m, y) {
  const uni = typeof rcptUnikatni === 'function' ? rcptUnikatni(D.receipts || []) : (D.receipts || []);
  const pref = (mm, yy) => `${yy}-${String(mm + 1).padStart(2, '0')}`;
  const [pmm, pyy] = m === 0 ? [11, y - 1] : [m - 1, y];
  const vMes = (mm, yy) => uni.filter(r => String(r.date || '').startsWith(pref(mm, yy)));
  const polSum = rr => rr.reduce((a, r) => a + (r.items || []).reduce((b, it) => { const v = typeof lineAmt === 'function' ? lineAmt(it) : (it.lineTotal != null ? parseFloat(it.lineTotal) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1)); return b + (v > 0 ? v : 0); }, 0), 0);
  const ted = vMes(m, y), min = vMes(pmm, pyy);
  const nak = ted.filter(r => (parseFloat(r.total) || 0) > 0).map(r => ({ obchod: typeof normalizeStoreName === 'function' ? normalizeStoreName(r.store || '') : (r.store || ''), datum: r.date || '', kc: parseFloat(r.total) || 0 }));
  const podle = nak.slice().sort((a, b) => b.kc - a.kc || String(a.datum).localeCompare(String(b.datum)));
  const nejvetsi = podle.slice(0, 3), nejmensi = podle.length > 3 ? podle.slice(-Math.min(3, podle.length - 3)).reverse() : [];
  return { nejvetsi, nejmensi, ted: { n: ted.length, kc: polSum(ted) }, minule: { n: min.length, kc: polSum(min), m: pmm, y: pyy } };
}
if (typeof window !== 'undefined') window.rpReportNakupy = rpReportNakupy;
function _rpPro3(rd) {
  const u = rd.ucet;
  if (!u) return `<section class="page" aria-label="Premium strana 3">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · účtenky`, true)}
    <div class="c12"><h1 style="font-size:20pt">Účtenky</h1><p class="lead">Tento měsíc nemáš žádnou naskenovanou účtenku. Naskenuj je v Analýze účtenek – uvidíš tu, co přesně kupuješ, co zdražilo a svou osobní inflaci.</p></div>
    <div class="foot"><span></span><span>3 / ${rd._stran}</span></div></section>`;
  const pods = (u.ut && u.ut.pods || []).slice(0, 8), mx = Math.max(1, ...pods.map(p => p.castka));
  return `<section class="page dense" aria-label="Premium strana 3">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · co kupuješ a za kolik`, true)}
  <div class="c12" style="display:flex;align-items:baseline;gap:5mm"><h1 style="font-size:20pt;white-space:nowrap">Účtenky</h1><p class="lead" style="font-size:10.5pt">Z ${u.n} účtenek vidíme, co přesně kupuješ${u.infl ? `. Tvůj košík: ${_rpP1(u.infl.v)} (${u.infl.typ}).` : '.'}</p></div>
  <div class="c12 kpis" style="grid-template-columns:repeat(4,1fr)">
    ${_rpKpi('Útrata z účtenek', _rpKc(u.celkem), `<span>${rd.vyd ? Math.round(u.celkem / rd.vyd * 100) : 0} % výdajů${u.nakupy && u.nakupy.minule.kc > 0 ? ` · ${_rpP0(_rpPct(u.nakupy.ted.kc, u.nakupy.minule.kc))} proti ${_rpE(RP_MES6[u.nakupy.minule.m])}` : ''}</span>`)}
    ${_rpKpi('Účtenek', u.n, `<span>průměrný nákup ${_rpKc(u.celkem / u.n)}${u.nakupy && u.nakupy.minule.n ? ` · minule ${u.nakupy.minule.n}` : ''}</span>`)}
    ${_rpKpi('Tvoje inflace košíku', u.infl ? _rpP1(u.infl.v) : '—', `<span>${u.infl ? u.infl.typ + ', stejné výrobky' : 'málo dat'}</span>`)}
    ${_rpKpi('Taxonomie pokrývá', u.ut && u.ut.celkem ? Math.round((1 - u.ut.mimo / u.ut.celkem) * 100) + ' %' : '—', '<span>útraty z účtenek</span>')}</div>
  <div class="c6 sec"><h2>${pods[0] ? 'Nejvíc utrácíš za ' + _rpE(pods[0].nazev.toLowerCase()) : 'Za co utrácíš'}</h2><div class="sub">Graf 3.1 · Útrata podle podkategorií</div>
    ${pods.map(p => `<div style="display:grid;grid-template-columns:32mm 1fr 18mm;gap:2mm;align-items:center;font-size:8pt;margin:1.5mm 0"><span>${_rpE(p.ikona + ' ' + p.nazev)}</span><div class="bar" style="height:3mm"><i style="width:${p.castka / mx * 100}%;background:#E69F00"></i></div><span class="num">${_rpKc(p.castka)}</span></div>`).join('') || '<div class="faint">Položky zatím nejsou v taxonomii.</div>'}</div>
  <div class="c6 sec"><h2>Pohyb cen</h2><div class="sub">Graf 3.2 · Změna cen po podkategoriích (+ zdražilo, − zlevnilo), podle dopadu</div>
    ${u.inflPod.length ? u.inflPod.map(x => `<div style="display:flex;justify-content:space-between;font-size:8pt;padding:1.4mm 0;border-bottom:1px solid #F0F3F7"><span>${_rpE(x.pod.ikona + ' ' + x.pod.nazev)}</span><b class="${x.zmena > 0 ? 'down' : 'up'}">${_rpP1(x.zmena)}</b></div>`).join('') : '<div class="faint" style="font-size:8pt">Potřeba stejné výrobky alespoň ve dvou nákupech.</div>'}</div>
  <div class="c12 sec"><h2>Vývoj cen výrobků</h2><div class="sub">Tabulka 3.3 · Cena za kg / l / ks, první proti poslednímu měsíci</div>
    ${u.ceny.length ? `<table><tr><th class="t">Výrobek</th><th>Dříve</th><th>Nyní</th><th>Změna</th><th>Nákupů</th><th class="t">Nejlevněji</th></tr>${u.ceny.map(p => `<tr><td class="t">${_rpE(p.nazev)}</td><td class="faint">${p.prvni.toFixed(1).replace('.', ',')} Kč/${p.j}</td><td><b>${p.posledni.toFixed(1).replace('.', ',')} Kč/${p.j}</b></td><td class="${p.zmena > 0 ? 'down' : p.zmena < 0 ? 'up' : 'faint'}">${_rpP0(p.zmena)}</td><td class="faint">${p.pocet}</td><td class="t faint">${p.obchody[0] ? _rpE(p.obchody[0].obchod) : ''}</td></tr>`).join('')}</table>` : '<div class="faint" style="font-size:8pt">Zatím málo opakovaných nákupů.</div>'}</div>
  <div class="${u.obch && u.obch.top.length ? 'c12' : 'c6'} sec"><h2>Skryté zdražení</h2><div class="sub">Menší balení za stejnou cenu</div>
    ${u.shr.length ? u.shr.map(x => `<div style="display:flex;justify-content:space-between;padding:1.6mm 0;border-bottom:1px solid #F0F3F7;font-size:8pt"><span><b>${_rpE(x.nazev)}</b> <span class="faint">${x.pred.baleni} → ${x.po.baleni} ${x.po.bj}</span></span><b class="down">${x.skryteZdrazeni != null ? '+' + x.skryteZdrazeni + ' %' : ''}</b></div>`).join('') : '<div class="faint" style="font-size:8pt">Nic jsme nenašli.</div>'}</div>
  ${u.obch && u.obch.top.length ? '' : `<div class="c6 sec"><h2>Obchody</h2><div class="sub">Podíl útraty z účtenek</div>
    ${u.obchody.map(([n, p]) => `<div style="display:grid;grid-template-columns:26mm 1fr 10mm;gap:2mm;align-items:center;font-size:8pt;margin:1.4mm 0"><span>${_rpE(n)}</span><div class="bar"><i style="width:${p}%;background:#1E293B"></i></div><span class="num">${p} %</span></div>`).join('')}</div>`}
  <div class="foot"><span>Osobní inflace: stejné výrobky, cena za jednotku, váhy podle tvé útraty.</span><span>3 / ${rd._stran}</span></div></section>`;
}
//  v12.12: strana „Obchody a nákupy“ – obchody měsíce, 3 největší a 3 nejmenší nákupy, trend od ledna.
//  Dřív na straně 3, která se s nimi na A4 nevešla (přetékala už před přidáním nákupů).
function _rpProObchody(rd, str) {
  const u = rd.ucet; if (!u || !u.obch || !u.obch.top.length) return '';
  const n = u.nakupy;
  const srov = n && n.minule.n ? ` Proti ${_rpE(RP_MES6[n.minule.m])}: ${n.ted.n} účtenek místo ${n.minule.n}, útrata z položek ${_rpP0(_rpPct(n.ted.kc, n.minule.kc))}.` : '';
  return `<section class="page dense" aria-label="Premium strana ${str}">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · obchody a nákupy`, true)}
  <div class="c12" style="display:flex;align-items:baseline;gap:5mm"><h1 style="font-size:20pt;white-space:nowrap">Obchody</h1><p class="lead" style="font-size:10.5pt">V ${_rpE(RP_MES6[rd.m])} nejvíc v ${_rpE(u.obch.top[0].obchod)}.${srov}</p></div>
  <div class="c6 sec"><h2>Obchody měsíce</h2><div class="sub">Tabulka ${str}.1 · účtenky a notifikace z banky</div>
    <table><tr><th class="t">Obchod</th><th>Návštěv</th><th>Útrata</th><th>Ø nákup</th></tr>${u.obch.top.map(o => `<tr><td class="t"><span style="display:inline-block;width:2.4mm;height:2.4mm;border-radius:50%;background:${o.barva};margin-right:1.5mm"></span>${_rpE(o.obchod)}</td><td>${o.navstev}×</td><td><b>${_rpKc(o.kc)}</b></td><td class="faint">${_rpKc(o.prumer)}</td></tr>`).join('')}</table></div>
  ${_rpNakupyHTML(u, str)}
  <div class="c12 sec"><h2>Trend obchodů od ledna ${rd.y}</h2><div class="sub">Graf ${str}.3 · Útrata po měsících, 4 obchody s největší útratou · ${u.obch.trend.series.map(x => `<span style="color:${x.color}">●</span> ${_rpE(x.obchod)} ${_rpKc(x.celkem)}`).join(' · ')}</div>${typeof obchodyReportSvg === 'function' ? obchodyReportSvg(u.obch.trend) : ''}</div>
  <div class="foot"><span>Nákup = celá účtenka. Obchody z účtenek i z notifikací banky.</span><span>${str} / ${rd._stran}</span></div></section>`;
}
function _rpNakupyHTML(u, str) {
  const n = u && u.nakupy; if (!n || !n.nejvetsi.length) return '';
  const den = d => { const x = String(d || '').split('-'); return x.length === 3 ? (+x[2]) + '. ' + (+x[1]) + '.' : ''; };
  const sez = arr => arr.map(x => `<div style="display:flex;justify-content:space-between;gap:2mm;font-size:8pt;padding:1.1mm 0;border-bottom:1px solid #F0F3F7"><span>${_rpE(x.obchod)} <span class="faint">${den(x.datum)}</span></span><b>${_rpKc(x.kc)}</b></div>`).join('');
  return `<div class="c6 sec"><h2>Největší a nejmenší nákupy</h2><div class="sub">Tabulka ${str || 4}.2 · celé účtenky měsíce${n.minule.n ? ` · minule ${n.minule.n} účtenek za ${_rpKc(n.minule.kc)}` : ''}</div>
    <div class="faint" style="font-size:7.5pt;margin:.8mm 0">3 největší</div>${sez(n.nejvetsi)}
    <div class="faint" style="font-size:7.5pt;margin:2.5mm 0 .8mm">3 nejmenší</div>${n.nejmensi.length ? sez(n.nejmensi) : '<div class="faint" style="font-size:8pt">málo účtenek</div>'}</div>`;
}
//  v12.51 (Milan): strana „Predikce a skutečnost“ – co model tvrdil na začátku měsíce a jak to dopadlo.
//  Data z Deníku (denikPredikceTabulka): predikce ze snímku, skutečnost živě.
function _rpProPredikce(rd, str) {
  const T = rd.pred; if (!T || T.prazdna) return '';
  //  v12.52: i s podkategoriemi (↳). Aby se strana vešla, má tabulka výdajů nejvýš ~30 řádků: podkategorie
  //  se ukazují od největších kategorií, dokud je místo; zbytek kategorií se sbalí do „Ostatní“.
  const rozloz = (S2, maxKat, maxRadku) => {
    let kat = S2.radky;
    if (kat.length > maxKat) {
      const z = kat.slice(maxKat - 1), o = { nazev: `Ostatní (${z.length} kategorií)`, pred: z.reduce((a, x) => a + x.pred, 0), skut: z.reduce((a, x) => a + x.skut, 0), pod: [] };
      o.rozdil = o.skut - o.pred; kat = kat.slice(0, maxKat - 1).concat([o]);
    }
    let volno = maxRadku - kat.length; const out = [];
    kat.forEach(x => { out.push([x, false]); const p = (x.pod || []).filter(q => q.nazev); if (p.length && p.length <= volno) { p.forEach(q => out.push([q, true])); volno -= p.length; } });
    return out;
  };
  const tr = (x, vydaj, sum, pod) => { const maPct = x.pred > 0 && Math.abs(x.rozdil / x.pred) >= 0.05, dobre = vydaj ? x.rozdil <= 0 : x.rozdil >= 0;
    const tr2 = !x.pred || !x.rozdil ? 'faint' : Math.abs(x.rozdil / x.pred) < 0.05 ? 'faint' : dobre ? 'up' : 'down';
    return `<tr${sum ? ' class="sum"' : ''}${pod ? ' style="font-size:7.8pt"' : ''}><td class="t${pod ? ' faint' : ''}"${pod ? ' style="padding-left:4mm"' : ''}>${sum ? x.nazev : (pod ? '↳ ' : '') + _rpE(x.nazev)}</td><td class="faint">${x.pred ? _rpKc(x.pred) : '–'}</td><td>${pod ? '' : '<b>'}${x.skut ? _rpKc(x.skut) : '–'}${pod ? '' : '</b>'}</td>
      <td class="${tr2}">${x.pred ? (x.rozdil > 0 ? '+' : x.rozdil < 0 ? '−' : '') + _rpKc(Math.abs(x.rozdil)) : '–'}</td><td class="${tr2}">${maPct ? (x.rozdil > 0 ? '+' : '−') + Math.min(999, Math.abs(Math.round(x.rozdil / x.pred * 100))) + ' %' : x.pred ? '≈' : '–'}</td></tr>`; };
  const tab = (S2, vydaj, maxKat, maxRadku) => `<table><tr><th class="t">Kategorie</th><th>Predikce</th><th>Skutečnost</th><th>Rozdíl</th><th>%</th></tr>
    ${rozloz(S2, maxKat, maxRadku).map(([x, pod]) => tr(x, vydaj, false, pod)).join('')}${tr({ nazev: 'Celkem', pred: S2.pred, skut: S2.skut, rozdil: S2.rozdil }, vydaj, true)}</table>`;
  const v = T.vydaje, pct = v.pred ? Math.round(v.rozdil / v.pred * 100) : 0;
  const nadpis = !v.pred ? 'Predikce a skutečnost' : Math.abs(pct) < 5 ? `Výdaje vyšly podle predikce: ${_rpKc(v.skut)} proti ${_rpKc(v.pred)}`
    : `Výdaje ${_rpKc(v.skut)} – o ${Math.min(999, Math.abs(pct))} % ${pct > 0 ? 'víc' : 'míň'}, než čekala predikce (${_rpKc(v.pred)})`;
  const zdroj = typeof denikPredZdrojText === 'function' ? _rpE(denikPredZdrojText(T)) : '';
  return `<section class="page dense" aria-label="Premium strana ${str}">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · predikce a skutečnost`, true)}
  <div class="c12 sec"><h2>${nadpis}</h2><div class="sub">Tabulka · výdaje po kategoriích a podkategoriích</div>${tab(v, true, 16, 30)}</div>
  ${T.prijmy.radky.length ? `<div class="c12 sec"><h2>Příjmy: ${_rpKc(T.prijmy.skut)} proti očekávaným ${_rpKc(T.prijmy.pred)}</h2><div class="sub">Tabulka · příjmy po kategoriích a podkategoriích</div>${tab(T.prijmy, false, 6, 10)}</div>` : ''}
  <div class="c12 sec"><div class="sub" style="margin:0">Saldo: predikce <b>${(T.saldoPred < 0 ? '−' : '') + _rpKc(Math.abs(T.saldoPred))}</b> · skutečnost <b class="${T.saldoSkut >= T.saldoPred ? 'up' : 'down'}">${(T.saldoSkut < 0 ? '−' : '') + _rpKc(Math.abs(T.saldoSkut))}</b>.
    ${zdroj}. Skutečnost se počítá živě${T.bezi ? ' – měsíc ještě běží' : ''}.</div></div>
  <div class="foot"><span>Stejná tabulka je v Deníku.</span><span>${str} / ${rd._stran}</span></div></section>`;
}
function _rpPro4(rd) {
  const f = rd.fc, rec = [];
  const over = rd.rozp.filter(r => r.v > r.lim).sort((a, b) => (b.v - b.lim) - (a.v - a.lim))[0];
  if (rd.bil > 1000) rec.push([`Pošli část přebytku do rezervy`, `+${_rpKc(Math.round(rd.bil * 0.5 / 100) * 100 * 12)} ročně při stejném tempu`, `Měsíc skončil v plusu ${_rpKc(rd.bil)}. Trvalý příkaz na ${_rpKc(Math.round(rd.bil * 0.5 / 100) * 100)} hned po výplatě zajistí, že peníze neodtečou.`]);
  if (over) rec.push([`Hlídej rozpočet: ${over.n}`, `překročeno o ${_rpKc(over.v - over.lim)}`, `Výdaje ${_rpKc(over.v)} při limitu ${_rpKc(over.lim)}. Zvaž, jestli je limit reálný, nebo kde ubrat.`]);
  //  Jen drobné pravidelné platby (předplatné, služby) – nájem ani splátky se „nerušící".
  const drobne = rd.pravidelne.filter(x => x.mes > 0 && x.mes < 1500), ps = drobne.reduce((a, x) => a + x.mes, 0);
  if (drobne.length >= 2) rec.push([`Projdi předplatné a drobné pravidelné platby`, `${_rpKc(ps * 12)} ročně`, `${drobne.length} plateb (${drobne.slice(0, 3).map(x => _rpE(x.n)).join(', ')}${drobne.length > 3 ? '…' : ''}) za ${_rpKc(ps)} měsíčně. Co nevyužíváš, zruš – každá stovka měsíčně je 1 200 Kč ročně.`]);
  return `<section class="page dense" aria-label="Premium strana ${rd._stran}">${_rpTop(rd, `${RP_MES[rd.m]} ${rd.y} · výhled a doporučení`, true)}
  <div class="c12 sec"><h2>${RP_MES[rd.nm].charAt(0).toUpperCase() + RP_MES[rd.nm].slice(1)}: odhad bilance ${_rpKcz(f.b)} (${_rpKcz(f.b - f.pasmo)} až ${_rpKcz(f.b + f.pasmo)})</h2><div class="sub">${rd.ai && rd.ai.vyhled ? '✨ ' + _rpE(rd.ai.vyhled) : 'Graf 4.1 · Bilance posledních 6 měsíců a odhad příštího s pásmem nejistoty'}</div>${_rpFc(rd)}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:1.6mm;font-size:7.8pt"><div><b>Z čeho odhad vychází</b><ul class="list">
      <li><span>Příjmy ${f.pSab > 0 ? (f.pStrop ? `(průměr 3 měsíců, šablony ${_rpKc(f.pSab)} už v něm jsou)` : `(šablony ${_rpKc(f.pSab)} + průměr ostatních ${_rpKc(f.pOst || 0)})`) : '(průměr 3 měsíců)'}</span><span class="up">${_rpKcz(f.p - (f.pJine || 0))}</span></li>${f.pJine > 0 ? `<li><span>Čtvrtletní a roční příjmy ze šablon</span><span class="up">${_rpKcz(f.pJine)}</span></li>` : ''}<li><span>Výdaje (vážený průměr)</span><span>${_rpKcz(-(f.v - (f.vNeMes || 0)))}</span></li>${f.vNeMes > 0 ? `<li><span>Čtvrtletní, roční a jednorázové platby</span><span>${_rpKcz(-f.vNeMes)}</span></li>` : ''}<li><span>Pásmo podle výkyvů 6 měsíců</span><span>±${_rpKc(f.pasmo)}</span></li></ul></div>
      <div><b>Pevné platby v ${RP_MES6[rd.nm]}</b><ul class="list">${rd.pristi.filter(x => x.v < 0).slice(0, 4).map(x => `<li><span>${x.d}. ${_rpE(x.n)}</span><span>${_rpKcz(x.v)}</span></li>`).join('') || '<li><span class="faint">žádné šablony</span><span></span></li>'}</ul></div></div></div>
  <div class="c6 sec"><h2>Cíle</h2><div class="sub">Průběh spoření na cíle</div>
    ${rd.cile.length ? rd.cile.map(c => `<div style="padding:1.8mm 0;border-bottom:1px solid #F0F3F7"><div style="display:flex;justify-content:space-between"><b>${_rpE(c.n)}</b><span>${_rpKc(c.ma)} / ${_rpKc(c.cil)}</span></div><div class="bar" style="margin-top:1.2mm"><i style="width:${Math.min(100, c.ma / c.cil * 100)}%;background:#16A34A"></i></div></div>`).join('') : '<div class="faint" style="font-size:8pt">Žádné cíle. Založíš je v Nákupním seznamu / cílech.</div>'}</div>
  <div class="c6 sec"><h2>Dluhy</h2><div class="sub">Zbývá splatit</div>
    ${rd.dluhy.length ? `<table><tr><th class="t">Půjčka</th><th>Zbývá</th><th>Splátka</th><th>Úrok</th></tr>${rd.dluhy.map(d => `<tr><td class="t">${_rpE(d.n)}</td><td><b>${_rpKc(d.zb)}</b></td><td>${d.spl ? _rpKc(d.spl) : '–'}</td><td class="faint">${d.urok ? String(d.urok).replace('.', ',') + ' %' : '–'}</td></tr>`).join('')}</table>` : '<div class="faint" style="font-size:8pt">Žádné půjčky. 👍</div>'}</div>
  ${(() => { if (rd.ai && rd.ai.doporuceni && rd.ai.doporuceni.length) { rec.length = 0; rd.ai.doporuceni.forEach(x => rec.push([_rpE(x.titulek), _rpE(x.prinos || ''), _rpE(x.text)])); } return ''; })()}
  <div class="c12 ai${rd.ai && rd.ai.doporuceni && rd.ai.doporuceni.length ? '' : ' pz'}"><div class="tag">Doporučení na ${RP_MES[rd.nm]} <span style="color:#4B5563;font-weight:500">${rd.ai && rd.ai.doporuceni && rd.ai.doporuceni.length ? '✨ napsala AI z tvých čísel · čísla ověřená aplikací' : 'spočítané z tvých čísel'}</span></div>
    ${rec.length ? rec.slice(0, 3).map(r => `<div class="rec"><b>${r[0]}</b><span class="k">${r[1]}</span><p>${r[2]}</p></div>`).join('') : '<p>Tento měsíc nic, co by stálo za změnu. 🎉</p>'}</div>
  <div class="c12" style="font-size:7.6pt;color:#4B5563;line-height:1.5;border-top:1px solid #DDE3EA;padding-top:2mm"><b style="color:#1F2937">Metodika.</b> Bilance = příjmy − výdaje bez převodů mezi vlastními účty. Skupiny = karty útraty (účtenky rozdělené po položkách podle taxonomie). Skóre stejné jako na Dashboardu. Odhad: příjmy ze šablon nebo průměr, výdaje vážený průměr (tento měsíc + 2× průměr 3 měsíců), pásmo podle výkyvů posledních 6 měsíců. Report je informativní, nejde o investiční doporučení.</div>
  <div class="foot"><span>FinanceFlow · ${RP_MES[rd.m]} ${rd.y}</span><span>${rd._stran} / ${rd._stran}</span></div></section>`;
}

// ── CSS (scoped .rp4, ze schváleného návrhu v4) ──
//  S26 (v11.69, Milan): světlý podklad stránky a obsah v bílých kartách, tmavší a větší šedé
//  písmo (dřív #8A94A6 při 7 pt – špatně čitelné), logo FinanceFlow místo modré značky.
function _rpCss() {
  return `.rp4{--ink:#0F172A;--rule:#E2E8F0;--mut:#4B5563;--fnt:#5F6B7A;--card:#fff;--line:#E3E8EF;font:9pt/1.42 'IBM Plex Sans','Segoe UI',Roboto,system-ui,sans-serif;color:#0F172A;font-variant-numeric:lining-nums tabular-nums}
.rp4 *{box-sizing:border-box;margin:0;padding:0}
.rp4 .page{width:210mm;height:297mm;margin:0 auto 6mm;background:#F3F6FA;padding:11mm 13mm 0;position:relative;overflow:hidden;display:grid;grid-template-columns:repeat(12,1fr);column-gap:3.4mm;row-gap:3.6mm;align-content:start;box-shadow:0 8px 30px rgba(15,23,42,.18);color:#0F172A}
.rp4 .dense{row-gap:3.2mm}
.rp4 .c12{grid-column:span 12}.rp4 .c8{grid-column:span 8}.rp4 .c7{grid-column:span 7}.rp4 .c6{grid-column:span 6}.rp4 .c5{grid-column:span 5}.rp4 .c4{grid-column:span 4}
.rp4 h1{font-family:'Source Serif 4',Georgia,serif;font-size:28pt;font-weight:700;line-height:1;color:#0F172A}
.rp4 .sec{background:#fff;border:1px solid #E3E8EF;border-radius:3mm;padding:3mm 3.4mm 3.2mm;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.rp4 .sec h2{font:600 10.5pt/1.25 'IBM Plex Sans','Segoe UI',sans-serif;margin-bottom:.6mm;color:#0F172A}
.rp4 .sub{font-size:8.2pt;color:#4B5563;margin-bottom:2.4mm}
.rp4 .faint{color:#5F6B7A}.rp4 .up{color:#0F8C6E}.rp4 .down{color:#C8501E}.rp4 .warn{color:#B7791F}.rp4 .num{text-align:right;white-space:nowrap}
.rp4 .top{display:flex;justify-content:space-between;align-items:center;padding-bottom:1mm}
.rp4 .brand{display:flex;align-items:center;gap:2.2mm;font:800 12.5pt/1 'Syne','IBM Plex Sans',sans-serif;letter-spacing:-.03em;color:#0F172A}
.rp4 .brand em{font-style:normal;color:#16A34A}
.rp4 .tier{display:inline-block;font:600 7.6pt 'IBM Plex Sans',sans-serif;padding:.5mm 2.2mm;margin-top:.8mm;border-radius:10mm;border:1px solid #D5DBE3;color:#334155;background:#fff}
.rp4 .tier.pro{border-color:#6D4AFF;color:#5B3AE6;background:#F3F0FF}
.rp4 .meta{font-size:8.2pt;color:#4B5563;text-align:right}
.rp4 .title{display:grid;grid-template-columns:1fr 66mm;gap:6mm;align-items:end}
.rp4 .lead{font-family:'Source Serif 4',Georgia,serif;font-size:12.5pt;line-height:1.38;margin-top:2.4mm;max-width:118mm;color:#1F2937}
.rp4 .verdict-box{background:#fff;border:1px solid #E3E8EF;border-left:2.2pt solid #0F8C6E;border-radius:0 2.5mm 2.5mm 0;padding:2mm 3mm;font-size:8.4pt;color:#4B5563}
.rp4 .verdict-box b{display:block;color:#0F172A;font-size:10.5pt;margin-bottom:.4mm}
.rp4 .kgrid{display:grid;gap:3mm}
.rp4 .kc{background:#fff;border:1px solid #E3E8EF;border-radius:3mm;padding:2.8mm 3.2mm 2.6mm;display:flex;flex-direction:column;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.rp4 .kc .kh{display:flex;justify-content:space-between;align-items:baseline;gap:2mm;font-size:8.6pt;font-weight:500;color:#334155}
.rp4 .kc .chg{font-size:8pt;font-weight:600;white-space:nowrap}
.rp4 .kc .v{font-size:16pt;font-weight:600;line-height:1.15;margin:.8mm 0 1.4mm;white-space:nowrap}.rp4 .kc .v small{font-size:9pt;font-weight:500;color:#5F6B7A}
.rp4 .kc .d{font-size:7.8pt;color:#4B5563;margin-top:auto;padding-top:1.2mm;line-height:1.35}
.rp4 .mini{display:flex;gap:1.2mm;align-items:flex-end}
.rp4 .mini .mc{flex:1;display:flex;flex-direction:column;align-items:center;gap:.6mm;min-width:0}
.rp4 .mini .mb{position:relative;width:100%;height:11mm}
.rp4 .mini .mb i{position:absolute;left:12%;right:12%;border-radius:.7mm .7mm .3mm .3mm;display:block}
.rp4 .mini .mb i.z{left:0;right:0;height:0;border-top:1px solid #94A3B8;border-radius:0}
.rp4 .mini span{font-size:7pt;color:#5F6B7A;line-height:1}.rp4 .mini .cur span{color:#0F172A;font-weight:600}
.rp4 .kpis{display:grid;border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0}
.rp4 .kpis>div{padding:2.8mm 3mm 2.6mm;border-left:1px solid #E2E8F0}.rp4 .kpis>div:first-child{border-left:none;padding-left:0}
.rp4 .kpis .l{font-size:8.2pt;color:#334155}.rp4 .kpis .v{font-size:16pt;font-weight:600;line-height:1.15;margin:.6mm 0 .4mm;white-space:nowrap}
.rp4 .kpis .d{font-size:7.8pt}.rp4 .kpis .d span{color:#5F6B7A}
.rp4 .sec .kpis{border:none}
.rp4 table{width:100%;border-collapse:collapse;font-size:8.3pt}
.rp4 th{font-weight:500;color:#4B5563;text-align:right;padding:1.1mm 1mm;border-bottom:1px solid #E2E8F0;font-size:7.8pt;white-space:nowrap}
.rp4 td{padding:1.25mm 1mm;text-align:right;border-bottom:1px solid #EEF1F5;white-space:nowrap;color:#0F172A}
.rp4 th:first-child,.rp4 td:first-child{text-align:left;padding-left:0}.rp4 td.t,.rp4 th.t{text-align:left;white-space:normal}
.rp4 tr.sum td{font-weight:600;border-top:1px solid #0F172A;border-bottom:none}
.rp4 .dot{display:inline-block;width:2.2mm;height:2.2mm;border-radius:50%;margin-right:1.6mm;vertical-align:-.2mm}
.rp4 .ai{background:#F5F2FF;border-left:1.2mm solid #6D4AFF;padding:2.6mm 3mm;border-radius:0 2mm 2mm 0}
.rp4 .ai.pz{background:#F0FAF4;border-left-color:#16A34A}
.rp4 .ai .tag{font:600 7.8pt 'IBM Plex Sans',sans-serif;margin-bottom:1mm;display:flex;justify-content:space-between;color:#5B3AE6}.rp4 .ai.pz .tag{color:#15803D}
.rp4 .ai h3{font:600 9.4pt/1.3 'IBM Plex Sans',sans-serif;margin-bottom:1mm;color:#0F172A}.rp4 .ai p{font-size:8.3pt;line-height:1.45;color:#1F2937}
.rp4 .ai .ft{display:flex;gap:3mm;margin-top:1.4mm;font-size:7.6pt;color:#5B3AE6}.rp4 .ai.pz .ft{color:#15803D}
.rp4 .bar{height:2.2mm;background:#EEF2F6;border-radius:1mm;overflow:hidden}.rp4 .bar i{display:block;height:100%}
.rp4 .list li{list-style:none;display:flex;justify-content:space-between;gap:3mm;padding:1.2mm 0;border-bottom:1px solid #EEF1F5;font-size:8.3pt}
.rp4 .list li>:last-child{white-space:nowrap}
.rp4 .chip{font-size:7.6pt;padding:.2mm 1.6mm;border-radius:1mm;background:#EEF2F6;color:#334155}
.rp4 .river .band{display:flex;height:11mm;border-radius:1.5mm;overflow:hidden}
.rp4 .river .band div{display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:8.2pt;white-space:nowrap;overflow:hidden}
.rp4 .river .leg{display:grid;gap:2mm;margin-top:2mm}.rp4 .river .leg div{font-size:7.8pt;line-height:1.3;border-top:2.2pt solid;padding-top:1mm;color:#334155}.rp4 .river .leg b{display:block;color:#0F172A;font-size:8.2pt}
.rp4 .kal{display:grid;grid-template-columns:repeat(7,1fr);gap:1mm}
.rp4 .kal>div{height:10mm;border-radius:1.2mm;padding:.7mm 1.2mm;display:flex;flex-direction:column;justify-content:space-between;font-size:7.6pt;line-height:1.05}
.rp4 .kal>div b{font-weight:600;font-size:7pt;opacity:.85}.rp4 .kal>div span{text-align:right;font-weight:600}
.rp4 .kal>.h{height:auto;padding:0 0 .4mm;font-size:7.4pt;color:#4B5563;text-align:center;font-weight:600;display:block}
.rp4 .kal>.e{background:none}
.rp4 .kal.k{gap:.8mm}.rp4 .kal.k>div{height:7.6mm;font-size:7pt;padding:.5mm .9mm}.rp4 .kal.k>div b{font-size:6.6pt}.rp4 .kal.k>.h{height:auto;font-size:7pt}
.rp4 .foot{position:absolute;left:13mm;right:13mm;bottom:6mm;display:flex;justify-content:space-between;font-size:7.4pt;color:#5F6B7A;border-top:1px solid #DDE3EA;padding-top:1.8mm}
.rp4 .teaser{position:relative;border:1px dashed #C9C2F2;border-radius:3mm;padding:3mm;overflow:hidden;background:#fff}.rp4 .teaser .blur{filter:blur(2.4px);opacity:.55}
.rp4 .teaser .over{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:4mm;background:rgba(255,255,255,.6)}
.rp4 .teaser .over b{font-size:9.6pt;margin-bottom:1mm}.rp4 .teaser .over span{font-size:8.2pt;color:#334155;max-width:130mm}
.rp4 .rec{display:grid;grid-template-columns:1fr auto;gap:1mm 3mm;border-top:1px solid #D9E7DE;padding:2.2mm 0}.rp4 .rec:first-of-type{border-top:none}
.rp4 .rec b{font-size:9.2pt}.rp4 .rec .k{font-size:7.8pt;text-align:right;color:#15803D;font-weight:600}.rp4 .ai:not(.pz) .rec .k{color:#5B3AE6}.rp4 .rec p{grid-column:1/-1;font-size:8.2pt;color:#1F2937}`;
}

function mesReportHTML(rd, pro) {
  const obchStr = !!(pro && rd.ucet && rd.ucet.obch && rd.ucet.obch.top.length);   // v12.12: strana Obchody a nákupy
  const predStr = !!(pro && rd.pred && !rd.pred.prazdna);                            // v12.51: strana Predikce a skutečnost
  rd._stran = pro ? 4 + (obchStr ? 1 : 0) + (predStr ? 1 : 0) : 2;
  return pro ? _rpPro1(rd) + _rpPro2(rd) + _rpPro3(rd) + (obchStr ? _rpProObchody(rd, 4) : '') + (predStr ? _rpProPredikce(rd, obchStr ? 5 : 4) : '') + _rpPro4(rd) : _rpFree1(rd) + _rpFree2(rd, false);
}
window.mesReportHTML = mesReportHTML;

// ── Stránka Report → záložka „Měsíční report" ──
function renderMesicniReport(el) {
  const D = getData();
  const pro = typeof hasPremiumAccess !== 'function' || hasPremiumAccess();
  if (!document.getElementById('rp4css')) { const st = document.createElement('style'); st.id = 'rp4css'; st.textContent = _rpCss(); document.head.appendChild(st); }
  if (!document.getElementById('rp4font')) { const l = document.createElement('link'); l.id = 'rp4font'; l.rel = 'stylesheet';
    l.href = RP_FONTY; document.head.appendChild(l); }
  let rd;
  try { rd = mesReportData(D, S.curMonth, S.curYear); } catch (e) { el.innerHTML = `<div class="card"><div class="card-body" style="color:var(--expense)">Report se nepodařilo spočítat: ${_rpE(e.message)}</div></div>`; return; }
  //  S25 (F3): AI texty jen v Premium, jen u vlastních dat (ne při prohlížení partnera).
  const _aiSmi = pro && !(typeof viewingUid !== 'undefined' && viewingUid);
  if (_aiSmi) { try { rd.ai = mesReportAIPro(rd); } catch (e) { rd.ai = null; } }
  window._rpEl = el;
  el.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      <button class="btn btn-primary" onclick="mesReportTisk()">📄 Uložit jako PDF / tisk</button>
      <button class="btn btn-ghost" onclick="mesReportPoslatTlacitko(this)">✉️ Poslat e-mailem</button>
      <label style="display:inline-flex;align-items:center;gap:6px;font-size:.76rem;color:#c9cede;cursor:pointer"><input type="checkbox" ${(S.uiCfg || {}).reportEmail === false ? '' : 'checked'} onchange="mesReportAutoNastav(this.checked)"> posílat automaticky každý měsíc (4. den)</label>
      <span style="font-size:.74rem;color:#a8aec8">${pro ? 'Premium report · 4–6 stran' : 'Základní report · 2 strany · <a href="#" onclick="if(typeof showPaywall===\'function\')showPaywall();return false" style="color:#a78bfa">💎 Premium má 4 strany s rozborem</a>'} · měsíc přepneš nahoře</span></div>
    ${_aiSmi ? '<div id="rpAIStav" style="font-size:.76rem;color:#c9cede;margin:-2px 0 10px;line-height:1.5"></div>' : ''}
    <div id="rp4wrap" style="overflow:hidden"><div id="rp4scale" class="rp4" style="transform-origin:top left">${mesReportHTML(rd, pro)}</div></div>`;
  const fit = () => { const w = document.getElementById('rp4wrap'), s = document.getElementById('rp4scale'); if (!w || !s) return;
    const k = Math.min(1, w.clientWidth / 800); s.style.transform = `scale(${k})`; s.style.width = (100 / k) + '%'; w.style.height = (s.scrollHeight * k) + 'px'; };
  fit(); setTimeout(fit, 300);
  if (!window._rp4resize) { window._rp4resize = true; window.addEventListener('resize', () => { if (document.getElementById('rp4wrap')) fit(); }); }
  if (_aiSmi) mesReportAIPoRenderu(el, rd);
}
window.renderMesicniReport = renderMesicniReport;

//  Po vykreslení: AI z paměti → uložená → u uzavřeného měsíce vygenerovat (běžící jen tlačítkem).
async function mesReportAIPoRenderu(el, rd) {
  const ym = _rpYm(rd.m, rd.y);
  if (rd.ai) { _rpAIStav[ym] = { stav: 'hotovo', kdy: rd.ai.kdy }; return _rpAIStavKresli(rd); }
  if (!rd.txN) { _rpAIStav[ym] = { stav: 'prazdny' }; return _rpAIStavKresli(rd); }
  if (!window._currentUser || window._currentUser.uid === 'local') return;
  const dnes = new Date(), uzavreny = rd.y * 12 + rd.m < dnes.getFullYear() * 12 + dnes.getMonth();
  //  Po chybě se samo znovu negeneruje (jinak by každé otevření stálo kvótu) – jen tlačítkem.
  const bylaChyba = !!(_rpAIStav[ym] && _rpAIStav[ym].stav === 'chyba');
  if (!bylaChyba) { _rpAIStav[ym] = { stav: uzavreny ? 'pise' : 'nacitam' }; _rpAIStavKresli(rd); }
  let ai = null;
  try { ai = await mesReportAIZajisti(rd, uzavreny && !bylaChyba); }
  catch (e) { _rpAIStav[ym] = { stav: 'chyba', text: e.message }; }
  if (ai && S.curMonth === rd.m && S.curYear === rd.y && document.getElementById('rp4scale')) return renderMesicniReport(el);
  _rpAIStavKresli(rd);
}
function _rpAIStavKresli(rd) {
  const box = document.getElementById('rpAIStav'); if (!box) return;
  const ym = _rpYm(rd.m, rd.y), st = _rpAIStav[ym] || {};
  const btn = (txt, znovu) => `<button class="btn btn-ghost btn-sm" style="font-size:.72rem;padding:3px 10px;margin-left:6px" onclick="mesReportAINapsat(${znovu ? 'true' : 'false'})">${txt}</button>`;
  const datum = t => t ? new Date(t).toLocaleDateString('cs-CZ') : '';
  const dnes = new Date(), bezi = rd.y === dnes.getFullYear() && rd.m === dnes.getMonth();
  if (rd.ai) box.innerHTML = `✨ <b>AI komentář</b> · napsáno ${datum(rd.ai.kdy)} · ${rd.ai.vyrazeno ? `${rd.ai.vyrazeno} ${rd.ai.vyrazeno === 1 ? 'text' : 'texty'} s neověřeným číslem nahrazeno výpočtem aplikace` : 'všechna čísla ověřila aplikace'}${btn('↻ Napsat znovu', true)}`;
  else if (st.stav === 'pise') box.innerHTML = '⏳ AI píše komentář k reportu… (pár vteřin)';
  else if (st.stav === 'nacitam') box.innerHTML = '⏳ Hledám AI komentář…';
  else if (st.stav === 'chyba') box.innerHTML = `<span style="color:#fbbf24">⚠️ ${_rpE(st.text || 'AI komentář se nepodařilo napsat')}</span> – report ukazuje texty spočítané aplikací.${btn('Zkusit znovu', true)}`;
  else if (st.stav === 'zastarale') box.innerHTML = `Data se od AI komentáře (${datum(st.kdy)}) změnila – report teď ukazuje texty spočítané aplikací.${btn('✨ Aktualizovat komentář', true)}`;
  else if (st.stav === 'nic') box.innerHTML = `${btn('✨ Napsat AI komentář', false).replace('margin-left:6px', 'margin-left:0')} <span style="color:#a8aec8">${bezi ? 'Měsíc ještě běží – komentář se sám neaktualizuje, napíšeš ho znovu, kdy chceš.' : ''}</span>`;
  else box.innerHTML = '';
}
async function mesReportAINapsat(znovu) {
  const el = window._rpEl; if (!el) return;
  const rd = mesReportData(getData(), S.curMonth, S.curYear), ym = _rpYm(rd.m, rd.y);
  _rpAIStav[ym] = { stav: 'pise' }; _rpAIStavKresli(rd);
  let ai = null;
  try { ai = await mesReportAIZajisti(rd, true, !!znovu); } catch (e) { _rpAIStav[ym] = { stav: 'chyba', text: e.message }; }
  if (ai) return renderMesicniReport(el);
  _rpAIStavKresli(rd);
}
window.mesReportAINapsat = mesReportAINapsat;

//  S25: samostatné HTML reportu – stejné pro tisk i pro PDF do e-mailu (worker ho dá vytisknout
//  skutečnému Chromu v Cloudflare, takže vzhled zůstane stejný jako při tisku z appky).
function mesReportSamostatne(obsah, m, y, sTiskem) {
  return `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><title>FinanceFlow – měsíční report ${RP_MES[m]} ${y}</title>
    <link rel="stylesheet" href="${RP_FONTY}">
    <style>${_rpCss()} body{margin:0;background:#E6EAF0}.rp4 .page{margin:8mm auto} @media print{body{background:none}.rp4 .page{margin:0;box-shadow:none;page-break-after:always}@page{size:A4;margin:0}}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><div class="rp4">${obsah}</div>
    ${sTiskem ? '<script>setTimeout(function(){window.print()},700)<\/script>' : ''}</body></html>`;
}

//  S25 (Milan): MĚSÍČNÍ REPORT E-MAILEM jako PDF. Ručně tlačítkem, automaticky za minulý měsíc
//  při prvním otevření appky od 4. dne (odklad 3 dní – měsíc bývá dopsaný až pár dní po konci).
//  E-mail jde VÝHRADNĚ na ověřenou adresu účtu (worker ji bere z tokenu, ne z požadavku).
async function mesReportPoslat(m, y, auto) {
  if (!window._currentUser || !window._currentUser.getIdToken || window._currentUser.uid === 'local') throw new Error('Pro e-mail se přihlas');
  const D = getData();
  const pro = typeof hasPremiumAccess !== 'function' || hasPremiumAccess();
  const rd = mesReportData(D, m, y);
  //  S25 (F3): Premium report v e-mailu i s AI komentářem (uložený, nebo se teď napíše; max. 25 s, jinak pravidla).
  if (pro && rd.txN) {
    try { rd.ai = await Promise.race([mesReportAIZajisti(rd, true), new Promise(r => setTimeout(() => r(null), 25000))]); } catch (e) { rd.ai = null; }
  }
  const html = mesReportSamostatne(mesReportHTML(rd, pro), m, y, false);
  const token = await window._currentUser.getIdToken();
  const wu = (typeof WORKER_URL !== 'undefined' && WORKER_URL) || 'https://misty-limit-0523.bc-milda.workers.dev';
  const r = await fetch(`${wu}/report-mail`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ html, mesic: `${y}-${String(m + 1).padStart(2, '0')}`, nazev: `${RP_MES[m]} ${y}`, auto: !!auto }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error || ('HTTP ' + r.status));
  return d;
}
window.mesReportPoslat = mesReportPoslat;

async function mesReportPoslatTlacitko(btn) {
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Posílám…'; }
  try { const d = await mesReportPoslat(S.curMonth, S.curYear, false);
    if (typeof showToast === 'function') showToast(`✉️ Report odeslán na ${d.email || 'tvůj e-mail'}`);
  } catch (e) { alert('Report se nepodařilo poslat: ' + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = '✉️ Poslat e-mailem'; } }
}
window.mesReportPoslatTlacitko = mesReportPoslatTlacitko;

function mesReportAutoNastav(on) { S.uiCfg = S.uiCfg || {}; S.uiCfg.reportEmail = !!on; save(); if (typeof showToast === 'function') showToast(on ? '✉️ Report přijde každý měsíc 4. den' : 'Automatický report vypnut'); }
window.mesReportAutoNastav = mesReportAutoNastav;

//  Minulý měsíc, pokud je dnes ≥ 4. den, ještě neodešel a v měsíci jsou transakce.
function mesReportAutoCil(D, dnes = new Date()) {
  const ui = D.uiCfg || {};
  if (ui.reportEmail === false || dnes.getDate() < 4) return null;
  const m = dnes.getMonth() === 0 ? 11 : dnes.getMonth() - 1, y = dnes.getMonth() === 0 ? dnes.getFullYear() - 1 : dnes.getFullYear();
  const klic = `${y}-${String(m + 1).padStart(2, '0')}`;
  if ((ui.reportSent || {})[klic]) return null;
  const ma = (D.transactions || []).some(t => String(t.date || '').slice(0, 7) === klic);
  return ma ? { m, y, klic } : null;
}
async function mesReportAuto() {
  try {
    if (typeof viewingUid !== 'undefined' && viewingUid) return;
    const cil = mesReportAutoCil(S); if (!cil || window._mesReportAutoBezi) return;
    window._mesReportAutoBezi = true;
    await mesReportPoslat(cil.m, cil.y, true);
    S.uiCfg = S.uiCfg || {}; S.uiCfg.reportSent = S.uiCfg.reportSent || {};
    S.uiCfg.reportSent[cil.klic] = Date.now(); save();
    if (typeof showToast === 'function') showToast(`✉️ Report za ${RP_MES[cil.m]} ti přišel e-mailem`);
  } catch (e) { console.warn('Automatický report:', e.message); }   // zkusí se při dalším otevření
  finally { window._mesReportAutoBezi = false; }
}
window.mesReportAuto = mesReportAuto;

//  Tisk / PDF: report v samostatném okně (bez menu appky), jinak stažení HTML.
function mesReportTisk() {
  const s = document.getElementById('rp4scale'); if (!s) return;
  const html = mesReportSamostatne(s.innerHTML, S.curMonth, S.curYear, true);
  const w = window.open('', '_blank');
  if (w) { w.document.open(); w.document.write(html); w.document.close(); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `FinanceFlow-report-${S.curYear}-${String(S.curMonth + 1).padStart(2, '0')}.html`; document.body.appendChild(a); a.click(); a.remove();
}
window.mesReportTisk = mesReportTisk;
