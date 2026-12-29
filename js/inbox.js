// FinanceFlow · v13.30 · inbox.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  S27 (Milan): 📲 FINANCEFLOW INBOX – NOTIFIKACE Z BANKY Z TELEFONU
//  cesta: Import z banky (BETA) → 📲 Telefon
//
//  Nativní Android appka „FinanceFlow Inbox“ (samostatné repo bcmilda/financeflow-inbox, ADR-232) čte notifikace
//  VYBRANÝCH bankovních aplikací a jejich TEXT posílá do users/{uid}/inbox. Rozpoznání (částka,
//  obchodník, banka) dělá tady web stávajícím parserem parseBankNotification (sms-import.js) – oprava
//  parseru tak nepotřebuje novou verzi appky.
//
//  Nic se nezapisuje samo: položka čeká v 📥 Doručené, dokud ji nepotvrdíš (transakce), nespojíš
//  s naskenovanou účtenkou, nebo nezahodíš. „Sken převezme“ (Milan): účtenka je podrobnější – když
//  k platbě existuje účtenka se stejnou částkou (± 1 Kč) a datem (± 2 dny), nabídne se spojení a
//  nová transakce nevznikne; když účtenka přibude až po transakci z notifikace, účtenka ji převezme.
//
//  Uzly: users/{uid}/inbox/{id} = {dev, app, pkg, title, text, postedAt, stav?, txId?}
//        users/{uid}/inboxZarizeni/{devUid} = {name, kdy} · inboxLinks/{devUid} = {uid, code, kdy}
//        inboxPairing/{code} = {devUid, name, created} (zakládá telefon). Pravidla DB v11.89.
// ══════════════════════════════════════════════════════
const _INBOX_DB = 'https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app';
let _inbox = null, _inboxZar = null, _inboxNacitam = false;
const INBOX_UCTENKA_KC = 1, INBOX_UCTENKA_DNI = 2;
//  S27 (v11.91): stálý odkaz na nejnovější APK – GitHub Actions v repu financeflow-inbox ho po každé
//  změně vydá znovu pod stejným jménem (release „nejnovejsi“), takže se odkaz v appce nemění.
const INBOX_APK_URL = 'https://github.com/bcmilda/financeflow-inbox/releases/download/nejnovejsi/financeflow-inbox.apk';
function _inboxStahnoutHTML(zar) {
  //  v12.92 (Google Play): appka z Play nesmí nabízet instalaci jiné appky mimo Play (odkaz na APK
  //  a návod obejít Play Protect). V ní jen text bez odkazu; propojení už nainstalovaného telefonu
  //  funguje dál. Na webu beze změny. isPlayApp() viz premium.js (stejně jako nákup Premium).
  if (typeof isPlayApp === 'function' && isPlayApp()) {
    return `<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:var(--surface2);border:1px dashed var(--border2);font-size:.76rem;color:#c2c7da;line-height:1.55">
      📲 <b>FinanceFlow Inbox</b> (zápis plateb z notifikací banky) připravujeme pro Google Play.
      Máš-li ho už v telefonu, propoj ho kódem níže.</div>`;
  }
  const kroky = `<ol style="margin:6px 0 0 18px;padding:0;font-size:.74rem;color:#c2c7da;line-height:1.6">
      <li>Odkaz otevři <b>v telefonu</b> (Android) a stažený soubor otevři. Android se zeptá na povolení „Instalovat neznámé aplikace“ pro prohlížeč – povol ho. Google Play Protect může varovat, protože aplikace není z obchodu: zvol „Přesto nainstalovat“.</li>
      <li>V aplikaci <b>Přístup k oznámením</b> přečti upozornění, dej „Souhlasím“ a v nastavení Androidu zapni FinanceFlow Inbox.</li>
      <li>V aplikaci klepni na <b>Propojit s FinanceFlow</b> – ukáže 8místný kód. Opiš ho sem do pole níže a dej 🔗 Propojit telefon.</li>
      <li>V aplikaci zaškrtni svou <b>bankovní aplikaci</b>.</li>
      <li>Do 📥 Doručených přijde „1,00 Kč TESTOVACI PLATBA“ – tu zahoď a počkej na skutečnou platbu kartou.</li>
      <li>🛒 Chceš <b>nákupní seznam na ploše</b>? V aplikaci v bodě 5 klepni na „Přidat widget na plochu“. Položky odškrtneš přímo na ploše.</li></ol>`;
  return `<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:var(--surface2);border:1px solid var(--border2)">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <a class="btn btn-sm btn-primary" href="${INBOX_APK_URL}" target="_blank" rel="noopener" download style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">
          <img src="icons/icon-192.png" alt="" width="24" height="24" style="border-radius:6px;flex-shrink:0" onerror="this.remove()">
          <span>⬇️ Stáhnout <b>FinanceFlow Inbox</b> pro Android</span></a>
        <span style="font-size:.7rem;color:#a8aec8">jen Android · APK mimo Google Play</span></div>
      <details${zar ? '' : ' open'} style="margin-top:6px"><summary style="cursor:pointer;font-size:.76rem;color:#c2c7da">📋 Jak nainstalovat a propojit</summary>${kroky}</details>
    </div>`;
}

async function _inboxFetch(cesta, opt) {
  const me = window._currentUser; const t = await me?.getIdToken?.();
  if (!me || !t) throw new Error('nepřihlášen');
  const r = await fetch(`${_INBOX_DB}/${cesta}.json?auth=${t}`, opt || {});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.status === 204 ? null : r.json();
}
async function inboxNacti() {
  const uid = window._currentUser?.uid; if (!uid) { _inbox = {}; _inboxZar = {}; return; }
  try {
    const [a, b] = await Promise.all([_inboxFetch(`users/${uid}/inbox`), _inboxFetch(`users/${uid}/inboxZarizeni`)]);
    _inbox = a || {}; _inboxZar = b || {};
  } catch (e) { _inbox = _inbox || {}; _inboxZar = _inboxZar || {}; }
  inboxUklid();
  //  v13.19: kopie už přidané notifikace se rovnou označí jako duplikát (v Doručených ani v kuličce se neukáže)
  if (!(typeof viewingUid !== 'undefined' && viewingUid)) Object.entries(_inbox || {}).forEach(([id, x]) => {
    if (!x || x.stav) return; const p = inboxRozpoznej(x), j = p && inboxUzPridana(id, x, p);
    if (j) _inboxStav(id, { stav: 'duplikat', duplikatK: j.id }).catch(() => {}); });
  inboxOdznak();
}

//  v13.07 (Milan: „může u Importu z banky svítit kulička s počtem nových transakcí? Stejně jako
//  mají Budoucí platby“): počet NEZPRACOVANÝCH notifikací (bez stavu, duplicity jednou – stejně jako
//  seznam „čekají“ na stránce). Data se stahují při překreslení appky nejvýš 1× za 5 minut,
//  a jen když je položka Import z banky v menu vidět (kdo Inbox nemá, nic se nestahuje).
const INBOX_ODZNAK_MS = 5 * 60000;
let _inboxOdznakCas = 0;
function inboxPocetNovych(inbox) {
  const vse = Object.entries(inbox || {}).filter(([, x]) => x && !x.stav);
  return vse.length ? inboxDuplikaty(vse).drz.length : 0;
}
function inboxOdznak() {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  const nav = document.querySelector('.nav-item[onclick*="smsimport"]'); if (!nav) return;
  const stary = nav.querySelector('.notif-badge'); if (stary) stary.remove();
  if (typeof viewingUid !== 'undefined' && viewingUid) return;   // prohlížím partnera – jeho Inbox ne
  const n = _inbox ? inboxPocetNovych(_inbox) : 0;
  if (!n) return;
  const b = document.createElement('span');
  b.className = 'notif-badge';
  b.title = n + ' nových plateb z notifikací';
  b.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;border-radius:9px;'
    + 'background:var(--debt);color:#fff;font-size:.66rem;font-weight:700;padding:0 4px;margin-left:6px;flex-shrink:0';
  b.textContent = n > 99 ? '99+' : String(n);
  nav.appendChild(b);
}
async function inboxOdznakObnov() {
  const obal = document.getElementById('smsImportNavItem');
  if (!obal || obal.style.display === 'none') return;
  if (!window._currentUser?.uid || !navigator.onLine || _inboxNacitam) { inboxOdznak(); return; }
  if (Date.now() - _inboxOdznakCas < INBOX_ODZNAK_MS) { inboxOdznak(); return; }
  _inboxOdznakCas = Date.now();
  _inboxNacitam = true;
  try { await inboxNacti(); } finally { _inboxNacitam = false; }
  //  stránka mohla čekat na stejné načtení („Načítám notifikace…“) – dokresli ji
  if (document.getElementById('inboxBox')) inboxRender();
}
//  Zpracované položky (přijato / spojeno / zahozeno) starší než 60 dní se smažou.
function inboxUklid() {
  const uid = window._currentUser?.uid; if (!uid || !_inbox) return;
  const hranice = Date.now() - 60 * 864e5;
  Object.entries(_inbox).forEach(([id, x]) => { if (x && x.stav && (x.zpracovano || x.postedAt || 0) < hranice) {
    delete _inbox[id]; _inboxFetch(`users/${uid}/inbox/${id}`, { method: 'DELETE' }).catch(() => {}); } });
}

// ── čisté funkce (testuje tools/smoke_inbox.js) ──
const _inboxDatum = ms => { const d = new Date(ms || Date.now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
//  Text pro parser: „George: Platba kartou 450 Kč SHELL“ – název appky + titulek + text.
function inboxText(x) { return [x.app ? x.app + ':' : '', x.title || '', x.text || ''].join(' ').replace(/\s+/g, ' ').trim(); }
//  v12.06 (Milan: „notifikace chytila 2× stejnou částku… já žádné George nemám“): parser George má
//  „George:“ nepovinné, takže chytil i text z KB+. Banku určuje APLIKACE, ze které notifikace přišla.
function inboxBankaZAppky(app) {
  const a = String(app || '').toLowerCase();
  if (/\bkb\b|kb\+|komer[cč]n|cz\.kb\./.test(a)) return { bank: 'KB', icon: '🟡' };
  if (/george|spo[rř]itel|csas|erste/.test(a)) return { bank: 'George', icon: '🟢' };
  if (/[cč]sob|smart/.test(a)) return { bank: 'ČSOB', icon: '🔵' };
  if (/moneta/.test(a)) return { bank: 'Moneta', icon: '🔴' };
  if (/air ?bank|airbank/.test(a)) return { bank: 'Air Bank', icon: '🟢' };
  if (/revolut/.test(a)) return { bank: 'Revolut', icon: '⚫' };
  if (/fio/.test(a)) return { bank: 'Fio', icon: '🟢' };
  if (/mbank/.test(a)) return { bank: 'mBank', icon: '🔴' };
  if (/raiff|rb /.test(a)) return { bank: 'Raiffeisenbank', icon: '🟡' };
  return null;
}
//  „u obchodníka Alza.cz, 💳 VISA Classic 4779 75** **** 2267.“ → „Alza.cz“
function inboxObchodnik(m) {
  let t = String(m || '').trim();
  const prevod = t.match(/^z\s+účtu\s+[\d\s-]+\/\d{4}\s+na\s+účet\s+([\d\s-]+\/\d{4})/i);
  if (prevod) return 'Převod na účet ' + prevod[1].replace(/\s+/g, '');
  //  S28 (v12.15, FIX-496): příchozí „na účet <můj> z účtu <odesílatel>“ → „Platba z účtu …“, bez odesílatele „Příchozí platba“
  const prich = t.match(/^na\s+účet\s+[\d\s-]+\/\d{4}\.?\s*(?:z\s+účtu\s+([\d\s-]+\/\d{4}))?\s*(?:od\s+(.+?))?[\s.]*$/i);
  if (prich) return prich[2] ? prich[2].trim() : prich[1] ? 'Platba z účtu ' + prich[1].replace(/\s+/g, '') : 'Příchozí platba';
  t = t.replace(/^u\s+obchodníka\s+/i, '').replace(/,?\s*💳?\s*(VISA|Mastercard|Maestro|Debit|Kreditní|karta)\b[\s\S]*$/i, '').replace(/[\s.,;]+$/, '').trim();
  return t || String(m || '').trim();
}
function inboxRozpoznej(x) {
  const p = typeof parseBankNotification === 'function' ? parseBankNotification(inboxText(x)) : null;
  if (!p) return null;
  const b = inboxBankaZAppky(x.app || x.pkg);
  //  v13.15 (TODO-419): pojmenovaný účet protistrany → jméno místo „Převod na účet 35-…/0100“
  const _ob = inboxObchodnik(p.merchant), _obJ = typeof ucetZobraz === 'function' ? ucetZobraz(_ob) : _ob;
  return Object.assign({}, p, { date: _inboxDatum(x.postedAt), merchant: _obJ },   // datum z času notifikace, ne „dnes“
    b ? { bank: b.bank, bankIcon: b.icon } : {});
}
//  v12.06: jedna platba = jedna položka. Banka (KB+) pošle notifikaci a hned ji doplní (krátký
//  a plný text) – appka zachytí obě. Stejná aplikace, typ a částka do 10 minut = duplikát;
//  zůstane ta s delším textem, ostatní se při Přidat / Zahodit označí „duplikát“.
const INBOX_DUP_MS = 10 * 60000;
function inboxDuplikaty(list) {
  const rozp = list.map(([id, x]) => ({ id, x, p: inboxRozpoznej(x) }));
  const drz = [], dupy = {};
  rozp.forEach(r => {
    const k = r.p && drz.find(d => d.p && (d.x.pkg || d.x.app || '') === (r.x.pkg || r.x.app || '') && d.p.type === r.p.type
      && Math.abs(d.p.amount - r.p.amount) < 0.005 && Math.abs((d.x.postedAt || 0) - (r.x.postedAt || 0)) <= INBOX_DUP_MS);
    if (!k) { drz.push(r); return; }
    if (inboxText(r.x).length > inboxText(k.x).length) {   // delší (plnější) text vyhrává
      dupy[r.id] = (dupy[k.id] || []).concat([k.id]); delete dupy[k.id];
      drz[drz.indexOf(k)] = r;
    } else (dupy[k.id] = dupy[k.id] || []).push(r.id);
  });
  return { drz: drz.map(d => [d.id, d.x]), dupy };
}
//  v13.19: už PŘIJATÁ notifikace se stejnou platbou (stejná appka, typ, částka, do 10 min) – telefon pošle
//  aktualizovanou notifikaci jako novou položku a dřív se ukázala v Doručených znovu jako nová platba
function inboxUzPridana(id, x, p) {
  if (!x || !p) return null;
  const hit = Object.entries(_inbox || {}).find(([j, y]) => j !== id && y && y.stav === 'prijato'
    && (y.pkg || y.app || '') === (x.pkg || x.app || '') && Math.abs((y.postedAt || 0) - (x.postedAt || 0)) <= INBOX_DUP_MS
    && (() => { const q = inboxRozpoznej(y); return q && q.type === p.type && Math.abs(q.amount - p.amount) < 0.005; })());
  return hit ? Object.assign({ id: hit[0] }, hit[1]) : null;
}
window.inboxUzPridana = inboxUzPridana;
let _inboxDupy = {};
//  v12.06 (Milan: „můžeme nastavit číslo karty = typ peněženky?“): karta (poslední 4 číslice) nebo
//  vlastní účet z notifikace → peněženka. Zapamatuje se při Přidat, příště se předvyplní.
//  S28 (v12.15): vlastní účet podle SMĚRU – příjem přišel „na účet“ (můj), výdaj odešel „z účtu“ (můj).
//  Dřív se bralo vždy nejdřív „z účtu“, takže u příjmu se jako můj účet zapamatoval účet odesílatele.
function inboxIdent(x, p) {
  const t = inboxText(x);
  const k = t.match(/\*{2,}[\s*]*(\d{4})\b/);   // „4779 75** **** 2267“ → 2267
  if (k) return 'karta:' + k[1];
  const prijem = (p || inboxRozpoznej(x) || {}).type === 'income';
  const zUctu = t.match(/z\s+účtu\s+([\d-]+\/\d{4})/i), naUcet = t.match(/na\s+účet\s+([\d-]+\/\d{4})/i);
  const u = prijem ? (naUcet || zUctu) : (zUctu || naUcet);
  return u ? 'ucet:' + u[1] : '';
}
//  protistrana převodu (z účtu A na účet B → B; příchozí z účtu A → A)
function inboxProtiucet(x, p) {
  const t = inboxText(x);
  const m = (p && p.type === 'income') ? t.match(/z\s+účtu\s+([\d-]+\/\d{4})/i) : t.match(/na\s+účet\s+([\d-]+\/\d{4})/i);
  return m ? 'ucet:' + m[1] : '';
}
function _inboxPenezenky() { return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.inboxPenezenky) || {}; }
//  S28 (v12.15, Milan: „podle čísla účtu pak vím: tady jsem převáděl mezi účty, nebo zaplatil plyn“):
//  protiúčet (komu platím / kdo mi posílá) → kategorie a název. Převod na vlastní účet se pamatuje
//  jako vlastní účet peněženky (inboxPenezenky) → příště ↔️ přesun.
function _inboxProtiucty() { return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.inboxProtiucty) || {}; }
//  Typ platby (Milan): platba kartou = 💳 Platební karta, z účtu na účet = 🏦 Bankovní převod,
//  výběr z bankomatu = přesun do Hotovosti (typ platby žádný). Jde změnit na kartě.
function inboxTypPlatby(x, p) {
  p = p || inboxRozpoznej(x); if (!p || p.vyber) return '';
  const t = inboxText(x);
  if (/kartou|\*{2,}[\s*]*\d{4}|💳/i.test(t)) return 'card';
  if (/z\s+účtu\s+[\d-]+\/\d{4}|na\s+účet\s+[\d-]+\/\d{4}|převod/i.test(t)) return 'transfer';
  return '';
}
//  Návrh vyplnění karty v Doručených: peněženka (karta / vlastní účet), kategorie nebo ↔️ přesun, název, typ platby.
//  duvod = co si appka pamatuje (ukáže se na kartě, ať je vidět, proč je co předvyplněné).
function inboxNavrh(x, p) {
  p = p || inboxRozpoznej(x); if (!p) return null;
  const pam = _inboxPenezenky(), pro = _inboxProtiucty();
  const ident = inboxIdent(x, p), wallet = (ident && pam[ident]) || '';
  const proti = inboxProtiucet(x, p);
  const out = { wallet, catId: p.catId || '', nazev: '', pay: inboxTypPlatby(x, p), ident, proti, duvod: [] };
  if (wallet) out.duvod.push({ druh: 'penezenka', klic: ident, kam: wallet });
  if (proti && pam[proti] && pam[proti] !== wallet) { out.catId = 'presun:' + pam[proti]; out.duvod.push({ druh: 'vlastni', klic: proti, kam: pam[proti] }); }
  else if (proti && pro[proti]) { out.catId = pro[proti].catId || out.catId; out.nazev = pro[proti].nazev || ''; out.subcat = pro[proti].subcat || ''; out.duvod.push({ druh: 'protiucet', klic: proti, kam: pro[proti] }); }
  if (p.vyber) {   // výběr z bankomatu → přesun do první peněženky typu Hotovost
    const hot = ((typeof getWallets === 'function' ? getWallets() : (getData().wallets || [])) || []).find(w => w && !w.archived && w.type === 'cash' && w.id !== wallet);
    if (hot) { out.catId = 'presun:' + hot.id; out.duvod.push({ druh: 'vyber', kam: hot.id }); }
  }
  return out;
}
//  Přehled zapamatovaných (SKILL 95 – skrytý stav musí být vidět) a ✕ zapomenout.
function inboxZapamatovane() {
  const out = [];
  Object.entries(_inboxPenezenky()).forEach(([k, w]) => out.push({ druh: 'penezenka', klic: k, wallet: w }));
  Object.entries(_inboxProtiucty()).forEach(([k, v]) => out.push({ druh: 'protiucet', klic: k, catId: v && v.catId, nazev: v && v.nazev }));
  return out;
}
function inboxZapomen(druh, klic) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  S.uiCfg = S.uiCfg || {};
  const pole = druh === 'protiucet' ? 'inboxProtiucty' : 'inboxPenezenky';
  const m = Object.assign({}, S.uiCfg[pole]); delete m[klic]; S.uiCfg[pole] = m;
  if (typeof save === 'function') save();
  if (typeof inboxRender === 'function' && typeof document !== 'undefined' && document.getElementById('inboxBox')) inboxRender();
}
const _inboxKlicText = k => { const t = String(k || '').replace('karta:', 'karta ****').replace('ucet:', 'účet ');
  const j = String(k || '').startsWith('ucet:') && typeof ucetJmeno === 'function' ? ucetJmeno(String(k).slice(5)) : '';   // v13.15 (TODO-419)
  return j ? t + ' (' + j + ')' : t; };
//  v13.15 (TODO-419): 🏷️ pojmenovat účet z Doručených / ze seznamu; bez čísla se zeptá na číslo
function inboxUcetPojmenuj(cislo) {
  if (typeof ucetPojmenuj !== 'function') return;
  if (!cislo) {
    const c = typeof prompt === 'function' ? prompt('Číslo účtu (např. 35-4567890/0100):', '') : null;
    if (c === null) return;
    cislo = typeof ucetNorm === 'function' ? ucetNorm(c) : '';
    if (!cislo) { alert('Tohle nevypadá jako číslo účtu. Zadej ho ve tvaru předčíslí-číslo/kód banky, např. 35-4567890/0100.'); return; }
  }
  ucetPojmenuj(cislo, () => inboxRender());
}
//  Naskenovaná účtenka ke stejné platbě: transakce z účtenky, výdaj, částka ± 1 Kč, datum ± 2 dny.
function inboxUctenkaK(p, D) {
  if (!p || p.type !== 'expense' || typeof dupUctenkaPro !== 'function') return null;
  const dny = (a, b) => Math.abs((Date.parse(a + 'T12:00:00') - Date.parse(b + 'T12:00:00')) / 864e5);
  return ((D || getData()).transactions || []).filter(t => t && t.type === 'expense' && (!t.splitParent || t.rcptSplit) && !t.rcptCast && !t.zNotifikace   // v12.35: rozdělená účtenka = rodič
      && Math.abs((parseFloat(t.amount || t.amt) || 0) - p.amount) <= INBOX_UCTENKA_KC && dny(t.date || '', p.date) <= INBOX_UCTENKA_DNI && dupUctenkaPro(t))
    .sort((a, b) => dny(a.date, p.date) - dny(b.date, p.date))[0] || null;
}
//  Už zapsaná transakce (ručně) se stejnou částkou a dnem – jen upozornění.
function inboxMoznaZapsano(p, D) {
  if (!p) return null;
  return ((D || getData()).transactions || []).find(t => t && t.type === p.type && !t.splitParent && !t.zNotifikace && t.date === p.date
    && Math.abs((parseFloat(t.amount || t.amt) || 0) - p.amount) <= 1 && !(typeof dupUctenkaPro === 'function' && dupUctenkaPro(t))) || null;
}
//  v12.73 (Milan: „opakované platby – někdy zaplatím po termínu; ano, kontrola ±7 dní → 🔁 Je to platba šablony X“):
//  platba z notifikace se stejnou částkou (± 1 Kč) jako opakovaná šablona do 7 dní od splatnosti:
//   • 'zapsana' – šablona ji v den splatnosti už zapsala (zaplaceno PO splatnosti) → spojením dostane skutečné
//     datum platby (a peněženku / typ platby z notifikace), nová transakce nevznikne;
//   • 'ceka'    – splatnost teprve přijde (zaplaceno PŘEDEM) → zapíše se jako platba šablony se skutečným datem
//     a v den splatnosti se už nezapíše.
const INBOX_SABLONA_DNI = 7;
function _ibDny(a, b) { return Math.abs((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5); }
function _ibPosun(iso, d) { return new Date(Date.parse(iso + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10); }
function inboxSablonaShoda(p, D, dnesIso) {
  if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) || !(p.amount > 0)) return null;
  D = D || getData();
  dnesIso = dnesIso || (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const kc = t => parseFloat(t.amount || t.amt) || 0, typ = t => t === 'debt' ? 'expense' : t;
  const tx = (D.transactions || []).filter(t => t && /^Auto-šablona:/.test(String(t.note || '')) && !t.zNotifikace && !t.transferId
      && t.type === p.type && Math.abs(kc(t) - p.amount) <= 1 && t.date && _ibDny(t.date, p.date) <= INBOX_SABLONA_DNI)
    .sort((a, b) => _ibDny(a.date, p.date) - _ibDny(b.date, p.date))[0];
  if (tx) return { druh: 'zapsana', tx, s: (D.sablony || []).find(x => x && x.name === tx.name) || null, nazev: tx.name, splatnost: tx.date };
  const hranice = _ibPosun(p.date, INBOX_SABLONA_DNI), p2 = n => String(n).padStart(2, '0');
  let nej = null;
  (D.sablony || []).filter(s => s && s.auto && !s.done && s.type !== 'transfer' && typ(s.type) === p.type).forEach(s => {
    const f = s.freq || 'monthly'; let dny = [];
    if (f === 'once') dny = s.onceDate ? [s.onceDate] : [];
    else if (f === 'monthly') {
      const y = +p.date.slice(0, 4), m = +p.date.slice(5, 7) - 1;
      [[y, m], m === 11 ? [y + 1, 0] : [y, m + 1]].forEach(([yy, mm]) => {
        const ym = yy + '-' + p2(mm + 1); if (s.posledniZapis === ym) return;
        dny.push(ym + '-' + p2(Math.min(Math.max(1, s.den || 1), new Date(yy, mm + 1, 0).getDate())));
      });
    } else if (s.prvni && typeof ffKotvaVyskyty === 'function') dny = ffKotvaVyskyty(f, s.prvni, s.zapsanoDo && s.zapsanoDo > dnesIso ? s.zapsanoDo : dnesIso, hranice);
    dny.filter(d => d > dnesIso && d <= hranice && !(s.endDate && s.endDate < d)).forEach(d => {
      const c = typeof sablonaCastka === 'function' ? sablonaCastka(s, d) : s.amount;
      if (Math.abs((parseFloat(c) || 0) - p.amount) > 1) return;
      if (!nej || _ibDny(d, p.date) < _ibDny(nej.splatnost, p.date)) nej = { druh: 'ceka', s, nazev: s.name, splatnost: d };
    });
  });
  return nej;
}
function _ibDatum(iso) { return iso ? +iso.slice(8, 10) + '. ' + +iso.slice(5, 7) + '.' : ''; }
async function inboxSablonaSpojit(id) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  const x = (_inbox || {})[id]; const p = x && inboxRozpoznej(x); if (!p) return;
  const sh = inboxSablonaShoda(p, S); if (!sh) { if (typeof showToast === 'function') showToast('Šablona se nenašla – přidej platbu normálně'); return; }
  const wallet = document.getElementById('ib_wal_' + id)?.value || '';
  const _payEl = document.getElementById('ib_pay_' + id);
  const payType = _payEl ? (_payEl.value || '') : inboxTypPlatby(x, p);
  //  v12.80: obchodník z notifikace se uloží zvlášť – 🏪 Obchody v měsíci ho ukážou, i když transakci přejmenuješ
  const zN = { id, bank: p.bank, postedAt: x.postedAt || 0 };
  if (p.merchant) zN.obchodnik = String(p.merchant).slice(0, 80);
  let t;
  if (sh.druh === 'zapsana') t = sh.tx;
  else {
    const s = sh.s, pred = (S.transactions || []).length;
    if (typeof sablonaZapisTx !== 'function') return;
    sablonaZapisTx(s, p.date);
    t = S.transactions[S.transactions.length - 1];
    if (!t || S.transactions.length === pred) return;
    //  splatnost už je vyřízená – šablona ji v den splatnosti nezapíše podruhé
    const f = s.freq || 'monthly';
    if (f === 'once') s.done = true;
    else if (f === 'monthly') s.posledniZapis = sh.splatnost.slice(0, 7);
    else s.zapsanoDo = s.zapsanoDo && s.zapsanoDo > sh.splatnost ? s.zapsanoDo : sh.splatnost;
  }
  t.date = p.date;
  if (wallet) t.wallet = wallet;
  if (payType) t.payType = payType;
  t.zNotifikace = zN;
  if (typeof save === 'function') save();
  await _inboxStav(id, { stav: 'sparovano', txId: t.id });
  await _inboxDupyVyrid(id);
  if (typeof showToast === 'function') showToast(`🔁 ${sh.nazev}: platba ${_ibDatum(p.date)} ${sh.druh === 'zapsana' ? 'spojena se zapsanou šablonou' : 'zapsána – v den splatnosti se už nezapíše'}`);
  inboxRender(); if (typeof renderPage === 'function') renderPage();
}
window.inboxSablonaShoda = inboxSablonaShoda; window.inboxSablonaSpojit = inboxSablonaSpojit;

//  Účtenka přibyla až PO transakci z notifikace → účtenka ji převezme (transakce z notifikace se smaže,
//  peněženka a typ platby se přenesou na transakci účtenky, pokud je nemá).
function inboxPrevzetiUctenkou(D) {
  D = D || getData();
  const z = (D.transactions || []).filter(t => t && t.zNotifikace && !(typeof dupUctenkaPro === 'function' && dupUctenkaPro(t)));
  const out = [];
  z.forEach(n => { const u = inboxUctenkaK({ type: 'expense', amount: parseFloat(n.amount || n.amt) || 0, date: n.date }, D); if (u && u !== n) out.push({ n, u }); });
  return out;
}
function _inboxPrevezmi(n, u) {
  if (!u.wallet && n.wallet) u.wallet = n.wallet;
  if (!u.payType && n.payType) u.payType = n.payType;
  u.zNotifikace = Object.assign({}, n.zNotifikace, { prevzato: true });
  S.transactions = (S.transactions || []).filter(t => t !== n && t.id != n.id);
}

//  v12.72: podkategorie vybrané kategorie (přesun a investice podkategorie nemají)
function inboxPodkatOpt(D, catId, vyb) {
  const esc = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s);
  const c = !catId || String(catId).startsWith('presun:') ? null : ((D || getData()).categories || []).find(k => k && k.id === catId);
  const subs = (c && Array.isArray(c.subs)) ? c.subs.filter(Boolean) : [];
  if (!subs.length) return `<option value="">${c ? '— bez podkategorií —' : '🗂️ Podkategorie…'}</option>`;
  return `<option value="">🗂️ Podkategorie…</option>` + subs.map(x => `<option value="${esc(x)}"${x === vyb ? ' selected' : ''}>${esc(x)}</option>`).join('');
}
function inboxPodkat(id) {
  const c = document.getElementById('ib_cat_' + id), sel = document.getElementById('ib_sub_' + id);
  if (c && sel) sel.innerHTML = inboxPodkatOpt(getData(), c.value, '');
}
window.inboxPodkatOpt = inboxPodkatOpt; window.inboxPodkat = inboxPodkat;

// ── akce ──
async function _inboxStav(id, zmena) {
  const uid = window._currentUser?.uid; if (!uid) return;
  const x = (_inbox || {})[id]; if (!x) return;
  Object.assign(x, zmena, { zpracovano: Date.now() });
  inboxOdznak();   // v13.07: kulička v menu hned o jednu méně
  try { await _inboxFetch(`users/${uid}/inbox/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, zmena, { zpracovano: { '.sv': 'timestamp' } })) }); }
  catch (e) { if (typeof showToast === 'function') showToast('⚠️ Stav položky se neuložil – zkus znovu'); }
}
//  v13.19 (Milan: „objevily se mi přesuny 195,76 EUR, nereálné“): u platby v cizí měně čeká Přidat na kurz ČNB
//  (síť) – mezitím tlačítko reagovalo dál a každé klepnutí zapsalo další přesun. Teď jedno zpracování naráz
//  a položka už přijatá (stav) se znovu nepřidá.
const _inboxBezi = new Set();
async function inboxPrijmout(id) {
  if (_inboxBezi.has(id)) return;
  _inboxBezi.add(id);
  const _btn = typeof document !== 'undefined' && document.querySelector ? document.querySelector(`[onclick="inboxPrijmout('${String(id).replace(/["'\\]/g, '')}')"]`) : null;
  //  Milan: „⏳ je zbytečné, většinou je přidání okamžité“ → ukáže se jen, když to trvá déle než 0,4 s
  //  (zámek proti dalšímu zápisu platí hned)
  const _puvodni = _btn ? _btn.textContent : '';
  const _cas = _btn ? setTimeout(() => { if (_btn.isConnected) { _btn.disabled = true; _btn.textContent = '⏳ Přidávám…'; } }, 400) : null;
  try { await _inboxPrijmoutJednou(id); }
  finally { _inboxBezi.delete(id); if (_cas) clearTimeout(_cas); if (_btn && _btn.isConnected) { _btn.disabled = false; _btn.textContent = _puvodni; } }
}
async function _inboxPrijmoutJednou(id) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  const x = (_inbox || {})[id]; const p = x && inboxRozpoznej(x); if (!p) return;
  if (x.stav === 'prijato') { if (typeof showToast === 'function') showToast('Tahle platba už je v Transakcích'); return; }
  //  v13.19: tahle notifikace už transakci má (stav se třeba neuložil) → nezapisovat znovu
  if ((S.transactions || []).some(t => t && t.zNotifikace && t.zNotifikace.id === id)) {
    if (typeof showToast === 'function') showToast('Tahle platba už je v Transakcích');
    await _inboxStav(id, { stav: 'prijato' }); inboxRender(); return;
  }
  //  v13.19: stejná notifikace poslaná telefonem znovu (jiné id – aktualizace notifikace o minutu později)
  //  a ta první už je přidaná → zeptat se (dřív se nabízela jako nová platba)
  { const jiz = inboxUzPridana(id, x, p);
    if (jiz && typeof confirm === 'function' && !confirm(`Stejnou platbu (${p.amount} ${p.currency || 'CZK'} z ${p.bank}) už jsi z notifikace přidal${jiz.zpracovano ? ' ' + new Date(jiz.zpracovano).toLocaleString('cs-CZ') : ''}.\n\nPřidat ji do Transakcí znovu?`)) {
      await _inboxStav(id, { stav: 'duplikat', duplikatK: jiz.id }); inboxRender(); return; } }
  const catId = document.getElementById('ib_cat_' + id)?.value || p.catId || '';
  const subcat = catId.startsWith('presun:') ? '' : (document.getElementById('ib_sub_' + id)?.value || '');   // v12.72
  const name = (document.getElementById('ib_name_' + id)?.value || '').trim() || p.merchant || 'Platba';
  const wallet = document.getElementById('ib_wal_' + id)?.value || '';
  const _payEl = document.getElementById('ib_pay_' + id);   // S28 (v12.15): typ platby
  const payType = _payEl ? (_payEl.value || '') : inboxTypPlatby(x, p);
  //  v12.40 (Milan: „proč se platba z Doručených přepočítává pevným kurzem, když máme kurzy od ČNB? Mám
  //  peněženku v eurech, takže se částka nebude převádět“): dřív 20 € → 500 Kč (pevně 25 Kč/€) a uložilo se
  //  jako korunová platba – i do eurové peněženky. Teď jako ve formuláři transakce: částka zůstává v měně
  //  platby (amount 20, currency EUR) a Kč (amtCZK) se spočtou kurzem ČNB ke dni platby (fxRatesForDate);
  //  když lístek nejde stáhnout, dnešním kurzem z appky. Eurová peněženka tak dostane 20 €, korunová
  //  20 € s přepočtem na Kč. Přesun mezi peněženkami zůstává v Kč (jako ruční Přesun).
  let amt = p.amount, cur = (p.currency && p.currency !== 'CZK') ? p.currency : null, amtCZK = null, fxRef = null, fxRefDate = null;
  if (cur) {
    let h = null; try { h = typeof fxRatesForDate === 'function' ? await fxRatesForDate(p.date) : null; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inbox:_inboxPrijmoutJednou');}
    const zListku = h && h.rates && h.rates[cur];
    const r = zListku || (typeof _FX_RATES !== 'undefined' && _FX_RATES[cur]) || null;
    if (r) { amtCZK = Math.round(amt * r * 100) / 100; if (zListku) { fxRef = zListku; fxRefDate = h.date || null; } }
  }
  //  v13.11 (Milan: „když jsem změnil peněženku na EUR, změna se propsala do nastavení všech transakcí“):
  //  korunová platba v eurové peněžence by se počítala jako eura (1 235 Kč → 1 235 €, txCZK bere měnu
  //  peněženky). Zeptá se. Přesun mezi peněženkami se zapisuje v Kč a řeší se zvlášť.
  const _wObjs = ((typeof getWallets === 'function' ? getWallets(undefined, true) : (getData().wallets || [])) || []);
  const _wObj = wallet ? _wObjs.find(w => w && w.id === wallet) : null;
  const _wCur = (_wObj && _wObj.currency) || 'CZK', _pCur = p.currency || 'CZK';
  const _jinaMena = !!_wObj && _wCur !== 'CZK' && _wCur !== _pCur;
  if (_jinaMena && !catId.startsWith('presun:') && typeof confirm === 'function'
    && !confirm(`Platba je v ${_pCur}, ale peněženka „${_wObj.name || ''}“ je v ${_wCur}.\n\nČástka ${p.amount} by se v ní počítala jako ${p.amount} ${_wCur}. Opravdu zapsat do téhle peněženky?`)) return;
  const novyId = () => (typeof genTxId === 'function') ? genTxId() : (typeof uid === 'function' ? uid() : String(Date.now() * 16 + Math.floor(Math.random() * 16)));
  //  v12.80: obchodník z notifikace se uloží zvlášť – 🏪 Obchody v měsíci ho ukážou, i když transakci přejmenuješ
  const zN = { id, bank: p.bank, postedAt: x.postedAt || 0 };
  if (p.merchant) zN.obchodnik = String(p.merchant).slice(0, 80);
  const note = `📲 z notifikace ${p.bank}${p.currency !== 'CZK' ? ` (${p.amount} ${p.currency})` : ''}`;
  S.transactions = S.transactions || [];
  let txId;
  //  v12.06 (Milan: „nemohu přiřadit některé transakce, protože to jsou Přesuny nebo Investice“):
  //  ↔️ přesun mezi vlastními peněženkami = pár transakcí se společným transferId (jako ruční Přesun)
  if (catId.startsWith('presun:')) {
    const druha = catId.slice(7);
    if (!wallet) { alert(p.type === 'income' ? 'Vyber peněženku, na kterou peníze přišly.' : 'Vyber peněženku, ze které peníze odešly.'); return; }
    if (druha === wallet) { alert('Přesun musí jít mezi dvěma různými peněženkami.'); return; }
    const [z, na] = p.type === 'income' ? [druha, wallet] : [wallet, druha];
    const transferId = typeof uid === 'function' ? uid() : String(Date.now());
    //  v13.19 (Milan: „záhadný přesun 195,76 EUR, žádný takový neproběhl“ – notifikace KB byla na 8 EUR):
    //  přesun se dřív zapsal vždy v Kč (8 € × 24,47 = 195,76) – i mezi dvěma eurovými peněženkami, kde se
    //  195,76 počítalo jako eura. Teď jako ruční Přesun: každá noha v měně své peněženky (eurová dostane
    //  8 €, korunová 195,76 Kč), hodnota v Kč zůstává v amtCZK pro ≈ Kč popisek.
    const _mena = wid => ((_wObjs.find(w => w && w.id === wid) || {}).currency) || 'CZK';
    const _naKc = m => m === 'CZK' ? 1 : (typeof _fxToCzk === 'function' ? _fxToCzk(m) : ((typeof _FX_RATES !== 'undefined' && _FX_RATES[m]) || 1));
    const kc = amtCZK != null ? amtCZK : Math.round(amt * _naKc(_pCur) * 100) / 100;
    const vMene = m => m === _pCur ? amt : (m === 'CZK' ? kc : Math.round(kc / _naKc(m) * 100) / 100);
    const aZ = vMene(_mena(z)), aNa = vMene(_mena(na));
    const _kcPopis = (_pCur !== 'CZK' || _mena(z) !== 'CZK' || _mena(na) !== 'CZK') ? kc : null;
    const out = { id: novyId(), name, amount: aZ, amt: aZ, type: 'expense', date: p.date, wallet: z, note, transferId, category: 'transfer', catId: 'transfer', zNotifikace: zN };
    { const _pu = !p.vyber && inboxProtiucet(x, p); if (_pu && typeof ucetNorm === 'function' && ucetNorm(_pu.slice(5))) out.protiucet = ucetNorm(_pu.slice(5)); }   // v13.15
    const inn = { id: novyId(), name, amount: aNa, amt: aNa, type: 'income', date: p.date, wallet: na, note, transferId, category: 'transfer', catId: 'transfer' };
    if (_kcPopis != null) { out.amtCZK = _kcPopis; inn.amtCZK = _kcPopis; }
    if (inn.id === out.id) inn.id = out.id + '1';
    if (payType) { out.payType = payType; inn.payType = payType; }
    S.transactions.push(out, inn); txId = out.id;
  } else {
    const tx = { id: novyId(), type: p.type, name, amount: amt, amt, catId, category: catId, date: p.date, note, zNotifikace: zN };
    if (cur) { tx.currency = cur; if (amtCZK != null) tx.amtCZK = amtCZK; if (fxRef) { tx.fxRef = fxRef; tx.fxRefDate = fxRefDate; } }
    if (wallet) tx.wallet = wallet;
    if (payType) tx.payType = payType;
    if (subcat) tx.subcat = subcat;   // v12.72
    { const _pu = !p.vyber && inboxProtiucet(x, p); if (_pu && typeof ucetNorm === 'function' && ucetNorm(_pu.slice(5))) tx.protiucet = ucetNorm(_pu.slice(5)); }   // v13.15 (TODO-419): číslo protiúčtu zůstane u transakce
    S.transactions.push(tx); txId = tx.id;
  }
  //  zapamatovat kartu / vlastní účet → peněženka
  const ident = inboxIdent(x, p);
  S.uiCfg = S.uiCfg || {};
  //  v13.11 (Milan): zapamatuje se jen PRVNÍ volba pro kartu / účet. Jednorázová změna peněženky u jedné
  //  platby už nepřepíše zapamatované pro všechny další (dřív ano). Změnit natrvalo: ✕ zapomenout
  //  v přehledu „Zapamatované“ a příští Přidat si zapamatuje novou. Peněženka v jiné měně se nepamatuje.
  const _pam = S.uiCfg.inboxPenezenky || {};
  if (ident && wallet && !_pam[ident] && !_jinaMena) S.uiCfg.inboxPenezenky = Object.assign({}, S.uiCfg.inboxPenezenky, { [ident]: wallet });
  //  S28 (v12.15): protiúčet → převod na vlastní účet (= vlastní účet té peněženky), nebo kategorie + název.
  //  Výběr z bankomatu se nepamatuje (nemá protiúčet). Název jen když ho uživatel přepsal.
  const proti = !p.vyber && inboxProtiucet(x, p);
  if (proti && proti !== ident) {
    if (catId.startsWith('presun:')) {
      S.uiCfg.inboxPenezenky = Object.assign({}, S.uiCfg.inboxPenezenky, { [proti]: catId.slice(7) });
      const m = Object.assign({}, S.uiCfg.inboxProtiucty); delete m[proti]; S.uiCfg.inboxProtiucty = m;
    } else if (catId) {
      const v = { catId };
      if (name && name !== p.merchant) v.nazev = name.slice(0, 80);
      if (subcat) v.subcat = subcat;   // v12.72: i podkategorie
      S.uiCfg.inboxProtiucty = Object.assign({}, S.uiCfg.inboxProtiucty, { [proti]: v });
    }
  }
  if (typeof save === 'function') save();
  await _inboxStav(id, { stav: 'prijato', txId });
  await _inboxDupyVyrid(id);
  if (typeof showToast === 'function') showToast(`✅ ${name} · ${amt} ${_pCur === 'CZK' ? 'Kč' : _pCur} přidáno do Transakcí${catId.startsWith('presun:') ? ' jako přesun' : ''}`);
  inboxRender();
}
async function _inboxDupyVyrid(id) {
  for (const d of (_inboxDupy[id] || [])) { if ((_inbox || {})[d] && !(_inbox[d].stav)) await _inboxStav(d, { stav: 'duplikat', duplikatK: id }); }
}
//  Platba z notifikace = naskenovaná účtenka → žádná nová transakce, účtenka ji „převezme“.
async function inboxSpojitSUctenkou(id, txId) {
  const t = (S.transactions || []).find(y => y.id == txId); const x = (_inbox || {})[id]; if (!t || !x) return;
  const p = inboxRozpoznej(x);
  const wallet = document.getElementById('ib_wal_' + id)?.value || '';
  if (!t.wallet && wallet) t.wallet = wallet;
  t.zNotifikace = { id, bank: p ? p.bank : '', postedAt: x.postedAt || 0 };
  if (typeof save === 'function') save();
  await _inboxStav(id, { stav: 'sparovano', txId: t.id });
  await _inboxDupyVyrid(id);
  if (typeof showToast === 'function') showToast('🧾 Spojeno s naskenovanou účtenkou – nová transakce nevznikla');
  inboxRender();
}
async function inboxZahodit(id) { await _inboxStav(id, { stav: 'zahozeno' }); await _inboxDupyVyrid(id); inboxRender(); }
function inboxPrevzit(nId) {
  const par = inboxPrevzetiUctenkou().find(p => p.n.id == nId); if (!par) return;
  _inboxPrevezmi(par.n, par.u);
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('🧾 Účtenka převzala platbu z notifikace');
  inboxRender(); if (typeof renderPage === 'function') renderPage();
}

// ── párování telefonu ──
async function inboxParuj() {
  const uid = window._currentUser?.uid; if (!uid) { alert('Přihlas se.'); return; }
  const kod = (document.getElementById('ib_kod')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (kod.length < 8) { if (typeof showToast === 'function') showToast('Kód má 8 znaků – opiš ho z telefonu'); return; }
  try {
    const p = await _inboxFetch(`inboxPairing/${kod}`);
    if (!p || !p.devUid) throw new Error('kód nenalezen');
    if (p.created && Date.now() - p.created > 15 * 60000) throw new Error('kód vypršel – v telefonu vytvoř nový');
    await _inboxFetch(`inboxLinks/${p.devUid}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid, code: kod, kdy: { '.sv': 'timestamp' } }) });
    await _inboxFetch(`users/${uid}/inboxZarizeni/${p.devUid}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: String(p.name || 'Telefon').slice(0, 60), kdy: { '.sv': 'timestamp' } }) });
    if (typeof showToast === 'function') showToast('📲 Telefon propojen – notifikace z banky budou chodit sem');
    if (typeof nakupWidgetStart === 'function') nakupWidgetStart(true);   // v13.24: výtah seznamu pro widget
    await inboxNacti(); inboxRender();
  } catch (e) { alert('Propojení se nepovedlo: ' + (e && e.message || e)); }
}
async function inboxOdpoj(dev) {
  const uid = window._currentUser?.uid; if (!uid || !confirm('Odpojit telefon? Notifikace z něj přestanou chodit.')) return;
  try { await _inboxFetch(`inboxLinks/${dev}`, { method: 'DELETE' }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inbox:inboxOdpoj');}
  try { await _inboxFetch(`users/${uid}/inboxZarizeni/${dev}`, { method: 'DELETE' }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inbox:inboxOdpoj');}
  delete (_inboxZar || {})[dev]; inboxRender();
}
//  Smazání účtu (ucet.js): odpojit telefony, jinak by inboxLinks zůstaly viset.
async function inboxOdpojVse() {
  const uid = window._currentUser?.uid; if (!uid) return;
  let z = {}; try { z = await _inboxFetch(`users/${uid}/inboxZarizeni`) || {}; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inbox:inboxOdpojVse');}
  for (const dev of Object.keys(z)) { try { await _inboxFetch(`inboxLinks/${dev}`, { method: 'DELETE' }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'inbox:inboxOdpojVse');} }
}

// ── UI ──
function inboxRender() {
  const el = document.getElementById('inboxBox'); if (!el) return;
  if (_inbox === null) { el.innerHTML = '<div class="card" style="margin-bottom:12px"><div style="font-size:.8rem;color:#a8aec8">📲 Načítám notifikace z telefonu…</div></div>'; if (!_inboxNacitam) { _inboxNacitam = true; inboxNacti().then(() => { _inboxNacitam = false; inboxRender(); }); } return; }
  const D = getData();
  const esc = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kc = v => (typeof fmtP === 'function' ? fmtP(v) : v) + ' Kč';
  const zar = Object.entries(_inboxZar || {});
  const _vse = Object.entries(_inbox || {}).filter(([, x]) => x && !x.stav).sort((a, b) => (b[1].postedAt || 0) - (a[1].postedAt || 0));
  const _dd = inboxDuplikaty(_vse); _inboxDupy = _dd.dupy;
  const cekaji = _dd.drz;
  const prevzeti = inboxPrevzetiUctenkou(D);
  const _wal = (typeof getWallets === 'function' ? getWallets() : (D.wallets || [])).filter(w => !w.archived);
  const walOpt = (vyb) => _wal.map(w => `<option value="${esc(w.id)}"${w.id === vyb ? ' selected' : ''}>${esc((w.icon || '👛') + ' ' + w.name)}</option>`).join('');
  //  S28 (v12.15): názvy pro vysvětlení „zapamatováno“ a typy plateb
  const _walN = wid => { const w = (D.wallets || []).find(v => v && v.id === wid); return w ? w.name : 'smazaná peněženka'; };
  const _catN = cid => { const c = (D.categories || []).find(v => v && v.id === cid); return c ? ((c.icon ? c.icon + ' ' : '') + c.name) : 'smazaná kategorie'; };
  const _pays = typeof getPayTypes === 'function' ? getPayTypes(D) : [];
  const _duvodHTML = d => {
    const r = s => `<div style="font-size:.7rem;color:#a8aec8;margin:2px 0">${s}</div>`;
    if (d.druh === 'penezenka') return r(`${d.klic.startsWith('karta:') ? '💳' : '🏦'} ${esc(_inboxKlicText(d.klic))} → peněženka <b>${esc(_walN(d.kam))}</b> (zapamatováno)`);
    if (d.druh === 'vlastni') return r(`↔️ ${esc(_inboxKlicText(d.klic))} je tvůj účet (<b>${esc(_walN(d.kam))}</b>) → přesun (zapamatováno)`);
    if (d.druh === 'protiucet') return r(`🏦 ${esc(_inboxKlicText(d.klic))} → <b>${esc(_catN(d.kam.catId))}${d.kam.nazev ? ' · ' + esc(d.kam.nazev) : ''}</b> (zapamatováno)`);
    if (d.druh === 'vyber') return r(`🏧 Výběr z bankomatu → ↔️ přesun do <b>${esc(_walN(d.kam))}</b>`);
    return '';
  };
  const karta = ([id, x]) => {
    const p = inboxRozpoznej(x);
    const kdy = new Date(x.postedAt || 0).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    if (!p) return `<div class="card" style="margin-bottom:8px;border-left:3px solid #8b93ad">
        <div style="font-size:.72rem;color:#a8aec8">${esc(x.app || 'Notifikace')} · ${esc(kdy)} · nerozpoznáno</div>
        <div style="font-size:.8rem;color:var(--text);margin:4px 0 8px;font-family:monospace;white-space:pre-wrap">${esc(inboxText(x))}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-sm" onclick="inboxRucne('${esc(id)}')">✎ Zapsat ručně</button><button class="btn btn-ghost btn-sm" onclick="inboxZahodit('${esc(id)}')">✕ Zahodit</button></div></div>`;
    const u = inboxUctenkaK(p, D), sh = !u && inboxSablonaShoda(p, D);   // v12.73: platba opakované šablony
    const m = !u && inboxMoznaZapsano(p, D), mUkaz = m && !(sh && sh.tx === m);
    const cats = (D.categories || []).filter(c => (c.type === p.type || c.type === 'both') && !c.archived);
    //  v12.06: investice / spoření (kategorie typu přesun) a přesun do jiné vlastní peněženky
    const invest = (D.categories || []).filter(c => c.type === 'transfer' && c.name !== 'Virtuální přesun' && !c.archived);
    //  S28 (v12.15): návrh z paměti – karta / vlastní účet → peněženka, protiúčet → kategorie + název nebo přesun
    const nav = inboxNavrh(x, p) || { duvod: [] };
    const walVyb = nav.wallet || '', catVyb = nav.catId || '';
    const presunVyb = catVyb.startsWith('presun:') ? catVyb : '';
    const nDup = (_inboxDupy[id] || []).length;
    return `<div class="card" style="margin-bottom:8px;border-left:3px solid ${p.type === 'income' ? 'var(--income)' : 'var(--expense)'}">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:.72rem;color:#a8aec8"><span>${esc(p.bankIcon || '🏦')} ${esc(p.bank)} · ${esc(x.app || '')}</span><span>${esc(kdy)}</span></div>
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:4px 0">
        <span style="font-weight:700;color:var(--text)">${esc(p.merchant)}</span>
        <span style="font-weight:800;color:${p.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${p.type === 'income' ? '+' : '−'}${esc(String(p.amount))} ${esc(p.currency === 'CZK' ? 'Kč' : p.currency)}</span></div>
      ${nav.proti && !p.vyber && typeof ucetNorm === 'function' && ucetNorm(nav.proti.slice(5)) ? (() => { const _c = ucetNorm(nav.proti.slice(5)), _j = ucetJmeno(_c);
        return `<button type="button" class="btn btn-ghost btn-sm" style="font-size:.7rem;margin:2px 0" onclick="inboxUcetPojmenuj('${esc(_c)}')">🏦 ${esc(_c)} ${_j ? `= <b>${esc(_j)}</b> ✎` : '· 🏷️ Pojmenovat účet'}</button>`; })() : ''}
      ${u ? `<div style="font-size:.76rem;color:#93c5fd;background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.3);border-radius:8px;padding:6px 8px;margin:6px 0">🧾 K téhle platbě máš naskenovanou účtenku <b>${esc(u.name || '')}</b> ${esc(kc(u.amount || u.amt))} (${esc(u.date)}) – je podrobnější, spoj je a nová transakce nevznikne.</div>` : ''}
      ${nDup ? `<div style="font-size:.7rem;color:#8b93ad;margin:2px 0">📎 Banka poslala tutéž platbu ${nDup + 1}× – ukazuji jednou (ostatní se označí jako duplikát).</div>` : ''}
      ${nav.duvod.map(_duvodHTML).join('')}
      ${sh ? `<div style="font-size:.76rem;color:#e9d5ff;background:rgba(167,139,250,.12);border:1px solid rgba(167,139,250,.35);border-radius:8px;padding:6px 8px;margin:6px 0">🔁 Vypadá to na platbu opakované šablony <b>${esc(sh.nazev)}</b> ${esc(kc(p.amount))} se splatností ${esc(_ibDatum(sh.splatnost))}.
        ${sh.druh === 'zapsana' ? `Šablona ji už zapsala k ${esc(_ibDatum(sh.tx.date))} – spojením dostane skutečné datum ${esc(_ibDatum(p.date))} a nová transakce nevznikne.`
          : `Zaplaceno předem – zapíše se jako platba šablony k ${esc(_ibDatum(p.date))} a v den splatnosti se už nezapíše.`}</div>` : ''}
      ${mUkaz ? `<div style="font-size:.74rem;color:#fbbf24;margin:6px 0">⚠️ Možná už zapsáno: ${esc(m.name || '')} ${esc(kc(m.amount || m.amt))} (${esc(m.date)})</div>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px">
        <select class="fi" id="ib_cat_${esc(id)}" style="font-size:.78rem" onchange="inboxPodkat('${esc(id)}')"><option value="">📂 Kategorie…</option>${cats.map(c => `<option value="${esc(c.id)}"${c.id === catVyb ? ' selected' : ''}>${esc((c.icon || '') + ' ' + c.name)}</option>`).join('')}
          ${invest.length ? `<optgroup label="📈 Investice a spoření">${invest.map(c => `<option value="${esc(c.id)}"${c.id === catVyb ? ' selected' : ''}>${esc((c.icon || '') + ' ' + c.name)}</option>`).join('')}</optgroup>` : ''}
          ${_wal.length > 1 ? `<optgroup label="${p.type === 'income' ? '↔️ Přesun z vlastní peněženky' : '↔️ Přesun do vlastní peněženky'}">${_wal.map(w => `<option value="presun:${esc(w.id)}"${'presun:' + w.id === presunVyb ? ' selected' : ''}>↔️ ${esc(w.name)}</option>`).join('')}</optgroup>` : ''}</select>
        ${/* v12.72 (Milan: „u notifikací si nemohu zařadit podkategorii“) */''}
        <select class="fi" id="ib_sub_${esc(id)}" style="font-size:.78rem" aria-label="Podkategorie">${inboxPodkatOpt(D, catVyb, nav.subcat)}</select>
        <select class="fi" id="ib_wal_${esc(id)}" style="font-size:.78rem"><option value="">👛 Peněženka…</option>${walOpt(walVyb)}</select>
        <input class="fi" id="ib_name_${esc(id)}" value="${esc(nav.nazev || p.merchant)}" style="font-size:.78rem" placeholder="Název">
        <select class="fi" id="ib_pay_${esc(id)}" style="font-size:.78rem" title="Typ platby"><option value="">💳 Typ platby…</option>${_pays.map(t => `<option value="${esc(t.id)}"${t.id === nav.pay ? ' selected' : ''}>${esc((t.icon ? t.icon + ' ' : '') + t.name)}</option>`).join('')}</select>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        ${u ? `<button class="btn btn-sm btn-primary" onclick="inboxSpojitSUctenkou('${esc(id)}','${esc(u.id)}')">🧾 Spojit s účtenkou</button><button class="btn btn-sm" onclick="inboxPrijmout('${esc(id)}')">➕ Přesto nová transakce</button>`
          : sh ? `<button class="btn btn-sm btn-primary" onclick="inboxSablonaSpojit('${esc(id)}')">🔁 Je to platba šablony ${esc(sh.nazev)}</button><button class="btn btn-sm" onclick="inboxPrijmout('${esc(id)}')">➕ Přesto nová transakce</button>`
          : `<button class="btn btn-sm btn-primary" onclick="inboxPrijmout('${esc(id)}')">✅ Přidat do Transakcí</button>`}
        <button class="btn btn-ghost btn-sm" onclick="inboxZahodit('${esc(id)}')">✕ Zahodit</button></div>
    </div>`;
  };
  el.innerHTML = `<div class="card" style="margin-bottom:12px">
      <div style="font-weight:700;font-size:.9rem;color:var(--text);margin-bottom:4px">📲 Notifikace z telefonu <span style="font-size:.6rem;background:rgba(251,191,36,.2);color:var(--debt);padding:1px 6px;border-radius:4px;font-weight:700">BETA</span></div>
      <div style="font-size:.74rem;color:#a8aec8;line-height:1.5">Android aplikace <b>FinanceFlow Inbox</b> čte notifikace jen z bankovních aplikací, které si v ní vybereš, a posílá je sem. Nic se nezapíše samo – každou platbu potvrdíš, spojíš s naskenovanou účtenkou, nebo zahodíš.</div>
      ${_inboxStahnoutHTML(zar.length > 0)}
      ${zar.length ? `<div style="margin-top:8px">${zar.map(([dev, z]) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:.78rem;padding:4px 0;border-top:1px solid var(--border)">
          <span>📱 ${esc(z && z.name || 'Telefon')} <span style="color:#8b93ad">· propojeno ${z && z.kdy ? new Date(z.kdy).toLocaleDateString('cs-CZ') : ''}</span></span>
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem" onclick="inboxOdpoj('${esc(dev)}')">Odpojit</button></div>`).join('')}</div>` : ''}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
        <input class="fi" id="ib_kod" maxlength="9" placeholder="Kód z telefonu" style="flex:1 1 160px;font-size:.82rem;text-transform:uppercase;letter-spacing:.12em">
        <button class="btn btn-sm" onclick="inboxParuj()">🔗 ${zar.length ? 'Propojit další telefon' : 'Propojit telefon'}</button>
        <button class="btn btn-ghost btn-sm" onclick="_inbox=null;inboxRender()">🔄 Načíst</button></div>
    </div>
    ${prevzeti.length ? `<div class="card" style="margin-bottom:12px;border:1px solid rgba(96,165,250,.4)">
      <div style="font-weight:700;font-size:.84rem;color:var(--text);margin-bottom:6px">🧾 Účtenka převezme platbu z notifikace (${prevzeti.length})</div>
      ${prevzeti.map(({ n, u }) => `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;font-size:.78rem;padding:5px 0;border-top:1px solid var(--border)">
        <span>📲 ${esc(n.name || '')} ${esc(kc(n.amount || n.amt))} (${esc(n.date)}) ↔ 🧾 ${esc(u.name || '')} ${esc(kc(u.amount || u.amt))}</span>
        <button class="btn btn-sm btn-primary" onclick="inboxPrevzit('${esc(n.id)}')">Převzít účtenkou</button></div>`).join('')}
      <div style="font-size:.68rem;color:#8b93ad;margin-top:4px">Transakce z notifikace se smaže, peněženka se přenese na transakci účtenky (účtenka má položky a kategorie).</div></div>` : ''}
    ${(() => { const z = inboxZapamatovane(); if (!z.length) return '';
      const radek = r => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.76rem;padding:5px 0;border-top:1px solid var(--border)">
          <span style="min-width:0">${r.druh === 'penezenka' ? (r.klic.startsWith('karta:') ? '💳' : '🏦') : '🧾'} ${esc(_inboxKlicText(r.klic))} → <b>${r.druh === 'penezenka' ? esc(_walN(r.wallet)) : esc(_catN(r.catId)) + (r.nazev ? ' · ' + esc(r.nazev) : '')}</b></span>
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem;flex-shrink:0" title="Zapomenout" onclick="inboxZapomen('${r.druh}','${esc(r.klic)}')">✕</button></div>`;
      return `<details class="card" style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:700;font-size:.84rem;color:var(--text)">🧠 Zapamatované karty a účty (${z.length})</summary>
        <div style="font-size:.7rem;color:#a8aec8;margin:6px 0 2px;line-height:1.5">Aplikace si to pamatuje při ✅ Přidat: karta nebo tvůj účet → peněženka, účet příjemce / odesílatele → kategorie a název, převod na tvůj účet → přesun. ✕ zapomene.</div>
        ${z.map(radek).join('')}</details>`; })()}
    ${(() => { const jm = typeof ucetJmena === 'function' ? Object.entries(ucetJmena()) : [];   // v13.15 (TODO-419)
      return `<details class="card" style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:700;font-size:.84rem;color:var(--text)">🏷️ Pojmenované účty (${jm.length})</summary>
        <div style="font-size:.7rem;color:#a8aec8;margin:6px 0 2px;line-height:1.5">Jméno se ukáže místo čísla účtu v Transakcích i tady v Doručených a použije se při importu výpisu. Pojmenovat jde i v okně transakce (🏷️ pod Názvem).</div>
        ${jm.sort((a, b) => a[1].localeCompare(b[1], 'cs')).map(([k, j]) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.76rem;padding:5px 0;border-top:1px solid var(--border)">
          <span style="min-width:0">🏦 ${esc(k)} → <b>${esc(j)}</b></span>
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem;flex-shrink:0" title="Změnit jméno (prázdné = zrušit)" onclick="inboxUcetPojmenuj('${esc(k)}')">✎</button></div>`).join('')}
        <button class="btn btn-sm" style="margin-top:6px;font-size:.74rem" onclick="inboxUcetPojmenuj('')">➕ Pojmenovat účet</button></details>`; })()}
    <div style="font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#a8aec8;margin:4px 0 8px">📥 Doručené (${cekaji.length})</div>
    ${cekaji.length ? cekaji.map(karta).join('') : `<div style="font-size:.78rem;color:#8b93ad;margin-bottom:12px">${zar.length ? 'Zatím nic nového z telefonu.' : 'Propoj telefon – v aplikaci FinanceFlow Inbox klepni na „Propojit s FinanceFlow“ a kód opiš sem.'}</div>`}`;
}
//  v12.39 (Milan: „notifikace pro Revolut mi nedovoluje zapsat transakci“): ✎ Zapsat ručně dřív text jen
//  vložil do pole „Vložit notifikaci z banky“ a notifikaci ZAHODIL – tam ho ale rozpoznával stejný parser,
//  který ho už nepoznal, takže nešlo nic zapsat a notifikace byla pryč. Teď se otevře formulář nové
//  transakce předvyplněný z notifikace (typ, částka, měna, datum, název, poznámka s textem) a notifikace
//  se označí jako vyřízená až po uložení. Zavřený formulář ji nechá v Doručených.
function inboxOdhad(x) {
  const t = String((x && (x.text || x.title)) || '').replace(/\s+/g, ' ').trim(), cele = inboxText(x || {});
  const mena = c => ({ '€': 'EUR', '$': 'USD', '£': 'GBP', 'Kč': 'CZK', 'kč': 'CZK' })[c] || String(c || 'CZK').toUpperCase();
  const m = cele.match(/([€$£])\s*(\d[\d\s]*(?:[.,]\d{1,2})?)/) || cele.match(/(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(Kč|kč|CZK|€|EUR|\$|USD|£|GBP)(?![A-Za-z])/);
  let amount = 0, currency = 'CZK';
  if (m) {
    const [cislo, cur] = /^[€$£]$/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
    amount = parseFloat(String(cislo).replace(/\s/g, '').replace(',', '.')) || 0; currency = mena(cur);
  }
  const type = /posílá|poslal|zaslal|přijat|příchozí|obdržel|připsán|received|sent you|refund|vrácen/i.test(cele) ? 'income' : 'expense';
  const name = t.replace(/^[^:]{1,25}:\s*/, '').split(/[.!]\s/)[0].slice(0, 60).trim();
  return { amount, currency, type, name, date: _inboxDatum(x && x.postedAt) };
}
function inboxRucne(id) {
  const x = (_inbox || {})[id]; if (!x) return;
  if (typeof openAddTx !== 'function') { const t = document.getElementById('smsInput'); if (t) t.value = inboxText(x); return; }
  const o = inboxOdhad(x);
  openAddTx();
  if (typeof setTxType === 'function') setTxType(o.type);
  if (typeof renderCatPicker === 'function') renderCatPicker();
  const nastav = (el, v) => { const e = document.getElementById(el); if (e && v != null && v !== '') e.value = v; };
  nastav('txName', o.name); nastav('txDate', o.date);
  if (o.amount > 0) nastav('txAmt', String(o.amount));   // pole typu number – desetinná tečka
  ['updateTxConverter', 'updateTxCzkField'].forEach(f => { if (typeof window[f] === 'function') window[f](); });
  nastav('txNote', ('📲 z notifikace ' + (x.app || '') + ': ' + inboxText(x)).slice(0, 200));
  if (o.currency !== 'CZK' && typeof setTxCurOverride === 'function') setTxCurOverride(o.currency);
  if (typeof _txNactiKurzDne === 'function') _txNactiKurzDne();   // v12.40: kurz ČNB ke dni notifikace
  window._inboxPoUlozeni = async () => { await _inboxStav(id, { stav: 'prijato', rucne: true }); await _inboxDupyVyrid(id); if (document.getElementById('inboxBox')) inboxRender(); };
}
Object.assign(window, { inboxUcetPojmenuj, inboxTypPlatby, inboxNavrh, inboxZapamatovane, inboxZapomen, inboxDuplikaty, inboxIdent, inboxBankaZAppky, inboxObchodnik, inboxProtiucet, inboxNacti, inboxRender, inboxParuj, inboxOdpoj, inboxOdpojVse, inboxPrijmout, inboxSpojitSUctenkou, inboxZahodit, inboxPrevzit, inboxRucne,
  inboxRozpoznej, inboxUctenkaK, inboxMoznaZapsano, inboxPrevzetiUctenkou, inboxText, inboxOdhad,
  inboxPocetNovych, inboxOdznak, inboxOdznakObnov });
