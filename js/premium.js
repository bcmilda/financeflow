// FinanceFlow · v13.04 · premium.js · 2026-12-09
//  PREMIUM SYSTEM
// ══════════════════════════════════════════════════════
// S21 (Milan): „rodina" a „sdileni" ze seznamu VEN. Zamykala se celá stránka,
//   takže Free uživatel neviděl ani vlastní sdílecí ID a nemohl se s nikým spojit
//   – přitom sdílení je čtení z Firebase, ne AI volání, a nic nás nestojí.
//   Za diamantem zůstává to, co stojí peníze (AI) nebo je skutečná prémie.
//  S24 (v11.16, Milan): 'uctenky' už není celá zamčená – Free má 3 skeny měsíčně (limit hlídá
//  worker, AI_LIMITS.free.receipt), nástroje nad účtenkami zůstávají Premium (receipts.js).
//  S24 (v11.27): 'report2' odemčen – Free má základní měsíční report (2 strany), matice a Premium report za 💎 (report.js).
const PREMIUM_PAGES = ['predikce','grafy','ai','narozeniny','nakup','inflace'];
const TRIAL_DAYS = 30;

// ══════════════════════════════════════════════════════
//  S12.1p: TIER SYSTÉM free / premium / pro (trial = premium)
//  ADMIN_UID má vždy plný přístup (pro).
// ══════════════════════════════════════════════════════
const TIER_PRICES = { premium: 149, pro: 299 }; // Kč/měsíc

// Funkce vyžadující AI volání – Free je NEMÁ (kromě 1× CSV import řešeného bez AI).
// Hodnota = minimální tier. 'admin' = jen administrátor (skrýt ostatním).
const FEATURE_TIERS = {
  aiRadce:        'premium',  // AI Rádce (advisor + měsíční report poradce)
  bankImport:     'premium',  // Import z PDF výpisu – Premium (CSV/Excel zdarma)
  receiptAnalyze: 'free',     // S24 (v11.16): sken účtenky – Free 3×/měsíc (limit ve workeru)
  receiptTools:   'premium',  // S24 (v11.16): Statistiky, Srovnání ČR, Trend, Zdražování, Slevy, Doklady, Obchody
  shoppingList:   'premium',  // Nákupní seznam
  // S21: sdílení a rodinný souhrn jsou nově zdarma (viz PREMIUM_PAGES výš).
  //   Klíč zůstává kvůli případnému limitu počtu partnerů – dnes nic nezamyká.
  sharing:        'free',     // Sdílení s partnerem / rodinný souhrn
  reportAdvisor:  'premium',  // Poradce v měsíčním reportu
};

// Vrátí efektivní tier uživatele: 'free' | 'premium' | 'pro'
function getUserTier() {
  if (typeof isAdmin === 'function' && isAdmin()) return 'pro';
  if (!_premiumStatus) return 'premium'; // během načítání nezamykej (UX)
  const t = _premiumStatus.type;
  if (t === 'pro') return 'pro';
  if (t === 'premium' || t === 'trial') return 'premium'; // trial = premium
  return 'free';
}

// Má uživatel aspoň daný tier? (pořadí free < premium < pro)
function hasTier(min) {
  const order = { free: 0, premium: 1, pro: 2 };
  return (order[getUserTier()] || 0) >= (order[min] || 0);
}

// Centrální brána funkce: smí uživatel použít danou funkci?
function canUseFeature(key) {
  const need = FEATURE_TIERS[key];
  if (!need) return true;
  if (need === 'admin') return (typeof isAdmin === 'function' && isAdmin());
  return hasTier(need);
}

// Zamítnutí + výzva k upgradu (zobrazí paywall / hlášku)
function gateFeature(key, label) {
  if (canUseFeature(key)) return true;
  const need = FEATURE_TIERS[key];
  if (need === 'admin') {
    alert('🔒 Tato funkce je zatím dostupná jen pro administrátora.');
  } else {
    if (typeof showPaywall === 'function') showPaywall();
    else alert(`🔒 ${label||'Tato funkce'} je součástí Premium.\n\nPremium ${TIER_PRICES.premium} Kč/měsíc · Pro ${TIER_PRICES.pro} Kč/měsíc.`);
  }
  return false;
}

let _premiumStatus = null; // null=loading, {type:'free'|'trial'|'premium', daysLeft, until}

// S17.29 (Milan): kontrola zablokovaného účtu. Čte se top-level banned/{uid} (uživatel má
// právo číst jen svůj vlastní záznam a nemůže do něj zapisovat). Při zablokování se překryje
// celá aplikace – data zůstávají v Firebase nedotčená, jen se k nim uživatel nedostane.
async function checkBanned(uid) {
  try {
    const snap = await _get(_ref(_db, `banned/${uid}`));
    if (!snap.exists() || !snap.val()) return false;
    const b = snap.val();
    const el = document.createElement('div');
    el.id = 'bannedOverlay';
    el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--bg,#0c101c);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center';
    el.innerHTML = `<div style="max-width:420px">
      <div style="font-size:3rem;margin-bottom:14px">🚫</div>
      <div style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800;color:#e8eaf2;margin-bottom:10px">Účet je zablokovaný</div>
      <div style="font-size:.86rem;color:#a8aec8;line-height:1.6;margin-bottom:18px">${b.reason || 'Porušení podmínek použití'}</div>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.6">Tvoje data zůstávají uložená. Pokud jde o omyl, napiš na
        <a href="mailto:info@financeflow.cz" style="color:var(--bank)">info@financeflow.cz</a>.</div>
      <button onclick="window.signOut&&window.signOut()" style="margin-top:18px;padding:9px 18px;border-radius:9px;border:1px solid var(--border);background:transparent;color:#c9cede;cursor:pointer;font-size:.82rem">Odhlásit se</button>
    </div>`;
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    return true;
  } catch (e) { return false; }  // chyba čtení nesmí uzamknout legitimní uživatele
}

async function loadPremiumStatus(uid) {
  if (await checkBanned(uid)) { _premiumStatus = { type: 'free', daysLeft: 0, until: 0 }; return; }
  // S17.41: načti počet zakládajících míst dopředu, ať goPremium nemusí čekat na fetch
  // (jinak by window.open po awaitu spadl do popup blockeru)
  if (typeof preloadFounderSlots === 'function') preloadFounderSlots();
  try {
    const snap = await _get(_ref(_db, `users/${uid}/premium`));
    const now = Date.now();
    if (!snap.exists()) {
      // Nový uživatel = FREE (trial je opt-in přes tlačítko, ne automaticky)
      await _set(_ref(_db, `users/${uid}/premium`), {
        type: 'free',
        createdAt: now
      });
      _premiumStatus = { type: 'free', daysLeft: 0, until: 0, trialUsed: false };
    } else {
      const p = snap.val();
      const _tu = !!p.trialUsed;   // S17.37: rozliší nováčka od vyčerpaného trialu
      if (p.type === 'premium' || p.type === 'pro') {
        const until = p.premiumUntil || 0;
        if (until > now) {
          _premiumStatus = { type: p.type, daysLeft: null, until, trialUsed: _tu };
        } else {
          _premiumStatus = { type: 'free', daysLeft: 0, until: 0, trialUsed: _tu };
        }
      } else if (p.type === 'trial') {
        const daysLeft = Math.max(0, Math.ceil((p.trialUntil - now) / (24*60*60*1000)));
        if (daysLeft > 0) {
          _premiumStatus = { type: 'trial', daysLeft, until: p.trialUntil, trialUsed: true };
        } else {
          // Trial vypršel – přechod na FREE (žádné automatické prodlužování)
          await _update(_ref(_db, `users/${uid}/premium`), { type: 'free' });
          _premiumStatus = { type: 'free', daysLeft: 0, until: 0, trialUsed: true };
        }
      } else {
        _premiumStatus = { type: 'free', daysLeft: 0, until: 0, trialUsed: _tu };
      }
    }
  } catch(e) {
    console.error('Premium load error:', e);
    _premiumStatus = { type: 'trial', daysLeft: TRIAL_DAYS, until: Date.now() + TRIAL_DAYS*24*60*60*1000 };
  }
  updatePremiumUI();
}

function hasPremiumAccess() {
  // Premium přístup = trial nebo zaplacený premium/pro (NE free)
  if (!_premiumStatus) return true; // během načítání nezamykej (UX)
  const t = _premiumStatus.type;
  return t === 'premium' || t === 'pro' || t === 'trial';
}

function updatePremiumUI() {
  if (!_premiumStatus) return;
  // Dynamický tier label v sidebaru
  const tierEl = document.getElementById('sidebarTierLabel');
  if (tierEl) {
    const t = _premiumStatus.type;
    if (t === 'premium') tierEl.textContent = 'Premium';
    else if (t === 'pro') tierEl.textContent = 'Pro';
    else if (t === 'trial') tierEl.textContent = 'Trial';
    else tierEl.textContent = 'Free';
  }
  const banner = document.getElementById('premiumBanner');
  const locks = document.querySelectorAll('[id^="navlock-"]');

  if (_premiumStatus.type === 'premium') {
    if (banner) {
      banner.style.display = 'block';
      banner.innerHTML = `<div style="display:flex;align-items:center;gap:7px;padding:8px 12px;background:var(--premium-bg);border:1px solid var(--premium-border);border-radius:10px;cursor:pointer" onclick="showPaywall()">
        <span style="font-size:1rem">💎</span>
        <div style="flex:1"><div style="font-size:.75rem;font-weight:700;color:var(--premium)">PREMIUM AKTIVNÍ</div>
        <div style="font-size:.65rem;color:#a8aec8">Platné do ${new Date(_premiumStatus.until).toLocaleDateString('cs-CZ')}</div></div>
      </div>`;
    }
    locks.forEach(l => l.style.display = 'none');
  } else if (_premiumStatus.type === 'trial') {
    if (banner) {
      banner.style.display = 'block';
      const urgent = _premiumStatus.daysLeft <= 7;
      banner.innerHTML = `<div class="trial-banner" onclick="showPaywall()">
        <div class="trial-banner-days">${_premiumStatus.daysLeft}</div>
        <div style="flex:1"><div style="font-size:.76rem;font-weight:700;color:${urgent?'#f87171':'#60a5fa'}">${urgent?'⚠️ Trial brzy vyprší!':'🎁 Trial zdarma'}</div>
        <div style="font-size:.67rem;color:#a8aec8">dní zbývá · klikni pro upgrade</div></div>
        <span style="font-size:.7rem;color:var(--text3)">→</span>
      </div>`;
    }
    locks.forEach(l => l.style.display = 'none');
  } else {
    // Free – zobraz zámky
    // S17.37 (FIX-221, Milan): DŘÍV tu svítilo „Trial vypršel" VŠEM Free uživatelům – tedy
    // i nováčkům, kteří trial nikdy neměli. Odrazovalo to od vyzkoušení („už jsem o to přišel").
    // Nově se rozlišuje, jestli uživatel trial už vyčerpal (trialUsed), nebo ho teprve může vzít.
    if (banner) {
      const used = !!(_premiumStatus && _premiumStatus.trialUsed);
      banner.style.display = 'block';
      banner.innerHTML = used
        ? `<div style="padding:8px 12px;background:var(--expense-bg);border:1px solid rgba(248,113,113,.3);border-radius:10px;cursor:pointer;font-size:.76rem;color:var(--text2);text-align:center" onclick="showPaywall()">
            🔒 Trial vypršel · <strong style="color:var(--premium)">Upgradovat na Premium</strong>
          </div>`
        : `<div style="padding:8px 12px;background:rgba(139,124,246,.12);border:1px solid rgba(139,124,246,.35);border-radius:10px;cursor:pointer;font-size:.76rem;color:var(--text2);text-align:center" onclick="showPaywall()">
            ✨ <strong style="color:var(--premium)">30 dní Premium zdarma</strong> · bez karty
          </div>`;
    }
    locks.forEach(l => l.style.display = 'inline-flex');
  }
}

function showPagePremium(name, el) {
  // Block sharing features in local mode
  if(_isLocalMode && (name==='sdileni'||name==='rodina')) {
    alert('📱 Sdílení s partnerem není dostupné v režimu "Bez účtu".\n\nPro sdílení se přihlaste přes Google účet v Nastavení.');
    return;
  }
  // FIX-310 (S21): tahle funkce se jmenuje showPagePremium, ale PREMIUM_PAGES
  //   nikdy NEČETLA – zamykala všechno, co přes ni prošlo. Vyndat stránku ze
  //   seznamu (v10.34) proto nestačilo: diamant ze sidebaru zmizel, ale po
  //   kliknutí pořád vyskočil paywall a stránka byla nepoužitelná.
  //   Seznam je od téhle chvíle jediný zdroj pravdy o tom, co je placené.
  const jePlacena = Array.isArray(PREMIUM_PAGES) ? PREMIUM_PAGES.includes(name) : true;
  if (!jePlacena || hasPremiumAccess()) {
    showPage(name, el);
  } else {
    showPaywall();
  }
}

function showPaywall() {
  // Ulož aktuální sekci aby closePaywall věděl kam se vrátit
  window._paywallReturnPage = (typeof S !== 'undefined' && S.page) ? S.page : null;
  document.getElementById('paywallScreen').classList.add('open');
  // S17.39: přizpůsob tlačítka stavu uživatele (trial / platba / správa předplatného)
  if (typeof updatePaywallCtas === 'function') updatePaywallCtas();
  // Zastav scroll pod paywallem
  document.body.style.overflow = 'hidden';
}

function closePaywall() {
  document.getElementById('paywallScreen').classList.remove('open');
  document.body.style.overflow = '';
  // Nenaviguj nikam – zůstaň na stránce kde byl uživatel před otevřením paywallu
  // (žádný renderPage() call zde – to způsobovalo "pád" na dashboard)
}

// Normalizace e-mailu na Firebase klíč (tečka/$/#/[/]/ jsou zakázané v RTDB klíčích)
function _emailKey(email) {
  return (email||'').toLowerCase().trim().replace(/[.#$\[\]\/]/g, '_');
}

async function startTrial() {
  const user = window._currentUser;
  if (!user) { alert('Nejprve se přihlas.'); return; }

  if (_premiumStatus && (_premiumStatus.type === 'trial' || _premiumStatus.type === 'premium' || _premiumStatus.type === 'pro')) {
    closePaywall();
    alert('✅ Už máš aktivní přístup.');
    return;
  }

  const uid = user.uid;
  const eKey = _emailKey(user.email);
  try {
    const psnap = await _get(_ref(_db, `users/${uid}/premium`));
    if (psnap.exists() && psnap.val().trialUsed) {
      alert('⚠️ Trial už byl na tomto účtu využit. Pro další přístup si předplať Premium.');
      return;
    }
    if (eKey) {
      // S17.36 (FIX-220): čtení dedup uzlu obalené – dřív při chybějícím oprávnění vyhodilo
      // výjimku a uživatel dostal jen „Nepodařilo se aktivovat trial" bez vysvětlení.
      try {
        const esnap = await _get(_ref(_db, `trialsUsed/${eKey}`));
        if (esnap.exists()) {
          alert('⚠️ Trial už byl využit pro tento e-mail. Pro další přístup si předplať Premium.');
          return;
        }
      } catch(e2) { console.warn('trialsUsed čtení selhalo, pokračuji:', e2); }
    }
    const now = Date.now();
    const trialUntil = now + TRIAL_DAYS * 24 * 60 * 60 * 1000;
    //  S28 (v12.25, audit bod 18): trial a záznam e-mailu (trialsUsed) JEDNÍM zápisem – pravidla
    //  pustí první trial jen spolu s ním. Dřív šel trial zapsat z konzole bez něj a po smazání
    //  uzlu users/{uid} znovu. Bez e-mailu (nemělo by nastat) jen premium.
    const zapis = { [`users/${uid}/premium`]: { type: 'trial', trialUntil, trialUsed: true,
      createdAt: (psnap.exists() && psnap.val().createdAt) || now } };
    if (eKey) zapis[`trialsUsed/${eKey}`] = { uid, at: now };
    await _update(_ref(_db), zapis);
    _premiumStatus = { type: 'trial', daysLeft: TRIAL_DAYS, until: trialUntil };
    updatePremiumUI();
    closePaywall();
    alert('🎉 Trial aktivován! Máš 30 dní plného přístupu ke všem Premium funkcím zdarma.');
  } catch(e) {
    console.error('startTrial error:', e);
    // S17.36 (FIX-220, Milan): rozlišit příčinu – „zkus to znovu" u chyby oprávnění nepomůže
    // a uživatel klikal donekonečna. PERMISSION_DENIED = chyba na naší straně, ne uživatele.
    const msg = String(e && (e.code || e.message) || '');
    if (/permission|PERMISSION_DENIED/i.test(msg)) {
      alert('⚠️ Trial se nepodařilo aktivovat kvůli chybě nastavení na naší straně.\n\nNapiš prosím na info@financeflow.cz – opravíme to a přístup ti aktivujeme ručně.');
    } else if (/network|offline|unavailable/i.test(msg)) {
      alert('📡 Nejsi připojený k internetu. Zkus to znovu, až budeš online.');
    } else {
      alert('Nepodařilo se aktivovat trial. Zkus to prosím znovu, nebo napiš na info@financeflow.cz.');
    }
  }
}

// S17.41 (FIX-223, Milan): tři chyby najednou
//  1) POPUP BLOCKER: window.open se volal až PO `await` (zjišťování zakládajících míst),
//     takže ho Firefox nepovažoval za reakci na klik a zablokoval. Řešení: počet míst se
//     načítá DOPŘEDU při startu a drží v cache → checkout se otevře synchronně z kliku.
//  2) confirm() s textem „Storno = běžné ceny" – prohlížeč ale tlačítko pojmenuje „Zrušit“,
//     takže popis nesouhlasil s realitou. Nahrazeno vlastním modalem.
//  3) Ptát se „chceš levnější cenu napořád?" nemá smysl – nikdo neřekne ne. Zakládající
//     cena se teď nabízí rovnou jako výchozí volba, ne jako dotaz.
let _founderSlotsCache = null;
async function preloadFounderSlots() {
  if (typeof getFounderSlotsLeft !== 'function') return;
  try { _founderSlotsCache = await getFounderSlotsLeft(); } catch(e) { _founderSlotsCache = null; }
}

// ══════════════════════════════════════════════════════
//  S23 (TODO-294): PLAY REŽIM
//  Aplikace stažená z Google Play nesmí uživatele vést k nákupu mimo Google
//  (žádné klikací odkazy ani tlačítka na Stripe). Google ale výslovně dovoluje
//  NAPSAT, kde se předplatné koupí – bez odkazu. Na webu se nic nemění,
//  tlačítka tam fungují dál.
//
//  Jak se pozná: TWA otevírá web s document.referrer = „android-app://<balík>".
//  Referrer je jen u prvního načtení, proto se výsledek uloží a dál se čte
//  z úložiště. Ručně jde režim zapnout ?play=1 (test) a vypnout ?play=0.
const PLAY_BALIK = 'cz.financeflow.app';
//  S23 FIX (Milan): příznak NESMÍ do localStorage. TWA běží uvnitř Chromu
//  a sdílí s ním úložiště pro stejnou doménu — příznak zapsaný v appce z Play
//  si pak přečetl i obyčejný panel prohlížeče a na WEBU zmizelo tlačítko
//  k nákupu. sessionStorage je vázaný na jedno okno: appka z Play a panel
//  v prohlížeči ho mají každý svůj, a uvnitř appky vydrží i při přechodech
//  mezi stránkami (kde už referrer není).
function isPlayApp() {
  try {
    const q = new URLSearchParams(location.search).get('play');
    if (q === '1') { sessionStorage.setItem('ff_playApp', '1'); return true; }
    if (q === '0') { sessionStorage.removeItem('ff_playApp'); try { localStorage.removeItem('ff_playApp'); } catch (e) {} return false; }
    try { localStorage.removeItem('ff_playApp'); } catch (e) {}   // úklid po v10.98–10.99
    if (document.referrer && document.referrer.startsWith('android-app://')) {
      if (document.referrer.includes(PLAY_BALIK)) { sessionStorage.setItem('ff_playApp', '1'); return true; }
      return false;
    }
    return sessionStorage.getItem('ff_playApp') === '1';
  } catch (e) { return false; }
}
window.isPlayApp = isPlayApp;

//  Text místo nákupního tlačítka. ZÁMĚRNĚ bez odkazu a bez tlačítka –
//  klikací cesta k nákupu je to, co Google zakazuje.
function playInfoHTML(kompakt) {
  return `<div class="ff-play-info" style="border:1px dashed var(--border2);border-radius:12px;padding:${kompakt ? '10px 12px' : '14px 16px'};
      background:var(--surface2);font-size:${kompakt ? '.78rem' : '.84rem'};color:#c9cede;line-height:1.55">
      💎 <b>Premium si aktivuješ na webu financeflow.cz</b><br>
      <span style="color:#a8aec8">Přihlas se tam stejným účtem; tady se ti Premium odemkne samo.</span>
    </div>`;
}
window.playInfoHTML = playInfoHTML;

//  Projde stránku a v Play režimu vymění nákupní tlačítka za text.
//  Volá se po vykreslení (ceník v app.html je statický, paywall dynamický).
function applyPlayMode() {
  //  Na webu navíc uklidí text, který se tam mohl dostat kvůli sdílenému
  //  úložišti s TWA (v10.98–10.99).
  if (!isPlayApp()) { document.querySelectorAll('.ff-play-info').forEach(el => el.remove()); return; }
  //  Každý běh nejdřív smaže staré texty – paywall se překresluje a bez toho
  //  se hláška zdvojovala (Milan viděl tři pod sebou).
  document.querySelectorAll('.ff-play-info').forEach(el => el.remove());
  const vymen = el => {
    if (!el) return;
    el.insertAdjacentHTML('afterend', playInfoHTML(true));
    el.remove();
  };
  //  S23 (Milan): 30denní TRIÁL v Play verzi ZŮSTÁVÁ – je zdarma, žádná
  //  platba se u něj nekoná, takže pravidla Googlu ho nezakazují. Vymění se
  //  jen skutečný nákup. Pod tlačítko se přidá informace, kde koupit dál.
  const trial = document.getElementById('tierPremiumCta');
  if (trial) trial.insertAdjacentHTML('afterend', playInfoHTML(true));
  //  Cokoli, co vede na platbu – i kdyby přibylo nové tlačítko.
  document.querySelectorAll('[onclick*="startPremiumSubscription"],[onclick*="openDonateModal"],[onclick*="goPremium"]').forEach(el => {
    if (el.id === 'tierPremiumCta') return;
    if ((el.getAttribute('onclick') || '').includes('startTrial')) return;   // triál je zdarma
    if (el.closest('#planChoiceModal')) return;
    vymen(el);
  });
}
window.applyPlayMode = applyPlayMode;
document.addEventListener('DOMContentLoaded', () => { try { applyPlayMode(); } catch (e) {} });

function goPremium() {

  // FIX-305 (S21): nenabízet výběr tarifu někomu, kdo Premium už má – druhá platba
  //   by založila druhé předplatné. Kontrola je i v startPremiumSubscription()
  //   (poslední záchrana), tady jde o to, aby se modal vůbec neotevřel.
  if (_premiumStatus && (_premiumStatus.type === 'premium' || _premiumStatus.type === 'pro')
      && _premiumStatus.until > Date.now()) {
    if (typeof showToast === 'function') {
      showToast('💎 Předplatné je aktivní do ' + new Date(_premiumStatus.until).toLocaleDateString('cs-CZ'));
    }
    return;
  }
  //  S23: v aplikaci z Google Play místo výběru tarifu jen informace.
  //  typeof – kdyby se premium.js načetl dřív než definice (a v testech).
  if (typeof isPlayApp === 'function' && isPlayApp()) {
    const host = document.getElementById('planChoiceModal');
    if (host) {
      host.innerHTML = `<div class="modal-content" style="max-width:420px">
        <div class="modal-header"><span class="modal-title">💎 Premium</span>
          <button class="btn btn-ghost btn-icon btn-sm" onclick="closePlanChoice()">✕</button></div>
        <div class="modal-body">${playInfoHTML()}</div></div>`;
      host.classList.add('active');
    } else if (typeof showToast === 'function') {
      showToast('💎 Premium si aktivuješ na webu financeflow.cz');
    }
    return;
  }

  if (typeof startPremiumSubscription !== 'function') {
    alert('💳 Platební brána bude brzy dostupná!\n\nZatím můžeš vyzkoušet Premium na 30 dní zdarma.');
    return;
  }
  const left = _founderSlotsCache;
  const founder = (left !== null && left > 0);
  const host = document.getElementById('planChoiceModal');
  if (!host) {  // fallback bez modalu – ať se dá zaplatit i kdyby chybělo HTML
    startPremiumSubscription(founder ? 'founder' : 'monthly');
    return;
  }

  const opt = (period, title, price, note, hi) => `
    <button onclick="closePlanChoice();startPremiumSubscription('${period}')"
      style="width:100%;text-align:left;padding:13px 15px;border-radius:12px;cursor:pointer;margin-bottom:9px;
      border:1px solid ${hi ? 'var(--premium)' : 'var(--border)'};
      background:${hi ? 'rgba(251,191,36,.10)' : 'var(--surface2)'}">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap">
        <span style="font-size:.86rem;font-weight:700;color:#e8eaf2">${title}</span>
        <span style="font-family:Syne,sans-serif;font-size:1.05rem;font-weight:800;color:${hi ? 'var(--premium)' : '#e8eaf2'}">${price}</span>
      </div>
      <div style="font-size:.72rem;color:#a8aec8;margin-top:3px">${note}</div>
    </button>`;

  host.innerHTML = `
    <div style="position:fixed;inset:0;z-index:9000;background:rgba(6,8,15,.78);display:flex;align-items:center;justify-content:center;padding:18px" onclick="if(event.target===this)closePlanChoice()">
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;max-width:390px;width:100%;max-height:88vh;overflow-y:auto">
        <div style="font-family:Syne,sans-serif;font-size:1.05rem;font-weight:800;color:#e8eaf2;margin-bottom:4px">Vyber si předplatné</div>
        ${founder ? `<div style="font-size:.75rem;color:var(--premium);margin-bottom:12px">🎉 Zakládající cena – zbývá ${left} míst ze 100. Cenu si zamkneš napořád.</div>`
                  : `<div style="font-size:.75rem;color:#a8aec8;margin-bottom:12px">Zrušíš kdykoli, bez závazků.</div>`}
        ${founder ? opt('founder_yearly', 'Ročně – zakládající', '990 Kč', 'ušetříš 198 Kč oproti měsíčně · navždy', true) : ''}
        ${founder ? opt('founder', 'Měsíčně – zakládající', '99 Kč', 'běžná cena 149 Kč · navždy', true) : ''}
        ${founder ? `<div style="height:1px;background:var(--border);margin:12px 0"></div>
          <div style="font-size:.7rem;color:#a8aec8;margin-bottom:8px">Běžné ceny</div>` : ''}
        ${opt('yearly', 'Ročně', '1490 Kč', 'ušetříš 298 Kč oproti měsíčně', !founder)}
        ${opt('monthly', 'Měsíčně', '149 Kč', 'bez závazků', false)}
        <button onclick="closePlanChoice()" style="width:100%;padding:9px;border-radius:10px;border:1px solid var(--border);background:transparent;color:#a8aec8;font-size:.8rem;cursor:pointer;margin-top:4px">Zpět</button>
      </div>
    </div>`;
  host.style.display = 'block';
}
function closePlanChoice() {
  const h = document.getElementById('planChoiceModal');
  if (h) { h.style.display = 'none'; h.innerHTML = ''; }
}

// Dokup AI tokenů – placeholder dokud není Stripe (ADR-053). 1 token = 1 AI akce.
const CREDIT_PACKS = {
  small: { tokens: 10, price: 39 },
  big:   { tokens: 20, price: 69 },
};
function buyCredits(pack) {
  const p = CREDIT_PACKS[pack];
  if (!p) return;
  alert('⚡ Dokup ' + p.tokens + ' AI tokenů za ' + p.price + ' Kč bude brzy dostupný.\n\nPlatební brána Stripe se připravuje. Tokeny se po nákupu připíšou jen na tvůj účet a nepropadají s měsíční obnovou.');
}

// Pro testování – admin může ručně nastavit premium
async function activatePremiumManually(uid, months, tier) {
  tier = tier || 'premium';
  const until = Date.now() + months * 30 * 24 * 60 * 60 * 1000;
  await _set(_ref(_db, `users/${uid}/premium`), {
    type: tier,
    premiumUntil: until,
    activatedAt: Date.now(),
    activatedBy: 'manual'
  });
  await loadPremiumStatus(uid);
  alert(`✅ ${tier==='pro'?'Pro':'Premium'} aktivováno na ${months} měsíců!`);
}

// ══════════════════════════════════════════════════════
//  PENĚŽENKY
// ══════════════════════════════════════════════════════
const WALLET_TYPES = {cash:'💵 Hotovost',account:'🏦 Běžný účet',savings:'🐷 Spořicí',investment:'📈 Investice',card:'💳 Kreditní karta',benefit:'🎁 Benefitní karta',other:'📦 Jiné'};   // v12.95: 🎁 benefity / stravenky (Edenred, Pluxee, Up)

// ══════════════════════════════════════════════════════════════════════
//  TODO-241 (S21, Milan): SMAZANÁ PENĚŽENKA = ZTRACENÁ MĚNA
//  Peněženka nese MĚNU. Když zmizí, transakce sice zůstanou, ale ztratí
//  informaci, v čem byly – a txCZK je pak spočítá kurzem CZK. Nákup za 100 €
//  se sečte jako 100 Kč. Není to schovaná částka, ale ŠPATNÁ částka, a projeví
//  se všude: v součtech, grafech, rodinném souhrnu i ve skóre.
//  (Milanova Kontrola integrity hlásila 52 takových transakcí.)
//
//  Vrátit smazanou peněženku nejde, takže jediná spolehlivá cesta je NENECHAT
//  ji smazat: použitá peněženka se ARCHIVUJE. Zmizí z nabídek, ale zůstane
//  v datech, takže si transakce svou měnu podrží. Prázdnou peněženku, na
//  kterou nic neodkazuje, jde smazat úplně – tam není o co přijít.
// ══════════════════════════════════════════════════════════════════════
function getWallets(D, vcetneArchivu) {
  const all = (D||getData()).wallets || [];
  return vcetneArchivu ? all : all.filter(w => !w.archived);
}
// Vyhledání podle id musí najít I archivovanou – jinak by transakce zase
// ztratila měnu, jen jinou cestou.
function findWallet(id, D) {
  return ((D||getData()).wallets || []).find(w => w.id === id) || null;
}
window.findWallet = findWallet;

// Kolik transakcí na peněžence visí (včetně obou stran přesunů).
function walletUsageCount(id, D) {
  D = D || getData();
  return (D.transactions||[]).filter(t =>
    t && (t.walletId === id || t.wallet === id || t.fromWallet === id || t.toWallet === id || txDalsiMa(t, id))
  ).length;
}
window.walletUsageCount = walletUsageCount;

function renderWalletList() {
  const D = getData(); const ro = viewingUid !== null;
  const el = document.getElementById('walletList'); if(!el) return;
  const wallets = getWallets(D);
  const archiv = getWallets(D, true).filter(w => w.archived);
  if(!wallets.length && !archiv.length) { el.innerHTML='<div class="empty"><div class="ei">👛</div><div class="et">Žádné peněženky. Přidej první!</div></div>'; return; }
  el.innerHTML = wallets.map(w => {
    const bal = computeWalletBalance(w.id, D);
    //  S28 (v12.14, FIX-495, Milan): zůstatek je v MĚNĚ PENĚŽENKY, ale formátoval se fmtB
    //  jako koruny → EUR účet ukazoval „200 Kč“ (zaokrouhleno z 199,50 €). Cizí měna = částka
    //  v její měně s desetinami, pod ní ≈ v základní měně. Korunová peněženka beze změny.
    const _cur = w.currency || 'CZK', _ciz = _cur !== 'CZK';
    const _hl = _ciz ? `${fmtP(bal)} ${curSym(_cur)}` : fmtB(bal);
    const _pod = _ciz ? `≈ ${fmtB(toCZK(bal, _cur))}` : _cur;
    return `<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)">
      <div style="width:40px;height:40px;border-radius:12px;background:${w.color||'#4ade80'}22;border:2px solid ${w.color||'#4ade80'}44;display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex-shrink:0">${WALLET_TYPES[w.type]?.split(' ')[0]||'👛'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:.9rem">${w.name}</div>
        <div style="font-size:.74rem;color:var(--text3)">${WALLET_TYPES[w.type]||'Jiné'} · ${w.currency||'CZK'}</div>
        ${kartaInfoHTML(w, D)}
      </div>
      <div style="text-align:right">
        <div style="font-weight:700;font-size:.95rem;color:${bal>=0?'var(--income)':'var(--expense)'};white-space:nowrap">${_hl}</div>
        <div style="font-size:.7rem;color:${_ciz?'#a8aec8':'var(--text3)'};white-space:nowrap">${_pod}</div>
      </div>
      ${!ro?`<div style="display:flex;gap:4px"><button class="btn btn-edit btn-icon btn-sm" onclick="editWallet('${w.id}')">✎</button><button class="btn btn-danger btn-icon btn-sm" onclick="deleteWallet('${w.id}')" title="Smazat nebo archivovat">✕</button></div>`:''}
    </div>`;
  }).join('')
  // TODO-241: archivované se ukazují zvlášť a jde je vrátit. Kdyby zmizely
  //   úplně, uživatel by nevěděl, kam se poděly, a marně by je zakládal znovu.
  + (archiv.length ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">
      <div style="font-size:.7rem;text-transform:uppercase;letter-spacing:.06em;color:#a8aec8;margin-bottom:4px">📦 Archivované</div>
      <div style="font-size:.72rem;color:#a8aec8;margin-bottom:8px;line-height:1.5">Nenabízejí se při zadávání, ale jejich transakce si drží měnu i historii.</div>
      ${archiv.map(w=>`<div style="display:flex;align-items:center;gap:12px;padding:8px 0;opacity:.7">
        <div style="width:32px;height:32px;border-radius:10px;background:var(--surface3);display:flex;align-items:center;justify-content:center;flex-shrink:0">${WALLET_TYPES[w.type]?.split(' ')[0]||'👛'}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:.84rem;font-weight:600">${w.name}</div>
          <div style="font-size:.7rem;color:#a8aec8">${w.currency||'CZK'} · ${walletUsageCount(w.id,D)} transakcí</div>
        </div>
        ${!ro?`<button class="btn btn-ghost btn-sm" onclick="unarchiveWallet('${w.id}')">↩ Vrátit</button>`:''}
      </div>`).join('')}
    </div>` : '');
  // Refresh transfer dropdowns
  renderTransferDropdowns(wallets);
  // Virtuální peněženka – cíle spoření (TODO-056)
  if (typeof onPenezenkyRender === 'function') onPenezenkyRender();
}

// S25 (v11.30, Milan): ZŮSTATEK KE DNI. Peněženka může mít `balanceDate` = den, ke kterému
//   `balance` platí (konec dne). Transakce do toho dne jsou v zůstatku už obsažené – dnešní
//   zůstatek nemění, jen dopočítají historii. Bez `balanceDate` = počáteční stav před všemi
//   transakcemi (původní chování, staré peněženky se nemění).
//   Transakce ze STEJNÉHO dne: z importu výpisu = obsažená; ručně zapsaná až po nastavení
//   zůstatku (podle času vzniku vs. `balanceSetAt`) = až po něm.
function _txVytvorenoMs(t) {
  if (typeof t.createdAt === 'number') return t.createdAt;
  if (typeof t.id === 'number' && t.id > 1e13) { const ms = Math.floor(t.id / 16); if (ms > 1.5e12 && ms < 4.2e12) return ms; }   // genTxId
  const m = /^id(\d{13})/.exec(String(t.id || '')); return m ? +m[1] : null;                                                          // uid()
}
function _walletTxPoStavu(t, w) {   // true = transakce NENÍ v zadaném zůstatku (přičte se k němu)
  if (!w || !w.balanceDate) return true;
  const d = String(t.date || '').slice(0, 10);
  if (d > w.balanceDate) return true;
  if (d < w.balanceDate) return false;
  if (t.src === 'import') return false;
  const c = _txVytvorenoMs(t);
  return !!(c && w.balanceSetAt && c > w.balanceSetAt);
}
//  v12.95 (Milan: „placení bodovou i platební kartou zároveň“): ZAPLACENO VÍCE ZPŮSOBY.
//  t.dalsiPlatby = [{ wallet, amount }] – část platby šla z jiné peněženky (🎁 Edenred, stravenky, druhá karta).
//  Transakce zůstává jedna (statistiky, kategorie, účtenka beze změny); hlavní peněženka t.wallet nese
//  zbytek (částka − další platby), další peněženky svou část. Částky jsou v měně transakce.
function txDalsiPlatby(t) { return (t && Array.isArray(t.dalsiPlatby)) ? t.dalsiPlatby.filter(p => p && p.wallet && (parseFloat(p.amount) || 0) > 0) : []; }
function txDalsiMa(t, wid) { return txDalsiPlatby(t).some(p => p.wallet === wid); }
function txNaPenezence(t, wid) { return !!t && (t.wallet === wid || txDalsiMa(t, wid)); }
function txPodilPenezenky(t, wid) {
  if (!t) return 0;
  const dp = txDalsiPlatby(t), cela = t.amount || 0;
  if (t.wallet === wid) return Math.max(0, Math.round((cela - dp.reduce((a, p) => a + (parseFloat(p.amount) || 0), 0)) * 100) / 100);
  const p = dp.find(x => x.wallet === wid); return p ? (parseFloat(p.amount) || 0) : 0;
}
function _walletTxZnak(t, wid) {
  const a = wid ? txPodilPenezenky(t, wid) : (t.amount || 0);
  return t.type === 'income' ? a : t.type === 'expense' ? -a : 0;
}

function computeWalletBalance(walletId, D) {
  D = D || getData();
  const wallet = findWallet(walletId, D);
  const txs = (D.transactions||[]).filter(t => txNaPenezence(t, walletId));
  return (wallet?.balance || 0) + txs.reduce((a,t) => a + (_walletTxPoStavu(t, wallet) ? _walletTxZnak(t, walletId) : 0), 0);
}
// Zůstatek peněženky na KONCI dne `den` ('YYYY-MM-DD') – pro graf zůstatku den po dni.
function walletBalanceAt(walletId, D, den) {
  D = D || getData();
  const w = findWallet(walletId, D);
  let b = w?.balance || 0;
  (D.transactions||[]).forEach(t => {
    if (!txNaPenezence(t, walletId)) return;
    const s = _walletTxZnak(t, walletId); if (!s) return;
    const d = String(t.date || '').slice(0, 10);
    if (_walletTxPoStavu(t, w)) { if (d <= den) b += s; }
    else if (d > den) b -= s;
  });
  return b;
}
window.walletBalanceAt = walletBalanceAt;
Object.assign(window, { txDalsiPlatby, txDalsiMa, txNaPenezence, txPodilPenezenky });

// Zůstatek peněženky přepočtený na CZK (pro sumarizaci majetku/dashboardu)
function walletBalanceCZK(walletId, D) {
  D = D || getData();
  const w = findWallet(walletId, D);
  const bal = computeWalletBalance(walletId, D);
  return (typeof toCZK==='function') ? toCZK(bal, w?.currency||'CZK') : bal;
}

function renderTransferDropdowns(wallets) {
  const D = getData();
  const goals = (D.wishes||[]).filter(w=>w.isGoal && w.done!==true);
  const walletOpts = wallets.map(w => `<option value="${w.id}">${WALLET_TYPES[w.type]?.split(' ')[0]||'👛'} ${w.name} (${w.currency||'CZK'})</option>`).join('');
  const goalOpts = goals.length ? `<optgroup label="🎯 Virtuální peněženka – cíle">`
        + goals.map(g=>`<option value="goal:${g.id}">🎯 ${g.name}</option>`).join('')
        + `</optgroup>` : '';
  //  FIX-494: překreslení (i ze synchronizace) nesmí tiše vrátit výběr na první peněženku –
  //  dopočet kurzu by pak patřil jiné dvojici, než do které převod odejde.
  const _plnit = (sel) => { if(!sel) return; const v = sel.value; sel.innerHTML = walletOpts + goalOpts;
    if(v && [...sel.options].some(o => o.value === v)) sel.value = v; };
  // transferFrom: peněženky + virtuální cíle (lze převést i Z cíle zpět)
  _plnit(document.getElementById('transferFrom'));
  // transferTo: peněženky + virtuální cíle
  _plnit(document.getElementById('transferTo'));
  const d = document.getElementById('transferDate');
  if(d && !d.value) d.value = (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  if(typeof updatePrevodConv === 'function') updatePrevodConv();
}

function openWalletModal() {
  ['editWalletId','walletName','walletBalance'].forEach(id=>document.getElementById(id).value='');
  { const bd=document.getElementById('walletBalanceDate'); if(bd) bd.value=(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)); }   // S25: nová peněženka = zůstatek k dnešku
  document.getElementById('walletType').value='account';
  document.getElementById('walletCurrency').value='CZK';
  document.getElementById('walletColor').value='#4ade80';
  ['walletLimit','walletPoplatek','walletSplatnost'].forEach(id=>{ const e=document.getElementById(id); if(e) e.value=''; });   // v12.95
  if(typeof walletTypZmena==='function') walletTypZmena();
  document.getElementById('walletModalTitle').textContent='Přidat peněženku';
  document.getElementById('modalWallet').classList.add('open');
}
function editWallet(id) {
  const w = findWallet(id); if(!w) return;
  document.getElementById('editWalletId').value=id;
  document.getElementById('walletName').value=w.name;
  document.getElementById('walletType').value=w.type||'account';
  document.getElementById('walletCurrency').value=w.currency||'CZK';
  document.getElementById('walletBalance').value=w.balance||0;
  { const bd=document.getElementById('walletBalanceDate'); if(bd) bd.value=w.balanceDate||''; }   // S25: prázdné = počáteční stav
  document.getElementById('walletColor').value=w.color||'#4ade80';
  { const _v=(id,v)=>{ const e=document.getElementById(id); if(e) e.value=(v==null?'':v); }; _v('walletLimit',w.limit); _v('walletPoplatek',w.poplatekPct); _v('walletSplatnost',w.splatnostDni);
    _v('walletVypisDen',w.vypisDen); _v('walletSplatnostDen',w.splatnostDen); _v('walletUrok',w.urokPct);   // v12.98
    const _a=document.getElementById('walletAutoPlatba'); if(_a) _a.checked=!!w.autoPlatba; }   // v12.95
  if(typeof walletTypZmena==='function') walletTypZmena();
  document.getElementById('walletModalTitle').textContent='Upravit peněženku';
  document.getElementById('modalWallet').classList.add('open');
}
function saveWallet() {
  const eid=document.getElementById('editWalletId').value;
  const name=document.getElementById('walletName').value.trim();
  if(!name){alert('Zadej název');return;}
  // S25 (v11.30): zachovat ostatní pole peněženky (dřív se objekt skládal znovu a ztrácela se např. archivace)
  const old = eid ? findWallet(eid, S) : null;
  const w={...(old||{}),id:eid||uid(),name,type:document.getElementById('walletType').value,currency:document.getElementById('walletCurrency').value,balance:parseFloat(document.getElementById('walletBalance').value)||0,color:document.getElementById('walletColor').value};
  const bdEl=document.getElementById('walletBalanceDate'); const bd=bdEl?bdEl.value:'';
  if(/^\d{4}-\d{2}-\d{2}$/.test(bd)){
    if(!old || old.balance!==w.balance || old.balanceDate!==bd || !old.balanceSetAt) w.balanceSetAt=Date.now();
    w.balanceDate=bd;
  } else { delete w.balanceDate; delete w.balanceSetAt; }   // bez data = počáteční stav (žádné undefined do Firebase)
  //  v12.95 (Milan: kreditka s limitem 20 000, poplatek 1 % hned při čerpání, splatnost 45 dní od čerpání)
  if(w.type==='card'){
    const _n=id=>{ const v=parseFloat(String((document.getElementById(id)||{}).value||'').replace(',','.')); return isFinite(v)&&v>0?v:null; };
    const lim=_n('walletLimit'), pop=_n('walletPoplatek'), spl=_n('walletSplatnost');
    if(lim) w.limit=lim; else delete w.limit;
    if(pop!=null && pop<20) w.poplatekPct=pop; else delete w.poplatekPct;
    if(spl) w.splatnostDni=Math.round(spl); else delete w.splatnostDni;
    //  v12.98 (Milan: „bezúročné období se počítá vždy od 6. dne v měsíci, 5. den následujícího měsíce výpis,
    //  uhradit do 20. dne; úrok 22,9 % p.a.; automatická platba“) – výpisový cyklus banky
    const vd=_n('walletVypisDen'), sd=_n('walletSplatnostDen'), ur=_n('walletUrok');
    if(vd&&vd<=31) w.vypisDen=Math.round(vd); else delete w.vypisDen;
    if(sd&&sd<=31) w.splatnostDen=Math.round(sd); else delete w.splatnostDen;
    if(ur!=null&&ur<100) w.urokPct=ur; else delete w.urokPct;
    if((document.getElementById('walletAutoPlatba')||{}).checked) w.autoPlatba=true; else delete w.autoPlatba;
  } else { delete w.limit; delete w.poplatekPct; delete w.splatnostDni; delete w.vypisDen; delete w.splatnostDen; delete w.urokPct; delete w.autoPlatba; }
  if(!S.wallets) S.wallets=[];
  if(eid){const i=S.wallets.findIndex(x=>x.id===eid);if(i>=0)S.wallets[i]=w;}
  else S.wallets.push(w);
  save(); closeModal('modalWallet'); renderWalletList();
}
function deleteWallet(id) {
  if(viewingUid) return;
  const w = findWallet(id, S);
  if(!w) return;
  const pocet = walletUsageCount(id, S);
  const mena = w.currency || 'CZK';

  if(pocet === 0){
    // Na nic neodkazuje → smazat je bezpečné, není o co přijít.
    if(!confirm(`Smazat peněženku „${w.name}"?\n\nŽádná transakce ji nepoužívá, takže se nic neztratí.`)) return;
    S.wallets = (S.wallets||[]).filter(x => x.id !== id);
    save(); renderWalletList();
    if(typeof showToast==='function') showToast('Peněženka smazána');
    return;
  }

  // TODO-241: použitou peněženku NELZE smazat, jen archivovat. Kdyby zmizela,
  //   ztratí se měna a částky by se přepočítaly kurzem CZK – tiše a špatně.
  const varovani = mena !== 'CZK'
    ? `\n\n⚠️ Peněženka je v ${mena}. Kdyby zmizela, appka by u těch transakcí nevěděla, v jaké měně byly, a spočítala by je jako koruny – částky by byly řádově jinde.`
    : '';
  if(!confirm(
      `Peněženku „${w.name}" používá ${pocet} ${pocet===1?'transakce':(pocet<5?'transakce':'transakcí')}.`
    + `${varovani}\n\nProto ji nelze smazat, ale můžeme ji ARCHIVOVAT:`
    + `\n· zmizí z nabídek při zadávání`
    + `\n· transakce si podrží měnu i historii`
    + `\n· kdykoli ji můžeš vrátit zpět`
    + `\n\nArchivovat?`)) return;

  w.archived = true;
  save(); renderWalletList();
  if(typeof showToast==='function') showToast(`📦 „${w.name}" archivována`);
}

function unarchiveWallet(id) {
  if(viewingUid) return;
  const w = findWallet(id, S); if(!w) return;
  delete w.archived;
  save(); renderWalletList();
  if(typeof showToast==='function') showToast(`„${w.name}" vrácena mezi aktivní`);
}
window.unarchiveWallet = unarchiveWallet;
// Najdi ID kategorie podle jména v reálných datech uživatele (žádné vymyšlené ID)
function findCatIdByName(name){
  const D = getData();
  const cat = (D.categories||[]).find(c => c.name === name);
  return cat ? cat.id : undefined;
}

// ── Měnový přepočet do CZK (sdílí kurzy s debts.js _FX_RATES) ──
function toCZK(amount, currency){
  if(!currency || currency==='CZK') return amount;
  const rates = (typeof _FX_RATES!=='undefined') ? _FX_RATES : {EUR:25.3,USD:23.1,PLN:5.7,GBP:29.5,CHF:26.8,HUF:0.062};
  const r = rates[currency] || 1;
  return amount * r;
}
// ══════════════════════════════════════════════════════
//  S28 (v12.13, FIX-494, Milan): PŘESUN S RŮZNOU MĚNOU – i mimo ➕ Přidat.
//  FIX-176 (v8.59) opravil jen formulář ➕ Přidat → ↔️ Přesun (debts.js). Peněženky →
//  🔄 Převod a šablony přesunu dál psaly do cílové peněženky surové číslo
//  (2 530 Kč → +2 530 €). Teď všechny tři cesty zapisují pár přes presunPar():
//  připsaná částka = zadaná (skutečně připsaná, po poplatku / kurzu banky), jinak
//  křížový kurz ČNB přes CZK. Tvar obou nohou je stejný jako v debts.js (saveTx).
//  Skutečnou částku u šablony (zapsané kurzem dne) Milan opraví klepnutím na příjem
//  v Transakcích – úprava drží transferId (Object.assign).
// ══════════════════════════════════════════════════════
function presunPar(o) {
  const amt = Math.round((parseFloat(o.amt) || 0) * 100) / 100;
  const curF = _walletCur(o.from), curT = _walletCur(o.to);
  let inAmt = amt;
  if (curF !== curT) {
    const v = parseFloat(o.inAmt);
    inAmt = Math.round(((isFinite(v) && v > 0) ? v : amt * _fxToCzk(curF) / _fxToCzk(curT)) * 100) / 100;
  }
  const czk = (curF !== 'CZK' || curT !== 'CZK') ? Math.round(amt * _fxToCzk(curF) * 100) / 100 : null;
  const transferId = o.transferId || uid();
  const spol = { name: o.name, date: o.date, note: o.note, transferId, category: 'transfer', catId: 'transfer', amtCZK: czk };
  return [
    Object.assign({ id: uid() }, spol, { amount: amt, amt, type: 'expense', wallet: o.from || null }),
    Object.assign({ id: uid() }, spol, { amount: inAmt, amt: inAmt, type: 'income', wallet: o.to || null }),
  ];
}
window.presunPar = presunPar;
// ══════════════════════════════════════════════════════
//  v12.95 (S30, Milan: „úvěrová karta s limitem 20 000 … bezúročně se musí vrátit za 45 dní“;
//  „1 % se strhává hned po čerpání a začíná běžet lhůta 45 dnů“)
//  cesta: Peněženky a karty → ✎ u 💳 Kreditní karty → Limit · Poplatek za čerpání % · Splatnost (dní)
//  • čerpání = přesun z kreditky jinam (na běžný účet) → hned se zapíše poplatek (výdaj Banka → Poplatky za kartu)
//  • každé čerpání (i poplatek a platba kartou) má vlastní lhůtu = datum + splatnost; splátky (přesun NA kartu)
//    umořují nejstarší čerpání (FIFO). Nejbližší lhůta → řádek karty, Dashboard, Budoucí platby.
// ══════════════════════════════════════════════════════
function _kartaIsoPlus(iso, dni) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3] + dni), p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function _kartaDniMezi(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }
function kartaPoplatekTx(fromWalletId, amt, date, transferId, D) {
  D = D || (typeof S !== 'undefined' ? S : null);
  const w = ((D && D.wallets) || []).find(x => x && x.id === fromWalletId);
  const pct = w && w.type === 'card' ? parseFloat(w.poplatekPct) || 0 : 0;
  const castka = Math.round((parseFloat(amt) || 0) * pct) / 100;
  if (!(pct > 0) || !(castka > 0) || !date) return null;
  const cats = (D && D.categories) || [];
  const c = cats.find(x => x && x.id === 'cat12') || cats.find(x => x && /^banka$/i.test(String(x.name || '').trim()) && x.type !== 'income')
         || cats.find(x => x && /^poplatky$/i.test(String(x.name || '').trim()) && x.type !== 'income') || null;
  const sub = c ? ((c.subs || []).find(x => /poplatky za kartu/i.test(String(x))) || (c.subs || []).find(x => /^poplatky$/i.test(String(x))) || '') : '';
  const tx = { id: uid(), type: 'expense', name: 'Poplatek za čerpání – ' + w.name, amount: castka, amt: castka, date,
    wallet: w.id, catId: c ? c.id : '', category: c ? c.id : '', note: String(pct).replace('.', ',') + ' % z čerpání ' + fmtP(amt) + ' Kč', poplatekK: transferId || null };
  if (sub) tx.subcat = sub;
  return tx;
}
//  Přesun přes presunPar + poplatek, když jde z kreditky (šablony přesunu)
function presunParSPoplatkem(o) {
  const par = presunPar(o);
  const f = kartaPoplatekTx(o.from, par[0].amount, o.date, par[0].transferId);
  return f ? par.concat(f) : par;
}
//  v12.98 · VÝPISOVÝ CYKLUS (Milan: „Bezúročné období se počítá vždy od 6. dne v měsíci. Pátý den následujícího
//  měsíce vám vystavíme výpis. V něm se dozvíte, kolik máte uhradit do 20. dne stejného měsíce.“ · „18. 12. končí
//  bezúročné období a provede se automatická platba“ – 20. 12. 2026 je neděle → banka strhne v pátek 18. 12.)
//  Čerpání ze dne d jde na výpis s datem vypisDen (téhož měsíce, je-li d ≤ vypisDen, jinak dalšího) a splatné je
//  splatnostDen téhož měsíce jako výpis; připadne-li na víkend, posune se na předchozí pátek.
function _kartaDatum(y, m, den) { const dim = new Date(y, m + 1, 0).getDate(), p = n => String(n).padStart(2, '0');
  return y + '-' + p(m + 1) + '-' + p(Math.min(den, dim)); }
function kartaVypisASplatnost(w, iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m || !w || !w.vypisDen) return null;
  let y = +m[1], mo = +m[2] - 1; const d = +m[3];
  if (d > w.vypisDen) { mo++; if (mo > 11) { mo = 0; y++; } }
  const vypis = _kartaDatum(y, mo, w.vypisDen);
  let sy = y, sm = mo; const sd = w.splatnostDen || 20;
  if (sd <= w.vypisDen) { sm++; if (sm > 11) { sm = 0; sy++; } }   // splatnost dřív než výpis → až další měsíc
  const s = new Date(sy, sm, Math.min(sd, new Date(sy, sm + 1, 0).getDate()));
  while (s.getDay() === 0 || s.getDay() === 6) s.setDate(s.getDate() - 1);   // víkend → předchozí pracovní den
  const p = n => String(n).padStart(2, '0');
  return { vypis, splatnost: s.getFullYear() + '-' + p(s.getMonth() + 1) + '-' + p(s.getDate()) };
}
function kartaStav(w, D, dnesIso) {
  D = D || getData();
  const dnes = dnesIso || (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const spl = parseInt(w && w.splatnostDni) || 0;
  const cerp = []; let kredit = 0;
  const zac = (w && w.balance) || 0;
  if (zac < 0) cerp.push({ d: w.balanceDate || '', zbyva: -zac }); else kredit += zac;
  (D.transactions || []).filter(t => txNaPenezence(t, w.id) && _walletTxPoStavu(t, w))
    .map(t => ({ d: String(t.date || '').slice(0, 10), s: _walletTxZnak(t, w.id) }))
    .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)
    .forEach(p => { if (p.s < 0) cerp.push({ d: p.d, zbyva: -p.s }); else if (p.s > 0) kredit += p.s; });
  cerp.forEach(c => { const k = Math.min(c.zbyva, kredit); c.zbyva = Math.round((c.zbyva - k) * 100) / 100; kredit -= k; });
  const otevrene = cerp.filter(c => c.zbyva > 0.005).map(c => {
    const vs = w && w.vypisDen && c.d ? kartaVypisASplatnost(w, c.d) : null;   // v12.98: výpisový cyklus má přednost
    return Object.assign(c, vs ? { splatnost: vs.splatnost, vypis: vs.vypis } : { splatnost: spl && c.d ? _kartaIsoPlus(c.d, spl) : '' });
  });
  const bal = computeWalletBalance(w.id, D);
  const vycerpano = Math.max(0, Math.round(-bal * 100) / 100), limit = parseFloat(w && w.limit) || 0;
  let nejblizsi = null;
  otevrene.filter(c => c.splatnost).forEach(c => {
    if (!nejblizsi || c.splatnost < nejblizsi.datum) nejblizsi = { datum: c.splatnost, castka: 0 };
  });
  if (nejblizsi) { nejblizsi.castka = Math.round(otevrene.filter(c => c.splatnost === nejblizsi.datum).reduce((a, c) => a + c.zbyva, 0) * 100) / 100;
    nejblizsi.dni = _kartaDniMezi(dnes, nejblizsi.datum); }
  if (nejblizsi && nejblizsi.dni >= 0 && w && w.vypisDen) nejblizsi.naVypisu = otevrene.some(c => c.splatnost === nejblizsi.datum && c.vypis && c.vypis <= dnes);
  //  v12.98: úrok z čerpání po splatnosti (odhad: sazba p.a. × dny od čerpání ÷ 365)
  const sazba = parseFloat(w && w.urokPct) || 0;
  const urok = sazba > 0 ? Math.round(otevrene.filter(c => c.splatnost && c.splatnost < dnes && c.d)
    .reduce((a, c) => a + c.zbyva * sazba / 100 * Math.max(0, _kartaDniMezi(c.d, dnes)) / 365, 0)) : 0;
  return { vycerpano, limit, volne: limit ? Math.round((limit - vycerpano) * 100) / 100 : null, otevrene, nejblizsi, urok, nadLimit: !!(limit && vycerpano > limit + 0.5) };
}
//  Řádek pod kartou v seznamu peněženek a upozornění na Dashboardu
function kartaInfoHTML(w, D) {
  if (!w || w.type !== 'card' || !(w.limit || w.splatnostDni || w.poplatekPct || w.vypisDen)) return '';
  const k = kartaStav(w, D), n = k.nejblizsi, fd = iso => { const p = iso.split('-'); return (+p[2]) + '. ' + (+p[1]) + '.'; };
  const parts = [];
  if (k.limit) parts.push(`vyčerpáno <b style="color:${k.nadLimit ? 'var(--expense)' : '#e8eaf2'}">${fmtB(k.vycerpano)}</b> z ${fmtB(k.limit)} · volné ${fmtB(Math.max(0, k.volne))}`);
  else if (k.vycerpano) parts.push(`vyčerpáno <b>${fmtB(k.vycerpano)}</b>`);
  if (n) parts.push(n.dni < 0 ? `<b style="color:var(--expense)">⚠️ ${fmtB(n.castka)} po splatnosti od ${fd(n.datum)} – hrozí úrok</b>`
    : `${w.autoPlatba ? '🤖 automaticky se strhne' : 'splať'} <b style="color:${n.dni <= 5 ? 'var(--debt)' : '#e8eaf2'}">${fmtB(n.castka)} ${w.autoPlatba ? '' : 'do '}${fd(n.datum)}</b> (${n.dni === 0 ? 'dnes' : n.dni === 1 ? 'zítra' : 'za ' + n.dni + ' dní'}${w.vypisDen && n.naVypisu === false ? ', bude na příštím výpisu' : ''})`);
  else if (!k.vycerpano && (w.splatnostDni || w.vypisDen)) parts.push('nic nesplácíš ✅');
  if (k.urok > 0) parts.push(`<b style="color:var(--expense)">úrok ≈ ${fmtB(k.urok)}</b>`);
  if (w.vypisDen) parts.push(`výpis ${w.vypisDen}. · splatnost ${w.splatnostDen || 20}.${w.urokPct ? ' · úrok ' + String(w.urokPct).replace('.', ',') + ' % p.a.' : ''}`);
  if (w.poplatekPct) parts.push(`poplatek ${String(w.poplatekPct).replace('.', ',')} % z čerpání`);
  return parts.length ? `<div style="font-size:.72rem;color:#a8aec8;margin-top:3px;line-height:1.5">💳 ${parts.join(' · ')}</div>` : '';
}
function kartyUpozorneni(D) {
  D = D || getData();
  return getWallets(D).filter(w => w.type === 'card' && (w.splatnostDni || w.limit || w.vypisDen)).map(w => {
    const k = kartaStav(w, D), n = k.nejblizsi, fd = iso => { const p = iso.split('-'); return (+p[2]) + '. ' + (+p[1]) + '.'; };
    if (n && n.dni < 0) return `🔴 ${escHtml(w.name)}: ${fmtB(n.castka)} je po splatnosti od ${fd(n.datum)} – splať co nejdřív, jinak se platí úrok.`;
    if (n && n.dni <= 5) return w.autoPlatba ? `💳 ${escHtml(w.name)}: ${fd(n.datum)} se automaticky strhne ${fmtB(n.castka)} – měj tolik na účtu.`
      : `💳 ${escHtml(w.name)}: splať ${fmtB(n.castka)} do ${fd(n.datum)} (${n.dni === 0 ? 'dnes' : n.dni === 1 ? 'zítra' : 'za ' + n.dni + ' dní'}), ať zůstane bez úroku.`;
    if (k.nadLimit) return `⚠️ ${escHtml(w.name)}: vyčerpáno ${fmtB(k.vycerpano)} – víc než limit ${fmtB(k.limit)}.`;
    return '';
  }).filter(Boolean);
}
//  Budoucí platby: nejbližší lhůty kreditek (splátka = přesun z účtu na kartu)
function kartySplatkyBudouci(D, odIso, doIso) {
  const out = [];
  getWallets(D).filter(w => w.type === 'card' && (w.splatnostDni || w.vypisDen)).forEach(w => {
    const sk = {};
    kartaStav(w, D, odIso).otevrene.forEach(c => { if (!c.splatnost || c.splatnost > doIso) return; const d = c.splatnost < odIso ? odIso : c.splatnost; sk[d] = (sk[d] || 0) + c.zbyva; });
    Object.keys(sk).forEach(d => out.push({ wallet: w, datum: d, castka: Math.round(sk[d] * 100) / 100, poSplatnosti: d === odIso && kartaStav(w, D, odIso).otevrene.some(c => c.splatnost && c.splatnost < odIso) }));
  });
  return out;
}
function walletTypZmena() {
  const t = (document.getElementById('walletType') || {}).value, b = document.getElementById('walletKartaBox');
  if (b) b.style.display = t === 'card' ? 'block' : 'none';
}
Object.assign(window, { kartaVypisASplatnost, kartaPoplatekTx, presunParSPoplatkem, kartaStav, kartaInfoHTML, kartyUpozorneni, kartySplatkyBudouci, walletTypZmena });
// ── v12.95: ➕ Zaplaceno více způsoby – formulář transakce (Transakce → + → Výdaj) ──
function _txDalsiNaplnSelect(vybrano) {
  const sel = document.getElementById('txDalsiWallet'); if (!sel) return;
  const hl = (document.getElementById('txWalletId') || {}).value || '';
  const ws = getWallets(getData()).filter(w => w.id !== hl);
  //  benefitní karty nahoře – nejčastější případ (Edenred + karta)
  ws.sort((a, b) => (b.type === 'benefit') - (a.type === 'benefit'));
  sel.innerHTML = ws.map(w => `<option value="${w.id}" ${w.id === vybrano ? 'selected' : ''}>${WALLET_TYPES[w.type]?.split(' ')[0] || '👛'} ${escHtml(w.name)}</option>`).join('');
}
function txDalsiReset() {
  const c = document.getElementById('txDalsi'); if (c) c.checked = false;
  const o = document.getElementById('txDalsiOpts'); if (o) o.style.display = 'none';
  const a = document.getElementById('txDalsiAmt'); if (a) a.value = '';
  const i = document.getElementById('txDalsiInfoTxt'); if (i) i.innerHTML = '';
}
function txDalsiPrepni() {
  const on = !!(document.getElementById('txDalsi') || {}).checked;
  const o = document.getElementById('txDalsiOpts'); if (o) o.style.display = on ? 'block' : 'none';
  if (on) { _txDalsiNaplnSelect((document.getElementById('txDalsiWallet') || {}).value); txDalsiInfo(); }
}
function txDalsiNacti(t) {
  txDalsiReset();
  const dp = txDalsiPlatby(t); if (!dp.length) return;
  const c = document.getElementById('txDalsi'); if (c) c.checked = true;
  const o = document.getElementById('txDalsiOpts'); if (o) o.style.display = 'block';
  _txDalsiNaplnSelect(dp[0].wallet);
  const a = document.getElementById('txDalsiAmt'); if (a) a.value = dp[0].amount;
  txDalsiInfo();
}
function txDalsiInfo() {
  const el = document.getElementById('txDalsiInfoTxt'); if (!el) return;
  const cela = parseFloat((document.getElementById('txAmt') || {}).value) || 0, cast = parseFloat((document.getElementById('txDalsiAmt') || {}).value) || 0;
  const hl = findWallet((document.getElementById('txWalletId') || {}).value || '');
  const dw = findWallet((document.getElementById('txDalsiWallet') || {}).value || '');
  if (!hl) { el.innerHTML = '<span style="color:var(--debt)">Nahoře vyber hlavní peněženku (z ní jde zbytek).</span>'; return; }
  el.innerHTML = cela > 0 && cast > 0 && cast < cela
    ? `${escHtml(dw ? dw.name : '')} <b>${fmtP(cast)}</b> + ${escHtml(hl.name)} <b>${fmtP(Math.round((cela - cast) * 100) / 100)}</b> = ${fmtP(cela)}. Do statistik jde jednou celá částka, zůstatek se odečte z obou.`
    : 'Zadej, kolik šlo z druhé peněženky – zbytek se odečte z hlavní.';
}
//  null = nic; {chyba} = nejde uložit; [{wallet, amount}] = uložit
function txDalsiZFormulare(cela, hlavniId) {
  if (!(document.getElementById('txDalsi') || {}).checked) return null;
  const w = (document.getElementById('txDalsiWallet') || {}).value || '', a = Math.round((parseFloat((document.getElementById('txDalsiAmt') || {}).value) || 0) * 100) / 100;
  if (!hlavniId) return { chyba: 'U „Zaplaceno více způsoby“ vyber nahoře hlavní peněženku.' };
  if (!w || w === hlavniId) return { chyba: 'Druhá peněženka musí být jiná než hlavní.' };
  if (!(a > 0) || !(a < cela)) return { chyba: 'Částka z druhé peněženky musí být větší než 0 a menší než celá platba.' };
  if ((findWallet(w) || {}).currency !== (findWallet(hlavniId) || {}).currency && ((findWallet(w) || {}).currency || 'CZK') !== ((findWallet(hlavniId) || {}).currency || 'CZK'))
    return { chyba: 'Obě peněženky musí být ve stejné měně.' };
  return [{ wallet: w, amount: a }];
}
Object.assign(window, { txDalsiReset, txDalsiPrepni, txDalsiNacti, txDalsiInfo, txDalsiZFormulare });
function _presunMena(v, cur) { return fmtP(v) + ' ' + (cur === 'CZK' ? 'Kč' : cur); }

//  Peněženky → 🔄 Převod: pole „Připsat do cílové peněženky“ jen při různých měnách,
//  předvyplněné kurzem ČNB, dokud do něj uživatel nesáhne (vzor updateTransferConv v debts.js).
let _prevodConvTouched = false;
function updatePrevodConv() {
  const row = document.getElementById('prevodConvRow'); if (!row) return;
  const from = document.getElementById('transferFrom')?.value || '';
  const to = document.getElementById('transferTo')?.value || '';
  const cel = from.startsWith('goal:') || to.startsWith('goal:');
  const curF = cel && from.startsWith('goal:') ? 'CZK' : _walletCur(from), curT = _walletCur(to);
  const cl = document.getElementById('prevodAmtCur'); if (cl) cl.textContent = curF === 'CZK' ? 'Kč' : curF;
  if (cel || !from || !to || from === to || curF === curT) { row.style.display = 'none'; return; }
  row.style.display = 'block';
  const cc = document.getElementById('prevodConvCur'); if (cc) cc.textContent = curT === 'CZK' ? 'Kč' : curT;
  const amt = parseFloat(document.getElementById('transferAmt')?.value) || 0;
  const cross = _fxToCzk(curF) / _fxToCzk(curT);
  if (!_prevodConvTouched) { const f = document.getElementById('prevodConvAmt'); if (f) f.value = amt > 0 ? String(Math.round(amt * cross * 100) / 100) : ''; }
  const h = document.getElementById('prevodConvHint');
  if (h) h.textContent = `Předvyplněno kurzem ČNB (1 ${curF} ≈ ${Math.round(cross * 10000) / 10000} ${curT}) – uprav podle skutečně připsané částky (poplatek, kurz banky).`;
}
function _prevodVycisti() {
  ['transferAmt', 'transferNote', 'prevodConvAmt'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
  _prevodConvTouched = false;
}
//  FIX-494: zůstatky se po převodu ukázaly až po přepnutí stránky – save() jen ukládá,
//  stránku překreslí až renderPage(). Výsledek převodu (#transferResult) leží mimo překreslovanou část.
function _prevodHotovo(html) {
  _prevodVycisti();
  if (typeof renderPage === 'function') renderPage();
  updatePrevodConv();
  const r = document.getElementById('transferResult'); if (r) r.innerHTML = html;
  setTimeout(() => { const x = document.getElementById('transferResult'); if (x) x.innerHTML = ''; }, 4000);
}

function doTransfer() {
  const from=document.getElementById('transferFrom').value;
  const to=document.getElementById('transferTo').value;
  let amt=parseFloat(document.getElementById('transferAmt').value)||0;
  const date=document.getElementById('transferDate').value||(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const note=document.getElementById('transferNote').value.trim();
  if(!from||!to){alert('Vyber obě peněženky');return;}
  if(from===to){alert('Peněženky musí být různé');return;}
  if(amt<=0){alert('Zadej částku');return;}

  // PŘEVOD Z VIRTUÁLNÍHO CÍLE ZPĚT NA PENĚŽENKU (from = goal:ID)
  if(from.startsWith('goal:')) {
    const goalId = from.slice(5);
    const D = getData();
    const goal = (D.wishes||[]).find(w=>w.id===goalId);
    if(!goal){alert('Cíl nenalezen');return;}
    if(to.startsWith('goal:')){alert('Převod mezi cíli není podporován');return;}
    const wDest = findWallet(to);
    const destCur = wDest?.currency || 'CZK';
    // Z cíle (CZK) na peněženku v její měně
    const savedNow = (typeof goalGetSaved==='function')?goalGetSaved(goalId):0;
    if(amt > savedNow){ alert(`V cíli je naspořeno jen ${fmtB(savedNow)}. Nelze vybrat víc.`); return; }
    // Přepočet CZK → měna cílové peněženky
    const rate = (destCur==='CZK')?1:((typeof _FX_RATES!=='undefined'?_FX_RATES[destCur]:1)||1);
    const amtDest = parseFloat((amt/rate).toFixed(2));
    // Příjem na peněženku
    const _vtCatId=findCatIdByName('Virtuální přesun');
    const txIn={id:uid(),name:`Výběr z cíle ← ${goal.name}`,amount:amtDest,type:'income',date,wallet:to,note:note||`Cíl: ${goal.name} · výběr na ${wDest?.name||'peněženku'}`,transferId:uid(),category:'transfer',catId:_vtCatId,subcat:'Reverz'};
    if(!S.transactions)S.transactions=[];
    S.transactions.push(txIn);
    // Záporný vklad do cíle (sníží naspořeno)
    const dep={id:uid(),goalId,amount:-parseFloat(amt.toFixed(2)),date,note:note||`Výběr na ${wDest?.name||'peněženku'}`,createdAt:Date.now(),txOutId:txIn.id};
    if(typeof _goalDeposits!=='undefined'){ if(!_goalDeposits[goalId])_goalDeposits[goalId]=[]; _goalDeposits[goalId].push(dep); }
    if(window._currentUser && window._db){ _set(_ref(_db, `users/${window._currentUser.uid}/goal_deposits/${dep.id}`), dep).catch(()=>{}); }
    save();
    _prevodHotovo(`<div class="insight-item good"><div class="insight-icon">↩️</div><div class="insight-text">Výběr <strong>${fmtB(amt)}</strong> z cíle <strong>${goal.name}</strong> na <strong>${wDest?.name}</strong> proveden!</div></div>`);   // FIX-494
    return;
  }

  const wFrom=findWallet(from);

  // PŘEVOD DO VIRTUÁLNÍHO CÍLE (goal:ID)
  if(to.startsWith('goal:')) {
    const goalId = to.slice(5);
    const D = getData();
    const goal = (D.wishes||[]).find(w=>w.id===goalId);
    if(!goal){alert('Cíl nenalezen');return;}
    const fromCur = wFrom?.currency || 'CZK';
    // Měnový přepočet: částka v měně peněženky → CZK (cíle jsou v CZK)
    let amtCZK = parseFloat(toCZK(amt, fromCur).toFixed(2));
    // HLÍDÁNÍ CÍLOVÉ ČÁSTKY: nelze překročit cíl
    const savedNow = (typeof goalGetSaved==='function') ? goalGetSaved(goalId) : 0;
    const remainingCZK = Math.max(0, (goal.targetAmount||0) - savedNow);
    if (remainingCZK <= 0) {
      alert(`Cíl „${goal.name}" je už naplněný. Vklad není potřeba.`);
      return;
    }
    if (amtCZK > remainingCZK) {
      const remInCur = (fromCur==='CZK') ? remainingCZK : (remainingCZK / ((typeof _FX_RATES!=='undefined'?_FX_RATES[fromCur]:1)||1));
      if (!confirm(`Vklad ${fmtB(amtCZK)} překračuje zbývající částku do cíle (${fmtB(remainingCZK)}).\n\nVložit jen zbývající částku ${fmtB(remainingCZK)}?`)) return;
      // Vlož jen zbývající (přepočti zpět do měny peněženky pro výdaj)
      amtCZK = remainingCZK;
      amt = parseFloat(remInCur.toFixed(2));
    }
    // 1) Výdaj z peněženky (v měně peněženky) + odečet ze zůstatku
    const transferId=uid();
    const _vtCat=findCatIdByName('Virtuální přesun');
    const txOut={id:uid(),name:`Vklad do cíle → ${goal.name}`,amount:amt,type:'expense',date,wallet:from,note:note||`Cíl: ${goal.name} · převod z ${wFrom?.name||'peněženky'}`,transferId,category:'transfer',catId:_vtCat,subcat:'Vklad do cíle'};
    if(!S.transactions)S.transactions=[];
    S.transactions.push(txOut);
    // 2) Vklad do cíle (goal_deposits) – amount v CZK, originál uložen pro reverz
    const dep={id:uid(),goalId,amount:amtCZK,date,note:note||`Převod z ${wFrom?.name||'peněženky'}`,createdAt:Date.now(),
               transferId,walletId:from,walletAmount:amt,walletCurrency:fromCur,txOutId:txOut.id};
    if(typeof _goalDeposits!=='undefined'){ if(!_goalDeposits[goalId])_goalDeposits[goalId]=[]; _goalDeposits[goalId].push(dep); }
    if(window._currentUser && window._db){
      _set(_ref(_db, `users/${window._currentUser.uid}/goal_deposits/${dep.id}`), dep).catch(()=>{});
    }
    save();
    _prevodHotovo(`<div class="insight-item good"><div class="insight-icon">🎯</div><div class="insight-text">Vklad <strong>${fmtB(amt)}</strong> z <strong>${wFrom?.name}</strong> do cíle <strong>${goal.name}</strong> proveden!</div></div>`);   // FIX-494
    return;
  }

  const wTo=findWallet(to);
  // FIX-494: dvě propojené transakce přes presunPar – cílová noha v měně cílové peněženky
  const _conv=document.getElementById('prevodConvRow');
  const _inAmt=(_conv && _conv.style.display!=='none') ? document.getElementById('prevodConvAmt')?.value : null;
  const [txOut,txIn]=presunPar({from,to,amt,inAmt:_inAmt,date,note:note||'Převod mezi peněženkami',name:''});
  txOut.name=`Převod → ${wTo?.name||''}`; txIn.name=`Převod ← ${wFrom?.name||''}`;
  if(!S.transactions)S.transactions=[];
  S.transactions.push(txOut,txIn);
  { const _f=kartaPoplatekTx(from, txOut.amount, date, txOut.transferId); if(_f){ S.transactions.push(_f); if(typeof showToast==='function') showToast('💳 Poplatek za čerpání '+fmtB(_f.amount)+' zapsán'); } }   // v12.95
  save();
  const _cF=_walletCur(from), _cT=_walletCur(to);
  const _kolik=_cF===_cT ? `<strong>${_presunMena(txOut.amount,_cF)}</strong>` : `<strong>${_presunMena(txOut.amount,_cF)}</strong> → <strong>${_presunMena(txIn.amount,_cT)}</strong>`;
  _prevodHotovo(`<div class="insight-item good"><div class="insight-icon">✅</div><div class="insight-text">Převod ${_kolik} z <strong>${wFrom?.name}</strong> do <strong>${wTo?.name}</strong> proveden!</div></div>`);
}

// ══════════════════════════════════════════════════════
//  TYPY PLATEB
// ══════════════════════════════════════════════════════
const DEFAULT_PAY_TYPES = [
  {id:'cash',name:'Hotovost',icon:'💵',color:'#4ade80',builtin:true},
  {id:'card',name:'Platební karta',icon:'💳',color:'#60a5fa',builtin:true},
  {id:'transfer',name:'Bankovní převod',icon:'🏦',color:'#a78bfa',builtin:true},
  {id:'edenred',name:'Edenred / Stravenky',icon:'🍽️',color:'#fbbf24',builtin:true},
];
function getPayTypes(D) {
  D = D || getData();
  const custom = D.payTypes || [];
  return [...DEFAULT_PAY_TYPES, ...custom];
}
function renderPayTypeList() {
  const D=getData(); const ro=viewingUid!==null;
  const el=document.getElementById('payTypeList'); if(!el) return;
  const types=getPayTypes(D);
  el.innerHTML=types.map(t=>{
    const btns = t.builtin
      ? '<span style="font-size:.7rem;color:var(--text3)">výchozí</span>'
      : (!ro ? `<div style="display:flex;gap:4px"><button class="btn btn-edit btn-icon btn-sm" onclick="editPayType('${t.id}')">✎</button><button class="btn btn-danger btn-icon btn-sm" onclick="deletePayType('${t.id}')">✕</button></div>` : '');
    return `<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
      <div style="width:36px;height:36px;border-radius:10px;background:${t.color}22;display:flex;align-items:center;justify-content:center;font-size:1.1rem">${t.icon}</div>
      <div style="flex:1;font-weight:600;font-size:.88rem">${t.name}</div>
      ${btns}
    </div>`;
  }).join('');
}
function openPayTypeModal() {
  ['editPayTypeId','payTypeName','payTypeIcon'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('payTypeColor').value='#60a5fa';
  document.getElementById('payTypeModalTitle').textContent='Přidat typ platby';
  document.getElementById('modalPayType').classList.add('open');
}
function editPayType(id) {
  const t=(S.payTypes||[]).find(x=>x.id===id); if(!t) return;
  document.getElementById('editPayTypeId').value=id;
  document.getElementById('payTypeName').value=t.name;
  document.getElementById('payTypeIcon').value=t.icon||'💳';
  document.getElementById('payTypeColor').value=t.color||'#60a5fa';
  document.getElementById('payTypeModalTitle').textContent='Upravit typ platby';
  document.getElementById('modalPayType').classList.add('open');
}
function savePayType() {
  const eid=document.getElementById('editPayTypeId').value;
  const name=document.getElementById('payTypeName').value.trim();
  const icon=document.getElementById('payTypeIcon').value.trim()||'💳';
  const color=document.getElementById('payTypeColor').value;
  if(!name){alert('Zadej název');return;}
  if(!S.payTypes)S.payTypes=[];
  if(eid){const i=S.payTypes.findIndex(x=>x.id===eid);if(i>=0)S.payTypes[i]={...S.payTypes[i],name,icon,color};}
  else S.payTypes.push({id:uid(),name,icon,color});
  save(); closeModal('modalPayType'); renderPayTypeList();
}
function deletePayType(id) {
  if(!confirm('Smazat typ platby?'))return;
  S.payTypes=(S.payTypes||[]).filter(t=>t.id!==id);
  save(); renderPayTypeList();
}

// ══════════════════════════════════════════════════════
//  OPAKOVANÉ ŠABLONY
// ══════════════════════════════════════════════════════
const FREQ_LABELS={weekly:'Týdně',biweekly:'Každé 2 týdny',monthly:'Měsíčně',quarterly:'Čtvrtletně',yearly:'Ročně',once:'1× jednorázově'};
let _sablonaType='expense';

//  FIX-494 (S28, v12.13, Milan): šablona přesunu mezi peněženkami s různou měnou připíše
//  částku kurzem ČNB v den zápisu; skutečně připsanou (poplatek, kurz banky) Milan opraví
//  klepnutím na příjem přesunu v Transakcích. Popisek částky = měna zdrojové peněženky.
function sablonaPresunInfo() {
  const box = document.getElementById('sablonaPresunInfo');
  const lbl = document.querySelector('label[for="sablonaAmt"]') || document.getElementById('sablonaAmt')?.parentElement?.querySelector('label');
  const prenos = _sablonaType === 'transfer';
  const curF = _walletCur(document.getElementById('sablonaWallet')?.value || '');
  const curT = _walletCur(document.getElementById('sablonaWalletTo')?.value || '');
  if (lbl) lbl.textContent = 'Částka (' + ((prenos ? curF : 'CZK') === 'CZK' ? 'Kč' : curF) + ')';
  if (!box) return;
  if (!prenos || curF === curT) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  box.innerHTML = `💱 Různé měny (${curF} → ${curT}): do cílové peněženky se připíše částka <strong>kurzem ČNB v den zápisu</strong>. Skutečně připsanou částku (poplatek, kurz banky) opravíš v Transakcích – klepni na příjem přesunu a změň částku.`;
}

function setSablonaType(t) {
  _sablonaType=t;
  // S12.1i: typ Přesun – skrýt kategorii, zobrazit cílovou peněženku
  const stTr=document.getElementById('stt-transfer');
  if(stTr) stTr.className = t==='transfer' ? 'tt sel-transfer' : 'tt';
  // S17.7 (Milan): typ Dluh/Splátka – místo kategorie výběr konkrétního dluhu
  const isDebt = t==='debt';
  const catSec=document.getElementById('sablonaCatSection');
  if(catSec) catSec.style.display = (t==='transfer'||isDebt) ? 'none' : 'block';
  const toSec=document.getElementById('sablonaWalletToSection');
  if(toSec) toSec.style.display = t==='transfer' ? 'block' : 'none';
  const debtSec=document.getElementById('sablonaDebtSection');
  if(debtSec) debtSec.style.display = isDebt ? 'block' : 'none';
  if(typeof renderSablonaSubPicker==='function') renderSablonaSubPicker();   // v12.27
  if(isDebt && typeof renderSablonaDebts==='function') renderSablonaDebts();
  const wl=document.getElementById('sablonaWalletLabel');
  if(wl) wl.textContent = t==='transfer' ? 'Z peněženky' : 'Peněženka';
  if(t==='transfer' && typeof renderSablonaWalletTo==='function') renderSablonaWalletTo();
  if(typeof sablonaPresunInfo==='function') sablonaPresunInfo();   // FIX-494
  document.getElementById('stt-income').className='tt'+(t==='income'?' sel-income':'');
  document.getElementById('stt-expense').className='tt'+(t==='expense'?' sel-expense':'');
  const stDebt=document.getElementById('stt-debt');
  if(stDebt) stDebt.className='tt'+(isDebt?' sel-expense':'');
  //  S23 (Milan): PŘEPNUTÍ VÝDAJ → PŘÍJEM NECHÁVALO VÝDAJOVÉ KATEGORIE.
  //  setSablonaType přepnul jen _sablonaType a zobrazení sekcí, ale seznam
  //  kategorií nikdo nepřekreslil – změnil se až při kliknutí na kategorii,
  //  protože teprve ten onclick volá renderSablonaCatPicker(). Vybraná
  //  kategorie se navíc musí zahodit: příjmová šablona nesmí zůstat viset
  //  na kategorii Nájem jen proto, že byla vybraná před přepnutím.
  if(!(t==='transfer'||isDebt)){
    const _sel=(S.categories||[]).find(c=>c.id===selCatId);
    if(_sel && _sel.type!==t && _sel.type!=='both') selCatId='';
    if(typeof renderSablonaCatPicker==='function') renderSablonaCatPicker();
  }
}

//  S23: u jednorázové platby se místo „den v měsíci" ptáme na celé datum.
//  S28 (v12.19, Milan: „u čtvrtletní, roční atd. je jen den v měsíci, což stačí u měsíčního, ale ne pro
//  delší horizont – bude třeba zapsat první den platby (splatnost)“). s.prvni = 'YYYY-MM-DD', další
//  výskyty se počítají od něj. Bez něj (staré šablony) se počítá jako dřív od dneška + upozornění v seznamu.
const SABLONA_KOTVA = ['weekly', 'biweekly', 'quarterly', 'yearly'];
//  Výskyty od první splatnosti: ISO data d, kde odIso < d ≤ doIso. Den 29.–31. v kratším měsíci = poslední den.
function ffKotvaVyskyty(freq, prvni, odIso, doIso) {
  const m0 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(prvni || '')); if (!m0 || !SABLONA_KOTVA.includes(freq)) return [];
  const y0 = +m0[1], mo0 = +m0[2] - 1, d0 = +m0[3], out = [];
  const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const tyden = freq === 'weekly' || freq === 'biweekly', krok = freq === 'weekly' ? 7 : freq === 'biweekly' ? 14 : freq === 'quarterly' ? 3 : 12;
  const t0 = Date.UTC(y0, mo0, d0), od = Date.parse(odIso + 'T00:00:00Z');
  let k = 0;
  if (od > t0) k = Math.max(0, tyden ? Math.floor((od - t0) / (krok * 864e5)) - 1 : Math.floor(((+odIso.slice(0, 4) - y0) * 12 + (+odIso.slice(5, 7) - 1 - mo0)) / krok) - 1);
  for (let n = 0; n < 600; n++, k++) {
    let d;
    if (tyden) d = new Date(t0 + k * krok * 864e5).toISOString().slice(0, 10);
    else { const mm = mo0 + k * krok, y = y0 + Math.floor(mm / 12), m = ((mm % 12) + 12) % 12; d = iso(y, m, Math.min(d0, new Date(Date.UTC(y, m + 1, 0)).getUTCDate())); }
    if (d > doIso) break;
    if (d > odIso) out.push(d);
  }
  return out;
}
window.ffKotvaVyskyty = ffKotvaVyskyty; window.SABLONA_KOTVA = SABLONA_KOTVA;
//  v12.44 (S29, Milan: „Proč se automaticky zapisují jen měsíční šablony? Můžeš udělat opravy pro šablony.“):
//  automatický zápis i u týdenní, dvoutýdenní, čtvrtletní a roční šablony s datem první platby (s.prvni).
//  s.zapsanoDo = den, do kterého (včetně) je šablona vyřízená – výskyty po něm a nejpozději dnes se zapíšou.
//  Bez s.zapsanoDo (starší šablona, první spuštění) se začíná od začátku tohoto měsíce: minulé měsíce se
//  nedoplňují, stejně jako u měsíční šablony (v12.27). Smazaná zapsaná platba se znovu nezaloží.
//  Šablona bez s.prvni se nezapisuje (seznam ukazuje „⚠️ doplň datum první platby“).
function ffKonecMinulehoMesice(dnesIso) {
  return new Date(Date.UTC(+dnesIso.slice(0, 4), +dnesIso.slice(5, 7) - 1, 0)).toISOString().slice(0, 10);
}
function sablonaKotvaKZapisu(s, dnesIso, txs) {
  if (!s || !s.auto || s.done || !SABLONA_KOTVA.includes(s.freq) || !s.prvni) return [];
  const od = s.zapsanoDo || ffKonecMinulehoMesice(dnesIso);
  return ffKotvaVyskyty(s.freq, s.prvni, od, dnesIso).filter(d =>
    !(s.endDate && s.endDate < d) &&
    //  stejná platba už v transakcích je (zapsaná ručně nebo dřív) → nezapisovat podruhé
    !(txs || []).some(t => t && t.date === d && t.name === s.name));
}
window.sablonaKotvaKZapisu = sablonaKotvaKZapisu; window.ffKonecMinulehoMesice = ffKonecMinulehoMesice;
function sablonaFreqChange(){
  const f=document.getElementById('sablonaFreq')?.value;
  const den=document.getElementById('sablonaDenWrap');
  const once=document.getElementById('sablonaOnceWrap');
  const kotva=['weekly','biweekly','quarterly','yearly'].includes(f);
  if(den)  den.style.display  = (f==='once'||kotva) ? 'none'  : 'block';
  if(once) once.style.display = f==='once' ? 'block' : 'none';
  { const pw=document.getElementById('sablonaPrvniWrap'); if(pw) pw.style.display = kotva ? 'block' : 'none';
    const pp=document.getElementById('sablonaPrvniPozn'); if(pp) pp.style.display = kotva ? 'block' : 'none'; }
  const auto=document.getElementById('sablonaAuto');
  //  Jednorázová platba bez automatického vytvoření by jen visela v seznamu
  //  a v den D se nic nestalo – to by byla stejná past jako „vlastní položky"
  //  v Příštím měsíci. Proto se zaškrtne a zamkne.
  if(auto && f==='once'){ auto.checked=true; auto.disabled=true; }
  else if(auto){ auto.disabled=false; }
}
window.sablonaFreqChange = sablonaFreqChange;
// S17.7: naplnit select dluhů v šablonovém modalu
function renderSablonaDebts() {
  const sel=document.getElementById('sablonaDebtId'); if(!sel) return;
  const debts=(S.debts||[]).filter(d=>(d.remaining||0)>0);
  sel.innerHTML = debts.length
    ? debts.map(d=>`<option value="${d.id}">${d.name} (zbývá ${fmtB(Math.round(d.remaining||0))})</option>`).join('')
    : '<option value="">– žádný aktivní dluh –</option>';
}
function renderSablonaList() {
  const D=getData(); const ro=viewingUid!==null;
  const el=document.getElementById('sablonaList'); if(!el) return;
  const sablony=D.sablony||[];
  if(!sablony.length){el.innerHTML='<div class="empty"><div class="ei">🔄</div><div class="et">Žádné šablony</div></div>';return;}
  el.innerHTML=sablony.map(s=>{
    const cat=(D.categories||[]).find(c=>c.id===s.catId);
    const nextDate=getNextSablonaDate(s);
    return `<div style="display:flex;align-items:flex-start;gap:10px;padding:12px 0;border-bottom:1px solid var(--border)">
      <div style="font-size:1.2rem">${s.type==='income'?'💰':'💸'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:.88rem">${s.name}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          <span style="font-size:.78rem;font-weight:700;color:${s.type==='income'?'var(--income)':'var(--expense)'}">${s.type==='income'?'+':'−'}${fmtB(typeof sablonaCastka==='function'?sablonaCastka(s,(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10))):s.amount)}</span>
          <span style="font-size:.74rem;color:var(--text3)">${FREQ_LABELS[s.freq]||s.freq}${s.freq==='once'&&s.done?' · ✅ provedeno':''}</span>
          ${cat?`<span style="font-size:.74rem;color:var(--text3)">${cat.icon} ${cat.name}</span>`:''}
          ${/* S28 (v12.29, Milan: „proč mají zálohy ‚auto‘ (auto = automobil)?“) – štítek znamenal automatické vytváření, ne kategorii Auto */''}
          ${s.auto?'<span title="Automatické vytváření: v den platby se transakce zapíše sama. Vypneš v ✎ → Automatické vytváření transakcí." style="font-size:.7rem;background:var(--income-bg);color:var(--income);padding:1px 6px;border-radius:5px">⚙️ zapíše se samo</span>':''}
        </div>
        <div style="font-size:.72rem;color:var(--text3);margin-top:3px">Příště: ${nextDate}</div>
      </div>
      ${!ro?`<div style="display:flex;flex-direction:column;gap:4px">
        <button class="btn btn-accent btn-sm" style="font-size:.7rem;padding:3px 8px" onclick="useSablonaId('${s.id}')" title="Zapsat platbu teď (jednou, mimo plán)">⚡</button>
        <button class="btn btn-edit btn-icon btn-sm" onclick="editSablona('${s.id}')">✎</button>
        <button class="btn btn-danger btn-icon btn-sm" onclick="deleteSablona('${s.id}')">✕</button>
      </div>`:''}
    </div>`;
  }).join('');
}
function _d0(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function getNextSablonaDate(s) {
  //  v12.19: čtvrtletní / roční / týdenní – od první splatnosti; bez ní upozornění (počítalo by se od dneška)
  if(['weekly','biweekly','quarterly','yearly'].includes(s.freq)){
    if(!s.prvni) return '⚠️ doplň datum první platby (✎)';
    const _t=new Date(), _v=new Date(_t.getTime()-864e5);
    const _y=`${_v.getFullYear()}-${String(_v.getMonth()+1).padStart(2,'0')}-${String(_v.getDate()).padStart(2,'0')}`;
    const _od=(s.zapsanoDo && s.zapsanoDo>_y) ? s.zapsanoDo : _y;   // v12.44: dnešní platba už zapsaná → ukaž další
    const _n=ffKotvaVyskyty(s.freq, s.prvni, _od, '2999-12-31')[0];
    return _n ? new Date(_n+'T12:00:00').toLocaleDateString('cs-CZ') : '—';
  }
  const today=new Date();
  const day=s.den||1;
  let next=new Date(today.getFullYear(),today.getMonth(),day);
  if(next<=today){
    //  S23: jednorázová platba má datum uložené, nic se nedopočítává.
    if(s.freq==='once') return s.onceDate ? new Date(s.onceDate).toLocaleDateString('cs-CZ') : '—';
    if(s.freq==='weekly')next=new Date(today.getTime()+7*86400000);
    else if(s.freq==='biweekly')next=new Date(today.getTime()+14*86400000);
    else if(s.freq==='monthly')next=new Date(today.getFullYear(),today.getMonth()+1,day);
    else if(s.freq==='quarterly')next=new Date(today.getFullYear(),today.getMonth()+3,day);
    else if(s.freq==='yearly')next=new Date(today.getFullYear()+1,today.getMonth(),day);
  }
  return next.toLocaleDateString('cs-CZ');
}
//  S28 (v12.27, Milan: „Opakované šablony → nemůžu se prokliknout na podkategorie, vzhled a pole
//  neodpovídá novým úpravám v porovnání s Transakcemi“): stejný výběr kategorie jako v transakci
//  (NEJČASTĚJŠÍ + skupiny, debts.js catNejcastejsi/catDoSkupin) a podkategorie s vlastním textem.
let _sabSub = '', _sabOpenGrp = null, _sabPickSel = null;
function _sabCats() { const t = _sablonaType === 'debt' ? 'expense' : _sablonaType; return (S.categories || []).filter(c => c.type === t || c.type === 'both'); }
function renderSablonaCatPicker() {
  const el=document.getElementById('sablonaCatPicker'); if(!el) return;
  const cats=_sabCats();
  const e=v=>(typeof escHtml==='function'?escHtml(String(v==null?'':v)):String(v==null?'':v));
  const hex=c=>/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#7e84a0';
  const chip=c=>{ const on=selCatId===c.id, col=hex(c);
    return `<div class="catp-chip ${on?'sel':''}" style="border-color:${col};background:${on?col:col+'1f'}" onclick="sablonaSelCat('${e(c.id)}')"><span class="ic">${c.icon||'📦'}</span><span class="nm">${e(c.name)}</span></div>`; };
  const grps=typeof catDoSkupin==='function'?catDoSkupin(cats):[{n:'Kategorie',cats}];
  if(cats.length<=12 || typeof catNejcastejsi!=='function'){
    el.innerHTML=`<div class="catp"><div class="catp-grid">${cats.map(chip).join('')}</div></div>`;
  } else {
    const topIds=catNejcastejsi(cats, S.transactions);
    const top=topIds.map(id=>cats.find(c=>c.id===id)).filter(Boolean);
    if(_sabPickSel!==selCatId){ _sabPickSel=selCatId;
      const g=selCatId&&!topIds.includes(selCatId)?grps.find(x=>x.cats.some(c=>c.id===selCatId)):null; _sabOpenGrp=g?g.n:null; }
    el.innerHTML=`<div class="catp">
      <div class="catp-lbl">NEJČASTĚJŠÍ</div><div class="catp-grid">${top.map(chip).join('')}</div>
      <div class="catp-lbl" style="margin-top:4px">VŠECHNY KATEGORIE</div>
      ${grps.map((g,i)=>{ const open=_sabOpenGrp===g.n; const sel=!open&&g.cats.find(c=>c.id===selCatId);
        return `<div class="catp-grp" onclick="sablonaGrpToggle(${i})"><span>${e(g.n)}<span class="cnt">${g.cats.length}</span>${sel?`<span class="selnm">✓ ${e(sel.name)}</span>`:''}</span><span>${open?'▴':'▾'}</span></div>`
          +(open?`<div class="catp-grid">${g.cats.map(chip).join('')}</div>`:''); }).join('')}
    </div>`;
  }
  renderSablonaSubPicker();
}
function sablonaGrpToggle(i){ const g=(typeof catDoSkupin==='function'?catDoSkupin(_sabCats()):[])[i]; if(!g) return; _sabOpenGrp=_sabOpenGrp===g.n?null:g.n; renderSablonaCatPicker(); }
function sablonaSelCat(id){
  if(id!==selCatId){ selCatId=id; _sabPickSel=id; _sabSub=''; const ci=document.getElementById('sablonaSubCustom'); if(ci) ci.value=''; }
  renderSablonaCatPicker();
}
function renderSablonaSubPicker(){
  const wrap=document.getElementById('sablonaSubSection'), inner=document.getElementById('sablonaSubPicker'); if(!wrap||!inner) return;
  const cat=(S.categories||[]).find(c=>c.id===selCatId);
  if(!cat || _sablonaType==='transfer' || _sablonaType==='debt'){ wrap.style.display='none'; return; }
  wrap.style.display='block';
  const col=cat.color||'var(--accent)', custom=(document.getElementById('sablonaSubCustom')?.value||'').trim();
  const e=v=>(typeof escHtml==='function'?escHtml(String(v)):String(v));
  inner.innerHTML=(cat.subs||[]).map(x=>{ const on=!custom&&_sabSub===x;
    return `<div class="sub-chip ${on?'sel':''}" data-s="${e(x)}" onclick="sablonaSelSub(this.dataset.s)" style="border-color:${col};${on?`background:${col};color:#fff;font-weight:600;`:'color:var(--text);'}">${e(x)}</div>`; }).join('');
}
function sablonaSelSub(x){ _sabSub=_sabSub===x?'':x; const ci=document.getElementById('sablonaSubCustom'); if(ci) ci.value=''; renderSablonaSubPicker(); }
function sablonaSubVlastni(v){ _sabSub=String(v||'').trim(); renderSablonaSubPicker(); }
function renderSablonaPayTypes(){
  const sel=document.getElementById('sablonaPayType'); if(!sel) return;
  const types=(typeof getPayTypes==='function')?getPayTypes():(S.payTypes||[]);
  sel.innerHTML='<option value="">– neuvedeno –</option>'+types.map(t=>`<option value="${t.id}">${t.icon||'💳'} ${t.name}</option>`).join('');
}
//  Přenese podkategorii, typ platby a tagy šablony do transakce (auto i „Použít teď“).
function sablonaDoTx(tx, s){
  if(s.subcat) tx.subcat=s.subcat;
  if(s.payType) tx.payType=s.payType;
  if(Array.isArray(s.tags)&&s.tags.length) tx.tags=s.tags.slice();
  return tx;
}
Object.assign(window,{sablonaGrpToggle,sablonaSelCat,sablonaSelSub,sablonaSubVlastni,renderSablonaSubPicker,renderSablonaPayTypes,sablonaDoTx});
function renderSablonaWalletTo() {
  const sel=document.getElementById('sablonaWalletTo'); if(!sel) return;
  sel.innerHTML='<option value="">– vyber –</option>'+(S.wallets||[]).filter(w=>!w.archived).map(w=>`<option value="${w.id}">${w.icon||'💼'} ${w.name}</option>`).join('');   // TODO-241
}
function renderSablonaWallets() {
  const sel=document.getElementById('sablonaWallet'); if(!sel) return;
  const wallets=getWallets();
  sel.innerHTML='<option value="">– bez peněženky –</option>'+wallets.map(w=>`<option value="${w.id}">${WALLET_TYPES[w.type]?.split(' ')[0]||'👛'} ${w.name}</option>`).join('');
}
function openSablonaModal(prefill) {
  _sablonaType='expense'; setSablonaType('expense');
  ['editSablonaId','sablonaName','sablonaEnd','sablonaNote'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('sablonaAmt').value='';
  document.getElementById('sablonaFreq').value='monthly';
  document.getElementById('sablonaDen').value='1';
  document.getElementById('sablonaAuto').checked=true;
  { const p=document.getElementById('sablonaPrvni'); if(p) p.value=''; }   // v12.19
  if(typeof sablonaFreqChange==='function') sablonaFreqChange();
  selCatId=''; _sabSub=''; _sabPickSel=null;   // v12.27
  { const ci=document.getElementById('sablonaSubCustom'); if(ci) ci.value=''; const tg=document.getElementById('sablonaTags'); if(tg) tg.value=''; }
  renderSablonaCatPicker();
  renderSablonaWallets();
  renderSablonaPayTypes();
  if(prefill){
    document.getElementById('sablonaName').value=prefill.name||'';
    moneyInFill('sablonaAmt', prefill.amount);   // TODO-216
    if(prefill.type)setSablonaType(prefill.type);
  }
  document.getElementById('sablonaModalTitle').textContent='Přidat šablonu';
  document.getElementById('modalSablona').classList.add('open');
}
function editSablona(id) {
  const s=(S.sablony||[]).find(x=>x.id===id); if(!s) return;
  // S17.7: šablona s debtId je Dluh/Splátka (uložená jako type:expense + debtId)
  setSablonaType(s.debtId ? 'debt' : (s.type||'expense'));
  document.getElementById('editSablonaId').value=id;
  document.getElementById('sablonaName').value=s.name;
  moneyInFill('sablonaAmt', s.amount);   // TODO-216
  document.getElementById('sablonaFreq').value=s.freq||'monthly';
  const _od=document.getElementById('sablonaOnceDate'); if(_od) _od.value=s.onceDate||'';
  { const _pv=document.getElementById('sablonaPrvni'); if(_pv) _pv.value=s.prvni||''; }   // v12.19
  if(typeof sablonaFreqChange==='function') sablonaFreqChange();
  document.getElementById('sablonaDen').value=s.den||1;
  document.getElementById('sablonaAuto').checked=!!s.auto;
  document.getElementById('sablonaEnd').value=s.endDate||'';
  document.getElementById('sablonaNote').value=s.note||'';
  selCatId=s.catId||''; _sabPickSel=null;
  //  v12.27: podkategorie – ze seznamu kategorie jako štítek, jinak jako vlastní text
  { const cat=(S.categories||[]).find(c=>c.id===selCatId), ci=document.getElementById('sablonaSubCustom');
    _sabSub=s.subcat||''; if(ci) ci.value=(_sabSub && !(cat&&(cat.subs||[]).includes(_sabSub)))?_sabSub:'';
    const tg=document.getElementById('sablonaTags'); if(tg) tg.value=(Array.isArray(s.tags)?s.tags:[]).map(x=>'#'+x).join(' '); }
  renderSablonaCatPicker();
  renderSablonaWallets();
  renderSablonaPayTypes();
  { const pt=document.getElementById('sablonaPayType'); if(pt) pt.value=s.payType||''; }
  document.getElementById('sablonaWallet').value=s.wallet||'';
  if(document.getElementById('sablonaWalletTo')) document.getElementById('sablonaWalletTo').value=s.walletTo||'';
  if(typeof sablonaPresunInfo==='function') sablonaPresunInfo();   // FIX-494
  if(s.debtId){ renderSablonaDebts(); const ds=document.getElementById('sablonaDebtId'); if(ds) ds.value=s.debtId; }  // S17.7
  document.getElementById('sablonaModalTitle').textContent='Upravit šablonu';
  document.getElementById('modalSablona').classList.add('open');
}
function saveSablona() {
  const eid=document.getElementById('editSablonaId').value;
  const name=document.getElementById('sablonaName').value.trim();
  const amount=moneyInRead('sablonaAmt');   // TODO-216
  if(!name){alert('Zadej název');return;}
  if(!amount){alert('Zadej částku');return;}
  //  S23: jednorázová platba bez data by se nikdy neprovedla.
  const _freq=document.getElementById('sablonaFreq').value;
  const _onceDate=(document.getElementById('sablonaOnceDate')?.value)||'';
  if(_freq==='once' && !_onceDate){alert('U jednorázové platby vyber datum');return;}
  const _prvni=(document.getElementById('sablonaPrvni')?.value)||'';   // v12.19
  if(['weekly','biweekly','quarterly','yearly'].includes(_freq) && !_prvni){alert('Vyber datum první platby (splatnost) – od něj appka spočítá další platby');return;}
  const s={id:eid||uid(),name,amount,type:_sablonaType,catId:selCatId,freq:document.getElementById('sablonaFreq').value,den:parseInt(document.getElementById('sablonaDen').value)||1,auto:document.getElementById('sablonaAuto').checked,endDate:document.getElementById('sablonaEnd').value||null,wallet:document.getElementById('sablonaWallet').value||null,walletTo:document.getElementById('sablonaWalletTo')?.value||null,note:document.getElementById('sablonaNote').value.trim()};
  if(_sablonaType==='transfer'){
    if(!s.wallet||!s.walletTo){alert('U přesunu vyber obě peněženky');return;}
    if(s.wallet===s.walletTo){alert('Peněženky musí být různé');return;}
    s.catId='transfer';
  }
  // S17.7 (Milan): typ Dluh/Splátka – ukládá se debtId, transakce se sváže s dluhem
  if(_sablonaType==='debt'){
    const did=document.getElementById('sablonaDebtId')?.value||'';
    if(!did){alert('Vyber dluh, který se splácí');return;}
    s.debtId=did; s.type='expense'; s.catId='';   // splátka = výdaj vázaný na debtId
  }
  if(!S.sablony)S.sablony=[];
  if(_freq==='once'){ s.onceDate=_onceDate; s.auto=true; s.den=parseInt(_onceDate.slice(8,10))||1; }
  if(['weekly','biweekly','quarterly','yearly'].includes(_freq)){ s.prvni=_prvni; s.den=parseInt(_prvni.slice(8,10))||1; }   // v12.19: první splatnost
  //  S27 (v11.86): šablona zálohy z měřidla si drží vazbu na měřidlo i po úpravě tady
  if(eid){const _o=S.sablony.find(x=>x.id===eid); if(_o&&_o.energie){ s.energie=_o.energie; }}
  //  S28 (v12.27): podkategorie (štítek nebo vlastní – vlastní se přidá do kategorie), typ platby, tagy
  if(s.catId && s.catId!=='transfer' && _sablonaType!=='debt' && _sabSub){ s.subcat=_sabSub; if(typeof ensureSubcat==='function') ensureSubcat(s.catId,_sabSub); }
  { const pt=document.getElementById('sablonaPayType')?.value||''; if(pt && _sablonaType!=='transfer') s.payType=pt; }
  { const tg=(typeof parseTags==='function' ? parseTags(document.getElementById('sablonaTags')?.value||'') : []);   // v12.54: víceslovné tagy
    if(tg.length && _sablonaType!=='transfer') s.tags=[...new Set(tg)]; }
  //  S28 (v12.26): den založení – šablona přidaná po dni splatnosti se v tom měsíci nezapíše (FIX-210 „ne zpětně“);
  //  posledniZapis = měsíc, za který už se transakce zapsala (smazaná se pak znovu nezaloží)
  { const _o=eid?S.sablony.find(x=>x.id===eid):null; const _d=new Date();
    s.zalozeno=(_o&&_o.zalozeno)||(_d.getFullYear()+'-'+String(_d.getMonth()+1).padStart(2,'0')+'-'+String(_d.getDate()).padStart(2,'0'));
    if(_o&&_o.posledniZapis) s.posledniZapis=_o.posledniZapis; if(_o&&_o.rozpis) s.rozpis=_o.rozpis;
    //  v12.44: čtvrtletní / roční / týdenní – vyřízeno do konce minulého měsíce (minulé měsíce se nedoplňují);
    //  při úpravě zůstává, co už bylo zapsané
    if(SABLONA_KOTVA.includes(s.freq)) s.zapsanoDo=(_o&&_o.zapsanoDo)||ffKonecMinulehoMesice(_d0()); }
  if(eid){const i=S.sablony.findIndex(x=>x.id===eid);if(i>=0)S.sablony[i]=s;}
  else S.sablony.push(s);
  save(); closeModal('modalSablona'); renderSablonaList();
}
function deleteSablona(id) {
  if(!confirm('Smazat šablonu?'))return;
  S.sablony=(S.sablony||[]).filter(s=>s.id!==id);
  save(); renderSablonaList();
}
//  S28 (v12.17, Milan: „postav rozpis záloh na aktuální období“): částka šablony KE DNI.
//  Šablona zálohy z měřidla nese rozpis změn s.rozpis = [{od:'YYYY-MM-DD', kc}] – platba v den d
//  má částku poslední změny s od ≤ d, jinak základní s.amount. Ostatní šablony rozpis nemají.
function sablonaCastka(s, d) {
  if (!s) return 0;
  const r = Array.isArray(s.rozpis) ? s.rozpis.filter(x => x && x.od && x.kc > 0 && x.od <= d).sort((a, b) => a.od.localeCompare(b.od)) : [];
  return r.length ? r[r.length - 1].kc : s.amount;
}
window.sablonaCastka = sablonaCastka;
function useSablonaId(id) {
  const s=(S.sablony||[]).find(x=>x.id===id); if(!s) return;
  const _dateStr=(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  if(!S.transactions)S.transactions=[];
  if(s.type==='transfer'){
    // S12.1i: opakovaný PŘESUN – pár transakcí s transferId (statistiky ho ignorují, peněženky započítají)
    //  FIX-494: různé měny → připsáno kurzem ČNB dne zápisu (skutečnou částku opraví úprava příjmu)
    S.transactions.push(...presunParSPoplatkem({from:s.wallet,to:s.walletTo,amt:s.amount,date:_dateStr,name:s.name||'Převod (šablona)',note:s.note||'Z šablony: '+s.name}));
  } else {
    const _t={id:uid(),name:s.name,amount:(typeof sablonaCastka==='function'?sablonaCastka(s,_dateStr):s.amount),type:s.type,date:_dateStr,category:s.catId||'',note:s.note||'Z šablony: '+s.name,wallet:s.wallet||null};
    if(s.debtId){ _sablonaSplatka(_t, s); if(typeof debtAplikujCekajiciSplatky==='function') debtAplikujCekajiciSplatky(); }   // v12.02: splátka dnes
    if(typeof sablonaDoTx==='function') sablonaDoTx(_t, s); else if(s.subcat) _t.subcat=s.subcat; if(s.energie) _t.energie=Object.assign({},s.energie);   // S27 (v11.86), v12.27 typ platby a tagy
    S.transactions.push(_t);
  }
  save();
  showPageByName('transakce');
  setTimeout(()=>renderPage(),200);
  alert(`✅ Transakce "${s.name}" přidána!`);
}
function useSablonaNow() {
  // Save first, then use
  saveSablona();
  const last=S.sablony?.[S.sablony.length-1];
  if(last)useSablonaId(last.id);
}
// Auto-process templates on login
// S17.8 (FIX-210 v2, Milan): žádné dohánění na 35 dní zpět. Jediné pravidlo: když je den
// splatnosti v TOMTO měsíci a už nastal (≤ dnes), a transakce ještě není, doplň ji. Pokrývá
// přesně případ „přidám opakování s datem před dneškem → zapiš i na aktuální měsíc".
//  v12.02 (S27, Milan: „opakované platby jsou i proto, abys to nemusel ručně každý měsíc zapisovat“):
//  transakce ze šablony Dluh/Splátka = splátka půjčky jako ruční zápis: vazba na půjčku, kategorie
//  Splátka (dřív bez kategorie) a příznak debtCeka – Zbývá se sníží, až nastane den splátky
//  (debtAplikujCekajiciSplatky v debts.js; šablona zakládá splátku dopředu k datu splatnosti).
function _sablonaSplatka(tx, s) {
  tx.debtId = s.debtId; tx.debtCeka = true;
  if (!tx.catId) { const sc = (typeof getSplatkaCat === 'function') ? getSplatkaCat() : null; if (sc) { tx.catId = sc.id; tx.category = sc.id; } }
  return tx;
}
//  S28 (v12.26): auto-šablony, které se v měsíci m/y teprve zapíšou (den splatnosti po dnešku).
//  Jen k zobrazení v Transakcích – nepočítají se do součtů ani zůstatků.
function sablonyNaplanovane(sablony, m, y, dnesIso, txs) {
  const p2 = n => String(n).padStart(2, '0'), ym = y + '-' + p2(m + 1), out = [];
  (sablony || []).filter(s => s && s.auto && !s.done).forEach(s => {
    const f = s.freq || 'monthly'; let dny = [];
    if (f === 'once') { if (s.onceDate && s.onceDate.slice(0, 7) === ym) dny = [s.onceDate]; }
    else if (f === 'monthly') { const den = Math.min(Math.max(1, s.den || 1), new Date(y, m + 1, 0).getDate());
      if (s.posledniZapis !== ym) dny = [ym + '-' + p2(den)]; }
    //  v12.44: čtvrtletní / roční / týdenní s první splatností – výskyty v měsíci (zapisují se v den splatnosti)
    else if (s.prvni && typeof ffKotvaVyskyty === 'function') {
      const od = s.zapsanoDo && s.zapsanoDo > dnesIso ? s.zapsanoDo : dnesIso;
      dny = ffKotvaVyskyty(f, s.prvni, od, ym + '-' + p2(new Date(y, m + 1, 0).getDate())).filter(d => d.slice(0, 7) === ym);
    }
    dny.forEach(d => {
      if (!d || d <= dnesIso || (s.endDate && s.endDate < d)) return;
      if ((txs || []).some(t => t && t.date === d && t.name === s.name && String(t.note || '').includes('Auto-šablona'))) return;   // už zapsaná (upravená)
      out.push({ id: s.id, name: s.name, date: d, type: s.type === 'debt' ? 'expense' : s.type,
        amount: typeof sablonaCastka === 'function' ? sablonaCastka(s, d) : s.amount, catId: s.catId, subcat: s.subcat || '', transfer: s.type === 'transfer' });
    });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
window.sablonyNaplanovane = sablonyNaplanovane;
//  v12.44: zápis jedné platby šablony k datu (stejně jako měsíční větev processAutoSablony)
function sablonaZapisTx(s, dateStr) {
  if(s.type==='transfer'){
    S.transactions.push(...presunParSPoplatkem({from:s.wallet,to:s.walletTo,amt:s.amount,date:dateStr,name:s.name,note:'Auto-šablona: '+s.name}));
    return;
  }
  const _k=typeof sablonaCastka==='function'?sablonaCastka(s,dateStr):s.amount;
  const tx={id:uid(),name:s.name,amount:_k,amt:_k,type:s.type,date:dateStr,category:s.catId||'',catId:s.catId||'',note:'Auto-šablona: '+s.name,wallet:s.wallet||null};
  if(s.debtId) _sablonaSplatka(tx, s);
  if(typeof sablonaDoTx==='function') sablonaDoTx(tx, s); else if(s.subcat) tx.subcat=s.subcat;
  if(s.energie) tx.energie=Object.assign({},s.energie);
  S.transactions.push(tx);
}
window.sablonaZapisTx = sablonaZapisTx;
function processAutoSablony() {
  if(typeof viewingUid!=='undefined' && viewingUid) return;   // ne při prohlížení partnera
  //  v12.02: splátky ze šablon, jejichž den už nastal → snížit Zbývá u půjčky
  try { if (typeof debtAplikujCekajiciSplatky === 'function' && debtAplikujCekajiciSplatky()) { save(); if (typeof renderPage === 'function') renderPage(); } } catch (e) {}
  //  S28 (v12.33): po spuštění srovnat datum/obchod transakcí s jejich naskenovanou účtenkou (opravené v editoru)
  try { if (typeof rcptOpravVazby === 'function' && rcptOpravVazby()) { save(); if (typeof renderPage === 'function') renderPage(); } } catch (e) {}
  //  S28 (v12.35): staré účtenky se po spuštění rozdělí podle kategorií položek (jednou – pak už se nic nemění)
  try { if (typeof rcptRozdelVse === 'function' && rcptRozdelVse()) { save(); if (typeof renderPage === 'function') renderPage(); } } catch (e) {}
  //  S23: transakce z účtenek vznikaly BEZ peněženky → zůstatek je neviděl.
  //  Doplní se jen při jediné peněžence (viz rpFixReceiptTxWallets v receipts.js).
  try{ if(typeof rpFixReceiptTxWallets==='function'){ const _n=rpFixReceiptTxWallets(); if(_n){ save(); if(typeof renderPage==='function') renderPage(); console.log('[S23] doplněna peněženka u',_n,'transakcí z účtenek'); } } }catch(e){ console.warn(e); }
  if(!S.sablony)return;
  const today=new Date(); today.setHours(0,0,0,0);
  //  S25 (v11.44): datum v MÍSTNÍM čase. toISOString() bralo UTC → místní půlnoc vyšla
  //  v Česku jako předchozí den: jednorázová platba se zapsala o den později a měsíční
  //  auto-transakce dostala datum o den dřív (den splatnosti 15. → 14.).
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  S.transactions=S.transactions||[];
  let added=0;
  //  S28 (v12.26): úklid – auto-transakce, které starší verze zapsala DOPŘEDU (datum po dnešku) a které
  //  uživatel neupravil, se stáhnou; zapíšou se znovu v den splatnosti. Upravené (jiná částka, účtenka,
  //  rozdělení, poznámka) zůstávají.
  { const dnesIso=iso(today), auto=new Set(S.sablony.filter(s=>s.auto&&(s.freq||'monthly')==='monthly').map(s=>s.name));
    const pryc=new Set();
    S.transactions.forEach(t=>{
      if(!t||!t.date||t.date<=dnesIso||!auto.has(t.name)||t.note!=='Auto-šablona: '+t.name) return;
      if(t.splitParent||t.splitId||t.receiptItems||t.receiptDate) return;
      const s=S.sablony.find(x=>x.auto&&x.name===t.name);
      if(!s) return;
      if(!t.transferId && Math.abs((t.amount||0)-(typeof sablonaCastka==='function'?sablonaCastka(s,t.date):s.amount))>0.005) return;
      pryc.add(t.id); if(t.transferId) S.transactions.forEach(x=>{ if(x.transferId===t.transferId) pryc.add(x.id); });
      if(s.posledniZapis===t.date.slice(0,7)) delete s.posledniZapis;
    });
    if(pryc.size){ S.transactions=S.transactions.filter(t=>!pryc.has(t.id)); added++; }
  }

  S.sablony.filter(s=>s.auto).forEach(s=>{
    // jen měsíční šablony mají „den v měsíci" – u týdenních/dalších řeší výskyty Budoucí platby
    const freq=s.freq||'monthly';
    //  S23 (Milan): JEDNORÁZOVÁ PLATBA. Vytvoří se v den D a šablona se pak
    //  označí jako vyřízená (done), aby nezůstala viset v seznamu opakovaných.
    //  Do té doby je vidět v Budoucích platbách i v Příštím měsíci – přesně
    //  proto Milan tuhle volbu chtěl: zviditelnit budoucí jednorázový výdaj.
    if(freq==='once'){
      if(s.done || !s.onceDate) return;
      const iso_today=iso(today);
      if(s.onceDate > iso_today) return;                       // ještě nenastalo
      if(S.transactions.some(t=>t.date===s.onceDate && t.name===s.name && t.note && t.note.includes('Auto-šablona'))) { s.done=true; return; }
      const _k1=typeof sablonaCastka==='function'?sablonaCastka(s,s.onceDate):s.amount;   // v12.17: rozpis záloh
      const tx1={id:uid(),name:s.name,amount:_k1,amt:_k1,type:s.type,date:s.onceDate,category:s.catId||'',catId:s.catId||'',note:'Auto-šablona: '+s.name,wallet:s.wallet||null};
      if(s.debtId) _sablonaSplatka(tx1, s);   // v12.02
      if(typeof sablonaDoTx==='function') sablonaDoTx(tx1, s); else if(s.subcat) tx1.subcat=s.subcat;   // v12.27: podkategorie, typ platby, tagy
      if(s.energie) tx1.energie=Object.assign({},s.energie);
      if(s.type==='transfer'){
        S.transactions.push(...presunParSPoplatkem({from:s.wallet,to:s.walletTo,amt:s.amount,date:s.onceDate,name:s.name,note:'Auto-šablona: '+s.name}));   // FIX-494
      } else S.transactions.push(tx1);
      s.done=true; added++;
      return;
    }
    //  v12.44: týdenní, dvoutýdenní, čtvrtletní a roční šablona – zápis v den splatnosti (dřív se nezapisovala vůbec)
    if(typeof SABLONA_KOTVA!=='undefined' && SABLONA_KOTVA.includes(freq)){
      if(!s.prvni) return;
      const dnes=iso(today), dny=sablonaKotvaKZapisu(s, dnes, S.transactions);
      dny.forEach(d=>{ sablonaZapisTx(s, d); added++; });
      if(!s.zapsanoDo) added++;   // první spuštění – uložit, odkud se počítá (jinak by se po měsíci bez otevření appky platba ztratila)
      //  v12.73: platba zaplacená PŘEDEM (spojená z Doručených) posune zapsanoDo na splatnost – nepřepsat zpět na dnešek
      if(!(s.zapsanoDo && s.zapsanoDo>dnes)) s.zapsanoDo=dnes;
      return;
    }
    if(freq!=='monthly') return;
    const den=Math.min(31, Math.max(1, s.den||1));
    const dueDay=Math.min(den, new Date(today.getFullYear(), today.getMonth()+1, 0).getDate()); // ošetři krátké měsíce
    const due=new Date(today.getFullYear(), today.getMonth(), dueDay); due.setHours(0,0,0,0);
    //  S28 (v12.26, Milan: „je 1. 11. a aplikace už zapsala transakce, které se mají započítat až 15. 11.“):
    //  dřív (FIX-210 v4) se zapisovalo DOPŘEDU hned na začátku měsíce → platba z 15. se 1. počítala do
    //  zůstatku i součtů. Teď se zapíše AŽ V DEN SPLATNOSTI (due ≤ dnes); do té doby ji Transakce ukazují
    //  jako 📅 naplánovanou (sablonyNaplanovane) a vidí ji Budoucí platby i Příští měsíc.
    //  S28 (v12.27, Milan – FIX-210 v2: „když přidám datum opakování před today, tak ať se zapíše i na
    //  aktuální měsíc“): pravidlo „ne zpětně“ z v12.26 zrušeno – šablona přidaná po dni splatnosti se
    //  v aktuálním měsíci zapíše hned (k datu splatnosti). Minulé měsíce se nedoplňují.
    if(due>today) return;
    const dateStr=iso(due), ym=dateStr.slice(0,7);
    if(s.posledniZapis===ym) return;                              // tento měsíc už zapsáno (i když ji pak smažeš)
    if(s.endDate && s.endDate < dateStr) return;
    // idempotence: existuje už auto-transakce téže šablony k tomuto datu?
    if(S.transactions.some(t=>t.date===dateStr && t.name===s.name && t.note && t.note.includes('Auto-šablona'))) { s.posledniZapis=ym; added++; return; }
    s.posledniZapis=ym;
    if(s.type==='transfer'){
      S.transactions.push(...presunParSPoplatkem({from:s.wallet,to:s.walletTo,amt:s.amount,date:dateStr,name:s.name,note:'Auto-šablona: '+s.name}));   // FIX-494
    } else {
      const _k=typeof sablonaCastka==='function'?sablonaCastka(s,dateStr):s.amount;   // v12.17: rozpis záloh – částka platná v den platby
      const tx={id:uid(),name:s.name,amount:_k,amt:_k,type:s.type,date:dateStr,category:s.catId||'',catId:s.catId||'',note:'Auto-šablona: '+s.name,wallet:s.wallet||null};
      if(s.debtId) _sablonaSplatka(tx, s);   // v12.02
      //  S27 (v11.86): záloha z měřidla – podkategorie a vazba na měřidlo (📟 Energie a voda ji čte)
      if(typeof sablonaDoTx==='function') sablonaDoTx(tx, s); else if(s.subcat) tx.subcat=s.subcat;   // v12.27: podkategorie, typ platby, tagy
      if(s.energie) tx.energie=Object.assign({},s.energie);
      S.transactions.push(tx);
    }
    added++;
  });
  if(added>0 && typeof debtAplikujCekajiciSplatky==='function') debtAplikujCekajiciSplatky();   // v12.02: splátka s dnešním datem
  if(added>0){ save(); if(typeof renderPage==='function') renderPage(); }
}

// ══════════════════════════════════════════════════════
//  NASTAVENÍ
// ══════════════════════════════════════════════════════
let _settings = {lang:'cs', currency:'CZK', dateFmt:'cs'};

async function loadSettings(uid) {
  try {
    const snap = await _get(_ref(_db, `users/${uid}/settings`));
    if(snap.exists()) _settings = Object.assign(_settings, snap.val());
  } catch(e) {}
  applySettings();
  applyLanguage();
}
// TODO-234 (S20): zápis nastavení vytažen z saveSettingsBtn do sdíleného helperu –
// onboarding krok 1 (ui.js) ukládá tatáž data a nesmí duplikovat cestu k Firebase.
function persistSettings() {
  if(window._currentUser && !_isLocalMode) {
    _set(_ref(_db, `users/${window._currentUser.uid}/settings`), _settings)
      .catch(e => console.error('Settings save error:', e));
  } else if(_isLocalMode) {
    try { localStorage.setItem('ff_v43_settings', JSON.stringify(_settings)); } catch(e) {}
  }
}
function saveSettingsBtn() {
  _settings.lang = document.getElementById('settingLang')?.value || 'cs';
  _settings.currency = document.getElementById('settingCurrency')?.value || 'CZK';
  _settings.convCur = document.getElementById('settingConvCur')?.value || ''; // v8.72: preferovaná převodní měna
  // S17.5 (Milan): výchozí peněženka + typ platby pro novou transakci
  _settings.defWallet = document.getElementById('settingDefWallet')?.value || '';
  _settings.defPayType = document.getElementById('settingDefPayType')?.value || '';
  _settings.dateFmt = document.getElementById('settingDateFmt')?.value || 'cs';
  _settings.household_adults = parseInt(document.getElementById('settingAdults')?.value) || 2;
  _settings.household_ch013 = parseInt(document.getElementById('settingChildren013')?.value) || 0;
  _settings.household_ch14  = parseInt(document.getElementById('settingChildren14')?.value) || 0;
  // FIX (S12.1): Den výplaty (settingFirstDay) se dosud vůbec neukládal. 0 = automaticky z transakcí.
  const _fdEl = document.getElementById('settingFirstDay');
  if(_fdEl) _settings.firstDay = parseInt(_fdEl.value) || 0;
  // S13: frekvence výplaty (Runway cyklus) – monthly/biweekly/weekly/semimonthly/irregular
  const _pfEl = document.getElementById('settingPayFreq');
  if(_pfEl) _settings.payFreq = _pfEl.value || 'monthly';
  const _mrEl = document.getElementById('settingMinReserve');
  if(_mrEl) _settings.minReserve = Math.max(0, parseInt(_mrEl.value) || 0);   // S12.1: nedotknutelná rezerva pro Runway
  _settings.household = calcOECD(_settings.household_adults, _settings.household_ch013, _settings.household_ch14);
  // Save settings separately from data
  if(window._currentUser && !_isLocalMode) {
    _set(_ref(_db, `users/${window._currentUser.uid}/settings`), _settings)
      .catch(e => console.error('Settings save error:', e));
  } else if(_isLocalMode) {
    try { localStorage.setItem('ff_v43_settings', JSON.stringify(_settings)); } catch(e) {}
  }
  // Apply language to UI
  applyLanguage();
  // Session 10: stavové tlačítko – po uložení zešedne + banner „Máte uloženo"
  if(typeof markSettingsSaved === 'function') markSettingsSaved();
  const bar = document.getElementById('settingsSaveBar');
  if(bar) bar.style.display = 'none';
  // Toast zpráva
  if(typeof showToast === 'function') {
    showToast(_settings.lang==='en'?'✅ Settings saved!':'✅ Nastavení uloženo!');
  }
  // v8.60 (TODO-150): změna základní měny se projeví hned (překreslit aktuální stránku)
  if(typeof renderPage === 'function') { try { renderPage(); } catch(_){} }
}

const TRANSLATIONS = {
  cs: {
    dashboard:'Dashboard', expenses:'Souhrn výdajů', transactions:'Transakce', bank:'Bank',
    prediction:'Predikce', loans:'Půjčky', charts:'Grafy', birthdays:'Narozeniny a přání',
    stats:'Statistiky', categories:'Kategorie', ai:'AI Rádce', family:'Rodinný souhrn',
    sharing:'Sdílení & partneři', wallets:'Peněženky', payTypes:'Typy plateb',
    templates:'Opakované šablony', settings:'Nastavení', about:'O aplikaci',
    projects:'Projekty', report:'Měsíční report',
    income:'Příjmy', outcome:'Výdaje', balance:'Saldo', savings:'Úspory',
    addTx:'Přidat transakci', save:'Uložit', cancel:'Zrušit',
    overview:'Přehled', planning:'Plánování', management:'Správa',
    noTransactions:'Žádné transakce', currency:'Kč'
  },
  en: {
    dashboard:'Dashboard', expenses:'Expense Summary', transactions:'Transactions', bank:'Bank',
    prediction:'Prediction', loans:'Loans', charts:'Charts', birthdays:'Birthdays & Wishes',
    stats:'Statistics', categories:'Categories', ai:'AI Advisor', family:'Family Summary',
    sharing:'Sharing & Partners', wallets:'Wallets', payTypes:'Payment Types',
    templates:'Recurring Templates', settings:'Settings', about:'About',
    projects:'Projects', report:'Monthly Report',
    income:'Income', outcome:'Expenses', balance:'Balance', savings:'Savings',
    addTx:'Add Transaction', save:'Save', cancel:'Cancel',
    overview:'Overview', planning:'Planning', management:'Management',
    noTransactions:'No transactions', currency:'CZK'
  }
  //  v12.91 (Milan): slovenština odstraněna – překlad byl jen menu, appka zůstávala česky.
};

function t(key) {
  const lang = _settings.lang || 'cs';
  return (TRANSLATIONS[lang] || TRANSLATIONS.cs)[key] || key;
}

function applyLanguage() {
  //  v12.91: jazyk 'sk' už neexistuje (a cokoli neznámého) → čeština
  if (_settings.lang && !TRANSLATIONS[_settings.lang]) _settings.lang = 'cs';
  const lang = _settings.lang || 'cs';
  // Update nav labels
  const navMap = {
    'prehled': t('dashboard'), 'souhrn': t('expenses'), 'transakce': t('transactions'),
    'bank': t('bank'), 'predikce': t('prediction'), 'dluhy': t('loans'),
    'grafy': t('charts'), 'narozeniny': t('birthdays'), 'statistiky': t('stats'),
    'kategorie': t('categories'), 'ai': t('ai'), 'rodina': t('family'),
    'sdileni': t('sharing'), 'penezenky': t('wallets'), 'typy': t('payTypes'),
    'sablony': t('templates'), 'nastaveni': t('settings'), 'oAplikaci': t('about'),
    'projekty': t('projects'), 'report': t('report')
  };
  // Update PAGE_TITLES
  Object.assign(PAGE_TITLES, navMap);
  // Update current page title
  const titleEl = document.getElementById('pageTitle');
  if(titleEl && PAGE_TITLES[curPage]) titleEl.textContent = PAGE_TITLES[curPage];
  // Update nav items text
  document.querySelectorAll('.nav-item[onclick*="showPage"]').forEach(el => {
    const match = el.getAttribute('onclick')?.match(/showPage[^']*'([^']+)'/);
    if(match && navMap[match[1]]) {
      const icon = el.querySelector('.nav-icon');
      if(icon) el.innerHTML = el.innerHTML.replace(/(<\/span>\s*)([^<💎]+)/, `$1 ${navMap[match[1]]} `);
    }
  });
  // Update FAB tooltip
  const fab = document.getElementById('mainFab');
  if(fab) fab.title = t('addTx');
  // Update html lang attribute
  document.documentElement.lang = lang;
  //  v12.91: anglická kostra celé obrazovky (i18n.js) – menu výše řeší jen navigaci
  if (typeof i18nPrepni === 'function') i18nPrepni(lang);
}

function saveSettings() {
  const l=document.getElementById('settingLang')?.value;
  const c=document.getElementById('settingCurrency')?.value;
  const d=document.getElementById('settingDateFmt')?.value;
  if(l) _settings.lang=l;
  if(c) _settings.currency=c;
  if(d) _settings.dateFmt=d;
}

function applySettings() {
  // TODO-216 (v9.91): popisky peněžních polí nesou v app.html natvrdo „(Kč)" –
  //   po načtení nastavení se přepíšou symbolem základní měny. Volá se odsud,
  //   protože applySettings() běží při startu i po každé změně měny.
  if(typeof refreshMoneyLabels==='function') refreshMoneyLabels();
  // Only updates UI to reflect current _settings – does NOT save
  const el1=document.getElementById('settingLang'); if(el1 && el1.value !== _settings.lang) el1.value=_settings.lang;
  const el2=document.getElementById('settingCurrency'); if(el2 && el2.value !== _settings.currency) el2.value=_settings.currency;
  const el3=document.getElementById('settingDateFmt'); if(el3 && el3.value !== _settings.dateFmt) el3.value=_settings.dateFmt;
  const el4=document.getElementById('settingAdults'); if(el4) el4.value=_settings.household_adults||2;
  const el5=document.getElementById('settingChildren013'); if(el5) el5.value=_settings.household_ch013||0;
  const el6=document.getElementById('settingChildren14'); if(el6) el6.value=_settings.household_ch14||0;
  updateHouseholdEquiv();
  // Set export date defaults
  const today=(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const firstOfMonth=new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0')+'-01';   // S25 v11.44: dřív přes UTC → poslední den minulého měsíce
  const ef=document.getElementById('exportFrom');if(ef&&!ef.value)ef.value=firstOfMonth;
  const et=document.getElementById('exportTo');if(et&&!et.value)et.value=today;
  // Show/hide local mode card
  const lc=document.getElementById('localModeCard');
  if(lc)lc.style.display=_isLocalMode?'block':'none';
}

async function migrateToGoogle() {
  if(!_isLocalMode) return;
  // Save current local data to temp
  const localData = Object.assign({}, S);
  // Sign in with Google
  if(!window._signInGoogle) { alert('Firebase se načítá...'); return; }
  // Store data for after login
  window._pendingMigration = localData;
  window._signInGoogle();
}
function importDataPrompt() {
  const inp=document.createElement('input');inp.type='file';inp.accept='.json';
  inp.onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=ev=>{
      try{
        const data=JSON.parse(ev.target.result);
        if(!confirm('Přepsat všechna stávající data importovanými daty?'))return;
        S=Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[]},data);
        S.curMonth=new Date().getMonth();S.curYear=new Date().getFullYear();
        save();renderPage();alert('✅ Data úspěšně importována!');
      }catch(e){alert('Chyba: soubor není platný JSON');}
    };
    r.readAsText(f);
  };
  inp.click();
}
//  S28 (v12.37, audit bod 23): stará confirmDeleteAllData (bez potvrzovacího slova SMAZAT) smazána – platí
//  verze v settings.js, která se načítá později; kdyby settings.js někdy selhal, nebezpečnější kopie by ožila.
function exportCSV() {
  const from=document.getElementById('exportFrom')?.value;
  const to=document.getElementById('exportTo')?.value;
  const type=document.getElementById('exportType')?.value||'all';
  const D=getData();
  let txs=(D.transactions||[]).filter(t=>!t.splitParent);
  if(from)txs=txs.filter(t=>t.date>=from);
  if(to)txs=txs.filter(t=>t.date<=to);
  if(type!=='all')txs=txs.filter(t=>t.type===type);
  txs=txs.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  const esc=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`;
  const header='Datum;Název;Částka;Měna;Typ;Kategorie;Podkategorie;Peněženka;Typ platby;Poznámka\n';
  const pts=(typeof getPayTypes==='function')?getPayTypes(D):(D.payTypes||[]);
  const rows=txs.map(t=>{
    const cat=(D.categories||[]).find(c=>c.id===(t.catId||t.category));
    const w=(D.wallets||[]).find(x=>x.id===t.wallet);
    const pt=pts.find(p=>p.id===t.payType);
    const amt=t.amount||t.amt||0;
    return [t.date, esc(t.name), amt, (t.currency||'CZK'),
      (t.type==='income'?'Příjem':t.type==='expense'?'Výdaj':'Převod'),
      esc(cat?.name||''), esc(t.subcat||''), esc(w?.name||''), esc(pt?.name||''), esc(t.note||'')
    ].join(';');
  }).join('\n');
  if(!txs.length){ if(typeof showToast==='function') showToast('⚠️ Žádné transakce k exportu'); return; }
  const blob=new Blob(['\uFEFF'+header+rows],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='financeflow-transakce-'+(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10))+'.csv';
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  if(typeof showToast==='function') showToast(`📊 Exportováno ${txs.length} transakcí`);
  if(typeof closeModal==='function') closeModal('modalExportCsv');
}
function showPrivacyPolicy() { openPrivacyPolicy(); }
function showTerms() { openTerms(); }

// ══════════════════════════════════════════════════════
//  v9.75 (TODO-210): RECENZE PŘÍMO V APLIKACI
//
//  Dřív tu byla jen hláška „až budeme na Google Play". Zpětná vazba od prvních
//  uživatelů je přitom nejcennější právě teď – čekat na Play Store znamená
//  přijít o ni. Až aplikace na Play bude, uživatele tam odsud pošleme znovu.
//
//  ULOŽENÍ: reviews/{uid} – jedna recenze na uživatele, přepisovatelná.
//  Uzel je MIMO users/{uid}, takže kaskáda .write neplatí a pravidla jsou nutná
//  (poučení FIX-220: co není výslovně povoleno, je zakázáno).
// ══════════════════════════════════════════════════════
let _revStars = 0;
let _revStats = null;

function rateApp() {
  const uid = window._currentUser && window._currentUser.uid;
  if (!uid) { if (typeof showToast === 'function') showToast('Pro hodnocení se musíš přihlásit'); return; }
  _revStars = 0;
  _openReviewModal();
  _loadReviewStats();
  //  načíst vlastní předchozí recenzi, ať ji uživatel může upravit
  try {
    _get(_ref(_db, `reviews/${uid}`)).then(sn => {
      if (sn && sn.exists && sn.exists()) {
        const r = sn.val();
        _revStars = r.stars || 0;
        const ta = document.getElementById('revText'); if (ta) ta.value = r.text || '';
        _renderReviewStars();
        const t = document.getElementById('revTitle');
        if (t) t.textContent = 'Upravit hodnocení';
      }
    }).catch(() => {});
  } catch (e) {}
}

function _openReviewModal() {
  //  v9.76 (FIX-249): modal je staticky v app.html (stejně jako Privacy/Terms).
  //  Dřív se generoval v JS s třídami modal/modal-content, které aplikace nemá –
  //  chyběly centrovací styly a okno se zobrazilo mimo obrazovku.
  const m = document.getElementById('modalReview');
  if (!m) { console.warn('[review] modalReview není v app.html'); return; }
  _renderReviewStars();
  m.classList.add('open');
}

function closeReviewModal() {
  const m = document.getElementById('modalReview');
  if (m) m.classList.remove('open');
  const t = document.getElementById('revTitle');
  if (t) t.textContent = '⭐ Ohodnotit aplikaci';
}

function _renderReviewStars() {
  const el = document.getElementById('revStars'); if (!el) return;
  el.innerHTML = [1, 2, 3, 4, 5].map(n => `
    <button onclick="setReviewStars(${n})" title="${n} z 5"
      style="background:none;border:0;cursor:pointer;font-size:2rem;line-height:1;padding:0;
             filter:${n <= _revStars ? 'none' : 'grayscale(1)'};opacity:${n <= _revStars ? '1' : '.35'};transition:all .12s">⭐</button>`).join('');
}

function setReviewStars(n) { _revStars = n; _renderReviewStars(); }

async function submitReview() {
  const uid = window._currentUser && window._currentUser.uid;
  if (!uid) return;
  if (!_revStars) { if (typeof showToast === 'function') showToast('Vyber prosím počet hvězdiček'); return; }
  const txt = ((document.getElementById('revText') || {}).value || '').trim().slice(0, 600);
  try {
    await _set(_ref(_db, `reviews/${uid}`), {
      stars: _revStars,
      text: txt,
      at: Date.now(),
      ver: (document.title.match(/v[\d.]+/) || [''])[0],   // verze z titulku – APP_VERSION v appce není
      name: (window._userProfile && window._userProfile.displayName) || ''
    });
    //  v9.77: potvrzení se ukáže v okně a teprve pak se zavře – uživatel má
    //  vidět, že se akce povedla, i kdyby toast přehlédl.
    const box = document.getElementById('revStatsBox');
    if (box) box.innerHTML = `<div style="padding:9px 11px;background:rgba(74,222,128,.14);border-left:3px solid var(--income);border-radius:0 9px 9px 0;font-size:.8rem;color:#e8eaf2">✅ Uloženo, díky za hodnocení! 💚</div>`;
    if (typeof showToast === 'function') showToast('Díky za hodnocení! 💚');
    setTimeout(closeReviewModal, 900);
    _revStats = null;
    _loadReviewStats();
    if (typeof renderSettingsPage === 'function') renderSettingsPage();
  } catch (e) {
    //  v9.77: nejčastější příčina je PERMISSION_DENIED, když nejsou nasazená
    //  Firebase pravidla pro uzel reviews. Chybu ukážeme PŘÍMO V OKNĚ – toast
    //  se dá přehlédnout a uživatel by nevěděl, jestli se uložilo, nebo ne.
    console.warn('[review] uložení selhalo:', e);
    const box = document.getElementById('revStatsBox');
    const denied = /permission|denied/i.test(e && e.message || '');
    if (box) box.innerHTML = `<div style="padding:9px 11px;background:rgba(248,113,113,.12);border-left:3px solid var(--expense);border-radius:0 9px 9px 0;font-size:.76rem;color:#e8eaf2;line-height:1.5">
      Hodnocení se nepodařilo uložit.${denied ? ' Chybí oprávnění k zápisu — zkus to prosím později.' : ''}</div>`;
    if (typeof showToast === 'function') showToast('Hodnocení se nepodařilo uložit');
  }
}

//  Souhrn (průměr + počet). Načítá se jednou za relaci, výsledek se drží v paměti.
async function _loadReviewStats(force) {
  if (_revStats && !force) { _renderReviewStats(); return; }
  try {
    const sn = await _get(_ref(_db, 'reviews'));
    const val = (sn && sn.exists && sn.exists()) ? sn.val() : null;
    const arr = val ? Object.values(val).filter(r => r && r.stars) : [];
    _revStats = arr.length
      ? { count: arr.length, avg: arr.reduce((a, r) => a + r.stars, 0) / arr.length }
      : { count: 0, avg: null };
  } catch (e) {
    //  Čtení může být pravidly omezené – souhrn pak prostě nezobrazíme.
    _revStats = { count: 0, avg: null, err: 1 };
  }
  _renderReviewStats();
}

function _renderReviewStats() {
  const box = document.getElementById('revStatsBox');
  if (box) box.innerHTML = reviewStatsHTML();
  const sub = document.getElementById('rateAppSub');
  if (sub && _revStats && _revStats.count) {
    sub.textContent = `${_revStats.avg.toFixed(1).replace('.', ',')} ★ · ${_revStats.count} ${_revStats.count === 1 ? 'hodnocení' : _revStats.count < 5 ? 'hodnocení' : 'hodnocení'}`;
  }
}

function reviewStatsHTML() {
  if (!_revStats || _revStats.err) return '';
  if (!_revStats.count) return '<span style="color:#a8aec8">Zatím nikdo nehodnotil – můžeš být první.</span>';
  const a = _revStats.avg;
  return `<div style="display:flex;align-items:center;gap:9px;padding:9px 11px;background:var(--surface2);border-radius:9px">
    <span style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800;color:var(--debt)">${a.toFixed(1).replace('.', ',')}</span>
    <span style="font-size:1rem">${'⭐'.repeat(Math.round(a))}</span>
    <span style="margin-left:auto;font-size:.74rem;color:#a8aec8">${_revStats.count} ${_revStats.count === 1 ? 'hodnocení' : 'hodnocení'}</span>
  </div>`;
}

//  Až bude aplikace na Google Play, odsud se uživatel pošle i tam.
function openPlayStoreReview() {
  window.open('https://play.google.com/store/apps/details?id=cz.financeflow.app', '_blank');
}

function openPrivacyPolicy() {
  document.getElementById('modalPrivacy').classList.add('open');
}
function openTerms() {
  document.getElementById('modalTerms').classList.add('open');
}
function openContactForm() {
  document.getElementById('modalContact').classList.add('open');
  document.getElementById('contactStatus').innerHTML = '';
  // Vyčisti formulář
  document.getElementById('contactName').value = '';
  document.getElementById('contactEmail').value = '';
  document.getElementById('contactMessage').value = '';
}
function switchPrivacyLang(lang, btn) {
  document.getElementById('privacyCZ').style.display = lang==='cz' ? 'block' : 'none';
  document.getElementById('privacyEN').style.display = lang==='en' ? 'block' : 'none';
  document.querySelectorAll('#modalPrivacy .tx-filt-btn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
}
function switchTermsLang(lang, btn) {
  document.getElementById('termsCZ').style.display = lang==='cz' ? 'block' : 'none';
  document.getElementById('termsEN').style.display = lang==='en' ? 'block' : 'none';
  document.querySelectorAll('#modalTerms .tx-filt-btn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
}
async function sendContactForm() {
  const name    = (document.getElementById('contactName')?.value||'').trim();
  const email   = (document.getElementById('contactEmail')?.value||'').trim();
  const type    = document.getElementById('contactType')?.value||'other';
  const message = (document.getElementById('contactMessage')?.value||'').trim();
  const status  = document.getElementById('contactStatus');

  if(!email) {
    status.innerHTML='<div class="insight-item bad"><div class="insight-icon">⚠️</div><div class="insight-text">Prosím vyplňte email.</div></div>';
    return;
  }
  if(!message) {
    status.innerHTML='<div class="insight-item bad"><div class="insight-icon">⚠️</div><div class="insight-text">Prosím vyplňte zprávu.</div></div>';
    return;
  }

  status.innerHTML='<div class="insight-item warn"><div class="insight-icon">⏳</div><div class="insight-text">Odesílám...</div></div>';

  let saved = false;

  // 1. Ulož do Firebase
  try {
    if(window._db) {
      const key = Date.now()+'_'+Math.random().toString(36).slice(2,6);
      const uid = window._currentUser?.uid||'anon';
      await _set(_ref(_db,'support/'+key),{
        name,email,type,message,uid,
        date:new Date().toISOString(),version:'6.41',status:'new'
      });
      saved = true;
    }
  } catch(e) { console.log('Firebase save error:',e); }

  // 2. EmailJS - pošle email přímo (nevyžaduje doménu)
  try {
    const EMAILJS_SERVICE = 'service_financeflow';
    const EMAILJS_TEMPLATE = 'template_contact';
    const EMAILJS_KEY = 'YOUR_EMAILJS_PUBLIC_KEY'; // TODO: doplnit z emailjs.com
    
    if(EMAILJS_KEY !== 'YOUR_EMAILJS_PUBLIC_KEY' && window.emailjs) {
      await window.emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
        from_name: name||'Anonymní',
        from_email: email,
        msg_type: type,
        message,
        to_email: 'bc.milda@gmail.com'
      }, EMAILJS_KEY);
    } else {
      // Fallback: Worker s Resend
      const typeLabel = type==='bug'?'🐛 Chyba':type==='feature'?'💡 Návrh':type==='support'?'❓ Podpora':'📧 Zpráva';
      // Získej Firebase ID token pro autorizaci Workeru
      let idToken = '';
      try {
        if(window._currentUser) idToken = await window._currentUser.getIdToken();
      } catch(e) { console.log('Token error:', e); }
      const headers = {'Content-Type':'application/json'};
      if(idToken) headers['Authorization'] = 'Bearer ' + idToken;
      const workerRes = await fetch('https://misty-limit-0523.bc-milda.workers.dev',{
        method:'POST',
        headers,
        body:JSON.stringify({type:'contact_form',payload:{from_name:name,from_email:email,msg_type:type,message}})
      });
      const workerData = await workerRes.json().catch(()=>({}));
      console.log('Worker response:', workerData);
    }
  } catch(e) { console.log('Email send error:',e); }

  if(saved) {
    status.innerHTML='<div class="insight-item good"><div class="insight-icon">✅</div><div class="insight-text"><strong>Děkujeme!</strong> Vaše zpráva byla přijata. Odpovíme na <strong>'+email+'</strong>.</div></div>';
    setTimeout(()=>{
      document.getElementById('contactName').value='';
      document.getElementById('contactEmail').value='';
      document.getElementById('contactMessage').value='';
      status.innerHTML='';
      closeModal('modalContact');
    },2500);
  } else {
    status.innerHTML='<div class="insight-item bad"><div class="insight-icon">❌</div><div class="insight-text">Nepodařilo se uložit. Napište přímo na <strong>bc.milda@gmail.com</strong>.</div></div>';
  }
}

function showEmailSuggest(val) {
  const el = document.getElementById('emailSuggest');
  if(!el) return;
  const atIdx = val.indexOf('@');
  if(atIdx < 0) { el.style.display='none'; return; }
  const prefix = val.slice(0, atIdx+1);
  const typed = val.slice(atIdx+1).toLowerCase();
  const domains = ['gmail.com','seznam.cz','email.cz','outlook.com','hotmail.com','icloud.com','yahoo.com','centrum.cz','volny.cz'];
  const matches = typed ? domains.filter(d => d.startsWith(typed)) : domains;
  if(!matches.length) { el.style.display='none'; return; }
  el.style.display = 'block';
  el.innerHTML = matches.map(d =>
    `<div style="padding:8px 12px;cursor:pointer;font-size:.84rem" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''" onclick="document.getElementById('contactEmail').value='${prefix}${d}';hideEmailSuggest()">${prefix}<strong>${d}</strong></div>`
  ).join('');
}
function hideEmailSuggest() {
  const el = document.getElementById('emailSuggest');
  if(el) el.style.display = 'none';
}


// ══════════════════════════════════════════════════════
//  CELKOVÝ MAJETEK (NET WORTH)
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
//  S27 (v11.98, Milan: „stejná hodnota se objevuje i při přepnutí měsíce, což může zkreslovat
//  hodnocení… zapnout odečítání od zvoleného zůstatku – možná se tak najdou zapomenuté transakce“).
//  Čistý majetek KE DNI: peněženky dopočítané od zadaného zůstatku (walletBalanceAt – stejně jako
//  číslo v závorce v Transakcích), Virtuální peněženka z vkladů do cílů s datem, aktiva z historie
//  hodnoty. Dluhy historii nemají (zbývá jen dnešní částka) → dnešní stav s poznámkou.
//  den = 'YYYY-MM-DD'; bez dne (nebo dnes/budoucnost) = dnešní stav jako dřív.
// ══════════════════════════════════════════════════════
function _nwDnes() { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
//  Hodnota aktiva na konci dne: poslední zapsaná hodnota do toho dne + vklady z napojených
//  transakcí po ní (ADR-076: vklady se přičítají nad poslední ocenění). Bez historie do toho dne
//  appka hodnotu nezná → dnešní hodnota s příznakem (v kartě „· dnes“).
function _nwAktivumKDni(a, den) {
  const vals = (a.valuations || []).filter(x => x && x.d && x.d <= den).sort((x, y) => x.d.localeCompare(y.d));
  if (!vals.length) return { v: a.value || 0, dnes: true };
  const z = vals[vals.length - 1]; let v = z.v || 0;
  if (a.linkedCatId && typeof assetDepositEvents === 'function')
    assetDepositEvents(a).forEach(e => { if (e.d > z.d && e.d <= den) v += e.amt; });
  return { v, dnes: false };
}
//  Hotovost a spořicí peněženka nemůžou být v mínusu → mínus v období = v appce chybí příjem/vklad
//  (typicky výběr z bankomatu). Běžný účet a karta můžou (kontokorent, kreditka) – ty se nehlídají.
function _nwZaporneVObdobi(D, od, doDne) {
  const out = [];
  if (typeof walletBalanceAt !== 'function' || !od || !doDne || od > doDne) return out;
  (D.wallets || []).filter(w => w.type === 'cash' || w.type === 'savings' || w.type === 'benefit').forEach(w => {   // v12.95: i 🎁 benefitní karta
    let min = Infinity, minDen = null;
    const d = new Date(od + 'T12:00:00'), p = n => String(n).padStart(2, '0');
    for (let i = 0; i < 62; i++) {
      const s = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      if (s > doDne) break;
      const b = walletBalanceAt(w.id, D, s);
      if (b < min) { min = b; minDen = s; }
      d.setDate(d.getDate() + 1);
    }
    if (min < -0.5) out.push({ name: w.name, min, den: minDen, currency: w.currency || 'CZK' });
  });
  return out;
}

function computeNetWorth(D, den) {
  D = D || getData();
  const kDni = (den && den < _nwDnes()) ? den : null;   // v11.98: null = dnešní stav
  const wallets = D.wallets || [];
  let total = 0;
  const rows = wallets.map(w => {
    const bal = (kDni && typeof walletBalanceAt === 'function') ? walletBalanceAt(w.id, D, kDni) : computeWalletBalance(w.id, D);
    // Pro součet majetku přepočti na CZK; v řádku ukaž originál v měně peněženky
    const balCZK = (typeof toCZK==='function') ? toCZK(bal, w.currency||'CZK') : bal;
    total += balCZK;
    return { name: w.name, type: w.type, balance: bal, balanceCZK: balCZK, currency: w.currency||'CZK', color: w.color || '#4ade80' };
  });
  // Add bank savings if no wallets defined
  if(!rows.length) {
    const bankBal = computeBank(D);
    total = bankBal;
    rows.push({ name: 'Úspory (Bank)', type: 'savings', balance: bankBal, color: '#60a5fa' });
  }
  // Virtuální peněženka (naspořeno v aktivních cílech) jako řádek majetku
  if (typeof goalGetSaved === 'function') {
    // FIX-289 (S20, Milan): dřív `w.done !== true` – SPLNĚNÝ cíl vypadl z výpočtu
    //   a Virtuální peněženka z Čistého majetku zmizela. Jenže označit cíl za
    //   splněný NEZNAMENÁ vybrat z něj peníze – ty tam leží dál, dokud si je
    //   člověk nepřevede zpátky do peněženky. Do majetku patří vždy, když tam jsou.
    const goalsWithMoney = (D.wishes||[]).filter(w => w.isGoal);
    const vwSaved = goalsWithMoney.reduce((s,g) => s + (kDni && typeof _goalDeposits !== 'undefined'
      ? (_goalDeposits[g.id] || []).filter(d => String(d.date || '').slice(0, 10) <= kDni).reduce((a, d) => a + (d.amount || 0), 0)   // v11.98: vklady do toho dne
      : goalGetSaved(g.id)), 0);
    if (vwSaved > 0) {
      total += vwSaved;
      rows.push({ name: 'Virtuální peněženka', type: 'savings', balance: vwSaved, balanceCZK: vwSaved, currency: 'CZK', color: '#f59e0b', isVirtual: true });
    }
  }
  // FIX-287 (S20, Milan): FINANČNÍ AKTIVA do Čistého majetku. Dashboard počítal jen
  //   peněženky + cíle − dluhy, takže nemovitosti, investice ani rezerva se nezapočítaly –
  //   karta Aktiva pak ukazovala úplně jiné číslo než Dashboard.
  //   VYNECHÁVÁME tier 'virtual' („Vklad do cíle") – to jsou týtéž peníze, které už nese
  //   řádek Virtuální peněženka výše (viz FIX-285). Bez toho by se počítaly dvakrát.
  let totalAssets = 0;
  const assetRows = [];
  (D.assets||[]).forEach(a => {
    if (typeof assetTier === 'function' && assetTier(a) === 'virtual') return;
    const h = kDni ? _nwAktivumKDni(a, kDni) : { v: a.value || 0, dnes: false };   // v11.98
    const v = h.v;
    if (!v) return;
    totalAssets += v;
    assetRows.push({ name: a.name, type: a.type, balance: v, balanceCZK: v, currency: 'CZK',
                     color: a.color || '#c9cede', isAsset: true, icon: a.icon, dnes: h.dnes });
  });
  // Subtract debts – v12.01: u minulého dne zbytek ke dni (navázané splátky a 📜 změny půjčky)
  const totalDebt = (D.debts||[]).reduce((a,d) => a + ((kDni && typeof debtZbyvaKDni === 'function') ? debtZbyvaKDni(d, D, kDni) : (d.remaining || 0)), 0);
  return { total: total + totalAssets - totalDebt, rows, totalDebt, assetRows, totalAssets,
           totalWithoutAssets: total - totalDebt, kDni };
}

let _networthShowDebt = true;
// FIX-287: zobrazovat finanční aktiva v Čistém majetku (výchozí ANO – patří do majetku).
let _networthShowAssets = (()=>{ try { return localStorage.getItem('ff_nw_assets') !== '0'; } catch(e){ return true; } })();

//  v12.89 (Milan: „skryju Dluhy a Finanční aktiva, ale při dalším přihlášení je to zase vidět“):
//  volba se ukládá do S.uiCfg.nwSkryt { dluhy, aktiva } (1 = skryto, 0 = vidět) → synchronizuje se
//  s účtem a platí i na jiném zařízení. Dřív dluhy jen v paměti, aktiva v localStorage zařízení.
function nwSkryto(k) {
  const u = (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.nwSkryt) || null;
  if (u && u[k] != null) return !!u[k];
  if (k === 'aktiva') { try { return localStorage.getItem('ff_nw_assets') === '0'; } catch (e) {} }
  return false;
}
function _nwSkrytUloz(k, skryt) {
  if (typeof S === 'undefined') return;
  S.uiCfg = S.uiCfg || {}; S.uiCfg.nwSkryt = Object.assign({}, S.uiCfg.nwSkryt || {}, { [k]: skryt ? 1 : 0 });
  if (typeof save === 'function') save();
}
function toggleNetworthDebt() {
  _networthShowDebt = !_networthShowDebt;
  _nwSkrytUloz('dluhy', !_networthShowDebt);
  renderNetWorth();
}

// ══════════════════════════════════════════════════════
//  FINANČNÍ SKÓRE – Dashboard karta
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
// FINANČNÍ SKÓRE v2 – computeFinancialScore()
// Session 8, FIX-078 — Přepracování dle ADR-042 (Option C)
//
// 4 NEZÁVISLÉ složky (bez dvojitého postihu za záporné saldo):
//   S1: Cash flow (0–25)   expRatio = výdaje/příjmy AKTUÁLNÍ měsíc
//   S2: Zadluženost (0–25) DTI (0–13) + DSTI (0–12) NEZÁVISLE
//   S3: Rezerva (0–25)     monthsReserve = úspory/baseIncome HISTORICKÁ
//   S4: Spoření (0–25)     activeSavingRate = isSaving kategorií/baseIncome
//
// + Konzistenční bonus (+2/+5/+9/+13/+15) za nepřetržité zlepšení
// Lookup tabulky s 1-bodovými rozestupy. Max 100 (cap).
// ══════════════════════════════════════════════════════
// v8.72: bodovací tabulky S1/S4 sdílené s Měsíčním reportem (3 složky zdraví)
const _FIN_S1_TABLE = [
  [0.50,25],[0.54,24],[0.58,23],[0.62,22],[0.66,21],[0.70,20],
  [0.73,19],[0.76,18],[0.79,17],[0.82,16],[0.85,15],[0.88,14],
  [0.91,13],[0.94,12],[0.97,11],[1.00,10],[1.04,9],[1.08,8],
  [1.12,7],[1.17,6],[1.22,5],[1.28,4],[1.35,3],[1.45,2],[1.60,1],
];
const _FIN_S4_TABLE = [
  [25,25],[23,24],[21,23],[19,22],[17,21],[15,20],
  [13,18],[11,16],[9,14],[7,12],[5,10],[4,8],[3,6],[2,4],[1,2],[0.1,1],
];
function finScoreS1(expRatio){ // výdaje/příjmy → 0–25 b (bodovací tabulka Cash flow)
  if(expRatio==null) return 12;
  for(const [t,p] of _FIN_S1_TABLE){ if(expRatio<=t) return p; }
  return 0;
}
function finScoreS4(rate){ // % základu odloženo do investic → 0–25 b (tabulka Spoření)
  if(rate==null) return 12;
  for(const [t,p] of _FIN_S4_TABLE){ if(rate>=t) return p; }
  return 0;
}

//  v9.58 (FIX-228): funkce nyní přijímá měsíc/rok. Bez toho počítala vždy
//  jen aktuální měsíc, takže graf vývoje nemohl ukázat skóre 0–310 za starší
//  měsíce a musel sahat po jiném (0–100) čísle – odtud rozpor 91 vs 140.
//  v10.60 (S22): volitelný 4. parametr `_cfg` = dočasná konfigurace vah/kotev.
//  Slouží ADMIN SIMULÁTORU (adminScoringSim) – ten jím počítá „co by se stalo,
//  kdyby" nad Milanovými skutečnými daty, aniž by sáhl na ostrou `_SCORING_V2`.
//  Funkce zůstává čistá: nic nemutuje, bez parametru se chová přesně jako dřív.
//  ══ S3 REZERVA (v11.99, S27 – Milanovo rozhodnutí 22. 10. 2026) ══
//  „Kolik měsíců vydržím bez příjmu“:
//   ČITATEL – peníze rychle k dispozici ke konci vybraného měsíce (aktuální měsíc = dnes):
//     peněženky hotovost / běžný účet / spořicí / jiné (jako 🛟 Rezerva v Kalkulačkách) se zůstatkem
//     dopočítaným z transakcí (walletBalanceAt) + aktiva úrovně „rezerva“ (spořicí účet, termínovaný
//     vklad) z historie hodnoty. NE: investice, penzijko, DIP („dlouhodobé – při rychlém výběru
//     neurčitá ztráta“), kreditní karty. Peníze v cílech ANO (v12.00, Milan).
//   JMENOVATEL – průměr měsíčních výdajů za 6 měsíců: minulý měsíc = on a 5 před ním; aktuální
//     (rozběhnutý) měsíc = 6 uzavřených měsíců před ním. Měsíce bez výdajů se vynechají (nezapsaný
//     měsíc není měsíc za 0 Kč). Bez uzavřených měsíců → výdaje vybraného měsíce (nový účet).
function _s3Dlouhodobe(nazev) {
  const t = typeof assetLiqFromName === 'function' ? assetLiqFromName(nazev) : null;
  return t === 'long' || /penzij|důchod|duchod|\bdip\b|doplňkov|doplnkov/i.test(String(nazev || ''));   // 'mid' NE – neznámé jméno („Hotovost“) je taky 'mid'
}
function _s3Rezerva(D, m, y, vydajeMesice) {
  const p = n => String(n).padStart(2, '0');
  const dnesD = new Date(), dnes = dnesD.getFullYear() + '-' + p(dnesD.getMonth() + 1) + '-' + p(dnesD.getDate());
  const konec = `${y}-${p(m + 1)}-${p(new Date(y, m + 1, 0).getDate())}`;
  const kDni = konec < dnes ? konec : null;
  const LIKV = ['cash', 'account', 'savings', 'other'];
  const pen = (D.wallets || []).filter(w => !w.archived && LIKV.includes(w.type || 'other') && !_s3Dlouhodobe(w.name));
  let castka = pen.reduce((a, w) => {
    const b = (kDni && typeof walletBalanceAt === 'function') ? walletBalanceAt(w.id, D, kDni)
            : (typeof computeWalletBalance === 'function' ? computeWalletBalance(w.id, D) : (w.balance || 0));
    return a + (typeof toCZK === 'function' ? toCZK(b, w.currency || 'CZK') : b);
  }, 0);
  const akt = (typeof assetTier === 'function') ? (D.assets || []).filter(a => assetTier(a) === 'reserve' && !_s3Dlouhodobe(a.name)) : [];
  castka += akt.reduce((a, x) => a + (kDni && typeof _nwAktivumKDni === 'function' ? _nwAktivumKDni(x, kDni).v : (x.value || 0)), 0);
  //  v12.00 (Milan: „virtuální peníze (cíle) se také dají počítat jako rezerva“): peníze v cílech
  //  (Virtuální peněženka) – vklady do toho dne. Přesun do cíle peněženku sníží, takže se nic nepočítá dvakrát.
  let cile = 0;
  if (typeof goalGetSaved === 'function') (D.wishes || []).filter(g => g && g.isGoal).forEach(g => {
    cile += (kDni && typeof _goalDeposits !== 'undefined')
      ? (_goalDeposits[g.id] || []).filter(d => String(d.date || '').slice(0, 10) <= kDni).reduce((a, d) => a + (d.amount || 0), 0)
      : goalGetSaved(g.id);
  });
  if (cile > 0) castka += cile;
  //  průměr výdajů za 6 měsíců
  const selK = y * 12 + m, tedK = dnesD.getFullYear() * 12 + dnesD.getMonth();
  const posledni = selK >= tedK ? tedK - 1 : selK;
  const mesice = [];
  for (let k = posledni; k > posledni - 6; k--) {
    const v = expSum(getTx(k % 12, Math.floor(k / 12), D), D);
    if (v > 0) mesice.push(v);
  }
  let vydaje = mesice.length ? mesice.reduce((a, v) => a + v, 0) / mesice.length : 0, mesicu = mesice.length;
  if (!(vydaje > 0) && vydajeMesice > 0) { vydaje = vydajeMesice; mesicu = 0; }
  const avail = (pen.length > 0 || akt.length > 0 || cile > 0) && vydaje > 0;
  return { castka, vydaje, mesicu, avail, kDni, penezenek: pen.length, aktiv: akt.length, cile };
}

function computeFinancialScore(D, _m, _y, _cfg) {
  const _M = (_m == null) ? S.curMonth : _m;
  const _Y = (_y == null) ? S.curYear  : _y;
  const baseIncome = computeBaseIncome(D);
  const txs = getTx(_M, _Y, D);
  const totalInc = incSum(txs);
  const totalExp = expSum(txs);
  //  v12.01 (S27, Milan: „zkrátka si myslím, že se do minulosti můžeme podívat“): u minulého měsíce
  //  dluhy, jak vypadaly na jeho konci (zbytek, splátka, úrok – debtKDni v debts.js).
  const _p2 = n => String(n).padStart(2, '0'), _dn = new Date();
  const _konecM = `${_Y}-${_p2(_M + 1)}-${_p2(new Date(_Y, _M + 1, 0).getDate())}`;
  const _dnesS = `${_dn.getFullYear()}-${_p2(_dn.getMonth() + 1)}-${_p2(_dn.getDate())}`;
  const debts = (_konecM < _dnesS && typeof debtKDni === 'function') ? (D.debts || []).map(d => debtKDni(d, D, _konecM)) : (D.debts || []);

  // v8.72 (FIX-188): sjednocené splátky (installments + freq) a příjem – stejné jako
  // Bankovní hodnocení a Dluhový stres index (dřív DSTI 732 % vs 753 %).
  const monthlyPayments = computeMonthlyDebtPayments(debts === D.debts ? D : Object.assign({}, D, { debts }));
  // S16 (TODO-160): DTI = 12M klouzavý průměr, DSTI = 3–12M adaptivní (stabilní napříč měsíci)
  const incDTI  = computeEffectiveIncome(D, 12);
  const incDSTI = computeEffectiveIncome(D, 12);
  const totalDebt = debts.reduce((a,d)=>a+(d.remaining||0),0);
  const annualIncome = (incDTI||totalInc) * 12;

  // ══════════════════════════════════════════════════════
  //  v10.60 (TODO-228, S22): FINANČNÍ SKÓRE v2 – VÁHY + KOTVY
  //  Nahrazuje schodovité bodovací tabulky (76/60/41/50/31 řádků) lineární
  //  interpolací mezi kotvami (mscInterpV2, helpers.js). Důležitost složky
  //  řídí VÁHA v procentech (_SCORING_V2.vahy), ne velikost tabulky.
  //  Nezměřitelná složka NEDOSTANE ani 0 ani 100 – vypadne z výpočtu úplně,
  //  její váha se rozpustí mezi zbylé (nula lže stejně jako sto, jen opačně).
  //  Pod prahem pokrytí (50 % vah) appka NEUKÁŽE známku ani číslo – jinak by
  //  nový účet, co jen potvrdí „nemám dluh" (25 % pokrytí), dostal „Výborné".
  //  Podklad: NAVRH-skore-v2.md, scoring-config-v2.json (odsouhlaseno S22).
  //  Milanovo rozhodnutí S22: interně 0–100, zobrazení/historie ×3,1 (0–310) –
  //  stejná škála jako dřív, žádný přepočet ani svislá čára v grafu.
  // ══════════════════════════════════════════════════════
  const SV2 = _cfg || _SCORING_V2;

  // ── S1: Cash flow (výdaje/příjmy) ──
  let expRatio = null, s1sub = null;
  const s1avail = totalInc > 0 && txs.length > 0;
  if (s1avail) { expRatio = totalExp / totalInc; s1sub = mscInterpV2(SV2.S1, expRatio); }
  const s1label = !s1avail ? '⏳ Zatím nezměřeno' :
    s1sub>=80?'🟢 Cash flow OK':s1sub>=45?'🟡 Výdaje '+Math.round(expRatio*100)+'% příjmu':'🔴 Výdaje překračují příjmy';

  // ── S2: Zadluženost = DTI (60 %) + DSTI (40 %) ──
  const dti  = annualIncome > 0 ? totalDebt / annualIncome * 100 : 0;
  const dsti = (incDSTI||totalInc) > 0 ? monthlyPayments / (incDSTI||totalInc||1) * 100 : 0;
  // „nemám dluh" vs. „ještě jsem ho nezadal" vypadá v datech stejně – plný počet
  // se přizná JEN po potvrzení v onboardingu (_settings.hasDebts === false).
  const _debtsKnown = debts.length>0
    || (typeof _settings!=='undefined' && _settings && _settings.hasDebts === false);
  const s2avail = _debtsKnown;
  const dtiSub  = !s2avail ? null : (debts.length>0 ? mscInterpV2(SV2.DTI, dti)   : 100);
  const dstiSub = !s2avail ? null : (debts.length>0 ? mscInterpV2(SV2.DSTI, dsti) : 100);
  const s2sub = s2avail ? (dtiSub*SV2.podilDTI + dstiSub*SV2.podilDSTI)/100 : null;
  const s2label = !s2avail ? '⏳ Zatím nezměřeno' :
    s2sub>=80?'🟢 Nízké zadlužení':s2sub>=45?`🟡 DTI ${Math.round(dti)}% / DSTI ${Math.round(dsti)}%`:`🔴 Vysoké zadlužení – DSTI ${Math.round(dsti)}%`;

  // ── S3: Rezerva – v2 (Milan, S22): proti VÝDAJŮM, ne příjmu.
  //   „Jak dlouho vydržím bez příjmu" určuje to, kolik utrácím, ne kolik
  //   vydělávám. Dostupnost navíc vyžaduje aspoň jednu spořicí/rezervní
  //   peněženku nebo aktivum – jinak nula lže, že rezerva neexistuje, místo
  //   toho, že ji appka jen nevidí (stejná past jako dřív u S1/S4). ──
  //  v11.98+ (S27, Milan 22. 10.): REZERVA = peníze rychle k dispozici KE KONCI vybraného měsíce
  //   ÷ PRŮMĚR výdajů za 6 měsíců. Dřív: dnešní zadaný zůstatek (bez transakcí) jen spořicích
  //   a investičních peněženek ÷ výdaje jednoho měsíce → starý měsíc míchal dnešek s minulostí,
  //   měsíc s dovolenou rezervu „srazil“. Viz _s3Rezerva.
  const _rz = _s3Rezerva(D, _M, _Y, totalExp);
  const savBalance = _rz.castka;
  const s3avail = _rz.avail;
  const monthsReserve = s3avail ? savBalance / _rz.vydaje : null;
  const s3sub = s3avail ? mscInterpV2(SV2.S3, monthsReserve) : null;
  const s3label = !s3avail ? '⏳ Zatím nezměřeno' :
    s3sub>=80?`🟢 Rezerva ${monthsReserve.toFixed(1)} měs. výdajů`:s3sub>=45?`🟡 Rezerva ${monthsReserve.toFixed(1)} měs.`:`🔴 Nízká rezerva`;

  // ── S4: Míra spoření (tok, ne stav) – 📈 isInvest/isSaving → % základu ──
  let savCats = (D.categories||[]).filter(c=>c.isInvest && c.name!=='Virtuální přesun');
  if(!savCats.length) savCats = (D.categories||[]).filter(c=>c.isSaving && c.name!=='Virtuální přesun');
  const s4avail = savCats.length > 0 && (baseIncome||0) > 0;
  let activeSavingRate = null, s4sub = null;
  if (s4avail) {
    const totalSaved = savCats.reduce((a,c)=>a+getActual(c.id,null,_M,_Y,D),0);
    activeSavingRate = totalSaved / (baseIncome||1) * 100;
    s4sub = mscInterpV2(SV2.S4, activeSavingRate);
  }
  const s4label = !s4avail ? '⏳ Zatím nezměřeno' :
    s4sub>=80?`🟢 Spoříš ${Math.round(activeSavingRate)}% příjmu`:s4sub>=45?`🟡 Spoříš ${Math.round(activeSavingRate)}%`:`🔴 Spoření nízké`;

  // ── S5: Dodržování rozpočtu – napojeno na Měsíční report (0–100) ──
  let budgetPct = null, s5sub = null;
  let s5avail = false;
  if (typeof computeHealthScores==='function') {
    try {
      const hs = computeHealthScores(D, _M, _Y);
      budgetPct = hs.budgetScore; // 0–100
      // hodnotí se jen tehdy, když má uživatel aspoň jednu kategorii s limitem
      s5avail = (D.categories||[]).some(c=>(c.healthPct>0)||(c.healthAmt>0));
      s5sub = s5avail ? mscInterpV2(SV2.S5, budgetPct) : null;
    } catch(e){}
  }
  const s5label = !s5avail ? '⏳ Zatím nezměřeno' :
    s5sub>=80?`🟢 Rozpočet drží (${budgetPct}/100)`:s5sub>=45?`🟡 Rozpočet ${budgetPct}/100`:`🔴 Limity překročeny (${budgetPct}/100)`;

  // ── KONZISTENČNÍ BONUS (max +5 na škále 0–100) ───────────────────────
  // Session 10 FIX: PŮVODNĚ se počítadlo `consistencyMonths` MUTOVALO do
  // D.scoreState při KAŽDÉM volání funkce (inkrement/reset). Protože se
  // computeFinancialScore() volá z mnoha míst (render, networth, ai.js) a při
  // každém přepnutí měsíce, počítadlo skákalo nepředvídatelně → skóre se měnilo
  // bez zjevného důvodu (např. 18 → 25 → 31 po překliknutí měsíců).
  // OPRAVA: bonus se počítá DETERMINISTICKY z historie dat – projdeme historii
  // zpět od aktuálního měsíce a spočítáme, kolik PO SOBĚ JDOUCÍCH měsíců se
  // výdaje meziměsíčně snižovaly. Žádná mutace stavu, čistá funkce.
  let pm=_M-1,py=_Y;if(pm<0){pm=11;py--;}
  const prevTxs=getTx(pm,py,D);
  const prevExp=expSum(prevTxs), prevInc=incSum(prevTxs);
  const prevSal=prevInc-prevExp, curSal=totalInc-totalExp;

  // Deterministický výpočet konzistence: kolik po sobě jdoucích měsíců (zpět od
  // aktuálního) měl uživatel meziměsíční pokles výdajů + nějaký příjem.
  // v2: strop 12 měsíců (dřív 6) – kotva bonusu jde až na 12 měsíců (viz níže).
  let cm=0;
  {
    //  S28 (v12.37, audit bod 10): běžící měsíc se nesrovnává – 6 dní listopadu má skoro vždy nižší výdaje
    //  než celý říjen, a řetěz „výdaje klesají“ tak dostal měsíc navíc bez skutečného zlepšení. U běžícího
    //  měsíce řetěz začíná minulým (dokončeným) měsícem.
    let m=_M, y=_Y;
    const _dn=String(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
    if(+_dn.slice(0,4)===y && (+_dn.slice(5,7)-1)===m){ m--; if(m<0){m=11;y--;} }
    for(let i=0;i<12;i++){
      let pmm=m-1,pyy=y;if(pmm<0){pmm=11;pyy--;}
      const curT=getTx(m,y,D), prvT=getTx(pmm,pyy,D);
      const curE=expSum(curT), prvE=expSum(prvT), prvI=incSum(prvT);
      // Trvá řetězec, jen pokud měl předchozí měsíc příjem a výdaje klesly
      if(prvI>0 && curE<prvE){ cm++; m=pmm; y=pyy; }
      else break;
    }
  }
  const consistencyBonus100 = mscInterpV2(SV2.bonus.kotvy, cm) ?? 0;   // 0–5, na škále 0–100

  // Trend label (pro dashboard kartu)
  const incImprove=totalInc>=prevInc, expImprove=totalExp<=prevExp, salImprove=curSal>=prevSal;
  const posCount=[incImprove,expImprove,salImprove].filter(Boolean).length;
  const trendScore = prevInc>0?[5,12,20,25][posCount]:17;
  const trendLabel = trendScore>=20?'🟢 Pozitivní trend':trendScore>=12?'🟡 Stabilní trend':'🔴 Zhoršující se trend';

  // ── VÁŽENÝ PRŮMĚR (TODO-228) ──────────────────────────────────────
  //   Nezměřitelná složka vypadne z čitatele I jmenovatele – váha se rozpustí
  //   mezi zbylé v jejich vzájemném poměru. Matematicky totéž jako vážený
  //   průměr počítaný jen přes dostupné složky (Σ vah vždy = 100 %).
  const _slozky = [
    { k:'S1', nazev:'cash flow',    avail:s1avail, sub:s1sub, w:SV2.vahy.S1 },
    { k:'S2', nazev:'zadluženost',  avail:s2avail, sub:s2sub, w:SV2.vahy.S2 },
    { k:'S3', nazev:'rezerva',      avail:s3avail, sub:s3sub, w:SV2.vahy.S3 },
    { k:'S4', nazev:'spoření',      avail:s4avail, sub:s4sub, w:SV2.vahy.S4 },
    { k:'S5', nazev:'rozpočet',     avail:s5avail, sub:s5sub, w:SV2.vahy.S5 },
  ];
  const _live = _slozky.filter(x=>x.avail);
  const availWeight = _live.reduce((a,x)=>a+x.w, 0);           // Σ vah = 100 → rovnou %
  const coverage = availWeight;                                 // z kolika % je skóre podložené
  const weightedSum = _live.reduce((a,x)=>a+x.w*x.sub, 0);
  const total100raw = availWeight>0 ? weightedSum/availWeight : null;   // 0–100, vážený průměr
  const total100 = total100raw===null ? null : Math.min(100, total100raw + consistencyBonus100);
  const missing = _slozky.filter(x=>!x.avail).map(x=>x.k);
  const missingNames = _slozky.filter(x=>!x.avail).map(x=>x.nazev);

  //   Práh pokrytí (TODO-228): pod ním appka NEUKÁŽE známku ani číslo – jinak
  //   dostane nový účet, co jen potvrdí „nemám dluh" (25 % pokrytí), „Výborné".
  const belowThreshold = coverage < SV2.prahPokryti;
  const total = (total100===null || belowThreshold) ? null : Math.round(total100);

  //   Milanovo rozhodnutí S22: zobrazení a historie zůstávají na staré škále
  //   0–310 (×3,1) – žádný přepočet starých snímků, žádná svislá čára v grafu.
  const SCALE = SV2.meritko310;
  const rawMax = 310;
  const rawTotal = total===null ? 0 : Math.round(total100 * SCALE);
  const availMax = Math.round(coverage/100 * rawMax);
  const consistencyBonus = Math.round(consistencyBonus100 * SCALE);   // pro UI text „+X bodů"

  const grade = total === null
    ? (belowThreshold && total100raw!==null
        ? {label:'Zatím nemám dost dat na hodnocení', emoji:'⏳', color:'#a8aec8',
           hint:'Doplň, co appka umí změřit, a skóre se objeví.'}
        : {label:'Zatím nelze určit', emoji:'⏳', color:'#a8aec8'})
    : (SV2.znamky.find(z=>total>=z.min) || SV2.znamky[SV2.znamky.length-1]);

  // Body do skóre 0–310 na displeji – pevně zaokrouhlená maxima (93/78/62/46/31,
  // součet přesně 310), viz _SCORING_V2.maxBody310.
  const _dm = SV2.maxBody310;

  //   baseTotal = výsledek PŘED konzistenčním bonusem, na téže škále 0–310
  //   jako rawTotal (dřív to byl vážený součet w×sub, tedy 0–10 000 – nikde se
  //   nezobrazoval, ale každý, kdo by ho vzal, by dostal nesmysl).
  const baseTotal = total===null ? 0 : Math.round((total100raw||0) * SCALE);

  return {
    total, baseTotal, consistencyBonus, grade, rawTotal, rawMax,
    availMax, coverage, missing, missingNames,   // TODO-228: z čeho je skóre podložené
    components: [
      {label:'💰 Cash flow',   score:Math.round((s1sub??0)*_dm.S1/100), max:_dm.S1, detail:s1label, avail:s1avail, hint:'Zapiš příjem a výdaje za tenhle měsíc.'},
      // FIX-309: „Ano, mám půjčku" bez zadané půjčky nechávalo uživatele bez kudy dál.
      {label:'🏦 Zadluženost', score:Math.round((s2sub??0)*_dm.S2/100), max:_dm.S2, detail:s2label, avail:s2avail,
       hint:'Appka ví, že dluh máš, ale nezná ho.', action:"showPage('dluhy');", actionLabel:'Zadat půjčku →',
       sub:[{label:'DTI',score:Math.round(dtiSub??0),max:100},{label:'DSTI',score:Math.round(dstiSub??0),max:100}]},
      {label:'🐷 Rezerva',     score:Math.round((s3sub??0)*_dm.S3/100), max:_dm.S3, detail:s3label, avail:s3avail, hint:'Přidej peněženku (hotovost, běžný účet, spořicí), rezervní aktivum nebo cíl s vklady.'},
      {label:'💎 Spoření',     score:Math.round((s4sub??0)*_dm.S4/100), max:_dm.S4, detail:s4label, avail:s4avail, hint:'Označ kategorii jako investiční nebo spořicí.'},
      {label:'📊 Rozpočet',    score:Math.round((s5sub??0)*_dm.S5/100), max:_dm.S5, detail:s5label, avail:s5avail, hint:'Nastav limit aspoň u jedné kategorie.'},
    ],
    trend:{score:trendScore,label:trendLabel,consistencyMonths:cm,bonus:consistencyBonus},
  };
}

// ══════════════════════════════════════════════════════
//  v9.43 (TODO-200): Obloukový ukazatel finančního skóre
//  Nahrazuje kruhový prsten. Půlkruh 0–rawMax s barevnými pásmy
//  podle hranic známek (30/45/60/75/90 %) + ručička na aktuální hodnotě.
//  Pásma čtou POMĚR z rawMax (SKILL 9) – funguje i při změně škály.
//  Samostatná funkce – pokud vznikne druhý obloukový gauge,
//  přesunout do helpers.js jako sdílený helper (SKILL 7/17).
// ══════════════════════════════════════════════════════
const _FSCORE_ZONES = [
  [0,   .30, '#f87171', 'Kritické'],
  [.30, .45, '#fb923c', 'Rizikové'],
  [.45, .60, '#fbbf24', 'Průměrné'],
  [.60, .75, '#a78bfa', 'Dobré'],
  [.75, .90, '#60a5fa', 'Velmi dobré'],
  [.90, 1,   '#4ade80', 'Výborné'],
];

function _scoreArcGauge(rawTotal, rawMax, gradeColor) {
  const CX = 145, CY = 142, R = 104, SW = 18;
  // bod na oblouku: f=0 vlevo (180°), f=1 vpravo (0°)
  const pt = (f, r) => { const a = (180 - f*180) * Math.PI/180; return [CX + r*Math.cos(a), CY - r*Math.sin(a)]; };
  const arc = (f1, f2, r) => {
    const [x1,y1] = pt(f1,r), [x2,y2] = pt(f2,r);
    return `M${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
  };

  const bands = _FSCORE_ZONES.map(([a,b,c,lbl]) =>
    `<path d="${arc(a,b,R)}" fill="none" stroke="${c}" stroke-width="${SW}" opacity=".92">`
    + `<title>${lbl}: ${Math.round(rawMax*a)}–${Math.round(rawMax*b)} bodů</title></path>`).join('');

  let ticks = '';
  for (let i = 0; i <= 5; i++) {
    const f = i/5, v = Math.round(rawMax*f);
    const [x1,y1] = pt(f, R+10), [x2,y2] = pt(f, R+15), [tx,ty] = pt(f, R+27);
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#7e84a0" stroke-width="1.5"/>`;
    ticks += `<text x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#a8aec8" font-weight="600">${v}</text>`;
  }

  const fv  = Math.max(0, Math.min(1, rawMax>0 ? rawTotal/rawMax : 0));
  const deg = (fv*180 - 90).toFixed(2); // ručička kreslena vzhůru, rotace -90°…+90°

  return `<svg viewBox="0 0 290 200" preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto;display:block">
    ${bands}${ticks}
    <g transform="rotate(${deg} ${CX} ${CY})" style="transition:transform .8s cubic-bezier(.34,1.56,.64,1)">
      <line x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY-88}" stroke="#e8eaf2" stroke-width="5" stroke-linecap="round"/>
    </g>
    <circle cx="${CX}" cy="${CY}" r="8" fill="var(--surface3)" stroke="${gradeColor}" stroke-width="3"/>
    <text x="${CX}" y="176" text-anchor="middle"><tspan font-size="32" font-weight="800" font-family="Syne,sans-serif" fill="${gradeColor}">${rawTotal}</tspan><tspan font-size="13" fill="#a8aec8"> / ${rawMax}</tspan></text>
  </svg>`;
}

// Kolik bodů chybí do nejbližší lepší známky (null = už v nejvyšším pásmu)
function _scoreNextGrade(rawTotal, rawMax) {
  const NEXT = [[.30,'⚠️ Rizikové'],[.45,'📊 Průměrné'],[.60,'👍 Dobré'],[.75,'⭐ Velmi dobré'],[.90,'🏆 Výborné']];
  for (const [t,label] of NEXT) {
    const need = Math.round(rawMax*t) - rawTotal;
    if (need > 0) return {need, label};
  }
  return null;
}

//  S23 (Milan): JEDNO MÍSTO, KDE SE ROZHODUJE, JAKÁ ŠKÁLA SE UKAZUJE.
//  Dashboard to od v10.85 uměl (202 z 202 při 65% pokrytí), Měsíční report
//  ale ukazoval 310 z 310 a k tomu nedostupné složky jako nulu — dvě různá
//  čísla pod stejným názvem. Kdo potřebuje zobrazit skóre, volá tohle.
function scoreZobrazeni(sc) {
  if (!sc) return { tot: 0, max: 0, zuzeno: false };
  const zuzeno = (sc.total !== null && sc.coverage < 100 && sc.availMax > 0);
  const max = zuzeno ? sc.availMax : sc.rawMax;
  const tot = zuzeno ? Math.min(max, Math.round(sc.rawTotal * max / sc.rawMax)) : sc.rawTotal;
  return { tot, max, zuzeno, chybi: sc.rawMax - max };
}
window.scoreZobrazeni = scoreZobrazeni;

function renderFinancialScore(D) {
  const el = document.getElementById('financialScoreCard'); if(!el) return;
  const sc = computeFinancialScore(D);
  const {baseTotal, consistencyBonus, grade, components, trend} = sc; // v9.43: `total` (0–100) už není potřeba – gauge čte rawTotal/rawMax
  const borderColor = grade.color + '44';
  const bgColor = grade.color + '0d';

  const barColor = (score, max) => score/max>=0.8?'var(--income)':score/max>=0.5?'var(--debt)':'var(--expense)';

  //  S23 (Milan): „DASHBOARD KECÁ – ŘÍKÁ, ŽE REZERVU A SPOŘENÍ NEPOČÍTÁ, A PŘITOM
  //  UKAZUJE 310 / 310." Měl pravdu. V10.60 jsem půlkruhu vrátil pevných 310 kvůli
  //  nesmyslu „285 / 171" – jenže ten vznikl tím, že se ZÚŽIL JEN JMENOVATEL.
  //  Správně se musí na dosažitelnou škálu převést OBĚ čísla: při 65% pokrytí je
  //  ve hře 202 bodů a uživatel má 202 z nich. Poměr (a tím známka i ručička)
  //  zůstává stejný, jen číslo přestane tvrdit, že je plný počet. Zbylé body se
  //  „odemknou", až půjde změřit, co chybí. Navazuje na FIX-309.
  const _z = scoreZobrazeni(sc), _zuzeno = _z.zuzeno, gMax = _z.max, gTot = _z.tot;

  el.innerHTML = `<div class="fscore-card" style="background:linear-gradient(135deg,${bgColor},var(--surface));border-color:${borderColor}">
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <!-- v9.43: obloukový ukazatel s pásmy známek -->
      <div class="fscore-gauge">
        <!-- v10.60 (TODO-228): gauge dostává VŽDY rawMax (310).
             V v1 byl rawTotal součtem bodů jen za dostupné složky, takže
             availMax byl správný jmenovatel. V v2 je rawTotal už
             znormalizovaný vážený průměr ×3,1 – leží vždy na plné škále.
             Podávat mu availMax znamenalo „285 / 171" a ručičku na dorazu. -->
        ${_scoreArcGauge(gTot, gMax, grade.color)}
        <div class="fscore-zones">
          ${_FSCORE_ZONES.map(([a,b,c,lbl])=>{
            const on = lbl===grade.label;
            return `<span style="color:${on?c:'#a8aec8'};font-weight:${on?'800':'600'}"><i style="background:${c}"></i>${lbl}</span>`;
          }).join('')}
        </div>
      </div>
      <!-- Info -->
      <div style="flex:1;min-width:140px">
        <div style="font-size:.72rem;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px">Finanční skóre</div>
        <div style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800;color:${grade.color}">${grade.emoji} ${grade.label}</div>
        <div style="font-size:.74rem;color:#a8aec8;margin-top:4px">Celkové hodnocení vaší finanční situace</div>
        ${sc.total===null ? '' : (()=>{ const nx=_scoreNextGrade(gTot, gMax);
          return nx ? `<div style="font-size:.72rem;margin-top:5px;color:#c9cede">Do známky <b style="color:var(--text)">${nx.label}</b> chybí <b style="color:var(--text)">${nx.need}</b> ${nx.need===1?'bod':nx.need<5?'body':'bodů'}</div>`
                    : `<div style="font-size:.72rem;margin-top:5px;color:var(--income)">🏆 Jsi v nejvyšším pásmu hodnocení${_zuzeno?' — z toho, co jde změřit':''}</div>`; })()}
        ${(sc.total!==null && consistencyBonus>0)?`<div style="font-size:.68rem;margin-top:4px;color:var(--income)">🎯 Konzistentní trend: +${consistencyBonus} bodů (${trend.consistencyMonths} měs.)</div>`:''}
        <!-- v10.60 (TODO-228): škála se už nezužuje (rawMax je vždy 310) –
             místo toho se říká, z KOLIKA PROCENT je skóre podložené. -->
        ${(()=>{
          const chybi = (sc.missingNames||[]).join(', ');
          if(sc.total===null && sc.coverage>0) return `<div style="font-size:.7rem;margin-top:6px;color:#a8aec8;line-height:1.5">
             Zatím umím změřit jen ${sc.coverage} % z toho, co do skóre patří — na hodnocení je potřeba aspoň 50 %.
             Chybí: ${chybi}. Doplň to a skóre se objeví.</div>`;
          if(sc.total===null) return `<div style="font-size:.7rem;margin-top:6px;color:#a8aec8;line-height:1.5">
             Zatím nemám co měřit. Začni tím, že zapíšeš příjem a výdaje za tenhle měsíc.</div>`;
          if(sc.coverage<100) return `<div style="font-size:.7rem;margin-top:6px;color:#a8aec8;line-height:1.5">
             Ve hře je zatím <b style="color:#c9cede">${gMax} z ${sc.rawMax} bodů</b> (${sc.coverage} %) — ${sc.missing.length===1?'složka':'složky'} <b style="color:#c9cede">${chybi}</b>
             se ${sc.missing.length===1?'zatím nedá':'zatím nedají'} změřit, takže ${sc.missing.length===1?'její':'jejich'} body (${sc.rawMax-gMax}) nejsou ani přičtené, ani stržené.
             Doplň, co chybí, a škála se rozšíří na plných ${sc.rawMax}.</div>`;
          return '';
        })()}
        <button class="btn btn-ghost btn-sm" style="margin-top:8px;font-size:.72rem" onclick="showPage('obraz',null)">📈 Podrobná analýza →</button>
      </div>
      <!-- 4 složky -->
      <div style="flex:2;min-width:200px">
        ${components.map(c => c.avail === false ? `
          <div class="fscore-row" style="opacity:.75">
            <div style="font-size:.74rem;color:var(--text2);min-width:130px">${c.label}</div>
            <div class="fscore-bar"><div class="fscore-bar-fill" style="width:0"></div></div>
            <div style="font-size:.72rem;font-weight:700;min-width:36px;text-align:right;color:#a8aec8">—</div>
          </div>
          <div style="font-size:.7rem;color:#a8aec8;padding:0 0 8px 16px;line-height:1.5">
            Zatím nezměřeno${c.hint?` · ${c.hint}`:''}${c.action?` <a href="#" onclick="${c.action}return false" style="color:#7dd34f;font-weight:700">${c.actionLabel}</a>`:''}
          </div>
        ` : `
          <div class="fscore-row">
            <div style="font-size:.74rem;color:var(--text2);min-width:130px">${c.label}</div>
            <div class="fscore-bar">
              <div class="fscore-bar-fill" style="width:${Math.round(c.score/c.max*100)}%;background:${barColor(c.score,c.max)}"></div>
            </div>
            <div style="font-size:.74rem;font-weight:700;min-width:36px;text-align:right;color:${barColor(c.score,c.max)}">${c.score}/${c.max}</div>
          </div>
          ${c.sub?c.sub.map(s=>`
            <div class="fscore-row" style="padding-left:16px">
              <div style="font-size:.72rem;color:#c9cede;font-weight:700;min-width:130px">↳ ${s.label}</div>
              <div class="fscore-bar" style="height:4px">
                <div class="fscore-bar-fill" style="width:${Math.round(s.score/s.max*100)}%;background:${barColor(s.score,s.max)}"></div>
              </div>
              <div style="font-size:.72rem;font-weight:700;min-width:40px;text-align:right;color:${barColor(s.score,s.max)}">${s.score}/${s.max}</div>
            </div>`).join(''):''}
        `).join('')}
      </div>
    </div>
    <!-- Detail labels -->
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:12px">
      ${components.map(c=>`<div style="font-size:.72rem;color:var(--text3);padding:5px 8px;background:var(--surface2);border-radius:7px">${c.detail}</div>`).join('')}
      <div style="font-size:.72rem;color:var(--text3);padding:5px 8px;background:var(--surface2);border-radius:7px">${trend.label}</div>
      ${consistencyBonus>0?`<div style="font-size:.72rem;color:var(--income);padding:5px 8px;background:var(--surface2);border-radius:7px">🎯 Bonus +${consistencyBonus} za ${trend.consistencyMonths} měs. bez zlomu</div>`:''}
    </div>
  </div>`;
}

function toggleNetworthAssets() {   // FIX-287
  _networthShowAssets = !_networthShowAssets;
  try { localStorage.setItem('ff_nw_assets', _networthShowAssets ? '1' : '0'); } catch(e){}
  _nwSkrytUloz('aktiva', !_networthShowAssets);   // v12.89
  renderNetWorth();
}
window.toggleNetworthAssets = toggleNetworthAssets;
window.nwSkryto = nwSkryto;

function renderNetWorth() {
  const el = document.getElementById('networthCard'); if(!el) return;
  _networthShowDebt = !nwSkryto('dluhy'); _networthShowAssets = !nwSkryto('aktiva');   // v12.89: volba z účtu
  const D = getData();
  //  v11.98: stav ke konci vybraného měsíce (aktuální a budoucí měsíc = dnes)
  const _p = n => String(n).padStart(2, '0'), _m = (typeof S !== 'undefined' && S.curMonth != null) ? S.curMonth : new Date().getMonth(), _y = (typeof S !== 'undefined' && S.curYear) || new Date().getFullYear();
  const _od = `${_y}-${_p(_m + 1)}-01`, _konec = `${_y}-${_p(_m + 1)}-${_p(new Date(_y, _m + 1, 0).getDate())}`, _dnes = _nwDnes();
  const nw = computeNetWorth(D, _konec);
  if(!nw.rows.length) { el.innerHTML = ''; return; }
  const _kDniTxt = nw.kDni ? `📅 Stav k ${new Date(nw.kDni + 'T12:00:00').toLocaleDateString('cs-CZ')}` : '📅 Stav k dnešku';
  const _zaporne = _nwZaporneVObdobi(D, _od, _konec < _dnes ? _konec : _dnes);
  const _fmtDen = s => new Date(s + 'T12:00:00').toLocaleDateString('cs-CZ');
  const typeIcons = {cash:'💵',account:'🏦',savings:'🐷',investment:'📈',card:'💳',benefit:'🎁',other:'📦'};
  const hasAssets = (nw.assetRows||[]).length > 0;
  const assetsPart = (hasAssets && _networthShowAssets) ? (nw.totalAssets||0) : 0;
  const baseTotal = (nw.totalWithoutAssets||0) + assetsPart;
  const displayTotal = _networthShowDebt ? baseTotal : baseTotal + nw.totalDebt;
  const totalColor = displayTotal >= 0 ? 'var(--income)' : 'var(--expense)';
  const label = _networthShowDebt ? '💰 Čistý majetek (vč. dluhů)' : '💰 Hrubý majetek (bez dluhů)';
  el.innerHTML = `<div class="networth-card">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
      <div style="font-size:.75rem;color:var(--text3);font-weight:600;letter-spacing:.06em;text-transform:uppercase">${label}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${hasAssets?`<button onclick="toggleNetworthAssets()" style="background:none;border:1px solid var(--border);border-radius:8px;padding:3px 9px;font-size:.7rem;color:#a8aec8;cursor:pointer">${_networthShowAssets?'👁 Skrýt fin. aktiva':'👁 Zobrazit fin. aktiva'}</button>`:''}
        ${nw.totalDebt>0?`<button onclick="toggleNetworthDebt()" style="background:none;border:1px solid var(--border);border-radius:8px;padding:3px 9px;font-size:.7rem;color:#a8aec8;cursor:pointer">${_networthShowDebt?'👁 Skrýt dluhy':'👁 Zobrazit dluhy'}</button>`:''}
      </div>
    </div>
    <div style="font-size:.7rem;color:var(--text3);margin-bottom:2px">${_kDniTxt}</div>
    <div class="networth-total" style="color:${totalColor}">${fmtB(displayTotal)}</div>
    <div style="display:flex;flex-direction:column;gap:0">
      ${nw.rows.map(r=>`<div class="networth-row">
        <div class="networth-dot" style="background:${r.color}"></div>
        <span style="flex:1;color:var(--text2)">${r.isVirtual?'🟡':(typeIcons[r.type]||'👛')} ${r.name}${r.currency&&r.currency!=='CZK'?` <span style="font-size:.7rem;color:var(--text3)">(${r.currency})</span>`:''}</span>
        <span style="font-weight:600;color:${r.balance>=0?'var(--text)':'var(--expense)'}">${r.currency&&r.currency!=='CZK'?fmtP(r.balanceCZK)+' Kč':fmtB(r.balance)}</span>
      </div>`).join('')}
      ${(hasAssets&&_networthShowAssets)?nw.assetRows.map(r=>`<div class="networth-row">
        <div class="networth-dot" style="background:${r.color}"></div>
        <span style="flex:1;color:var(--text2)">${r.icon||'💎'} ${r.name}${r.dnes?' <span style="font-size:.66rem;color:var(--text3)" title="Aktivum nemá k tomuto dni zapsanou hodnotu – je tu dnešní">· dnes</span>':''}</span>
        <span style="font-weight:600;color:var(--text)">${fmtB(r.balance)}</span>
      </div>`).join(''):''}
      ${(hasAssets&&!_networthShowAssets)?`<div class="networth-row">
        <div class="networth-dot" style="background:#c9cede"></div>
        <span style="flex:1;color:#a8aec8">💎 Fin. aktiva skryta (${nw.assetRows.length})</span>
        <span style="font-weight:600;color:#a8aec8">${fmtB(nw.totalAssets)}</span>
      </div>`:''}
      ${nw.totalDebt>0&&_networthShowDebt?`<div class="networth-row">
        <div class="networth-dot" style="background:var(--expense)"></div>
        <span style="flex:1;color:var(--text3)">💸 Celkový dluh</span>
        <span style="font-weight:600;color:var(--expense)">−${fmtB(nw.totalDebt)}</span>
      </div>`:''}
    </div>
    ${nw.kDni&&nw.totalDebt>0?`<div style="font-size:.68rem;color:var(--text3);margin-top:6px">Dluhy k tomu dni dopočítané ze splátek navázaných na půjčku a ze 📜 Změn půjčky.</div>`:''}
    ${_zaporne.map(z=>`<div style="font-size:.72rem;color:#fbbf24;background:#fbbf2414;border:1px solid #fbbf2444;border-radius:8px;padding:6px 8px;margin-top:6px;line-height:1.4">⚠️ ${escHtml(z.name)} vychází ${_fmtDen(z.den)} v mínusu (${z.currency!=='CZK'?fmtP(z.min)+' '+z.currency:fmtB(z.min)}). Hotovost, spořák ani benefitní karta do mínusu jít nemůže – v appce asi chybí příjem nebo vklad (třeba výběr z bankomatu) nejpozději k tomuto dni.</div>`).join('')}
    ${(typeof kartyUpozorneni==='function'?kartyUpozorneni(D):[]).map(x=>`<div style="font-size:.72rem;color:#fbbf24;background:#fbbf2414;border:1px solid #fbbf2444;border-radius:8px;padding:6px 8px;margin-top:6px;line-height:1.4">${x}</div>`).join('')}
    ${nw.totalDebt>0&&!_networthShowDebt?`<div style="font-size:.7rem;color:var(--text3);margin-top:6px;text-align:center">Dluhy skryty · celkový dluh: <span style="color:var(--expense)">${fmtB(nw.totalDebt)}</span></div>`:''}
  </div>`;
}

// ══════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════
//  S17.38 (Milan): PŘIPOMENUTÍ KONCE TRIALU
//  Trial bez karty se sám nepřeklopí na placený – uživatel se musí aktivně vrátit.
//  Proto v posledním týdnu upozorňujeme přímo na Dashboardu (banner v sidebaru je snadné
//  přehlédnout). Naléhavost roste, jak se blíží konec. Text mluví o tom, CO UŽIVATEL ZTRATÍ,
//  ne o tom, že má zaplatit – nabídka, ne výhrůžka.
// ══════════════════════════════════════════════════════
function renderTrialReminder() {
  const host = document.getElementById('trialReminderCard');
  if (!host) return;
  const st = _premiumStatus;
  if (!st || st.type !== 'trial' || st.daysLeft == null || st.daysLeft > 7) { host.innerHTML = ''; return; }
  // uživatel si smí připomínku na daný den odložit
  const key = 'ff_trialRemHide_' + new Date().toDateString();
  try { if (localStorage.getItem(key)) { host.innerHTML = ''; return; } } catch(e) {}

  const d = st.daysLeft;
  const last = d <= 2;
  const col = last ? 'var(--expense)' : d <= 4 ? 'var(--debt)' : 'var(--bank)';
  const bg  = last ? 'var(--expense-bg)' : d <= 4 ? 'var(--debt-bg)' : 'rgba(96,165,250,.1)';
  const head = d === 0 ? 'Trial dnes končí'
             : d === 1 ? 'Trial končí zítra'
             : `Trial končí za ${d} dní`;

  host.innerHTML = `
    <div class="card" style="margin-bottom:14px;background:${bg};border-color:${col}55">
      <div class="card-body" style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
        <div style="font-family:Syne,sans-serif;font-size:1.9rem;font-weight:800;color:${col};line-height:1;min-width:38px;text-align:center">${d}</div>
        <div style="flex:1;min-width:190px">
          <div style="font-family:Syne,sans-serif;font-size:.98rem;font-weight:800;color:#e8eaf2;margin-bottom:4px">${head}</div>
          <div style="font-size:.78rem;color:#c9cede;line-height:1.55">
            Pak se ti zamkne <strong>AI Rádce, analýza účtenek, predikce, pokročilé grafy</strong> a sdílení s partnerem.
            Tvoje data zůstanou, jen se k některým přehledům nedostaneš.
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">
            <button onclick="showPaywall()" style="padding:7px 15px;border-radius:9px;border:none;background:${col};color:#fff;font-weight:700;font-size:.8rem;cursor:pointer">Zachovat Premium</button>
            <button onclick="hideTrialReminder()" style="padding:7px 13px;border-radius:9px;border:1px solid var(--border);background:transparent;color:#a8aec8;font-size:.78rem;cursor:pointer">Připomenout zítra</button>
          </div>
        </div>
      </div>
    </div>`;
}
function hideTrialReminder() {
  try { localStorage.setItem('ff_trialRemHide_' + new Date().toDateString(), '1'); } catch(e) {}
  const h = document.getElementById('trialReminderCard'); if (h) h.innerHTML = '';
}

// ══════════════════════════════════════════════════════
//  S17.39 (FIX-222, Milan): PAYWALL neodpovídal stavu uživatele
//  Problémy: (1) tlačítko vždy spouštělo TRIAL, takže kdo chtěl rovnou zaplatit, neměl jak;
//  (2) u Free karty svítilo „Aktuální plán" i uživateli s aktivním trialem/Premiem.
//  Nově se obsah přizpůsobí: trial jen když ho ještě nevyčerpal, jinak rovnou platba.
// ══════════════════════════════════════════════════════
function updatePaywallCtas() {
  const st = _premiumStatus || {};
  const freeCta = document.getElementById('tierFreeCta');
  const cta     = document.getElementById('tierPremiumCta');
  const sub     = document.getElementById('tierPremiumSub');
  const buy     = document.getElementById('tierPremiumBuy');
  if (!cta) return;

  const isPaid  = st.type === 'premium' || st.type === 'pro';
  const isTrial = st.type === 'trial';
  const canTrial = !isPaid && !isTrial && !st.trialUsed;

  // Free karta – „Aktuální plán" jen když uživatel opravdu na Free je
  //  v13.04 (Milan): u Premium / trial ne „Přejít na Free“ – Free je základ, na který se přejde sám po skončení
  //  předplatného. Tlačítko dole „Zavřít a pokračovat ve Free verzi“ u Premium nedávalo smysl → „Pokračovat v Premium“.
  if (freeCta) {
    freeCta.textContent = (!isPaid && !isTrial) ? 'Aktuální plán' : 'Základ bez předplatného';
    freeCta.style.opacity = (!isPaid && !isTrial) ? '1' : '.6';
  }
  const zavrit = document.getElementById('paywallZavrit');
  if (zavrit) {
    const prem = isPaid || isTrial;
    zavrit.textContent = prem ? '✓ Pokračovat v Premium' : 'Zavřít a pokračovat ve Free verzi';
    zavrit.style.cssText = prem
      ? 'background:linear-gradient(135deg,#f5b73a,#e08a1e);border:none;color:#1a1205;font-weight:700;font-size:.9rem;cursor:pointer;padding:11px 26px;border-radius:12px'
      : 'background:none;border:none;color:var(--text3);font-size:.82rem;cursor:pointer;text-decoration:underline';
  }

  if (isPaid) {
    cta.textContent = 'Spravovat předplatné';
    cta.onclick = () => { if (typeof openStripeCustomerPortal === 'function') openStripeCustomerPortal(); };
    if (sub) sub.textContent = `✓ Aktivní${st.until ? ' do ' + new Date(st.until).toLocaleDateString('cs-CZ') : ''}`;
    if (buy) buy.style.display = 'none';
    return;
  }
  if (canTrial) {
    // S17.40 (Milan): trial je ZÁMĚRNĚ jediná nabídka pro nováčka – nikoho netlačíme platit
    // dřív, než si appku vyzkouší. Nabídka platby se objeví až po skončení trialu.
    cta.textContent = 'Vyzkoušet 30 dní zdarma';
    cta.onclick = () => startTrial();
    if (sub) sub.textContent = '✓ Bez karty · bez závazků';
    if (buy) buy.style.display = 'none';
  } else {
    // trial běží nebo je vyčerpaný → jediná smysluplná akce je platba
    cta.textContent = isTrial ? 'Pokračovat v Premium' : 'Získat Premium';
    cta.onclick = () => goPremium();
    //  S23 (Play režim): tlačítko „Odemknout" nahradí text bez odkazu.
    if (typeof isPlayApp === 'function' && isPlayApp()) {
      const box = cta.parentElement;
      if (box && !box.querySelector('.ff-play-info')) { cta.remove(); box.insertAdjacentHTML('beforeend', playInfoHTML(true)); }
    }
    if (sub) sub.textContent = isTrial
      ? `✓ Trial běží ještě ${st.daysLeft} dní – teď platit nemusíš`
      : '✓ Data ti zůstala · zrušíš kdykoli';
    if (buy) buy.style.display = 'none';
  }
}
