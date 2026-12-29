// FinanceFlow · v13.27 · app.js · 2026-12-28
var _auth, _db, _provider;

// ── TODO-006: Globální error handler ──
// Zachytí neošetřené JS výjimky a Promise rejection → zobrazí uživatelsky přívětivou chybovou obrazovku
// místo bílé/prázdné stránky
(function initGlobalErrorHandler() {
  const _errorBucket = new Set(); // deduplikace identických chyb

  function showCrashBanner(msg, detail) {
    // Pokud aplikace ještě nenačtena, počkej na DOM
    const show = () => {
      // Deduplikace – stejnou chybu nezobrazuj dvakrát
      if(_errorBucket.has(msg)) return;
      _errorBucket.add(msg);
      setTimeout(() => _errorBucket.delete(msg), 10000); // reset po 10s

      // Sentry capture – pokud je dostupný
      try { if(window.Sentry) window.Sentry.captureException(new Error(msg)); } catch(e){}

      const el = document.getElementById('globalErrorBanner');
      if(!el) {
        // Fallback – banner ještě neexistuje v DOM
        const banner = document.createElement('div');
        banner.id = 'globalErrorBanner';
        banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#7f1d1d;color:#fecaca;padding:10px 14px;font-size:.82rem;display:flex;align-items:center;gap:10px;box-shadow:0 2px 12px rgba(0,0,0,.5)';
        banner.innerHTML = `<span style="font-size:1.2rem">⚠️</span><div style="flex:1"><strong>Chyba aplikace:</strong> ${msg.slice(0,120)}</div><button onclick="location.reload()" style="background:#ef4444;border:none;color:#fff;padding:5px 10px;border-radius:6px;cursor:pointer;font-size:.8rem;flex-shrink:0">🔄 Obnovit</button><button onclick="this.parentElement.remove()" style="background:none;border:none;color:#fca5a5;cursor:pointer;font-size:1rem;flex-shrink:0">✕</button>`;
        document.body?.prepend(banner) || document.head?.after(banner);
        return;
      }
      // Banner existuje – aktualizuj a zobraz
      el.querySelector('.crash-msg').textContent = msg.slice(0,120);
      el.style.display = 'flex';
      // Auto-hide po 8s pro nekritické chyby
      setTimeout(() => { el.style.display = 'none'; }, 8000);
    };

    if(document.body) show();
    else document.addEventListener('DOMContentLoaded', show, {once:true});
  }

  // JS runtime errors
  window.addEventListener('error', (e) => {
    // Ignoruj chyby ze třetích stran (CDN, extensions)
    if(e.filename && !e.filename.includes(location.hostname)) return;
    // Ignoruj ResizeObserver loop (harmless browser quirk)
    if(e.message?.includes('ResizeObserver')) return;
    console.error('[GlobalError]', e.message, e.filename, e.lineno);
    showCrashBanner(e.message || 'Neznámá chyba JS');
  });

  // Unhandled Promise rejections
  window.addEventListener('unhandledrejection', (e) => {
    const msg = e.reason?.message || String(e.reason) || 'Neošetřená Promise rejection';
    // Ignoruj Firebase CORS/network chyby při offline
    if(msg.includes('network') || msg.includes('Failed to fetch')) return;
    if(msg.includes('permission-denied')) return; // Firebase pravidla – normální pro nepřihlášené
    console.error('[UnhandledRejection]', msg);
    showCrashBanner(msg);
  });
})();


// Synchronizováno s Firebase exportem (Session 9, v6.73).
// Nová pole: coicop (1–13|null), shared (ID překrývajících kategorií), coicopOverrides (podkategorie s jiným COICOP než nadřazená).
// Příjmové kategorie mají coicop:null – nevstupují do COICOP výdajové analýzy.
const DEFAULT_CATEGORIES = [
  {id:'cat1', name:'Jídlo & Nákupy',  icon:'🛒', color:'#f87171', type:'expense', coicop:1,  healthAmt:10000, healthPct:31, isSaving:false,
   subs:['Supermarket','Tržnice','Rozvoz jídla','Restaurace']},
  {id:'cat2', name:'Doprava',          icon:'🚗', color:'#60a5fa', type:'expense', coicop:7,  isSaving:false,  stable:false,
   subs:['MHD','Taxi/Uber','Vlak','Bus','Tramvaj/Metro','Letadlo']},
  {id:'cat3', name:'Bydlení',          icon:'🏠', color:'#a78bfa', type:'expense', coicop:4,  isSaving:false,  stable:false,
   subs:['Nájem','Energie','Internet','Pojištění','Plyn','Voda','Daň z nemovitosti','Popelnice','TV poplatky','Deposit','Kominík','Servis kotle','Fond oprav']},
  {id:'cat4', name:'Zdraví',           icon:'💊', color:'#fb923c', type:'expense', coicop:6,  isSaving:false,  stable:false,
   subs:['Léky','Lékař','Gym','Oční','Zubní']},
  {id:'cat5', name:'Zábava',           icon:'🎬', color:'#e879f9', type:'expense', coicop:9,  isSaving:false,  stable:false,
   subs:['Kino/Kultura','Streaming','Hry','Výlety','Bruslení','Vstupenky','Zoo','Koncerty','Čajovna','Pernamentka fotbal']},
  {id:'cat6', name:'Dárky',            icon:'🎁', color:'#fbbf24', type:'expense', coicop:12, isSaving:false,  stable:false,
   subs:['Narozeniny','Vánoce','Ostatní dárky','Květiny']},
  {id:'cat7', name:'Výplata',          icon:'💰', color:'#4ade80', type:'income',  coicop:null, stable:true,
   subs:['Základní plat','Bonus','Přesčasy']},
  {id:'cat8', name:'Ostatní příjmy',   icon:'💵', color:'#34d399', type:'income',  coicop:null, stable:false,
   subs:['Freelance','Pronájem','Dividendy','Ostatní']},
  {id:'cat11',name:'Auto',             icon:'🚙', color:'#38bdf8', type:'expense', coicop:7,
   coicopOverrides:{'Pojištění auta':12,'Havarijní pojištění':12},
   subs:['Palivo','Pojištění auta','Opravy','STK','Havarijní pojištění','Parkovné','Dálniční známka']},
  {id:'cat12',name:'Banka',            icon:'🏦', color:'#94a3b8', type:'expense', coicop:12, isSaving:false,  stable:false,
   subs:['Poplatky za účet','Poplatky za kartu','Kurzové poplatky','Ostatní bankovní poplatky','Poplatky']},
  {id:'cat13',name:'Cashback',         icon:'💸', color:'#6ee7b7', type:'income',  coicop:null, stable:false, stabilityWeight:0,
   subs:['Cashback karta','Věrnostní program','Bonus za nákup','Vrácení peněz']},
  {id:'cat14',name:'Finanční úřad',    icon:'🏛️', color:'#f59e0b', type:'both',    coicop:13,
   subs:['Daň z příjmů','DPH','Silniční daň','Daňový přeplatek','Daňová záloha']},
  {id:'cat15',name:'Dar',              icon:'🤝', color:'#a3e635', type:'income',  coicop:null, stable:false,
   subs:['Dar od rodiny','Dar od přátel','Dědictví','Sbírka']},
  {id:'cat16',name:'Dítě',             icon:'👶', color:'#fb7185', type:'expense', coicop:12, isSaving:false,  stable:false,
   coicopOverrides:{'Školka/škola':10,'Kroužky':10,'Knihy a učebnice':10,'Obědy':11,'Zábava':9},
   subs:['Školka/škola','Kroužky','Oblečení dítěte','Hračky','Kapesné','Knihy a učebnice','Obědy','Dárky','Zábava','Dětské spoření','Spotřební zboží']},
  {id:'cat17',name:'Domácí potřeby',   icon:'🧹', color:'#c084fc', type:'expense', coicop:5,  isSaving:false,  stable:false,
   subs:['Čisticí prostředky','Spotřebiče','Nádobí','Dekorace','Nábytek','Opravy domácnosti','Prací prostředky','Obecné']},
  {id:'cat18',name:'Dovolená & Relax', icon:'🏖️', color:'#22d3ee', type:'expense', coicop:9,  isSaving:false,  stable:false,
   coicopOverrides:{'Hotel/Ubytování':11,'Cestovní pojištění':12},
   subs:['Hotel/Ubytování','Dovolená balíček','Výlet','Cestovní pojištění','Wellness']},
  {id:'cat19',name:'Elektronika',      icon:'💻', color:'#818cf8', type:'expense', coicop:5,  isSaving:false,  stable:false,
   subs:['Telefon','Počítač','Příslušenství','TV/Audio','Smart home','Baterie']},
  {id:'cat20',name:'Jídlo & Pití',     icon:'🍽️', color:'#f97316', type:'expense', coicop:11, isSaving:false,  stable:false,
   coicopOverrides:{'Alkohol':2},
   subs:['Restaurace','Kavárna','Fast food','Alkohol','Rozvoz','Catering','Kebab','Pizza']},
  {id:'cat21',name:'Jiné',             icon:'📦', color:'#6b7280', type:'expense', coicop:12,
   subs:['Různé výdaje','Nerozřazeno']},
  {id:'cat22',name:'Letenka',          icon:'✈️', color:'#0ea5e9', type:'expense', coicop:7,
   subs:['Letenka tam','Letenka zpět','Letenka tam a zpět','Příplatek za zavazadla']},
  {id:'cat23',name:'Nákup',            icon:'🛍️', color:'#ec4899', type:'expense', coicop:12,
   subs:['Online nákup','Kamenný obchod','Trh/Bazár','Aukce']},
  {id:'cat24',name:'Oblečení',         icon:'👕', color:'#f472b6', type:'expense', coicop:3,  isSaving:false,  stable:false,
   subs:['Triko/Kalhoty','Boty','Zimní oblečení','Sportovní oblečení','Doplňky','Oprava oblečení']},
  {id:'cat25',name:'Opravy',           icon:'🔧', color:'#78716c', type:'expense', coicop:5,  isSaving:false,  stable:false,
   coicopOverrides:{'Auto opravy':7,'Telefon':8},
   shared:['cat11'],
   subs:['Řemeslníci','Spotřebiče','Auto opravy','Elektronika','PC/Notebook','Telefon']},
  {id:'cat26',name:'Alkohol',          icon:'🍺', color:'#d97706', type:'expense', coicop:2,
   shared:['cat20'],
   subs:['Pivo','Víno','Tvrdý alkohol','Bar/Hospoda']},
  {id:'cat27',name:'Pojištění',        icon:'🛡️', color:'#7c3aed', type:'expense', coicop:12, isSaving:false,  stable:false,
   coicopOverrides:{'Zdravotní pojištění':6,'Havarijní pojištění':7},
   shared:['cat3','cat11'],
   subs:['Životní pojištění','Majetkové pojištění','Cestovní pojištění','Havarijní pojištění','Zdravotní pojištění']},
  {id:'cat28',name:'Pošta',            icon:'📮', color:'#ef4444', type:'expense', coicop:8,  isSaving:false,  stable:false,
   subs:['Zásilka','Clo','Dopis','Poštovné','Ověření podpisu','Balíkovna','Losy']},
  {id:'cat29',name:'Sebevzdělání',     icon:'📚', color:'#0891b2', type:'expense', coicop:10, isSaving:false,  stable:false,
   subs:['Online kurz','Školení','Certifikát','Cizí jazyk','Knihy','Konference']},
  {id:'cat30',name:'Předplatné',       icon:'📺', color:'#8b5cf6', type:'expense', coicop:9,  isSaving:false,  stable:false,
   subs:['YouTube Premium','Spotify','Netflix','Google One','Disney+','Adobe','Patreon','Alza+','Aplikace','Noviny/Časopisy','HBO Max']},
  {id:'cat31',name:'Příspěvky zaměstnavatele', icon:'🏢', color:'#10b981', type:'income', coicop:null, stable:false, stabilityWeight:0, isSaving:false,
   subs:['Penzijko','Stravenky/Edenred','Benefit karta','Příspěvek na sport','Příspěvek na vzdělání','DIP']},
  {id:'cat32',name:'Půjčka',           icon:'🤲', color:'#dc2626', type:'both',    coicop:13, isSaving:false,  stable:false, stabilityWeight:0,
   subs:['Hypotéka','Spotřebitelský úvěr','Půjčka od rodiny','Kreditní karta','Leasing','Kamarádovi']},
  {id:'cat33',name:'Rekonstrukce',     icon:'🔨', color:'#92400e', type:'expense', coicop:5,  isSaving:false,  stable:false,
   coicopOverrides:{'Kotel':4,'Okna':4,'Podlahy':4,'Koupelna':4,'Fasáda':4},
   shared:['cat25'],
   subs:['Zedník','Instalatér','Elektrikář','Materiál','Kotel','Okna','Podlahy','Koupelna','Fasáda']},
  {id:'cat34',name:'Služby',           icon:'⚙️', color:'#0f766e', type:'expense', coicop:12, isSaving:false,  stable:false,
   subs:['Účetnictví','Právník','IT služby','Úklid','Zahradník','Hodinář','Holič/Kadeřník']},
  {id:'cat35',name:'Splátka',          icon:'💳', color:'#b45309', type:'expense', coicop:13,
   subs:['Splátka hypotéky','Splátka úvěru','Splátka leasingu','Splátka kreditní karty','Splátka půjčky']},
  {id:'cat36',name:'Telefon',          icon:'📱', color:'#0284c7', type:'expense', coicop:8,  isSaving:false,  stable:false,
   coicopOverrides:{'Nový telefon':5},
   subs:['Tarif','Data','Roaming','Oprava telefonu','Příslušenství','Nový telefon','Doplatek','Simkarta','Kredit']},
  {id:'cat38',name:'Ubytování',        icon:'🏨', color:'#7c3aed', type:'expense', coicop:11,
   shared:['cat18'],
   subs:['Hotel','Airbnb','Hostel','Penzion','Chatka/Kemp']},
  // S24 (v11.16, Milan): cat39 „Výběry ATM" ODSTRANĚN z výchozí sady. Výběr z bankomatu
  //   není výdaj – peníze jen přejdou z účtu do peněženky Hotovost (Přesun → Mezi
  //   peněženkami). Jako výdaj se počítaly dvakrát: při výběru a znovu při placení hotově.
  {id:'cat40',name:'Ztráta',           icon:'😰', color:'#6b7280', type:'expense', coicop:12, isSaving:false,  stable:false,
   subs:['Ztracená hotovost','Krádež','Pokuta','Penále','Záloha propadla','Expirace prostředků']},
  {id:'cat41',name:'Fitness & Posilovna', icon:'💪', color:'#16a34a', type:'expense', coicop:9, isSaving:false, stable:false,
   subs:['Členství posilovna','Permanentka','Osobní trenér','Sportovní vybavení','Plavání','Jóga','Suplementy']},
  {id:'cat42',name:'Poplatky',         icon:'📄', color:'#dc2626', type:'expense', coicop:13, isSaving:false,  stable:false,
   shared:['cat12'],
   coicopOverrides:{'Bankovní poplatek':12},
   subs:['Správní poplatek','Bankovní poplatek','Kolky','Notář','Katastr','Registr','Tisk','Agentura','WC','Šatna']},
  {id:'cat43',name:'Cigarety',         icon:'🚬', color:'#78716c', type:'expense', coicop:2,
   shared:['cat26'],
   subs:['Krabičky','Tabák','Příslušenství','E-cigareta','Náplně']},
  {id:'cat44',name:'Domácí mazlíček',  icon:'🐾', color:'#f59e0b', type:'expense', coicop:9,
   subs:['Jídlo pro mazlíčka','Pelíšek/Výbava','Veterinář','Hračky pro mazlíčka','Psí hotel']},
  {id:'cat45',name:'Pasivní příjem',   icon:'🌱', color:'#22c55e', type:'income',  coicop:null, stable:false,
   subs:['Dividendy','Pronájem nemovitosti','Licenční poplatky','P2P půjčky','Úroky']},
  {id:'cat46',name:'Brigáda',          icon:'👷', color:'#84cc16', type:'income',  coicop:null, stable:false,
   subs:['Brigáda jednorázová','Brigáda pravidelná','DPP','DPČ','Přivýdělek']},
  // S24 (v11.16, Milan): 💇 Péče o sebe – dřív se ztrácela v Domácích potřebách a Službách.
  //   COICOP 13 (osobní péče). Sdílí téma s Službami (Holič/Kadeřník) – přerušovaný rámeček.
  {id:'cat47',name:'Péče o sebe',      icon:'💇', color:'#e879f9', type:'expense', coicop:13, isSaving:false,  stable:false,
   shared:['cat34'],
   subs:['Kosmetika & drogerie','Kadeřník & holič','Kosmetický salon','Manikúra & pedikúra','Masáže','Parfémy']},
  // ── PŘESUNY (type:'transfer') – peníze odejdou z peněženky, ale NEjsou výdaj (nesníží majetek).
  //    V další fázi se propíšou do Finančních aktiv. coicop:null (přesuny nejsou spotřeba).
  {id:'cat_t_invest', name:'Investice',        icon:'📈', color:'#34d399', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['ETF','Akcie','Krypto','Podílové fondy','Dluhopisy','REIT']},
  {id:'cat_t_trading',name:'Trading',          icon:'📊', color:'#059669', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['Bybit','XTB','Binance','Revolut Invest','Forex','Krypto nákup']},
  {id:'cat_t_reserve',name:'Finanční rezerva', icon:'🛟', color:'#06b6d4', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['Spořicí účet','Pohotovostní rezerva','Termínovaný vklad']},
  {id:'cat_t_savings',name:'Spoření',          icon:'🐷', color:'#818cf8', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['Spořicí účet','Stavební spoření','Cílové spoření']},
  {id:'cat_t_funds',  name:'Fondy',            icon:'🏛️', color:'#8b5cf6', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['Podílové fondy','Indexové fondy','Nemovitostní fondy','DIP']},
  {id:'cat_t_pension',name:'Penzijko',         icon:'👴', color:'#f59e0b', type:'transfer', coicop:null, isSaving:true, stable:false, stabilityWeight:0,
   subs:['Penzijní připojištění','Doplňkové penzijní spoření','Zaměstnavatel příspěvek']},
];



//  v13.05 (audit A16): tyhle obaly jsou zároveň window._ref… – dokud Firebase (firebase.js) svoje funkce nedosadí,
//  window._ref ukazuje sám na sebe a volání skončilo nekonečnou smyčkou („Maximum call stack size exceeded“).
//  Nastane, když se Firebase nenačte (blokátor, výpadek, offline bez cache). Teď srozumitelná chyba + jedno upozornění.
let _ffFbHlaseno = false;
function _ffFb(jmeno, vlastni) {
  const f = window[jmeno];
  if (typeof f === 'function' && f !== vlastni) return f;
  const e = new Error('Firebase se nenačetlo – zkontroluj připojení nebo blokátor reklam a obnov stránku.');
  if (!_ffFbHlaseno) { _ffFbHlaseno = true; try { if (typeof showToast === 'function') showToast('⚠️ ' + e.message); } catch (x) {} }
  throw e;
}
function _ref(db, path) { return _ffFb('_ref', _ref)(db, path); }
function _set(r, val) { return _ffFb('_set', _set)(r, val); }
function _get(r) { return _ffFb('_get', _get)(r); }
function _update(r, val) { return (window._update && window._update !== _update) ? window._update(r, val) : Promise.resolve(); }
function _onValue(r, cb) { return _ffFb('_onValue', _onValue)(r, cb); }
function _off(r, ev, cb) { return _ffFb('_off', _off)(r, ev, cb); }

// Stubs overridden by module script once Firebase loads
function signInGoogle() { if(window._signInGoogle) window._signInGoogle(); else alert('Firebase se načítá, zkuste za chvíli...'); }
function signOut() {
  if(_isLocalMode) {
    if(!confirm('Odhlásit se z lokálního režimu? Data zůstanou uložena v prohlížeči.')) return;
    _isLocalMode = false;
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('appShell').style.display = 'none';
    document.getElementById('mainFab').style.display = 'none';
  } else {
    if(window._signOut) window._signOut();
  }
}

// ── LOKÁLNÍ REŽIM (bez Google účtu) ──
var _isLocalMode = false;
const LOCAL_STORAGE_KEY = 'ff_v43_local';

//  v12.59: prvky lokálního režimu v app.html už nejsou (tlačítko zmizelo) – ať případné volání nespadne
function _locZobraz(sel, zp) { const e = sel.charAt(0) === '#' ? document.getElementById(sel.slice(1)) : document.querySelector(sel); if (e) e.style.display = zp; }
function showLocalWarning() {
  _locZobraz('#localWarning', 'block');
  _locZobraz('.btn-local', 'none');
  _locZobraz('.login-divider', 'none');
}
function hideLocalWarning() {
  _locZobraz('#localWarning', 'none');
  _locZobraz('.btn-local', 'flex');
  _locZobraz('.login-divider', 'flex');
}

function signInLocal() {
  _isLocalMode = true;
  // Load data from localStorage
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if(saved) {
      const parsed = JSON.parse(saved);
      S = Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[],nakupList:[],assets:[]}, parsed);
      sanitizeUserData(S); // S16.5 (P0-1)
    } else {
      seedData();
      saveLocal();
    }
  } catch(e) {
    seedData();
    saveLocal();
  }
  S.curMonth = new Date().getMonth();
  S.curYear = new Date().getFullYear();

  try { if(ensureBaseData().length) saveLocal(); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:signInLocal');}   // FIX-264

  // Show app
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('appShell').style.display = 'flex';
  document.getElementById('mainFab').style.display = 'flex';

  // Set fake user profile
  window._currentUser = { uid: 'local', displayName: 'Lokální uživatel', email: null, photoURL: null };
  window._userProfile = { displayName: 'Lokální uživatel', photoURL: null };

  // Update UI
  updateSidebarUser(window._currentUser);
  updateLocalBadge();
  processAutoSablony();
  _premiumStatus = { type: 'trial', daysLeft: 30, until: Date.now() + 30*24*60*60*1000 };
  updatePremiumUI();
  updateMLabel();
  // Session 10: naplň cache keyword_overrides pro správnou COICOP klasifikaci
  if(typeof syncKwOverrides==='function') syncKwOverrides();
  renderPage();
}

function saveLocal() {
  if(!_isLocalMode) return;
  try {
    const toSave = Object.assign({}, S);
    delete toSave.curMonth;
    delete toSave.curYear;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(toSave));
  } catch(e) { console.error('LocalStorage save error:', e); }
}

// ── Session 11: Lokální snapshot → IndexedDB (ff_snapshot_db) ──────────────
// IndexedDB nemá limit ~5 MB jako localStorage → vhodné pro velká S.
// Jedna DB, jeden store `snapshots`, klíč = uid. Nezávislé na offline-sync.js.
// Fallback: localStorage (migrace starých dat + záloha při IDB chybě).
let _snapDB = null;

function _openSnapDB() {
  if (_snapDB) return _snapDB;
  _snapDB = new Promise((resolve, reject) => {
    const req = indexedDB.open('ff_snapshot_db', 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('snapshots'))
        db.createObjectStore('snapshots', { keyPath: 'uid' });
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror   = e => { _snapDB = null; reject(e.target.error); };
  });
  return _snapDB;
}

async function saveSnapshot() {
  if (!window._currentUser) return;
  const uid = window._currentUser.uid;
  try {
    const data = {
      transactions:  S.transactions  || [], debts:      S.debts        || [],
      categories:    S.categories    || [], bank:       S.bank         || {startBalance:0},
      birthdays:     S.birthdays     || [], wishes:     S.wishes       || [],
      wallets:       S.wallets       || [], payTypes:   S.payTypes     || [],
      sablony:       S.sablony       || [], projects:   S.projects     || [],
      receipts:      S.receipts      || [], nakupList:  S.nakupList    || [],
      assets:        S.assets        || [], shareSettings: S.shareSettings || {},
      calNotes:      S.calNotes      || {}, workCal:    S.workCal      || {},
      // TODO-257: nové uzly MUSÍ být ve schématu, jinak je Firebase sync tiše smaže
      payslips:      S.payslips      || [], payslipTemplate: S.payslipTemplate || null,
      diary:         S.diary         || {},
      fixedLog:      S.fixedLog      || [],   // S22: historie objemu šablon (nedopočitatelná zpětně)
      idleCfg:       S.idleCfg       || {},
      milestones:    S.milestones    || [],
      reportSectors: S.reportSectors || {},
      pristiCfg:     S.pristiCfg     || {},
      kniha:         S.kniha         || {},   // v12.55: Deník jako kniha (zápisky, úkolníček, dlužníček)
      uiCfg:         S.uiCfg         || {},   // S25
      _savedAt: Date.now(),
      //  S25 (v11.52): základ pro offline start – co server měl naposledy (podpisy diff-zápisu)
      _zaklad: (typeof _ffZakladProSnimek === 'function') ? _ffZakladProSnimek() : null,
    };
    const db = await _openSnapDB();
    await new Promise((res, rej) => {
      const tx = db.transaction('snapshots', 'readwrite');
      tx.objectStore('snapshots').put({ uid, data });
      tx.oncomplete = res;
      tx.onerror = e => rej(e.target.error);
    });
    // Migrace: smaž starý localStorage snapshot → uvolní místo (jednou)
    try { localStorage.removeItem('ff_snapshot_' + uid); } catch (_) {}
  } catch (e) {
    // IDB selhalo → záchranný fallback na localStorage
    try {
      const s = {transactions:S.transactions||[],debts:S.debts||[],categories:S.categories||[],
                 bank:S.bank||{startBalance:0},birthdays:S.birthdays||[],wishes:S.wishes||[],
                 wallets:S.wallets||[],payTypes:S.payTypes||[],sablony:S.sablony||[],
                 projects:S.projects||[],receipts:S.receipts||[],nakupList:S.nakupList||[],
                 assets:S.assets||[],shareSettings:S.shareSettings||{},calNotes:S.calNotes||{},workCal:S.workCal||{},payslips:S.payslips||[],payslipTemplate:S.payslipTemplate||null,diary:S.diary||{},fixedLog:S.fixedLog||[],idleCfg:S.idleCfg||{},milestones:S.milestones||[],reportSectors:S.reportSectors||{},pristiCfg:S.pristiCfg||{},kniha:S.kniha||{},uiCfg:S.uiCfg||{},_savedAt:Date.now()};
      localStorage.setItem('ff_snapshot_' + uid, JSON.stringify(s));
    } catch (_) { if(typeof ffChyba==='function')ffChyba(_,'app:saveSnapshot');}
  }
}

async function loadSnapshot() {
  if (!window._currentUser) return null;
  const uid = window._currentUser.uid;
  try {
    const db = await _openSnapDB();
    const row = await new Promise((res, rej) => {
      const req = db.transaction('snapshots', 'readonly').objectStore('snapshots').get(uid);
      req.onsuccess = e => res(e.target.result);
      req.onerror   = e => rej(e.target.error);
    });
    if (row && row.data) return row.data;

    // Žádný IDB záznam – zkus migrovat ze starého localStorage snapshotu
    const lsKey = 'ff_snapshot_' + uid;
    const old = localStorage.getItem(lsKey);
    if (old) {
      const parsed = JSON.parse(old);
      // Zapiš do IDB a smaž z localStorage (jednosměrná migrace)
      const db2 = await _openSnapDB();
      await new Promise((res, rej) => {
        const tx = db2.transaction('snapshots', 'readwrite');
        tx.objectStore('snapshots').put({ uid, data: parsed });
        tx.oncomplete = res;
        tx.onerror    = e => rej(e.target.error);
      });
      try { localStorage.removeItem(lsKey); } catch (_) {}
      return parsed;
    }
    return null;
  } catch (e) {
    // IDB nedostupná (soukromé okno v Safari apod.) → fallback na localStorage
    try {
      const r = localStorage.getItem('ff_snapshot_' + uid);
      return r ? JSON.parse(r) : null;
    } catch (_) { return null; }
  }
}

function updateLocalBadge() {
  // Add local mode badge to sidebar
  const userInfo = document.querySelector('.user-info');
  if(!userInfo) return;
  let badge = document.getElementById('localModeBadge');
  if(!badge) {
    badge = document.createElement('div');
    badge.id = 'localModeBadge';
    badge.style.cssText = 'margin-top:4px';
    userInfo.appendChild(badge);
  }
  badge.innerHTML = '<span class="local-badge">📱 Bez účtu · lokální data</span>';
}

function updateSidebarLocalInfo() {
  if(!_isLocalMode) return;
  // Hide partner features
  const partnerSection = document.getElementById('partnerSection');
  if(partnerSection) partnerSection.style.display = 'none';
}

// Override save() to also save locally when in local mode
const _origSave = window.save; // will be set later

// ══════════════════════════════════════════════════════
//  CONSTANTS & STATE
// ══════════════════════════════════════════════════════
const CZ_M=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
const PAGE_TITLES={cesta:'🌱 Cesta nováčka',pruvodce:'🧭 Průvodce aplikací',prehled:'Dashboard',souhrn:'Souhrn výdajů',transakce:'Transakce',tagy:'🏷️ Tagy',bank:'Bank',predikce:'Predikce',dluhy:'Půjčky',grafy:'Grafy',narozeniny:'Narozeniny a přání',statistiky:'Statistiky',kategorie:'Kategorie',ai:'AI Rádce',rodina:'Rodinný souhrn',sdileni:'Sdílení & Partneři',penezenky:'Peněženky a karty',typy:'Typy plateb',sablony:'Opakované šablony',nastaveni:'Nastavení',oAplikaci:'O aplikaci',projekty:'Projekty',projektDetail:'Projekt',report:'Měsíční report',radar:'Finanční radar',obraz:'Finanční obraz',detektor:'Detektor úspor',simulace:'Simulace života',uctenky:'Analýza účtenek',admin:'🔐 Admin panel',denik:'📖 Deník',poznamky:'📝 Poznámky k výdaji',komunita:'🌍 Komunitní přehled',import:'📥 Import dat',nakup:'🛒 Nákupní seznam',aktiva:'💎 Finanční aktiva',budouci:'🗓️ Budoucí platby',smsimport:'📱 Import z banky',kalendar:'📅 Kalendář',kurzy:'💱 Kurzy měn',pristi:'📅 Příští měsíc',vozidla:'🚗 Vozidla',energie:'📟 Energie a voda',tracker:'📍 Tracker',ucet:'👤 Můj účet'};
const SEASON={0:{mult:.85},1:{mult:1.05},2:{mult:1.0},3:{mult:1.02},4:{mult:1.15},5:{mult:1.1},6:{mult:1.1},7:{mult:1.08},8:{mult:1.05},9:{mult:1.0},10:{mult:1.12},11:{mult:1.35}};

// My own data
let S = {transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],curMonth:new Date().getMonth(),curYear:new Date().getFullYear()};

// ── TODO-014: AI mapování kategorií ──
// Uloženo odděleně v Firebase: users/{uid}/categoryMappings/{keyword}
// Klíč = normalizovaný název obchodníka (lowercase, bez diakritiky)
// Hodnota = {catId, subcat, count, updatedAt}
let _catMappingsCache = null; // null = nenačteno, {} = načteno (i prázdné)

//  S23 (PLAN F1): klíč se počítá jedinou funkcí normName() z helpers.js.
//  Starý klíč nechával v názvu množství („rohlik 43g"), takže se stejná
//  položka rozcházela se sledováním cen. Nový je bez množství („rohlik").
function normalizeMappingKey(name) {
  return (typeof normName === 'function')
    ? normName(name)
    : (name||'').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
        .replace(/[^a-z0-9\s]/g,'').replace(/\s+/g,' ').slice(0,40);
}

//  S24 (v11.20, TODO-311 uzavřeno): čtení STARÉHO klíče (S23, přechodné období)
//  odstraněno. Data se smazala (Milan, jediný uživatel), staré záznamy už neexistují.

async function loadCategoryMappings() {
  if(_catMappingsCache !== null) return _catMappingsCache;
  if(_isLocalMode) {
    try { _catMappingsCache = JSON.parse(localStorage.getItem('ff_catMappings')||'{}'); }
    catch(e) { _catMappingsCache = {}; }
    return _catMappingsCache;
  }
  try {
    const uid = window._currentUser?.uid; if(!uid) return {};
    const idToken = await window._currentUser.getIdToken?.();
    const res = await fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/categoryMappings.json?auth=${idToken}`
    );
    _catMappingsCache = (res.ok ? await res.json() : null) || {};
  } catch(e) { _catMappingsCache = {}; }
  return _catMappingsCache;
}

//  S24 (TODO-312, Mapa položek F3): `zdroj:'uzivatel'` = položku zařadil
//  UŽIVATEL sám (změnil kategorii v editoru nebo v Mapě položek). Jen takový
//  záznam je jeho „volba", která má přednost před komunitní mapou. Záznamy bez
//  zdroje vznikly dřív automaticky při uložení účtenky (i z odhadu).
async function saveCategoryMapping(txName, catId, subcat, zdroj) {
  if(!txName||!catId) return;
  const key = normalizeMappingKey(txName);
  if(!key) return;
  const mapping = {catId, subcat:subcat||'', count:1, updatedAt:Date.now()};
  const puvodni = _catMappingsCache && _catMappingsCache[key];
  // Increment count if exists
  if(puvodni) {
    mapping.count = (puvodni.count||0) + 1;
  }
  //  Jednou uživatelova volba = pořád uživatelova volba (i při dalším uložení).
  if(zdroj === 'uzivatel' || (puvodni && puvodni.zdroj === 'uzivatel' && puvodni.catId === catId)) mapping.zdroj = 'uzivatel';
  if(_catMappingsCache) _catMappingsCache[key] = mapping;

  if(_isLocalMode) {
    try { localStorage.setItem('ff_catMappings', JSON.stringify(_catMappingsCache||{})); } catch(e){}
    return;
  }
  try {
    const uid = window._currentUser?.uid; if(!uid) return;
    const idToken = await window._currentUser.getIdToken?.();
    await fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/categoryMappings/${key}.json?auth=${idToken}`,
      {method:'PUT', body:JSON.stringify(mapping)}
    );
  } catch(e) { console.warn('saveCategoryMapping failed:', e); }
}

function lookupCategoryMapping(txName) {
  if(!_catMappingsCache) return null;
  //  S23 (PLAN F1) jednotný klíč; S24 (v11.20, TODO-311): bez záložního starého klíče.
  const key = normalizeMappingKey(txName);
  return _catMappingsCache[key] || null;
}

//  S24 (TODO-312): „Zrušit moji volbu" v Mapě položek – položka se zase řídí
//  komunitní mapou.
async function deleteCategoryMapping(txName) {
  const klice = [normalizeMappingKey(txName)].filter(Boolean);
  klice.forEach(k => { if(_catMappingsCache) delete _catMappingsCache[k]; });
  if(_isLocalMode) {
    try { localStorage.setItem('ff_catMappings', JSON.stringify(_catMappingsCache||{})); } catch(e){}
    return;
  }
  try {
    const uid = window._currentUser?.uid; if(!uid) return;
    const idToken = await window._currentUser.getIdToken?.();
    await Promise.all(klice.map(k => fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/categoryMappings/${encodeURIComponent(k)}.json?auth=${idToken}`,
      {method:'DELETE'})));
  } catch(e) { console.warn('deleteCategoryMapping failed:', e); }
}
window.deleteCategoryMapping = deleteCategoryMapping;

// ── S24 (TODO-312, PLAN-mapa-produktu F3): KOMUNITNÍ MAPA POLOŽEK ──
//  community/productMap zapisuje jen admin (F2), číst smí každý přihlášený.
//  Appka ji používá jen jako NÁVRH – nikdy nepřepíše uživatelovu volbu.
//  Když se nenačte (offline, pravidla, lokální režim), zůstane {} a appka
//  se chová přesně jako dřív.
let _productMapCache = null;
async function loadProductMap(vynutit) {
  if(_productMapCache !== null && !vynutit) return _productMapCache;
  if(_isLocalMode) { _productMapCache = {}; return _productMapCache; }
  try {
    const idToken = await window._currentUser?.getIdToken?.();
    if(!idToken) return _productMapCache || {};
    const res = await fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/community/productMap.json?auth=${idToken}`
    );
    _productMapCache = (res.ok ? await res.json() : null) || {};
  } catch(e) { _productMapCache = _productMapCache || {}; }
  return _productMapCache;
}
window.loadProductMap = loadProductMap;

//  Klíč mapy vznikl z klíče tagů: nový tvar má mezery (normName), starší
//  podtržítka. Zkusíme oba, ať se najdou i záznamy uložené před F1.
function lookupProductMap(nazev) {
  if(!_productMapCache || !nazev) return null;
  const k = normalizeMappingKey(nazev);
  if(!k) return null;
  return _productMapCache[k] || _productMapCache[k.replace(/ /g,'_')] || null;
}
window.lookupProductMap = lookupProductMap;

// ── S24 (T3): PŘEVOD PODKATEGORIE TAXONOMIE → ROZPOČTOVÁ KATEGORIE ──
//  users/{uid}/taxRozpocet/{podId} = catId. Uživatel neřadí tisíce položek,
//  jen jednou potvrdí podkategorie („Pečivo → Jídlo"). Chybí-li záznam, platí
//  výchozí kategorie z taxonomie. Stejný vzor jako categoryMappings: vlastní
//  uzel mimo S (nemusí se registrovat v diff-write), pravidla kryje kaskáda users/$uid.
let _taxRozpocetCache = null;
const _TAXR_URL = uid => `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/taxRozpocet`;
async function loadTaxRozpocet(vynutit) {
  if(_taxRozpocetCache !== null && !vynutit) return _taxRozpocetCache;
  if(_isLocalMode) {
    try { _taxRozpocetCache = JSON.parse(localStorage.getItem('ff_taxRozpocet')||'{}') || {}; } catch(e) { _taxRozpocetCache = {}; }
    return _taxRozpocetCache;
  }
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if(!uid || !t) return _taxRozpocetCache || {};
    const r = await fetch(`${_TAXR_URL(uid)}.json?auth=${t}`);
    _taxRozpocetCache = (r.ok ? await r.json() : null) || {};
  } catch(e) { _taxRozpocetCache = _taxRozpocetCache || {}; }
  return _taxRozpocetCache;
}
function taxRozpocetUzivatel(podId) { return (_taxRozpocetCache && podId && _taxRozpocetCache[podId]) || ''; }
async function saveTaxRozpocet(podId, catId) {
  if(!/^[a-z0-9-]{1,60}$/.test(String(podId||''))) return;
  _taxRozpocetCache = _taxRozpocetCache || {};
  if(catId) _taxRozpocetCache[podId] = catId; else delete _taxRozpocetCache[podId];
  if(_isLocalMode) { try { localStorage.setItem('ff_taxRozpocet', JSON.stringify(_taxRozpocetCache)); } catch(e){} return; }
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if(!uid || !t) return;
    await fetch(`${_TAXR_URL(uid)}/${podId}.json?auth=${t}`, catId
      ? { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(catId) }
      : { method:'DELETE' });
  } catch(e) { console.warn('saveTaxRozpocet failed:', e); }
}
Object.assign(window, { loadTaxRozpocet, taxRozpocetUzivatel, saveTaxRozpocet });

// Načti mappings po přihlášení
async function initCategoryMappings() {
  _catMappingsCache = null; // reset cache
  await loadCategoryMappings();
  loadProductMap(true);   // S24: na pozadí, nic na ní nečeká
  loadTaxRozpocet(true);  // S24 (T3)
  //  S24: AI zařazení vlastních kategorií do COICOP – až po načtení dat.
  if(typeof coicopAiZkontroluj === 'function') setTimeout(() => coicopAiZkontroluj(true), 5000);
  if(typeof loadTaxonomie === 'function') loadTaxonomie();
}

// Partner data (read-only view)
let partnerData = {}; // uid -> {profile, data}
let viewingUid = null; // null = own data, uid = viewing partner

// Current display state
let curPage = 'prehled';
let curTxType = 'expense';
let selCatId = '';
let selSub = '';
// S14: pod-režim tlačítka „Přesun" v modalu transakce
let _transferMode = 'wallets'; // 'wallets' = mezi peněženkami | 'assets' = do investic & spoření
let _assetCatId = '';          // vybraná transfer-kategorie (Investice, Spoření, Rezerva…) v režimu 'assets'
let _assetSub = '';            // vybraná podkategorie v režimu 'assets'
let _debtSub = '';             // S14 (f4): vybraná podkategorie splátky (kategorie „Splátka")
let customSub = '';
let saveTimeout = null;
let _dbListener = null;
let _partnerListeners = {};

// Vyčisti veškerý stav aplikace (volá se při odhlášení – zabrání úniku dat mezi uživateli)
function resetAppState() {
  try {
    // Odpoj realtime listener vlastních dat
    if (_dbListener && window._currentUser) {
      try { _off(_ref(_db, `users/${window._currentUser.uid}/data`), 'value', _dbListener); } catch(_) {}
    }
    _dbListener = null;
    // Odpoj partner listenery
    Object.keys(_partnerListeners).forEach(uid => {
      try { _off(_ref(_db, `users/${uid}/data`), 'value', _partnerListeners[uid]); } catch(_) {}
    });
    _partnerListeners = {};
    //  S25 (v11.52): odpoj i rozdělené listenery (sekce + transakce). Dřív zůstaly viset
    //  a do chvíle, než se připojily nové, mohly zapsat data předchozího účtu do nového S.
    if (typeof _splitRefs !== 'undefined') {
      _splitRefs.forEach(x => { try { window._offEv ? _offEv(x.ref, x.ev, x.cb) : _off(x.ref, x.ev, x.cb); } catch(_) {} });
      _splitRefs = [];
    }
  } catch(_) {}
  if (typeof _ffJenSnimek !== 'undefined') {
    _ffJenSnimek = false; _ffZeSnimku = false; _ffPripojeno = null; _ffBylOdpojen = false; _ffNutnoSloucit = false; _ffSloucBezi = false;
    if (_ffConn) { try { _off(_ffConn.ref, 'value', _ffConn.cb); } catch(_) {} _ffConn = null; }
    if (_ffOpakTimer) { clearTimeout(_ffOpakTimer); _ffOpakTimer = null; }
    if (_ffSnimekTimer) { clearTimeout(_ffSnimekTimer); _ffSnimekTimer = null; }
    _ffNepotvrzeno.meta.clear(); _ffNepotvrzeno.tx.clear(); _ffSelhani.clear();
  }
  if (typeof _remoteTimer !== 'undefined' && _remoteTimer) { clearTimeout(_remoteTimer); _remoteTimer = null; }
  // Vynuluj veškerý uživatelský stav v paměti
  S = { transactions:[], debts:[], categories:[], bank:{startBalance:0},
        birthdays:[], wishes:[], wallets:[], payTypes:[], sablony:[],
        projects:[], nakupList:[], assets:[], receipts:[],
        curMonth:new Date().getMonth(), curYear:new Date().getFullYear() };
  partnerData = {};
  viewingUid = null;
  // S20 (Krok 0): resetuj i diff signatury. Bez toho by si nově přihlášený
  // uživatel nesl signatury toho předchozího a _shWrite by považoval cizí
  // sekce za „nezměněné" → do jeho výřezu by se nezapsaly.
  if (typeof _dw !== 'undefined') _dw = { ready:false, metaSig:{}, txSig:null };
  if (typeof _sh !== 'undefined') _sh = { ready:false, metaSig:{}, txSig:null, sumSig:'', mode:null };
  if (typeof saveTimeout !== 'undefined' && saveTimeout) { clearTimeout(saveTimeout); saveTimeout = null; }
  if (typeof _premiumStatus !== 'undefined') _premiumStatus = null;
  if (typeof _pin !== 'undefined') _pin = null;
  window._userProfile = null;
}
window.resetAppState = resetAppState;

// ══════════════════════════════════════════════════════
//  FIREBASE INIT
// ══════════════════════════════════════════════════════
window.onUserSignedIn = async function(user) {
  //  v13.03 (audit A2): je-li na zařízení PIN, obsah se zakryje hned – data nesmí být vidět ani chvíli před PINem
  try { if (localStorage.getItem('ff_pin_hash') && typeof ffPinZamkni === 'function') ffPinZamkni(); } catch (e) {}
  // FIX (S13): tvrdý reset stavu na začátku – nový/přepnutý uživatel nikdy nezdědí data předchozího.
  // (Pokud běží migrace z lokálního režimu, ta si S nastaví hned vzápětí.)
  if(!window._pendingMigration && typeof resetAppState === 'function') resetAppState();
  window._currentUser = user;
  // If migrating from local mode – use local data
  if(window._pendingMigration) {
    S = Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[],nakupList:[],assets:[]}, window._pendingMigration);
      sanitizeUserData(S); // S16.5 (P0-1)
    S.curMonth = new Date().getMonth();
    S.curYear = new Date().getFullYear();
    window._pendingMigration = null;
    _isLocalMode = false;
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    // Save migrated data to Firebase
    await saveToFirebase();
  }
  _isLocalMode = false;
  setSyncStatus('syncing');
  // Sentry – nastav uživatele bezpečně (Sentry je async, nemusí být ještě načten)
  setTimeout(function() {
    if (typeof Sentry !== 'undefined' && typeof Sentry.setUser === 'function') {
      Sentry.setUser({ id: user.uid });   // v13.03 (audit A6): bez e-mailu – zásady soukromí slibují, že Sentry e-mail nedostane
    }
  }, 3000);
  updateSidebarUser(user);
  
  // Load user profile (custom display name)
  await loadUserProfile(user);
  trackActivity(user);   // v9.85 (TODO-213) – bez await, start appky nesmí čekat

  // Load own data from Firebase (Session 11: offline-aware + lokální snapshot)
  const userRef = _ref(_db, `users/${user.uid}/data`);

  let snap = null, getErr = false;
  if (navigator.onLine) {
    try { snap = await _get(userRef); }
    catch (e) { getErr = true; }
  }

  if (!navigator.onLine || getErr) {
    // OFFLINE / síťová chyba → nahydratuj z posledního lokálního snapshotu
    const local = await loadSnapshot();
    if (local) {
      S = Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[],nakupList:[],assets:[]}, local);
      sanitizeUserData(S); // S16.5 (P0-1)
      S.curMonth = new Date().getMonth();
      S.curYear = new Date().getFullYear();
      //  S25 (v11.52): snímek nese i ZÁKLAD (podpisy posledního stavu serveru). Díky němu se
      //  pozná, co se změnilo tady (offline nebo neodeslané před zavřením), a po připojení se
      //  to sloučí se serverem a odešle – dřív to příchozí data přepsala.
      const zakl = S._zaklad; delete S._zaklad; delete S._savedAt;
      if (zakl && zakl.meta && Array.isArray(zakl.tx)) {
        _dw.metaSig = zakl.meta; _dw.txSig = new Map(zakl.tx); _dw.ready = true;
        S.schemaV = 2; _ffZeSnimku = true; _ffNutnoSloucit = true;
      }
      if (!navigator.onLine && typeof showToast === 'function') showToast('📴 Offline – zobrazena poslední uložená data');
    }
    _ffJenSnimek = true;
    // Bez snapshotu necháme prázdné defaults; onValue listener data dorovná po připojení.
  } else if (!snap.exists()) {
    // First time - seed default data
    seedData();
    await saveToFirebase();
    // TODO-234: jediný bezpečný signál "opravdu nový uživatel" – stejná podmínka,
    // která už spouští seedData(). ensureBaseData() (FIX-264) běží i pro existující
    // účty, takže na ní onboarding stavět NELZE (SKILL 31).
    window._isNewSignup = true;
  } else {
    S = Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[],nakupList:[],assets:[]}, snap.val());
      sanitizeUserData(S); // S16.5 (P0-1)
    if(!S.birthdays) S.birthdays=[];
    if(!S.wishes) S.wishes=[];
    if(!S.bank) S.bank={startBalance:0};
    S.curMonth = new Date().getMonth();
    S.curYear = new Date().getFullYear();
    //  S25 (v11.52): S = přesně to, co je na serveru → hned podepsat. Jinak první uložení
    //  (doplnění základních dat) šlo PLNÝM zápisem celého uzlu a přepsalo i to, co mezi
    //  načtením a zápisem přibylo, plus klíče mimo _DW_META.
    if (S.schemaV === 2 && typeof _dwSeed === 'function') _dwSeed();
    saveSnapshot(); // ulož čerstvý snapshot pro offline
  }

  // Real-time listener for own data
  // v9.46 (TODO-177, ADR-062 fáze 2): rozdělené čtení – viz _attachOwnListeners()
  // FIX-264: doplň, co chybí – ať už uzel /data existoval, nebo ne
  try {
    const _dop = ensureBaseData();
    if(_dop.length){
      console.warn('[FIX-264] doplněna základní data:', _dop.join(', '));
      await saveToFirebase();
    }
  } catch(e){ console.warn('[FIX-264] doplnění základních dat selhalo', e); }

  _attachOwnListeners(userRef, user.uid, snap && snap.exists && snap.exists() ? snap.val() : null);

  // Load partners who have shared with me (offline-safe)
  try { await loadPartners(user); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}

  // Load premium status (offline-safe)
  try { await loadPremiumStatus(user.uid); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}

  // Load settings (offline-safe)
  try { await loadSettings(user.uid); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}
  // TODO-234: onboarding krok 1 – jen pro čerstvý seed, viz maybeShowOnboarding()
  try { if (typeof maybeShowOnboarding === 'function') maybeShowOnboarding(!!window._isNewSignup); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}

  // TODO-014: Načti AI mapování kategorií
  initCategoryMappings();

  // Process auto templates
  processAutoSablony();
  // S25: měsíční report e-mailem – za minulý měsíc od 4. dne (report-mesicni.js)
  try { if (typeof mesReportAuto === 'function') setTimeout(mesReportAuto, 8000); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}

  setSyncStatus('ok');
  updateMLabel();
  checkAdminNav();
  trackFirstTx(user);   // v9.85 (TODO-213) – aktivace, zapíše se jednou; data už jsou v S
  backupMaybeDaily();   // v9.87 (TODO-208) – denní záloha, bez await

  // PIN ochrana - zkontroluj po přihlášení (Session 11: loadPin je async – Firebase sync)
  if (typeof loadPin === 'function') await loadPin();
  if (typeof _pin !== 'undefined' && _pin) {
    //  v13.03 (audit A2): PIN hned (dřív po 800 ms – data byla vidět), obsah pod ním zakrytý
    if (typeof openPinVerify === 'function') openPinVerify();
  } else if (typeof ffPinOdemkni === 'function') ffPinOdemkni();   // PIN mezitím zrušený na jiném zařízení
  //  S24 (v11.10, Milan: „Dashboard po prvním načtení ukazuje 0, po proklikání 202"):
  //  nastavení (_settings.hasDebts) a premium se načtou až PO prvním vykreslení
  //  z listeneru. Anti-flicker podpis dat (_dataSig) se jimi nezmění, takže
  //  obyčejný renderPage() tady skončil hned na začátku a skóre zůstalo
  //  spočítané bez „nemám dluh" (pokrytí 40 % → „Zatím nemám dost dat").
  if (typeof forceRender === 'function') forceRender(); else renderPage();
  // Ulož affiliate ref pokud existuje
  if(window._pendingAffiliateRef) {
    try {
      await _set(_ref(_db, `affiliate/${Date.now()}`), {
        ref: window._pendingAffiliateRef,
        type: 'register',
        uid: user.uid,
        date: (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)),
        timestamp: Date.now()
      });
    } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'app:start');}
    window._pendingAffiliateRef = null;
  }
};

async function loadUserProfile(user) {
  const profileRef = _ref(_db, `users/${user.uid}/profile`);
  let snap = null;
  if (navigator.onLine) { try { snap = await _get(profileRef); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:loadUserProfile');} }
  if (snap && snap.exists()) {
    window._userProfile = snap.val();
  } else if (navigator.onLine && snap) {
    //  v12.60 (bezpečnostní kontrola B7): do profilu se jako jméno nezapisuje celý e-mail, jen část před zavináčem
    window._userProfile = {displayName: user.displayName || String(user.email || '').split('@')[0] || 'Uživatel', photoURL: user.photoURL || null};
    try { await _set(profileRef, window._userProfile); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:loadUserProfile');}
  } else {
    // offline – použij údaje z přihlášeného uživatele (auth session přežívá offline)
    window._userProfile = window._userProfile || {displayName: user.displayName || String(user.email || '').split('@')[0] || 'Uživatel', photoURL: user.photoURL || null};
  }
  updateSidebarUser(user);
}

// ══════════════════════════════════════════════════════
//  EVIDENCE AKTIVITY (TODO-213, v9.85)
//  Do S19 se „poslední aktivita" v admin panelu brala z premium.createdAt, tedy
//  z DATA REGISTRACE – u denně aktivního uživatele proto ukazovala měsíce starý
//  údaj a složka čerstvosti ve skóre byla vždy 0/40.
//
//  Uzel: users/{uid}/activity   (NE profile – ten má .read pro každého přihlášeného
//  kvůli sdílení jména a fotky partnerům; aktivita tam nepatří. Pod users/$uid
//  čte jen vlastník a admin, zápis kaskáduje – Firebase pravidla se nemění.)
//
//  Rozsah je schválně minimální: žádná IP, poloha ani otisk zařízení – to by
//  vyžadovalo souhlas dle GDPR. Tohle je provoz služby.
//    last    – čas posledního použití
//    visits  – počet spuštění celkem
//    d/{YYYY-MM-DD} – značka aktivního dne (z ní se dopočítá 30/90 dní i série)
//    ver     – verze aplikace při posledním použití (kdo visí na staré cache)
//    pwa     – true = spuštěno jako nainstalovaná aplikace, ne v prohlížeči
//    firstTx – čas první transakce (aktivace: jak dlouho trvalo od registrace)
// ══════════════════════════════════════════════════════
const ACTIVITY_THROTTLE_MS = 3600000;   // zapiš nejvýš 1× za hodinu

async function trackActivity(user) {
  if (!user || !user.uid || _isLocalMode) return;
  if (typeof viewingUid !== 'undefined' && viewingUid) return;   // prohlížím partnera, ne sebe
  if (!navigator.onLine) return;
  const now = Date.now();
  const key = 'ff_act_' + user.uid;
  try {
    const lastLocal = parseInt(localStorage.getItem(key) || '0');
    if (now - lastLocal < ACTIVITY_THROTTLE_MS) return;
    localStorage.setItem(key, String(now));
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackActivity'); /* privátní režim – zapiš, ale bez škrcení */ }

  const d = new Date(now);
  const den = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let ver = '';
  try { ver = (document.title.match(/v[\d.]+/) || [''])[0]; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackActivity');}
  let pwa = false;
  try { pwa = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackActivity');}

  // Vlastní try/catch – evidence aktivity nesmí nikdy shodit start aplikace (SKILL 13)
  try {
    const aRef = _ref(_db, `users/${user.uid}/activity`);
    let cur = null;
    try { const sn = await _get(aRef); cur = sn && sn.exists() ? sn.val() : null; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackActivity');}
    const upd = { last: now, ver, pwa };
    //  v13.07 (Milan: „u uživatelů se v admin panelu nezobrazují e-maily“): profil e-mail od v12.60 (B7)
    //  nemá – čtou ho partneři a domácnost. activity čte jen majitel a admin (users/$uid .read),
    //  takže adresa přihlášeného účtu se ukládá sem. Jen pro Uživatele a Audit plateb v admin panelu.
    if (user.email && (!cur || cur.email !== user.email)) upd.email = String(user.email).slice(0, 200);
    upd['d/' + den] = 1;
    upd.visits = ((cur && cur.visits) || 0) + 1;
    if (!cur || !cur.firstSeen) upd.firstSeen = now;
    await _update(aRef, upd);
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackActivity'); /* tiše – jen telemetrie */ }
}

// Čas první transakce = aktivace. Zapisuje se JEN JEDNOU.
async function trackFirstTx(user) {
  if (!user || !user.uid || _isLocalMode || !navigator.onLine) return;
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  if (!(S.transactions || []).length) return;
  try {
    if (localStorage.getItem('ff_firsttx_' + user.uid)) return;
  } catch (e) {}
  try {
    const aRef = _ref(_db, `users/${user.uid}/activity`);
    const sn = await _get(aRef);
    const cur = sn && sn.exists() ? sn.val() : null;
    if (cur && cur.firstTx) { try { localStorage.setItem('ff_firsttx_' + user.uid, '1'); } catch (e) {} return; }
    const first = (S.transactions || []).reduce((a, t) => {
      const ts = new Date(t.date || 0).getTime();
      return (isFinite(ts) && ts > 0 && (a === 0 || ts < a)) ? ts : a;
    }, 0);
    if (!first) return;
    await _update(aRef, { firstTx: first });
    try { localStorage.setItem('ff_firsttx_' + user.uid, '1'); } catch (e) {}
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:trackFirstTx');}
}

// ══════════════════════════════════════════════════════
//  AUTOMATICKÁ ZÁLOHA DAT (TODO-208, v9.87)
//  Aplikace dosud neměla ŽÁDNOU automatickou zálohu – jen jednorázový snímek
//  dataBackupV1 před migrací ADR-062 a ruční JSON export, který si uživatel musí
//  vzpomenout stáhnout. U appky s platícími zákazníky to bylo reálné riziko:
//  omylem smazaná data, rozbitá synchronizace nebo chybný import = nevratná ztráta.
//
//  Uzel: users/{uid}/backups/{YYYY-MM-DD}
//    Leží MIMO users/{uid}/data schválně – uzel `data` má rozšířené .read pro
//    partnera, zálohy jsou jen vlastníka (a admina). Zápis kaskáduje z users/$uid,
//    takže FIREBASE PRAVIDLA SE NEMĚNÍ.
//
//  Snímek se ukládá jako JEDEN JSON řetězec, ne jako strom:
//    • zápis i obnova jsou atomické (nehrozí půl obnovené zálohy)
//    • RTDB si u stromu účtuje režii za každý klíč – u 5 000 transakcí je to rozdíl
//    • diff-write si nesplete zálohu s živými daty
// ══════════════════════════════════════════════════════
const BACKUP_KEEP = 5;                  // kolik denních záloh držet
const BACKUP_MAX_BYTES = 6 * 1024 * 1024;   // nad tuhle velikost zálohu raději přeskoč

function _backupDayKey(ts) {
  const d = new Date(ts || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Data k zálohování = totéž, co drží S (bez běhových příznaků).
function _backupPayload() {
  const D = getData();
  const out = {};
  Object.keys(D || {}).forEach(k => { if (k.charAt(0) !== '_') out[k] = D[k]; });
  return out;
}

// Vytvoří zálohu. force=true → ruční z Nastavení (přepíše dnešní).
async function backupRun(force) {
  const user = window._currentUser;
  if (!user || !user.uid || _isLocalMode) return { ok: false, err: 'Zálohy fungují jen u přihlášeného účtu.' };
  if (typeof viewingUid !== 'undefined' && viewingUid) return { ok: false, err: 'Nelze zálohovat cizí data.' };
  if (!navigator.onLine) return { ok: false, err: 'Zálohu nelze vytvořit offline.' };

  const key = _backupDayKey();
  if (!force) {
    try { if (localStorage.getItem('ff_backup_' + user.uid) === key) return { ok: false, skipped: true }; } catch (e) {}
  }

  let json;
  try { json = JSON.stringify(_backupPayload()); }
  catch (e) { return { ok: false, err: 'Data se nepodařilo serializovat.' }; }

  const bytes = json.length * 2;   // UTF-16 v paměti, hrubý odhad
  if (bytes > BACKUP_MAX_BYTES) {
    return { ok: false, err: `Data jsou příliš velká (${Math.round(bytes / 1048576)} MB). Použij ruční JSON export.` };
  }

  try {
    const bRef = _ref(_db, `users/${user.uid}/backups`);
    await _update(bRef, { [key]: { at: Date.now(), bytes, ver: (document.title.match(/v[\d.]+/) || [''])[0], json } });
    try { localStorage.setItem('ff_backup_' + user.uid, key); } catch (e) {}
    await backupRotate();
    return { ok: true, key, bytes };
  } catch (e) {
    return { ok: false, err: 'Zápis zálohy selhal: ' + (e && e.message ? e.message : e) };
  }
}

// Smaže nejstarší zálohy nad limit. Čte JEN klíče (shallow), ne obsah –
// stažení pěti snímků jen kvůli rotaci by bylo zbytečně drahé.
async function backupRotate() {
  const user = window._currentUser;
  if (!user || !user.uid) return;
  try {
    const snap = await _get(_ref(_db, `users/${user.uid}/backups`));
    if (!snap || !snap.exists()) return;
    const keys = Object.keys(snap.val() || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    if (keys.length <= BACKUP_KEEP) return;
    const del = {};
    keys.slice(0, keys.length - BACKUP_KEEP).forEach(k => { del[k] = null; });
    await _update(_ref(_db, `users/${user.uid}/backups`), del);
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:backupRotate'); /* rotace není kritická */ }
}

// Seznam záloh BEZ obsahu – ať se kvůli výpisu netahají megabajty.
async function backupList() {
  const user = window._currentUser;
  if (!user || !user.uid || _isLocalMode) return [];
  try {
    const snap = await _get(_ref(_db, `users/${user.uid}/backups`));
    if (!snap || !snap.exists()) return [];
    const v = snap.val() || {};
    return Object.keys(v).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .map(k => ({ key: k, at: v[k] && v[k].at || 0, bytes: v[k] && v[k].bytes || 0, ver: v[k] && v[k].ver || '' }))
      .sort((a, b) => b.key.localeCompare(a.key));
  } catch (e) { return []; }
}

// Obnova. PŘED přepsáním vždy uloží snímek současného stavu pod klíč
// „pred-obnovou" – kdyby uživatel obnovil omylem, není to jednosměrka.
async function backupRestore(key) {
  const user = window._currentUser;
  if (!user || !user.uid || _isLocalMode) return { ok: false, err: 'Obnova funguje jen u přihlášeného účtu.' };
  if (typeof viewingUid !== 'undefined' && viewingUid) return { ok: false, err: 'Nelze obnovovat cizí data.' };
  try {
    const snap = await _get(_ref(_db, `users/${user.uid}/backups/${key}`));
    if (!snap || !snap.exists()) return { ok: false, err: 'Záloha nenalezena.' };
    const rec = snap.val();
    return await _backupObnovZJson(rec.json);
  } catch (e) {
    return { ok: false, err: 'Obnova selhala: ' + (e && e.message ? e.message : e) };
  }
}

//  v12.91 (Milan – review účet pro Google Play): obnova ze SOUBORU (.json staženého přes
//  „📥 Stáhnout jako soubor" nebo připravených ukázkových dat). Stejná cesta jako obnova
//  z cloudu: pojistka „před obnovou", přepsání všech dat, plný zápis.
async function backupRestoreSoubor(file) {
  const user = window._currentUser;
  if (!user || !user.uid || _isLocalMode) return { ok: false, err: 'Obnova funguje jen u přihlášeného účtu.' };
  if (typeof viewingUid !== 'undefined' && viewingUid) return { ok: false, err: 'Nelze obnovovat cizí data.' };
  if (!file) return { ok: false, err: 'Nevybral jsi soubor.' };
  try {
    const text = await (file.text ? file.text() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); }));
    return await _backupObnovZJson(text);
  } catch (e) {
    return { ok: false, err: 'Soubor se nepodařilo přečíst: ' + (e && e.message ? e.message : e) };
  }
}

async function _backupObnovZJson(json) {
  const user = window._currentUser;
  try {
    let parsed;
    try { parsed = JSON.parse(json); } catch (e) { return { ok: false, err: 'Záloha je poškozená, nelze ji přečíst.' }; }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
      return { ok: false, err: 'Záloha nemá očekávaný tvar (chybí transakce).' };
    }
    // pojistka proti omylu
    try {
      const cur = JSON.stringify(_backupPayload());
      await _update(_ref(_db, `users/${user.uid}/backups`),
        { 'pred-obnovou': { at: Date.now(), bytes: cur.length * 2, ver: 'auto', json: cur } });
    } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:_backupObnovZJson'); /* pojistka selhala, obnovu ale neblokuj */ }

    const _mes = S.curMonth, _rok = S.curYear;
    S = Object.assign({ transactions: [], debts: [], categories: [], bank: { startBalance: 0 },
                        birthdays: [], wishes: [], wallets: [], payTypes: [], sablony: [],
                        projects: [], nakupList: [], assets: [] }, parsed);
    //  v12.91: soubor bez zvoleného měsíce (ukázková data) → zůstane měsíc, který máš otevřený
    if (typeof S.curMonth !== 'number') S.curMonth = (typeof _mes === 'number') ? _mes : new Date().getMonth();
    if (typeof S.curYear !== 'number') S.curYear = (typeof _rok === 'number') ? _rok : new Date().getFullYear();
    if (typeof sanitizeUserData === 'function') sanitizeUserData(S);
    // ⚠️ NESTAČÍ vynulovat podpisy diff-write: transakce, které v záloze NEJSOU,
    //    by v databázi zůstaly (mazání se odvozuje z předchozích podpisů) a při
    //    dalším načtení by se vrátily. `ready=false` vynutí PLNÝ zápis přes _set(),
    //    který celý uzel nahradí – tedy přesně obnovu, ne sloučení.
    //  S25 (v11.52): dřív `_dw.ready = false` – jenže to listener chápe jako „ještě nemám data
    //    ze serveru“ a příchozí změnu by vzal přes obnovená data. Plný zápis se teď vynutí
    //    zvlášť; podpisy zůstanou, takže obnovené sekce se tváří jako rozpracované a počkají.
    _dw.vynutPlny = true;
    save();
    return { ok: true, n: (parsed.transactions || []).length };
  } catch (e) {
    return { ok: false, err: 'Obnova selhala: ' + (e && e.message ? e.message : e) };
  }
}

// Denní automatická záloha – volá se po načtení dat, bez await.
function backupMaybeDaily() {
  try {
    if (!(S.transactions || []).length) return;   // prázdný účet nemá co zálohovat
    backupRun(false);
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'app:backupMaybeDaily');}
}

async function loadPartners(user) {
  // Get list of users who have added this user as a partner
  const partnersRef = _ref(_db, `users/${user.uid}/partners`);
  const snap = await _get(partnersRef);
  if(!snap.exists()) {
    _myGrants.clear();
    // FIX-319: prázdný seznam partnerů ještě neznamená, že nemám domácnost –
    //   pokračujeme dál, členy skupiny doplní blok níž.
    try {
      const hid0 = (await _get(_ref(_db, `users/${user.uid}/householdId`))).val();
      if (!hid0) { renderPartnerSection([]); return; }
    } catch(e) { renderPartnerSection([]); return; }
  }
  const partnerUids = snap.exists() ? Object.keys(snap.val()) : [];
  _cekajiciPartneri.length = 0;   // FIX-316: kdo mě ještě nepřidal zpět
  _bezVyrezu.length = 0;          // FIX-318

  // FIX-319: ke jmenovitým partnerům přibývají členové DOMÁCNOSTI. Ty si nikdo
  //   nepřidával ručně – stačí, že jsme ve stejné skupině. Právě tím odpadá
  //   nutnost, aby se každý párovat s každým.
  try {
    const hid = (await _get(_ref(_db, `users/${user.uid}/householdId`))).val();
    if (hid) {
      const cleni = await _get(_ref(_db, `households/${hid}/members`));
      if (cleni.exists()) {
        Object.keys(cleni.val()).forEach(u => {
          if (u !== user.uid && !partnerUids.includes(u)) partnerUids.push(u);
        });
      }
    }
  } catch(e) { console.info('[domácnost] členy se nepodařilo načíst:', e?.message); }
  // FIX-311: tenhle uzel znamená „kdo smí číst mě" – proto z něj plní `_myGrants`,
  //   podle kterých se rozhoduje, jestli má vzniknout výdejní okénko `shared`.
  //   a od FIX-319 i členy domácnosti – ti mě smí číst taky, takže výřez
  //   musí vzniknout i pro ně.
  _myGrants.clear(); partnerUids.forEach(u=>_myGrants.add(u));
  // Když už někomu přístup udělený je, výřez musí existovat hned po přihlášení,
  //   ne až po prvním uložení dat. Side-write ve vlastním try/catch.
  try { if(typeof _shWrite==='function') await _shWrite(user.uid); }
  catch(e){ console.warn('[shared] výřez při startu:', e?.message); }
  const loaded = [];
  
  for(const uid of partnerUids) {
    try {
      // S20 (Krok 0): partneři čtou VÝDEJNÍ OKÉNKO users/{uid}/shared, ne úložiště.
      // FÁZE 1 nasazení: partner, který se od updatu ještě ani jednou neuložil,
      // shared zatím nemá – dokud pravidla povolují obojí, spadneme na /data,
      // aby nikomu nezmizel partner z appky. Tenhle fallback se odstraní ve
      // FÁZI 2 spolu s partnerským přístupem k /data (viz PLAN-oprava-sdileni.md).
      let src = 'shared';
      let [dataSnap, profileSnap] = await Promise.all([
        _get(_ref(_db, `users/${uid}/shared`)),
        _get(_ref(_db, `users/${uid}/profile`))
      ]);
      // FÁZE 2 (S21, FIX-318): ZÁLOŽNÍ ČTENÍ /data ZRUŠENO.
      //   Fáze 1 dovolila spadnout na nefiltrované `users/{uid}/data`, dokud
      //   výřezy nevzniknou. Jenže přesně v tom stavu `shareSettings` nedělaly
      //   NIC – partner viděl i sekce, které měl protějšek vypnuté, včetně
      //   uzlů bez přepínače (deník, Životní mapa; viz FIX-317). Berlička
      //   je pryč a s ní i právo partnerů číst /data v pravidlech.
      //   Kdo výřez nemá, prostě není vidět – dokud se jednou nepřihlásí.
      if(!dataSnap.exists()){
        console.info(`[sdílení] ${uid.slice(0,8)}… ještě nemá výdejní okénko – uvidím ho, až se přihlásí.`);
        _bezVyrezu.push(uid);
      }
      if(dataSnap.exists()) {
        partnerData[uid] = {
          data: sanitizeUserData(dataSnap.val()), // S16.5 (P0-1): partnerova data = hlavní XSS vektor
          profile: profileSnap.exists() ? profileSnap.val() : {displayName: 'Partner', photoURL: null}
        };
        loaded.push(uid);
        // Live listener na tom uzlu, ze kterého se úspěšně načetlo
        const pRef = _ref(_db, `users/${uid}/${src}`);
        if(_partnerListeners[uid]) _off(pRef, 'value', _partnerListeners[uid]);
        _partnerListeners[uid] = _onValue(pRef, (s) => {
          if(s.exists()) {
            partnerData[uid].data = sanitizeUserData(s.val());
            if(viewingUid === uid) {
              if(typeof renderPageDebounced === 'function') renderPageDebounced();
              else renderPage();
            }
            if(curPage === 'rodina') renderFamilySummary();
          }
        });
      }
    } catch(e) {
      // FIX-316 (S21): „Permission denied" tady NENÍ chyba appky, ale normální
      //   stav: druhá strana mě zatím nepřidala, takže její data číst nesmím.
      //   Vypisovat to jako Error mátlo při ladění – vypadalo to, že je rozbité
      //   sdílení, přitom chybělo jen protějškovo potvrzení.
      const odepreno = /permission/i.test(e?.message || '');
      if (odepreno) {
        _cekajiciPartneri.push(uid);
        console.info(`[sdílení] ${uid.slice(0,8)}… mě zatím nepřidal, jeho data proto nevidím.`);
      } else {
        console.warn('[sdílení] partnera se nepodařilo načíst:', uid.slice(0,8)+'…', e?.message || e);
      }
    }
  }
  renderPartnerSection(loaded);
}

// ══════════════════════════════════════════════════════════════════════
//  FIX-320 (S21, Milan): PŘEPÍNÁNÍ PROFILŮ ZRUŠENO
//  „Přepnout pohled\" nahradilo VŠECHNA data v appce partnerovými – celý
//  program se překreslil jeho čísly. I když jen pro čtení, znamenalo to
//  procházet cizí finance stránku po stránce jako svoje. Milan to označil
//  za nepřípustné a má pravdu: sdílení má dát domácnosti společný obraz,
//  ne umožnit prohlídku cizího účtu.
//
//  Sekce se mění na PŘEHLED ČLENŮ – kdo je v domácnosti a jestli jeho data
//  dorazila. Společná čísla patří do Rodinného souhrnu, kde jsou vedle sebe
//  a označená, čí jsou.
//
//  `viewingUid` zůstává v kódu jako konstantní null: visí na něm desítky
//  ochranných podmínek (zákaz zápisu, záloh, obnovy nad cizími daty) a
//  vytrhávat je po jedné by bylo riskantnější než je nechat platit navždy.
// ══════════════════════════════════════════════════════════════════════
function renderPartnerSection(partnerUids) {
  const sec = document.getElementById('partnerSection');
  const btns = document.getElementById('partnerBtns');
  if(!sec || !btns) return;
  if(!partnerUids.length) { sec.style.display='none'; return; }
  sec.style.display = 'block';
  const me = window._currentUser;
  const myName = escHtml(window._userProfile?.displayName || me?.displayName || 'Já');
  //  v13.14 (audit A5): jméno, emoji-avatar a fotku člena domácnosti si píše každý do svého profilu –
  //  v menu se vykreslovaly bez ošetření každému členovi. Teď escHtml a fotka jen https:// (ffFotoUrl).
  const avatar = (prof, user) => { const f = ffFotoUrl(prof?.photoURL || user?.photoURL);
    return prof?.avatar ? escHtml(String(prof.avatar).slice(0, 8))
      : f ? `<img src="${f}" style="width:24px;height:24px;border-radius:50%">` : '👤'; };

  // FIX-321 (S21): admin se musí umět vrátit ZPÁTKY. Ve v10.42 jsem dlaždice
  //   udělal neklikací pro všechny – jenže adminský náhled tím ztratil cestu
  //   zpět k vlastním datům a mezi uživateli. Klikací jsou proto pro admina,
  //   běžnému uživateli zůstávají jen jako přehled členů.
  const jsemAdmin = (typeof isAdmin === 'function' && isAdmin());
  const klik = (akce) => jsemAdmin ? ` onclick="${akce}" style="cursor:pointer"` : ' style="cursor:default"';

  let html = `<div class="partner-btn ${viewingUid===null?'active-user':''}"${klik('switchToOwnData()')}>
    <div class="partner-avatar">${avatar(window._userProfile, me)}</div>
    <span class="partner-pname">${myName}</span>
    <span class="partner-badge badge-me">${jsemAdmin && viewingUid!==null ? '← zpět' : 'Já'}</span>
  </div>`;

  for(const uid of partnerUids) {
    const p = partnerData[uid];
    const name = escHtml(p?.profile?.displayName || 'Člen domácnosti');
    // Data buď dorazila, nebo ne – to je jediná informace, kterou tu potřebuje.
    const mam = !!(p && p.data);
    html += `<div class="partner-btn ${viewingUid===uid?'active-partner':''}"${klik(`adminViewAs('${ffJsArg(uid)}')`)} title="${mam?'Data dorazila':'Zatím bez dat'}">
      <div class="partner-avatar">${avatar(p?.profile, null)}</div>
      <span class="partner-pname">${name}</span>
      <span class="partner-badge badge-view">${viewingUid===uid?'Prohlíží':(mam?'✓':'…')}</span>
    </div>`;
  }
  html += `<div style="font-size:.7rem;color:#a8aec8;margin-top:8px;line-height:1.5">
    ${jsemAdmin ? 'Klikni na jméno pro náhled dat (jen pro čtení). ' : ''}Společná čísla najdeš v <a href="#" onclick="showPage('rodina');return false" style="color:#7dd34f;font-weight:700">Rodinném souhrnu</a>.</div>`;
  btns.innerHTML = html;
}

// FIX-320: Přepnutí pohledu zůstává, ale UŽ JEN PRO ADMINA. Milan ho potřebuje,
//   aby mohl nezávazně nahlédnout do profilu uživatele při řešení problému –
//   to je jiná role než „člen domácnosti", a stojí na jeho UID, ne na sdílení.
//   Běžný uživatel se sem nedostane: v Sdílení ani v Rodinném souhrnu už na to
//   není žádné tlačítko.
function adminViewAs(uid) {
  // Ověření přes isAdmin() z admin.js – seznam adminských UID má jen jedno
  //   místo (SKILL 17). Když admin.js není načtený, není ani admin.
  if (!(typeof isAdmin === 'function' && isAdmin())) {
    console.warn('[pohled] přepnutí profilu je vyhrazené adminovi');
    return false;
  }
  viewingUid = uid;
  // Null-safe (mobil může mít některé prvky jinde/skryté – nesmí to shodit přepnutí dat)
  const _vb = document.getElementById('viewingBanner'); if(_vb) _vb.classList.add('show');
  const _rn = document.getElementById('readonlyNotice'); if(_rn) _rn.classList.add('show');
  const name = partnerData[uid]?.profile?.displayName || uid.slice(0,8);
  const _vc = document.getElementById('viewingChip'); if(_vc){ _vc.textContent = `👁 ${name}`; _vc.classList.add('show'); }
  const _fab = document.getElementById('mainFab'); if(_fab) _fab.style.display = 'none';
  try { if (typeof closeSidebar === 'function') closeSidebar(); } catch(_) { if(typeof ffChyba==='function')ffChyba(_,'app:adminViewAs');}
  try { renderPartnerSection(Object.keys(partnerData)); } catch(_) { if(typeof ffChyba==='function')ffChyba(_,'app:adminViewAs');}
  renderPage();
  updateReadonlyUI();
  if (typeof showToast === 'function') showToast(`👁 Prohlížíš data: ${name}`);
  return true;
}
window.adminViewAs = adminViewAs;

// Ponecháno kvůli starým odkazům (uložená stránka v mezipaměti, staré tlačítko).
// Běžnému uživateli místo přepnutí profilu ukáže, kam společná čísla patří.
function switchToPartner(uid) {
  if (typeof isAdmin === 'function' && isAdmin()) return adminViewAs(uid);
  if (typeof showToast === 'function') showToast('Společná čísla najdeš v Rodinném souhrnu');
  if (typeof showPage === 'function') showPage('rodina');
}

function switchToOwnData() {
  viewingUid = null;
  document.getElementById('viewingBanner').classList.remove('show');
  document.getElementById('readonlyNotice').classList.remove('show');
  document.getElementById('viewingChip').classList.remove('show');
  document.getElementById('mainFab').style.display = 'flex';
  renderPartnerSection(Object.keys(partnerData));
  renderPage();
  updateReadonlyUI();
}

function updateReadonlyUI() {
  const ro = viewingUid !== null;
  // Hide add buttons when viewing partner
  ['addBdayBtn','addWishBtn','addCatBtn'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.style.display = ro ? 'none' : '';
  });
  const debtBtns = document.getElementById('debtBtns');
  if(debtBtns) debtBtns.style.display = ro ? 'none' : '';
}

// Get current data (own or partner)
function getData() {
  if(viewingUid && partnerData[viewingUid]) {
    const d = partnerData[viewingUid].data;
    return Object.assign({transactions:[],debts:[],categories:[],bank:{startBalance:0},birthdays:[],wishes:[],wallets:[],payTypes:[],sablony:[],projects:[],nakupList:[],assets:[]}, d);
  }
  return S;
}

// ══════════════════════════════════════════════════════
//  v9.46 (TODO-177, ADR-062 fáze 2): ČTENÍ PO ČÁSTECH
//
//  PROBLÉM: zápis už byl diff (fáze 1, S17) – přidání transakce poslalo ~1 KB.
//  Ale čtení viselo na onValue nad CELÝM uzlem users/{uid}/data, takže server
//  po každé změně poslal zpátky celou databázi (~1,5 MB s pár lety historie),
//  a to i partnerovi. Úspora na zápisu se tím v provozu z velké části mazala.
//
//  ŘEŠENÍ: nelze poslouchat 'data' a vynechat z něj transakce – Firebase
//  synchronizuje celý podstrom pod listenerem. Proto:
//    · transakce  → onChildAdded/Changed/Removed na data/transactions
//                   (přijde JEN ta jedna změněná transakce)
//    · meta       → onValue zvlášť na každý klíč (každý je malý)
//
//  SAMOOPRAVNÝ SEZNAM KLÍČŮ: seznam se neodvozuje jen z _DW_META, ale doplní se
//  o klíče skutečně přítomné v úvodním snapshotu. Nový uzel přidaný v kódu tak
//  nemůže tiše přestat syncovat (třída chyby FIX-220).
//
//  POJISTKA: při jakékoli chybě se spadne zpět na původní onValue nad celým
//  uzlem. Vypnout natvrdo lze i bez nasazení: localStorage 'ff_read_split' = '0'.
//
//  ⚠️ ZATÍM BEZ 12M OKNA. Omezení na posledních 12 měsíců vyžaduje agregáty
//  stats/{YYYY} a dotahování starších let – jinak by zmizela historie z grafů
//  „Všechny roky" a z matice v reportu. To je samostatný krok (fáze 2b).
// ══════════════════════════════════════════════════════
let _splitRefs = [];        // [{ref, ev, cb}] pro odpojení
let _remoteTimer = null;

function _detachOwnListeners(userRef){
  try { if(_dbListener) _off(userRef, 'value', _dbListener); } catch(e){}
  _dbListener = null;
  _splitRefs.forEach(x => { try { window._offEv ? _offEv(x.ref, x.ev, x.cb) : _off(x.ref, x.ev, x.cb); } catch(e){} });
  _splitRefs = [];
}

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.52) – AUDIT „PŘEPISUJE SE, NEULOŽÍ SE“ (Milan: „toto se musí odhalit a napravit“)
//  Dřívější opravy (v7.68 editor účtenky, v11.48 fotka a EAN) řešily vždy jeden příznak.
//  Společná příčina byla tady, v synchronizaci, a měla čtyři podoby:
//
//   1. OZVĚNA VLASTNÍHO ULOŽENÍ. Firebase po každém zápisu pošle změněný uzel zpátky
//      (i vlastní zápis). Listener ho vzal jako novou hodnotu: `S[k] = snap.val()` – CELÉ
//      pole nových objektů. Kód, který si držel odkaz na účtenku/položku (nahrávání fotky,
//      AI, přiřazení EAN), pak zapsal do odpojeného objektu a save() nic neuložil.
//      → Ozvěna se pozná (kanonické porovnání) a zahodí. Skutečná změna z jiného zařízení
//        se do dat SLOUČÍ na místě: stejný záznam (podle id) zůstane stejným objektem.
//
//   2. „VYSÁVÁNÍ“ NEULOŽENÝCH ZMĚN. Po každé vzdálené změně se volal _dwSeed(), který
//      přepočítal podpisy diff-zápisu z CELÉHO lokálního stavu. Změna, která ještě
//      nebyla odeslaná (offline, rozdělaná akce), se tím tvářila jako uložená a už se
//      nikdy neodeslala – po obnovení stránky zmizela.
//      → Podpis se obnovuje jen u klíče/transakce, která opravdu přišla ze serveru.
//
//   3. ZAHOZENÉ VZDÁLENÉ ZMĚNY. Během 1,2 s čekání na uložení se VŠECHNY příchozí změny
//      zahazovaly (`if(saveTimeout) return`). Následný zápis pak celou sekci (např. všechny
//      účtenky) přepsal lokální verzí – účtenka přidaná na telefonu zmizela i z cloudu,
//      když jsem současně upravoval jinou na počítači.
//      → TŘÍBODOVÉ SLOUČENÍ: základ (co server měl naposledy), moje změny, jeho změny.
//        Záznamy se párují podle id: nové odjinud přibudou, smazané odjinud zmizí, změněné
//        odjinud se převezmou – a co jsem změnil já, zůstane moje. Výsledek se odešle.
//
//   4. PŘEKRESLENÍ PŘES ROZDĚLANOU PRÁCI. Každá ozvěna spustila renderPage(), který
//      přestavěl otevřený editor/formulář z uložených dat.
//      → Ozvěna nic nepřekresluje a skutečná vzdálená změna počká, až nic nepíšeš
//        (ffRenderBezpecne v helpers.js).
// ══════════════════════════════════════════════════════════════════════
let _ffJenSnimek = false;         // data jsou jen z lokálního snímku (offline start) – server je ještě nepotvrdil
let _ffZeSnimku = false;          // start ze snímku VČETNĚ základu podpisů → po připojení dorovnat smazané transakce
let _ffPripojeno = null;          // .info/connected (null = zatím nevíme → bere se jako připojeno)
let _ffBylOdpojen = false;
let _ffNutnoSloucit = false;      // po výpadku: sekce se nesmí psát, dokud se nesloučí se serverem
let _ffConn = null;               // listener .info/connected (zvlášť – přežije pád rozděleného čtení)
let _ffOpakTimer = null;          // jediný časovač odloženého zápisu (žádné paralelní smyčky)
let _ffSloucBezi = false;
const _ffSelhani = new Map();     // cesta → kolikrát po sobě ji server odmítl
//  Zápisy odeslané, ale serverem ještě nepotvrzené: klíč/id → { pred: podpis před zápisem, n: počet dávek }.
//  Do snímku pro offline start jde podpis PŘED nimi – co server nepotvrdil, se po restartu
//  musí poznat jako neodeslané (dřív se offline transakce po restartu smazala jako „smazaná jinde“).
const _ffNepotvrzeno = { meta: new Map(), tx: new Map() };
function _ffNepotvrzenoPridej(mapa, klic, pred){ const x = mapa.get(klic); if (x) x.n++; else mapa.set(klic, { pred, n: 1 }); }
function _ffNepotvrzenoPotvrd(mapa, klic){ const x = mapa.get(klic); if (x && --x.n <= 0) mapa.delete(klic); }
//  Základ pro snímek = co server opravdu má (potvrzené podpisy).
function _ffZakladProSnimek(){
  if (!_dw || !_dw.ready || !_dw.txSig) return null;
  const meta = Object.assign({}, _dw.metaSig);
  _ffNepotvrzeno.meta.forEach((x, k) => { if (x.pred === undefined) delete meta[k]; else meta[k] = x.pred; });
  const tx = new Map(_dw.txSig);
  _ffNepotvrzeno.tx.forEach((x, id) => { if (x.pred === undefined) tx.delete(id); else tx.set(id, x.pred); });
  return { meta, tx: Array.from(tx) };
}
let _ffSnimekTimer = null;
function _ffSnimekPozdeji(){ if (_ffSnimekTimer) clearTimeout(_ffSnimekTimer); _ffSnimekTimer = setTimeout(() => { _ffSnimekTimer = null; try { saveSnapshot(); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffSnimekPozdeji');} }, 2000); }
function _ffOpakujZapis(ms){
  if (_ffOpakTimer) return;
  _ffOpakTimer = setTimeout(() => { _ffOpakTimer = null; if (typeof saveToFirebase === 'function') saveToFirebase(); }, ms || 5000);
}

//  Spojení se serverem. Bez něj se sekce nepíšou (viz saveToFirebase) a po návratu se
//  rozpracované sekce nejdřív sloučí s tím, co je na serveru, a teprve pak odešlou.
function _ffOdpojeno(){
  if (_ffPripojeno !== null) return _ffPripojeno === false;                 // skutečný stav spojení s Firebase
  return typeof navigator !== 'undefined' && navigator.onLine === false;    // dokud ho neznáme
}
let _ffVypadky = 0;               // každý výpadek +1 – sloučení, během kterého spojení spadlo, neplatí
function _ffZmenaPripojeni(p){
  _ffPripojeno = p;
  if (!p) { _ffVypadky++; if (_dw.ready) { _ffBylOdpojen = true; _ffNutnoSloucit = true; } return; }
  if (_ffBylOdpojen || _ffJenSnimek || _ffZeSnimku || _ffNutnoSloucit) { _ffBylOdpojen = false; setTimeout(_ffPoPripojeni, 300); }
}
//  Čtení po bariéře (syncPing): listenery se po připojení přihlásí znovu dřív, než odejde
//  ping, a server pošle jejich data dřív, než ping potvrdí – po potvrzení je tedy mezipaměť
//  aktuální. Dotaz (query) je jen pojistka navíc, zaručuje to bariéra.
async function _ffCtiZeServeru(cesta){
  try {
    if (typeof window._query === 'function' && typeof window._limitToLast === 'function')
      return await _get(_query(_ref(_db, cesta), _limitToLast(1000000)));
  } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffCtiZeServeru');}
  return await _get(_ref(_db, cesta));
}
async function _ffPoPripojeni(){
  if (!window._currentUser || _isLocalMode || viewingUid || _ffOdpojeno() || _ffSloucBezi) return;
  const uid = window._currentUser.uid, vypadky = _ffVypadky;
  const platne = () => window._currentUser && window._currentUser.uid === uid && !_isLocalMode;   // mezitím odhlášení?
  let zmena = false;
  _ffSloucBezi = true;
  try {
    //  0) bariéra: drobný zápis a čekání na potvrzení – server posílá data listenerům dřív,
    //     než potvrdí pozdější zápis, takže potom už listenery mají aktuální stav
    try { await _set(_ref(_db, `users/${uid}/syncPing`), Date.now()); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffPoPripojeni');}
    //  1) rozpracované sekce: aktuální stav serveru → sloučit → teprve potom zapsat
    for (const k of _DW_META) {
      if (!_ffMetaSpinava(k)) continue;
      const sn = await _ffCtiZeServeru(`users/${uid}/data/${k}`);
      if (!platne()) { _ffSloucBezi = false; return; }
      if (_ffPrijmiMeta(k, sn.exists(), sn.exists() ? sn.val() : undefined)) zmena = true;
    }
    //  2) start ze snímku: transakce, které mezitím někdo smazal (snímek je ještě má)
    if (_ffZeSnimku) {
      _ffZeSnimku = false;
      const st = await _get(_ref(_db, `users/${uid}/data/transactions`));
      if (!platne()) { _ffSloucBezi = false; return; }
      const v = st.exists() ? st.val() : {}, srv = new Set();
      (Array.isArray(v) ? v : Object.values(v || {})).forEach(t => { if (t && t.id != null) srv.add(String(t.id)); });
      (S.transactions || []).slice().forEach(l => {
        const id = l && l.id != null ? String(l.id) : null;
        if (id && !srv.has(id) && _dw.txSig && _dw.txSig.has(id) && !_ffTxSpinava(id, l) && _ffPrijmiTx(id, undefined)) zmena = true;
      });
    }
    if (_ffVypadky !== vypadky) {
      //  Během slučování spojení spadlo – čtení mohla přijít z mezipaměti. Neplatí; znovu.
      _ffSloucBezi = false;
      setTimeout(_ffPoPripojeni, 1000);
      return;
    }
    _ffNutnoSloucit = false;                  // sloučeno → sekce se smí zase psát
  } catch(e){
    console.warn('[sync] dorovnání po připojení se nepovedlo, zkusím znovu:', e);
    _ffSloucBezi = false;
    if (platne()) setTimeout(_ffPoPripojeni, 5000);
    return;
  }
  _ffSloucBezi = false;
  if (!platne()) return;
  if (zmena) _remoteApply();
  if (typeof save === 'function') save();
}

//  Kanonický tvar pro porovnání „je to totéž?“ – Firebase řadí klíče, zahazuje null
//  a prázdná pole/objekty a řídké pole vrací jako objekt. Tohle všechno se srovná.
function _ffKanon(v){
  if (v === null || v === undefined) return undefined;
  if (typeof v === 'number') return isFinite(v) ? v : undefined;
  if (typeof v !== 'object') return v;
  const out = {}; let n = 0;
  //  klíče stejně jako _fbSafeKeys (Firebase nebere . # $ / [ ]) – lokální „Školka/škola“ = serverová „Školka-škola“
  Object.keys(v).sort().forEach(k => { const x = _ffKanon(v[k]); if (x !== undefined) { out[String(k).replace(_FB_ZAKAZANE, '-')] = x; n++; } });
  return n ? out : undefined;
}
function _ffKanonStr(v){ const k = _ffKanon(v); return k === undefined ? '' : JSON.stringify(k); }
function _ffJeObj(x){ return x !== null && typeof x === 'object'; }

//  Sloučení NA MÍSTĚ: výsledek má obsah ze serveru, ale objekty, které už existovaly,
//  zůstanou stejnými objekty (odkazy držené rozdělanou akcí dál platí).
function _ffSloucObj(L, R){
  Object.keys(L).forEach(k => { if (!(k in R) && _ffKanon(L[k]) !== undefined) delete L[k]; });
  Object.keys(R).forEach(k => { const r = R[k], l = L[k]; L[k] = (_ffJeObj(r) && _ffJeObj(l)) ? _ffSlouc(l, r) : r; });
  return L;
}
function _ffSlouc(L, R){
  if (!_ffJeObj(R)) return R;
  //  řídké pole přijde jako {0:…, 2:…} – lokálně je to pole, nech ho polem
  if (Array.isArray(L) && !Array.isArray(R) && Object.keys(R).every(k => /^\d+$/.test(k))) {
    R = Object.keys(R).sort((a, b) => a - b).map(k => R[k]);
  }
  if (Array.isArray(R)) {
    if (!Array.isArray(L)) return R;
    const podleId = new Map(), bezId = [];
    L.forEach(o => { if (_ffJeObj(o) && !Array.isArray(o) && o.id != null) podleId.set(String(o.id), o); else bezId.push({ o, sig: null, pouzit: false }); });
    const out = R.map(r => {
      if (_ffJeObj(r) && !Array.isArray(r) && r.id != null) {
        const l = podleId.get(String(r.id));
        if (l) { podleId.delete(String(r.id)); return _ffSloucObj(l, r); }
        return r;
      }
      //  záznam bez id: stejný obsah = stejný objekt, jinak nový
      const sig = _ffKanonStr(r);
      const b = bezId.find(x => !x.pouzit && (x.sig === null ? (x.sig = _ffKanonStr(x.o)) : x.sig) === sig);
      if (b) { b.pouzit = true; return b.o; }
      return r;
    });
    L.length = 0; out.forEach(x => L.push(x));
    return L;
  }
  if (!_ffJeObj(L) || Array.isArray(L)) return R;
  return _ffSloucObj(L, R);
}

//  Třícestné sloučení: B = základ (poslední známý stav serveru), L = tady, R = ze serveru.
//  Mění L na místě, kde to jde. Co změnily obě strany a nejde rozdělit, vyhrává L (tady).
function _ffIdOf(o){ return (_ffJeObj(o) && !Array.isArray(o) && o.id != null) ? String(o.id) : null; }
//  Pole změněné na obou stranách:
//   · záznamy s id → párují se podle id (přidané/smazané/změněné jinde i tady),
//   · logy bez id (fixedLog, importHistory) a seznamy hodnot (noSyncKeys, štítky) → multimnožina:
//     přidané jinde = v R navíc oproti B, smazané jinde = v B a už ne v R, totéž přidané oběma jen jednou,
//   · ostatní pole objektů bez id (položky účtenky…) → po pozicích, jen když se délka nezměnila;
//     jinak vyhrává tohle zařízení (multimnožina by tu z jedné upravené položky udělala dvě).
const _FF_LOGY = { fixedLog: 'konec', importHistory: 'zacatek' };
function _ff3Pole(B, L, R, klic){
  const b = _ffJakoPole(B), r = _ffJakoPole(R);
  const vse = b.concat(L, r);
  const sId = vse.some(o => _ffIdOf(o) != null);
  const primitivni = vse.every(o => !_ffJeObj(o));
  const cisla = primitivni && vse.length > 0 && vse.every(o => typeof o === 'number');   // [0,0,5,0] = hodnoty po pozicích
  const multi = (primitivni && !cisla) || (!sId && !!_FF_LOGY[klic]);
  if (!sId && !multi) {
    if (b.length === L.length && r.length === L.length) {
      for (let i = 0; i < L.length; i++) { const v = _ff3(b[i], L[i], r[i]); L[i] = v === undefined ? L[i] : v; }
    }
    return L;
  }
  const mB = new Map(), mR = new Map();
  b.forEach(o => { const id = _ffIdOf(o); if (id != null) mB.set(id, o); });
  r.forEach(o => { const id = _ffIdOf(o); if (id != null) mR.set(id, o); });
  const pocty = arr => { const m = new Map(); arr.forEach(o => { if (_ffIdOf(o) == null) { const k = _ffKanonStr(o); m.set(k, (m.get(k) || 0) + 1); } }); return m; };
  const nB = multi ? pocty(b) : new Map(), nR = multi ? pocty(r) : new Map(), nL = multi ? pocty(L) : new Map();
  const smazanoJinde = new Map(), pridanoJinde = new Map(), pridanoTady = new Map();
  nB.forEach((n, k) => { const d = n - (nR.get(k) || 0); if (d > 0) smazanoJinde.set(k, d); });
  nR.forEach((n, k) => { const d = n - (nB.get(k) || 0); if (d > 0) pridanoJinde.set(k, d); });
  nL.forEach((n, k) => { const d = n - (nB.get(k) || 0); if (d > 0) pridanoTady.set(k, d); });
  const out = [], tady = new Set(), nove = [];
  L.forEach(l => {
    const id = _ffIdOf(l);
    if (id == null) {
      if (multi) {
        const k = _ffKanonStr(l), d = smazanoJinde.get(k) || 0;
        if (d > 0) { smazanoJinde.set(k, d - 1); return; }                    // smazané jinde
      }
      out.push(l); return;                                                    // (bez id ve smíšeném poli: zůstává jak je tady)
    }
    tady.add(id);
    const bo = mB.get(id), ro = mR.get(id);
    if (!bo) { out.push(l); return; }                                         // přidané tady
    if (!ro) { if (_ffKanonStr(l) !== _ffKanonStr(bo)) out.push(l); return; } // smazané jinde (moje úprava ho drží)
    out.push(_ff3(bo, l, ro));
  });
  r.forEach(ro => {
    const id = _ffIdOf(ro);
    if (id != null) { if (!tady.has(id) && !mB.has(id)) nove.push(ro); return; }   // přidané jinde
    if (!multi) return;
    const k = _ffKanonStr(ro), d = pridanoJinde.get(k) || 0;
    if (d <= 0) return;
    pridanoJinde.set(k, d - 1);
    const t = pridanoTady.get(k) || 0;                                        // totéž přidali oba → jen jednou
    if (t > 0) { pridanoTady.set(k, t - 1); return; }
    nove.push(ro);
  });
  const vysledek = _FF_LOGY[klic] === 'zacatek' ? nove.concat(out) : out.concat(nove);   // importHistory: nejnovější nahoře
  L.length = 0; vysledek.forEach(x => L.push(x));
  return L;
}
function _ffJakoPole(x){
  if (Array.isArray(x)) return x.filter(o => o != null);
  if (_ffJeObj(x)) return Object.keys(x).sort((a, b) => a - b).map(k => x[k]).filter(o => o != null);
  return [];
}
function _ff3(B, L, R, klic){
  const kB = _ffKanonStr(B), kL = _ffKanonStr(L), kR = _ffKanonStr(R);
  if (kL === kR) return L;
  if (kL === kB) return (_ffJeObj(L) && _ffJeObj(R)) ? _ffSlouc(L, R) : R;   // změnil jen server
  if (kR === kB) return L;                                                    // změnil jsem jen já
  //  změnily obě strany
  if (Array.isArray(L) && (R === undefined || Array.isArray(R) || (_ffJeObj(R) && Object.keys(R).every(k => /^\d+$/.test(k))))) {
    return _ff3Pole(B, L, R, klic);
  }
  if (_ffJeObj(L) && !Array.isArray(L) && _ffJeObj(R) && !Array.isArray(R)) {
    const b = (_ffJeObj(B) && !Array.isArray(B)) ? B : {};
    new Set(Object.keys(L).concat(Object.keys(R))).forEach(k => {
      const v = _ff3(b[k], L[k], R[k]);
      if (v === undefined) delete L[k]; else L[k] = v;
    });
    return L;
  }
  return L;
}

function _ffLokalniMeta(k){ return _DW_META.indexOf(k) >= 0 ? _dwMetaVals()[k] : S[k]; }
//  Výchozí prázdná hodnota sekce (stejná jako v _dwMetaVals) – pro smazání celé sekce jinde.
function _ffPrazdne(k){
  if (k === 'bank') return { startBalance: 0 };
  if (k === 'payslipTemplate') return null;
  const v = S[k];
  if (Array.isArray(v)) return [];
  if (_ffJeObj(v)) return {};
  return v;
}
function _dwSeedKey(k){
  if (!_dw.ready || _DW_META.indexOf(k) < 0) return;
  try { _dw.metaSig[k] = JSON.stringify(_fbSafeKeys(_dwMetaVals()[k])); } catch(e){ _dw.metaSig[k] = ''; }
}
function _dwSeedTx(id, t){ if (_dw.ready && _dw.txSig) { try { _dw.txSig.set(String(id), JSON.stringify(t)); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_dwSeedTx');} } }
//  Má sekce lokální změnu, která ještě neodešla?
function _ffMetaSpinava(k){
  if (!_dw.ready || _DW_META.indexOf(k) < 0 || _dw.metaSig[k] === undefined) return false;
  let sig; try { sig = JSON.stringify(_fbSafeKeys(_dwMetaVals()[k])); } catch(e){ return false; }
  return sig !== _dw.metaSig[k];
}
function _ffTxSpinava(id, l){
  if (!_dw.ready || !_dw.txSig) return false;
  const s = _dw.txSig.get(String(id));
  if (s === undefined) return true;            // nová lokální transakce, ještě neodeslaná
  try { return JSON.stringify(l) !== s; } catch(e){ return false; }
}
function _ffParse(sig){ try { return sig ? JSON.parse(sig) : undefined; } catch(e){ return undefined; } }
function _ffUlozPozdeji(){ if (typeof save === 'function' && !_isLocalMode) save(); }

//  Příchozí hodnota jedné sekce. Vrací true, když se lokální data změnila.
function _ffPrijmiMeta(k, existuje, R){
  if (!existuje) {
    if (!_splitSeen[k]) return false;          // FIX-265: nikdy neviděný klíč ≠ smazaný
    R = undefined;
  } else _splitSeen[k] = true;
  const remS = _ffKanonStr(R);
  if (remS === _ffKanonStr(_fbSafeKeys(_ffLokalniMeta(k)))) { _dwSeedKey(k); return false; }   // ozvěna / beze změny
  if (!_ffMetaSpinava(k)) {
    if (R === undefined) S[k] = _ffPrazdne(k);                              // skutečné smazání (i objekty: poznámky, deník…)
    else S[k] = _ffSlouc(S[k], R);
    try { const t = {}; t[k] = S[k]; sanitizeUserData(t); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffPrijmiMeta');}
    _dwSeedKey(k);
    return true;
  }
  //  Mám tu neodeslanou změnu a server mezitím dostal jinou → sloučit, ne přepsat.
  const v = _ff3(_ffParse(_dw.metaSig[k]), S[k], R, k);
  S[k] = v !== undefined ? v : _ffPrazdne(k);
  try { const t = {}; t[k] = S[k]; sanitizeUserData(t); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffPrijmiMeta');}
  _dw.metaSig[k] = R === undefined ? '' : JSON.stringify(R);   // nový základ = co má server
  if (_ffKanonStr(_fbSafeKeys(_ffLokalniMeta(k))) !== remS) _ffUlozPozdeji();   // sloučené pošli zpět
  else _dwSeedKey(k);
  console.log('[sync] sloučeno se změnou z jiného zařízení:', k);
  return true;
}
//  Index id → pozice (při připojení přijdou tisíce transakcí jednotlivě; findIndex by byl kvadratický).
let _ffTxIdx = null, _ffTxIdxPole = null;
function _ffNajdiTx(arr, id){
  const postav = () => { _ffTxIdx = new Map(); _ffTxIdxPole = arr; arr.forEach((x, i) => { if (x && x.id != null) _ffTxIdx.set(String(x.id), i); }); };
  if (_ffTxIdxPole !== arr || !_ffTxIdx) postav();
  let i = _ffTxIdx.get(id);
  if (i === undefined || !arr[i] || String(arr[i].id) !== id) { postav(); i = _ffTxIdx.get(id); }
  return i === undefined ? -1 : i;
}
//  Příchozí transakce (t === undefined = smazaná jinde).
function _ffPrijmiTx(id, t){
  id = String(id);
  if (!Array.isArray(S.transactions)) S.transactions = [];
  const arr = S.transactions;
  const i = _ffNajdiTx(arr, id);
  const l = i >= 0 ? arr[i] : null;
  if (t === undefined) {
    if (!l) return false;
    if (_ffTxSpinava(id, l)) {                 // smazaná jinde, ale tady rozpracovaná → nech, odešle se znovu
      if (_dw.txSig) _dw.txSig.delete(id); _ffUlozPozdeji(); return false;
    }
    arr.splice(i, 1); if (_dw.txSig) _dw.txSig.delete(id);
    return true;
  }
  if (l && _ffKanonStr(t) === _ffKanonStr(l)) { _dwSeedTx(id, l); return false; }
  //  Tady smazaná a ještě neodeslaná (podpis ji zná, v datech už není) → nevracet zpět.
  //  (Po restartu offline by ji jinak první načtení ze serveru vrátilo a smazání by se ztratilo.)
  if (!l && _dw.ready && _dw.txSig && _dw.txSig.has(id)) return false;
  try { sanitizeUserData({ transactions: [t] }); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_ffPrijmiTx');}
  if (l && _ffTxSpinava(id, l)) {
    _ff3(_ffParse(_dw.txSig.get(id)), l, t);
    if (_ffKanonStr(l) !== _ffKanonStr(t)) { if (_dw.txSig) _dw.txSig.set(id, JSON.stringify(t)); _ffUlozPozdeji(); }
    else _dwSeedTx(id, l);
    return true;
  }
  if (l) _ffSloucObj(l, t); else { arr.push(t); if (_ffTxIdxPole === arr && _ffTxIdx) _ffTxIdx.set(id, arr.length - 1); }
  _dwSeedTx(id, l || t);
  return true;
}

// Společné dokončení po JAKÉKOLI vzdálené změně (debounced – při připojení
// listenerů se jich spustí ~20 najednou a nesmí to 20× překreslit stránku).
function _remoteApply(){
  if(_remoteTimer) clearTimeout(_remoteTimer);
  _remoteTimer = setTimeout(() => {
    _remoteTimer = null;
    if(!S.birthdays) S.birthdays=[];
    if(!S.wishes) S.wishes=[];
    if(!S.bank) S.bank={startBalance:0};
    if(!S.wallets) S.wallets=[];
    if(!S.payTypes) S.payTypes=[];
    if(!S.sablony) S.sablony=[];
    if(!S.projects) S.projects=[];
    if(!S.nakupList) S.nakupList=[];
    if(!Array.isArray(S.transactions)) S.transactions=[];
    setSyncStatus('ok');
    _ffJenSnimek = false;                       // server se ozval – data jsou potvrzená
    //  S25 (v11.52): JEN poprvé. Dřív se tu přepočítaly podpisy z celého lokálního stavu
    //  a neodeslané změny se tím tvářily jako uložené (viz bod 2 výše).
    if(!_dw.ready && typeof _dwSeed==='function') _dwSeed();
    if(typeof nakupWidgetStart==='function') nakupWidgetStart();   // v13.24: widget nákupního seznamu (FinanceFlow Inbox)
    try { saveSnapshot(); } catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_remoteApply');}
    if(viewingUid === null){
      if(typeof ffRenderBezpecne === 'function') ffRenderBezpecne('vzdalene');
      else if(typeof renderPageDebounced === 'function') renderPageDebounced();
      else if(typeof renderPage === 'function') renderPage();
    }
  }, 140);
}

function _txUpsert(t){ if(t && t.id != null) _ffPrijmiTx(t.id, t); }
function _txRemove(id){ _ffPrijmiTx(id, undefined); }

// Původní chování – celý uzel jedním listenerem. Používá se jako fallback.
//  S25 (v11.52): už NENAHRAZUJE celé S – každá sekce a transakce jde přes stejné sloučení.
function _attachFullListener(userRef){
  _dbListener = _onValue(userRef, (snapshot) => {
    if(!snapshot.exists()) return;
    const fresh = snapshot.val() || {};
    let zmena = !_dw.ready;
    const klice = new Set(Object.keys(fresh).filter(k => !/^-/.test(k)).concat(_DW_META)); klice.delete('transactions');
    klice.forEach(k => { const v = fresh[k]; if (_ffPrijmiMeta(k, v !== undefined && v !== null, v)) zmena = true; });
    const tx = fresh.transactions, vzd = new Map();
    (Array.isArray(tx) ? tx : Object.values(tx || {})).forEach(t => { if (t && t.id != null) vzd.set(String(t.id), t); });
    vzd.forEach((t, id) => {
      //  tady smazaná a ještě neodeslaná (je v podpisech, ale už ne v S) → nevracet zpět
      if (_dw.ready && _dw.txSig && _dw.txSig.has(id) && _ffNajdiTx(S.transactions || [], id) < 0) return;
      if (_ffPrijmiTx(id, t)) zmena = true;
    });
    (S.transactions || []).slice().forEach(l => {
      const id = l && l.id != null ? String(l.id) : null;
      if (id && !vzd.has(id) && _dw.txSig && _dw.txSig.has(id) && _ffPrijmiTx(id, undefined)) zmena = true;
    });
    if(fresh.schemaV===2) S.schemaV=2;
    if(zmena) _remoteApply();
  });
}

let _splitSeen = {};   // FIX-265: klíče, které v tomto sezení v DB opravdu existovaly

function _attachOwnListeners(userRef, uid, initialVal){
  _splitSeen = {};
  _detachOwnListeners(userRef);

  let useSplit = true;
  try { if(localStorage.getItem('ff_read_split') === '0') useSplit = false; } catch(e){}
  // Bez query/child exportů (starší firebase.js v cache) musíme na původní cestu
  if(typeof window._onChildAdded !== 'function') useSplit = false;

  //  S25 (v11.52): stav spojení (bez něj se sekce nepíšou; po návratu se nejdřív sloučí).
  //  Drží se zvlášť – kdyby rozdělené čtení spadlo na zálohu, stav spojení nesmí zmizet.
  if(!_ffConn){
    try {
      const cr = _ref(_db, '.info/connected');
      const ccb = _onValue(cr, (snap) => _ffZmenaPripojeni(!!(snap && snap.val && snap.val() === true)));
      _ffConn = { ref: cr, cb: ccb };
    } catch(e){ console.warn('[sync] .info/connected nedostupné:', e); _ffPripojeno = null; }
  }

  if(!useSplit){ _attachFullListener(userRef); return; }

  try {
    // ── 1) Seznam meta klíčů: _DW_META + skaláry + cokoli navíc ze snapshotu ──
    const known = _DW_META.concat(['schemaV','settings','premiumHint']);
    const seen  = initialVal ? Object.keys(initialVal) : [];
    //  S25 (v11.52): uzly „-N…“ jsou smetí po starém sendBeacon (push), ne data – neposlouchat.
    const metaKeys = Array.from(new Set(known.concat(seen))).filter(k => k !== 'transactions' && !/^-/.test(k));
    const smeti = seen.filter(k => /^-/.test(k));
    if(smeti.length) console.warn('[diff-read] pod data jsou uzly po starém sendBeacon (lze smazat):', smeti);
    const extra = seen.filter(k => k !== 'transactions' && known.indexOf(k) < 0 && !/^-/.test(k));
    if(extra.length) console.warn('[diff-read] klíče mimo _DW_META, poslouchám je navíc:', extra);

    // ── 2) META: onValue na každý klíč zvlášť ──
    metaKeys.forEach(k => {
      const r  = _ref(_db, `users/${uid}/data/${k}`);
      const cb = _onValue(r, (snap) => {
        // FIX-265 (S19): chybějící klíč, který jsme v tomto sezení nikdy neviděli, je
        //   nepřítomnost dat, ne smazání (dřív to novým účtům mazalo kategorie) – řeší
        //   _ffPrijmiMeta. S25 (v11.52): už žádné `if(saveTimeout) return` ani `S[k] = snap.val()`
        //   – ozvěna se zahodí, jinak se změna sloučí na místě (i s mou neodeslanou změnou).
        const zmena = _ffPrijmiMeta(k, snap.exists(), snap.exists() ? snap.val() : undefined);
        if(zmena || !_dw.ready) _remoteApply();
      });
      _splitRefs.push({ref:r, ev:'value', cb});
    });

    // ── 3) TRANSAKCE: jen změněný záznam, ne celé pole ──
    const txRef = _ref(_db, `users/${uid}/data/transactions`);
    //  S25 (v11.52): dřív `if(saveTimeout) return` – změna z jiného zařízení během čekání na
    //    uložení se zahodila. Teď se sloučí (rozpracovaná transakce: tříbodově).
    const _tx = (zmena) => { if(zmena || !_dw.ready) _remoteApply(); };
    //  Páruje se VÝHRADNĚ podle t.id (jako dřív _txUpsert). Klíč uzlu je u starého schématu
    //  index pole (0,1,2…) – podle něj by vznikaly duplikáty nebo se mazala jiná transakce.
    const _id = (s) => { const t = s.val(); return t && t.id != null ? t.id : null; };
    const cbA = _onChildAdded(txRef,   (s) => { const id = _id(s); if (id != null) _tx(_ffPrijmiTx(id, s.val())); });
    const cbC = _onChildChanged(txRef, (s) => { const id = _id(s); if (id != null) _tx(_ffPrijmiTx(id, s.val())); });
    const cbR = _onChildRemoved(txRef, (s) => { const id = _id(s); if (id != null) _tx(_ffPrijmiTx(id, undefined)); });
    _splitRefs.push({ref:txRef, ev:'child_added',   cb:cbA});
    _splitRefs.push({ref:txRef, ev:'child_changed', cb:cbC});
    _splitRefs.push({ref:txRef, ev:'child_removed', cb:cbR});

    console.log('[diff-read] rozdělené čtení aktivní ·', metaKeys.length, 'meta klíčů + transakce po záznamech');
  } catch(e) {
    // Cokoli selže → zpět na osvědčenou cestu, ať uživatel nepřijde o data
    console.warn('[diff-read] selhalo, fallback na onValue celého uzlu:', e);
    _detachOwnListeners(userRef);
    _attachFullListener(userRef);
  }
}

// ══════════════════════════════════════════════════════
//  S17 (ADR-062): DIFF-WRITE – ukládá jen ZMĚNĚNÉ, ne celou databázi.
//  Automatický diff proti poslednímu uloženému stavu (nemůže minout žádnou mutaci).
//  Transakce → OBJEKT data/transactions/{id} (jeden zápis ~1 KB místo ~1,5 MB).
//  Meta sekce → zapíšou se jen ty, které se změnily. Reader (sanitizeUserData) vrací pole.
//  Bezpečný mezikrok: čtení stále přes onValue celého uzlu; migrace lazy + záloha v1.
// ══════════════════════════════════════════════════════
const _DW_META = ['debts','categories','bank','birthdays','wishes','wallets','payTypes','sablony','projects','receipts','nakupList','assets','noSyncKeys','importHistory','shareSettings','calNotes','workCal','payslips','payslipTemplate','diary','fixedLog','idleCfg','milestones','reportSectors','pristiCfg','kniha','uiCfg'];
let _dw = { ready:false, metaSig:{}, txSig:null };

//  S25 (v11.52): id staré účtenky z jejího obsahu – dvě zařízení tak stejné účtence dají
//  STEJNÉ id (náhodné by při slučování udělalo z jedné účtenky dvě). Shoda obsahu → pořadí.
function ffIdUctenky(r){
  const txt = [r.date, r.store, r.total, r._addedAt || r.addedAt || r.createdAt || '',
               (r.items || []).map(i => i ? (i.name || '') + ':' + (i.price != null ? i.price : '') : '').join(',')].join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  let id = 'rcs' + h.toString(36), n = 1;
  const pouzite = new Set((S.receipts || []).map(x => x && x.id).filter(Boolean));
  while (pouzite.has(id)) id = 'rcs' + h.toString(36) + '-' + (++n);
  return id;
}
window.ffIdUctenky = ffIdUctenky;
//  S25 (v11.52): limity z database.rules.json hlídané už tady. Server delší text odmítne
//  a Firebase pak transakci tiše vrátí zpět / odebere – uživatel by přišel o celý záznam.
//  Radši text zkrátit (a říct to) než ztratit transakci.
const _FF_LIMITY = { transactions: { name: 299, note: 999 }, milestones: { label: 199, note: 599, icon: 15 } };
function _ffHlidejLimity(){
  let n = 0;
  Object.keys(_FF_LIMITY).forEach(sekce => {
    const lim = _FF_LIMITY[sekce];
    (Array.isArray(S[sekce]) ? S[sekce] : []).forEach(o => {
      if (!o || typeof o !== 'object') return;
      Object.keys(lim).forEach(f => { if (typeof o[f] === 'string' && o[f].length > lim[f]) { o[f] = o[f].slice(0, lim[f] - 1) + '…'; n++; } });
    });
  });
  if (n && typeof showToast === 'function') showToast('✂️ Velmi dlouhý text byl zkrácen na povolenou délku (' + n + '×)');
  return n;
}
function _dwEnsureIds(){
  _ffHlidejLimity();
  // Každá transakce musí mít id (klíč v objektu). Doplní chybějící (staré importy ap.).
  let n=0;
  (S.transactions||[]).forEach(t=>{ if(t && (t.id==null||t.id==='')){ t.id='tx_'+Date.now().toString(36)+'_'+(n++)+Math.random().toString(36).slice(2,7); } });
  //  S25 (v11.52): i účtenky musí mít id – jinak je synchronizace ani editor nemůžou najít
  //  spolehlivě (dřív podle pozice v seznamu). Staré účtenky ho dostanou při prvním uložení.
  (S.receipts||[]).forEach(r=>{ if(r && typeof r==='object' && (r.id==null||r.id==='')) r.id = ffIdUctenky(r); });
}
// ══════════════════════════════════════════════════════
//  S20 (Krok 0): ÚLOŽIŠTĚ ≠ VÝDEJNÍ OKÉNKO
//  Do v10.10 se shareSettings vynucovaly TADY, při zápisu do users/{uid}/data.
//  Jenže ten uzel je zároveň jediné úložiště uživatele – vypnutí přepínače
//  v „Sdílení & Partneři" tedy nezastavilo sdílení, ale SMAZALO data z cloudu
//  (diff-write zapsal transactions/{id}=null pro každou transakci). Přepínače
//  jsou přitom dostupné každému, i tomu, kdo nikdy žádného partnera nepřidal.
//
//  Nově:
//    users/{uid}/data    → _dwMetaVals/_dwTxObj … VŽDY kompletní, čte jen vlastník
//    users/{uid}/shared  → _shMetaVals/_shTxObj … výřez, tohle čtou partneři
//  Filtr tak nemá jak sáhnout na úložiště. Viz PLAN-oprava-sdileni.md.
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════════════════════
//  FIX-315 (S21): NEPLATNÉ KLÍČE SHODILY CELÝ ZÁPIS DO FIREBASE
//  Firebase v klíči nesnese  .  #  $  /  [  ]  a při jediném takovém klíči
//  odmítne CELÝ `set` – ne jen tu jednu hodnotu. Stačilo, aby se do
//  `coicopOverrides` dostala podkategorie „Školka/škola\", a výřez `shared`
//  se nezapsal vůbec: partner neměl co číst a Rodinný souhrn zůstal prázdný.
//
//  Ta samá chyba tu už jednou byla (S9) a opravila se u zdroje – v
//  renderCatPage(), aby merge nemutoval S.categories. Vrátila se jinudy.
//  Proto ji tentokrát chytáme i NA HRANICI ZÁPISU: ať ji zavleče kterýkoli
//  kód, k Firebase se nedostane. Oprava u zdroje tím nezaniká, tohle je
//  druhá obrana, ne náhrada.
//
//  Klíč se nezahazuje, jen se v něm zakázané znaky nahradí pomlčkou –
//  „Školka/škola\" → „Školka-škola\". Data se tak neztratí a název zůstane
//  čitelný. (Zahodit klíč by znamenalo tiše přijít o COICOP zařazení.)
// ══════════════════════════════════════════════════════════════════════
const _FB_ZAKAZANE = /[.#$/\[\]]/g;
function _fbSafeKeys(v){
  //  S25 (v11.52): undefined a NaN/Infinity Firebase odmítne CELÝ zápis („contains undefined“) –
  //  jedna taková hodnota by zastavila ukládání všeho. Zahodí se jako v JSON.
  if (v === undefined) return null;
  if (typeof v === 'number' && !isFinite(v)) return null;
  if (Array.isArray(v)) return v.map(_fbSafeKeys);
  if (v && typeof v === 'object'){
    const out = {};
    for (const k of Object.keys(v)){
      if (v[k] === undefined || (typeof v[k] === 'number' && !isFinite(v[k]))) continue;
      const bezpecny = String(k).replace(_FB_ZAKAZANE, '-');
      if (!bezpecny) continue;                 // prázdný klíč Firebase taky nebere
      if (bezpecny !== k) {
        console.warn('[firebase] klíč upraven:', JSON.stringify(k), '→', JSON.stringify(bezpecny));
      }
      out[bezpecny] = _fbSafeKeys(v[k]);
    }
    return out;
  }
  return v;
}
window._fbSafeKeys = _fbSafeKeys;

function _dwMetaVals(){
  // FIX-315: sanitace i tady – úložiště `data` je na neplatný klíč stejně
  //   citlivé jako výřez. Kdyby spadl tenhle zápis, uživatel přijde o data,
  //   ne „jen" o sdílení. Volá se přes _fbSafeKeys až v _dwWrite/_shMetaVals.
  return {
    debts: S.debts||[],
    categories: S.categories||[],
    bank: S.bank||{startBalance:0},
    birthdays: S.birthdays||[],
    wishes: S.wishes||[],
    wallets: S.wallets||[],
    payTypes: S.payTypes||[],
    sablony: S.sablony||[],
    projects: S.projects||[],
    receipts: S.receipts||[],
    nakupList: S.nakupList||[],
    assets: S.assets||[],
    noSyncKeys: S.noSyncKeys||[],
    importHistory: S.importHistory||[],
    shareSettings: S.shareSettings||{},
    calNotes: S.calNotes||{},
    workCal: S.workCal||{},
    payslips: S.payslips||[],
    payslipTemplate: S.payslipTemplate||null,
    diary: S.diary||{},
    fixedLog: S.fixedLog||[],   // S22: historie objemu šablon
    idleCfg: S.idleCfg||{},  // S17.4 (TODO-183): konfigurace Ušlého zisku
    milestones: S.milestones||[],  // v9.45 (TODO-203): Životní mapa – zlomové události
    reportSectors: S.reportSectors||{},  // v9.52 (TODO-208): vlastní sektory Reportu
    pristiCfg: S.pristiCfg||{},  // v9.79 (TODO-211): ruční úpravy odhadu v kartě Příští měsíc
    kniha: S.kniha||{},  // v12.55: Deník jako kniha – zápisky, úkolníček, dlužníček (osobní, partnerovi se nesdílí)
    uiCfg: S.uiCfg||{}  // S25: peněženka importu, měsíční report e-mailem (zapnuto, odeslané měsíce)
  };
}
function _dwTxObj(){
  const o={};
  //  v13.03 (audit A1): pojistka – dvě různé transakce se stejným id se nepřepíšou, druhá dostane nové id
  (S.transactions||[]).forEach(t=>{ if(!t || t.id==null) return; let k=String(t.id);
    if(o[k] && o[k]!==t && typeof genTxId==='function'){ t.id=genTxId(); k=String(t.id); }
    o[k]=t; });
  return o;
}
// ── Výdejní okénko: tady filtr žije. Vrací PRÁZDNO pro vypnuté sekce,
//    ale zapisuje se do users/{uid}/shared, ne do úložiště. ──
// ══════════════════════════════════════════════════════════════════════
//  VÝDEJNÍ OKÉNKO – FIX-317 (S21): OD KOPÍROVÁNÍ K POVOLOVACÍMU SEZNAMU
//  Původní verze vzala CELÉ úložiště a vypnuté sekce z něj vymazala. Do
//  výřezu tím propadlo všechno, na co nikdo nemyslel: `diary` (osobní deník),
//  `calNotes`, `workCal`, `milestones` (Životní mapa), `idleCfg`, `pristiCfg`,
//  `importHistory`, `nakupList`, `sablony`, `noSyncKeys` – bez přepínače,
//  bez zmínky v „Co partner uvidí\". Třináct uzlů, o kterých uživatel nevěděl.
//
//  Je to táž chyba jako u Firebase pravidel, jen v kódu: co není výslovně
//  povoleno, musí být ZAKÁZÁNO. Nový uzel v S se teď do výřezu nedostane sám
//  od sebe – někdo ho sem musí vědomě dopsat.
//
//  `payTypes`, `wallets` a `categories` zůstávají, protože bez nich by se
//  sdílené transakce nedaly vykreslit (byly by to částky bez názvů).
//  U kategorií se ale posílá jen KOSTRA – viz _shCatSkeleton níž.
// ══════════════════════════════════════════════════════════════════════

// Kategorie jsou u všech uživatelů skoro stejné, takže jako ochrana soukromí
// nedávaly smysl (Milanův postřeh, S21). Nesou ale i osobní věci: `limit` je
// rozpočet, `coicopOverrides` prozrazuje ruční zatřídění. Posílá se proto jen
// to, co je potřeba k vykreslení cizí transakce: co to je a jak se to jmenuje.
function _shCatSkeleton(cats){
  return (cats||[]).map(c => ({
    id: c.id, name: c.name, icon: c.icon || null, color: c.color || null,
    type: c.type || null, parent: c.parent ?? null,
    subs: Array.isArray(c.subs) ? c.subs.map(x => (typeof x === 'string' ? x : (x && x.name) || '')) : []
  }));
}

function _shMetaVals(){
  const ss = S.shareSettings || {};
  const mv = _fbSafeKeys(_dwMetaVals());   // FIX-315
  const zap = k => ss[k] !== false;        // výchozí stav je „sdílím\"

  const out = {
    // — nutné k vykreslení, samo o sobě neprozradí útratu —
    categories: _shCatSkeleton(mv.categories),
    payTypes:   mv.payTypes || [],

    // — sekce s přepínačem v „Co partner uvidí\" —
    debts:     zap('debts')     ? mv.debts     : [],
    bank:      zap('bank')      ? mv.bank      : { startBalance: 0 },
    birthdays: zap('birthdays') ? mv.birthdays : [],
    wishes:    zap('wishes')    ? mv.wishes    : [],
    wallets:   zap('wallets')   ? mv.wallets   : [],
    projects:  zap('projects')  ? mv.projects  : [],
    receipts:  zap('receipts')  ? mv.receipts  : [],
    assets:    zap('assets')    ? mv.assets    : [],
  };

  // ZÁMĚRNĚ SE NESDÍLÍ (a nedopisovat sem bez rozmyslu):
  //   payslips, payslipTemplate            – výplatní pásky (TODO-257)
  //   diary, calNotes, workCal, milestones  – osobní zápisky a životní události
  //   fixedLog                              – historie mých závazků (patří k sablony)
  //   idleCfg, reportSectors, pristiCfg, uiCfg – nastavení mých vlastních pohledů
  //   importHistory, noSyncKeys             – provozní stopa, partnerovi k ničemu
  //   nakupList, sablony                    – nákupní seznam a šablony
  //   shareSettings                         – komu co sdílím není věc partnera
  return out;
}

// ══════════════════════════════════════════════════════════════════════
//  TŘI ÚROVNĚ SDÍLENÍ TRANSAKCÍ (TODO-240, S21 – Milanův návrh)
//  Dosud to byl vypínač: buď partner vidí každou položku, nebo nic. Mezi tím
//  je ale to, co většina domácností opravdu chce – vědět, KOLIK padlo na
//  potraviny, ne CO kdo v úterý koupil. Přehled bez dohlížení.
//
//    'off'   … nesdílím nic
//    'sums'  … jen součty za kategorie a měsíc
//    'full'  … jednotlivé transakce (jako dosud)
//
//  Starý zápis se překládá: false → 'off', true i chybějící hodnota → 'full'.
//  Nikomu se tím sdílení nezmění pod rukama; kdo chce ubrat, ubere si sám.
// ══════════════════════════════════════════════════════════════════════
const TX_SHARE_MODES = ['off','sums','full'];
function txShareMode(ss){
  const v = (ss || S.shareSettings || {}).transactions;
  if (v === false) return 'off';
  if (TX_SHARE_MODES.includes(v)) return v;
  return 'full';                  // true i undefined – beze změny proti dřívějšku
}
window.txShareMode = txShareMode;

// ══════════════════════════════════════════════════════════════════════
//  S22: OSOBNÍ POZNÁMKY SE PARTNEROVI NEPOSÍLAJÍ
//  `_shTxObj()` v režimu 'full' vracel CELÉ objekty transakcí. Jakmile na
//  transakci přibyl deníkový zápisek (`notes`), odešel by partnerovi s ní –
//  přesně ta chyba, kterou S21 opravovala u `diary` (FIX-317). Deník je
//  osobní: partner má vidět, že jsem utratil 900 Kč, ne proč mi to bylo líto.
//  Stejně tak `priorityNote` (poznámka u hodnocení útraty), která se dosud
//  sdílela nedopatřením.
//  Pozor: seznam je ZÁKAZOVÝ, ne povolovací – transakce má desítky polí a
//  povolovací seznam by při každém novém poli tiše ubral partnerovi data.
//  Nové OSOBNÍ pole na transakci se ale musí dopsat sem, jinak uteče.
//  Seznam žije UVNITŘ funkce záměrně: je to jediné místo, kde se používá,
//  a funkce tak zůstává soběstačná.
function _shTxObj(){
  const _TX_OSOBNI = ['notes', 'priorityNote'];
  if (txShareMode() !== 'full') return {};
  const plne = _dwTxObj();
  const out = {};
  Object.keys(plne).forEach(id=>{
    const t = plne[id];
    if(!t || typeof t !== 'object'){ out[id] = t; return; }
    let maOsobni = false;
    for(const k of _TX_OSOBNI){ if(t[k] !== undefined){ maOsobni = true; break; } }
    if(!maOsobni){ out[id] = t; return; }          // beze změny = beze změny podpisu
    const kopie = Object.assign({}, t);
    _TX_OSOBNI.forEach(k=>{ delete kopie[k]; });
    out[id] = kopie;
  });
  return out;
}

// Součty za kategorii a měsíc. Stejná pravidla jako všude jinde: přes txCZK
// (cizí měny nesčítat nominálně) a bez přesunů, rozpadů a vyrovnání.
// Klíč měsíce je „RRRR-MM\", klíč kategorie je její id – jméno by se mohlo
// změnit a historie by se rozpadla.
function _shCatSums(){
  if (txShareMode() !== 'sums') return null;
  const D = S;
  const out = {};
  (D.transactions||[]).forEach(t=>{
    if(!t || !t.date) return;
    if(t.splitParent || t.isBalancing) return;
    if(typeof isTransferTx === 'function' && isTransferTx(t)) return;
    if(t.type !== 'income' && t.type !== 'expense') return;
    const d = new Date(t.date); if(isNaN(d)) return;
    const mk = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const ck = String(t.catId ?? t.category ?? 'bez');
    out[mk] = out[mk] || {};
    const r = out[mk][ck] = out[mk][ck] || { inc:0, exp:0, n:0 };
    const castka = (typeof txCZK === 'function') ? txCZK(t, D) : (t.amount || t.amt || 0);
    if(t.type === 'income') r.inc += castka; else r.exp += castka;
    r.n++;
  });
  // Zaokrouhlit až na konci, ať se chyba nesčítá po položkách
  Object.values(out).forEach(mes => Object.values(mes).forEach(r => {
    r.inc = Math.round(r.inc); r.exp = Math.round(r.exp);
  }));
  return out;
}
function _dwSeed(){
  _dw.metaSig={}; const mv=_fbSafeKeys(_dwMetaVals());   // S25: stejně jako diff-zápis (jinak zbytečný zápis kategorií)
  _DW_META.forEach(k=>{ try{ _dw.metaSig[k]=JSON.stringify(mv[k]); }catch(e){ _dw.metaSig[k]=''; } });
  _dw.txSig=new Map(); const to=_dwTxObj();
  Object.keys(to).forEach(id=>{ try{ _dw.txSig.set(id, JSON.stringify(to[id])); }catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_dwSeed');} });
  _dw.ready=true;
}

// ── Výdejní okénko: vlastní diff sada, aby se i sem zapisovalo jen změněné ──
let _sh = { ready:false, metaSig:{}, txSig:null, sumSig:'', mode:null };   // TODO-240: sumSig/mode

// Kdo nikoho nemá ve sdílení, výdejní okénko nepotřebuje – ušetří polovinu zápisů.
// Seznam partnerů je načtený při přihlášení (loadPartners → partnerData).
// FIX-311 (S21): TENHLE TEST SE PTAL NA ŠPATNOU VĚC A `shared` KVŮLI TOMU NEVZNIKL.
//   `partnerData` je seznam lidí, JEJICHŽ data umím přečíst. Jenže výdejní okénko
//   `shared` se má psát tehdy, když někdo může číst MĚ – a to je úplně jiný seznam:
//   `users/{já}/partners`. Kdo někomu udělil přístup, ale sám ještě nic číst nesměl,
//   měl `partnerData` prázdné, `_shWrite` se nikdy nespustil a druhá strana neměla
//   co číst. Sdílení se tak nerozjelo ani po správném přidání.
let _myGrants = new Set();          // komu jsem udělil přístup ke svým datům
let _cekajiciPartneri = [];         // FIX-316: komu jsem dal přístup, ale on mně ještě ne
let _bezVyrezu = [];                // FIX-318: kdo mi přístup dal, ale výřez mu ještě nevznikl
window._cekajiciPartneri = _cekajiciPartneri;
window._bezVyrezu = _bezVyrezu;
function _hasPartners(){
  try {
    if (_myGrants && _myGrants.size) return true;
    return !!(partnerData && Object.keys(partnerData).length);
  } catch(e){ return false; }
}
window._myGrants = _myGrants;

async function _shWrite(uid){
  const sharedRef = _ref(_db, `users/${uid}/shared`);
  // První zápis (nebo po odhlášení) → plný snímek + nasazení signatur
  if(!_sh.ready){
    const sums = _shCatSums();   // TODO-240: null, když se sdílí 'off' nebo 'full'
    const full = Object.assign({}, _shMetaVals(),
      { transactions: _shTxObj(), txMode: txShareMode(), schemaV: 2 },
      sums ? { catSums: sums } : {});
    await _set(sharedRef, full);
    _sh.metaSig={}; const mv0=_shMetaVals();
    _DW_META.forEach(k=>{ try{ _sh.metaSig[k]=JSON.stringify(mv0[k]); }catch(e){ _sh.metaSig[k]=''; } });
    _sh.txSig=new Map(); const to0=_shTxObj();
    Object.keys(to0).forEach(id=>{ try{ _sh.txSig.set(id, JSON.stringify(to0[id])); }catch(e){ if(typeof ffChyba==='function')ffChyba(e,'app:_shWrite');} });
    _sh.sumSig = sums ? JSON.stringify(sums) : '';   // TODO-240
    _sh.mode = txShareMode();
    _sh.ready=true;
    return;
  }
  const updates={};
  const mv=_shMetaVals();
  _DW_META.forEach(k=>{ let sig; try{ sig=JSON.stringify(mv[k]); }catch(e){ sig=''; } if(sig!==_sh.metaSig[k]){ updates[k]=mv[k]; _sh.metaSig[k]=sig; } });
  const to=_shTxObj(); const seen=new Set();
  Object.keys(to).forEach(id=>{ seen.add(id); let sig; try{ sig=JSON.stringify(to[id]); }catch(e){ sig=''; } if(sig!==_sh.txSig.get(id)){ updates['transactions/'+id]=to[id]; _sh.txSig.set(id,sig); } });
  // Tady je mazání SPRÁVNĚ: transakce zmizela z výřezu (smazána, nebo uživatel
  // vypnul sdílení transakcí) → ve výdejním okénku být nemá. Úložiště je jinde.
  _sh.txSig.forEach((_v,id)=>{ if(!seen.has(id)){ updates['transactions/'+id]=null; _sh.txSig.delete(id); } });

  // TODO-240: součty za kategorie musí do přírůstkového zápisu taky, jinak by
  //   zamrzly na prvním snímku a partner by viděl čísla z okamžiku propojení.
  //   Přepínání režimu ošetřeno v obou směrech: při přechodu na 'full' nebo 'off'
  //   se uzel smaže, jinak by tam po sobě zanechal starý agregát.
  const sums = _shCatSums();
  const sumSig = sums ? JSON.stringify(sums) : '';
  if(sumSig !== (_sh.sumSig || '')){
    updates['catSums'] = sums || null;
    _sh.sumSig = sumSig;
  }
  const rezim = txShareMode();
  if(rezim !== _sh.mode){ updates['txMode'] = rezim; _sh.mode = rezim; }

  if(Object.keys(updates).length){
    await _update(sharedRef, updates);
  }
}

// Save to Firebase (own data only) – DIFF-WRITE (S17, ADR-062)
async function saveToFirebase() {
  if(viewingUid) return;
  if(!window._currentUser) return;
  setSyncStatus('syncing');
  try {
    const uid = window._currentUser.uid;
    _dwEnsureIds();
    const dataRef = _ref(_db, `users/${uid}/data`);

    //  S25 (v11.52): start bez připojení a bez lokálního snímku = S jsou prázdné výchozí
    //  hodnoty. Plný zápis by je poslal přes skutečná data v cloudu (smazal by je, jakmile
    //  se síť vrátí). Dokud server data nepotvrdí, plný zápis se odkládá.
    const plny = S.schemaV!==2 || !_dw.ready || _dw.vynutPlny;
    //  …a stejně tak bez spojení: plný zápis by se ve frontě Firebase dočkal připojení
    //  a přepsal všechno, co mezitím přibylo na jiném zařízení.
    if((_ffJenSnimek && !_dw.ready) || (plny && (_ffOdpojeno() || _ffNutnoSloucit))){
      setSyncStatus('syncing');
      _ffOpakujZapis(5000);                     // jeden časovač; po připojení zapíše i _ffPoPripojeni
      return;
    }

    // ── Migrace / první uložení / obnova zálohy: plný v2 zápis + jednorázová záloha v1 ──
    if(plny){
      // Jednorázová záloha starého pole transakcí (rollback) – jen při přechodu z v1
      try{
        const bkey='ff_dwBackup_'+uid;
        if(S.schemaV!==2 && !localStorage.getItem(bkey) && (S.transactions||[]).length){
          await _set(_ref(_db, `users/${uid}/dataBackupV1`), { transactions: S.transactions||[], at: Date.now(), note:'ADR-062 pre-migration backup' });
          localStorage.setItem(bkey,'1');
        }
      }catch(e){ console.warn('[diff-write] záloha v1 přeskočena:', e); }
      const full = _fbSafeKeys(Object.assign({}, _dwMetaVals(), { transactions: _dwTxObj(), schemaV: 2 }));   // FIX-315
      //  S25 (v11.52): podepsat HNED z toho, co odchází (dřív až po dokončení zápisu – úprava
      //  udělaná během nahrávání velké zálohy se tím tvářila jako uložená a nikdy neodešla).
      _dw.vynutPlny = false;
      S.schemaV = 2;
      _dwSeed();
      try { await _set(dataRef, full); }
      catch(e){ _dw.vynutPlny = true; throw e; }    // nepovedlo se → příště znovu plný zápis
      // Side-write (vlastní try/catch): výdejní okénko je bonus, ne podmínka
      // toho, aby se uživateli uložila data. Když selže, uloženo je pořád.
      try { if(_hasPartners()) await _shWrite(uid); }
      catch(e){ console.warn('[shared] zápis výřezu selhal:', e); }
      setSyncStatus('ok');
      if(typeof nakupWidgetZapis==='function') nakupWidgetZapis();   // v13.24
      publishCommunityStats(getData());
      return;
    }

    // ── Diff zápis ──
    const updates = {};
    //  S25 (v11.52): bez spojení se sekce (celé seznamy) NEPÍŠOU – fronta Firebase by je po
    //  připojení poslala přes novější data z jiného zařízení. Zůstanou „rozpracované“ a po
    //  připojení se nejdřív sloučí se serverem (_ffPoPripojeni). Transakce jdou po jedné, ty ano.
    const jenTx = _ffOdpojeno() || _ffNutnoSloucit;
    const predMeta = {}, predTx = new Map();      // podpisy před zápisem (nepotvrzené zápisy → snímek)
    const mv = _fbSafeKeys(_dwMetaVals());   // FIX-315
    if(!jenTx) _DW_META.forEach(k=>{ let sig; try{ sig=JSON.stringify(mv[k]); }catch(e){ sig=''; } if(sig!==_dw.metaSig[k]){ updates[k]=mv[k]; predMeta[k]=_dw.metaSig[k]; _dw.metaSig[k]=sig; } });
    const to = _dwTxObj(); const seen=new Set();
    Object.keys(to).forEach(id=>{ seen.add(id); let sig; try{ sig=JSON.stringify(to[id]); }catch(e){ sig=''; } if(sig!==_dw.txSig.get(id)){ updates['transactions/'+id]=_fbSafeKeys(to[id]); predTx.set(id,_dw.txSig.get(id)); _dw.txSig.set(id,sig); } });
    _dw.txSig.forEach((_v,id)=>{ if(!seen.has(id)){ updates['transactions/'+id]=null; predTx.set(id,_v); _dw.txSig.delete(id); } });

    //  Dřív stránku po uložení překreslila až ozvěna z Firebase (ta je teď zahozená).
    //  Stejné překreslení, ale nikdy přes rozdělanou práci.
    if(Object.keys(updates).length && viewingUid === null && typeof ffRenderBezpecne === 'function') ffRenderBezpecne('ulozeni');
    if(Object.keys(updates).length){
      //  S25 (v11.52): dokud server zápis nepotvrdí, pamatuj si podpis PŘED ním (snímek pro
      //  offline start z něj pozná, co ještě neodešlo).
      Object.keys(predMeta).forEach(k => _ffNepotvrzenoPridej(_ffNepotvrzeno.meta, k, predMeta[k]));
      predTx.forEach((v, id) => _ffNepotvrzenoPridej(_ffNepotvrzeno.tx, id, v));
      const potvrd = (cesty) => cesty.forEach(c => { if(c.startsWith('transactions/')) _ffNepotvrzenoPotvrd(_ffNepotvrzeno.tx, c.slice(13)); else _ffNepotvrzenoPotvrd(_ffNepotvrzeno.meta, c); });
      const cesty = Object.keys(updates);
      try {
        await _update(dataRef, updates);
        potvrd(cesty);
      } catch(e){
        //  Dávku server odmítl (pravidla: např. příliš dlouhý název) nebo neprošla kontrolou.
        //  Dřív: buď se tvářila jako uložená, nebo by jedna vadná hodnota zastavila VŠECHNY
        //  další zápisy. Teď se zkusí po jedné – co projde, je uložené; vadná položka se
        //  odloží (nebude se donekonečna opakovat) a uživatel se to dozví.
        console.warn('[diff-write] dávka odmítnuta, zkouším po jedné:', e && e.message);
        const vysl = await Promise.allSettled(cesty.map(c => { try { return _update(dataRef, { [c]: updates[c] }); } catch(x){ return Promise.reject(x); } }));
        const spatne = cesty.filter((c, i) => vysl[i].status === 'rejected');
        potvrd(cesty);
        cesty.forEach(c => { if(!spatne.includes(c)) _ffSelhani.delete(c); });
        if(spatne.length){
          console.error('[diff-write] neuloženo:', spatne, vysl.filter(v => v.status === 'rejected').map(v => v.reason && v.reason.message));
          //  Přechodná chyba → podpis zpět, zkusí se znovu. Po 3 neúspěších po sobě je to vadná
          //  hodnota (pravidla) → odložit, ať neblokuje, a říct to uživateli.
          let vzdano = 0;
          spatne.forEach(c => {
            const n = (_ffSelhani.get(c) || 0) + 1;
            if(n >= 3){ _ffSelhani.delete(c); vzdano++; return; }
            _ffSelhani.set(c, n);
            if(c.startsWith('transactions/')){ const id = c.slice(13), v = predTx.get(id); if(v === undefined) _dw.txSig.delete(id); else _dw.txSig.set(id, v); }
            else { if(predMeta[c] === undefined) delete _dw.metaSig[c]; else _dw.metaSig[c] = predMeta[c]; }
          });
          if(vzdano && typeof showToast === 'function') showToast('⚠️ Část změn se nepodařilo uložit (' + vzdano + '×) – zkontroluj velmi dlouhé názvy nebo poznámky');
          if(vzdano < spatne.length) _ffOpakujZapis(10000);
          throw new Error('neuloženo: ' + spatne.join(', '));
        }
      }
      _ffSnimekPozdeji();                       // snímek se základem po potvrzeném zápisu
    }
    // Side-write (vlastní try/catch) – viz výše
    try { if(_hasPartners()) await _shWrite(uid); }
    catch(e){ console.warn('[shared] zápis výřezu selhal:', e); }
    setSyncStatus('ok');
    //  v13.24: výtah pro widget až po uložení seznamu (bez spojení se seznam neuložil → ani výtah)
    if(!jenTx && typeof nakupWidgetZapis==='function') nakupWidgetZapis();
    publishCommunityStats(getData());
  } catch(e) {
    setSyncStatus('error');
    console.error('Save error:', e);
  }
}

function save() {
  if (typeof ffTxIndexZrus === 'function') ffTxIndexZrus();   // v13.16 (TODO-420): data se změnila → index transakcí znovu
  if(viewingUid) return;
  if(typeof syncInvestmentAssets === 'function') syncInvestmentAssets(); // S14: přesuny → finanční aktiva (idempotentní, mění S.assets in-place)
  //  S28 (v12.30, audit body 1 a 20): Zbývá u půjček dopočítat ze splátek (idempotentní) – jakákoli změna
  //  splátky (smazání, úprava, import z banky, Doručené, duplicity) se tak promítne hned.
  if(typeof debtPrepocitejVse === 'function') { try { debtPrepocitejVse(); } catch(e) { console.warn(e); } }
  //  S28 (v12.33): transakce naskenované účtenky jde s jejím datem a obchodem (oprava v editoru účtenky)
  if(typeof rcptOpravVazby === 'function') { try { rcptOpravVazby(); } catch(e) { console.warn(e); } }
  //  S28 (v12.35): transakce účtenky rozdělená podle kategorií a podkategorií položek (staré i nové účtenky)
  if(typeof rcptRozdelVse === 'function') { try { rcptRozdelVse(); } catch(e) { console.warn(e); } }
  if (typeof ffTxIndexZrus === 'function') ffTxIndexZrus();   // v13.16: opravy vazeb účtenek mění data a části na místě
  // FIX (S11): každé uložení = uživatelská akce → vynuť příští render (anti-flicker
  // guard v renderPage by jinak přeskočil změny které _dataSig nezachytí: wallet
  // balance, virtuální cíle, tagy, podkategorie, receipt edity).
  if(typeof _renderForce !== 'undefined') _renderForce = true;
  saveSnapshot(); // Session 11: vždy aktualizuj lokální snapshot (i offline změny)
  if(_isLocalMode) {
    saveLocal();
    setSyncStatus('ok');
    return;
  }
  // TODO-002: Offline detekce – poslední transakce jde i do IndexedDB fronty (přežije zavření appky)
  //  S25 (v11.52): dřív tady save() SKONČIL – offline se do cloudu nezapsalo nic jiného
  //  (úprava, smazání, účtenka, dluh…). Firebase umí zápisy podržet a odeslat po připojení,
  //  proto teď zápis pokračuje normálně dál.
  if (!navigator.onLine && window.OfflineSync) {
    const lastTx = S.transactions?.[S.transactions.length - 1];
    if (lastTx) {
      window.OfflineSync.saveTxOffline(lastTx).then(() => {
        if (typeof showToast === 'function') {
          showToast('⏳ Offline – změny se odešlou po připojení k internetu');
        }
      }).catch(e => console.error('Offline save error:', e));
    }
  }
  clearTimeout(saveTimeout);
  setSyncStatus('syncing');
  saveTimeout = setTimeout(() => {
    saveTimeout = null; // clear BEFORE saving so listener can resume after
    saveToFirebase();
    // TODO-082: Throttled COICOP upload do komunity (max 1× za 5 minut)
    if(typeof uploadCoicopToFirebase === 'function' && !_isLocalMode) {
      clearTimeout(window._coicopUploadTimeout);
      window._coicopUploadTimeout = setTimeout(() => {
        uploadCoicopToFirebase(S.curMonth, S.curYear, getData()).catch(()=>{});
      }, 300000); // 5 minut throttle
    }
  }, 1200);
}

// FIX-063 (Session 8): Pokud uživatel zavře tab/refresh během save debounce (1200ms),
// data se ztratí → při odchodu se čekající zápis odešle hned.
//  S25 (v11.52): DŘÍV sendBeacon na `users/{uid}/data.json`. sendBeacon umí jen POST a POST
//  v REST API Firebase = push: v lepším případě prohlížeč požadavek odmítl (JSON typ), v horším
//  vznikl pod `data` nový náhodný uzel (-N…) s kopií transakcí a účtenek. Skutečná změna se
//  neuložila ani v jednom případě.
//  Navíc na telefonu beforeunload často vůbec nepřijde – appka jde jen do pozadí.
//  Teď: při skrytí appky (přepnutí, zhasnutí, zavření) se čekající zápis pošle okamžitě
//  normální cestou (diff-zápis přes otevřené spojení).
function _ffOdesliHned() {
  if (saveTimeout && !_isLocalMode && !viewingUid) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
    try { saveToFirebase(); } catch (e) { console.error('[Save] okamžitý zápis selhal:', e); }
  }
}
window.addEventListener('beforeunload', _ffOdesliHned);
window.addEventListener('pagehide', _ffOdesliHned);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _ffOdesliHned(); });

// FIX-063: Cache idToken pro sendBeacon (sendBeacon je sync – nemůže await getIdToken)
async function refreshIdTokenCache() {
  try {
    if (window._currentUser && typeof window._currentUser.getIdToken === 'function') {
      window._idTokenCache = await window._currentUser.getIdToken();
    }
  } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'app:refreshIdTokenCache'); /* ignore */ }
}
// Refresh každých 30 minut (Firebase token expirace 1h)
setInterval(refreshIdTokenCache, 30 * 60 * 1000);

function setSyncStatus(status) {
  const dot = document.getElementById('syncDot');
  const txt = document.getElementById('syncStatus');
  if(!dot) return;
  dot.className = 'sync-dot' + (status==='syncing'?' syncing':status==='error'?' error':'');
  if(_isLocalMode) {
    txt.textContent = '📱 Lokální úložiště';
  } else {
    txt.textContent = status==='syncing'?'Ukládám...':status==='error'?'Chyba sync':'Synchronizováno';
  }
}

function updateSidebarUser(user) {
  const email = user.email || '';
  // Jméno: profil > displayName > část e-mailu před @ (ne celý e-mail 2×)
  let name = window._userProfile?.displayName || user.displayName;
  if (!name && email) {
    const local = email.split('@')[0];
    // Pokus o hezčí jméno z e-mailu: jan.havran -> Jan Havran
    name = local.split(/[._-]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
  }
  document.getElementById('sidebarName').textContent = name || email;
  document.getElementById('sidebarEmail').textContent = email;
  const av = document.getElementById('sidebarAvatar');
  const photo = window._userProfile?.photoURL || user.photoURL;
  if(av){
    // FIX-314 (S21, Milan): VÝBĚR AVATARA NEDĚLAL NIC. Fotka z Google účtu se
    //   testovala PRVNÍ – a tu má po přihlášení přes Google skoro každý, takže
    //   emoji avatar nemohl nikdy vyhrát. Uživatel si ho vybral, uložil se do
    //   profilu, ale v sidebaru se nic nezměnilo. Vědomá volba musí přebít
    //   výchozí hodnotu, ne naopak.
    if(window._userProfile?.avatar) {
      av.outerHTML = `<div class="user-avatar-placeholder" id="sidebarAvatar">${window._userProfile.avatar}</div>`;
    } else if(photo) {
      av.outerHTML = `<img src="${photo}" class="user-avatar" id="sidebarAvatar" onerror="this.outerHTML='<div class=user-avatar-placeholder id=sidebarAvatar>👤</div>'">`;
    } else {
      av.outerHTML = `<div class="user-avatar-placeholder" id="sidebarAvatar">👤</div>`;
    }
  }
  // Admin kontrola při každé aktualizaci uživatele
  checkAdminNav();
}

// ══════════════════════════════════════════════════════
//  PROFILE MODAL
// ══════════════════════════════════════════════════════
// S14: emoji avatar (volitelný) – uloží se do profilu a ukáže v sidebaru i rodinném přehledu
const AVATAR_CHOICES = ['🦊','🐱','🐶','🐼','🦁','🐸','🐵','🦉','🐺','🦄','🐯','🐷','🐰','🐨','🐹','🦝','😎','🤓','🥳','🦸','🧙','🧑‍💻','👩‍💼','🌟'];
let _selectedAvatar = '';
function renderAvatarPicker(){
  const el = document.getElementById('profileAvatarPicker'); if(!el) return;
  el.innerHTML = AVATAR_CHOICES.map(e =>
    `<button type="button" onclick="selectAvatar('${e}')" style="font-size:1.35rem;width:42px;height:42px;border-radius:10px;border:2px solid ${_selectedAvatar===e?'var(--accent,#22c55e)':'transparent'};background:var(--surface2,#1a2436);cursor:pointer;line-height:1">${e}</button>`
  ).join('');
}
window.renderAvatarPicker = renderAvatarPicker;
function selectAvatar(e){
  _selectedAvatar = (_selectedAvatar === e) ? '' : e; // druhé kliknutí = zrušit
  renderAvatarPicker();
}
window.selectAvatar = selectAvatar;

// TODO-233: profil se edituje na stránce Můj účet. Tahle funkce zůstává jen
//   pro staré odkazy (uložená stránka v mezipaměti) a odvede uživatele tam,
//   kam patří – dvě místa na úpravu téhož by se rozešla.
function openProfileModal() {
  if (typeof showPage === 'function') showPage('ucet');
}
// TODO-233: ukládání profilu je nově v ucet.js (saveUcetProfil). Tahle funkce
//   zůstává jen kvůli případným starým odkazům – po odstranění modalu by
//   sáhla na neexistující #profileName a spadla, proto rovnou deleguje.
async function saveProfile() {
  if (typeof saveUcetProfil === 'function') return saveUcetProfil();
  if (typeof showPage === 'function') showPage('ucet');
}

// ══════════════════════════════════════════════════════
//  SEED DATA
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
//  FIX-264 (S19, nahlásil Milan): NOVÝ UŽIVATEL BEZ KATEGORIÍ
//
//  seedData() se volalo JEN když v Firebase chyběl CELÝ uzel users/{uid}/data.
//  Ten ale vznikne i jinak – částečným zápisem, migrací, importem, obnovou
//  zálohy nebo prvním uložením čehokoli. Od té chvíle `!snap.exists()` neplatí,
//  seed se nikdy nespustí a uživatel zůstane BEZ KATEGORIÍ, BEZ TYPŮ PLATEB
//  A BEZ PENĚŽENKY. V modalu Přidat transakci není co vybrat a Predikce hlásí
//  „Nejprve přidej kategorie výdajů" – nový uživatel aplikaci zavře.
//
//  Řešení: neptat se „existuje uzel?", ale „má uživatel to, bez čeho aplikace
//  nefunguje?" a chybějící doplnit. Idempotentní – co uživatel má, se nesahá.
function ensureBaseData(){
  const doplneno = [];
  if(!Array.isArray(S.categories) || !S.categories.length){
    if(typeof DEFAULT_CATEGORIES !== 'undefined'){
      S.categories = DEFAULT_CATEGORIES.map(c => ({ ...c }));
      doplneno.push('kategorie');
    }
  }
  if(!Array.isArray(S.payTypes)) S.payTypes = [];
  // Peněženka: bez ní je rozbalovátko prázdné a transakci nelze přiřadit k účtu.
  //   Zakládá se JEDNA neutrální, ne sada, kterou by uživatel musel mazat.
  if(!Array.isArray(S.wallets) || !S.wallets.length){
    S.wallets = [{
      id: (typeof uid === 'function' ? uid() : 'w' + Date.now().toString(36)),
      name: 'Můj účet', type: 'account',
      currency: (typeof baseCur === 'function' ? baseCur() : 'CZK'),
      balance: 0, color: '#60a5fa'
    }];
    doplneno.push('peněženka');
  }
  if(!S.bank) S.bank = { startBalance: 0 };
  return doplneno;
}

function seedData(){
  // Nový uživatel = ČISTÁ aplikace. Žádné fiktivní/demo transakce, dluhy, peněženky, cíle.
  // Pouze sdílené globální prvky z kódu (kategorie, typy plateb) – ty nastavuje admin pro všechny.
  S.transactions = [];
  S.debts        = [];
  S.wallets      = [];
  S.wishes       = [];
  S.projects     = [];
  S.sablony      = [];
  S.nakupList    = [];
  S.assets       = [];
  S.receipts     = [];
  S.birthdays    = [];
  S.payTypes     = [];
  S.bank         = { startBalance: 0 };
  // Sdílené kategorie (globální nastavení od admina) – kopie, ať je uživatel může lokálně upravit
  S.categories   = DEFAULT_CATEGORIES.map(c => ({ ...c }));
}

// ══════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════
//  LOGIN BUTTON EVENT LISTENERS
//  (Bezpečnější než onclick v HTML – funkce jsou zaručeně načteny)
// ══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', function() {
  const btnGoogle = document.getElementById('btnGoogleLogin');
  if(btnGoogle) btnGoogle.addEventListener('click', function() {
    if(window._signInGoogle) window._signInGoogle();
    else if(typeof signInGoogle === 'function') signInGoogle();
    else alert('Firebase se načítá, zkuste za chvíli...');
  });

  const btnLocal = document.getElementById('btnLocalLogin');
  if(btnLocal) btnLocal.addEventListener('click', function() {
    if(typeof showLocalWarning === 'function') showLocalWarning();
  });
});
