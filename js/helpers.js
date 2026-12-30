// FinanceFlow · v13.31 · helpers.js · 2026-12-29
//  HELPERS
// ══════════════════════════════════════════════════════
const fmt=n=>new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(n||0);

// ── COICOP skupiny – globální konstanta (Session 9, ADR-044)
// Definováno zde v helpers.js aby bylo dostupné ve stats.js, projects.js i receipts.js.
// receipts.js má vlastní kopii COICOP_GROUPS_DEF – při konfliktu má přednost tato (helpers.js se načítá dříve).
if(typeof COICOP_GROUPS_DEF === 'undefined'){
  window.COICOP_GROUPS_DEF = [
    {id:1,  name:'Potraviny a nealkoholické nápoje',     icon:'🛒', color:'#4ade80', avg_osoba:3300, avg_domacnost:7920, groups:['01.1 Potraviny','01.2 Nealkoholické nápoje']},
    {id:2,  name:'Alkoholické nápoje, tabák',            icon:'🍺', color:'#f59e0b', avg_osoba:620,  avg_domacnost:1490, groups:['02.1 Alkoholické nápoje','02.2 Služby pro výrobu alkoholu','02.3 Tabákové výrobky','02.4 Narkotika']},
    {id:3,  name:'Odívání a obuv',                       icon:'👗', color:'#f472b6', avg_osoba:700,  avg_domacnost:1680, groups:['03.1 Oděvy','03.2 Obuv']},
    {id:4,  name:'Bydlení, voda, energie, paliva',       icon:'🏠', color:'#60a5fa', avg_osoba:5200, avg_domacnost:12480, groups:['04.1 Nájemné z bytu','04.3 Běžná údržba a opravy bytu','04.4 Dodávka vody a jiné služby','04.5 Elektřina, plyn a ostatní paliva']},
    {id:5,  name:'Vybavení domácnosti, údržba',          icon:'🛋️', color:'#a78bfa', avg_osoba:1100, avg_domacnost:2640, groups:['05.1 Nábytek a vybavení','05.2 Bytový textil','05.3 Domácí spotřebiče','05.4 Sklo, nádobí a potřeby','05.5 Nářadí pro dům a zahradu','05.6 Běžná údržba domácnosti']},
    {id:6,  name:'Zdraví',                               icon:'💊', color:'#f87171', avg_osoba:900,  avg_domacnost:2160, groups:['06.1 Léčiva a zdravotnické potřeby','06.2 Ambulantní služby','06.3 Nemocniční služby']},
    {id:7,  name:'Doprava',                              icon:'🚗', color:'#fb923c', avg_osoba:2400, avg_domacnost:5760, groups:['07.1 Nákup vozidel','07.2 Provoz osobní dopravy','07.3 Dopravní služby']},
    {id:8,  name:'Informace a komunikace',               icon:'📱', color:'#34d399', avg_osoba:750,  avg_domacnost:1800, groups:['08.1 Poštovní služby','08.2 Telefon a zařízení','08.3 Internet a informační služby']},
    {id:9,  name:'Rekreace, sport a kultura',            icon:'🎭', color:'#e879f9', avg_osoba:1900, avg_domacnost:4560, groups:['09.1 Audiovizuální a IT zařízení','09.2 Sport, zahrada, mazlíčci','09.3 Rekreační a kulturní služby','09.4 Tisk, knihy, papírnictví','09.5 Dovolené (balíčky)']},
    {id:10, name:'Vzdělávání',                           icon:'📚', color:'#2dd4bf', avg_osoba:250,  avg_domacnost:600,  groups:['10.x Vzdělávání (předškolní až vysokoškolské)']},
    {id:11, name:'Stravování a ubytování',               icon:'🍽️', color:'#facc15', avg_osoba:1500, avg_domacnost:3600, groups:['11.1 Stravovací služby','11.2 Ubytovací služby']},
    {id:12, name:'Pojištění a finanční služby',          icon:'🛡️', color:'#94a3b8', avg_osoba:900,  avg_domacnost:2160, groups:['12.1 Pojištění','12.2 Finanční služby']},
    {id:13, name:'Osobní péče, sociální ochrana, různé', icon:'🧴', color:'#cbd5e1', avg_osoba:1100, avg_domacnost:2640, groups:['13.1 Osobní péče','13.2 Sociální ochrana','13.3 Jiné zboží a služby']},
  ];
}

// Session 10: 3. úroveň COICOP (třídy) – mapa „kód skupiny → třídy".
// Reprezentativní výběr dle CZ-COICOP 2018 (platná od 1.1.2024). Slouží pro
// rozklikávací strom oddíl → skupina → třída v Komunitním přehledu.
if(typeof window.COICOP_CLASSES === 'undefined'){
  window.COICOP_CLASSES = {
    '01.1':['01.1.1 Pekárenské výrobky a obiloviny','01.1.2 Maso','01.1.3 Ryby a mořské plody','01.1.4 Mléko, sýry a vejce','01.1.5 Oleje a tuky','01.1.6 Ovoce','01.1.7 Zelenina','01.1.8 Cukr, marmeláda, sladkosti','01.1.9 Ostatní potravinářské výrobky'],
    '01.2':['01.2.1 Káva, čaj a kakao','01.2.2 Minerální vody, nealko nápoje, šťávy'],
    '02.1':['02.1.1 Lihoviny','02.1.2 Víno','02.1.3 Pivo'],
    '02.3':['02.3.0 Tabákové výrobky'],
    '03.1':['03.1.1 Oděvní materiály','03.1.2 Oděvy','03.1.3 Ostatní oděvní doplňky','03.1.4 Čištění a opravy oděvů'],
    '03.2':['03.2.1 Obuv','03.2.2 Opravy obuvi'],
    '04.1':['04.1.1 Skutečné nájemné za bydlení'],
    '04.3':['04.3.1 Materiály pro údržbu bytu','04.3.2 Služby pro údržbu bytu'],
    '04.4':['04.4.1 Dodávka vody','04.4.2 Sběr odpadu','04.4.3 Stočné','04.4.4 Ostatní služby bydlení'],
    '04.5':['04.5.1 Elektřina','04.5.2 Plyn','04.5.3 Tekutá paliva','04.5.4 Tuhá paliva','04.5.5 Teplo'],
    '05.1':['05.1.1 Nábytek a bytové zařízení','05.1.2 Koberce a podlahové krytiny'],
    '05.3':['05.3.1 Velké domácí spotřebiče','05.3.2 Malé domácí spotřebiče','05.3.3 Opravy spotřebičů'],
    '06.1':['06.1.1 Léčiva','06.1.2 Ostatní zdravotnické výrobky','06.1.3 Léčebné a protetické přístroje'],
    '06.2':['06.2.1 Lékařské služby','06.2.2 Stomatologické služby','06.2.3 Paramedicínské služby'],
    '07.1':['07.1.1 Motorová vozidla','07.1.2 Motocykly','07.1.3 Jízdní kola'],
    '07.2':['07.2.1 Náhradní díly','07.2.2 Pohonné hmoty a maziva','07.2.3 Údržba a opravy','07.2.4 Ostatní služby'],
    '07.3':['07.3.1 Železniční doprava','07.3.2 Silniční doprava','07.3.3 Letecká doprava','07.3.4 Vodní doprava'],
    '08.2':['08.2.1 Telefonní přístroje','08.2.2 Telefonní služby'],
    '08.3':['08.3.1 Internetové připojení','08.3.2 Balíčky telekomunikačních služeb'],
    '09.1':['09.1.1 Audiovizuální zařízení','09.1.2 Počítače a příslušenství','09.1.3 Nosiče a software'],
    '09.2':['09.2.1 Sportovní a kempinkové vybavení','09.2.2 Zahrada a domácí mazlíčci'],
    '09.3':['09.3.1 Rekreační a sportovní služby','09.3.2 Kulturní služby (kino, divadlo)'],
    '09.4':['09.4.1 Knihy','09.4.2 Noviny a časopisy','09.4.3 Papírenské zboží'],
    '11.1':['11.1.1 Restaurace, kavárny','11.1.2 Jídelny a závodní stravování'],
    '11.2':['11.2.0 Ubytovací služby'],
    '12.1':['12.1.1 Životní pojištění','12.1.2 Pojištění bydlení','12.1.3 Pojištění zdraví','12.1.4 Pojištění dopravy'],
    '12.2':['12.2.1 Poplatky finančních institucí','12.2.2 Ostatní finanční služby'],
    '13.1':['13.1.1 Kadeřnictví a osobní péče','13.1.2 Elektrické přístroje pro péči','13.1.3 Výrobky pro osobní péči'],
    '13.3':['13.3.1 Jiné osobní potřeby','13.3.2 Sociální ochrana','13.3.3 Ostatní služby'],
  };
}

// Formátování s desetinnými místy – pro účtenky a transakce
const fmtP=n=>{
  const num=parseFloat(n)||0;
  // Pokud je celé číslo, zobraz bez desetinných míst
  if(Number.isInteger(num)) return new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(num);
  // Jinak zobraz max 2 desetinná místa
  return new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2}).format(num);
};
const fmtD=s=>new Date(s).toLocaleDateString('cs-CZ',{day:'numeric',month:'short'});
// FIX (S14): syntetické ID transakcí (debt-payment, transfer) nemají vlastní kategorii v datech
// uživatele → dřív se zobrazovalo „?". Built-in fallback dá čitelný název/ikonu i bez kategorie.
const getCat=(id,cats)=>(cats||getData().categories||[]).find(c=>c.id===id)
  || (id==='debt-payment' ? {name:'Splátka', icon:'💳', color:'#b45309', subs:[]}
  :  id==='transfer'      ? {name:'Přesun',  icon:'🔄', color:'#818cf8', subs:[]}
  :  {name:'?',icon:'📋',color:'#666',subs:[]});

// S14: když uživatel napíše novou podkategorii přímo v transakci, přidej ji do kategorie,
// aby šla filtrovat v Transakcích a příště nabídnout jako chip (jinak by zůstala jen jako text na transakci).
function ensureSubcat(catId, sub){
  if(!catId || !sub) return;
  const cat = (S.categories||[]).find(c=>c.id===catId);
  if(!cat) return;
  if(!Array.isArray(cat.subs)) cat.subs = [];
  const s = (''+sub).trim();
  if(s && !cat.subs.includes(s)) cat.subs.push(s);
}
const uid=()=>'id'+Date.now()+Math.random().toString(36).slice(2,6);
// FIX-056: Generátor numerických ID transakcí odolný proti kolizím.
// Date.now() vrací ms-přesné timestampy → při batch importu nebo dvojkliku se může opakovat.
// Přidáme 4-bit random suffix (0-15) → 16× nižší šance kolize ve stejné ms.
// Číslo zůstane bezpečně v Number rangu (max ~5e16, JS limit 2^53 ≈ 9e15... ale skutečné Date.now()*16 ~2.7e13).
//  v13.03 (audit A1): id roste vždy aspoň o 1 – import stovek řádků v jedné milisekundě dával stejná id (ze 120 řádků
//  jen 38 různých) a synchronizace pak část transakcí přepsala.
let _genTxIdPosledni=0;
function genTxId(){let id=Date.now()*16+Math.floor(Math.random()*16);if(id<=_genTxIdPosledni)id=_genTxIdPosledni+1;_genTxIdPosledni=id;return id;}
function hexA(hex,a){const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return`rgba(${r},${g},${b},${a})`;}
// ══════════════════════════════════════════════════════
//  v13.16 (TODO-420, audit S30 A4): INDEX TRANSAKCÍ – „šuplíky“ podle měsíce.
//  getTx a getActual dřív při KAŽDÉM volání procházely všechny transakce (a getActual navíc hledal
//  rozdělené platby O(n²)). Predikce, Obraz, Skóre a Report je volají stovky až tisíce krát za jedno
//  vykreslení → s několika lety dat sekundy na telefonu.
//  Teď se transakce jednou roztřídí podle měsíce (stejně jako dřív: new Date(t.date) → getMonth/getFullYear)
//  a volání sáhne rovnou do šuplíku. Pořadí v šuplíku = pořadí v datech (výsledky beze změny).
//  Platnost indexu (bezpečně krátká):
//   · klíč = pole transakcí (WeakMap) + jeho délka → jiné pole (sync, partner, filtr) = nový index;
//   · ffTxIndexZrus() – volá save() a renderPage() (úprava na místě, pak uložení a vykreslení);
//   · sám se zahodí na konci úlohy (setTimeout 0) – nic neleží v paměti mezi kliknutími.
//  getTx vrací KOPII šuplíku (volající ji smí řadit / měnit).
// ══════════════════════════════════════════════════════
let _ffMesIdx = new WeakMap(), _ffMesIdxCas = null;
function ffTxIndexZrus() { _ffMesIdx = new WeakMap(); }
if (typeof window !== 'undefined') window.ffTxIndexZrus = ffTxIndexZrus;
function _ffTxIndex(txs) {
  let ix = _ffMesIdx.get(txs);
  if (ix && ix.n === txs.length) return ix;
  const mes = new Map(), splitRodice = new Set(), splitDeti = new Set();
  for (let i = 0; i < txs.length; i++) {
    const t = txs[i]; if (!t) continue;
    const d = new Date(t.date), k = d.getFullYear() * 12 + d.getMonth();
    if (k === k) { let b = mes.get(k); if (!b) mes.set(k, b = []); b.push(t); }   // k === k: bez neplatných dat (NaN)
    if (t.splitId) (t.splitParent ? splitRodice : splitDeti).add(t.splitId);
  }
  //  rozdělené platby, které mají části (rodič se pak nepočítá – části pokrývají celou sumu)
  const splitSDetmi = new Set([...splitRodice].filter(sid => splitDeti.has(sid)));
  ix = { n: txs.length, mes, splitSDetmi };
  _ffMesIdx.set(txs, ix);
  if (!_ffMesIdxCas && typeof setTimeout === 'function') _ffMesIdxCas = setTimeout(() => { _ffMesIdxCas = null; ffTxIndexZrus(); }, 0);
  return ix;
}
//  šuplík jen pro platný měsíc 0–11 a celý rok – jinak (12, −1, '3') původní chování (prázdno / 0)
function _ffMesOk(m, y) { return Number.isInteger(m) && m >= 0 && m <= 11 && Number.isInteger(y); }
function _ffTxMesic(txs, m, y) {
  const b = _ffTxIndex(txs).mes.get(y * 12 + m);
  return b || [];
}
const getTx=(m,y,data)=>{const D=data||getData();const txs=D.transactions||[];
  const mm=(m!==undefined?m:S.curMonth), yy=(y!==undefined?y:S.curYear);
  //  nečíselný měsíc/rok (staré volání) → původní cesta, ať se nic nezmění
  if(!_ffMesOk(mm,yy)) return txs.filter(t=>{const d=new Date(t.date);return d.getMonth()===mm&&d.getFullYear()===yy;});   // původní cesta
  return _ffTxMesic(txs,mm,yy).slice();};
// FIX-069 (Session 8): isBalancing transakce (EUR vyrovnávací úhrady) se nepočítají do příjmů/výdajů.
// Jsou evidovány v databázi pro úplnost výpisu, ale nesmí ovlivnit finanční statistiky.
// S12.1h: PŘESUNY mezi peněženkami (spoření, banka…) NEJSOU příjem ani výdaj – jen pohyb majetku.
// Pár transakcí sdílí transferId; zůstatky peněženek je započítávají (computeWalletBalance), statistiky NE.
// Set ID kategorií typu 'transfer' (Přesuny) – rebuilduje se z dat (rebuildTransferCatIds).
window._transferCatIds = window._transferCatIds || new Set();
function rebuildTransferCatIds(){
  try {
    const cats = (typeof getData==='function' ? getData().categories : (window.S&&S.categories)) || [];
    window._transferCatIds = new Set(cats.filter(c=>c.type==='transfer').map(c=>c.id));
  } catch(_) { window._transferCatIds = new Set(); }
}

// Spočítá kolik peněz přiteklo do každé transfer-kategorie (Investice, Rezerva...).
// Vrací per kategorii: total (kumulativně), month (tento měsíc), a součet podle cílové skupiny aktiv.
// Výdaj v transfer-kategorii = peníze SEM (do investice), Příjem = peníze VEN (výběr). Net = výdaje - příjmy.
function computeTransferTotals(D){
  D = D || (typeof getData==='function'?getData():{});
  const cats = (D.categories||[]).filter(c=>c.type==='transfer');
  const txs = (D.transactions||[]).filter(t=>!t.splitParent && !t.isBalancing);
  const now = new Date();
  const curM = now.getMonth(), curY = now.getFullYear();
  // Mapa kategorie -> skupina aktiv (investment / savings). Po migraci mají kategorie
  // staré ID (cat10 apod.), proto klasifikujeme i podle NÁZVU – jinak Investice spadne
  // do fallbacku isSaving=savings a velké číslo Investice ukáže 0 (FIX-S14).
  const ASSET_GROUP = { cat_t_invest:'investment', cat_t_trading:'investment', cat_t_funds:'investment',
                        cat_t_reserve:'savings', cat_t_savings:'savings', cat_t_pension:'savings' };
  const _nm = s => (s||'').trim().toLowerCase();
  const INVEST_NAMES = ['investice','trading','fondy','akcie','etf','krypto','podílové fondy'];
  const SAVE_NAMES = ['spoření','sporeni','finanční rezerva','financni rezerva','rezerva','penzijko','penzijní','penzijni'];
  // FIX-286 (S20, Milan): „Virtuální přesun" nebyl v žádném seznamu a spadl do
  //   fallbacku 'investment' – vklad do cíle se proto na Dashboardu započítal
  //   do „Investice" („tento měsíc +19 500"). Odložit si peníze na cíl ale není
  //   investice, je to přehození v rámci vlastních peněz (viz FIX-285).
  const isVirtualCat = c => /virtuáln|virtualn/.test(_nm(c.name));
  const groupOf = c => isVirtualCat(c) ? 'virtual'
    : (ASSET_GROUP[c.id]
    || (INVEST_NAMES.includes(_nm(c.name)) ? 'investment'
    :  SAVE_NAMES.includes(_nm(c.name)) ? 'savings'
    :  (c.isSaving ? 'savings' : 'investment')));
  const perCat = {};
  cats.forEach(c=>{ perCat[c.id] = {id:c.id, name:c.name, icon:c.icon, color:c.color, total:0, month:0,
                                    group: groupOf(c)}; });
  txs.forEach(t=>{
    const cid = t.catId||t.category;
    if(!perCat[cid]) return;
    //  S28 (v12.31, audit bod 3): částka v Kč – vklad 100 € z eurové peněženky se dřív sečetl jako 100 Kč
    //  (t.amount je v měně peněženky). txCZK jako všechny ostatní součty.
    const amt = (typeof txCZK==='function') ? txCZK(t, D) : (t.amount||t.amt||0);
    const sign = (t.type==='income') ? -1 : 1; // příjem = výběr (mínus), výdaj = vklad (plus)
    perCat[cid].total += sign*amt;
    const d = new Date(t.date);
    if(d.getMonth()===curM && d.getFullYear()===curY) perCat[cid].month += sign*amt;
  });
  // Souhrn podle skupiny
  const byGroup = { investment:{total:0,month:0}, savings:{total:0,month:0}, virtual:{total:0,month:0} };  // FIX-286
  Object.values(perCat).forEach(p=>{
    if(byGroup[p.group]){ byGroup[p.group].total += p.total; byGroup[p.group].month += p.month; }
  });
  const grandTotal = Object.values(perCat).reduce((a,p)=>a+p.total,0);
  const grandMonth = Object.values(perCat).reduce((a,p)=>a+p.month,0);
  return { perCat:Object.values(perCat), byGroup, grandTotal, grandMonth };
}
// Přesun = klasický převod mezi peněženkami (transferId/category transfer) NEBO transakce v kategorii typu 'transfer'.
const isTransferTx=t=>!!(t&&(t.transferId||t.catId==='transfer'||t.category==='transfer'||(window._transferCatIds&&window._transferCatIds.has(t.catId||t.category))));
// v8.58 (TODO-144): částka transakce v ZÁKLADNÍ MĚNĚ (CZK). Priorita:
// 1) t.amtCZK – zafixovaná hodnota z okamžiku vložení/editace (kurz banky, ručně upravitelná, už se nepřepočítává)
// 2) peněženka v CZK (nebo bez peněženky) → amount
// 3) cizí peněženka bez fixace (staré transakce) → fallback živým kurzem ČNB (toCZK)
const txCZK=(t,data)=>{
  if(t&&t.amtCZK!=null&&isFinite(t.amtCZK))return t.amtCZK;
  const amt=(t&&(t.amount||t.amt))||0;
  if(!t||!t.wallet)return amt;
  // FIX-280 (S20): když volající nepředá D (děje se na ~28 místech), fallback
  //   sahal rovnou do S.wallets – tedy do peněženek PŘIHLÁŠENÉHO uživatele.
  //   Při prohlížení partnera (viewingUid) tak jeho eurová transakce nenašla
  //   peněženku, spadla na CZK a sečetla se v nominále. Fallback teď respektuje
  //   viewingUid stejně jako getData(). Sáháme na partnerData přímo, ne přes
  //   getData() – ten při viewingUid staví Object.assign nový objekt a txCZK
  //   běží ve smyčkách nad tisíci transakcemi.
  //   Explicitní D má pořád přednost a je jediné správné řešení tam, kde se
  //   cizí data zpracovávají BEZ viewingUid (rodinný souhrn – viz computeBank).
  const ws=(data&&data.wallets)
    ||((typeof viewingUid!=='undefined'&&viewingUid&&typeof partnerData!=='undefined'&&partnerData[viewingUid]&&partnerData[viewingUid].data&&partnerData[viewingUid].data.wallets)||null)
    ||(typeof S!=='undefined'&&S&&S.wallets)||[];
  const w=ws.find(x=>x.id===t.wallet);
  const cur=(w&&w.currency)?w.currency:'CZK';
  if(cur==='CZK')return amt;
  return (typeof toCZK==='function')?toCZK(amt,cur):amt;
};
window.txCZK=txCZK;
// v8.60 (TODO-150, ADR-080): ZÁKLADNÍ MĚNA UŽIVATELE (CZK/EUR/USD/GBP/PLN).
// Interní kanonická měna zůstává CZK (amtCZK, rozpočty, cíle – žádná migrace dat).
// Základní měna je ZOBRAZOVACÍ vrstva: CZK hodnoty se před zobrazením převedou
// živým kurzem ČNB (_FX_RATES) a dostanou symbol měny. Nastavení: _settings.currency.
const CUR_SYMS={CZK:'Kč',EUR:'€',USD:'$',GBP:'£',PLN:'zł'};
const baseCur=()=> (typeof _settings!=='undefined'&&_settings&&_settings.currency)||'CZK';
const baseRate=()=>{const c=baseCur();if(c==='CZK')return 1;const r=(typeof _FX_RATES!=='undefined'&&_FX_RATES[c]);return (r&&isFinite(r)&&r>0)?r:1;}; // Kč za 1 jednotku základní měny
const czkToBase=v=>(v||0)/baseRate();
const curSym=c=>CUR_SYMS[c||baseCur()]||(c||baseCur());
const fmtB=v=>`${fmt(czkToBase(v))} ${curSym()}`;   // CZK hodnota → „1 234 €" v základní měně (celá čísla)
//  v12.50 (Milan: „20 620 Kč se zalamuje“, „−7 992,… ani na šířku se nezobrazila celá částka“): číslo v dlaždici
//  se vejde vždy celé – písmo se zmenší podle délky textu a šířky dlaždice (dlaždice musí mít container-type:inline-size).
function ffCisloStyl(text, maxRem, sirkaZnaku) {
  const n = Math.max(4, String(text == null ? '' : text).length);
  return `font-size:clamp(.5rem,${(96 / (n * (sirkaZnaku || 0.74))).toFixed(1)}cqi,${maxRem || 1.1}rem);white-space:nowrap`;
}
window.ffCisloStyl = ffCisloStyl;
const fmtBP=v=>`${fmtP(czkToBase(v))} ${curSym()}`; // přesná varianta (desetiny)
//  v12.85 (Výživa fáze 3, Milan: „energie má 2 formy: kJ a kcal“): vždy obě jednotky.
//  kj z obalu (OFF energy-kj_100g) má přednost, jinak dopočet 1 kcal = 4,184 kJ.
function ffKj(kcal, kj) { const a = parseFloat(kj); if (isFinite(a) && a > 0) return a; const b = parseFloat(kcal); return isFinite(b) ? b * 4.184 : null; }
function ffEnergie(kcal, kj) {
  const c = parseFloat(kcal); if (!isFinite(c)) return '';
  const f = v => Math.round(v).toLocaleString('cs-CZ');
  return `${f(ffKj(c, kj))} kJ / ${f(c)} kcal`;
}
window.ffKj = ffKj; window.ffEnergie = ffEnergie;
// ══════════════════════════════════════════════════════════════════════
//  v12.90 · CENOVÉ ROZPĚTÍ A SKRYTÁ AKCE Z REGÁLU (Milan: „akční cena z regálu na účtence vidět
//  není; když pak koupím za plnou cenu, vypadá to na zdražení, přitom se cena vrátila na původní“)
//  Akce = krátký PROPAD ceny: aspoň o 15 % pod sousedním nákupem (předchozím nebo dalším) a NE trvalá
//  nová úroveň. Trvalá úroveň = jiný nákup za podobnou cenu (±5 %) aspoň 30 dní od tohoto a mezi
//  nimi nic dražšího (zlevnění / zdražení, které vydrželo). Sleva na účtence je akce vždy.
//  Potřebuje aspoň 3 nákupy bez slevy na účtence – ze 2 cen akci od zdražení poznat nejde.
//  Zdražení = změna BĚŽNÉ ceny (první → poslední nákup mimo akci), takže ho neoklame ani první,
//  ani poslední nákup v akci.
// ══════════════════════════════════════════════════════════════════════
const CENA_AKCE_PRAH = 0.85, CENA_AKCE_PODOBNA = 0.05, CENA_AKCE_TRVA_DNI = 30, CENA_AKCE_MIN = 3;
//  body: [{ ts, cena, sleva?, qty?, ... }] v libovolném pořadí → nové pole seřazené podle času,
//  každý bod navíc { akce: 'uctenka' | 'regal' | null, bezna: běžná cena, se kterou se srovnal }
function cenaAkce(body) {
  const b = (body || []).filter(x => x && x.cena > 0 && isFinite(x.ts)).map(x => Object.assign({}, x)).sort((a, c) => a.ts - c.ts);
  b.forEach(x => { x.akce = x.sleva ? 'uctenka' : null; x.bezna = null; });
  const R = b.filter(x => !x.akce);
  if (R.length < CENA_AKCE_MIN) return b;
  const den = 86400000;
  R.forEach((x, i) => {
    const ref = Math.max(R[i - 1] ? R[i - 1].cena : 0, R[i + 1] ? R[i + 1].cena : 0);
    if (!(ref > 0) || x.cena > ref * CENA_AKCE_PRAH) return;
    const trvala = R.some((y, j) => {
      if (j === i || Math.abs(y.cena - x.cena) > x.cena * CENA_AKCE_PODOBNA || Math.abs(y.ts - x.ts) < CENA_AKCE_TRVA_DNI * den) return false;
      const a = Math.min(i, j), c = Math.max(i, j);
      for (let k = a + 1; k < c; k++) if (R[k].cena > x.cena * (1 + CENA_AKCE_PODOBNA)) return false;
      return true;
    });
    if (!trvala) { x.akce = 'regal'; x.bezna = ref; }
  });
  return b;
}
//  Rozpětí: { body, min, max, bezna (poslední běžná), prvniBezna, zmena % běžné ceny | null,
//  akci, akciRegal, usetrenoRegal (odhad: (běžná − zaplacená) × počet) }
function cenaRozpeti(body) {
  const b = cenaAkce(body); if (!b.length) return null;
  const reg = b.filter(x => !x.akce), ceny = b.map(x => x.cena);
  const p0 = reg[0] || null, p1 = reg[reg.length - 1] || null;
  return { body: b, min: Math.min(...ceny), max: Math.max(...ceny), bezna: p1 ? p1.cena : null, prvniBezna: p0 ? p0.cena : null,
    zmena: p0 && p1 && p0 !== p1 && p0.cena > 0 ? (p1.cena - p0.cena) / p0.cena * 100 : null,
    akci: b.filter(x => x.akce).length, akciRegal: b.filter(x => x.akce === 'regal').length,
    usetrenoRegal: b.filter(x => x.akce === 'regal').reduce((s, x) => s + (x.bezna - x.cena) * (x.qty || 1), 0) };
}
window.cenaAkce = cenaAkce; window.cenaRozpeti = cenaRozpeti;
window.baseCur=baseCur;window.baseRate=baseRate;window.czkToBase=czkToBase;window.curSym=curSym;window.fmtB=fmtB;window.fmtBP=fmtBP;
// ══════════════════════════════════════════════════════════════════════
//  v13.23 (audit A15) · TICHÉ CHYBY. Prázdný catch chybu spolkl a nikdo se o ní nedozvěděl (tak se půl roku
//  schovávala osobní inflace ve Finančním obrazu). Appka jede dál jako dřív, ale chyba se zapíše do konzole
//  a do Sentry – každé místo jednou za návštěvu, nejvýš 15, bez výpadků internetu a zrušených požadavků.
//  Nový catch pište: catch (e) { if(typeof ffChyba==='function')ffChyba(e,'soubor:funkce'); }
// ══════════════════════════════════════════════════════════════════════
const _ffChybyVideno = new Set();
const FF_CHYBY_MAX = 15;
function ffChybaSitova(e) {
  const t = String((e && (e.name + ' ' + e.message)) || e || '');
  return /AbortError|NotAllowedError|Failed to fetch|NetworkError|Load failed|network|timeout|offline|client is offline/i.test(t)
    || (typeof navigator !== 'undefined' && navigator.onLine === false);
}
function ffChyba(e, kde) {
  try {
    if (_ffChybyVideno.has(kde) || ffChybaSitova(e)) return;
    _ffChybyVideno.add(kde);
    console.warn('[tichá chyba] ' + kde, e);
    if (_ffChybyVideno.size > FF_CHYBY_MAX) return;
    const w = typeof window !== 'undefined' ? window : {};
    if (w.Sentry && typeof w.Sentry.captureException === 'function')
      w.Sentry.captureException(e instanceof Error ? e : new Error(String(e)), { level: 'warning', tags: { ticha: kde } });
  } catch (x) {}
}
if (typeof window !== 'undefined') window.ffChyba = ffChyba;

// v8.58 (TODO-144/146): součty v základní měně (CZK) přes txCZK – cizí peněženky se už nesčítají 1:1 jako Kč.
const incSum=(txs,data)=>txs.filter(t=>t.type==='income'&&!t.isBalancing&&!t.splitParent&&!isTransferTx(t)).reduce((a,t)=>a+txCZK(t,data),0);
//  v13.23 (Milan: „tak velké příjmy ani výdaje nemám“): jedno pravidlo, co se počítá do příjmů a výdajů –
//  bez přesunů, bez celku rozdělené platby (počítají se její části) a bez vyrovnání. Stejné jako incSum / expSum.
const txDoSouctu=t=>!!t&&!t.isBalancing&&!t.splitParent&&!isTransferTx(t);
window.txDoSouctu=txDoSouctu;
const expSum=(txs,data)=>txs.filter(t=>t.type==='expense'&&!t.isBalancing&&!t.splitParent&&!isTransferTx(t)).reduce((a,t)=>a+txCZK(t,data),0);
// FIX-073 (Session 8): getActual opraveno - čte t.amount||t.amt||0 (PDF transakce mají 'amount', starší mají 'amt').
// Původně čteno jen t.amt → transakce z PDF importu byly ignorovány (vrátilo 0) → Treemap prázdná, výdaje chybí.
// Také přidán isBalancing filter – vyrovnávací transakce se nezapočítávají.
// FIX-120 (Session 11): Split double counting – split parent s existujícími children se NEpočítá (children pokrývají celou částku).

// ── parseTxTags: bezpečně převede t.tags na array (string nebo array vstup)
// addReceiptAsTx ukládá tags jako STRING ("sladkost nákup"), editace transakce jako ARRAY
//  v12.42 (TODO-374): + modré tagy CELÉHO nákupu z editoru účtenky (t.tagyNakup). Účtenková transakce
//  má v t.tags zelené druhy z položek (text) – modré tagy proto žijí vedle nich, ne místo nich.
// ══════════════════════════════════════════════════════
//  v12.54 (Milan): VÍCESLOVNÉ TAGY. Dřív se tagy dělily mezerou, takže druh „Hotová jídla“ skončil na stránce
//  Tagy jako #Hotová a #jídla a ručně nešel napsat tag o dvou slovech.
//  • modré tagy (ruční): oddělovač je # , ; nebo nový řádek – mezera je součást tagu („#letní dovolená #děti“)
//  • zelené druhy položky (it.tag): jeden druh, víc druhů jen přes čárku
//  • zelené druhy transakce (text t.tags): nově „Pečivo, Hotová jídla“; starý zápis s mezerami se rozplete
//    podle položek účtenky, a kde nejsou (části rozdělené účtenky), podle známých druhů
// ══════════════════════════════════════════════════════
function ffTagyRozdel(text) {
  return String(text == null ? '' : text).split(/[#,;\n]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
function ffDruhyPolozky(it) {
  return (it && it.tag) ? String(it.tag).split(/[,;]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
}
let _ffZnameDruhyKes = null;
function ffZnameDruhy() {
  const D = (typeof S !== 'undefined' && S) ? S : {};
  const sig = ((D.transactions || []).length) + ':' + ((D.receipts || []).length);
  if (_ffZnameDruhyKes && _ffZnameDruhyKes.sig === sig) return _ffZnameDruhyKes.mn;
  const mn = new Set();
  const pridej = it => ffDruhyPolozky(it).forEach(d => { if (/\s/.test(d)) mn.add(d.toLowerCase()); });
  (D.transactions || []).forEach(t => (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(pridej));
  (D.receipts || []).forEach(r => ((r && r.items) || []).forEach(pridej));
  try { if (typeof taxSeznam === 'function') taxSeznam().forEach(z => { if (z && z.nazev && /\s/.test(z.nazev)) mn.add(String(z.nazev).toLowerCase()); }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'helpers:ffZnameDruhy');}
  _ffZnameDruhyKes = { sig, mn };
  return mn;
}
//  Text druhů → pole. S čárkou je to jasné; bez ní se skládají nejdelší známé víceslovné druhy.
function ffDruhyZTextu(text, znama) {
  const s = String(text || '').trim();
  if (!s) return [];
  if (/[,;]/.test(s)) return [...new Set(s.split(/[,;]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))];
  const sl = s.split(/\s+/), out = [], zn = znama || ffZnameDruhy();
  for (let i = 0; i < sl.length;) {
    let vzato = 1;
    for (let k = Math.min(5, sl.length - i); k >= 2; k--) {
      if (zn.has(sl.slice(i, i + k).join(' ').toLowerCase())) { vzato = k; break; }
    }
    out.push(sl.slice(i, i + vzato).join(' ')); i += vzato;
  }
  return [...new Set(out)];
}
//  Zelené druhy transakce: z položek účtenky (přesně), jinak z textu t.tags
function txDruhy(t) {
  if (!t) return [];
  const pol = Array.isArray(t.receiptItems) ? t.receiptItems : [];
  if (pol.length) {
    const out = []; pol.forEach(it => ffDruhyPolozky(it).forEach(d => { if (!out.includes(d)) out.push(d); }));
    if (out.length || typeof t.tags !== 'string') return out;
  }
  if (typeof t.tags !== 'string' || !t.tags) return [];
  const zn = new Set(ffZnameDruhy()); pol.forEach(it => ffDruhyPolozky(it).forEach(d => zn.add(d.toLowerCase())));
  return ffDruhyZTextu(t.tags, zn);
}
if (typeof window !== 'undefined') Object.assign(window, { ffTagyRozdel, ffDruhyPolozky, ffDruhyZTextu, ffZnameDruhy, txDruhy });
function parseTxTags(t) {
  if (!t) return [];
  let out = [];
  if (Array.isArray(t.tags)) out = t.tags.slice();
  else if (typeof t.tags === 'string' && t.tags) out = (typeof txDruhy === 'function') ? txDruhy(t) : t.tags.split(/[\s,]+/).filter(Boolean);   // v12.54: víceslovné druhy
  if (Array.isArray(t.tagyNakup) && t.tagyNakup.length) out = [...new Set([...out, ...t.tagyNakup])];
  return out;
}
window.parseTxTags = parseTxTags;
//  v12.42: modré tagy položek účtenky (it.tagy) – zvlášť, protože se v Tagy počítají jen částkou položky
function txTagyPolozek(t) {
  const out = new Set();
  (t && Array.isArray(t.receiptItems) ? t.receiptItems : []).forEach(it => (it && Array.isArray(it.tagy) ? it.tagy : []).forEach(g => g && out.add(g)));
  return [...out];
}
//  Všechny tagy transakce pro hledání a filtr: zelené druhy, ruční / celého nákupu i tagy položek
function txVsechnyTagy(t) { return [...new Set([...parseTxTags(t), ...txTagyPolozek(t)])]; }
//  Text, ve kterém hledá pole „🔍 Název / poznámka“: název, poznámka, poznámka nákupu, názvy a poznámky položek
function txHledanyText(t) {
  if (!t) return '';
  const pol = Array.isArray(t.receiptItems) ? t.receiptItems : [];
  return [t.name, t.note, t.poznamkaNakup, ...pol.map(it => it && [it.name, it.nazev, it.poznamka].filter(Boolean).join(' '))]
    .filter(Boolean).join(' \n ').toLowerCase();
}
Object.assign(window, { txTagyPolozek, txVsechnyTagy, txHledanyText });

// TODO-212 (S19, v9.81): PŘESUNY se do výdajů kategorie NEPOČÍTAJÍ – peníze neodešly,
//   jen se přesunuly. Dřív je getActual() zahrnovala, takže součet řádků po kategoriích
//   byl VYŠŠÍ než celkový součet nad ním (ten jede přes expSum/allExpTxs, které přesuny
//   vylučují). Stejný rozpor byl mezi Reportem (vylučuje) a Statistikami (zahrnovaly).
//   ⚠️ FILTR NENÍ PLOŠNÝ – to by rozbilo skóre. Kategorie spoření a investic
//   (isSaving/isInvest) jsou typu 'transfer', takže isTransferTx() je true pro KAŽDOU
//   jejich transakci. premium.js:1520 (S4 Aktivní spoření) a projects.js:512 (savingScore)
//   na getActual() nad těmito kategoriemi přímo stojí → plošný filtr by jim vrátil 0
//   a poctivě spořícímu uživateli by spadlo skóre až o 35 bodů.
//   Pravidlo: ptá-li se volající PŘÍMO na přesunovou kategorii, chce vidět, co do ní
//   přiteklo → nefiltruj. Ptá-li se na výdajovou kategorii → přesun tam nepatří.
//   Rozhoduje se podle ARGUMENTU, ne podle volajícího → žádné z 37 volání se nemění.
//  S23 (Milan, bod A plánu): PREDIKCE UMÍ I PŘÍJMY.
//  getActual / getHistAvg / predictCat / computeYearForecast měly typ
//  'expense' natvrdo, takže tabulka Predikce uměla jen výdaje. Přidán
//  VOLITELNÝ poslední parametr `type` s výchozí hodnotou 'expense' –
//  všechna stávající volání (desítky míst) se chovají úplně stejně.
const getActual=(catId,sub,m,y,data,type)=>{
  type = type || 'expense';
  const D=data||getData();
  const txs=D.transactions||[];
  //  v13.16 (TODO-420): jen šuplík měsíce + rozdělené platby s částmi z indexu (dřív celé pole a O(n²))
  if(!_ffMesOk(m,y)) return 0;   // dřív: getMonth()===m nikdy nesedělo (12, −1, '3', undefined) → 0
  const ix=_ffTxIndex(txs), b=ix.mes.get(y*12+m); if(!b) return 0;
  // Split parents s children → exclude (children už pokrývají celou sumu ve svých kategoriích)
  const splitIdsWithChildren=ix.splitSDetmi;
  const askedForTransferCat=!!(window._transferCatIds&&window._transferCatIds.has(catId));
  let a=0;
  for(const t of b){
    if(t.type!==type||t.isBalancing||t.catId!==catId||(sub&&t.subcat!==sub)) continue;
    if(!askedForTransferCat&&isTransferTx(t)) continue;
    if(t.splitId&&t.splitParent&&splitIdsWithChildren.has(t.splitId)) continue;
    a+=txCZK(t,D);
  }
  return a;};
// ══════════════════════════════════════════════════════
//  v8.73 (TODO-158): MILANOVY BODOVACÍ TABULKY (dashboard_body.xlsx 1:1)
//  S1 Cash flow 0–75 · DTI 0–60 · DSTI 0–40 · S3 Rezerva 0–50 · S4 Aktivní spoření 0–35.
//  Jemné odstupňování (76/60/41/50/31 řádků) – jeden zdroj pravdy pro Měsíční report,
//  Dluhový stres index i Bankovní hodnocení.
// ══════════════════════════════════════════════════════
const _SCORING={
  max:{S1:75,DTI:60,DSTI:40,S3:50,S4:35,BONUS:30},
  S1:[[0.5,75],[0.51,74],[0.52,73],[0.53,72],[0.54,71],[0.55,70],[0.56,69],[0.57,68],[0.58,67],[0.59,66],[0.6,65],[0.61,64],[0.62,63],[0.63,62],[0.64,61],[0.65,60],[0.66,59],[0.67,58],[0.68,57],[0.69,56],[0.7,55],[0.71,54],[0.72,53],[0.73,52],[0.74,51],[0.75,50],[0.76,49],[0.77,48],[0.78,47],[0.79,46],[0.8,45],[0.81,44],[0.82,43],[0.83,42],[0.84,41],[0.85,40],[0.86,39],[0.87,38],[0.88,37],[0.89,36],[0.9,35],[0.91,34],[0.92,33],[0.93,32],[0.94,31],[0.95,30],[0.96,29],[0.97,28],[0.98,27],[0.99,26],[1,25],[1.01,24],[1.02,23],[1.03,22],[1.04,21],[1.05,20],[1.06,19],[1.07,18],[1.08,17],[1.09,16],[1.1,15],[1.11,14],[1.12,13],[1.13,12],[1.14,11],[1.15,10],[1.16,9],[1.17,8],[1.18,7],[1.19,6],[1.2,5],[1.21,4],[1.22,3],[1.23,2],[1.24,1],[1.25,0]],
  DTI:[[15,60],[30,59],[45,58],[60,57],[75,56],[90,55],[105,54],[120,53],[135,52],[150,51],[165,50],[180,49],[195,48],[210,47],[225,46],[240,45],[255,44],[270,43],[285,42],[300,41],[315,40],[330,39],[345,38],[360,37],[375,36],[390,35],[405,34],[420,33],[435,32],[450,31],[465,30],[480,29],[495,28],[510,27],[525,26],[540,25],[555,24],[570,23],[585,22],[600,21],[615,20],[630,19],[645,18],[660,17],[675,16],[690,15],[705,14],[720,13],[735,12],[750,11],[765,10],[780,9],[795,8],[810,7],[825,6],[840,5],[855,4],[870,3],[885,2],[900,1]],
  DSTI:[[0,40],[1.5,39],[3,38],[4.5,37],[6,36],[7.5,35],[9,34],[10.5,33],[12,32],[13.5,31],[15,30],[16.5,29],[18,28],[19.5,27],[21,26],[22.5,25],[24,24],[25.5,23],[27,22],[28.5,21],[30,20],[31.5,19],[33,18],[34.5,17],[36,16],[37.5,15],[39,14],[40.5,13],[42,12],[43.5,11],[45,10],[46.5,9],[48,8],[49.5,7],[51,6],[52.5,5],[54,4],[55.5,3],[57,2],[58.5,1],[60,0]],
  S3:[[12,50],[11.75,49],[11.5,48],[11.25,47],[11,46],[10.75,45],[10.5,44],[10.25,43],[10,42],[9.75,41],[9.5,40],[9.25,39],[9,38],[8.75,37],[8.5,36],[8.25,35],[8,34],[7.75,33],[7.5,32],[7.25,31],[7,30],[6.75,29],[6.5,28],[6.25,27],[6,26],[5.75,25],[5.5,24],[5.25,23],[5,22],[4.75,21],[4.5,20],[4.25,19],[4,18],[3.75,17],[3.5,16],[3.25,15],[3,14],[2.75,13],[2.5,12],[2.25,11],[2,10],[1.75,9],[1.5,8],[1.25,7],[1,6],[0.75,5],[0.5,4],[0.25,3],[0.1,2],[0,1]],
  S4:[[30,35],[29,34],[28,33],[27,32],[26,31],[25,30],[24,28],[23,27],[22,26],[21,25],[20,23],[19,22],[18,21],[17,20],[16,18],[15,17],[14,16],[13,15],[12,13],[11,12],[10,11],[9,10],[8,9],[7,8],[6,7],[5,6],[4,5],[3,4],[2,3],[1,2],[0.1,1]],
  BONUS:[[0,0],[1,1],[2,3],[3,5],[4,9],[5,13],[6,15],[7,17],[8,19],[9,21],[10,24],[11,27],[12,30]]
};
function msc_S1(ratio){ if(ratio==null)return null; for(const[t,p]of _SCORING.S1){if(ratio<=t)return p;} return 0; }
function msc_DTI(pct){ for(const[t,p]of _SCORING.DTI){if(pct<=t)return p;} return 0; }
function msc_DSTI(pct){ for(const[t,p]of _SCORING.DSTI){if(pct<=t)return p;} return 0; }
function msc_S4(rate){ if(rate==null)return null; for(const[t,p]of _SCORING.S4){if(rate>=t)return p;} return 0; }

// ══════════════════════════════════════════════════════
//  v10.60 (TODO-228, S22): FINANČNÍ SKÓRE v2 – VÁHY + KOTVY.
//  Používá VÝHRADNĚ computeFinancialScore() v premium.js. `_SCORING`/`msc_*`
//  výše ZŮSTÁVAJÍ BEZE ZMĚNY – čte je i Dluhový stres index (debts.js) a
//  Finanční obraz (projects.js expScore/savingScore/DTI-DSTI body), které
//  s touhle změnou nesouvisí (SKILL 12: před opravou sdíleného výpočtu
//  prověř všechny spotřebitele).
//  Podklad: NAVRH-skore-v2.md, scoring-config-v2.json (odsouhlaseno S22
//  s Milanem – váhy 30/25/20/15/10, práh pokrytí 50 %, S3 proti výdajům,
//  bonus +5 do výsledku, zobrazení na staré škále 0–310 beze změny historie).
// ══════════════════════════════════════════════════════
const _SCORING_V2 = {
  vahy: { S1:30, S2:25, S3:20, S4:15, S5:10 },   // musí dát dohromady 100
  prahPokryti: 50,      // pod touto % podloženosti se známka/číslo nezobrazí
  meritko310: 3.1,       // Milanovo rozhodnutí S22: zobrazovat na škále 0–310
  // pevně zaokrouhlená maxima pro zobrazení složek – součet přesně 310
  // (30/25/20/15/10 % × 3,1 = 93/77,5/62/46,5/31 → zaokrouhleno na 93/78/62/46/31)
  maxBody310: { S1:93, S2:78, S3:62, S4:46, S5:31 },
  S1:  [ {x:0.5,b:100},{x:0.65,b:85},{x:0.8,b:65},{x:0.9,b:45},{x:1.0,b:25},{x:1.1,b:10},{x:1.25,b:0} ],
  DTI: [ {x:0,b:100},{x:15,b:97},{x:100,b:80},{x:200,b:60},{x:350,b:35},{x:600,b:12},{x:900,b:0} ],
  DSTI:[ {x:0,b:100},{x:10,b:85},{x:20,b:65},{x:30,b:45},{x:40,b:25},{x:50,b:10},{x:60,b:0} ],
  podilDTI: 60, podilDSTI: 40,       // S2 = DTI×60 % + DSTI×40 %, poměr zachován z v1
  S3:  [ {x:0,b:0},{x:1,b:25},{x:3,b:60},{x:6,b:85},{x:12,b:100} ],   // proti VÝDAJŮM (S22)
  S4:  [ {x:0,b:0},{x:5,b:30},{x:10,b:55},{x:20,b:80},{x:30,b:100} ],
  S5:  [ {x:0,b:0},{x:50,b:40},{x:75,b:70},{x:90,b:90},{x:100,b:100} ],
  bonus: { max:5, kotvy:[ {x:0,b:0},{x:3,b:2},{x:6,b:3},{x:12,b:5} ] },
  znamky: [   // sestupně podle min – total v procentech (0–100)
    {min:90,label:'Výborné',    emoji:'🏆',color:'#4ade80'},
    {min:75,label:'Velmi dobré',emoji:'⭐',color:'#60a5fa'},
    {min:60,label:'Dobré',      emoji:'👍',color:'#a78bfa'},
    {min:45,label:'Průměrné',   emoji:'📊',color:'#fbbf24'},
    {min:30,label:'Rizikové',   emoji:'⚠️',color:'#fb923c'},
    {min:0, label:'Kritické',   emoji:'🚨',color:'#f87171'},
  ],
};
// ══════════════════════════════════════════════════════
//  v10.68 (S22): KONFIGURACE FINANČNÍHO OBRAZU — váhy + kotvy
//  Obraz je JINÉ číslo než Finanční skóre: skóre měří ÚROVEŇ („jak na tom
//  jsem"), Obraz měří ZMĚNU za 6 (nebo 12) měsíců („kam se hýbu"). Proto se
//  smí obojí opírat o stejnou veličinu — rezerva jako stav a rezerva jako
//  trend jsou dvě různé informace, ne dvojí započtení.
//
//  Základ 100, rozsah složek −100..+100, výsledek 0–200. Neořezává se:
//  hodnota nad 200 je legitimní a stupnice ji ukáže jako „za normálem".
//  (Stará škála 50 ± 4×15 ořezávala na 100, takže při plném zlepšení vyšlo
//  110 a posledních deset bodů nikdo nikdy neviděl.)
//
//  Asymetrie je ve SKLONU křivky, ne ve stropu: propad se ke svému stropu
//  dostane rychleji než zlepšení. Ve stropu by rozbila aritmetiku součtu.
//
//  Kotvy jsou záchytné body; mezi nimi se hodnota dopočítá přímkou
//  (mscInterpV2), takže růst o 6 % a o 60 % už nedostane stejné body jako
//  ve staré schodovité verzi.
// ══════════════════════════════════════════════════════
const _OBRAZ_V1 = {
  zaklad: 100,            // „nic se nezměnilo" — u metriky ZMĚNY je nula poctivý stav
  min: 0, max: 200,       // zobrazení; hodnota mimo rozsah se NEOŘEZÁVÁ
  prahPokryti: 40,        // níž než u skóre (50 %) – chybějící historie je tu běžná
  minSlozek: 2,           // ...ale jedna složka na hodnocení vývoje nestačí
  vahy: { prijem:30, styl:25, jmeni:30, koncentrace:15 },   // musí dát 100

  //  💰 Reálný růst příjmu (% ročně PO očištění o inflaci).
  //  Referenci (kde je nula) řeší obrazInflaceRef(): osobní inflace z účtenek
  //  → ČNB → pevná 3 %. Bez ní by metrika chválila každé přidání, i když
  //  z něj reálně ubývá.
  prijem: [ {x:-10,b:-100},{x:-3,b:-60},{x:0,b:0},{x:3,b:40},{x:7,b:75},{x:15,b:100} ],

  //  🛒 Dopad životního stylu (změna počtu měsíců, které tě rezerva uživí).
  styl: [ {x:-2,b:-100},{x:-0.5,b:-50},{x:0,b:0},{x:0.5,b:35},{x:2,b:80},{x:4,b:100} ],

  //  💎 Net Worth Momentum – uvnitř 70 % „proti výdajům" + 30 % zrychlení.
  //  Kotvy drží projects.js (_NWM_KOTVY_*), sem patří jen váha složky.

  //  📊 Koncentrační riziko (podíl největší kategorie na výdajích).
  //  POZOR: jediná složka měřící STAV, ne změnu. Vědomá výjimka – stabilních
  //  60 % v jedné kategorii je riziko bez ohledu na to, jestli se to hnulo.
  //  Kotvy počítají s tím, že bydlení běžně dělá 25–30 % výdajů české
  //  domácnosti, takže to má vycházet mírně kladně, ne jako poplach.
  koncentrace: [ {x:20,b:100},{x:30,b:30},{x:35,b:0},{x:50,b:-60},{x:70,b:-100} ],

  //  💪 Bonus za úsilí (přesčasy) – 0..15, NIKDY záporný, není složkou
  //  váženého průměru. Kotvy drží projects.js (_USILI_KOTVY).
  bonusUsiliMax: 15,

  znamky: [   // sestupně podle min, na škále 0–200
    {min:170,label:'Výrazný posun vpřed', emoji:'🚀',color:'#4ade80'},
    {min:135,label:'Zlepšuješ se',        emoji:'📈',color:'#60a5fa'},
    {min:105,label:'Mírné zlepšení',      emoji:'🙂',color:'#a78bfa'},
    {min:95, label:'Držíš krok',          emoji:'➖',color:'#a8aec8'},
    {min:65, label:'Mírné zhoršení',      emoji:'⚠️',color:'#fbbf24'},
    {min:30, label:'Zhoršuješ se',        emoji:'🔻',color:'#fb923c'},
    {min:0,  label:'Výrazný propad',      emoji:'🚨',color:'#f87171'},
  ],
};

// Lineární interpolace mezi kotvami – nahrazuje schodovité pásmo jedním
// hladkým číslem (rozdíl 0,1 % už nepřeskočí celý bod dolů/nahoru).
// Kotvy MUSÍ být seřazené vzestupně podle x; b může podle "směru" složky
// klesat (nižší je lepší) i růst (vyšší je lepší) – interpolace to neřeší,
// jen spojuje sousední body přímkou.
function mscInterpV2(kotvy, x){
  if(x==null || !kotvy || !kotvy.length) return null;
  if(x<=kotvy[0].x) return kotvy[0].b;
  const last=kotvy[kotvy.length-1];
  if(x>=last.x) return last.b;
  for(let i=0;i<kotvy.length-1;i++){
    const a=kotvy[i], c=kotvy[i+1];
    if(x>=a.x && x<=c.x){
      const t=(x-a.x)/(c.x-a.x);
      return a.b + t*(c.b-a.b);
    }
  }
  return last.b;
}

// v8.72 (FIX-187): PŘÍJMOVÁ obdoba getActual – FFR a Diverzifikace příjmů dřív používaly
// getActual (jen expense) → pasivní příjem vždy 0 a jediným „zdrojem příjmu" byla income
// kategorie s výdajovou transakcí (Finanční úřad – daň). Bez přesunů a vyrovnání.
const getIncActual=(catId,sub,m,y,data)=>{
  const D=data||getData();
  return (D.transactions||[]).filter(t=>t.type==='income'&&!t.isBalancing&&!t.splitParent&&!isTransferTx(t)&&t.catId===catId&&(!sub||t.subcat===sub))
    .filter(t=>{const d=new Date(t.date);return d.getMonth()===m&&d.getFullYear()===y;})
    .reduce((a,t)=>a+txCZK(t,D),0);};

// v8.72 (FIX-188): SDÍLENÝ výpočet měsíčních splátek dluhů – tři místa (Dluhový stres index,
// Bankovní DTI&DSTI, Finanční skóre S2) počítala každé jinak (installments vs d.payment)
// → DSTI 732 % vs 753 %. Jediný zdroj pravdy: aktuální splátka dle installments + freq přepočet.

// ══ S16.5 (AUDIT P0-1): Neutralizace HTML v uživatelských řetězcích PŘI NAČTENÍ ══
// Řeší cross-user stored XSS: partner (rules mu dávají čtení celého data uzlu) může
// zapsat do názvu transakce <img onerror=…> a ten by se spustil v cizí session.
// Sanitizace NA VSTUPU dat pokrývá vlastní i partnerova data a všech ~50 míst renderu
// najednou (výstupní escapování by znamenalo 50 zásahů do šablon). Do DB se nic aktivně
// nepřepisuje (vlastní data se pročistí až s běžným save). Jen pole, kde < > nemají co dělat.
function _stripTags(v){ return (typeof v==='string' && (v.indexOf('<')>=0||v.indexOf('>')>=0)) ? v.replace(/[<>]/g,'') : v; }
function sanitizeUserData(D){
  if(!D||typeof D!=='object') return D;
  // S17 (ADR-062): diff-write ukládá transakce jako OBJEKT keyed by id (data/tx/{id}).
  //   Při načtení je znormalizujeme zpět na POLE → 33 modulů pracuje beze změny.
  //   Zpětně kompatibilní: staré pole (v1) projde beze změny.
  // S16.9 (Milan): RTDB vrací uzel jako POLE, pokud jsou klíče souvislá čísla od 0
  //   (legacy transakce z doby před genTxId/FIX-056 měly jednoduchá číselná id 0,1,2…).
  //   Mezera v historii (dřív smazaná transakce) by se pak objevila jako `null` prvek pole.
  //   Filtrujeme VŽDY, i když už D.transactions přišlo jako pravé pole.
  if(Array.isArray(D.transactions)){
    D.transactions = D.transactions.filter(Boolean);
  } else if(D.transactions && typeof D.transactions==='object'){
    D.transactions = Object.keys(D.transactions).map(k=>D.transactions[k]).filter(Boolean);
  }
  const N=(arr,fields)=>{ (arr||[]).forEach(o=>{ if(o&&typeof o==='object') fields.forEach(f=>{ if(o[f]!=null) o[f]=_stripTags(o[f]); }); }); };
  N(D.transactions,['name','note','subcat','subcategory']);
  N(D.debts,['name','note','creditor','lender']);
  N(D.wallets,['name']);
  N(D.assets,['name','note']);
  N(D.projects,['name','note']);
  N(D.sablony,['name','note']);
  N(D.wishes,['name','note']);
  N(D.birthdays,['name']);
  N(D.nakupList,['name','note']);
  (D.categories||[]).forEach(c=>{ if(!c)return; if(c.name!=null)c.name=_stripTags(c.name); if(Array.isArray(c.subs)) c.subs=c.subs.map(_stripTags); });
  if(D.calNotes&&typeof D.calNotes==='object') Object.keys(D.calNotes).forEach(k=>{ const n=D.calNotes[k]; if(n&&n.text!=null) n.text=_stripTags(n.text); });
  //  v13.14 (audit S30 A5, TODO-418): seznam polí výše nepokrýval účtenky (obchod, položky, podkategorie
  //  položky, štítek), popis projektu a cíle, poznámky aktiv… – běhový test (tools/xss_beh.py) v nich
  //  spustil vložené <img onerror> na 15 stránkách. Teď se < > odstraní ze VŠECH textů v datech
  //  (vlastních i partnera / domácnosti). Appka žádné HTML v datech neukládá, takže se nic neztratí.
  _stripTagsVse(D, 0);
  return D;
}
function _stripTagsVse(o, h){
  if(!o || typeof o!=='object' || h>12) return;
  if(Array.isArray(o)){ for(let i=0;i<o.length;i++){ const v=o[i]; if(typeof v==='string'){ if(v.indexOf('<')>=0||v.indexOf('>')>=0) o[i]=_stripTags(v); } else if(v&&typeof v==='object') _stripTagsVse(v,h+1); } return; }
  for(const k in o){ if(!Object.prototype.hasOwnProperty.call(o,k)) continue; const v=o[k];
    if(typeof v==='string'){ if(v.indexOf('<')>=0||v.indexOf('>')>=0) o[k]=_stripTags(v); }
    else if(v&&typeof v==='object') _stripTagsVse(v,h+1); }
}

//  S28 (v12.31, audit bod 8): měsíční splátka JEDNÉ půjčky k měsíci 'YYYY-MM' – rozpis splátek
//  (installments, platí poslední s from ≤ měsíc), jinak splátka × frekvence. Sdílí Finanční skóre (DSTI),
//  Měsíční report i AI shrnutí. Report dřív bral jen d.payment → půjčka s rozpisem splátek měla 0 Kč.
function debtMesicniSplatka(d, mesic){
  if(!d) return 0;
  if(d.remaining != null && !(d.remaining > 0)) return 0;   //  v12.01: splacená / konsolidací uzavřená půjčka
  if(Array.isArray(d.installments)&&d.installments.length){
    let cur=d.installments[0].amt||0;
    for(const inst of d.installments){ if((inst.from||'')<=mesic) cur=inst.amt||cur; }
    return cur;
  }
  const base=d.payment||d.installment||0;
  const f=d.freq||'monthly';
  return f==='weekly'?base*4.33:f==='biweekly'?base*2.17:base;
}
window.debtMesicniSplatka = debtMesicniSplatka;
function computeMonthlyDebtPayments(D){
  const nowStr=`${S.curYear}-${String(S.curMonth+1).padStart(2,'0')}`;
  return (D.debts||[]).reduce((a,d)=>a+debtMesicniSplatka(d, nowStr),0);
}
// S16 (TODO-160): Příjmová základna pro DTI/DSTI = KLOUZAVÝ PRŮMĚR měsíčního příjmu.
// Milan: „klouzavé průměry jsou super, necháme je, jen doplníme škálu" → DTI 12M, DSTI 3–12M.
//   windowMonths = okno (DTI i DSTI = 12). Dělí se počtem měsíců S PŘÍJMEM, takže reálné okno
//   roste s historií (nováček 3 měsíce → 3, zaběhnutý uživatel → 12) = ono „3–12 pro DSTI".
//   minMonths = volitelné adaptivní zastavení (rezervováno pro budoucí ladění – zatím nevyužito).
// Ukotveno k S.curMonth (reaktivní), ale díky 12M oknu posun o měsíc změní jen ~1/12 dat
//   → konec divokých skoků DTI/DSTI při proklikávání měsíců (dřív 3M okno: 1506 %→4597 %).
// Bez přesunů/splitů/vyrovnání (incSum). Trailing okno (i=1..N) – vynechává aktuální (často
//   částečný) měsíc. Krátká historie se netrestá (dělí se počtem měsíců s příjmem, ne pevně 12).
// Pozn.: ADR-044 vážený základ (computeBaseIncome) se pro DTI/DSTI záměrně NEuplatňuje –
//   Milan chce prostý klouzavý průměr. computeBaseIncome zůstává beze změny (zdraví kategorií ap.).
function computeEffectiveIncome(D, windowMonths, minMonths){
  D = D || getData();
  windowMonths = windowMonths || 3;
  let t=0, n=0;
  for(let i=1;i<=windowMonths;i++){
    let m=S.curMonth-i, y=S.curYear; if(m<0){m+=12;y--;}
    const mi=incSum(getTx(m,y,D), D);
    if(mi>0){ t+=mi; n++; }
    if(minMonths && n>=minMonths && i>=minMonths) break;
  }
  return n ? Math.round(t/n) : 0;
}

const isPast=(m,y)=>{const n=new Date();return y<n.getFullYear()||(y===n.getFullYear()&&m<n.getMonth());};
const isCur=(m,y)=>{const n=new Date();return m===n.getMonth()&&y===n.getFullYear();};
// Vrátí transakce v rozsahu dat (fromDate, toDate = 'YYYY-MM-DD' string nebo Date objekt)
const getTxByRange=(fromDate,toDate,data)=>{const D=data||getData();const from=new Date(fromDate);const to=new Date(toDate);to.setHours(23,59,59,999);return(D.transactions||[]).filter(t=>{const d=new Date(t.date);return d>=from&&d<=to;});};
// Vrátí pole {m, y} objektů pro každý měsíc v rozsahu
function getMonthsInRange(fromDate,toDate){const result=[];const from=new Date(fromDate);const to=new Date(toDate);let m=from.getMonth(),y=from.getFullYear();while(y<to.getFullYear()||(y===to.getFullYear()&&m<=to.getMonth())){result.push({m,y});if(++m>11){m=0;y++;}}return result;}
//  S28 (v12.37, audit bod 23): getCurInst smazána – byla tu i v debts.js a nikdo ji nevolal (aktuální splátku
//  půjčky počítá debtMesicniSplatka / computeMonthlyDebtPayments).

// ══════════════════════════════════════════════════════
//  PREDICTION ENGINE
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
//  PENĚŽNÍ VSTUPNÍ POLE V ZÁKLADNÍ MĚNĚ (TODO-216, v9.91)
//  Vnitřní jednotka aplikace je VŽDY CZK. Rozpočty, jistiny, cíle a ceny přání
//  se ukládaly syrově tak, jak je uživatel napsal – tedy jako koruny – zatímco
//  popisky u polí měly natvrdo „(Kč)". Kdo měl základní měnu EUR, zobrazoval si
//  všude eura, ale zadával koruny. Samotná změna popisku by ale byla HORŠÍ než
//  špatný popisek: napsal by 1000 s myšlenkou 1 000 €, uložilo by se 1 000 Kč.
//
//  Oprava musí být VŽDY dvoudílná – popisek i převod na OBOU stranách:
//    moneyInFill(id, czk)  CZK z databáze  → hodnota do pole v základní měně
//    moneyInRead(id)       hodnota z pole  → CZK k uložení
//
//  ⚠️ Nejčastější chyba je vynechat plnění (moneyInFill). Bez něj se hodnota
//  při každém otevření a uložení vynásobí kurzem znovu: 25 000 → 632 500 → 16 mil.
//  Proto na to existuje round-trip test (tools/smoke_moneyin.js).
//
//  U základní měny CZK je kurz 1,0, takže obě funkce jsou identita a pro drtivou
//  většinu uživatelů se nemění vůbec nic.
// ══════════════════════════════════════════════════════

// Základní měna → CZK. Opak czkToBase().
function baseToCzk(v){
  const n = parseFloat(v);
  if(!isFinite(n)) return 0;
  try{
    const probe = (typeof czkToBase==='function') ? czkToBase(1000) : 1000;
    if(!probe || !isFinite(probe)) return n;
    return n * (1000/probe);
  }catch(e){ return n; }
}

// Naplní pole hodnotou pro uživatele. czk = null/undefined/0 → prázdné pole
// (aby placeholder zůstal viditelný a nezobrazovala se nula jako zadaná hodnota).
function moneyInFill(id, czk){
  const el = document.getElementById(id); if(!el) return;
  if(czk===null || czk===undefined || czk==='' || !isFinite(parseFloat(czk)) || parseFloat(czk)===0){ el.value=''; return; }
  const v = (typeof czkToBase==='function') ? czkToBase(parseFloat(czk)) : parseFloat(czk);
  el.value = Math.round(v*100)/100;
}

// Přečte pole a vrátí CZK k uložení.
function moneyInRead(id){
  const el = document.getElementById(id); if(!el) return 0;
  const raw = String(el.value||'').replace(/\s/g,'').replace(',','.');
  if(raw==='') return 0;
  const czk = baseToCzk(raw);
  return isFinite(czk) ? Math.round(czk*100)/100 : 0;
}

// Doplní do popisků skutečný symbol základní měny. Popisky mají v app.html
// natvrdo „(Kč)" – ten se po startu přepíše, aby nebylo potřeba 20 samostatných
// span elementů a aby při základní měně CZK zůstalo všechno beze změny.
function refreshMoneyLabels(root){
  try{
    const sym = (typeof curSym==='function') ? curSym() : 'Kč';
    if(sym==='Kč') return;
    const scope = root || document;
    scope.querySelectorAll('label').forEach(l=>{
      if(l.children.length) return;                 // popisky s vnořenými prvky neměň
      if(l.textContent.indexOf('(Kč)')<0) return;
      l.textContent = l.textContent.replace('(Kč)','('+sym+')');
    });
  }catch(e){ if(typeof ffChyba==='function')ffChyba(e,'helpers:refreshMoneyLabels');}
}

// ══════════════════════════════════════════════════════
//  KURZOVÉ ZTRÁTY (TODO-215 fáze 2, v9.90)
//  Kurz banky se nikde neukládá – dá se dopočítat: amtCZK / amount.
//  Proti němu stojí fxRef (kurz ČNB v době zápisu, sbíraný od v9.89).
//  Rozdíl je to, co si banka nechala navíc: marže + poplatek za směnu.
//
//  ⚠️ Počítá se JEN u transakcí, které mají OBĚ čísla. Transakce zapsané
//  před v9.89 fxRef nemají a dopočítat ho zpětně nejde – odhadovat by
//  znamenalo vyrábět čísla. Takové se z výpočtu tiše vynechají a jejich
//  počet se uživateli ukáže, ať ví, že souhrn není z celé historie.
// ══════════════════════════════════════════════════════
function fxLossOf(t){
  if(!t || !t.currency || t.currency==='CZK') return null;
  const amt = Math.abs(t.amount||t.amt||0);
  const czk = Math.abs(t.amtCZK||0);
  const ref = t.fxRef;
  if(!amt || !czk || !ref || !isFinite(ref) || ref<=0) return null;
  const bankRate = czk/amt;                 // kolik Kč banka reálně vzala za 1 jednotku
  const fair = amt*ref;                     // kolik by to bylo za kurz ČNB
  const loss = czk - fair;                  // rozdíl v Kč (může být i záporný – lepší kurz)
  return { bankRate, refRate:ref, fair, loss, pct:(bankRate/ref-1)*100,
           cur:t.currency, refDate:t.fxRefDate||null };
}

// Souhrn za sadu transakcí + rozpad podle peněženky a typu platby.
// Rozpad je to podstatné: „nechal jsi tam 1 240 Kč" je konstatování,
// „bankomat +8,4 %, karta +2,1 %" je rada, kterou lze následovat.
function fxLossSummary(txs, D){
  D = D || getData();
  const out = { n:0, loss:0, spentCZK:0, missing:0, byWallet:{}, byPay:{}, byCur:{} };
  (txs||[]).forEach(t=>{
    if(!t || t.splitParent || t.isBalancing) return;
    if(!t.currency || t.currency==='CZK') return;
    const r = fxLossOf(t);
    if(!r){ out.missing++; return; }
    out.n++; out.loss += r.loss; out.spentCZK += Math.abs(t.amtCZK||0);
    const add=(bucket,key,label)=>{
      if(!key) return;
      if(!bucket[key]) bucket[key]={ label, n:0, loss:0, spent:0 };
      bucket[key].n++; bucket[key].loss+=r.loss; bucket[key].spent+=Math.abs(t.amtCZK||0);
    };
    const w=(D.wallets||[]).find(x=>x.id===t.wallet);
    // FIX-258 (S19, z Milanova screenshotu): klíč musí odpovídat POPISKU.
    //   Dřív se u smazaného nebo neznámého typu platby použil jeho ID jako klíč,
    //   ale popisek byl „Neuvedeno" – v rozpadu pak vedle sebe stály dva různé
    //   koše se STEJNÝM názvem a věta hlásila „rozdíl mezi Neuvedeno a Neuvedeno".
    //   Vše nezařaditelné teď padá do jednoho koše.
    add(out.byWallet, w?t.wallet:'_none', w?((w.icon?w.icon+' ':'')+w.name):'Bez peněženky');
    const pt=(D.payTypes||[]).find(x=>x.id===t.payType);
    add(out.byPay, pt?t.payType:'_none', pt?((pt.icon?pt.icon+' ':'')+pt.name):'Neuvedeno');
    add(out.byCur, t.currency, t.currency);
  });
  out.pct = out.spentCZK>0 ? (out.loss/(out.spentCZK-out.loss))*100 : 0;
  const rank = b => Object.keys(b).map(k=>({ key:k, ...b[k],
      pct: (b[k].spent-b[k].loss)>0 ? (b[k].loss/(b[k].spent-b[k].loss))*100 : 0 }))
    .sort((a,b)=>b.loss-a.loss);
  out.wallets = rank(out.byWallet); out.pays = rank(out.byPay); out.currencies = rank(out.byCur);
  return out;
}

// FIX-252 (S19, v9.80) + TODO-212 (v9.81): historický průměr musí filtrovat PŘESNĚ JAKO getActual() – ty dvě
//   funkce se v UI zobrazují VEDLE SEBE (Predikce, Souhrn, Report: „odhad vs. skutečnost").
//   Dřív se lišily ve dvou bodech a odchylka tak porovnávala jiná čísla:
//     1) `t.amt` místo txCZK(t,D)  → cizí měny se sčítaly v NOMINÁLU (100 € = 100 Kč),
//        takže predikce u kategorií s eurovými výdaji vycházela mnohonásobně nízko.
//     2) chyběl filtr splitů a vyrovnání → rozdělená transakce se počítala DVAKRÁT
//        (rodič i děti), predikce tedy naopak nadhodnocovala.
//   Split se vyřazuje stejně jako v getActual(): jen RODIČ, který má děti (FIX-119) –
//   plošné `!t.splitParent` by zahodilo i rodiče bez dětí, což je normální výdaj.
//   ⚠️ isTransferTx se ZÁMĚRNĚ nefiltruje ani zde, ani v getActual() – obě funkce musí
//   zůstat zrcadlové. Přesuny uvnitř kategorií typu 'both' řeší TODO-212 pro OBĚ najednou.
//  S28 (v12.36, audit bod 5): průměr za POSLEDNÍCH 12 MĚSÍCŮ a dělí se počtem SLEDOVANÝCH měsíců, ne jen
//  měsíců, kdy se v kategorii něco utratilo. Dřív: roční pojistka 12 000 Kč v březnu = průměr 12 000 / 1 měsíc
//  → odhad listopadu 13 440 Kč (× sezóna 1,12), i když v listopadu nic nepřijde; lékař 500 Kč 3× ročně = 500
//  měsíčně; televize 15 000 Kč před dvěma lety = 15 000 každý měsíc navždy. Teď 12 000 / 12 = 1 000 Kč (rezerva),
//  500 × 3 / 12 = 125 Kč a nákup starší než rok se nepočítá.
//  Sledované měsíce = od PRVNÍHO výdaje v kategorii (nová kategorie s pravidelnou platbou se nepodhodnotí),
//  nejvýš 12. Kategorie bez výdaje za 12 měsíců → 0 (dřív průměr z dávné historie).
//  Běžící (nedokončený) měsíc se do okna nebere – 6 dní listopadu by se počítalo jako celý měsíc s malou útratou.
//  opts.vynechat(t) – transakce, které volající počítá zvlášť (Příští měsíc: čtvrtletní a roční šablony).
//  v12.75 (Milan: „kominík přijde 1× za rok, 9 měsíců nic, pak částka a další měsíc částka + sezónnost – proč
//  to nebere předchozí měsíce roku? Podobně zálohy na energie, YouTube, tarify“):
//   1) Dělitel „od prvního výdaje v kategorii“ platí jen pro PRAVIDELNÝ výdaj (každý měsíc od prvního výskytu,
//      aspoň 2 měsíce, nanejvýš 1 výpadek na 6 měsíců). Občasný výdaj (kominík, lékař, jednorázovka) se dělí
//      měsíci, po které vůbec něco sleduješ (první transakce v appce), nejvýš 12. Dřív: kominík poprvé v říjnu
//      = 1 sledovaný měsíc → odhad listopadu celá částka. Teď 1 500 / 12 = 125 Kč (rezerva jako u pojistky).
//   2) Pevná platba (každý měsíc zhruba stejná částka ±10 %: zálohy, předplatné, tarif, nájem) se odhaduje
//      poslední částkou (zdražení se projeví hned) a BEZ sezónnosti – prosinec nezvedá YouTube o 35 %.
//   3) Sezónnost jen u proměnlivých výdajů, které se objevily aspoň ve 3 měsících z 12 (jídlo, oblečení…).
//  opts._info → vrátí { avg, druh: 'pevna'|'pravidelna'|'obcasna', sezona, mesicu, vyskytu } místo čísla.
//  opts._bezPodkat → jen transakce bez podkategorie (predictCat sčítá kategorii po podkategoriích).
function getHistAvg(catId,sub,forM,forY,data,type,opts){
  type = type || 'expense';
  const D=data||getData();
  const txs=D.transactions||[];
  const _vyn=opts&&typeof opts.vynechat==='function'?opts.vynechat:null;
  const _info=!!(opts&&opts._info), _bezPodkat=!!(opts&&opts._bezPodkat);
  const _dnes=String(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const _bezi=(+_dnes.slice(0,4))*12+(+_dnes.slice(5,7))-1;   // index běžícího měsíce
  const _konec=Math.min(forY*12+forM,isFinite(_bezi)?_bezi:Infinity), _zacatek=_konec-12;
  let _prvni=Infinity;
  //  v12.76: příprava (rozdělené platby, měsíc každé transakce, transakce po kategoriích, začátek sledování)
  //  se dělá jednou za vykreslení, ne při každém volání – tabulka Predikce volá getHistAvg tisíckrát.
  //  Cache žije jen do konce aktuální úlohy (setTimeout 0), takže úprava transakce se projeví hned.
  const _priprav=()=>{
    const splits=new Set(txs.filter(t=>t&&t.splitId&&t.splitParent).map(t=>t.splitId));
    const deti=new Set(); txs.forEach(t=>{ if(t&&t.splitId&&!t.splitParent&&splits.has(t.splitId)) deti.add(t.splitId); });
    const poKat=new Map(); let start=Infinity;
    txs.forEach(t=>{ if(!t)return; const d=new Date(t.date),dy=d.getFullYear(),dm=d.getMonth(),i=dy*12+dm;
      if(isFinite(i)&&i<start)start=i;
      let a=poKat.get(t.catId); if(!a){a=[];poKat.set(t.catId,a);} a.push({t,dy,dm,i}); });
    return {n:txs.length,deti,poKat,start};
  };
  let K=null;
  try{ if(typeof setTimeout==='function'){ const W=window._ffHistCache=window._ffHistCache||new WeakMap(); K=W.get(txs);
    if(!K||K.n!==txs.length){ K=_priprav(); W.set(txs,K); setTimeout(()=>W.delete(txs),0); } } }catch(e){ K=null; }
  if(!K)K=_priprav();
  const splitIdsWithChildren=K.deti;
  const askedForTransferCat=!!(window._transferCatIds&&window._transferCatIds.has(catId));
  const byMonth={};
  (K.poKat.get(catId)||[]).forEach(({t,dy,dm,i})=>{
    if(t.type!==type)return;
    if(t.isBalancing)return;
    if(!askedForTransferCat&&isTransferTx(t))return;   // TODO-212 – stejné pravidlo jako getActual
    if(t.splitId&&t.splitParent&&splitIdsWithChildren.has(t.splitId))return;
    if(sub&&t.subcat!==sub)return;
    if(_bezPodkat&&t.subcat)return;
    if(dy>forY||(dy===forY&&dm>=forM))return;
    if(!isFinite(i))return;
    if(i<_prvni)_prvni=i;
    if(i<_zacatek||i>=_konec||(_vyn&&_vyn(t)))return;
    byMonth[i]=(byMonth[i]||0)+txCZK(t,D);
  });
  if(_prvni===Infinity)return null;
  const _odPrvni=Math.max(_zacatek,_prvni), _mesicuKat=_konec-_odPrvni;
  if(_mesicuKat<=0)return null;
  const soucet=Object.values(byMonth).reduce((a,b)=>a+b,0);
  //  Kdy začalo sledování vůbec (první transakce v appce).
  const _start=Math.min(isFinite(K.start)?K.start:_prvni,_prvni);
  const vyskyty=Object.keys(byMonth).map(Number).filter(i=>byMonth[i]>0).sort((a,b)=>a-b);
  const chybi=_mesicuKat-vyskyty.filter(i=>i>=_odPrvni).length;
  const pravidelna=_mesicuKat>=2&&chybi<=Math.floor(_mesicuKat/6);
  let druh, avg;
  if(pravidelna){
    const hod=vyskyty.map(i=>byMonth[i]).sort((a,b)=>a-b), med=hod[Math.floor(hod.length/2)]||0;
    const blizko=hod.filter(v=>med>0&&Math.abs(v-med)<=med*0.1).length;
    druh=hod.length>=2&&blizko>=Math.ceil(hod.length*0.75)?'pevna':'pravidelna';
    avg=soucet/_mesicuKat;
    //  Pevná platba: poslední dokončený měsíc (zdražení / nová záloha se projeví hned), jinak medián.
    if(druh==='pevna'&&type!=='income') avg=byMonth[_konec-1]>0?byMonth[_konec-1]:med;
  } else {
    druh='obcasna';
    const mes=_konec-Math.max(_zacatek,_start);
    avg=mes>0?soucet/mes:soucet;
  }
  if(!_info)return avg;
  return { avg, druh, sezona: druh!=='pevna'&&vyskyty.length>=3, mesicu: _mesicuKat, vyskytu: vyskyty.length };
}
function predictCat(catId,sub,m,y,data,type,opts){
  type = type || 'expense';
  const D=data||getData();
  //  S23: sezónnost je kalibrovaná na VÝDAJE (prosinec dražší apod.).
  //  Na příjmy ji pouštět nesmíme – výplata v prosinci není o 12 % vyšší jen
  //  proto, že je prosinec. Stejně tak dárky k narozeninám jsou výdaj.
  //  v12.75: a jen u proměnlivých výdajů (getHistAvg → info.sezona), ne u pevných plateb a jednorázovek.
  const seasMult = type==='income'||(opts&&opts._bezSezony) ? 1 : (SEASON[m]?.mult||1);
  const o=Object.assign({},opts||{},{_info:true});
  const odhad=info=>info?info.avg*(info.sezona?seasMult:1):null;
  let v=null;
  if(sub) v=odhad(getHistAvg(catId,sub,m,y,D,type,o));
  else {
    //  v12.75: kategorie = součet podkategorií – nájem a záloha v Bydlení nedostanou sezónnost jen proto,
    //  že je v kategorii i proměnlivý výdaj, a kominík se nerozpustí do „pravidelné“ kategorie.
    const subs=new Set(); let bez=false;
    (D.transactions||[]).forEach(t=>{ if(t&&t.catId===catId&&t.type===type){ if(t.subcat)subs.add(t.subcat); else bez=true; } });
    const dily=[...subs].map(s=>odhad(getHistAvg(catId,s,m,y,D,type,o)));
    if(bez) dily.push(odhad(getHistAvg(catId,null,m,y,D,type,Object.assign({},o,{_bezPodkat:true}))));
    const zn=dily.filter(x=>x!==null);
    if(zn.length) v=zn.reduce((a,b)=>a+b,0);
  }
  if(v===null){
    // FIX-252: i fallback (kategorie bez historie) musí přes txCZK a bez vyrovnání
    const curExp=getActual(catId,sub,S.curMonth,S.curYear,D,type);
    if(!curExp)return null;
    v=curExp*seasMult;
  }
  let bdayBoost=0;
  const cat=getCat(catId,D.categories);
  if(type!=='income' && cat.name&&cat.name.toLowerCase().includes('dárek')){
    const bdays=(D.birthdays||[]).filter(b=>b.month-1===m);
    bdayBoost=bdays.reduce((a,b)=>a+(b.gift||0),0);
  }
  return Math.round(v)+bdayBoost;
}

// ══════════════════════════════════════════════════════
//  YEAR FORECAST – součet skutečnosti (minulé+aktuální měsíce) + predikce (budoucí měsíce)
//  Vrací "Předpoklad YTD" – kolik kategorie utratí za celý rok
// ══════════════════════════════════════════════════════
function computeYearForecast(catId, sub, year, data, type) {
  type = type || 'expense';
  const D = data || getData();
  let total = 0;
  for (let m = 0; m < 12; m++) {
    const past = isPast(m, year);
    const cur = isCur(m, year);
    if (past || cur) {
      // Použij skutečnost
      total += getActual(catId, sub, m, year, D, type) || 0;
    } else {
      // Použij predikci pro budoucí měsíce
      total += predictCat(catId, sub, m, year, D, type) || 0;
    }
  }
  return Math.round(total);
}

// ══════════════════════════════════════════════════════
//  BANK
// ══════════════════════════════════════════════════════
function computeBank(data){
  const D=data||getData();
  const start=D.bank?.startBalance||0;
  const monthKeys=new Set();
  (D.transactions||[]).forEach(t=>{const d=new Date(t.date);monthKeys.add(`${d.getFullYear()}_${d.getMonth()}`);});
  let total=start;
  monthKeys.forEach(key=>{
    const[y,m]=key.split('_').map(Number);
    if(y>S.curYear||(y===S.curYear&&m>S.curMonth))return;
    // FIX-280 (S20): incSum/expSum MUSÍ dostat D (SKILL 20). Bez něj txCZK hledá
    //   peněženku v S.wallets, tedy u PŘIHLÁŠENÉHO uživatele – a computeBank se
    //   volá i nad partnerovými daty (rodinný souhrn). Partnerova eurová peněženka
    //   v mých datech není → měna spadne na CZK a 2000 EUR se sečte jako 2000 Kč.
    //   Stejná třída chyby jako FIX-273, jen o úroveň hlouběji.
    const txs=getTx(m,y,D);total+=incSum(txs,D)-expSum(txs,D);
  });
  return total;
}
function bankSeries(n,data){
  const D=data||getData();
  const start=D.bank?.startBalance||0;
  const allM=new Set();
  (D.transactions||[]).forEach(t=>{const d=new Date(t.date);allM.add(`${d.getFullYear()}_${d.getMonth()}`);});
  const arr=[];
  for(let i=n-1;i>=0;i--){
    let m=S.curMonth-i,y=S.curYear;if(m<0){m+=12;y--;}
    let bal=start;
    allM.forEach(key=>{const[ky,km]=key.split('_').map(Number);if(ky>y||(ky===y&&km>m))return;const txs=getTx(km,ky,D);bal+=incSum(txs,D)-expSum(txs,D);});
    const txs=getTx(m,y,D);
    arr.push({m,y,label:CZ_M[m].slice(0,3),balance:bal,saldo:incSum(txs,D)-expSum(txs,D)});
  }
  return arr;
}

// ══════════════════════════════════════════════════════
//  NAV
// ══════════════════════════════════════════════════════
function showPage(name,el){
  //  v12.59: stránka, která neexistuje (překlep v odkazu), dřív schovala všechny stránky a pak spadla → prázdná appka.
  //  Teď se nestane nic, jen se to zapíše do konzole a ukáže hláška.
  if(!document.getElementById('page-'+name)){
    console.error('[showPage] neznámá stránka:',name);
    if(typeof showToast==='function') showToast('Tahle stránka neexistuje ('+name+')');
    return;
  }
  //  S25 (v11.51): zapamatuj předchozí stránku pro tlačítko Zpět (ne když se zpět právě vracíme)
  if(typeof _ffZpet!=='undefined' && !_ffZpet.zpetBezi && typeof curPage!=='undefined' && curPage && curPage!==name){
    _ffZpet.stack.push(curPage); if(_ffZpet.stack.length>30) _ffZpet.stack.shift();
  }
  //  v12.64: odchod z Deníku zavře (a zamkne) knihu – při dalším vstupu jsou vidět desky
  if(name!=='denik' && typeof knihaPriOdchodu==='function') knihaPriOdchodu();
  curPage=name;
  if(typeof _ffRozprac!=='undefined') _ffRozprac.formular=null;   // S25 (v11.52): jiná stránka = nic rozepsaného
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.getElementById('page-'+name).classList.add('active');
  if(el)el.classList.add('active');
  document.getElementById('pageTitle').textContent=PAGE_TITLES[name]||name;
  const _mn=document.querySelector('.month-nav');
  if(_mn)_mn.style.display=(name==='import'||name==='grafy'||name==='tracker'||name==='cesta')?'none':'';
  // GA4 page tracking
  if(typeof gtag==='function') gtag('event','page_view',{page_title:PAGE_TITLES[name]||name,page_location:'/app/'+name});
  const fab=document.getElementById('mainFab');
  if(fab)fab.style.display=(name==='transakce'&&viewingUid===null)?'flex':'none';
  if(window.innerWidth<900)document.getElementById('sidebar').classList.remove('open');
  // Grafy potřebují čekat na CSS reflow (display:none → block)
  if(name==='grafy'){
    requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>_rp_force(),50)));
  } else {
    _rp_force();
  }
}
function showPageByName(name){
  curPage=name;
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+name)?.classList.add('active');
  document.getElementById('pageTitle').textContent=PAGE_TITLES[name]||name;
  const _mn2=document.querySelector('.month-nav'); if(_mn2)_mn2.style.display=(name==='import'||name==='grafy'||name==='tracker'||name==='cesta')?'none':'';
  document.querySelectorAll('.nav-item').forEach(n=>{if(n.getAttribute('onclick')?.includes(`'${name}'`))n.classList.add('active');else n.classList.remove('active');});
  _rp_force();
}
//  S27 (v11.86): přepnutí měsíce = chci vidět ten měsíc → vypne i „Hledat ve všech měsících“ v Transakcích.
function changeMonth(d){if(typeof _txDateFilter!=='undefined'&&_txDateFilter.active){_txDateFilter.active=false;}{const _am=typeof document!=='undefined'&&document.getElementById('txSearchAllMonths');if(_am)_am.checked=false;}S.curMonth+=d;if(S.curMonth<0){S.curMonth=11;S.curYear--;}if(S.curMonth>11){S.curMonth=0;S.curYear++;}updateMLabel();
  //  v12.85 (Milan: „při změně měsíce ať stránka zůstane na stejném místě, aktuálně se posune dolů“)
  const _k=ffKotvaZapamatuj(); _rp_force(); ffKotvaDrz(_k);
  //  v12.99 (Milan: karta „Komunitní aktivita & spotřeba AI“ nereagovala na změnu měsíce) – je-li admin karta vidět, přepočítat
  try{const _ai=document.getElementById('adminCommunityActivity');if(_ai&&_ai.offsetParent&&typeof loadCommunityActivity==='function')loadCommunityActivity();}catch(e){ if(typeof ffChyba==='function')ffChyba(e,'helpers:changeMonth');}}

// ══════════════════════════════════════════════════════════════════════
//  v12.85 · KOTVA PŘI ZMĚNĚ MĚSÍCE (všechny stránky). Před překreslením si zapamatuje první kartu,
//  která začíná pod hlavičkou, a její odsazení shora. Po překreslení i po asynchronním dokreslení
//  karet (Živiny, Cena talíře, grafy – až ~2 s) ji vrací na stejné místo. Jakmile uživatel sám
//  posune stránku (prst, kolečko, klávesa), přestane. Karta se pozná podle nadpisu bez měsíce,
//  roku a čísel (nadpis „Souhrn výdajů – Listopad 2026“ = „Souhrn výdajů – Říjen 2026“).
// ══════════════════════════════════════════════════════════════════════
const FF_KOTVA_MESICE = /(?<!\p{L})(leden|ledna|lednu|únor|února|únoru|březen|března|březnu|duben|dubna|dubnu|květen|května|květnu|červenec|července|červenci|červen|června|červnu|srpen|srpna|srpnu|září|říjen|října|říjnu|listopad|listopadu|prosinec|prosince|prosinci)(?!\p{L})/giu;
function ffKotvaKlic(el) {
  const t = el.querySelector && el.querySelector('.card-title, .stat-label, h2, h3');
  const txt = (el.id ? '#' + el.id + '|' : '') + (t ? t.textContent : '');
  return txt.replace(FF_KOTVA_MESICE, '').replace(/\d+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}
function _ffKotvaKarty() {
  if (typeof document === 'undefined') return [];
  const page = document.querySelector('.page.active'); if (!page) return [];
  return Array.from(page.querySelectorAll('.card, .stat-card')).filter(el => el.offsetParent !== null || el.getClientRects().length);
}
function _ffKotvaHlava() {
  const h = document.querySelector('.topbar, .top-bar, header'); const r = h && h.getBoundingClientRect();
  return r && r.bottom > 0 && r.bottom < 200 ? r.bottom : 0;
}
function ffKotvaZapamatuj() {
  try {
    if (typeof window === 'undefined' || (window.scrollY || 0) < 40) return null;   // nahoře – není co držet
    const hl = _ffKotvaHlava(), karty = _ffKotvaKarty(); if (!karty.length) return null;
    let el = karty.find(k => k.getBoundingClientRect().top >= hl - 2);
    if (!el) el = karty.find(k => k.getBoundingClientRect().bottom > hl);
    if (!el) return null;
    const klic = ffKotvaKlic(el), stejne = karty.filter(k => ffKotvaKlic(k) === klic);
    return { klic, vyskyt: stejne.indexOf(el), poradi: karty.indexOf(el), top: el.getBoundingClientRect().top };
  } catch (e) { return null; }
}
function ffKotvaVrat(k) {
  if (!k) return false;
  try {
    const karty = _ffKotvaKarty();
    const stejne = karty.filter(x => ffKotvaKlic(x) === k.klic);
    const el = (k.klic && stejne[k.vyskyt]) || (k.klic && stejne[0]) || karty[k.poradi];
    if (!el) return false;
    const rozdil = el.getBoundingClientRect().top - k.top;
    if (Math.abs(rozdil) > 2) window.scrollBy(0, rozdil);
    return true;
  } catch (e) { return false; }
}
function ffKotvaDrz(k) {
  if (!k || typeof window === 'undefined') return;
  if (window._ffKotvaStop) window._ffKotvaStop();
  let konec = false;
  const stop = () => { konec = true; ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => window.removeEventListener(t, stop, true)); window._ffKotvaStop = null; };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => window.addEventListener(t, stop, { capture: true, passive: true }));
  window._ffKotvaStop = stop;
  ffKotvaVrat(k);
  [0, 60, 200, 450, 900, 1500, 2200].forEach(ms => setTimeout(() => { if (!konec) ffKotvaVrat(k); if (ms === 2200) stop(); }, ms));
}
// Session 10: alias – vynutí render i přes anti-flicker guard (uživatelská akce).
function _rp_force(){ if(typeof forceRender==='function') forceRender(); else renderPage(); }
function updateMLabel(){document.getElementById('mlabel').textContent=`${CZ_M[S.curMonth]} ${S.curYear}`;}
function toggleSidebar(){document.getElementById('sidebar').classList.toggle('open');}

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.51, Milan: „často z aplikace vyskočím tlačítkem zpět, i když se chci vrátit o krok“)
//  TLAČÍTKO ZPĚT NA TELEFONU. Appka dřív historii prohlížeče vůbec nepoužívala, takže Zpět
//  zavřelo celou stránku. Nově je nad vstupem do appky „strážní“ záznam a Zpět postupně:
//    1. zavře nejvrchnější okno (karta výrobku, skener, formulář, modal, paywall) nebo menu,
//    2. vrátí se na předchozí stránku appky,
//    3. skočí na Dashboard,
//    4. na Dashboardu odejde až druhým Zpět do 2,5 s („Stiskni Zpět ještě jednou“).
//  Chrome přeskakuje záznamy přidané bez dotyku uživatele – proto se strážce obnoví hned
//  a pro jistotu znovu při nejbližším dotyku (pak už ho tlačítko Zpět respektuje).
// ══════════════════════════════════════════════════════════════════════
const _ffZpet = { stack: [], zpetBezi: false, odchodDo: 0, obnovit: false, aktivni: false };
const FF_ZPET_ZAVRI = { eanKartaOkno: 'eanKartaZavri', eanZiviny: 'eanZivinyZavri', eanOkno: 'eanZavri', mapaKarta: 'mapaUzivKartaZavri', paywallScreen: 'closePaywall' };
const FF_ZPET_NECHAT = ['bannedOverlay'];
const FF_ZPET_DVAKRAT = ['mapaKarta', 'dupVseOkno'];   // S26 (v11.74): velké karty – Zpět dvakrát
function _ffZpetStraz() { try { history.pushState({ ff: 'straz' }, ''); } catch (e) {} }
//  Všechna otevřená okna (karty, skener, formuláře, modaly, paywall) seřazená od nejvrchnějšího.
//  S25 (v11.52): vyčleněno, aby to mohla použít i ochrana rozdělané práce (ffRozpracovano).
function ffOtevrenaOkna(doc) {
  doc = doc || document;
  if (!doc || !doc.body) return [];
  const kand = [];
  const vidi = el => { try { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; } catch (e) { return true; } };
  const pevne = el => el && el.style && el.style.position === 'fixed' && (el.style.inset === '0px' || el.style.inset === '0');
  Array.from(doc.body.children || []).forEach(el => {
    if (pevne(el)) kand.push(el);
    else if (el.firstElementChild && pevne(el.firstElementChild)) kand.push(el.firstElementChild);
  });
  doc.querySelectorAll('.overlay.open, .paywall-screen.open, #ffNotifModal').forEach(el => { if (!kand.includes(el)) kand.push(el); });
  const z = el => { try { return parseInt(getComputedStyle(el).zIndex, 10) || 0; } catch (e) { return 0; } };
  return kand.filter(el => !FF_ZPET_NECHAT.includes(el.id) && vidi(el)).sort((a, b) => z(b) - z(a));
}
// ══════════════════════════════════════════════════════════════════════
//  S26 (v11.72, Milan: „založil jsem podkategorii, zapomněl uložit a okno se bez varování
//  zavřelo – chybí ‚Uložit změny?‘“). NEULOŽENÉ ZMĚNY V OKNECH: okno s tlačítkem Uložit, ve kterém
//  se něco změnilo, se klepnutím vedle okna, křížkem ✕ ani tlačítkem Zpět nezavře potichu –
//  zeptá se: 💾 Uložit / Zahodit / Pokračovat v úpravách. „Zrušit“ zavírá bez ptaní (výslovná volba).
//  Okna bez Uložit (kalkulačky, přehledy) se neptají nikdy.
// ══════════════════════════════════════════════════════════════════════
const FF_OKNA_SEL = '.overlay, #eanKartaOkno, #eanZiviny';
function ffOknoZ(el) { return el && el.closest ? el.closest(FF_OKNA_SEL) : null; }
function ffOknoZmeneno(okno) { if (typeof okno === 'string' && typeof document !== 'undefined') okno = document.getElementById(okno); if (okno && okno.dataset) okno.dataset.zmeneno = '1'; }
function ffOknoCiste(okno) { if (okno && okno.dataset) delete okno.dataset.zmeneno; }
function ffOknoUlozTlacitko(okno) {
  if (!okno || !okno.querySelectorAll) return null;
  const b = Array.from(okno.querySelectorAll('button')).filter(x => /Uložit|Přidat transakci|Vytvořit/i.test(x.textContent || '') && !/✕/.test(x.textContent || ''));
  return b.find(x => /btn-(accent|primary)/.test(x.className || '')) || b[b.length - 1] || null;
}
function ffOknoJeZmeneno(okno) { return !!(okno && okno.dataset && okno.dataset.zmeneno === '1' && ffOknoUlozTlacitko(okno)); }
function ffOknoDotaz(okno, zavrit) {
  if (typeof document === 'undefined') return;
  let d = document.getElementById('ffOknoDotaz'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'ffOknoDotaz';
  d.style.cssText = 'position:fixed;inset:0;z-index:10200;background:rgba(8,10,20,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML = `<div style="width:100%;max-width:340px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.5)">
    <div style="font-weight:700;font-size:.95rem;margin-bottom:4px">💾 Uložit změny?</div>
    <div style="font-size:.8rem;color:var(--text2);line-height:1.5;margin-bottom:12px">V okně jsou neuložené změny. Bez uložení se ztratí.</div>
    <div style="display:flex;flex-direction:column;gap:7px">
      <button class="btn btn-accent" data-a="ulozit" style="justify-content:center">💾 Uložit</button>
      <button class="btn btn-ghost" data-a="zahodit" style="justify-content:center;color:var(--expense)">Zahodit změny</button>
      <button class="btn btn-ghost" data-a="zpet" style="justify-content:center">Pokračovat v úpravách</button></div></div>`;
  d.addEventListener('click', e => {
    const a = e.target && e.target.closest ? (e.target.closest('[data-a]') || {}).dataset : null;
    if (e.target === d || (a && a.a === 'zpet')) { d.remove(); return; }
    if (!a) return;
    d.remove();
    if (a.a === 'zahodit') { ffOknoCiste(okno); zavrit(); }
    else if (a.a === 'ulozit') { const b = ffOknoUlozTlacitko(okno); if (b) b.click(); }
  });
  document.body.appendChild(d);
}
//  true = okno má neuložené změny, místo zavření se zeptalo (volající nic dalšího nedělá)
function ffOknoHlidej(okno, zavrit) {
  if (!ffOknoJeZmeneno(okno)) return false;
  ffOknoDotaz(okno, zavrit); return true;
}
if (typeof document !== 'undefined' && document.addEventListener) {
  const zmena = e => { const o = ffOknoZ(e.target); if (o && !(e.target.closest && e.target.closest('[data-bez-hlidani]'))) ffOknoZmeneno(o); };
  document.addEventListener('input', zmena, true);
  document.addEventListener('change', zmena, true);
  //  ✕ v hlavičce okna (closeModal / …Zavri) → při neuložených změnách se nejdřív zeptá
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b) return;
    const oc = b.getAttribute('onclick') || '';
    if ((b.textContent || '').trim() !== '✕' || !/closeModal|Zavri\(/.test(oc)) return;
    const o = ffOknoZ(b); if (!o || !ffOknoJeZmeneno(o)) return;
    e.stopPropagation(); e.preventDefault();
    ffOknoDotaz(o, () => { try { (new Function(oc))(); } catch (x) { if (o.classList.contains('overlay')) o.classList.remove('open'); else o.remove(); } });
  }, true);
  //  otevření / zavření okna (class „open“) = čistý stav
  const sleduj = () => {
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(m => m.forEach(x => { if (x.attributeName === 'class') ffOknoCiste(x.target); }));
    document.querySelectorAll('.overlay').forEach(o => mo.observe(o, { attributes: true, attributeFilter: ['class'] }));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sleduj); else sleduj();
}
Object.assign(typeof window !== 'undefined' ? window : {}, { ffOknoZmeneno, ffOknoCiste, ffOknoJeZmeneno, ffOknoHlidej, ffOknoDotaz, ffOknoUlozTlacitko });

//  Najde nejvrchnější otevřené okno (podle z-indexu) a zavře ho. Vrací true, když něco zavřel.
function ffZpetZavriVrchni(doc) {
  doc = doc || document;
  const top = ffOtevrenaOkna(doc)[0];
  if (top) {
    //  S26 (v11.74, Milan: „karta se mi zavřela, a nevím, že bych kliknul“): systémové Zpět
    //  (i gesto od okraje displeje při držení telefonu) zavře velkou kartu až na DRUHÉ Zpět do 2,5 s.
    if (FF_ZPET_DVAKRAT.includes(top.id) && !(_ffZpet.oknoId === top.id && Date.now() < _ffZpet.oknoDo)) {
      _ffZpet.oknoId = top.id; _ffZpet.oknoDo = Date.now() + 2500;
      if (typeof showToast === 'function') showToast('Zpět ještě jednou kartu zavře');
      return true;
    }
    //  S26 (v11.72): neuložené změny → zeptat se, nezavírat
    if (top.id !== 'ffOknoDotaz' && ffOknoJeZmeneno(top)) {
      const fn0 = FF_ZPET_ZAVRI[top.id] && window[FF_ZPET_ZAVRI[top.id]];
      ffOknoDotaz(top, () => { if (typeof fn0 === 'function') fn0(); else if (top.classList.contains('open')) top.classList.remove('open'); else top.remove(); });
      return true;
    }
    const fn = FF_ZPET_ZAVRI[top.id] && window[FF_ZPET_ZAVRI[top.id]];
    if (typeof fn === 'function') fn();
    else if (top.classList.contains('open')) { top.classList.remove('open'); if (top.classList.contains('paywall-screen')) doc.body.style.overflow = ''; }
    else top.remove();
    return true;
  }
  const sb = doc.getElementById('sidebar');
  if (sb && sb.classList.contains('open')) { sb.classList.remove('open'); return true; }
  return false;
}
function _ffZpetNavEl(name) {
  return Array.from(document.querySelectorAll('.nav-item')).find(n => (n.getAttribute('onclick') || '').includes(`'${name}'`)) || null;
}
function ffZpetPopstate() {
  if (Date.now() < _ffZpet.odchodDo) { history.back(); return; }            // druhé Zpět → pryč z appky
  //  nepřihlášený (přihlašovací obrazovka) → Zpět se chová normálně
  if (!window._currentUser && !(typeof _isLocalMode !== 'undefined' && _isLocalMode)) { history.back(); return; }
  const hotovo = () => { _ffZpetStraz(); _ffZpet.obnovit = true; };
  //  S25 (v11.53): běží analýza (čekací okno) → Zpět nic nezavře ani nepřepne
  if (typeof ffCekaniBezi === 'function' && ffCekaniBezi()) {
    if (typeof showToast === 'function') showToast('⏳ Počkej prosím, analýza ještě běží');
    return hotovo();
  }
  //  v13.03 (audit A2): okno PINu Zpět nezavře – dřív se zavřelo a pod ním byla otevřená appka
  if (typeof ffPinOtevreny === 'function' && ffPinOtevreny()) return hotovo();
  if (ffZpetZavriVrchni()) return hotovo();
  let prev = _ffZpet.stack.pop();
  while (prev && prev === curPage) prev = _ffZpet.stack.pop();
  const cil = prev || (curPage !== 'prehled' ? 'prehled' : null);
  if (cil && document.getElementById('page-' + cil)) {
    _ffZpet.zpetBezi = true;
    try { showPage(cil, _ffZpetNavEl(cil)); } finally { _ffZpet.zpetBezi = false; }
    return hotovo();
  }
  _ffZpet.odchodDo = Date.now() + 2500;
  if (typeof showToast === 'function') showToast('Pro odchod z aplikace stiskni Zpět ještě jednou');
  hotovo();
}
function ffZpetInit() {
  if (_ffZpet.aktivni || typeof window === 'undefined' || !window.history || !history.pushState || !window.addEventListener) return;
  _ffZpet.aktivni = true;
  try { history.replaceState({ ff: 'zaklad' }, ''); } catch (e) {}
  _ffZpetStraz(); _ffZpet.obnovit = true;
  window.addEventListener('popstate', ffZpetPopstate);
  const dotyk = () => { if (_ffZpet.obnovit) { _ffZpet.obnovit = false; _ffZpetStraz(); } };
  window.addEventListener('pointerdown', dotyk, { capture: true, passive: true });
  window.addEventListener('keydown', dotyk, { capture: true, passive: true });
}
if (typeof window !== 'undefined' && window.addEventListener && typeof document !== 'undefined') {
  if (document.readyState === 'complete') ffZpetInit(); else window.addEventListener('load', ffZpetInit);
}
Object.assign(typeof window !== 'undefined' ? window : {}, { ffZpetInit, ffZpetPopstate, ffZpetZavriVrchni, ffOtevrenaOkna });

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.52) – OCHRANA ROZDĚLANÉ PRÁCE (Milan: „chci stabilitu bez přepisování rozdělané práce“)
//  Stránka se dřív překreslovala po každé synchronizaci – i když jsem zrovna psal do
//  formuláře, měl otevřený editor účtenky nebo kartu výrobku. Překreslení postavilo
//  formulář znovu z uložených dat a rozepsané zmizelo.
//  Teď se překreslení, které NESPUSTIL uživatel (změna z jiného zařízení, dokončené
//  uložení na pozadí), odloží, dokud:
//    · je kurzor v poli (input/textarea/select),
//    · je otevřený editor účtenky, okno, karta, skener nebo modal,
//    · je na stránce rozepsaný formulář (psal jsem a ještě nic neuložil/nepřepnul),
//    · nebo prvek nese data-rozprac.
//  Jakmile nic z toho neplatí, stránka se překreslí sama.
// ══════════════════════════════════════════════════════════════════════
const _ffRozprac = { formular: null, formularKdy: 0, ceka: false, timer: null, toastKdy: 0 };
//  Editor účtenky (z Historie i nově naskenovaná) – jen když je opravdu vidět. Samotný příznak
//  _receiptEditorOpen nestačí: po přepnutí stránky může zůstat viset a blokoval by vše.
function _ffEditorUctenky() {
  const videt = el => !!el && (el.offsetParent !== null || el.getClientRects().length > 0);
  if (window._receiptEditorOpen && Array.from(document.querySelectorAll('[id^="rcpt_hist_"]'))
      .some(x => x.style.display === 'block' && x.innerHTML.trim() && videt(x))) return true;
  const pv = document.getElementById('receiptPreview');
  return !!(pv && pv.style.display !== 'none' && pv.querySelector('#receiptEditForm') && videt(pv));
}
function ffRozpracovano() {
  if (typeof document === 'undefined' || !document.body) return false;
  if (_ffEditorUctenky()) return true;
  const a = document.activeElement;
  if (a && a !== document.body && a.matches && a.matches('textarea, select, [contenteditable="true"], [contenteditable=""], input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color])')) return true;
  if (_ffRozprac.formular && typeof curPage !== 'undefined' && _ffRozprac.formular === curPage) {
    if (Date.now() - (_ffRozprac.formularKdy || 0) < FF_ROZPRAC_VYPRSI) return true;
    _ffRozprac.formular = null;                    // zapomenutý rozepsaný formulář už nebrzdí
  }
  if (document.querySelector('[data-rozprac]')) return true;
  return ffOtevrenaOkna().length > 0;
}
function _ffRenderTed() {
  if (typeof renderPageDebounced === 'function') renderPageDebounced();
  else if (typeof renderPage === 'function') renderPage();
}
//  zdroj: 'vzdalene' (přišlo z jiného zařízení) | 'ulozeni' (dokončený zápis)
function ffRenderBezpecne(zdroj) {
  if (!ffRozpracovano()) { _ffRozprac.ceka = false; _ffRenderTed(); return true; }
  _ffRozprac.ceka = true;
  if (zdroj === 'vzdalene' && Date.now() - _ffRozprac.toastKdy > 60000 && typeof showToast === 'function') {
    _ffRozprac.toastKdy = Date.now();
    showToast('🔄 Přišly změny z jiného zařízení – ukážu je, až dokončíš úpravu');
  }
  if (!_ffRozprac.timer) {
    _ffRozprac.timer = setInterval(() => {
      if (!_ffRozprac.ceka) { clearInterval(_ffRozprac.timer); _ffRozprac.timer = null; _ffCekaPill(); return; }
      if (ffRozpracovano()) { _ffCekaPill(); return; }
      clearInterval(_ffRozprac.timer); _ffRozprac.timer = null; _ffRozprac.ceka = false;
      _ffCekaPill();
      _ffRenderTed();
    }, 800);
  }
  return false;
}
//  Psaní do formuláře na stránce = rozpracováno (do překreslení/přepnutí stránky, nejdéle 5 min).
//  Nepočítají se filtry a vyhledávání (výběry, zaškrtávátka, hledací pole) – ty nic
//  neuchovávají a jinak by zbytečně zdržely zobrazení novějších dat.
//  S26 (v11.74, Milan: „když se akce nepropíše hned, vypadá to, že appka nefunguje“): 5 min → 60 s
//  od posledního úhozu; klepnutí na Uložit/Přidat/Potvrdit rozepsanou práci ukončí hned.
const FF_ROZPRAC_VYPRSI = 60 * 1000;
function _ffJeFiltr(t) {
  if (!t || !t.tagName) return true;
  if (t.tagName === 'SELECT') return true;
  if (t.tagName === 'INPUT' && /^(checkbox|radio|range|search|button|submit|file|color)$/i.test(t.type || '')) return true;
  const jm = ((t.id || '') + ' ' + (t.name || '') + ' ' + (t.getAttribute && t.getAttribute('placeholder') || '')).toLowerCase();
  return /search|filtr|filter|hled|query|vyhled/.test(jm);
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('input', e => {
    const t = e.target;
    if (t && t.closest && t.closest('.page') && !_ffJeFiltr(t) && typeof curPage !== 'undefined') {
      _ffRozprac.formular = curPage; _ffRozprac.formularKdy = Date.now();
    }
  }, true);
  //  Uložit / Přidat / Potvrdit = rozepsané je hotové → čekající překreslení může hned
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b && /Uložit|Přidat|Potvrdit|💾|✓/.test(b.textContent || '')) { _ffRozprac.formular = null; setTimeout(_ffCekaPill, 900); }
  }, true);
}
//  Když čeká překreslení (rozepsaná práce, otevřené okno), ukáže se dole malé „🔄 Ukázat změny“ –
//  ať je vidět, že appka změnu má, jen ji nechce kreslit přes rozdělanou práci. Klepnutí = hned.
function _ffCekaPill() {
  if (typeof document === 'undefined' || !document.body) return;
  let p = document.getElementById('ffCekaPill');
  const a = document.activeElement;
  const pise = a && a !== document.body && a.matches && a.matches('input, textarea, [contenteditable]');
  const ukaz = _ffRozprac.ceka && !pise && !ffOtevrenaOkna().length && !_ffEditorUctenky();
  if (!ukaz) { if (p) p.remove(); return; }
  if (p) return;
  p = document.createElement('button'); p.id = 'ffCekaPill'; p.type = 'button';
  p.textContent = '🔄 Ukázat změny';
  p.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9000;background:var(--surface2,#232737);color:var(--text,#e8eaf2);border:1px solid var(--income,#4ade80);border-radius:20px;padding:7px 16px;font-size:.8rem;font-weight:600;box-shadow:0 4px 18px rgba(0,0,0,.4);cursor:pointer';
  p.onclick = () => { p.remove(); _ffRozprac.formular = null; _ffRozprac.ceka = false; if (_ffRozprac.timer) { clearInterval(_ffRozprac.timer); _ffRozprac.timer = null; } _ffRenderTed(); };
  document.body.appendChild(p);
}
Object.assign(typeof window !== 'undefined' ? window : {}, { ffRozpracovano, ffRenderBezpecne });

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.53, Milan: „při probíhající analýze účtenky nevím, co se děje – chybí přesýpací
//  hodiny, okno, abych mezitím nikam neklikal“)
//  ČEKACÍ OKNO pro dlouhé operace (analýza účtenky trvá 10–40 s). Přes celou obrazovku,
//  zablokuje klikání pod sebou, ukazuje:
//    · přesýpací hodiny a co se právě děje (kroky ✓ / ⏳ / ·),
//    · uběhlý čas a orientační průběh (odhad – skutečný průběh AI nehlásí, proto se pruh
//      zastaví na 90 % a dojede až s výsledkem),
//    · po 20 s tlačítko „Zrušit“ (když operace zrušení umí).
//  Tlačítko Zpět na telefonu okno nezavře (jen připomene, že se čeká).
// ══════════════════════════════════════════════════════════════════════
const _ffCek = { el: null, start: 0, timer: null, kroky: [], krok: 0, odhad: 20, zrusit: null };
function _ffCekStyl() {
  if (typeof document === 'undefined' || document.getElementById('ffCekaniStyl')) return;
  const st = document.createElement('style'); st.id = 'ffCekaniStyl';
  st.textContent = `
    #ffCekani{position:fixed;inset:0;z-index:12000;background:rgba(8,10,18,.72);display:flex;align-items:center;justify-content:center;padding:16px;touch-action:none;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
    #ffCekani .ffc-karta{background:var(--surface,#1b1f2e);color:var(--text,#e8eaf2);border:1px solid var(--border,#2c3247);border-radius:16px;padding:22px 20px 18px;width:100%;max-width:340px;box-shadow:0 18px 50px rgba(0,0,0,.45);text-align:center}
    #ffCekani .ffc-hodiny{font-size:2.6rem;line-height:1;display:inline-block;animation:ffcOtoc 2.4s ease-in-out infinite}
    @keyframes ffcOtoc{0%,40%{transform:rotate(0)}50%,90%{transform:rotate(180deg)}100%{transform:rotate(360deg)}}
    #ffCekani .ffc-tit{font-weight:700;font-size:1.02rem;margin:10px 0 2px}
    #ffCekani .ffc-pod{font-size:.76rem;color:var(--text2,#a8aec8);margin-bottom:14px}
    #ffCekani .ffc-kroky{text-align:left;font-size:.8rem;margin:0 auto 14px;display:inline-block}
    #ffCekani .ffc-krok{padding:3px 0;color:var(--text3,#7d849c)}
    #ffCekani .ffc-krok.hotovo{color:var(--income,#34d399)}
    #ffCekani .ffc-krok.ted{color:var(--text,#e8eaf2);font-weight:600}
    #ffCekani .ffc-pruh{height:6px;background:var(--surface2,#252a3b);border-radius:4px;overflow:hidden}
    #ffCekani .ffc-pruh>div{height:100%;width:0;background:var(--accent,#60a5fa);border-radius:4px;transition:width .5s linear}
    #ffCekani .ffc-cas{display:flex;justify-content:space-between;font-size:.7rem;color:var(--text3,#7d849c);margin-top:6px}
    #ffCekani .ffc-zrus{margin-top:14px;display:none}
    @media (prefers-reduced-motion: reduce){#ffCekani .ffc-hodiny{animation:none}}
  `;
  document.head.appendChild(st);
}
function _ffCekKresli() {
  const el = _ffCek.el; if (!el) return;
  const s = Math.floor((Date.now() - _ffCek.start) / 1000);
  const kroky = _ffCek.kroky.map((t, i) => {
    const c = i < _ffCek.krok ? 'hotovo' : i === _ffCek.krok ? 'ted' : '';
    return `<div class="ffc-krok ${c}">${i < _ffCek.krok ? '✓' : i === _ffCek.krok ? '⏳' : '·'} ${escHtml(t)}</div>`;
  }).join('');
  const k = el.querySelector('.ffc-kroky'); if (k && k.innerHTML !== kroky) k.innerHTML = kroky;
  //  orientační průběh: kroky + čas proti odhadu, nikdy ne 100 % před koncem
  const podilKroku = _ffCek.kroky.length ? _ffCek.krok / _ffCek.kroky.length : 0;
  const podilCasu = Math.min(1, s / Math.max(1, _ffCek.odhad));
  const pct = Math.min(90, Math.round(Math.max(podilKroku, podilCasu * 0.9) * 100));
  const pr = el.querySelector('.ffc-pruh>div'); if (pr) pr.style.width = pct + '%';
  const cas = el.querySelector('.ffc-cas-ted'); if (cas) cas.textContent = s + ' s';
  const pozn = el.querySelector('.ffc-cas-pozn');
  if (pozn) pozn.textContent = s > _ffCek.odhad * 1.5 ? 'trvá to déle než obvykle…' : 'obvykle ' + _ffCek.odhadText;
  const z = el.querySelector('.ffc-zrus'); if (z && _ffCek.zrusit && s >= 20) z.style.display = 'inline-block';
}
//  ffCekaniStart({ titulek, podtitulek, kroky:[…], odhadS, odhadText, zrusit: fn })
function ffCekaniStart(o) {
  if (typeof document === 'undefined' || !document.body) return;
  o = o || {};
  ffCekaniKonec();
  _ffCekStyl();
  Object.assign(_ffCek, { start: Date.now(), kroky: o.kroky || [], krok: 0, odhad: o.odhadS || 20, odhadText: o.odhadText || '10–30 s', zrusit: o.zrusit || null });
  const el = document.createElement('div');
  el.id = 'ffCekani';
  el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-busy', 'true');
  el.innerHTML = `<div class="ffc-karta">
      <div class="ffc-hodiny" aria-hidden="true">⏳</div>
      <div class="ffc-tit">${escHtml(o.titulek || 'Pracuji…')}</div>
      <div class="ffc-pod">${escHtml(o.podtitulek || 'Nezavírej aplikaci, za chvíli to bude.')}</div>
      <div class="ffc-kroky"></div>
      <div class="ffc-pruh"><div></div></div>
      <div class="ffc-cas"><span class="ffc-cas-ted">0 s</span><span class="ffc-cas-pozn"></span></div>
      <button type="button" class="btn btn-ghost btn-sm ffc-zrus">Zrušit</button>
    </div>`;
  //  nic pod oknem nejde zmáčknout ani posunout
  ['click', 'pointerdown', 'touchstart', 'wheel'].forEach(ev => el.addEventListener(ev, e => { if (!e.target.closest('.ffc-zrus')) { e.stopPropagation(); if (ev !== 'touchstart' && ev !== 'pointerdown') e.preventDefault(); } }, { passive: false }));
  el.querySelector('.ffc-zrus').addEventListener('click', () => { const f = _ffCek.zrusit; ffCekaniKonec(); if (typeof f === 'function') f(); });
  document.body.appendChild(el);
  _ffCek.el = el;
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  _ffCekKresli();
  _ffCek.timer = setInterval(_ffCekKresli, 500);
}
function ffCekaniKrok(i) { _ffCek.krok = Math.max(_ffCek.krok, i); _ffCekKresli(); }
function ffCekaniKonec() {
  if (_ffCek.timer) { clearInterval(_ffCek.timer); _ffCek.timer = null; }
  if (_ffCek.el) { const pr = _ffCek.el.querySelector('.ffc-pruh>div'); if (pr) pr.style.width = '100%'; _ffCek.el.remove(); _ffCek.el = null; }
  _ffCek.zrusit = null;
}
function ffCekaniBezi() { return !!_ffCek.el; }
Object.assign(typeof window !== 'undefined' ? window : {}, { ffCekaniStart, ffCekaniKrok, ffCekaniKonec, ffCekaniBezi });

// ══════════════════════════════════════════════════════

// ── TODO-082: COICOP agregáty ──
//  v12.63 (Milan: „potřebuji vědět, které transakce nemají přiřazený COICOP“): vrací i `chybi` – kde přesně
//  číslo chybí (kategorie / podkategorie, částka, transakce) – a `mimo` = co je VĚDOMĚ mimo spotřebu
//  (COICOP 0, splátky, daně…). To se dřív počítalo do „nemá přiřazené číslo“, i když to tak má být.
function computeCoicopAggregates(txs, D) {
  const defMap = Object.fromEntries((typeof DEFAULT_CATEGORIES!=='undefined'?DEFAULT_CATEGORIES:[]).map(d=>[d.id,d]));
  const result = {};
  let unassigned = 0, mimo = 0;
  const chybi = {};
  (txs||[]).forEach(tx => {
    if(tx.type !== 'expense') return;
    if(tx.isBalancing) return;
    //  v12.49 (audit K1): stejný základ jako expSum – bez rodiče rozdělené platby (jinak 2×), bez přesunů, v Kč
    if(tx.splitParent) return;
    if(typeof isTransferTx === 'function' && isTransferTx(tx)) return;
    const catId = tx.catId || tx.category || '';
    const amt = Math.abs((typeof txCZK === 'function') ? txCZK(tx, D) : (tx.amount || tx.amt || 0));
    if(amt <= 0) return;
    // FIX (S12.1): overridy přiřazené adminem/uživatelem (uložené ve Firebase) mají přednost – coicopProTx
    const defCat = defMap[catId];
    let coicop = defCat?.coicop || null;
    if(defCat?.coicopOverrides && tx.subcat && defCat.coicopOverrides[tx.subcat]) coicop = defCat.coicopOverrides[tx.subcat];
    const userCat = (D?.categories||[]).find(c=>c.id===catId);
    if(userCat?.coicopOverrides && tx.subcat && userCat.coicopOverrides[tx.subcat] !== undefined && userCat.coicopOverrides[tx.subcat] !== null) coicop = userCat.coicopOverrides[tx.subcat]; // i 0 = mimo COICOP
    else if(!coicop && userCat?.coicop) coicop = userCat.coicop;
    else if(!coicop && userCat?.coicopMimo) coicop = 0;   // v12.63: kategorie označená „mimo spotřebu“
    if(coicop && coicop >= 1 && coicop <= 13) {
      result[coicop] = (result[coicop]||0) + amt;
    } else if(coicop === 0) {
      mimo += amt;   // v12.63: vědomě mimo spotřebu – nepatří do „chybí“
    } else {
      unassigned += amt;
      const klic = !catId ? '' : (!userCat ? catId + '|?' : catId);
      const z = chybi[klic] || (chybi[klic] = { catId: catId || null, nazev: !catId ? 'Bez kategorie' : (userCat ? (userCat.name || catId) : 'Smazaná kategorie'), ikona: userCat?.icon || (!catId ? '❔' : '🗑️'), castka: 0, pocet: 0, txs: [], lzePriradit: !!userCat });
      z.castka += amt; z.pocet++; if (z.txs.length < 40) z.txs.push({ id: tx.id, name: tx.name || tx.note || '', date: tx.date, amount: amt, subcat: tx.subcat || '' });
    }
  });
  return {cats: result, unassigned: Math.round(unassigned), mimo: Math.round(mimo), chybi: Object.values(chybi).sort((a, b) => b.castka - a.castka)};
}
//  Seznam „kde COICOP chybí“ pod hláškou v Komunitním přehledu. Výběr oddílu se uloží ke kategorii hned.
function coicopChybiSeznam(D, mesice) {
  const sl = {};
  (mesice || []).forEach(x => { (computeCoicopAggregates(getTx(x.m, x.y, D) || [], D).chybi || []).forEach(z => {
    const k = (z.catId || '') + '|' + z.nazev, c = sl[k] || (sl[k] = Object.assign({}, z, { castka: 0, pocet: 0, txs: [] }));
    c.castka += z.castka; c.pocet += z.pocet; c.txs.push(...z.txs);
  }); });
  return Object.values(sl).map(z => Object.assign(z, { txs: z.txs.sort((a, b) => b.amount - a.amount).slice(0, 30) })).sort((a, b) => b.castka - a.castka);
}
function coicopChybiHTML(D, mesice, n) {
  const sez = coicopChybiSeznam(D, mesice); if (!sez.length) return '';
  const e = typeof escHtml === 'function' ? escHtml : (x => String(x));
  const G = typeof COICOP_GROUPS_DEF !== 'undefined' ? COICOP_GROUPS_DEF : [];
  const kc = x => (typeof fmt === 'function' ? fmt(Math.round(x)) : Math.round(x)) + ' Kč';
  const dat = d => { const x = new Date(String(d) + 'T12:00:00'); return isNaN(x) ? '' : `${x.getDate()}. ${x.getMonth() + 1}.`; };
  const nn = Math.max(1, n || 1);
  return `<div class="coicop-chybi" style="margin-top:8px;display:flex;flex-direction:column;gap:6px">
    ${sez.map(z => `<details style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:6px 8px">
      <summary style="cursor:pointer;display:flex;gap:6px;align-items:center;list-style:revert">
        <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(z.ikona)} <b>${e(z.nazev)}</b> <span style="color:#a8aec8">· ${z.pocet}×</span></span>
        <span style="white-space:nowrap;font-weight:700">${kc(z.castka / nn)}${nn > 1 ? '<span style="font-weight:400;color:#a8aec8">/měs.</span>' : ''}</span>
      </summary>
      ${z.lzePriradit ? `<div style="display:flex;gap:6px;align-items:center;margin:6px 0 4px;flex-wrap:wrap">
        <span style="font-size:.7rem;color:#a8aec8">Oddíl:</span>
        <select class="fi" style="flex:1 1 200px;min-width:0;font-size:.74rem;padding:5px 8px" onchange="coicopPriradit('${e(z.catId)}',this.value)">
          <option value="">— vyber —</option>
          ${G.map(g => `<option value="${g.id}">${g.icon} ${g.id}. ${e(g.name)}</option>`).join('')}
          <option value="0">🚫 Mimo spotřebu (splátky, daně, převody k sobě…)</option>
        </select></div>` : `<div style="font-size:.7rem;color:#a8aec8;margin:6px 0 4px">${z.catId ? 'Kategorie už neexistuje – transakcím vyber novou kategorii.' : 'Transakcím chybí kategorie – doplň ji v Transakcích, COICOP se vezme z ní.'}</div>`}
      <div style="font-size:.7rem;color:var(--text2)">${z.txs.map(t => `<div style="display:flex;gap:6px;padding:2px 0;border-top:1px solid rgba(255,255,255,.04)"><span style="color:#a8aec8;white-space:nowrap">${dat(t.date)}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(t.name || '–')}${t.subcat ? ' · ' + e(t.subcat) : ''}</span><span style="white-space:nowrap">${kc(t.amount)}</span></div>`).join('')}${z.pocet > z.txs.length ? `<div style="color:#a8aec8">+ dalších ${z.pocet - z.txs.length}</div>` : ''}</div>
    </details>`).join('')}
  </div>`;
}
function coicopPriradit(catId, hodnota) {
  const D = typeof getData === 'function' ? getData() : null; if (!D || hodnota === '') return;
  const c = (D.categories || []).find(x => x.id === catId); if (!c) return;
  const n = parseInt(hodnota, 10);
  if (n === 0) { delete c.coicop; c.coicopMimo = true; }
  else if (n >= 1 && n <= 13) { c.coicop = n; delete c.coicopMimo; }
  else return;
  c.coicopAi = Object.assign({}, c.coicopAi || {}, { kat: 'potvrzeno' });   // AI se už neptá
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast(n === 0 ? '🚫 Kategorie je mimo spotřebu' : '✅ COICOP přiřazen');
  if (typeof renderKomunita === 'function') renderKomunita();
}
if (typeof window !== 'undefined') Object.assign(window, { coicopChybiSeznam, coicopChybiHTML, coicopPriradit });

// ══════════════════════════════════════════════════════
//  v12.54 (Milan: „ze VŠECH transakcí · měsíční průměr – mělo by to být celoroční, ne v daném měsíci“)
//  cesta: Komunitní přehled → 🔢 Já vs. ČSÚ → karta 🇨🇿 Jak utrácíš proti průměru
//  ČSÚ udává ROČNÍ průměr přepočtený na měsíc. Proti němu se proto staví tvůj průměr za posledních až
//  12 DOKONČENÝCH měsíců (jen měsíce, ve kterých máš nějaký výdaj). Dřív se bral jediný vybraný měsíc,
//  takže rozběhnutý měsíc vycházel „pod průměrem“ a úspory 95 %.
//  obdobi: 'rok' = průměr dokončených měsíců, 'mesic' = jen vybraný měsíc. now = dnešek (kvůli testům).
// ══════════════════════════════════════════════════════
function komunitaMesice(D, m, y, n, now) {
  const dnes = now || new Date(), cm = dnes.getMonth(), cy = dnes.getFullYear();
  const jeVydaj = t => t && t.type === 'expense' && !t.isBalancing && !t.splitParent && !(typeof isTransferTx === 'function' && isTransferTx(t));
  let mm = m, yy = y;
  if (yy > cy || (yy === cy && mm >= cm)) { mm = cm - 1; yy = cy; if (mm < 0) { mm = 11; yy--; } }   // běžící / budoucí měsíc → od posledního dokončeného
  const out = [];
  for (let i = 0; i < 36 && out.length < (n || 12); i++) {
    if ((getTx(mm, yy, D) || []).some(jeVydaj)) out.push({ m: mm, y: yy });
    else if (out.length) break;                       // souvislá řada – díra v historii ji ukončí
    if (--mm < 0) { mm = 11; yy--; }
  }
  return out;
}
function komunitaMojeVydaje(D, obdobi, m, y, now) {
  const dnes = now || new Date();
  const jeVydaj = t => t && t.type === 'expense' && !t.isBalancing && !t.splitParent && !(typeof isTransferTx === 'function' && isTransferTx(t));
  const jeden = (mm, yy) => {
    const txs = getTx(mm, yy, D) || [];
    const a = computeCoicopAggregates(txs, D);
    return { cats: a.cats, unassigned: a.unassigned, exp: txs.filter(jeVydaj).reduce((s, t) => s + Math.abs(txCZK(t, D)), 0) };
  };
  const probiha = (y === dnes.getFullYear() && m === dnes.getMonth());
  let mesice = obdobi === 'rok' ? komunitaMesice(D, m, y, 12, dnes) : [];
  if (obdobi !== 'rok' || !mesice.length) {
    const j = jeden(m, y);
    return Object.assign(j, { obdobi: 'mesic', n: 1, mesice: [{ m, y }], probiha, bezHistorie: obdobi === 'rok' });
  }
  const cats = {}; let unassigned = 0, exp = 0;
  mesice.forEach(x => { const j = jeden(x.m, x.y); Object.keys(j.cats).forEach(k => { cats[k] = (cats[k] || 0) + j.cats[k]; }); unassigned += j.unassigned; exp += j.exp; });
  const n = mesice.length;
  Object.keys(cats).forEach(k => { cats[k] = cats[k] / n; });
  return { obdobi: 'rok', n, mesice, cats, unassigned: Math.round(unassigned / n), exp: exp / n, probiha: false, bezHistorie: false };
}
if (typeof window !== 'undefined') Object.assign(window, { komunitaMesice, komunitaMojeVydaje });

// ══════════════════════════════════════════════════════════════════════
//  KOMUNITNÍ PSEUDONYM (FIX-307, S21)
//  Záznamy v community/{měsíc}/users byly klíčované `uid`. Od v10.24 je sice
//  čte jen vlastník a admin, ale klíč sám je pořád přímý identifikátor –
//  a uid appka vybízí sdílet (partnerský odkaz ?partnerOf={uid}). Kdo ho zná,
//  ví, který záznam čí je; stačilo by jediné povolení navíc v pravidlech.
//  Nově se publikuje pod náhodným pseudonymem, uloženým v users/{uid}/communityId.
//  Vazba pseudonym→uid tak existuje jen uvnitř uživatelova vlastního podstromu,
//  kam nikdo jiný nevidí. Worker při agregaci klíče vůbec nezkoumá.
// ══════════════════════════════════════════════════════════════════════
let _communityIdCache = null;
async function getCommunityId() {
  if (_communityIdCache) return _communityIdCache;
  if (!window._currentUser || !window._db) return null;
  const uid = window._currentUser.uid;
  try {
    const snap = await _get(_ref(_db, `users/${uid}/communityId`));
    if (snap.exists() && typeof snap.val() === 'string' && snap.val().length >= 8) {
      _communityIdCache = snap.val();
      return _communityIdCache;
    }
    // SKILL 31: chybějící uzel neznamená „smazáno\", ale „ještě nevznikl\".
    const novy = (crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2))
      .replace(/-/g, '');
    await _set(_ref(_db, `users/${uid}/communityId`), novy);
    _communityIdCache = novy;
    return novy;
  } catch (e) {
    console.warn('[community] pseudonym:', e?.message);
    return null;
  }
}
window.getCommunityId = getCommunityId;

// Starý záznam klíčovaný uid se při prvním pseudonymním zápisu odstraní.
// Bez toho by v databázi zůstal identifikovatelný otisk i po přechodu.
async function dropLegacyCommunityRecord(monthKey) {
  try {
    if (!window._currentUser || !window._db) return;
    await _set(_ref(_db, `community/${monthKey}/users/${window._currentUser.uid}`), null);
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'helpers:dropLegacyCommunityRecord'); /* pravidla to nemusí povolit u cizího klíče – není to chyba */ }
}
window.dropLegacyCommunityRecord = dropLegacyCommunityRecord;

async function uploadCoicopToFirebase(month, year, D) {
  //  v12.49 (audit S29 K1): JEDINÁ cesta zápisu do komunity je publishCommunityStats().
  //  Dřív tahle funkce zapisovala do téhož uzlu vlastní výpočet: skutečný příjem místo základního, částky
  //  v nominále cizí měny, rozdělenou platbu dvakrát (rodič i části) a bez velikosti domácnosti → záznam
  //  uživatele střídal dvě různé verze (26 000 vs. 27 000 Kč) a vypadával z průměru na spotřební jednotku.
  try { if (typeof publishCommunityStats === 'function') await publishCommunityStats(D || getData()); }
  catch (e) { console.warn('uploadCoicop failed:', e?.message); }
}

// ══════════════════════════════════════════════════════
//  UI HELPERY (Session 11) – proti duplikaci inline HTML
//  Vzor: render funkce skládají HTML z těchto helperů místo
//  opakovaného psaní stejných <div style="...">. Compute funkce
//  počítají hodnoty zvlášť a sem posílají jen hotová čísla/texty.
// ══════════════════════════════════════════════════════

// Jedna stat-karta (hodnota + popisek). color = CSS proměnná/hex.
// opts: {sub, onclick, valueIsHtml}
function statCard(value, label, color, opts = {}) {
  const c = color || 'var(--text)';
  const val = opts.valueIsHtml ? value : escHtml(value);
  const click = opts.onclick ? ` onclick="${opts.onclick}" style="cursor:pointer"` : '';
  return `<div class="stat-card-h"${click} style="background:var(--surface2);border-radius:10px;padding:11px;text-align:center;border:1px solid var(--border);min-width:0">
    <div class="stat-value-h" style="color:${c}">${val}</div>
    <div class="stat-label-h">${escHtml(label)}</div>
    ${opts.sub ? `<div style="font-size:.66rem;color:#8b90a8;margin-top:2px">${escHtml(opts.sub)}</div>` : ''}
  </div>`;
}

// Mřížka stat-karet. cards = [{value,label,color,...opts}]. cols = počet sloupců.
function statGrid(cards, cols = 3) {
  return `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px">
    ${cards.map(c => statCard(c.value, c.label, c.color, c)).join('')}
  </div>`;
}

// Prázdný stav (ikona + titulek + volitelný popis).
function emptyState(icon, title, desc) {
  return `<div class="empty">
    <div class="ei">${icon || '📭'}</div>
    <div class="et">${escHtml(title || '')}</div>
    ${desc ? `<div style="font-size:.78rem;color:#a8aec8;margin-top:4px">${escHtml(desc)}</div>` : ''}
  </div>`;
}

// Karta se záhlavím (title) a tělem (bodyHtml).
function sectionCard(title, bodyHtml, opts = {}) {
  const right = opts.headerRight ? opts.headerRight : '';
  return `<div class="card"${opts.style ? ` style="${opts.style}"` : ''}>
    <div class="card-header"><span class="card-title">${title}</span>${right}</div>
    <div class="card-body"${opts.bodyStyle ? ` style="${opts.bodyStyle}"` : ''}>${bodyHtml}</div>
  </div>`;
}

// Bezpečný escape pro vkládání textu do HTML (sdílený helper).
// ══════════════════════════════════════════════════════
//  S23 (PLAN-mapa-produktu, F1): JEDNA NORMALIZACE NÁZVŮ PRO CELOU APPKU
//  Dosud se klíč položky počítal na devíti místech ve čtyřech různých verzích
//  (jedna neřešila jednotky vůbec, jiná ořezávala na 25 nebo 40 znaků, každá
//  měla jiný seznam jednotek). Stejná položka proto žila pod několika klíči –
//  co sis namapoval v editoru, sledování cen nenašlo.
//
//  normName()  → klíč BEZ množství: „ROHLÍK 43G" i „Rohlik 43 g" → „rohlik"
//  normQty()   → množství zvlášť: {hodnota:43, jednotka:'g'} (NEZAHAZUJE se,
//                shrinkflace i cena za kg ho potřebují)
//  normKey()   → klíč VČETNĚ množství pro případy, kde jsou různá balení
//                různé výrobky: „rohlik 43g"
// ══════════════════════════════════════════════════════
const NORM_JEDNOTKY_RE = /(\d+(?:[.,]\d+)?)\s*(kg|g|mg|l|dl|cl|ml|ks|x|cm|mm|m)\b/;
const NORM_JEDNOTKY_RE_G = /\d+(?:[.,]\d+)?\s*(kg|g|mg|l|dl|cl|ml|ks|x|cm|mm|m)\b/g;

function normQty(text) {
  const m = String(text || '').toLowerCase().replace(',', '.').match(NORM_JEDNOTKY_RE);
  if (!m) return null;
  let h = parseFloat(m[1]), j = m[2];
  if (j === 'kg') { h *= 1000; j = 'g'; }
  else if (j === 'mg') { h /= 1000; j = 'g'; }
  else if (j === 'l') { h *= 1000; j = 'ml'; }
  else if (j === 'dl') { h *= 100; j = 'ml'; }
  else if (j === 'cl') { h *= 10; j = 'ml'; }
  else if (j === 'm') { h *= 100; j = 'cm'; }
  else if (j === 'mm') { h /= 10; j = 'cm'; }
  if (!isFinite(h) || h <= 0) return null;
  return { hodnota: Math.round(h * 1000) / 1000, jednotka: j };
}

//  S25 (Milan): GRAMÁŽ JAKO SAMOSTATNÉ POLE. „ORION KOFILA OPLATKA 42G“ →
//  název „ORION KOFILA OPLATKA“ + balení {m:42, j:'g'}. Název z účtenky (alias) zůstává
//  beze změny, oddělená gramáž se ukládá k položce a kartě.
function nazevBezGramaze(text) {
  return String(text || '').replace(/\s*\d+(?:[.,]\d+)?\s*(kg|g|mg|l|dl|cl|ml|ks|x)\b\.?/gi, ' ').replace(/\s+/g, ' ').trim();
}
function baleniZNazvu(text) {
  const q = normQty(text); if (!q || q.jednotka === 'cm') return null;
  return { m: q.hodnota, j: q.jednotka };   // g / ml / ks / x
}
//  S26 (v11.66): gramáž z textu včetně MULTIPACKU. „6x0,5l“ → {m: 3000, j: 'ml', kusy: 6},
//  „PIVO 4X0,5L“ → 2000 ml. Bez multipacku stejné jako baleniZNazvu. Používá ji
//  gramazPolozky (receipts.js) i pole Balení v editoru účtenky.
function gramazZTextu(text) {
  const s = String(text || '').toLowerCase().replace(/(\d),(\d)/g, '$1.$2');
  const mp = s.match(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|mg|l|dl|cl|ml)\b/);
  if (mp) {
    const q = normQty(mp[2] + mp[3]), n = parseInt(mp[1], 10);
    if (q && q.jednotka !== 'cm' && n > 0 && n < 100) return { m: Math.round(q.hodnota * n * 1000) / 1000, j: q.jednotka, kusy: n };
  }
  const q = normQty(s); if (!q || q.jednotka === 'cm') return null;
  return { m: q.hodnota, j: q.jednotka };
}
window.gramazZTextu = gramazZTextu;
//  v13.31 (Milan: „hmotnost přečetl jako 0,71 místo 0,7l“): čtečka plete malé „l“ s jedničkou. „YO sirup 0,71“ → „YO sirup 0,7l“,
//  „Nektar 11“ → „Nektar 1l“. Opravuje se jen obvyklý objem láhve BEZ jednotky; celé číslo (11, 21) jen když
//  litr potvrdí výklad AI (napoveda), protože „Pivo 11“ je jedenáctka.
const OCR_OBJEMY = ['0,1', '0,2', '0,25', '0,3', '0,33', '0,35', '0,4', '0,5', '0,7', '0,75', '1,25', '1,5', '1,75', '2,25', '2,5'];
function ocrObjemOprav(text, napoveda) {
  const s = String(text || ''), nap = String(napoveda || '').toLowerCase().replace(/(\d)\.(\d)/g, '$1,$2');
  const vNap = z => new RegExp('(^|[^\\d,])' + z + '\\s*l\\b').test(nap);
  return s.replace(/(^|[\sx×])(\d{1,2}(?:[.,]\d{1,2})?)1(?![\d.,])(?!\s*(?:kg|g|mg|l|dl|cl|ml|ks|x|×|%|°|kč|cm|mm|m)(?![a-zá-ž]))/gi, (cele, pred, cislo, kde) => {
    const z = cislo.replace('.', ','), des = z.includes(',');
    if (des ? (OCR_OBJEMY.includes(z) || vNap(z)) : (z.length === 1 && z !== '0' && vNap(z))) return pred + cislo + 'l';
    return cele;
  });
}
window.ocrObjemOprav = ocrObjemOprav;
//  „42 g“, „1,5 l“, „6 ks“ – pro zobrazení
function baleniText(b) {
  if (!b || !b.m) return '';
  const f = v => String(Math.round(v * 1000) / 1000).replace('.', ',');
  if (b.j === 'g') return b.m >= 1000 ? f(b.m / 1000) + ' kg' : f(b.m) + ' g';
  if (b.j === 'ml') return b.m >= 1000 ? f(b.m / 1000) + ' l' : f(b.m) + ' ml';
  if (b.j === 'x') return f(b.m) + '×';
  return f(b.m) + ' ' + b.j;
}
//  S26: multipack ukázat i s kusy – „6× 500 ml (3 l)“
function baleniTextCely(b) {
  if (!b || !b.m) return '';
  if (b.kusy > 1 && (b.j === 'g' || b.j === 'ml')) return b.kusy + '× ' + baleniText({ m: b.m / b.kusy, j: b.j }) + ' (' + baleniText(b) + ')';
  return baleniText(b);
}
window.baleniTextCely = baleniTextCely;
function normName(text) {
  return String(text || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')      // diakritika pryč
    .replace(NORM_JEDNOTKY_RE_G, ' ')                        // množství pryč
    .replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')                   // „mléko 1,5 %" → mléko
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 60);
}

function normKey(text) {
  const n = normName(text), q = normQty(text);
  return q ? n + ' ' + q.hodnota + q.jednotka : n;
}

window.normName = normName; window.normQty = normQty; window.normKey = normKey;

//  S28 (v12.30, audit bod 2): MÍSTNÍ datum 'YYYY-MM-DD'. new Date().toISOString() je v UTC → v Praze mezi
//  půlnocí a 1:00 (v létě 2:00) vyšel VČEREJŠEK – nová transakce, převod, šablona i import 1. 11. v 0:30
//  dostaly 31. 10. a spadly do minulého měsíce (jiný report, rozpočet, skóre). Jedna funkce pro celou appku.
function ffDatum(d) {
  const x = d == null ? new Date() : (d instanceof Date ? d : new Date(d));
  if (isNaN(x)) return '';
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}
function ffDnes() { return ffDatum(new Date()); }
window.ffDatum = ffDatum; window.ffDnes = ffDnes;

//  v12.08 (Milan: „u EVO paliva 67 kg/l a v Detektoru úspor 67 ks – nesedí jednotky“):
//  jednotka množství JEDNÉ položky účtenky: palivo z tankování = l, vážené zboží = kg / l, jinak ks.
function polozkaJednotka(it) {
  if (!it) return 'ks';
  if (typeof tankJePalivo === 'function' && tankJePalivo(it)) return 'l';
  const u = String(it.unit || '').toLowerCase();
  return u === 'kg' || u === 'l' ? u : 'ks';
}
//  Souhrn jednotek více nákupů: jedna jednotka → ta, různé → „ks/kg“ (podle výskytu).
function jednotkySouhrn(jednotky) {
  const u = [...new Set((jednotky || []).filter(Boolean))];
  return u.length ? u.sort().join('/') : 'ks';
}
window.polozkaJednotka = polozkaJednotka; window.jednotkySouhrn = jednotkySouhrn;

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
//  v13.14 (A5): text jako JS řetězec uvnitř HTML atributu – onclick="fn('${ffJsArg(x)}')".
//  Nejdřív JS (\ a '), pak HTML (& < > "). Uvozovka v názvu (Pivo "Plzeň") tak atribut neutrhne.
function ffJsArg(s) {
  return escHtml(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' '));
}
window.ffJsArg = ffJsArg;
//  v13.14 (A5): adresa fotky profilu (i partnera a člena domácnosti – profil si píše každý sám) jen
//  https://, escapovaná. Jinak '' (místo fotky 👤). Brání „javascript:“ i utržení atributu src.
function ffFotoUrl(u) { u = String(u == null ? '' : u).trim(); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? escHtml(u) : ''; }
window.ffFotoUrl = ffFotoUrl;

//  v13.14 (audit S30 A23): KONTROLNÍ OTISKY (SRI) knihoven z cizích serverů. Když by někdo na CDN
//  knihovnu podvrhl, prohlížeč ji nespustí. Otisk = SHA-384 přesného souboru z balíčku npm (jsdelivr
//  i unpkg ho servírují beze změny). Při změně verze knihovny přepočítat:
//    npm pack balicek@verze && openssl dgst -sha384 -binary soubor | openssl base64 -A
//  Bez otisku zůstává: Google Analytics a Sentry (načítací skripty se mění na serveru, otisk nejde),
//  Firebase SDK (ES moduly přes import – prohlížeč otisk u importu neumí spolehlivě).
const FF_SRI = {
  'https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js': 'sha384-ylLhng89kD62+PVK1cjm4rAYg69zDlGrbbSfAE2Eb8Xqf8RoAQCMcRoUXZh7pAPC',
  'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js': 'sha384-ylLhng89kD62+PVK1cjm4rAYg69zDlGrbbSfAE2Eb8Xqf8RoAQCMcRoUXZh7pAPC',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js': 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',
  'https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js': 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js': 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js': 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU',
};
//  Načte skript z CDN s otiskem (je-li známý). Promise: resolve po načtení, reject při chybě i nesouhlasu otisku.
function ffNactiSkript(url) {
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    if (FF_SRI[url]) { sc.integrity = FF_SRI[url]; sc.crossOrigin = 'anonymous'; }
    sc.src = url; sc.onload = res; sc.onerror = rej;
    document.head.appendChild(sc);
  });
}
window.ffNactiSkript = ffNactiSkript;

// ══════════════════════════════════════════════════════
//  v13.15 (TODO-419, Milan S30): 🏷️ POJMENOVANÉ ÚČTY PROTISTRANY
//  Číslo účtu → jméno (S.uiCfg.ucetJmena { '35-4567890/0100': 'Plyn innogy' }). Jméno se ukáže místo
//  čísla v Transakcích a v Doručených a použije se i při importu (notifikace, CSV výpis).
//  Klíč je normalizovaný: bez mezer a úvodních nul („000035-0004567890/0100“ = „35-4567890/0100“).
//  Číslo v textu: předčíslí-číslo/kód (číslo 2–10 číslic) nebo bez předčíslí aspoň 5 číslic –
//  „Nájem 12/2026“ ani „2024/2025“ za účet nepovažuje. Bez lookbehind (starší Safari by spadl).
// ══════════════════════════════════════════════════════
const FF_UCET_RE = /(^|[^\d\-\/])(?:(\d{1,6})-(\d{2,10})|(\d{5,10}))\/(\d{4})(?!\d)/g;
function _ucetNul(s) { return String(s || '').replace(/^0+(?=\d)/, ''); }
function ucetNorm(s) {
  const m = String(s == null ? '' : s).replace(/[\s ]+/g, '').match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/);
  if (!m) return '';
  const pre = m[1] ? _ucetNul(m[1]) : '';
  return (pre && pre !== '0' ? pre + '-' : '') + _ucetNul(m[2]) + '/' + m[3];
}
function ucetJmena() { return (typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.ucetJmena) || {}; }
function ucetJmeno(cislo) { const k = ucetNorm(cislo); return (k && ucetJmena()[k]) || ''; }
//  všechna čísla účtů v textu → [{ raw: '35-4567890/0100', cislo: '35-4567890/0100' }] (bez opakování)
function ucetyVTextu(text) {
  const out = [], s = String(text == null ? '' : text);
  FF_UCET_RE.lastIndex = 0; let m;
  while ((m = FF_UCET_RE.exec(s))) {
    const raw = (m[2] ? m[2] + '-' + m[3] : m[4]) + '/' + m[5], cislo = ucetNorm(raw);
    if (cislo && !out.some(o => o.cislo === cislo)) out.push({ raw, cislo });
  }
  return out;
}
//  text k zobrazení: pojmenované číslo → jméno. „Převod na účet 35-…/0100“ / „Platba z účtu …“ → jen „Plyn innogy“.
function ucetZobraz(text) {
  const s = String(text == null ? '' : text); if (!s || !/\/\d{4}/.test(s)) return s;
  const jm = ucetJmena(); if (!Object.keys(jm).length) return s;
  let jen = '';
  const v = s.replace(FF_UCET_RE, (cele, pred, pre, cis, bez, kod) => {
    const j = jm[ucetNorm((pre ? pre + '-' + cis : bez) + '/' + kod)];
    if (!j) return cele;
    jen = j; return pred + j;
  });
  if (!jen) return s;
  const zbytek = s.replace(FF_UCET_RE, '$1').replace(/[\s.,:;–-]+$/, '').trim();
  return /^(?:(?:převod|platba|příchozí\s+platba|odchozí\s+platba)\s+)?(?:(?:na|z)\s+)?(?:účet|účtu)?$/i.test(zbytek) ? jen : v;
}
//  Pojmenovat / přejmenovat / zrušit jméno účtu. Nabídne přepsat i názvy transakcí s tímto číslem
//  (číslo se uloží do t.protiucet, ať jde jméno později změnit i u nich).
function ucetPojmenuj(cislo, poUlozeni) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  const k = ucetNorm(cislo); if (!k) return;
  const stare = ucetJmena()[k] || '';
  const nove = (typeof prompt === 'function') ? prompt(`🏷️ Jméno pro účet ${k}\n(např. Plyn innogy, Spořák Air Bank, Jana)\nPrázdné = zrušit jméno.`, stare) : null;
  if (nove === null) return;
  const j = String(nove).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim().slice(0, 60);
  if (j === stare) return;
  S.uiCfg = S.uiCfg || {};
  const m = Object.assign({}, S.uiCfg.ucetJmena);
  if (j) m[k] = j; else delete m[k];
  S.uiCfg.ucetJmena = m;
  //  transakce s tímto číslem v názvu (nebo s uloženým protiúčtem a starým jménem)
  const txs = (S.transactions || []).filter(t => t && (ucetyVTextu(t.name).some(u => u.cislo === k) || (stare && ucetNorm(t.protiucet) === k && String(t.name || '').includes(stare))));
  if (j && txs.length && typeof confirm === 'function' && confirm(`Přepsat název i u ${txs.length} ${txs.length === 1 ? 'transakce' : 'transakcí'} s tímto účtem na „${j}“?\n\n(Číslo účtu u nich zůstane uložené.)`)) {
    txs.forEach(t => {
      if (!t.protiucet) t.protiucet = k;
      t.name = stare && String(t.name || '').includes(stare) && !ucetyVTextu(t.name).length ? String(t.name).split(stare).join(j) : ucetZobraz(t.name);
    });
  }
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast(j ? `🏷️ Účet ${k} = ${j}` : `🏷️ Jméno účtu ${k} zrušeno`);
  if (typeof poUlozeni === 'function') poUlozeni(k, j);
  else if (typeof renderPage === 'function') { try { renderPage(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'helpers:ucetPojmenuj');} }
}
if (typeof window !== 'undefined') Object.assign(window, { ucetNorm, ucetJmena, ucetJmeno, ucetyVTextu, ucetZobraz, ucetPojmenuj });
