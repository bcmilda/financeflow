// FinanceFlow · v13.30 · settings.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  NASTAVENÍ – FinanceFlow v6.47
//  Wallet-style sekce, PIN, Dark/Light mode,
//  Vymazat data, Nápověda
// ══════════════════════════════════════════════════════

// ── State ──
let _pin = null;          // null = není nastaven
let _pinAttempts = 0;
let _themeMode = 'dark';  // 'dark' | 'light' | 'auto'

// ══════════════════════════════════════════════════════
//  TÉMA – světlý / tmavý režim
// ══════════════════════════════════════════════════════
function initTheme() {
  try {
    const saved = localStorage.getItem('ff_theme') || 'dark';
    applyTheme(saved, false);
  } catch(e) { applyTheme('dark', false); }
}

function applyTheme(mode, save = true) {
  _themeMode = mode;
  const root = document.documentElement;

  if (mode === 'sepia') {
    // Béžové / sépiové téma – teplý tón, šetrné k očím (mezi tmavým a světlým)
    root.style.setProperty('--bg',       '#ece3d4');
    root.style.setProperty('--surface',  '#f6efe2');
    root.style.setProperty('--surface2', '#efe6d5');
    root.style.setProperty('--surface3', '#e3d7c2');
    root.style.setProperty('--text',     '#3a3026');
    root.style.setProperty('--text2',    '#5c4f3e');
    root.style.setProperty('--text3',    '#8a7a64');
    root.style.setProperty('--border',   'rgba(90,70,45,.16)');
    root.style.setProperty('--border2',  'rgba(90,70,45,.26)');
    root.style.setProperty('--income-bg',  'rgba(22,130,74,.12)');
    root.style.setProperty('--expense-bg', 'rgba(200,50,38,.1)');
    root.style.setProperty('--debt-bg',    'rgba(190,110,6,.12)');
    root.style.setProperty('--bank-bg',    'rgba(37,90,180,.1)');
    root.setAttribute('data-theme', 'sepia');
  } else if (mode === 'light') {
    root.style.setProperty('--bg',       '#f0f2f7');
    root.style.setProperty('--surface',  '#ffffff');
    root.style.setProperty('--surface2', '#f5f7fc');
    root.style.setProperty('--surface3', '#e8ecf5');
    root.style.setProperty('--text',     '#111827');
    root.style.setProperty('--text2',    '#374151');
    root.style.setProperty('--text3',    '#6b7280');
    root.style.setProperty('--border',   'rgba(0,0,0,.1)');
    root.style.setProperty('--border2',  'rgba(0,0,0,.18)');
    root.style.setProperty('--income-bg',  'rgba(22,163,74,.12)');
    root.style.setProperty('--expense-bg', 'rgba(220,38,38,.1)');
    root.style.setProperty('--debt-bg',    'rgba(217,119,6,.1)');
    root.style.setProperty('--bank-bg',    'rgba(37,99,235,.1)');
    root.setAttribute('data-theme', 'light');
  } else if (mode === 'auto') {
    // Zjisti systémové téma a aplikuj barvy – ale _themeMode zůstane 'auto'
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) {
      // Tmavé – odstraň overrides (CSS výchozí jsou dark)
      ['--bg','--surface','--surface2','--surface3','--text','--text2','--text3',
       '--border','--border2','--income-bg','--expense-bg','--debt-bg','--bank-bg'
      ].forEach(v => root.style.removeProperty(v));
      root.setAttribute('data-theme', 'dark');
    } else {
      // Světlé
      root.style.setProperty('--bg',       '#f0f2f7');
      root.style.setProperty('--surface',  '#ffffff');
      root.style.setProperty('--surface2', '#f5f7fc');
      root.style.setProperty('--surface3', '#e8ecf5');
      root.style.setProperty('--text',     '#111827');
      root.style.setProperty('--text2',    '#374151');
      root.style.setProperty('--text3',    '#6b7280');
      root.style.setProperty('--border',   'rgba(0,0,0,.1)');
      root.style.setProperty('--border2',  'rgba(0,0,0,.18)');
      root.style.setProperty('--income-bg',  'rgba(22,163,74,.12)');
      root.style.setProperty('--expense-bg', 'rgba(220,38,38,.1)');
      root.style.setProperty('--debt-bg',    'rgba(217,119,6,.1)');
      root.style.setProperty('--bank-bg',    'rgba(37,99,235,.1)');
      root.setAttribute('data-theme', 'light');
    }
    // _themeMode zůstane 'auto' – neměníme ho
    _themeMode = 'auto';
  } else {
    // dark (výchozí – odstraň override, CSS proměnné jsou definovány pro dark)
    ['--bg','--surface','--surface2','--surface3','--text','--text2','--text3',
     '--border','--border2','--income-bg','--expense-bg','--debt-bg','--bank-bg'
    ].forEach(v => root.style.removeProperty(v));
    root.setAttribute('data-theme', 'dark');
  }

  if (save) {
    try { localStorage.setItem('ff_theme', mode); } catch(e) {}
    if (typeof _settings !== 'undefined' && _settings) _settings.theme = mode;
  }

  // Aktualizuj UI přepínač pokud je viditelný
  updateThemeUI();
}

function updateThemeUI() {
  ['dark','sepia','light','auto'].forEach(m => {
    const btn = document.getElementById('theme-btn-' + m);
    if (btn) {
      btn.classList.toggle('sel', _themeMode === m || (m === 'dark' && !_themeMode));
    }
  });
}

// Reaguj na systémovou změnu tématu v auto režimu
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  if (_themeMode === 'auto') applyTheme('auto', false);
});

// ══════════════════════════════════════════════════════
//  PIN – nastavení a ověření
//  Session 11: PIN se ukládá HASHovaně (SHA-256) do Firebase
//  users/{uid}/security/pinHash (sync mezi zařízeními) +
//  localStorage 'ff_pin_hash' jako offline cache. _pin drží HASH.
//  Migrace: starý plaintext 'ff_pin' se při načtení převede na hash.
// ══════════════════════════════════════════════════════

// SHA-256 hash PINu (se solí, hex)
async function _hashPin(pin) {
  const data = new TextEncoder().encode('ff_pin_v1:' + String(pin));
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Zápis hashe do Firebase (fire-and-forget)
function _savePinFirebase(hash) {
  if (_isLocalMode || !window._currentUser || !window._db) return;
  try { _set(_ref(_db, `users/${window._currentUser.uid}/security/pinHash`), hash || null); }
  catch (e) { console.log('savePin FB error:', e); }
}

// Načte PIN hash: 1) localStorage (rychlý/offline start, vč. migrace plaintextu),
// 2) refresh z Firebase (sync mezi zařízeními). Awaitovatelné.
async function loadPin() {
  // 1) localStorage
  try {
    const h = localStorage.getItem('ff_pin_hash');
    const legacy = localStorage.getItem('ff_pin'); // starý plaintext PIN
    if (h) {
      _pin = h;
    } else if (legacy) {
      // Migrace plaintext → hash
      _pin = await _hashPin(legacy);
      localStorage.setItem('ff_pin_hash', _pin);
      localStorage.removeItem('ff_pin');
      _savePinFirebase(_pin);
    } else {
      _pin = null;
    }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'settings:loadPin');}

  // 2) Firebase (po přihlášení) – zdroj pravdy pro sync mezi zařízeními
  try {
    if (!_isLocalMode && window._currentUser && window._db) {
      const snap = await _get(_ref(_db, `users/${window._currentUser.uid}/security/pinHash`));
      if (snap.exists() && snap.val()) {
        _pin = snap.val();
        try { localStorage.setItem('ff_pin_hash', _pin); } catch (e) {}
      } else if (_pin) {
        // Firebase ještě PIN nemá, ale lokálně existuje → nahraj (sync na další zařízení)
        _savePinFirebase(_pin);
      } else {
        _pin = null;
      }
    }
  } catch (e) { console.log('loadPin FB error:', e); }
  return _pin;
}

async function savePin(pin) {
  if (pin) {
    _pin = await _hashPin(pin);
    try { localStorage.setItem('ff_pin_hash', _pin); localStorage.removeItem('ff_pin'); } catch (e) {}
    _savePinFirebase(_pin);
  } else {
    _pin = null;
    try { localStorage.removeItem('ff_pin_hash'); localStorage.removeItem('ff_pin'); } catch (e) {}
    _savePinFirebase(null);
  }
}

function openPinSetup() {
  const modal = document.getElementById('modalPinSetup'); if (!modal) return;
  document.getElementById('pinSetupStep1').style.display = 'block';
  document.getElementById('pinSetupStep2').style.display = 'none';
  document.getElementById('pinInput1').value = '';
  document.getElementById('pinInput2').value = '';
  document.getElementById('pinSetupError').textContent = '';
  modal.classList.add('open');
}

function pinSetupNext() {
  const p1 = document.getElementById('pinInput1').value;
  if (p1.length < 4) {
    document.getElementById('pinSetupError').textContent = 'PIN musí mít alespoň 4 číslice';
    return;
  }
  document.getElementById('pinSetupStep1').style.display = 'none';
  document.getElementById('pinSetupStep2').style.display = 'block';
  document.getElementById('pinSetupError').textContent = '';
}

async function pinSetupConfirm() {
  const p1 = document.getElementById('pinInput1').value;
  const p2 = document.getElementById('pinInput2').value;
  if (p1 !== p2) {
    document.getElementById('pinSetupError').textContent = 'PINy se neshodují, zkus znovu';
    document.getElementById('pinInput2').value = '';
    return;
  }
  await savePin(p1);
  closeModal('modalPinSetup');
  renderSettingsPage();
  if (typeof showToast === 'function') showToast('🔒 PIN nastaven (synchronizováno)');
}

async function pinRemove() {
  if (!confirm('Opravdu odebrat PIN? Aplikace nebude chráněna.')) return;
  await savePin(null);
  renderSettingsPage();
  if (typeof showToast === 'function') showToast('PIN odstraněn');
}

// Ověření PINu při startu (volá se z firebase.js po auth)
function checkPinOnStart() {
  if (!_pin) return; // Bez PINu – přímý přístup
  openPinVerify();
}

//  v13.03 (audit A2): zámek obsahu pod PINem – vše kromě okna PINu je skryté, dokud PIN neprojde.
function ffPinZamkni() {
  if (!document.getElementById('ffPinZamekStyl')) {
    const st = document.createElement('style'); st.id = 'ffPinZamekStyl';
    st.textContent = 'body.ffPinZamek > *:not(#modalPinVerify):not(script):not(style){visibility:hidden !important}';
    document.head.appendChild(st);
  }
  document.body.classList.add('ffPinZamek');
}
function ffPinOdemkni() { document.body.classList.remove('ffPinZamek'); }
function ffPinOtevreny() { const m = document.getElementById('modalPinVerify'); return !!(m && m.classList.contains('open')); }
function openPinVerify() {
  const modal = document.getElementById('modalPinVerify'); if (!modal) return;
  ffPinZamkni();
  document.getElementById('pinVerifyInput').value = '';
  document.getElementById('pinVerifyError').textContent = '';
  _pinAttempts = 0;
  modal.classList.add('open');
}

async function pinVerifySubmit() {
  const entered = document.getElementById('pinVerifyInput').value;
  const enteredHash = await _hashPin(entered);
  if (enteredHash === _pin) {
    _pinAttempts = 0;
    ffPinOdemkni();
    closeModal('modalPinVerify');
    return;
  }
  _pinAttempts++;
  document.getElementById('pinVerifyInput').value = '';
  const errEl = document.getElementById('pinVerifyError');
  if (_pinAttempts >= 5) {
    errEl.textContent = '5 nesprávných pokusů – přihlaste se znovu';
    setTimeout(() => {
      closeModal('modalPinVerify');
      ffPinOdemkni();   // přihlašovací obrazovka musí být vidět
      if (typeof signOut === 'function') signOut();
    }, 2000);
  } else {
    errEl.textContent = `Nesprávný PIN (${_pinAttempts}/5)`;
  }
}

// ══════════════════════════════════════════════════════
//  VYMAZAT DATA
// ══════════════════════════════════════════════════════
//  FIX (nahlásil Milan, S22): MAZÁNÍ DAT ŠLO JEN NAPOPRVÉ.
//  Průvodce má tři kroky a stav drží `_deleteCurrentStep` v app.html. Tahle
//  funkce vracela do výchozí polohy jen VIDITELNOST kroků – ne počítadlo
//  a ne tlačítko. Po zavření uprostřed průvodce tedy zůstalo:
//    • `_deleteCurrentStep` na 2 nebo 3 → napodruhé se přeskočila nabídka
//      zálohy a rovnou se chtělo slovo SMAZAT,
//    • `deleteNextBtn.onclick` přepsaný na confirmDeleteAllData a popisek
//      „Smazat vše" → napotřetí tlačítko rovnou volalo potvrzení, to našlo
//      prázdné pole (krok 3 nebyl vidět), vypsalo „Zadej přesně SMAZAT"
//      a vrátilo uživatele na úvodní obrazovku. Políčko nešlo vyplnit vůbec.
//  Navíc: krok 2 nabízel export bez možnosti odmítnout – doplněno „Ne, díky".
function openDeleteDataModal() {
  const modal = document.getElementById('modalDeleteData'); if (!modal) return;
  document.getElementById('deleteStep1').style.display = 'block';
  document.getElementById('deleteStep2').style.display = 'none';
  document.getElementById('deleteStep3').style.display = 'none';
  document.getElementById('deleteConfirmInput').value = '';
  //  Vrátit i STAV průvodce, ne jen to, co je vidět.
  try { _deleteCurrentStep = 1; } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'settings:openDeleteDataModal');}
  const btn = document.getElementById('deleteNextBtn');
  if (btn) {
    btn.textContent = 'Pokračovat';
    btn.onclick = (typeof handleDeleteStep === 'function') ? handleDeleteStep : null;
  }
  modal.classList.add('open');
}

function deleteDataStep2() {
  document.getElementById('deleteStep1').style.display = 'none';
  document.getElementById('deleteStep2').style.display = 'block';
}

function deleteDataStep3() {
  document.getElementById('deleteStep2').style.display = 'none';
  document.getElementById('deleteStep3').style.display = 'block';
}

async function confirmDeleteAllData() {
  const pole = document.getElementById('deleteConfirmInput');
  const input = (pole ? pole.value : '').trim();
  if (input !== 'SMAZAT') {
    //  Ujistit se, že je krok 3 vidět – jinak uživatel dostane výtku za
    //  nevyplněné pole, které nemá kam napsat.
    const s3 = document.getElementById('deleteStep3');
    if (s3 && s3.style.display === 'none') {
      document.getElementById('deleteStep1').style.display = 'none';
      document.getElementById('deleteStep2').style.display = 'none';
      s3.style.display = 'block';
    }
    alert('Zadej přesně slovo SMAZAT (velkými písmeny)');
    if (pole) pole.focus();
    return;
  }
  closeModal('modalDeleteData');

  const uid = window._currentUser?.uid;

  // 1) Odpoj realtime listener PŘED mazáním (jinak by mohl smazaná data vrátit)
  try { if (typeof _dbListener !== 'undefined' && _dbListener && uid) _off(_ref(_db, `users/${uid}/data`), 'value', _dbListener); } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'settings:confirmDeleteAllData');}
  try { if (typeof saveTimeout !== 'undefined' && saveTimeout) { clearTimeout(saveTimeout); saveTimeout = null; } } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'settings:confirmDeleteAllData');}

  // 2) Smaž Firebase data
  if (uid && !_isLocalMode) {
    try {
      await _set(_ref(_db, `users/${uid}/data`), null);
      await _set(_ref(_db, `users/${uid}/referral`), null);
    } catch(e) { console.error('Delete Firebase error:', e); }

    // FIX-324 (S21): VÝDEJNÍ OKÉNKO SE NEMAZALO. `users/{uid}/shared` je kopie
    //   dat pro partnery – po vymazání zůstalo netknuté, takže členové
    //   domácnosti dál viděli transakce, které už u sebe nemám. Data „zmizela"
    //   jen mně. Totéž platilo pro komunitní záznamy a zálohy, z nichž by
    //   navíc šlo smazaná data obnovit zpátky.
    //   Tarif (premium) se schválně NEMAŽE – tohle je „začínám od nuly",
    //   ne „ruším účet". Na to je zvlášť tlačítko Smazat účet.
    try { await _set(_ref(_db, `users/${uid}/shared`), null); }
    catch(e) { console.warn('[mazání] výřez:', e && e.message); }
    try { if (typeof purgeMyCommunityData === 'function') await purgeMyCommunityData(); }
    catch(e) { console.warn('[mazání] komunita:', e && e.message); }
    try { await _set(_ref(_db, `users/${uid}/backups`), null); }
    catch(e) { console.warn('[mazání] zálohy:', e && e.message); }

    //  S24 (v11.20, Milan: „po smazání dat zůstala Energie a voda"): funkce ze S24
    //  mají vlastní uzly mimo users/{uid}/data (měřidla, vozidla, převod podkategorií,
    //  učení kategorií, vlastní čárové kódy, hlasy COICOP). Mažou se teď taky.
    //  Schválně se NEMAŽE aiUsage (měsíční limit AI – jinak by šel obejít).
    for (const uzel of ['meridla','vozidla','taxRozpocet','categoryMappings','eanAliasy','coicopHlasy']) {
      try { await _set(_ref(_db, `users/${uid}/${uzel}`), null); }
      catch(e) { console.warn('[mazání] ' + uzel + ':', e && e.message); }
    }
  }

  // 3) Smaž lokální snapshot (IndexedDB ff_snapshot_db + localStorage ff_snapshot_{uid}) – jinak se data vrátí offline
  try {
    if (uid) localStorage.removeItem('ff_snapshot_' + uid);
    localStorage.removeItem('ff_v43_local');
    localStorage.removeItem('ff_pin');
    localStorage.removeItem('ff_theme');
    localStorage.removeItem('ff_v43_settings');
    //  S24 (v11.20): lokální kopie a příznaky funkcí ze S24
    ['ff_meridla','ff_vozidla','ff_taxRozpocet','ff_catMappings','ff_vozidloPosl','ff_eanTipSkryt'].forEach(k => localStorage.removeItem(k));
  } catch(e) {}
  // IndexedDB snapshot – smaž celou databázi snapshotů
  try { indexedDB.deleteDatabase('ff_snapshot_db'); } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'settings:confirmDeleteAllData');}

  // 4) Reset stavu v paměti (kompletně)
  if (typeof resetAppState === 'function') {
    resetAppState();
  } else {
    S = { transactions:[], debts:[], categories:[], bank:{startBalance:0},
          birthdays:[], wishes:[], wallets:[], payTypes:[], sablony:[],
          projects:[], nakupList:[], assets:[], receipts:[], curMonth:new Date().getMonth(),
          curYear:new Date().getFullYear() };
  }
  _pin = null;

  if (typeof showToast === 'function') showToast('🗑 Všechna data smazána');

  // 5) Odhlásit + reload pro úplně čistý stav
  setTimeout(() => {
    if (typeof signOut === 'function' && window._signOut) window._signOut();
    location.reload();
  }, 1500);
}

// ══════════════════════════════════════════════════════
//  RENDER – Nastavení (Wallet-style)
// ══════════════════════════════════════════════════════
function renderSettingsPage() {
  const el = document.getElementById('settingsPageContent'); if (!el) return;

  const user = window._currentUser;
  const profile = window._userProfile || {};
  const name = profile.displayName || user?.displayName || 'Uživatel';
  const email = user?.email || '';
  const photo = profile.photoURL || user?.photoURL || null;

  const hasPremium = typeof hasPremiumAccess === 'function' && hasPremiumAccess();
  const premLabel = _premiumStatus?.type === 'premium' ? '💎 Premium aktivní'
                  : _premiumStatus?.type === 'trial'   ? `🎁 Trial – ${_premiumStatus.daysLeft} dní`
                  : '🔒 Základní verze';

  el.innerHTML = `

    <!-- TODO-233 (Milan): sekce PROFIL odstraněna. Jméno, e-mail i tarif jsou
         nově na stránce Můj účet (klik na jméno v sidebaru). Tady to bylo jen
         proklikem na totéž – dvě místa se stejným obsahem se dřív nebo později
         rozejdou a uživatel neví, které platí. Odkaz na tarify vede z Účtu. -->

    <!-- ── OBECNÉ ── -->
    <div class="settings-section">
      <div class="settings-section-title">Obecné</div>

      <div class="settings-item" onclick="showPage('penezenky',null)">
        <span class="settings-icon">🏦</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Účty & Peněženky</div>
          <div class="settings-item-sub">Spravuj bankovní účty a hotovost</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="showPage('kategorie',null)">
        <span class="settings-icon">🏷️</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Kategorie</div>
          <div class="settings-item-sub">Ikony, barvy, podkategorie</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="showPage('typy',null)">
        <span class="settings-icon">💳</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Typy plateb</div>
          <div class="settings-item-sub">Hotovost, karta, převod...</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="showPage('sablony',null)">
        <span class="settings-icon">🔄</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Šablony & opakované platby</div>
          <div class="settings-item-sub">Nájmy, předplatná, výplata</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>
    </div>

    <!-- ── VZHLED ── -->
    <div class="settings-section">
      <div class="settings-section-title">Vzhled</div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:10px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">🌓</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Barevné téma</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding-left:38px">
          <button class="btn ${_themeMode==='dark'?'sel':''}" id="theme-btn-dark"
            onclick="applyTheme('dark')" style="font-size:.8rem;padding:8px;text-align:center">
            🌙 Tmavé
          </button>
          <button class="btn ${_themeMode==='sepia'?'sel':''}" id="theme-btn-sepia"
            onclick="applyTheme('sepia')" style="font-size:.8rem;padding:8px;text-align:center">
            📜 Béžové
          </button>
          <button class="btn ${_themeMode==='light'?'sel':''}" id="theme-btn-light"
            onclick="applyTheme('light')" style="font-size:.8rem;padding:8px;text-align:center">
            ☀️ Světlé
          </button>
          <button class="btn ${_themeMode==='auto'?'sel':''}" id="theme-btn-auto"
            onclick="applyTheme('auto')" style="font-size:.8rem;padding:8px;text-align:center">
            ⚡ Auto
          </button>
        </div>
      </div>
    </div>

    <!-- ── LOKALIZACE ── -->
    <div class="settings-section">
      <div class="settings-section-title">Lokalizace</div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">🌍</span>
          <div class="settings-item-body"><div class="settings-item-title">Jazyk</div></div>
        </div>
        <select class="fs" id="settingLang" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box"
          onchange="settingChanged()">
          <option value="cs" ${(_settings?.lang||'cs')==='cs'?'selected':''}>🇨🇿 Čeština</option>
          <option value="en" ${_settings?.lang==='en'?'selected':''}>🇬🇧 English</option>
        </select>
        <div style="margin-left:38px;font-size:.72rem;color:var(--text3);line-height:1.5">English přeloží menu, nadpisy, tlačítka a hlavní obrazovky. Podrobné texty zůstávají česky.</div>
        <button class="btn btn-ghost btn-sm" style="margin-left:38px;align-self:flex-start" onclick="openOnboardingModal()">👋 Otevřít úvodní nastavení</button>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">💱</span>
          <div class="settings-item-body"><div class="settings-item-title">Výchozí měna</div></div>
        </div>
        <select class="fs" id="settingCurrency" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box"
          onchange="settingChanged()">
          <option value="CZK" ${(_settings?.currency||'CZK')==='CZK'?'selected':''}>🇨🇿 CZK – Koruna</option>
          <option value="EUR" ${_settings?.currency==='EUR'?'selected':''}>🇪🇺 EUR – Euro</option>
          <option value="USD" ${_settings?.currency==='USD'?'selected':''}>🇺🇸 USD – Dolar</option>
          <option value="GBP" ${_settings?.currency==='GBP'?'selected':''}>🇬🇧 GBP – Libra</option>
          <option value="PLN" ${_settings?.currency==='PLN'?'selected':''}>🇵🇱 PLN – Zlotý</option>
        </select>
        <div style="margin-left:38px;font-size:.7rem;color:#a8aec8;line-height:1.45">Základní měna pro součty, přehledy a grafy (přepočet kurzem ČNB). Částky transakcí zůstávají v měně peněženky.</div>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">🔁</span>
          <div class="settings-item-body"><div class="settings-item-title">Převodní měna</div></div>
        </div>
        <select class="fs" id="settingConvCur" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box" onchange="settingChanged()">
          <option value="" ${!_settings?.convCur?'selected':''}>🧠 Automaticky (základní měna / Kč)</option>
          ${(typeof _FX_RATES!=='undefined'?Object.keys(_FX_RATES).sort():['EUR','USD','GBP','PLN']).map(c=>`<option value="${c}" ${_settings?.convCur===c?'selected':''}>${c}</option>`).join('')}
        </select>
        <div style="margin-left:38px;font-size:.7rem;color:#a8aec8;line-height:1.45">Převodník pod Částkou v transakci se předvolí na tuto měnu (místo CZK→CZK). Např. platíš v Kč, chceš vždy vidět přepočet do EUR.</div>
      </div>

      <!-- S17.5 (Milan): výchozí peněženka + typ platby pro novou transakci -->
      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">👛</span>
          <div class="settings-item-body"><div class="settings-item-title">Výchozí peněženka</div>
            <div class="settings-item-sub">Předvybere se u nové transakce – ve formuláři ji vždy můžeš změnit</div></div>
        </div>
        <select class="fs" id="settingDefWallet" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box" onchange="settingChanged()">
          <option value="" ${!_settings?.defWallet?'selected':''}>– žádná (nechat prázdné) –</option>
          ${(S.wallets||[]).filter(w=>!w.archived).map(w=>`<option value="${w.id}" ${_settings?.defWallet===w.id?'selected':''}>${w.icon||'💼'} ${w.name}</option>`).join('')}   <!-- TODO-241 -->
        </select>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">💳</span>
          <div class="settings-item-body"><div class="settings-item-title">Výchozí typ platby</div></div>
        </div>
        <select class="fs" id="settingDefPayType" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box" onchange="settingChanged()">
          <option value="" ${!_settings?.defPayType?'selected':''}>– žádný –</option>
          ${((typeof getPayTypes==='function')?getPayTypes():[]).map(t=>`<option value="${t.id}" ${_settings?.defPayType===t.id?'selected':''}>${t.icon||'💳'} ${t.name}</option>`).join('')}
        </select>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">📅</span>
          <div class="settings-item-body"><div class="settings-item-title">Formát data</div></div>
        </div>
        <select class="fs" id="settingDateFmt" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box"
          onchange="settingChanged()">
          <option value="cs"  ${(_settings?.dateFmt||'cs')==='cs'?'selected':''}>DD.MM.YYYY (česky)</option>
          <option value="iso" ${_settings?.dateFmt==='iso'?'selected':''}>YYYY-MM-DD (ISO)</option>
          <option value="us"  ${_settings?.dateFmt==='us'?'selected':''}>MM/DD/YYYY (US)</option>
        </select>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">📆</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Den výplaty</div>
            <div class="settings-item-sub">Začátek finančního cyklu – Runway do výplaty</div>
          </div>
        </div>
        <select class="fs" id="settingFirstDay" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box"
          onchange="settingChanged()">
          <option value="0" ${!(_settings?.firstDay>0)?'selected':''}>🤖 Automaticky (z transakcí)</option>
          ${Array.from({length:31},(_,i)=>i+1).map(d =>
            `<option value="${d}" ${(_settings?.firstDay||0)==d?'selected':''}>${d}. den v měsíci${d>28?' (v kratším měsíci poslední)':''}</option>`
          ).join('')}
        </select>
        <div style="display:flex;align-items:center;gap:10px;margin-top:10px">
          <span class="settings-icon">🔁</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Frekvence výplaty</div>
            <div class="settings-item-sub">Jak často chodí hlavní příjem – ovlivňuje cyklus Runway</div>
          </div>
        </div>
        <select class="fs" id="settingPayFreq" style="margin-left:38px;width:calc(100% - 38px);box-sizing:border-box"
          onchange="settingChanged()">
          <option value="monthly"   ${(!_settings?.payFreq||_settings?.payFreq==='monthly')?'selected':''}>📅 Měsíčně (1× za měsíc)</option>
          <option value="biweekly"  ${_settings?.payFreq==='biweekly'?'selected':''}>📆 Každých 14 dní</option>
          <option value="weekly"    ${_settings?.payFreq==='weekly'?'selected':''}>🗓️ Týdně (1× týdně)</option>
          <option value="semimonthly" ${_settings?.payFreq==='semimonthly'?'selected':''}>🔂 2× měsíčně (záloha + doplatek)</option>
          <option value="irregular" ${_settings?.payFreq==='irregular'?'selected':''}>🎲 Nepravidelně (OSVČ, dávky)</option>
        </select>
      </div>

      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">🛡️</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Nedotknutelná rezerva</div>
            <div class="settings-item-sub">Runway ji nepustí k utracení – denní limit se počítá až po jejím odečtení</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-left:38px">
          <input type="number" class="fs" id="settingMinReserve" min="0" step="500" placeholder="0"
            value="${_settings?.minReserve||''}" onchange="settingChanged()" style="max-width:140px">
          <span style="font-size:.8rem;color:#a8aec8">Kč</span>
        </div>
      </div>
    </div>

    <!-- ── DOMÁCNOST ── -->
    <div class="settings-section" id="settingsHousehold">
      <div class="settings-section-title">Složení domácnosti</div>
      <div style="font-size:.76rem;color:var(--text3);padding:0 14px 10px;line-height:1.5">
        Používá se pro porovnání výdajů s průměry ČSÚ (OECD ekvivalent).
      </div>
      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:8px">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
          <div>
            <div style="font-size:.74rem;color:var(--text3);margin-bottom:4px">Dospělí</div>
            <input class="fi" id="settingAdults" type="number" min="1" max="10"
              value="${_settings?.household_adults||2}" style="text-align:center" onchange="settingChanged()">
          </div>
          <div>
            <div style="font-size:.74rem;color:var(--text3);margin-bottom:4px">Děti 0–13</div>
            <input class="fi" id="settingChildren013" type="number" min="0" max="10"
              value="${_settings?.household_ch013||0}" style="text-align:center" onchange="settingChanged()">
          </div>
          <div>
            <div style="font-size:.74rem;color:var(--text3);margin-bottom:4px">Děti 14+</div>
            <input class="fi" id="settingChildren14" type="number" min="0" max="10"
              value="${_settings?.household_ch14||0}" style="text-align:center" onchange="settingChanged()">
          </div>
        </div>
      </div>
      <!-- Session 10: tlačítko Uložit hned pod Složení domácnosti -->
      <div style="padding:12px 14px 4px">
        <button class="btn" id="settingsSaveBtn" onclick="saveSettingsBtn()" style="width:100%;padding:13px;font-size:.9rem;opacity:.6">
          💾 Uložit nastavení
        </button>
        <div id="settingsSaveHint" style="display:none;text-align:center;font-size:.74rem;color:var(--text3);margin-top:8px">Máš neuložené změny</div>
      </div>
    </div>

    <!-- ── ZABEZPEČENÍ ── -->
    <div class="settings-section">
      <div class="settings-section-title">Zabezpečení</div>

      <div class="settings-item">
        <span class="settings-icon">🔒</span>
        <div class="settings-item-body">
          <div class="settings-item-title">PIN kód</div>
          <div class="settings-item-sub">${_pin ? '✅ Nastaven – aplikace je chráněna' : 'Nenastaven'}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-sm" onclick="openPinSetup()">
            ${_pin ? '✎ Změnit' : '+ Nastavit'}
          </button>
          ${_pin ? `<button class="btn btn-ghost btn-sm" style="color:var(--expense)" onclick="pinRemove()">Odebrat</button>` : ''}
        </div>
      </div>
    </div>

    <!-- ── DATA & SOUKROMÍ ── -->
    <div class="settings-section">
      <div class="settings-section-title">Data & Soukromí</div>

      <!-- S25: sdílené ceny po krajích – zapnuto všem, tady se dá vypnout -->
      <label class="settings-item" style="cursor:pointer">
        <span class="settings-icon">📊</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Sdílet ceny z účtenek (anonymně)</div>
          <div class="settings-item-sub">Výrobek, cena, řetězec, kraj a měsíc – bez jména a účtu. Potraviny, nápoje, alkohol, tabák, drogerie; nikdy lékárna. Ukáže se až od 3 lidí.</div>
        </div>
        <input type="checkbox" ${((S.uiCfg || {}).sdiletCeny !== false) ? 'checked' : ''} onchange="cenyNastav(this.checked)" style="width:20px;height:20px;accent-color:#4ade80;flex-shrink:0">
      </label>

      <div class="settings-item" onclick="restoreDashboardCards()">
        <span class="settings-icon">🔄</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Obnovit skryté karty na Dashboardu</div>
          <div class="settings-item-sub">Znovu zobrazí průvodce a měsíční checklist (FIX-208)</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="showPage('import',null)">
        <span class="settings-icon">📥</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Import dat</div>
          <div class="settings-item-sub">CSV, bankovní výpis, JSON</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="exportUserData()">
        <span class="settings-icon">📤</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Záloha dat (JSON)</div>
          <div class="settings-item-sub">Kompletní záloha pro obnovu</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="openBackupModal()">
        <span class="settings-icon">☁️</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Automatické zálohy</div>
          <div class="settings-item-sub">Denní snímek v cloudu – obnova po omylu</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="openExportCsvModal()">
        <span class="settings-icon">📊</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Export transakcí (CSV)</div>
          <div class="settings-item-sub">Pro Excel, účetnictví, daně – výběr období</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <!-- FIX-278 (S20): SDILENI DO KOMUNITNIHO PREHLEDU.
           Do v10.14 se publishCommunityStats() ptalo na element 'settingCommunity',
           ktery NIKDY NEEXISTOVAL - podminka byla vzdy nepravdiva a data (prijem,
           vydaje po COICOP, mira uspor) se odesilala VZDY a nesla se vypnout.
           Nove je to skutecny prepinac ulozeny v _settings.community.
           Vychozi je VYPNUTO: uzel community/{mesic}/users je klicovany uid a cte
           ho kazdy prihlaseny - u financnich udaju je jediny obhajitelny vychozi
           stav "dokud nereknu ano, neodesilej". -->
      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">🌍</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Sdílet mé údaje do Komunitního přehledu</div>
            <div class="settings-item-sub">Bez toho zůstane Komunitní přehled prázdný</div>
          </div>
          <label style="position:relative;display:inline-block;width:42px;height:24px;flex-shrink:0;cursor:pointer">
            <input type="checkbox" id="settingCommunity" ${_settings?.community===true?'checked':''}
              onchange="setCommunityShare(this.checked)"
              style="opacity:0;width:0;height:0;position:absolute">
            <span style="position:absolute;inset:0;background:${_settings?.community===true?'var(--income)':'var(--surface3)'};border-radius:24px;transition:.3s">
              <span style="position:absolute;left:${_settings?.community===true?'20px':'2px'};top:2px;width:20px;height:20px;background:white;border-radius:50%;transition:.3s;box-shadow:0 1px 4px rgba(0,0,0,.3)"></span>
            </span>
          </label>
        </div>
        <div style="margin-left:38px;font-size:.72rem;color:var(--text3);line-height:1.5">
          Odesílá se měsíční příjem, celkové výdaje, míra úspor a rozpad výdajů
          po skupinách COICOP — <strong>ne</strong> jednotlivé transakce, názvy obchodů ani účtenky.
          Při vypnutí se již odeslané údaje smažou.
        </div>
      </div>

      <!--  S23 (TODO-295): SOUHLAS SE ZASÍLÁNÍM NOVINEK.
            E-mail je v appce kvůli přihlášení – posílat na něj nabídky je jiný
            účel, na který je potřeba souhlas. Výchozí stav je VYPNUTO a nikdy
            se nezaškrtává sám. Ukládá se hned jako komunitní souhlas. -->
      <div class="settings-item" style="flex-direction:column;align-items:stretch;gap:6px">${/* v12.72 (Milan: špatné zalomení – popis stál vedle nadpisu a mačkal ho do úzkého sloupce) */''}
        <div style="display:flex;align-items:center;gap:10px">
          <span class="settings-icon">✉️</span>
          <div class="settings-item-body">
            <div class="settings-item-title">Novinky a nabídky e-mailem</div>
            <div class="settings-item-sub">Pár zpráv ročně, kdykoli lze vypnout</div>
          </div>
          <label style="position:relative;display:inline-block;width:42px;height:24px;flex-shrink:0;cursor:pointer">
            <input type="checkbox" id="settingNewsletter" ${_settings?.newsletter===true?'checked':''}
              onchange="setNewsletterConsent(this.checked)"
              style="opacity:0;width:0;height:0;position:absolute">
            <span style="position:absolute;inset:0;background:${_settings?.newsletter===true?'var(--income)':'var(--surface3)'};border-radius:24px;transition:.3s">
              <span style="position:absolute;left:${_settings?.newsletter===true?'20px':'2px'};top:2px;width:20px;height:20px;background:white;border-radius:50%;transition:.3s"></span>
            </span>
          </label>
        </div>
        <div style="margin-left:38px;font-size:.72rem;color:var(--text3);line-height:1.5">
          Co aplikace umí nového, tipy a občas nabídka Premium. Souhlas můžeš kdykoli odvolat
          tady nebo odkazem na konci každého e-mailu. ${_settings?.newsletterAt?`<span style="color:var(--text2)">Zapnuto ${new Date(_settings.newsletterAt).toLocaleDateString('cs-CZ')}.</span>`:''}
        </div>
      </div>

      <div class="settings-item" onclick="openPrivacyPolicy()">
        <span class="settings-icon">🔐</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Ochrana osobních údajů</div>
          <div class="settings-item-sub">GDPR, Privacy Policy</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <!-- TODO-233: mazání dat se přesunulo na stránku Můj účet, kam patří.
           Funkce openDeleteDataModal() zůstává – volá ji odtamtud. -->
    </div>

    <!-- ── NÁPOVĚDA ── -->
    <div class="settings-section">
      <div class="settings-section-title">Podpora & Nápověda</div>

      <div class="settings-item" onclick="openHelpCenter()">
        <span class="settings-icon">❓</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Nápověda & FAQ</div>
          <div class="settings-item-sub">Časté dotazy a návody</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="openContactForm()">
        <span class="settings-icon">📧</span>
        <div class="settings-item-body">
          <div class="settings-item-title">Kontakt & podpora</div>
          <div class="settings-item-sub">Napiš nám dotaz nebo chybu</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>

      <div class="settings-item" onclick="showPage('oAplikaci',null)">
        <span class="settings-icon">ℹ️</span>
        <div class="settings-item-body">
          <div class="settings-item-title">O aplikaci</div>
          <div class="settings-item-sub">Verze, changelog, podmínky</div>
        </div>
        <span class="settings-chevron">›</span>
      </div>
    </div>

    <!-- ── ODHLÁŠENÍ ── -->
    <div class="settings-section" style="margin-bottom:24px">
      <button class="btn" onclick="signOut()"
        style="width:100%;text-align:center;color:var(--expense);border-color:rgba(248,113,113,.3);padding:13px">
        Odhlásit se
      </button>
    </div>
  `;

  // Zobraz hint po změně (tlačítko je u sekce Složení domácnosti)
  document.querySelectorAll('#settingsPageContent select, #settingsPageContent input[type=number]')
    .forEach(el => el.addEventListener('change', showSettingsSaveBar));

}

// Session 10: stavové tlačítko Uložit – zelené jen při neuložené změně.
function showSettingsSaveBar() {
  const btn = document.getElementById('settingsSaveBtn');
  const hint = document.getElementById('settingsSaveHint');
  if (btn) { btn.classList.add('btn-accent'); btn.style.opacity = '1'; }
  if (hint) { hint.style.display = 'block'; hint.textContent = 'Máš neuložené změny'; hint.style.color = 'var(--text3)'; }
}

// Po uložení: tlačítko zešedne, banner „Máte uloženo" → zmizí.
function markSettingsSaved() {
  const btn = document.getElementById('settingsSaveBtn');
  const hint = document.getElementById('settingsSaveHint');
  if (btn) { btn.classList.remove('btn-accent'); btn.style.opacity = '.6'; }
  if (hint) {
    hint.style.display = 'block';
    hint.textContent = '✅ Máte uloženo';
    hint.style.color = 'var(--income)';
    setTimeout(() => { const h = document.getElementById('settingsSaveHint'); if (h && h.textContent === '✅ Máte uloženo') h.style.display = 'none'; }, 2000);
  }
}

function settingChanged() { showSettingsSaveBar(); }

//  S23 (TODO-295): souhlas se zasíláním novinek. Ukládá se HNED (ne přes save
//  bar) a spolu s DATEM – u souhlasu musí jít doložit, kdy byl udělen.
//  Při odvolání datum zůstává jako záznam, kdy souhlas platil.
async function setNewsletterConsent(on) {
  if (typeof _settings === 'undefined' || !_settings) return;
  _settings.newsletter = !!on;
  if (on) _settings.newsletterAt = Date.now();
  else _settings.newsletterOffAt = Date.now();
  try {
    if (window._currentUser && typeof _isLocalMode !== 'undefined' && !_isLocalMode) {
      await _set(_ref(_db, `users/${window._currentUser.uid}/settings`), _settings);
    } else {
      try { localStorage.setItem('ff_v43_settings', JSON.stringify(_settings)); } catch(e) {}
    }
  } catch(e) { console.error('Newsletter consent save error:', e); }
  if (typeof showToast === 'function') showToast(on ? '✉️ Novinky zapnuty' : 'Novinky vypnuty');
  if (typeof renderSettingsPage === 'function') renderSettingsPage();
}
window.setNewsletterConsent = setNewsletterConsent;

// FIX-278 (S20): souhlas se sdílením do Komunitního přehledu.
//   Uklada se HNED (ne pres save bar) – souhlas se sdílením dat nesmí zůstat
//   viset v neuloženém stavu. Při VYPNUTÍ navíc smažeme, co už bylo odesláno:
//   nechat tam staré záznamy by znamenalo, že vypnutí nic neřeší.
async function setCommunityShare(on) {
  if (typeof _settings === 'undefined' || !_settings) return;
  _settings.community = !!on;
  try {
    if (window._currentUser && typeof _isLocalMode !== 'undefined' && !_isLocalMode) {
      await _set(_ref(_db, `users/${window._currentUser.uid}/settings`), _settings);
    } else {
      try { localStorage.setItem('ff_v43_settings', JSON.stringify(_settings)); } catch(e) {}
    }
  } catch(e) { console.error('Community consent save error:', e); }

  if (!on) {
    // Odstraň vlastní příspěvky ze všech měsíců, ne jen z toho aktuálního.
    try { await purgeMyCommunityData(); }
    catch(e) { console.warn('Community purge:', e); }
    if (typeof showToast === 'function') showToast('✅ Sdílení vypnuto – odeslané údaje smazány');
  } else {
    if (typeof showToast === 'function') showToast('✅ Sdílení zapnuto');
    // Ať se přehled naplni hned, ne až při příštím uložení
    try { if (typeof publishCommunityStats === 'function') await publishCommunityStats(getData()); }
    catch(e) { console.warn('Community publish:', e); }
  }
}

// Projde uzly community/{mesic}/users/{uid} a smaže vlastní záznamy.
// Čte se seznam měsíců – uzel community sam otevřený ke čtení není, ale
// měsíční klíče umime odvodit: mazeme 36 měsíců zpětně (3 roky), což s rezervou
// pokrývá celou dobu, po kterou funkce publikovala.
async function purgeMyCommunityData() {
  if (!window._currentUser || (typeof _isLocalMode !== 'undefined' && _isLocalMode)) return;
  const uid = window._currentUser.uid;
  // FIX-307 (S21): od v10.30 se publikuje pod pseudonymem. Mazat se ale musí OBOJÍ –
  //   nový pseudonymní záznam i případný starý klíčovaný uid, jinak by po vypnutí
  //   sdílení zůstala v databázi právě ta identifikovatelná verze.
  const pid = (typeof getCommunityId === 'function') ? await getCommunityId() : null;
  const now = new Date();
  const updates = {};
  for (let i = 0; i < 36; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    updates[`community/${key}/users/${uid}`] = null;
    if (pid && pid !== uid) updates[`community/${key}/users/${pid}`] = null;
  }
  await _update(_ref(_db), updates);
}
window.setCommunityShare = setCommunityShare;
window.purgeMyCommunityData = purgeMyCommunityData;

// ══════════════════════════════════════════════════════
//  NÁPOVĚDA – FAQ Modal
// ══════════════════════════════════════════════════════
const HELP_FAQ = [
  {
    q: 'Jak přidat transakci?',
    a: 'Klikni na zelené tlačítko + vpravo dole. Vyber typ (příjem/výdaj), zadej částku, kategorii a datum. Nebo naskenuj účtenku přes AI → Analýza účtenek.'
  },
  {
    q: 'Jak sdílet data s partnerem?',
    a: 'Jdi do Menu → Sdílení & Partneři. Zkopíruj své ID a pošli ho partnerovi. Partner zadá tvoje ID u sebe. Data jsou sdílena v reálném čase.'
  },
  {
    q: 'Co je PIN kód?',
    a: 'PIN chrání aplikaci při otevření. Nastav ho v Nastavení → Zabezpečení → PIN kód. Po 5 nesprávných pokusech dojde k odhlášení.'
  },
  {
    q: 'Jak funguje AI analýza účtenek?',
    a: 'Vyfot nebo nahraj účtenku v sekci Analýza účtenek. Claude AI rozpozná obchod, položky a ceny. Potvrď a transakce se přidá automaticky.'
  },
  {
    q: 'Jak importovat z banky?',
    a: 'Menu → Import z banky: vlož SMS nebo push notifikaci z Revoluctu, George, KB, ČSOB, Google Pay atd. Nebo použij Menu → Import dat pro CSV výpis.'
  },
  {
    q: 'Co je referral kód?',
    a: 'Tvůj unikátní odkaz pro sdílení. Za každého přítele, který se přihlásí přes tvůj odkaz, získáš body. Najdeš ho v O aplikaci → Sdílet FinanceFlow.'
  },
  {
    q: 'Jak vymazat data?',
    a: 'Nastavení → Vymazat všechna data. Jde o nevratnou akci – budeme tě žádat o trojité potvrzení. Data jsou smazána z Firebase i zařízení.'
  },
  {
    q: 'Kde jsou moje data uložena?',
    a: 'V Google Firebase (EU server – europe-west1). Přenos je šifrován HTTPS/TLS. Neprodáváme data třetím stranám. Více v Ochraně osobních údajů.'
  },
];

function openHelpCenter() {
  const modal = document.getElementById('modalHelp'); if (!modal) return;
  const list = document.getElementById('helpFaqList'); if (!list) return;

  list.innerHTML = HELP_FAQ.map((faq, i) => `
    <div class="help-faq-item" id="faq-${i}">
      <div class="help-faq-q" onclick="toggleFaq(${i})">
        <span>${faq.q}</span>
        <span class="help-faq-arrow" id="faq-arrow-${i}">›</span>
      </div>
      <div class="help-faq-a" id="faq-a-${i}" style="display:none">${faq.a}</div>
    </div>
  `).join('');

  modal.classList.add('open');
}

function toggleFaq(i) {
  const ans = document.getElementById('faq-a-' + i);
  const arrow = document.getElementById('faq-arrow-' + i);
  if (!ans) return;
  const open = ans.style.display !== 'none';
  ans.style.display = open ? 'none' : 'block';
  if (arrow) arrow.textContent = open ? '›' : '↓';
}

// ══════════════════════════════════════════════════════
//  ZÁLOHY (TODO-208, v9.87) – UI. Engine je v app.js.
// ══════════════════════════════════════════════════════
async function openBackupModal() {
  // FIX-256 (S19): modal má být OVERLAY s vnořeným .modal – původní `class="modal"`
  //   s `.modal-content`/`.modal-header` neexistuje v styles.css, takže se obsah
  //   vykreslil jako bezprizorní rámeček dole na stránce místo překryvu.
  let modal = document.getElementById('modalBackup');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modalBackup';
    modal.className = 'overlay';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div class="modal" style="max-width:520px">
      <div class="modal-head">
        <h3>☁️ Automatické zálohy</h3>
        <button class="btn btn-ghost btn-icon" onclick="closeModal('modalBackup')">✕</button>
      </div>
      <div class="modal-body" id="backupBody"></div>
    </div>`;
  modal.classList.add('open');
  renderBackupBody();
}
window.openBackupModal = openBackupModal;

async function renderBackupBody() {
  const el = document.getElementById('backupBody'); if (!el) return;
  el.innerHTML = '<div style="padding:18px;text-align:center;color:#a8aec8;font-size:.85rem">Načítám seznam záloh...</div>';
  const list = (typeof backupList === 'function') ? await backupList() : [];
  const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' kB';
  const fmtWhen = k => {
    if (k === 'pred-obnovou') return 'před poslední obnovou';
    const [y, m, d] = k.split('-'); return `${parseInt(d)}. ${parseInt(m)}. ${y}`;
  };
  const rows = list.map(b => `<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">
      <div style="flex:1;min-width:0">
        <div style="font-size:.86rem;font-weight:600;color:#e8eaf2">${fmtWhen(b.key)}</div>
        <div style="font-size:.72rem;color:#a8aec8">${fmtSize(b.bytes)}${b.ver ? ' · ' + b.ver : ''}</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="doBackupRestore('${b.key}')" style="white-space:nowrap">↩ Obnovit</button>
    </div>`).join('');

  el.innerHTML = `
    <div style="font-size:.8rem;color:#a8aec8;line-height:1.7;margin-bottom:14px">
      Jednou denně se při spuštění uloží snímek tvých dat do cloudu. Drží se
      <strong style="color:#c9cede">posledních 5</strong>, starší se automaticky mažou.
      Zálohy vidíš jen ty — partner, se kterým sdílíš data, k nim přístup nemá.
    </div>
    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">
      <button class="btn btn-primary btn-sm" onclick="doBackupNow()">☁️ Zálohovat teď</button>
      <button class="btn btn-ghost btn-sm" onclick="exportData()">📥 Stáhnout jako soubor</button>
      <label class="btn btn-ghost btn-sm" style="cursor:pointer;margin:0">📂 Obnovit ze souboru<input type="file" accept=".json,application/json" style="display:none" onchange="doBackupRestoreSoubor(this.files[0]);this.value=''"></label>
    </div>
    ${list.length ? `<div style="font-size:.74rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.05em;font-weight:600;margin-bottom:4px">Dostupné zálohy</div>${rows}`
      : `<div style="padding:14px;background:var(--surface2);border-radius:10px;font-size:.82rem;color:#a8aec8;line-height:1.65">
           Zatím žádná záloha. První se vytvoří sama při příštím spuštění aplikace,
           nebo si ji vynuť tlačítkem výše.
         </div>`}
    <div style="font-size:.74rem;color:#a8aec8;line-height:1.65;margin-top:16px;padding-top:12px;border-top:1px solid var(--border)">
      <strong style="color:#c9cede">Obnova přepíše všechna současná data</strong> stavem ze zvoleného dne.
      Než se to stane, aplikace uloží ještě jeden snímek toho, co máš teď — kdybys
      obnovil omylem, dá se to vrátit zpět.
    </div>`;
}

// FIX-293 (S21): obalovací šipka kolem vlastního jména je nekonečná rekurze.
//   Deklarace funkce na nejvyšší úrovni UŽ JE vlastností window, takže tenhle
//   řádek ji přepsal šipkou, jejíž tělo volá zpátky window.X → sebe sama.
//   Firefox: "too much recursion", Chrome: "Maximum call stack size exceeded".
//   Správně se přiřazuje REFERENCE na funkci, ne obalovací šipka.
window.renderBackupBody = renderBackupBody;

async function doBackupNow() {
  if (typeof backupRun !== 'function') return;
  if (typeof showToast === 'function') showToast('☁️ Zálohuji...');
  const r = await backupRun(true);
  if (r && r.ok) { if (typeof showToast === 'function') showToast('✅ Záloha vytvořena'); renderBackupBody(); }
  else if (typeof showToast === 'function') showToast('⚠️ ' + ((r && r.err) || 'Zálohu se nepodařilo vytvořit'));
}

async function doBackupRestore(key) {
  if (typeof backupRestore !== 'function') return;
  const nice = key === 'pred-obnovou' ? 'stavu před poslední obnovou' : key;
  if (!confirm(`Obnovit data ze zálohy ${nice}?\n\nVšechna současná data budou přepsána. Snímek toho, co máš teď, se uloží zvlášť, aby šlo obnovu vrátit.`)) return;
  if (typeof showToast === 'function') showToast('↩ Obnovuji...');
  const r = await backupRestore(key);
  if (r && r.ok) {
    if (typeof showToast === 'function') showToast(`✅ Obnoveno (${r.n} transakcí)`);
    closeModal('modalBackup');
    if (typeof renderPage === 'function') renderPage();
  } else if (typeof showToast === 'function') showToast('⚠️ ' + ((r && r.err) || 'Obnova selhala'));
}

//  v12.91: obnova ze souboru .json (stažená záloha nebo ukázková data pro review účet)
async function doBackupRestoreSoubor(file) {
  if (!file || typeof backupRestoreSoubor !== 'function') return;
  if (!confirm(`Obnovit data ze souboru „${file.name}"?\n\nVšechna současná data budou přepsána. Snímek toho, co máš teď, se uloží zvlášť, aby šlo obnovu vrátit.`)) return;
  if (typeof showToast === 'function') showToast('↩ Obnovuji...');
  const r = await backupRestoreSoubor(file);
  if (r && r.ok) {
    if (typeof showToast === 'function') showToast(`✅ Obnoveno (${r.n} transakcí)`);
    closeModal('modalBackup');
    if (typeof renderPage === 'function') renderPage();
  } else if (typeof showToast === 'function') showToast('⚠️ ' + ((r && r.err) || 'Obnova selhala'));
}

window.doBackupNow = doBackupNow;            // FIX-293
window.doBackupRestore = doBackupRestore;    // FIX-293
window.doBackupRestoreSoubor = doBackupRestoreSoubor;

// Export dat jako JSON
function exportUserData() {
  const D = getData();
  const data = JSON.stringify(D, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financeflow-zaloha-${(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10))}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (typeof showToast === 'function') showToast('📤 Export stažen');
}

// CSV export transakcí – modal s výběrem období a typu
function openExportCsvModal() {
  let modal = document.getElementById('modalExportCsv');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modalExportCsv';
    modal.className = 'overlay';
    document.body.appendChild(modal);
  }
  const D = getData();
  const txs = (D.transactions||[]).filter(t=>!t.splitParent);
  const dates = txs.map(t=>t.date).filter(Boolean).sort();
  const firstDate = dates[0] || '';
  const lastDate = dates[dates.length-1] || '';
  modal.innerHTML = `
    <div class="modal" style="max-width:420px">
      <div class="modal-head">
        <h3>📊 Export transakcí (CSV)</h3>
        <button class="btn btn-ghost btn-icon" onclick="closeModal('modalExportCsv')">✕</button>
      </div>
      <div class="modal-body">
        <div style="font-size:.8rem;color:var(--text3);margin-bottom:14px;line-height:1.5">
          Stáhne transakce jako CSV soubor (otevřeš v Excelu nebo Google Sheets). Vhodné pro účetnictví, daňové přiznání nebo vlastní analýzu.
        </div>
        <div style="display:flex;gap:10px;margin-bottom:12px">
          <div style="flex:1">
            <label style="font-size:.74rem;color:var(--text3);display:block;margin-bottom:4px">Od data</label>
            <input type="date" class="fi" id="exportFrom" value="${firstDate}">
          </div>
          <div style="flex:1">
            <label style="font-size:.74rem;color:var(--text3);display:block;margin-bottom:4px">Do data</label>
            <input type="date" class="fi" id="exportTo" value="${lastDate}">
          </div>
        </div>
        <div style="margin-bottom:16px">
          <label style="font-size:.74rem;color:var(--text3);display:block;margin-bottom:4px">Typ transakcí</label>
          <select class="fi" id="exportType">
            <option value="all">Vše (příjmy i výdaje)</option>
            <option value="income">Jen příjmy</option>
            <option value="expense">Jen výdaje</option>
          </select>
        </div>
        <button class="btn" onclick="exportCSV()" style="width:100%;padding:13px;font-weight:600;background:var(--income);color:#fff">
          📥 Stáhnout CSV
        </button>
        <div style="font-size:.7rem;color:var(--text3);text-align:center;margin-top:10px">Celkem k dispozici: ${txs.length} transakcí</div>
      </div>
    </div>`;
  modal.classList.add('open');
}
window.openExportCsvModal = openExportCsvModal;

// ══════════════════════════════════════════════════════
// FIX-048 (v6.47): Odstraněn nebezpečný override applySettings.
// Předchozí kód:
//   const _origApplySettings = typeof applySettings === 'function' ? applySettings : null;
//   function applySettings() { if (_origApplySettings) _origApplySettings(); ... }
// způsoboval nekonečnou rekurzi (too much recursion), protože _origApplySettings
// ukazoval na sám sebe v okamžiku načtení settings.js (původní applySettings z premium.js
// už byla přepsána touto novou definicí, nebo neexistovala).
//
// Místo toho: necháme premium.js mít svou applySettings nedotčenou
// a v settings.js voláme renderSettingsPage() přímo z míst, která to potřebují
// (renderPage() v ui.js → switch case 'nastaveni' → renderSettingsPage()).
// ══════════════════════════════════════════════════════

// Inicializace při startu
initTheme();
loadPin();

// S17.4 (FIX-208, Milan): karty Dashboardu (průvodce, měsíční checklist) šly skrýt,
// ale nešly obnovit – tlačítko 'Zobrazit' chybělo. Obnova smaže skrývací klíče v localStorage.
function restoreDashboardCards(){
  try{
    localStorage.removeItem('ff_onboardHide2');
    Object.keys(localStorage).filter(k=>k.indexOf('ff_mChkHide_')===0).forEach(k=>localStorage.removeItem(k));
  }catch(e){}
  if(typeof showToast==='function') showToast('🔄 Skryté karty obnoveny – najdeš je na Dashboardu');
  if(typeof _rp_force==='function') _rp_force();
}
