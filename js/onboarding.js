// FinanceFlow · v13.30 · onboarding.js · 2026-12-29
//  TODO-234: ONBOARDING KROK 1
// ══════════════════════════════════════════════════════
// Jediná stránka pro nového uživatele: jazyk, výchozí měna, typ peněženky
// (první účet ze seedData/ensureBaseData), výchozí typ platby, formát data,
// frekvence výplaty + den, dotaz na půjčku/hypotéku (odemyká S2 ve skóre –
// viz premium.js computeFinancialScore, _settings.hasDebts, ADR-... TODO-227).
//
// Vše volitelné – "Přeskočit" ukládá jen _settings.onboardingDone=true a nic
// dalšího nemění. Znovu se modal NEUKÁŽE, hodnoty lze kdykoli doladit
// v Nastavení (stejná pole, stejný _settings objekt).
//
// SKILL 31 (absence dat není informace): nespoléháme na "_settings.onboardingDone
// chybí" jako signál "je to nový uživatel" – volající (app.js/onUserSignedIn)
// nám řekne explicitně, jestli šlo o čerstvý seed (!snap.exists()), a jen TOHLE
// otevře modal. Existující uživatelé bez příznaku dostanou příznak potichu
// doplněný na pozadí, bez vyskočení dialogu.

//  v12.91 (Milan): „Nechat na později" = tabulka se ukáže znovu při dalším
//  spuštění appky (příznak onboardingLater), dokud uživatel nedá Hotovo.
//  Jen jednou za načtení stránky – onUserSignedIn může běžet víckrát.
let _onbUkazanoTedka = false;

function maybeShowOnboarding(isNewSignup) {
  if (viewingUid) return;                    // nikdy při prohlížení dat partnera
  if (typeof _settings === 'undefined' || !_settings) return;
  if (_settings.onboardingLater === true) {   // v12.91: odloženo → znovu při dalším spuštění
    if (_onbUkazanoTedka) return;
    _onbUkazanoTedka = true;
    openOnboardingModal();
    return;
  }
  if (_settings.onboardingDone) return;       // už řešeno (dokončeno)
  if (!isNewSignup) {
    // Existující uživatel, u kterého příznak jen ještě nikdy nevznikl (appka
    // ho zavedla až teď) – NENÍ to nový uživatel, modal se neukazuje.
    _settings.onboardingDone = true;
    _persistOnboardingSettings();
    return;
  }
  openOnboardingModal();
}

function openOnboardingModal() {
  _onbUkazanoTedka = true;   // v12.91: odložená tabulka se v tomtéž načtení stránky znovu sama neotevře
  renderOnboardingModal();
  const m = document.getElementById('modalOnboarding');
  if (m) m.classList.add('open');
}

function renderOnboardingModal() {
  const el = document.getElementById('modalOnboardingBody'); if (!el) return;
  const w = (Array.isArray(S.wallets) && S.wallets.length) ? S.wallets[0] : null;

  el.innerHTML = `
    <div style="font-size:.84rem;color:var(--text2);line-height:1.55;margin-bottom:16px">Pár rychlých otázek, ať se aplikace od začátku chová podle tebe. Všechno můžeš kdykoli změnit v Nastavení.</div>

    <div class="frow">
      <div class="fg"><label>🌍 Jazyk</label>
        <select class="fs" id="onbLang" onchange="onbJazykNahled(this.value)">
          <option value="cs" ${(_settings?.lang||'cs')==='cs'?'selected':''}>🇨🇿 Čeština</option>
          <option value="en" ${_settings?.lang==='en'?'selected':''}>🇬🇧 English</option>
        </select>
        <div style="font-size:.7rem;color:var(--text3);margin-top:4px;line-height:1.4">Jazyk se přepne hned. Ostatní volby uloží až Hotovo.</div>
      </div>
      <div class="fg"><label>💱 Výchozí měna</label>
        <select class="fs" id="onbCurrency">
          <option value="CZK" ${(_settings?.currency||'CZK')==='CZK'?'selected':''}>🇨🇿 CZK – Koruna</option>
          <option value="EUR" ${_settings?.currency==='EUR'?'selected':''}>🇪🇺 EUR – Euro</option>
          <option value="USD" ${_settings?.currency==='USD'?'selected':''}>🇺🇸 USD – Dolar</option>
          <option value="GBP" ${_settings?.currency==='GBP'?'selected':''}>🇬🇧 GBP – Libra</option>
          <option value="PLN" ${_settings?.currency==='PLN'?'selected':''}>🇵🇱 PLN – Zlotý</option>
        </select>
      </div>
    </div>

    ${w ? `
    <div class="frow">
      <div class="fg"><label>👛 Typ tvého účtu</label>
        <select class="fs" id="onbWalletType">
          <option value="cash" ${w.type==='cash'?'selected':''}>💵 Hotovost</option>
          <option value="account" ${(!w.type||w.type==='account')?'selected':''}>🏦 Běžný účet</option>
          <option value="savings" ${w.type==='savings'?'selected':''}>🐷 Spořicí účet</option>
          <option value="investment" ${w.type==='investment'?'selected':''}>📈 Investice</option>
          <option value="card" ${w.type==='card'?'selected':''}>💳 Kreditní karta</option>
          <option value="other" ${w.type==='other'?'selected':''}>📦 Jiné</option>
        </select>
      </div>
      <div class="fg"><label>Název účtu</label>
        <input class="fi" id="onbWalletName" placeholder="např. Běžný účet" value="${(w.name||'').replace(/"/g,'&quot;')}">
      </div>
    </div>` : ''}

    <div class="frow">
      <div class="fg"><label>💳 Výchozí typ platby</label>
        <select class="fs" id="onbPayType">
          <option value="" ${!_settings?.defPayType?'selected':''}>– žádný –</option>
          ${((typeof getPayTypes==='function')?getPayTypes():[]).map(t=>`<option value="${t.id}" ${_settings?.defPayType===t.id?'selected':''}>${t.icon||'💳'} ${t.name}</option>`).join('')}
        </select>
      </div>
      <div class="fg"><label>📅 Formát data</label>
        <select class="fs" id="onbDateFmt">
          <option value="cs"  ${(_settings?.dateFmt||'cs')==='cs'?'selected':''}>DD.MM.YYYY (česky)</option>
          <option value="iso" ${_settings?.dateFmt==='iso'?'selected':''}>YYYY-MM-DD (ISO)</option>
          <option value="us"  ${_settings?.dateFmt==='us'?'selected':''}>MM/DD/YYYY (US)</option>
        </select>
      </div>
    </div>

    <div class="frow">
      <div class="fg"><label>🔁 Frekvence výplaty</label>
        <select class="fs" id="onbPayFreq">
          <option value="monthly"   ${(!_settings?.payFreq||_settings?.payFreq==='monthly')?'selected':''}>📅 Měsíčně</option>
          <option value="biweekly"  ${_settings?.payFreq==='biweekly'?'selected':''}>📆 Každých 14 dní</option>
          <option value="weekly"    ${_settings?.payFreq==='weekly'?'selected':''}>🗓️ Týdně</option>
          <option value="semimonthly" ${_settings?.payFreq==='semimonthly'?'selected':''}>🔂 2× měsíčně</option>
          <option value="irregular" ${_settings?.payFreq==='irregular'?'selected':''}>🎲 Nepravidelně</option>
        </select>
      </div>
      <div class="fg"><label>📆 Den výplaty</label>
        <select class="fs" id="onbFirstDay">
          <option value="0" ${!(_settings?.firstDay>0)?'selected':''}>🤖 Automaticky</option>
          ${Array.from({length:31},(_,i)=>i+1).map(d=>`<option value="${d}" ${(_settings?.firstDay||0)==d?'selected':''}>${d}. den v měsíci${d>28?' (v kratším měsíci poslední)':''}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="fg">
      <label>🏦 Máš aktivní půjčku nebo hypotéku?</label>
      <div style="font-size:.72rem;color:var(--text3);margin-bottom:6px;line-height:1.5">
        Ovlivňuje jen to, jestli Finanční skóre umí spočítat zadluženost –
        aplikace to jinak nikde nehodnotí.
      </div>
      <div class="type-toggle" style="grid-template-columns:1fr 1fr 1fr">
        <div class="tt" id="onbDebtYes" onclick="onbSetHasDebts('true')">Ano</div>
        <div class="tt" id="onbDebtNo" onclick="onbSetHasDebts('false')">Ne</div>
        <div class="tt" id="onbDebtUnknown" onclick="onbSetHasDebts('')">Zatím nevím</div>
      </div>
      <input type="hidden" id="onbHasDebts" value="${_settings?.hasDebts===false?'false':(_settings?.hasDebts===true?'true':'')}">
    </div>
  `;
  // Obarvit už zvolenou možnost dluhu (hodnota už je v hidden poli z výše)
  onbSetHasDebts(document.getElementById('onbHasDebts').value);
}

//  v12.91: výběr jazyka se projeví hned (i v téhle tabulce), ať uživatel vidí,
//  co volí. Uloží se i při „Nechat na později" – jazyk je jediná volba, kterou
//  člověk vidí okamžitě, a vracet ho zpátky by mátlo.
function onbJazykNahled(lang) {
  if (!_settings) return;
  _settings.lang = (lang === 'en') ? 'en' : 'cs';
  if (typeof applyLanguage === 'function') applyLanguage();
}

function onbSetHasDebts(val) {
  const hid = document.getElementById('onbHasDebts');
  if (hid) hid.value = val;
  ['onbDebtYes', 'onbDebtNo', 'onbDebtUnknown'].forEach(id => {
    const e = document.getElementById(id); if (e) e.classList.remove('sel-transfer');
  });
  const map = { 'true': 'onbDebtYes', 'false': 'onbDebtNo', '': 'onbDebtUnknown' };
  const target = document.getElementById(map[val]);
  if (target) target.classList.add('sel-transfer');
}

function onboardingSave() {
  _settings.lang = document.getElementById('onbLang')?.value || 'cs';
  _settings.currency = document.getElementById('onbCurrency')?.value || 'CZK';
  _settings.defPayType = document.getElementById('onbPayType')?.value || '';
  _settings.dateFmt = document.getElementById('onbDateFmt')?.value || 'cs';
  _settings.payFreq = document.getElementById('onbPayFreq')?.value || 'monthly';
  _settings.firstDay = parseInt(document.getElementById('onbFirstDay')?.value) || 0;

  const hd = document.getElementById('onbHasDebts')?.value;
  if (hd === 'true') _settings.hasDebts = true;
  else if (hd === 'false') _settings.hasDebts = false;
  // "Zatím nevím" → hd==='' → necháme _settings.hasDebts nedotčené (appka
  // nesmí předstírat, že ví – TODO-227 gating v premium.js na tom stojí).

  // První peněženka: typ + volitelný název (jen pokud existuje – vždy díky ensureBaseData/FIX-264)
  if (Array.isArray(S.wallets) && S.wallets.length) {
    const wt = document.getElementById('onbWalletType')?.value;
    const wn = document.getElementById('onbWalletName')?.value?.trim();
    if (wt) S.wallets[0].type = wt;
    if (wn) S.wallets[0].name = wn;
    S.wallets[0].currency = _settings.currency || S.wallets[0].currency || 'CZK';
  }

  _settings.onboardingDone = true;
  _settings.onboardingSkipped = false;      // TODO-236: vyplněno → z checklistu zmizí
  _settings.onboardingLater = false;        // v12.91: Hotovo → už se sama neukáže
  _persistOnboardingSettings();
  if (typeof save === 'function') save();   // uloží změněnou peněženku (Firebase/local)
  if (typeof applyLanguage === 'function') applyLanguage();
  closeModal('modalOnboarding');
  if (typeof showToast === 'function') showToast(_settings.lang === 'en' ? '✅ Done – you can change it anytime in Settings' : '✅ Nastaveno – kdykoli to změníš v Nastavení');
  if (typeof renderPage === 'function') renderPage();
}

function onboardingSkip() {
  // TODO-236 (S21, Milan): přeskočené nastavení nesmí zmizet beze stopy.
  //   `onboardingSkipped` ho drží v checklistu na Přehledu.
  // v12.91 (Milan): „Nechat na později" → tabulka se ukáže znovu při dalším
  //   spuštění appky (onboardingLater), dokud uživatel nedá Hotovo.
  //   Volby se neukládají – kromě jazyka, který se přepnul hned (onbJazykNahled).
  _settings.onboardingDone = false;
  _settings.onboardingSkipped = true;
  _settings.onboardingLater = true;
  _persistOnboardingSettings();
  closeModal('modalOnboarding');
  if (typeof showToast === 'function') showToast(_settings.lang === 'en' ? 'Shows again next time you open the app' : 'Ukáže se znovu při dalším spuštění aplikace');
  if (typeof renderPage === 'function') renderPage();   // ať se krok v checklistu objeví hned
}

function _persistOnboardingSettings() {
  if (window._currentUser && !_isLocalMode) {
    _set(_ref(_db, `users/${window._currentUser.uid}/settings`), _settings)
      .catch(e => console.error('Onboarding settings save error:', e));
  } else if (_isLocalMode) {
    try { localStorage.setItem('ff_v43_settings', JSON.stringify(_settings)); } catch (e) {}
  }
}

// Dočasná pomůcka pro ruční test (S20): existující účet uvidí modal automaticky
// jen jako opravdu nový uživatel (ADR-116) – jinak ho nezobrazí NIKDY, ani po
// smazání _settings.onboardingDone. Pro náhled na vlastním účtu otevři konzoli
// prohlížeče (F12 → Konzole) a napiš: previewOnboarding()
window.previewOnboarding = openOnboardingModal;
// TODO-236: checklist na Přehledu otevírá tentýž modal (openOnboardingModal
//   nemá guard na onboardingDone – ten je jen v maybeShowOnboarding).
window.openOnboardingModal = openOnboardingModal;


// ══════════════════════════════════════════════════════
//  v13.27 (TODO-421, audit A9; návrh schválen Milanem 17.–18. 12.): 🌱 CESTA NOVÁČKA + „SBÍRÁM DATA“
//  cesta: Dashboard → pruh nahoře · menu Přehled → 🌱 Cesta nováčka (prvních 3 ukončených měsíců) · 🧭 Průvodce → 🌱
//  Štítek „🌱 Sbírám data · 2 ze 3“: Dashboard → Finanční skóre, Měsíční report (nahoře a oddíl 8 Finanční zdraví).
//  Pravidlo: svítí, dokud nejsou data za 3 UKONČENÉ měsíce, pak zmizí sám. Kdo má data delší dobu, nic z toho nevidí.
// ══════════════════════════════════════════════════════
const NOVACEK_MESICU = 3;
const _ncM = ['Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čvn', 'Čvc', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'];
const _ncSkl = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;

//  Stav sběru dat. Měsíc se počítá, když má aspoň jeden skutečný příjem nebo výdaj (přesun ani vyrovnání ne);
//  rozdělená účtenka je jeden zápis (počítá se celek, části ne).
function novacekStav(D, dnes) {
  const d = dnes || new Date(), ted = d.getFullYear() * 12 + d.getMonth(), ma = new Set(); let zapisu = 0;
  ((D && D.transactions) || []).forEach(t => {
    if (!t || !t.date || (t.splitId && !t.splitParent) || t.isBalancing || (t.type !== 'income' && t.type !== 'expense')) return;
    if (typeof isTransferTx === 'function' && isTransferTx(t)) return;
    const ym = +String(t.date).slice(0, 4) * 12 + (+String(t.date).slice(5, 7) - 1);
    if (ym > ted || !(ym > 0)) return;
    ma.add(ym); zapisu++;
  });
  const hotove = [...ma].filter(x => x < ted).length, prvni = ma.size ? Math.min(...ma) : ted;
  const kon = ted + Math.max(0, NOVACEK_MESICU - hotove - 1);        // měsíc, jehož koncem bude data za 3 měsíce
  const konec = new Date(Math.floor(kon / 12), kon % 12 + 1, 0);
  const od = Math.max(prvni, ted - 5);
  return { mesicu: hotove, zapisu, sbira: hotove < NOVACEK_MESICU, konec,
    zbyva: Math.max(0, Math.round((new Date(konec.getFullYear(), konec.getMonth(), konec.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000)),
    osa: Array.from({ length: 6 }, (_, i) => { const x = od + i; return { nazev: _ncM[x % 12], stav: x === ted ? 'bezi' : x > ted ? 'bude' : ma.has(x) ? 'ma' : 'nic' }; }) };
}
//  Štítek ke kartám; '' = dat je dost (nebo prohlížím partnera).
function novacekStitek(D, dnes) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return '';
  const s = novacekStav(D || getData(), dnes); if (!s.sbira) return '';
  return `<button onclick="event.stopPropagation();showPage('cesta')" title="Zatím předběžné – klepnutím zjistíš, co dál" style="font:inherit;font-size:.68rem;font-weight:700;letter-spacing:0;text-transform:none;color:#86efac;background:rgba(74,222,128,.12);border:1px solid rgba(74,222,128,.35);border-radius:20px;padding:4px 9px;white-space:nowrap;cursor:pointer;vertical-align:middle">🌱 Sbírám data · ${s.mesicu} ze ${NOVACEK_MESICU}</button>`;
}
function novacekReportHTML(dnes) {
  const D = getData(), st = novacekStitek(D, dnes); if (!st) return '';
  const n = novacekStav(D, dnes).mesicu;
  return `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;font-size:.76rem;color:#d3d8e8;line-height:1.5">${st}<span style="flex:1;min-width:200px">${n
    ? `Průměry a limity počítám z ${n} ${_ncSkl(n, 'ukončeného měsíce', 'ukončených měsíců', 'ukončených měsíců')}. Od třetího budou čísla plná.`
    : 'Tohle je tvůj první měsíc, čísla jsou zatím předběžná. Základ příjmu beru z toho, co už opravdu přišlo.'}</span></div>`;
}

//  6 kroků cesty. Odškrtávají se samy podle dat.
function novacekKroky(D, dnes) {
  const st = novacekStav(D, dnes), W = D.wallets || [], T = st.zapisu, R = (D.receipts || []).length;
  const kat = D.categories || [], hl = kat.filter(c => c && c.hlavniPrijem && (c.type === 'income' || c.type === 'both'));
  const limitu = kat.filter(c => c && (c.type === 'expense' || c.type === 'both') && (c.healthPct > 0 || c.healthAmt > 0)).length;
  const kand = hl.length ? null : novacekHlavniKandidat(D);
  const kd = `${st.konec.getDate()}. ${st.konec.getMonth() + 1}.`;
  return [
    { id: 'penezenky', nazev: 'Peněženky a počáteční zůstatek', navod: 'penezenky', done: W.some(w => w && (w.balanceDate || (+w.balance || 0) !== 0)),
      hotovo: `${W.length} ${_ncSkl(W.length, 'peněženka', 'peněženky', 'peněženek')}`, sub: 'bez zůstatku aplikace neví, kolik máš', tl: 'Nastavit zůstatek', go: "showPage('penezenky')" },
    { id: 'zapis', nazev: 'První transakce', navod: 'zapis', done: T > 0, hotovo: `${T} ${_ncSkl(T, 'zápis', 'zápisy', 'zápisů')}`,
      sub: 'ručně, z účtenky nebo importem výpisu', tl: 'Zapsat', go: "showPage('transakce')" },
    { id: 'hlavni', nazev: '⭐ Hlavní příjem označený', navod: 'vyplata', done: hl.length > 0, hotovo: `${hl.map(c => c.name).join(', ')} – z ní se počítá cyklus Do výplaty`,
      sub: 'aplikace pak pozná výplatu od ostatních příjmů', tl: kand ? `⭐ Označit „${kand.name}“` : 'Otevřít kategorie', go: kand ? `novacekOznacHlavni('${kand.id}')` : "showPage('kategorie')" },
    { id: 'limity', nazev: 'Limity kategorií', navod: 'kategorie', done: limitu >= 3, hotovo: `${limitu} kategorií s limitem`,
      sub: st.mesicu ? (st.mesicu === 1 ? 'doporučím je podle tvého ukončeného měsíce' : `doporučím je podle tvých ${Math.min(3, st.mesicu)} měsíců`) : 'doporučím je podle toho, co už máš zapsané', tl: 'Nastavit limity', go: 'openAutoLimitsModal()' },
    { id: 'uctenka', nazev: 'První naskenovaná účtenka', navod: 'uctenka', done: R > 0, hotovo: `${R} ${_ncSkl(R, 'účtenka', 'účtenky', 'účtenek')}`,
      sub: 'odemkne Analýzu účtenek a osobní inflaci', tl: 'Naskenovat', go: "showPage('uctenky')" },
    { id: 'mesice', nazev: '3 ukončené měsíce', ceka: true, done: !st.sbira, hotovo: 'průměry a skóre už nejsou předběžné',
      sub: `${kd} · ${st.zbyva === 0 ? 'dnes' : `zbývá ${st.zbyva} ${_ncSkl(st.zbyva, 'den', 'dny', 'dní')}`}` },
  ];
}
//  Příjmová kategorie, do které zatím přišlo nejvíc peněz
function novacekHlavniKandidat(D) {
  const s = {}; (D.transactions || []).forEach(t => { if (t && t.type === 'income' && !t.splitParent && !t.isBalancing && !(typeof isTransferTx === 'function' && isTransferTx(t))) { const k = t.catId || t.category; s[k] = (s[k] || 0) + (typeof txCZK === 'function' ? txCZK(t, D) : t.amount || 0); } });
  return (D.categories || []).filter(c => c && s[c.id] > 0 && (c.type === 'income' || c.type === 'both') && /^[\w-]+$/.test(c.id)).sort((a, b) => s[b.id] - s[a.id])[0] || null;
}
function novacekOznacHlavni(id) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  const c = (S.categories || []).find(x => x && x.id === id); if (!c) return;
  c.hlavniPrijem = true; save();
  if (typeof showToast === 'function') showToast('⭐ „' + c.name + '“ je tvůj hlavní příjem. Změníš to v Kategoriích.');
  if (typeof renderPage === 'function') renderPage();
}

//  Doladění – zbylé úkoly z dřívější karty 🚀 Začínáme
function novacekDoladeni(D) {
  const st = (typeof _settings !== 'undefined' && _settings) ? _settings : {}, kat = D.categories || [];
  const pouzite = new Set((D.transactions || []).filter(t => t && t.type === 'income').map(t => t.catId || t.category));
  const bez = kat.filter(c => c && (c.type === 'income' || c.type === 'both') && pouzite.has(c.id) && c.stable === undefined && (c.stabilityWeight === undefined || c.stabilityWeight === null));
  //  v13.28 (TODO-414): výchozí charakter je předvyplněný → úkol zůstává jen kvůli vlastním kategoriím bez něj
  const pouziteV = new Set((D.transactions || []).filter(t => t && t.type === 'expense' && !t.splitParent).map(t => t.catId || t.category));
  const bezCh = kat.filter(c => c && (c.type === 'expense' || c.type === 'both') && pouziteV.has(c.id) && !(typeof catCharakter === 'function' ? catCharakter(c).c : c.expenseChar));
  return [
    { icon: '👋', nazev: 'Dokonči úvodní nastavení', sub: 'jazyk, měna, formát data, frekvence výplaty', done: st.onboardingSkipped !== true, go: 'openOnboardingModal()' },
    { icon: '🔄', nazev: 'Přidej pravidelné platby', sub: 'nájem, telefon, předplatné – zapíšou se samy v den splatnosti', done: (D.sablony || []).length > 0, go: "showPage('sablony')", navod: 'sablony' },
    { icon: '📆', nazev: 'Nastav den výplaty', sub: 'počítá se z něj, kolik máš na den do výplaty', done: (parseInt(st.firstDay) || 0) > 0 || (typeof radarDetectPaydayDay === 'function' && !!radarDetectPaydayDay(D)), go: "showPage('nastaveni')", navod: 'vyplata' },
    { icon: '🛡️', nazev: 'Urči nedotknutelnou rezervu', sub: 'denní limit ji nepustí k utracení', done: (parseInt(st.minReserve) || 0) > 0, go: "showPage('nastaveni')", navod: 'vyplata' },
    { icon: '🏦', nazev: 'Řekni, jestli máš půjčku nebo hypotéku', sub: 'bez toho skóre nezná zadluženost a vynechá ji', done: (D.debts || []).length > 0 || st.hasDebts === false || st.hasDebts === true, go: 'openOnboardingModal()', navod: 'pujcky' },
    { icon: '🏷️', nazev: 'Zkontroluj charakter výdajů u kategorií', sub: bezCh.length ? `chybí u „${bezCh.slice(0, 2).map(c => c.name).join('“, „')}“ – ostatní jsou předvyplněné` : 'fixní nebo variabilní – běžné kategorie jsou předvyplněné', done: bezCh.length === 0, go: "showPage('kategorie')", navod: 'kategorie' },
    { icon: '💼', nazev: 'Nastav stabilitu u příjmových kategorií', sub: bez.length ? `chybí u „${bez.slice(0, 2).map(c => c.name).join('“, „')}“ – Příští měsíc neví, jestli s tím příjmem počítat` : 'podle ní Příští měsíc pozná, s jakým příjmem počítat', done: bez.length === 0, go: "showPage('kategorie')" },
    { icon: '👨‍👩‍👧', nazev: 'Vyplň složení domácnosti', sub: 'pro srovnání s průměry ČSÚ', done: (parseInt(st.household_adults) || 0) > 0, go: "showPage('nastaveni')" },
  ];
}

const _ncPruh = pct => `<div style="height:6px;background:var(--surface3);border-radius:3px;margin-top:7px;overflow:hidden"><div style="width:${pct}%;height:100%;background:#4ade80"></div></div>`;
//  Pruh na Dashboardu: zmizí po 6 krocích nebo po ✕ (stejný klíč jako dřívější karta – kdo ji skryl, má klid)
function novacekPruhHTML(D, dnes) {
  let skryto = false; try { skryto = localStorage.getItem('ff_onboardHide2') === '1'; } catch (e) {}
  if (skryto || (typeof viewingUid !== 'undefined' && viewingUid)) return '';
  const k = novacekKroky(D, dnes), n = k.filter(x => x.done).length; if (n === k.length) return '';
  const dal = k.find(x => !x.done);
  return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:14px;background:rgba(74,222,128,.07);border:1px solid rgba(74,222,128,.35);border-radius:14px;padding:4px 4px 4px 14px">
    <button onclick="showPage('cesta')" style="font:inherit;flex:1;min-width:0;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:none;border:none;color:var(--text);text-align:left;padding:8px 0;cursor:pointer">
      <span style="flex:1;min-width:180px"><span style="font-weight:700;font-size:.86rem">🌱 Cesta nováčka · krok ${n + 1} ze ${k.length}</span>${_ncPruh(Math.round(n / k.length * 100))}
        <span style="display:block;font-size:.74rem;color:#d3d8e8;margin-top:6px">Další: ${escHtml(dal.nazev)}${dal.ceka ? ' (' + dal.sub + ')' : ''}</span></span>
      <span style="font-size:.8rem;font-weight:700;color:#4ade80;white-space:nowrap">Pokračovat →</span></button>
    <button onclick="dismissOnboarding()" aria-label="Skrýt Cestu nováčka z Dashboardu" title="Skrýt (najdeš ji v 🧭 Průvodci)" style="font:inherit;width:40px;height:44px;background:none;border:none;color:#a8aec8;font-size:1rem;cursor:pointer">✕</button></div>`;
}
function novacekMenu() {
  const n = document.getElementById('navCesta'); if (!n) return;
  const partner = typeof viewingUid !== 'undefined' && viewingUid;
  n.style.display = (!partner && novacekStav(typeof S !== 'undefined' ? S : getData()).sbira) ? '' : 'none';
}

//  Co už appka z tvých dat umí. Hranice odpovídají tomu, jak se karty opravdu počítají (Obraz potřebuje dvě okna
//  po 2 měsících → první výsledek ve 4. měsíci zápisů).
function novacekUmi(st) {
  const n = st.mesicu, m = n + 1, ok = t => ({ t: '✓ ' + t, b: '#4ade80' }), sbira = { t: '🌱 předběžně', b: '#86efac' }, od = t => ({ t, b: '#c9cede' });
  return [
    { n: '📋 Měsíční report, Transakce, Kalendář', s: st.zapisu ? ok('hned') : od('po 1. zápisu') },
    { n: '💸 Do výplaty, Rychlá kontrola', s: st.zapisu ? ok('1. měsíc') : od('po 1. zápisu') },
    { n: '🏆 Skóre, ❤️ Finanční zdraví', s: !st.zapisu ? od('po 1. zápisu') : st.sbira ? sbira : ok('plné') },
    { n: '🔮 Predikce, nárůst proti průměru', s: st.sbira ? od('od 3 měsíců') : ok('plné') },
    { n: '🧭 Finanční obraz (trend)', s: m >= 4 ? ok('od 4. měsíce') : od('od 4. měsíce') },
  ];
}

function renderCesta(dnes) {
  const el = document.getElementById('cestaContent'); if (!el) return;
  const D = getData(), st = novacekStav(D, dnes), kr = novacekKroky(D, dnes), hot = kr.filter(x => x.done).length, dalsi = kr.find(x => !x.done);
  const cizi = typeof viewingUid !== 'undefined' && viewingUid;
  const nadpis = t => `<div style="font-size:.7rem;font-weight:700;letter-spacing:.06em;color:#c9cede;margin:6px 4px 0">${t}</div>`;
  const karta = o => `<div class="card" style="margin:0"><div class="card-body" style="padding:4px 14px">${o}</div></div>`;
  const cara = i => i ? 'border-top:1px solid var(--border);' : '';
  const navod = k => k && typeof pruvodceKapitola === 'function' ? `<button onclick="pruvodceKapitola('${k}')" style="font:inherit;font-size:.74rem;background:none;border:1px solid rgba(96,165,250,.45);border-radius:9px;color:#93c5fd;padding:8px 11px;cursor:pointer">📖 Návod</button>` : '';
  const krok = (x, i) => `<div style="display:flex;gap:10px;padding:11px 0;${cara(i)}">
      <span aria-hidden="true" style="font-size:.95rem;width:18px;text-align:center;color:${x.done ? '#4ade80' : x === dalsi ? '#fbbf24' : '#8b93ad'}">${x.done ? '✓' : x === dalsi ? '●' : '○'}</span>
      <div style="flex:1;min-width:0"><div style="font-size:.84rem;font-weight:600">${escHtml(x.nazev)}<span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"> ${x.done ? '– hotovo' : '– zbývá'}</span></div>
        <div style="font-size:.74rem;color:#c9cede;line-height:1.45;margin-top:2px">${escHtml(x.done ? x.hotovo : x.sub)}</div>
        ${x.done || x.ceka || cizi ? '' : `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px"><button onclick="${escHtml(x.go)}" style="font:inherit;font-size:.78rem;font-weight:700;border-radius:9px;padding:8px 13px;cursor:pointer;${x === dalsi ? 'color:#0f1117;background:#4ade80;border:1px solid #4ade80' : 'color:var(--text);background:var(--surface2);border:1px solid var(--border2)'}">${escHtml(x.tl)}</button>${navod(x.navod)}</div>`}</div></div>`;
  const dol = novacekDoladeni(D), zb = dol.filter(x => !x.done), hd = dol.filter(x => x.done);
  const dolR = (x, i) => `<div style="display:flex;gap:10px;align-items:center;padding:10px 0;${cara(i)}"><span aria-hidden="true" style="width:20px;text-align:center">${x.done ? '✅' : x.icon}</span>
      <div style="flex:1;min-width:0"><div style="font-size:.82rem;font-weight:600">${escHtml(x.nazev)}</div>${x.done ? '' : `<div style="font-size:.72rem;color:#c9cede;line-height:1.45">${escHtml(x.sub)}</div>`}</div>
      ${x.done || cizi ? '' : `<button onclick="${escHtml(x.go)}" aria-label="${escHtml('Otevřít: ' + x.nazev)}" style="font:inherit;font-size:.76rem;font-weight:600;background:var(--surface2);border:1px solid var(--border2);border-radius:9px;color:var(--text);padding:8px 11px;cursor:pointer;white-space:nowrap">Otevřít ›</button>`}</div>`;
  const barva = { ma: '#4ade80', bezi: '#2f6b47', bude: 'var(--surface3)', nic: '#4b3a2a' };
  el.innerHTML = `<div style="max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:12px">
    ${st.sbira ? '' : `<div style="font-size:.84rem;line-height:1.55;color:#d3d8e8;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.35);border-radius:12px;padding:11px 14px">✅ Dat už je dost. Průměry, limity i skóre počítám z plných 3 měsíců a štítek „Sbírám data“ se neukazuje.</div>`}
    <div class="card" style="margin:0"><div class="card-body">
      <div style="font-size:.78rem;font-weight:700;color:#c9cede">Sběr dat</div>
      <div style="display:flex;align-items:baseline;gap:8px;margin-top:4px;flex-wrap:wrap"><span style="font-family:Syne,sans-serif;font-weight:800;font-size:1.8rem;color:#4ade80">${st.mesicu}</span>
        <span style="font-size:.82rem;color:#d3d8e8">${_ncSkl(st.mesicu, 'ukončený měsíc', 'ukončené měsíce', 'ukončených měsíců')}${st.sbira ? ` ze ${NOVACEK_MESICU}` : ''} · ${st.zapisu} ${_ncSkl(st.zapisu, 'transakce', 'transakce', 'transakcí')}</span></div>
      <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:10px">${st.osa.map(o => `<div><div style="height:8px;border-radius:4px;background:${barva[o.stav]}"></div><div style="font-size:.66rem;color:${o.stav === 'bude' ? '#8b93ad' : '#c9cede'};margin-top:4px;text-align:center">${o.nazev}${o.stav === 'bezi' ? ' · běží' : ''}</div></div>`).join('')}</div>
      ${st.sbira ? `<div style="font-size:.76rem;color:#d3d8e8;line-height:1.5;margin-top:10px">Do té doby jsou průměry, limity a skóre předběžné: počítám je jen z měsíců, které už mají data. Plné budou ${st.konec.getDate()}. ${st.konec.getMonth() + 1}.</div>` : ''}
    </div></div>
    ${nadpis(`KROKY · ${hot} ZE ${kr.length}`)}${karta(kr.map(krok).join(''))}
    ${nadpis('CO UŽ APPKA Z TVÝCH DAT UMÍ')}${karta(novacekUmi(st).map((x, i) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;font-size:.82rem;${cara(i)}"><span style="min-width:0">${x.n}</span><span style="color:${x.s.b};font-weight:700;white-space:nowrap;font-size:.78rem">${x.s.t}</span></div>`).join(''))}
    ${nadpis('DOLADĚNÍ · AŽ BUDE CHVÍLE')}${karta((zb.length ? zb.map(dolR).join('') : '<div style="font-size:.82rem;color:#d3d8e8;padding:10px 0">Všechno je nastavené. 👍</div>') + (hd.length ? `<details style="border-top:1px solid var(--border)"><summary style="font-size:.76rem;color:#c9cede;padding:11px 0;cursor:pointer">✅ Hotovo (${hd.length})</summary>${hd.map(dolR).join('')}</details>` : ''))}
    <button onclick="pruvodceKapitola(null)" style="font:inherit;background:none;border:none;color:#93c5fd;font-size:.84rem;font-weight:600;cursor:pointer;padding:10px 0;text-align:left">🧭 Celý průvodce aplikací →</button>
  </div>`;
}
Object.assign(window, { novacekStav, novacekStitek, novacekReportHTML, novacekKroky, novacekOznacHlavni, novacekPruhHTML, novacekMenu, renderCesta });
