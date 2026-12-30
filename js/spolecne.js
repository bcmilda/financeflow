// FinanceFlow · v13.30 · spolecne.js · 2026-12-29
//  SPOLEČNÉ FUNKCE (dřív v administračním modulu admin.js)
// ══════════════════════════════════════════════════════
//  v13.15 (audit S30 A13, TODO-422): admin.js (1,2 MB, z toho 0,75 MB VERZE_LOG) stahoval každý uživatel,
//  přitom obsahoval i běžné funkce. Sem se přesunulo všechno, co potřebuje každý:
//   · kdo je admin (isAdmin, checkAdminNav) a líné načtení admin.js (ffNactiAdmin)
//   · pravidla klíčových slov pro COICOP (syncKwOverrides)
//   · 🌍 Komunita (publishCommunityStats, renderKomunita …)
//   · 🏷️ tagy a stránka Tagy, rozšířený filtr transakcí
//   · OECD ekvivalent domácnosti, kompletnost COICOP dat
//   · ✂️ rozdělení platby (split)
//  admin.js se teď načítá jen adminovi (po přihlášení) a ostatním až při otevření
//  O aplikaci → Poznámky k vydání (VERZE_LOG). Adresu s ?v= hashem drží <meta name="ff-admin-src"> v app.html.
// ══════════════════════════════════════════════════════
const ADMIN_UIDS = ['LNEC8VNB2QPwIv6WWQ9lqgR4O5v1'];

function isAdmin() {
  const user = window._currentUser;
  if(!user || user.isAnonymous) return false;
  return ADMIN_UIDS.includes(user.uid);
}

function checkAdminNav() {
  const admin = isAdmin();
  const navItem = document.getElementById('adminNavItem');
  if(navItem) navItem.style.display = admin ? 'block' : 'none';
  // S16 (TODO-174): Deník – predikce vs. skutečnost · v12.52 (Milan: „Deník není jen pro admina, ale pro všechny“)
  const denikNav = document.getElementById('denikNavItem');
  if(denikNav) denikNav.style.display = 'block';
  // S12.1q: Import z banky (SMS/push parsing) je BETA – zatím jen admin
  const smsNav = document.getElementById('smsImportNavItem');
  if(smsNav) smsNav.style.display = admin ? 'block' : 'none';
  // S17 (Milan): Souhrn výdajů skryt pro uživatele (obsažen v Měsíčním reportu) – jen admin
  const betaNav = document.getElementById('betaNavGroup');
  if(betaNav) betaNav.style.display = admin ? 'block' : 'none';
  //  v13.15 (A13): admin si administrační modul stáhne hned po přihlášení (na pozadí)
  if (admin) ffNactiAdmin().catch(() => {});
}

//  v13.15 (A13): líné načtení admin.js – jednou, sdílený slib. Při chybě sítě jde zkusit znovu.
let _ffAdminSlib = null;
function ffNactiAdmin() {
  if (typeof renderAdmin === 'function' && typeof VERZE_LOG !== 'undefined') return Promise.resolve(true);
  if (_ffAdminSlib) return _ffAdminSlib;
  const meta = document.querySelector('meta[name="ff-admin-src"]');
  const src = (meta && meta.getAttribute('content')) || 'js/admin.js';
  _ffAdminSlib = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = src;
    sc.onload = () => res(true);
    sc.onerror = () => { _ffAdminSlib = null; sc.remove(); rej(new Error('admin.js se nenačetl')); };
    document.head.appendChild(sc);
  });
  return _ffAdminSlib;
}

// ══════════════════════════════════════════════════════
//  KLÍČOVÁ SLOVA → COICOP (pravidla od admina, platí pro všechny)
// ══════════════════════════════════════════════════════
// Session 10: naplní globální cache keyword_overrides pro mapToCOICOP (bez UI).
async function syncKwOverrides(){
  try{
    const snap = await _get(_ref(_db, 'keyword_overrides'));
    const data = snap.exists() ? snap.val() : {};
    window._kwOverrides = {};
    Object.entries(data).forEach(([kw,o])=>{ window._kwOverrides[kw]= (o&&typeof o==='object')?o:{coicopId:o}; });
    return window._kwOverrides;
  }catch(e){ console.warn('syncKwOverrides',e); return window._kwOverrides||{}; }
}


// ══════════════════════════════════════════════════════
//  KOMUNITNÍ PŘEHLED
// ══════════════════════════════════════════════════════
const COMMUNITY_MONTH_KEY = (month, year) => {
  // Pokud zadán měsíc/rok, použij je; jinak aktuální
  const m = (month !== undefined) ? month : (typeof S !== 'undefined' ? S.curMonth : new Date().getMonth());
  const y = (year !== undefined) ? year : (typeof S !== 'undefined' ? S.curYear : new Date().getFullYear());
  return `${y}-${String(m+1).padStart(2,'0')}`;
};

async function publishCommunityStats(D) {
  // FIX-278 (S20): SOUHLAS SE SDÍLENÍM.
  //   Dřív tu stálo:
  //       const optOut = document.getElementById('settingCommunity');
  //       if(optOut && !optOut.checked) return;
  //   Jenže element 'settingCommunity' NIKDY NEEXISTOVAL – nebyl v app.html ani
  //   v Nastavení, byl to jediný výskyt toho id v celém projektu. getElementById
  //   proto vždy vracelo null, podmínka `optOut && …` byla vždy nepravdivá a
  //   funkce se NIKDY nezastavila: příjem, výdaje po COICOP a míra úspor se
  //   odesílaly při každém uložení, všem, bez možnosti to vypnout.
  //   Souhlas se teď čte z ULOŽENÉHO nastavení, ne z DOM (ten na jiné stránce
  //   ani neexistuje). Chybějící hodnota = NESOUHLAS (SKILL 31: absence dat
  //   není souhlas), takže se nepublikuje, dokud to uživatel výslovně nezapne.
  if (typeof _settings === 'undefined' || !_settings || _settings.community !== true) return;
  if(!window._currentUser || window._currentUser.isAnonymous) return;

  const txs = getTx(S.curMonth, S.curYear, D);
  const baseIncome = computeBaseIncome(D);
  if(!baseIncome || txs.length < 3) return; // nedostatek dat

  const monthKey = COMMUNITY_MONTH_KEY();
  // FIX-307 (S21): publikuje se pod PSEUDONYMEM, ne pod uid. Vazba pseudonym→uid
  //   žije jen v users/{uid}/communityId, kam nikdo jiný nevidí.
  const pid = (typeof getCommunityId === 'function') ? await getCommunityId() : null;
  if (!pid) return;

  // Spočítej výdaje dle COICOP oddílů
  // S17.14 (FIX-213, Milan): DŘÍV se posílaly NÁZVY KATEGORIÍ ("Jídlo & Pití"), zatímco čtecí
  // strana očekává COICOP ID (1–13) → mapování na oficiální názvy selhávalo a v přehledu se
  // objevovalo "COICOP Jídlo & Pití". Zároveň se sčítalo bez txCZK a bez vyloučení přesunů/
  // splitů (stejná třída chyby jako FIX-212), takže cizí měny i přesuny nadhodnocovaly komunitu.
  const catStats = {};
  txs.filter(t => t.type==='expense' && !t.splitParent && !t.isBalancing &&
                  !(typeof isTransferTx==='function' && isTransferTx(t)))
     .forEach(t => {
       const cid = (typeof mapToCOICOP==='function') ? (mapToCOICOP(t)||{}).coicopId : null;
       if(cid==null) return;
       const amt = (typeof txCZK==='function') ? txCZK(t, D) : (t.amount||t.amt||0);
       catStats[cid] = Math.round((catStats[cid]||0) + amt);
     });

  const totalExp = expSum(txs);
  const savingRate = baseIncome > 0 ? Math.round((baseIncome-totalExp)/baseIncome*100) : 0;

  try {
    // Ulož příspěvek uživatele (přepíše předchozí – žádná duplikace)
    // S20 (TODO-235): po zápisu vlastních dat požádáme worker o přepočet agregátu.
    //   Bez toho by se číslo v Komunitním přehledu nehnulo, dokud ho nespustí
    //   někdo jiný. Worker si drží vlastní throttle (10 min), takže to nevadí volání
    //   po každém uložení. Side-effect ve vlastním try/catch – když worker nejede,
    //   vlastní zápis se tím nesmí shodit.
    const _requestAgg = async () => {
      try {
        const tok = window._idTokenCache || (window._currentUser && await window._currentUser.getIdToken());
        if (!tok) return;
        await fetch('https://misty-limit-0523.bc-milda.workers.dev/community-agg', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok },
          body: JSON.stringify({ month: monthKey })
        });
      } catch (e) { console.warn('[community] agregace:', e); }
    };
    //  S28 (v12.38, audit bod 16, Milan: „velikost domácnosti aplikace zná – máme to v nastavení“): spolu s výdaji
    //  se posílá OECD ekvivalent domácnosti (Nastavení → Složení domácnosti), worker z něj počítá průměr na
    //  spotřební jednotku a každý ho vidí přepočtený na SVOU domácnost. Jen číslo 1–10, žádné jméno ani věk.
    const _eq = (typeof calcOECD === 'function') ? calcOECD(_settings?.household_adults||2, _settings?.household_ch013||0, _settings?.household_ch14||0) : null;
    await _set(_ref(_db, `community/${monthKey}/users/${pid}`), Object.assign({
      cats: catStats,
      income: Math.round(baseIncome),
      totalExp: Math.round(totalExp),
      savingRate,
      updatedAt: Date.now()
    }, (_eq >= 1 && _eq <= 10) ? { eq: _eq } : {}));
    // FIX-307: odstranit starý záznam klíčovaný uid, pokud po migraci zbyl
    if (typeof dropLegacyCommunityRecord === 'function') await dropLegacyCommunityRecord(monthKey);
    await _requestAgg();   // S20 (TODO-235): přepočet agregátu na serveru
  } catch(e) {
    console.log('Community publish skipped:', e.message);
  }
}

// Session 10: režim srovnání s ČSÚ – 'osoba' (Kč/os/měs) nebo 'domacnost' (× OECD ekvivalent)
let _csuMode = 'domacnost';
function setCsuMode(m){ _csuMode = m; if(typeof renderKomunita==='function') renderKomunita(); }
//  v12.54: období karty „Jak utrácíš proti průměru“ – 'rok' = průměr dokončených měsíců (výchozí), 'mesic' = vybraný měsíc
let _csuObdobi = (() => { try { return localStorage.getItem('ff_csuObdobi') === 'mesic' ? 'mesic' : 'rok'; } catch(e) { return 'rok'; } })();
function setCsuObdobi(o){ _csuObdobi = (o === 'mesic') ? 'mesic' : 'rok'; try { localStorage.setItem('ff_csuObdobi', _csuObdobi); } catch(e) {} if(typeof renderKomunita==='function') renderKomunita(); }
// rozklikávání oddílů v ČSÚ tabulce (zobrazení skupin 2. úrovně)
const _csuExpanded = new Set();
const _csuExpGroup = new Set(); // Session 10: rozbalené skupiny (3. úroveň – třídy)
function csuToggleDiv(id){ id=parseInt(id); if(_csuExpanded.has(id))_csuExpanded.delete(id); else _csuExpanded.add(id); if(typeof renderKomunita==='function') renderKomunita(); }
function csuToggleGroup(code){ if(_csuExpGroup.has(code))_csuExpGroup.delete(code); else _csuExpGroup.add(code); if(typeof renderKomunita==='function') renderKomunita(); }
// Session 10: přejdi do Nastavení a odscrolluj přímo na Složení domácnosti + zvýrazni.
function goToHouseholdSettings(){
  if(typeof showPage==='function') showPage('nastaveni');
  setTimeout(()=>{
    const el=document.getElementById('settingsHousehold');
    if(el){
      el.scrollIntoView({behavior:'smooth', block:'center'});
      el.style.transition='box-shadow .3s';
      el.style.boxShadow='0 0 0 2px var(--income)';
      setTimeout(()=>{ el.style.boxShadow=''; }, 1800);
    }
  }, 250);
}
// Session 10: přejdi na funkční stránku Sdílení & Partneři.
function goToSharing(){
  if(typeof showPage==='function') showPage('sdileni');
}

async function renderKomunita() {
  const el = document.getElementById('komunitaContent'); if(!el) return;

  // Throttle – zabrání blikání při rychlém přepínání měsíce
  clearTimeout(window._komunitaThrottle);
  window._komunitaThrottle = setTimeout(async () => {
    await _renderKomunitaImpl(el);
  }, 120);
}

async function _renderKomunitaImpl(el) {
  // FIX-278 (S20): sdílení je nově vypnuté, dokud ho uživatel nezapne. Karta
  //   to musí ŘÍCT – prázdné srovnání bez vysvětlení vypadá jako rozbitá appka
  //   (FIX-214). Zapnout jde rovnou odsud, ať uživatel nehledá v Nastavení.
  if (typeof _settings === 'undefined' || !_settings || _settings.community !== true) {
    window._komunitaLoaded = true;
    el.innerHTML = `<div class="card"><div class="card-body">
      <div class="empty" style="padding:32px">
        <div class="ei">🌍</div>
        <div class="et">Srovnání s ostatními je vypnuté</div>
        <div style="font-size:.84rem;color:var(--text2);max-width:460px;margin:10px auto 0;line-height:1.6">
          Komunitní přehled porovnává tvoje výdaje s ostatními uživateli. Aby to šlo,
          musí se odesílat <strong>měsíční příjem, celkové výdaje, míra úspor a rozpad
          výdajů po skupinách COICOP</strong> — ne jednotlivé transakce, názvy obchodů
          ani účtenky.
        </div>
        <div style="margin-top:14px">
          <button class="btn btn-accent btn-sm" onclick="setCommunityShare(true).then(()=>renderKomunita())">
            Zapnout sdílení a zobrazit srovnání
          </button>
        </div>
        <div style="font-size:.74rem;color:var(--text3);margin-top:10px">
          Kdykoli vypneš v Nastavení → Data &amp; Soukromí. Odeslané údaje se pak smažou.
        </div>
      </div>
    </div></div>`;
    return;
  }

  // Session 10: loading placeholder jen při prvním načtení (jinak blikání při
  // přepínání osoba/domácnost nebo rozbalování oddílů).
  if(!window._komunitaLoaded){
    el.innerHTML = `<div class="card"><div class="card-body"><div class="empty"><div class="et">⏳ Načítám data...</div></div></div></div>`;
  }

  // ── ČSÚ data 2024 – průměry na domácnost/měsíc ──
  // Zdroj: ČSÚ Statistika rodinných účtů 2024, srovnejto.cz
  // Hodnoty jsou přepočteny na průměrnou domácnost (2,4 osoby)
  const CSU = {
    year: 2024,
    avgIncome: 52800,   // průměrný čistý příjem domácnosti/měs
    avgExp: 44200,      // průměrné výdaje domácnosti/měs
    savingRate: 16,     // průměrná míra úspor %
    cats: [
      {name:'🏠 Bydlení & energie',  avg: 12900, note:'nájem/hypotéka, energie, voda'},
      {name:'🛒 Potraviny & nápoje', avg: 8000,  note:'domácí příprava jídla'},
      {name:'🚗 Doprava',            avg: 4500,  note:'auto, MHD, pohonné hmoty'},
      {name:'🍽️ Restaurace & kavárny',avg: 2400, note:'stravování mimo domov'},
      {name:'🎭 Rekreace & kultura', avg: 2800,  note:'dovolená, sport, zábava'},
      {name:'👗 Oblečení & obuv',    avg: 1800,  note:'móda a doplňky'},
      {name:'💊 Zdraví & léky',      avg: 1400,  note:'léky, lékaři, hygiena'},
      {name:'📱 Komunikace',         avg: 1100,  note:'telefon, internet, TV'},
      {name:'🎓 Vzdělávání',         avg: 600,   note:'kurzy, literatura, školné'},
      {name:'🛡️ Pojištění',          avg: 2200,  note:'životní, majetkové, autopojištění'},
    ]
  };

  const D = getData();
  const myTxs = getTx(S.curMonth, S.curYear, D);
  // Pouze výdaje (žádné příjmy ani převody)
    // FIX-266 (S19, nahlásil Milan): TVOJE ČÍSLO SE POČÍTALO JINAK NEŽ KOMUNITNÍ.
    //   publishCommunityStats() odesílá součet přes txCZK() a BEZ přesunů a splitů.
    //   Tady se sčítalo `t.amount || t.amt` a přesuny i rozdělené transakce se
    //   započítávaly. Věta „Tvoje výdaje 32 000 · průměr komunity 24 000" tak
    //   srovnávala tvoje nafouknuté číslo s čistým průměrem ostatních – uživatel
    //   vypadal hůř, než ve skutečnosti je. Obě strany musí měřit stejně.
    const myExpTxs = myTxs.filter(t => t.type === 'expense' && !t.isBalancing
                                     && !t.splitParent && !isTransferTx(t));
    const myExp = myExpTxs.reduce((a,t)=>a+Math.abs(txCZK(t,D)),0);
  const myIncome = incSum(myTxs);
  const myBaseIncome = computeBaseIncome(D) || myIncome || 1;
  const mySaving = myBaseIncome > 0 ? Math.round((myBaseIncome - myExp) / myBaseIncome * 100) : 0;

  // Session 10: rodinný souhrn – v režimu Domácnost přičti výdaje sdílených partnerů.
  // partnerData (app.js) drží data partnerů přidaných na stránce „Sdílení & Partneři".
  let familyMemberCount = 1;
  let familyExp = myExp;
  try {
    const pd = (typeof partnerData !== 'undefined') ? partnerData : {};
    Object.values(pd).forEach(p => {
      if(!p || !p.data) return;
      familyMemberCount++;
      const pTxs = getTx(S.curMonth, S.curYear, p.data) || [];
        // FIX-266: totéž pro rodinný souhrn – partnerova data musí měřit stejně
        const pExp = pTxs.filter(t => t.type === 'expense' && !t.isBalancing
                                    && !t.splitParent && !isTransferTx(t))
                         .reduce((a,t)=>a+Math.abs(txCZK(t, p.data)),0);
      familyExp += pExp;
    });
  } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'spolecne:_renderKomunitaImpl');}
  const hasFamily = familyMemberCount > 1;

  // Načti komunitní data z Firebase pro zvolený měsíc
  let communityData = null;
  try {
    const monthKey = COMMUNITY_MONTH_KEY(S.curMonth, S.curYear); // ← zohledňuje zvolený měsíc
    // S20 (TODO-235): Čteme HOTOVÝ AGREGÁT od workeru, ne syrové záznamy.
    //   Uzel community/{měsíc}/users je nově čitelný jen pro vlastníka – dokud
    //   ho četl kdokoli přihlášený, dal se přes uid (které appka sama vybízí
    //   sdílet partnerským odkazem) dohledat cizí příjem.
    //   Agregát nese jen statistiky a počet lidí, žádná uid.
    const aggSnap = await _get(_ref(_db, `community/${monthKey}/aggregate`));
    if (aggSnap.exists() && aggSnap.val() && aggSnap.val().enough !== false) {
      const A = aggSnap.val();
      communityData = {
        count: A.k || 0,
        avgExp: A.expenseMedian || 0,
        avgIncome: A.incomeMedian || 0,
        avgSaving: A.savingRateMedian || 0,
        avgIncomeJ: A.incomeMedianJ || 0, avgExpJ: A.expenseMedianJ || 0,   // v12.49 (K2): na spotřební jednotku
        statLabel: 'medián',
        cats: Object.entries(A.cats || {}).map(([coicopId, o]) => {
          if(!/^\d+$/.test(String(coicopId))) return null;
          const _grp = (window.COICOP_GROUPS_DEF||[]).find(g=>String(g.id)===String(coicopId));
          return {
            cat: _grp ? `${_grp.icon||''} ${_grp.name}` : `COICOP ${coicopId}`,
            coicopId: Number(coicopId),
            avg: o.avg || 0, count: o.n || 0,
            //  v12.38 (audit bod 16): průměr na spotřební jednotku (OECD) – kdo má poslané složení domácnosti
            avgJ: o.avgJ || 0, countJ: o.nJ || 0
          };
        }).filter(Boolean).sort((a,b)=>b.avg-a.avg)
      };
    // S21: stará klientská agregace SMAZÁNA. Byla za přepínačem COMMUNITY_LEGACY_READ=false
    //   od v10.24 a mezitím se z ní stal mrtvý kód i uvnitř: `allUsers` se nikdy neplnilo,
    //   takže i po zapnutí by spočítala samé nuly. Serverová agregace je ověřená v provozu
    //   (Admin → Zdraví → dlaždice „Komunitní agregát") a od FIX-307 jsou záznamy navíc
    //   pseudonymní – klient je číst nesmí ani teoreticky. Ponechat ji by znamenalo držet
    //   v kódu cestu, která vypadá jako záloha, ale žádná není.
    }
  } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'spolecne:_renderKomunitaImpl');}

  window._komunitaLoaded = true; // Session 10: další rendery už bez loading flash
  el.innerHTML = `
    <!-- Header -->
    <div style="background:linear-gradient(135deg,rgba(96,165,250,.08),rgba(74,222,128,.05));border:1px solid rgba(96,165,250,.2);border-radius:var(--radius);padding:16px;margin-bottom:14px;text-align:center">
      <div style="font-size:.72rem;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px">🌍 Komunitní přehled · ${CZ_M[S.curMonth]} ${S.curYear}</div>
      <div style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800">Jak si stojím vs průměr ČR?</div>
      <div style="font-size:.74rem;color:var(--text3);margin-top:4px">Statistiky ČSÚ ${CSU.year} + anonymní data uživatelů FinanceFlow</div>
    </div>

    <!-- Tabs -->
    <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">
      <button class="tx-filt-btn active" id="ktab-coicop" onclick="switchKomunitaTab('coicop',this)">🔢 Já vs. ČSÚ</button>
      <button class="tx-filt-btn" id="ktab-app" onclick="switchKomunitaTab('app',this)">👥 Já vs. komunita ${communityData?'('+communityData.count+')':''}</button>
    </div>

    <!-- TAB: COICOP přehled (nový, přesný) -->
    <div id="ktab-coicop-content">
      ${(() => {
        //  v12.54: proti ČSÚ (roční průměr na měsíc) stojí tvůj průměr za dokončené měsíce; přepínačem jde vybraný měsíc
        const V = (typeof komunitaMojeVydaje === 'function')
          ? komunitaMojeVydaje(D, _csuObdobi, S.curMonth, S.curYear)
          : Object.assign(computeCoicopAggregates(myTxs, D), { obdobi:'mesic', n:1, mesice:[{m:S.curMonth,y:S.curYear}], exp:myExp, probiha:false });
        const myCats = V.cats, unassigned = V.unassigned;
        const totalAssigned = Object.values(myCats).reduce((a,v)=>a+v,0);
        const totalExp = Math.round(totalAssigned + unassigned);
        const vExp = V.exp;                                   // moje výdaje za zvolené období (měsíc / průměr)
        const vSaving = myBaseIncome > 0 ? Math.round((myBaseIncome - vExp) / myBaseIncome * 100) : 0;
        //  rodina: partneři stejným obdobím jako já
        let vFamilyExp = vExp;
        try { Object.values((typeof partnerData !== 'undefined') ? partnerData : {}).forEach(p => { if (p && p.data && typeof komunitaMojeVydaje === 'function') vFamilyExp += komunitaMojeVydaje(p.data, V.obdobi, S.curMonth, S.curYear).exp; }); } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'spolecne:_renderKomunitaImpl');}
        const _mr = x => `${x.m + 1}/${x.y}`;
        const obdobiLabel = V.obdobi === 'rok'
          ? `tvůj průměr za ${V.n} ${V.n === 1 ? 'dokončený měsíc' : (V.n < 5 ? 'dokončené měsíce' : 'dokončených měsíců')} (${V.n > 1 ? _mr(V.mesice[V.n - 1]) + ' – ' : ''}${_mr(V.mesice[0])})`
          : `jen ${CZ_M[S.curMonth].toLowerCase()} ${S.curYear}${V.probiha ? ' · ⏳ měsíc probíhá' : ''}`;
        const probihaTxt = V.probiha ? ' <span class="kom-probiha" style="color:#fbbf24;font-weight:700">⏳ probíhá</span>' : '';
        const groups = COICOP_GROUPS_DEF||[];
        // Session 10: OECD ekvivalent domácnosti z nastavení (2 dosp = 1,5 atd.)
        const oecd = (typeof calcOECD==='function')
          ? calcOECD(_settings?.household_adults||2, _settings?.household_ch013||0, _settings?.household_ch14||0)
          : 1.5;
        // csuRef(g): referenční ČSÚ částka dle režimu osoba/domácnost
        const csuRef = g => _csuMode==='osoba' ? (g.avg_osoba||0) : Math.round((g.avg_osoba||0)*oecd);

        if(totalExp <= 0) return `<div class="card"><div class="card-body"><div class="empty"><div class="et">Žádné výdaje v ${CZ_M[S.curMonth]} ${S.curYear}</div></div></div></div>`;

        const rows = groups.map(g => {
          const myAmt = Math.round(myCats[g.id]||0);
          const csuAmt = csuRef(g);
          const diff = myAmt > 0 ? myAmt - csuAmt : null;
          const diffPct = diff !== null && csuAmt > 0 ? Math.round(diff/csuAmt*100) : null;
          const maxVal = Math.max(csuAmt, myAmt, 1);
          const myPct = totalExp > 0 ? Math.round(myAmt/totalExp*100) : 0;
          return `<div style="padding:10px 0;border-bottom:1px solid var(--border)">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:${g.color};color:#000;font-size:.66rem;font-weight:800;flex-shrink:0">${g.id}</span>
              <span style="font-size:.82rem;font-weight:600;flex:1">${g.icon} ${g.name}</span>
              <span style="font-size:.68rem;color:#a8aec8">${myPct}% výdajů</span>
              ${diffPct!==null?`<span style="font-size:.76rem;font-weight:700;color:${diff>0?'var(--expense)':'var(--income)'}">${diff>0?'+':''}${diffPct}%</span>`:''}
            </div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
              <span style="font-size:.64rem;color:#a8aec8;width:74px;flex-shrink:0">ČSÚ průměr</span>
              <div style="flex:1;height:6px;background:var(--surface3);border-radius:3px;overflow:hidden">
                <div style="height:100%;width:${Math.round(csuAmt/maxVal*100)}%;background:var(--bank);border-radius:3px"></div>
              </div>
              <span style="font-size:.68rem;color:#a8aec8;width:64px;flex-shrink:0;text-align:right">${fmt(csuAmt)} Kč</span>
            </div>
            ${(()=>{ // S17.14 (Milan): třetí bar KOMUNITA – průměr uživatelů FinanceFlow (anonymně)
              const _c = (communityData && Array.isArray(communityData.cats))
                ? communityData.cats.find(x=>Number(x.coicopId)===Number(g.id)) : null;
              if(!_c || !(_c.avg>0)) return '';
              //  v12.38 (audit bod 16): na osobu = průměr na spotřební jednotku, domácnost = × tvůj OECD ekvivalent
              const _kv = _c.avgJ > 0 ? Math.round(_csuMode==='osoba' ? _c.avgJ : _c.avgJ*oecd) : _c.avg;
              return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:3px" title="Průměr lidí, kteří za to utrácejí · ${_c.count} z ${communityData.count}${_c.avgJ>0?' · přepočteno na složení domácnosti (OECD)':''}">
                <span style="font-size:.64rem;color:#a8aec8;width:74px;flex-shrink:0">👥 Komunita</span>
                <div style="flex:1;height:6px;background:var(--surface3);border-radius:3px;overflow:hidden">
                  <div style="height:100%;width:${Math.round(Math.min(_kv/maxVal,1)*100)}%;background:#8b7cf6;border-radius:3px"></div>
                </div>
                <span style="font-size:.68rem;color:#b9aefc;width:64px;flex-shrink:0;text-align:right">${fmt(_kv)} Kč</span>
              </div>
              <div style="font-size:.6rem;color:#8b93ad;margin:-1px 0 3px 80px">průměr lidí, kteří za to utrácejí · ${_c.count} z ${communityData.count}</div>`;
            })()}
            ${myAmt>0?`<div style="display:flex;align-items:center;gap:6px">
              <span style="font-size:.64rem;color:#a8aec8;width:74px;flex-shrink:0">Vy</span>
              <div style="flex:1;height:6px;background:var(--surface3);border-radius:3px;overflow:hidden">
                <div style="height:100%;width:${Math.round(myAmt/maxVal*100)}%;background:${g.color};border-radius:3px"></div>
              </div>
              <span style="font-size:.72rem;font-weight:700;color:${diff&&diff>0?'var(--expense)':g.color};width:64px;flex-shrink:0;text-align:right">${fmt(myAmt)} Kč</span>
            </div>`:'<div style="font-size:.68rem;color:#a8aec8;padding-left:80px">žádné výdaje</div>'}
          </div>`;
        }).join('');

        const unassignedPct = totalExp > 0 ? Math.round(unassigned/totalExp*100) : 0;

        const csuTotal = groups.reduce((a,g)=>a+csuRef(g),0);
        const modeLabel = _csuMode==='osoba' ? 'na osobu / měsíc' : `domácnost / měsíc (OECD ${oecd.toFixed(2).replace('.',',')}×)`;
        return `<div class="card" style="margin-bottom:12px">
          <div class="card-header" style="flex-wrap:wrap;row-gap:3px">
            <span class="card-title">🇨🇿 Jak utrácíš proti průměru</span>
            <span class="kom-podtitulek" style="flex-basis:100%;font-size:.7rem;color:#a8aec8;line-height:1.45">${obdobiLabel} · ${modeLabel}</span>
          </div>
          <div class="card-body">
            <!-- v12.54: období – průměr dokončených měsíců (srovnatelné s ročním průměrem ČSÚ) × jen vybraný měsíc -->
            <div style="display:flex;gap:3px;background:var(--surface2);border-radius:9px;padding:3px;margin-bottom:6px">
              <button class="tx-filt-btn" onclick="setCsuObdobi('rok')" style="flex:1;${V.obdobi==='rok'?'background:var(--income-bg);color:var(--income);font-weight:700':''}">📆 Průměr 12 měsíců</button>
              <button class="tx-filt-btn" onclick="setCsuObdobi('mesic')" style="flex:1;${V.obdobi==='mesic'?'background:var(--income-bg);color:var(--income);font-weight:700':''}">📅 ${CZ_M[S.curMonth]} ${S.curYear}</button>
            </div>
            <div style="font-size:.7rem;color:var(--text3);margin-bottom:8px;line-height:1.5;padding:0 2px">
              ${V.obdobi==='rok'
                ? 'ČSÚ uvádí <strong>roční průměr přepočtený na měsíc</strong>. Proto proti němu stojí tvůj měsíční průměr ze všech transakcí za dokončené měsíce – jeden měsíc (natož rozběhnutý) by srovnání zkreslil.'
                : (V.bezHistorie ? 'Zatím nemáš žádný dokončený měsíc s výdaji, proto vidíš jen vybraný měsíc. ' : '') + (V.probiha ? '⏳ <strong>Měsíc ještě probíhá</strong> – výdaje jsou jen za jeho část, průměr ČSÚ je za celý měsíc. Čísla „méně než průměr“ a úspory ber s rezervou.' : 'Jeden vybraný měsíc proti ročnímu průměru ČSÚ – velká jednorázová platba ho může vychýlit.')}
            </div>
            <!-- Session 10: přepínač osoba/domácnost -->
            <div style="display:flex;gap:3px;background:var(--surface2);border-radius:9px;padding:3px;margin-bottom:8px">
              <button class="tx-filt-btn" onclick="setCsuMode('osoba')" style="flex:1;${_csuMode==='osoba'?'background:var(--income-bg);color:var(--income);font-weight:700':''}">👤 Já (osoba)</button>
              <button class="tx-filt-btn" onclick="setCsuMode('domacnost')" style="flex:1;${_csuMode==='domacnost'?'background:var(--income-bg);color:var(--income);font-weight:700':''}">🏠 Domácnost</button>
            </div>
            <div style="font-size:.72rem;color:var(--text3);margin-bottom:8px;line-height:1.5;padding:0 2px">
              ${_csuMode==='osoba'
                ? '👤 <strong>Já (osoba)</strong>: porovnání tvých výdajů s průměrem ČSÚ na <strong>1 osobu</strong>. Vyber, pokud aplikaci používáš sám/sama.'
                : hasFamily
                  ? `🏠 <strong>Domácnost (rodinný souhrn)</strong>: sečteny výdaje <strong>${familyMemberCount} členů</strong> (ty + sdílení partneři) a porovnány s ČSÚ přepočtem na složení tvé domácnosti (OECD <strong>${oecd.toFixed(2).replace('.',',')}×</strong>).`
                  : `🏠 <strong>Domácnost</strong>: ČSÚ průměr přepočtený na složení tvé domácnosti (OECD ekvivalent <strong>${oecd.toFixed(2).replace('.',',')}×</strong>). Přidej partnera na stránce <strong>Sdílení &amp; Partneři</strong> a jeho výdaje se připočtou do rodinného souhrnu.`}
            </div>
            <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
              <button class="tx-filt-btn" onclick="goToHouseholdSettings()" style="font-size:.72rem">⚙️ Nastavení složení domácnosti →</button>
              <button class="tx-filt-btn" onclick="goToSharing()" style="font-size:.72rem">👥 Sdílení &amp; partneři →</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px">
              <div style="background:var(--surface2);border-radius:8px;padding:10px 6px;text-align:center;border:1px solid var(--border);container-type:inline-size">
                <div style="font-family:Syne;font-weight:800;color:var(--expense);${ffCisloStyl(fmt(_csuMode==='domacnost'&&hasFamily?Math.round(vFamilyExp):totalExp)+' Kč', 1.1)}">${fmt(_csuMode==='domacnost'&&hasFamily?Math.round(vFamilyExp):totalExp)} Kč</div>
                <div style="font-size:.68rem;color:#a8aec8">${_csuMode==='domacnost'&&hasFamily?`Výdaje rodiny (${familyMemberCount})`:'Moje výdaje'}${V.obdobi==='rok'?' · Ø měsíc':''}${probihaTxt}</div>
              </div>
              <div style="background:var(--surface2);border-radius:8px;padding:10px 6px;text-align:center;border:1px solid var(--border);container-type:inline-size">
                <div style="font-family:Syne;font-weight:800;color:var(--bank);${ffCisloStyl(fmt(csuTotal)+' Kč', 1.1)}">${fmt(csuTotal)} Kč</div>
                <div style="font-size:.68rem;color:#a8aec8">ČSÚ ${_csuMode==='osoba'?'osoba':'domácnost'}</div>
              </div>
              <div style="background:var(--surface2);border-radius:8px;padding:10px;text-align:center;border:1px solid var(--border)">
                <div style="font-family:Syne;font-size:1.1rem;font-weight:800;color:${unassignedPct>20?'var(--expense)':'var(--text)'}">${unassignedPct}%</div>
                <div style="font-size:.68rem;color:#a8aec8">Nezařazeno</div>
              </div>
            </div>
            <!-- Klíčové metriky ČR (sjednoceno s horní řadou: text na střed, stejný font) -->
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px" class="csu-cr-grid">
              <div style="background:var(--surface2);border-radius:8px;padding:10px;text-align:center;border:1px solid var(--border)">
                <div style="font-size:.68rem;color:#a8aec8;margin-bottom:4px">Průměrný příjem domácnosti ČR</div>
                <div style="font-family:Syne;font-size:1.1rem;font-weight:800;color:var(--income)">${fmt(CSU.avgIncome)} Kč</div>
                <div style="font-size:.66rem;margin-top:3px;color:${myBaseIncome>CSU.avgIncome?'var(--income)':'var(--expense)'}">
                  Vy: ${fmt(Math.round(myBaseIncome))} Kč ${myBaseIncome>CSU.avgIncome?'↑ nad':'↓ pod'} průměrem
                </div>
              </div>
              <div style="background:var(--surface2);border-radius:8px;padding:10px;text-align:center;border:1px solid var(--border)">
                <div style="font-size:.68rem;color:#a8aec8;margin-bottom:4px">Průměrné výdaje domácnosti ČR</div>
                <div style="font-family:Syne;font-size:1.1rem;font-weight:800;color:var(--expense)">${fmt(CSU.avgExp)} Kč</div>
                <div style="font-size:.66rem;margin-top:3px;color:${V.probiha?'#a8aec8':(vExp<CSU.avgExp?'var(--income)':'var(--expense)')}">
                  Vy: ${fmt(Math.round(vExp))} Kč ${V.probiha?'':(vExp<CSU.avgExp?'✅ méně':'⚠️ více')}${probihaTxt}
                </div>
              </div>
              <div style="background:var(--surface2);border-radius:8px;padding:10px;text-align:center;border:1px solid var(--border)">
                <div style="font-size:.68rem;color:#a8aec8;margin-bottom:4px">Průměrné úspory ČR</div>
                <div style="font-family:Syne;font-size:1.1rem;font-weight:800;color:var(--bank)">${CSU.savingRate}%</div>
                <div style="font-size:.66rem;margin-top:3px;color:${V.probiha?'#a8aec8':(vSaving>CSU.savingRate?'var(--income)':'var(--expense)')}">
                  Vy: ${vSaving}% ${V.probiha?'':(vSaving>CSU.savingRate?'↑ nad':'↓ pod')+' průměrem'}${probihaTxt}
                </div>
              </div>
            </div>
            ${unassigned > 0 ? `<div style="padding:6px 10px;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.25);border-radius:8px;font-size:.74rem;color:var(--text2);margin-bottom:10px">
              ⚠️ ${fmt(Math.round(unassigned))} Kč (${unassignedPct}%) nemá přiřazené COICOP číslo. Rozbal řádek a vyber oddíl – uloží se ke kategorii a hned se přepočítá.
              ${typeof coicopChybiHTML === 'function' ? coicopChybiHTML(getData(), (V && V.mesice) || [], (V && V.n) || 1) : ''}
            </div>` : ''}
            ${rows}
          </div>
        </div>`;
      })()}
    </div>

    <!-- TAB: ČSÚ -->
    <div id="ktab-csu-content" style="display:block">
      <!-- Zdroj info -->
      <div style="background:var(--surface2);border-radius:10px;padding:10px 14px;margin-bottom:14px;font-size:.76rem;color:var(--text2);border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <span>📋 Zdroj: <strong>Český statistický úřad</strong> – Statistika rodinných účtů ${CSU.year}</span>
        <a href="https://csu.gov.cz/statistika-rodinnych-uctu" target="_blank" style="font-size:.72rem;color:var(--bank);text-decoration:none">Více na czso.gov.cz →</a>
      </div>

      <!-- Session 10: ČSÚ referenční tabulka – 13 oddílů COICOP, osoba i domácnost/měsíc -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">📊 Průměrné výdaje – ČSÚ ${CSU.year} (13 oddílů COICOP)</span>
          <span style="font-size:.7rem;color:var(--text3)">osoba · domácnost / měsíc</span>
        </div>
        <div class="card-body">
          <div style="overflow-x:auto">
            <table style="border-collapse:collapse;width:100%;font-size:.74rem">
              <thead><tr style="color:var(--text3);text-align:left">
                <th style="padding:6px 8px">Oddíl</th>
                <th style="padding:6px 8px;text-align:right">Osoba/měs</th>
                <th style="padding:6px 8px;text-align:right">Domácnost ČR<br><span style="font-weight:400">(2,4 os)</span></th>
                <th style="padding:6px 8px;text-align:right;color:var(--income)">Tvoje dom.<br><span style="font-weight:400">(OECD ${(() => { const e=(typeof calcOECD==='function')?calcOECD(_settings?.household_adults||2,_settings?.household_ch013||0,_settings?.household_ch14||0):1.5; return e.toFixed(2).replace('.',','); })()}×)</span></th>
                <th style="padding:6px 8px;text-align:right">%</th>
              </tr></thead>
              <tbody>
                ${(() => {
                  const G = COICOP_GROUPS_DEF||[];
                  const oecd2 = (typeof calcOECD==='function')
                    ? calcOECD(_settings?.household_adults||2, _settings?.household_ch013||0, _settings?.household_ch14||0) : 1.5;
                  const totOs = G.reduce((a,g)=>a+(g.avg_osoba||0),0);
                  const _subT = (typeof coicopSubclassTotals==='function') ? coicopSubclassTotals(S.curMonth, S.curYear) : {sub:{},cls:{},code:{}};
                  let html = G.map(g=>{
                    const os=g.avg_osoba||0;
                    const domCR=Math.round(os*2.4);        // průměrná ČR domácnost
                    const domMine=Math.round(os*oecd2);    // tvoje domácnost dle nastavení
                    const subs=g.groups||[];
                    const hasSubs=subs.length>0;
                    const exp=_csuExpanded.has(g.id);
                    let row=`<tr style="border-top:1px solid var(--border)${hasSubs?';cursor:pointer':''}" ${hasSubs?`onclick="csuToggleDiv(${g.id})"`:''}>
                      <td style="padding:6px 8px">${hasSubs?`<span style="display:inline-block;width:12px;color:var(--text3)">${exp?'▾':'▸'}</span>`:'<span style="display:inline-block;width:12px"></span>'}<span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:${g.color};color:#000;font-size:.64rem;font-weight:800;margin:0 6px">${g.id}</span>${g.icon} ${g.name}</td>
                      <td style="padding:6px 8px;text-align:right;font-weight:600">${fmt(os)}</td>
                      <td style="padding:6px 8px;text-align:right;color:var(--text3)">${fmt(domCR)}</td>
                      <td style="padding:6px 8px;text-align:right;color:var(--income);font-weight:600">${fmt(domMine)}</td>
                      <td style="padding:6px 8px;text-align:right;color:var(--text3)">${totOs?Math.round(os/totOs*100):0}%</td>
                    </tr>`;
                    if(exp && hasSubs){
                      row += subs.map(s=>{
                        const code=s.split(' ')[0]; // např. "01.1"
                        const classes=(window.COICOP_CLASSES||{})[code]||[];
                        const hasC=classes.length>0;
                        const gExp=_csuExpGroup.has(code);
                        let grow=`<tr style="background:var(--surface2);font-size:.68rem${hasC?';cursor:pointer':''}" ${hasC?`onclick="csuToggleGroup('${code}')"`:''}>
                          <td style="padding:3px 8px 3px 30px;color:var(--text2)">${hasC?`<span style="display:inline-block;width:10px;color:var(--text3)">${gExp?'▾':'▸'}</span> `:'<span style="display:inline-block;width:10px"></span> '}${s}</td>
                          <td style="padding:3px 8px;text-align:right;color:var(--text3)">—</td>
                          <td style="padding:3px 8px;text-align:right;color:var(--text3)">—</td>
                          <td style="padding:3px 8px;text-align:right;color:var(--income);font-weight:600">${_subT.sub[code]>0?fmt(_subT.sub[code]):'—'}</td>
                          <td style="padding:3px 8px"></td>
                        </tr>`;
                        if(gExp && hasC){
                          grow += classes.map(cl=>`<tr style="background:var(--surface);font-size:.64rem">
                            <td style="padding:2px 8px 2px 52px;color:var(--text3)">${cl}</td>
                            <td style="padding:2px 8px;text-align:right;color:var(--text3)">—</td>
                            <td style="padding:2px 8px;text-align:right;color:var(--text3)">—</td>
                            <td style="padding:2px 8px;text-align:right;color:var(--income);font-weight:600">${_subT.cls[cl.split(' ')[0]]>0?fmt(_subT.cls[cl.split(' ')[0]]):'—'}</td>
                            <td style="padding:2px 8px"></td>
                          </tr>`).join('');
                        }
                        return grow;
                      }).join('');
                    }
                    return row;
                  }).join('');
                  const totDomCR=Math.round(totOs*2.4), totDomMine=Math.round(totOs*oecd2);
                  html += `<tr style="border-top:2px solid var(--border2);font-weight:800">
                    <td style="padding:7px 8px">Celkem</td>
                    <td style="padding:7px 8px;text-align:right">${fmt(totOs)}</td>
                    <td style="padding:7px 8px;text-align:right;color:var(--text3)">${fmt(totDomCR)}</td>
                    <td style="padding:7px 8px;text-align:right;color:var(--income)">${fmt(totDomMine)}</td>
                    <td style="padding:7px 8px;text-align:right">100%</td>
                  </tr>`;
                  return html;
                })()}
              </tbody>
            </table>
          </div>
          <div style="font-size:.7rem;color:var(--text3);padding:8px;background:var(--surface2);border-radius:8px;margin-top:10px;line-height:1.6">
            ℹ️ Klikni na oddíl → rozbalí skupiny (2. úroveň), klikni na skupinu → rozbalí třídy (3. úroveň COICOP). ČSÚ publikuje výdaje <strong>na osobu</strong>.<br>
            <span style="color:var(--income)">Zelené hodnoty</span> u rozbalených skupin/tříd = <strong>tvoje skutečné výdaje</strong> z naúčtovaných položek za tento měsíc (ČSÚ průměry existují jen na úrovni oddílů).<br>
            • <strong>Domácnost ČR (2,4 os)</strong> = osoba × 2,4 (statisticky průměrná česká domácnost).<br>
            • <strong>Tvoje dom.</strong> = osoba × OECD ekvivalent <em>tvé</em> domácnosti z Nastavení (1. dospělý = 1,0; další dospělý = 0,5; dítě 14+ = 0,5; dítě 0–13 = 0,3). Např. 1 dospělý + 3 děti, nebo 2 dospělí, atd. – přepočet se mění podle toho, co zadáš.<br>
            Zdroj: SRÚ ${CSU.year}, czso.gov.cz – hodnoty jsou kalibrovaný odhad.
          </div>
        </div>
      </div>
    </div>

    <!-- TAB: Uživatelé aplikace -->
    <div id="ktab-app-content" style="display:none">
      ${!communityData ? `
        <div style="background:var(--surface2);border-radius:10px;padding:20px;text-align:center;border:1px solid var(--border)">
          <div style="font-size:2rem;margin-bottom:8px">👥</div>
          <div style="font-weight:600;margin-bottom:6px">Zatím žádná komunitní data</div>
          <div style="font-size:.78rem;color:var(--text3)">Data se začnou sbírat jak přibydou uživatelé aplikace. Přispíváte anonymně automaticky.</div>
        </div>` : `
        <div style="background:var(--surface2);border-radius:10px;padding:10px 14px;margin-bottom:14px;font-size:.76rem;color:var(--text2);border:1px solid var(--border)">
          👥 Anonymní data od <strong>${communityData.count} uživatelů</strong> FinanceFlow · ${CZ_M[S.curMonth]} ${S.curYear}
        </div>
        <div class="community-stat-grid">
          ${(()=>{
            //  v12.49 (audit S29 K2): medián příjmu a výdajů přepočtený na TVOU domácnost (medián na spotřební
            //  jednotku × tvůj OECD ekvivalent) – jednotlivec se nesrovnává s rodinou. Starý agregát = jako dřív.
            const _eqM = (typeof calcOECD==='function') ? calcOECD(_settings?.household_adults||2, _settings?.household_ch013||0, _settings?.household_ch14||0) : 1;
            const _j = communityData.avgIncomeJ > 0 && communityData.avgExpJ > 0;
            const _p = _j ? Math.round(communityData.avgIncomeJ * _eqM) : communityData.avgIncome, _v = _j ? Math.round(communityData.avgExpJ * _eqM) : communityData.avgExp;
            const _pod = _j ? '<div style="font-size:.6rem;color:#8b93ad">na tvou domácnost</div>' : '';
            return `<div class="stat-card income"><div class="stat-label">Medián příjmu</div><div class="stat-value up">${fmtB(_p)}</div>${_pod}</div>
          <div class="stat-card expense"><div class="stat-label">Medián výdajů</div><div class="stat-value down">${fmtB(_v)}</div>${_pod}</div>`; })()}
          <div class="stat-card balance"><div class="stat-label">Medián úspor</div><div class="stat-value">${communityData.avgSaving}%</div></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">📊 Výdaje dle kategorie – uživatelé aplikace</span></div>
          <div class="card-body">
            ${(()=>{ const {cats:_myCoicop}=computeCoicopAggregates(myTxs,D);
              //  v12.38 (audit bod 16): průměr přepočtený na TVOU domácnost (spotřební jednotky OECD z Nastavení)
              const _myEq = (typeof calcOECD==='function') ? calcOECD(_settings?.household_adults||2, _settings?.household_ch013||0, _settings?.household_ch14||0) : 1;
              return communityData.cats.slice(0,10).map(({cat,coicopId,avg:_avgRaw,count,avgJ})=>{
              const avg = avgJ > 0 ? Math.round(avgJ * _myEq) : _avgRaw;
              // Tvoje výdaje pro tuto COICOP divizi (stejný základ jako komunita)
              const myAmt=Math.round(_myCoicop[coicopId]||0);
              const diff=myAmt-avg;
              const maxVal=Math.max(avg,myAmt,1);
              // SLOUČENÝ BAR: jeden pruh. Modrá = průměr komunity, zelená = ty.
              // Pokud jsi pod průměrem: zelená část (ty) + modrá dotahuje do průměru. Pokud nad: celá zelená/červená.
              const avgPct=Math.round(avg/maxVal*100);
              const myPct=Math.round(myAmt/maxVal*100);
              const underBar = myAmt>0 && myAmt<=avg;   // jsi pod nebo na průměru
              const overBar  = myAmt>avg;                // jsi nad průměrem
              let barHtml;
              if(myAmt===0){
                // jen průměr komunity (ty nemáš výdaj)
                barHtml=`<div style="height:14px;background:var(--surface3);border-radius:7px;overflow:hidden;position:relative">
                  <div style="position:absolute;left:0;top:0;height:100%;width:${avgPct}%;background:var(--bank);opacity:.55;border-radius:7px"></div>
                </div>`;
              } else if(underBar){
                // zelená (ty) vlevo, modrá dotahuje k průměru
                barHtml=`<div style="height:14px;background:var(--surface3);border-radius:7px;overflow:hidden;position:relative">
                  <div style="position:absolute;left:0;top:0;height:100%;width:${avgPct}%;background:var(--bank);opacity:.45;border-radius:7px"></div>
                  <div style="position:absolute;left:0;top:0;height:100%;width:${myPct}%;background:var(--income);border-radius:7px"></div>
                </div>`;
              } else {
                // nad průměrem: celá zelená do průměru, červená přebytek
                barHtml=`<div style="height:14px;background:var(--surface3);border-radius:7px;overflow:hidden;position:relative">
                  <div style="position:absolute;left:0;top:0;height:100%;width:${myPct}%;background:var(--expense);border-radius:7px"></div>
                  <div style="position:absolute;left:0;top:0;height:100%;width:${avgPct}%;background:var(--bank);opacity:.55;border-radius:7px 0 0 7px"></div>
                </div>`;
              }
              return `<div style="margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:5px">
                  <span style="font-weight:600">${cat}</span>
                  <span style="font-size:.72rem;color:${myAmt>0?(diff>0?'var(--expense)':'var(--income)'):'var(--text3)'}">${myAmt>0?(diff>0?`↑ o ${fmt(Math.abs(diff))} nad`:`↓ o ${fmt(Math.abs(diff))} pod`):'nemáš výdaj'}</span>
                </div>
                ${barHtml}
                <div style="display:flex;justify-content:space-between;font-size:.66rem;margin-top:3px">
                  <span style="color:var(--income)">${myAmt>0?'Vy: '+fmt(myAmt)+' Kč':''}</span>
                  <span style="color:var(--bank)">Průměr: ${fmtB(avg)}</span>
                </div>
                <div style="font-size:.62rem;color:#8b93ad;margin-top:2px">průměr lidí, kteří za to utrácejí · ${count} z ${communityData.count}${avgJ > 0 ? ` · přepočteno na tvou domácnost (OECD ${String(_myEq).replace('.', ',')})` : ''}</div>
              </div>`;
            }).join(''); })()}
          </div>
        </div>`}
    </div>

    <!-- Opt-out info -->
    <div style="text-align:center;font-size:.72rem;color:var(--text3);padding:10px;margin-top:4px">
      Přispíváte anonymními daty · Vypnout lze v <span onclick="openNotifSettings()" style="color:var(--bank);cursor:pointer;text-decoration:underline">Oznámení</span>
    </div>`;
} // konec _renderKomunitaImpl

function switchKomunitaTab(tab, btn) {
  ['coicop','csu','app'].forEach(t=>{
    const c=document.getElementById('ktab-'+t+'-content');
    if(c)c.style.display='none';
  });
  document.querySelectorAll('#ktab-coicop, #ktab-app').forEach(b=>b.classList.remove('active'));
  // Session 10: „ČSÚ tabulka" sloučena do „Já vs. ČSÚ" – při coicop ukážeme i csu-content.
  const coicop=document.getElementById('ktab-coicop-content');
  const csu=document.getElementById('ktab-csu-content');
  const app=document.getElementById('ktab-app-content');
  if(tab==='app'){ if(app)app.style.display='block'; }
  else { if(coicop)coicop.style.display='block'; if(csu)csu.style.display='block'; }
  if(btn)btn.classList.add('active');
}

// ══════════════════════════════════════════════════════
//  TAGY
// ══════════════════════════════════════════════════════
function parseTags(input) {
  //  v12.54 (Milan: „aby bylo možné psát víceslovné tvary“): oddělovač je # , ; nebo nový řádek – mezera je
  //  součást tagu. "#letní dovolená #děti, práce" → ['letní dovolená','děti','práce']. Dřív dělila i mezera.
  const out = [];
  String(input == null ? '' : input).split(/[#,;\n]+/).forEach(x => {
    const t = x.replace(/\s+/g, ' ').trim().toLowerCase();
    if (t.length >= 1 && t.length <= 40 && !out.includes(t)) out.push(t);
  });
  return out;
}

// ══════════════════════════════════════════════════════
//  S22 (nahlásil Milan): TAGY UKAZOVALY NESMYSLNÉ ČÁSTKY
//  Původně se ke KAŽDÉMU tagu přičetla CELÁ částka transakce:
//      tagMap[tag].total += t.amount || t.amt || 0;
//  Jenže tagy chodí z analýzy účtenky – jeden nákup nese Pečivo, Ovoce,
//  Zelenina, Těstoviny, Sladkosti, Drogerie i Koření. Nákup za 995 Kč se
//  tedy započítal SEDMKRÁT v plné výši a stránka tvrdila, že za zeleninu
//  padlo 995 Kč. Součet přes všechny tagy byl násobkem skutečné útraty.
//
//  Nyní: tag z POLOŽEK účtenky bere jen ceny těch položek, které ho nesou.
//  Tag napsaný ručně k celé transakci (#dovolená) bere dál celou částku –
//  tam se opravdu vztahuje na celý výdaj.
//
//  Podíl se počítá na částce transakce, ne na součtu položek: účtenka se
//  může o zaokrouhlení lišit (SOUČET 122,60 · CELKEM 123,00) a transakce je
//  navíc už přepočtená přes txCZK, takže se tím zároveň ošetří cizí měny.
// ══════════════════════════════════════════════════════
//  v12.50 (Milan: „do modrých tagů se promítají zelené štítky z účtenek, bylo by fajn je odlišit“):
//  zelený = DRUH POLOŽKY z účtenky (it.tag), modrý = tag / poznámka k nákupu (ruční, celého nákupu, modrý tag položky).
function tagyDruhyTx(t) {
  //  v12.54: víceslovný druh (Hotová jídla) zůstává vcelku; části rozdělené účtenky mají druhy jen v textu t.tags
  if (typeof txDruhy === 'function') return new Set(txDruhy(t));
  const out = new Set();
  (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(it => { if (it && it.tag) out.add(it.tag); });
  return out;
}
function tagChipHTML(tag, druh, velky, onclick) {
  const e = (typeof escHtml === 'function') ? escHtml(tag) : tag;
  return druh
    ? `<span ${onclick ? `onclick="${onclick}"` : ''} style="background:rgba(74,222,128,.14);color:var(--income);border:1px solid rgba(74,222,128,.4);padding:${velky ? '2px 10px' : '1px 6px'};border-radius:${velky ? 12 : 8}px;font-size:${velky ? '.78rem' : '.68rem'};font-weight:600;${onclick ? 'cursor:pointer;' : ''}white-space:nowrap">🏷️ ${e}</span>`
    : `<span ${onclick ? `onclick="${onclick}"` : ''} style="background:var(--bank);color:white;border:1px solid transparent;padding:${velky ? '2px 10px' : '1px 6px'};border-radius:${velky ? 12 : 8}px;font-size:${velky ? '.78rem' : '.68rem'};font-weight:600;${onclick ? 'cursor:pointer;' : ''}white-space:nowrap">#${e}</span>`;
}
function getAllTags(D) {
  const D2 = D || getData();
  const tagMap = {};
  const kcPol = it => Math.abs((it && it.lineTotal != null) ? it.lineTotal : ((it&&it.price||0)*(it&&it.qty||1)));
  (D2.transactions||[]).forEach(t => {
    const castka = (typeof txCZK==='function') ? Math.abs(txCZK(t, D2))
                                              : Math.abs(t.amount||t.amt||0);
    const polozky = Array.isArray(t.receiptItems) ? t.receiptItems : [];
    const soucetPolozek = polozky.reduce((a,it)=>a + kcPol(it), 0);
    //  v12.42 (Milan: modrý tag položky se počítá „jen částkou té položky, ne celá účtenka“): kromě
    //  zeleného druhu (it.tag) nese položka i modré tagy (it.tagy). Tag ruční / celého nákupu
    //  (pole t.tags, t.tagyNakup) se vztahuje na celou transakci → plná částka.
    const celeTx = new Set([...(Array.isArray(t.tags) ? t.tags : []), ...(Array.isArray(t.tagyNakup) ? t.tagyNakup : [])]);
    const vsechny = [...new Set([...parseTxTags(t), ...(typeof txTagyPolozek === 'function' ? txTagyPolozek(t) : [])])];

    const _dp = it => (typeof ffDruhyPolozky === 'function') ? ffDruhyPolozky(it) : ((it && it.tag) ? [it.tag] : []);
    const druhy = (typeof tagyDruhyTx === 'function') ? tagyDruhyTx(t) : new Set(polozky.flatMap(_dp));   // zelené druhy (v12.54: víceslovné vcelku, i u částí rozdělené účtenky)
    vsechny.forEach(tag => {
      if(!tagMap[tag]) tagMap[tag] = {name:tag, count:0, total:0, txs:[], druhN:0};
      tagMap[tag].count++;
      if(druhy.has(tag)) tagMap[tag].druhN++;      // v12.50: zelený druh položky × modrý tag (poznámka k nákupu)

      let castkaTagu = castka;
      if(!celeTx.has(tag) && polozky.length && soucetPolozek > 0){
        const sTagem = polozky.filter(it => it && (_dp(it).includes(tag) || (Array.isArray(it.tagy) && it.tagy.includes(tag))));
        if(sTagem.length){
          const cast = sTagem.reduce((a,it)=>a + kcPol(it), 0);
          //  Podíl z celku – drží to i při zaokrouhlení a cizí měně.
          castkaTagu = castka * (cast / soucetPolozek);
        }
        //  Tag, který na žádné položce není, přišel od uživatele ručně
        //  a vztahuje se na celou transakci → zůstává plná částka.
      }
      tagMap[tag].total += castkaTagu;
      tagMap[tag].txs.push(t);
    });
  });
  return Object.values(tagMap).sort((a,b) => b.total - a.total);
}

function tagsInputHandler(input) {
  updateTagsPreview();
  showTagsSuggestions(input);
}

function updateTagsPreview() {
  const input = document.getElementById('txTags');
  const preview = document.getElementById('tagsPreview');
  if(!input || !preview) return;
  const tags = parseTags(input.value);
  preview.innerHTML = tags.map(t =>
    `<span style="background:var(--bank);color:white;padding:2px 8px;border-radius:12px;font-size:.72rem;font-weight:600">#${t}</span>`
  ).join('');
}

function showTagsSuggestions(input) {
  const suggest = document.getElementById('tagsSuggest'); if(!suggest) return;
  const val = input.value.split(/[#,;\n]+/).pop().replace(/\s+/g,' ').trim().toLowerCase();   // v12.54: rozepsaný tag může mít víc slov
  if(val.length < 1) { suggest.style.display='none'; return; }
  const allTags = getAllTags();
  const matches = allTags.filter(t => String(t.name).toLowerCase().includes(val)).slice(0,6);
  if(!matches.length) { suggest.style.display='none'; return; }
  suggest.style.display = 'block';
  suggest.innerHTML = matches.map(t =>
    `<div onclick="addTagFromSuggest('${String(t.name).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;')}')"
      style="padding:6px 10px;cursor:pointer;font-size:.8rem;border-bottom:1px solid var(--border)"
      onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">
      <span style="color:var(--bank);font-weight:600">#${t.name}</span>
      <span style="color:var(--text2);font-size:.7rem;margin-left:6px">${t.count}× použito</span>
    </div>`
  ).join('');
}

function addTagFromSuggest(tag) {
  const input = document.getElementById('txTags'); if(!input) return;
  //  v12.54: nahradí poslední rozepsaný tag (od posledního # , ;) – tag může mít víc slov
  const v = input.value;
  const i = Math.max(v.lastIndexOf('#'), v.lastIndexOf(','), v.lastIndexOf(';'));
  const pred = i >= 0 ? v.slice(0, i).replace(/[\s,;#]+$/, '') : '';
  input.value = (pred ? pred + ' ' : '') + '#' + tag + ' #';
  document.getElementById('tagsSuggest').style.display='none';
  updateTagsPreview();
  input.focus();
}

//  v12.63 (Milan: „tagy nelze oddělit čárkou“): čárka se dřív zachytila a nenapsala (preventDefault).
//  Teď se napíše a jen zavře našeptávač; Enter dál jen zavírá našeptávač (neodesílá formulář).
function tagsKeyHandler(e) {
  if(e.key === 'Enter' || e.key === ',') {
    if(e.key === 'Enter') e.preventDefault();
    const sg = document.getElementById('tagsSuggest'); if(sg) sg.style.display='none';
  }
}
//  Tlačítko „＋ další tag“ – kdo na klávesnici nenajde # ani čárku.
function tagsDalsi() {
  const i = document.getElementById('txTags'); if(!i) return;
  const v = i.value.replace(/[\s,;#]+$/, '');
  i.value = v ? v + ', ' : '';
  i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch(e) {}
  if(typeof updateTagsPreview === 'function') updateTagsPreview();
}
window.tagsDalsi = tagsDalsi;

function renderTagy() {
  const el = document.getElementById('tagyContent'); if(!el) return;
  const D = getData();
  const tags = getAllTags(D);

  if(!tags.length) {
    el.innerHTML = `<div class="card"><div class="card-body"><div class="empty">
      <div class="ei">🏷️</div>
      <div class="et">Zatím žádné tagy</div>
      <div style="font-size:.76rem;color:var(--text2);margin-top:8px">
        Přidejte tagy k transakcím (např. #dovolená #děti #práce) pro lepší přehled výdajů.
      </div>
    </div></div></div>`;
    return;
  }

  const totalTagged = tags.reduce((a,t)=>a+t.count,0);

  el.innerHTML = `
    <!-- Přehled -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
      <div class="stat-card bank"><div class="stat-label">Tagů celkem</div><div class="stat-value">${tags.length}</div></div>
      <div class="stat-card income"><div class="stat-label">Označených txn</div><div class="stat-value up">${totalTagged}</div></div>
      <div class="stat-card expense"><div class="stat-label">Top tag</div><div class="stat-value" style="font-size:.9rem">#${tags[0]?.name||'–'}</div></div>
    </div>

    <!-- Seznam tagů -->
    <div class="card" style="margin-bottom:14px">
      <div class="card-header"><span class="card-title">🏷️ Všechny tagy</span></div>
      <div class="card-body" style="padding:8px 14px">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:.72rem;color:var(--text2);margin-bottom:10px">${tagChipHTML('tag', false)} tag nebo poznámka k nákupu ${tagChipHTML('druh', true)} druh položky z účtenky</div>
        ${(()=>{ const maxCastka = Math.max(...tags.map(x=>x.total), 1); return tags.map(tag => {
          //  S22: proužek měří PENÍZE, ne počet transakcí. Dřív stál vedle sebe
          //  údaj o částce a proužek o něčem úplně jiném.
          const pct = Math.round(tag.total / maxCastka * 100);
          return `<div style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <div style="display:flex;align-items:center;gap:8px">
                ${tagChipHTML(tag.name, tag.druhN * 2 > tag.count, true, `filterByTag('${ffJsArg(tag.name)}')`)}
                <span style="font-size:.76rem;color:var(--text2)">${tag.count} transakcí</span>
              </div>
              <span style="font-size:.82rem;font-weight:700;color:var(--expense)">−${fmtB(Math.round(tag.total))}</span>
            </div>
            <div style="height:6px;background:var(--surface3);border-radius:3px;overflow:hidden">
              <div style="height:100%;width:${pct}%;background:${tag.druhN * 2 > tag.count ? 'var(--income)' : 'var(--bank)'};border-radius:3px"></div>
            </div>
          </div>`;
        }).join(''); })()}
      </div>
    </div>

    <!-- Nedávné transakce s tagy -->
    <div class="card">
      <div class="card-header"><span class="card-title">📋 Nedávné označené transakce</span></div>
      <div class="card-body" style="padding:0">
        ${[...new Set(tags.flatMap(t=>t.txs))].sort((a,b)=>b.date?.localeCompare(a.date||'')||0).slice(0,15).map(t => {
          const cat = getCat(t.catId||t.category, D.categories);
          return `<div style="display:flex;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid var(--border)">
            <span style="font-size:1rem">${cat.icon}</span>
            <div style="flex:1">
              <div style="font-size:.84rem;font-weight:600">${t.name||cat.name}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px">
                ${(()=>{ const _dr = tagyDruhyTx(t); return [...new Set([...parseTxTags(t), ...(typeof txTagyPolozek==='function' ? txTagyPolozek(t) : [])])].sort((a,b)=>_dr.has(a)-_dr.has(b)).map(tag=>tagChipHTML(tag, _dr.has(tag))).join(''); })()}
              </div>
            </div>
            <div style="text-align:right">
              <div style="font-weight:700;color:${t.type==='income'?'var(--income)':'var(--expense)'}">${t.type==='income'?'+':'−'}${fmt(t.amount||t.amt||0)} Kč</div>
              <div style="font-size:.7rem;color:var(--text2)">${t.date||''}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

function filterByTag(tag) {
  showPage('transakce', null);
  setTimeout(() => {
    const el = document.getElementById('txTagFilter');
    if(el) el.value = tag;
    // S17.4 (FIX-207, Milan): stránka Tagy agreguje NAPŘÍČ všemi měsíci, ale filtr transakcí
    // bral jen zvolený měsíc → klik na tag často vedl na prázdný seznam. Zapneme „všechny měsíce".
    const allM = document.getElementById('txSearchAllMonths');
    if(allM) allM.checked = true;
    if(el || allM) renderTx();
    // Otevři advanced filter
    const adv = document.getElementById('txAdvFilter');
    if(adv) adv.style.display = 'block';
  }, 100);
}

// ── Rozšířené filtrování transakcí ──
function toggleAdvFilter() {
  const el = document.getElementById('txAdvFilter');
  if(!el) return;
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

function clearTxFilters() {
  ['txCatFilter','txSubFilter','txProjectFilter','txWalletFilter','txPayTypeFilter','txCurFilter'].forEach(id => {
    const el = document.getElementById(id); if(el) el.value = '';
  });
  ['txTagFilter','txSearchFilter','txAmtMin','txAmtMax'].forEach(id => {   // v12.39: i filtr ceny
    const el = document.getElementById(id); if(el) el.value = '';
  });
  //  S27 (v11.86): „Vymazat“ ruší i „Hledat ve všech měsících“ (dřív zůstalo zaškrtnuté)
  const allM = document.getElementById('txSearchAllMonths'); if(allM) allM.checked = false;
  if(typeof setDupFilter === 'function') setDupFilter(false);   // v12.04 (FIX-489): i ⚠️ Podezřelé
  renderTx();
}

// ── OECD spotřební jednotky ──
function calcOECD(adults, ch013, ch14) {
  adults = Math.max(1, parseInt(adults)||1);
  ch013  = parseInt(ch013)||0;
  ch14   = parseInt(ch14)||0;
  // 1. dospělý = 1,0; každý další dospělý = 0,5; dítě 14+ = 0,5; dítě 0-13 = 0,3
  const equiv = 1.0 + (adults-1)*0.5 + ch14*0.5 + ch013*0.3;
  return Math.round(equiv*100)/100;
}

function updateHouseholdEquiv() {
  const adults = parseInt(document.getElementById('settingAdults')?.value)||2;
  const ch013  = parseInt(document.getElementById('settingChildren013')?.value)||0;
  const ch14   = parseInt(document.getElementById('settingChildren14')?.value)||0;
  const equiv  = calcOECD(adults, ch013, ch14);
  const el = document.getElementById('householdEquivVal');
  if(el) el.textContent = equiv.toFixed(2).replace('.',',');
}

// ── Kontrola kompletnosti COICOP dat ──
function calcDataCompleteness(coicopUserTotals, coicopGroups, D) {
  const covered = coicopGroups.filter(g => (coicopUserTotals[g.id]||0) > 0).length;
  const total   = coicopGroups.length;
  const pct     = Math.round(covered/total*100);

  // Detekce chybějících důležitých kategorií
  const missing = [];
  const txs = D.transactions||[];
  const hasIncome = txs.some(t=>t.type==='income');
  const totalMonthly = Object.values(coicopUserTotals).reduce((a,b)=>a+b,0);

  if(hasIncome && !(coicopUserTotals[4]>0)) missing.push('🏠 Bydlení a energie (nájem, elektřina)');
  if(hasIncome && !(coicopUserTotals[1]>0)) missing.push('🛒 Potraviny');
  if(!(coicopUserTotals[7]>0) && txs.some(t=>((t.name||'').toLowerCase().includes('auto')||((t.catId||'').includes('doprava'))))) missing.push('🚗 Doprava');
  if(hasIncome && totalMonthly < 3000)      missing.push('⚠️ Celkové výdaje jsou velmi nízké – pravděpodobně chybí data');

  return {pct, covered, total, missing};
}

// ══════════════════════════════════════════════════════
//  SPLIT TRANSAKCE
// ══════════════════════════════════════════════════════
let _splitTxId = null;
let _splitTotal = 0;

function openSplitModal(txId) {
  const D = getData();
  const tx = (D.transactions||[]).find(t=>t.id==txId);
  if(!tx) return;
  //  v12.41: účtenka se dělí podle kategorií položek – mění se v editoru účtenky
  if(tx.rcptSplit) { if(typeof openReceiptForTx === 'function') openReceiptForTx(txId); return; }
  _splitTxId = txId;
  _splitTotal = Math.round((tx.amount||tx.amt||0)*100)/100;

  const cat = getCat(tx.catId||tx.category, D.categories);
  document.getElementById('splitParentInfo').innerHTML =
    `<span style="font-size:.9rem">${cat.icon}</span> <strong>${tx.name||cat.name}</strong> &nbsp;·&nbsp; <strong style="color:var(--expense)">−${fmtP(_splitTotal)} Kč</strong> &nbsp;·&nbsp; ${tx.date||''}`;

  // Vygeneruj options pro kategorie (jednou, použijeme v každém řádku)
  const catOptions = (D.categories||[])
    .filter(c=>c.type==='expense'||c.type==='both')
    .map(c=>`<option value="${c.id}">${c.icon} ${c.name}</option>`)
    .join('');

  // Předvyplň 2 řádky – první = původní kategorie, druhý = prázdný
  const half = Math.round(_splitTotal/2*100)/100;
  const rest = Math.round((_splitTotal - half)*100)/100;

  //  S28 (v12.34, Milan: „při rozdělení je tam přednastavená kategorie a chybí podkategorie“): první řádek
  //  dostane kategorii I podkategorii rozdělované platby (dřív se nevybrala – ukázala se první v seznamu,
  //  „Nákupy potravin“ u Dárků), druhý stejnou kategorii; u každé části výběr podkategorie.
  _splitParentSub = tx.subcat || '';
  //  v12.41 (Milan: „rozdělenou transakci nemohu editovat!“): už rozdělená platba se otevře s DOSAVADNÍMI
  //  částmi (kategorie, podkategorie, částky) a uložení je nahradí – dřív šlo rozdělení jen smazat po částech.
  const _deti = tx.splitParent && tx.splitId ? (D.transactions||[]).filter(t => t.splitId === tx.splitId && !t.splitParent) : [];
  const _h3 = document.querySelector('#modalSplit h3'), _btn = document.querySelector('#modalSplit .modal-foot .btn-accent');
  if (_h3) _h3.textContent = _deti.length ? '✂️ Upravit rozdělení' : '✂️ Rozdělit transakci';
  if (_btn) _btn.textContent = _deti.length ? '✂️ Uložit rozdělení' : '✂️ Rozdělit';
  if (_deti.length >= 2) {
    document.getElementById('splitItemsList').innerHTML = _deti.map((ch, i) =>
      buildSplitRow(i, ch.catId || ch.category || '', Math.round((ch.amount || ch.amt || 0) * 100) / 100, catOptions, i >= 2, ch.subcat || '',
        typeof temataTx === 'function' ? temataTx(ch, D) : [])).join('');   // v12.82: ⭐ témata části
  } else
  document.getElementById('splitItemsList').innerHTML = `
    ${buildSplitRow(0, tx.catId||tx.category||'', half, catOptions, false, tx.subcat||'', typeof temataTx === 'function' ? temataTx(tx, D) : [])}
    ${buildSplitRow(1, tx.catId||tx.category||'', rest, catOptions, false, '', [])}`;

  splitAttachListeners();
  splitUpdateSum();
  document.getElementById('modalSplit').classList.add('open');
}

let _splitParentSub = '';
//  v12.34: podkategorie části – nabídka z vybrané kategorie (+ vlastní text přes datalist)
function splitSubOptions(catId, sel) {
  const c = (getData().categories || []).find(x => x.id === catId);
  const subs = (c && c.subs) || [];
  const e = v => (typeof escHtml === 'function' ? escHtml(String(v)) : String(v));
  return `<option value="">– podkategorie –</option>` + subs.map(x => `<option value="${e(x)}"${x === sel ? ' selected' : ''}>${e(x)}</option>`).join('')
    + (sel && !subs.includes(sel) ? `<option value="${e(sel)}" selected>${e(sel)}</option>` : '');
}
function splitCatChange(i) {
  const c = document.getElementById('split-cat-' + i)?.value || '', sub = document.getElementById('split-sub-' + i);
  if (sub) sub.innerHTML = splitSubOptions(c, '');
}
window.splitCatChange = splitCatChange;
function buildSplitRow(i, catId, amt, catOptionsHtml, removable, subcat, temata) {
  const isMain = i === 0;
  const border = isMain ? '2px solid #f59e0b' : '1px solid var(--border)';
  const label = isMain
    ? `<div style="font-size:.68rem;color:#f59e0b;font-weight:700;margin-bottom:4px">⭐ Hlavní kategorie <span style="font-weight:400;color:var(--text2)">(dopočítá se automaticky)</span></div>`
    : '';
  const amtStyle = isMain
    ? `width:88px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.4);border-radius:7px;padding:7px 8px;color:#f59e0b;font-size:.88rem;text-align:right;font-weight:700`
    : `width:88px;background:var(--surface2);border:1px solid var(--border);border-radius:7px;padding:7px 8px;color:var(--text);font-size:.88rem;text-align:right`;

  return `<div id="split-row-${i}" style="padding:10px;background:var(--surface2);border-radius:8px;border:${border};margin-bottom:10px${isMain?';box-shadow:0 0 0 1px rgba(245,158,11,.2)':''}">
    ${label}
    <div style="display:flex;gap:8px;align-items:center">
      <select id="split-cat-${i}" class="fi" style="flex:1;font-size:.8rem;min-width:0" onchange="splitCatChange(${i})">
        ${(catOptionsHtml || '').replace(`value="${catId}"`, `value="${catId}" selected`)}
      </select>
      <input id="split-amt-${i}" type="number" min="0" step="0.01" inputmode="decimal"
        value="${amt}" ${isMain?'readonly':''} 
        style="${amtStyle};-webkit-user-select:text;user-select:text"
        autocomplete="off">
      <span style="font-size:.76rem;color:var(--text2);flex-shrink:0">Kč</span>
      ${removable ? `<button onclick="splitRemoveRow(${i})" style="background:none;border:none;color:var(--expense);cursor:pointer;font-size:1rem;padding:0 2px;flex-shrink:0">✕</button>` : '<div style="width:22px"></div>'}
    </div>
    <select id="split-sub-${i}" class="fi" style="margin-top:6px;font-size:.78rem;width:100%">${splitSubOptions(catId, subcat || '')}</select>
    ${typeof temaSplitRadekHTML === 'function' ? temaSplitRadekHTML(i, temata || []) : ''}
  </div>`;
}

function splitGetCatOptions() {
  const D = getData();
  return (D.categories||[])
    .filter(c=>c.type==='expense'||c.type==='both')
    .map(c=>`<option value="${c.id}">${c.icon} ${c.name}</option>`)
    .join('');
}

function splitAttachListeners() {
  document.querySelectorAll('[id^="split-amt-"]').forEach(input => {
    const i = parseInt(input.id.split('-')[2]);
    if(i === 0) return; // první řádek je readonly – dopočítává se
    input.addEventListener('input', () => splitAutoFill(i));
    input.addEventListener('change', () => splitUpdateSum());
  });
  // Kategorie selects – žádná akce potřeba
}

function splitAutoFill(changedIdx) {
  // Přepočítej první řádek = zbytek po odečtení všech ostatních
  const rows = document.querySelectorAll('[id^="split-amt-"]');
  const n = rows.length;
  if(n < 2) { splitUpdateSum(); return; }

  // Součet všech MIMO první řádek
  let sumOthers = 0;
  rows.forEach((inp, idx) => {
    if(idx > 0) sumOthers += parseFloat(inp.value)||0;
  });

  const remainder = Math.round((_splitTotal - sumOthers)*100)/100;
  const firstInput = document.getElementById('split-amt-0');
  if(firstInput) firstInput.value = remainder >= 0 ? remainder : 0;

  splitUpdateSum();
}

function splitUpdateSum() {
  const rows = document.querySelectorAll('[id^="split-amt-"]');
  let sum = 0;
  rows.forEach(inp => sum += parseFloat(inp.value)||0);
  sum = Math.round(sum*100)/100;
  const diff = Math.round((_splitTotal - sum)*100)/100;
  const ok = Math.abs(diff) < 0.02;

  const infoEl = document.getElementById('splitSumInfo');
  if(!infoEl) return;
  infoEl.style.background = ok ? 'rgba(74,222,128,.1)' : 'rgba(248,113,113,.1)';
  infoEl.style.color = ok ? 'var(--income)' : 'var(--expense)';
  infoEl.style.border = ok ? '1px solid rgba(74,222,128,.3)' : '1px solid rgba(248,113,113,.3)';
  infoEl.innerHTML = ok
    ? `✅ Součet sedí: ${fmtP(sum)} Kč`
    : diff > 0
      ? `⚠️ Zbývá rozdělit: <strong>${fmtP(diff)} Kč</strong> &nbsp;·&nbsp; součet: ${fmtP(sum)} Kč`
      : `⚠️ Přečerpáno o: <strong>${fmtP(Math.abs(diff))} Kč</strong> &nbsp;·&nbsp; součet: ${fmtP(sum)} Kč`;
}

function splitAddItem() {
  const list = document.getElementById('splitItemsList');
  const existing = list.querySelectorAll('[id^="split-row-"]');
  const i = [...existing].reduce((m, r) => Math.max(m, parseInt(r.id.replace('split-row-', ''), 10) + 1 || 0), 0);   // v12.34: id se neopakuje
  const catOptions = splitGetCatOptions();
  const div = document.createElement('div');
  const _tx0 = (getData().transactions || []).find(t => t.id == _splitTxId);
  div.innerHTML = buildSplitRow(i, (_tx0 && (_tx0.catId || _tx0.category)) || '', 0, catOptions, true, '');   // v12.34
  list.appendChild(div.firstElementChild);
  splitAttachListeners();
  splitAutoFill(i); // přepočítej první řádek
  setTimeout(() => {
    const inp = document.getElementById('split-amt-'+i);
    if(inp) { inp.focus(); inp.select(); }
  }, 50);
}

function splitRemoveRow(i) {
  const row = document.getElementById('split-row-'+i);
  if(row) row.remove();
  splitAutoFill(0);
}

function saveSplit() {
  if(!_splitTxId) return;
  const D = getData();
  const tx = (D.transactions||[]).find(t=>t.id==_splitTxId);
  if(!tx) return;

  // Sesbírej data z DOM
  const rows = document.querySelectorAll('[id^="split-row-"]');
  const items = [];
  rows.forEach((row) => {
    const idx = row.id.replace('split-row-', '');   // v12.34: podle id řádku (po odebrání řádku index nesedí)
    const amt = parseFloat(document.getElementById('split-amt-'+idx)?.value)||0;
    const catId = document.getElementById('split-cat-'+idx)?.value||'';
    const subcat = document.getElementById('split-sub-'+idx)?.value||'';   // v12.34
    const temata = typeof temaSplitCti === 'function' ? temaSplitCti(idx) : [];   // v12.82
    if(amt > 0) items.push({amt, catId, subcat, temata});
  });

  if(items.length < 2) { alert('Přidejte alespoň 2 části.'); return; }
  const sum = Math.round(items.reduce((a,it)=>a+it.amt,0)*100)/100;
  if(Math.abs(_splitTotal - sum) >= 0.02) {
    alert(`Součet (${fmtP(sum)} Kč) neodpovídá celkové částce (${fmtP(_splitTotal)} Kč).`);
    return;
  }

  //  v12.41: úprava existujícího rozdělení – staré části pryč, splitId zůstává
  const splitId = (tx.splitParent && tx.splitId) ? tx.splitId : 'split_' + Date.now();
  if (tx.splitParent && tx.splitId) S.transactions = S.transactions.filter(t => !(t.splitId === splitId && !t.splitParent));
  tx.splitId = splitId;
  tx.splitParent = true;

  items.forEach((it, i) => {
    const catObj = (D.categories||[]).find(c=>c.id===it.catId) || getCat(tx.catId||tx.category, D.categories);
    //  v12.34: část nese podkategorii a název rozdělované platby (dřív název kategorie a prázdnou podkategorii),
    //  peněženku dál drží jen rodič (zůstatek se nepočítá dvakrát)
    const _cast = {
      id: genTxId(),
      name: tx.name || catObj.name || ('Část ' + (i+1)),
      amount: it.amt, amt: it.amt,
      type: tx.type,
      date: tx.date,
      catId: it.catId || tx.catId || tx.category,
      category: it.catId || tx.catId || tx.category,
      subcat: it.subcat || '',
      note: '',
      ...(tx.payType ? { payType: tx.payType } : {}),
      splitId, splitParent: false,
    };
    if (typeof temaSplitNaCast === 'function') temaSplitNaCast(_cast, it.temata);   // v12.82: ⭐ témata části
    S.transactions.push(_cast);
    if (it.subcat && typeof ensureSubcat === 'function') ensureSubcat(it.catId || tx.catId, it.subcat);
  });

  save();
  closeModal('modalSplit');
  renderPage();
}
function toggleSplitChildren(splitId) {
  const el = document.getElementById('split-children-'+splitId);
  if(el) el.style.display = el.style.display==='none' ? 'block' : 'none';
}

function deleteSplitChild(childId) {
  const child = S.transactions.find(t=>t.id==childId);
  if(!child) return;
  //  v12.35: část rozdělené účtenky = kategorie položek → mění se v editoru účtenky, ne smazáním
  if(child.rcptCast) { if(typeof openReceiptForTx === 'function') openReceiptForTx(childId); return; }
  if(!confirm('Smazat tuto část splitu?')) return;
  const splitId = child.splitId;
  // Smaž child
  S.transactions = S.transactions.filter(t=>t.id!=childId);
  // Zkontroluj kolik dětí zbývá
  const remaining = S.transactions.filter(t=>t.splitId===splitId&&!t.splitParent);
  if(remaining.length < 2) {
    // Obnov parent na normální transakci
    const parent = S.transactions.find(t=>t.splitId===splitId&&t.splitParent);
    if(parent) { delete parent.splitId; delete parent.splitParent; }
    // Smaž zbývající děti
    S.transactions = S.transactions.filter(t=>t.splitId!==splitId||!t.splitId);
  }
  save(); renderPage();
}

//  v12.41 (Milan: „rozdělenou transakci nemohu editovat!“): zrušit rozdělení = části pryč, platba zase jedna
function zrusitRozdeleni(splitId) {
  if (viewingUid) return;
  const p = S.transactions.find(t => t.splitId === splitId && t.splitParent); if (!p) return;
  if (p.rcptSplit) { if (typeof openReceiptForTx === 'function') openReceiptForTx(p.id); return; }
  if (!confirm('Zrušit rozdělení?\n\nČásti se smažou a platba ' + fmtP(p.amount || p.amt || 0) + ' Kč zůstane jako jedna v kategorii „' + (getCat(p.catId || p.category, S.categories).name || '') + '“.')) return;
  S.transactions = S.transactions.filter(t => !(t.splitId === splitId && !t.splitParent));
  delete p.splitId; delete p.splitParent;
  save(); renderPage();
  if (typeof showToast === 'function') showToast('↩ Rozdělení zrušeno');
}
//  v12.41: po úpravě rozdělené platby ve formuláři (✎) jdou části s ní – datum, typ, způsob platby, projekt
//  a název; změněná částka se rozpočítá poměrem (haléřový zbytek na největší část). Dřív zůstaly části
//  se starým datem i částkou – v jiném měsíci a se součtem, který nesedí.
function splitSyncDeti(p) {
  if (!p || !p.splitParent || !p.splitId || p.rcptSplit) return 0;
  const deti = S.transactions.filter(t => t.splitId === p.splitId && !t.splitParent);
  if (!deti.length) return 0;
  const cil = Math.round((parseFloat(p.amount || p.amt) || 0) * 100);
  const suma = deti.reduce((a, t) => a + Math.round((parseFloat(t.amount || t.amt) || 0) * 100), 0);
  if (cil > 0 && suma > 0 && cil !== suma) {
    let zbyva = cil, nejv = deti[0];
    deti.forEach(t => {
      const h = Math.floor(Math.round((parseFloat(t.amount || t.amt) || 0) * 100) * cil / suma);
      t.amount = t.amt = h / 100; zbyva -= h;
      if ((t.amount || 0) > (nejv.amount || 0)) nejv = t;
    });
    nejv.amount = nejv.amt = Math.round((nejv.amount * 100 + zbyva)) / 100;
  }
  deti.forEach(t => {
    t.date = p.date; t.type = p.type;
    if (p.payType) t.payType = p.payType; else delete t.payType;
    if (p.projectId) t.projectId = p.projectId; else delete t.projectId;
    if (p.name) t.name = p.name;
  });
  return deti.length;
}
Object.assign(window, { zrusitRozdeleni, splitSyncDeti, ffNactiAdmin });
