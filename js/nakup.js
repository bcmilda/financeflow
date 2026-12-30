// FinanceFlow · v13.24 · nakup.js · 2026-12-27
// ══════════════════════════════════════════════════════
//  NÁKUPNÍ SEZNAM + HLÍDAČ CEN + PLÁNY A CÍLE – FinanceFlow v6.49
// ══════════════════════════════════════════════════════
// TODO-056 · Přání a nákupy – rozšíření o Plány a cíle (Session 7.1)

// ── State ──
let _nakupItems    = [];          // uživatelův nákupní seznam (z S.nakupList)
let _nakupCatalog  = [];          // komunity katalog (z Firebase catalog/items + catalog/prices)
let _nakupFilter   = 'all';       // 'all' | 'active' | 'alert'
let _nakupCatalogCache = {};      // key → {name, prices:[{date,price,store}]}
let _nakupTab      = 'seznam';    // 'seznam' | 'cile'
let _goalDeposits  = {};
let _cileTab       = 'aktivni';   // 'aktivni' | 'splneno'
function cileSwitchTab(t){ _cileTab = t; renderNakupCile(); }          // goalId → [{ id, amount, date, note }]

// ── Normalizace názvu produktu (stejná logika jako receipts.js) ──
function nakupNormKey(name) {
  //  S23 (PLAN F1): stejný klíč jako ve zbytku appky.
  if (typeof normName === 'function') return normName(name);
  return (name||'').toLowerCase()
    .replace(/\d+\s*(g|kg|ml|l|ks|cm|mm)\b/g, '')
    .replace(/[^a-z0-9áčďéěíňóřšťúůýž\s]/g, '')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 40);
}

// ══════════════════════════════════════════════════════
//  NAČTENÍ DAT
// ══════════════════════════════════════════════════════
async function nakupLoadCatalog() {
  try {
    const snap = await _get(_ref(_db, 'catalog/items'));
    if (snap.exists()) {
      const raw = snap.val();
      _nakupCatalog = Object.entries(raw).map(([key, val]) => ({
        key,
        name: typeof val === 'string' ? val : (val.name || key),
        latestPrice: val.latestPrice || null,
        latestDate:  val.latestDate  || null,
        latestStore: val.latestStore || null,
        priceMin:    val.priceMin    || null,
        priceMax:    val.priceMax    || null,
        priceCount:  val.priceCount  || 0,
      })).filter(c => c.name && c.name.length >= 2)
        .sort((a,b) => a.name.localeCompare(b.name, 'cs'));
      _nakupPrepojSeznam();
    }
  } catch(e) { console.log('nakupLoadCatalog error', e); }
}

//  v12.10 (Milan: „proč se mi objevují stejné názvy vícekrát? jednou s cenou a podruhé cena neznámá?“):
//  do katalogu zapisovaly dvě funkce pod RŮZNÝMI klíči – názvy z editoru účtenky („activia_kefír_borůvka_280g“,
//  bez ceny) a hlídač cen (normName „activia kefir boruvka“, s cenou); k tomu staré klíče z doby před S23.
//  Jeden výrobek = víc záznamů. Tady se sloučí podle sjednoceného názvu: jeden řádek, čitelný název,
//  klíč a cena z nejnovějšího záznamu S CENOU (na ten se váže hlídání).
function nakupKatalogSkupiny(katalog) {
  const citelnost = t => (/[a-zá-ž]/.test(t) ? 2 : 0) + (/[áčďéěíňóřšťúůýž]/i.test(t) ? 1 : 0);
  const sk = new Map();
  (katalog || []).forEach(c => {
    const k = nakupNormKey(c.name) || c.key; if (!k) return;
    const g = sk.get(k) || { klic: k, name: c.name, key: c.key, latestPrice: null, latestDate: '', clenove: [] };
    g.clenove.push(c.key);
    if (citelnost(c.name) > citelnost(g.name)) g.name = c.name;
    if (c.latestPrice && (!g.latestPrice || String(c.latestDate || '') > String(g.latestDate || ''))) {
      g.latestPrice = c.latestPrice; g.latestDate = c.latestDate || ''; g.key = c.key;
    }
    sk.set(k, g);
  });
  return [...sk.values()].sort((a, b) => a.name.localeCompare(b.name, 'cs'));
}
//  Klíč, na který se má položka seznamu vázat: záznam s cenou téhož výrobku.
function nakupKanonKlic(key, name, katalog) {
  katalog = katalog || _nakupCatalog;
  const c = katalog.find(x => x.key === key);
  const k = nakupNormKey((c && c.name) || name || '');
  if (!k) return key;
  const g = nakupKatalogSkupiny(katalog.filter(x => nakupNormKey(x.name) === k))[0];
  return g && g.latestPrice ? g.key : key;
}
//  Položky už v seznamu navázané na záznam bez ceny se přepojí – jinak by hlídač ceny nikdy neupozornil.
function _nakupPrepojSeznam() {
  if (typeof viewingUid !== 'undefined' && viewingUid) return 0;
  const L = (typeof S !== 'undefined' && S.nakupList) || []; let n = 0;
  L.forEach(it => { if (!it || !it.catalogKey) return;
    const k = nakupKanonKlic(it.catalogKey, it.name);
    if (k && k !== it.catalogKey) { it.catalogKey = k; n++; } });
  if (n && typeof save === 'function') save();
  return n;
}
window.nakupKatalogSkupiny = nakupKatalogSkupiny; window.nakupKanonKlic = nakupKanonKlic;

// ══════════════════════════════════════════════════════
//  v12.97 · JEDEN VÝROBEK = VŠECHNY JEHO NÁZVY (Milan: „Kofila oplatka byla nedávno zakoupena za 7,90 Kč,
//  ale sleva ji nezachytila kvůli názvu, který se neshodoval. Koukni na propojení.“)
//  cesta: Nákupy → 🛒 Nákupní seznam (cena, 🎉 Sleva, 📊 Historie cen, upozornění na slevu)
//  Katalog cen má klíč podle NÁZVU z účtenky a tentýž výrobek se v každém obchodě jmenuje jinak
//  („Orion Kofila Oplatka 42g“, „Oplatka Kofila 42g Orion C“, „12 ORION KOFILA OPLATKA 42G“).
//  🗺️ Mapa položek je už spojuje do jedné karty – podle čárového kódu nebo ručního 🔗 Spojit.
//  Hlídání a historie cen teď berou všechny názvy téže karty. Pravidlo karty je stejné jako
//  v mapaUzivData (receipts.js): kód → 'ean:kód', jinak ruční spojení, jinak sjednocený název.
// ══════════════════════════════════════════════════════
function nakupSkupinyNazvu(receipts, spojeniKam) {
  const karty = new Map(), kde = new Map();
  const pridej = (m, k, v) => { let s = m.get(k); if (!s) m.set(k, s = new Set()); s.add(v); };
  (receipts || []).forEach(r => ((r && r.items) || []).forEach(it => {
    const kn = nakupNormKey(String((it && it.name) || '').trim());
    if (!kn || kn.length < 2) return;
    const kod = String((it && it.ean) || '').replace(/\D/g, '');
    const karta = kod ? 'ean:' + kod : ((spojeniKam && spojeniKam(kn)) || kn);
    pridej(karty, karta, kn); pridej(kde, kn, karta);
  }));
  return { karty, kde };
}
let _nakupSkup = null, _nakupSkupSig = '';
function _nakupSkupiny() {
  const D = typeof getData === 'function' ? getData() : null;
  const rc = (D && D.receipts) || [];
  const sp = (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.spojeni) || {};
  const sig = rc.length + '|' + rc.reduce((a, r) => a + (((r && r.items) || []).length), 0) + '|' + Object.keys(sp).length + '|' + (typeof viewingUid !== 'undefined' ? viewingUid : '');
  if (!_nakupSkup || sig !== _nakupSkupSig) {
    _nakupSkup = nakupSkupinyNazvu(rc, typeof mapaSpojeniKam === 'function' ? mapaSpojeniKam : null);
    _nakupSkupSig = sig;
  }
  return _nakupSkup;
}
//  Index katalogu: klíč → záznam, sjednocený název → záznamy (katalog komunity umí mít tisíce řádků).
const _nakupKatIdx = new WeakMap();
function _nakupKatalogIndex(katalog) {
  let ix = _nakupKatIdx.get(katalog);
  if (ix) return ix;
  ix = { klic: new Map(), nazev: new Map() };
  katalog.forEach(c => {
    if (!c) return;
    ix.klic.set(c.key, c);
    const n = nakupNormKey(c.name || '');
    if (n) { let a = ix.nazev.get(n); if (!a) ix.nazev.set(n, a = []); a.push(c); }
  });
  _nakupKatIdx.set(katalog, ix);
  return ix;
}
//  Všechny klíče názvů téhož výrobku (Set sjednocených názvů + klíč položky).
function nakupKliceVyrobku(item, katalog, skup) {
  katalog = katalog || _nakupCatalog || [];
  const s = new Set();
  if (!item) return s;
  if (item.catalogKey) s.add(item.catalogKey);
  const n0 = nakupNormKey(item.name || ''); if (n0) s.add(n0);
  const c = item.catalogKey ? _nakupKatalogIndex(katalog).klic.get(item.catalogKey) : null;
  if (c) { const n = nakupNormKey(c.name || ''); if (n) s.add(n); }
  skup = skup || _nakupSkupiny();
  [...s].forEach(k => (skup.kde.get(k) || []).forEach(karta => (skup.karty.get(karta) || []).forEach(x => s.add(x))));
  return s;
}
//  Záznamy katalogu všech názvů výrobku.
function nakupKatalogZaznamy(item, katalog, skup) {
  katalog = katalog || _nakupCatalog || [];
  const ix = _nakupKatalogIndex(katalog), vys = new Map();
  nakupKliceVyrobku(item, katalog, skup).forEach(k => {
    const c = ix.klic.get(k); if (c) vys.set(c.key, c);
    (ix.nazev.get(k) || []).forEach(x => vys.set(x.key, x));
  });
  return [...vys.values()];
}
//  Aktuální cena výrobku = nejnovější cena pod kterýmkoli jeho názvem (stejný den → nižší).
function nakupKatalogPolozky(item, katalog, skup) {
  katalog = katalog || _nakupCatalog || [];
  if (!item) return null;
  const prime = item.catalogKey ? (_nakupKatalogIndex(katalog).klic.get(item.catalogKey) || null) : null;
  const kand = nakupKatalogZaznamy(item, katalog, skup).filter(c => c.latestPrice);
  if (!kand.length) return prime;
  kand.sort((a, b) => String(b.latestDate || '').localeCompare(String(a.latestDate || '')) || a.latestPrice - b.latestPrice);
  return kand[0];
}
Object.assign(window, { nakupSkupinyNazvu, nakupKliceVyrobku, nakupKatalogZaznamy, nakupKatalogPolozky });

// ══════════════════════════════════════════════════════
//  v13.08 (S31, Milan: „hledal jsem oplatku Kofila, ale v kartě je ‚oplatka polomáčená s příchutí
//  cappuccino‘“): našeptávač hledal jen v názvech komunitního katalogu (názvy z účtenek). Název
//  z čárového kódu (it.eanNazev), značka a další názvy výrobku z karty (Open Food Facts) a výklad
//  zkratky od AI (it.nazevAI) se neprohledávaly. Teď se hledá i ve vlastních účtenkách – po kartách
//  výrobku (kód → 'ean:kód', jinak sjednocený název). Slova dotazu se hledají v libovolném pořadí,
//  bez diakritiky („kofila oplatka“ = „Oplatka … Kofila“).
// ══════════════════════════════════════════════════════
function nakupHledText(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
//  receipts → [{karta, ean, nazvy:[názvy z účtenek], eanNazev, znacka, text}]
//  produkt(ean) vrací kartu výrobku z cache (nebo null) – znalost značky a dalších názvů.
function nakupVyrobkyZUctenek(receipts, produkt) {
  const karty = new Map();
  (receipts || []).forEach(r => ((r && r.items) || []).forEach(it => {
    const nazev = String((it && it.name) || '').trim();
    if (!nazev || nazev.length < 2) return;
    const kod = String(it.ean || '').replace(/\D/g, '');
    const karta = kod ? 'ean:' + kod : nakupNormKey(nazev);
    if (!karta) return;
    let k = karty.get(karta);
    if (!k) karty.set(karta, k = { karta, ean: kod, nazvy: [], dalsi: new Set(), eanNazev: '', znacka: '', datum: '' });
    if (!k.nazvy.includes(nazev)) k.nazvy.push(nazev);
    if (it.nazevAI) k.dalsi.add(String(it.nazevAI));
    const d = String((r && r.date) || '');
    if (it.eanNazev && (!k.eanNazev || d >= k.datum)) k.eanNazev = String(it.eanNazev);
    if (d >= k.datum) k.datum = d;
  }));
  return [...karty.values()].map(k => {
    const p = k.ean && typeof produkt === 'function' ? produkt(k.ean) : null;
    if (p && p.stav === 'nalezeno') {
      if (p.znacka) k.znacka = String(p.znacka);
      [p.nazev, p.nazevCs, p.nazevPopisek].concat(p.nazvyJine || []).forEach(x => { if (x) k.dalsi.add(String(x)); });
      if (!k.eanNazev && typeof eanNazevVyrobku === 'function') k.eanNazev = eanNazevVyrobku(p, k.ean) || '';
    }
    k.text = nakupHledText([...k.nazvy, k.eanNazev, k.znacka, ...k.dalsi].join(' '));
    delete k.dalsi;
    return k;
  });
}
//  Všechna slova dotazu musí být v textu karty (začátek slova stačí: „kof“ najde Kofila).
function nakupHledejVyrobky(dotaz, vyrobky) {
  const slova = nakupHledText(dotaz).split(' ').filter(s => s.length >= 2);
  if (!slova.length) return [];
  return (vyrobky || []).filter(k => { const t = ' ' + k.text; return slova.every(s => t.includes(' ' + s) || t.includes(s)); })
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
}
let _nakupVyrobky = null, _nakupVyrobkySig = '';
function _nakupVlastniVyrobky() {
  const D = typeof getData === 'function' ? getData() : null;
  const rc = (D && D.receipts) || [];
  const prod = typeof eanProduktZCache === 'function' ? eanProduktZCache : null;
  const nacteno = prod ? rc.reduce((a, r) => a + ((r && r.items) || []).filter(it => it && it.ean && prod(it.ean)).length, 0) : 0;
  const sig = rc.length + '|' + rc.reduce((a, r) => a + (((r && r.items) || []).length), 0) + '|' + nacteno;
  if (!_nakupVyrobky || sig !== _nakupVyrobkySig) { _nakupVyrobky = nakupVyrobkyZUctenek(rc, prod); _nakupVyrobkySig = sig; }
  return _nakupVyrobky;
}
//  Karty výrobků z čárových kódů (značka, další názvy) se dočtou na pozadí jednou za běh appky –
//  napoprvé se hledá v názvech uložených u položek účtenek, po dočtení i ve značce.
let _nakupEanNactenoKdy = 0;
function _nakupDoctiKarty() {
  if (Date.now() - _nakupEanNactenoKdy < 10 * 60000 || typeof eanNactiVseDavky !== 'function') return;
  _nakupEanNactenoKdy = Date.now();
  const D = typeof getData === 'function' ? getData() : null;
  const eany = [];
  ((D && D.receipts) || []).forEach(r => ((r && r.items) || []).forEach(it => { if (it && it.ean) eany.push(String(it.ean)); }));
  //  v13.09: jen čtení karet (eanNactiVseDavky) – v13.08 volalo eanNactiVse, které starší kartu bez
  //  českého názvu poslalo přes worker k AI doplnění (placené volání ean_ai). Hledání nesmí platit.
  eanNactiVseDavky(eany).catch(() => {});
}
Object.assign(window, { nakupHledText, nakupVyrobkyZUctenek, nakupHledejVyrobky });

async function nakupLoadPriceHistory(key) {
  if (_nakupCatalogCache[key]) return _nakupCatalogCache[key];
  try {
    const snap = await _get(_ref(_db, 'catalog/prices/' + key));
    const prices = snap.exists() ? Object.values(snap.val()) : [];
    prices.sort((a,b) => a.date.localeCompare(b.date));
    _nakupCatalogCache[key] = prices;
    return prices;
  } catch(e) { return []; }
}


async function goalLoadAllDeposits() {
  if (!window._currentUser) return;
  _goalDeposits = {};
  try {
    const uid = window._currentUser.uid;
    const snap = await _get(_ref(_db, `users/${uid}/goal_deposits`));
    if (snap.exists()) {
      Object.values(snap.val()).forEach(dep => {
        if (!_goalDeposits[dep.goalId]) _goalDeposits[dep.goalId] = [];
        _goalDeposits[dep.goalId].push(dep);
      });
    }
  } catch(e) { console.log('goalLoadAllDeposits error', e); }
}

// ══════════════════════════════════════════════════════
//  HLAVNÍ RENDER – záložky: Nákupní seznam | Plány a cíle
// ══════════════════════════════════════════════════════
async function renderNakup() {
  if(typeof gateFeature==='function' && !canUseFeature('shoppingList')){ const el=document.getElementById('page-nakup')||document.querySelector('#nakupContent'); if(el && typeof showPaywall==='function'){ showPaywall(); } if(el){ el.innerHTML='<div class="empty" style="padding:40px"><div class="ei">🔒</div><div class="et">Nákupní seznam je součástí Premium</div><div style="margin-top:12px"><button class="btn btn-accent btn-sm" onclick="showPaywall&&showPaywall()">Zobrazit tarify</button></div></div>'; } return; }
  const el = document.getElementById('nakupContent'); if (!el) return;

  // Plány a cíle přesunuty do sekce Narozeniny a přání (S13).
  // Nákupní seznam nyní renderuje rovnou obsah bez záložek.
  el.innerHTML = `<div id="nakupTabContent">
      <div class="empty"><div class="ei">⏳</div><div class="et">Načítám...</div></div>
    </div>`;
  await renderNakupSeznam();
}

// ══════════════════════════════════════════════════════
//  v13.22 (Milan: „víc nákupních seznamů – pro víc nákupů, s názvem, třeba Cukroví“)
//  Položka nese `seznam` (id); bez něj patří do hlavního seznamu (dosavadní položky).
//  Seznamy: S.uiCfg.nakupSeznamy = [{id, nazev}] (synchronizuje se), název hlavního S.uiCfg.nakupHlavni.
//  Který seznam máš otevřený, si pamatuje telefon (localStorage).
// ══════════════════════════════════════════════════════
const NAKUP_HLAVNI = 'hlavni';
let _nakupSeznam = (() => { try { return localStorage.getItem('ff_nakupSeznam') || NAKUP_HLAVNI; } catch (e) { return NAKUP_HLAVNI; } })();
function nakupSeznamy(D) {
  const cfg = ((D || getData()).uiCfg) || {};
  return [{ id: NAKUP_HLAVNI, nazev: cfg.nakupHlavni || 'Nákupní seznam' }]
    .concat((cfg.nakupSeznamy || []).filter(x => x && /^[\w-]{1,60}$/.test(String(x.id)) && x.id !== NAKUP_HLAVNI));
}
function nakupSeznamPolozky(i) { return (i && i.seznam) || NAKUP_HLAVNI; }
function nakupAktivniSeznam(D) {
  const L = nakupSeznamy(D);
  return L.some(x => x.id === _nakupSeznam) ? _nakupSeznam : NAKUP_HLAVNI;
}
function nakupVSeznamu(items, id) { return (items || []).filter(i => nakupSeznamPolozky(i) === id); }
function nakupPrepniSeznam(id) {
  _nakupSeznam = id || NAKUP_HLAVNI; _nakupFilter = 'all';
  try { localStorage.setItem('ff_nakupSeznam', _nakupSeznam); } catch (e) {}
  renderNakupSeznam();
}
function _nakupNazevZOkna(otazka, vychozi) {
  const v = prompt(otazka, vychozi || ''); if (v == null) return null;
  const n = String(v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return n || null;
}
function nakupNovySeznam() {
  if (viewingUid) return;
  const nazev = _nakupNazevZOkna('Název nového nákupního seznamu (např. Cukroví, Chata, Drogerie):'); if (!nazev) return;
  if (!S.uiCfg) S.uiCfg = {};
  if (!Array.isArray(S.uiCfg.nakupSeznamy)) S.uiCfg.nakupSeznamy = [];
  const id = 'sez_' + (typeof uid === 'function' ? uid() : Date.now().toString(36));
  S.uiCfg.nakupSeznamy.push({ id, nazev });
  save(); nakupPrepniSeznam(id);
  if (typeof showToast === 'function') showToast(`🛒 Seznam „${nazev}“ je připravený – přidej položky`);
}
function nakupPrejmenujSeznam(id) {
  if (viewingUid) return;
  const sez = nakupSeznamy(S).find(x => x.id === id); if (!sez) return;
  const nazev = _nakupNazevZOkna('Nový název seznamu:', sez.nazev); if (!nazev || nazev === sez.nazev) return;
  if (!S.uiCfg) S.uiCfg = {};
  if (id === NAKUP_HLAVNI) S.uiCfg.nakupHlavni = nazev;
  else { const x = (S.uiCfg.nakupSeznamy || []).find(y => y.id === id); if (x) x.nazev = nazev; }
  save(); renderNakupSeznam();
}
function nakupSmazSeznam(id) {
  if (viewingUid || id === NAKUP_HLAVNI) return;
  const sez = nakupSeznamy(S).find(x => x.id === id); if (!sez) return;
  const n = nakupVSeznamu(S.nakupList, id).length;
  if (!confirm(`Smazat seznam „${sez.nazev}“${n ? ` i s ${n} ${n === 1 ? 'položkou' : 'položkami'}` : ''}?`)) return;
  S.nakupList = (S.nakupList || []).filter(i => nakupSeznamPolozky(i) !== id);
  S.uiCfg.nakupSeznamy = (S.uiCfg.nakupSeznamy || []).filter(x => x.id !== id);
  save(); nakupPrepniSeznam(NAKUP_HLAVNI);
}
function nakupSeznamyHTML(D) {
  const L = nakupSeznamy(D), akt = nakupAktivniSeznam(D), vse = D.nakupList || [];
  const chip = x => { const n = nakupVSeznamu(vse, x.id), zbyva = n.filter(i => !i.inCart).length, on = x.id === akt;
    return `<button class="tx-filt-btn ${on ? 'active' : ''}" onclick="nakupPrepniSeznam('${x.id}')" style="font-size:.8rem${on ? ';font-weight:700' : ''}">${x.id === NAKUP_HLAVNI ? '🛒' : '📝'} ${escHtml(x.nazev)} <span style="opacity:.7">${zbyva}${n.length > zbyva ? '/' + n.length : ''}</span></button>`; };
  const sez = L.find(x => x.id === akt);
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:${L.length > 1 || !viewingUid ? 8 : 12}px">
      ${L.map(chip).join('')}
      ${viewingUid ? '' : `<button class="btn btn-ghost btn-sm" onclick="nakupNovySeznam()" style="font-size:.76rem" title="Další seznam, např. na cukroví nebo chatu">➕ Nový seznam</button>`}
    </div>
    ${L.length < 2 && viewingUid ? '' : `<div style="display:flex;gap:6px;align-items:center;margin-bottom:12px">
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:Syne,sans-serif;font-size:1.05rem;font-weight:800;color:var(--text)">${akt === NAKUP_HLAVNI ? '🛒' : '📝'} ${escHtml(sez ? sez.nazev : '')}</span>
      ${viewingUid ? '' : `<button class="btn btn-ghost btn-sm" onclick="nakupPrejmenujSeznam('${akt}')" style="font-size:.8rem;padding:3px 9px" title="Přejmenovat seznam">✎</button>
      ${akt === NAKUP_HLAVNI ? '' : `<button class="btn btn-ghost btn-sm" onclick="nakupSmazSeznam('${akt}')" style="font-size:.8rem;padding:3px 9px" title="Smazat seznam">🗑</button>`}`}
    </div>`}`;
}
Object.assign(window, { nakupSeznamy, nakupPrepniSeznam, nakupNovySeznam, nakupPrejmenujSeznam, nakupSmazSeznam, nakupAktivniSeznam });

// ══════════════════════════════════════════════════════
//  ZÁLOŽKA 1: NÁKUPNÍ SEZNAM (původní logika)
// ══════════════════════════════════════════════════════
async function renderNakupSeznam() {
  const D = getData();
  const _akt = nakupAktivniSeznam(D);
  _nakupItems = nakupVSeznamu(D.nakupList, _akt);   // v13.22: jen otevřený seznam
  if (!_nakupCatalog.length) await nakupLoadCatalog();

  const el = document.getElementById('nakupTabContent'); if (!el) return;

  const total     = _nakupItems.length;
  const alerts    = _nakupItems.filter(i => i.alertPct > 0).length;
  const triggered = _nakupItems.filter(i => nakupIsTriggered(i)).length;

  const filters = [
    { id:'all',       label:'Vše',         count: total },
    { id:'alert',     label:'🔔 Hlídané',  count: alerts },
    { id:'triggered', label:'🎉 Sleva!',   count: triggered },
  ];

  el.innerHTML = `${nakupSeznamyHTML(D)}
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif">${total}</div>
        <div style="font-size:.72rem;color:var(--text3)">Položek</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif;color:var(--bank)">${alerts}</div>
        <div style="font-size:.72rem;color:var(--text3)">Hlídaných</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid ${triggered?'rgba(74,222,128,.4)':'var(--border)'}${triggered?';box-shadow:0 0 12px rgba(74,222,128,.15)':''}">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif;color:${triggered?'var(--income)':'var(--text3)'}">${triggered}</div>
        <div style="font-size:.72rem;color:var(--text3)">Sleva aktivní</div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap">
      <div style="display:flex;gap:6px;flex:1;flex-wrap:wrap">
        ${filters.map(f=>`
          <button class="tx-filt-btn ${_nakupFilter===f.id?'active':''}"
            onclick="nakupSetFilter('${f.id}',this)">
            ${f.label} <span style="opacity:.7">${f.count}</span>
          </button>`).join('')}
      </div>
      <!-- S16.11 (Milan): přepínač jednoduchého režimu (jen název, cena, zaškrtávátko) -->
      <button class="btn btn-ghost btn-sm" onclick="nakupToggleSimple()" title="Přepnout mezi kartami a jednoduchým seznamem"
        style="font-size:.74rem;${_nakupSimple?'border-color:rgba(139,124,246,.5);color:#b9aefc':''}">${_nakupSimple?'🗂 Karty':'📝 Jednoduchý'}</button>
      ${viewingUid ? '' : `<button class="btn btn-accent btn-sm" onclick="openNakupModal()">+ Přidat</button>`}
    </div>
    <div id="nakupList">${nakupBuildList()}</div>
  `;
}

// S16.11 (Milan): jednoduchý režim seznamu – uloženo lokálně (preference zobrazení, ne data)
let _nakupSimple = (()=>{ try{ return localStorage.getItem('ff_nakupSimple')==='1'; }catch(e){ return false; } })();
function nakupToggleSimple(){
  _nakupSimple = !_nakupSimple;
  try{ localStorage.setItem('ff_nakupSimple', _nakupSimple?'1':'0'); }catch(e){}
  renderNakupSeznam();
}

// ── TODO-229 (S19, Milan): PLATNOST SLEVY ──
//  Sleva se držela, dokud ji nepřepsala novější cena – mohla viset týdny.
//  Milan: „pak už a) nemusí být aktuální b) bude menší sleva, v jiném obchodě".
//  Katalog přitom `latestDate` UŽ NESE, jen se nikde nekontrolovalo.
//
//  Tři stavy podle stáří ceny:
//    do 7 dní   → 🎉 SLEVA        plnohodnotný nález
//    8–30 dní   → ⏳ BYLA SLEVA   cena může být jiná, nález se nepočítá
//    nad 30 dní → nález zaniká úplně
//
//  ⚠️ Ceny se liší i REGIONÁLNĚ – katalog zná obchod, ne kraj. Proto se píše
//  „naposledy viděno v Lidlu", ne „v Lidlu je za X". Nepředstírat přesnost,
//  kterou nemáme.
const NAKUP_SLEVA_CERSTVA = 7;    // dní – plnohodnotný nález
const NAKUP_SLEVA_MAX     = 30;   // dní – nad to nález zaniká

function nakupPriceAge(catItem){
  const d = catItem && catItem.latestDate;
  if(!d) return null;                       // starší záznamy datum nemají
  const t = new Date(String(d).slice(0,10) + 'T12:00:00');
  if(isNaN(t)) return null;
  const dnes = new Date(); dnes.setHours(12,0,0,0);
  return Math.max(0, Math.round((dnes - t) / 86400000));
}

// 'fresh' | 'stale' | 'expired' | null (neznámé stáří → chováme se jako dřív)
function nakupPriceState(catItem){
  const age = nakupPriceAge(catItem);
  if(age === null) return null;
  if(age <= NAKUP_SLEVA_CERSTVA) return 'fresh';
  if(age <= NAKUP_SLEVA_MAX)     return 'stale';
  return 'expired';
}

function nakupIsTriggered(item) {
  if (!item.alertPct || !item.refPrice || !item.catalogKey) return false;
  const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
  if (!catItem?.latestPrice) return false;
  // TODO-229: stará cena už není nález. Neznámé stáří (záznamy bez data) se
  //   chová jako dřív, aby se starší položky nepřestaly hlásit ze dne na den.
  const st = nakupPriceState(catItem);
  if (st === 'stale' || st === 'expired') return false;
  const drop = (item.refPrice - catItem.latestPrice) / item.refPrice * 100;
  return drop >= item.alertPct;
}

function nakupGetDrop(item) {
  if (!item.refPrice || !item.catalogKey) return null;
  const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
  if (!catItem?.latestPrice) return null;
  return Math.round((item.refPrice - catItem.latestPrice) / item.refPrice * 100);
}

function nakupBuildList() {
  let items = [..._nakupItems];
  if (_nakupFilter === 'alert')     items = items.filter(i => i.alertPct > 0);
  if (_nakupFilter === 'triggered') items = items.filter(i => nakupIsTriggered(i));
  // v8.62: klasický zaškrtávací seznam – nakoupené (v košíku) řadíme dolů
  items.sort((a,b)=>(a.inCart?1:0)-(b.inCart?1:0));

  if (!items.length) {
    return `<div class="empty" style="padding:32px">
      <div class="ei">${_nakupFilter === 'triggered' ? '🎉' : '🛒'}</div>
      <div class="et">${_nakupFilter === 'triggered' ? 'Zatím žádná sleva' : _nakupFilter === 'alert' ? 'Žádné hlídané produkty' : 'Nákupní seznam je prázdný'}</div>
      ${_nakupFilter === 'all' && !viewingUid ? '<div style="margin-top:8px"><button class="btn btn-accent btn-sm" onclick="openNakupModal()">+ Přidat první položku</button></div>' : ''}
    </div>`;
  }
  const inCartN = _nakupItems.filter(i=>i.inCart).length;
  const cartBar = inCartN ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.25);border-radius:10px;padding:7px 12px">
      <span style="font-size:.78rem;color:var(--income);font-weight:600">🛒 V košíku ${inCartN} z ${_nakupItems.length}</span>
      ${!viewingUid?`<button class="btn btn-ghost btn-sm" onclick="nakupClearCart()" style="font-size:.72rem">Vysypat košík</button>`:''}
    </div>` : '';
  // S16.11: jednoduchý režim – jen zaškrtávátko, název a cena
  if(_nakupSimple){
    return `${cartBar}<div style="border:1px solid var(--border);border-radius:12px;overflow:hidden">
      ${items.map(item => nakupBuildSimpleRow(item)).join('')}
    </div>`;
  }
  return `${cartBar}<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:10px;align-items:stretch">
    ${items.map(item => nakupBuildRow(item)).join('')}
  </div>`;
}

// S16.11 (Milan): jednoduchý řádek – název, cena, zaškrtávátko. Bez ikon, slev, referencí, tlačítek.
function nakupBuildSimpleRow(item) {
  const cat = item.catalogKey ? (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey)) : null;   // v12.97: všechny názvy výrobku
  const price = (cat && cat.latestPrice) || item.refPrice || 0;
  const done = !!item.inCart;
  return `<div style="display:flex;align-items:center;gap:10px;padding:11px 12px;border-bottom:1px solid var(--border);background:${done?'rgba(74,222,128,.05)':'transparent'}">
    <div onclick="${viewingUid?'':`nakupToggleCart('${item.id}')`}" style="width:22px;height:22px;flex-shrink:0;border-radius:6px;border:2px solid ${done?'var(--income)':'var(--border2, rgba(255,255,255,.2))'};background:${done?'var(--income)':'transparent'};display:flex;align-items:center;justify-content:center;cursor:${viewingUid?'default':'pointer'}">
      ${done?'<span style="color:#0f172a;font-size:.8rem;font-weight:800">✓</span>':''}
    </div>
    <span style="flex:1;min-width:0;font-size:.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${done?'text-decoration:line-through;color:var(--text3)':'color:var(--text)'}">${item.name}</span>
    <span style="font-size:.86rem;font-weight:700;white-space:nowrap;color:${done?'var(--text3)':'#c9cede'}">${price?fmtB(price):'—'}</span>
    ${viewingUid?'':`<button onclick="nakupDelete('${item.id}')" style="background:none;border:none;color:var(--text3);cursor:pointer;font-size:.9rem;padding:2px 4px;flex-shrink:0" title="Smazat">✕</button>`}
  </div>`;
}

function nakupBuildRow(item) {
  const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
  const latestPrice = catItem?.latestPrice;
  const drop = nakupGetDrop(item);
  const triggered = nakupIsTriggered(item);
  const ro = viewingUid !== null;

  // Cena / stav
  let priceHtml = '';
  if (latestPrice) {
    priceHtml = `
      <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-top:2px">
        <strong style="font-size:.95rem;color:${triggered?'var(--income)':'var(--text)'}">${fmtBP(latestPrice)}</strong>
        ${drop !== null ? `<span style="font-size:.7rem;font-weight:700;padding:1px 6px;border-radius:6px;background:${drop>=0?'rgba(74,222,128,.15)':'rgba(248,113,113,.15)'};color:${drop>=0?'var(--income)':'var(--expense)'}">${drop>=0?'↓':'↑'}${Math.abs(drop)}%</span>` : ''}
      </div>
      ${(catItem.latestStore||catItem.latestDate) ? (()=>{
        // TODO-229: „naposledy viděno" místo „je za" – katalog zná obchod, ne kraj
        const _age = nakupPriceAge(catItem);
        const _st  = nakupPriceState(catItem);
        const _kdy = _age === null ? '' : _age === 0 ? 'dnes' : _age === 1 ? 'včera' : `před ${_age} dny`;
        const _col = _st === 'fresh' ? '#a8aec8' : _st === 'stale' ? 'var(--debt)' : 'var(--text3)';
        return `<div style="font-size:.66rem;color:${_col}">naposledy viděno${catItem.latestStore?' v '+escHtml(String(catItem.latestStore).slice(0,60)):''}${catItem.latestDate?' · '+fmtD(catItem.latestDate):''}${_kdy?' ('+_kdy+')':''}</div>`;
      })() : ''}`;
  } else if (item.catalogKey) {
    priceHtml = `<div style="font-size:.7rem;color:var(--text3);margin-top:2px">⏳ Čekám na cenu z komunity…</div>`;
  }

  // Badge hlídání / sleva
  let badgeHtml = '';
  if (triggered) {
    badgeHtml = `<span style="font-size:.66rem;background:rgba(74,222,128,.2);color:var(--income);padding:2px 7px;border-radius:6px;font-weight:700;animation:pulse 2s infinite">🎉 SLEVA −${item.alertPct}%</span>`;
  } else if (item.alertPct > 0 && nakupPriceState(catItem) === 'stale' && nakupGetDrop(item) >= item.alertPct) {
    // TODO-229: sleva odpovídala, ale cena je starší než týden – ukázat, nepočítat
    badgeHtml = `<span style="font-size:.66rem;background:rgba(251,191,36,.18);color:var(--debt);padding:2px 7px;border-radius:6px;font-weight:700" title="Cena je starší než ${NAKUP_SLEVA_CERSTVA} dní – akce už nemusí platit a v jiném obchodě může být jinak.">⏳ BYLA SLEVA</span>`;
  } else if (item.alertPct > 0) {
    badgeHtml = `<span style="font-size:.66rem;padding:2px 7px;border-radius:6px;background:rgba(96,165,250,.15);color:var(--bank);border:1px solid rgba(96,165,250,.2)">🔔 Hlídám −${item.alertPct}%</span>`;
  }

  const refHtml = item.refPrice
    ? `<div style="font-size:.64rem;color:#a8aec8;margin-top:auto;padding-top:4px">Ref.: ${fmtBP(item.refPrice)}${item.alertPct?` · alert ${fmtBP(item.refPrice*(1-item.alertPct/100))}`:''}</div>`
    : '';

  const inCart = !!item.inCart; // v8.62: zaškrtávací nákupní seznam
  return `<div style="background:var(--surface2);border:1px solid ${inCart?'rgba(74,222,128,.35)':triggered?'rgba(74,222,128,.4)':'var(--border)'};${triggered&&!inCart?'box-shadow:0 0 14px rgba(74,222,128,.12);':''}border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px;min-height:150px;position:relative;${inCart?'opacity:.55;':''}">

    ${!ro?`<button onclick="nakupToggleCart('${item.id}')" title="${inCart?'Vrátit do seznamu':'Mám v košíku'}"
      style="position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:.85rem;
      border:2px solid ${inCart?'#4ade80':'rgba(168,174,200,.5)'};background:${inCart?'rgba(74,222,128,.2)':'transparent'};color:#4ade80;padding:0">${inCart?'✓':''}</button>`:''}

    <!-- Ikona v jemném kolečku -->
    <div style="width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;font-size:1.5rem">${item.icon||'🛒'}</div>

    <!-- Název -->
    <div style="font-weight:700;font-size:.86rem;line-height:1.25;color:var(--text);word-break:break-word;${inCart?'text-decoration:line-through;color:var(--text3);':''}padding-right:26px">
      ${item.name}${item.qty>1?` <span style="font-size:.72rem;color:var(--text3);font-weight:500">×${item.qty}</span>`:''}
    </div>

    ${badgeHtml ? `<div>${badgeHtml}</div>` : ''}
    ${item.note ? `<div style="font-size:.68rem;color:#a8aec8">📝 ${item.note}</div>` : ''}
    ${priceHtml}
    ${refHtml}

    ${!ro ? `<div style="display:flex;gap:4px;justify-content:flex-end;border-top:1px solid var(--border);padding-top:8px;margin-top:6px">
      <button class="btn btn-ghost btn-icon btn-sm" onclick="openNakupPriceHistory('${item.id}')" title="Historie cen">📊</button>
      <button class="btn btn-edit btn-icon btn-sm" onclick="openNakupEdit('${item.id}')" title="Upravit">✎</button>
      <button class="btn btn-danger btn-icon btn-sm" onclick="nakupDelete('${item.id}')" title="Smazat">✕</button>
    </div>` : ''}
  </div>`;
}

function nakupSetFilter(f, btn) {
  _nakupFilter = f;
  document.querySelectorAll('#nakupTabContent .tx-filt-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const el = document.getElementById('nakupList');
  if (el) el.innerHTML = nakupBuildList();
}

// ══════════════════════════════════════════════════════
//  ZÁLOŽKA 2: PLÁNY A CÍLE
// ══════════════════════════════════════════════════════
async function renderNakupCile() {
  const el = document.getElementById('cileContent'); if (!el) return;

  // Načti vklady ze Firebase
  await goalLoadAllDeposits();

  const D    = getData();
  const allGoals = (D.wishes || []).filter(w => w.isGoal);
  const wishCount = (D.wishes || []).filter(w => !w.isGoal).length;

  // Rozdělení: splněné (done flag NEBO naspořeno >= cíl) vs aktivní
  const isGoalDone = g => g.done === true || goalGetSaved(g.id) >= (g.targetAmount||1);
  const activeGoals = allGoals.filter(g => !isGoalDone(g));
  const doneGoals   = allGoals.filter(g => isGoalDone(g));

  // Statistiky pro banner
  const totalSaved = allGoals.reduce((s,g) => s + goalGetSaved(g.id), 0);
  const totalTarget = allGoals.reduce((s,g) => s + (g.targetAmount||0), 0);
  const totalRemaining = Math.max(0, totalTarget - totalSaved);
  const totalPct = totalTarget > 0 ? Math.min(100, Math.round(totalSaved/totalTarget*100)) : 0;
  const tab = _cileTab || 'aktivni';
  const shownGoals = tab === 'splneno' ? doneGoals : activeGoals;

  el.innerHTML = `
    <!-- Banner: Aktivních / Pasivních / Splněno -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif;color:var(--bank)">${activeGoals.length}</div>
        <div style="font-size:.72rem;color:var(--text3)">Aktivních cílů</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif;color:var(--text2)">${wishCount}</div>
        <div style="font-size:.72rem;color:var(--text3)">Pasivních (přání)</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid ${doneGoals.length?'rgba(74,222,128,.4)':'var(--border)'}">
        <div style="font-size:1.4rem;font-weight:800;font-family:Syne,sans-serif;color:${doneGoals.length?'var(--income)':'var(--text3)'}">${doneGoals.length}</div>
        <div style="font-size:.72rem;color:var(--text3)">Splněno</div>
      </div>
    </div>

    <!-- Počítadlo: Naspořeno / Celkový cíl / Zbývá (přesunuto z Peněženek) -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:10px;margin-bottom:12px">
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border);min-width:0">
        <div style="font-size:clamp(.8rem,3.3vw,1rem);font-weight:800;font-family:Syne,sans-serif;color:var(--income);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fmtBP(totalSaved)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Naspořeno</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border);min-width:0">
        <div style="font-size:clamp(.8rem,3.3vw,1rem);font-weight:800;font-family:Syne,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fmtBP(totalTarget)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Celkový cíl</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border);min-width:0">
        <div style="font-size:clamp(.8rem,3.3vw,1rem);font-weight:800;font-family:Syne,sans-serif;color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fmtBP(totalRemaining)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Zbývá celkem</div>
      </div>
    </div>
    <!-- Bar celkový pokrok -->
    <div style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:.78rem">
        <span style="color:var(--text3)">Celkový pokrok</span>
        <strong>${totalPct}%</strong>
      </div>
      <div style="height:8px;background:var(--surface3);border-radius:5px;overflow:hidden">
        <div style="height:100%;width:${totalPct}%;background:var(--income);border-radius:5px;transition:width .4s"></div>
      </div>
    </div>

    <!-- Virtuální peněženka (v8.09 styl – odkaz do Peněženek) -->
    <div onclick="showPage('penezenky')" style="display:flex;align-items:center;gap:10px;padding:11px 14px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;margin-bottom:14px;cursor:pointer;transition:background .15s" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background='var(--surface2)'">
      <span style="font-size:1.3rem">💰</span>
      <div style="flex:1">
        <div style="font-size:.84rem;font-weight:600">Virtuální peněženka</div>
        <div style="font-size:.75rem;color:var(--text3)">Správa vkladů a zůstatků → Peněženky</div>
      </div>
      <span style="color:var(--text3)">›</span>
    </div>

    <!-- Záložky Aktivní / Splněno + tlačítko Nový cíl -->
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
      <div style="display:flex;gap:0;background:var(--surface2);border-radius:10px;padding:3px;border:1px solid var(--border);flex:1">
        <button onclick="cileSwitchTab('aktivni')" style="flex:1;padding:8px 0;border:none;border-radius:8px;font-size:.8rem;font-weight:600;cursor:pointer;transition:all .15s;background:${tab==='aktivni'?'var(--surface)':'transparent'};color:${tab==='aktivni'?'var(--text)':'var(--text3)'}">🎯 Aktivní (${activeGoals.length})</button>
        <button onclick="cileSwitchTab('splneno')" style="flex:1;padding:8px 0;border:none;border-radius:8px;font-size:.8rem;font-weight:600;cursor:pointer;transition:all .15s;background:${tab==='splneno'?'var(--surface)':'transparent'};color:${tab==='splneno'?'var(--text)':'var(--text3)'}">🏆 Splněno (${doneGoals.length})</button>
      </div>
      ${!viewingUid ? `<button class="btn btn-accent btn-sm" onclick="openGoalModal()" style="white-space:nowrap">🎯 + Nový cíl</button>` : ''}
    </div>

    <!-- Seznam cílů -->
    <div id="goalList">
      ${shownGoals.length ? shownGoals.map(g => goalBuildCard(g)).join('') : `
        <div class="empty" style="padding:36px">
          <div class="ei">${tab==='splneno'?'🏆':'🎯'}</div>
          <div class="et">${tab==='splneno'?'Zatím žádné splněné cíle':'Zatím žádné aktivní cíle'}</div>
          ${tab!=='splneno' && !viewingUid ? '<div style="font-size:.78rem;color:var(--text3);margin-top:6px">Přidej první finanční cíl a sleduj, jak se blížíš k jeho splnění</div><div style="margin-top:12px"><button class="btn btn-accent btn-sm" onclick="openGoalModal()">🎯 Přidat první cíl</button></div>' : ''}
        </div>`}
    </div>
  `;
}

function goalGetSaved(goalId) {
  const deps = _goalDeposits[goalId] || [];
  return deps.reduce((s,d) => s + (d.amount||0), 0);
}

// FIX-276: české skloňování dnů. Bez toho by hláška říkala „Zbývá 1 dní"
// nebo „Termín uplynul před 3 dnem". Tvar 'pred' je 7. pád (před 1 dnem / 2 dny).
function _goalDnu(n, tvar) {
  const a = Math.abs(n);
  if (tvar === 'pred') return a === 1 ? '1 dnem' : a + ' dny';
  if (a === 1) return '1 den';
  if (a >= 2 && a <= 4) return a + ' dny';
  return a + ' dní';
}

function goalGetStatus(goal) {
  const saved      = goalGetSaved(goal.id);
  const target     = goal.targetAmount || 0;
  const pct        = target > 0 ? Math.min(100, Math.round(saved / target * 100)) : 0;
  const remaining  = Math.max(0, target - saved);
  const monthly    = goal.monthlyTarget || 0;
  const monthsLeft = monthly > 0 ? Math.ceil(remaining / monthly) : null;

  // Deadline
  let deadlineInfo = null;
  if (goal.deadline) {
    // FIX-276 (S20): obě data na půlnoc. new Date() nese aktuální čas, ale
    //   new Date('2026-06-01') je půlnoc – u termínu „dnes" pak Math.ceil
    //   vycházel 0 nebo −1 podle denní doby.
    const today     = new Date(); today.setHours(0,0,0,0);
    const dead      = new Date(goal.deadline); dead.setHours(0,0,0,0);
    const diffDays  = Math.round((dead - today) / 86400000);
    deadlineInfo    = { date: goal.deadline, daysLeft: diffDays };
  }

  // Motivační stav
  let mood = '🟡'; let moodText = 'Pokračuj dál';
  if (pct >= 100)       { mood = '🎉'; moodText = 'Cíl splněn!'; }
  else if (pct >= 75)   { mood = '🟢'; moodText = 'Skoro tam!'; }
  else if (pct >= 40)   { mood = '🔵'; moodText = 'Dobrý pokrok'; }
  else if (pct < 10 && saved > 0) { mood = '🟠'; moodText = 'Teprve začínáš'; }

  // Termín. FIX-276: podmínka `daysLeft < 30` neměla spodní hranici, takže
  //   prošlý termín hlásil „Deadline za −88 dní!". Formulace zůstává věcná –
  //   appka konstatuje, nehodnotí („Termín uplynul", ne „Nestihl jsi to").
  if (deadlineInfo && pct < 100) {
    const d = deadlineInfo.daysLeft;
    if (d < 0)        { mood = '🔴'; moodText = `Termín uplynul před ${_goalDnu(d,'pred')}`; }
    else if (d === 0) { mood = '🔴'; moodText = 'Termín je dnes'; }
    else if (d < 30)  { mood = '🔴'; moodText = `Zbývá ${_goalDnu(d)}`; }
  }

  return { saved, target, pct, remaining, monthly, monthsLeft, deadlineInfo, mood, moodText };
}

function goalBuildCard(goal) {
  const st    = goalGetStatus(goal);
  const done  = st.pct >= 100;
  const deps  = (_goalDeposits[goal.id] || []).slice().reverse().slice(0, 3);

  const progressColor = done ? 'var(--income)' :
    st.pct >= 75 ? 'var(--income)' :
    st.pct >= 40 ? 'var(--bank)' : 'var(--debt)';

  return `
  <div class="goal-card" style="background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:16px;margin-bottom:12px;${done?'border-color:rgba(74,222,128,.4);':''}">

    <!-- Hlavička -->
    <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:12px">
      <div style="font-size:1.6rem;flex-shrink:0">${goal.icon||'🎯'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:.95rem;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${goal.name}
          <span style="font-size:.72rem;padding:2px 8px;border-radius:6px;background:${done?'rgba(74,222,128,.2)':'var(--surface3)'};color:${done?'var(--income)':'var(--text3)'}">
            ${st.mood} ${st.moodText}
          </span>
        </div>
        ${goal.desc ? `<div style="font-size:.76rem;color:var(--text3);margin-top:2px">${goal.desc}</div>` : ''}
      </div>
      ${!viewingUid ? `<div style="display:flex;gap:4px;flex-shrink:0">
        <button class="btn btn-edit btn-icon btn-sm" onclick="openGoalModal('${goal.id}')">✎</button>
        <button class="btn btn-danger btn-icon btn-sm" onclick="goalDelete('${goal.id}')">✕</button>
      </div>` : ''}
    </div>

    <!-- Progress bar -->
    <div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px">
        <span style="font-size:.8rem;color:var(--text2)">
          <strong style="color:${progressColor}">${fmtBP(st.saved)}</strong>
          <span style="color:var(--text3)"> / ${fmtBP(st.target)}</span>
        </span>
        <span style="font-size:.84rem;font-weight:700;color:${progressColor}">${st.pct}%</span>
      </div>
      <div style="height:10px;background:var(--surface3);border-radius:6px;overflow:hidden">
        <div style="height:100%;width:${st.pct}%;background:${progressColor};border-radius:6px;transition:width .4s ease;${done?'animation:pulse 2s infinite':''}"></div>
      </div>
    </div>

    <!-- Info řádky -->
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:${deps.length?'10px':'0'}">
      ${st.remaining > 0 ? `<div style="font-size:.75rem;padding:4px 10px;background:var(--surface3);border-radius:8px;color:var(--text2)">
        Zbývá: <strong>${fmtBP(st.remaining)}</strong>
      </div>` : ''}
      ${st.monthly > 0 ? `<div style="font-size:.75rem;padding:4px 10px;background:var(--surface3);border-radius:8px;color:var(--text2)">
        📅 ${fmtBP(st.monthly)}/měs
      </div>` : ''}
      ${st.monthsLeft ? `<div style="font-size:.75rem;padding:4px 10px;background:var(--surface3);border-radius:8px;color:var(--text2)">
        ≈ ${st.monthsLeft} měsíců
      </div>` : ''}
      ${st.deadlineInfo ? `<div style="font-size:.75rem;padding:4px 10px;background:${st.deadlineInfo.daysLeft<30?'rgba(248,113,113,.1)':'var(--surface3)'};border-radius:8px;color:${st.deadlineInfo.daysLeft<30?'var(--expense)':'var(--text2)'}">
        ⏰ ${fmtD(st.deadlineInfo.date)} ${st.deadlineInfo.daysLeft>0?`(zbývá ${_goalDnu(st.deadlineInfo.daysLeft)})`:st.deadlineInfo.daysLeft===0?'(dnes)':`(před ${_goalDnu(st.deadlineInfo.daysLeft,'pred')})`}
      </div>` : ''}
    </div>

    <!-- Poslední vklady -->
    ${deps.length ? `
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
        <div style="font-size:.7rem;color:var(--text3);margin-bottom:5px;text-transform:uppercase;letter-spacing:.06em">Poslední vklady</div>
        ${deps.map(d => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:.78rem">
            <span style="color:var(--text2)">${d.note||'Vklad'}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <span style="color:var(--income);font-weight:600">+${fmtBP(d.amount)}</span>
              <span style="color:var(--text3);font-size:.7rem">${fmtD(d.date)}</span>
              ${!viewingUid ? `<button class="btn btn-danger btn-icon" style="width:18px;height:18px;font-size:.6rem" onclick="goalDeleteDeposit('${goal.id}','${d.id}')">✕</button>` : ''}
            </div>
          </div>`).join('')}
      </div>` : ''}

    <!-- CTA: vklad přes peněženku / označení splnění -->
    ${!done && !viewingUid ? `
      <div style="margin-top:10px;text-align:center">
        <button class="btn btn-accent btn-sm" onclick="showPage('penezenky')">💰 Vložit převodem z peněženky</button>
      </div>` : ''}
    ${done && goal.done !== true && !viewingUid ? `
      <div style="margin-top:10px;text-align:center">
        <button class="btn btn-accent btn-sm" onclick="goalMarkDone('${goal.id}')">🏆 Označit jako splněno</button>
      </div>` : ''}
  </div>`;
}

// ══════════════════════════════════════════════════════
//  MODAL – NOVÝ / UPRAVIT CÍL
// ══════════════════════════════════════════════════════
function openGoalModal(editId) {
  if (viewingUid) return;
  // S13: přidání i editace cíle jde přes sjednocený modal (modalWish) v charts.js
  if (typeof openWishModal === 'function' && typeof wishSetType === 'function') {
    if (editId && typeof editWish === 'function') { editWish(editId); return; }
    openWishModal('goal'); return;
  }
  const modal = document.getElementById('modalGoal'); if (!modal) return;

  const D    = getData();
  const goal = editId ? (D.wishes||[]).find(w=>w.id===editId) : null;

  document.getElementById('editGoalId').value          = editId || '';
  document.getElementById('goalName').value            = goal?.name || '';
  document.getElementById('goalDesc').value            = goal?.desc || '';
  moneyInFill('goalTargetAmount', goal?.targetAmount);   // TODO-216
  moneyInFill('goalMonthlyTarget', goal?.monthlyTarget);   // TODO-216
  document.getElementById('goalDeadline').value        = goal?.deadline || '';
  document.getElementById('goalIcon').value            = goal?.icon || '🎯';

  document.getElementById('goalModalTitle').textContent = editId ? 'Upravit cíl' : 'Nový finanční cíl';
  goalUpdateEstimate();
  modal.classList.add('open');
}

function goalUpdateEstimate() {
  const target  = moneyInRead('goalTargetAmount');   // TODO-216
  const monthly = moneyInRead('goalMonthlyTarget');   // TODO-216
  const el      = document.getElementById('goalEstimate'); if (!el) return;

  if (!target || !monthly) { el.textContent = ''; return; }
  const months  = Math.ceil(target / monthly);
  const years   = Math.floor(months / 12);
  const rem     = months % 12;
  el.textContent = `≈ ${years > 0 ? years + ' r. ' : ''}${rem > 0 ? rem + ' měs.' : ''}`;
}

function saveGoal() {
  if (viewingUid) return;
  const eid         = document.getElementById('editGoalId').value;
  const name        = document.getElementById('goalName').value.trim();
  const desc        = document.getElementById('goalDesc').value.trim();
  const targetAmount = moneyInRead('goalTargetAmount');   // TODO-216
  const monthlyTarget = moneyInRead('goalMonthlyTarget');   // TODO-216
  const deadline    = document.getElementById('goalDeadline').value;
  const icon        = document.getElementById('goalIcon').value.trim() || '🎯';

  if (!name)         { alert('Zadej název cíle'); return; }
  if (!targetAmount) { alert('Zadej cílovou částku'); return; }

  const D = getData();
  if (!D.wishes) D.wishes = [];

  const obj = {
    id: eid || uid(),
    name, desc, targetAmount, monthlyTarget, deadline, icon,
    isGoal: true,
    addedAt: Date.now(),
    priority: 'mid',
  };

  if (eid) {
    const idx = D.wishes.findIndex(w => w.id === eid);
    if (idx >= 0) D.wishes[idx] = { ...D.wishes[idx], ...obj };
  } else {
    D.wishes.push(obj);
  }

  // Uložení přes S objekt
  S.wishes = D.wishes;
  save();
  closeModal('modalGoal');
  renderNakupCile();
}

// Smaže párový vklad do cíle když se smaže transfer transakce (txOut)
function reverseGoalDepositForTx(txId) {
  let foundGoalId = null, foundDepId = null;
  for (const gid in _goalDeposits) {
    const dep = (_goalDeposits[gid]||[]).find(d => d.txOutId === txId);
    if (dep) { foundGoalId = gid; foundDepId = dep.id; break; }
  }
  if (!foundGoalId) return;
  // Odeber z cache
  _goalDeposits[foundGoalId] = _goalDeposits[foundGoalId].filter(d => d.id !== foundDepId);
  // Odeber z Firebase
  if (window._currentUser && window._db) {
    _set(_ref(_db, `users/${window._currentUser.uid}/goal_deposits/${foundDepId}`), null).catch(()=>{});
  }
}

function goalMarkDone(id) {
  if (viewingUid) return;
  const D = getData();
  const goal = (D.wishes||[]).find(w => w.id === id);
  if (!goal) return;
  if (!confirm(`Označit cíl „${goal.name}" jako splněný?\n\nNaspořené peníze se vrátí zpět na peněženky, ze kterých přišly, a cíl se přesune do záložky Splněno.`)) return;

  // REVERZ: vrať peníze na peněženky (smaž párové výdajové transakce)
  const deps = _goalDeposits[id] || [];
  const txOutIds = deps.map(d => d.txOutId).filter(Boolean);
  if (txOutIds.length && S.transactions) {
    S.transactions = S.transactions.filter(t => !txOutIds.includes(t.id));
  }
  // Smaž vklady (cíl je splněn, peníze vráceny)
  if (window._currentUser) {
    const uid2 = window._currentUser.uid;
    _get(_ref(_db, `users/${uid2}/goal_deposits`)).then(snap => {
      if (!snap.exists()) return;
      const updates = {};
      Object.entries(snap.val()).forEach(([k, v]) => {
        if (v.goalId === id) updates[`users/${uid2}/goal_deposits/${k}`] = null;
      });
      if (Object.keys(updates).length) _update(_ref(_db), updates);
    }).catch(()=>{});
  }
  delete _goalDeposits[id];

  // Označ cíl jako splněný (přesune se do záložky Splněno)
  const gi = (S.wishes||[]).findIndex(w => w.id === id);
  if (gi >= 0) { S.wishes[gi].done = true; S.wishes[gi].doneAt = Date.now(); }
  save();
  if (typeof showToast === 'function') showToast('🏆 Cíl splněn! Peníze vráceny na peněženky.');
  renderNakupCile();
}

function goalDelete(id) {
  if (viewingUid) return;
  if (!confirm('Smazat cíl? Vklady se vrátí zpět na původní peněženky.')) return;
  // REVERZ: smaž párové výdajové transakce (txOut) → peníze se vrátí na peněženky
  const deps = _goalDeposits[id] || [];
  const txOutIds = deps.map(d => d.txOutId).filter(Boolean);
  if (txOutIds.length && S.transactions) {
    S.transactions = S.transactions.filter(t => !txOutIds.includes(t.id));
  }
  S.wishes = (S.wishes || []).filter(w => w.id !== id);
  save();
  // Smaž i vklady z Firebase
  if (window._currentUser) {
    const uid = window._currentUser.uid;
    _get(_ref(_db, `users/${uid}/goal_deposits`)).then(snap => {
      if (!snap.exists()) return;
      const updates = {};
      Object.entries(snap.val()).forEach(([k, v]) => {
        if (v.goalId === id) updates[`users/${uid}/goal_deposits/${k}`] = null;
      });
      if (Object.keys(updates).length) _update(_ref(_db), updates);
    }).catch(()=>{});
  }
  delete _goalDeposits[id];
  renderNakupCile();
}

// ══════════════════════════════════════════════════════
//  MODAL – PŘIDAT VKLAD
// ══════════════════════════════════════════════════════

async function saveGoalDeposit() {
  if (viewingUid || !window._currentUser) return;

  const goalId = document.getElementById('depositGoalId').value;
  const amount = document.getElementById('depositAmount').value==='' ? NaN : moneyInRead('depositAmount');   // TODO-216
  const note   = document.getElementById('depositNote').value.trim();
  const date   = document.getElementById('depositDate').value;

  if (!amount || amount <= 0) { alert('Zadej platnou částku'); return; }

  const dep = {
    id:     uid(),
    goalId,
    amount: parseFloat(amount.toFixed(2)),
    date:   date || (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)),
    note:   note || 'Vklad',
    createdAt: Date.now(),
  };

  try {
    const userUid = window._currentUser.uid;
    await _set(_ref(_db, `users/${userUid}/goal_deposits/${dep.id}`), dep);

    // Přidej do lokálního cache
    if (!_goalDeposits[goalId]) _goalDeposits[goalId] = [];
    _goalDeposits[goalId].push(dep);

    // Aktualizuj savedAmount na cíli pro rychlý přístup
    const D = getData();
    const goalIdx = (D.wishes||[]).findIndex(w => w.id === goalId);
    if (goalIdx >= 0) {
      D.wishes[goalIdx].savedAmount = goalGetSaved(goalId);
      S.wishes = D.wishes;
      save();
    }

    closeModal('modalGoalDeposit');
    showToast('Vklad přidán ✓');
    renderNakupCile();
  } catch(e) {
    console.error('saveGoalDeposit error', e);
    alert('Chyba při ukládání vkladu');
  }
}

async function goalDeleteDeposit(goalId, depositId) {
  if (viewingUid || !window._currentUser) return;
  if (!confirm('Smazat vklad? Peníze se vrátí zpět na původní peněženku.')) return;

  try {
    const userUid = window._currentUser.uid;
    // REVERZ: najdi vklad a smaž jeho párovou výdajovou transakci → peníze zpět na peněženku
    const dep = (_goalDeposits[goalId]||[]).find(d => d.id === depositId);
    if (dep && dep.txOutId && S.transactions) {
      S.transactions = S.transactions.filter(t => t.id !== dep.txOutId);
    }
    await _set(_ref(_db, `users/${userUid}/goal_deposits/${depositId}`), null);

    // Odeber z cache
    if (_goalDeposits[goalId]) {
      _goalDeposits[goalId] = _goalDeposits[goalId].filter(d => d.id !== depositId);
    }

    // Aktualizuj savedAmount
    const D = getData();
    const goalIdx = (D.wishes||[]).findIndex(w => w.id === goalId);
    if (goalIdx >= 0) {
      D.wishes[goalIdx].savedAmount = goalGetSaved(goalId);
      S.wishes = D.wishes;
      save();
    }

    showToast('Vklad smazán');
    renderNakupCile();
  } catch(e) {
    console.error('goalDeleteDeposit error', e);
  }
}

// ══════════════════════════════════════════════════════
//  MODALY – NÁKUPNÍ SEZNAM (původní logika beze změny)
// ══════════════════════════════════════════════════════
function openNakupModal(editId) {
  if (viewingUid) return;
  const modal = document.getElementById('modalNakup'); if (!modal) return;

  const item = editId ? (_nakupItems.find(i => i.id === editId) || {}) : {};
  document.getElementById('editNakupId').value = editId || '';
  document.getElementById('nakupItemName').value = item.name || '';
  document.getElementById('nakupItemQty').value = item.qty || 1;
  document.getElementById('nakupItemNote').value = item.note || '';
  moneyInFill('nakupItemRefPrice', item.refPrice);   // TODO-216
  document.getElementById('nakupItemAlertPct').value = item.alertPct || 0;
  document.getElementById('nakupAlertSlider').value = item.alertPct || 0;
  document.getElementById('nakupAlertValue').textContent = (item.alertPct || 0) + ' %';
  document.getElementById('nakupAlertEmail').value = item.alertEmail || (window._currentUser?.email || '');
  document.getElementById('nakupCatalogKey').value = item.catalogKey || '';
  { const L = nakupSeznamy(S), sel = document.getElementById('nakupItemSeznam'), box = document.getElementById('nakupItemSeznamBox');   // v13.22
    if (sel) { sel.innerHTML = L.map(x => `<option value="${x.id}">${x.id === NAKUP_HLAVNI ? '🛒' : '📝'} ${escHtml(x.nazev)}</option>`).join('');
      sel.value = editId ? nakupSeznamPolozky(item) : nakupAktivniSeznam(S); }
    if (box) box.style.display = L.length > 1 ? '' : 'none'; }

  nakupUpdateAlertPreview();
  nakupUpdateSliderVisual(item.alertPct || 0);

  document.getElementById('nakupModalTitle').textContent = editId ? 'Upravit položku' : 'Přidat do nákupního seznamu';
  modal.classList.add('open');

  if (!_nakupCatalog.length) nakupLoadCatalog().then(() => {});
}

function openNakupEdit(id) { openNakupModal(id); }

function nakupSliderChange(val) {
  document.getElementById('nakupItemAlertPct').value = val;
  document.getElementById('nakupAlertValue').textContent = val + ' %';
  nakupUpdateSliderVisual(parseInt(val));
  nakupUpdateAlertPreview();
}

function nakupUpdateSliderVisual(val) {
  const slider = document.getElementById('nakupAlertSlider'); if (!slider) return;
  const pct = val / 50 * 100;
  slider.style.background = `linear-gradient(to right, var(--income) 0%, var(--income) ${pct}%, var(--surface3) ${pct}%, var(--surface3) 100%)`;
}

function nakupUpdateAlertPreview() {
  const refPrice = moneyInRead('nakupItemRefPrice');   // TODO-216
  const alertPct = parseInt(document.getElementById('nakupAlertSlider').value) || 0;
  const el = document.getElementById('nakupAlertPreview'); if (!el) return;

  if (!alertPct) { el.innerHTML = '<span style="color:var(--text3)">Hlídání vypnuto</span>'; return; }
  if (!refPrice) { el.innerHTML = '<span style="color:var(--text3)">Zadej referenční cenu pro výpočet</span>'; return; }
  const targetPrice = refPrice * (1 - alertPct / 100);
  el.innerHTML = `<span style="color:var(--income)">🔔 Upozornění při ceně ≤ <strong>${fmtBP(targetPrice)}</strong> (−${alertPct}% z ${fmtBP(refPrice)})</span>`;
}

async function nakupShowCatalogSuggest(val) {
  const el = document.getElementById('nakupCatalogSuggest'); if (!el) return;
  const q = (val || '').toLowerCase().trim();
  if (q.length < 2) { el.style.display = 'none'; return; }
  if (!_nakupCatalog.length) await nakupLoadCatalog();

  //  v12.10: stejný výrobek jen jednou (nakupKatalogSkupiny); bez počtu skenů (Milan: „stačí mi cena“);
  //  název se zalomí a cena má vlastní místo vpravo – nepřekrývají se.
  const qn = nakupNormKey(val);
  //  v13.08: nejdřív vlastní výrobky z účtenek (i podle názvu z čárového kódu a značky), pak katalog komunity
  _nakupDoctiKarty();
  const ix = _nakupKatalogIndex(_nakupCatalog);
  const vlastni = nakupHledejVyrobky(val, _nakupVlastniVyrobky()).slice(0, 6).map(k => {
    const zaz = [];
    k.nazvy.forEach(n => (ix.nazev.get(nakupNormKey(n)) || []).forEach(c => zaz.push(c)));
    const g = zaz.length ? nakupKatalogSkupiny(zaz)[0] : null;
    const jmeno = g ? g.name : k.nazvy[0];
    const ean = [k.znacka && !nakupHledText(k.eanNazev).includes(nakupHledText(k.znacka)) ? k.znacka : '', k.eanNazev].filter(Boolean).join(' · ');
    return { klic: g ? g.klic : nakupNormKey(jmeno), key: g ? g.key : '', name: jmeno, latestPrice: g ? g.latestPrice : null,
      pod: ean && nakupHledText(ean) !== nakupHledText(jmeno) ? '📷 ' + ean : '' };
  });
  const komunita = nakupKatalogSkupiny(_nakupCatalog.filter(c => c.name.toLowerCase().includes(q) || (qn && nakupNormKey(c.name).includes(qn))));
  const uz = new Set(vlastni.map(m => m.klic));
  const matches = vlastni.concat(komunita.filter(c => !uz.has(c.klic))).slice(0, 8);
  if (!matches.length) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const esc = t => (typeof escHtml === 'function' ? escHtml(t) : String(t));
  el.innerHTML = matches.map(c => `
    <div onclick="nakupSelectCatalogItem('${esc(c.key).replace(/'/g,"&#39;")}','${esc(c.name).replace(/'/g,"&#39;")}')"
      style="padding:8px 12px;cursor:pointer;font-size:.82rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px"
      onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">
      <span style="flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.3"><strong>${esc(c.name)}</strong>${c.pod ? `<br><span style="font-size:.7rem;color:#a8aec8">${esc(c.pod)}</span>` : ''}</span>
      <span style="flex-shrink:0;white-space:nowrap;color:${c.latestPrice?'var(--income)':'var(--text3)'};font-size:.75rem">${c.latestPrice ? fmtP(c.latestPrice)+' Kč' : 'cena neznámá'}</span>
    </div>`).join('');
}

function nakupHideSuggest() {
  setTimeout(() => {
    const el = document.getElementById('nakupCatalogSuggest');
    if (el) el.style.display = 'none';
  }, 200);
}

function nakupSelectCatalogItem(key, name) {
  key = nakupKanonKlic(key, name);   // v12.10: vždy záznam s cenou
  document.getElementById('nakupItemName').value = name;
  document.getElementById('nakupCatalogKey').value = key;
  document.getElementById('nakupCatalogSuggest').style.display = 'none';
  const catItem = _nakupCatalog.find(c => c.key === key);
  if (catItem?.latestPrice && !document.getElementById('nakupItemRefPrice').value) {
    moneyInFill('nakupItemRefPrice', catItem.latestPrice);   // TODO-216
    nakupUpdateAlertPreview();
  }
}

function saveNakupItem() {
  if (viewingUid) return;
  const eid        = document.getElementById('editNakupId').value;
  const name       = document.getElementById('nakupItemName').value.trim();
  const qty        = parseInt(document.getElementById('nakupItemQty').value) || 1;
  const note       = document.getElementById('nakupItemNote').value.trim();
  const refPrice   = moneyInRead('nakupItemRefPrice');   // TODO-216
  const alertPct   = parseInt(document.getElementById('nakupAlertSlider').value) || 0;
  const alertEmail = document.getElementById('nakupAlertEmail').value.trim();
  const catalogKey = document.getElementById('nakupCatalogKey').value.trim();

  if (!name) { alert('Zadej název produktu'); return; }

  const icons = {rohlík:'🥐',mléko:'🥛',vejce:'🥚',máslo:'🧈',chléb:'🍞',káva:'☕',čaj:'🫖',pivo:'🍺',víno:'🍷',
    šampón:'🧴',zubní:'🪥',wc:'🧻',prací:'🧺',jablko:'🍎',banán:'🍌',limonáda:'🥤',džus:'🥤'};
  const icon = Object.entries(icons).find(([k]) => name.toLowerCase().includes(k))?.[1] || '🛒';

  const obj = { id: eid || uid(), name, qty, note, refPrice, alertPct, alertEmail, catalogKey, icon, addedAt: Date.now() };
  //  v13.22: seznam z okna (přesun mezi seznamy), jinak otevřený; úprava nechá „v košíku“
  { const pred = eid ? (S.nakupList || []).find(i => i.id === eid) : null;
    const sel = document.getElementById('nakupItemSeznam');
    const sz = (sel && sel.value) || (pred ? nakupSeznamPolozky(pred) : nakupAktivniSeznam(S));
    if (sz !== NAKUP_HLAVNI) obj.seznam = sz;
    if (pred && pred.inCart) obj.inCart = true;
    if (pred && pred.inCartAt) obj.inCartAt = pred.inCartAt;
    if (pred && pred.addedAt) obj.addedAt = pred.addedAt; }

  if (!S.nakupList) S.nakupList = [];
  if (eid) {
    const idx = S.nakupList.findIndex(i => i.id === eid);
    if (idx >= 0) S.nakupList[idx] = obj;
  } else {
    S.nakupList.push(obj);
  }

  save();
  closeModal('modalNakup');
  renderNakupSeznam();
}

function nakupDelete(id) {
  if (viewingUid) return;
  if (!confirm('Odebrat ze seznamu?')) return;
  S.nakupList = (S.nakupList || []).filter(i => i.id !== id);
  save();
  renderNakupSeznam();
}

// v8.62: zaškrtávací nákupní seznam – „mám v košíku"
function nakupToggleCart(id) {
  if (viewingUid) return;
  const it = (S.nakupList || []).find(i => i.id === id); if (!it) return;
  it.inCart = !it.inCart; it.inCartAt = Date.now();   // v13.24: čas změny – rozhodne proti odškrtnutí z plochy
  save();
  renderNakupSeznam();
}
function nakupClearCart() {
  if (viewingUid) return;
  if (!confirm('Vysypat košík? Všechny zaškrtnuté položky se vrátí do seznamu.')) return;
  const _akt = nakupAktivniSeznam(S);   // v13.22: jen otevřený seznam
  (S.nakupList || []).forEach(i => { if (i.inCart && nakupSeznamPolozky(i) === _akt) { i.inCart = false; i.inCartAt = Date.now(); } });
  save();
  renderNakupSeznam();
}

// ══════════════════════════════════════════════════════
//  MODAL – HISTORIE CEN (původní logika beze změny)
// ══════════════════════════════════════════════════════
async function openNakupPriceHistory(itemId) {
  const item = _nakupItems.find(i => i.id === itemId); if (!item) return;
  const modal = document.getElementById('modalNakupHistory'); if (!modal) return;

  document.getElementById('nakupHistoryTitle').textContent = item.name;
  document.getElementById('nakupHistoryContent').innerHTML =
    '<div style="text-align:center;padding:20px;color:var(--text3)">⏳ Načítám historii...</div>';
  modal.classList.add('open');

  //  v12.97: historie ze všech názvů výrobku (Kofila: Můj obchod 10,90 i Penny 7,90 pod jiným názvem)
  const key    = item.catalogKey || nakupNormKey(item.name);
  const klice  = typeof nakupKatalogZaznamy === 'function' ? [...new Set([key, ...nakupKatalogZaznamy(item).map(c => c.key)])] : [key];
  const vsechny = (await Promise.all(klice.map(k => nakupLoadPriceHistory(k)))).flat();
  const _vid = new Set();
  const prices = vsechny.filter(p => { if (!p) return false; const id = [p.date, p.store, p.price, p.uid].join('|'); if (_vid.has(id)) return false; _vid.add(id); return true; })
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const el     = document.getElementById('nakupHistoryContent'); if (!el) return;

  if (!prices.length) {
    el.innerHTML = `<div class="empty"><div class="ei">📊</div><div class="et">Zatím žádná data</div>
      <div style="font-size:.78rem;color:var(--text3);margin-top:8px">Ceny se plní automaticky ze skenovaných účtenek komunity.<br>Naskenuj účtenku s tímto produktem!</div></div>`;
    return;
  }

  const minP = Math.min(...prices.map(p => p.price));
  const maxP = Math.max(...prices.map(p => p.price));
  const avgP = prices.reduce((a,p) => a+p.price, 0) / prices.length;

  el.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px">
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center">
        <div style="font-size:1.1rem;font-weight:700;color:var(--income)">${fmtBP(minP)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Minimum</div>
      </div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center">
        <div style="font-size:1.1rem;font-weight:700">${fmtBP(Math.round(avgP * 100) / 100)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Průměr</div>
      </div>
      <div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center">
        <div style="font-size:1.1rem;font-weight:700;color:var(--expense)">${fmtBP(maxP)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Maximum</div>
      </div>
    </div>
    <canvas id="nakupPriceCanvas" height="160" style="width:100%;display:block;margin-bottom:14px"></canvas>
    <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text3);margin-bottom:8px">Historie (${prices.length} záznamů)</div>
    <div style="max-height:200px;overflow-y:auto">
      ${prices.slice().reverse().map(p => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border)">
          <div>
            <div style="font-size:.82rem;font-weight:600">${fmtBP(p.price)}</div>
            ${p.store ? `<div style="font-size:.7rem;color:var(--text3)">${escHtml(String(p.store).slice(0, 60))}</div>` : ''}
          </div>
          <div style="font-size:.74rem;color:var(--text3)">${fmtD(p.date)}</div>
        </div>`).join('')}
    </div>
  `;

  setTimeout(() => {
    const canvas = document.getElementById('nakupPriceCanvas'); if (!canvas) return;
    const W = canvas.parentElement.clientWidth || 400;
    canvas.width = W; canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const n = prices.length;
    if (n < 2) return;
    const pad = {l:45,r:12,t:14,b:28};
    const cW = W-pad.l-pad.r, cH = 160-pad.t-pad.b;
    const range = maxP - minP || 1;
    const xf = i => pad.l + i/(n-1)*cW;
    const yf = v => pad.t + cH - (v-minP)/range*cH;

    ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.lineWidth=1; ctx.setLineDash([3,4]);
    [minP, avgP, maxP].forEach(v => {
      ctx.beginPath(); ctx.moveTo(pad.l, yf(v)); ctx.lineTo(W-pad.r, yf(v)); ctx.stroke();
    });
    ctx.setLineDash([]);

    const grad = ctx.createLinearGradient(0,pad.t,0,160-pad.b);
    grad.addColorStop(0,'rgba(74,222,128,.3)'); grad.addColorStop(1,'rgba(74,222,128,0)');
    ctx.beginPath(); ctx.moveTo(xf(0), 160-pad.b);
    prices.forEach((p,i) => ctx.lineTo(xf(i), yf(p.price)));
    ctx.lineTo(xf(n-1), 160-pad.b); ctx.closePath();
    ctx.fillStyle=grad; ctx.fill();

    ctx.strokeStyle='#4ade80'; ctx.lineWidth=2; ctx.beginPath();
    prices.forEach((p,i) => i===0 ? ctx.moveTo(xf(i),yf(p.price)) : ctx.lineTo(xf(i),yf(p.price)));
    ctx.stroke();

    prices.forEach((p,i) => {
      ctx.beginPath(); ctx.arc(xf(i),yf(p.price),3,0,Math.PI*2);
      ctx.fillStyle='#4ade80'; ctx.fill();
    });

    if (item.refPrice && item.refPrice >= minP && item.refPrice <= maxP) {
      ctx.strokeStyle='rgba(251,191,36,.7)'; ctx.lineWidth=1; ctx.setLineDash([4,3]);
      ctx.beginPath(); ctx.moveTo(pad.l,yf(item.refPrice)); ctx.lineTo(W-pad.r,yf(item.refPrice)); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle='rgba(251,191,36,.8)'; ctx.font='9px Instrument Sans';
      ctx.textAlign='left'; ctx.fillText('ref '+fmtP(item.refPrice)+' Kč', pad.l+4, yf(item.refPrice)-3);
    }

    if (item.alertPct && item.refPrice) {
      const thr = item.refPrice * (1 - item.alertPct/100);
      if (thr >= minP) {
        ctx.strokeStyle='rgba(96,165,250,.6)'; ctx.lineWidth=1; ctx.setLineDash([3,3]);
        ctx.beginPath(); ctx.moveTo(pad.l,yf(thr)); ctx.lineTo(W-pad.r,yf(thr)); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle='rgba(96,165,250,.7)'; ctx.font='9px Instrument Sans';
        ctx.textAlign='left'; ctx.fillText('alert −'+item.alertPct+'%', pad.l+4, yf(thr)-3);
      }
    }

    ctx.fillStyle='rgba(168,173,196,.7)'; ctx.font='9px Instrument Sans'; ctx.textAlign='right'; ctx.setLineDash([]);
    [minP, Math.round(avgP), maxP].forEach(v => ctx.fillText(fmtP(v), pad.l-4, yf(v)+3));

    ctx.textAlign='center'; ctx.fillStyle='rgba(168,173,196,.7)';
    const step = Math.max(1, Math.floor(n/5));
    prices.forEach((p,i) => { if(i%step===0||i===n-1) ctx.fillText(fmtD(p.date), xf(i), 160-8); });
  }, 50);
}

// ══════════════════════════════════════════════════════
//  VIRTUÁLNÍ PENĚŽENKA – renderování v sekci Peněženky
// ══════════════════════════════════════════════════════

function renderVirtualWallet() {
  const el = document.getElementById('virtualWalletSection'); if (!el) return;

  const D    = getData();
  const cile = (D.wishes || []).filter(w => w.isGoal);

  if (!cile.length) {
    el.style.display = 'none';
    return;
  }

  el.style.display = 'block';

  // Celkový přehled virtuální peněženky
  const totalTarget = cile.reduce((s,g) => s + (g.targetAmount||0), 0);
  const totalSaved  = cile.reduce((s,g) => s + goalGetSaved(g.id), 0);
  const totalFree   = Math.max(0, totalSaved - totalTarget); // přesah (volné prostředky)

  el.innerHTML = `
    <div class="card" style="margin-top:16px">
      <div class="card-header">
        <span class="card-title">💰 Virtuální peněženka – Cíle</span>
        <button class="btn btn-accent btn-sm" onclick="showPage('narozeniny')">Spravovat cíle</button>
      </div>
      <div class="card-body">

        <!-- Celkový přehled -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
          <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
            <div style="font-size:1rem;font-weight:800;font-family:Syne,sans-serif;color:var(--income)">${fmtBP(totalSaved)}</div>
            <div style="font-size:.7rem;color:var(--text3)">Naspořeno</div>
          </div>
          <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
            <div style="font-size:1rem;font-weight:800;font-family:Syne,sans-serif">${fmtBP(totalTarget)}</div>
            <div style="font-size:.7rem;color:var(--text3)">Celkový cíl</div>
          </div>
          <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
            <div style="font-size:1rem;font-weight:800;font-family:Syne,sans-serif;color:${totalFree>0?'var(--income)':'var(--text3)'}">${fmtBP(totalTarget - totalSaved > 0 ? totalTarget - totalSaved : 0)}</div>
            <div style="font-size:.7rem;color:var(--text3)">Zbývá celkem</div>
          </div>
        </div>

        <!-- Celkový progress -->
        <div style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:.78rem">
            <span style="color:var(--text3)">Celkový pokrok</span>
            <strong>${totalTarget>0?Math.round(totalSaved/totalTarget*100):0}%</strong>
          </div>
          <div style="height:8px;background:var(--surface3);border-radius:5px;overflow:hidden">
            <div style="height:100%;width:${totalTarget>0?Math.min(100,Math.round(totalSaved/totalTarget*100)):0}%;background:var(--income);border-radius:5px;transition:width .4s"></div>
          </div>
        </div>

        <!-- Minikarty cílů -->
        <div style="display:flex;flex-direction:column;gap:8px">
          ${cile.map(g => {
            const saved  = goalGetSaved(g.id);
            const target = g.targetAmount || 0;
            const pct    = target > 0 ? Math.min(100, Math.round(saved/target*100)) : 0;
            const done   = pct >= 100;
            return `
              <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface3);border-radius:10px;cursor:pointer"
                onclick="showPage('narozeniny')">
                <span style="font-size:1.2rem">${g.icon||'🎯'}</span>
                <div style="flex:1;min-width:0">
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                    <span style="font-size:.82rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.name}</span>
                    <span style="font-size:.78rem;color:${done?'var(--income)':'var(--text2)'};flex-shrink:0;margin-left:8px;font-weight:700">${pct}%</span>
                  </div>
                  <div style="height:5px;background:var(--surface2);border-radius:3px;overflow:hidden">
                    <div style="height:100%;width:${pct}%;background:${done?'var(--income)':'var(--bank)'};border-radius:3px"></div>
                  </div>
                  <div style="font-size:.7rem;color:var(--text3);margin-top:3px">${fmtP(saved)} / ${fmtBP(target)}</div>
                </div>

              </div>`;
          }).join('')}
        </div>

        <!-- Tip do budoucna -->
        <div style="margin-top:14px;padding:10px 12px;background:rgba(96,165,250,.08);border:1px solid rgba(96,165,250,.2);border-radius:10px;font-size:.76rem;color:var(--text2)">
          💡 <strong>Do budoucna:</strong> Automatické posílání volných prostředků ze zůstatku do virtuální peněženky (plánováno).
        </div>
      </div>
    </div>
  `;
}

// Voláno při renderování stránky Peněženky
async function onPenezenkyRender() {
  await goalLoadAllDeposits();
  renderVirtualWallet();
}

// ══════════════════════════════════════════════════════
//  PUBLIKOVÁNÍ CEN DO FIREBASE (voláno z receipts.js)
// ══════════════════════════════════════════════════════
async function publishPricesToCatalog(items, store, date) {
  if (!items?.length || !window._currentUser) return;
  const today = date || (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  try {
    const updates = {};
    items.forEach(it => {
      if (!it.name || !it.price || it.price <= 0) return;
      const key = nakupNormKey(it.name);
      if (key.length < 2) return;
      const recordKey = today.replace(/-/g,'') + '_' + (window._currentUser.uid||'anon').slice(0,8);
      updates[`catalog/prices/${key}/${recordKey}`] = {
        price: parseFloat(it.price.toFixed(2)),
        date:  today,
        store: store || 'Neznámý',
        uid:   window._currentUser.uid
      };
      updates[`catalog/items/${key}/latestPrice`] = parseFloat(it.price.toFixed(2));
      updates[`catalog/items/${key}/latestDate`]  = today;
      updates[`catalog/items/${key}/latestStore`] = store || 'Neznámý';
      updates[`catalog/items/${key}/name`] = it.name;
    });

    if (Object.keys(updates).length > 0) {
      await _update(_ref(_db), updates);
      _nakupCatalog = [];
      _nakupCatalogCache = {};
      await checkPriceAlerts();
    }
  } catch(e) { console.log('publishPricesToCatalog error', e); }
}

// ══════════════════════════════════════════════════════
//  KONTROLA ALERTŮ
// ══════════════════════════════════════════════════════
async function checkPriceAlerts() {
  if (!S.nakupList?.length) return;
  await nakupLoadCatalog();

  const triggered = S.nakupList.filter(item => {
    if (!item.alertPct || !item.refPrice || !item.catalogKey) return false;
    const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
    if (!catItem?.latestPrice) return false;
    const drop = (item.refPrice - catItem.latestPrice) / item.refPrice * 100;
    return drop >= item.alertPct;
  });

  if (!triggered.length) return;
  triggered.forEach(item => {
    const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
    const drop = Math.round((item.refPrice - catItem.latestPrice) / item.refPrice * 100);
    showNakupAlert(item, catItem.latestPrice, drop);
  });

  const alertsWithEmail = triggered.filter(i => i.alertEmail);
  if (alertsWithEmail.length && typeof callWorkerPriceAlert === 'function') {
    await callWorkerPriceAlert(alertsWithEmail);
  }
}

function showNakupAlert(item, currentPrice, dropPct) {
  const alertEl = document.getElementById('nakupAlertBanner');
  if (!alertEl) return;
  alertEl.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;padding:12px 14px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.3);border-radius:12px;margin-bottom:14px;cursor:pointer"
      onclick="showPage('nakup',null)">
      <span style="font-size:1.4rem">🎉</span>
      <div style="flex:1">
        <div style="font-size:.82rem;font-weight:700;color:var(--income)">Sleva! ${item.name}</div>
        <div style="font-size:.76rem;color:var(--text2)">Aktuální cena ${fmtBP(currentPrice)} · pokles o <strong>${dropPct}%</strong></div>
      </div>
      <span style="font-size:.72rem;color:var(--text3)">Otevřít →</span>
    </div>`;
  alertEl.style.display = 'block';
  setTimeout(() => { if(alertEl) alertEl.style.display = 'none'; }, 15000);
}

// ══════════════════════════════════════════════════════
//  EMAIL ALERT přes Cloudflare Worker
// ══════════════════════════════════════════════════════
async function callWorkerPriceAlert(items) {
  try {
    const token = await getAuthToken();
    if (!token) return;
    const catalogItems = items.map(item => {
      const catItem = (typeof nakupKatalogPolozky === 'function' ? nakupKatalogPolozky(item) : _nakupCatalog.find(c => c.key === item.catalogKey));   // v12.97
      return {
        name:         item.name,
        currentPrice: catItem?.latestPrice,
        refPrice:     item.refPrice,
        alertPct:     item.alertPct,
        store:        catItem?.latestStore,
        email:        item.alertEmail,
      };
    });
    await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ type: 'price_alert', payload: { items: catalogItems, userName: window._userProfile?.displayName || 'uživatel' } })
    });
  } catch(e) { console.log('price alert worker error', e); }
}

// ── Helper: showToast (pokud neexistuje globálně) ──
function showToast(msg) {
  if (typeof window.showToast === 'function' && window.showToast !== showToast) {
    window.showToast(msg); return;
  }
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:var(--surface2);color:var(--text);padding:10px 20px;border-radius:20px;font-size:.84rem;z-index:9999;border:1px solid var(--border);box-shadow:0 4px 20px rgba(0,0,0,.3)';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}


// === Explicitní zpřístupnění funkcí na window (volané z onclick napříč moduly) ===
// Oprava: nakupSwitchTab a další volané z budouci.js/onclick musí být globální i při odlišném scope.
if(typeof cileSwitchTab==='function') window.cileSwitchTab = cileSwitchTab;
if(typeof goalDelete==='function') window.goalDelete = goalDelete;
if(typeof goalDeleteDeposit==='function') window.goalDeleteDeposit = goalDeleteDeposit;
if(typeof goalMarkDone==='function') window.goalMarkDone = goalMarkDone;
if(typeof nakupDelete==='function') window.nakupDelete = nakupDelete;
if(typeof nakupSelectCatalogItem==='function') window.nakupSelectCatalogItem = nakupSelectCatalogItem;
if(typeof nakupSetFilter==='function') window.nakupSetFilter = nakupSetFilter;
if(typeof openGoalModal==='function') window.openGoalModal = openGoalModal;
if(typeof openNakupEdit==='function') window.openNakupEdit = openNakupEdit;
if(typeof openNakupModal==='function') window.openNakupModal = openNakupModal;
if(typeof openNakupPriceHistory==='function') window.openNakupPriceHistory = openNakupPriceHistory;
if(typeof saveGoal==='function') window.saveGoal = saveGoal;
if(typeof saveGoalDeposit==='function') window.saveGoalDeposit = saveGoalDeposit;
if(typeof saveNakupItem==='function') window.saveNakupItem = saveNakupItem;
if(typeof renderNakup==='function') window.renderNakup = renderNakup;


// ══════════════════════════════════════════════════════
//  v13.24 · WIDGET NÁKUPNÍHO SEZNAMU NA PLOŠE TELEFONU (Milan: „widget, nejlépe i s odškrtáváním přímo z plochy“)
//  Widget je v Android appce FinanceFlow Inbox. Ta se do databáze hlásí svým anonymním účtem a k tvým datům
//  nemůže. Proto web zapisuje malý VÝTAH a telefon mu nechává vzkazy:
//    users/{uid}/widget/nakup = {kdy, seznamy:[{id, nazev, polozky:[{id, n, q?, k}]}]}   píše web, telefon čte
//    users/{uid}/widget/akce/{idPolozky} = {k, at, dev}                                  píše telefon, web zpracuje a smaže
//  Kdo telefon spárovaný nemá, tomu se nic nezapisuje. Skutečný seznam (S.nakupList) mění jen web.
//  Vzkaz se smaže až PO uložení seznamu do cloudu – spadne-li appka mezitím, odškrtnutí se neztratí.
// ══════════════════════════════════════════════════════
const NAKUP_WIDGET_ID = /^[\w-]{1,60}$/;
let _nwUid = null, _nwSig = '', _nwAkce = {}, _nwHotove = new Map(), _nwRef = null, _nwCekam = null, _nwOdkazHotov = false;

//  Čisté funkce (testuje tools/smoke_widget_nakup.js)
function nakupWidgetVytah(D) {
  return nakupSeznamy(D).slice(0, 20).map(x => ({ id: String(x.id), nazev: String(x.nazev || '').slice(0, 40),
    polozky: nakupVSeznamu(D.nakupList, x.id).filter(i => i && i.name && NAKUP_WIDGET_ID.test(String(i.id))).slice(0, 200)
      .map(i => ({ id: String(i.id), n: String(i.name).slice(0, 80), ...(i.qty > 1 ? { q: +i.qty } : {}), k: !!i.inCart })) }));
}
//  Použije vzkazy na seznam. Novější změna ve webu má přednost. Vrací {zmeneno, hotove: [[id, at]]}.
function nakupWidgetPouzij(L, akce) {
  let zmeneno = 0; const hotove = [];
  Object.entries(akce || {}).forEach(([id, a]) => {
    if (!a || typeof a !== 'object') { hotove.push([id, null]); return; }
    const it = (L || []).find(i => i && String(i.id) === id);
    if (it && !!it.inCart !== !!a.k && (+a.at || 0) > (+it.inCartAt || 0)) { it.inCart = !!a.k; it.inCartAt = +a.at || Date.now(); zmeneno++; }
    hotove.push([id, a.at]);
  });
  return { zmeneno, hotove };
}

function _nwMuze() {
  return !!(_nwUid && window._currentUser && window._currentUser.uid === _nwUid
    && !(typeof _isLocalMode !== 'undefined' && _isLocalMode) && typeof _dw !== 'undefined' && _dw.ready
    && !(typeof _ffOdpojeno === 'function' && _ffOdpojeno()));
}
//  Spustí se po načtení dat ze serveru (app.js _remoteApply) a po spárování telefonu.
async function nakupWidgetStart(znovu) {
  _nakupWidgetOdkaz();
  const uid = window._currentUser && window._currentUser.uid;
  if (!uid || (typeof _isLocalMode !== 'undefined' && _isLocalMode)) return;
  if (_nwUid === uid && !znovu && (!_nwRef || _splitRefs.indexOf(_nwRef) >= 0)) return;
  _nwUid = uid; _nwSig = ''; _nwAkce = {}; _nwHotove = new Map(); _nwRef = null;
  try {
    const z = await _get(_ref(_db, `users/${uid}/inboxZarizeni`));
    if (_nwUid !== uid || !z.exists()) return;                       // žádný spárovaný telefon
    const r = _ref(_db, `users/${uid}/widget/akce`);
    const cb = _onValue(r, s => { _nwAkce = (s.exists() && s.val()) || {}; _nwZpracuj(); });
    _nwRef = { ref: r, ev: 'value', cb }; _splitRefs.push(_nwRef);   // odhlášení ho odpojí s ostatními
    await nakupWidgetZapis();
  } catch (e) { if (typeof ffChyba === 'function') ffChyba(e, 'nakup:nakupWidgetStart'); }
}
function _nwZpracuj() {
  clearTimeout(_nwCekam); _nwCekam = null;
  if (!Object.keys(_nwAkce).length) return;
  //  prohlížím partnera nebo ještě nejsou data → zkusit za chvíli (save() by nic neuložil)
  if ((typeof viewingUid !== 'undefined' && viewingUid) || !_nwMuze()) { _nwCekam = setTimeout(_nwZpracuj, 5000); return; }
  const v = nakupWidgetPouzij(S.nakupList, _nwAkce);
  v.hotove.forEach(([id, at]) => _nwHotove.set(id, at));
  if (!v.zmeneno) { nakupWidgetZapis(); return; }
  save();                                                            // po uložení zavolá saveToFirebase → nakupWidgetZapis
  if (typeof curPage !== 'undefined' && curPage === 'nakup' && typeof ffRenderBezpecne === 'function') ffRenderBezpecne('widget');
}
//  Zapíše výtah (jen když se změnil) a smaže zpracované vzkazy – jedním zápisem, ať widget neproblikne.
async function nakupWidgetZapis() {
  if (!_nwRef || !_nwMuze()) return;
  const v = nakupWidgetVytah(S), sig = JSON.stringify(v), up = {}, mazu = [];
  if (sig !== _nwSig) up.nakup = { kdy: Date.now(), seznamy: v };
  _nwHotove.forEach((at, id) => { const a = _nwAkce[id]; if (!a || at == null || a.at === at) { up['akce/' + id] = null; mazu.push(id); } });
  if (!Object.keys(up).length) return;
  const predtim = _nwSig; _nwSig = sig; mazu.forEach(id => _nwHotove.delete(id));
  try { await _update(_ref(_db, `users/${_nwUid}/widget`), up); }
  catch (e) { _nwSig = predtim; if (typeof ffChyba === 'function') ffChyba(e, 'nakup:nakupWidgetZapis'); }
}
//  Klepnutí na název widgetu otevře appku rovnou na nákupním seznamu (/app?page=nakup).
function _nakupWidgetOdkaz() {
  if (_nwOdkazHotov) return; _nwOdkazHotov = true;
  try {
    const u = new URL(location.href); if (u.searchParams.get('page') !== 'nakup') return;
    u.searchParams.delete('page'); history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    setTimeout(() => showPagePremium('nakup', document.querySelector('.nav-item[onclick*="\'nakup\'"]')), 0);
  } catch (e) { if (typeof ffChyba === 'function') ffChyba(e, 'nakup:_nakupWidgetOdkaz'); }
}
Object.assign(window, { nakupWidgetVytah, nakupWidgetPouzij, nakupWidgetStart, nakupWidgetZapis });
