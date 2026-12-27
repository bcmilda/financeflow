// FinanceFlow · v13.23 · nutri.js · 2026-12-23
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
function nutriProTax(taxId, nazev) {
  let k = nutriKodPro(taxId); if (!k) return null;
  if (nazev) {   // v12.63: upřesnění podle názvu z účtenky
    const kl = _nutriUprKlic(taxId, nazev);
    if (_nutriUpr && Object.prototype.hasOwnProperty.call(_nutriUpr, kl)) { if (_nutriUpr[kl]) k = _nutriUpr[kl]; }
    else _nutriUprChybi.set(kl, { t: taxId, n: String(nazev).slice(0, 120) });
  }
  const v = _nutriHodnoty && _nutriHodnoty[k];
  if (!v) { _nutriChybi.add(k); return null; }
  const n = { na: 'g', zdroj: 'nutri', kod: k, nazev: v.n || '', jedle: v.e > 0 && v.e <= 1 ? v.e : 1 };
  NUTRI_POLE.forEach(p => { if (typeof v[p] === 'number') n[p] = v[p]; });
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
  return `🥕 NutriDatabáze · orientační hodnoty na 100 g jedlého podílu${n.nazev ? ' · „' + escHtml(n.nazev) + '“' : ''}${n.jedle < 1 ? ` · jedlý podíl ${Math.round(n.jedle * 100)} %` : ''}<br>${nutriCitaceHTML()}`;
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
  const moznosti = r => { const ks = [r.p && r.p.k, ...((r.p && r.p.a) || [])].filter(Boolean);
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
    <div style="display:flex;flex-direction:column;gap:6px">
    ${vyber.map(r => { const s = stav(r), id = e(r.id);
      return `<div style="background:var(--surface2);border:1px solid ${s === 'navrh' ? 'rgba(251,191,36,.45)' : 'var(--border)'};border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:.86rem">${e(r.nazev)}</b><span style="font-size:.68rem;color:#a8aec8">${e(r.pod)} · ${{ navrh: '🟡 návrh', ok: r.p && r.p.j === 'jista' ? '🟢 jistá' : '✅ potvrzeno', bez: '— bez páru', ne: '🚫 bez napojení' }[s]}</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${r.p && r.p.k ? `<select class="fi" id="nutriSel_${id}" style="flex:1 1 220px;min-width:0;font-size:.78rem">${moznosti(r)}</select>` : ''}
          <input class="fi" list="nutriNazvy" id="nutriJina_${id}" placeholder="jiná potravina…" style="flex:1 1 180px;min-width:0;font-size:.78rem">
          <button class="btn btn-sm" style="font-size:.72rem" onclick="nutriAdminUloz('${id}')">✓ Potvrdit</button>
          ${s !== 'ne' ? `<button class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="nutriAdminUloz('${id}',true)">🚫 Bez napojení</button>` : ''}
        </div></div>`; }).join('') || '<div style="font-size:.8rem;color:#a8aec8">Nic tu není.</div>'}
    </div>
    <div style="font-size:.68rem;color:#8b93ad;margin-top:10px">${e(NUTRI_CITACE)}. Data leží jen ve workeru (licence: soubor se nesmí šířit dál).</div>`;
}
function _prNormNutri(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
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

Object.assign(window, { NUTRI_CITACE, nutriNebalene, nutriKodBezTabulky, nutriBezZivinAuto, nutriBezKodu, nutriKodPro, nutriProTax, nutriTaxPolozky, nutriProPolozku, nutriNacti, nutriNactiAKresli,
  nutriCitaceHTML, nutriZdrojHTML, nutriZapomenMapu, nutriParseCSV, renderAdminNutri, nutriAdminKresli, nutriAdminUloz, nutriAdminNahraj });
