// FinanceFlow · v12.81 · vyziva.js · 2026-11-26
// ══════════════════════════════════════════════════════════════════════
//  🥗 VÝŽIVA – záložka Analýzy účtenek (S30, doc/PLAN-VYZIVA.md, fáze 1)
//  cesta: 🧾 Analýza účtenek → 🥗 Výživa (řídí se měsícem v hlavičce)
//  Milan: „Výživové údaje by neměly být v Učení – vlastní karta, data jen za 1 měsíc, ne 90 dní,
//  bez přepínače. Jen ať karta není přeplácaná.“
//  Pořadí: Souhrn měsíce → Živiny měsíce → Podle skupin potravin → Nákupy měsíce → Cena talíře.
//  Všechna čísla z dnaZivinyData (receipts.js) – jeden výpočet, součty skupin i nákupů sedí se souhrnem.
//  Počítá se jen tam, kde známe živiny I množství; zbytek snižuje pokrytí (není nula, SKILL 82).
//  Bez odhadu celku podle pokrytí (Milan, rozhodnutí 6).
// ══════════════════════════════════════════════════════════════════════

//  Skupiny potravin pro rozpad – podle taxonomie (podkategorie, @ = celá oblast), ne podle kategorií účtu.
const VYZ_SKUPINY = [
  ['pecivo', 'Pečivo', ['pecivo']],
  ['prilohy', 'Obiloviny, přílohy a luštěniny', ['mouka-obiloviny', 'cerealie', 'testoviny', 'ryze-prilohy', 'lusteniny']],
  ['maso', 'Maso, uzeniny a ryby', ['drubez', 'veprove', 'hovezi-ostatni', 'mlete-maso', 'uzeniny', 'masne-vyrobky', 'ryby']],
  ['mlecne', 'Mléčné výrobky a vejce', ['mleko', 'jogurty', 'mlecne-dezerty', 'syry', 'smetana', 'vejce']],
  ['ovoce', 'Ovoce a zelenina', ['ovoce', 'zelenina', 'brambory', 'mrazena-zelenina', 'zeleninove-konzervy']],
  ['tuky', 'Oleje, tuky a ořechy', ['oleje-tuky', 'orechy-susene']],
  ['sladke', 'Sladkosti a sušenky', ['trvanlive-pecivo', 'cokolada', 'zmrzlina', 'cukr-dzemy']],
  ['hotove', 'Hotová jídla a ostatní', ['hotova-jidla', 'ochucovadla', 'ostatni-potraviny']],
  ['napoje', 'Nápoje', ['@napoje']],
  ['alkohol', 'Alkohol', ['@alkohol']],
];
const VYZ_NEZARAZENE = ['ostatni', 'Nezařazené'];
//  Přepínač živin pro skupiny (pořadí a názvy jako v Živinách měsíce)
const VYZ_ZIVINY = [['kcal', 'Energie', 'kcal'], ['tuky', 'Tuky', 'g'], ['nasycene', 'Nasycené', 'g'], ['cukry', 'Cukry', 'g'],
  ['sul', 'Sůl', 'g'], ['bilkoviny', 'Bílkoviny', 'g'], ['vlaknina', 'Vláknina', 'g']];
const VYZ_KCAL_DOSPELY = 2000;      // referenční příjem dospělého (EU, nařízení 1169/2011)
const VYZ_KJ = 4.184;               // 1 kcal = 4,184 kJ

function vyzivaSkupinaTax(tax) {
  if (!tax) return VYZ_NEZARAZENE[0];
  const s = VYZ_SKUPINY.find(([, , l]) => l.includes(tax.podId) || l.includes('@' + tax.oblastId));
  return s ? s[0] : VYZ_NEZARAZENE[0];
}
function vyzivaNazevSkupiny(id) { const s = VYZ_SKUPINY.find(x => x[0] === id); return s ? s[1] : VYZ_NEZARAZENE[1]; }

//  Čistý výpočet (testuje tools/smoke_v1281.js). dep = { produkt, kartaLok, bezZivin, nutri, skupina(it) → id }
function vyzivaData(receipts, m, y, dep) {
  dep = dep || {};
  const skup = {}, nak = new Map();
  const nula = () => { const o = {}; VYZ_ZIVINY.forEach(([k]) => { o[k] = 0; }); return o; };
  const d = dnaZivinyData(receipts, m, y, dep.produkt, dep.kartaLok, dep.bezZivin, dep.nutri, (r, it, n, g, utrata) => {
    let b = nak.get(r);
    if (!b) { b = { r, datum: String(r.date || '').slice(0, 10), obchod: r.store || '', utrata: 0, pokryta: 0, sum: nula() }; nak.set(r, b); }
    b.utrata += utrata;
    if (!n || !g) return;
    b.pokryta += utrata;
    const sid = typeof dep.skupina === 'function' ? (dep.skupina(it) || VYZ_NEZARAZENE[0]) : VYZ_NEZARAZENE[0];
    const s = skup[sid] || (skup[sid] = { id: sid, nazev: vyzivaNazevSkupiny(sid), utrata: 0, sum: nula() });
    s.utrata += utrata;
    VYZ_ZIVINY.forEach(([k]) => { const v = parseFloat(n[k]); if (isFinite(v) && v >= 0) { const x = v * g / 100; s.sum[k] += x; b.sum[k] += x; } });
  });
  const nakupy = [...nak.values()].map(b => Object.assign(b, {
    pokryti: b.utrata > 0 ? Math.round(b.pokryta / b.utrata * 100) : 0,
    naKcal: b.sum.kcal > 0 ? b.pokryta / b.sum.kcal * 1000 : null,
  })).sort((a, b) => (b.datum > a.datum ? 1 : b.datum < a.datum ? -1 : 0));
  const dni = (() => { const t = typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10);
    return (+t.slice(0, 4) === y && +t.slice(5, 7) - 1 === m) ? +t.slice(8, 10) : new Date(y, m + 1, 0).getDate(); })();
  return { d, skupiny: Object.values(skup), nakupy, dni,
    naDen: d.sum.kcal / dni, dospelych: d.sum.kcal / dni / VYZ_KCAL_DOSPELY };
}

const _vyzE = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _vyzN = (v, des) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: des || 0, minimumFractionDigits: 0 }).format(v || 0);
const _vyzHodnota = (v, j) => j === 'kcal' ? _vyzN(Math.round(v)) + ' kcal' : (v >= 1000 ? _vyzN(v / 1000, 1) + ' kg' : _vyzN(v, v < 10 ? 1 : 0) + ' g');
const _vyzKarta = (titulek, telo, prava) => `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">${titulek}</span>${prava ? `<span style="font-size:.68rem;color:#a8aec8">${prava}</span>` : ''}</div><div class="card-body">${telo}</div></div>`;

function vyzivaSouhrnHTML(V, mes) {
  const d = V.d;
  const dl = (hodnota, popis, pod) => `<div style="background:var(--surface2);border-radius:10px;padding:10px 12px;min-width:0">
      <div style="font-size:.7rem;color:#a8aec8">${popis}</div>
      <div style="font-family:Syne;font-weight:800;font-size:1.15rem;color:#e8eaf2;line-height:1.25">${hodnota}</div>
      ${pod ? `<div style="font-size:.68rem;color:#a8aec8">${pod}</div>` : ''}</div>`;
  const tel = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
      ${dl(_vyzN(Math.round(d.sum.kcal)) + ' kcal', 'Nakoupeno', _vyzN(Math.round(d.sum.kcal * VYZ_KJ)) + ' kJ')}
      ${dl(_vyzN(Math.round(V.naDen)) + ' kcal', 'Na den', `${V.dni} ${V.dni === 1 ? 'den' : V.dni < 5 ? 'dny' : 'dní'} měsíce`)}
      ${dl('≈ ' + _vyzN(V.dospelych, 1), 'Vystačí dospělým', 'při ' + _vyzN(VYZ_KCAL_DOSPELY) + ' kcal denně')}
      ${dl(d.pokryti + ' %', 'Pokrytí útraty za jídlo', `${d.pokrytoPolozek} z ${d.jidloPolozek} položek`)}
    </div>
    <div style="font-size:.72rem;color:#a8aec8;line-height:1.55;margin-top:8px">Co domácnost <b style="color:#c9cede">nakoupila</b> (ne snědla). Počítá se jen to, u čeho znám živiny i množství – ${d.pokryti} % útraty za jídlo a pití. Zbytek se nepočítá (není to nula), skutečný nákup je proto o něco vyšší.</div>`;
  return _vyzKarta('🥗 Souhrn měsíce', tel, _vyzE(mes));
}

function vyzivaSkupinyHTML(V) {
  const st = window._vyz || (window._vyz = { z: 'kcal' });
  const [z, zNazev, j] = VYZ_ZIVINY.find(x => x[0] === st.z) || VYZ_ZIVINY[0];
  const radky = V.skupiny.map(s => ({ s, v: s.sum[z] || 0 })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  const celkem = radky.reduce((a, x) => a + x.v, 0);
  const prep = `<div role="group" aria-label="Živina" style="display:flex;gap:3px;background:var(--surface2);border-radius:9px;padding:3px;margin-bottom:10px;flex-wrap:wrap">${VYZ_ZIVINY.map(([k, l]) =>
    `<button class="tx-filt-btn" aria-pressed="${k === z}" onclick="vyzivaNastav('z','${k}')" style="flex:1;min-width:64px;${k === z ? 'background:var(--income-bg);color:var(--income);font-weight:700' : ''}">${l}</button>`).join('')}</div>`;
  const telo = !radky.length ? `<div style="font-size:.8rem;color:#a8aec8">${zNazev}: u žádné skupiny zatím nemám data.</div>`
    : radky.map(({ s, v }) => { const pc = celkem > 0 ? v / celkem * 100 : 0;
      return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:6px 0;border-bottom:1px solid var(--border)">
        <span style="font-size:.8rem;color:#e8eaf2;min-width:0;overflow-wrap:anywhere">${_vyzE(s.nazev)}</span>
        <span style="font-size:.8rem;color:#e8eaf2;white-space:nowrap;font-variant-numeric:tabular-nums"><b>${_vyzHodnota(v, j)}</b> <span style="color:#a8aec8">· ${Math.round(pc)} %</span></span>
        <div style="grid-column:1/-1;height:8px;background:var(--surface2);border-radius:4px;overflow:hidden" role="img" aria-label="${_vyzE(s.nazev)}: ${Math.round(pc)} % (${zNazev.toLowerCase()})"><div style="width:${pc.toFixed(1)}%;height:8px;background:#4ade80;border-radius:4px"></div></div>
      </div>`; }).join('');
  return _vyzKarta('🧺 Podle skupin potravin', prep + telo
    + `<div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Podíl skupiny na ${zNazev === 'Energie' ? 'energii' : 'vybrané živině (' + zNazev.toLowerCase() + ')'} nakoupené za měsíc. Skupina podle zařazení výrobku v Mapě položek.</div>`);
}

function vyzivaNakupyHTML(V) {
  const rows = V.nakupy.filter(b => b.utrata > 0);
  if (!rows.length) return '';
  const idx = b => (typeof S !== 'undefined' && S && Array.isArray(S.receipts)) ? S.receipts.indexOf(b.r) : -1;
  const telo = rows.map(b => { const i = idx(b), kl = typeof rcptKlic === 'function' ? rcptKlic(b.r) : '';
    const obchod = typeof normalizeStoreName === 'function' ? normalizeStoreName(b.obchod) : b.obchod;
    const datum = b.datum ? b.datum.slice(8, 10).replace(/^0/, '') + '. ' + b.datum.slice(5, 7).replace(/^0/, '') + '.' : '';
    const vnitrek = `<span style="display:flex;justify-content:space-between;gap:10px;align-items:baseline">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e8eaf2;font-size:.82rem"><span style="color:#a8aec8">${datum}</span> ${_vyzE(obchod)}</span>
        <b style="white-space:nowrap;color:#e8eaf2;font-size:.82rem;font-variant-numeric:tabular-nums">${b.sum.kcal > 0 ? _vyzN(Math.round(b.sum.kcal)) + ' kcal' : '—'}</b></span>
      <span style="display:flex;gap:12px;flex-wrap:wrap;font-size:.7rem;color:#a8aec8;margin-top:2px">
        <span>cukr ${_vyzHodnota(b.sum.cukry, 'g')}</span><span>sůl ${_vyzHodnota(b.sum.sul, 'g')}</span>
        ${b.naKcal != null ? `<span>${_vyzN(b.naKcal, b.naKcal < 100 ? 1 : 0)} Kč / 1 000 kcal</span>` : ''}
        <span>pokrytí ${b.pokryti} %</span></span>`;
    return i >= 0
      ? `<button type="button" onclick="vyzivaOtevriUctenku(${i},'${kl}')" style="display:block;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid var(--border);padding:8px 0;cursor:pointer;color:inherit;font:inherit" aria-label="Otevřít účtenku ${_vyzE(obchod)} ${datum}">${vnitrek}</button>`
      : `<div style="border-bottom:1px solid var(--border);padding:8px 0">${vnitrek}</div>`; }).join('');
  return _vyzKarta('🧾 Nákupy měsíce', telo + `<div style="font-size:.7rem;color:#a8aec8;margin-top:8px">Klepnutím otevřeš účtenku. Kcal a cukr jen z položek, u kterých znám živiny i množství.</div>`, rows.length + ' ' + (rows.length === 1 ? 'nákup' : rows.length < 5 ? 'nákupy' : 'nákupů'));
}

function vyzivaHTML(V, m, y) {
  const mes = (typeof CZ_M !== 'undefined' ? CZ_M[m] : String(m + 1)) + ' ' + y;
  const ziviny = typeof dnaZivinyHTML === 'function' ? dnaZivinyHTML(V.d, m, y, '🥗 Živiny měsíce') : '';
  //  Bez jídla v měsíci: jen jedna karta (žádné prázdné tabulky pod sebou)
  if (!V.d.jidloPolozek) return ziviny;
  if (V.d.pokryti < 20 || V.d.gramu <= 0) return ziviny + vyzivaNakupyHTML(V);   // málo dat: dnaZivinyHTML vysvětlí, co doplnit
  return vyzivaSouhrnHTML(V, mes) + ziviny + vyzivaSkupinyHTML(V) + vyzivaNakupyHTML(V)
    + (typeof chytreTalirHTML === 'function' ? chytreTalirHTML(m, y) : '');
}

function _vyzDep() {
  const produkt = e => (typeof eanProduktZCache === 'function') ? eanProduktZCache(e) : null;
  const kartaLok = it => (it.ean || typeof mapaKartaLok !== 'function' || typeof normName !== 'function') ? null : mapaKartaLok({ klic: normName(it.name || '') });
  const bezZivin = it => typeof mapaBezZivin === 'function' && mapaBezZivin(it.ean ? { ean: it.ean } : { klic: typeof normName === 'function' ? normName(it.name || '') : it.name });
  const nutri = it => typeof nutriProPolozku === 'function' ? nutriProPolozku(it) : null;
  const skupina = it => { const mn = typeof rpMapaNavrh === 'function' ? rpMapaNavrh(it.name || '', null, it.ean) : null; return vyzivaSkupinaTax(mn && mn.tax); };
  return { produkt, kartaLok, bezZivin, nutri, skupina };
}

//  Kreslí do #vyzivaObsah; karty výrobků a NutriDatabázi dotáhne na pozadí a překreslí.
async function vyzivaKresli() {
  const el = document.getElementById('vyzivaObsah'); if (!el) return;
  const m = S.curMonth, y = S.curYear, dep = _vyzDep();
  const kresli = () => { const e2 = document.getElementById('vyzivaObsah'); if (e2) e2.innerHTML = vyzivaHTML(vyzivaData(S.receipts || [], m, y, dep), m, y); };
  kresli();
  if (typeof nutriNactiAKresli === 'function') nutriNactiAKresli(kresli);
  try {
    if (typeof loadTaxonomie === 'function') { await loadTaxonomie(); kresli(); }
    const eany = [];
    (S.receipts || []).forEach(r => { const d = new Date(String(r && r.date || '').slice(0, 10) + 'T12:00:00');
      if (!isNaN(d) && d.getMonth() === m && d.getFullYear() === y) (r.items || []).forEach(it => { if (it && it.ean) eany.push(it.ean); }); });
    if (eany.length && typeof eanNactiVse === 'function' && await eanNactiVse(eany)) kresli();
  } catch (e) {}
}
function vyzivaNastav(k, val) {
  const st = window._vyz || (window._vyz = { z: 'kcal' }); st[k] = val;
  const el = document.getElementById('vyzivaObsah'); if (!el || typeof S === 'undefined') return;
  const y0 = window.scrollY;
  el.innerHTML = vyzivaHTML(vyzivaData(S.receipts || [], S.curMonth, S.curYear, _vyzDep()), S.curMonth, S.curYear);
  if (typeof window.scrollTo === 'function') window.scrollTo(0, y0);   // přepínač nesmí odskočit
}
//  Klepnutí na nákup: přepne do Historie a otevře účtenku v editoru.
function vyzivaOtevriUctenku(i, klic) {
  if (typeof switchUctenkyTab === 'function') switchUctenkyTab('history', document.getElementById('utab-history'));
  setTimeout(() => { if (typeof editReceiptFromHistory === 'function') editReceiptFromHistory(i, klic); }, 30);
}
Object.assign(window, { vyzivaData, vyzivaHTML, vyzivaKresli, vyzivaNastav, vyzivaOtevriUctenku, vyzivaSkupinaTax });
