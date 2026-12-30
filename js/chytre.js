// FinanceFlow · v13.32 · chytre.js · 2026-12-30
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
  //  v13.29 (Milan: výraznější nadpis, větší mezery mezi položkou a cenou): ceny ve vlastních sloupcích pod sebou
  const sl = 'display:grid;grid-template-columns:minmax(0,1fr) 84px 84px;gap:14px;align-items:baseline';
  const nadpis = (barva, t, h) => `<div style="margin-top:22px;font-size:1rem;font-weight:800;color:var(--text);border-left:4px solid ${barva};padding-left:10px;line-height:1.3">${t}</div><div style="${sl};padding:6px 0"><span></span>${h.map(x => `<span style="font-size:.74rem;color:#c9cede;text-align:right">${x}</span>`).join('')}</div>`;
  const radek = (nazev, pod, a, b, barva) => `<div style="${sl};padding:10px 0;border-top:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere;font-size:.9rem;font-weight:600">${_chE(nazev)}${pod ? `<span style="display:block;font-size:.76rem;font-weight:400;color:#c9cede;margin-top:3px">${pod}</span>` : ''}</span><span style="text-align:right;white-space:nowrap;font-size:.84rem;color:#c9cede">${a}</span><b style="text-align:right;white-space:nowrap;font-size:.9rem;color:${barva}">${b}</b></div>`;
  let telo;
  if (!X.akci) telo = `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Za posledních 12 měsíců nemáš na účtenkách žádnou položku v akci.</div>`;
  else if (!X.posouzeno) telo = `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">V akci jsi koupil ${X.akci}×, ale u žádné z těch položek zatím nemám cenu bez akce, takže nevím, kolik jsi ušetřil. Stačí tutéž věc jednou koupit za běžnou cenu.</div>`;
  else telo = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-weight:800;font-size:1.4rem;color:var(--income)">${_chKc(X.usetreno)}</div><div style="font-size:.78rem;color:#c9cede;margin-top:2px">opravdu ušetřeno za 12 měsíců</div></div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-weight:800;font-size:1.4rem;color:${X.pocetFalesnych ? 'var(--expense)' : 'var(--text)'}">${X.pocetFalesnych} z ${X.posouzeno}</div><div style="font-size:.78rem;color:#c9cede;margin-top:2px">„akcí“ za tvou běžnou cenu nebo dráž</div></div>
    </div>
    ${X.nej.length ? nadpis('var(--income)', 'Kde sleva opravdu byla', ['běžná cena', 'ušetřeno'])
      + X.nej.map(r => radek(r.nazev, '', c2(r.bezna), `− ${_chKc(r.usetreno)}`, 'var(--income)')).join('') : ''}
    ${X.falesne.length ? nadpis('var(--expense)', 'Akce, které akcemi nebyly', ['běžná cena', 'zaplaceno'])
      + X.falesne.map(r => radek(r.nazev, `${_chE(r.obchod)} · ${dt(r.ts)}`, c2(r.bezna), c2(r.zaplaceno), 'var(--text)')).join('') : ''}
    <div style="font-size:.78rem;color:#c9cede;margin-top:14px;line-height:1.55">Běžná cena = prostřední z cen, které jsi za tutéž položku zaplatil bez akce. Sleva se počítá proti ní, ne proti ceně na cenovce.${X.bezSrovnani ? ` ${X.bezSrovnani} ${X.bezSrovnani === 1 ? 'akční nákup nejde' : (X.bezSrovnani < 5 ? 'akční nákupy nejdou' : 'akčních nákupů nejde')} posoudit – tu věc jsi ještě nekoupil za běžnou cenu.` : ''}</div>`;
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
//  v12.69 (Milan: „z Co kdyby zdražilo udělej rozklikávací kartu s grafem a posuvníkem procent“):
//  procento 1–30 % posuvníkem; při posunu se přepočte jen výsledek a graf (stránka se nepřekresluje).
function chytreZdrazeniPctAkt() { const p = Math.round(+chytreCfg().zdrazeni); return p >= 1 && p <= 30 ? p : 10; }
function chytreZdrazeniTeaser(D) {
  const K = chytreRocniUtrata(D), p = chytreZdrazeniPctAkt();
  return K.mesicu ? { hlavni: `+${_chKc(K.celkem * p / 100)} ročně`, pod: `kdyby všechno zdražilo o ${p} % · ${_chKc(K.celkem * p / 100 / 12)} měsíčně` } : { hlavni: '–', pod: 'chybí dokončený měsíc s výdaji' };
}
function chytreZdrazeniVysledek(K, Dr, pct) {
  const sloupce = (radky, barva) => { const top = radky.slice(0, 8), mx = Math.max(1, ...top.map(r => r.rocne * pct / 100));
    return top.map(r => { const v = r.rocne * pct / 100; return `<div style="display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;font-size:.76rem;padding:3px 0">
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.ikona ? r.ikona + ' ' : ''}${_chE(r.nazev)}</span>
      <div style="height:12px;border-radius:6px;background:var(--surface2)"><div style="height:100%;width:${Math.max(2, v / mx * 100)}%;border-radius:6px;background:${barva}"></div></div>
      <b style="white-space:nowrap;color:var(--expense)">+${_chKc(v)}</b></div>`; }).join(''); };
  return `<div style="font-size:.84rem;line-height:1.55;margin-bottom:8px">Kdyby zdražilo <b>všechno</b> o <b>${pct} %</b>, stálo by tě to <b style="color:var(--expense)">${_chKc(K.celkem * pct / 100)}</b> ročně navíc, tedy ${_chKc(K.celkem * pct / 100 / 12)} měsíčně.</div>
    <div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Kolik navíc ročně · kategorie</div>
    <div role="img" aria-label="Graf: o kolik by ročně podražily největší kategorie">${sloupce(K.radky, '#f87171')}</div>
    ${Dr.radky.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:12px 0 4px">Druhy zboží z účtenek</div>${sloupce(Dr.radky, '#fbbf24')}` : ''}`;
}
function chytreZdrazeniTelo(D, obs) {
  const pct = chytreZdrazeniPctAkt(), K = chytreRocniUtrata(D), Dr = chytreRocniDruhy(obs);
  if (!K.mesicu) return `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">Potřebuju aspoň jeden dokončený měsíc s výdaji.</div>`;
  window._chZdr = { K, Dr };
  return `<label for="chZdrPct" style="display:flex;justify-content:space-between;font-size:.78rem;color:#a8aec8;margin-bottom:4px"><span>Zdražení</span><b id="chZdrPctT" style="color:var(--text)">${pct} %</b></label>
    <input id="chZdrPct" type="range" min="1" max="30" step="1" value="${pct}" style="width:100%;accent-color:#f87171;margin-bottom:10px" oninput="chytreZdrazeniPct(this.value, true)" onchange="chytreZdrazeniPct(this.value)">
    <div id="chZdrVysl">${chytreZdrazeniVysledek(K, Dr, pct)}</div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Kategorie: průměr ${K.mesicu} ${K.mesicu === 1 ? 'dokončeného měsíce' : 'dokončených měsíců'} přepočtený na rok.${Dr.radky.length ? ` Druhy zboží: účtenky za posledních ${Dr.dni} dní přepočtené na rok – jen to, co máš naskenované.` : ''} Počítá se se stejným množstvím jako dnes.</div>`;
}
function chytreZdrazeniCard(D, obs) {
  return `<div class="card" style="margin-bottom:14px" id="chytreZdrazeni"><div class="card-header"><span class="card-title">📈 Co kdyby zdražilo</span></div><div class="card-body">${chytreZdrazeniTelo(D, obs)}</div></div>`;
}
//  Posuvník: při tažení jen přepočet (bez ukládání), po puštění uložit.
function chytreZdrazeniPct(p, jenNahled) {
  p = Math.min(30, Math.max(1, Math.round(+p) || 10));
  const z = window._chZdr, v = document.getElementById('chZdrVysl'), tt = document.getElementById('chZdrPctT');
  if (z && v) v.innerHTML = chytreZdrazeniVysledek(z.K, z.Dr, p);
  if (tt) tt.textContent = p + ' %';
  if (jenNahled) return;
  chytreNastav('zdrazeni', p);
  if (typeof kalkPrepocti === 'function') kalkPrepocti('zdrazeni');
}

// ══════════════════════════════════════════════════════════════════════
//  🍽️ CENA TALÍŘE
//  Z účtenek za zvolený měsíc (do v12.80 za 90 dní): kolik stojí 1 000 kcal a 100 g bílkovin z toho, co kupuješ.
//  polozky = [{ nazev, utrata, gramy (jedlé), kcal (na 100 g), bilkoviny (na 100 g) }]
// ══════════════════════════════════════════════════════════════════════
//  v12.69 (Milan: „Cena talíře je velmi obecná – proč tam nejsou cukry, tuky…? Srovnání potravin?“):
//  + složení energie, cukry/tuky/sůl/vláknina na 1 000 kcal, odkud se berou, srovnání dvou potravin.
//  Bílkoviny se řadí jen u potravin, které jsou zdrojem bílkovin (≥ 5 g / 100 g) – citron za 1 054 Kč / 100 g bílkovin nic neříká.
const CH_TALIR_Z = [['cukry', 'Cukry', 'g'], ['tuky', 'Tuky', 'g'], ['nasycene', 'z toho nasycené', 'g'], ['sul', 'Sůl', 'g'], ['vlaknina', 'Vláknina', 'g']];
function chytreTalir(polozky) {
  const mn = {}, sum = { utrata: 0, gramy: 0, kcal: 0, bilk: 0, cukry: 0, tuky: 0, nasycene: 0, sul: 0, vlaknina: 0 };
  const kl = n => String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  (polozky || []).forEach(p => {
    if (!p || !(p.utrata > 0) || !(p.gramy > 0)) return;
    const g = v => isFinite(v) && v > 0 ? v * p.gramy / 100 : 0;
    const k = g(p.kcal), b = g(p.bilkoviny);
    if (!k && !b) return;
    const key = kl(p.nazev) || p.nazev;
    const r = mn[key] = mn[key] || { nazev: p.nazev, utrata: 0, gramy: 0, kcal: 0, bilk: 0, cukry: 0, tuky: 0, nasycene: 0, sul: 0, vlaknina: 0, n: 0 };
    const pr = { utrata: p.utrata, gramy: p.gramy, kcal: k, bilk: b, cukry: g(p.cukry), tuky: g(p.tuky), nasycene: g(p.nasycene), sul: g(p.sul), vlaknina: g(p.vlaknina) };
    Object.keys(pr).forEach(x => { r[x] += pr[x]; sum[x] += pr[x]; }); r.n++;
  });
  const radky = Object.values(mn).map(r => Object.assign(r, {
    naKcal: r.kcal >= 50 ? r.utrata / r.kcal * 1000 : null,
    naBilk: r.bilk >= 5 && r.bilk / r.gramy * 100 >= 5 ? r.utrata / r.bilk * 100 : null,
    naKg: r.utrata / r.gramy * 1000,
    na100: { kcal: r.kcal / r.gramy * 100, bilk: r.bilk / r.gramy * 100, cukry: r.cukry / r.gramy * 100, tuky: r.tuky / r.gramy * 100, nasycene: r.nasycene / r.gramy * 100, sul: r.sul / r.gramy * 100, vlaknina: r.vlaknina / r.gramy * 100 } }));
  const por = (pole, sm) => radky.filter(r => r[pole] != null).sort((a, b) => sm * (a[pole] - b[pole]));
  const eB = sum.bilk * 4, eT = sum.tuky * 9, eO = Math.max(0, sum.kcal - eB - eT), eS = eB + eT + eO;
  const zdroje = {}; CH_TALIR_Z.forEach(([z]) => { zdroje[z] = sum[z] > 0 ? radky.filter(r => r[z] > 0).sort((a, b) => b[z] - a[z]).slice(0, 5).map(r => ({ nazev: r.nazev, g: r[z], podil: r[z] / sum[z] })) : []; });
  return { utrata: sum.utrata, kcal: sum.kcal, bilk: sum.bilk, gramy: sum.gramy, polozek: radky.length, radky: radky.sort((a, b) => b.utrata - a.utrata),
    naKcal: sum.kcal > 0 ? sum.utrata / sum.kcal * 1000 : null, naBilk: sum.bilk > 0 ? sum.utrata / sum.bilk * 100 : null, naKg: sum.gramy > 0 ? sum.utrata / sum.gramy * 1000 : null,
    energie: eS > 0 ? { bilk: eB / eS, tuky: eT / eS, ostatni: eO / eS } : null,
    na1000: sum.kcal > 0 ? Object.fromEntries(CH_TALIR_Z.map(([z]) => [z, sum[z] / sum.kcal * 1000])) : null,
    zdroje, bilkLevne: por('naBilk', 1).slice(0, 5), bilkDrahe: por('naBilk', -1).slice(0, 3), kcalLevne: por('naKcal', 1).slice(0, 5) };
}
//  v12.81: doIso (volitelné, bez toho dne) – 🥗 Výživa počítá jen zvolený měsíc
function chytreTalirPolozky(receipts, odIso, dep, doIso) {
  const out = [], seen = new Set();
  (receipts || []).forEach(r => {
    if (!r || !r.date || String(r.date).slice(0, 10) < odIso) return;
    if (doIso && String(r.date).slice(0, 10) >= doIso) return;
    const sig = `${r.store}|${r.date}|${Math.round((r.total || 0) * 100)}|${(r.items || []).length}`; if (seen.has(sig)) return; seen.add(sig);
    (r.items || []).forEach(it => {
      if (!it || !it.name) return;
      const utrata = dep.utrata(it); if (!(utrata > 0)) return;
      const n = dep.ziviny(it); if (!n || !dep.jeJidlo(it, true)) return;
      const g0 = dep.gramy(it); if (!(g0 > 0)) return;
      out.push({ datum: String(r.date).slice(0, 10), nazev: (it.eanNazev || it.name || '').trim(), utrata, gramy: n.zdroj === 'nutri' && n.jedle > 0 && n.jedle < 1 ? g0 * n.jedle : g0, kcal: parseFloat(n.kcal), bilkoviny: parseFloat(n.bilkoviny), cukry: parseFloat(n.cukry), tuky: parseFloat(n.tuky), nasycene: parseFloat(n.nasycene), sul: parseFloat(n.sul), vlaknina: parseFloat(n.vlaknina), zdroj: n.zdroj || '' });
    });
  });
  return out;
}
// ── v13.32 · TODO-430: vývoj ceny 1 000 kcal po měsících (vlastní „inflace jídla“) ──
//  Jeden průchod účtenkami za 12 měsíců do zvoleného; každý měsíc stejný výpočet jako dlaždice „za 1 000 kcal“.
//  Měsíc s méně než CH_TALIR_MIN druhy potravin se neukáže (jeden nákup by křivku rozhodil).
const CH_TALIR_MIN = 5;
function chytreTalirVyvoj(receipts, m, y, dep) {
  const iso = t => `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`, konec = y * 12 + m;
  const P = chytreTalirPolozky(receipts, iso(konec - 11) + '-01', dep, iso(konec + 1) + '-01'), sk = {};
  P.forEach(p => { const k = p.datum.slice(0, 7); (sk[k] = sk[k] || []).push(p); });
  return Array.from({ length: 12 }, (_, i) => { const t = konec - 11 + i, T = sk[iso(t)] ? chytreTalir(sk[iso(t)]) : null, n = T ? T.polozek : 0;
    return { ym: t, n, v: T && n >= CH_TALIR_MIN ? T.naKcal : null }; });
}
//  Rok účtenek je tisíce položek – klepání do grafu a přepínače je nemají počítat pokaždé znovu (platí 15 s a stejná data).
let _chTalirMezi = null;
function _chTalirVyvojMezi(m, y, dep) {
  const R = S.receipts || [], uc = S.uiCfg || {}, podpis = [m, y, R.length, R.reduce((a, r) => a + ((r && r.total) || 0) + ((r && r.items) || []).length, 0), Object.keys(uc.karty || {}).length, Object.keys(uc.nebaleneDruh || {}).length, !!window._vyzRokNacita].join('|');
  if (!_chTalirMezi || _chTalirMezi.podpis !== podpis || Date.now() - _chTalirMezi.kdy > 15000 || window._vyzRokNacita) _chTalirMezi = { podpis, kdy: Date.now(), V: chytreTalirVyvoj(R, m, y, dep) };
  return _chTalirMezi.V;
}
function chytreTalirVyvojHTML(V, st, dnesYm) {
  const M = typeof CZ_M !== 'undefined' ? CZ_M : ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
  const kc = v => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v), ma = V.filter(x => x.v != null);
  const nacita = typeof window !== 'undefined' && window._vyzRokNacita ? '<div style="font-size:.74rem;color:#fbbf24;margin-top:6px">⏳ Načítám karty výrobků z minulých měsíců, čísla se ještě mohou změnit.</div>' : '';
  if (ma.length < 2) return `<div style="font-size:.78rem;color:#c9cede;line-height:1.55;background:var(--surface2);border-radius:10px;padding:10px 12px">Vývoj se ukáže, až budou aspoň 2 měsíce, ve kterých znám živiny a váhu u ${CH_TALIR_MIN} druhů potravin. Zatím ${ma.length === 1 ? 'je takový 1 měsíc' : 'žádný takový není'}.</div>${nacita}`;
  let i = st.mes != null ? V.findIndex(x => x.ym === st.mes && x.v != null) : -1; if (i < 0) i = V.indexOf(ma[ma.length - 1]);
  const b = V[i], pred = V.slice(0, i).filter(x => x.v != null).pop(), W = 350, H = 168, pb = 24, pt = 22, sl = W / 12, mx = Math.max(...ma.map(x => x.v)) * 1.05, Y = v => pt + (1 - v / mx) * (H - pt - pb);
  const rz = pred ? b.v - pred.v : null;
  const komu = x => ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'][x % 12];
  return `<div aria-live="polite" style="display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;background:var(--surface2);border-radius:10px;padding:10px 12px;margin-bottom:8px;font-size:.8rem">
      <b>${M[b.ym % 12]} ${Math.floor(b.ym / 12)}</b><b style="font-size:1.05rem">${kc(b.v)} Kč</b>${rz != null ? `<span style="color:${Math.abs(rz) < .05 ? '#c9cede' : rz > 0 ? 'var(--expense)' : 'var(--income)'}">${Math.abs(rz) < .05 ? 'beze změny proti' : `${rz > 0 ? '+' : '−'} ${kc(Math.abs(rz))} Kč (${Math.round(Math.abs(rz) / pred.v * 100)} %) proti`} ${komu(pred.ym)} ${Math.floor(pred.ym / 12) !== Math.floor(b.ym / 12) ? Math.floor(pred.ym / 12) : ''}</span>` : ''}
      <span style="color:#a8aec8;font-size:.74rem">${b.n} druhů potravin${b.ym === dnesYm ? ' · měsíc ještě běží' : ''}</span></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:640px;height:auto;display:block;margin:0 auto" role="img" aria-label="Cena 1 000 kcal po měsících">
      <line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" stroke="var(--border2)"/>
      ${V.map((x, k) => { const cx = sl * (k + .5), on = k === i; return (x.v == null ? `<text x="${cx}" y="${H - pb - 6}" text-anchor="middle" font-size="11" fill="#8b93ad">–</text>`
        : `<rect x="${(cx - sl * .33).toFixed(1)}" y="${Y(x.v).toFixed(1)}" width="${(sl * .66).toFixed(1)}" height="${(H - pb - Y(x.v)).toFixed(1)}" rx="3" fill="${on ? '#fb923c' : '#60a5fa'}" opacity="${x.ym === dnesYm && !on ? .55 : 1}"/><text x="${cx}" y="${(Y(x.v) - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="${on ? 700 : 400}" fill="${on ? '#fff' : '#c9cede'}">${Math.round(x.v)}</text>`)
        + `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="${on ? '#fff' : '#c9cede'}">${['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'][x.ym % 12]}</text>${x.v == null ? '' : `<rect x="${(sl * k).toFixed(1)}" y="0" width="${sl.toFixed(1)}" height="${H}" fill="transparent" style="cursor:pointer" onclick="chytreTalirNastav('mes',${x.ym})"/>`}`; }).join('')}</svg>
    <div style="font-size:.74rem;color:#a8aec8;line-height:1.5;margin-top:4px">Kč za 1 000 kcal, klepni na měsíc. Číslem hýbou ceny i to, co kupuješ: víc pečiva ho sníží, víc masa a zeleniny zvýší. Samotné zdražení stejných věcí ukazuje 📈 Inflace.</div>${nacita}`;
}
//  TODO-429: přepočet na osobu a den – ze STEJNÝCH čísel jako 🥗 Souhrn měsíce (V = vyzivaData), nic se nedopočítává.
function chytreTalirOsoby(n) { if (typeof S === 'undefined' || (typeof viewingUid !== 'undefined' && viewingUid)) return; S.uiCfg = S.uiCfg || {}; S.uiCfg.talirOsob = n; if (typeof save === 'function') save(); chytreTalirNastav('_', 0); }
function chytreTalirOsobaHTML(V, osob) {
  if (!V || !V.d || !(V.d.pokrytaUtrata > 0)) return '';
  const c = (v, d) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: d || 0 }).format(v), k = osob ? V.dni * osob : 0;
  const dl = (v, l, p) => `<div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center;min-width:0"><div style="font-family:Syne;font-weight:800;font-size:1.1rem;white-space:nowrap">${v}</div><div style="font-size:.7rem;color:#c9cede;margin-top:2px">${l}</div>${p ? `<div style="font-size:.66rem;color:#a8aec8">${p}</div>` : ''}</div>`;
  return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:8px"><span style="font-size:.8rem;color:#c9cede">Pro kolik lidí nakupuješ?</span>
      <span role="radiogroup" aria-label="Počet lidí" style="display:flex;gap:4px">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" role="radio" aria-checked="${n === osob}" onclick="chytreTalirOsoby(${n})" style="font:inherit;font-weight:700;width:38px;height:38px;border-radius:10px;cursor:pointer;border:1px solid ${n === osob ? 'var(--income)' : 'var(--border2)'};background:${n === osob ? 'rgba(74,222,128,.16)' : 'var(--surface2)'};color:${n === osob ? 'var(--income)' : 'var(--text)'}">${n}</button>`).join('')}</span></div>`
    + (!osob ? '<div style="font-size:.78rem;color:#a8aec8;line-height:1.5">Vyber počet a uvidíš, kolik korun, energie a bílkovin vychází na jednoho člověka a den.</div>'
      : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${dl(c(V.d.pokrytaUtrata / k) + ' Kč', 'cena')}${dl(c(V.d.sum.kcal / k) + ' kcal', 'energie', 'referenční příjem 2 000')}${dl(c((V.d.sum.bilkoviny || 0) / k) + ' g', 'bílkoviny', 'referenční příjem 50 g')}</div>
      <div style="font-size:.74rem;color:#a8aec8;line-height:1.5;margin-top:6px">Ze stejných potravin jako Souhrn měsíce: ${V.d.pokryti} % útraty za jídlo ÷ ${V.dni} ${V.dni === 1 ? 'den' : V.dni < 5 ? 'dny' : 'dní'} ÷ ${osob} ${osob === 1 ? 'člověk' : osob < 5 ? 'lidé' : 'lidí'}. ${V.d.pokryti < 100 ? `Zbytek se nedopočítává, skutečnost je vyšší. Celá útrata za jídlo a pití z účtenek: <b style="color:#c9cede">${c(V.d.jidloUtrata / k)} Kč</b> na osobu a den.` : ''}</div>`);
}
function chytreTalirNastav(k, val) {
  const st = window._chTalir || (window._chTalir = { z: 'cukry', a: '', b: '' }); st[k] = val;
  const el = document.getElementById('chytreTalir'); if (!el) return;
  const t = document.createElement('div'); t.innerHTML = chytreTalirHTML(); if (t.firstElementChild) el.replaceWith(t.firstElementChild);
}
//  v12.81 (Milan, S30: „proč je Cena talíře za 90 dní, když je to stránka měsíce?“): jen zvolený měsíc
//  (S.curMonth / S.curYear), bez 90 dní a bez přepínače. Bydlí v záložce 🥗 Výživa.
function chytreTalirHTML(m, y) {
  if (typeof dnaKartaPolozky !== 'function' || typeof dnaMnozstvi !== 'function' || typeof dnaJeJidlo !== 'function') return '';
  if (m == null) m = (typeof S !== 'undefined' && S) ? S.curMonth : new Date().getMonth();
  if (y == null) y = (typeof S !== 'undefined' && S) ? S.curYear : new Date().getFullYear();
  const odIso = `${y}-${String(m + 1).padStart(2, '0')}-01`, dalsi = new Date(y, m + 1, 1);
  const doIso = `${dalsi.getFullYear()}-${String(dalsi.getMonth() + 1).padStart(2, '0')}-01`;
  const mesTxt = (typeof CZ_M !== 'undefined' ? String(CZ_M[m]).toLowerCase() : String(m + 1)) + ' ' + y;
  const produkt = e => (typeof eanProduktZCache === 'function') ? eanProduktZCache(e) : null;
  const kartaLok = it => (it.ean || typeof mapaKartaLok !== 'function' || typeof normName !== 'function') ? null : mapaKartaLok({ klic: normName(it.name || '') });
  const nutri = it => typeof nutriProPolozku === 'function' ? nutriProPolozku(it) : null;
  const dep = { utrata: it => (typeof lineAmt === 'function' ? lineAmt(it) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1)),
    ziviny: it => (dnaKartaPolozky(it, produkt, kartaLok, nutri) || {}).n || null, jeJidlo: dnaJeJidlo, gramy: dnaMnozstvi };
  const P = chytreTalirPolozky(S.receipts || [], odIso, dep, doIso);
  const T = chytreTalir(P), zNutri = P.some(p => p.zdroj === 'nutri');
  const c1 = v => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: v < 100 ? 1 : 0 }).format(v) + ' Kč';
  const g1 = v => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v) + ' g';
  const nad = (t, m) => `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;margin:${m || '12px 0 4px'}">${t}</div>`;
  const radek = (r, pole) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:.8rem;padding:6px 0;border-bottom:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere">${_chE(r.nazev)}</span><b style="white-space:nowrap">${c1(r[pole])}</b></div>`;
  const dlazdice = (v, l) => `<div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem">${v}</div><div style="font-size:.68rem;color:#a8aec8">${l}</div></div>`;
  const st = window._chTalir || (window._chTalir = { z: 'cukry', a: '', b: '' });
  const E = T.energie, pc = x => Math.round(x * 100) + ' %';
  const zd = T.zdroje[st.z] || [], zNazev = (CH_TALIR_Z.find(x => x[0] === st.z) || [])[1] || '';
  const vyber = T.radky.slice(0, 60), A = vyber[+st.a] || vyber[0], B = vyber[+st.b] || vyber[1];
  const opt = sel => vyber.map((r, i) => `<option value="${i}" ${r === sel ? 'selected' : ''}>${_chE(r.nazev)}</option>`).join('');
  const srov = (l, fa, fb, lepsiNizsi) => { const a = fa(A), b = fb(B), lep = a == null || b == null || a === b ? 0 : (lepsiNizsi ? (a < b ? 1 : 2) : (a > b ? 1 : 2));
    //  v12.80 (Milan: „doplň formát tabulky v porovnání 2 položek“): řádky s čarou jako seznamy nad tím, záhlaví se jmény
    const td = 'padding:7px 6px;border-bottom:1px solid var(--border);white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums;';
    return `<tr><td style="padding:7px 6px 7px 0;border-bottom:1px solid var(--border);color:#a8aec8">${l}</td><td style="${td}${lep === 1 ? 'color:var(--income);font-weight:700' : ''}">${a == null ? '—' : a.t}</td><td style="${td}${lep === 2 ? 'color:var(--income);font-weight:700' : ''}">${b == null ? '—' : b.t}</td></tr>`; };
  const v = (r, f, fmtF) => { const x = f(r); return x == null || !isFinite(x) ? null : Object.assign(Object(x), { t: fmtF(x) }); };
  const r100 = (k, nizsi, lab) => srov(lab + ' / 100 g', r => v(r, r => r.na100[k], g1), r => v(r, r => r.na100[k], g1), nizsi);
  const telo = T.polozek < 3 ? `<div style="font-size:.8rem;color:#a8aec8;line-height:1.55">V ${mesTxt} znám živiny i váhu jen u ${T.polozek} ${T.polozek === 1 ? 'potraviny' : 'potravin'}. Až jich bude víc (karty výrobků, vážené zboží), spočítám, kolik tě stojí kalorie a bílkoviny.</div>` : `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px">
      ${dlazdice(T.naKcal != null ? c1(T.naKcal) : '—', 'za 1 000 kcal')}${dlazdice(T.naBilk != null ? c1(T.naBilk) : '—', 'za 100 g bílkovin')}${dlazdice(T.naKg != null ? c1(T.naKg) : '—', 'za 1 kg jídla')}
    </div>
    ${typeof vyzivaData === 'function' && typeof _vyzDep === 'function' ? (h => h ? nad('Na osobu a den', '14px 0 6px') + h : '')(chytreTalirOsobaHTML(vyzivaData(S.receipts || [], m, y, _vyzDep()), Math.min(6, Math.max(0, parseInt((S.uiCfg || {}).talirOsob, 10) || 0)))) : ''}
    ${nad('Vývoj ceny 1 000 kcal', '16px 0 6px')}${chytreTalirVyvojHTML(_chTalirVyvojMezi(m, y, dep), st, new Date().getFullYear() * 12 + new Date().getMonth())}
    ${E ? `${nad('Odkud je energie tvého košíku', '16px 0 6px')}
      <div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:4px" role="img" aria-label="Bílkoviny ${pc(E.bilk)}, tuky ${pc(E.tuky)}, sacharidy a ostatní ${pc(E.ostatni)}">
        <div style="width:${E.bilk * 100}%;background:#60a5fa"></div><div style="width:${E.tuky * 100}%;background:#fbbf24"></div><div style="width:${E.ostatni * 100}%;background:#4ade80"></div></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:.72rem;color:#a8aec8"><span><b style="color:#60a5fa">■</b> bílkoviny ${pc(E.bilk)}</span><span><b style="color:#fbbf24">■</b> tuky ${pc(E.tuky)}</span><span><b style="color:#4ade80">■</b> sacharidy a ostatní ${pc(E.ostatni)}</span></div>` : ''}
    ${T.na1000 ? `${nad('Na 1 000 kcal z tvého košíku')}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px">${CH_TALIR_Z.map(([z, l]) => `<div style="background:var(--surface2);border-radius:8px;padding:6px 8px"><div style="font-size:.66rem;color:#a8aec8">${l}</div><b style="font-size:.9rem">${g1(T.na1000[z])}</b></div>`).join('')}</div>` : ''}
    ${nad('Odkud to v košíku je')}
    <div style="display:flex;gap:3px;background:var(--surface2);border-radius:9px;padding:3px;margin-bottom:6px;flex-wrap:wrap">${CH_TALIR_Z.filter(x => x[0] !== 'nasycene').map(([z, l]) => `<button class="tx-filt-btn" onclick="chytreTalirNastav('z','${z}')" style="flex:1;${z === st.z ? 'background:var(--income-bg);color:var(--income);font-weight:700' : ''}">${l}</button>`).join('')}</div>
    ${zd.length ? zd.map(r => `<div style="display:grid;grid-template-columns:1fr auto auto;gap:10px;font-size:.8rem;padding:5px 0;border-bottom:1px solid var(--border)"><span style="min-width:0;overflow-wrap:anywhere">${_chE(r.nazev)}</span><span style="color:#a8aec8">${g1(r.g)}</span><b>${pc(r.podil)}</b></div>`).join('') : `<div style="font-size:.76rem;color:#a8aec8">${zNazev}: u potravin z košíku nemám údaj.</div>`}
    ${T.bilkLevne.length ? nad('Nejlevnější bílkoviny v tvém košíku · za 100 g') + T.bilkLevne.map(r => radek(r, 'naBilk')).join('') : ''}
    ${T.bilkDrahe.length > 1 ? nad('Nejdražší bílkoviny · za 100 g') + T.bilkDrahe.map(r => radek(r, 'naBilk')).join('') : ''}
    ${T.kcalLevne.length ? nad('Nejvíc energie za korunu · za 1 000 kcal') + T.kcalLevne.map(r => radek(r, 'naKcal')).join('') : ''}
    ${A && B ? `${nad('Srovnání potravin')}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:4px">
        <select class="fi" style="font-size:.76rem;padding:5px" aria-label="První potravina" onchange="chytreTalirNastav('a',this.value)">${opt(A)}</select>
        <select class="fi" style="font-size:.76rem;padding:5px" aria-label="Druhá potravina" onchange="chytreTalirNastav('b',this.value)">${opt(B)}</select></div>
      <table style="width:100%;border-collapse:collapse;font-size:.8rem;table-layout:fixed">
        <colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>
        <thead><tr style="font-size:.7rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.04em">
          <th scope="col" style="text-align:left;font-weight:700;padding:6px 6px 6px 0;border-bottom:1px solid var(--border)">Údaj</th>
          <th scope="col" style="text-align:right;font-weight:700;padding:6px;border-bottom:1px solid var(--border);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:none" title="${_chE(A.nazev)}">${_chE(A.nazev)}</th>
          <th scope="col" style="text-align:right;font-weight:700;padding:6px;border-bottom:1px solid var(--border);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:none" title="${_chE(B.nazev)}">${_chE(B.nazev)}</th></tr></thead><tbody>
        ${srov('Cena za 1 kg', r => v(r, r => r.naKg, c1), r => v(r, r => r.naKg, c1), true)}
        ${srov('Cena za 1 000 kcal', r => v(r, r => r.naKcal, c1), r => v(r, r => r.naKcal, c1), true)}
        ${srov('Cena za 100 g bílkovin', r => v(r, r => r.naBilk, c1), r => v(r, r => r.naBilk, c1), true)}
        ${srov('Energie / 100 g', r => v(r, r => r.na100.kcal, x => typeof ffEnergie === 'function' ? ffEnergie(x) : Math.round(x) + ' kcal'), r => v(r, r => r.na100.kcal, x => typeof ffEnergie === 'function' ? ffEnergie(x) : Math.round(x) + ' kcal'), false).replace(/color:var\(--income\);font-weight:700/g, '')}
        ${r100('bilk', false, 'Bílkoviny')}${r100('cukry', true, 'Cukry')}${r100('tuky', true, 'Tuky')}${r100('nasycene', true, 'Nasycené tuky')}${r100('sul', true, 'Sůl')}${r100('vlaknina', false, 'Vláknina')}
      </tbody></table>
      <div style="font-size:.68rem;color:#a8aec8;margin-top:4px">Zeleně je lepší hodnota (levnější, víc bílkovin a vlákniny, méně cukru, tuku a soli).</div>` : ''}
    <div style="font-size:.7rem;color:#a8aec8;margin-top:10px;line-height:1.5">Z účtenek za ${mesTxt}, jen potraviny se známými živinami a váhou (${T.polozek} druhů, útrata ${_chKc(T.utrata)}). Levná kalorie není totéž co zdravé jídlo – ber to jako pohled na cenu, ne jako radu, co jíst.${zNutri && typeof nutriCitaceHTML === 'function' ? '<br>' + nutriCitaceHTML() : ''}</div>`;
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
  //  v12.69: graf – kam se rozpadne měsíční čas a peníze
  const pruh = (nadpis, a, b, la, lb, ca, cb) => { const c = a + b || 1; return `<div style="margin-bottom:8px"><div style="font-size:.72rem;color:#a8aec8;margin-bottom:3px">${nadpis}</div>
      <div style="display:flex;height:16px;border-radius:8px;overflow:hidden"><div style="width:${a / c * 100}%;background:${ca}"></div><div style="width:${b / c * 100}%;background:${cb}"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:.7rem;margin-top:2px"><span><b style="color:${ca}">■</b> ${la}</span><span><b style="color:${cb}">■</b> ${lb}</span></div></div>`; };
  const graf = `<div role="img" aria-label="Graf: měsíční čas a peníze včetně dojíždění" style="margin:4px 0 10px">
      ${pruh('Čas za měsíc', R.placeneH, R.cestaH, `práce ${c1(R.placeneH)} h`, `cesta ${c1(R.cestaH)} h`, '#60a5fa', '#f87171')}
      ${R.cestaKc ? pruh('Peníze za měsíc', Math.max(0, R.mzda - R.cestaKc), R.cestaKc, `zůstane ${_chKc(R.mzda - R.cestaKc)}`, `cesta ${_chKc(R.cestaKc)}`, '#4ade80', '#f87171') : ''}
      ${pruh('Hodinovka', R.skutecna, Math.max(0, v.hodinovka - R.skutecna), `skutečná ${c1(R.skutecna)} Kč`, `ukrojí cesta ${c1(R.rozdil)} Kč`, '#4ade80', '#fbbf24')}</div>`;
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem">${c1(v.hodinovka)} Kč</div><div style="font-size:.68rem;color:#a8aec8">čistá hodinovka</div></div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center"><div style="font-family:Syne;font-weight:800;font-size:1.15rem;color:${R.skutecna < v.hodinovka ? 'var(--expense)' : 'var(--text)'}">${c1(R.skutecna)} Kč</div><div style="font-size:.68rem;color:#a8aec8">skutečná, s dojížděním</div></div>
    </div>${graf}
    <div style="font-size:.8rem;line-height:1.6">Dojíždění ti z každé hodiny ukrojí <b>${c1(R.rozdil)} Kč</b> (${R.pct} %).
      Každý pracovní den jsi na cestě <b>${R.denCestaMin} min</b>${R.denCestaKc ? ` a projedeš <b>${_chKc(R.denCestaKc)}</b>` : ''}.
      Za rok je to <b>${R.rocneCestaH} hodin</b>${R.rocneCestaKc ? ` a <b>${_chKc(R.rocneCestaKc)}</b>` : ''}.</div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Výpočet: (${_chKc(R.mzda)} čistého − ${_chKc(R.cestaKc)} za cestu) ÷ (${c1(R.placeneH)} placených hodin + ${c1(R.cestaH)} hodin na cestě) za měsíc.</div>`;
}
function chytreMzdaTelo(D) {
  const v = chytreMzdaVstup(D);
  const zd = v.hodinovkaZdroj === 'vyplatnice' ? 'z tvých výplatnic' : v.hodinovkaZdroj === 'odhad' ? 'odhad z příjmu ÷ 160 h' : v.hodinovkaZdroj === 'rucne' ? 'zadaná ručně' : 'doplň ručně';
  const pole = (id, popis, hodnota, pozn, krok) => `<div><label for="chMz_${id}" style="font-size:.72rem;color:#a8aec8;display:block;margin-bottom:3px">${popis}</label><input class="fi" id="chMz_${id}" type="number" inputmode="decimal" min="0" step="${krok || 1}" value="${hodnota || ''}" placeholder="${pozn || ''}" oninput="chytreMzdaZmena()" style="width:100%"></div>`;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px">
      ${pole('hodinovka', `Čistá hodinovka (Kč) · ${zd}`, v.hodinovka, '', 1)}
      ${pole('hodinDen', 'Placených hodin denně', v.hodinDen, '8', 0.5)}
      ${pole('dni', 'Pracovních dní v měsíci', v.dni, '21', 1)}
      ${pole('kmTam', 'Cesta tam (km)', v.kmTam, 'např. 18', 1)}
      ${pole('minTam', 'Cesta tam (minut)', v.minTam, 'např. 25', 1)}
      ${pole('kcKm', 'Náklady na km (Kč)', v.kcKm, 'Vozidla → Cena za km', 0.1)}
    </div>
    <div id="chytreMzdaVysl">${chytreMzdaVysledek(v)}</div>
    <div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Cenu za km najdeš ve Vozidlech; jezdíš-li MHD, vyděl měsíční jízdné ujetými km, nebo nech 0 a počítej jen čas.</div>`;
}
function chytreMzdaCard(D) {
  return `<div class="card" style="margin-bottom:14px" id="chytreMzda"><div class="card-header"><span class="card-title">⏱️ Skutečná hodinová mzda</span></div><div class="card-body">${chytreMzdaTelo(D)}</div></div>`;
}
function chytreMzdaTeaser(D) {
  const v = chytreMzdaVstup(D), R = chytreMzda(v), c1 = x => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 }).format(x);
  if (!R) return { hlavni: '–', pod: 'doplň čistou hodinovku' };
  if (!v.kmTam && !v.minTam) return { hlavni: `${c1(v.hodinovka)} Kč/h`, pod: 'doplň dojíždění – kolik ti z hodiny ukrojí cesta' };
  return { hlavni: `${c1(R.skutecna)} Kč/h`, pod: `místo ${c1(v.hodinovka)} Kč · cesta ukrojí ${R.pct} %` };
}
//  Píše se do pole → uložit a přepočítat jen výsledek (stránka se nepřekresluje, klávesnice zůstane).
function chytreMzdaZmena() {
  const g = id => { const e = document.getElementById('chMz_' + id), x = e ? parseFloat(String(e.value).replace(',', '.')) : NaN; return isFinite(x) && x > 0 ? x : 0; };
  const m = { hodinovka: g('hodinovka'), hodinDen: g('hodinDen'), dni: g('dni'), kmTam: g('kmTam'), minTam: g('minTam'), kcKm: g('kcKm') };
  const auto = typeof kalkHodinovka === 'function' ? kalkHodinovka(getData()).kc : 0;
  chytreNastav('mzda', Object.assign({}, m, { hodinovka: m.hodinovka === auto ? 0 : m.hodinovka }));   // 0 = dál brát z výplatnic
  const el = document.getElementById('chytreMzdaVysl'); if (el) el.innerHTML = chytreMzdaVysledek(Object.assign({}, m, { hodinDen: m.hodinDen || 8 }));
  const tz = document.getElementById('kalkTeaser_mzda'); if (tz && typeof _kalkTeaserHTML === 'function') tz.innerHTML = _kalkTeaserHTML(chytreMzdaTeaser(getData()));
}

if (typeof window !== 'undefined') Object.assign(window, { chytreSlevy, chytreSlevyCard, chytreRocniUtrata, chytreRocniDruhy, chytreZdrazeniCard, chytreZdrazeniPct, chytreZdrazeniTelo, chytreZdrazeniTeaser, chytreZdrazeniVysledek, chytreMzdaTelo, chytreMzdaTeaser, chytreTalir, chytreTalirPolozky, chytreTalirHTML, chytreTalirNastav, chytreTalirVyvoj, chytreTalirVyvojHTML, chytreTalirOsobaHTML, chytreTalirOsoby, CH_TALIR_Z, chytreMzda, chytreMzdaVstup, chytreMzdaCard, chytreMzdaZmena, chytreMzdaVysledek, chytreNastav });
