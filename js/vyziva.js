// FinanceFlow · v13.32 · vyziva.js · 2026-12-30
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
  //  v12.86 (fáze 4): míra zpracování – útrata za jídlo podle NOVA 1–4 (jen výrobky s kódem, kde ji
  //  Open Food Facts zná) a výrobky s palmovým olejem (každý jednou)
  const nova = { u: [0, 0, 0, 0, 0], znamo: 0, palma: new Set() };
  const nula = () => { const o = {}; VYZ_ZIVINY.forEach(([k]) => { o[k] = 0; }); return o; };
  const d = dnaZivinyData(receipts, m, y, dep.produkt, dep.kartaLok, dep.bezZivin, dep.nutri, (r, it, n, g, utrata) => {
    const p = it.ean && typeof dep.produkt === 'function' ? dep.produkt(it.ean) : null;
    if (p && [1, 2, 3, 4].includes(Number(p.nova)) && utrata > 0) { nova.u[Number(p.nova)] += utrata; nova.znamo += utrata; }
    if (p && p.palma === 'ano') nova.palma.add(it.ean);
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
    naDen: d.sum.kcal / dni, dospelych: d.sum.kcal / dni / VYZ_KCAL_DOSPELY,
    nova: { u: nova.u, znamo: nova.znamo, palma: nova.palma.size,
      ultra: nova.znamo > 0 ? Math.round(nova.u[4] / nova.znamo * 100) : null,
      pokryti: d.jidloUtrata > 0 ? Math.round(nova.znamo / d.jidloUtrata * 100) : 0 } };
}

const _vyzE = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _vyzN = (v, des) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: des || 0, minimumFractionDigits: 0 }).format(v || 0);
const _vyzHodnota = (v, j) => j === 'kcal' ? _vyzN(Math.round(v)) + ' kcal' : (v >= 1000 ? _vyzN(v / 1000, 1) + ' kg' : _vyzN(v, v < 10 ? 1 : 0) + ' g');
const _vyzKarta = (titulek, telo, prava) => `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">${titulek}</span>${prava ? `<span style="font-size:.68rem;color:#a8aec8">${prava}</span>` : ''}</div><div class="card-body">${telo}</div></div>`;

//  v12.86 (fáze 4): jeden řádek „Ultrazpracované (NOVA 4) X % útraty“ + pruh NOVA 1–4 + palmový olej.
//  Bez výrobků se známou NOVA se neukáže nic (karta nemá být přeplácaná).
function vyzivaNovaHTML(N) {
  if (!N || !(N.znamo > 0)) return '';
  const B = typeof EAN_NOVA !== 'undefined' ? EAN_NOVA : [null, ['nezpracované', '#22c55e'], ['kulinářská surovina', '#a3e635'], ['zpracované', '#f59e0b'], ['ultrazpracované', '#ef4444']];
  const dily = [1, 2, 3, 4].filter(i => N.u[i] > 0).map(i => { const pr = N.u[i] / N.znamo * 100;
    return `<div title="NOVA ${i} · ${B[i][0]}: ${Math.round(pr)} %" style="width:${pr.toFixed(2)}%;background:${B[i][1]};height:100%"></div>`; }).join('');
  const leg = [1, 2, 3, 4].filter(i => N.u[i] > 0).map(i => `<span style="white-space:nowrap"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${B[i][1]};margin-right:3px"></span>${i} ${Math.round(N.u[i] / N.znamo * 100)} %</span>`).join(' ');
  const barva = N.ultra >= 50 ? '#ef4444' : N.ultra >= 30 ? '#f59e0b' : 'var(--income)';
  return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">
    <div style="display:flex;justify-content:space-between;gap:8px;font-size:.78rem"><span>Ultrazpracované (NOVA 4)</span><b style="color:${barva};white-space:nowrap">${N.ultra} % útraty</b></div>
    <div style="display:flex;height:8px;border-radius:4px;overflow:hidden;margin-top:6px;background:var(--surface2)">${dily}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:.66rem;color:#a8aec8;margin-top:5px">${leg}</div>
    <div style="font-size:.68rem;color:#a8aec8;line-height:1.5;margin-top:4px">Míra zpracování je známá u ${N.pokryti} % útraty za jídlo (výrobky s naskenovaným kódem).${N.palma ? ` 🌴 Palmový olej v ${N.palma} ${N.palma === 1 ? 'výrobku' : 'výrobcích'}.` : ''}</div></div>`;
}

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
    <div style="font-size:.72rem;color:#a8aec8;line-height:1.55;margin-top:8px">Co domácnost <b style="color:#c9cede">nakoupila</b> (ne snědla). Počítá se jen to, u čeho znám živiny i množství – ${d.pokryti} % útraty za jídlo a pití. Zbytek se nepočítá (není to nula), skutečný nákup je proto o něco vyšší.</div>${vyzivaNovaHTML(V.nova)}`;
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
  const neb = typeof nebaleneKartaHTML === 'function' && typeof S !== 'undefined' && S ? nebaleneKartaHTML(S.receipts || [], m, y, typeof getData === 'function' ? getData() : S) : '';   // v13.31
  if (V.d.pokryti < 20 || V.d.gramu <= 0) return ziviny + neb + vyzivaNakupyHTML(V);   // málo dat: dnaZivinyHTML vysvětlí, co doplnit
  return vyzivaSouhrnHTML(V, mes) + ziviny + vyzivaSkupinyHTML(V) + neb + vyzivaNakupyHTML(V)
    + (typeof chytreTalirHTML === 'function' ? chytreTalirHTML(m, y) : '');
}

function _vyzDep() {
  const produkt = e => (typeof eanProduktZCache === 'function') ? eanProduktZCache(e) : null;
  const kartaLok = it => (it.ean || typeof mapaKartaLok !== 'function' || typeof normName !== 'function') ? null : mapaKartaLok({ klic: normName(it.name || '') });
  const bezZivin = it => typeof mapaBezZivin === 'function' && mapaBezZivin(it.ean ? { ean: it.ean, nazev: it.name } : { klic: typeof normName === 'function' ? normName(it.name || '') : it.name, nazev: it.name });   // v12.87: nazev → káva / čaj automaticky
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
    //  v13.32: vývoj ceny 1 000 kcal potřebuje i karty výrobků z minulých 11 měsíců. Jen čtení databáze
    //  (bez workeru a AI), po dávkách, každá karta jednou; bez nich by starší měsíce měly méně potravin.
    if (typeof eanNactiVseDavky === 'function') {
      const od = new Date(y, m - 11, 1), doD = new Date(y, m + 1, 1), rok = [];
      (S.receipts || []).forEach(r => { const d = new Date(String(r && r.date || '').slice(0, 10) + 'T12:00:00');
        if (d >= od && d < doD) (r.items || []).forEach(it => { if (it && it.ean) rok.push(it.ean); }); });
      const chybi = rok.some(e => typeof eanProduktZCache === 'function' && !eanProduktZCache(e));
      if (chybi && !window._vyzRokNacita) { window._vyzRokNacita = true; try { if (document.getElementById('chytreTalir') && typeof chytreTalirNastav === 'function') chytreTalirNastav('_', 0); await eanNactiVseDavky(rok); } finally { window._vyzRokNacita = false; }
        if (document.getElementById('chytreTalir') && typeof chytreTalirNastav === 'function') chytreTalirNastav('_', 0); }
    }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'vyziva:vyzivaKresli');}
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
// ══════════════════════════════════════════════════════════════════════
//  v12.84 · FÁZE 2 – „🥗 Co je v tomhle nákupu“ v editoru účtenky (doc/PLAN-VYZIVA.md)
//  cesta: 🧾 Analýza účtenek → 🗂 Historie → ✎ účtenka (i nová po skenu), hned pod Celkem, sbalené.
//  Stejný výpočet jako měsíc (dnaZivinyData nad jednou účtenkou) → součty sedí s Výživou.
//  Do útraty za jídlo patří jen jídlo a pití (COICOP 01 + 02.1) – drogerie, ubrousky, nářadí ne.
// ══════════════════════════════════════════════════════════════════════
const VYZ_REF = { cukry: 90, sul: 6 };      // referenční denní příjem EU (nařízení 1169/2011)

function vyzivaUctenkaData(r, dep) {
  dep = dep || {};
  if (!r) return null;
  const iso = /^\d{4}-\d{2}-\d{2}/.test(String(r.date || '')) ? String(r.date).slice(0, 10)
    : (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const dt = new Date(iso + 'T12:00:00');
  const top = { cukry: null, sul: null, tuky: null };
  const d = dnaZivinyData([Object.assign({}, r, { date: iso })], dt.getMonth(), dt.getFullYear(),
    dep.produkt, dep.kartaLok, dep.bezZivin, dep.nutri, (rr, it, n, g) => {
      if (!n || !g) return;
      Object.keys(top).forEach(k => { const v = parseFloat(n[k]); if (!(v > 0)) return; const x = v * g / 100;
        const nazev = it.eanNazev || it.name;
        if (!top[k] || x > top[k].g) top[k] = { nazev, g: x }; });
    });
  return { d, top,
    dni: d.sum.kcal > 0 ? d.sum.kcal / VYZ_KCAL_DOSPELY : 0,
    cukrDni: d.sum.cukry > 0 ? d.sum.cukry / VYZ_REF.cukry : 0,
    sulDni: d.sum.sul > 0 ? d.sum.sul / VYZ_REF.sul : 0 };
}

function _vyzCislo(v, des) { const k = Math.pow(10, des || 0); return (Math.round(v * k) / k).toLocaleString('cs-CZ'); }
function _vyzG(v) { return v >= 100 ? _vyzCislo(v) : _vyzCislo(v, 1); }
function _vyzDni(v) { return v >= 10 ? _vyzCislo(v) : _vyzCislo(v, 1); }
function _vyzDniSlovo(v) { const r = v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
  if (r !== Math.floor(r)) return 'dne'; return r === 1 ? 'den' : (r >= 2 && r <= 4) ? 'dny' : 'dní'; }

//  Vrací '' když v účtence není jídlo (jen drogerie apod.) – blok se pak vůbec neukáže.
function vyzivaUctenkaHTML(U, otevreno) {
  if (!U || !U.d || !U.d.jidloPolozek) return '';
  const d = U.d, esc = typeof escHtml === 'function' ? escHtml : (x => String(x));
  const znam = d.pokrytoPolozek > 0 && d.sum.kcal > 0;
  const kcal = Math.round(d.sum.kcal), kj = Math.round(d.sum.kcal * VYZ_KJ);
  const souhrn = znam ? `${_vyzCislo(kcal)} kcal · ≈ ${_vyzDni(U.dni)} ${_vyzDniSlovo(U.dni)}` : 'živiny zatím neznám';
  const hlava = `<summary style="cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.78rem;color:var(--text2)">
    <span>🥗 <b style="color:var(--text)">Co je v tomhle nákupu</b></span>
    <span style="white-space:nowrap;color:${znam ? 'var(--income)' : '#a8aec8'};font-weight:700">${souhrn} <span style="color:#a8aec8;font-weight:400">▾</span></span></summary>`;
  const pokr = `<div style="font-size:.68rem;color:#a8aec8;line-height:1.5;margin-top:8px">Pokrytí <b style="color:#c9cede">${d.pokryti} %</b> útraty za jídlo a pití (${d.pokrytoPolozek} z ${d.jidloPolozek} položek). Drogerie, domácnost a další nejídlo se nepočítá. Co nemá živiny nebo množství, se nezapočítá (není to nula).${d.obvykla && d.obvykla.length ? ` ⚖️ Obvyklá váha kusu: ${d.obvykla.slice(0, 3).map(x => esc(x) + (typeof OBVYKLA_VAHA !== 'undefined' && OBVYKLA_VAHA[x] ? ' ' + OBVYKLA_VAHA[x] + ' g' : '')).join(', ')}.` : ''}</div>`;
  if (!znam) return `<details id="rp_vyz_det"${otevreno ? ' open' : ''} style="margin:-2px 0 12px;padding:8px 10px;background:var(--surface2);border-radius:10px">${hlava}
    <div style="font-size:.72rem;color:#c2c7da;line-height:1.5;margin-top:8px">U položek s jídlem zatím neznám živiny nebo množství. Naskenuj kód 📷 (balené zboží) nebo doplň <b>balení</b> (g / ml) – nebalené pečivo, ovoce a zelenina se dopočítají z NutriDatabáze.</div>${pokr}</details>`;
  const radek = (nazev, hodnota) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid var(--border)"><span style="color:var(--text2)">${nazev}</span><b style="white-space:nowrap">${hodnota}</b></div>`;
  const ziv = VYZ_ZIVINY.filter(([k]) => k !== 'kcal').map(([k, n, j]) => radek(n, `${_vyzG(d.sum[k] || 0)} ${j}`)).join('');
  const ref = [
    `≈ <b>${_vyzDni(U.dni)} ${_vyzDniSlovo(U.dni)}</b> jídla pro 1 dospělého (${_vyzCislo(VYZ_KCAL_DOSPELY)} kcal denně)`,
    U.cukrDni > 0 ? `cukr = <b>${_vyzDni(U.cukrDni)} ${_vyzDniSlovo(U.cukrDni)}</b> doporučené dávky (${VYZ_REF.cukry} g)` : '',
    U.sulDni > 0 ? `sůl = <b>${_vyzDni(U.sulDni)} ${_vyzDniSlovo(U.sulDni)}</b> doporučené dávky (${VYZ_REF.sul} g)` : '',
  ].filter(Boolean).map(x => `<div>${x}</div>`).join('');
  const topy = [['cukry', 'cukru'], ['sul', 'soli'], ['tuky', 'tuku']].filter(([k]) => U.top[k])
    .map(([k, sl]) => `<div style="display:flex;justify-content:space-between;gap:8px"><span style="color:#a8aec8;white-space:nowrap">nejvíc ${sl}</span><span style="text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(U.top[k].nazev)} · <b>${_vyzG(U.top[k].g)} g</b></span></div>`).join('');
  return `<details id="rp_vyz_det"${otevreno ? ' open' : ''} style="margin:-2px 0 12px;padding:8px 10px;background:var(--surface2);border-radius:10px">${hlava}
    <div style="font-size:.76rem;margin-top:8px">
      ${radek('Energie', `${_vyzCislo(kj)} kJ / ${_vyzCislo(kcal)} kcal`)}${ziv}
      <div style="font-size:.72rem;color:#c2c7da;line-height:1.6;margin-top:8px">${ref}</div>
      ${topy ? `<div style="font-size:.72rem;line-height:1.6;margin-top:8px;display:flex;flex-direction:column;gap:2px">${topy}</div>` : ''}
    </div>${pokr}</details>`;
}

//  Překreslí blok v editoru (#rp_vyz); zachová rozbalení. Volá rpRender / rpUpdateTotal.
function vyzivaUctenkaObnov() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('rp_vyz'); if (!el) return;
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) { el.innerHTML = ''; return; }
  const det = document.getElementById('rp_vyz_det');
  const otevreno = det ? det.open : !!window._vyzUctOtevreno;
  window._vyzUctOtevreno = otevreno;
  try { el.innerHTML = vyzivaUctenkaHTML(vyzivaUctenkaData(r, _vyzDep()), otevreno); } catch (e) { el.innerHTML = ''; }
  if (typeof rpKodIkonyObnov === 'function') rpKodIkonyObnov();   // v12.85: 🥕 po dotažení NutriDatabáze
  const d2 = document.getElementById('rp_vyz_det');
  if (d2) d2.addEventListener('toggle', () => { window._vyzUctOtevreno = d2.open; });
  //  Karty výrobků, NutriDatabáze a taxonomii dotáhnout na pozadí – jednou na účtenku
  if (window._vyzUctNacteno !== r) { window._vyzUctNacteno = r; _vyzUctenkaDotahni(r); }
}
//  Při psaní ceny / počtu se volá z rpUpdateTotal na každý znak → přepočet až po chvilce klidu.
function vyzivaUctenkaObnovPozdeji() {
  clearTimeout(window._vyzUctTik);
  window._vyzUctTik = setTimeout(vyzivaUctenkaObnov, 250);
}
async function _vyzUctenkaDotahni(r) {
  const znovu = () => { if ((typeof rpEditor === 'function' ? rpEditor() : window._editReceipt) === r) vyzivaUctenkaObnov(); };
  try {
    if (typeof nutriNactiAKresli === 'function') nutriNactiAKresli(znovu);
    if (typeof loadTaxonomie === 'function') { await loadTaxonomie(); znovu(); }
    const eany = (r.items || []).filter(it => it && it.ean).map(it => it.ean);
    if (eany.length && typeof eanNactiVse === 'function' && await eanNactiVse(eany)) znovu();
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'vyziva:_vyzUctenkaDotahni');}
}

Object.assign(window, { vyzivaNovaHTML, vyzivaUctenkaData, vyzivaUctenkaHTML, vyzivaUctenkaObnov, vyzivaUctenkaObnovPozdeji, vyzivaData, vyzivaHTML, vyzivaKresli, vyzivaNastav, vyzivaOtevriUctenku, vyzivaSkupinaTax });
