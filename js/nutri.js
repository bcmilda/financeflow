// FinanceFlow · v13.32 · nutri.js · 2026-12-30
// ══════════════════════════════════════════════════════
//  S29 (v12.47, Milan): 🥕 NUTRIDATABÁZE (ÚZEI) – živiny nebalených potravin
//  „Zkusíš teď napojit Nutridatabase s párovací tabulkou a pak s kartou Moje výrobky a Mapa položek?“
//  Plán: claude/PLAN-NUTRIDATABAZE.md. Rozhodnutí Milana (S29): ÚZEI se nepíše; žádné odhady – balený výrobek
//  s čárovým kódem bez dat z Open Food Facts hodnoty z NutriDatabáze NEDOSTANE; na kartě hodnoty na 100 g
//  přímo z tabulky.
//
//  KDE DATA LEŽÍ (licence čl. 5 – soubor se nesmí postoupit dál ani zčásti):
//   • hodnoty: jen ve workeru (R2 nutri/data.json). Appka si řekne o potraviny, které potřebuje (max 60
//     na požadavek) a drží je v localStorage. Celý soubor do prohlížeče nikdy nejde.
//   • párovací tabulka obecný název → kód: data/nutri-mapa.json (jen kódy) = výchozí návrh, který se při
//     nahrání CSV uloží do workeru; opravy dělá admin v Admin → 🥕 NutriDatabáze. Uživatelé dostanou jen
//     páry „jistá“ nebo „potvrzená adminem“ – „návrh“ se nepoužije, dokud ho admin nepotvrdí.
//   • citace čl. 6 u každé hodnoty: „Na základě dat z NutriDatabaze.cz, verze 11.26, ÚZEI, Praha“.
//
//  KDY SE POUŽIJE (pořadí zdrojů živin): 1) fotka / ruční zápis (karta výrobku nebo osobní karta),
//  2) Open Food Facts podle čárového kódu, 3) NutriDatabáze – JEN u položky bez čárového kódu nebo s kódem
//  obchodu (začíná 2: vážené zboží, pečivo), jejíž obecný název (taxonomie) má potvrzený pár.
//  Hodnoty jsou na 100 g JEDLÉHO podílu: Živiny v nákupu násobí koupenou váhu podílem jedlé části
//  (1 kg banánů = 640 g), karta výrobku ukazuje hodnoty na 100 g přímo z tabulky.
// ══════════════════════════════════════════════════════
const NUTRI_CITACE = 'Na základě dat z NutriDatabaze.cz, verze 11.26, ÚZEI, Praha';
const NUTRI_UZEI_URL = 'https://www.uzei.cz';
const NUTRI_LS_MAPA = 'ff_nutriMapa', NUTRI_LS_HODN = 'ff_nutriHodnoty', NUTRI_LS_UPR = 'ff_nutriUpresni';
const NUTRI_TTL_MAPA = 24 * 3600 * 1000, NUTRI_TTL_HODN = 30 * 24 * 3600 * 1000, NUTRI_DAVKA = 60;
const NUTRI_POLE = ['kcal', 'tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'bilkoviny', 'sul'];
let _nutriMapa = null, _nutriHodnoty = null, _nutriCitace = NUTRI_CITACE, _nutriChybi = new Set(), _nutriNacitani = null;
//  v12.63: upřesnění podle názvu z účtenky („FAZOLE CERVENE“ → Fazole červené místo výchozích bílých).
//  Klíč „obecný název|název z účtenky“ → kód, nebo '' = platí pár obecného názvu. Počítá worker (má názvy).
let _nutriUpr = null, _nutriUprChybi = new Map();

function _nutriLs(klic, ttl) {
  try { const v = JSON.parse(localStorage.getItem(klic) || 'null'); return v && v.t && Date.now() - v.t < ttl ? v : null; } catch (e) { return null; }
}
function _nutriLsUloz(klic, v) { try { localStorage.setItem(klic, JSON.stringify(Object.assign({ t: Date.now() }, v))); } catch (e) {} }
function _nutriPriprav() {
  if (_nutriMapa === null) { const v = _nutriLs(NUTRI_LS_MAPA, NUTRI_TTL_MAPA); if (v) _nutriMapa = v.mapa || {}; }
  if (_nutriHodnoty === null) { const v = _nutriLs(NUTRI_LS_HODN, NUTRI_TTL_HODN); _nutriHodnoty = (v && v.h) || {}; if (v && v.c) _nutriCitace = v.c; }
  if (_nutriUpr === null) { const v = _nutriLs(NUTRI_LS_UPR, NUTRI_TTL_MAPA); _nutriUpr = (v && v.u) || {}; }
}
function _nutriUprKlic(taxId, nazev) { return taxId + '|' + String(nazev || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 120); }

//  Položka smí dostat hodnoty z NutriDatabáze: bez čárového kódu, nebo kód obchodu (EAN začínající 2).
function nutriBezKodu(ean) { const e = String(ean || '').replace(/\D/g, ''); return !e || /^2/.test(e); }
function nutriKodPro(taxId) { _nutriPriprav(); return (taxId && _nutriMapa && _nutriMapa[taxId]) || null; }
//  Hodnoty pro obecný název (id z taxonomie). Chybějící kód si poznamená k dotažení (nutriNacti).
//  v13.31 (Milan: „napojení nebalených bych rád zjednodušil, hodně pečiva se nechytne“): bílé pečivo ze stejného těsta,
//  které zatím vlastní potravinu napojenou nemá, vezme NEJBLIŽŠÍ druh (stejné pravidlo je v Admin → 🥕: „vyber
//  nejbližší – stejné těsto“). Na kartě je to napsané. Sladké, plněné a listové pečivo ne – složení je jiné.
const NUTRI_STEJNE_TESTO = { houska: 'rohlik', kaiserka: 'rohlik', bulka: 'rohlik', bageta: 'rohlik', veka: 'rohlik', pletynka: 'rohlik', makovka: 'rohlik',
  ciabatta: 'rohlik', razenka: 'dalamanek', 'zitny chleb': 'chleb', 'kvaskovy chleb': 'chleb' };
function nutriProTax(taxId, nazev) {
  let k = nutriKodPro(taxId), nahrada = '';
  if (!k && NUTRI_STEJNE_TESTO[taxId]) { nahrada = NUTRI_STEJNE_TESTO[taxId]; k = nutriKodPro(nahrada); if (k) { taxId = nahrada; nazev = ''; } }
  if (!k) return null;
  if (nazev) {   // v12.63: upřesnění podle názvu z účtenky
    const kl = _nutriUprKlic(taxId, nazev);
    if (_nutriUpr && Object.prototype.hasOwnProperty.call(_nutriUpr, kl)) { if (_nutriUpr[kl]) k = _nutriUpr[kl]; }
    else _nutriUprChybi.set(kl, { t: taxId, n: String(nazev).slice(0, 120) });
  }
  const v = _nutriHodnoty && _nutriHodnoty[k];
  if (!v) { _nutriChybi.add(k); return null; }
  const n = { na: 'g', zdroj: 'nutri', kod: k, nazev: v.n || '', jedle: v.e > 0 && v.e <= 1 ? v.e : 1 };
  NUTRI_POLE.forEach(p => { if (typeof v[p] === 'number') n[p] = v[p]; });
  if (nahrada) n.nahrada = (typeof taxInfo === 'function' && taxInfo(nahrada) || {}).nazev || nahrada;
  return n;
}
//  Obecný název položky účtenky: Mapa položek → odhad podle názvu (stejná cesta jako zařazení do kategorie).
//  v12.93 (Milan: „paprika, pecen a granátové jablko se nespárovaly“): položka, které jsi ručně zvolil
//  kategorii, je v Mapě položek BEZ obecného názvu – rpMapaNavrh pak název z účtenky nezkouší. Pro výživu
//  se v tom případě obecný název odhadne z názvu (stejné jistoty jako jinde). Kategorie se nemění.
const NUTRI_JISTOTA = ['presne', 'slova', 'tvar', 'past'];
function _nutriTaxInfo(it, D) {
  const m = typeof rpMapaNavrh === 'function' ? rpMapaNavrh(it.name || '', D, it.ean) : null;
  if (m && m.tax) return m.tax;
  if (typeof taxNavrh !== 'function') return null;
  const n = taxNavrh(it.name || '');
  return n && n.info && NUTRI_JISTOTA.includes(n.jistota) ? n.info : null;
}
function nutriTaxPolozky(it, D) {
  const t = _nutriTaxInfo(it, D);
  return t ? t.id : null;
}
function nutriProPolozku(it, D) {
  if (!it) return null;
  if (nutriBezKodu(it.ean)) return nutriProTax(nutriTaxPolozky(it, D), it.name || '');
  //  v12.87: s kódem jen čerstvé jednodruhové zboží, jehož karta tabulku nemá (nutriKodBezTabulky)
  const m = typeof rpMapaNavrh === 'function' ? rpMapaNavrh(it.name || '', D, it.ean) : null;
  if (!m || !m.tax || !nutriKodBezTabulky(it.ean, m.tax)) return null;
  return nutriProTax(m.tax.id, it.name || '');
}
//  v12.87 (Milan: „čerstvá vejce balená nemají kalorickou tabulku na obalu“): výrobek S KÓDEM, jehož
//  karta je načtená a živiny nemá, dostane obecnou hodnotu z NutriDatabáze – ale JEN čerstvé
//  jednodruhové zboží, které tabulku mít nemusí (EU 1169/2011 příl. V): vejce, ovoce, zelenina,
//  brambory, čerstvé maso a ryby. Zpracované výrobky (chipsy, sušenky…) obecnou hodnotu nedostanou –
//  „banánové chipsy“ by jinak měly živiny čerstvého banánu. Obal / Open Food Facts / ruční má přednost.
const NUTRI_KOD_BEZ_TABULKY = ['vejce', 'ovoce', 'zelenina', 'brambory', 'drubez', 'veprove', 'hovezi-ostatni', 'mlete-maso', 'ryby'];
function nutriKodBezTabulky(ean, tax) {
  if (nutriBezKodu(ean)) return false;
  if (tax && !NUTRI_KOD_BEZ_TABULKY.includes(tax.podId)) return false;
  const p = typeof eanProduktZCache === 'function' ? eanProduktZCache(String(ean)) : null;
  return !!p && !(p.nutriceObal || p.nutrice);   // karta ještě nenačtená = nevíme → nic
}
//  v12.87: káva a čaj tabulku živin mít nemusí a nápoj má skoro nulovou energii (espresso ~2 kcal) –
//  kupovaná zrnka / sáčky by živiny jen zkreslily → automaticky 🚫 bez živin (jde zrušit v kartě).
const NUTRI_BEZ_ZIVIN_POD = ['kava', 'caj'];
function nutriBezZivinAuto(tax) { return !!(tax && NUTRI_BEZ_ZIVIN_POD.includes(tax.podId)); }
//  v12.85 (Výživa fáze 3): NEBALENÉ zboží – pečivo, ovoce, zelenina, brambory a vážené (maso, sýr,
//  lahůdky z pultu). Nemá čárový kód, živiny bere z NutriDatabáze → v editoru účtenky 🥕 místo 📷.
//  Balené (toustový chléb, jogurt) kód má → 📷 zůstává, i když NutriDatabáze obecnou hodnotu zná.
const NUTRI_NEBALENE = ['pecivo', 'ovoce', 'zelenina', 'brambory'];
function nutriNebalene(it, D) {
  if (!it || it.ean) return false;
  const vazene = typeof rpVazene === 'function' && rpVazene(it);
  if (!vazene) {
    const t = _nutriTaxInfo(it, D);   // v12.93: i položka z Mapy bez obecného názvu
    if (!t || !NUTRI_NEBALENE.includes(t.podId)) return false;
  }
  return !!nutriProPolozku(it, D);
}

// ══════════════════════════════════════════════════════════════════════
//  v13.31 · 🥖 NEBALENÉ – RUČNÍ VÝBĚR DRUHU
//  cesta: 🧾 Analýza účtenek → ✎ účtenka → 📷 u položky → „🥖 Nemá kód – je nebalené“
//         🧾 Analýza účtenek → 🥗 Výživa → karta „🥖 Nebalené bez druhu“
//         editor účtenky → pole Druh (vyber Rohlík, Houska, Banán…)
//  Vybereš jednou a platí to pro stejný název ve všech obchodech i na starších účtenkách. Uloženo jen u tebe:
//  S.uiCfg.nebaleneDruh { normName(název) → id obecného názvu }.
// ══════════════════════════════════════════════════════════════════════
function _nebKlic(nazev) { return typeof normName === 'function' ? normName(nazev || '') : String(nazev || '').toLowerCase().trim(); }
function nebaleneDruh(nazev) {
  const M = typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.nebaleneDruh; if (!M) return null;
  const id = M[_nebKlic(nazev)];
  return id && typeof taxInfo === 'function' ? taxInfo(id) : null;
}
function nebaleneUloz(nazev, taxId) {
  const k = _nebKlic(nazev); if (!k || typeof S === 'undefined' || (typeof viewingUid !== 'undefined' && viewingUid)) return false;
  S.uiCfg = S.uiCfg || {}; const M = Object.assign({}, S.uiCfg.nebaleneDruh || {});
  if (taxId) M[k] = taxId; else delete M[k];
  S.uiCfg.nebaleneDruh = M;
  if (typeof save === 'function') save();
  return true;
}
function _nebSeznam() { return (typeof taxSeznam === 'function' ? taxSeznam() : []).filter(t => NUTRI_NEBALENE.includes(t.podId)); }
function _nebVelke(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
function nebaleneNazvy() { return _nebSeznam().map(t => _nebVelke(t.nazev)); }
//  Pole Druh v editoru: přesný název ze seznamu nebalených u položky bez kódu, kterou aplikace zatím nepoznala
function nebaleneZDruhu(it, druh) {
  if (!it || it.ean || !it.name || !druh || typeof taxInfo !== 'function') return false;
  const t = taxInfo(druh); if (!t || !NUTRI_NEBALENE.includes(t.podId)) return false;
  const ted = _nutriTaxInfo(it); if (ted && ted.id === t.id) return false;
  return nebaleneUloz(it.name, t.id);
}
//  Nebalené (nebo neznámé) potraviny bez kódu, u kterých živiny chybí. Čistá funkce nad účtenkami měsíce.
//  bezDruhu = aplikace neví, co to je → vybere člověk · bezHodnot = druh známe, ale NutriDatabáze k němu nic napojeného nemá
function nebaleneChybi(receipts, m, y, D) {
  const bez = new Map(), hod = new Map(); const cats = (D && D.categories) || [];
  (receipts || []).forEach(r => { const dt = new Date(String(r && r.date || '').slice(0, 10) + 'T12:00:00');
    if (isNaN(dt) || dt.getMonth() !== m || dt.getFullYear() !== y) return;
    (r.items || []).forEach(it => {
      if (!it || !it.name || it.ean) return;
      const castka = typeof lineAmt === 'function' ? lineAmt(it) : parseFloat(it.price) || 0; if (!(castka > 0)) return;
      if ((typeof rpIsGenericName === 'function' && rpIsGenericName(it.name)) || (typeof rpJeZaloha === 'function' && rpJeZaloha(it.name))) return;
      const t = _nutriTaxInfo(it, D);
      if (t && !NUTRI_NEBALENE.includes(t.podId)) return;                       // balené (jogurt, čokoláda) → 📷 kód
      if (t) { if (!nutriKodPro(t.id) && !(NUTRI_STEJNE_TESTO[t.id] && nutriKodPro(NUTRI_STEJNE_TESTO[t.id]))) hod.set(t.id, t.nazev); return; }
      const c = cats.find(x => x.id === it.itemCatId);
      if (!(it.itemCatId === 'cat1' || /potravin/i.test((c && c.name) || '') || (typeof dnaJeJidlo === 'function' && dnaJeJidlo(it, false)))) return;
      if (typeof mapaBezZivin === 'function' && mapaBezZivin({ klic: _nebKlic(it.name), nazev: it.name })) return;
      const k = _nebKlic(it.name); if (!k) return;
      const o = bez.get(k) || { nazev: it.name, n: 0, kc: 0 }; o.n++; o.kc += castka; bez.set(k, o);
    }); });
  return { bezDruhu: [...bez.values()].sort((a, b) => b.n - a.n || b.kc - a.kc), bezHodnot: [...hod.values()].sort((a, b) => a.localeCompare(b, 'cs')) };
}
let _nebChybi = [], _nebVse = false;
function nebaleneKartaHTML(receipts, m, y, D) {
  if (!_nebSeznam().length || _nutriMapa === null || !Object.keys(_nutriMapa).length) return '';   // seznam druhů / párování ještě není načtené
  const X = nebaleneChybi(receipts, m, y, D); _nebChybi = X.bezDruhu;
  if (!X.bezDruhu.length && !X.bezHodnot.length) return '';
  const e = s => escHtml(String(s == null ? '' : s)), uk = _nebVse ? X.bezDruhu : X.bezDruhu.slice(0, 6);
  const adm = typeof isAdmin === 'function' && isAdmin();
  return `<div class="card" id="nebaleneKarta" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🥖 Nebalené bez druhu</span>${X.bezDruhu.length ? `<span style="font-size:.72rem;color:#a8aec8">${X.bezDruhu.length}</span>` : ''}</div><div class="card-body">
    ${X.bezDruhu.length ? `<div style="font-size:.76rem;color:#c9cede;line-height:1.55;margin-bottom:8px">Tyhle potraviny bez kódu aplikace nepoznala. Je-li něco nebalené (pečivo, ovoce, zelenina), vyber druh. Stačí jednou, platí pro všechny obchody i starší účtenky.</div>
      ${uk.map((x, i) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--border)">
        <span style="flex:1;min-width:0"><span style="display:block;font-size:.84rem;color:var(--text);overflow-wrap:anywhere">${e(x.nazev)}</span><span style="font-size:.7rem;color:#a8aec8">${x.n}× tento měsíc</span></span>
        <button class="btn btn-ghost btn-sm" style="flex-shrink:0;min-height:36px" onclick="nebaleneVyberZKarty(${i})">🥖 Vybrat</button></div>`).join('')}
      ${X.bezDruhu.length > 6 ? `<button class="btn btn-ghost btn-sm" style="width:100%;justify-content:center;margin-top:8px" onclick="_nebVse=!_nebVse;vyzivaKresli()">${_nebVse ? 'Zobrazit méně' : `Zobrazit všech ${X.bezDruhu.length}`}</button>` : ''}` : ''}
    ${X.bezHodnot.length ? `<div style="font-size:.74rem;color:#a8aec8;line-height:1.55;${X.bezDruhu.length ? 'margin-top:10px;padding-top:8px;border-top:1px solid var(--border)' : ''}">Druh znám, ale živiny k němu zatím nejsou napojené: <b style="color:#c9cede">${X.bezHodnot.map(e).join(', ')}</b>.${adm ? ' Napojíš je v Admin panel → 🥕 NutriDatabáze.' : ''}</div>` : ''}
  </div></div>`;
}
let _nebOkno = null;   // { nazev, hotovo }
function nebaleneVyber(nazev, hotovo) {
  if (!nazev) return; _nebOkno = { nazev: String(nazev), hotovo };
  let o = document.getElementById('nebOkno'); if (o) o.remove();
  o = document.createElement('div'); o.id = 'nebOkno';
  o.style.cssText = 'position:fixed;inset:0;z-index:10080;background:rgba(8,10,20,.88);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px calc(16px + env(safe-area-inset-bottom))';
  o.innerHTML = `<div role="dialog" aria-label="Vybrat druh nebaleného zboží" style="width:100%;max-width:440px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px">
    <div style="display:flex;align-items:center;gap:8px"><div style="font-weight:700;font-size:.95rem;flex:1;color:var(--text)">🥖 Co to je?</div>
      <button onclick="nebaleneZavri()" aria-label="Zavřít" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer;min-width:40px;min-height:40px">✕</button></div>
    <div style="font-size:.78rem;color:#a8aec8;margin:2px 0 10px;line-height:1.5">Na účtence: <b style="color:var(--text)">${escHtml(nazev)}</b><br>Vyber nejbližší druh. Zapamatuje se pro stejný název ve všech obchodech.</div>
    <input id="nebHledat" placeholder="Hledat druh…" autocomplete="off" oninput="nebaleneKresli()" aria-label="Hledat druh" style="width:100%;box-sizing:border-box;background:var(--surface2);border:1px solid var(--border);border-radius:10px;color:var(--text);font-size:16px;padding:10px 12px">
    <div id="nebSeznam" style="margin-top:10px"></div></div>`;
  document.body.appendChild(o);
  nebaleneKresli();
  if (!_nebSeznam().length && typeof loadTaxonomie === 'function') loadTaxonomie().then(() => { if (document.getElementById('nebSeznam')) nebaleneKresli(); });
}
function nebaleneZavri() { const o = document.getElementById('nebOkno'); if (o) o.remove(); _nebOkno = null; }
function nebaleneKresli() {
  const el = document.getElementById('nebSeznam'); if (!el || !_nebOkno) return;
  const vse = _nebSeznam(), q = _prNormNutri((document.getElementById('nebHledat') || {}).value || ''), ted = nebaleneDruh(_nebOkno.nazev);
  const chip = t => `<button type="button" class="neb-druh" data-id="${escHtml(t.id)}" onclick="nebalenePouzij(this.dataset.id)" style="background:${ted && ted.id === t.id ? 'rgba(74,222,128,.22)' : 'var(--surface2)'};border:1px solid ${ted && ted.id === t.id ? 'var(--income)' : 'var(--border2)'};color:var(--text);border-radius:14px;padding:8px 13px;font-size:.84rem;min-height:38px;cursor:pointer">${escHtml(t.nazev)}</button>`;
  const sk = (nadpis, l) => l.length ? `<div style="font-size:.74rem;font-weight:700;color:#a8aec8;margin:12px 0 6px">${nadpis}</div><div style="display:flex;flex-wrap:wrap;gap:7px">${l.map(chip).join('')}</div>` : '';
  if (!vse.length) { el.innerHTML = '<div style="font-size:.8rem;color:#a8aec8">Načítám seznam druhů…</div>'; return; }
  if (q) { const l = vse.filter(t => _prNormNutri(t.nazev).includes(q));
    el.innerHTML = l.length ? sk('Nalezeno', l) : '<div style="font-size:.8rem;color:#a8aec8;line-height:1.5">Takový druh v seznamu není. Zkus jedno obecné slovo (houska, koláč, jablko).</div>'; return; }
  const nav = typeof eanDruhNavrhy === 'function' ? eanDruhNavrhy(_nebOkno.nazev, vse).navrhy.slice(0, 4) : [];
  const pod = id => vse.filter(t => t.podId === id).sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs'));
  el.innerHTML = sk('💡 Návrh podle názvu', nav) + sk('Pečivo', pod('pecivo')) + sk('Ovoce', pod('ovoce')) + sk('Zelenina a brambory', [...pod('zelenina'), ...pod('brambory')])
    + (ted ? `<button class="btn btn-ghost btn-sm" style="margin-top:14px" onclick="nebalenePouzij('')">✕ Zrušit výběr (${escHtml(ted.nazev)})</button>` : '');
}
function nebalenePouzij(id) {
  const st = _nebOkno; if (!st) return;
  const t = id && typeof taxInfo === 'function' ? taxInfo(id) : null;
  if (!nebaleneUloz(st.nazev, t ? t.id : '')) { if (typeof showToast === 'function') showToast('Změnit to jde jen ve vlastních datech'); return; }
  nebaleneZavri();
  if (typeof showToast === 'function') showToast(t ? `✅ ${st.nazev} = ${t.nazev}` : 'Výběr zrušen');
  nebalenePrekresli(); nutriNactiAKresli(nebalenePrekresli);
  if (typeof st.hotovo === 'function') st.hotovo(t);
}
function nebalenePrekresli() {
  if (typeof rpKodIkonyObnov === 'function') rpKodIkonyObnov();
  if (typeof vyzivaUctenkaObnovPozdeji === 'function' && document.getElementById('rp_vyz')) vyzivaUctenkaObnovPozdeji();
  if (document.getElementById('vyzivaObsah') && typeof vyzivaNastav === 'function') vyzivaNastav('_', 0);   // překreslí a drží posun stránky
  if (typeof _mapaKartaI !== 'undefined' && _mapaKartaI >= 0 && document.getElementById('mapaKarta') && typeof mapaUzivFotoHotovo === 'function') mapaUzivFotoHotovo();
}
function nebaleneVyberZKarty(i) { const x = _nebChybi[i]; if (x) nebaleneVyber(x.nazev); }
//  Z okna skeneru: zavřít kameru a místo kódu vybrat druh.
function nebaleneZeSkeneru() {
  const cil = (typeof _eanStav !== 'undefined' && _eanStav && _eanStav.cil) || {}; const raw = cil.raw; if (!raw) return;
  if (typeof eanZavri === 'function') eanZavri();
  nebaleneVyber(raw);
}

//  Dotáhne párovací tabulku a chybějící hodnoty z workeru. Vrací true, když přibylo něco nového
//  (volající pak překreslí). Bez přihlášení nebo bez workeru tiše nic (žádná smyčka).
async function nutriNacti() {
  if (_nutriNacitani) return _nutriNacitani;
  _nutriNacitani = (async () => {
    _nutriPriprav();
    let nove = false;
    try {
      const t = await window._currentUser?.getIdToken?.();
      if (!t || typeof WORKER_URL === 'undefined') return false;
      const post = (cesta, telo) => fetch(WORKER_URL + cesta, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(telo) }).then(r => r.ok ? r.json() : null);
      if (_nutriMapa === null) {
        const r = await post('/nutri-mapa', {});
        _nutriMapa = (r && r.mapa) || {};
        _nutriLsUloz(NUTRI_LS_MAPA, { mapa: _nutriMapa });
        nove = Object.keys(_nutriMapa).length > 0;
      }
      //  v12.63: upřesnění podle názvu z účtenky – jen kódy, hodnoty se pak dotáhnou jako obvykle
      const upr = [..._nutriUprChybi.entries()]; _nutriUprChybi = new Map();
      for (let i = 0; i < upr.length; i += NUTRI_DAVKA) {
        const kus = upr.slice(i, i + NUTRI_DAVKA);
        const r = await post('/nutri-upresni', { polozky: kus.map(x => x[1]) });
        if (!r || !Array.isArray(r.vysledky)) break;   // starý worker → zůstane výchozí pár
        kus.forEach((x, j) => { const k = r.vysledky[j]; _nutriUpr[x[0]] = typeof k === 'string' && /^[0-9A-Za-z]{1,8}$/.test(k) ? k : ''; if (_nutriUpr[x[0]]) { nove = true; if (!_nutriHodnoty[_nutriUpr[x[0]]]) _nutriChybi.add(_nutriUpr[x[0]]); } });
        _nutriLsUloz(NUTRI_LS_UPR, { u: _nutriUpr });
      }
      const kody = [..._nutriChybi].filter(k => !_nutriHodnoty[k]);
      _nutriChybi = new Set();
      for (let i = 0; i < kody.length; i += NUTRI_DAVKA) {
        const r = await post('/nutri', { kody: kody.slice(i, i + NUTRI_DAVKA) });
        if (r && r.potraviny) { Object.assign(_nutriHodnoty, r.potraviny); if (r.citace) _nutriCitace = r.citace; if (Object.keys(r.potraviny).length) nove = true; }
      }
      if (kody.length) _nutriLsUloz(NUTRI_LS_HODN, { h: _nutriHodnoty, c: _nutriCitace });
    } catch (e) { console.warn('[nutri]', e); }
    return nove;
  })();
  try { return await _nutriNacitani; } finally { _nutriNacitani = null; }
}
//  Dvoukolové načtení: 1) mapa, překreslení zaregistruje potřebné kódy, 2) hodnoty, překreslení.
async function nutriNactiAKresli(kresli) {
  if (await nutriNacti()) { try { kresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'nutri:nutriNactiAKresli');} if (await nutriNacti()) { try { kresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'nutri:nutriNactiAKresli');} } }
}
function nutriCitaceHTML() {
  return `${escHtml(_nutriCitace)} · <a href="${NUTRI_UZEI_URL}" target="_blank" rel="noopener" style="color:#93c5fd">ÚZEI</a>`;
}
function nutriZdrojHTML(n) {
  return `🥕 NutriDatabáze · orientační hodnoty na 100 g jedlého podílu${n.nazev ? ' · „' + escHtml(n.nazev) + '“' : ''}${n.jedle < 1 ? ` · jedlý podíl ${Math.round(n.jedle * 100)} %` : ''}${n.nahrada ? ` · vlastní hodnoty nemá, vzato z nejbližšího druhu: <b>${escHtml(n.nahrada)}</b>` : ''}<br>${nutriCitaceHTML()}`;
}
//  Po změně páru v adminu: zapomenout mapu, ať ji appka načte znovu.
function nutriZapomenMapu() { _nutriMapa = null; _nutriUpr = null; try { localStorage.removeItem(NUTRI_LS_MAPA); localStorage.removeItem(NUTRI_LS_UPR); } catch (e) {} }

// ══════════════════════════════════════════════════════
//  CSV → objekt potravin (Admin → 🥕 NutriDatabáze → Nahrát CSV). Čistá funkce, testuje smoke_nutri.js.
//  Soubor z nutridatabaze.cz: kódování windows-1250, oddělovač „;“, chybějící hodnota „-“, desetinná tečka
//  (u jistoty i čárka). Sloupce podle názvu v hlavičce, ne podle pořadí.
// ══════════════════════════════════════════════════════
const NUTRI_CSV_SLOUPCE = { kcal: 'ENERC [kcal]', tuky: 'FAT [g]', nasycene: 'FASAT [g]', sacharidy: 'CHO [g]', cukry: 'SUGAR [g]', vlaknina: 'FIBT [g]', bilkoviny: 'PROT [g]', sul: 'NACL [g]' };
function nutriParseCSV(text) {
  const radky = String(text || '').replace(/^﻿/, '').split(/\r?\n/).filter(r => r.trim());
  if (radky.length < 2) return { potraviny: {}, chyba: 'Soubor je prázdný.' };
  const hl = radky[0].split(';').map(s => s.trim());
  const ix = n => hl.indexOf(n);
  const iKod = ix('OrigFdCd'), iNaz = ix('OrigFdNm'), iJed = ix('EDIBLE');
  if (iKod < 0 || iNaz < 0) return { potraviny: {}, chyba: 'Chybí sloupce OrigFdCd / OrigFdNm – je to export z NutriDatabáze?' };
  const cislo = s => { const t = String(s || '').trim().replace(',', '.'); if (!t || t === '-') return null; const x = Number(t); return isFinite(x) ? x : null; };
  const potraviny = {};
  radky.slice(1).forEach(r => {
    const c = r.split(';'); const kod = String(c[iKod] || '').trim(); if (!/^[0-9A-Za-z]{1,8}$/.test(kod)) return;
    const p = { n: String(c[iNaz] || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim(), e: iJed >= 0 ? (cislo(c[iJed]) ?? 1) : 1 };
    Object.entries(NUTRI_CSV_SLOUPCE).forEach(([k, sl]) => { const i = ix(sl); const v = i >= 0 ? cislo(c[i]) : null; if (v !== null) p[k] = v; });
    if (p.n) potraviny[kod] = p;
  });
  return { potraviny, chyba: Object.keys(potraviny).length ? '' : 'V souboru nejsou žádné potraviny.' };
}

// ══════════════════════════════════════════════════════
//  ADMIN → 🥕 NutriDatabáze: nahrání CSV a kontrola párů (obecný název → potravina)
// ══════════════════════════════════════════════════════
let _nutriAdmin = null, _nutriAdminFiltr = 'navrh', _nutriAdminHledat = '';
async function _nutriAdminPost(cesta, telo) {
  const t = await window._currentUser?.getIdToken?.(); if (!t) throw new Error('Nepřihlášený');
  const r = await fetch(WORKER_URL + cesta, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(telo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}
async function renderAdminNutri() {
  const el = document.getElementById('adminNutriBody'); if (!el) return;
  el.innerHTML = '<div style="color:#a8aec8;font-size:.82rem">Načítám…</div>';
  try { _nutriAdmin = await _nutriAdminPost('/nutri-mapa', { vse: true }); }
  catch (e) { el.innerHTML = `<div style="color:#f87171;font-size:.82rem">Worker neodpověděl: ${escHtml(e.message)}. Je nasazený worker v12.47?</div>`; return; }
  nutriAdminKresli();
}
function _nutriAdminRadky() {
  const A = _nutriAdmin || {}, mapa = A.mapa || {};
  const tax = (typeof taxSeznam === 'function' ? taxSeznam() : []).filter(t => ['potraviny', 'napoje', 'alkohol'].includes(t.oblastId) && !['cigarety', 'tabak', 'koureni-doplnky'].includes(t.podId));
  const vse = new Map(tax.map(t => [t.id, { id: t.id, nazev: t.nazev, pod: t.podNazev }]));
  Object.keys(mapa).forEach(id => { if (!vse.has(id)) vse.set(id, { id, nazev: id, pod: '' }); });
  return [...vse.values()].map(r => Object.assign(r, { p: mapa[r.id] || null }));
}
function nutriAdminKresli() {
  const el = document.getElementById('adminNutriBody'); if (!el || !_nutriAdmin) return;
  const A = _nutriAdmin, nazvy = A.nazvy || {}, e = s => escHtml(String(s == null ? '' : s));
  const radky = _nutriAdminRadky();
  const stav = r => !r.p ? 'bez' : r.p.j === 'ne' ? 'ne' : (r.p.j === 'navrh' ? 'navrh' : 'ok');
  const pocty = { navrh: 0, ok: 0, bez: 0, ne: 0 }; radky.forEach(r => pocty[stav(r)]++);
  const q = _prNormNutri(_nutriAdminHledat);
  const vyber = radky.filter(r => (q ? _prNormNutri(r.nazev + ' ' + (r.p && nazvy[r.p.k] || '')).includes(q) : stav(r) === _nutriAdminFiltr || (_nutriAdminFiltr === 'bez' && stav(r) === 'ne')))
    .sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs')).slice(0, 120);
  const tab = (k, t) => `<button class="tx-filt-btn${_nutriAdminFiltr === k && !q ? ' active' : ''}" onclick="_nutriAdminFiltr='${k}';_nutriAdminHledat='';nutriAdminKresli()">${t}</button>`;
  const moznosti = r => { const ks = [r.p && r.p.k, ...((r.p && r.p.a) || []), ...(r.p && r.p.k ? [] : nutriAdminNavrhy(r.nazev, nazvy))].filter(Boolean);
    return [...new Set(ks)].map(k => `<option value="${e(k)}"${r.p && r.p.k === k ? ' selected' : ''}>${e(nazvy[k] || k)}</option>`).join(''); };
  el.innerHTML = `
    <div style="font-size:.8rem;color:#c9cede;line-height:1.55;margin-bottom:10px">
      ${A.pocet ? `Nahráno <b>${A.pocet}</b> potravin, verze ${e(A.verze || '?')}${A.nahrano ? ' (' + new Date(A.nahrano).toLocaleDateString('cs-CZ') + ')' : ''}.` : '<b style="color:#fbbf24">Data zatím nejsou nahraná.</b>'}
      Uživatelé dostanou jen páry <b>jisté</b> a <b>potvrzené</b>; návrh se použije až po potvrzení.</div>
    <details style="font-size:.76rem;color:#c9cede;line-height:1.55;margin-bottom:10px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:8px 10px">
      <summary style="cursor:pointer;color:#b9aefc">Jak napojení funguje?</summary>
      <div style="margin-top:6px">• Výrobek z účtenky dostane <b>obecný název</b> (zelený štítek / Mapa položek): „BANANY CHIQ“ i „Banány volné“ = <i>banán</i>.<br>
      • Tady obecnému názvu vybereš <b>výchozí potravinu</b> z NutriDatabáze – platí pro všechny obchody a zkratky.<br>
      • <b>Název z účtenky ji upřesní sám:</b> u fazolí „FAZOLE CERVENE“ dostane Fazole červené, „FAZOLE BILE“ bílé – vybírá se jen z potravin se stejným prvním slovem (Fazole…, Knedlík…). Když účtenka nic navíc neříká, platí výchozí.<br>
      • Výchozí vybírej to, co kupuješ nejčastěji. Pro obecný název, který v NutriDatabázi přesně není (bulka), vyber nejbližší (Rohlík / Pečivo bílé – stejné těsto).<br>
      • <b>trh</b> = vzorky koupené v obchodě a změřené v laboratoři · <b>modelová receptura</b> = hodnoty spočtené z typického receptu (domácí). Pro koupené zboží ber „trh“.</div>
    </details>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      <label class="btn btn-sm" style="font-size:.74rem;cursor:pointer">📤 Nahrát CSV z nutridatabaze.cz<input type="file" accept=".csv,text/csv" style="display:none" onchange="nutriAdminNahraj(this.files[0])"></label>
      <span id="adminNutriNahrani" style="font-size:.74rem;color:#a8aec8"></span>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
      ${tab('navrh', `Ke kontrole (${pocty.navrh})`)}${tab('ok', `Napojené (${pocty.ok})`)}${tab('bez', `Bez napojení (${pocty.bez + pocty.ne})`)}
    </div>
    <input class="fi" placeholder="Hledat obecný název nebo potravinu…" value="${e(_nutriAdminHledat)}" oninput="_nutriAdminHledat=this.value;nutriAdminKresli();var i=document.querySelector('#adminNutriBody input.fi');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}" style="margin-bottom:8px">
    <datalist id="nutriNazvy">${Object.entries(nazvy).map(([k, n]) => `<option value="${e(n)} · ${e(k)}">`).join('')}</datalist>
    ${!q && _nutriAdminFiltr === 'navrh' && vyber.length > 1 ? `<button class="btn btn-accent btn-sm" id="nutriPotvrdVse" style="margin-bottom:8px" onclick="nutriAdminPotvrdVse()">✓ Potvrdit všechny návrhy (${vyber.length})</button>` : ''}
    <div style="display:flex;flex-direction:column;gap:6px">
    ${vyber.map(r => { const s = stav(r), id = e(r.id);
      return `<div style="background:var(--surface2);border:1px solid ${s === 'navrh' ? 'rgba(251,191,36,.45)' : 'var(--border)'};border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:.86rem">${e(r.nazev)}</b><span style="font-size:.68rem;color:#a8aec8">${e(r.pod)} · ${{ navrh: '🟡 návrh', ok: r.p && r.p.j === 'jista' ? '🟢 jistá' : '✅ potvrzeno', bez: '— bez páru', ne: '🚫 bez napojení' }[s]}</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${(r.p && r.p.k) || moznosti(r) ? `<select class="fi" id="nutriSel_${id}" style="flex:1 1 220px;min-width:0;font-size:.78rem">${moznosti(r)}</select>` : ''}
          <input class="fi" list="nutriNazvy" id="nutriJina_${id}" placeholder="jiná potravina ze seznamu…" style="flex:1 1 180px;min-width:0;font-size:.78rem">
          <button class="btn btn-sm" style="font-size:.72rem" onclick="nutriAdminUloz('${id}')">✓ Potvrdit</button>
          ${s !== 'ne' ? `<button class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="nutriAdminUloz('${id}',true)">🚫 Bez napojení</button>` : ''}
        </div>${r.p && r.p.k ? (u => u.length ? `<div style="font-size:.72rem;color:#a8aec8;line-height:1.5">Tohle je výchozí volba. Když je to na účtence napsané, použije se sama i: ${u.slice(0, 5).map(e).join(' · ')}${u.length > 5 ? ` a další ${u.length - 5}` : ''}</div>` : '')(nutriAdminUpresneni(r.p.k, nazvy)) : ''}</div>`; }).join('') || '<div style="font-size:.8rem;color:#a8aec8">Nic tu není.</div>'}
    </div>
    <div style="font-size:.68rem;color:#8b93ad;margin-top:10px">${e(NUTRI_CITACE)}. Data leží jen ve workeru (licence: soubor se nesmí šířit dál).</div>`;
}
function _prNormNutri(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
//  v13.32 (Milan: „hořčice – nemohu vybrat, jestli je plnotučná nebo kremžská, protože je to obecný název“): výběr je jen
//  výchozí potravina. Worker (/nutri-upresni) ji podle názvu z účtenky nahradí potravinou se stejným prvním slovem.
//  Tady se ukáže, na co všechno se to může upřesnit, ať je jasné, že výchozí volba nic nezamyká.
function nutriAdminUpresneni(k, nazvy) {
  const prvni = x => _prNormNutri(x).split(/[^a-z0-9]+/).filter(Boolean)[0] || '', p = prvni((nazvy || {})[k]); if (!p) return [];
  const uz = new Set([_prNormNutri(nazvy[k])]), out = [];
  Object.entries(nazvy).forEach(([x, n]) => { if (x === k || prvni(n) !== p) return;
    const t = String(n).replace(/,?\s*(trh|modelová receptura)$/i, '').trim(), q = _prNormNutri(t); if (uz.has(q)) return; uz.add(q); out.push(t); });
  return out.sort((a, b) => a.localeCompare(b, 'cs'));
}
//  v13.31: k druhu bez napojení nabídne potraviny, které začínají stejně („kobliha“ → Kobliha…, Koblihy…); max 6
function nutriAdminNavrhy(nazev, nazvy) {
  const sl = t => _prNormNutri(t).split(/[^a-z0-9]+/).filter(w => w.length >= 3), n = sl(nazev); if (!n.length) return [];
  const kmen = w => w.slice(0, Math.max(4, w.length - 2)), sedi = (a, b) => a.startsWith(kmen(b)) && b.startsWith(kmen(a));
  return Object.entries(nazvy || {}).map(([k, x]) => { const s = sl(x); const zasah = n.filter(w => s.some(v => sedi(w, v))).length;
    return { k, x, b: zasah ? zasah * 10 + (s[0] && n.some(w => sedi(w, s[0])) ? 5 : 0) - s.length * 0.1 : 0 }; })
    .filter(o => o.b >= 10 && (n.length === 1 ? o.b >= 14 : true)).sort((a, b) => b.b - a.b || a.x.localeCompare(b.x, 'cs')).slice(0, 6).map(o => o.k);
}
//  Hromadné potvrzení návrhů v záložce „Ke kontrole“ – uloží u každého právě vybranou potravinu.
async function nutriAdminPotvrdVse() {
  const mapa = (_nutriAdmin || {}).mapa || {}, nazvy = (_nutriAdmin || {}).nazvy || {};
  const l = _nutriAdminRadky().filter(r => r.p && r.p.j === 'navrh' && r.p.k).map(r => ({ id: r.id, nazev: r.nazev, k: (document.getElementById('nutriSel_' + r.id) || {}).value || r.p.k }));
  if (!l.length) return;
  if (!confirm(`Potvrdit ${l.length} návrhů?\n\n${l.slice(0, 12).map(x => x.nazev + ' → ' + (nazvy[x.k] || x.k)).join('\n')}${l.length > 12 ? '\n… a další ' + (l.length - 12) : ''}\n\nJednotlivé pak můžeš kdykoli změnit.`)) return;
  const bt = document.getElementById('nutriPotvrdVse'); let ok = 0, chyba = '';
  for (const x of l) { if (bt) { bt.disabled = true; bt.textContent = `⏳ ${ok + 1} / ${l.length}`; }
    try { const r = await _nutriAdminPost('/nutri-mapa-uloz', { tax: x.id, k: x.k }); mapa[x.id] = r.polozka; ok++; } catch (e) { chyba = e.message; break; } }
  nutriZapomenMapu(); nutriAdminKresli();
  if (chyba) alert(`Potvrzeno ${ok} z ${l.length}. Pak se to zastavilo: ${chyba}`); else if (typeof showToast === 'function') showToast(`✅ Potvrzeno ${ok}`);
}
async function nutriAdminUloz(taxId, zrusit) {
  let k = null;
  if (!zrusit) {
    const jina = (document.getElementById('nutriJina_' + taxId) || {}).value || '';
    const m = /·\s*([0-9A-Za-z]{1,8})\s*$/.exec(jina);
    k = m ? m[1] : ((document.getElementById('nutriSel_' + taxId) || {}).value || null);
    if (!k) { if (typeof showToast === 'function') showToast('Vyber potravinu ze seznamu'); return; }
  }
  try {
    const r = await _nutriAdminPost('/nutri-mapa-uloz', { tax: taxId, k });
    _nutriAdmin.mapa[taxId] = r.polozka;
    nutriZapomenMapu();
    if (typeof showToast === 'function') showToast(zrusit ? '🚫 Bez napojení' : '✅ Potvrzeno');
    nutriAdminKresli();
  } catch (e) { alert('Uložení se nepovedlo: ' + e.message); }
}
async function nutriAdminNahraj(soubor) {
  const st = document.getElementById('adminNutriNahrani'); if (!soubor) return;
  const zprava = t => { if (st) st.textContent = t; };
  try {
    zprava('Čtu soubor…');
    const buf = await soubor.arrayBuffer();
    const text = new TextDecoder('windows-1250').decode(buf);
    const { potraviny, chyba } = nutriParseCSV(text);
    if (chyba) { zprava('⚠️ ' + chyba); return; }
    const verze = (/v(\d+\.\d+)/i.exec(soubor.name) || [])[1] || '11.26';
    let mapa = null;
    try { const r = await fetch('data/nutri-mapa.json?v=' + verze); if (r.ok) mapa = (await r.json()).mapa; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'nutri:nutriAdminNahraj');}
    zprava(`Nahrávám ${Object.keys(potraviny).length} potravin…`);
    const r = await _nutriAdminPost('/nutri-nahrat', { verze, potraviny, mapa });
    zprava(`✅ Nahráno ${r.potravin} potravin (verze ${r.verze})${r.mapaUlozena ? ', párovací tabulka uložena' : ', párovací tabulka zůstala (tvoje opravy)'}.`);
    nutriZapomenMapu();
    setTimeout(renderAdminNutri, 600);
  } catch (e) { zprava('⚠️ ' + e.message); }
}

Object.assign(window, { nebaleneDruh, nebaleneUloz, nebaleneNazvy, nebaleneZDruhu, nebaleneChybi, nebaleneKartaHTML, nebaleneVyber, nebaleneZavri, nebaleneKresli, nebalenePouzij, nebaleneVyberZKarty, nebaleneZeSkeneru,
  nutriAdminNavrhy, nutriAdminUpresneni, nutriAdminPotvrdVse, NUTRI_CITACE, nutriNebalene, nutriKodBezTabulky, nutriBezZivinAuto, nutriBezKodu, nutriKodPro, nutriProTax, nutriTaxPolozky, nutriProPolozku, nutriNacti, nutriNactiAKresli,
  nutriCitaceHTML, nutriZdrojHTML, nutriZapomenMapu, nutriParseCSV, renderAdminNutri, nutriAdminKresli, nutriAdminUloz, nutriAdminNahraj });
