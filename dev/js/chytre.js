// FinanceFlow · v12.59 · chytre.js · 2026-11-17
// ══════════════════════════════════════════════════════════════════════
//  CHYTRÉ POHLEDY (S29, Milan 17. 11.: „něco, co ostatní aplikace nemají“) – čtyři karty nad daty, která appka už má:
//   🏷️ Skutečné slevy        · cesta: Analýzy → 🧮 Inflace → karta „Skutečné slevy“
//   📈 Co kdyby zdražilo      · cesta: Nástroje → 🧮 Kalkulačky → karta dole (v12.58 byla v Inflaci)
//   🍽️ Cena talíře            · cesta: Účtenky → 🧬 DNA nákupu → Živiny → karta „Cena talíře“
//   ⏱️ Skutečná hodinová mzda · cesta: Nástroje → 🧮 Kalkulačky → karta dole
//  Nic neukládají kromě nastavení v S.uiCfg.chytre (procento zdražení, dojíždění). Výpočty jsou čisté funkce (testy).
// ══════════════════════════════════════════════════════════════════════

const _chE = t => (typeof escHtml === 'function' ? escHtml(String(t == null ? '' : t)) : String(t == null ? '' : t));
const _chKc = v => (typeof fmtB === 'function' ? fmtB(Math.round(v)) : Math.round(v) + ' Kč');
const _chMed = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function chytreCfg() { return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.chytre) || {}; }
function chytreNastav(klic, hodnota) {
  if (typeof S === 'undefined') return;
  if (!S.uiCfg) S.uiCfg = {};
  S.uiCfg.chytre = Object.assign({}, S.uiCfg.chytre || {}, { [klic]: hodnota });
  if (typeof save === 'function') save();
}

// ══════════════════════════════════════════════════════════════════════
//  🏷️ SKUTEČNÉ SLEVY
//  obs = pozorování z _inflCollect().obs: { key, name, store, ts, unitPrice (zaplaceno za kus), spend, discounted }
//  Běžná cena položky = medián jejích cen BEZ akce. Úspora akce = (běžná − zaplacená) × kusů.
//  „Akce, která nebyla“ = zaplaceno v akci aspoň 98 % běžné ceny (nebo víc).
//  Akce bez jediné běžné ceny se nedají posoudit – počítají se zvlášť.
// ══════════════════════════════════════════════════════════════════════
function chytreSlevy(obs, odTs) {
  const podle = {};
  (obs || []).forEach(o => { if (o && o.key && o.unitPrice > 0) (podle[o.key] = podle[o.key] || []).push(o); });
  let usetreno = 0, akci = 0, posouzeno = 0, bezSrovnani = 0, utrataAkce = 0;
  const falesne = [], nej = [];
  Object.keys(podle).forEach(k => {
    const vse = podle[k], bezne = vse.filter(o => !o.discounted).map(o => o.unitPrice);
    const akce = vse.filter(o => o.discounted && (!odTs || o.ts >= odTs));
    if (!akce.length) return;
    akci += akce.length;
    if (!bezne.length) { bezSrovnani += akce.length; return; }
    const b = _chMed(bezne);
    let u = 0, kusu = 0;
    akce.forEach(o => {
      const ks = o.spend > 0 ? o.spend / o.unitPrice : 1, rozdil = (b - o.unitPrice) * ks;
      posouzeno++; utrataAkce += o.spend > 0 ? o.spend : o.unitPrice;
      if (o.unitPrice >= b * 0.98) falesne.push({ nazev: o.name, obchod: o.store, ts: o.ts, zaplaceno: o.unitPrice, bezna: b, navic: Math.max(0, (o.unitPrice - b) * ks) });
      else { u += rozdil; kusu += ks; }
    });
    if (u > 0) { usetreno += u; nej.push({ nazev: akce[akce.length - 1].name, usetreno: u, bezna: b, kusu }); }
  });
  nej.sort((a, b) => b.usetreno - a.usetreno); falesne.sort((a, b) => b.navic - a.navic || b.ts - a.ts);
  return { usetreno: Math.round(usetreno), akci, posouzeno, bezSrovnani, pocetFalesnych: falesne.length, falesne: falesne.slice(0, 5), nej: nej.slice(0, 5),
    podil: utrataAkce > 0 ? Math.round(usetreno / (utrataAkce + usetreno) * 100) : 0 };
}
function chytreSlevyCard(obs) {
  const rok = Date.now() - 365 * 864e5, X = chytreSlevy(obs, rok);
  const dt = ts => { const d = new Date(ts); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
  const c2 = v => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' Kč';
  let telo;
  if (!X.akci) telo = `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Za posledních 12 měsíců nemáš na účtenkách žádnou položku v akci.</div>`;
  else if (!X.posouzeno) telo = `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">V akci jsi koupil ${X.akci}×, ale u žádné z těch položek zatím nemám cenu bez akce, takže nevím, kolik jsi ušetřil. Stačí tutéž věc jednou koupit za běžnou cenu.</div>`;
  else telo = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem;color:var(--income)">${_chKc(X.usetreno)}</div><div style="font-size:.68rem;color:#a8aec8">opravdu ušetřeno za 12 měsíců</div></div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem;color:${X.pocetFalesnych ? 'var(--expense)' : 'var(--text)'}">${X.pocetFalesnych} z ${X.posouzeno}</div><div style="font-size:.68rem;color:#a8aec8">„akcí“ za tvou běžnou cenu nebo dráž</div></div>
    </div>
    ${X.nej.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Kde sleva opravdu byla</div>
    ${X.nej.map(r => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:.8rem;padding:6px 0;border-bottom:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere">${_chE(r.nazev)} <span style="color:#a8aec8;font-size:.7rem">běžně ${c2(r.bezna)}</span></span><b style="color:var(--income);white-space:nowrap">−${_chKc(r.usetreno)}</b></div>`).join('')}` : ''}
    ${X.falesne.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:12px 0 4px">Akce, které akcemi nebyly</div>
    ${X.falesne.map(r => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:.8rem;padding:6px 0;border-bottom:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere">${_chE(r.nazev)} <span style="color:#a8aec8;font-size:.7rem">${_chE(r.obchod)} · ${dt(r.ts)}</span></span><span style="white-space:nowrap;text-align:right">${c2(r.zaplaceno)}<br><span style="color:#a8aec8;font-size:.7rem">běžně ${c2(r.bezna)}</span></span></div>`).join('')}` : ''}
    <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Běžná cena = prostřední z cen, které jsi za tutéž položku zaplatil bez akce. Sleva se počítá proti ní, ne proti ceně na cenovce.${X.bezSrovnani ? ` ${X.bezSrovnani} ${X.bezSrovnani === 1 ? 'akční nákup nejde' : (X.bezSrovnani < 5 ? 'akční nákupy nejdou' : 'akčních nákupů nejde')} posoudit – tu věc jsi ještě nekoupil za běžnou cenu.` : ''}</div>`;
  return `<div class="card" style="margin-bottom:14px" id="chytreSlevy"><div class="card-header"><span class="card-title">🏷️ Skutečné slevy</span></div><div class="card-body">${telo}</div></div>`;
}

// ══════════════════════════════════════════════════════════════════════
//  📈 CO KDYBY ZDRAŽILO
//  Roční útrata po kategoriích z transakcí (posledních až 12 DOKONČENÝCH měsíců, přepočteno na rok)
//  a po druzích zboží z účtenek. Dopad = roční útrata × procento.
// ══════════════════════════════════════════════════════════════════════
function chytreRocniUtrata(D, now) {
  const dnes = now || new Date(), out = {}; let mesicu = 0;
  for (let i = 1; i <= 12; i++) {
    const d = new Date(dnes.getFullYear(), dnes.getMonth() - i, 1), txs = (getTx(d.getMonth(), d.getFullYear(), D) || [])
      .filter(t => t && t.type === 'expense' && !t.isBalancing && !t.splitParent && !(typeof isTransferTx === 'function' && isTransferTx(t)));
    if (!txs.length) { if (mesicu) break; continue; }
    mesicu++;
    txs.forEach(t => { const c = t.catId || t.category || ''; out[c] = (out[c] || 0) + txCZK(t, D); });
  }
  const kat = id => (D.categories || []).find(c => c && c.id === id);
  const radky = Object.keys(out).map(id => { const c = kat(id); return { id, nazev: c ? c.name : 'Nezařazeno', ikona: c ? (c.icon || '') : '', rocne: mesicu ? out[id] / mesicu * 12 : 0 }; })
    .filter(r => r.rocne > 0).sort((a, b) => b.rocne - a.rocne);
  return { mesicu, radky, celkem: radky.reduce((a, r) => a + r.rocne, 0) };
}
function chytreRocniDruhy(obs, now) {
  const ted = (now || new Date()).getTime(), od = ted - 365 * 864e5, mn = {}; let nejstarsi = ted;
  (obs || []).forEach(o => { if (!o || !(o.spend > 0) || o.ts < od || o.ts > ted) return; const n = (o.pod && o.pod.nazev) || null; if (!n) return; mn[n] = (mn[n] || 0) + o.spend; if (o.ts < nejstarsi) nejstarsi = o.ts; });
  const dni = Math.max(30, Math.round((ted - nejstarsi) / 864e5)), k = 365 / dni;
  return { dni, radky: Object.keys(mn).map(n => ({ nazev: n, rocne: mn[n] * k })).sort((a, b) => b.rocne - a.rocne) };
}
function chytreZdrazeniCard(D, obs) {
  const pct = [5, 10, 20].includes(+chytreCfg().zdrazeni) ? +chytreCfg().zdrazeni : 10;
  const K = chytreRocniUtrata(D), Dr = chytreRocniDruhy(obs);
  const radek = r => `<div style="display:grid;grid-template-columns:1fr auto auto;gap:10px;font-size:.8rem;padding:6px 0;border-bottom:1px solid var(--border);align-items:baseline"><span style="min-width:0;overflow-wrap:anywhere">${r.ikona ? r.ikona + ' ' : ''}${_chE(r.nazev)}</span><span style="color:#a8aec8;font-size:.72rem;white-space:nowrap">${_chKc(r.rocne)} / rok</span><b style="color:var(--expense);white-space:nowrap">+${_chKc(r.rocne * pct / 100)}</b></div>`;
  const telo = !K.mesicu ? `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Potřebuju aspoň jeden dokončený měsíc s výdaji.</div>` : `
    <div style="display:flex;gap:3px;background:var(--surface2);border-radius:9px;padding:3px;margin-bottom:10px">${[5, 10, 20].map(p => `<button class="tx-filt-btn" onclick="chytreZdrazeniPct(${p})" style="flex:1;${p === pct ? 'background:var(--income-bg);color:var(--income);font-weight:700' : ''}">+${p} %</button>`).join('')}</div>
    <div style="font-size:.78rem;line-height:1.55;margin-bottom:8px">Kdyby zdražilo <b>všechno</b> o ${pct} %, stálo by tě to <b style="color:var(--expense)">${_chKc(K.celkem * pct / 100)}</b> ročně navíc, tedy ${_chKc(K.celkem * pct / 100 / 12)} měsíčně.</div>
    <div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Na čem jsi nejcitlivější · kategorie</div>
    ${K.radky.slice(0, 6).map(radek).join('')}
    ${Dr.radky.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:12px 0 4px">Druhy zboží z účtenek</div>${Dr.radky.slice(0, 6).map(radek).join('')}` : ''}
    <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Kategorie: průměr ${K.mesicu} ${K.mesicu === 1 ? 'dokončeného měsíce' : 'dokončených měsíců'} přepočtený na rok.${Dr.radky.length ? ` Druhy zboží: účtenky za posledních ${Dr.dni} dní přepočtené na rok – jen to, co máš naskenované.` : ''} Počítá se se stejným množstvím jako dnes.</div>`;
  return `<div class="card" style="margin-bottom:14px" id="chytreZdrazeni"><div class="card-header"><span class="card-title">📈 Co kdyby zdražilo</span></div><div class="card-body">${telo}</div></div>`;
}
//  v12.59: karta je v Kalkulačkách → překreslí se jen ona (stránka zůstane, kde je)
function chytreZdrazeniPct(p) {
  chytreNastav('zdrazeni', p);
  const el = document.getElementById('chytreZdrazeni'); if (!el) return;
  const t = document.createElement('div'); t.innerHTML = chytreZdrazeniCard(getData(), (typeof _inflCollect === 'function' ? _inflCollect().obs : []));
  el.replaceWith(t.firstElementChild);
}

// ══════════════════════════════════════════════════════════════════════
//  🍽️ CENA TALÍŘE
//  Z účtenek za posledních 90 dní: kolik stojí 1 000 kcal a 100 g bílkovin z toho, co kupuješ.
//  polozky = [{ nazev, utrata, gramy (jedlé), kcal (na 100 g), bilkoviny (na 100 g) }]
// ══════════════════════════════════════════════════════════════════════
function chytreTalir(polozky) {
  const mn = {}; let utrata = 0, kcal = 0, bilk = 0;
  (polozky || []).forEach(p => {
    if (!p || !(p.utrata > 0) || !(p.gramy > 0)) return;
    const k = isFinite(p.kcal) && p.kcal > 0 ? p.kcal * p.gramy / 100 : 0, b = isFinite(p.bilkoviny) && p.bilkoviny > 0 ? p.bilkoviny * p.gramy / 100 : 0;
    if (!k && !b) return;
    const r = mn[p.nazev] = mn[p.nazev] || { nazev: p.nazev, utrata: 0, kcal: 0, bilk: 0, n: 0 };
    r.utrata += p.utrata; r.kcal += k; r.bilk += b; r.n++; utrata += p.utrata; kcal += k; bilk += b;
  });
  const radky = Object.values(mn).map(r => Object.assign(r, { naKcal: r.kcal >= 50 ? r.utrata / r.kcal * 1000 : null, naBilk: r.bilk >= 5 ? r.utrata / r.bilk * 100 : null }));
  const por = (pole, sm) => radky.filter(r => r[pole] != null).sort((a, b) => sm * (a[pole] - b[pole]));
  return { utrata, kcal, bilk, polozek: radky.length, naKcal: kcal > 0 ? utrata / kcal * 1000 : null, naBilk: bilk > 0 ? utrata / bilk * 100 : null,
    bilkLevne: por('naBilk', 1).slice(0, 5), bilkDrahe: por('naBilk', -1).slice(0, 3), kcalLevne: por('naKcal', 1).slice(0, 5) };
}
function chytreTalirPolozky(receipts, odIso, dep) {
  const out = [], seen = new Set();
  (receipts || []).forEach(r => {
    if (!r || !r.date || String(r.date).slice(0, 10) < odIso) return;
    const sig = `${r.store}|${r.date}|${Math.round((r.total || 0) * 100)}|${(r.items || []).length}`; if (seen.has(sig)) return; seen.add(sig);
    (r.items || []).forEach(it => {
      if (!it || !it.name) return;
      const utrata = dep.utrata(it); if (!(utrata > 0)) return;
      const n = dep.ziviny(it); if (!n || !dep.jeJidlo(it, true)) return;
      const g0 = dep.gramy(it); if (!(g0 > 0)) return;
      out.push({ nazev: (it.eanNazev || it.name || '').trim(), utrata, gramy: n.zdroj === 'nutri' && n.jedle > 0 && n.jedle < 1 ? g0 * n.jedle : g0, kcal: parseFloat(n.kcal), bilkoviny: parseFloat(n.bilkoviny), zdroj: n.zdroj || '' });
    });
  });
  return out;
}
function chytreTalirHTML() {
  if (typeof dnaKartaPolozky !== 'function' || typeof dnaMnozstvi !== 'function' || typeof dnaJeJidlo !== 'function') return '';
  const od = new Date(Date.now() - 90 * 864e5), odIso = `${od.getFullYear()}-${String(od.getMonth() + 1).padStart(2, '0')}-${String(od.getDate()).padStart(2, '0')}`;
  const produkt = e => (typeof eanProduktZCache === 'function') ? eanProduktZCache(e) : null;
  const kartaLok = it => (it.ean || typeof mapaKartaLok !== 'function' || typeof normName !== 'function') ? null : mapaKartaLok({ klic: normName(it.name || '') });
  const nutri = it => typeof nutriProPolozku === 'function' ? nutriProPolozku(it) : null;
  const P = chytreTalirPolozky(S.receipts || [], odIso, { utrata: it => (typeof lineAmt === 'function' ? lineAmt(it) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1)),
    ziviny: it => (dnaKartaPolozky(it, produkt, kartaLok, nutri) || {}).n || null, jeJidlo: dnaJeJidlo, gramy: dnaMnozstvi });
  const T = chytreTalir(P), zNutri = P.some(p => p.zdroj === 'nutri');
  const c1 = v => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: v < 100 ? 1 : 0 }).format(v) + ' Kč';
  const radek = (r, pole) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:.8rem;padding:6px 0;border-bottom:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere">${_chE(r.nazev)}</span><b style="white-space:nowrap">${c1(r[pole])}</b></div>`;
  const telo = T.polozek < 3 ? `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Za posledních 90 dní znám živiny i váhu jen u ${T.polozek} ${T.polozek === 1 ? 'potraviny' : 'potravin'}. Až jich bude víc (karty výrobků, vážené zboží), spočítám, kolik tě stojí kalorie a bílkoviny.</div>` : `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem">${T.naKcal != null ? c1(T.naKcal) : '—'}</div><div style="font-size:.68rem;color:#a8aec8">za 1 000 kcal</div></div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem">${T.naBilk != null ? c1(T.naBilk) : '—'}</div><div style="font-size:.68rem;color:#a8aec8">za 100 g bílkovin</div></div>
    </div>
    ${T.bilkLevne.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Nejlevnější bílkoviny v tvém košíku · za 100 g</div>${T.bilkLevne.map(r => radek(r, 'naBilk')).join('')}` : ''}
    ${T.bilkDrahe.length > 1 ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:12px 0 4px">Nejdražší bílkoviny · za 100 g</div>${T.bilkDrahe.map(r => radek(r, 'naBilk')).join('')}` : ''}
    ${T.kcalLevne.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:12px 0 4px">Nejvíc energie za korunu · za 1 000 kcal</div>${T.kcalLevne.map(r => radek(r, 'naKcal')).join('')}` : ''}
    <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Z účtenek za posledních 90 dní, jen potraviny se známými živinami a váhou (${T.polozek} druhů, útrata ${_chKc(T.utrata)}). Levná kalorie není totéž co zdravé jídlo – ber to jako pohled na cenu, ne jako radu, co jíst.${zNutri && typeof nutriCitaceHTML === 'function' ? '<br>' + nutriCitaceHTML() : ''}</div>`;
  return `<div class="card" style="margin-top:14px" id="chytreTalir"><div class="card-header"><span class="card-title">🍽️ Cena talíře</span></div><div class="card-body">${telo}</div></div>`;
}

// ══════════════════════════════════════════════════════════════════════
//  ⏱️ SKUTEČNÁ HODINOVÁ MZDA
//  Čistá hodinovka (z výplatnic, kalkHodinovka) po odečtení dojíždění:
//    skutečná = (čistá mzda − náklady na cestu) ÷ (placené hodiny + hodiny na cestě)
//  v = { hodinovka, hodinDen, dni, kmTam, minTam, kcKm }
// ══════════════════════════════════════════════════════════════════════
function chytreMzda(v) {
  const n = x => (isFinite(+x) && +x > 0) ? +x : 0;
  const hodinovka = n(v.hodinovka), hodinDen = n(v.hodinDen) || 8, dni = n(v.dni), kmTam = n(v.kmTam), minTam = n(v.minTam), kcKm = n(v.kcKm);
  if (!hodinovka || !dni) return null;
  const placeneH = hodinDen * dni, mzda = hodinovka * placeneH;
  const cestaKc = kmTam * 2 * dni * kcKm, cestaH = minTam * 2 * dni / 60;
  const skutecna = (mzda - cestaKc) / (placeneH + cestaH);
  return { mzda: Math.round(mzda), placeneH, cestaKc: Math.round(cestaKc), cestaH: Math.round(cestaH * 10) / 10, skutecna: Math.round(skutecna * 10) / 10,
    rozdil: Math.round((hodinovka - skutecna) * 10) / 10, pct: Math.round((1 - skutecna / hodinovka) * 100),
    denCestaKc: Math.round(kmTam * 2 * kcKm), denCestaMin: Math.round(minTam * 2), rocneCestaKc: Math.round(cestaKc * 12), rocneCestaH: Math.round(cestaH * 12) };
}
function chytreMzdaVstup(D) {
  const c = chytreCfg().mzda || {}, H = typeof kalkHodinovka === 'function' ? kalkHodinovka(D) : { kc: 0, zdroj: 'nic' };
  const cfg = (D && D.workCal) || (typeof S !== 'undefined' && S.workCal) || {};
  return { hodinovka: c.hodinovka > 0 ? c.hodinovka : H.kc, hodinovkaZdroj: c.hodinovka > 0 ? 'rucne' : H.zdroj, hodinDen: c.hodinDen > 0 ? c.hodinDen : (cfg.hpd > 0 ? cfg.hpd : 8),
    dni: c.dni > 0 ? c.dni : 21, kmTam: c.kmTam > 0 ? c.kmTam : 0, minTam: c.minTam > 0 ? c.minTam : 0, kcKm: c.kcKm > 0 ? c.kcKm : 0 };
}
function chytreMzdaVysledek(v) {
  const R = chytreMzda(v), c1 = x => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(x);
  if (!R) return `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Doplň čistou hodinovku a počet pracovních dní.</div>`;
  if (!v.kmTam && !v.minTam) return `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Doplň, jak daleko a jak dlouho jezdíš do práce. Bez dojíždění je skutečná hodinovka stejná jako čistá: <b style="color:var(--text)">${c1(v.hodinovka)} Kč</b>.</div>`;
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem">${c1(v.hodinovka)} Kč</div><div style="font-size:.68rem;color:#a8aec8">čistá hodinovka</div></div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem;color:${R.skutecna < v.hodinovka ? 'var(--expense)' : 'var(--text)'}">${c1(R.skutecna)} Kč</div><div style="font-size:.68rem;color:#a8aec8">skutečná, s dojížděním</div></div>
    </div>
    <div style="font-size:.8rem;line-height:1.6">Dojíždění ti z každé hodiny ukrojí <b>${c1(R.rozdil)} Kč</b> (${R.pct} %).
      Každý pracovní den jsi na cestě <b>${R.denCestaMin} min</b>${R.denCestaKc ? ` a projedeš <b>${_chKc(R.denCestaKc)}</b>` : ''}.
      Za rok je to <b>${R.rocneCestaH} hodin</b>${R.rocneCestaKc ? ` a <b>${_chKc(R.rocneCestaKc)}</b>` : ''}.</div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Výpočet: (${_chKc(R.mzda)} čistého − ${_chKc(R.cestaKc)} za cestu) ÷ (${c1(R.placeneH)} placených hodin + ${c1(R.cestaH)} hodin na cestě) za měsíc.</div>`;
}
function chytreMzdaCard(D) {
  const v = chytreMzdaVstup(D);
  const zd = v.hodinovkaZdroj === 'vyplatnice' ? 'z tvých výplatnic' : v.hodinovkaZdroj === 'odhad' ? 'odhad z příjmu ÷ 160 h' : v.hodinovkaZdroj === 'rucne' ? 'zadaná ručně' : 'doplň ručně';
  const pole = (id, popis, hodnota, pozn, krok) => `<div><label for="chMz_${id}" style="font-size:.72rem;color:#a8aec8;display:block;margin-bottom:3px">${popis}</label><input class="fi" id="chMz_${id}" type="number" inputmode="decimal" min="0" step="${krok || 1}" value="${hodnota || ''}" placeholder="${pozn || ''}" oninput="chytreMzdaZmena()" style="width:100%"></div>`;
  return `<div class="card" style="margin-bottom:14px" id="chytreMzda"><div class="card-header"><span class="card-title">⏱️ Skutečná hodinová mzda</span></div><div class="card-body">
    <div style="font-size:.78rem;color:#a8aec8;line-height:1.55;margin-bottom:10px">Kolik si za hodinu opravdu odneseš, když započítáš cestu do práce – její cenu i čas.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
      ${pole('hodinovka', `Čistá hodinovka (Kč) · ${zd}`, v.hodinovka, '', 1)}
      ${pole('hodinDen', 'Placených hodin denně', v.hodinDen, '8', 0.5)}
      ${pole('dni', 'Pracovních dní v měsíci', v.dni, '21', 1)}
      ${pole('kmTam', 'Cesta tam (km)', v.kmTam, 'např. 18', 1)}
      ${pole('minTam', 'Cesta tam (minut)', v.minTam, 'např. 25', 1)}
      ${pole('kcKm', 'Náklady na km (Kč)', v.kcKm, 'Vozidla → Cena za km', 0.1)}
    </div>
    <div id="chytreMzdaVysl">${chytreMzdaVysledek(v)}</div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Cenu za km najdeš ve Vozidlech; jezdíš-li MHD, vyděl měsíční jízdné ujetými km, nebo nech 0 a počítej jen čas.</div>
  </div></div>`;
}
//  Píše se do pole → uložit a přepočítat jen výsledek (stránka se nepřekresluje, klávesnice zůstane).
function chytreMzdaZmena() {
  const g = id => { const e = document.getElementById('chMz_' + id), x = e ? parseFloat(String(e.value).replace(',', '.')) : NaN; return isFinite(x) && x > 0 ? x : 0; };
  const m = { hodinovka: g('hodinovka'), hodinDen: g('hodinDen'), dni: g('dni'), kmTam: g('kmTam'), minTam: g('minTam'), kcKm: g('kcKm') };
  const auto = typeof kalkHodinovka === 'function' ? kalkHodinovka(getData()).kc : 0;
  chytreNastav('mzda', Object.assign({}, m, { hodinovka: m.hodinovka === auto ? 0 : m.hodinovka }));   // 0 = dál brát z výplatnic
  const el = document.getElementById('chytreMzdaVysl'); if (el) el.innerHTML = chytreMzdaVysledek(Object.assign({}, m, { hodinDen: m.hodinDen || 8 }));
}

if (typeof window !== 'undefined') Object.assign(window, { chytreSlevy, chytreSlevyCard, chytreRocniUtrata, chytreRocniDruhy, chytreZdrazeniCard, chytreZdrazeniPct, chytreTalir, chytreTalirPolozky, chytreTalirHTML, chytreMzda, chytreMzdaVstup, chytreMzdaCard, chytreMzdaZmena, chytreMzdaVysledek, chytreNastav });
