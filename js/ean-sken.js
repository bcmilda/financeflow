// FinanceFlow · v13.31 · ean-sken.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  S24 (TODO-306 + TODO-308): ČÁROVÝ KÓD K POLOŽCE ÚČTENKY
//  cesta: Účtenky → 📸 Skenovat → editor účtenky → 📷 u položky
//
//  Na účtence EAN není, jen zkratka („K EXO VLOCK"). Uživatel vyfotí kód na
//  obalu a appka se dozví, co to doopravdy je (název, značka, gramáž, Nutri-Score…).
//  Zároveň vznikne spojení „obchod + zkratka → EAN", přes které Mapa položek
//  pozná stejný výrobek v různých obchodech.
//
//  Živá kamera, a když nejde (starší telefon, appka z Play), „📸 Vyfotit kód" = fotka z fotoaparátu.
//  v12.53 (Milan): přibylo i ruční zadání čísla pod čarami – když čáry přečíst nejdou.
//
//  Data jdou přes worker (/ean): databáze chtějí vlastní User-Agent, výsledek
//  se sdílí v community/eanProdukty. Klient do komunity nikdy nezapisuje.
// ══════════════════════════════════════════════════════

const EAN_WORKER = (typeof WORKER_URL !== 'undefined' && WORKER_URL) || 'https://misty-limit-0523.bc-milda.workers.dev';
const EAN_ZXING = ['https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js',
                   'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js'];

let _eanStav = { i: -1, cil: null, stream: null, bezi: false, detektor: null, zxing: null, vysledek: null };
const EAN_DB = 'https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app';
let _eanProdukty = {}, _eanAliasy = null;
//  v13.09: kódy, které se nepodařilo načíst (bez sítě) – nezůstanou v seznamech „načítám…“ navždy
//  a hromadné načítání je nezkouší dokola. Po návratu sítě se zkusí znovu.
const _eanZkouseno = new Set();
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('online', () => _eanZkouseno.clear());

// ── čistá logika (testuje tools/smoke_ean_sken.js) ──
function eanKontrola(kod) {
  const s = String(kod || '').replace(/\D/g, '');
  if (![8, 12, 13, 14].includes(s.length)) return false;
  const c = s.split('').map(Number), k = c.pop();
  let sum = 0; c.reverse().forEach((n, j) => { sum += n * (j % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === k;
}
//  Kód z obchodu (prefix 2): vážené zboží, pečivo – mezi obchody nic nespojí.
function eanJeObchodni(kod) { const s = String(kod || ''); return (s.length === 13 || s.length === 8) && s[0] === '2'; }

//  Klíč spojení „obchod + zkratka". Musí sedět s workerem (/^[a-z0-9_,-]{3,150}$/)
//  a s normKey – jinak by „K EXO VLOCK 500G" a „k exo vlock 500 g" byly dva záznamy.
//  Gramáž v klíči ZŮSTÁVÁ: 250 g a 500 g jsou dva různé kódy.
function eanAliasKlic(obchod, raw) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const nk = (typeof normKey === 'function') ? normKey : nn;
  //  v12.77: bez vlastního sjednocení názvů (true) – klíč sdílí komunita, sloučení obchodů ho nesmí změnit
  const o = nn((typeof normalizeStoreName === 'function') ? normalizeStoreName(obchod || '', true) : (obchod || '')) || 'obchod';
  const k = nk(raw || '');
  if (!k) return '';
  return (o + '__' + k).replace(/ /g, '_').replace(/\./g, ',').replace(/[^a-z0-9_,-]/g, '').slice(0, 150);
}
Object.assign(window, { eanKontrola, eanJeObchodni, eanAliasKlic });

async function eanDotaz(telo) {
  const token = await window._currentUser?.getIdToken?.();
  if (!token) throw new Error('Čárový kód funguje jen po přihlášení.');
  const r = await fetch(EAN_WORKER + '/ean', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify(telo),
  });
  let d = null; try { d = await r.json(); } catch (e) {}
  if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || ('Server odpověděl ' + r.status));
  return d;
}

// ── S24 (v11.09): data pro kartu výrobku v Mapě položek ──
//  Výrobek čteme přímo z community/eanProdukty (číst smí každý přihlášený,
//  zapisuje jen worker). Vlastní spojení „obchod + zkratka → EAN" leží
//  v users/{uid}/eanAliasy (zapisuje worker při přiřazení).
//  v13.09: jenCist = jen přečíst kartu z databáze, NIKDY ji neposílat přes worker (obnova karty, AI
//  doplnění českého názvu = placené volání ean_ai). Pro hromadné seznamy – K vyřízení, Moje výrobky,
//  hledání v Nákupním seznamu. Otevření jedné karty dál volá bez jenCist (doplnění názvu zůstává).
async function eanNactiProdukt(ean, jenCist) {
  if (!ean) return null;
  if (_eanProdukty[ean] !== undefined) return _eanProdukty[ean];
  try {
    const t = await window._currentUser?.getIdToken?.(); if (!t) return null;
    const r = await fetch(`${EAN_DB}/community/eanProdukty/${ean}.json?auth=${t}`);
    _eanProdukty[ean] = (r.ok ? await r.json() : null) || null;
  } catch (e) { if (typeof _eanZkouseno !== 'undefined') _eanZkouseno.add(ean); return null; }
  if (jenCist) return _eanProdukty[ean];
  //  S24 (v11.25, Milan: „proč český název chybí, když je 5 zdrojů?"): výrobek
  //  uložený dřív, než worker uměl AI (bez aiKdy), se doplnil jen při novém
  //  skenu. Karta ho četla přímo z databáze, takže zůstal bez českého názvu.
  //  Teď ho karta jednou pošle přes worker, ten AI zavolá a výsledek uloží.
  const p = _eanProdukty[ean];
  //  S26 (v11.82, Milan: „za jak dlouho se spárují nová data z Open Food Facts?“): karta se čte přímo
  //  z databáze a worker ji obnovuje jen při skenu po 90 dnech. Starší karta se teď obnoví i při
  //  otevření (na pozadí, worker sloučí – ruční úpravy zůstanou).
  //  v12.87 (Milan: „jak se karty obnoví?“): karta ze starší verze workeru (kv < 3 – bez palmového oleje
  //  a složek) se obnoví i při otevření, ne až při skenu. Jednou za běh appky na kód.
  //  (když se níž karta stejně posílá přes worker kvůli AI, druhý dotaz není potřeba – worker obnoví obojí)
  const _ai = p && p.stav === 'nalezeno' && !p.aiKdy && !p.nazevCesky;
  const _stara = p && p.stav === 'nalezeno' && !(p.kv >= 3) && !_ai && !(window._eanKvObnoveno || (window._eanKvObnoveno = {}))[ean];
  if (_stara) window._eanKvObnoveno[ean] = 1;
  if (p && ((p.kdy && Date.now() - p.kdy > 90 * 86400000) || _stara)) {
    eanDotaz({ ean }).then(d => { if (d && d.produkt) _eanProdukty[ean] = d.produkt; }).catch(() => {});
  }
  if (_ai) {
    try { const d = await eanDotaz({ ean }); if (d && d.produkt) _eanProdukty[ean] = d.produkt; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNactiProdukt');}
  }
  return _eanProdukty[ean];
}
async function eanNactiAliasy(vynutit) {
  if (typeof _eanHlidejUid === 'function') _eanHlidejUid();   // S26: jiný účet = jiná spojení
  if (_eanAliasy && !vynutit) return _eanAliasy;
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if (!uid || !t) return _eanAliasy || {};
    const r = await fetch(`${EAN_DB}/users/${uid}/eanAliasy.json?auth=${t}`);
    const v = (r.ok ? await r.json() : null) || {};
    if ((window._currentUser && window._currentUser.uid) === uid) _eanAliasy = v;   // S26: mezitím jiný účet = zahodit
  } catch (e) { _eanAliasy = _eanAliasy || {}; }
  return _eanAliasy;
}
//  S24 (v11.23): synchronní přístup k už načteným výrobkům (pro zařazení do taxonomie).
function eanProduktZCache(ean) { return (ean && _eanProdukty[ean]) || null; }
//  Načte výrobky pro víc kódů najednou (Mapa položek po otevření).
async function eanNactiVse(eany, jenCist) {
  const zk = typeof _eanZkouseno !== 'undefined' ? _eanZkouseno : new Set();
  const u = [...new Set((eany || []).filter(e => e && _eanProdukty[e] === undefined && !zk.has(e)))];
  await Promise.all(u.slice(0, 80).map(e => eanNactiProdukt(e, jenCist)));
  return u.length;
}
//  v13.09 (Milan: „proč se mi při skenování účtenky vždy ukazuje taková velká tabulka?“): eanNactiVse
//  načte najednou nejvýš 80 kódů a seznamy ho volaly jen jednou. Se stovkou naskenovaných kódů
//  zbytek visel navždy „načítám…“ a v 📷 K vyřízení se ukázala celá historie skenů. Teď po dávkách
//  do konce (nejvýš 10 × 80), po každé dávce se seznam překreslí. Jen čtení – bez workeru a AI.
async function eanNactiVseDavky(eany, poDavce) {
  let nacteno = 0;
  for (let i = 0; i < 10; i++) {
    const n = await eanNactiVse(eany, true);
    if (!n) break;
    nacteno += Math.min(n, 80);
    if (typeof poDavce === 'function') poDavce();
    if (n <= 80) break;
  }
  return nacteno;
}
//  Název výrobku pro zobrazení: český z databáze → český od AI → původní.
//  v11.24: tvůj vlastní český název má přednost (platí jen pro tebe).
//  v13.11 (Milan: „název karty = Obal – CZ popisek, přitom názvy z českého popisku bývají krkolomné –
//  ‚ovocný nápoj z koncentrátu jahodový‘, a na přední straně je ‚Jahodový džus‘ nebo ‚Relax jahoda‘. Název
//  karty bych prohodil, a když je výrobek napárovaný přes Open Food Facts, nechal název podle nich česky“).
//  Pořadí: 1) český název z Open Food Facts, 2) přední strana obalu (tvůj opis, pak z fotky komunity),
//  3) tvůj opis CZ popisku, 4) fotka CZ popisku, 5) český návrh / původní název.
//  (Dřív S25 v11.57: tvůj opis → CZ popisek → databáze.)
function eanNazevVyrobku(p, ean) {
  if (p && p.nazevCesky && p.nazev && p.zdroj !== 'fotka obalu') return p.nazev;
  const kl = ean ? 'e' + String(ean).replace(/\D/g, '') : '';
  const lok = kl && typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.karty ? S.uiCfg.karty[kl] : null;
  const obal = (lok && typeof lok === 'object' && lok.nazevObal) || (p && p.nazevObal) || '';
  if (obal) return String(obal);
  const moje = ean && _eanMojeNazvy && _eanMojeNazvy[ean] && _eanMojeNazvy[ean].nazev;
  if (moje) return moje;
  return p ? (p.nazevPopisek || p.nazevCs || p.nazev || '') : '';
}
Object.assign(window, { eanProduktZCache, eanNactiVse, eanNactiVseDavky, eanNazevVyrobku });

function eanAliasPro(obchod, raw) {
  const zkus = o => { const k = eanAliasKlic(o, raw);
    if (k && typeof eanJeViceDruhu === 'function' && eanJeViceDruhu(k, true)) return '';   // v11.94: víc druhů = nevíme který
    return (k && _eanAliasy && _eanAliasy[k] && _eanAliasy[k].ean) || ''; };
  //  v12.78: když u tohohle názvu obchodu spojení není, zkusí sloučené varianty (🔀 Sjednocení názvů obchodů)
  return zkus(obchod) || eanObchodySestry(obchod).reduce((a, o) => a || zkus(o), '');
}
//  v12.78 (Milan: „sloučíš názvy obchodů, ale paměť čárových kódů bude dál patřit špatně zapsanému názvu?
//  Potřebuji, aby se i název obchodu spároval s čárovým kódem, i když se název přenese špatně“).
//  Klíč spojení (obchod + zkratka) zůstává podle názvu z účtenky – sdílí ho komunita. Při hledání kódu se ale
//  vyzkouší i všechny ostatní názvy, které máš sloučené pod stejný obchod. Řetězce (Kaufland × „Kaufland Česká
//  republika v.o.s.“, Penny, Albert, Lidl, Tesco, Billa, Globus, CBA) sjednocují pevná pravidla už v klíči.
let _eanSestry = null, _eanSestryPodpis = '';
function eanObchodySestry(obchod) {
  if (typeof S === 'undefined' || !S || typeof normalizeStoreName !== 'function') return [];
  const A = S.uiCfg && S.uiCfg.obchodAliasy; if (!A || typeof A !== 'object' || !Object.keys(A).length) return [];
  const rc = Array.isArray(S.receipts) ? S.receipts : [], tx = Array.isArray(S.transactions) ? S.transactions : [];
  const podpis = rc.length + ':' + tx.length + ':' + JSON.stringify(A);
  if (!_eanSestry || podpis !== _eanSestryPodpis) {
    const m = new Map();
    const pridej = o => { if (!o) return; const z = normalizeStoreName(o, true), k = normalizeStoreName(o); if (z === k && !m.has(k)) return;
      (m.get(k) || m.set(k, new Set()).get(k)).add(z); };
    rc.forEach(r => pridej(r && r.store));
    tx.forEach(t => pridej(t && (t.receiptStore || t.storeName)));
    m.forEach((v, k) => { if (rc.some(r => r && normalizeStoreName(r.store, true) === k)) v.add(k); });   // jednotný název může být i název z účtenek
    _eanSestry = m; _eanSestryPodpis = podpis;
  }
  const z = normalizeStoreName(obchod || '', true), g = _eanSestry.get(normalizeStoreName(obchod || ''));
  return g ? [...g].filter(x => x !== z) : [];
}
window.eanObchodySestry = eanObchodySestry;

//  Semafor nutričních hodnot na 100 g podle britského systému „traffic light"
//  (Food Standards Agency): zelená = nízký obsah, oranžová = střední, červená = vysoký.
const EAN_SEMAFOR = {
  tuky: [3, 17.5, 'Tuky'], nasycene: [1.5, 5, 'z toho nasycené'],
  cukry: [5, 22.5, 'Cukry'], sul: [0.3, 1.5, 'Sůl'],
};
function eanSemaforUroven(klic, hodnota) {
  const h = EAN_SEMAFOR[klic]; if (!h || hodnota == null) return null;
  return hodnota <= h[0] ? 'nizka' : hodnota > h[1] ? 'vysoka' : 'stredni';
}
function eanNutriceHTML(n) {
  if (!n || !Object.keys(n).length) return '';
  const barva = { nizka: '#34d399', stredni: '#fbbf24', vysoka: '#f87171' };
  const slovo = { nizka: 'nízký', stredni: 'střední', vysoky: 'vysoký', vysoka: 'vysoký' };
  const fmt = v => String(v).replace('.', ',');
  const pasky = Object.keys(EAN_SEMAFOR).filter(k => n[k] != null).map(k => {
    const [, vys, nazev] = EAN_SEMAFOR[k]; const u = eanSemaforUroven(k, n[k]);
    const sirka = Math.max(4, Math.min(100, n[k] / (vys * 1.5) * 100));
    return `<div style="margin:5px 0">
      <div style="display:flex;justify-content:space-between;font-size:.74rem"><span style="color:#a8aec8">${nazev}</span>
        <span style="color:var(--text)">${fmt(n[k])} g <span style="color:${barva[u]};font-size:.66rem">· ${slovo[u]}</span></span></div>
      <div style="height:6px;border-radius:3px;background:var(--border);overflow:hidden;margin-top:3px">
        <div style="width:${sirka}%;height:100%;background:${barva[u]}"></div></div>
    </div>`;
  }).join('');
  //  S26 (v11.82, Milan: „proč není bar u energie, bílkovin a sacharidů?“): semafor (zelená/oranžová/červená)
  //  existuje jen pro tuky, nasycené, cukry a sůl. U ostatních je pruh NEUTRÁLNÍ – kolik % referenčního
  //  denního příjmu dospělého dá 100 g (EU 1169/2011: 2 000 kcal, 50 g bílkovin, 260 g sacharidů;
  //  vláknina 25 g podle EFSA). Hodnotí se jen to, pro co je pravidlo; zbytek je informace.
  const ri = [['kcal', 'Energie', ' kcal', 2000], ['bilkoviny', 'Bílkoviny', ' g', 50], ['sacharidy', 'Sacharidy', ' g', 260], ['vlaknina', 'Vláknina', ' g', 25]]
    .filter(([k]) => n[k] != null)
    .map(([k, l, j, ref]) => { const pct = Math.round(n[k] / ref * 100);
      return `<div style="margin:5px 0">
      <div style="display:flex;justify-content:space-between;font-size:.74rem"><span style="color:#a8aec8">${l}</span>
        <span style="color:var(--text)">${k === 'kcal' && typeof ffEnergie === 'function' ? ffEnergie(n.kcal, n.kj) : fmt(n[k]) + j} <span style="color:#93c5fd;font-size:.66rem">· ${pct} % denní dávky</span></span></div>
      <div style="height:6px;border-radius:3px;background:var(--border);overflow:hidden;margin-top:3px">
        <div style="width:${Math.max(3, Math.min(100, pct))}%;height:100%;background:#60a5fa"></div></div>
    </div>`; }).join('');
  return `${ri}${pasky}<div style="font-size:.62rem;color:#8b93ad;margin-top:4px;line-height:1.45">Modrý pruh = % referenčního denního příjmu ve 100 g (2 000 kcal, 50 g bílkovin, 260 g sacharidů, 25 g vlákniny). Semafor jen u tuků, cukrů a soli, kde je pravidlo.</div>`;
}
Object.assign(window, { eanNactiProdukt, eanNactiAliasy, eanAliasPro, eanNutriceHTML, eanSemaforUroven });

// ── okno skeneru ──
function eanOkno() {
  let o = document.getElementById('eanOkno');
  if (o) return o;
  o = document.createElement('div');
  o.id = 'eanOkno';
  o.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(8,10,20,.96);display:flex;flex-direction:column;align-items:center;overflow:auto;padding:16px 14px calc(16px + env(safe-area-inset-bottom))';
  o.innerHTML = `
    <div style="width:100%;max-width:460px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <div style="font-weight:700;font-size:.95rem;flex:1;color:var(--text)">📷 Čárový kód k položce</div>
        <button onclick="eanZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button>
      </div>
      <div id="eanPolozka" style="font-size:.78rem;color:#a8aec8;margin-bottom:6px"></div>
      <div style="font-size:.72rem;color:#a8aec8;line-height:1.5;margin-bottom:10px;background:var(--surface2);border-radius:9px;padding:8px 10px">
        💡 Na účtence je jen zkratka. Čárový kód z obalu řekne, co to <b style="color:var(--text)">přesně je</b> – název, značku, gramáž, složení a Nutri-Score –
        a aplikace pak pozná stejný výrobek i v jiném obchodě. Stačí jednou; ostatním uživatelům se kód ke stejné zkratce nabídne sám.</div>
      <button id="eanNebalene" class="btn btn-ghost" style="display:none;width:100%;justify-content:center;margin-bottom:10px;border-color:rgba(251,146,60,.5);color:#fdba74" onclick="nebaleneZeSkeneru()">🥖 Nemá kód – je nebalené (pečivo, ovoce, zelenina)</button>
      <div id="eanKamera" style="position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3;display:none">
        <video id="eanVideo" playsinline muted onclick="eanZaostri()" style="width:100%;height:100%;object-fit:cover"></video>
        <div style="position:absolute;left:10%;right:10%;top:42%;height:16%;border:2px solid #60a5fa;border-radius:10px;box-shadow:0 0 0 999px rgba(0,0,0,.25);pointer-events:none"></div>
      </div>
      <div id="eanZprava" style="font-size:.8rem;color:var(--text);margin:10px 0;line-height:1.5"></div>
      <div id="eanTlacitka" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm" id="eanSvetlo" style="display:none" onclick="eanSvetlo()">🔦 Světlo</button>
        <button class="btn btn-sm" id="eanZoom" style="display:none" onclick="eanZoom()">🔍 Přiblížit</button>
        <button class="btn btn-sm" id="eanJas" style="display:none" onclick="eanJas()">🔅 Ztmavit</button>
        <button class="btn btn-sm" id="eanKameraDalsi" style="display:none" onclick="eanDalsiKamera()">🔄 Kamera</button>
        <label class="btn btn-sm" style="cursor:pointer">📸 Vyfotit kód
          <input type="file" accept="image/*" capture="environment" style="display:none" onchange="eanZFotky(this.files[0]);this.value=''">
        </label>
        <label class="btn btn-sm" style="cursor:pointer">🖼️ Ze souboru
          <input type="file" accept="image/*" style="display:none" onchange="eanZFotky(this.files[0]);this.value=''">
        </label>
      </div>
      <div id="eanFotoNahled" style="display:none;margin-top:10px"></div>
      <div style="display:flex;gap:8px;margin-top:10px;align-items:center">
        <input id="eanRucneVstup" type="text" inputmode="numeric" autocomplete="off" maxlength="18" placeholder="⌨️ Číslo pod čarami (13 číslic)" aria-label="Číslo pod čárovým kódem"
          onkeydown="if(event.key==='Enter')eanRucne()" style="flex:1;min-width:0;font:inherit;font-size:16px;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--border2);background:var(--bg);color:var(--text)">
        <button class="btn btn-sm" style="min-height:44px" onclick="eanRucne()">Použít</button>
      </div>
      <div id="eanVysledek" style="margin-top:12px"></div>
      <button class="btn" style="width:100%;margin-top:14px" onclick="eanZavri()">✕ Zavřít</button>
      <div style="font-size:.66rem;color:#a8aec8;margin-top:6px;text-align:center">Název, fotky i přiřazení se ukládají hned – zavřením nic neztratíš.</div>
      <div style="font-size:.66rem;color:#a8aec8;margin-top:10px">Data o výrobcích: Open Food Facts a sesterské databáze (licence ODbL).</div>
    </div>`;
  document.body.appendChild(o);
  return o;
}

function eanZprava(t, chyba) {
  const el = document.getElementById('eanZprava'); if (!el) return;
  el.style.color = chyba ? 'var(--expense)' : 'var(--text)';
  el.innerHTML = t;
}

//  Z editoru účtenky (index položky).
async function eanSkenuj(i, dalsiDruh) {
  const r = window._editReceipt; const it = r?.items?.[i];
  if (!it) return;
  return eanSkenujPolozku({ raw: it.name || '', obchod: r.store || '', ean: it.ean || '', eanNazev: it.eanNazev || '', i, ...(dalsiDruh ? { dalsiDruh: true } : {}) });
}
//  Obecně (editor i karta v Mapě položek): cil = {raw, obchod, ean?, i?, hotovo?(ean, produkt)}.
async function eanSkenujPolozku(cil) {
  _eanStav.cil = cil; _eanStav.i = cil.i != null ? cil.i : -1; _eanStav.vysledek = null;
  eanOkno();
  document.getElementById('eanPolozka').innerHTML =
    'Položka z účtenky: <b style="color:var(--text)">' + escHtml(cil.raw || '—') + '</b>'
    + (cil.obchod ? ' · ' + escHtml(cil.obchod) : '')
    + (cil.ean ? '<br>Teď přiřazeno: ' + escHtml(cil.ean) + (cil.eanNazev ? ' · ' + escHtml(cil.eanNazev) : '') : '');
  { const nb = document.getElementById('eanNebalene'); if (nb) nb.style.display = (!cil.volne && cil.raw && !cil.ean && typeof nebaleneVyber === 'function') ? 'flex' : 'none'; }   // v13.31
  document.getElementById('eanVysledek').innerHTML = '';
  await eanStartKamery();
}

// ══════════════════════════════════════════════════════
//  v12.53 (S29, Milan: „skener má problém zaměřit a přečíst kód na másle – bílá obrazovka, občas prosvítá kód,
//  nepomůže přiblížení ani ztmavení; z fotky nic; ruční zadání nelze“). Co bylo špatně a co je nově:
//   1) KAMERA: telefon s víc objektivy dal na „zadní kameru“ i širokoúhlý objektiv bez ostření → zblízka
//      rozmazaná bílá plocha. Teď se vybírá zadní kamera, která UMÍ průběžně ostřit, volba se pamatuje
//      a jde přepnout tlačítkem 🔄. Žádá se 1920×1080 (dřív 1280).
//   2) VZDÁLENOST: telefon neostří blíž než ~10 cm. Skener začíná na 2× přiblížení, takže ho držíš dál
//      (kód je ostrý a bez odlesku). Klepnutí do obrazu znovu zaostří.
//   3) ČTENÍ: kromě původního čtení se každou vteřinu zkusí i ZVÝRAZNĚNÝ výřez rámečku (červený kanál +
//      kontrast – modré čáry na lesklé fólii) a druhá čtečka (ZXing), ne jen ta vestavěná.
//   4) FOTKA: víc pokusů (zvýraznění, obě čtečky). Když čáry přečíst nejdou (rozmazaná fotka), ukáže se
//      fotka a pole na číslo pod čarami.
//   5) RUČNÍ ZADÁNÍ: pole „⌨️ Číslo pod čarami“ – kontrolní číslice ohlídá překlep.
// ══════════════════════════════════════════════════════
//  Zvýraznění pro čtečku (čistá funkce nad polem RGBA, testuje smoke_v1253.js):
//   • šedá z ČERVENÉHO kanálu – modrá i černá čára jsou v něm tmavé
//   • MÍSTNÍ roztažení kontrastu: obraz se rozdělí na 16 svislých pruhů, v každém se najde 3. a 97. percentil
//     a mezi pruhy se plynule přechází. Odlesk na fólii zesvětlí jen část kódu – celkové roztažení by ho
//     nespravilo, místní ano (ověřeno na simulaci: kód s odleskem 80–90 % čistý nepřečte, zvýrazněný ano).
function eanZvyrazni(px, w, h) {
  const N = 16, lo = new Float32Array(N), hi = new Float32Array(N), cx = new Float32Array(N);
  for (let b = 0; b < N; b++) {
    const x0 = Math.floor(b * w / N), x1 = Math.floor((b + 1) * w / N), hist = new Uint32Array(256); let n = 0;
    for (let y = 0; y < h; y += 2) { let j = (y * w + x0) << 2; for (let x = x0; x < x1; x++, j += 4) { hist[px[j]]++; n++; } }
    let a = 0, l = 0, u = 255; const c = n * 0.03;
    for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= c) { l = v; break; } }
    a = 0; for (let v = 255; v >= 0; v--) { a += hist[v]; if (a >= c) { u = v; break; } }
    lo[b] = l; hi[b] = u; cx[b] = (x0 + x1) / 2;
  }
  const L = new Float32Array(w), K = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    let b = 0; while (b < N - 1 && cx[b + 1] < x) b++;
    const t = x <= cx[0] ? 0 : (b >= N - 1 ? 0 : Math.min(1, (x - cx[b]) / (cx[b + 1] - cx[b])));
    const b2 = Math.min(N - 1, b + 1), l = lo[b] + (lo[b2] - lo[b]) * t, u = hi[b] + (hi[b2] - hi[b]) * t;
    L[x] = l; K[x] = 255 / Math.max(12, u - l);
  }
  for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j += 4) {
    let v = (px[j] - L[x]) * K[x]; v = v < 0 ? 0 : v > 255 ? 255 : v; px[j] = px[j + 1] = px[j + 2] = v;
  }
  return px;
}
//  Výběr zadních kamer ze seznamu zařízení (čistá funkce). Bez popisků (před povolením) vrací všechny.
function eanZadniKamery(zarizeni) {
  const v = (zarizeni || []).filter(d => d && d.kind === 'videoinput');
  const zadni = v.filter(d => /back|rear|environment|zadn/i.test(d.label || ''));
  return zadni.length ? zadni : v;
}
//  Přečte kód z plátna všemi dostupnými způsoby: vestavěná čtečka → ZXing, obojí i na zvýrazněném obraze.
async function eanCtiPlatno(cv, jenZvyraznene) {
  const zkus = async (c) => {
    if (_eanStav.detektor) { try { const k = (await _eanStav.detektor.detect(c)).find(x => eanKontrola(x.rawValue)); if (k) return k.rawValue; } catch (e) {} }
    if (_eanStav.zxing) { try { const r = _eanStav.zxing.decodeFromCanvas(c), t = r && r.getText(); if (t && eanKontrola(t)) return t; } catch (e) {} }
    return null;
  };
  let kod = jenZvyraznene ? null : await zkus(cv);
  if (kod) return kod;
  try {
    const ctx = cv.getContext('2d', { willReadFrequently: true }), d = ctx.getImageData(0, 0, cv.width, cv.height);
    eanZvyrazni(d.data, cv.width, cv.height); ctx.putImageData(d, 0, 0);
    kod = await zkus(cv);
  } catch (e) {}
  return kod;
}
//  Druhá čtečka (ZXing) na pozadí – i když má telefon vestavěnou.
function eanNactiZxing() {
  if (_eanStav.zxing || _eanStav.zxingNacitam) return;
  _eanStav.zxingNacitam = true;
  (async () => {
    for (const url of EAN_ZXING) {
      try {
        if (!window.ZXingBrowser) await ffNactiSkript(url);   // v13.14 (A23): s otiskem SRI
        _eanStav.zxing = new window.ZXingBrowser.BrowserMultiFormatReader(); break;
      } catch (e) {}
    }
    _eanStav.zxingNacitam = false;
  })();
}
// ══════════════════════════════════════════════════════
//  v12.63 (Milan: „pokud nepřečte čáry, ale přečte číslo, tak to taky stačí – čtení zdarma v telefonu“):
//  ČTENÍ ČÍSLIC POD ČARAMI. Když čáry nejdou přečíst, přečte se text pod nimi (Tesseract, běží v telefonu,
//  žádné AI, nic se nikam neposílá). Knihovna se stáhne až při první potřebě (~7 MB, pak v mezipaměti).
//  Přijme se jen číslo, které projde kontrolní číslicí – jinak by se šedé šmouhy četly jako kód.
// ══════════════════════════════════════════════════════
const EAN_TESS_JS = ['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js', 'https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js'];
const EAN_TESS_CESTY = { workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1', langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int' };
let _eanOcr = null, _eanOcrNacitam = null;
//  Z textu OCR vybere kód: skupiny číslic na řádku (EAN-13 se tiskne „8 594001 234565“) se skládají jen
//  po celých skupinách – žádné posuvné okno, to by kontrolou náhodou prošlo u každého desátého šumu.
function eanCislaZTextu(text) {
  const nalez = [];
  String(text || '').split(/\n+/).forEach(radek => {
    const g = (radek.replace(/[OoQD]/g, '0').replace(/[Il|]/g, '1').match(/\d+/g)) || [];
    for (let i = 0; i < g.length; i++) {
      let s = '';
      for (let j = i; j < g.length && s.length < 14; j++) {
        s += g[j];
        if ((s.length === 13 || s.length === 8 || s.length === 12) && eanKontrola(s)) nalez.push(s);
      }
    }
  });
  const u = [...new Set(nalez)].sort((a, b) => (b.length === 13) - (a.length === 13) || b.length - a.length);
  return u.length ? u[0] : null;
}
async function eanOcrPriprav() {
  if (_eanOcr) return _eanOcr;
  if (_eanOcrNacitam) return _eanOcrNacitam;
  _eanOcrNacitam = (async () => {
    for (const url of EAN_TESS_JS) {
      try {
        if (!window.Tesseract) await ffNactiSkript(url);   // v13.14 (A23): s otiskem SRI
        const w = await window.Tesseract.createWorker('eng', 1, Object.assign({ logger: () => {} }, EAN_TESS_CESTY));
        await w.setParameters({ tessedit_char_whitelist: '0123456789 ', tessedit_pageseg_mode: '6' });
        _eanOcr = w; return w;
      } catch (e) { console.warn('[ean-ocr]', e && e.message); }
    }
    return null;
  })();
  try { return await _eanOcrNacitam; } finally { _eanOcrNacitam = null; }
}
//  Přečte číslice z plátna: celé, spodní polovina, zvětšená šedá spodní třetina.
async function eanCislaZPlatna(cv) {
  const w = await eanOcrPriprav(); if (!w || !cv || !cv.width) return null;
  const vyrez = (y0, y1, k) => {
    const c = document.createElement('canvas'), sh = Math.max(1, Math.round(cv.height * (y1 - y0)));
    c.width = Math.round(cv.width * k); c.height = Math.round(sh * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.filter = 'grayscale(1) contrast(1.6)';
    x.drawImage(cv, 0, Math.round(cv.height * y0), cv.width, sh, 0, 0, c.width, c.height);
    return c;
  };
  const k = Math.min(2, 1400 / Math.max(1, cv.width));
  for (const c of [cv, vyrez(0.5, 1, k), vyrez(0.62, 1, k)]) {
    try { const r = await w.recognize(c); const kod = eanCislaZTextu(r && r.data && r.data.text); if (kod) return kod; } catch (e) {}
  }
  return null;
}

//  Ruční zadání čísla pod čarami.
function eanRucne() {
  const i = document.getElementById('eanRucneVstup'); if (!i) return;
  const s = String(i.value || '').replace(/\D/g, '');
  if (!s) { i.focus(); return; }
  if (!eanKontrola(s)) { eanZprava(`Číslo <b>${escHtml(s)}</b> nesedí (${s.length} číslic, kontrolní číslice nevychází). Opiš všechny číslice pod čarami – obvykle 13, na malých obalech 8.`, true); i.focus(); return; }
  eanStopKamery(); i.value = ''; eanFotoNahled(null); eanNalezen(s);
}
function eanFotoNahled(url) {
  const el = document.getElementById('eanFotoNahled'); if (!el) return;
  if (_eanStav.nahledUrl) { try { URL.revokeObjectURL(_eanStav.nahledUrl); } catch (e) {} _eanStav.nahledUrl = null; }
  if (!url) { el.innerHTML = ''; el.style.display = 'none'; return; }
  _eanStav.nahledUrl = url; el.style.display = 'block';
  el.innerHTML = `<img src="${url}" alt="Vyfocený kód" style="width:100%;max-height:46vh;object-fit:contain;border-radius:12px;background:#000;touch-action:pinch-zoom pan-x pan-y">`;
}
//  Přepnutí na další zadní kameru (🔄) – volba se pamatuje.
async function eanDalsiKamera() {
  const k = _eanStav.kamery || []; if (k.length < 2) return;
  const ted = k.findIndex(d => d.deviceId === _eanStav.kameraId);
  const dalsi = k[(ted + 1) % k.length];
  try { localStorage.setItem('ff_eanKamera', dalsi.deviceId); } catch (e) {}
  eanStopKamery(); await eanStartKamery(dalsi.deviceId);
}
//  Klepnutí do obrazu = zaostřit znovu.
async function eanZaostri() {
  const t = _eanStav.stream && _eanStav.stream.getVideoTracks()[0]; if (!t || !t.getCapabilities) return;
  const f = t.getCapabilities().focusMode || [];
  try {
    if (f.includes('single-shot')) { await t.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] }); setTimeout(() => { if (f.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); }, 900); }
    else if (f.includes('continuous')) { await t.applyConstraints({ advanced: [{ focusMode: 'manual' }] }).catch(() => {}); await t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); }
  } catch (e) {}
}
async function _eanOtevriKameru(id) {
  const roz = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  try {
    return await navigator.mediaDevices.getUserMedia({ video: id ? Object.assign({ deviceId: { exact: id } }, roz) : Object.assign({ facingMode: { ideal: 'environment' } }, roz) });
  } catch (e1) {
    if (e1.name === 'OverconstrainedError' || e1.name === 'NotFoundError') return await navigator.mediaDevices.getUserMedia({ video: id ? true : { facingMode: { ideal: 'environment' } } });
    throw e1;
  }
}
const _eanUmiOstrit = s => { try { const t = s.getVideoTracks()[0]; return ((t.getCapabilities ? t.getCapabilities() : {}).focusMode || []).includes('continuous'); } catch (e) { return false; } };

async function eanStartKamery(vynucenaId) {
  eanZprava('⏳ Zapínám kameru…');
  eanFotoNahled(null);
  //  1) kamera hned po kliknutí (Android chce žádost přímo z dotyku)
  let ulozena = null; try { ulozena = localStorage.getItem('ff_eanKamera'); } catch (e) {}
  try {
    try { _eanStav.stream = await _eanOtevriKameru(vynucenaId || ulozena || null); }
    catch (e0) { if (vynucenaId || ulozena) { try { localStorage.removeItem('ff_eanKamera'); } catch (e) {} _eanStav.stream = await _eanOtevriKameru(null); } else throw e0; }
    //  seznam zadních kamer (popisky jsou až po povolení)
    try { _eanStav.kamery = eanZadniKamery(await navigator.mediaDevices.enumerateDevices()); } catch (e) { _eanStav.kamery = []; }
    //  první spuštění: když vybraný objektiv neumí ostřit a je na výběr, najdi takový, který umí
    if (!vynucenaId && !ulozena && !_eanUmiOstrit(_eanStav.stream) && _eanStav.kamery.length > 1) {
      const ted = (_eanStav.stream.getVideoTracks()[0].getSettings() || {}).deviceId;
      for (const d of _eanStav.kamery) {
        if (d.deviceId === ted) continue;
        let s2 = null; try { s2 = await _eanOtevriKameru(d.deviceId); } catch (e) { continue; }
        if (_eanUmiOstrit(s2)) { _eanStav.stream.getTracks().forEach(t => t.stop()); _eanStav.stream = s2; try { localStorage.setItem('ff_eanKamera', d.deviceId); } catch (e) {} break; }
        s2.getTracks().forEach(t => t.stop());
      }
    }
  } catch (e) {
    eanZprava('Kamera se nespustila' + (e && e.name ? ' (' + escHtml(e.name) + ')' : '') + '. Použij <b>📸 Vyfotit kód</b>, nebo napiš číslo pod čarami do pole níž.', true);
    return;
  }
  const v = document.getElementById('eanVideo');
  document.getElementById('eanKamera').style.display = 'block';
  v.srcObject = _eanStav.stream;
  try { await v.play(); } catch (e) {}
  try {
    const t = _eanStav.stream.getVideoTracks()[0];
    _eanStav.kameraId = (t.getSettings() || {}).deviceId || null;
    const c = t.getCapabilities ? t.getCapabilities() : {};
    if (c.torch) document.getElementById('eanSvetlo').style.display = '';
    const adv = [];
    if ((c.focusMode || []).includes('continuous')) adv.push({ focusMode: 'continuous' });
    if ((c.exposureMode || []).includes('continuous')) adv.push({ exposureMode: 'continuous' });
    if ((c.whiteBalanceMode || []).includes('continuous')) adv.push({ whiteBalanceMode: 'continuous' });
    if (adv.length) t.applyConstraints({ advanced: adv }).catch(() => {});
    _eanStav.zoomKrok = 0; _eanStav.jasKrok = 0;
    const bz = document.getElementById('eanZoom');
    if (c.zoom && c.zoom.max > 1) {
      bz.style.display = '';
      //  začít na 2× – telefon se drží dál, kde ostří (krok 1 v eanZoom = 2×)
      const z = Math.min(c.zoom.max, 2);
      if (z > (c.zoom.min || 1)) { t.applyConstraints({ advanced: [{ zoom: z }] }).then(() => { _eanStav.zoomKrok = 1; bz.textContent = `🔍 ${Math.round(z * 10) / 10}×`; }).catch(() => {}); }
    }
    if (c.exposureCompensation && c.exposureCompensation.min < 0) document.getElementById('eanJas').style.display = '';
    const bk = document.getElementById('eanKameraDalsi');
    if (bk) { const k = _eanStav.kamery || []; bk.style.display = k.length > 1 ? '' : 'none'; const i = k.findIndex(d => d.deviceId === _eanStav.kameraId); bk.textContent = `🔄 Kamera ${i >= 0 ? i + 1 : 1}/${k.length}`; }
  } catch (e) {}
  //  2) čtečka až po kameře – když se nenačte, zbývá fotka a ruční zadání
  eanZprava('⏳ Připravuji čtečku…');
  const jak = await eanPripravCtecku();
  if (!jak) { eanZprava('Čtečku se nepodařilo načíst (jsi online?). Zkus <b>📸 Vyfotit kód</b>, nebo napiš číslo pod čarami.', true); return; }
  eanNactiZxing();
  eanZprava('Namiř kameru na čárový kód a drž telefon asi <b>15–20 cm</b> od obalu (blíž neostří). Klepnutím do obrazu zaostříš.');
  _eanStav.bezi = true; _eanStav.start = Date.now(); _eanStav.radaDana = false; _eanStav.ocrBezi = false; _eanStav.ocrPosl = 0;
  eanSmyckaZive();
}

async function eanPripravCtecku() {
  if (_eanStav.detektor || _eanStav.zxing) return true;
  if ('BarcodeDetector' in window) {
    try {
      const f = await window.BarcodeDetector.getSupportedFormats();
      if (f.includes('ean_13')) { _eanStav.detektor = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); return true; }
    } catch (e) {}
  }
  for (const url of EAN_ZXING) {
    try {
      if (!window.ZXingBrowser) await ffNactiSkript(url);   // v13.14 (A23): s otiskem SRI
      _eanStav.zxing = new window.ZXingBrowser.BrowserMultiFormatReader();
      return true;
    } catch (e) {}
  }
  return false;
}

//  Živé čtení: 4× za vteřinu vestavěná čtečka nad obrazem; každý 4. pokus navíc výřez rámečku
//  (plná šířka, prostřední polovina výšky) – nejdřív čistý přes ZXing, pak zvýrazněný oběma čtečkami.
async function eanSmyckaZive() {
  const v = document.getElementById('eanVideo');
  const cv = document.createElement('canvas');
  const nasel = k => { navigator.vibrate?.(60); eanStopKamery(); eanNalezen(k); };
  let n = 0;
  while (_eanStav.bezi) {
    n++;
    try {
      if (_eanStav.detektor) {
        const k = (await _eanStav.detektor.detect(v)).find(x => eanKontrola(x.rawValue));
        if (k) return nasel(k.rawValue);
      }
      if ((n % 4 === 0 || !_eanStav.detektor) && v.videoWidth) {
        const sw = v.videoWidth, sh = Math.round(v.videoHeight * 0.5), sy = Math.round(v.videoHeight * 0.25), k = Math.min(1, 1280 / sw);
        cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
        cv.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, sy, sw, sh, 0, 0, cv.width, cv.height);
        const kod = await eanCtiPlatno(cv, false);
        if (kod && _eanStav.bezi) return nasel(kod);
      }
    } catch (e) {}
    //  v12.63: po 6 s bez čar zkus v pozadí číslice pod nimi (jeden pokus naráz, celý snímek)
    if (Date.now() - _eanStav.start > 6000 && !_eanStav.ocrBezi && v.videoWidth && Date.now() - (_eanStav.ocrPosl || 0) > 2500) {
      _eanStav.ocrBezi = true; _eanStav.ocrPosl = Date.now();
      if (!_eanOcr) eanZprava('🔢 Čáry nejdou – zkouším přečíst <b>číslice pod nimi</b> (první načtení chvíli trvá)…');
      const c2 = document.createElement('canvas'), kk = Math.min(1, 1600 / v.videoWidth);
      c2.width = Math.round(v.videoWidth * kk); c2.height = Math.round(v.videoHeight * kk);
      c2.getContext('2d').drawImage(v, 0, 0, c2.width, c2.height);
      eanCislaZPlatna(c2).then(kod => { _eanStav.ocrBezi = false; if (kod && _eanStav.bezi) nasel(kod); }).catch(() => { _eanStav.ocrBezi = false; });
    }
    if (!_eanStav.radaDana && Date.now() - _eanStav.start > 9000) {
      _eanStav.radaDana = true;
      eanZprava('Nejde to? <b>Oddal telefon</b> (15–20 cm) a klepni do obrazu pro zaostření' + ((_eanStav.kamery || []).length > 1 ? ', zkus <b>🔄 jinou kameru</b>' : '') + ', u lesklého obalu ho nakloň, ať se neleskne. Nebo napiš <b>číslo pod čarami</b> do pole níž.');
    }
    await new Promise(r => setTimeout(r, 250));
  }
}

//  Fotka místo živé kamery. Přečte kód z obrázku oběma čtečkami, i ze zvýrazněného obrazu.
async function eanZFotky(soubor) {
  if (!soubor) return;
  eanStopKamery();
  eanZprava('⏳ Čtu kód z fotky…');
  const ok = await eanPripravCtecku();
  if (!ok) { eanZprava('Čtečku se nepodařilo načíst (jsi online?). Napiš číslo pod čarami do pole níž.', true); try { eanFotoNahled(URL.createObjectURL(soubor)); } catch (e) {} return; }
  eanNactiZxing();
  //  S26 (v11.72): fotka z telefonu (12–50 Mpx) se čte zmenšená (1600, pak 2600 px) a hned se uvolní – paměť.
  let kod = null;
  try {
    for (const max of [1600, 2600]) { kod = await eanKodZObrazku(soubor, max); if (kod) break; }
    //  ZXing se mohl dočíst až teď → ještě jeden pokus s ním
    if (!kod && !_eanStav.zxing) { for (let i = 0; i < 12 && _eanStav.zxingNacitam; i++) await new Promise(r => setTimeout(r, 250)); if (_eanStav.zxing) kod = await eanKodZObrazku(soubor, 1600); }
  } catch (e) { kod = null; }
  if (kod && eanKontrola(kod)) { eanFotoNahled(null); eanNalezen(kod); return; }
  //  v12.63: čáry ne → číslice pod nimi (v telefonu, zdarma)
  eanZprava('🔢 Čáry z fotky nejdou – čtu <b>číslice pod nimi</b>…');
  try { kod = await eanCislaZFotky(soubor); } catch (e) { kod = null; }
  if (kod && eanKontrola(kod)) { eanFotoNahled(null); eanNalezen(kod); return; }
  //  čáry přečíst nejdou (rozmazané, zmačkaná fólie) → ukázat fotku a nechat opsat číslo pod čarami
  try { eanFotoNahled(URL.createObjectURL(soubor)); } catch (e) {}
  eanZprava('Čáry se z fotky přečíst nepodařilo (bývá to rozmazáním nebo odleskem). <b>Opiš číslo pod čarami</b> do pole níž – fotku si můžeš přiblížit prsty. Nebo vyfoť znovu z větší dálky, ostře.', true);
  const i = document.getElementById('eanRucneVstup'); if (i) { try { i.scrollIntoView({ block: 'center' }); } catch (e) {} }
}
async function eanKodZObrazku(soubor, max) {
  let bmp = null, cv = null, url = null;
  try {
    if (window.createImageBitmap) {
      try {
        const b0 = await window.createImageBitmap(soubor, { resizeWidth: max, resizeQuality: 'high' });
        //  na výšku je delší strana výška → podruhé podle výšky, ať se nezvětšuje ani nemrzačí
        if (b0.height > b0.width * 1.05 && b0.height > max) { b0.close && b0.close(); bmp = await window.createImageBitmap(soubor, { resizeHeight: max, resizeQuality: 'high' }); }
        else bmp = b0;
      } catch (e) { bmp = null; }
    }
    if (!bmp) {
      url = URL.createObjectURL(soubor);
      bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    }
    const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight, k = Math.min(1, max / Math.max(w0, h0));
    cv = document.createElement('canvas'); cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
    cv.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, cv.width, cv.height);
    if (bmp.close) { bmp.close(); } bmp = null;
    return await eanCtiPlatno(cv, false);      // v12.53: obě čtečky, čistý i zvýrazněný obraz
  } finally {
    if (bmp && bmp.close) bmp.close();
    if (cv) { cv.width = 0; cv.height = 0; }
    if (url) URL.revokeObjectURL(url);
  }
}
async function eanCislaZFotky(soubor) {
  let cv = null;
  try {
    //  zmenšeně (fotka z telefonu má 12–50 Mpx) – stejně jako eanKodZObrazku
    let bmp = null;
    if (window.createImageBitmap) { try { bmp = await window.createImageBitmap(soubor, { resizeWidth: 1800, resizeQuality: 'high' }); if (bmp.height > bmp.width * 1.05) { bmp.close && bmp.close(); bmp = await window.createImageBitmap(soubor, { resizeHeight: 1800, resizeQuality: 'high' }); } } catch (e) { bmp = null; } }
    if (!bmp) bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(soubor); });
    const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight, k = Math.min(1, 1800 / Math.max(w0, h0));
    cv = document.createElement('canvas'); cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
    return await eanCislaZPlatna(cv);
  } finally { if (cv) { cv.width = 0; cv.height = 0; } }
}
window.eanKodZObrazku = eanKodZObrazku; window.eanCislaZTextu = eanCislaZTextu; window.eanCislaZPlatna = eanCislaZPlatna; window.eanCislaZFotky = eanCislaZFotky; window.eanZoom = eanZoom; window.eanJas = eanJas;
Object.assign(window, { eanZvyrazni, eanZadniKamery, eanRucne, eanDalsiKamera, eanZaostri });

function eanStopKamery() {
  _eanStav.bezi = false;
  try { _eanStav.zxing && _eanStav.zxing.reset && _eanStav.zxing.reset(); } catch (e) {}
  if (_eanStav.stream) { _eanStav.stream.getTracks().forEach(t => t.stop()); _eanStav.stream = null; }
  const k = document.getElementById('eanKamera'); if (k) k.style.display = 'none';
  const s = document.getElementById('eanSvetlo'); if (s) s.style.display = 'none';
  ['eanZoom', 'eanJas', 'eanKameraDalsi'].forEach(id => { const b = document.getElementById(id); if (b) b.style.display = 'none'; });
}
async function eanZoom() {
  const t = _eanStav.stream && _eanStav.stream.getVideoTracks()[0]; if (!t || !t.getCapabilities) return;
  const c = t.getCapabilities().zoom; if (!c) return;
  const kroky = [c.min || 1, Math.min(c.max, 2), Math.min(c.max, 3)].filter((v, i, a) => a.indexOf(v) === i);
  _eanStav.zoomKrok = ((_eanStav.zoomKrok || 0) + 1) % kroky.length;
  const z = kroky[_eanStav.zoomKrok];
  try { await t.applyConstraints({ advanced: [{ zoom: z }] }); } catch (e) {}
  const b = document.getElementById('eanZoom'); if (b) b.textContent = z > (c.min || 1) ? `🔍 ${Math.round(z * 10) / 10}×` : '🔍 Přiblížit';
}
async function eanJas() {
  const t = _eanStav.stream && _eanStav.stream.getVideoTracks()[0]; if (!t || !t.getCapabilities) return;
  const c = t.getCapabilities().exposureCompensation; if (!c) return;
  const kroky = [0, Math.max(c.min, -1), Math.max(c.min, -2)].filter((v, i, a) => a.indexOf(v) === i);
  _eanStav.jasKrok = ((_eanStav.jasKrok || 0) + 1) % kroky.length;
  const v = kroky[_eanStav.jasKrok];
  try { await t.applyConstraints({ advanced: [{ exposureMode: 'continuous', exposureCompensation: v }] }); } catch (e) {}
  const b = document.getElementById('eanJas'); if (b) b.textContent = v < 0 ? `🔅 ${v}` : '🔅 Ztmavit';
}

async function eanSvetlo() {
  const t = _eanStav.stream && _eanStav.stream.getVideoTracks()[0]; if (!t) return;
  try { await t.applyConstraints({ advanced: [{ torch: !(t.getSettings().torch) }] }); } catch (e) {}
}

function eanZavri() {
  eanStopKamery(); eanFotoNahled(null);
  const o = document.getElementById('eanOkno'); if (o) o.remove();
  if (typeof eanNaskenovaneKresli === 'function') setTimeout(eanNaskenovaneKresli, 0);   // S25
}

// ── výsledek ──
const EAN_NUTRI_BARVA = { a: '#038141', b: '#85bb2f', c: '#fecb02', d: '#ee8100', e: '#e63e11' };
//  v12.86 (Výživa fáze 4, Milan: „NOVA 1–4 jen na pruhovém baru s ukazatelem“): míra zpracování
//  jako jeden řádek – 4 dílky od zelené po červenou, zvýrazněný ten, kam výrobek patří.
const EAN_NOVA = [null, ['nezpracované', '#22c55e'], ['kulinářská surovina', '#a3e635'], ['zpracované', '#f59e0b'], ['ultrazpracované', '#ef4444']];
function eanNovaPruhHTML(nova) {
  const n = Number(nova); if (![1, 2, 3, 4].includes(n)) return '';
  const [nazev, barva] = EAN_NOVA[n];
  const dily = [1, 2, 3, 4].map(i => `<div style="flex:1;height:${i === n ? 10 : 6}px;border-radius:3px;background:${EAN_NOVA[i][1]};opacity:${i === n ? 1 : .28}${i === n ? ';box-shadow:0 0 0 2px var(--surface2),0 0 0 3px ' + barva : ''}"></div>`).join('');
  return `<div class="ean-nova" title="NOVA: míra průmyslového zpracování – 1 nezpracované (ovoce, mouka), 2 kulinářská surovina (olej, cukr), 3 zpracované (sýr, chléb), 4 ultrazpracované (sladkosti, instantní jídla)" style="margin-top:8px">
    <div style="display:flex;justify-content:space-between;gap:8px;font-size:.68rem;color:#a8aec8"><span>Míra zpracování (NOVA)</span><b style="color:${barva}">${n} · ${nazev}</b></div>
    <div style="display:flex;gap:3px;align-items:center;margin-top:5px;height:12px">${dily}</div></div>`;
}
//  v12.86: palmový olej z analýzy složení Open Food Facts (p.palma: 'ano' | 'mozna' | 'ne').
//  „ne“ se neukáže, když obal už nese štítek „bez palmového oleje“ (byl by dvakrát).
function eanPalmaHTML(p, pad) {
  if (!p || !p.palma) return '';
  pad = pad || '2px 7px';
  if (p.palma === 'ne') return (p.stitky || []).includes('bez palmového oleje') ? ''
    : `<span title="Podle složení (Open Food Facts) neobsahuje palmový olej" style="border:1px solid #34d39966;color:var(--income);border-radius:6px;padding:${pad};font-size:.7rem">bez palmového oleje</span>`;
  const ano = p.palma === 'ano';
  return `<span title="${ano ? 'Ve složení je palmový olej / tuk' : 'Některá složka může obsahovat palmový olej'} (Open Food Facts)" style="border:1px solid ${ano ? '#f9731666' : '#fbbf2466'};color:${ano ? '#fb923c' : '#fbbf24'};border-radius:6px;padding:${pad};font-size:.7rem">🌴 ${ano ? 'palmový olej' : 'může obsahovat palmový olej'}</span>`;
}

function eanKartaHTML(p, ean) {
  //  S25 (v11.51): co bylo na účtence – bez toho se u neznámého kódu nedalo poznat, co to je
  const zUct = (typeof eanNazvyZUctenek === 'function') ? eanNazvyZUctenek(ean) : [];
  const naUct = zUct.length ? `<div style="font-size:.72rem;color:#c9cede;margin-top:3px">🧾 Na účtence: <b>${zUct.slice(0, 3).map(escHtml).join(', ')}</b></div>` : '';
  if (!p || p.stav !== 'nalezeno') {
    return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px;font-size:.8rem;line-height:1.5">
      <b>Kód ${escHtml(ean)}</b> zatím nezná žádná databáze.${naUct}${typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[ean] ? `<br>Tvůj název: <b>${escHtml(_eanMojeNazvy[ean].nazev)}</b>` : ''}<br>
      <button class="btn btn-ghost btn-sm" style="margin:8px 0 6px" onclick="eanKartaForm('${escHtml(ean)}')">✍️ Založit celou kartu (název, značka, balení, druh)</button><br>
      <span style="color:#a8aec8">Přiřadit se i tak vyplatí: položka tím dostane jednoznačnou identitu a ve všech obchodech se spojí se stejným výrobkem. Pak v kartě výrobku stačí 📸 vyfotit obal, nebo ho přidej do <a href="https://world.openfoodfacts.org/cgi/product.pl?type=search_or_add&code=${encodeURIComponent(ean)}" target="_blank" rel="noopener" style="color:#60a5fa">Open Food Facts</a>.</span>
    </div>`;
  }
  const mn = p.mnozstvi ? `${p.mnozstvi.hodnota >= 1000 ? (p.mnozstvi.hodnota / 1000).toLocaleString('cs-CZ') + (p.mnozstvi.jednotka === 'g' ? ' kg' : ' l') : p.mnozstvi.hodnota + ' ' + p.mnozstvi.jednotka}` : '';
  const ns = p.nutriscore ? `<span title="Nutri-Score: celková nutriční kvalita (A nejlepší, E nejhorší)" style="background:${EAN_NUTRI_BARVA[p.nutriscore]};color:#fff;font-weight:800;border-radius:6px;padding:2px 7px;font-size:.72rem">Nutri-Score ${p.nutriscore.toUpperCase()}</span>` : '';
  const nova = eanPalmaHTML(p);   // v12.86: NOVA je pruh pod štítky (eanNovaPruhHTML), tady palmový olej
  const stitky = (p.stitky || []).map(s => `<span style="border:1px solid #34d39966;color:var(--income);border-radius:6px;padding:2px 7px;font-size:.7rem">${escHtml(s)}</span>`).join('');
  return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px;display:flex;gap:12px">
    ${p.foto ? `<img src="${escHtml(p.foto)}" alt="" style="width:76px;height:76px;object-fit:contain;background:#fff;border-radius:10px;flex-shrink:0">` : ''}
    <div style="flex:1;min-width:0">
      <div style="font-weight:700;font-size:.9rem;color:var(--text);overflow-wrap:anywhere">${escHtml(eanNazevVyrobku(p) || '(bez názvu)')}${!p.nazevCesky && !p.nazevCs && p.nazev ? ' <span style="font-size:.64rem;color:#fbbf24;font-weight:500">(název není česky)</span>' : ''}</div>
      ${!p.nazevCesky && p.nazevCs && p.nazev ? `<div style="font-size:.64rem;color:#8b93ad">na obalu: ${escHtml(p.nazev)}</div>` : ''}
      <div style="font-size:.74rem;color:#a8aec8;margin-top:2px">${[escHtml(p.znacka || ''), escHtml(mn), escHtml(ean)].filter(Boolean).join(' · ')}</div>${naUct}
      ${p.konkretni ? `<div style="font-size:.72rem;color:#a8aec8;margin-top:3px">🗺️ ${escHtml([p.obecny, p.konkretni].filter(Boolean).join(' → '))}</div>` : ''}
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">${ns}${nova}${stitky}</div>
      ${eanNovaPruhHTML(p.nova)}
    </div>
  </div>${(p.nutriceObal || p.nutrice) ? `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-top:8px">
    <div style="font-size:.74rem;font-weight:700;margin-bottom:6px">Nutriční hodnoty na 100 ${(p.nutriceObal || p.nutrice || {}).na === 'ml' ? 'ml' : 'g'}${p.nutriceObal ? ' <span style="font-weight:500;color:#a8aec8">· ' + eanZivinyZdroj(p.nutriceObal) + '</span>' : ''}</div>${eanNutriceHTML(p.nutriceObal || p.nutrice)}</div>` : ''}${(p.slozeniObal || p.slozeni) ? `<details style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-top:8px">
    <summary style="font-size:.74rem;font-weight:700;cursor:pointer">Složení${p.slozeniObal ? ' <span style="font-weight:500;color:#a8aec8">· z fotky obalu</span>' : ''}</summary>
    <div style="font-size:.74rem;color:#c9cede;line-height:1.5;margin-top:6px">${escHtml(p.slozeniObal || p.slozeni)}</div></details>` : ''}`;
}
window.eanKartaHTML = eanKartaHTML;

//  Výsledek skenu v okně skeneru – v editoru účtenky „Přiřadit k položce“, při samostatném
//  skenu „Přiřadit k položce z účtenky“ (+ názvy a fotky). Volá se i po založení karty.
//  S25 (v11.54, Milan: „přiřazená položka má pořád Přiřadit k položce účtenky – je hotovo“):
//  výrobek už u položky účtenky je → místo hlavního tlačítka zelený stav. (v11.55: bez odkazu
//  „přiřadit i k jiné položce“ – stejný výrobek pod jinou zkratkou spojí aliasy obchod+zkratka.)
function eanPrirazeniHTML(ean) {
  const zUct = typeof eanNazvyZUctenek === 'function' ? eanNazvyZUctenek(ean) : [];
  //  S28 (v12.21, FIX-499, Milan: „udělal jsem chybu při přiřazování položky k účtence, jak to opravit?“):
  //  po přiřazení zbyl jen zelený stav bez tlačítka – ✕ Odebrat byl schovaný v seznamu, kam už nešlo.
  if (zUct.length) return `<div style="flex:1;min-width:200px;background:#34d39914;border:1px solid #34d39955;border-radius:10px;padding:8px 10px;font-size:.78rem">
      <b style="color:var(--income)">✓ Přiřazeno k položce z účtenky</b><div style="color:#c9cede;margin-top:2px">${zUct.slice(0, 3).map(escHtml).join(', ')}</div>
      <button class="btn btn-sm" style="margin-top:6px;font-size:.7rem" onclick="_eanVyberLimit=12;eanVyberPolozku()">✎ Změnit / ✕ Odebrat přiřazení</button></div>`;
  return `<button class="btn btn-primary" style="flex:1" onclick="_eanVyberLimit=12;eanVyberPolozku()">🔗 Přiřadit k položce z účtenky</button>`;
}
function eanVysledekKresli(ean, p) {
  const el = document.getElementById('eanVysledek'); if (!el) return;
  const volne = !!(_eanStav.cil && _eanStav.cil.volne);
  el.innerHTML = eanKartaHTML(p, ean)
    + (volne ? `<div style="margin-top:8px">${eanNazvyHTML(p && p.stav === 'nalezeno' ? p : {}, ean, 'sk')}${eanFotoTlacitkaHTML(ean, p, 'eanVolneObnov')}</div>` : '') + `
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:flex-start">
      ${volne ? eanPrirazeniHTML(ean) : `<button class="btn btn-primary" style="flex:1" onclick="eanPrirad()">✅ Přiřadit k položce</button>`}
      <button class="btn" onclick="document.getElementById('eanVysledek').innerHTML='';eanStartKamery()">↺ Skenovat znovu</button>
    </div>
    ${volne ? `<div style="margin-top:10px;padding:9px 11px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;font-size:.74rem;color:#c9cede;line-height:1.5">
      <b>Nechceš ho teď přiřazovat?</b> Nevadí – výrobek je uložený v 📦 <b>Moje výrobky</b> (Analýza účtenek → 🗺️ Mapa položek) a v 📷 K vyřízení. K položce ho přiřadíš, až budeš mít účtenku.
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">
        <button class="btn btn-sm" onclick="eanZavri();eanOtevriKartu('${escHtml(ean)}')">📦 Otevřít kartu výrobku</button>
        <button class="btn btn-ghost btn-sm" onclick="eanZavri()">Hotovo, přiřadím později</button></div></div>` : ''}`;
}

async function eanNalezen(kod) {
  const ean = String(kod).replace(/\D/g, '');
  if (eanJeObchodni(ean)) {
    eanZprava('Tohle je <b>kód obchodu</b> (vážené zboží, pečivo nebo akční štítek). Mezi obchody nic nespojí, takže ho nepřiřazuji. Hledej na obalu kód výrobce.', true);
    return;
  }
  eanZprava('⏳ Hledám výrobek ' + escHtml(ean) + '…');
  try {
    const d = await eanDotaz({ ean });
    _eanStav.vysledek = { ean, produkt: d.produkt || null };
    eanZapamatuj(ean);   // S25: naskenovaný výrobek zůstane v seznamu i po zavření okna
    eanZprava(d.produkt && d.produkt.stav === 'nalezeno' ? '✅ Nalezeno' + (d.produkt.zdroj ? ' · ' + escHtml(d.produkt.zdroj) : '') : '🤷 Kód je platný, výrobek zatím nikdo nezapsal.');
    if (d.produkt) _eanProdukty[ean] = d.produkt;
    eanVysledekKresli(ean, d.produkt);
  } catch (e) {
    eanZprava('⚠️ ' + escHtml(e.message || 'Hledání selhalo'), true);
  }
}

//  v13.11 (Milan: „omylem naskenuju špatný EAN k položce – máme nějakou ochranu z historických dat, že
//  tenhle kód patří k jinému názvu?“ – KLC Fazole 450 g dostala kód červené čočky): kód už máš u JINÉ
//  zkratky ve STEJNÉM obchodě (i sloučené názvy obchodu). V jiném obchodě se zkratky liší právem, tam se
//  nehlídá. Vrací nejčastější takovou zkratku {zkratka, n, nazev, obchod}, nebo null.
function eanKodJinde(ean, obchod, raw, D) {
  ean = String(ean || ''); if (!ean || !raw || typeof eanAliasKlic !== 'function') return null;
  D = D || ((typeof S !== 'undefined' && S) ? S : (typeof getData === 'function' ? getData() : {}));
  const nObch = o => typeof normalizeStoreName === 'function' ? normalizeStoreName(o || '') : String(o || '').toLowerCase().trim();
  const cilObchod = nObch(obchod), cilKlic = eanAliasKlic(obchod || '', raw);
  const jine = {};
  const zapocti = (store, it, datum) => {
    if (!it || !it.name || String(it.ean || '') !== ean || nObch(store) !== cilObchod) return;
    const k = eanAliasKlic(store || '', it.name); if (!k || k === cilKlic) return;
    if (typeof eanStejnaZkratka === 'function' && eanStejnaZkratka(k, cilKlic)) return;   // v13.31: jen jinak přečtený objem / písmeno DPH
    const j = jine[k] = jine[k] || { zkratka: it.name, n: 0, nazev: it.eanNazev || '', obchod: store || '', datum: '' };
    j.n++; if (!j.nazev && it.eanNazev) j.nazev = it.eanNazev; if (String(datum || '') > j.datum) j.datum = String(datum || '');
  };
  (D.receipts || []).forEach(r => ((r && r.items) || []).forEach(it => zapocti(r.store, it, r.date)));
  const vse = Object.values(jine).sort((a, b) => b.n - a.n);
  return vse[0] || null;
}
Object.assign(window, { eanKodJinde });

//  v13.17: kolikrát má zkratka (klíč obchod+zkratka) daný kód u JINÝCH položek – ostatní účtenky a ostatní
//  řádky upravované účtenky (ta se v editoru mění na kopii, uložená verze téže účtenky se nepočítá).
function eanStaryKodJinde(klic, ean, rEdit, iEdit, D) {
  ean = String(ean || ''); if (!klic || !ean) return 0;
  D = D || ((typeof S !== 'undefined' && S) ? S : getData());
  const idEdit = rEdit && rEdit.id != null ? String(rEdit.id) : null;
  let n = 0;
  (D.receipts || []).forEach(r => { if (!r || (idEdit !== null && String(r.id) === idEdit)) return;
    (r.items || []).forEach(it => { if (it && it.name && String(it.ean || '') === ean && eanAliasKlic(r.store, it.name) === klic) n++; }); });
  if (rEdit) (rEdit.items || []).forEach((it, i) => { if (i !== iEdit && it && it.name && String(it.ean || '') === ean && eanAliasKlic(rEdit.store, it.name) === klic) n++; });
  return n;
}
Object.assign(window, { eanStaryKodJinde });

async function eanPrirad() {
  const cil = _eanStav.cil || {}; const v = _eanStav.vysledek;
  if (!v) return;
  {
    const j = typeof eanKodJinde === 'function' ? eanKodJinde(v.ean, cil.obchod, cil.raw) : null;
    if (j && typeof confirm === 'function' && !confirm(`Pozor – tenhle kód už máš ${j.n}× u jiné položky v ${j.obchod || 'tomto obchodě'}:\n„${j.zkratka}“${j.nazev ? ' (' + j.nazev + ')' : ''}\n\nPatří opravdu k „${cil.raw}“?\n\nOK = přiřadit\nZrušit = naskenovat znovu`)) return;
  }
  const p = v.produkt && v.produkt.stav === 'nalezeno' ? v.produkt : null;
  //  V editoru se kód zapíše i k položce účtenky (uloží se s účtenkou).
  const r = window._editReceipt; const it = (cil.i >= 0) ? r?.items?.[cil.i] : null;
  //  v11.94: kód, který zkratka měla dosud (u položky nebo tvé spojení) – jiný kód = další druh
  const klic0 = eanAliasKlic(cil.obchod, cil.raw);
  //  v13.17 (Milan: „když jednu položku přeskenuju, má zůstat jen jeden zápis – ten nový“): položka už kód
  //  měla a ten kód NEMÁ žádná jiná položka se stejnou zkratkou (jiné účtenky, jiné řádky této) → byl to omyl
  //  a nový sken ho NAHRADÍ (zmizí i ze seznamu druhů a komunita ho téhle zkratce znovu nenabídne).
  //  Má-li starý kód i jiný nákup (jogurt: jeden název, víc příchutí), je to opravdu další druh → přidá se.
  const stary = (it && it.ean && String(it.ean) !== v.ean) ? String(it.ean) : '';
  //  v13.24 (Milan: „je zachována možnost mít více EAN kódů u stejného názvu?“): „📷 Jiný“ ve výběru druhů je
  //  VŽDY další druh – dřív se jediný nákup prvního druhu vzal jako omyl a druh zmizel.
  const opravaSkenu = !!(stary && klic0 && !cil.dalsiDruh && eanStaryKodJinde(klic0, stary, r, cil.i) === 0);
  window._eanNahrazeno = null;
  const predtim = [];
  if (stary && !opravaSkenu) predtim.push({ ean: it.ean, n: it.eanNazev || '' });
  if (klic0 && _eanAliasy && _eanAliasy[klic0] && _eanAliasy[klic0].ean && String(_eanAliasy[klic0].ean) !== v.ean
      && !(opravaSkenu && String(_eanAliasy[klic0].ean) === stary)) predtim.push(String(_eanAliasy[klic0].ean));
  if (opravaSkenu) {
    //  v13.24: u řádku položky jde jedním klepnutím vrátit („to byl jiný druh“)
    window._eanNahrazeno = { klic: klic0, stary, novy: v.ean, obchod: cil.obchod || '', raw: cil.raw || '', nazev: (it && it.eanNazev) || _eanNazevZCache(stary) || '', i: cil.i };
    const d0 = Object.assign({}, eanDruhy(klic0)); delete d0[stary]; _eanDruhyUloz(klic0, d0);
    if (typeof eanZapamatujOdmitnuti === 'function') eanZapamatujOdmitnuti(klic0, stary);
  }
  if (it) {
    it.ean = v.ean;
    if (p && eanNazevVyrobku(p)) it.eanNazev = eanNazevVyrobku(p).slice(0, 100); else delete it.eanNazev;
  }
  if (p) _eanProdukty[v.ean] = p;
  //  Spojení „obchod + zkratka → EAN" uloží worker (komunita bez uid).
  //  Když se to nepovede (offline), kód u položky zůstane a spojení se
  //  dá doplnit příštím skenem – účtenka se kvůli tomu nezdrží.
  const klic = eanAliasKlic(cil.obchod, cil.raw);
  if (klic && typeof eanZrusOdmitnuti === 'function') eanZrusOdmitnuti(klic, v.ean);   // S26: vědomé přiřazení ruší odmítnutí
  let hlaska = opravaSkenu ? '✅ Kód opraven – starý kód u položky nahrazen' : '✅ Kód přiřazen';
  const druh = klic ? eanDruhPridej(klic, v.ean, p ? eanNazevVyrobku(p, v.ean) : '', predtim) : { viceDruhu: false };
  if (druh.viceDruhu) {
    //  v13.25: další druh má v komunitě vlastní počítadlo (+1) a ostatním druhům se nic neubírá.
    //  Omylem naskenovaný kód, který tenhle sken nahradil, o svůj hlas přijde (−1).
    if (opravaSkenu) await eanHlasOdeber(klic, stary);
    const hl = await eanHlasDruhu(klic, v.ean, cil.obchod, cil.raw);
    hlaska = druh.novy ? '🔀 Přidán další druh – tahle zkratka vede k ' + eanDruhyKody(klic).length + ' výrobkům' : '✅ Druh vybrán';
    if (hl > 1) hlaska += ' · potvrzeno už ' + hl + '×';
    if (typeof save === 'function') save();
  } else if (klic) {
    try {
      const d = await eanDotaz({ ean: v.ean, potvrdit: true, klic, obchod: cil.obchod || '', raw: cil.raw || '' });
      if (d.alias && d.alias.pocet > 1) hlaska += ' · potvrzeno už ' + d.alias.pocet + '×';
      if (_eanAliasy) _eanAliasy[klic] = { ean: v.ean, kdy: Date.now() };
    } catch (e) { hlaska = '✅ Kód přiřazen (spojení s obchodem se uloží příště)'; }
  }
  eanZavri();
  if (it && typeof rpRender === 'function') rpRender();
  if (typeof cil.hotovo === 'function') cil.hotovo(v.ean, p);
  if (typeof showToast === 'function') showToast(hlaska);
}

//  v13.24: nahrazený kód byl ve skutečnosti další druh (jahodový / mango pod jednou zkratkou) → nechat oba.
function eanNechOba() {
  const n = window._eanNahrazeno; if (!n) return;
  window._eanNahrazeno = null;
  eanZrusOdmitnuti(n.klic, n.stary);
  eanDruhPridej(n.klic, n.novy, _eanNazevZCache(n.novy), [{ ean: n.stary, n: n.nazev }]);
  eanHlasDruhu(n.klic, n.stary, n.obchod, n.raw);   // v13.25: nahrazením přišel o hlas → vrátit (+1)
  if (typeof save === 'function') save();
  if (typeof rpRender === 'function') rpRender();
  if (typeof showToast === 'function') showToast('🔀 Zkratka teď vede k ' + eanDruhyKody(n.klic).length + ' druhům');
}
window.eanNechOba = eanNechOba;

Object.assign(window, { eanSkenuj, eanSkenujPolozku, eanZFotky, eanSvetlo, eanZavri, eanPrirad, eanStartKamery });


// ══════════════════════════════════════════════════════
//  S24 (v11.24, Milan): ČESKÝ NÁZEV VÝROBKU + FOTKA OBALU / TABULKY ŽIVIN
//  • Uživatel vidí název z kódu (původní) i český název se ZDROJEM (z databáze /
//    schválený / z fotky obalu / návrh AI / tvůj) – ať ho neopravuje dokola.
//  • „✎ Opravit český název" jen když chybí nebo nesedí; původní název zůstává.
//    Tvůj název platí hned pro tebe, komunitě jde jako anonymní návrh (admin schválí).
//  • 📸 Fotka obalu (výrobek, který databáze nezná, nebo chybí český název /
//    zařazení) a 📸 tabulka živin z českého obalu. Fotka se NEUKLÁDÁ – AI ji
//    přečte a uloží se jen data. v13.01: jen Premium / trial (Free zadává ručně).
// ══════════════════════════════════════════════════════
let _eanMojeNazvy = null;
async function eanNactiMojeNazvy(vynutit) {
  if (_eanMojeNazvy && !vynutit) return _eanMojeNazvy;
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if (!uid || !t) return _eanMojeNazvy || {};
    const r = await fetch(`${EAN_DB}/users/${uid}/eanNazvy.json?auth=${t}`);
    _eanMojeNazvy = (r.ok ? await r.json() : null) || {};
  } catch (e) { _eanMojeNazvy = _eanMojeNazvy || {}; }
  return _eanMojeNazvy;
}
function eanZdrojNazvu(p, ean) {
  if (ean && _eanMojeNazvy && _eanMojeNazvy[ean]) return 'tvůj název';
  if (!p) return '';
  if (p.nazevCesky) return 'z databáze';
  if (!p.nazevCs) return '';
  return { admin: 'schválený komunitou', foto: 'z fotky obalu', ai: 'návrh AI' }[p.nazevCsZdroj] || 'návrh AI';
}
//  Blok s názvy pro kartu výrobku.
function eanNazvyHTML(p, ean, idPrefix) {
  //  Jen skutečně český název (bez náhrady cizím) – jinak by „Česky" ukázalo němčinu.
  const moje = ean && _eanMojeNazvy && _eanMojeNazvy[ean] && _eanMojeNazvy[ean].nazev;
  const cz = moje || (p ? (p.nazevCesky ? p.nazev : (p.nazevCs || '')) : ''), zdroj = eanZdrojNazvu(p, ean);
  const orig = p && p.nazev && !p.nazevCesky ? p.nazev : '';
  const id = (idPrefix || 'eanNaz') + '_' + ean;
  //  S25 (v11.54, Milan: „Česky: zatím chybí ✎ Doplnit – zapadlé, neintuitivní“): když český
  //  název chybí, rovnou výrazné prázdné pole + Uložit (název z obalu píše uživatel, v11.55).
  if (!(cz && cz !== orig)) {
 return `<div id="${id}" style="font-size:.76rem;line-height:1.55;background:#fbbf2412;border:1px solid #fbbf2466;border-radius:10px;padding:9px 10px">
      ${orig ? `<div style="margin-bottom:4px"><span style="color:#a8aec8">Název z kódu:</span> ${escHtml(orig)}</div>` : ''}
      <label for="${id}_in" style="font-weight:700;color:var(--text)">🇨🇿 Český název výrobku <span style="font-weight:400;color:#a8aec8">(opiš z obalu)</span></label>
      <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
        <input class="fi" id="${id}_in" maxlength="100" placeholder="např. Smetanový jogurt bílý" style="flex:1;min-width:170px;font-size:.84rem"
          onkeydown="if(event.key==='Enter')eanNazevRychle('${escHtml(ean)}','${id}')">
        <button class="btn btn-sm btn-accent" onclick="eanNazevRychle('${escHtml(ean)}','${id}')">💾 Uložit</button>
      </div>
    </div>`;
  }
  return `<div id="${id}" style="font-size:.76rem;line-height:1.55">
    ${orig ? `<div><span style="color:#a8aec8">Název z kódu:</span> ${escHtml(orig)}</div>` : ''}
    <div><span style="color:#a8aec8">Česky:</span> ${cz && cz !== orig ? `<b>${escHtml(cz)}</b>` : '<span style="color:#fbbf24">zatím chybí</span>'}${zdroj ? ` <span style="font-size:.66rem;color:#8b93ad">· ${zdroj}</span>` : ''}
      <button onclick="eanNazevUprav('${escHtml(ean)}','${id}')" style="background:none;border:none;color:#60a5fa;font-size:.7rem;cursor:pointer;padding:0 0 0 4px">✎ ${cz && cz !== orig ? 'Opravit' : 'Doplnit'}</button></div>
  </div>`;
}
//  S25 (Milan): pole se dřív předvyplnilo CIZÍM názvem z databáze a „Uložit“ ho uložilo jako
//  „tvůj název“ – ten pak přebíjel český návrh. Nově se předvyplní jen český název (tvůj /
//  schválený / návrh AI), jinak prázdné s nápovědou; uložení beze změny cizího názvu nic neuloží.
function eanHlas(t, chyba) {
  if (document.getElementById('eanOkno') && typeof eanZprava === 'function') eanZprava(t, chyba);
  else if (typeof showToast === 'function') showToast(t);
}
function eanNazevUprav(ean, id) {
  const el = document.getElementById(id); if (!el) return;
  const p = _eanProdukty[ean] || null;
  const moje = _eanMojeNazvy && _eanMojeNazvy[ean] && _eanMojeNazvy[ean].nazev;
  const cizi = p && p.nazev && !p.nazevCesky ? p.nazev : '';
  const cz = moje && moje !== cizi ? moje : (p ? (p.nazevCesky ? p.nazev : (p.nazevCs || '')) : '');
  el.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
    <input class="fi" id="${id}_in" maxlength="100" value="${escHtml(cz)}" placeholder="např. Mléčná čokoláda s různými náplněmi" style="flex:1;min-width:180px;font-size:.8rem">
    <button class="btn btn-sm btn-primary" onclick="eanNazevUloz('${escHtml(ean)}','${id}')">Uložit</button></div>
    <div style="font-size:.66rem;color:#8b93ad;margin-top:3px">Napiš název tak, jak je na českém obalu. Značka se ukazuje zvlášť – do názvu ji dej jen když pomůže. Původní název z kódu zůstane; tvůj platí hned pro tebe, ostatním po schválení. Prázdné = zrušit tvůj název.</div>`;
  document.getElementById(id + '_in')?.focus();
}
//  Uložení z pole „Český název výrobku“: neznámý výrobek → rovnou karta (název + balení
//  z účtenky), známý bez českého názvu → tvůj český název.
async function eanNazevRychle(ean, id) {
  const v = (document.getElementById(id + '_in')?.value || '').trim();
  const p = _eanProdukty[ean] || null;
  if (p && p.stav === 'nalezeno') return eanNazevUloz(ean, id);
  if (v.length < 2) { eanHlas('Napiš název výrobku z obalu.', true); document.getElementById(id + '_in')?.focus(); return; }
  try {
    const zUct = typeof eanNazvyZUctenek === 'function' ? eanNazvyZUctenek(ean) : [];
    await eanKartaUlozData(ean, { nazev: v, mnozstvi: zUct.length ? eanBaleniZUctenky(zUct[0]) : '' });
    const el = document.getElementById(id);   // pole → „Česky: … ✎ Opravit“ (i v kartě z Mapy položek)
    if (el) el.outerHTML = eanNazvyHTML(_eanProdukty[ean] || null, ean, id.split('_')[0]);
    eanHlas('✅ Název uložen – výrobek má kartu');
  } catch (e) { eanHlas('⚠️ ' + (e.message || 'Uložení selhalo'), true); }
}
async function eanNazevUloz(ean, id) {
  let v = (document.getElementById(id + '_in')?.value || '').trim();
  const p = _eanProdukty[ean] || null;
  const cizi = p && p.nazev && !p.nazevCesky ? p.nazev : '';
  const stejnyCizi = !!(v && cizi && v.toLowerCase() === cizi.toLowerCase());
  if (stejnyCizi) v = '';   // cizí název z databáze není „tvůj český název“
  try {
    await eanDotaz({ ean, akce: 'nazev', nazev: v });
    _eanMojeNazvy = _eanMojeNazvy || {};
    if (v) _eanMojeNazvy[ean] = { nazev: v, kdy: Date.now() }; else delete _eanMojeNazvy[ean];
    eanHlas(stejnyCizi ? 'Stejný jako původní (nečeský) název – neukládám ho jako tvůj. Napiš název z českého obalu.' : (v ? '✎ Název uložen' : 'Tvůj název zrušen'), stejnyCizi);
  } catch (e) { eanHlas('⚠️ ' + e.message, true); }
  const el = document.getElementById(id); if (el) el.outerHTML = eanNazvyHTML(_eanProdukty[ean] || null, ean, id.split('_')[0]);
  if (typeof mapaUzivKresli === 'function' && document.getElementById('mapaUzivSeznam')) mapaUzivKresli();
  //  S26 (v11.72, Milan: „klobásu jsem vyplnil, a v K vyřízení visela ještě pár minut“): seznamy hned překreslit
  if (typeof eanNaskenovaneKresli === 'function') eanNaskenovaneKresli();
  if (typeof eanMojeVyrobkyKresli === 'function') eanMojeVyrobkyKresli();
  //  S25 (v11.56): otevřená karta výrobku se překreslí celá (nový vzhled, název v řádku Český název)
  if (typeof _mapaKartaI !== 'undefined' && _mapaKartaI >= 0 && typeof mapaUzivDetail === 'function' && document.getElementById('mapaKarta')) mapaUzivDetail(_mapaKartaI);
}

//  Fotka → zmenšený JPEG (max 1280 px) → base64 bez hlavičky. Nic se neukládá.
function eanZmensiFotku(soubor) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(soubor);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Fotku se nepodařilo načíst')); };
    img.src = url;
  });
}
//  v13.01 (S31, Milan: „focení nutričních hodnot bych dal za diamant – Free jen ručně“): čtení fotky obalu,
//  tabulky živin i českého popisku AI je jen 💎 Premium / trial. Free zadává údaje ručně (bez limitu, bez AI).
//  v13.17 (Milan: „focení na kartě skryl, pro případ, že bychom to v budoucnu znovu otevřeli a vylepšili“):
//  tlačítka 📸 / 🖼️ (fotka obalu a tabulky živin → AI) jsou SKRYTÁ. Kód zůstává – zapnout = true.
//  Ruční opis názvu a živin (✍️) a 🚫 Bez živin zůstávají.
const EAN_FOTO_KARTA = false;
function eanFotoKartaZap() { return EAN_FOTO_KARTA === true; }
//  v13.31 (Milan: „při odebírání focení jsi omylem odebral i zadání nutričních hodnot foťákem, to prosím vrať“):
//  focení TABULKY ŽIVIN je zase zapnuté, focení obalu a popisku zůstává skryté. Limit hlídá worker
//  (ean_foto za měsíc: Free 0, trial 30, Premium 100), ruční opis je bez limitu.
const EAN_FOTO_ZIVINY = true;
function eanFotoZivinyZap() { return EAN_FOTO_ZIVINY === true; }
window.eanFotoZivinyZap = eanFotoZivinyZap;
window.eanFotoKartaZap = eanFotoKartaZap;
function eanFotoPovolena() { return typeof hasPremiumAccess !== 'function' || hasPremiumAccess(); }
function eanFoto(ean, druh, hotovo, zGalerie) {
  if (!eanFotoPovolena()) {
    const t = '💎 Čtení fotky přes AI je součástí Premium. Údaje zadej ručně – ✍️ Zadat živiny ručně / ✎ název (bez limitu).';
    if (document.getElementById('eanOkno') && typeof eanZprava === 'function') eanZprava(t, true); else if (typeof showToast === 'function') showToast(t);
    if (typeof showPaywall === 'function') setTimeout(() => showPaywall(), 400);
    return;
  }
  const inp = document.createElement('input');
  //  S25 (Milan: „vyfotil jsem živiny a nic se nestalo“): hlášky šly jen do toastu, který leží
  //  POD oknem skeneru (z-index 9999 < 10050), a karta živiny nezobrazovala. Nově stav
  //  v okně skeneru (když je otevřené) a živiny v kartě.
  //  „📸 Vyfotit…“ otevře rovnou FOŤÁK (capture), „🖼️ z galerie“ vybere hotovou fotku.
  inp.type = 'file'; inp.accept = 'image/*';
  if (!zGalerie) inp.setAttribute('capture', 'environment');
  const hlas = (t, chyba) => { if (document.getElementById('eanOkno') && typeof eanZprava === 'function') eanZprava(t, chyba); else if (typeof showToast === 'function') showToast(t); };
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    hlas(druh === 'ziviny' ? '⏳ Čtu tabulku živin…' : druh === 'popisek' ? '⏳ Čtu český popisek…' : '⏳ Čtu obal…');
    try {
      const obrazek = await eanZmensiFotku(f);
      const d = await eanDotaz({ ean, akce: 'foto', druh, obrazek });
      if (d.produkt) _eanProdukty[ean] = d.produkt;
      const ma = d.produkt && (druh === 'ziviny' ? (d.produkt.nutriceObal && Object.keys(d.produkt.nutriceObal).length) : true);
      hlas(ma ? (druh === 'ziviny' ? '✅ Živiny z obalu uloženy – najdeš je v kartě výrobku níže' : druh === 'popisek' ? '✅ Název z českého popisku uložen' : '✅ Údaje z obalu uloženy') + (d.zbyva != null ? ' · zbývá ' + d.zbyva + ' fotek tento měsíc' : '')
              : '⚠️ Z fotky se nepodařilo přečíst tabulku živin. Vyfoť ji zblízka, rovně a ostře.', !ma);
      if (typeof hotovo === 'function') hotovo(d.produkt);
    } catch (e) { hlas('⚠️ ' + e.message, true); }
  };
  inp.click();
}
//  Tlačítka pro kartu výrobku.
function eanFotoTlacitkaHTML(ean, p, poHotovo, bezObalu) {
  //  bezObalu: karta výrobku má fotky obalu přímo u řádků názvů (v11.57)
  const potrebaObal = !bezObalu && (!p || p.stav !== 'nalezeno' || (!p.nazevCesky && !p.nazevCs) || !p.obecnyId);
  const dia = eanFotoPovolena() ? '' : ' 💎';   // v13.01: fotky jen Premium
  const foto = eanFotoKartaZap();   // v13.17: focení obalu skryté
  const fotoZ = eanFotoZivinyZap();   // v13.31: tabulka živin jde vyfotit
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
    ${foto && potrebaObal ? `<button class="btn btn-sm" onclick="eanFoto('${escHtml(ean)}','obal',${poHotovo})">📸 Vyfotit obal${dia}</button>
    <button class="btn btn-sm" style="opacity:.85" onclick="eanFoto('${escHtml(ean)}','obal',${poHotovo},true)" title="Obal z galerie">🖼️${dia}</button>` : ''}
    ${fotoZ ? `<button class="btn btn-sm btn-primary" onclick="eanFoto('${escHtml(ean)}','ziviny',${poHotovo})">📸 Vyfotit tabulku živin${dia}</button>
    <button class="btn btn-ghost btn-sm" onclick="eanFoto('${escHtml(ean)}','ziviny',${poHotovo},true)" title="Tabulka živin z galerie">🖼️ z galerie${dia}</button>` : ''}
    <button class="btn btn-ghost btn-sm" onclick="eanZivinyForm('${escHtml(ean)}','${poHotovo}')" title="Opsat nebo opravit hodnoty z obalu ručně">✍️ Zadat živiny ručně</button>
    ${eanMaZiviny(p) ? '' : eanBezZivin(ean)
      ? `<button class="btn btn-ghost btn-sm" onclick="eanBezZivinPrepni('${escHtml(ean)}');if(typeof ${poHotovo}==='function')${poHotovo}()" title="Zrušit značku bez živin">🚫 Bez živin ✓ · zrušit</button>`
      : `<button class="btn btn-ghost btn-sm" onclick="eanBezZivinPrepni('${escHtml(ean)}');if(typeof ${poHotovo}==='function')${poHotovo}()" title="Drogerie, pivo, věci bez tabulky živin">🚫 Bez živin</button>`}
  </div>
  <div style="font-size:.64rem;color:#8b93ad;margin-top:4px">${foto || fotoZ ? 'Fotka se neukládá – AI z ní jen přečte údaje. Čtení fotky je v 💎 Premium (100 měsíčně). Ruční zadání živin je bez limitu i ve Free.' : 'Živiny opíšeš z obalu ručně (bez limitu, i ve Free).'}${!p || p.stav !== 'nalezeno' ? ` Výrobek můžeš přidat i do <a href="https://world.openfoodfacts.org/cgi/product.pl?type=search_or_add&code=${encodeURIComponent(ean)}" target="_blank" rel="noopener" style="color:#60a5fa">Open Food Facts</a> (web nebo jejich aplikace).` : ''}</div>`;
}
Object.assign(window, { eanNactiMojeNazvy, eanZdrojNazvu, eanNazvyHTML, eanNazevUprav, eanNazevUloz, eanFoto, eanFotoTlacitkaHTML, eanZmensiFotku });

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.43, Milan): RUČNÍ ZADÁNÍ / OPRAVA ŽIVIN
//  Když výrobek není v Open Food Facts, fotka se nepovede nebo AI přečte číslo špatně,
//  hodnoty na 100 g (ml) se opíšou z obalu. Formulář se předvyplní z fotky obalu nebo
//  z databáze. Kontrola: „z toho“ ≤ celkem, součet gramů ≤ 100 g, energie sedí s živinami
//  (4 kcal/g bílkoviny a sacharidy, 9 tuky, 2 vláknina – nesedí → upozornění, uložit jde
//  až po potvrzení). Ukládá worker do sdílené karty výrobku (nutriceObal, zdroj „rucne“);
//  předchozí hodnoty si worker nechá pro případ vrácení.
// ══════════════════════════════════════════════════════════════════════
const EAN_ZIVINY_POLE = [
  ['kcal', 'Energie', 'kcal'], ['tuky', 'Tuky', 'g'], ['nasycene', '– z toho nasycené mastné kyseliny', 'g'],
  ['sacharidy', 'Sacharidy', 'g'], ['cukry', '– z toho cukry', 'g'], ['vlaknina', 'Vláknina', 'g'],
  ['bilkoviny', 'Bílkoviny', 'g'], ['sul', 'Sůl', 'g'],
];
//  S25 (v11.61, ADR-207, Milan: „jak odlišit data z Open Food Facts vs. interní?“): odkud je
//  hodnota políčka karty. 'komunita' = zapsali ji lidé (ručně, z fotky obalu, admin, ruční karta)
//  a Open Food Facts ji už nepřepíše; 'off' = převzatá z Open Food Facts (a sesterských databází).
const EAN_POLE_NASE = ['nazevObal', 'nazevPopisek', 'nazevCs', 'nutriceObal', 'slozeniObal', 'dovozce', 'obecnyId'];
function eanPoleZdroj(p, pole) {
  if (!p || p.stav !== 'nalezeno' || !pole) return '';
  if ((p.rucne || {})[pole] || EAN_POLE_NASE.includes(pole)) return 'komunita';
  if (p.zdroj === 'zadáno ručně' || p.zdroj === 'fotka obalu') return (p.zOff || {})[pole] ? 'off' : 'komunita';
  return 'off';
}
function eanZdrojOff(p) { return (p && (p.zdroj === 'zadáno ručně' || p.zdroj === 'fotka obalu') ? p.offZdroj : p && p.zdroj) || 'Open Food Facts'; }
function eanMnTxt(m) {
  if (!m || !m.hodnota) return '';
  return m.hodnota >= 1000 && (m.jednotka === 'g' || m.jednotka === 'ml') ? (m.hodnota / 1000).toLocaleString('cs-CZ') + (m.jednotka === 'g' ? ' kg' : ' l') : String(m.hodnota).replace('.', ',') + ' ' + m.jednotka;
}
Object.assign(window, { eanPoleZdroj, eanZdrojOff, eanMnTxt });
function eanZivinyZdroj(n) {
  if (!n) return 'databáze';
  return n.zdroj === 'rucne' ? '✍️ zadáno ručně podle obalu' : '📸 z fotky obalu';
}
function eanCislo(v) {
  const t = String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  const x = Number(t); return isFinite(x) ? x : NaN;
}
//  Kontrola hodnot na 100 g. Vrací { chyby (nejde uložit), varovani (jde po potvrzení), vypocet (kcal z živin) }.
function eanZivinyKontrola(n) {
  const chyby = [], varovani = []; const f = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const pole = EAN_ZIVINY_POLE.map(x => x[0]).filter(k => n[k] != null);
  if (pole.some(k => Number.isNaN(n[k]))) chyby.push('Některé pole není číslo.');
  if (pole.length < 2) chyby.push('Vyplň aspoň energii a jednu živinu.');
  pole.forEach(k => { if (n[k] < 0) chyby.push('Hodnoty nemůžou být záporné.'); });
  if (n.kcal > 900) chyby.push('Energie nad 900 kcal na 100 g nejde (čistý tuk má 900). Nezadal jsi kJ?');
  ['tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'bilkoviny', 'sul'].forEach(k => { if (n[k] > 100) chyby.push('Žádná živina nemá víc než 100 g na 100 g.'); });
  if (n.nasycene != null && n.tuky != null && n.nasycene > n.tuky + 0.05) chyby.push(`Nasycené (${f(n.nasycene)} g) nemůžou být víc než tuky celkem (${f(n.tuky)} g).`);
  if (n.cukry != null && n.sacharidy != null && n.cukry > n.sacharidy + 0.05) chyby.push(`Cukry (${f(n.cukry)} g) nemůžou být víc než sacharidy celkem (${f(n.sacharidy)} g).`);
  const soucet = ['tuky', 'sacharidy', 'vlaknina', 'bilkoviny', 'sul'].reduce((a, k) => a + (n[k] || 0), 0);
  if (soucet > 101) chyby.push(`Tuky + sacharidy + vláknina + bílkoviny + sůl = ${f(soucet)} g, víc než 100 g se do 100 g nevejde.`);
  let vypocet = null;
  if (n.tuky != null && n.sacharidy != null && n.bilkoviny != null) {
    vypocet = 9 * n.tuky + 4 * n.sacharidy + 4 * n.bilkoviny + 2 * (n.vlaknina || 0);
    if (n.kcal != null && !chyby.length) {
      const rozdil = Math.abs(n.kcal - vypocet);
      if (rozdil > Math.max(20, vypocet * 0.15)) varovani.push(`Energie ${f(n.kcal)} kcal nesedí s živinami (vychází ${Math.round(vypocet)} kcal). Zkontroluj čísla – u nápojů s alkoholem nebo výrobků se sladidly to může být v pořádku.`);
    }
  }
  return { chyby: [...new Set(chyby)], varovani, vypocet };
}
//  v13.31: 📸 přímo ve formuláři – přečtené hodnoty se předvyplní, zkontroluješ je a případně opravíš.
function eanZivinyZFotky(zGalerie) {
  const st = _eanZivinyStav; if (!st || st.lokal) return;
  eanFoto(st.ean, 'ziviny', () => { if (!document.getElementById('eanZiviny')) return; eanZivinyForm(st.ean, st.hotovo);
    const f = st.hotovo && window[st.hotovo]; if (typeof f === 'function') f(); }, zGalerie);
}
window.eanZivinyZFotky = eanZivinyZFotky;
let _eanZivinyStav = null;   // { ean, hotovo, potvrzeno }
//  S25 (v11.60): klíč „n…“ = položka BEZ čárového kódu → hodnoty se uloží jen uživateli
//  do jeho karty (S.uiCfg.karty), ne do komunitní databáze. Kód (jen číslice) = jako dřív.
function eanZivinyLokalni(klic) { return /^n[0-9a-z]+$/.test(String(klic || '')); }
function eanZivinyForm(ean, hotovo) {
  const lokal = eanZivinyLokalni(ean);
  const lk = lokal && typeof S !== 'undefined' && S.uiCfg && S.uiCfg.karty ? (S.uiCfg.karty[ean] || {}) : {};
  const p = lokal ? { nutriceObal: lk.nutrice || null, slozeniObal: lk.slozeni || '' } : (_eanProdukty[ean] || {});
  const nazevL = lokal ? (lk.nazevObal || lk.nazevPopisek || lk.zkratka
    || (typeof _mapaUziv !== 'undefined' && typeof _mapaKartaI !== 'undefined' && _mapaUziv[_mapaKartaI] ? _mapaUziv[_mapaKartaI].nazev : '') || 'Položka bez kódu') : '';
  const zdroj = p.nutriceObal ? p.nutriceObal : (p.nutrice || {});
  const odkud = p.nutriceObal ? eanZivinyZdroj(p.nutriceObal) : (p.nutrice && Object.keys(p.nutrice).length ? 'databáze Open Food Facts' : '');
  _eanZivinyStav = { ean, hotovo: hotovo || '', potvrzeno: false, lokal };
  const sl = p.slozeniObal || (p.slozeniCesky ? p.slozeni : '') || '';
  const inp = 'background:var(--surface2);border:1px solid var(--border);border-radius:8px;color:var(--text);padding:7px 8px;font-size:.86rem;width:100%;box-sizing:border-box';
  let o = document.getElementById('eanZiviny'); if (o) o.remove();
  o = document.createElement('div'); o.id = 'eanZiviny';
  o.style.cssText = 'position:fixed;inset:0;z-index:10070;background:rgba(8,10,20,.88);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px calc(16px + env(safe-area-inset-bottom))';
  o.innerHTML = `<div style="width:100%;max-width:440px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px">
    <div style="display:flex;align-items:center;gap:8px">
      <div style="font-weight:700;font-size:.95rem;flex:1;color:var(--text)">✍️ Nutriční hodnoty z obalu</div>
      <button onclick="eanZivinyZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button>
    </div>
    <div style="font-size:.74rem;color:#a8aec8;margin:4px 0 10px;line-height:1.5">${escHtml(lokal ? nazevL : (eanNazevVyrobku(p) || ean))}<br>Opiš sloupec <b>na 100 g</b> (u nápojů 100 ml), ne na porci. Prázdné pole = na obalu není.${odkud ? ' Předvyplněno: ' + escHtml(odkud) + '.' : ''}</div>
    ${!lokal && eanFotoZivinyZap() ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-sm btn-primary" onclick="eanZivinyZFotky()">📸 Vyfotit místo opisování${eanFotoPovolena() ? '' : ' 💎'}</button>
      <button class="btn btn-ghost btn-sm" onclick="eanZivinyZFotky(true)">🖼️ z galerie</button></div>` : ''}
    <div style="display:flex;gap:6px;margin-bottom:10px;font-size:.78rem">
      <label style="display:flex;gap:4px;align-items:center"><input type="radio" name="ezNa" value="g" ${zdroj.na !== 'ml' ? 'checked' : ''} onchange="eanZivinyKontrolujForm()"> na 100 g</label>
      <label style="display:flex;gap:4px;align-items:center;margin-left:10px"><input type="radio" name="ezNa" value="ml" ${zdroj.na === 'ml' ? 'checked' : ''} onchange="eanZivinyKontrolujForm()"> na 100 ml</label>
    </div>
    <div style="display:grid;grid-template-columns:1fr 110px;gap:6px 10px;align-items:center">
      ${EAN_ZIVINY_POLE.map(([k, l, j]) => `<label for="ez_${k}" style="font-size:.78rem;color:${l.startsWith('–') ? '#a8aec8' : 'var(--text)'};${l.startsWith('–') ? 'padding-left:10px' : ''}">${escHtml(l)}</label>
        <div style="display:flex;align-items:center;gap:4px"><input id="ez_${k}" inputmode="decimal" autocomplete="off" style="${inp}" value="${zdroj[k] != null ? String(zdroj[k]).replace('.', ',') : ''}" oninput="eanZivinyKontrolujForm()"><span style="font-size:.7rem;color:#8b93ad;width:28px">${j}</span></div>`
        + (k === 'kcal' ? `<label for="ez_kj" style="font-size:.7rem;color:#8b93ad;padding-left:10px">nebo kJ (přepočte se)</label>
        <div style="display:flex;align-items:center;gap:4px"><input id="ez_kj" inputmode="decimal" autocomplete="off" style="${inp}" oninput="eanZivinyKj()"><span style="font-size:.7rem;color:#8b93ad;width:28px">kJ</span></div>` : '')).join('')}
    </div>
    <details style="margin-top:10px"><summary style="font-size:.78rem;cursor:pointer;color:var(--text)">Složení (nepovinné)</summary>
      <textarea id="ez_slozeni" rows="4" maxlength="1500" style="${inp};margin-top:6px;resize:vertical" placeholder="Opiš složení z českého obalu">${escHtml(sl)}</textarea></details>
    <div id="ezKontrola" style="font-size:.74rem;line-height:1.5;margin-top:10px"></div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn btn-ghost" onclick="eanZivinyZavri()">Zrušit</button>
      <button id="ezUlozit" class="btn btn-accent" style="flex:1;justify-content:center" onclick="eanZivinyUloz()">💾 Uložit živiny</button>
    </div>
    <div style="font-size:.64rem;color:#8b93ad;margin-top:8px;line-height:1.5">${lokal
      ? 'Položka nemá čárový kód – hodnoty se uloží jen tobě ke kartě této položky. Až kód naskenuješ, můžeš je zadat pro všechny.'
      : `Hodnoty se uloží ke kódu ${escHtml(ean)} pro všechny uživatele (bez tvého jména). Přepíšou údaje z databáze i z fotky; ty předchozí zůstanou zálohované.`}</div>
  </div>`;
  document.body.appendChild(o);
  eanZivinyKontrolujForm();
}
function eanZivinyZavri() { _eanZivinyStav = null; const o = document.getElementById('eanZiviny'); if (o) o.remove(); }
function eanZivinyKj() {
  const kj = eanCislo((document.getElementById('ez_kj') || {}).value);
  const k = document.getElementById('ez_kcal');
  if (k && kj != null && !Number.isNaN(kj)) k.value = String(Math.round(kj / 4.184)).replace('.', ',');
  eanZivinyKontrolujForm();
}
function eanZivinyZFormu() {
  const n = {};
  EAN_ZIVINY_POLE.forEach(([k]) => { const el = document.getElementById('ez_' + k); const v = el ? eanCislo(el.value) : null; if (v != null) n[k] = v; });
  return n;
}
function eanZivinyKontrolujForm() {
  const box = document.getElementById('ezKontrola'), bt = document.getElementById('ezUlozit'); if (!box || !bt) return;
  if (_eanZivinyStav) _eanZivinyStav.potvrzeno = false;
  const k = eanZivinyKontrola(eanZivinyZFormu());
  const f = v => String(Math.round(v)).replace('.', ',');
  box.innerHTML = k.chyby.map(c => `<div style="color:var(--expense)">⛔ ${escHtml(c)}</div>`).join('')
    + k.varovani.map(c => `<div style="color:#fbbf24">⚠️ ${escHtml(c)}</div>`).join('')
    + (!k.chyby.length && !k.varovani.length && k.vypocet != null ? `<div style="color:var(--income)">✅ Energie sedí s živinami (z živin ${f(k.vypocet)} kcal).</div>` : '');
  bt.disabled = !!k.chyby.length; bt.style.opacity = k.chyby.length ? '.5' : '1';
  bt.textContent = k.varovani.length ? '💾 Uložit i tak' : '💾 Uložit živiny';
}
async function eanZivinyUloz() {
  const st = _eanZivinyStav; if (!st) return;
  const n = eanZivinyZFormu(); const k = eanZivinyKontrola(n);
  if (k.chyby.length) return eanZivinyKontrolujForm();
  const bt = document.getElementById('ezUlozit');
  const box = document.getElementById('ezKontrola');
  const na = (document.querySelector('input[name="ezNa"]:checked') || {}).value === 'ml' ? 'ml' : 'g';
  const slozeni = ((document.getElementById('ez_slozeni') || {}).value || '').trim();
  if (bt) { bt.disabled = true; bt.textContent = '⏳ Ukládám…'; }
  if (st.lokal) {   // v11.60: položka bez kódu – osobní karta
    S.uiCfg = S.uiCfg || {}; S.uiCfg.karty = S.uiCfg.karty || {};
    const o = Object.assign({}, S.uiCfg.karty[st.ean] || {});
    o.nutrice = Object.assign({}, n, { na, zdroj: 'rucne', kdy: Date.now() });
    if (slozeni) o.slozeni = slozeni.slice(0, 1500); else delete o.slozeni;
    o.kdy = Date.now(); S.uiCfg.karty[st.ean] = o;
    if (typeof save === 'function') save();
    const fn = st.hotovo && typeof window[st.hotovo] === 'function' ? window[st.hotovo] : null;
    eanZivinyZavri();
    eanHlas('✅ Živiny uloženy do karty (jen pro tebe)');
    if (fn) fn(null);
    return;
  }
  try {
    const d = await eanDotaz({ ean: st.ean, akce: 'ziviny', hodnoty: n, na, slozeni, potvrzeno: !!k.varovani.length });
    if (d.produkt) _eanProdukty[st.ean] = d.produkt;
    const fn = st.hotovo && typeof window[st.hotovo] === 'function' ? window[st.hotovo] : null;
    eanZivinyZavri();
    eanHlas('✅ Živiny uloženy – najdeš je v kartě výrobku');
    if (fn) fn(d.produkt);
  } catch (e) {
    if (box) box.innerHTML = `<div style="color:var(--expense)">⚠️ ${escHtml(e.message || 'Uložení selhalo')}</div>`;
    if (bt) { bt.disabled = false; bt.textContent = '💾 Zkusit znovu'; }
  }
}
Object.assign(window, { eanZivinyLokalni, eanZivinyZdroj, eanZivinyKontrola, eanZivinyForm, eanZivinyZavri, eanZivinyKj, eanZivinyKontrolujForm, eanZivinyUloz });


// ══════════════════════════════════════════════════════
//  S24 (v11.25, Milan): SAMOSTATNÉ SKENOVÁNÍ VÝROBKU
//  cesta: Analýza účtenek → 📸 Skenovat → „📷 Skenovat čárový kód výrobku"
//  Naskenuješ obal kdykoli (doma ze spíže), vidíš výrobek, opravíš český název,
//  vyfotíš obal / živiny a pak ho PŘIŘADÍŠ k položce z některé své účtenky
//  (seznam položek bez kódu, s hledáním). Výrobek se do komunity uloží už při
//  skenu; přiřazení vytvoří spojení „obchod + zkratka → EAN" jako v editoru.
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════
//  S25 (Milan): NASKENOVANÉ VÝROBKY – po zavření okna skeneru nic nezmizí.
//  Seznam posledních 40 kódů (uiCfg.eanSken) v Analýze účtenek → Skenovat a v Mapě
//  položek. Klepnutí otevře výrobek (název, značka, Nutri-Score, živiny, složení)
//  a tlačítko „Přiřadit k položce z účtenky“ – i dny po skenu.
// ══════════════════════════════════════════════════════════════════════
function eanZapamatuj(ean) {
  if (typeof S === 'undefined' || !ean) return;
  S.uiCfg = S.uiCfg || {};
  const a = (S.uiCfg.eanSken || []).filter(x => x && x.e !== ean);
  a.unshift({ e: ean, k: Date.now() });
  S.uiCfg.eanSken = a.slice(0, 300);   // S25 v11.49: Moje výrobky – i čisté skeny bez účtenky (dřív 40)
  if (typeof save === 'function') save();
  setTimeout(eanNaskenovaneKresli, 0);
  setTimeout(() => { if (typeof eanMojeVyrobkyKresli === 'function') eanMojeVyrobkyKresli(); }, 0);   // S25 v11.49
}
//  Čistá funkce: naskenované kódy + zda už jsou přiřazené k položce některé účtenky
function eanNaskenovane(D) {
  const pri = new Set();
  ((D || {}).receipts || []).forEach(r => (r.items || []).forEach(it => { if (it && it.ean) pri.add(it.ean); }));
  return (((D || {}).uiCfg || {}).eanSken || []).filter(x => x && x.e).map(x => ({ ean: x.e, kdy: x.k || 0, prirazeno: pri.has(x.e) }));
}
function eanNaskenovaneOdeber(ean) {
  S.uiCfg = S.uiCfg || {}; S.uiCfg.eanSken = (S.uiCfg.eanSken || []).filter(x => x && x.e !== ean); save(); eanNaskenovaneKresli();
}
//  S25 (v11.51, Milan: „co teď s tím seznamem? 2 položky jsou ok, ale co s nimi?“):
//  ve Skenovat jen to, co ČEKÁ NA AKCI – kód nepřiřazený k účtence nebo výrobek bez názvu
//  (databáze ho nezná a nikdo ho nepojmenoval). Vyřízené výrobky zmizí odsud samy a žijí
//  v záložce 📦 Moje výrobky. U řádku je rovnou tlačítko, co udělat.
function eanKVyrizeni(D) {
  return eanNaskenovane(D).map(x => {
    const p = eanProduktZCache(x.ean), nalez = !!(p && p.stav === 'nalezeno');
    const nazev = eanNazevVyrobku(nalez ? p : null, x.ean) || (nalez ? p.nazev : '');
    const zUct = (typeof eanNazvyZUctenek === 'function') ? eanNazvyZUctenek(x.ean, D) : [];
    //  S26 (v11.72): „chybí název“ až když jsou načtené i TVOJE názvy – dřív se seznam kreslil dřív,
    //  než se načetly (načítaly se až s otevřením skeneru), a vyplněný výrobek visel v K vyřízení.
    //  v13.09: kód, který se nepodařilo načíst (bez sítě), už se nenačítá – ale „chybí název“ to není
    const selhalo = typeof _eanZkouseno !== 'undefined' && _eanZkouseno.has(x.ean) && _eanProdukty[x.ean] === undefined;
    const nacteno = (typeof _eanProdukty === 'undefined' || _eanProdukty[x.ean] !== undefined || selhalo)
      && (typeof _eanMojeNazvy === 'undefined' || _eanMojeNazvy !== null
          || !(typeof window !== 'undefined' && window._currentUser && window._currentUser.uid && window._currentUser.uid !== 'local'));
    return Object.assign(x, { p, nazev, zUct, nacteno, bezNazvu: nacteno && !selhalo && !nazev });
  }).filter(x => !x.prirazeno || x.bezNazvu || !x.nacteno);   // čeká na akci, nebo se ještě kontroluje
}
//  v13.09 (Milan: „proč se mi při skenování účtenky vždy ukazuje taková velká tabulka?“): dřív zůstal
//  v seznamu každý ještě nenačtený kód („načítám…“, S26 – aby seznam neposkakoval). Přiřazené kódy
//  se ale načítaly jen po 80, takže u stovky skenů visela celá historie. Řádek teď dostane jen to,
//  co opravdu čeká na akci (nepřiřazený kód, výrobek bez názvu); přiřazené, které se ještě
//  kontrolují, jsou jen v jednom řádku „⏳ Kontroluji N výrobků…“.
function eanKVyrizeniStav(D) {
  const vse = eanKVyrizeni(D);
  return { radky: vse.filter(x => !x.prirazeno || x.bezNazvu), kontroluji: vse.filter(x => x.prirazeno && !x.nacteno).length };
}
function eanNaskenovaneHTML(D) {
  const vse = eanNaskenovane(D); if (!vse.length) return '';
  const st = eanKVyrizeniStav(D), l = st.radky;
  const kontroluji = st.kontroluji ? `<div style="font-size:.7rem;color:#8b93ad;margin-top:6px">⏳ Kontroluji ${st.kontroluji} ${st.kontroluji === 1 ? 'naskenovaný výrobek' : st.kontroluji < 5 ? 'naskenované výrobky' : 'naskenovaných výrobků'}…</div>` : '';
  const doMapy = `<a href="#" onclick="event.preventDefault();var b=document.getElementById('utab-vyrobky');if(b)switchUctenkyTab('vyrobky',b)" style="color:#60a5fa">📦 Moje výrobky</a>`;
  if (!l.length) return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:.76rem;color:#a8aec8">
    ${st.kontroluji ? '' : `✓ Naskenované výrobky jsou vyřízené (${vse.length}) – najdeš je v ${doMapy}.`}${kontroluji}</div>`;
  const fmtD = t => t ? new Date(t).toLocaleDateString('cs-CZ') : '';
  return `<details open style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px">
    <summary style="cursor:pointer;font-weight:700;font-size:.84rem;color:#fbbf24">📷 K vyřízení (${l.length})</summary>
    <div style="font-size:.7rem;color:#a8aec8;margin:4px 0 6px;line-height:1.5">Naskenované kódy, které ještě něco potřebují. Až budou mít název a položku z účtenky, přesunou se do ${doMapy}.</div>
    ${l.map(x => {
      const btn = (t, f, hl) => `<button class="btn ${hl ? 'btn-accent' : 'btn-ghost'} btn-sm" style="font-size:.68rem;padding:3px 9px" onclick="event.stopPropagation();${f}">${t}</button>`;
      return `<div style="display:flex;align-items:flex-start;gap:8px;padding:8px 0;border-top:1px solid var(--border)">
        ${x.p && x.p.foto ? `<img src="${escHtml(x.p.foto)}" alt="" style="width:34px;height:34px;object-fit:contain;background:#fff;border-radius:6px;flex-shrink:0">` : '<span style="width:34px;text-align:center;flex-shrink:0;color:#8b93ad">▮▮</span>'}
        <div onclick="eanOtevriKartu('${escHtml(x.ean)}')" role="button" style="flex:1;min-width:0;cursor:pointer">
          <div style="font-size:.8rem;font-weight:600;overflow-wrap:anywhere">${x.nazev ? escHtml(x.nazev) : x.zUct[0] ? `📝 ${escHtml(x.zUct[0])} <span style="font-size:.64rem;color:#8b93ad;font-weight:400">(z účtenky)</span>` : 'Kód ' + escHtml(x.ean)}</div>
          <div style="font-size:.66rem;color:#a8aec8">${[x.p && x.p.znacka ? escHtml(x.p.znacka) : '', fmtD(x.kdy), !x.nacteno ? 'načítám…' : '', x.bezNazvu ? '<span style="color:#fbbf24">chybí název</span>' : '', !x.prirazeno ? '<span style="color:#f87171">nepřiřazeno k účtence</span>' : ''].filter(Boolean).join(' · ')}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px">
            ${x.bezNazvu ? btn('✍️ Zapiš název z obalu', `eanKartaForm('${escHtml(x.ean)}')`, true) : ''}
            ${!x.prirazeno ? btn('🔗 Přiřadit k položce', `eanOtevriNaskenovany('${escHtml(x.ean)}')`, !x.bezNazvu) : ''}
          </div>
        </div>
        <button class="btn btn-sm" title="Odebrat ze seznamu" style="font-size:.66rem;padding:2px 7px" onclick="eanNaskenovaneOdeber('${escHtml(x.ean)}')">✕</button>
      </div>`; }).join('')}
    ${kontroluji}
  </details>`;
}
//  Vyplní všechny boxy .eanNaskBox (Skenovat i Mapa položek); názvy dotáhne z databáze.
async function eanNaskenovaneKresli() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  const boxy = document.querySelectorAll('.eanNaskBox'); if (!boxy.length || typeof S === 'undefined') return;
  const kresli = () => { const h = eanNaskenovaneHTML(S); boxy.forEach(b => { b.innerHTML = h; }); };
  kresli();
  const bezNazvu = typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy === null;
  //  v13.09: všechny kódy po dávkách (dřív jen prvních 80), jen čtení – bez workeru a AI
  try { const [n] = await Promise.all([eanNactiVseDavky(eanNaskenovane(S).map(x => x.ean), kresli), bezNazvu && typeof eanNactiMojeNazvy === 'function' ? eanNactiMojeNazvy() : null]);
    if (n || bezNazvu) kresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNaskenovaneKresli');}
}
//  Otevře uložený výrobek v okně skeneru (bez kamery) – karta, živiny, složení, přiřazení.
async function eanOtevriNaskenovany(ean) {
  _eanStav.cil = { volne: true, raw: '', obchod: '' }; _eanStav.i = -1;
  eanOkno();
  document.getElementById('eanPolozka').innerHTML = 'Naskenovaný výrobek. Můžeš ho přiřadit k položce z některé své účtenky.';
  document.getElementById('eanVysledek').innerHTML = '';
  eanZprava('⏳ Načítám výrobek ' + escHtml(ean) + '…');
  try {
    let p = _eanProdukty[ean];
    if (!p) { const d = await eanDotaz({ ean }); p = d.produkt || null; if (p) _eanProdukty[ean] = p; }
    _eanStav.vysledek = { ean, produkt: p };
    eanZprava(p && p.stav === 'nalezeno' ? '' : '🤷 Kód je platný, výrobek zatím nikdo nezapsal.');
    eanNalezenZobraz(ean, p);
  } catch (e) { eanZprava('⚠️ ' + escHtml(e.message || 'Načtení selhalo'), true); }
}
//  S25 (v11.61, TODO-333, Milan: „karta musí vypadat úplně stejně“): klepnutí na výrobek v 📦 Moje
//  výrobky a v seznamu naskenovaných otevře STEJNOU kartu jako Mapa položek (mapaKartaEan).
//  Okno skeneru (eanOtevriNaskenovany) zůstává jen pro přiřazení k položce účtenky.
function eanOtevriKartu(ean) {
  if (typeof mapaKartaEan === 'function') return mapaKartaEan(ean);
  return eanOtevriNaskenovany(ean);
}
Object.assign(window, { eanZapamatuj, eanNaskenovane, eanNaskenovaneOdeber, eanNaskenovaneHTML, eanNaskenovaneKresli, eanOtevriNaskenovany, eanOtevriKartu });

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.49, Milan): 📦 MOJE VÝROBKY – cesta: Analýza účtenek → 🗺️ Mapa položek
//  Katalog všech výrobků, které znáš podle čárového kódu: z položek účtenek (it.ean) i čisté
//  skeny bez účtenky (uiCfg.eanSken, nově až 300). U každého: název, značka, gramáž, kolikrát
//  a kde koupeno, poslední cena a co mu chybí (neznámý / bez živin / bez českého názvu /
//  nepřiřazený). Klepnutí otevře kartu výrobku (živiny, složení, foto obalu, přiřazení).
// ══════════════════════════════════════════════════════════════════════
const _eanMoje = { f: 'vse', q: '', vic: false };
function eanMojeVyrobky(D) {
  const m = {};
  const zaz = e => m[e] || (m[e] = { ean: e, nakupy: 0, posledni: '', cena: null, obchody: new Set(), nazvy: new Set(), nask: 0 });
  ((D || {}).receipts || []).forEach(r => (r.items || []).forEach(it => {
    if (!it || !it.ean) return;
    const z = zaz(it.ean); z.nakupy++;
    if (r.store) z.obchody.add(r.store);
    if (it.name) z.nazvy.add(it.name);
    if (String(r.date || '') >= z.posledni) { z.posledni = String(r.date || ''); z.cena = it.price != null ? it.price : null; }
  }));
  (((D || {}).uiCfg || {}).eanSken || []).forEach(x => { if (x && x.e) { const z = zaz(x.e); z.nask = Math.max(z.nask, x.k || 0); } });
  return Object.values(m).map(z => Object.assign(z, { obchody: [...z.obchody], nazvy: [...z.nazvy],
    akt: Math.max(z.posledni ? Date.parse(z.posledni) || 0 : 0, z.nask) })).sort((a, b) => b.akt - a.akt);
}
//  S28 (v12.22, Milan: „u piva a drogerie živiny nejsou – hodilo by se tlačítko bez živin“): značka v osobní
//  kartě (S.uiCfg.karty['e'+kód].bezZivin, stejné místo jako v 🗺️ Mapě položek) – výrobek pak živiny nepotřebuje.
function eanMaZiviny(p) { return !!(p && p.stav === 'nalezeno' && ((p.nutriceObal && Object.keys(p.nutriceObal).length > 1) || (p.nutrice && Object.keys(p.nutrice).length))); }
function eanBezZivin(ean) { return typeof mapaBezZivin === 'function' ? mapaBezZivin({ ean }) : !!(typeof S !== 'undefined' && S.uiCfg && S.uiCfg.karty && (S.uiCfg.karty['e' + String(ean).replace(/\D/g, '')] || {}).bezZivin); }
function eanBezZivinPrepni(ean) {
  if (typeof mapaKartaLokUloz !== 'function') return;
  const nove = !eanBezZivin(ean);
  mapaKartaLokUloz({ ean, nazev: '' }, { bezZivin: nove ? 1 : null });
  if (typeof showToast === 'function') showToast(nove ? '🚫 Bez živin – karta je kompletní' : '↺ Živiny zase chybí');
  if (typeof eanMojeVyrobkyKresli === 'function') try { eanMojeVyrobkyKresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanBezZivinPrepni');}
}
Object.assign(window, { eanMaZiviny, eanBezZivin, eanBezZivinPrepni });
//  Co výrobku chybí (podle uložené karty z databáze).
function eanMojeStav(z, p) {
  const nalez = !!(p && p.stav === 'nalezeno');
  const ziv = typeof eanMaZiviny === 'function' ? eanMaZiviny(p)    // SKILL 36: testy berou funkci samostatně
    : nalez && ((p.nutriceObal && Object.keys(p.nutriceObal).length > 1) || (p.nutrice && Object.keys(p.nutrice).length));
  const netyka = !ziv && typeof eanBezZivin === 'function' && eanBezZivin(z.ean);
  const moje = typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[z.ean];
  const cz = nalez && (p.nazevCesky || p.nazevCs || moje);
  return { nacteno: p !== undefined && p !== null || (typeof _eanProdukty !== 'undefined' && _eanProdukty[z.ean] !== undefined),
    neznamy: !nalez, bezZivin: nalez && !ziv && !netyka, netyka, bezCz: nalez && !cz, neprirazeny: !z.nakupy };
}
window.eanMojeVyrobky = eanMojeVyrobky; window.eanMojeStav = eanMojeStav;
function eanMojeVyrobkyHTML(D, samostatne) {
  const vse = eanMojeVyrobky(D);
  if (!vse.length) return samostatne ? `<div style="font-weight:700;font-size:.95rem;margin-bottom:4px">📦 Moje výrobky</div>
    <div class="empty"><div class="ei">📦</div><div class="et">Zatím žádné výrobky</div>
    <div style="font-size:.76rem;color:#a8aec8;margin-top:6px;line-height:1.5">Výrobek se tu objeví, jakmile naskenuješ jeho čárový kód (📸 Skenovat → čárový kód) nebo přiřadíš kód k položce účtenky.</div></div>` : '';
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const radky = vse.map(z => { const p = eanProduktZCache(z.ean); return { z, p, st: eanMojeStav(z, p) }; });
  const chybi = x => x.st.neznamy || x.st.bezZivin || x.st.bezCz;
  const pocty = { vse: radky.length, neprirazene: radky.filter(x => x.st.neprirazeny).length, chybi: radky.filter(chybi).length };
  const q = nn(_eanMoje.q);
  let l = radky.filter(x => _eanMoje.f === 'neprirazene' ? x.st.neprirazeny : _eanMoje.f === 'chybi' ? chybi(x) : true);
  if (q) l = l.filter(x => nn([x.z.ean, x.p && eanNazevVyrobku(x.p, x.z.ean), x.p && x.p.znacka, ...x.z.nazvy].filter(Boolean).join(' ')).includes(q));
  const kolik = _eanMoje.vic ? l.length : Math.min(l.length, 30);
  const mn = p => p && p.mnozstvi ? (p.mnozstvi.hodnota >= 1000 ? (p.mnozstvi.hodnota / 1000).toLocaleString('cs-CZ') + (p.mnozstvi.jednotka === 'g' ? ' kg' : ' l') : p.mnozstvi.hodnota + ' ' + p.mnozstvi.jednotka) : '';
  const dat = d => d ? d.split('-').reverse().join('. ') : '';
  const stit = (t, b) => `<span style="font-size:.62rem;border:1px solid ${b}55;color:${b};border-radius:5px;padding:0 5px;white-space:nowrap">${t}</span>`;
  const chip = (id, t) => `<button class="tx-filt-btn${_eanMoje.f === id ? ' active' : ''}" onclick="eanMojeFiltr('${id}')">${t} <span style="opacity:.7">${pocty[id]}</span></button>`;
  const hlava = `📦 Moje výrobky (${pocty.vse})${pocty.neprirazene ? ` <span style="color:#fbbf24;font-weight:500;font-size:.74rem">· ${pocty.neprirazene} nepřiřazen${pocty.neprirazene === 1 ? 'ý' : 'ých'}</span>` : ''}`;
  return `${samostatne ? `<div><div style="font-weight:700;font-size:.95rem;margin-bottom:2px">${hlava}</div>` : `<details ${_eanMoje.otevreno === false ? '' : 'open'} ontoggle="_eanMojeOtevreno(this.open)" style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px">
    <summary style="cursor:pointer;font-weight:700;font-size:.86rem;color:#60a5fa">${hlava}</summary>`}
    <div style="font-size:.7rem;color:#a8aec8;margin:4px 0 8px;line-height:1.5">Všechno, co znáš podle čárového kódu – z účtenek i ze samostatného skenování. Klepni na výrobek: živiny, složení, foto obalu a přiřazení k položce.</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${chip('vse', 'Vše')}${chip('neprirazene', 'Nepřiřazené')}${chip('chybi', 'Chybí údaje')}</div>
    <input type="search" placeholder="🔍 Název, značka, kód nebo zkratka z účtenky…" value="${escHtml(_eanMoje.q)}" oninput="eanMojeHledej(this.value)" autocomplete="off"
      style="width:100%;box-sizing:border-box;background:var(--surface);border:1px solid var(--border);border-radius:9px;padding:8px 10px;color:var(--text);font-size:.8rem;margin-bottom:6px">
    ${l.slice(0, kolik).map(({ z, p, st }) => {
      const n = eanNazevVyrobku(p && p.stav === 'nalezeno' ? p : null, z.ean) || (p && p.stav === 'nalezeno' ? p.nazev : '');
      const vyzva = st.nacteno && (st.neznamy && !n || st.bezCz);
      return `<div onclick="eanOtevriKartu('${escHtml(z.ean)}')" role="button" style="display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid var(--border);cursor:pointer">
        ${p && p.foto ? `<img src="${escHtml(p.foto)}" alt="" loading="lazy" style="width:38px;height:38px;object-fit:contain;background:#fff;border-radius:7px;flex-shrink:0">` : (typeof ffIkonaDlazdice === 'function' ? ffIkonaDlazdice(ffIkonaTaxVyrobku(p, z.nazvy), 38, 22) : '<span style="width:38px;text-align:center;flex-shrink:0;color:#8b93ad">▮▮</span>')}
        <div style="flex:1;min-width:0">
          <div style="font-size:.8rem;font-weight:600;overflow-wrap:anywhere">${n ? escHtml(n) : z.nazvy[0] ? `<span style="color:#c9cede">📝 ${escHtml(z.nazvy[0])}</span> <span style="font-size:.64rem;color:#8b93ad;font-weight:400">(z účtenky)</span>` : 'Kód ' + escHtml(z.ean)}</div>
          <div style="font-size:.66rem;color:#a8aec8">${[p && p.znacka ? escHtml(p.znacka) : '', escHtml(mn(p)), z.nakupy ? `${z.nakupy}× koupeno${z.obchody.length ? ' · ' + escHtml(z.obchody.slice(0, 2).join(', ')) : ''}` : '', z.posledni ? 'naposledy ' + dat(z.posledni) : ''].filter(Boolean).join(' · ')}</div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">
            ${!st.nacteno ? stit('načítám…', '#8b93ad') : st.neznamy && !n && z.nazvy[0] ? stit('📝 zatím jen zkratka z účtenky', '#60a5fa') : st.neznamy && !n ? stit('🤷 databáze nezná', '#fbbf24') : st.neznamy ? stit('✍️ tvoje karta', '#60a5fa') : ''}
            ${st.bezZivin ? stit('bez živin', '#fbbf24') : ''}${st.netyka ? stit('🚫 živiny se netýkají', '#8b93ad') : ''}${st.bezCz ? stit('bez českého názvu', '#fbbf24') : ''}
            ${st.neprirazeny ? stit('nepřiřazený k účtence', '#f87171') : ''}
            ${st.nacteno && !st.neznamy && !st.bezZivin && !st.bezCz && !st.neprirazeny ? stit('✓ kompletní', '#34d399') : ''}
          </div>
          ${vyzva ? `<button class="btn btn-accent btn-sm" style="font-size:.7rem;margin-top:5px;padding:3px 10px" onclick="event.stopPropagation();eanKartaForm('${escHtml(z.ean)}')">${st.neznamy ? '✍️ Zapiš název z obalu' : '✍️ Doplň český název'}</button>` : ''}
        </div>
        ${z.cena != null ? `<span style="font-size:.74rem;color:#c9cede;white-space:nowrap">${escHtml(String(z.cena).replace('.', ','))} Kč</span>` : ''}
        ${p && p.nutriscore ? `<span style="background:${EAN_NUTRI_BARVA[p.nutriscore]};color:#fff;font-weight:800;border-radius:5px;padding:1px 6px;font-size:.66rem">${escHtml(String(p.nutriscore).toUpperCase())}</span>` : ''}
      </div>`; }).join('') || '<div style="font-size:.76rem;color:#a8aec8;padding:8px 0">Nic neodpovídá filtru.</div>'}
    ${l.length > kolik ? `<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:6px;font-size:.74rem" onclick="eanMojeVic()">Zobrazit všech ${l.length}</button>` : ''}
  ${samostatne ? '</div>' : '</details>'}`;
}
async function eanMojeVyrobkyKresli() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function' || typeof S === 'undefined') return;
  const boxy = document.querySelectorAll('.eanMojeBox'); if (!boxy.length) return;
  const kresli = () => { boxy.forEach(b => { b.innerHTML = eanMojeVyrobkyHTML(S, b.dataset && b.dataset.samostatne === '1'); }); };
  kresli();
  //  v13.09: všechny kódy po dávkách (dřív jen prvních 80 – zbytek „načítám…“), jen čtení – bez workeru a AI
  try { await eanNactiVseDavky(eanMojeVyrobky(S).map(z => z.ean), kresli); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanMojeVyrobkyKresli');}
}
function _eanMojeOtevreno(o) { _eanMoje.otevreno = !!o; }
function eanMojeFiltr(f) { _eanMoje.f = f; _eanMoje.vic = false; eanMojeVyrobkyKresli(); }
function eanMojeVic() { _eanMoje.vic = true; eanMojeVyrobkyKresli(); }
let _eanMojeT = null;
function eanMojeHledej(q) {
  _eanMoje.q = q; clearTimeout(_eanMojeT);
  _eanMojeT = setTimeout(() => { eanMojeVyrobkyKresli(); const i = document.querySelector('.eanMojeBox input[type=search]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
}
Object.assign(window, { eanMojeVyrobkyHTML, eanMojeVyrobkyKresli, eanMojeFiltr, eanMojeVic, eanMojeHledej, _eanMojeOtevreno });

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.50, Milan: „samotný EAN k ničemu není – podnět zapiš název nebo založ kartu“):
//  ✍️ KARTA VÝROBKU RUČNĚ. Název (povinný), značka, balení, druh (obecný název z taxonomie).
//  Neznámý kód → nová karta pro všechny; známý → doplní jen chybějící údaje. Název z účtenky
//  se ukáže jako nápověda. Fotka obalu (AI) a živiny jdou doplnit hned potom v kartě.
// ══════════════════════════════════════════════════════════════════════
function eanNazvyZUctenek(ean, D) {
  const out = new Set();
  (((D || (typeof S !== 'undefined' ? S : {})) || {}).receipts || []).forEach(r => (r.items || []).forEach(it => { if (it && it.ean === ean && it.name) out.add(it.name); }));
  return [...out];
}
//  S25 (v11.55, Milan): název z účtenky se do názvu výrobku NEPŘEBÍRÁ – zkratka na účtence
//  („Smet.jogurt bílý 1kg KK“) a název z obalu jsou různé věci. Zkratka se jen ukáže jako
//  nápověda, název napíše uživatel podle obalu. Převzít se dá jen balení (gramáž je fakt).
//  Balení ze zkratky na účtence („CHIPSY PAPR.150G“ → „150 g“)
function eanBaleniZUctenky(raw) {
  const q = raw && typeof normQty === 'function' ? normQty(raw) : null;
  return q && /^(g|ml)$/.test(q.jednotka) ? String(q.hodnota).replace('.', ',') + ' ' + q.jednotka : '';
}
//  Uložení karty výrobku (formulář i rychlé pole „Český název z obalu“).
async function eanKartaUlozData(ean, data) {
  const d = await eanDotaz(Object.assign({ ean, akce: 'karta' }, data));
  if (d.produkt) _eanProdukty[ean] = d.produkt;
  if (typeof _eanMojeNazvy !== 'undefined') { _eanMojeNazvy = _eanMojeNazvy || {}; _eanMojeNazvy[ean] = { nazev: data.nazev, kdy: Date.now() }; }
  if (_eanStav.vysledek && _eanStav.vysledek.ean === ean) { _eanStav.vysledek.produkt = d.produkt; eanVysledekKresli(ean, d.produkt); }
  if (typeof eanMojeVyrobkyKresli === 'function') eanMojeVyrobkyKresli();
  if (typeof eanNaskenovaneKresli === 'function') eanNaskenovaneKresli();
  if (typeof mapaUzivKresli === 'function' && document.getElementById('mapaUzivSeznam')) mapaUzivKresli();
  if (typeof _mapaKartaI !== 'undefined' && _mapaKartaI >= 0 && typeof mapaUzivDetail === 'function' && document.getElementById('mapaKarta')) mapaUzivDetail(_mapaKartaI);
  return d;
}
function eanKartaForm(ean) {
  const p = _eanProdukty[ean] || null, nalez = !!(p && p.stav === 'nalezeno');
  const moje = (typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[ean]) ? _eanMojeNazvy[ean].nazev : '';
  const zUct = eanNazvyZUctenek(ean);
  //  balení z databáze, jinak gramáž ze zkratky na účtence („CHIPSY PAPR.150G“ → 150 g)
  const mn = p && p.mnozstvi ? (p.mnozstvi.hodnota + ' ' + p.mnozstvi.jednotka) : (zUct.length ? eanBaleniZUctenky(zUct[0]) : '');

  const tax = typeof taxSeznam === 'function' ? taxSeznam() : [];
  const inp = 'background:var(--surface2);border:1px solid var(--border);border-radius:8px;color:var(--text);padding:8px 9px;font-size:.86rem;width:100%;box-sizing:border-box';
  let o = document.getElementById('eanKartaOkno'); if (o) o.remove();
  o = document.createElement('div'); o.id = 'eanKartaOkno';
  o.dataset.uct = zUct.slice(0, 3).join(' ');   // v12.94: název z účtenky pro návrh druhu
  o.style.cssText = 'position:fixed;inset:0;z-index:10070;background:rgba(8,10,20,.88);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px calc(16px + env(safe-area-inset-bottom))';
  o.innerHTML = `<div style="width:100%;max-width:440px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px">
    <div style="display:flex;align-items:center;gap:8px"><div style="font-weight:700;font-size:.95rem;flex:1">✍️ ${nalez ? 'Doplnit kartu výrobku' : 'Založit kartu výrobku'}</div>
      <button onclick="eanKartaZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
    <div style="font-size:.74rem;color:#a8aec8;margin:4px 0 10px;line-height:1.5">Kód ${escHtml(ean)}${nalez ? ' – databáze ho zná, doplníš jen to, co chybí.' : ' – databáze ho zatím nezná. Napiš, co to je, ať výrobek poznáš i ty a ostatní.'}
      ${zUct.length ? `<br>Na účtence: <b style="color:#c9cede">${zUct.slice(0, 3).map(escHtml).join(', ')}</b>` : ''}</div>
    <label style="font-size:.76rem;color:#c9cede">Název výrobku <span style="color:var(--expense)">*</span> <span style="color:#8b93ad;font-weight:400">· opiš z obalu</span></label>
    <input id="ek_nazev" style="${inp};margin:3px 0 8px" maxlength="100" placeholder="např. Smetanový jogurt bílý" value="${escHtml(moje || (nalez ? eanNazevVyrobku(p, ean) : ''))}" oninput="eanKartaDruhKontrola()">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div><label style="font-size:.76rem;color:#c9cede">Značka</label><input id="ek_znacka" style="${inp};margin-top:3px" maxlength="60" placeholder="např. Milka" value="${escHtml(p && p.znacka || '')}"></div>
      <div><label style="font-size:.76rem;color:#c9cede">Balení</label><input id="ek_mn" style="${inp};margin-top:3px" maxlength="20" placeholder="např. 100 g, 0,5 l" value="${escHtml(mn)}"></div>
    </div>
    <label style="font-size:.76rem;color:#c9cede;display:block;margin-top:8px">Druh (obecný název)</label>
    <input id="ek_obecny" list="ekTaxList" style="${inp};margin-top:3px" placeholder="začni psát: čokoláda, jogurt, pivo…" value="${escHtml(p && p.obecny || '')}" oninput="eanKartaDruhKontrola()">
    <datalist id="ekTaxList">${tax.map(z => `<option value="${escHtml(z.nazev)}" label="${escHtml(z.podNazev || '')}">`).join('')}</datalist>
    <div style="font-size:.68rem;color:#8b93ad;margin-top:3px;line-height:1.45">Druh se <b>vybírá ze seznamu</b> (jedno obecné slovo: sušenky, jogurt…). Popis jako „sušenky s náplní a vanilkovou příchutí“ patří do názvu, případně do karty výrobku → <b>Obal – CZ popisek</b>.</div>
    <div id="ek_druhTip" style="font-size:.74rem;margin-top:5px;line-height:1.5"></div>
    <div id="ek_chyba" style="font-size:.74rem;color:var(--expense);margin-top:8px"></div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn btn-ghost" onclick="eanKartaZavri()">Zrušit</button>
      <button id="ek_ulozit" class="btn btn-accent" style="flex:1;justify-content:center" onclick="eanKartaUloz('${escHtml(ean)}')">💾 Uložit kartu</button></div>
    <div style="font-size:.64rem;color:#8b93ad;margin-top:8px;line-height:1.5">Karta se uloží ke kódu pro všechny uživatele (bez tvého jména). Údaje, které databáze zná, se nepřepíšou. Živiny a foto obalu doplníš potom v kartě výrobku.</div>
  </div>`;
  document.body.appendChild(o);
  const n = document.getElementById('ek_nazev'); if (n && n.focus) n.focus();
  eanKartaDruhKontrola();   // v12.94: návrh druhu hned po otevření
}
function eanKartaZavri() { const o = document.getElementById('eanKartaOkno'); if (o) o.remove(); }
//  v12.54 (Milan: „jako druh jsem napsal sušenky s náplní a vanilkovou příchutí, ale nikde ten nápis nevidím“)
//  cesta: 📷 Skener / karta výrobku → ✍️ Založit celou kartu → pole Druh (obecný název)
//  Druh se ukládá jen tehdy, když PŘESNĚ odpovídá názvu v taxonomii – jiný text server tiše zahodil.
//  Nově: formulář to řekne hned, nabídne nejbližší druhy ze seznamu a s neplatným druhem neuloží.
function eanDruhNorm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
//  v12.94 (Milan: „proč ořechy nejsou v seznamu druhů“ – Kešu Asia style): v seznamu jsou jen konkrétní druhy
//  (kešu, mandle, vlašské ořechy…), obecné „ořechy“ ne. Návrhy teď berou v úvahu i název podkategorie
//  („Ořechy, semínka a sušené ovoce“ → všechny její druhy) a název výrobku z obalu a z účtenky
//  (napoveda: „Kešu Asia style“ → kešu jako první).
function eanDruhNavrhy(text, tax, napoveda) {
  const q = eanDruhNorm(text); if (!q) return { presne: null, navrhy: [] };
  const seznam = tax || (typeof taxSeznam === 'function' ? taxSeznam() : []);
  const presne = seznam.find(z => z && eanDruhNorm(z.nazev) === q) || null;
  if (presne) return { presne, navrhy: [] };
  const slovaZ = t => eanDruhNorm(t).split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  const slova = slovaZ(q), nap = slovaZ(napoveda || '');
  const kmen = w => w.slice(0, Math.max(4, w.length - 2));
  const shoda = (w, x) => x.length >= 3 && (x.startsWith(kmen(w)) || w.startsWith(kmen(x)));
  const sk = z => {
    const n = eanDruhNorm(z.nazev), ns = slovaZ(z.nazev), ps = slovaZ(z.podNazev || '');
    let b = 0;
    if (q.startsWith(n + ' ') || q.includes(' ' + n + ' ') || q.endsWith(' ' + n)) b += 10;      // celý název druhu je v textu
    slova.forEach((w, i) => { if (ns.some(x => shoda(w, x))) b += (i === 0 ? 5 : 2); });
    if (slova.some(w => ps.some(x => shoda(w, x)))) b += 3;                                          // slovo z názvu podkategorie
    if (nap.length && ns.length && ns.every(x => nap.some(w => shoda(w, x)))) b += 6;                // druh je v názvu výrobku
    return b - ns.length * 0.1;
  };
  const navrhy = seznam.filter(z => z && z.nazev).map(z => ({ z, b: sk(z) })).filter(x => x.b >= 2).sort((a, b) => b.b - a.b).slice(0, 6).map(x => x.z);
  return { presne: null, navrhy };
}
//  Návrh druhu jen z názvu výrobku (pole Druh je prázdné): druh, jehož všechna slova jsou v názvu.
function eanDruhZNazvu(napoveda, tax) {
  const seznam = tax || (typeof taxSeznam === 'function' ? taxSeznam() : []);
  const nap = eanDruhNorm(napoveda).split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  if (!nap.length) return [];
  const kmen = w => w.slice(0, Math.max(4, w.length - 2));
  return seznam.filter(z => { if (!z || !z.nazev) return false;
      const ns = eanDruhNorm(z.nazev).split(/[^a-z0-9]+/).filter(w => w.length >= 3);
      return ns.length && ns.every(x => nap.some(w => x.startsWith(kmen(w)) || w.startsWith(kmen(x)))); })
    //  v13.31 (Milan: „nevím, co zadat u arašídových křupek“ – nabízela se krupice a arašídy): slovo, které je
    //  v některém druhu CELÉ (křupky), už se jinému druhu nepočítá jen podle začátku (krup-ice)
    .filter((z, _, v) => { const sl = t => eanDruhNorm(t).split(/[^a-z0-9]+/).filter(w => w.length >= 3);
      const cele = new Set(v.map(y => sl(y.nazev)).filter(ys => ys.every(x => nap.includes(x))).flat());
      return sl(z.nazev).every(x => nap.includes(x) || nap.some(w => !cele.has(w) && (x.startsWith(kmen(w)) || w.startsWith(kmen(x))))); })
    .sort((a, b) => b.nazev.length - a.nazev.length).slice(0, 3);
}
function _eanKartaNapoveda() {
  const n = (document.getElementById('ek_nazev') || {}).value || '';
  const o = document.getElementById('eanKartaOkno');
  return (n + ' ' + ((o && o.dataset && o.dataset.uct) || '')).trim();
}
function eanKartaDruhKontrola() {
  const el = document.getElementById('ek_obecny'), tip = document.getElementById('ek_druhTip');
  if (!el || !tip) return true;
  const v = el.value.trim();
  if (!(typeof taxSeznam === 'function' && taxSeznam().length)) { tip.innerHTML = ''; return true; }   // seznam se nenačetl → nejde ověřit, neblokovat
  const chip = z => `<button type="button" class="ek-druh-navrh" onclick="eanKartaDruhVyber(this.dataset.n)" data-n="${escHtml(z.nazev)}" style="background:rgba(74,222,128,.14);border:1px solid rgba(74,222,128,.4);color:var(--income);border-radius:12px;padding:4px 11px;font-size:.78rem;font-weight:600;cursor:pointer">${escHtml(z.nazev)}</button>`;
  if (!v) {   // v12.94: prázdné pole → návrh podle názvu výrobku a účtenky
    const zn = eanDruhZNazvu(_eanKartaNapoveda());
    tip.innerHTML = zn.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span style="color:#a8aec8">💡 Podle názvu:</span>${zn.map(chip).join('')}</div>` : '';
    return true;
  }
  const r = eanDruhNavrhy(v, null, _eanKartaNapoveda());
  if (r.presne) { tip.innerHTML = `<span style="color:var(--income)">✓ druh ze seznamu${r.presne.podNazev ? ' · ' + escHtml(r.presne.podNazev) : ''}</span>`; return true; }
  tip.innerHTML = `<span style="color:#fbbf24">⚠️ „${escHtml(v)}“ v seznamu druhů není – takhle by se neuložilo.</span>`
    + (r.navrhy.length ? `<div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span style="color:#a8aec8">Nejbližší:</span>${r.navrhy.map(chip).join('')}</div>`
      : `<div style="color:#a8aec8;margin-top:3px">Zkus jedno obecné slovo, nebo pole nech prázdné – druh pak doplní AI podle názvu.</div>`);
  return false;
}
function eanKartaDruhVyber(n) { const el = document.getElementById('ek_obecny'); if (el) { el.value = n || ''; eanKartaDruhKontrola(); } const ch = document.getElementById('ek_chyba'); if (ch) ch.textContent = ''; }
if (typeof window !== 'undefined') Object.assign(window, { eanDruhNorm, eanDruhNavrhy, eanDruhZNazvu, eanKartaDruhKontrola, eanKartaDruhVyber });
async function eanKartaUloz(ean) {
  const g = id => ((document.getElementById(id) || {}).value || '').trim();
  const nazev = g('ek_nazev'), chyba = document.getElementById('ek_chyba'), bt = document.getElementById('ek_ulozit');
  if (nazev.length < 2) { if (chyba) chyba.textContent = 'Napiš název výrobku.'; return; }
  //  v12.54: druh mimo seznam by server zahodil → neukládat potichu, nabídnout nejbližší
  if (!eanKartaDruhKontrola()) { if (chyba) chyba.textContent = 'Druh není ze seznamu – vyber některý z nabídnutých, nebo pole Druh vymaž.'; return; }
  if (bt) { bt.disabled = true; bt.textContent = '⏳ Ukládám…'; }
  try {
    await eanKartaUlozData(ean, { nazev, znacka: g('ek_znacka'), mnozstvi: g('ek_mn'), obecny: g('ek_obecny') });
    eanKartaZavri();
    if (_eanStav.vysledek && _eanStav.vysledek.ean === ean) eanZprava('✅ Karta výrobku uložena');
    if (typeof showToast === 'function') showToast('✅ Karta výrobku uložena');
  } catch (e) {
    if (chyba) chyba.textContent = '⚠️ ' + (e.message || 'Uložení selhalo');
    if (bt) { bt.disabled = false; bt.textContent = '💾 Zkusit znovu'; }
  }
}
Object.assign(window, { eanKartaForm, eanKartaZavri, eanKartaUloz, eanNazvyZUctenek, eanVysledekKresli, eanNazevRychle, eanBaleniZUctenky, eanKartaUlozData, eanPrirazeniHTML });

function eanSkenujVolne() {
  if (typeof eanNactiMojeNazvy === 'function') eanNactiMojeNazvy();
  eanNactiAliasy();
  return eanSkenujPolozku({ volne: true, raw: '', obchod: '' }).then(() => {
    const el = document.getElementById('eanPolozka');
    if (el) el.innerHTML = 'Naskenuj kód z obalu. Pak ho můžeš přiřadit k položce z některé své účtenky.';
  });
}
function eanVolneObnov() {
  const v = _eanStav.vysledek; if (!v) return;
  const p = _eanProdukty[v.ean] || v.produkt;
  const el = document.getElementById('eanVysledek'); if (!el) return;
  _eanStav.vysledek.produkt = p;
  eanNalezenZobraz(v.ean, p);
}
function eanNalezenZobraz(ean, p) {
  document.getElementById('eanVysledek').innerHTML = eanKartaHTML(p, ean)
    + `<div style="margin-top:8px">${eanNazvyHTML(p && p.stav === 'nalezeno' ? p : {}, ean, 'sk')}${eanFotoTlacitkaHTML(ean, p, 'eanVolneObnov')}</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:flex-start">
        ${eanPrirazeniHTML(ean)}
        <button class="btn" onclick="document.getElementById('eanVysledek').innerHTML='';eanStartKamery()">↺ Skenovat znovu</button></div>
      ${(typeof eanNazvyZUctenek === 'function' && eanNazvyZUctenek(ean).length) ? '' : `<div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">Bez přiřazení zůstává výrobek v 📦 Moje výrobky a v 📷 K vyřízení – přiřadíš ho, až budeš mít účtenku. <button class="btn btn-ghost btn-sm" style="font-size:.68rem" onclick="eanZavri()">Hotovo, přiřadím později</button></div>`}
      ${p && p.stav === 'nalezeno' && typeof mapaKartaEan === 'function' ? `<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px" onclick="eanZavri();mapaKartaEan('${escHtml(ean)}')">📇 Otevřít celou kartu výrobku</button>` : ''}`;
}

//  Položky z účtenek pro výběr (čistá funkce): unikátní obchod + název, nejnovější
//  nahoře, bez kódu (přímo u položky ani přes vlastní spojení).
function eanKandidatiPolozek(D, hledat) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const q = nn(hledat || '');
  const vid = {}, out = [];
  (D.receipts || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach(r => (r.items || []).forEach(it => {
    if (!it || !it.name || it.ean) return;
    const k = eanAliasKlic(r.store, it.name); if (!k || vid[k]) return;
    vid[k] = 1;
    if (eanAliasPro(r.store, it.name)) return;
    if (q && !nn(it.name).includes(q)) return;
    out.push({ raw: it.name, obchod: r.store || '', datum: r.date || '', klic: k });
  }));
  return out;
}
window.eanKandidatiPolozek = eanKandidatiPolozek;

//  S25 (Milan): výběr PŘES ÚČTENKY (obchod · datum → položky). Ukazuje i položky, které
//  už kód mají: „✓ tento výrobek“ (s možností Odebrat – oprava chybného přiřazení) nebo
//  „má jiný kód“ (klik = přepsat po potvrzení). Kód se tak nikdy tiše nezdvojí.
function eanPolozkyUctenek(D, hledat, ean) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const q = nn(hledat || ''); const vid = {}, skupiny = [];
  (D.receipts || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach(r => {
    const rows = [];
    (r.items || []).forEach(it => {
      if (!it || !it.name) return;
      const k = eanAliasKlic(r.store, it.name); if (!k || vid[k]) return;
      vid[k] = 1;
      if (q && !nn(it.name).includes(q)) return;
      const kod = it.ean || eanAliasPro(r.store, it.name) || '';
      rows.push({ raw: it.name, obchod: r.store || '', datum: r.date || '', klic: k, kod, kodNazev: it.eanNazev || '',
        cena: it.price != null ? it.price : it.total, stav: !kod ? 'volna' : (kod === ean ? 'tento' : 'jiny') });
    });
    if (rows.length) skupiny.push({ obchod: r.store || '', datum: r.date || '', rows });
  });
  return skupiny;
}
window.eanPolozkyUctenek = eanPolozkyUctenek;

//  S25 (v11.48, Milan: „když mám jen čárový kód, není podle čeho položku vybrat“):
//  odhad, která položka z účtenek k výrobku patří – zkratka na účtence vs. název výrobku,
//  značka, gramáž a druh (obecný název z taxonomie). Vrací { skore, proc[] }.
function eanShodaPolozky(p, ean, raw, D) {
  if (!p || p.stav !== 'nalezeno') return { skore: 0, proc: [] };
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const tok = t => nn(t).split(' ').filter(w => w.length >= 3 && !/^\d/.test(w));
  const moje = (typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[ean]) ? _eanMojeNazvy[ean].nazev : '';
  const prod = [p.nazevCs, p.nazev, p.nazevObal, p.obecny, moje, ...(p.nazvyJine || [])].filter(Boolean).flatMap(tok);
  const znacka = tok(p.znacka || '');
  const it = [...new Set(tok(raw))];
  //  zkratka z účtenky („COKOL“) je začátek slova z názvu („cokolada“) – a naopak
  const sedi = (a, b) => a === b || b.startsWith(a) || (b.length >= 4 && a.startsWith(b));
  let skore = 0; const proc = [];
  const zn = it.filter(w => znacka.some(z => sedi(w, z)));
  if (zn.length) { skore += 4; proc.push('značka'); }
  const slova = it.filter(w => !zn.includes(w) && prod.some(x => sedi(w, x)));
  if (slova.length) { skore += Math.min(6, slova.length * 2); proc.push('název'); }
  const q = (typeof normQty === 'function') ? normQty(raw) : null, m = p.mnozstvi;
  if (q && m && q.jednotka === m.jednotka && Math.abs(q.hodnota - m.hodnota) < 0.5) {
    skore += 3; proc.push('gramáž ' + (m.hodnota >= 1000 ? (m.hodnota / 1000).toLocaleString('cs-CZ') + (m.jednotka === 'g' ? ' kg' : ' l') : m.hodnota + ' ' + m.jednotka));
  }
  if (p.obecnyId && typeof rpMapaNavrh === 'function') {
    try { const mp = rpMapaNavrh(raw, D || getData()); if (mp && mp.tax && mp.tax.id === p.obecnyId) { skore += 4; proc.push('druh: ' + (p.obecny || '').toLowerCase()); } } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanShodaPolozky');}
  }
  return { skore, proc };
}
window.eanShodaPolozky = eanShodaPolozky;
//  Nejpravděpodobnější volné položky (bez kódu) – max. 3, jen s dostatečnou shodou.
function eanNavrhyPolozek(D, ean, p) {
  if (!p || p.stav !== 'nalezeno') return [];
  return eanPolozkyUctenek(D, '', ean).flatMap(g => g.rows).filter(x => x.stav === 'volna')
    .map(x => Object.assign({}, x, eanShodaPolozky(p, ean, x.raw, D)))
    .filter(x => x.skore >= 5)
    .sort((a, b) => b.skore - a.skore || String(b.datum).localeCompare(String(a.datum)))
    .slice(0, 3);
}
window.eanNavrhyPolozek = eanNavrhyPolozek;

//  S28 (v12.21, Milan: „v nabídce bylo málo účtenek a málo položek, je tam množstevní omezení?“):
//  dřív natvrdo 12 nejnovějších účtenek (s hledáním 30). Teď po 12 s „Zobrazit další“; přiřazené
//  položky jsou vždy nahoře s ✕ Odebrat, i když jejich účtenka je starší.
var _eanVyberLimit = 12;
function eanVyberPolozku(hledat) {
  const el = document.getElementById('eanVysledek'); if (!el) return;
  const D = (typeof S !== 'undefined') ? S : getData();
  const v = _eanStav.vysledek || {};
  const vse = eanPolozkyUctenek(D, hledat, v.ean);
  const sk = vse.slice(0, _eanVyberLimit);
  const box = document.getElementById('eanVyber') || (() => { const d = document.createElement('div'); d.id = 'eanVyber'; el.appendChild(d); return d; })();
  const flat = []; const dat = d => d ? d.split('-').reverse().join('. ') : '';
  const tento = vse.flatMap(g => g.rows.map(x => Object.assign({ datum: g.datum }, x))).filter(x => x.stav === 'tento');
  const vp = v.produkt && v.produkt.stav === 'nalezeno' ? v.produkt : null;
  const navrhy = hledat ? [] : eanNavrhyPolozek(D, v.ean, vp);
  const navrhyHTML = navrhy.length ? `<div style="margin-bottom:10px;border:1px solid #4ade8066;border-radius:10px;overflow:hidden">
      <div style="background:#4ade8014;padding:6px 10px;font-size:.74rem;font-weight:700;color:var(--income)">🎯 Nejspíš – podle značky, druhu a gramáže</div>
      ${navrhy.map(x => { const i = flat.push(x) - 1;
        return `<div onclick="eanPriradKPolozce(${i})" role="button" style="padding:9px 10px;border-top:1px solid var(--border);cursor:pointer">
          <div style="display:flex;justify-content:space-between;gap:8px"><b style="overflow-wrap:anywhere">${escHtml(x.raw)}</b>${x.cena != null ? `<span style="color:#a8aec8;font-size:.72rem;white-space:nowrap">${escHtml(String(x.cena))} Kč</span>` : ''}</div>
          <div style="font-size:.68rem;color:#a8aec8;margin-top:2px">🧾 ${escHtml(x.obchod || 'Účtenka')} · ${escHtml(dat(x.datum))} · sedí: ${x.proc.map(escHtml).join(', ')}</div></div>`; }).join('')}
    </div>` : (!hledat && !vp ? `<div style="font-size:.74rem;color:#fbbf24;line-height:1.5;margin-bottom:8px">Výrobek databáze nezná, takže nevím, podle čeho položku hledat. Nahoře 📸 vyfoť obal – pak ti položky seřadím podle značky, druhu a gramáže. Nebo vyhledej slovo z obalu a vyber účtenku podle data nákupu.</div>` : '');
  box.innerHTML = `<div style="margin-top:12px;border-top:1px solid var(--border);padding-top:10px">
    <div style="font-weight:700;font-size:.84rem;margin-bottom:4px">Ke které položce z účtenky patří?</div>
    ${tento.length ? `<div style="margin-bottom:10px;border:1px solid #34d39966;border-radius:10px;overflow:hidden">
      <div style="background:#34d39914;padding:6px 10px;font-size:.74rem;font-weight:700;color:var(--income)">✓ Tento výrobek je přiřazený k – špatně? ✕ Odebrat</div>
      ${tento.map(x => { const i = flat.push(x) - 1;
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-top:1px solid var(--border);font-size:.8rem">
          <span style="overflow-wrap:anywhere"><b>${escHtml(x.raw)}</b> <span style="color:#a8aec8;font-size:.7rem">🧾 ${escHtml(x.obchod || 'Účtenka')} · ${escHtml(dat(x.datum))}</span></span>
          <button class="btn btn-sm" style="font-size:.7rem;padding:3px 9px;flex-shrink:0" onclick="event.stopPropagation();eanOdebratZPolozky(${i})">✕ Odebrat</button></div>`; }).join('')}
      <div style="font-size:.66rem;color:#8b93ad;padding:5px 10px;border-top:1px solid var(--border)">Odebráním zmizí kód ze všech tvých účtenek s touto zkratkou v obchodě a appka ho k ní už sama nenabídne. Pak vyber správnou položku níž.</div></div>` : ''}
    ${navrhyHTML}
    <input class="fi" id="eanVyberQ" placeholder="🔍 Hledat položku…" value="${escHtml(hledat || '')}" oninput="eanVyberPolozku(this.value)" style="font-size:.8rem;margin-bottom:8px">
    ${sk.length ? sk.map(g => `<div style="margin-bottom:8px;border:1px solid var(--border);border-radius:10px;overflow:hidden">
        <div style="background:var(--surface2);padding:6px 10px;font-size:.74rem;font-weight:700;display:flex;justify-content:space-between"><span>🧾 ${escHtml(g.obchod || 'Účtenka')}</span><span style="color:#a8aec8;font-weight:500">${escHtml(dat(g.datum))}</span></div>
        ${g.rows.map(x => { const i = flat.push(x) - 1;
          const st = x.stav === 'tento' ? `<span style="color:var(--income);font-size:.7rem;white-space:nowrap">✓ tento výrobek</span> <button class="btn btn-sm" style="font-size:.66rem;padding:2px 7px" onclick="event.stopPropagation();eanOdebratZPolozky(${i})">✕ Odebrat</button>`
                 : x.stav === 'jiny' ? `<span style="color:#fbbf24;font-size:.7rem;white-space:nowrap" title="${escHtml(x.kod)}">má jiný kód${x.kodNazev ? ': ' + escHtml(x.kodNazev.slice(0, 24)) : ''}</span>`
                 : (x.cena != null ? `<span style="color:#a8aec8;font-size:.72rem;white-space:nowrap">${escHtml(String(x.cena))} Kč</span>` : '');
          return `<div ${x.stav === 'tento' ? '' : `onclick="eanPriradKPolozce(${i})" role="button"`} style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 10px;border-top:1px solid var(--border);${x.stav === 'tento' ? 'opacity:.85' : 'cursor:pointer'};font-size:.82rem">
            <span style="overflow-wrap:anywhere"><b>${escHtml(x.raw)}</b></span><span style="display:flex;align-items:center;gap:6px">${st}</span></div>`; }).join('')}
      </div>`).join('')
      : '<div style="font-size:.76rem;color:#a8aec8">Žádná položka' + (hledat ? ' neodpovídá hledání' : ' v účtenkách') + '.</div>'}
    ${vse.length > sk.length ? `<button class="btn btn-sm" style="width:100%;margin-top:2px" onclick="_eanVyberLimit+=12;eanVyberPolozku(document.getElementById('eanVyberQ')?.value||'')">⬇ Zobrazit další účtenky (${sk.length} z ${vse.length})</button>` : ''}
    <div style="font-size:.64rem;color:#8b93ad;margin-top:6px;line-height:1.45">Každá zkratka z obchodu je tu jednou – u nejnovější účtenky, kde se objevila (stejná zkratka = stejný výrobek). Starší účtenky proto ukazují jen položky, které jinde nejsou. Hledání prohledá všechny účtenky.</div>
  </div>`;
  window._eanKandidati = flat;
  const q = document.getElementById('eanVyberQ'); if (q && hledat != null && q.focus) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

async function eanPriradKPolozce(i) {
  const x = (window._eanKandidati || [])[i]; const v = _eanStav.vysledek;
  if (!x || !v) return;
  const p = v.produkt && v.produkt.stav === 'nalezeno' ? v.produkt : null;
  const nazev = p ? eanNazevVyrobku(p, v.ean) : '';
  //  v13.17: pojistka jako v editoru účtenky – kód už máš u JINÉ zkratky ve stejném obchodě
  {
    const j = typeof eanKodJinde === 'function' ? eanKodJinde(v.ean, x.obchod, x.raw) : null;
    if (j && typeof confirm === 'function' && !confirm(`Pozor – tenhle kód už máš ${j.n}× u jiné položky v ${j.obchod || 'tomto obchodě'}:\n„${j.zkratka}“${j.nazev ? ' (' + j.nazev + ')' : ''}\n\nPatří opravdu k „${x.raw}“?\n\nOK = přiřadit\nZrušit = nepřiřazovat`)) return;
  }
  //  v11.94: zkratka už má jiný kód → je to další druh. Přidá se, nic se nepřepíše (ani zpětně).
  {
    const D0 = (typeof S !== 'undefined') ? S : getData();
    const jine = new Set();
    (D0.receipts || []).forEach(r => (r.items || []).forEach(it => { if (it && it.name && it.ean && String(it.ean) !== v.ean && eanAliasKlic(r.store, it.name) === x.klic) jine.add(String(it.ean)); }));
    if (_eanAliasy && _eanAliasy[x.klic] && _eanAliasy[x.klic].ean && String(_eanAliasy[x.klic].ean) !== v.ean) jine.add(String(_eanAliasy[x.klic].ean));
    eanDruhyKody(x.klic).forEach(e => { if (e !== v.ean) jine.add(e); });
    if (jine.size) {
      if (typeof confirm === 'function' && !confirm(`„${x.raw}“ už vede k jinému výrobku${x.kodNazev ? ' (' + x.kodNazev + ')' : ''}.\n\nPřidat „${nazev || v.ean}“ jako další druh téže zkratky? Starší účtenky zůstanou, jak jsou; u dalších nákupů vybereš druh v editoru účtenky.`)) return;
      eanDruhPridej(x.klic, v.ean, nazev, [...jine]);
      eanHlasDruhu(x.klic, v.ean, x.obchod, x.raw);   // v13.25
      if (typeof save === 'function') save();
      if (typeof showToast === 'function') showToast('🔀 „' + x.raw + '“ vede teď k ' + eanDruhyKody(x.klic).length + ' výrobkům – druh vybereš v editoru účtenky');
      eanZavri();
      if (typeof mapaUzivKresli === 'function' && document.getElementById('mapaUzivSeznam')) mapaUzivKresli();
      return;
    }
  }
  //  Kód ke všem položkám se stejnou zkratkou ve stejném obchodě (uloží se s daty).
  eanDruhPridej(x.klic, v.ean, nazev, []);   // v11.94: první druh zkratky
  const D = (typeof S !== 'undefined') ? S : getData();
  let n = 0;
  (D.receipts || []).forEach(r => (r.items || []).forEach(it => {
    if (it && it.name && eanAliasKlic(r.store, it.name) === x.klic) { it.ean = v.ean; if (nazev) it.eanNazev = nazev.slice(0, 100); else delete it.eanNazev; n++; }
  }));
  (D.transactions || []).forEach(t => (t.receiptItems || []).forEach(it => {
    if (it && it.name && eanAliasKlic(t.receiptStore || t.storeName || '', it.name) === x.klic) it.ean = v.ean;
  }));
  //  S26: když ho dřív odebral a teď vědomě přiřadil, odmítnutí neplatí
  if (typeof eanZrusOdmitnuti === 'function') eanZrusOdmitnuti(x.klic, v.ean);
  if (typeof save === 'function') save();
  let hl = '🔗 Kód přiřazen k „' + x.raw + '"' + (n > 1 ? ' (' + n + '× v účtenkách)' : '');
  try {
    const d = await eanDotaz({ ean: v.ean, potvrdit: true, klic: x.klic, obchod: x.obchod, raw: x.raw });
    if (d.alias && d.alias.pocet > 1) hl += ' · potvrzeno ' + d.alias.pocet + '×';
    if (_eanAliasy) _eanAliasy[x.klic] = { ean: v.ean, kdy: Date.now() };
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanPriradKPolozce');}
  if (typeof showToast === 'function') showToast(hl);
  eanZavri();
  if (typeof mapaUzivKresli === 'function' && document.getElementById('mapaUzivSeznam')) mapaUzivKresli();
}

//  Oprava chybného přiřazení: kód z položky (všech stejných zkratek v obchodě) pryč,
//  worker ubere tvé potvrzení spojení „obchod + zkratka → kód“ v komunitě.
async function eanOdebratZPolozky(i) {
  const x = (window._eanKandidati || [])[i]; const v = _eanStav.vysledek;
  if (!x || !v) return;
  if (typeof confirm === 'function' && !confirm(`Odebrat kód od „${x.raw}“?`)) return;
  const D = (typeof S !== 'undefined') ? S : getData();
  (D.receipts || []).forEach(r => (r.items || []).forEach(it => {
    if (it && it.name && it.ean === v.ean && eanAliasKlic(r.store, it.name) === x.klic) { delete it.ean; delete it.eanNazev; }
  }));
  (D.transactions || []).forEach(t => (t.receiptItems || []).forEach(it => {
    if (it && it.name && it.ean === v.ean && eanAliasKlic(t.receiptStore || t.storeName || '', it.name) === x.klic) delete it.ean;
  }));
  //  S26: komunita ani tvoje staré spojení už ten kód k téhle zkratce nevrátí
  if (typeof eanZapamatujOdmitnuti === 'function') eanZapamatujOdmitnuti(x.klic, v.ean);
  { const d = Object.assign({}, eanDruhy(x.klic)); if (d[v.ean]) { delete d[v.ean]; _eanDruhyUloz(x.klic, d); } }   // v11.94
  if (typeof save === 'function') save();
  try { await eanDotaz({ ean: v.ean, akce: 'odebrat', klic: x.klic }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanOdebratZPolozky');}
  if (_eanAliasy && _eanAliasy[x.klic] && _eanAliasy[x.klic].ean === v.ean) delete _eanAliasy[x.klic];
  if (typeof showToast === 'function') showToast('Kód odebrán od „' + x.raw + '"');
  const _q = document.getElementById('eanVyberQ')?.value || '';
  if (_eanStav.cil && _eanStav.cil.volne) eanVysledekKresli(v.ean, v.produkt);   // v12.21: zelený stav „Přiřazeno“ pryč
  eanVyberPolozku(_q);
}
Object.assign(window, { eanSkenujVolne, eanVolneObnov, eanVyberPolozku, eanPriradKPolozce, eanOdebratZPolozky });

// ══════════════════════════════════════════════════════════════════════
//  S26 (v11.64, Milan): AUTOMATICKÉ PŘIŘAZENÍ KÓDU PODLE „OBCHOD + ZKRATKA“
//  Milan: „počítal jsem, že aplikace už funguje autonomně a propojuje si data.“
//  Do v11.63 se kód doplnil jen k účtenkám, které existovaly V OKAMŽIKU přiřazení.
//  Další nákup téhož výrobku ve stejném obchodě měl zase 📷 a Moje výrobky,
//  Ceny v kraji i Inflace ho počítaly zvlášť (četly jen it.ean).
//
//  Pořadí zdrojů pro položku BEZ kódu:
//   1) tvoje spojení users/{uid}/eanAliasy/{klic}
//   2) komunitní community/eanPodleNazvu/{klic} = {ean: počet potvrzení}
//      – AUTOMATICKY (rozhodnutí Milana), ale jen když jeden kód jasně vede
//        (víc potvrzení než kterýkoli jiný); remíza = nic (SKILL 33)
//      – když jsi vedoucí kód sám odebral, NEBERE se druhý v pořadí (měl by
//        méně potvrzení) – položka zůstane bez kódu
//   Kód, který sis u zkratky odebral (S.uiCfg.eanOdmitnute[klic][ean]), se
//   nevrátí z žádného zdroje – ani z tvého spojení, kdyby se jeho smazání na
//   serveru nepovedlo (offline).
//  Kód, který už u položky je, se NIKDY nepřepisuje.
//  Revize (S26, nezávislý agent): opraveno vracení odebraného kódu, výkon na
//  velkých datech, přenos mezipaměti mezi účty po odhlášení a dotazy offline.
// ══════════════════════════════════════════════════════════════════════
let _eanKomunita = {};          // klic → {ean: počet} | null (nic) – mezipaměť relace
//  S26 (v11.68): ZÁMKY OD ADMINA – community/eanZamky/{klic} = {ean, obchod, raw, nazev, kdy}.
//  Admin je dává tam, kde si je spojením „obchod + zkratka → kód“ jistý. Mají přednost
//  před komunitou (počty potvrzení se nepočítají) a nikdo jiný je nepřepíše (pravidla DB).
let _eanZamky = null, _eanZamkyKdy = 0;
async function eanNactiZamky(vynutit) {
  if (_eanZamky && !vynutit && Date.now() - _eanZamkyKdy < 1800000) return _eanZamky;
  try {
    const t = await window._currentUser?.getIdToken?.(); if (!t) return _eanZamky || {};
    const r = await fetch(`${EAN_DB}/community/eanZamky.json?auth=${t}`);
    if (r.ok) { _eanZamky = (await r.json()) || {}; _eanZamkyKdy = Date.now(); }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNactiZamky');}
  return _eanZamky || {};
}
let _eanAutoBezi = false, _eanAutoKdy = 0, _eanCacheUid = null;
const _eanKlicCache = new Map();   // "obchod\u0001zkratka" → klíč (položky se hodně opakují)
const EAN_PRAZDNE_LS = 'ffEanKomPrazdne', EAN_PRAZDNE_TTL = 7 * 86400000;

function _eanKlic(obchod, raw) {
  const id = String(obchod || '') + '\u0001' + String(raw || '');
  let k = _eanKlicCache.get(id);
  if (k === undefined) { if (_eanKlicCache.size > 20000) _eanKlicCache.clear(); k = eanAliasKlic(obchod, raw); _eanKlicCache.set(id, k); }
  return k;
}
//  Mezipaměti patří přihlášenému uživateli – po odhlášení a přihlášení jiného
//  účtu na stejném zařízení se nesmí jeho spojení dostat do cizích účtenek.
function _eanHlidejUid() {
  const uid = (window._currentUser && window._currentUser.uid) || null;
  if (uid !== _eanCacheUid) { _eanCacheUid = uid; _eanAliasy = null; _eanKomunita = {}; _eanAutoKdy = 0; if (typeof _eanHistIdx !== 'undefined') _eanHistIdx = null; }   // v12.28: i paměť dřívějších účtenek
  return uid;
}

//  Odmítnuté kódy: {klic: {ean: kdy}}. Starší tvar {klic: 'ean'} se čte taky.
function _eanOdmitnutoMa(odmitnute, klic, ean) {
  const o = odmitnute && odmitnute[klic];
  if (!o) return false;
  if (typeof o === 'string') return o === ean;
  return typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, ean);
}

// ══════════════════════════════════════════════════════════════════════
//  S27 (v11.94, Milan): JEDNA ZKRATKA → VÍC VÝROBKŮ („víc druhů“)
//  „BL Luštěninové chipsy 65g“ v Bille jsou tři různé výrobky (cizrnové, čočkové…), každý se svým
//  kódem a svou kartou. Zkratka z účtenky není karta, jen odkaz na ni – nově může vést k víc kartám.
//  • Zkratka s 1 kódem: jako dřív – paměť kód doplní sama (zelený řádek pod položkou, v11.93).
//  • Jiný kód naskenovaný u položky se stejnou zkratkou se PŘIDÁ jako další druh (nepřepíše první).
//    Změní se jen ta položka, starší účtenky zůstanou (Milan: „zpětně to nemá smysl“).
//  • Zkratka s 2+ druhy: kód se sám nedoplní; v editoru účtenky výběr „Který druh?“ s plnými názvy.
//  • „✕ Odebrat ze zkratky“ (omyl): kód zmizí ze seznamu i z tvých položek té zkratky; zbude-li
//    jeden druh, zkratka se vrátí k automatice.
//  Úložiště: S.uiCfg.eanDruhy[klic] = { [ean]: {n: název, kdy} } – jen tvoje (lokálně + synchronizace).
//  Komunitě se přidání druhu neposílá jako „oprava“ (prvnímu kódu neubere hlas). Worker beze změny.
// ══════════════════════════════════════════════════════════════════════
//  v13.25 (Milan: „pro komunitu by to mělo znamenat stav počítadla +1, +2…“): každý druh má vlastní počítadlo
//  community/eanPodleNazvu/{klic} = {ean: kolik lidí potvrdilo}. Druhem je pro ostatní až kód se 2 a víc hlasy
//  (a aspoň pětinou hlasů nejčastějšího) – jeden omyl s +1 se nikomu nenabídne.
function eanKomunitaSilne(k) {
  if (!k || typeof k !== 'object') return [];
  const l = Object.keys(k).filter(e => eanKontrola(e) && +k[e] > 0).map(e => [e, +k[e]]).sort((a, b) => b[1] - a[1]);
  return l.filter(x => x[1] >= Math.max(2, l[0][1] * 0.2));
}
//  Druhy zkratky: tvoje; máš-li nejvýš jeden, přidají se druhy potvrzené komunitou (když jsou aspoň dva).
//  jenMoje = bez komunity (automatické doplňování kódu – tam má přednost tvoje paměť).
function eanDruhy(klic, jenMoje) {
  let m = {};
  try {
    const d = typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.eanDruhy && S.uiCfg.eanDruhy[klic];
    if (d && typeof d === 'object') m = d;
    if (jenMoje || !klic || Object.keys(m).filter(e => eanKontrola(e)).length >= 2) return m;
    if (typeof _eanKomunita === 'undefined' || !_eanKomunita[klic] || (_eanZamky && _eanZamky[klic])) return m;
    const odm = _eanOdmitnute(), s = eanKomunitaSilne(_eanKomunita[klic]).filter(x => !_eanOdmitnutoMa(odm, klic, x[0]));
    if (s.length < 2) return m;
    const o = {}; s.forEach(([e, n]) => { o[e] = { n: _eanNazevZCache(e) || '', kdy: -n }; });
    return Object.assign(o, m);
  } catch (e) { return m; }
}
function eanDruhyKody(klic, jenMoje) { return Object.keys(eanDruhy(klic, jenMoje)).filter(e => eanKontrola(e)); }
function eanJeViceDruhu(klic, jenMoje) { return !!klic && eanDruhyKody(klic, jenMoje).length >= 2; }
//  v13.25: hlas pro DALŠÍ druh (+1), ostatním druhům se nic neubírá. Worker počítá každého člověka u druhu jen jednou.
const _eanHlasy = new Set();
async function eanHlasDruhu(klic, ean, obchod, raw) {
  const h = klic + '|' + ean; if (!klic || !eanKontrola(String(ean || '')) || _eanHlasy.has(h)) return 0;
  _eanHlasy.add(h);
  try {
    const d = await eanDotaz({ ean: String(ean), akce: 'druh', klic, obchod: obchod || '', raw: raw || '' });
    if (_eanAliasy && !_eanAliasy[klic]) _eanAliasy[klic] = { ean: String(ean), kdy: Date.now() };
    return (d && d.alias && d.alias.pocet) || 0;
  } catch (e) { _eanHlasy.delete(h); return 0; }   // offline – hlas se pošle příště
}
async function eanHlasOdeber(klic, ean) {
  _eanHlasy.delete(klic + '|' + ean);
  try { await eanDotaz({ ean: String(ean), akce: 'odebrat', klic }); } catch (e) { if (typeof ffChyba === 'function') ffChyba(e, 'ean-sken:eanHlasOdeber'); }
}
function _eanDruhyUloz(klic, d) {
  if (typeof S === 'undefined' || !klic) return;
  S.uiCfg = S.uiCfg || {};
  const o = Object.assign({}, S.uiCfg.eanDruhy || {});
  if (d && Object.keys(d).length) o[klic] = d; else delete o[klic];
  S.uiCfg.eanDruhy = o;
}
//  Zapíše kód ke zkratce. Vrací {novy: kód tu ještě nebyl, viceDruhu: zkratka má teď 2+ druhy}.
//  `predtim` = kód, který zkratka měla dosud (tvé spojení / kód u položky) – u zkratek z doby
//  před v11.94 se tak první druh doplní zpětně.
function eanDruhPridej(klic, ean, nazev, predtim) {
  ean = String(ean || ''); if (!klic || !eanKontrola(ean)) return { novy: false, viceDruhu: false };
  const d = Object.assign({}, eanDruhy(klic));
  (predtim || []).forEach(x => { const e = String((x && x.ean) || x || ''); if (eanKontrola(e) && !d[e]) d[e] = { n: String((x && x.n) || _eanNazevZCache(e) || '').slice(0, 100), kdy: Date.now() - 1 }; });
  const novy = !d[ean];
  d[ean] = { n: String(nazev || (d[ean] && d[ean].n) || _eanNazevZCache(ean) || '').slice(0, 100), kdy: (d[ean] && d[ean].kdy) || Date.now() };
  _eanDruhyUloz(klic, d);
  return { novy, viceDruhu: Object.keys(d).length >= 2 };
}
//  Odebere druh ze zkratky (omyl). Kód zmizí i z tvých položek té zkratky a nevrátí se ze žádného
//  zdroje (odmítnutí). Vrací počet druhů, které zůstaly.
function eanDruhOdeber(klic, ean, D) {
  ean = String(ean || ''); if (!klic || !ean) return eanDruhyKody(klic).length;
  const d = Object.assign({}, eanDruhy(klic)); delete d[ean]; _eanDruhyUloz(klic, d);
  D = D || ((typeof S !== 'undefined') ? S : getData());
  (D.receipts || []).forEach(r => (r.items || []).forEach(it => {
    if (it && it.name && String(it.ean || '') === ean && eanAliasKlic(r.store, it.name) === klic) { delete it.ean; delete it.eanNazev; }
  }));
  (D.transactions || []).forEach(t => (t.receiptItems || []).forEach(it => {
    if (it && it.name && String(it.ean || '') === ean && eanAliasKlic(t.receiptStore || t.storeName || '', it.name) === klic) { delete it.ean; delete it.eanNazev; }
  }));
  if (typeof eanZapamatujOdmitnuti === 'function') eanZapamatujOdmitnuti(klic, ean);
  return Object.keys(d).length;
}
//  Kolikrát sis který druh koupil (tvé účtenky, stejná zkratka).
function eanDruhNakupu(klic, ean, D) {
  D = D || ((typeof S !== 'undefined') ? S : getData()); let n = 0;
  (D.receipts || []).forEach(r => (r.items || []).forEach(it => { if (it && it.name && String(it.ean || '') === String(ean) && eanAliasKlic(r.store, it.name) === klic) n++; }));
  return n;
}
Object.assign(window, { eanKomunitaSilne, eanHlasDruhu, eanHlasOdeber, eanDruhy, eanDruhyKody, eanJeViceDruhu, eanDruhPridej, eanDruhOdeber, eanDruhNakupu });

//  Čistá funkce (testuje tools/smoke_ean_auto.js). Pořadí: tvoje spojení → zámek od admina → komunita.
//  v11.94: zkratka s víc druhy se nedoplňuje vůbec (vybírá se v editoru).
function eanKodProKlic(klic, moje, komunita, odmitnute, zamky) {
  if (!klic) return null;
  if (eanJeViceDruhu(klic, true)) return null;
  if (zamky === undefined) zamky = _eanZamky;
  const m = moje && moje[klic];
  if (m && m.ean && eanKontrola(m.ean) && !_eanOdmitnutoMa(odmitnute, klic, String(m.ean))) return { ean: String(m.ean), zdroj: 'moje' };
  const z = zamky && zamky[klic];
  if (z && z.ean && eanKontrola(String(z.ean))) {
    if (!_eanOdmitnutoMa(odmitnute, klic, String(z.ean))) return { ean: String(z.ean), zdroj: 'zamek' };
    return null;   // zamčený kód sis odebral → komunita ho nenahradí jiným
  }
  const k = komunita && komunita[klic];
  if (!k || typeof k !== 'object') return null;
  if (typeof eanKomunitaSilne === 'function' && eanKomunitaSilne(k).length >= 2) return null;   // v13.25: víc potvrzených druhů → vybere člověk
  const kandidati = Object.keys(k).filter(e => eanKontrola(e) && (+k[e] || 0) >= 1)
    .map(e => [e, +k[e]]).sort((a, b) => b[1] - a[1]);
  if (!kandidati.length) return null;
  if (kandidati.length > 1 && kandidati[1][1] >= kandidati[0][1]) return null;   // remíza
  if (_eanOdmitnutoMa(odmitnute, klic, kandidati[0][0])) return null;           // vedoucí jsi odebral
  return { ean: kandidati[0][0], zdroj: 'komunita' };
}

//  S26 (v11.66): gramáž z karty výrobku (obal) k položce s kódem – uloží se k položce,
//  aby cena za kg a shrinkflace fungovaly i bez načtené karty. Ruční gramáž se nepřepisuje.
function eanGramazZKarty(it) {
  if (!it || !it.ean || it.baleniZdroj === 'rucne') return false;
  const p = _eanProdukty[it.ean], q = p && p.stav === 'nalezeno' && p.mnozstvi;
  if (!q || !(q.hodnota > 0) || (q.jednotka !== 'g' && q.jednotka !== 'ml')) return false;
  if (it.baleniZdroj === 'obal' && it.baleni && it.baleni.m === q.hodnota && it.baleni.j === q.jednotka) return false;
  it.baleni = { m: q.hodnota, j: q.jednotka }; it.baleniZdroj = 'obal';
  return true;
}

//  S28 (v12.28, Milan: „prověř, jestli se po naskenování účtenky u známých a již dříve zaevidovaných položek
//  správně zobrazí zelený čtvereček s fajfkou místo fotoaparátu – teď se to nestalo, musel jsem znovu skenovat EAN“).
//  Kód se doplňoval JEN ze spojení obchod + zkratka (users/{uid}/eanAliasy) a z komunity. Spojení ale nemusí
//  existovat, i když výrobek znáš: zkratka je ručně připojená ke kartě s kódem (🔗 Spojit se stejným výrobkem),
//  kód má starší účtenka z jiné cesty (Moje výrobky, ruční zápis, jiné zařízení), nebo se zápis spojení nepovedl.
//  Záloha v tomto pořadí: 1) ruční spojení zkratky s kartou s kódem, 2) tvoje dřívější účtenky ze STEJNÉHO
//  obchodu se stejnou zkratkou – jen když tam je jediný kód. Jiný obchod se nebere (zkratky se liší), zkratka
//  s víc druhy ani kód, který sis u zkratky odebral, se nedoplní.
let _eanHistIdx = null, _eanHistKdy = 0, _eanHistPodpis = '';
function _eanHistorie() {
  if (typeof S === 'undefined' || !S) return {};
  const rc = Array.isArray(S.receipts) ? S.receipts : [], tx = Array.isArray(S.transactions) ? S.transactions : [];
  const podpis = rc.length + ':' + tx.length;
  if (_eanHistIdx && podpis === _eanHistPodpis && Date.now() - _eanHistKdy < 5000) return _eanHistIdx;
  const idx = {};
  const pridej = (obchod, it) => { if (!it || !it.name || !it.ean || !eanKontrola(String(it.ean))) return;
    const k = _eanKlic(obchod, it.name); if (!k) return; (idx[k] = idx[k] || {})[String(it.ean)] = 1; };
  rc.forEach(r => (r && Array.isArray(r.items) ? r.items : []).forEach(it => pridej(r.store, it)));
  tx.forEach(t => (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(it => pridej(t.receiptStore || t.storeName || '', it)));
  _eanHistIdx = idx; _eanHistKdy = Date.now(); _eanHistPodpis = podpis;
  return idx;
}
function eanKodZPameti(obchod, nazev, odmitnute) {
  const klic = _eanKlic(obchod, nazev);
  if (!klic || eanJeViceDruhu(klic, true)) return null;
  const smi = e => eanKontrola(e) && !_eanOdmitnutoMa(odmitnute, klic, e);
  if (typeof mapaSpojeniKam === 'function' && typeof normName === 'function') {
    const kam = String(mapaSpojeniKam(normName(nazev)) || '');
    if (kam.startsWith('ean:') && smi(kam.slice(4))) return { ean: kam.slice(4), zdroj: 'spojeni' };
  }
  const h = _eanHistorie()[klic];
  const kody = h ? Object.keys(h).filter(smi) : [];
  return kody.length === 1 ? { ean: kody[0], zdroj: 'historie' } : null;
}
window.eanKodZPameti = eanKodZPameti;
//  S28 (v12.32): ZKRATKOVÁ SHODA. Dřívější účtenky mohou mít název, který AI rozepsalo („sušenky polomáčené
//  hořké“), nové mají zkratku doslova („SUŠENKY POLOM.HOŘKÉ“) – a naopak. Spojení obchod + zkratka se
//  pak nenašlo. Shoda: stejný obchod, stejný počet slov, každé slovo buď stejné, nebo jedno je začátkem
//  druhého (aspoň 3 písmena), čísla a gramáž přesně, aspoň jedno slovo celé. Použije se jen JEDINÝ kód.
function _eanZkratkaSedi(a, b) {
  if (!a.length || a.length !== b.length) return false;
  let cele = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x === y) { if (!/^\d/.test(x)) cele++; continue; }
    if (/\d/.test(x) || /\d/.test(y)) return false;
    const [k, d] = x.length <= y.length ? [x, y] : [y, x];
    if (k.length < 3 || !d.startsWith(k)) return false;
  }
  return cele >= 1;
}
//  v13.31 (Milan: „YO bezový sirup si nepamatuje – jednou má na konci C a místo 0,7l přečetl 0,71“): než se slova
//  porovnají, oddělí se balení a písmeno sazby DPH. „yo_sirup_…_0_71_c“, „…_0_71“ i „…_700ml“ je tatáž zkratka.
//  Dvě RŮZNÁ písmena (Vitamin C × Vitamin D) nebo různé balení stejné nejsou.
function _eanJadro(tokeny) {
  const t = (tokeny || []).slice(); let q = '', pis = '';
  const vezmiQ = () => { if (t.length > 1 && /^\d+(,\d+)?(g|ml|ks|x)$/.test(t[t.length - 1])) q = t.pop(); };
  const vezmiP = () => { if (!pis && t.length > 2 && /^[a-g]$/.test(t[t.length - 1])) pis = t.pop(); };
  vezmiQ(); vezmiP(); if (!q) vezmiQ();
  if (!q && t.length > 2) {
    const a = t[t.length - 2], b = t[t.length - 1];
    if (/^[0-2]$/.test(a) && /^\d{1,2}1$/.test(b) && typeof OCR_OBJEMY !== 'undefined' && OCR_OBJEMY.includes(a + ',' + b.slice(0, -1))) {
      t.splice(-2); q = Math.round(parseFloat(a + '.' + b.slice(0, -1)) * 1000) + 'ml'; }
  }
  return { t, q, pis };
}
function _eanJadraSedi(a, b, presne) {
  const x = _eanJadro(a), y = _eanJadro(b);
  if (x.q !== y.q || (x.pis && y.pis && x.pis !== y.pis)) return false;
  if (x.pis !== y.pis && x.t.length < 2) return false;
  return presne ? x.t.join('_') === y.t.join('_') : _eanZkratkaSedi(x.t, y.t);
}
//  Dva klíče „obchod + zkratka“ znamenají tentýž řádek účtenky (liší se jen čtením objemu nebo písmenem DPH).
function eanStejnaZkratka(k1, k2) {
  const i = String(k1 || '').indexOf('__'), j = String(k2 || '').indexOf('__');
  if (i < 0 || j < 0 || k1.slice(0, i) !== k2.slice(0, j)) return false;
  const d = k => k.slice(k.indexOf('__') + 2).split('_').filter(Boolean);
  return _eanJadraSedi(d(k1), d(k2), true);
}
window.eanStejnaZkratka = eanStejnaZkratka;
function eanKodPodobny(obchod, nazev, moje, odmitnute) {
  const klic = _eanKlic(obchod, nazev);
  if (!klic || eanJeViceDruhu(klic, true)) return null;
  const i = klic.indexOf('__'); if (i < 0) return null;
  const pre = klic.slice(0, i + 2), slova = klic.slice(i + 2).split('_').filter(Boolean);
  const kody = new Set();
  const zkus = (k, e) => {
    if (!k || k === klic || !k.startsWith(pre) || !e || !eanKontrola(String(e))) return;
    if (_eanOdmitnutoMa(odmitnute, klic, String(e)) || eanJeViceDruhu(k, true)) return;
    if (_eanJadraSedi(slova, k.slice(pre.length).split('_').filter(Boolean))) kody.add(String(e));
  };
  Object.keys(moje || {}).forEach(k => { const v = moje[k]; zkus(k, v && (v.ean || v)); });
  const h = _eanHistorie(); Object.keys(h).forEach(k => { const e = Object.keys(h[k]); if (e.length === 1) zkus(k, e[0]); });
  return kody.size === 1 ? { ean: [...kody][0], zdroj: 'zkratka' } : null;
}
window.eanKodPodobny = eanKodPodobny;
//  Doplní kód položkám jednoho seznamu (účtenka nebo receiptItems transakce).
//  Vrací počet doplněných. nazev(ean) volitelně vrátí název výrobku pro eanNazev.
function eanDoplnSeznam(items, obchod, moje, komunita, odmitnute, nazev) {
  let n = 0;
  const zkus = (o, nm) => eanKodProKlic(_eanKlic(o, nm), moje, komunita, odmitnute)
      || (typeof eanKodZPameti === 'function' ? eanKodZPameti(o, nm, odmitnute) : null)   // v12.28
      || (typeof eanKodPodobny === 'function' ? eanKodPodobny(o, nm, moje, odmitnute) : null);   // v12.32: zkratka ↔ rozepsaný název
  const sestry = typeof eanObchodySestry === 'function' ? eanObchodySestry(obchod) : [];
  (items || []).forEach(it => {
    if (!it || !it.name || it.ean) return;
    //  v12.78: nejdřív název obchodu z účtenky, pak sloučené varianty stejného obchodu
    let v = zkus(obchod, it.name);
    for (let i = 0; !v && i < sestry.length; i++) v = zkus(sestry[i], it.name);
    if (!v) return;
    it.ean = v.ean;
    const nz = typeof nazev === 'function' ? nazev(v.ean) : '';
    if (nz && !it.eanNazev) it.eanNazev = String(nz).slice(0, 100);
    eanGramazZKarty(it);   // S26 (v11.66)
    n++;
  });
  return n;
}

function _eanPrazdneLS() {
  try { const o = JSON.parse(localStorage.getItem(EAN_PRAZDNE_LS) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
//  Komunitní spojení pro zadané klíče (jen ty, které ještě neznáme). Max 200 na volání.
//  Prázdné výsledky se pamatují 7 dní v prohlížeči, offline se nic nestahuje.
async function eanNactiKomunitu(klice) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
  const prazdne = _eanPrazdneLS(), ted = Date.now();
  const nove = [...new Set((klice || []).filter(k => k && _eanKomunita[k] === undefined
    && !(prazdne[k] && ted - prazdne[k] < EAN_PRAZDNE_TTL)))].slice(0, 200);
  if (!nove.length) return 0;
  let t = null; try { t = await window._currentUser?.getIdToken?.(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNactiKomunitu');}
  if (!t) return 0;
  let zmenaLS = false;
  for (let i = 0; i < nove.length; i += 8) {
    await Promise.all(nove.slice(i, i + 8).map(async k => {
      try {
        const r = await fetch(`${EAN_DB}/community/eanPodleNazvu/${k}.json?auth=${t}`);
        if (!r.ok) return;                                   // chyba serveru = zkusí se příště
        const v = await r.json();
        _eanKomunita[k] = v || null;
        if (!v) { prazdne[k] = ted; zmenaLS = true; }
      } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNactiKomunitu'); /* síť – zkusí se příště */ }
    }));
  }
  if (zmenaLS) {
    try {
      const k = Object.keys(prazdne).filter(x => ted - prazdne[x] < EAN_PRAZDNE_TTL).sort((a, b) => prazdne[b] - prazdne[a]).slice(0, 5000);
      localStorage.setItem(EAN_PRAZDNE_LS, JSON.stringify(Object.fromEntries(k.map(x => [x, prazdne[x]]))));
    } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanNactiKomunitu');}
  }
  return nove.length;
}

function _eanOdmitnute() {
  try { return (S && S.uiCfg && S.uiCfg.eanOdmitnute && typeof S.uiCfg.eanOdmitnute === 'object') ? S.uiCfg.eanOdmitnute : {}; }
  catch (e) { return {}; }
}
function _eanNazevZCache(ean) {
  const p = _eanProdukty[ean];
  return (p && p.stav === 'nalezeno') ? eanNazevVyrobku(p, ean) : '';
}
//  Klíče položek bez kódu – z účtenek i z transakcí (položky jen v transakci).
function _eanKliceBezKodu(D) {
  const k = new Set();
  ((D || {}).receipts || []).forEach(r => { const ss = (typeof eanObchodySestry === 'function' && r) ? eanObchodySestry(r.store) : [];
    (r && r.items || []).forEach(it => { if (it && it.name && !it.ean) { const x = _eanKlic(r.store, it.name); if (x) k.add(x);
      ss.forEach(o => { const y = _eanKlic(o, it.name); if (y) k.add(y); }); } }); });   // v12.78: i klíče sloučených obchodů
  ((D || {}).transactions || []).forEach(t => (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(it => {
    if (it && it.name && !it.ean) { const x = _eanKlic(t.receiptStore || t.storeName || '', it.name); if (x) k.add(x); }
  }));
  return k;
}

//  Editor nové účtenky: synchronně z toho, co je v paměti (ať je ✅ vidět hned),
//  pak na pozadí dočte spojení a komunitu a editor překreslí.
function eanAutoEditor(r) {
  if (!r || !Array.isArray(r.items)) return;
  const uid = _eanHlidejUid(); if (!uid) return;
  eanDoplnSeznam(r.items, r.store, _eanAliasy, _eanKomunita, _eanOdmitnute(), _eanNazevZCache);
  (async () => {
    try {
      await eanNactiAliasy();
      await eanNactiZamky();
      await eanNactiKomunitu(r.items.filter(it => it && it.name && !it.ean).map(it => _eanKlic(r.store, it.name)));
      if (window._editReceipt !== r || _eanHlidejUid() !== uid) return;   // editor zavřen / jiný účet
      const n = eanDoplnSeznam(r.items, r.store, _eanAliasy, _eanKomunita, _eanOdmitnute(), _eanNazevZCache);
      if (n && typeof rpRender === 'function') rpRender();
    } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanAutoEditor');}
  })();
}

//  Celá data: účtenky i receiptItems transakcí. Jednou za 10 minut, ne při čtení partnera.
async function eanAutoDoplnVse(vynutit) {
  if (_eanAutoBezi) return 0;
  const uid = _eanHlidejUid(); if (!uid) return 0;
  if (!vynutit && Date.now() - _eanAutoKdy < 600000) return 0;
  if (typeof viewingUid !== 'undefined' && viewingUid) return 0;
  if (typeof S === 'undefined' || !Array.isArray(S.receipts) || !S.receipts.length) return 0;
  _eanAutoBezi = true;
  try {
    const klice = _eanKliceBezKodu(S);                     // průchod 1 (klíče v mezipaměti)
    await eanNactiAliasy(true);
    await eanNactiZamky();
    await eanNactiKomunitu([...klice]);
    //  Názvy výrobků (pro eanNazev a Inflaci) – podle klíčů, ne po položkách.
    const kody = new Set();
    klice.forEach(k => { const v = eanKodProKlic(k, _eanAliasy, _eanKomunita, _eanOdmitnute()); if (v) kody.add(v.ean); });
    //  S26 (v11.66): i karty kódů, které položky už mají, ale ještě nemají gramáž z obalu
    const bezGramaze = it => { if (it && it.ean && !it.baleniZdroj) kody.add(String(it.ean)); };
    (S.receipts || []).forEach(r => (r && r.items || []).forEach(bezGramaze));
    if (kody.size) { try { await eanNactiVse([...kody]); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanAutoDoplnVse');} }
    //  Zápis až TEĎ, synchronně a bez await (S25: sync mohl objekty mezitím nahradit).
    //  Odmítnutí čteme znovu – uživatel mohl mezitím klepnout na Odebrat.
    if (_eanHlidejUid() !== uid) return 0;
    if (typeof viewingUid !== 'undefined' && viewingUid) return 0;
    const odm = _eanOdmitnute();
    let n = 0;
    (S.receipts || []).forEach(r => { if (r) n += eanDoplnSeznam(r.items, r.store, _eanAliasy, _eanKomunita, odm, _eanNazevZCache); });
    (S.transactions || []).forEach(t => { if (t && Array.isArray(t.receiptItems)) n += eanDoplnSeznam(t.receiptItems, t.receiptStore || t.storeName || '', _eanAliasy, _eanKomunita, odm, null); });
    //  S26 (v11.66): gramáž z obalu i k položkám, které kód měly už dřív
    (S.receipts || []).forEach(r => (r && r.items || []).forEach(it => { if (eanGramazZKarty(it)) n++; }));
    (S.transactions || []).forEach(t => (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(it => { if (eanGramazZKarty(it)) n++; }));
    _eanAutoKdy = Date.now();
    if (n) {
      if (typeof save === 'function') save();
      if (typeof ffRenderBezpecne === 'function') ffRenderBezpecne('ulozeni');
    }
    return n;
  } catch (e) { return 0; }
  finally { _eanAutoBezi = false; }
}

//  Odebraný kód si zapamatovat (všechny, ne jen poslední), aby se u téže zkratky nevrátil.
function eanZapamatujOdmitnuti(klic, ean) {
  if (!klic || !ean || typeof S === 'undefined') return;
  S.uiCfg = S.uiCfg || {};
  const o = Object.assign({}, S.uiCfg.eanOdmitnute || {});
  const byl = o[klic];
  const zaKlic = (byl && typeof byl === 'object') ? Object.assign({}, byl) : (typeof byl === 'string' ? { [byl]: 1 } : {});
  zaKlic[String(ean)] = Date.now();
  o[klic] = zaKlic;
  const k = Object.keys(o); if (k.length > 500) k.slice(0, k.length - 500).forEach(x => delete o[x]);
  S.uiCfg.eanOdmitnute = o;
}
//  Vědomé přiřazení kódu odmítnutí téhož kódu ruší.
function eanZrusOdmitnuti(klic, ean) {
  if (!klic || !ean || typeof S === 'undefined' || !S.uiCfg || !S.uiCfg.eanOdmitnute) return;
  const o = S.uiCfg.eanOdmitnute, byl = o[klic];
  if (!byl) return;
  if (typeof byl === 'string') { if (byl === ean) { const n = Object.assign({}, o); delete n[klic]; S.uiCfg.eanOdmitnute = n; } return; }
  if (!Object.prototype.hasOwnProperty.call(byl, ean)) return;
  const zaKlic = Object.assign({}, byl); delete zaKlic[ean];
  const n = Object.assign({}, o); if (Object.keys(zaKlic).length) n[klic] = zaKlic; else delete n[klic];
  S.uiCfg.eanOdmitnute = n;
}
Object.assign(window, { eanNactiZamky, eanGramazZKarty, eanKodProKlic, eanDoplnSeznam, eanNactiKomunitu, eanAutoEditor, eanAutoDoplnVse, eanZapamatujOdmitnuti, eanZrusOdmitnuti });


// ══════════════════════════════════════════════════════
//  v12.72 (Milan: „schválně se podívej na položky z aliasů z Kauflandu, jestli je neobjevíš“)
//  cesta: Analýza účtenek → 🗺️ Mapa položek → 🔗 Moje spojení kódů (dole)
//  Spojení „obchod + text z účtenky → čárový kód“ (users/{uid}/eanAliasy) leží mimo účtenky, takže
//  smazání účtenky ho nesmaže. Dosud nebylo nikde vidět (SKILL 95) – tady je seznam s hledáním.
//  Klíč spojení je zkrácený: bez diakritiky, mezery = _, tečky = čárky (eanAliasKlic). Nový sken
//  kód doplní jen tehdy, když AI přečte text z účtenky STEJNĚ (po stejné úpravě) – jiná zkratka = jiný klíč.
// ══════════════════════════════════════════════════════
function eanSpojeniSeznam(aliasy, hledat) {
  const q = String(hledat || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return Object.entries(aliasy || {}).filter(([k, v]) => k && v && v.ean).map(([klic, v]) => {
    const i = klic.indexOf('__');
    const obchod = (i >= 0 ? klic.slice(0, i) : '').replace(/_/g, ' ');
    const zkratka = (i >= 0 ? klic.slice(i + 2) : klic).replace(/_/g, ' ').replace(/,/g, '.');
    return { klic, obchod, zkratka, ean: String(v.ean), kdy: v.kdy || 0 };
  }).filter(x => !q || (x.obchod + ' ' + x.zkratka + ' ' + x.ean).includes(q))
    .sort((a, b) => a.obchod.localeCompare(b.obchod, 'cs') || a.zkratka.localeCompare(b.zkratka, 'cs'));
}
let _eanSpojeniQ = '';
function eanSpojeniHTML() {
  return `<details class="card" id="eanSpojeniBox" style="margin-top:14px" ontoggle="if(this.open)eanSpojeniNacti()">
    <summary style="cursor:pointer;font-weight:700;font-size:.88rem;color:var(--text)">🔗 Moje spojení kódů <span id="eanSpojeniPocet" style="font-weight:400;color:#a8aec8"></span></summary>
    <div style="font-size:.74rem;color:#a8aec8;line-height:1.5;margin:6px 0 8px">Obchod + text z účtenky → čárový kód. Podle nich aplikace na nové účtence doplní kód sama (✅ místo 📷).
      Doplní ho jen tehdy, když AI přečte text z účtenky stejně jako poprvé. Spojení se ukládá zvlášť – smazáním účtenky nezmizí.</div>
    <input type="search" class="fi" placeholder="🔍 Obchod, text z účtenky nebo kód (např. kaufland)" value="${typeof escHtml === 'function' ? escHtml(_eanSpojeniQ) : ''}"
      oninput="eanSpojeniHledej(this.value)" autocomplete="off" style="font-size:.82rem;margin-bottom:8px">
    <div id="eanSpojeniSeznam" style="font-size:.78rem;color:#a8aec8">Klepni pro načtení…</div></details>`;
}
async function eanSpojeniNacti() {
  const el = document.getElementById('eanSpojeniSeznam'); if (!el) return;
  el.textContent = 'Načítám…';
  try { await eanNactiAliasy(true); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ean-sken:eanSpojeniNacti');}
  eanSpojeniVykresli();
}
function eanSpojeniHledej(v) { _eanSpojeniQ = String(v || ''); eanSpojeniVykresli(); }
function eanSpojeniVykresli() {
  const el = document.getElementById('eanSpojeniSeznam'); if (!el) return;
  const esc = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s);
  const vse = eanSpojeniSeznam(_eanAliasy || {}, ''), l = _eanSpojeniQ ? eanSpojeniSeznam(_eanAliasy || {}, _eanSpojeniQ) : vse;
  const pc = document.getElementById('eanSpojeniPocet'); if (pc) pc.textContent = '(' + vse.length + ')';
  if (!vse.length) { el.innerHTML = 'Zatím žádné spojení – vznikne, když u položky účtenky vyfotíš čárový kód (📷).'; return; }
  if (!l.length) { el.innerHTML = 'Nic nenalezeno.'; return; }
  const max = 300;
  el.innerHTML = l.slice(0, max).map(x => {
    const n = typeof _eanNazevZCache === 'function' ? _eanNazevZCache(x.ean) : '';
    return `<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:6px 0;border-top:1px solid var(--border)">
      <span style="min-width:0;color:var(--text)">🏬 ${esc(x.obchod || '?')} · <b style="font-family:monospace">${esc(x.zkratka.toUpperCase())}</b>${n ? `<br><span style="color:#a8aec8;font-size:.72rem">${esc(n)}</span>` : ''}</span>
      <span style="flex-shrink:0;text-align:right;cursor:pointer;color:#60a5fa" onclick="if(typeof mapaKartaEan==='function')mapaKartaEan('${esc(x.ean)}')" title="Otevřít kartu výrobku">${esc(x.ean)}${x.kdy ? `<br><span style="color:#8b93ad;font-size:.68rem">${new Date(x.kdy).toLocaleDateString('cs-CZ')}</span>` : ''}</span></div>`;
  }).join('') + (l.length > max ? `<div style="padding-top:6px">… a dalších ${l.length - max} – upřesni hledání.</div>` : '');
}
Object.assign(window, { eanSpojeniSeznam, eanSpojeniHTML, eanSpojeniNacti, eanSpojeniHledej, eanSpojeniVykresli });
