// FinanceFlow · v13.32 · receipts.js · 2026-12-30

// S19 (TODO-219, Milan): „nemusíš do každé tabulky připisovat příznak Kč, stačí
//   někde do popisku, podstatné je aby se přepočítala částka. Důležité tam
//   nemíchat jiné jednotky (l, kg, g)."
//   receipts.js je jediný modul, kde se koruny potkávají s cenami za kus, za kilo
//   a s počty kusů. Proto se prošlo místo po místě:
//     _cNum(v)  → jen přepočet, BEZ symbolu   (osy grafů, popisky s vlastní jednotkou
//                 typu „Kč/ks", „Kč/měs", sloupce s jednotkou pod číslem)
//     fmtB(v)   → přepočet SE symbolem        (samostatné částky ve větách a kartách)
//   Počty kusů (metric==='qty', totalQty) se NEPŘEVÁDĚJÍ – nejsou to peníze.
const _cNum = v => fmt(Math.round(czkToBase(v)));
//  ANALÝZA ÚČTENEK
// ══════════════════════════════════════════════════════
// ── lineAmt helper: bezpečný výpočet celkové ceny položky ──
// Nové záznamy mají it.lineTotal (z opraveného AI promptu).
// Staré záznamy mají it.price = cena/ks → fallback na price × qty.
//  S25 (Milan): VÁŽENÉ ZBOŽÍ (0,192 kg × 289 Kč/kg). V editoru se ukazuje částka za položku
//  jako na účtence a jednotka kg/l; cena za kg je drobně pod ní (a v Zdražování / Mapě).
function rpVazene(it) {
  if (!it) return false;
  if (/^(kg|l)$/i.test(String(it.unit || ''))) return true;
  const q = parseFloat(it.qty);
  return isFinite(q) && q > 0 && Math.abs(q - Math.round(q)) > 1e-9;
}
function rpVazJed(it) { const u = String((it && it.unit) || '').toLowerCase(); return u === 'l' ? 'l' : 'kg'; }
window.rpVazene = rpVazene; window.rpVazJed = rpVazJed;
//  v12.65 (Milan: „2 ks × 5 Kč, sleva 10, celkem 10 Kč – a pak hlásí rozdíl s účtenkou a kategorie 338 místo 328“):
//  položka BEZ řádkové částky (lineTotal) se slevou: cena je PŘED slevou (stejně jako u AI: lineTotal = cena × počet − sleva),
//  takže zaplaceno = cena × počet − sleva. Dřív se sleva ignorovala → položka i kategorie o slevu dražší, součet nesedí.
function lineAmt(it) {
  if(it && it.lineTotal != null) return parseFloat(it.lineTotal) || 0;
  const brutto = (parseFloat(it?.price) || 0) * (parseFloat(it?.qty) || 1);
  const sleva = Math.abs(parseFloat(it?.discount) || 0);
  return brutto > 0 && sleva > 0 ? Math.round((brutto - Math.min(sleva, brutto)) * 100) / 100 : brutto;
}
// ══════════════════════════════════════════════════════
//  S23 (Milan): OBECNÝ NÁZEV POLOŽKY („Uzeniny", „Pečivo", „Zboží 21%")
//  Typické u řezníka, v trafice nebo na obecně nastaveném terminálu: na účtence
//  není výrobek, ale ODDĚLENÍ. Čtyři různé salámy pak vypadají jako jedna
//  položka „Uzeniny", která „zdražila o 35 %". Nejde z toho poznat výrobek,
//  gramáž ani cena za kilo – takže se to nesmí hodnotit ve zdražování, inflaci
//  ani v počtu kusů. Falešná shoda je horší než žádná (SKILL 33).
//  Útrata se počítá dál normálně; vyřazuje se jen POROVNÁVÁNÍ CEN.
//  Uživatel může název v editoru účtenky upřesnit – pak položka obecná není.
// ══════════════════════════════════════════════════════
const RP_GENERIC_NAMES = ['uzeniny','uzenina','maso','masne vyrobky','maso a uzeniny','pecivo','bezne pecivo','jemne pecivo','cukrovinky',
  'ovoce','zelenina','ovoce a zelenina','ovoce zelenina','lahudky','lahudka','mlecne vyrobky','mlecne','syry','napoje','nealko','alkohol',
  'potraviny','zbozi','ruzne','ruzne zbozi','ostatni','ostatni zbozi','prodej','prodej zbozi','polozka','sortiment','drogerie','tabak',
  'tabakove vyrobky','tisk','noviny','casopisy','kvetiny','darkove zbozi','textil','obuv','hracky','papirnictvi','domaci potreby','zelezarstvi',
  'obcerstveni','jidlo','hotova jidla','hotove jidlo','menu','obed','polevka','hlavni jidlo','sluzba','sluzby','oddeleni',
  //  v12.06 (Milan: „obecné názvy typu uzeniny, sýry, mléč. sýry, mléč. výrobky – každý sýr či uzenina má jinou cenu“)
  'mlec syry','mlec vyrobky','mlecne syry','mlec','syr','salam','salamy','lahudky vazene','uzeniny vazene','syry vazene','maso vazene',
  //  v12.70: zaokrouhlení na celé koruny není zboží – do porovnání cen nepatří
  'zaokrouhleni','zaokrouhleni ceny','zaokrouhleni ceny na cele koruny'];
function rpIsGenericName(name){
  let n = String(name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  n = n.replace(/\b\d{1,2}\s*%/g,' ')                 // sazba DPH: „Zboží 21%"
       .replace(/\bdph\b|\bsazba\b|\bodd\.?\b|\bzakladni\b|\bsnizena\b/g,' ')
       .replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim();
  if(!n) return true;                                  // jen čísla/znaky = žádný název
  return RP_GENERIC_NAMES.includes(n);
}
window.rpIsGenericName = rpIsGenericName;
//  v12.05 (S27, Milan: „míchá se pivo a pivní láhve“): ZÁLOHA ZA OBAL („Láhev pivo 0,5l“ 3 Kč,
//  „záloha PET“, vratná přepravka) není zboží – do sledování a porovnání cen se nepočítá
//  (Zdražování, Podle výrobků, Inflace, Detektor). V útratě zůstává, zaplatil jsi ji.
function rpJeZaloha(name) {
  const n = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  if (!n) return false;
  return /zaloh|vratn[aeyiou]|\bvratka\b|prepravk|^\(?\s*(lahev|lahve|lahv)\b/.test(n);
}
window.rpJeZaloha = rpJeZaloha;

// ── COICOP globální konstanty a engine ──
// CZ-COICOP 2018 (platná od 1.1.2024) – 13 oddílů spotřebních výdajů domácností.
// avg_osoba = odhad Kč/osoba/měsíc (kalibrováno na ověřené kotvy ČSÚ 2024:
//   potraviny ~3000, alkohol+tabák ~310+, celkem ~20000/os/měs; struktura dle ČSÚ proporcí).
// avg_domacnost = avg_osoba × 2.4 (průměrná velikost domácnosti). Pro reálné srovnání
//   uživatele se použije OECD ekvivalent jeho domácnosti (calcOECD), ne tato hodnota.
// TODO: až bude k dispozici oficiální tabulka ČSÚ 2024 (Tab.1b), přepsat avg_osoba přesnými čísly.
const COICOP_GROUPS_DEF = [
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
const COICOP_KEYWORDS = {
  'lidl':1,'tesco':1,'kaufland':1,'albert':1,'billa':1,'globus':1,'penny':1,'coop':1,
  'rohlik':1,'rohlík':1,'košík':1,'potraviny':1,'supermarket':1,'hypermarket':1,
  'pivo':2,'víno':2,'vino':2,'vodka':2,'rum':2,'whisky':2,'cigarety':2,'tabák':2,
  'zara':3,'h&m':3,'reserved':3,'deichmann':3,'boty':3,'oblečení':3,'tričko':3,
  'nájem':4,'najem':4,'elektřina':4,'plyn':4,'energie':4,'čez':4,'eon':4,'innogy':4,'fond oprav':4,'popelnice':4,
  'ikea':5,'hornbach':5,'obi':5,'alza':5,'pračka':5,'lednice':5,'myčka':5,'jar':5,'prací':5,'nábytek':5,
  'lékárna':6,'ibuprofen':6,'paralen':6,'vitamin':6,'doktor':6,'zubař':6,'brýle':6,'benu':6,'dr.max':6,
  'shell':7,'omv':7,'benzina':7,'mol':7,'benzín':7,'nafta':7,'benzin':7,'tramvaj':7,'metro':7,'mhd':7,
  'lítačka':7,'regiojet':7,'české dráhy':7,'bolt':7,'uber':7,'taxi':7,'autoservis':7,
  't-mobile':8,'o2':8,'vodafone':8,'mobil':8,'telefon':8,'internet':8,'wifi':8,
  'netflix':9,'spotify':9,'youtube':9,'hbo':9,'disney':9,'kino':9,'fitness':9,'hotel':9,'booking':9,'airbnb':9,
  'kurz':10,'školení':10,'angličtina':10,'škola':10,
  'mcdonald':11,'kfc':11,'burger':11,'pizza':11,'kebab':11,'restaurace':11,'bistro':11,'kavárna':11,'café':11,'sushi':11,
  'pojištění':12,'pojisteni':12,'banka':12,'poplatek':12,'holič':12,'kadeřník':12,
  'dar':13,'dárek':13,'půjčka':13,
};
const COICOP_CATEGORY_MAP = {
  'Jídlo & Nákupy':1,'Potraviny':1,'Alkohol':2,'Tabák':2,'Oblečení':3,'Obuv':3,
  'Bydlení':4,'Energie':4,'Nájem':4,'Domácnost':5,'Spotřebiče':5,'Drogerie/Chemie':5,
  'Zdraví':6,'Lékárna':6,'Doprava':7,'Benzín':7,'MHD':7,'Komunikace':8,'Mobil':8,'Internet':8,
  'Rekreace':9,'Zábava':9,'Sport':9,'Dovolená':9,'Vzdělávání':10,'Restaurace':11,'Ubytování':11,
  'Drogerie':12,'Pojištění':12,'Finance':12,'Ostatní':12,'Transfery':13,
};
function mapToCOICOP(tx) {
  const name = ((tx.name||'')+(tx.note||'')).toLowerCase();
  const cat  = tx.catId || tx.category || '';
  const sub  = tx.subcat || '';
  let coicopId = 12, confidence = 0;
  // Session 10: admin keyword_overrides mají PŘEDNOST (confidence 95). Bez nich se
  // přidané pravidlo neprojevilo a transakce zůstávala v Low confidence i po uložení.
  const ov = (typeof window!=='undefined' && window._kwOverrides) ? window._kwOverrides : null;
  if(ov){
    for(const kw of Object.keys(ov)){
      if(kw && name.includes(kw)){
        const o = ov[kw];
        return { coicopId: (o.coicopId!=null?o.coicopId:12), confidence: 95, source:'override' };
      }
    }
  }
  for(const [kw, id] of Object.entries(COICOP_KEYWORDS)) {
    if(name.includes(kw)) { coicopId = id; confidence = 70; break; }
  }
  if(confidence < 70) {
    const D2 = getData();
    const catObj = (D2.categories||[]).find(c=>c.id===cat);
    const catName = catObj?.name || cat;
    if(COICOP_CATEGORY_MAP[catName]) { coicopId = COICOP_CATEGORY_MAP[catName]; confidence = 50; }
  }
  if(confidence < 50 && COICOP_CATEGORY_MAP[sub]) { coicopId = COICOP_CATEGORY_MAP[sub]; confidence = 30; }
  return {coicopId, confidence};
}

// Normalizace názvů obchodů – sloučí varianty jako "PENNY", "PENNY MARKET s.r.o.", "Penny Market"
//  v12.77 (Milan: „stejné obchody se liší v názvu, tím vytvářejí jiný obchod a przní statistiky“):
//  vlastní sjednocení názvů – S.uiCfg.obchodAliasy { klíč názvu: 'Jednotný název' }. Platí všude, kde se
//  obchod počítá přes normalizeStoreName (statistiky, Obchody, Inflace, Report, Review, Duplikáty…).
//  Účtenky se nepřepisují, sloučení jde kdykoli vrátit. bezAliasu = true → jen pevná pravidla níž:
//  používá ho klíč čárových kódů (eanAliasKlic), který sdílí komunita a nesmí se měnit podle uživatele.
function rcptObchodKlic(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function rcptObchodAliasy() { return (typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.obchodAliasy) || null; }
function normalizeStoreName(name, bezAliasu) {
  //  samostatná (testy si ji berou samotnou): pevná pravidla → pak vlastní sjednocení
  const zakl = (function (name) {
  if(!name) return 'Neznámý';
  let n = name.trim()
    .replace(/\s+(s\.r\.o\.|a\.s\.|spol\. s r\.o\.|s\.p\.|v\.o\.s\.)\.?$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s,;.]+$/, '')   // v12.07: „MOL Česká republika, s.r.o.“ → „MOL Česká republika“ (bez visící čárky)
    .trim();
  // Diakritika → ASCII pro porovnání (ale zobraz originál)
  const lower = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  // Sloučení nejčastějších variant
  if(lower.includes('penny')) return 'PENNY MARKET';
  if(lower.includes('albert')) return 'ALBERT';
  if(lower.includes('lidl')) return 'LIDL';
  if(lower.includes('kaufland')) return 'KAUFLAND';
  if(lower.includes('tesco')) return 'TESCO';
  if(lower.includes('billa')) return 'BILLA';
  if(lower.includes('globus')) return 'GLOBUS';
  if(lower.includes('cba')) return 'CBA';
  // Zkrácení příliš dlouhých názvů obchodů (max 40 znaků)
  return n.length > 40 ? n.slice(0,38)+'…' : n;
})(name);
  if (bezAliasu) return zakl;
  const A = (typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.obchodAliasy) || null;
  if (!A) return zakl;
  const k = String(zakl || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();   // = rcptObchodKlic
  return A[k] || zakl;
}

function renderUctenky() {
  const el = document.getElementById('uctenkyContent'); if(!el) return;
  // FIX: pokud je otevřený inline editor účtenky, NEPŘEKRESLUJ (Firebase sync by ho zničil).
  // Editor se zavře/uloží přes rpSave nebo toggle → flag se vyčistí.
  if(window._receiptEditorOpen) {
    let anyOpen = false;
    document.querySelectorAll('[id^="rcpt_hist_"]').forEach(s=>{ if(s.style.display==='block' && s.innerHTML.trim()) anyOpen=true; });
    if(anyOpen) return;
    // FIX (S12.1m): žádný otevřený slot (např. po přepnutí stránky/záložky slot zmizel z DOM)
    // → flag i osiřelý stav vyčisti, ať render i příští otevření fungují.
    window._receiptEditorOpen = false;
    //  v11.95 (FIX-486): visící příznak z Historie nesmí smazat rozpracovanou NOVOU účtenku ze skenu
    if (!_rpNovaUctenkaOtevrena()) window._editReceipt = null;
    //  S26 (v11.65, FIX-451, Milan: „zůstala mi tam včerejší účtenka, která je navíc už uložená“):
    //  vyčistit i výsledek editoru z Historie. Zůstával viset a při dalším překreslení se ukázal
    //  v záložce Skenovat – se snímkem účtenky z doby otevření. Uložení by pak účtenku přepsalo
    //  starým stavem (zmizely by kódy a úpravy přidané mezitím).
    if (_lastReceiptResult && _lastReceiptResult.historyIndex !== undefined) _lastReceiptResult = null;
  }
  //  S25 (v11.48, Milan: „čárové kódy se nepřiřadily, štítek jsem přepisoval dvakrát“):
  //  ROZPRACOVANÁ NOVÁ ÚČTENKA. Chráněný byl jen editor z Historie. Každé save() (od v11.40
  //  i sken čárového kódu – seznam naskenovaných) spustí synchronizaci → renderUctenky →
  //  editor se znovu postavil z PŮVODNÍHO výsledku skenu (_lastReceiptResult.receipt) a všechny
  //  úpravy – kódy, štítky, názvy, kategorie – zmizely. Podle toho, jestli sync doběhl před
  //  přiřazením kódu, nebo po něm, se část kódů uložila a část ne.
  if (_lastReceiptResult && _lastReceiptResult.historyIndex === undefined && window._editReceipt) {
    const pv = document.getElementById('receiptPreview');
    if (pv && pv.style.display !== 'none' && pv.querySelector('#receiptEditForm')) return;
  }
  const receipts = S.receipts || [];

  // Deduplikace – identifikátor: obchod|datum|suma|počet položek
  const uniqueReceipts = rcptUnikatni(receipts);
  const dupCount = receipts.length - uniqueReceipts.length;
  const dupList = receipts.filter(r => !uniqueReceipts.includes(r));   // S25: ukázat, které to jsou

  const hasData = uniqueReceipts.length >= 3;
  const allItems = uniqueReceipts.flatMap(r => (r.items||[]).map(it => ({...it, store:normalizeStoreName(r.store), date:r.date})));
  const storeStats = {};
  uniqueReceipts.forEach(r => {
    const s = normalizeStoreName(r.store);
    if(!storeStats[s]) storeStats[s] = {total:0, count:0, visits:0};
    storeStats[s].total += r.total||0;
    storeStats[s].count += (r.items||[]).length;
    storeStats[s].visits++;
    if (r.storeCity) { (storeStats[s].mesta = storeStats[s].mesta || new Set()).add(r.storeCity); }   // S25: města poboček
  });
  const totalSpent = uniqueReceipts.reduce((a,r)=>a+(r.total||0),0);
  const avgReceipt = uniqueReceipts.length ? Math.round(totalSpent/uniqueReceipts.length) : 0;
  const catStats = {};
  uniqueReceipts.forEach(r => {
    const c = r.category||'Jiné';
    if(!catStats[c]) catStats[c] = 0;
    catStats[c] += r.total||0;
  });
  // ── Extrakce hmotnosti/objemu z názvu položky ──
  // Vrátí {value, unit, unitType:'weight'|'volume'|'count'} nebo null
  function extractUnit(name) {
    if(!name) return null;
    const n = name.toLowerCase();
    // Hmotnost: 1kg, 500g, 1.5 kg
    let m = n.match(/(\d+[.,]?\d*)\s*(kg)\b/);
    if(m) return {value: parseFloat(m[1].replace(',','.')), unit:'kg', unitType:'weight'};
    m = n.match(/(\d+[.,]?\d*)\s*(g)\b/);
    if(m) return {value: parseFloat(m[1].replace(',','.')) / 1000, unit:'kg', unitType:'weight', displayUnit:'g'};
    // Objem: 1l, 500ml, 1.5l
    m = n.match(/(\d+[.,]?\d*)\s*(l)\b/);
    if(m) return {value: parseFloat(m[1].replace(',','.')), unit:'l', unitType:'volume'};
    m = n.match(/(\d+[.,]?\d*)\s*(ml)\b/);
    if(m) return {value: parseFloat(m[1].replace(',','.')) / 1000, unit:'l', unitType:'volume', displayUnit:'ml'};
    return null;
  }

  const itemPrices = {};
  let _genericSkipped = 0; const _genericNames = new Set();
  allItems.forEach(it => {
    //  S23: obecný název (oddělení místo výrobku) se do sledování cen nepouští.
    if(rpIsGenericName(it.name)){ _genericSkipped++; _genericNames.add(it.name||'bez názvu'); return; }
    if(rpJeZaloha(it.name)) return;   // v12.05: záloha za láhev není zboží
    const rawName = (it.name||'').toLowerCase().trim();
    //  S23 (PLAN F1): jednotná normalizace z helpers.js. Množství se z klíče
    //  odstraní schválně (aby 100 g a 90 g téhož výrobku patřily k sobě a šla
    //  poznat shrinkflace), ale NEZAHAZUJE se – bere se vedle jako originalWeight.
    const key = normName(it.name);
    if(key.length < 3) return;

    const qty = Math.max(0.001, it.qty || 1);
    const rawPrice = it.price || 0;
    if(rawPrice <= 0) return;

    const unitPrice = parseFloat(rawPrice.toFixed(2));
    if(unitPrice <= 0) return;

    // Hmotnost/objem balení → cena za kg nebo litr.
    //  S26 (v11.66): z pole Balení / karty výrobku / zkratky (gramazNaKgL), ne jen z názvu.
    const unitInfo = (typeof gramazNaKgL === 'function') ? gramazNaKgL(it) : extractUnit(it.name||'');
    // Cena za kg/l:
    //  • vážená položka (unit kg/l): price je UŽ cena/kg → bereme přímo
    //  • kusová položka s hmotností v názvu (Rohlík 43g): cena/ks ÷ hmotnost 1 KS (NE × qty!)
    const _isWeighed = (it.unit === 'kg' || it.unit === 'l');
    let pricePerUnit = null, perUnitLabel = null, pkgWeight = null;
    if (_isWeighed) {
      pricePerUnit = unitPrice;
      perUnitLabel = 'Kč/' + it.unit;
    } else if (unitInfo) {
      pricePerUnit = parseFloat((unitPrice / unitInfo.value).toFixed(2));
      perUnitLabel = 'Kč/' + unitInfo.unit;
      pkgWeight = unitInfo.value; // velikost balení (shrinkflation jen u kusových)
    }

    if(!itemPrices[key]) itemPrices[key] = [];
    itemPrices[key].push({
      date: it.date || '',
      price: unitPrice,
      qty,
      store: it.store || '',
      originalName: it.name || '',
      // Nová pole pro cenu/kg a cenu/l
      unitInfo,
      pricePerUnit,           // Kč/kg nebo Kč/l
      unitLabel: perUnitLabel,
      originalWeight: pkgWeight,
    });
  });

  // Slouč podobné klíče – jen pokud se liší pouze o hmotnost/čísla (např. "rohlík" = "rohlík 43g")
  // NEZLUČUJ "rohlík" se "sladký rohlík" – to jsou různé produkty!
  //
  //  S23 (Milan): SOJOVÉ KOSTKY 100 g A 300 g SE SLILY DO JEDNÉ POLOŽKY a karta
  //  hlásila „↑ 201 %, 19,90 → 59,90 Kč/ks". Nic nezdražilo – jsou to dvě
  //  různá balení (Kč/kg vyšlo správně 0 %). Klíč odřezává gramáž, aby šla
  //  hlídat shrinkflace, jenže tím slil i balení, která spolu nesouvisí.
  //  Falešná shoda je horší než žádná (SKILL 33).
  //  Nově se skupina dělí podle VELIKOSTI BALENÍ: dohromady patří jen balení,
  //  která se liší nejvýš o 25 % (100 g → 90 g je shrinkflace, 100 g → 300 g
  //  je jiný výrobek). Záznam bez gramáže v názvu se přidá k první skupině
  //  téhož jména – tam rozlišit nejde a dosud to tak fungovalo.
  const PKG_TOL = 1.25;
  const _normK = x => x.replace(/\d+/g, '').replace(/\s+/g,' ').trim();
  const _skupiny = [];
  Object.entries(itemPrices).forEach(([key, vals]) => {
    const norm = _normK(key);
    vals.forEach(v => {
      const w = v.originalWeight || null;
      let g = _skupiny.find(x => x.norm === norm && (
        !w || !x.w || (Math.max(w, x.w) / Math.min(w, x.w) <= PKG_TOL)));
      if(!g){
        const stitek = w ? ' ' + (w >= 1 ? String(w).replace('.',',') + 'kg' : Math.round(w*1000) + 'g') : '';
        g = { name: key + stitek, norm, w, vals: [] };
        _skupiny.push(g);
      }
      if(!g.w && w) g.w = w;
      g.vals.push(v);
    });
  });
  const mergedPrices = {};
  _skupiny.forEach(g => {
    let n = g.name, i = 2;
    while(mergedPrices[n]) n = g.name + ' #' + (i++);
    mergedPrices[n] = g.vals;
  });

  window._rpGenericSkipped = { n:_genericSkipped, names:[..._genericNames].slice(0,6) };
  const priceChanges = Object.entries(mergedPrices)
    .filter(([,v]) => v.length >= 2)
    .map(([name, prices]) => {
      const sorted = [...prices].sort((a,b) => a.date.localeCompare(b.date));
      //  v12.90: skrytá akce z regálu (cenaRozpeti v helpers.js) – zdražení se počítá z BĚŽNÉ ceny,
      //  takže první ani poslední nákup v akci z něj neudělá zdražení / zlevnění
      const rozp = typeof cenaRozpeti === 'function'
        ? cenaRozpeti(sorted.map((h, i) => ({ ts: Date.parse((h.date || '') + 'T12:00:00'), cena: h.price, qty: h.qty, _i: i }))) : null;
      if (rozp) rozp.body.forEach(x => { if (x.akce) sorted[x._i].akce = x.akce; });
      const deduped = sorted.filter((h, i) => {
        if(i === 0) return true;
        return h.price !== sorted[i-1].price || !!h.akce !== !!sorted[i-1].akce;
      });
      if(deduped.length < 2) return null;
      const _rozpOk = rozp && rozp.zmena != null;
      const first = _rozpOk ? rozp.prvniBezna : deduped[0].price;
      const last = _rozpOk ? rozp.bezna : deduped[deduped.length-1].price;
      const change = first > 0 ? Math.round((last-first)/first*100) : 0;
      const displayName = sorted[sorted.length-1].originalName || name;

      // Cena za jednotku (kg/l)
      const withUnit = sorted.filter(h => h.pricePerUnit !== null && h.pricePerUnit !== undefined);
      let perUnitData = null;
      if(withUnit.length >= 2) {
        const dedupedUnit = withUnit.filter((h,i) => {
          if(i===0) return true;
          return Math.abs(h.pricePerUnit - withUnit[i-1].pricePerUnit) > 0.5;
        });
        if(dedupedUnit.length >= 2) {
          //  v12.90: i cena za kg / l z běžných cen (akce z regálu ji neoklame)
          const rU = typeof cenaRozpeti === 'function' ? cenaRozpeti(withUnit.map(h => ({ ts: Date.parse((h.date || '') + 'T12:00:00'), cena: h.pricePerUnit }))) : null;
          const firstU = rU && rU.zmena != null ? rU.prvniBezna : dedupedUnit[0].pricePerUnit;
          const lastU = rU && rU.zmena != null ? rU.bezna : dedupedUnit[dedupedUnit.length-1].pricePerUnit;
          const changeU = firstU > 0 ? Math.round((lastU-firstU)/firstU*100) : 0;
          perUnitData = {history:dedupedUnit, first:firstU, last:lastU, change:changeU, unit:withUnit[0].unitLabel||'Kč/kg'};
        }
      }

      // Shrinkflation: cena stejná, hmotnost klesla
      const shrinkflation = (() => {
        const withW = sorted.filter(h => h.originalWeight);
        if(withW.length < 2) return null;
        const firstW = withW[0].originalWeight;
        const lastW = withW[withW.length-1].originalWeight;
        const wChange = firstW > 0 ? Math.round((lastW-firstW)/firstW*100) : 0;
        if(wChange >= -2) return null;
        return {firstW, lastW, weightChange:wChange,
          label:`${Math.round(firstW*1000)}g → ${Math.round(lastW*1000)}g (${wChange}%)`};
      })();

      return {name, displayName, first, last, change, count:deduped.length, nakupu:sorted.length,   // v12.05: počet nákupů vedle počtu různých cen
              history:deduped, allHistory:sorted, perUnitData, shrinkflation,
              rozp: rozp ? { min: rozp.min, max: rozp.max, bezna: rozp.bezna, akciRegal: rozp.akciRegal, bezne: _rozpOk } : null};
    })
    .filter(p => p && (Math.abs(p.change) > 3 || p.perUnitData || p.shrinkflation))
    .sort((a,b) => {
      const aScore = (a.shrinkflation?100:0) + Math.abs(a.change);
      const bScore = (b.shrinkflation?100:0) + Math.abs(b.change);
      return bScore - aScore;
    })
    .slice(0, 15);
  // OECD ekvivalent z nastavení
  const householdEquiv = calcOECD(
    _settings?.household_adults || 2,
    _settings?.household_ch013  || 0,
    _settings?.household_ch14   || 0
  );
  const householdSize = householdEquiv;

  // Přepočet ČSÚ průměrů dle OECD ekvivalentu
  COICOP_GROUPS_DEF.forEach(g => { g.avg_domacnost = Math.round(g.avg_osoba * householdEquiv); });

  // Agreguj transakce do COICOP skupin (průměr + měsíční breakdown)
  const D2 = getData();
  const coicopUserTotals = {};
  // S17.13 (FIX-212, Milan): DŘÍV se sčítalo `tx.amount||tx.amt` bez txCZK a bez vyloučení
  // přesunů/splitů/vyrovnání → cizí měny se počítaly v nominálu a přesuny mezi peněženkami
  // se tvářily jako výdaj. Srovnání s ČSÚ tak bylo nadhodnocené.
  const allMonthTxs = (D2.transactions||[]).filter(t =>
    t.type==='expense' && !t.splitParent && !t.isBalancing &&
    !(typeof isTransferTx === 'function' && isTransferTx(t)));
  //  v12.11 (Milan: „Srovnání ČR: dal bych průměr za kalendářní rok, ne ze všech měsíců. Někde to tam připiš.“):
  //  průměr měsíčních výdajů za kalendářní rok VYBRANÉHO měsíce, od ledna do vybraného měsíce
  //  (měsíce bez výdajů se nepočítají). Dřív průměr ze všech měsíců v datech.
  const _cmpRok = String(S.curYear), _cmpDo = S.curYear + '-' + String(S.curMonth + 1).padStart(2, '0');
  const cmpTxs = allMonthTxs.filter(t => { const mm = (t.date||'').slice(0,7); return mm.slice(0,4) === _cmpRok && mm <= _cmpDo; });
  const txMonths = new Set(cmpTxs.map(t=>(t.date||'').slice(0,7)));
  const numMonths = Math.max(txMonths.size, 1);
  window._cmpObdobi = { rok: S.curYear, doMes: S.curMonth, mesicu: txMonths.size };
  cmpTxs.forEach(tx => {
    const {coicopId} = mapToCOICOP(tx);
    coicopUserTotals[coicopId] = (coicopUserTotals[coicopId]||0) + (typeof txCZK==='function' ? txCZK(tx, D2) : (tx.amount||tx.amt||0));
  });
  Object.keys(coicopUserTotals).forEach(id => {
    coicopUserTotals[id] = Math.round(coicopUserTotals[id] / numMonths);
  });

  // Měsíční breakdown – posledních 6 měsíců per COICOP skupina
  const last6Months = rpMesiceDoVybraneho(6);   // v12.11: 6 měsíců končících vybraným měsícem (dřív od dneška)
  const coicopMonthly = {}; // {coicopId: {month: total}}
  allMonthTxs.forEach(tx => {
    const month = (tx.date||'').slice(0,7);
    if(!last6Months.includes(month)) return;
    const {coicopId} = mapToCOICOP(tx);
    if(!coicopMonthly[coicopId]) coicopMonthly[coicopId] = {};
    coicopMonthly[coicopId][month] = (coicopMonthly[coicopId][month]||0) + (typeof txCZK==='function' ? txCZK(tx, D2) : (tx.amount||tx.amt||0));  // S17.13 FIX-212
  });

  // Kontrola kompletnosti se počítá přímo v buildCompareTab

  //  v12.11 (Milan: „při přepínání měsíce horním tlačítkem nastane nepříjemný problik při překreslení stránky“):
  //  stránka se staví celá znovu; výška se drží, dokud se nedokreslí grafy a karty na pozadí, a grafy
  //  se kreslí hned (ne až za 60 ms) – dřív obsah na okamžik zkolaboval a grafy probliklé prázdné.
  const _vyska0 = el.offsetHeight;
  if (_vyska0) { el.style.minHeight = _vyska0 + 'px'; clearTimeout(window._uctVyskaT); window._uctVyskaT = setTimeout(() => { el.style.minHeight = ''; }, 1500); }
  el.innerHTML = (typeof cenyInfoBannerHTML === 'function' ? cenyInfoBannerHTML() : '')   // S25: jednorázové oznámení o sdílení cen
    + '<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">'
    + '<button class="tx-filt-btn" id="utab-scan" onclick="switchUctenkyTab(\'scan\',this)">📸 Skenovat</button>'
    + '<button class="tx-filt-btn" id="utab-learn" onclick="switchUctenkyTab(\'learn\',this)">🧠 Učení</button>'
    + '<button class="tx-filt-btn" id="utab-mapa" onclick="switchUctenkyTab(\'mapa\',this)">🗺️ Mapa položek</button>'
    + '<button class="tx-filt-btn" id="utab-vyrobky" onclick="switchUctenkyTab(\'vyrobky\',this)">📦 Moje výrobky</button>'
    + '<button class="tx-filt-btn" id="utab-polstat" onclick="switchUctenkyTab(\'polstat\',this)">📐 Statistika položek'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-vyziva" onclick="switchUctenkyTab(\'vyziva\',this)">🥗 Výživa</button>'
    + '<button class="tx-filt-btn" id="utab-stats" onclick="switchUctenkyTab(\'stats\',this)\">📊 Statistiky'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-compare" onclick="switchUctenkyTab(\'compare\',this)\">🇨🇿 Srovnání ČR'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-trend" onclick="switchUctenkyTab(\'trend\',this)\">📈 Trend'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-prices" onclick="switchUctenkyTab(\'prices\',this)\">💹 Zdražování'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-discounts" onclick="switchUctenkyTab(\'discounts\',this)\">💸 Slevy'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-doklady" onclick="switchUctenkyTab(\'doklady\',this)\">📎 Doklady'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-stores" onclick="switchUctenkyTab(\'stores\',this)\">🏪 Obchody'+_utDia()+'</button>'
    + '<button class="tx-filt-btn" id="utab-history" onclick="switchUctenkyTab(\'history\',this)">📋 Historie</button>'
    + '</div>'
    + (dupCount > 0 ? `<div style="padding:10px 14px;margin-bottom:10px;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px">
        <span style="font-size:.8rem;color:var(--text2)">⚠️ Nalezen${dupCount === 1 ? 'a' : dupCount < 5 ? 'y' : 'o'} <strong>${dupCount} ${dupCount === 1 ? 'duplicitní účtenka' : dupCount < 5 ? 'duplicitní účtenky' : 'duplicitních účtenek'}</strong> (stejný obchod + datum + suma + počet položek) – v přehledech se počítá jen jednou.
          <details style="margin-top:6px"><summary style="cursor:pointer;color:var(--bank)">Zobrazit</summary>${dupList.map(r => `<div style="font-size:.76rem;margin-top:4px">🧾 <b>${escHtml(r.store || '—')}</b> · ${escHtml((r.date || '').split('-').reverse().join('. '))} · ${fmtB(Math.round(r.total || 0))} · ${(r.items || []).length} pol.</div>`).join('')}
            <div style="font-size:.72rem;color:var(--text3);margin-top:4px">Smazáním zmizí kopie účtenky i její transakce v Transakcích – originál zůstane.</div></details></span>
        <button class="btn btn-accent btn-sm" onclick="removeDuplicateReceipts()">🗑️ Smazat duplikáty</button>
      </div>` : '')
    + buildScanTab(uniqueReceipts, totalSpent)
    + buildLearnTab(uniqueReceipts, allItems, storeStats, totalSpent)
    + buildMapaTab(uniqueReceipts)
    //  S25 (v11.55, Milan: „samostatnou kartu“): 📦 Moje výrobky – vlastní záložka (dřív sekce v Mapě položek)
    + '<div id="utab-vyrobky-content" style="display:none"><div class="card"><div class="card-body"><div class="eanMojeBox" data-samostatne="1"></div></div></div></div>'
    + (typeof spTabHTML === 'function' ? spTabHTML() : '')   // S25: Statistika položek (statistika-polozek.js)
    + '<div id="utab-vyziva-content" style="display:none"><div id="vyzivaObsah"></div></div>'   // v12.81: 🥗 Výživa (vyziva.js)
    + buildStatsTab(hasData, uniqueReceipts, totalSpent, allItems, catStats)
    + buildCompareTab(hasData, coicopUserTotals, COICOP_GROUPS_DEF, uniqueReceipts, catStats, householdSize)
    + buildTrendTab(coicopMonthly, COICOP_GROUPS_DEF, last6Months)
    + buildPricesTab(priceChanges, allItems)
    + buildDiscountsTab(uniqueReceipts)
    + buildDokladyTab(uniqueReceipts)
    + buildStoresTab(storeStats, totalSpent, uniqueReceipts)
    + buildHistoryTab(uniqueReceipts);

  // Obnov aktivní záložku (ne vždy scan)
  switchUctenkyTab(_activeUctenkyTab);
  //  v12.11: grafy a Živiny hned po vložení (bez probliknutí prázdné plochy)
  try { if (typeof _obchTrendKresli === 'function') _obchTrendKresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:renderUctenky');}
  try { if (typeof vyzivaKresli === 'function') vyzivaKresli(); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:renderUctenky');}   // v12.81: dřív dnaZivinyKresli v Učení

  // Obnov stav fronty a preview po překreslení
  updateReceiptQueue();
  //  S26 (FIX-451): do Skenovat se obnovuje jen ROZPRACOVANÁ NOVÁ účtenka, nikdy editor z Historie
  if(_lastReceiptResult && _lastReceiptResult.historyIndex !== undefined
     && !document.querySelector('[id^="rcpt_hist_"] #receiptEditForm, [id^="rcpt_edit_"] #receiptEditForm')) _lastReceiptResult = null;
  if(_lastReceiptResult && _lastReceiptResult.historyIndex === undefined) {
    const preview = document.getElementById('receiptPreview');
    if(preview) {
      preview.style.display = 'block';
      preview.innerHTML = buildReceiptPreviewHTML(_lastReceiptResult.receipt, _lastReceiptResult.n); setTimeout(initReceiptEditor, 50);
    }
  }
}

function buildScanTab(receipts, totalSpent) {
  setTimeout(uctenkyKvotaObnov, 0);
  setTimeout(() => { if (typeof eanNaskenovaneKresli === 'function') eanNaskenovaneKresli(); }, 0);   // S25
  setTimeout(() => { if (typeof eanMojeVyrobkyKresli === 'function') eanMojeVyrobkyKresli(); }, 0);   // S25 v11.49
  setTimeout(() => { if (typeof eanAutoDoplnVse === 'function') eanAutoDoplnVse(); }, 300);   // S26 v11.64: známé výrobky dostanou kód
  return `<div id="utab-scan-content">
    <div id="uctenkyKvota"></div>
    <!-- S24 (v11.25, Milan): samostatné skenování čárového kódu výrobku -->
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px">
      <span style="font-size:1.4rem">▮▮</span>
      <span style="flex:1;min-width:200px;font-size:.78rem;line-height:1.45;color:var(--text)"><b>Čárový kód výrobku</b><br><span style="color:#a8aec8">Naskenuj obal kdykoli – uvidíš co to je, opravíš český název a přiřadíš ho k položce z účtenky.</span></span>
      <button class="btn btn-sm" onclick="if(typeof eanSkenujVolne==='function')eanSkenujVolne()">📷 Skenovat čárový kód</button>
    </div>
    <div class="eanNaskBox"></div>
    <div class="card" style="margin-bottom:14px"><div class="card-body">
      <div style="font-size:.8rem;color:var(--text2);margin-bottom:14px">
        Claude přečte účtenku, rozpozná obchod a položky. Jedním kliknutím přidáte transakci.<br>
        <span style="font-size:.74rem;color:var(--text2)">💡 Dlouhá účtenka? Přidejte více fotek (horní + dolní část) – sloučíme automaticky.</span>
      </div>

      <!-- Náhled nahraných fotek -->
      <div id="receiptPhotoQueue" style="display:none;margin-bottom:12px">
        <div style="font-size:.76rem;color:var(--text2);margin-bottom:6px">Fronty fotek ke sloučení:</div>
        <div id="receiptPhotoList" style="display:flex;gap:8px;flex-wrap:wrap"></div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="btn btn-ghost btn-sm" onclick="document.getElementById('receiptInput').click()">➕ Přidat další foto</button>
          <button class="btn btn-accent" style="flex:1" onclick="analyzeMultiReceipt()">🧠 Analyzovat jako 1 účtenku</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--expense)" onclick="clearReceiptQueue()">✕ Zrušit</button>
        </div>
      </div>

      <!-- Tlačítka pro nahrání -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
        <button class="btn btn-accent" onclick="document.getElementById('receiptCameraInput').click()" style="gap:8px">
          📷 Fotoaparát
        </button>
        <button class="btn btn-ghost" onclick="document.getElementById('receiptFileInput').click()" style="gap:8px">
          🖼️ Ze souboru / screenshot
        </button>
        <button class="btn btn-ghost" onclick="rcptRucne()" style="gap:8px;grid-column:1 / -1;border:1px solid var(--border2)">
          ✍️ Zapsat účtenku ručně
        </button>
      </div>

      <!-- Drop zone -->
      <div id="receiptDropZone"
        style="border:2px dashed var(--border);border-radius:12px;padding:24px;text-align:center;cursor:pointer;transition:border-color .2s;margin-bottom:12px"
        onclick="document.getElementById('receiptFileInput').click()"
        ondragover="event.preventDefault();this.style.borderColor='var(--income)'"
        ondragleave="this.style.borderColor='var(--border)'"
        ondrop="handleReceiptDrop(event)">
        <div style="font-size:2rem;margin-bottom:6px">📸</div>
        <div style="font-weight:600;margin-bottom:2px;font-size:.88rem">Přetáhněte účtenku sem</div>
        <div style="font-size:.74rem;color:var(--text2)">JPG, PNG, screenshot – nebo použijte tlačítka výše</div>
      </div>

      <!-- Skryté file inputy -->
      <input type="file" id="receiptCameraInput" accept="image/*" capture="environment" style="display:none" onchange="addReceiptPhoto(this.files[0]);this.value=''">
      <input type="file" id="receiptFileInput" accept="image/*,.pdf" style="display:none" onchange="addReceiptPhoto(this.files[0]);this.value=''">
      <!-- Starý input pro zpětnou kompatibilitu -->
      <input type="file" id="receiptInput" accept="image/*" style="display:none" onchange="addReceiptPhoto(this.files[0]);this.value=''">

      <div id="receiptStatus" style="display:none"></div>
      ${receipts.length>0 ? `<div style="text-align:center;font-size:.74rem;color:var(--text2);margin-top:8px">Celkem: <strong>${receipts.length} účtenek</strong> · <strong>${fmtB(Math.round(totalSpent))}</strong></div>` : ''}
    </div></div>

    <!-- Preview výsledku – STICKY, nekliknutelné přes overlay -->
    <div id="receiptPreview" style="display:none"></div>

    ${receipts.length===0 ? '<div class="insight-item warn"><div class="insight-icon">💡</div><div class="insight-text">Naskenujte alespoň 3 účtenky pro analýzy a statistiky.</div></div>' : ''}
  </div>`;
}

// ══════════════════════════════════════════════════════
//  S24 (v11.26, T4 krok 2): ÚTRATA PODLE PODKATEGORIÍ TAXONOMIE
//  cesta: Analýza účtenek → 📊 Statistiky → „🧭 Za co utrácíš"
//  Kolik za pečivo, maso, mléčné… celkem, průměrně za měsíc, podíl a 3 největší
//  obecné názvy. Položky mimo taxonomii zvlášť (ať je vidět pokrytí).
// ══════════════════════════════════════════════════════
function taxUtrataPodkategorie(items, D) {
  D = D || getData();
  const sk = {}, mes = new Set(); let celkem = 0, mimo = 0;
  (items || []).forEach(it => {
    const a = (typeof lineAmt === 'function' ? lineAmt(it) : (it.lineTotal != null ? parseFloat(it.lineTotal) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1))) || 0;   // v12.65: i se slevou bez řádkové částky
    if (a <= 0) return;
    celkem += a; if (it.date) mes.add(String(it.date).slice(0, 7));
    const m = (typeof rpMapaNavrh === 'function') ? rpMapaNavrh(it.name, D, it.ean) : null;
    if (!m || !m.tax) { mimo += a; return; }
    const g = sk[m.tax.podId] || (sk[m.tax.podId] = { id: m.tax.podId, podId: m.tax.podId, oblastId: m.tax.oblastId, nazev: m.tax.podNazev, ikona: m.tax.ikona, oblast: m.tax.oblastNazev, castka: 0, obec: {} });
    g.castka += a; g.obec[m.tax.nazev] = (g.obec[m.tax.nazev] || 0) + a;
  });
  const n = Math.max(1, mes.size);
  return { celkem, mimo, mesicu: mes.size, pods: Object.values(sk).map(g => ({ ...g, podil: celkem ? g.castka / celkem * 100 : 0, mesicne: g.castka / n,
    top: Object.entries(g.obec).sort((a, b) => b[1] - a[1]).slice(0, 3) })).sort((a, b) => b.castka - a.castka) };
}
window.taxUtrataPodkategorie = taxUtrataPodkategorie;
// ══════════════════════════════════════════════════════
//  S28 (v12.19, TODO-372, Milan: „udělej rozklik“): ROZKLIK PODKATEGORIE PO MĚSÍCÍCH
//  cesta: Analýza účtenek → 📊 Statistiky → 🧭 Za co utrácíš → klepnout na řádek (Pečivo, Ovoce…)
//  Graf 12 měsíců končících vybraným měsícem (osa, mřížka, Ø, hodnota klepnutím), tabulka měsíc × Kč,
//  top 3 obecné názvy ve vybraném měsíci, odkaz do 📐 Statistiky položek s filtrem podkategorie.
//  Zařazení (rpMapaNavrh) je drahé → spočítá se jednou pro všechny položky a drží v paměti, dokud se
//  položky nezmění. Otevřený je vždy jen jeden řádek; překresluje se jen karta (bez probliknutí stránky).
// ══════════════════════════════════════════════════════
let _taxUtrOtev = null, _taxUtrPosl = null, _taxMesCache = { klic: '', data: null };
const _TAX_MES3 = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const _TAX_MES2 = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const _taxYm = (y, m) => y + '-' + String(m + 1).padStart(2, '0');
//  podId → { 'YYYY-MM': { kc, obec: {název: Kč} } }; první měsíc s jakoukoli položkou (pro průměr)
function taxUtrataPoMesicich(items, D) {
  const klic = (items || []).length + '|' + ((items || [])[0] || {}).date + '|' + ((items || []).at ? ((items.at(-1) || {}).date) : '') + '|' + (items || []).reduce((a, it) => a + (parseFloat(it.lineTotal != null ? it.lineTotal : it.price) || 0), 0).toFixed(2);
  if (_taxMesCache.klic === klic && _taxMesCache.data) return _taxMesCache.data;
  D = D || getData();
  const pod = {}; let prvni = null;
  (items || []).forEach(it => {
    const a = (typeof lineAmt === 'function' ? lineAmt(it) : (it.lineTotal != null ? parseFloat(it.lineTotal) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1))) || 0;   // v12.65: i se slevou bez řádkové částky
    const ym = String(it.date || '').slice(0, 7); if (a <= 0 || !/^\d{4}-\d{2}$/.test(ym)) return;
    if (!prvni || ym < prvni) prvni = ym;
    const m = (typeof rpMapaNavrh === 'function') ? rpMapaNavrh(it.name, D, it.ean) : null;
    if (!m || !m.tax) return;
    const g = (pod[m.tax.podId] = pod[m.tax.podId] || {}), x = (g[ym] = g[ym] || { kc: 0, obec: {} });
    x.kc += a; x.obec[m.tax.nazev] = (x.obec[m.tax.nazev] || 0) + a;
  });
  _taxMesCache = { klic, data: { pod, prvni } };
  return _taxMesCache.data;
}
window.taxUtrataPoMesicich = taxUtrataPoMesicich;
//  12 měsíců končících vybraným měsícem: [{ym, kc, obec}], Ø = průměr měsíců od první položky v okně
function taxUtrataRada(podId, data, y, m) {
  const out = [];
  for (let i = 11; i >= 0; i--) { let mm = m - i, yy = y; while (mm < 0) { mm += 12; yy--; } const ym = _taxYm(yy, mm), x = ((data.pod || {})[podId] || {})[ym]; out.push({ ym, kc: x ? x.kc : 0, obec: x ? x.obec : {} }); }
  const zapoc = out.filter(r => data.prvni && r.ym >= data.prvni);
  return { rada: out, prumer: zapoc.length ? zapoc.reduce((a, r) => a + r.kc, 0) / zapoc.length : 0, mesicu: zapoc.length };
}
window.taxUtrataRada = taxUtrataRada;
function taxUtrataRozbal(podId) {
  _taxUtrOtev = _taxUtrOtev === podId ? null : podId;
  const el = document.getElementById('taxUtrataCard');
  if (el && _taxUtrPosl) el.outerHTML = taxUtrataHTML(_taxUtrPosl.items, _taxUtrPosl.vse);
}
function taxUtrataSloupec(i) {
  const r = (window._taxUtrRada || [])[i], el = document.getElementById('taxUtrataBublina'); if (!r || !el) return;
  const kc = x => Math.round(x).toLocaleString('cs-CZ') + ' Kč';
  const top = Object.entries(r.obec || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  el.innerHTML = `<b>${CZ_M[+r.ym.slice(5) - 1]} ${r.ym.slice(0, 4)}: ${kc(r.kc)}</b>${top.length ? ' · ' + top.map(([n, a]) => escHtml(n) + ' ' + kc(a)).join(' · ') : ''}`;
  document.querySelectorAll('#taxUtrataCard [data-sl]').forEach(b => b.setAttribute('stroke', +b.getAttribute('data-sl') === i ? '#e8eaf2' : 'none'));
}
function taxUtrataDoStatistiky(nazev) {
  if (typeof _spFiltr !== 'undefined') { _spFiltr.pod = nazev; _spFiltr.oblast = ''; }
  const b = document.getElementById('utab-polstat'); if (typeof switchUctenkyTab === 'function') switchUctenkyTab('polstat', b);
}
Object.assign(window, { taxUtrataRozbal, taxUtrataSloupec, taxUtrataDoStatistiky });
function _taxUtrataDetailHTML(p, vse) {
  const data = taxUtrataPoMesicich(vse, getData());
  const { rada, prumer } = taxUtrataRada(p.podId, data, S.curYear, S.curMonth);
  window._taxUtrRada = rada;
  const kc = x => Math.round(x).toLocaleString('cs-CZ') + ' Kč';
  const mx = Math.max(1, ...rada.map(r => r.kc), prumer);
  const W = 340 * (typeof innerWidth === 'number' && innerWidth >= 900 ? 2 : 1), H = 150, L = 44, P = 10, B = 22, sw = (W - L - P) / 12;   // v12.69 (Milan: „proč jsou grafy na PC tak obrovské“): na širokém displeji dvojnásobně široký viewBox = poloviční výška
  const Y = v => H - B - v / mx * (H - B - P);
  const bars = rada.map((r, i) => `<rect data-sl="${i}" x="${(L + i * sw + 2).toFixed(1)}" y="${Y(r.kc).toFixed(1)}" width="${(sw - 4).toFixed(1)}" height="${Math.max(r.kc > 0 ? 1.5 : 0, H - B - Y(r.kc)).toFixed(1)}" rx="2" fill="${i === 11 ? '#93c5fd' : '#60a5fa'}" stroke="${i === 11 ? '#e8eaf2' : 'none'}" stroke-width="1.5"/>
      <rect x="${(L + i * sw).toFixed(1)}" y="${P}" width="${sw.toFixed(1)}" height="${H - P}" fill="transparent" style="cursor:pointer" onclick="taxUtrataSloupec(${i})"/>`).join('');
  const osaX = rada.map((r, i) => { const mo = +r.ym.slice(5); return `<text x="${(L + i * sw + sw / 2).toFixed(1)}" y="${H - 8}" font-size="10" fill="#a8aec8" text-anchor="middle">${mo}</text>${i === 0 || mo === 1 ? `<text x="${(L + i * sw + sw / 2).toFixed(1)}" y="${H + 3}" font-size="8.5" fill="#7e84a0" text-anchor="middle">’${r.ym.slice(2, 4)}</text>` : ''}`; }).join('');
  const mrizka = [0, .5, 1].map(f => `<line x1="${L}" x2="${W - P}" y1="${Y(mx * f).toFixed(1)}" y2="${Y(mx * f).toFixed(1)}" stroke="rgba(148,163,184,.18)"/><text x="${L - 5}" y="${(Y(mx * f) + 3.5).toFixed(1)}" font-size="9.5" fill="#a8aec8" text-anchor="end">${Math.round(mx * f).toLocaleString('cs-CZ')}</text>`).join('');
  const avg = prumer > 0 ? `<line x1="${L}" x2="${W - P}" y1="${Y(prumer).toFixed(1)}" y2="${Y(prumer).toFixed(1)}" stroke="#fbbf24" stroke-dasharray="4 3" stroke-width="1.3"/>` : '';
  const tento = rada[11], top = Object.entries(tento.obec || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const nazevMes = _TAX_MES2[S.curMonth];   // „do října 2026“
  return `<div style="margin:6px 0 4px;padding:9px 10px;background:var(--surface2);border:1px solid var(--border);border-radius:10px" onclick="event.stopPropagation()">
    <div style="font-size:.7rem;color:#a8aec8;margin-bottom:2px">12 měsíců do ${nazevMes} ${S.curYear} · <span style="color:#fbbf24">┄ Ø ${kc(prumer)}/měs</span> · klepni na sloupec</div>
    <svg viewBox="0 0 ${W} ${H + 6}" style="width:100%;height:auto;display:block" role="img" aria-label="Útrata ${escHtml(p.nazev)} po měsících">${mrizka}${avg}${bars}${osaX}</svg>
    <div id="taxUtrataBublina" style="font-size:.74rem;color:var(--text);min-height:1.2em;margin:2px 0 6px"><b>${CZ_M[S.curMonth]} ${S.curYear}: ${kc(tento.kc)}</b>${top.length ? ' · ' + top.map(([n, a]) => escHtml(n) + ' ' + kc(a)).join(' · ') : ''}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;font-size:.72rem">${rada.slice().reverse().map(r => `<div style="display:flex;justify-content:space-between;border-top:1px solid var(--border);padding:3px 0"><span style="color:#a8aec8">${_TAX_MES3[+r.ym.slice(5) - 1]} ${r.ym.slice(2, 4)}</span><span style="font-weight:${r.ym === tento.ym ? 800 : 600}">${r.kc > 0 ? kc(r.kc) : '–'}</span></div>`).join('')}</div>
    <button class="btn btn-sm" style="margin-top:8px;font-size:.72rem" onclick="event.stopPropagation();taxUtrataDoStatistiky('${escHtml(p.nazev).replace(/'/g, '&#39;')}')">📐 Otevřít ve Statistice položek</button>
  </div>`;
}
function taxUtrataHTML(items, vse) {
  _taxUtrPosl = { items, vse: vse || items };
  const v = taxUtrataPodkategorie(items);
  if (!v.pods.length) return rpStatObdobi() === 'month' ? `<div class="card" style="margin-bottom:12px"><div class="card-body"><div style="font-weight:700;font-size:.92rem">🧭 Za co utrácíš</div><div style="font-size:.76rem;color:#a8aec8;margin-top:6px">${v.celkem > 0 ? 'Položky vybraného měsíce zatím nejsou zařazené v taxonomii (zařadíš je v Mapě položek).' : 'Ve vybraném měsíci nejsou naskenované položky.'}</div></div></div>` : '';
  const kc = x => Math.round(x).toLocaleString('cs-CZ') + ' Kč';
  const mx = Math.max(...v.pods.map(p => p.castka));
  return `<div class="card" id="taxUtrataCard" style="margin-bottom:12px"><div class="card-body">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap"><div style="font-weight:700;font-size:.92rem">🧭 Za co utrácíš</div>
      <div style="font-size:.7rem;color:#a8aec8">${rpStatObdobi() === 'month' ? '' : v.mesicu + ' měs. · '}taxonomie pokrývá ${v.celkem ? Math.round((1 - v.mimo / v.celkem) * 100) : 0} %</div></div>
    ${v.pods.slice(0, 12).map(p => `<div style="padding:7px 0;border-top:1px solid var(--border);cursor:pointer" onclick="taxUtrataRozbal('${escHtml(String(p.podId)).replace(/'/g, '&#39;')}')" role="button" aria-expanded="${_taxUtrOtev === p.podId}">
      <div style="display:flex;justify-content:space-between;gap:8px;font-size:.8rem"><span>${typeof ffIkonaTax === 'function' ? rpIkTax(p, 16) + ' ' + escHtml(p.nazev) : escHtml(p.ikona + ' ' + p.nazev)} <span style="color:#8b93ad;font-size:.7rem">${_taxUtrOtev === p.podId ? '▴' : '▾'}</span></span>
        <span><b>${kc(p.castka)}</b> <span style="color:#8b93ad;font-size:.7rem">${rpStatObdobi() === 'month' ? '' : '· ' + kc(p.mesicne) + '/měs '}· ${Math.round(p.podil)} %</span></span></div>
      <div style="height:5px;border-radius:3px;background:var(--border);overflow:hidden;margin:4px 0"><div style="height:100%;width:${(p.castka / mx * 100).toFixed(0)}%;background:#60a5fa"></div></div>
      <div style="font-size:.66rem;color:#8b93ad">${p.top.map(([n, a]) => escHtml(n) + ' ' + kc(a)).join(' · ')}</div>
      ${_taxUtrOtev === p.podId ? _taxUtrataDetailHTML(p, (vse || items)) : ''}</div>`).join('')}
    ${v.mimo > 0 ? `<div style="font-size:.7rem;color:#8b93ad;padding-top:6px;border-top:1px solid var(--border)">📦 Mimo taxonomii ${kc(v.mimo)} – zařadíš je v Mapě položek.</div>` : ''}
  </div></div>`;
}

function buildStatsTab(hasData, receipts, totalSpent, allItems, catStats) {
  if(!hasData) return '<div id="utab-stats-content" style="display:none"><div class="card"><div class="card-body"><div class="empty"><div class="ei">📸</div><div class="et">Naskenujte alespoň 3 účtenky</div></div></div></div></div>';
  //  v12.12: Za co utrácíš, souhrn a Výdaje dle kategorie za vybraný měsíc (přepínač 📅 / ∞ Vše)
  const _vse = { receipts, allItems };
  if (rpStatObdobi() === 'month') {
    receipts = receipts.filter(r => rpVMesici(r.date));
    allItems = allItems.filter(it => rpVMesici(it.date));
    totalSpent = receipts.reduce((a, r) => a + (r.total || 0), 0);
  }
  const avgReceipt = receipts.length ? Math.round(totalSpent/receipts.length) : 0;

  // Lokální item freq (z S.receipts) pro rychlé zobrazení
  const itemFreq = {};
  allItems.forEach(it=>{
    const k=(it.name||'').trim(); if(k.length<2)return;
    if(!itemFreq[k])itemFreq[k]={count:0,total:0,catId:it.itemCatId||''};
    itemFreq[k].count++; itemFreq[k].total+=lineAmt(it);
  });
  const topItems = Object.entries(itemFreq).sort((a,b)=>b[1].count-a[1].count).slice(0,12);

  // catStats přes catId místo string názvů
  const D = getData();
  const catStatsById = {};
  receipts.forEach(r=>{
    (r.items||[]).forEach(it=>{
      const cid = it.itemCatId||'';
      if(!catStatsById[cid]) catStatsById[cid]={total:0,count:0};
      catStatsById[cid].total += lineAmt(it);
      catStatsById[cid].count++;
    });
  });

  let html = `<div id="utab-stats-content" style="display:none">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><span style="font-size:.76rem;color:#a8aec8">Období karet níže (Za co utrácíš, souhrn, kategorie, Co nakupuješ):</span>${rpObdobiPrepinac()}</div>
    ${(()=>{ try { return taxUtrataHTML(allItems, _vse.allItems); } catch(e) { return ''; } })()}
    <!-- Souhrn -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
      <div class="stat-card expense"><div class="stat-label">Celkem utraceno</div><div class="stat-value down">${fmtB(Math.round(totalSpent))}</div><div class="stat-sub">${receipts.length} účtenek</div></div>
      <div class="stat-card bank"><div class="stat-label">Průměrný nákup</div><div class="stat-value bankc">${fmtB(avgReceipt)}</div></div>
      <div class="stat-card income"><div class="stat-label">Naskenováno položek</div><div class="stat-value up">${allItems.length}</div></div>
    </div>

    <!-- Kategorie výdajů z položek -->
    <div class="card" style="margin-bottom:14px">
      <div class="card-header"><span class="card-title">🛒 Výdaje dle kategorie (položky)</span></div>
      <div class="card-body">
        ${Object.entries(catStatsById).filter(([k,v])=>v.total>0).sort((a,b)=>b[1].total-a[1].total).map(([cid,v])=>{
          const cat = (D.categories||[]).find(c=>c.id===cid);
          const name = cat?.name || (cid?'Neznámá':'Ostatní');
          const icon = cat?.icon||'📦';
          const color = cat?.color||'#6b7280';
          const pct = Math.round(v.total/(totalSpent||1)*100);
          return `<div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;font-size:.8rem;margin-bottom:3px">
              <span style="font-weight:600">${icon} ${name} <span style="color:var(--text3);font-weight:400">${v.count}×</span></span>
              <span>${fmtB(Math.round(v.total))} <span style="color:var(--text3)">(${pct}%)</span></span>
            </div>
            <div class="trap-bar"><div class="trap-bar-fill" style="width:${pct}%;background:${color}"></div></div>
          </div>`;
        }).join('') || '<div class="empty"><div class="et">Přiřaďte položkám kategorie</div></div>'}
      </div>
    </div>

    <!-- 🧬 Výdaje podle COICOP skupin (fáze 3) -->
    ${typeof coicopBreakdownCard === 'function' ? coicopBreakdownCard(
        rpStatObdobi()==='month' ? allItems : _vse.allItems) : ''}

    <!-- Top položky (lokální) + tlačítko pro načtení z Firebase -->
    <div class="card" style="margin-bottom:14px">
      <div class="card-header">
        <span class="card-title">🧬 Nejčastěji nakupované položky</span>
        <button class="btn btn-ghost btn-sm" onclick="toggleItemStatsAll()">${window._itemStatsShowAll?'✕ Zpět na TOP 15':'📊 Vše od začátku'}</button>
      </div>
      <div class="card-body" id="itemStatsLocal">
        <!-- Filtr -->
        <div style="display:flex;gap:4px;margin-bottom:12px;flex-wrap:wrap">
          ${['1M','3M','6M','12M','vše'].map(p=>`<button onclick="filterItemStats('${p}',this)" class="btn btn-ghost btn-sm ${p===_itemStatsPeriod?'active':''}">${p}</button>`).join('')}
          <span style="font-size:.68rem;color:#a8aec8;align-self:center">${rpObdobiPopis()}</span>
        </div>
        <div id="itemStatsBody">
          ${renderItemStatsList(topItems, _vse.allItems, D, _itemStatsPeriod)}
        </div>
      </div>
    </div>

    <!-- Graf: Název/Tag/Období -->
    <div class="card" style="margin-top:14px">
      <div class="card-header">
        <span class="card-title">📈 Vývoj nákupů v čase</span>
      </div>
      <div class="card-body">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <select id="itemChartMode" onchange="renderItemChart()" style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:#e8eaf2">
            <option value="name">📦 Dle názvu položky</option>
            <option value="tag">🏷️ Dle tagu</option>
          </select>
          <select id="itemChartMetric" onchange="renderItemChart()" style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:#e8eaf2">
            <option value="qty">📦 Počet kusů</option>
            <option value="total">💰 Suma Kč</option>
          </select>
          <select id="itemChartCumul" onchange="renderItemChart()" style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:#e8eaf2">
            <option value="month">📊 Měsíčně</option>
            <option value="cumul">📈 Kumulativně</option>
          </select>
          <select id="itemChartPeriod" onchange="renderItemChart()" style="background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:#e8eaf2">
            <option value="1M">1 měsíc</option>
            <option value="3M">3 měsíce</option>
            <option value="6M">6 měsíců</option>
            <option value="12M" selected>12 měsíců</option>
          </select>
          <span style="font-size:.68rem;color:#a8aec8;align-self:center">${rpObdobiPopis()}</span>
        </div>
        <div id="itemChartCanvas" style="min-height:180px;overflow-x:auto"></div>
      </div>
    </div>

    <!-- Firebase itemStats – načte se on-demand -->
    <div id="itemStatsFirebase" style="display:none">
      <div class="card">
        <div class="card-header"><span class="card-title">📈 Statistiky položek – celkem od začátku</span></div>
        <div class="card-body" id="itemStatsFirebaseBody">
          <div class="empty"><div class="et">⏳ Načítám...</div></div>
        </div>
      </div>
    </div>
  </div>`;
  return html;
}

//  v12.11 (Milan: „Nejčastější položky a Vývoj nákupů: 1M–12M počítané od vybraného měsíce. Trend a Slevy
//  taky od vybraného měsíce“): období N měsíců KONČÍCÍ vybraným měsícem nahoře (S.curMonth/S.curYear),
//  ne posledních N měsíců od dneška. Vrací pole 'YYYY-MM' od nejstaršího.
function rpMesiceDoVybraneho(n, mesic, rok) {
  const m = mesic == null ? S.curMonth : mesic, y = rok == null ? S.curYear : rok, out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(y, m - i, 1); out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  return out;
}
window.rpMesiceDoVybraneho = rpMesiceDoVybraneho;
//  v12.12 (Milan: „Za co utrácíš, Nákupní DNA, souhrn Celkem utraceno / Průměrný nákup a Výdaje dle kategorie
//  také převeď na aktuální měsíc a dej tam 2 přepínací tlačítka Vybraný měsíc a Vše jak v Co nakupuješ“):
//  jedno období pro Statistiky i Nákupní DNA (stejný stav jako karta Co nakupuješ – z účtenek),
//  výchozí VYBRANÝ MĚSÍC nahoře.
function rpStatObdobi() { return window._coicopPeriod === 'all' ? 'all' : 'month'; }
function rpVMesici(datum) { return String(datum || '').slice(0, 7) === S.curYear + '-' + String(S.curMonth + 1).padStart(2, '0'); }
function rpObdobiPrepinac() {
  const on = rpStatObdobi(), M = ['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
  const b = (p, l) => `<button onclick="coicopSetPeriod('${p}')" style="padding:3px 9px;border-radius:7px;font-size:.7rem;font-weight:600;cursor:pointer;border:1px solid ${on === p ? 'rgba(139,124,246,.5)' : 'var(--border)'};background:${on === p ? 'rgba(139,124,246,.15)' : 'transparent'};color:${on === p ? '#a78bfa' : 'var(--text2)'}">${l}</button>`;
  return `<span style="display:inline-flex;gap:4px;align-items:center">${b('month', '📅 ' + M[S.curMonth] + ' ' + S.curYear)}${b('all', '∞ Vše')}</span>`;
}
Object.assign(window, { rpStatObdobi, rpVMesici, rpObdobiPrepinac });
function rpObdobiPopis() {
  const M = ['ledna','února','března','dubna','května','června','července','srpna','září','října','listopadu','prosince'];
  return 'do ' + M[S.curMonth] + ' ' + S.curYear + ' (měsíc nahoře)';
}

function renderItemChart(){
  const el = document.getElementById('itemChartCanvas'); if(!el) return;
  const mode = document.getElementById('itemChartMode')?.value||'name';
  const metric = document.getElementById('itemChartMetric')?.value||'qty';
  const period = document.getElementById('itemChartPeriod')?.value||'12M';
  const cumul = document.getElementById('itemChartCumul')?.value === 'cumul';  // S17.15 (Milan)

  const receipts = S.receipts||[];
  const months = parseInt(period)||3;
  // S17.13: osa X = SOUVISLÁ řada měsíců (dřív se kreslily jen měsíce, kde byl nákup,
  // takže graf s jedním nákupem ukázal jediný sloupec s popiskem „03" a vypadal rozbitě).
  const axisMonths = rpMesiceDoVybraneho(months);   // v12.11: končí vybraným měsícem

  const items = receipts.flatMap(r=>(r.items||[]).map(it=>({...it,date:r.date||''})))
    .filter(it => it.date && axisMonths.includes(String(it.date).slice(0,7)));

  // Seskup dle měsíce a klíče (název nebo tag)
  const monthlyData = {}, allKeys = new Set();
  items.forEach(it => {
    const month = (it.date||'').slice(0,7);
    if(!month || !axisMonths.includes(month)) return;
    const rawKeys = mode==='tag'
      ? ffDruhyPolozky(it)
      : [it.name?.trim().toLowerCase().slice(0,20)].filter(Boolean);
    rawKeys.forEach(k => {
      if(!k) return;
      allKeys.add(k);
      if(!monthlyData[k]) monthlyData[k]={};
      if(!monthlyData[k][month]) monthlyData[k][month]={qty:0,total:0};
      monthlyData[k][month].qty += it.qty||1;
      monthlyData[k][month].total += lineAmt(it);
    });
  });

  const sumOf = k => Object.values(monthlyData[k]||{}).reduce((s,v)=>s+(metric==='qty'?v.qty:v.total),0);
  const ranked = [...allKeys].sort((a,b)=>sumOf(b)-sumOf(a));
  // S17.13 (Milan): uživatelský výběr sledovaných položek – bez něj se ukáže top 5
  if(!Array.isArray(window._itemChartPick)) window._itemChartPick = [];
  const picked = window._itemChartPick.filter(k=>allKeys.has(k));
  const keys = picked.length ? picked.slice(0,8) : ranked.slice(0,5);

  // ── filtr položek: rozbalovací seznam (abecedně) – při desítkách položek chipy zamořily UI ──
  const alpha = [...ranked].sort((a,b)=>a.localeCompare(b,'cs'));
  const filterBar = `<div style="margin-bottom:10px">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px">
      <select onchange="itemChartToggle(this.value);this.selectedIndex=0"
        style="flex:1;min-width:180px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:6px 9px;color:#e8eaf2;font-size:.78rem">
        <option value="">➕ Přidat ${mode==='tag'?'značku':'položku'}…</option>
        ${alpha.filter(k=>!picked.includes(k)).map(k=>`<option value="${k.replace(/"/g,'&quot;')}">${k.slice(0,40)}</option>`).join('')}
      </select>
      ${picked.length?`<button onclick="itemChartClear()" style="padding:5px 10px;border-radius:8px;font-size:.72rem;cursor:pointer;border:1px solid var(--border);background:transparent;color:#c9cede">✕ Zrušit vše</button>`:''}
    </div>
    <div style="font-size:.72rem;color:#a8aec8;margin-bottom:${picked.length?'7':'0'}px">${picked.length?`Sleduješ ${picked.length} položek`:'Bez výběru se zobrazí top 5 dle objemu'}</div>
    <div style="display:flex;gap:5px;flex-wrap:wrap">
      ${picked.map(k=>`<button onclick="itemChartToggle('${k.replace(/'/g,"\\'")}')" title="Odebrat" style="padding:3px 9px;border-radius:12px;font-size:.7rem;cursor:pointer;white-space:nowrap;border:1px solid var(--income);background:rgba(74,222,128,.16);color:#e8eaf2">${k.slice(0,22)} ✕</button>`).join('')}
    </div>
  </div>`;

  if(!keys.length){
    el.innerHTML = filterBar + '<div style="color:#a8aec8;font-size:.78rem;padding:20px;text-align:center">Žádná data pro zvolené parametry</div>';
    return;
  }

  // ── ČÁROVÝ GRAF (Milan): sledování počtu kusů / útraty po měsících ──
  const COLORS=['#60a5fa','#4ade80','#f87171','#fbbf24','#a78bfa','#34d399','#f472b6','#facc15'];
  const W=680,H=250,pad={l:52,r:14,t:14,b:42};
  const cW=W-pad.l-pad.r, cH=H-pad.t-pad.b;
  // S17.15 (Milan): kumulace – běžící součet od začátku zvoleného období (ks i Kč)
  const valOf = (k,i) => {
    if(!cumul) return monthlyData[k]?.[axisMonths[i]]?.[metric]||0;
    let s=0; for(let j=0;j<=i;j++) s += monthlyData[k]?.[axisMonths[j]]?.[metric]||0;
    return s;
  };
  const maxVal = Math.max(...keys.flatMap(k=>axisMonths.map((_,i)=>valOf(k,i))),1);
  const niceMax = Math.ceil(maxVal*1.15/5)*5 || 5;
  const x = i => pad.l + (axisMonths.length>1 ? cW*i/(axisMonths.length-1) : cW/2);
  const y = v => pad.t + cH*(1 - v/niceMax);
  const CZM=['Led','Úno','Bře','Dub','Kvě','Čer','Čvc','Srp','Zář','Říj','Lis','Pro'];
  const mLabel = ym => { const [yy,mm]=ym.split('-'); return CZM[parseInt(mm)-1]+' '+yy.slice(2); };

  let g='';
  // mřížka + osa Y (s jednotkou)
  for(let i=0;i<=4;i++){
    const v=niceMax*i/4, yy=y(v);
    g+=`<line x1="${pad.l}" y1="${yy}" x2="${W-pad.r}" y2="${yy}" stroke="rgba(255,255,255,.07)" stroke-width="1"${i?' stroke-dasharray="3,3"':''}/>`;
    g+=`<text x="${pad.l-7}" y="${yy+3.5}" font-size="10" text-anchor="end" fill="#a8aec8">${metric==='qty'?(Math.round(v*10)/10):_cNum(v)}</text>`;
  }
  g+=`<text x="12" y="${pad.t+cH/2}" font-size="10" fill="#a8aec8" transform="rotate(-90,12,${pad.t+cH/2})" text-anchor="middle">${metric==='qty'?'počet ks':'Kč'}</text>`;
  // osa X – čitelné popisky měsíců (dřív jen „03")
  const step = axisMonths.length>8 ? Math.ceil(axisMonths.length/6) : 1;
  axisMonths.forEach((m,i)=>{
    if(i%step===0 || i===axisMonths.length-1)
      g+=`<text x="${x(i)}" y="${H-pad.b+18}" font-size="10" text-anchor="middle" fill="#a8aec8">${mLabel(m)}</text>`;
  });
  g+=`<line x1="${pad.l}" y1="${pad.t+cH}" x2="${W-pad.r}" y2="${pad.t+cH}" stroke="var(--border)" stroke-width="1"/>`;

  // vykreslení: kumulativně = SLOUPCE (Milan), měsíčně = čáry s body
  if(cumul){
    const gw = cW/axisMonths.length;                 // šířka slotu měsíce
    const bw = Math.max(2, Math.min(16, gw/(keys.length+0.6)));
    axisMonths.forEach((m,i)=>{
      keys.forEach((k,ki)=>{
        const v=valOf(k,i); if(!v) return;
        const col=COLORS[ki%COLORS.length];
        const bx = pad.l + gw*i + gw/2 - (keys.length*bw)/2 + ki*bw;
        const by = y(v), bh = Math.max(1, (pad.t+cH) - by);
        g+=`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${(bw-1.2).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${col}" opacity=".88">
          <title>${k} · ${mLabel(m)}: ${metric==='qty'?((Math.round(v*10)/10)+' ks celkem'):(fmtB(Math.round(v))+' celkem')}</title></rect>`;
      });
    });
  } else {
    keys.forEach((k,ki)=>{
      const col=COLORS[ki%COLORS.length];
      const pts=axisMonths.map((m,i)=>({x:x(i), y:y(valOf(k,i)), v:valOf(k,i), m}));
      g+=`<polyline points="${pts.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      pts.forEach(p=>{
        g+=`<circle cx="${p.x}" cy="${p.y}" r="${p.v>0?3.4:2}" fill="${p.v>0?col:'#2a2f42'}" stroke="${col}" stroke-width="1.4">
          <title>${k} · ${mLabel(p.m)}: ${metric==='qty'?((Math.round(p.v*10)/10)+' ks'):(fmtB(Math.round(p.v)))}</title></circle>`;
      });
    });
  }

  const legend = keys.map((k,ki)=>`<span style="display:inline-flex;align-items:center;gap:4px;font-size:.68rem;color:#c9cede"><span style="display:inline-block;width:12px;height:3px;border-radius:2px;background:${COLORS[ki%COLORS.length]}"></span>${k.slice(0,16)}</span>`).join('');

  el.innerHTML = filterBar
    + `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px">${legend}</div>
       <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" style="width:100%;max-width:${W}px;height:auto;display:block">${g}</svg>
       <div style="font-size:.72rem;color:#a8aec8;margin-top:8px;line-height:1.5">${cumul
         ? `Sloupce = <strong>kumulativní součet od začátku období</strong> (${metric==='qty'?'kolik kusů jsi celkem nakoupil':'kolik jsi celkem utratil'}). Sloupec nikdy neklesá – roste jen v měsících, kdy jsi nakupoval. Dobré na otázku „kolik toho za rok padne".`
         : `Každá čára = jedna ${mode==='tag'?'značka':'položka'}; bod = ${metric==='qty'?'počet kusů':'útrata'} v daném měsíci. Měsíce bez nákupu jsou nulové – proto čára klesne na osu.`} Najetím na ${cumul?'sloupec':'bod'} zobrazíš hodnotu.</div>`;
}
function itemChartToggle(k){
  if(!Array.isArray(window._itemChartPick)) window._itemChartPick=[];
  const i=window._itemChartPick.indexOf(k);
  if(i>=0) window._itemChartPick.splice(i,1); else window._itemChartPick.push(k);
  renderItemChart();
}
function itemChartClear(){ window._itemChartPick=[]; renderItemChart(); }

let _itemStatsPeriod = '3M';
let _itemStatsTag = '';
function renderItemStatsList(topItems, allItems, D, period) {
  //  v12.11: 1M = vybraný měsíc, 3M/6M/12M = měsíce končící vybraným měsícem (dřív od dneška)
  const _mes = period==='vše' ? null : rpMesiceDoVybraneho(parseInt(period,10)||3);
  const filtered = !_mes ? allItems : allItems.filter(it => it.date && _mes.includes(String(it.date).slice(0,7)));

  // FÁZE 4: filtr položek podle COICOP tagu (zelené tagy)
  const _allTags = [...new Set(filtered.flatMap(it=>ffDruhyPolozky(it)))].sort((a,b)=>a.localeCompare(b,'cs'));
  const tagged = _itemStatsTag ? filtered.filter(it=>ffDruhyPolozky(it).includes(_itemStatsTag)) : filtered;
  const _tagChips = _allTags.length ? ('<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">'
    + '<button onclick="filterItemStatsTag(\'\')" class="coicop-chip" style="padding:4px 10px;border-radius:14px;font-size:.72rem;font-weight:600;cursor:pointer;border:1px solid '+(!_itemStatsTag?'var(--income)':'var(--border2)')+';background:'+(!_itemStatsTag?'rgba(74,222,128,.18)':'transparent')+';color:'+(!_itemStatsTag?'var(--income)':'var(--text2)')+'">Vše</button>'
    + _allTags.map(t=>'<button onclick="filterItemStatsTag(\''+t.replace(/'/g,"\\'")+'\')" class="coicop-chip" style="padding:4px 10px;border-radius:14px;font-size:.72rem;font-weight:600;cursor:pointer;border:1px solid '+(_itemStatsTag===t?'var(--income)':'var(--border2)')+';background:'+(_itemStatsTag===t?'rgba(74,222,128,.18)':'transparent')+';color:'+(_itemStatsTag===t?'var(--income)':'var(--text2)')+'">🏷️ '+t+'</button>').join('')
    + '</div>') : '';

  const freq = {};
  tagged.forEach(it=>{
    const k=(it.name||'').trim().toLowerCase(); // FIX: lowercase pro dedup ROHLÍK vs Rohlík
    if(k.length<2)return;
    if(!freq[k])freq[k]={count:0,total:0,catId:it.itemCatId||'',prices:[],tag:it.tag||'',displayName:it.name||''};
    freq[k].count++;
    freq[k].qty = (freq[k].qty||0) + (parseFloat(it.qty)||1); // celkové množství (ks / kg / l)
    (freq[k].jedn || (freq[k].jedn = [])).push(typeof polozkaJednotka === 'function' ? polozkaJednotka(it) : 'ks');   // v12.08
    const lineTotal=lineAmt(it);
    freq[k].total+=lineTotal;
    if(it.price>0) freq[k].prices.push(it.price);
    if(it.tag && !freq[k].tag) freq[k].tag = it.tag;
    if(!freq[k].displayName || it.name?.length > freq[k].displayName.length) freq[k].displayName = it.name; // nejdelší verze názvu
  });

  // S17.16 (Milan): tlačítko „Vše od začátku" zobrazí KOMPLETNÍ seznam (dřív natvrdo top 15)
  const _all = Object.entries(freq).sort((a,b)=>b[1].count-a[1].count);
  const _showAll = !!window._itemStatsShowAll;
  const sorted = _showAll ? _all : _all.slice(0,15);
  const _hiddenCount = _all.length - sorted.length;
  if(!sorted.length) return _tagChips + '<div class="empty"><div class="et">Žádné položky'+(_itemStatsTag?' s tagem „'+_itemStatsTag+'"':' za toto období')+'</div></div>';

  const COLS = 'minmax(0,1fr) 40px 52px 74px 62px'; // Položka | Nákupů | Kusů | Celkem | Průměr · v12.05: Ks širší (67 l nepřeteče do Celkem)
  return _tagChips + `<div style="display:grid;grid-template-columns:${COLS};gap:0;border-bottom:2px solid var(--border);padding:6px 0 8px;margin-bottom:2px">
    <div style="font-size:.68rem;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.06em">Položka</div>
    <div style="font-size:.68rem;font-weight:700;color:var(--text3);text-transform:uppercase;text-align:center">Nák.</div>
    <div style="font-size:.68rem;font-weight:700;color:var(--text3);text-transform:uppercase;text-align:center">Množ.</div>
    <div style="font-size:.68rem;font-weight:700;color:var(--text3);text-transform:uppercase;text-align:right;padding-right:4px">Celkem</div>
    <div style="font-size:.68rem;font-weight:700;color:var(--text3);text-transform:uppercase;text-align:right">Průměr</div>
  </div>` +
  sorted.map(([,v])=>{
    const name = v.displayName || v.catId;
    const cat = (D.categories||[]).find(c=>c.id===v.catId);
    const icon = cat?.icon||'';
    const color = cat?.color||'var(--text3)';
    const totalQty = v.qty||v.count;
    //  v12.08 (Milan: „EVO 95 67 kg/l“): jednotka podle položek (palivo = l, vážené = kg / l, jinak ks).
    //  Průměr = cena za JEDNOTKU (dřív útrata ÷ počet nákupů s popiskem Kč/ks – u rohlíku 14 místo 8 Kč/ks).
    //  Různé jednotky (kusy i váha) se nedají sečíst → průměr za nákup.
    const jedn = typeof jednotkySouhrn === 'function' ? jednotkySouhrn(v.jedn) : (Number.isInteger(totalQty) ? 'ks' : 'kg/l');
    const jednaJedn = !jedn.includes('/');
    const avgPrice = jednaJedn ? (totalQty > 0 ? Math.round(v.total/totalQty) : 0) : (v.count>0 ? Math.round(v.total/v.count) : 0);
    const avgJedn = jednaJedn ? 'Kč/' + jedn : 'Kč/nák.';
    const priceTrend = v.prices.length>=2
      ? (v.prices[v.prices.length-1] > v.prices[0]
          ? `<span style="color:var(--expense);font-weight:700"> ↑</span>`
          : v.prices[v.prices.length-1] < v.prices[0]
            ? `<span style="color:var(--income);font-weight:700"> ↓</span>` : '')
      : '';
    // Více tagů – rozdělit mezerou/čárkou
    const tagArr = ffDruhyPolozky(v);   // v12.54: víceslovný druh se nedělí
    const tagBadges = tagArr.map(t=>`<span style="font-size:.62rem;padding:1px 5px;background:rgba(74,222,128,.12);border:1px solid rgba(74,222,128,.3);border-radius:6px;color:var(--income);font-weight:600">🏷️ ${t}</span>`).join('');
    return `<div style="display:grid;grid-template-columns:${COLS};gap:0;padding:10px 0;border-bottom:1px solid var(--border);align-items:center">
      <div style="min-width:0;padding-right:6px">
        <div style="font-size:.86rem;font-weight:700;color:var(--text);word-break:break-word;line-height:1.25">${icon} ${name}${priceTrend}</div>
        <div style="display:flex;align-items:center;gap:4px;margin-top:2px;flex-wrap:wrap">
          ${cat?`<span style="font-size:.7rem;font-weight:600;color:${color}">${cat.name}</span>`:''}
          ${tagBadges}
        </div>
      </div>
      <div style="text-align:center">
        <div style="font-family:Syne,sans-serif;font-size:1rem;font-weight:800;color:var(--text)">${v.count}</div>
        <div style="font-size:.58rem;color:var(--text3)">nák.</div>
      </div>
      <div style="text-align:center;min-width:0">
        <div style="font-family:Syne,sans-serif;font-size:clamp(.78rem,3vw,1rem);font-weight:800;color:#c9cede;white-space:nowrap" title="${jednaJedn?'':'Součet obsahuje vážené zboží i kusy – jednotky se nedají sečíst, průměr je proto za nákup.'}">${(totalQty||0) >= 10 ? Math.round(totalQty||0) : Math.round((totalQty||0)*10)/10}</div>
        <div style="font-size:.58rem;color:#a8aec8;white-space:nowrap">${jedn}</div>
      </div>
      <div style="text-align:right;padding-right:4px;min-width:0">
        <div style="font-family:Syne,sans-serif;font-size:clamp(.78rem,3.4vw,.95rem);font-weight:800;color:var(--expense);line-height:1.1;white-space:nowrap">${_cNum(v.total)}</div>
        <div style="font-size:.58rem;color:var(--text3)">Kč</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:.82rem;font-weight:600;color:#c9cede">ø&nbsp;${_cNum(avgPrice)}</div>
        <div style="font-size:.58rem;color:#a8aec8">${avgJedn}</div>
      </div>
    </div>`;
  }).join('')
  // S17.16 (Milan): patička – kolik položek je skryto / potvrzení kompletního výpisu
  + (_hiddenCount > 0
      ? `<div style="text-align:center;padding:10px 0 2px"><button onclick="toggleItemStatsAll()" style="padding:5px 12px;border-radius:9px;font-size:.74rem;font-weight:600;cursor:pointer;border:1px solid var(--border);background:transparent;color:#c9cede">Zobrazit všech ${_all.length} položek (+${_hiddenCount})</button></div>`
      : (_showAll ? `<div style="text-align:center;font-size:.72rem;color:#a8aec8;padding:10px 0 2px">Kompletní seznam · ${_all.length} položek za období „${period}" · <a href="#" onclick="event.preventDefault();loadItemStatsFromFirebase()" style="color:#8b7cf6;text-decoration:underline">archiv z Firebase</a></div>` : ''));
}

function _itemStatsRerender() {
  const D = getData();
  const receipts = S.receipts||[];
  const allItems = receipts.flatMap(r=>(r.items||[]).map(it=>({...it,store:r.store,date:r.date})));
  const freq = {};
  allItems.forEach(it=>{const k=(it.name||'').trim();if(k.length<2)return;if(!freq[k])freq[k]={count:0,total:0,catId:it.itemCatId||''};freq[k].count++;freq[k].total+=lineAmt(it);});
  const topItems = Object.entries(freq).sort((a,b)=>b[1].count-a[1].count).slice(0,12);
  const el = document.getElementById('itemStatsBody');
  if(el) el.innerHTML = renderItemStatsList(topItems, allItems, D, _itemStatsPeriod);
}
function filterItemStats(period, btn) {
  document.querySelectorAll('#itemStatsLocal .btn').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  _itemStatsPeriod = period;
  _itemStatsRerender();
}
function filterItemStatsTag(tag) {
  _itemStatsTag = (_itemStatsTag === tag) ? '' : tag; // druhé kliknutí = zrušit filtr
  _itemStatsRerender();
}
window.filterItemStatsTag = filterItemStatsTag;

async function loadItemStatsFromFirebase() {
  const fbEl = document.getElementById('itemStatsFirebase');
  const bodyEl = document.getElementById('itemStatsFirebaseBody');
  if(!fbEl||!bodyEl) return;
  fbEl.style.display='block';
  bodyEl.innerHTML='<div class="empty"><div class="et">⏳ Načítám z Firebase...</div></div>';
  try {
    const uid = window._currentUser?.uid; if(!uid) throw new Error('Nepřihlášen');
    const idToken = await window._currentUser.getIdToken?.();
    const res = await fetch(`https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/itemStats.json?auth=${idToken}`);
    if(!res.ok) throw new Error('HTTP '+res.status);
    const data = await res.json();
    if(!data){ bodyEl.innerHTML='<div class="empty"><div class="et">Žádná data · naskenujte účtenky</div></div>'; return; }
    const D = getData();
    const items = Object.values(data).sort((a,b)=>b.count-a.count);
    bodyEl.innerHTML = `
      <div style="font-size:.72rem;color:var(--text3);margin-bottom:10px">${items.length} unikátních položek · celkem ${items.reduce((a,i)=>a+i.count,0)} nákupů</div>
      ${items.slice(0,30).map(it=>{
        const cat=(D.categories||[]).find(c=>c.id===it.catId);
        const priceTrend = (it.history||[]).length>=2
          ? (it.history[it.history.length-1].price > it.history[0].price ? '↑' : it.history[it.history.length-1].price < it.history[0].price ? '↓' : '→') : '';
        const trendColor = priceTrend==='↑'?'var(--expense)':priceTrend==='↓'?'var(--income)':'var(--text3)';
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border)">
          <div style="flex:1;min-width:0">
            <div style="font-size:.82rem;font-weight:600">${cat?.icon||''} ${it.name}</div>
            <div style="font-size:.68rem;color:var(--text3)">${cat?.name||'Ostatní'} · ${it.count}× nakoupeno · naposledy ${it.lastDate}</div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div style="font-size:.8rem;font-weight:600">ø ${fmtB(it.avgPrice)} <span style="color:${trendColor};font-size:.75rem">${priceTrend}</span></div>
            <div style="font-size:.68rem;color:var(--text3)">celkem ${fmtB(Math.round(it.totalSpent))}</div>
          </div>
        </div>`;
      }).join('')}
      ${items.length>30?`<div style="font-size:.72rem;color:var(--text3);text-align:center;padding-top:8px">+${items.length-30} dalších položek</div>`:''}
    `;
  } catch(e) {
    bodyEl.innerHTML=`<div style="color:var(--expense);font-size:.8rem">Chyba: ${e.message}</div>`;
  }
}

function buildCompareTab(hasData, coicopUserTotals, coicopGroups, receipts, catStats, householdSize) {
  householdSize = householdSize || 2;

  // Kontrola kompletnosti – vypočítej přímo zde
  const D3 = getData();
  const {pct: compPct, covered, total: compTotal, missing} = calcDataCompleteness(coicopUserTotals, coicopGroups, D3);
  const compColor = compPct >= 80 ? 'var(--income)' : compPct >= 50 ? '#f59e0b' : 'var(--expense)';
  const compIcon  = compPct >= 80 ? '🟢' : compPct >= 50 ? '🟡' : '🔴';
  // Zobrazujeme vždy – COICOP data bereme z transakcí, ne jen z účtenek
  const maxVal = Math.max(...coicopGroups.map(g => Math.max(coicopUserTotals[g.id]||0, g.avg_domacnost)), 1);
  const totalUser = Object.values(coicopUserTotals).reduce((a,b)=>a+b, 0);
  const totalCzu  = coicopGroups.reduce((a,g)=>a+g.avg_domacnost, 0);
  const totalDiff = totalUser - totalCzu;
  const totalPct  = totalCzu > 0 ? Math.round(Math.abs(totalDiff)/totalCzu*100) : 0;

  let html = `<div id="utab-compare-content" style="display:none">
    <!-- Info hlavička -->
    <div style="background:var(--surface2);border-radius:10px;padding:10px 14px;margin-bottom:12px;border:1px solid var(--border)">
      <div style="font-size:.76rem;color:var(--text2);margin-bottom:6px">📊 <strong>ČSÚ 2024</strong> · Statistika rodinných účtů · přepočteno na <strong>${householdSize.toFixed(2).replace('.',',')} spotřební jednotky</strong></div>
      ${(()=>{ const o = window._cmpObdobi; if(!o) return ''; const M=['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
        return `<div style="font-size:.74rem;color:#c9cede;margin-bottom:6px">📅 Vy = <strong>průměr na měsíc za rok ${o.rok}</strong> (${o.doMes ? 'leden – ' + M[o.doMes] : 'leden'}, ${o.mesicu} ${o.mesicu === 1 ? 'měsíc' : o.mesicu >= 2 && o.mesicu <= 4 ? 'měsíce' : 'měsíců'} s výdaji). Rok a měsíc mění šipky nahoře.</div>`; })()}
      <div style="display:flex;gap:16px;font-size:.72rem;color:var(--text2)">
        <span><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--income);margin-right:4px;vertical-align:middle"></span>Vy</span>
        <span><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:rgba(139,144,168,.35);margin-right:4px;vertical-align:middle"></span>Průměr ČR</span>
      </div>
    </div>

    <!-- Completeness score -->
    <div style="background:var(--surface2);border-radius:10px;padding:10px 14px;margin-bottom:12px;border:1px solid var(--border)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <span style="font-size:.8rem;font-weight:700">${compIcon} Přesnost dat: <span style="color:${compColor}">${compPct}%</span></span>
        <span style="font-size:.72rem;color:var(--text2)">${covered}/${compTotal} kategorií pokryto</span>
      </div>
      <div style="height:6px;background:var(--surface3);border-radius:3px;overflow:hidden;margin-bottom:8px">
        <div style="height:100%;width:${compPct}%;background:${compColor};border-radius:3px;transition:width .4s"></div>
      </div>
      <div style="font-size:.72rem;color:var(--text2)">
        ${compPct >= 80 ? '✅ Srovnání je <strong>přesné</strong>' : compPct >= 50 ? '⚠️ Srovnání je <strong>orientační</strong>' : '❌ Srovnání je <strong>nepřesné</strong> – chybí klíčová data'}
      </div>
      ${missing.length ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
        <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:600">Pravděpodobně chybí:</div>
        ${missing.map(m=>`<div style="font-size:.72rem;color:var(--expense);padding:2px 0">• ${m}</div>`).join('')}
        <div style="margin-top:6px"><span onclick="showPage('transakce',null)" style="font-size:.7rem;color:var(--bank);cursor:pointer;text-decoration:underline">➕ Přidat chybějící transakce</span></div>
      </div>` : ''}
    </div>

    <!-- Celkové srovnání -->
    ${totalUser > 0 ? `<div style="background:${totalDiff>0?'rgba(248,113,113,.1)':'rgba(74,222,128,.1)'};border:1px solid ${totalDiff>0?'rgba(248,113,113,.3)':'rgba(74,222,128,.3)'};border-radius:10px;padding:12px 14px;margin-bottom:14px;text-align:center">
      <div style="font-size:.82rem;font-weight:700;color:${totalDiff>0?'var(--expense)':'var(--income)'}">
        ${totalDiff>0?'⬆️':'⬇️'} Utrácíte o <strong>${totalPct}%</strong> ${totalDiff>0?'více':'méně'} než průměrná česká domácnost
      </div>
      <div style="font-size:.72rem;color:var(--text2);margin-top:4px">
        Vaše měsíční výdaje: <strong>${fmtB(totalUser)}</strong> · ČR průměr: <strong>${fmtB(totalCzu)}</strong>
      </div>
    </div>` : ''}

    <!-- Skupiny COICOP -->
    <div class="card"><div class="card-body">`;

  coicopGroups.forEach(g => {
    const myAmt = coicopUserTotals[g.id] || 0;
    const czAmt = g.avg_domacnost;
    const diff  = myAmt - czAmt;
    const pct   = czAmt > 0 ? Math.round(Math.abs(diff)/czAmt*100) : 0;
    const color = diff > 0 ? 'var(--expense)' : diff < 0 ? 'var(--income)' : 'var(--text2)';
    const myW   = Math.round(myAmt / maxVal * 100);
    const czW   = Math.round(czAmt / maxVal * 100);
    const hasData2 = myAmt > 0;

    html += `<div style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <span style="font-size:.82rem;font-weight:600;display:flex;align-items:center;gap:6px">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:${g.color};flex-shrink:0;font-size:.65rem;font-weight:800;color:#0a0c12">${g.id}</span>
          ${g.name}
        </span>
        <span style="font-size:.72rem;font-weight:600;color:${hasData2?color:'var(--text3)'}">
          ${hasData2 ? (diff===0?'= průměr':(diff>0?'+':'')+fmtB(diff)+' ('+pct+'%)') : 'žádná data'}
        </span>
      </div>
      <div style="position:relative;height:16px;background:rgba(139,144,168,.15);border-radius:5px;overflow:hidden;margin-bottom:3px">
        <div style="position:absolute;left:0;top:0;height:100%;width:${czW}%;background:rgba(139,144,168,.3);border-radius:5px"></div>
        ${hasData2?`<div style="position:absolute;left:0;top:0;height:100%;width:${myW}%;background:${g.color};border-radius:5px;opacity:.85"></div>`:''}
      </div>
      <div style="display:flex;justify-content:space-between;font-size:.7rem">
        <span style="color:${hasData2?color:'var(--text3)'};font-weight:${hasData2?'700':'400'}">${hasData2?fmtB(myAmt):'–'}</span>
        <span style="color:var(--text2)">${fmtB(czAmt)} ČR</span>
      </div>
    </div>`;
  });

  html += `</div></div>
    <div style="font-size:.7rem;color:var(--text2);text-align:center;padding:8px 0">
      Zdroj: ČSÚ SRÚ 2024 · OECD ekvivalent ${householdSize.toFixed(2).replace('.',',')} · <span style="cursor:pointer;color:var(--bank)" onclick="showPage('nastaveni',null)">upravit složení domácnosti</span>
    </div>
  </div>`;
  return html;
}

function buildTrendTab(coicopMonthly, coicopGroups, last6Months) {
  const CZ_SHORT = ['Led','Úno','Bře','Dub','Kvě','Čvn','Čvc','Srp','Zář','Říj','Lis','Pro'];

  // Celkové výdaje per měsíc (všechny COICOP skupiny)
  const monthTotals = {};
  last6Months.forEach(m => { monthTotals[m] = 0; });
  Object.values(coicopMonthly).forEach(months => {
    Object.entries(months).forEach(([m, v]) => {
      if(monthTotals[m] !== undefined) monthTotals[m] += v;
    });
  });

  const hasAnyData = Object.values(monthTotals).some(v => v > 0);

  if(!hasAnyData) return `<div id="utab-trend-content" style="display:none">
    <div class="card"><div class="card-body"><div class="empty">
      <div class="ei">📈</div>
      <div class="et">Zatím málo dat</div>
      <div style="font-size:.76rem;color:var(--text2);margin-top:8px">Trend se zobrazí po zadání výdajů za alespoň 2 měsíce.</div>
    </div></div></div></div>`;

  const maxTotal = Math.max(...Object.values(monthTotals), 1);
  const monthLabels = last6Months.map(m => {
    const [y, mo] = m.split('-');
    return CZ_SHORT[parseInt(mo)-1] + ' ' + y.slice(2);
  });

  // Celkový trend – sloupcový graf
  let totalBars = last6Months.map((m, i) => {
    const val = monthTotals[m] || 0;
    const pct = Math.round(val / maxTotal * 100);
    const prev = i > 0 ? (monthTotals[last6Months[i-1]] || 0) : val;
    const diff = val - prev;
    const color = i === 0 ? 'var(--bank)' : diff > 0 ? 'var(--expense)' : diff < 0 ? 'var(--income)' : 'var(--bank)';
    return `<div style="display:flex;flex-direction:column;align-items:center;flex:1;gap:4px">
      <div style="font-size:.68rem;color:var(--text2);font-weight:600">${val > 0 ? fmt(Math.round(czkToBase(val)/1000))+'k' : '–'}</div>
      <div style="width:100%;display:flex;align-items:flex-end;height:60px">
        <div style="width:100%;height:${Math.max(pct,2)}%;background:${color};border-radius:4px 4px 0 0;min-height:${val>0?'4px':'0'};transition:height .3s"></div>
      </div>
      <div style="font-size:.66rem;color:var(--text2);text-align:center;white-space:nowrap">${monthLabels[i]}</div>
      ${i > 0 && diff !== 0 ? `<div style="font-size:.62rem;color:${diff>0?'var(--expense)':'var(--income)'}">${diff>0?'↑':'↓'}${Math.abs(Math.round(diff/1000))}k</div>` : '<div style="font-size:.62rem">　</div>'}
    </div>`;
  }).join('');

  // Top skupiny s trendem
  const groupTrends = coicopGroups.map(g => {
    const months = coicopMonthly[g.id] || {};
    const vals = last6Months.map(m => months[m] || 0);
    const hasData = vals.some(v => v > 0);
    if(!hasData) return null;

    // Trend: porovnej první a poslední měsíc s daty
    const nonZero = vals.filter(v => v > 0);
    const first = nonZero[0] || 0;
    const last  = nonZero[nonZero.length-1] || 0;
    const trendPct = first > 0 ? Math.round((last-first)/first*100) : 0;
    const avg = Math.round(vals.reduce((a,b)=>a+b,0) / Math.max(nonZero.length,1));
    const maxVal = Math.max(...vals, 1);

    return {g, vals, trendPct, avg, maxVal, first, last};
  }).filter(Boolean).sort((a,b) => b.avg - a.avg);

  const groupRows = groupTrends.map(({g, vals, trendPct, avg}) => {
    const maxV = Math.max(...vals, 1);
    const miniBar = vals.map((v, i) => {
      const h = Math.round(v/maxV*32);
      return `<div style="width:10px;height:${Math.max(h,v>0?2:0)}px;background:${g.color};border-radius:2px 2px 0 0;align-self:flex-end;opacity:${0.4 + (i/5)*0.6}"></div>`;
    }).join('');

    const trendColor = trendPct > 5 ? 'var(--expense)' : trendPct < -5 ? 'var(--income)' : 'var(--text2)';
    const trendLabel = trendPct > 5 ? `↑ ${trendPct}%` : trendPct < -5 ? `↓ ${Math.abs(trendPct)}%` : '→ stabilní';

    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:${g.color};flex-shrink:0;font-size:.68rem;font-weight:800;color:#0a0c12">${g.id}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:.8rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.name}</div>
        <div style="font-size:.7rem;color:var(--text2)">ø ${_cNum(avg)} ${curSym()}/měs</div>
      </div>
      <div style="display:flex;align-items:flex-end;gap:2px;height:32px;flex-shrink:0">${miniBar}</div>
      <div style="font-size:.76rem;font-weight:700;color:${trendColor};min-width:56px;text-align:right">${trendLabel}</div>
    </div>`;
  }).join('');

  return `<div id="utab-trend-content" style="display:none">
    <!-- Celkový vývoj -->
    <div class="card" style="margin-bottom:14px">
      <div class="card-header"><span class="card-title">📊 Celkové výdaje – posledních 6 měsíců</span></div>
      <div class="card-body">
        <div style="display:flex;gap:4px;align-items:flex-end;margin-bottom:4px">${totalBars}</div>
      </div>
    </div>

    <!-- Trend per kategorie -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">📈 Trend dle skupin COICOP</span>
        <span style="font-size:.72rem;color:var(--text2)">${monthLabels[0]} → ${monthLabels[5]}</span>
      </div>
      <div class="card-body" style="padding:4px 14px">
        <div style="display:flex;justify-content:flex-end;gap:16px;font-size:.68rem;color:var(--text2);margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--border)">
          ${monthLabels.map(l=>`<div style="width:10px;text-align:center;font-size:.6rem">${l.slice(0,3)}</div>`).join('')}
        </div>
        ${groupRows || '<div style="padding:12px 0;color:var(--text2);font-size:.8rem">Zatím žádná data pro zobrazení trendu.</div>'}
      </div>
    </div>
  </div>`;
}


// ══════════════════════════════════════════════════════
//  S23 (Milan): SAMOSTATNÁ ZÁLOŽKA 💸 SLEVY
//  Karta „Ušetřeno slevami" byla utopená uprostřed Statistik. Tady má vlastní
//  místo: souhrn měsíc / rok / celkem, rozpad podle obchodů a seznam položek,
//  na kterých se ušetřilo nejvíc.
// ══════════════════════════════════════════════════════
//  v12.90 (Milan: „obchodní řetězce mi ničí statistiku slev“): AKCE Z REGÁLU – cena na účtence bez
//  slevového řádku, ale aspoň o 15 % pod běžnou cenou téže položky (cenaAkce v helpers.js).
//  Položky se seskupí jako ve Zdražování (normName + velikost balení). Vrací body akcí s odhadem úspory.
function rcptAkceRegal(receipts) {
  if (typeof cenaAkce !== 'function') return [];
  const sk = {};
  (receipts || []).forEach(r => {
    if (!r || !r.date) return;
    const ts = Date.parse(String(r.date).slice(0, 10) + 'T12:00:00'); if (!isFinite(ts)) return;
    (r.items || []).forEach(it => {
      if (!it || !(parseFloat(it.price) > 0) || (typeof rpIsGenericName === 'function' && rpIsGenericName(it.name)) || (typeof rpJeZaloha === 'function' && rpJeZaloha(it.name))) return;
      const k0 = typeof normName === 'function' ? normName(it.name) : String(it.name || '').toLowerCase();
      if (!k0 || k0.length < 3) return;
      const g = typeof gramazNaKgL === 'function' ? gramazNaKgL(it) : null;
      const k = k0 + '|' + (it.unit === 'kg' || it.unit === 'l' ? it.unit : (g && g.value ? Math.round(g.value * 1000) : ''));
      (sk[k] = sk[k] || []).push({ ts, cena: parseFloat(it.price), qty: parseFloat(it.qty) || 1, sleva: (parseFloat(it.discount) || 0) > 0,
        store: r.store || '', date: String(r.date).slice(0, 10), nazev: it.nazev || it.name || '' });
    });
  });
  const out = [];
  Object.values(sk).forEach(l => cenaAkce(l).forEach(x => { if (x.akce === 'regal') out.push(Object.assign(x, { usetreno: Math.round((x.bezna - x.cena) * x.qty * 100) / 100 })); }));
  return out;
}
//  Karta v 💸 Slevy: odhad zvlášť od slev na účtence (ty jsou jisté).
function rcptAkceRegalHTML(receipts, now) {
  const A = rcptAkceRegal(receipts);
  const nm = now.getMonth(), ny = now.getFullYear();
  let mes = 0, rok = 0, vse = 0; const po = {};
  A.forEach(x => {
    const d = new Date(x.ts); vse += x.usetreno;
    if (d.getFullYear() === ny && d.getMonth() <= nm) { rok += x.usetreno; if (d.getMonth() === nm) mes += x.usetreno; }
    const st = typeof normalizeStoreName === 'function' ? normalizeStoreName(x.store) : x.store;
    (po[st] = po[st] || { store: st || 'Neznámý', sv: 0, n: 0 }); po[st].sv += x.usetreno; po[st].n++;
  });
  const kc = v => (typeof fmtB === 'function' ? fmtB(Math.round(v)) : Math.round(v) + ' Kč');
  const top = A.slice().sort((a, b) => b.usetreno - a.usetreno).slice(0, 5);
  const tel = !A.length
    ? `<div style="font-size:.78rem;color:#c9cede;line-height:1.6">Zatím žádná. Akci z regálu appka pozná, když stejnou položku koupíš aspoň třikrát a jednou je o 15 % levnější a pak se cena vrátí.</div>`
    : `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px">
        ${[['tento měsíc', mes], ['letos', rok], ['celkem', vse]].map(([l, v]) => `<div style="background:var(--surface2);border-radius:10px;padding:10px;text-align:center;border:1px solid var(--border);min-width:0"><div style="font-weight:800;color:#fbbf24">≈ ${kc(v)}</div><div style="font-size:.66rem;color:#a8aec8">${l}</div></div>`).join('')}
      </div>
      <div style="font-size:.72rem;font-weight:700;color:#c9cede;margin-bottom:4px">Největší akce</div>
      ${top.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:.74rem;padding:4px 0;border-top:1px solid var(--border)"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(x.nazev)} <span style="color:#a8aec8">· ${escHtml(x.store)} ${x.date.split('-').reverse().slice(0, 2).join('. ')}.</span></span><span style="white-space:nowrap"><b>${fmtP(x.cena)}</b> <span style="color:#a8aec8">místo ${fmtP(x.bezna)} Kč</span></span></div>`).join('')}
      <div style="font-size:.72rem;color:#c9cede;margin-top:8px">${Object.values(po).sort((a, b) => b.sv - a.sv).slice(0, 4).map(o => `${escHtml(o.store)} ≈ ${kc(o.sv)} (${o.n}×)`).join(' · ')}</div>`;
  return `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🏷️ Akce z regálu <span style="font-size:.7rem;color:#a8aec8;font-weight:500">odhad</span></span></div><div class="card-body">
    ${tel}
    <div style="font-size:.66rem;color:#8b93ad;margin-top:8px;line-height:1.5">Akční cena z regálu se na účtence často tiskne jako běžná, bez řádku „sleva“. Appka ji pozná podle ceny aspoň o 15 % pod běžnou cenou téže položky, která se pak vrátí. Úspora = (běžná − zaplacená cena) × počet. Je to odhad, proto zvlášť od slev na účtence nahoře.</div>
  </div></div>`;
}
function buildDiscountsTab(receipts){
  receipts = receipts || [];
  let html = '<div id="utab-discounts-content" style="display:none">';
    //  v12.11 (Milan: „Trend a Slevy taky zobrazit od vybraného měsíce“): „měsíc“ = vybraný měsíc nahoře,
    //  „rok“ = leden až vybraný měsíc téhož roku, sloupce = 6 měsíců končících vybraným (dřív od dneška).
    const now = (typeof S !== 'undefined' && S.curYear != null) ? new Date(S.curYear, S.curMonth, 15) : new Date();
    let savMonth=0, savYear=0, savTotal=0;
    let snMonth=0, snYear=0, snTotal=0;   // v12.98 (TODO-409): z toho 🎟️ kupóny a slevy na celý nákup
    const byMonth = {};
    //  S23 (Milan): „MÁME SLEDOVAT, KOLIK A KDE JSME UŠETŘILI – NIKDE TO NEVIDÍM."
    //  Karta existovala, ale při nule se mlčky schovala – a nula tam byla právě
    //  proto, že analyzér slevu přehlédl. Dvě chyby se navzájem kryly (SKILL 47).
    //  Nově je vidět vždy a přibyl rozpad PODLE OBCHODŮ.
    const byStore = {};
    const _stKey = x => String(x||'Neznámý').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    receipts.forEach(rr=>{
      const sk = _stKey(rr.store);
      if(!byStore[sk]) byStore[sk] = {store: rr.store||'Neznámý', sv:0, spent:0, n:0, nSlev:0, polozek:0};
      byStore[sk].spent += (parseFloat(rr.total)||0); byStore[sk].n++;
      const sv = receiptSavings(rr);
      if(sv>0){ byStore[sk].sv += sv; byStore[sk].nSlev++;
        byStore[sk].polozek += (rr.items||[]).filter(it=>(parseFloat(it&&it.discount)||0)>0).length; }
      if(sv<=0 || !rr.date) return;
      const d = new Date(rr.date+'T12:00:00');
      savTotal += sv;
      const sn = typeof receiptSlevaNakup==='function' ? receiptSlevaNakup(rr) : 0;
      if(sn>0){ snTotal += sn; if(d.getFullYear()===now.getFullYear() && d.getMonth()<=now.getMonth()){ snYear+=sn; if(d.getMonth()===now.getMonth()) snMonth+=sn; } }
      if(d.getFullYear()===now.getFullYear() && d.getMonth()<=now.getMonth()){ savYear+=sv; if(d.getMonth()===now.getMonth()) savMonth+=sv; }
      const mk = d.getMonth()+'-'+d.getFullYear();
      byMonth[mk]=(byMonth[mk]||0)+sv;
    });
    if(savTotal<=0){
      html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">💸 Ušetřeno slevami</span></div><div class="card-body">'
        + '<div style="font-size:.78rem;color:#c9cede;line-height:1.6">Zatím <b>0 Kč</b> — na žádné z ' + receipts.length + ' účtenek není zaznamenaná sleva.</div>'
        + '<div style="font-size:.72rem;color:#a8aec8;line-height:1.6;margin-top:6px">Slevu appka čte ze záporných řádků na účtence („Tvoje cena s Kaufland Card", „Sleva věrnosti"…). '
        + 'Když ji analyzér přehlédne, ukáže se u účtenky žluté upozornění, že součet položek přesahuje částku — tam jde rozdíl <b>jedním klikem přiřadit jako slevu</b> k položce a započítá se sem.</div>'
        + '</div></div>';
    } else {
      const bars=[];
      for(let i2=5;i2>=0;i2--){
        let m=now.getMonth()-i2, y=now.getFullYear(); while(m<0){m+=12;y--;}
        bars.push({label:(m+1)+'/'+String(y).slice(2), v:Math.round(byMonth[m+'-'+y]||0)});
      }
      const maxB=Math.max(...bars.map(b=>b.v),1);
      html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">💸 Ušetřeno slevami</span></div><div class="card-body">'
        + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px">'
        +   '<div class="stat-card-h" style="background:var(--surface2);border-radius:10px;padding:11px;text-align:center;border:1px solid var(--border);min-width:0"><div class="stat-value-h" style="color:var(--income)">'+_cNum(savMonth)+'</div><div class="stat-label-h">'+['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'][now.getMonth()]+' '+now.getFullYear()+' ('+curSym()+')</div></div>'
        +   '<div class="stat-card-h" style="background:var(--surface2);border-radius:10px;padding:11px;text-align:center;border:1px solid var(--border);min-width:0"><div class="stat-value-h" style="color:var(--income)">'+_cNum(savYear)+'</div><div class="stat-label-h">rok '+now.getFullYear()+' do '+(now.getMonth()+1)+'. měsíce ('+curSym()+')</div></div>'
        +   '<div class="stat-card-h" style="background:var(--surface2);border-radius:10px;padding:11px;text-align:center;border:1px solid var(--border);min-width:0"><div class="stat-value-h" style="color:var(--income)">'+_cNum(savTotal)+'</div><div class="stat-label-h">celkem ('+curSym()+')</div></div>'
        + '</div>'
        + (snTotal>0 ? '<div style="font-size:.74rem;color:#c9cede;margin:-4px 0 12px;line-height:1.5">🎟️ z toho <b>Kupóny a slevy na nákup</b>: '+_cNum(snMonth)+' tento měsíc · '+_cNum(snYear)+' letos · '+_cNum(snTotal)+' celkem <span style="color:#8b93ad">(ceny položek je nesnižují)</span></div>' : '')
        + '<div style="display:flex;align-items:flex-end;gap:6px;height:58px">'
        +   bars.map(b=>'<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0">'
              + '<div style="font-size:.6rem;color:var(--income);font-weight:700">'+(b.v?_cNum(b.v):'')+'</div>'
              + '<div style="width:100%;max-width:34px;height:'+Math.max(3,Math.round(b.v/maxB*30))+'px;background:linear-gradient(180deg,#4ade80,#22c55e);border-radius:4px 4px 0 0;opacity:'+(b.v?'1':'.25')+'"></div>'
              + '<div style="font-size:.6rem;color:#a8aec8">'+b.label+'</div>'
            + '</div>').join('')
        + '</div>'
        + (()=>{
            const rows = Object.values(byStore).filter(x=>x.sv>0).sort((a,b)=>b.sv-a.sv);
            if(!rows.length) return '';
            const th = 'padding:6px 8px;font-size:.64rem;color:#a8aec8;text-transform:uppercase;letter-spacing:.04em;font-weight:700';
            const td = 'padding:7px 8px;font-size:.76rem;border-top:1px solid var(--border)';
            return '<div style="margin-top:14px;font-size:.72rem;font-weight:700;color:#c9cede">🏪 Kde jsi ušetřil</div>'
              + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;margin-top:4px"><thead><tr>'
              + '<th style="'+th+';text-align:left">Obchod</th><th style="'+th+';text-align:right">Ušetřeno</th>'
              + '<th style="'+th+';text-align:right">% z plné ceny</th><th style="'+th+';text-align:right">Položek ve slevě</th>'
              + '<th style="'+th+';text-align:right">Účtenek</th></tr></thead><tbody>'
              + rows.map(x=>{
                  const plna = x.spent + x.sv;
                  const pct = plna>0 ? (x.sv/plna*100) : 0;
                  return '<tr><td style="'+td+';color:#e8eaf2">'+x.store+'</td>'
                    + '<td style="'+td+';text-align:right;color:var(--income);font-weight:700">'+_cNum(x.sv)+'</td>'
                    + '<td style="'+td+';text-align:right;color:#c9cede">'+pct.toFixed(1).replace('.',',')+' %</td>'
                    + '<td style="'+td+';text-align:right;color:#c9cede">'+x.polozek+'</td>'
                    + '<td style="'+td+';text-align:right;color:#a8aec8">'+x.nSlev+' z '+x.n+'</td></tr>';
                }).join('')
              + '</tbody></table></div>'
              + '<div style="font-size:.66rem;color:#8b93ad;margin-top:6px;line-height:1.5">% z plné ceny = sleva ÷ (zaplaceno + sleva) za všechny účtenky z obchodu.</div>';
          })()
        + '</div></div>';
    }
  
  try { html += rcptAkceRegalHTML(receipts, (typeof S !== 'undefined' && S.curYear != null) ? new Date(S.curYear, S.curMonth, 15) : new Date()); } catch (e) { console.error('[akce z regálu]', e); }   // v12.90
  //  Položky se slevou – kde to bylo znát nejvíc.
  const pol = [];
  receipts.forEach(rr => (rr.items||[]).forEach(it => {
    const d = parseFloat(it && it.discount) || 0;
    if(d > 0) pol.push({ name: it.name||'—', d, zaplaceno: lineAmt(it), store: rr.store||'', date: rr.date||'', rucne: !!it._discountManual });
  }));
  if(pol.length){
    pol.sort((x,y) => (y.date||'').localeCompare(x.date||'') || y.d - x.d);
    html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🏷️ Položky ve slevě</span>'
      + '<span style="font-size:.68rem;color:#a8aec8">' + pol.length + ' položek</span></div><div class="card-body" style="padding:6px 14px">'
      + pol.slice(0,40).map(p => {
          const plna = p.zaplaceno + p.d, pct = plna>0 ? Math.round(p.d/plna*100) : 0;
          return '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);min-width:0">'
            + '<div style="flex:1;min-width:0"><div style="font-size:.8rem;font-weight:600;color:#e8eaf2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(p.name) + '</div>'
            + '<div style="font-size:.68rem;color:#a8aec8">' + escHtml(p.store) + (p.date?' · '+p.date:'') + (p.rucne?' · doplněno ručně':'') + '</div></div>'
            + '<div style="text-align:right;flex-shrink:0;white-space:nowrap"><div style="font-size:.82rem;font-weight:700;color:var(--income)">−' + _cNum(p.d) + '</div>'
            + '<div style="font-size:.66rem;color:#a8aec8">−' + pct + ' % · zaplaceno ' + _cNum(p.zaplaceno) + '</div></div></div>';
        }).join('')
      + (pol.length>40 ? '<div style="font-size:.7rem;color:#a8aec8;padding:8px 0">… a dalších ' + (pol.length-40) + '</div>' : '')
      + '</div></div>';
  }
  return html + '</div>';
}

// ══════════════════════════════════════════════════════
//  S23 (TODO-304): ARCHIV DOKLADŮ
//  cesta: Analýza účtenek → 📎 Doklady
//  Seznam uschovaných fotek s náhledem, poznámkou a záruční lhůtou.
//  Milanův původní záměr: „hlídat stáří spotřebičů" – proto se u dokladu
//  nastavuje záruka a archiv upozorní, když se blíží konec.
// ══════════════════════════════════════════════════════
const DOKLAD_VAROVANI_DNI = 60;   // odkdy se hlásí „záruka brzy končí"

//  Konec záruky = datum účtenky + N měsíců. Vrací i stav pro barvu a řazení.
function dokladZaruka(rec, dnes) {
  const ted = dnes || Date.now();
  const mes = parseInt(rec && rec.warrantyMonths, 10);
  //  v12.80 (Milan: „přidej k zárukám možnost zapsat konkrétní datum“): rec.warrantyDo = 'YYYY-MM-DD' má přednost.
  const doDatum = rec && /^\d{4}-\d{2}-\d{2}$/.test(String(rec.warrantyDo || '')) ? String(rec.warrantyDo) : '';
  if (!doDatum && (!mes || !rec.date)) return { stav: 'bez', text: 'bez záruky' };
  const d = doDatum ? new Date(doDatum + 'T00:00:00') : new Date(rec.date);
  if (isNaN(d)) return { stav: 'bez', text: 'bez záruky' };
  if (!doDatum) d.setMonth(d.getMonth() + mes);
  //  Počítáme celé DNY mezi daty, ne hodiny – jinak záruka končící zítra
  //  hlásí „za 2 dny" (dnes 00:00 vs zítra 23:59).
  d.setHours(0, 0, 0, 0);
  const dnes0 = new Date(ted); dnes0.setHours(0, 0, 0, 0);
  const dni = Math.round((d - dnes0) / 86400000);
  const datum = d.toLocaleDateString('cs-CZ');
  if (dni < 0) return { stav: 'propadla', dni, datum, mes, text: `záruka skončila ${datum}` };
  if (dni <= DOKLAD_VAROVANI_DNI) return { stav: 'konci', dni, datum, mes, text: `záruka končí za ${dni} ${dni === 1 ? 'den' : dni <= 4 ? 'dny' : 'dní'} (${datum})` };
  return { stav: 'plati', dni, datum, mes, text: `záruka do ${datum}` };
}

//  Doklady seřazené tak, aby nahoře bylo, co hoří.
function dokladySeznam(receipts, dnes) {
  const RADA = { konci: 0, plati: 1, bez: 2, propadla: 3 };
  //  S26 (v11.74): index vždy do S.receipts – Doklady dostávají seznam BEZ duplikátů, a pozice
  //  v něm by u duplicit otevřela / smazala jiný doklad (stejná chyba jako v Historii, v11.70)
  const _R = (typeof S !== 'undefined' && S.receipts) || [];
  return (receipts || [])
    .map((r, i) => { const j = _R.indexOf(r); return { r, i: j >= 0 ? j : i, z: dokladZaruka(r, dnes) }; })
    .filter(x => x.r && x.r.photoKey)
    .sort((a, b) => (RADA[a.z.stav] - RADA[b.z.stav])
      || (a.z.stav === 'konci' ? a.z.dni - b.z.dni : String(b.r.date || '').localeCompare(String(a.r.date || ''))));
}

//  S25 (TODO-309, Milan): upozornění na Dashboardu, že doklad má záruku ke konci (≤ 60 dní).
//  Dřív to bylo vidět jen v Analýza účtenek → 📎 Doklady, kam se člověk musel podívat sám.
//  Prošlá záruka se nehlásí (už se nedá nic dělat), jen ta, která ještě běží.
function dokladyUpozorneniHTML(receipts, dnes) {
  const konci = dokladySeznam(receipts, dnes).filter(x => x.z.stav === 'konci');
  if (!konci.length) return '';
  const nazev = x => escHtml(x.r.photoNote || x.r.store || 'doklad');
  const kdy = d => d === 0 ? 'dnes' : d === 1 ? 'zítra' : 'za ' + d + ' ' + (d <= 4 ? 'dny' : 'dní');
  const prvni = konci[0];
  const text = konci.length === 1
    ? `<strong>${nazev(prvni)}</strong> – záruka končí ${kdy(prvni.z.dni)} (${escHtml(prvni.z.datum)}). Pokud něco nefunguje, reklamuj ještě teď.`
    : `<strong>${konci.length} ${konci.length < 5 ? 'doklady' : 'dokladů'}</strong> ${konci.length < 5 ? 'mají' : 'má'} záruku ke konci: ${konci.slice(0, 3).map(x => `${nazev(x)} (${kdy(x.z.dni)})`).join(', ')}${konci.length > 3 ? ' a další' : ''}.`;
  return `<div class="insight-item warn" style="margin-bottom:10px;cursor:pointer" onclick="dokladyOtevriZDashboardu()" title="Otevřít Doklady">
    <div class="insight-icon">🛡️</div><div class="insight-text">${text} <span style="color:#60a5fa;white-space:nowrap">Otevřít doklady ›</span></div></div>`;
}
function dokladyOtevriZDashboardu() {
  if (typeof showPage === 'function') showPage('uctenky');
  if (typeof _activeUctenkyTab !== 'undefined') _activeUctenkyTab = 'doklady';
  setTimeout(() => { const b = document.getElementById('utab-doklady'); if (b) switchUctenkyTab('doklady', b); }, 60);
}
window.dokladyUpozorneniHTML = dokladyUpozorneniHTML;
window.dokladyOtevriZDashboardu = dokladyOtevriZDashboardu;

function buildDokladyTab(receipts) {
  const list = dokladySeznam(receipts);
  let html = '<div id="utab-doklady-content" style="display:none">';
  if (!list.length) {
    html += `<div class="card"><div class="card-body"><div class="empty">
      <div class="ei">📎</div><div class="et">Zatím žádný uschovaný doklad</div>
      <div style="font-size:.78rem;color:var(--text2);margin-top:8px;line-height:1.55">
        Po naskenování účtenky dej v editoru <b>📌 Uschovat fotku účtenky</b>, nebo zapni <b>uschovávat automaticky</b>.
        Ke starší účtence přidáš fotku v <b>Historii</b> (tužka) → <b>📌 Přidat fotku dokladu</b>.
        Hodí se u spotřebičů a nábytku – k dokladu si pak nastavíš záruku a appka ti řekne, než skončí.
      </div></div></div></div><div class="dokPocitadlo" style="margin-top:10px"></div>${dokladySirotciBlok()}`;
    return html + '</div>';
  }
  const konci = list.filter(x => x.z.stav === 'konci');
  const bajtu = list.reduce((a, x) => a + (x.r.photoBytes || 0), 0);
  if (konci.length) {
    html += `<div class="card" style="margin-bottom:12px;border-left:3px solid var(--debt)"><div class="card-body" style="padding:11px 14px;font-size:.82rem;color:#e8eaf2">
      ⏰ <b>${konci.length}</b> ${konci.length === 1 ? 'doklad má' : 'dokladů má'} záruku ke konci: ${konci.slice(0, 3).map(x => escHtml(x.r.store || 'účtenka') + ' (' + x.z.dni + ' dní)').join(', ')}</div></div>`;
  }
  html += `<div class="card"><div class="card-header"><span class="card-title">📎 Uschované doklady</span>
      <span style="font-size:.68rem;color:#a8aec8">${list.length} ${list.length === 1 ? 'doklad' : list.length < 5 ? 'doklady' : 'dokladů'} · ${Math.round(bajtu / 1024)} kB</span></div>
    <div class="dokPocitadlo" style="padding:0 14px"></div>
    ${dokladyFiltrHTML(list)}
    <div class="card-body" id="dokSeznam" style="padding:6px 14px">`;
  html += list.map(x => {
    const r = x.r, z = x.z;
    const barva = z.stav === 'konci' ? 'var(--debt)' : z.stav === 'propadla' ? 'var(--text3)' : z.stav === 'plati' ? 'var(--income)' : 'var(--text3)';
    return `<div class="dok-radek" data-stav="${z.stav}" data-datum="${escHtml(r.date || '')}" data-konec="${z.dni != null ? z.dni : ''}" data-castka="${r.total || 0}" data-text="${escHtml(((r.store || '') + ' ' + (r.photoNote || '')).toLowerCase())}" style="display:flex;gap:11px;padding:11px 0;border-bottom:1px solid var(--border);align-items:flex-start">
      <div id="dok-nahled-${x.i}" data-key="${escHtml(r.photoKey)}" onclick="dokladOtevri(${x.i})"
           style="width:54px;height:54px;border-radius:9px;background:var(--surface2);flex-shrink:0;cursor:pointer;
                  display:grid;place-items:center;font-size:1.1rem;overflow:hidden">📄</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:.86rem;font-weight:600;color:#e8eaf2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(r.store || 'Účtenka')}</div>
        <div style="font-size:.72rem;color:#a8aec8">${escHtml(r.date || '')}${r.total ? ' · ' + fmtP(r.total) + ' Kč' : ''}</div>
        <div style="font-size:.72rem;color:${barva};margin-top:2px">${z.stav === 'konci' ? '⏰ ' : ''}${escHtml(z.text)}</div>
        ${r.photoNote ? `<div style="font-size:.72rem;color:#c9cede;margin-top:3px">📝 ${escHtml(r.photoNote)}</div>` : ''}
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
          <button class="btn btn-ghost btn-sm" style="font-size:.68rem" onclick="dokladOtevri(${x.i})">👁️ Otevřít</button>
          <button class="btn btn-ghost btn-sm" style="font-size:.68rem" onclick="dokladZaruku(${x.i})">🛡️ Záruka</button>
          <button class="btn btn-ghost btn-sm" style="font-size:.68rem" onclick="dokladPoznamka(${x.i})">📝 Poznámka</button>
          <button class="btn btn-ghost btn-sm" style="font-size:.68rem;color:var(--expense)" onclick="dokladSmaz(${x.i})">🗑️</button>
        </div>
      </div></div>`;
  }).join('');
  html += `<div id="dokPrazdno" style="display:none;padding:18px 0;text-align:center;font-size:.8rem;color:var(--text2)">Nic neodpovídá filtru.</div>`;
  html += `</div><div style="font-size:.66rem;color:#8b93ad;padding:0 14px 12px;line-height:1.5">
      Fotky leží mimo appku v úložišti EU, u účtenky je jen odkaz. Smazáním účtenky nebo účtu zmizí i doklad.
    </div></div>${dokladySirotciBlok()}`;
  return html + '</div>';
}

//  S26 (v11.74, Milan: „u Dokladů bych přidal filtr podle záruky / data, ať se v tom člověk vyzná“)
//  Filtr podle stavu záruky, řazení (záruka / datum nákupu / částka) a hledání v obchodě a poznámce.
//  Filtruje se přímo v zobrazeném seznamu – načtené náhledy fotek zůstanou, nic se znovu nestahuje.
let _dokFiltr = 'vse', _dokRazeni = 'zaruka';
function dokladyFiltrHTML(list) {
  const n = { vse: list.length, plati: 0, konci: 0, propadla: 0, bez: 0 };
  list.forEach(x => { n[x.z.stav] = (n[x.z.stav] || 0) + 1; });
  const chip = (k, t) => n[k] || k === 'vse' ? `<button class="tx-filt-btn dok-chip${_dokFiltr === k ? ' active' : ''}" data-f="${k}" style="font-size:.72rem" onclick="dokladyFiltr('${k}')">${t} (${n[k] || 0})</button>` : '';
  return `<div style="padding:4px 14px 2px;display:flex;flex-direction:column;gap:7px">
    <div style="display:flex;gap:5px;flex-wrap:wrap">${chip('vse', 'Vše')}${chip('plati', '🛡️ V záruce')}${chip('konci', '⏰ Končí')}${chip('propadla', '⌛ Po záruce')}${chip('bez', 'Bez záruky')}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <input id="dokHledat" class="fi" type="search" placeholder="🔎 Obchod nebo poznámka…" style="flex:1 1 150px;min-width:130px;font-size:.78rem" oninput="dokladyFiltruj()">
      <select id="dokRazeni" class="fi" style="flex:0 1 auto;font-size:.78rem" onchange="_dokRazeni=this.value;dokladyFiltruj()">
        <option value="zaruka"${_dokRazeni === 'zaruka' ? ' selected' : ''}>Podle záruky (končí nejdřív)</option>
        <option value="novy"${_dokRazeni === 'novy' ? ' selected' : ''}>Datum nákupu – nejnovější</option>
        <option value="stary"${_dokRazeni === 'stary' ? ' selected' : ''}>Datum nákupu – nejstarší</option>
        <option value="castka"${_dokRazeni === 'castka' ? ' selected' : ''}>Nejvyšší částka</option>
      </select></div></div>`;
}
function dokladyFiltr(k) { _dokFiltr = k; dokladyFiltruj(); }
function dokladyFiltruj() {
  const box = document.getElementById('dokSeznam'); if (!box) return;
  const q = ((document.getElementById('dokHledat') || {}).value || '').trim().toLowerCase();
  document.querySelectorAll('.dok-chip').forEach(b => b.classList.toggle('active', b.dataset.f === _dokFiltr));
  const rady = Array.from(box.querySelectorAll('.dok-radek'));
  const RADA = { konci: 0, plati: 1, bez: 2, propadla: 3 };
  const cislo = (el, k) => { const v = parseFloat(el.dataset[k]); return isNaN(v) ? Infinity : v; };
  rady.sort((a, b) => {
    if (_dokRazeni === 'novy') return String(b.dataset.datum).localeCompare(String(a.dataset.datum));
    if (_dokRazeni === 'stary') return String(a.dataset.datum).localeCompare(String(b.dataset.datum));
    if (_dokRazeni === 'castka') return cislo(b, 'castka') - cislo(a, 'castka');
    return (RADA[a.dataset.stav] - RADA[b.dataset.stav]) || (a.dataset.stav === 'propadla' ? cislo(b, 'konec') - cislo(a, 'konec') : cislo(a, 'konec') - cislo(b, 'konec'))
      || String(b.dataset.datum).localeCompare(String(a.dataset.datum));
  });
  let videt = 0;
  rady.forEach(el => { const ok = (_dokFiltr === 'vse' || el.dataset.stav === _dokFiltr) && (!q || (el.dataset.text || '').includes(q));
    el.style.display = ok ? 'flex' : 'none'; if (ok) videt++; box.appendChild(el); });
  const pr = document.getElementById('dokPrazdno'); if (pr) { pr.style.display = videt ? 'none' : 'block'; box.appendChild(pr); }
}
window.dokladyFiltr = dokladyFiltr; window.dokladyFiltruj = dokladyFiltruj;

//  S25 (v11.49, Milan: „jak obnovit účtenku, aby se zobrazila v uložených?“): FOTKY BEZ ÚČTENKY.
//  Do v11.47 se automaticky uschovaná fotka mohla nahrát, ale odkaz se k účtence neuložil.
//  Fotka pak ležela v úložišti, zabírala místo z 300 a v Dokladech nebyla. Tady se najde
//  (worker /archiv/list), doporučí se účtenka uložená nejblíž času nahrání a jedním klepnutím
//  se připojí – bez nového nahrávání. Nebo se smaže a uvolní místo.
function dokladySirotci(soubory, receipts) {
  const pouzite = new Set(); (receipts || []).forEach(r => rpFotky(r).forEach(k => pouzite.add(k)));
  return (soubory || []).filter(f => f && f.key && !pouzite.has(f.key)).map(f => {
    let ts = Date.parse(f.uploaded || '');
    if (!ts) { const m = /\/([0-9a-z]+)-[^/]*$/.exec(f.key); ts = m ? parseInt(m[1], 36) : 0; }
    let tip = -1, nej = Infinity;
    (receipts || []).forEach((r, i) => { if (!r || !r.addedAt) return; const d = Math.abs(r.addedAt - ts); if (d < nej && d < 30 * 60000) { nej = d; tip = i; } });
    return { key: f.key, size: f.size || 0, ts, tip };
  }).sort((a, b) => b.ts - a.ts);
}
window.dokladySirotci = dokladySirotci;
function dokladySirotciBlok() {
  return `<div style="margin-top:12px"><button class="btn btn-ghost btn-sm" style="font-size:.74rem" onclick="dokladySirotciNajdi()">🔎 Najít fotky bez účtenky</button>
    <span style="font-size:.66rem;color:#8b93ad;margin-left:6px">uschované fotky, které nejsou připojené k žádné účtence</span>
    <div id="dokSirotci" style="margin-top:8px"></div></div>`;
}
let _dokSirotci = [];
async function dokladySirotciNajdi() {
  const box = document.getElementById('dokSirotci'); if (!box) return;
  box.innerHTML = '<div style="font-size:.76rem;color:#a8aec8">⏳ Prohledávám úložiště…</div>';
  try {
    const d = await archivVolej('list', {});
    _dokSirotci = dokladySirotci(d.soubory, S.receipts || []);
    const misto = `<div style="font-size:.7rem;color:#8b93ad;margin-bottom:6px">Využito ${d.pocet} z ${d.limit} fotek (${Math.round((d.bajtu || 0) / 1024)} kB).</div>`;
    if (!_dokSirotci.length) { box.innerHTML = misto + '<div style="font-size:.76rem;color:var(--income)">✓ Žádná osiřelá fotka – všechny patří k účtenkám.</div>'; return; }
    const rec = (S.receipts || []).map((r, i) => ({ r, i })).filter(x => x.r && x.r.date).sort((a, b) => String(b.r.date).localeCompare(String(a.r.date))).slice(0, 60);
    const nazevR = r => escHtml((r.store || 'Účtenka') + ' · ' + (r.date || '') + (r.total ? ' · ' + fmtP(r.total) + ' Kč' : ''));
    box.innerHTML = misto + `<div class="card"><div class="card-body" style="padding:6px 14px">
      <div style="font-size:.78rem;font-weight:700;margin:6px 0">${_dokSirotci.length} ${_dokSirotci.length === 1 ? 'fotka bez účtenky' : _dokSirotci.length < 5 ? 'fotky bez účtenky' : 'fotek bez účtenky'}</div>
      ${_dokSirotci.map((x, j) => `<div style="display:flex;gap:11px;padding:10px 0;border-top:1px solid var(--border);align-items:flex-start">
        <div id="dok-sir-${j}" data-key="${escHtml(x.key)}" onclick="archivProhlizec(['${escHtml(x.key)}'])" style="width:54px;height:54px;border-radius:9px;background:var(--surface2);flex-shrink:0;cursor:pointer;display:grid;place-items:center;overflow:hidden">📄</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:.74rem;color:#a8aec8">nahráno ${x.ts ? new Date(x.ts).toLocaleString('cs-CZ') : '?'} · ${Math.round(x.size / 1024)} kB</div>
          ${x.tip >= 0 ? `<button class="btn btn-accent btn-sm" style="font-size:.72rem;margin-top:5px" onclick="dokladSirotekPripoj(${j},${x.tip})">📎 Připojit k ${nazevR(S.receipts[x.tip])}</button>` : ''}
          <div style="display:flex;gap:5px;margin-top:5px;flex-wrap:wrap">
            <select id="dok-sir-sel-${j}" class="fi" style="font-size:.72rem;padding:4px 6px;flex:1;min-width:150px">${rec.map(y => `<option value="${y.i}"${y.i === x.tip ? ' selected' : ''}>${nazevR(y.r)}</option>`).join('')}</select>
            <button class="btn btn-ghost btn-sm" style="font-size:.7rem" onclick="dokladSirotekPripoj(${j},+document.getElementById('dok-sir-sel-${j}').value)">Připojit</button>
            <button class="btn btn-ghost btn-sm" style="font-size:.7rem;color:var(--expense)" onclick="dokladSirotekSmaz(${j})">🗑️ Smazat</button>
          </div></div></div>`).join('')}
    </div></div>`;
    for (let j = 0; j < _dokSirotci.length; j++) {
      const b = document.getElementById('dok-sir-' + j); if (!b) continue;
      try { const blob = await archivVolej('get', { key: b.dataset.key }); b.innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="" style="width:100%;height:100%;object-fit:cover">`; } catch (e) { b.textContent = '⚠️'; }
    }
  } catch (e) { box.innerHTML = `<div style="font-size:.76rem;color:var(--expense)">⚠️ ${escHtml(e.message)}</div>`; }
}
function dokladSirotekPripoj(j, recIdx) {
  const x = _dokSirotci[j], r = (S.receipts || [])[recIdx];
  if (!x || !r) return;
  rpPripojFotky(r, { keys: [x.key], bajtu: x.size });
  save();
  if (typeof showToast === 'function') showToast('📎 Fotka připojena k účtence ' + (r.store || ''));
  if (typeof renderUctenky === 'function') renderUctenky();
}
async function dokladSirotekSmaz(j) {
  const x = _dokSirotci[j]; if (!x) return;
  if (!confirm('Smazat tuhle fotku z úložiště? Uvolní se jedno místo z limitu.')) return;
  if (await archivSmaz(x.key)) dokladySirotciNajdi(); else alert('Fotku se nepodařilo smazat, zkus to znovu.');
}
Object.assign(window, { dokladySirotciNajdi, dokladSirotekPripoj, dokladSirotekSmaz });

//  Náhledy se tahají až při otevření záložky a každý jen jednou.
//  S25 (v11.50, Milan): POČITADLO ÚLOŽIŠTĚ – skutečný počet fotek z úložiště a limit podle tarifu
//  (Free 300, Premium 1 000). Dřív tu bylo natvrdo „z 300“ a počítaly se účtenky, ne fotky.
function dokladyPocitadloHTML(d) {
  if (!d || !d.limit) return '';
  const pct = Math.min(100, Math.round(d.pocet / d.limit * 100)), barva = pct >= 90 ? 'var(--expense)' : pct >= 75 ? '#fbbf24' : 'var(--income)';
  const mb = (d.bajtu || 0) / 1048576;
  return `<div style="font-size:.72rem;color:#c9cede;margin:4px 0 10px">
    <div style="display:flex;justify-content:space-between"><span>💾 Úložiště dokladů: <b>${d.pocet}</b> z ${d.limit.toLocaleString('cs-CZ')} fotek</span><span style="color:#a8aec8">${mb < 1 ? Math.round(mb * 1024) + ' kB' : mb.toFixed(1).replace('.', ',') + ' MB'} · zbývá ${Math.max(0, d.limit - d.pocet).toLocaleString('cs-CZ')}</span></div>
    <div style="height:6px;border-radius:3px;background:var(--border);overflow:hidden;margin-top:4px"><div style="width:${pct}%;height:100%;background:${barva}"></div></div>
    ${pct >= 75 && d.limit < 1000 ? '<div style="font-size:.66rem;color:#fbbf24;margin-top:3px">S Premium máš místo na 1 000 fotek.</div>' : ''}</div>`;
}
async function dokladyPocitadlo() {
  const boxy = document.querySelectorAll('.dokPocitadlo'); if (!boxy.length || !window._currentUser) return;
  try { const d = await archivVolej('list', { jenPocet: true }); boxy.forEach(b => { b.innerHTML = dokladyPocitadloHTML(d); }); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:dokladyPocitadlo');}
}
window.dokladyPocitadloHTML = dokladyPocitadloHTML;

async function dokladyNactiNahledy() {
  const boxy = document.querySelectorAll('[id^="dok-nahled-"]');
  for (const b of boxy) {
    if (b.dataset.nacteno) continue;
    b.dataset.nacteno = '1';
    try {
      const blob = await archivVolej('get', { key: b.dataset.key });
      const url = URL.createObjectURL(blob);
      b.innerHTML = `<img src="${url}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    } catch (e) { b.textContent = '⚠️'; b.title = 'Náhled se nepodařilo načíst: ' + e.message; }
  }
}
window.dokladyNactiNahledy = dokladyNactiNahledy;

function _dokRec(i) { return (S.receipts || [])[i]; }

async function dokladOtevri(i) {
  const r = _dokRec(i); if (!r || !r.photoKey) return;
  archivProhlizec(rpFotky(r));   // S25: všechny fotky dokladu
}
window.dokladOtevri = dokladOtevri;

//  v12.80: počet měsíců NEBO konkrétní datum konce záruky (31.1.2027, 31. 1. 2027, 2027-01-31).
function dokladZarukaVstup(v) {
  const t = String(v == null ? '' : v).trim();
  if (!t) return null;
  if (/^\d{1,3}$/.test(t)) { const m = parseInt(t, 10); return m >= 0 && m <= 240 ? { mes: m } : null; }
  let y, mo, d, x;
  if ((x = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +x[1]; mo = +x[2]; d = +x[3]; }
  else if ((x = t.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/))) { d = +x[1]; mo = +x[2]; y = +x[3]; }
  else return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || y < 2000 || y > 2100) return null;
  return { do: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}
function dokladZaruku(i) {
  const r = _dokRec(i); if (!r) return;
  const nyni = r.warrantyDo ? String(r.warrantyDo).split('-').reverse().map(Number).join('.') : r.warrantyMonths ? String(r.warrantyMonths) : '';
  const v = prompt('Záruka – zadej počet měsíců NEBO datum konce záruky\n• 24 = běžná záruka (počítá se od data účtenky ' + (r.date || '–') + ')\n• 31.1.2027 = záruka do konkrétního dne\n• 0 = bez záruky', nyni || '24');
  if (v === null) return;
  const z = dokladZarukaVstup(v);
  if (!z) { alert('Zadej počet měsíců (0–240) nebo datum, např. 31.1.2027.'); return; }
  if (z.do) { r.warrantyDo = z.do; delete r.warrantyMonths; }
  else if (z.mes === 0) { delete r.warrantyMonths; delete r.warrantyDo; }
  else { r.warrantyMonths = z.mes; delete r.warrantyDo; }
  save(); renderUctenky();
  if (typeof showToast === 'function') showToast(z.do ? `🛡️ Záruka do ${v.trim()}` : z.mes ? '🛡️ Záruka nastavena' : 'Záruka zrušena');
}
window.dokladZaruku = dokladZaruku;

function dokladPoznamka(i) {
  const r = _dokRec(i); if (!r) return;
  const v = prompt('Poznámka k dokladu (co to je, kde leží…)', r.photoNote || '');
  if (v === null) return;
  const t = v.trim();
  if (t) r.photoNote = t.slice(0, 120); else delete r.photoNote;
  save(); renderUctenky();
}
window.dokladPoznamka = dokladPoznamka;

async function dokladSmaz(i) {
  const r = _dokRec(i); if (!r || !r.photoKey) return;
  if (!confirm('Odstranit uschovaný doklad? Účtenka zůstane.')) return;
  await archivSmazVse(r);   // S25: všechny fotky
  save(); renderUctenky();
  if (typeof showToast === 'function') showToast('Doklad odstraněn');
}
window.dokladSmaz = dokladSmaz;

// ══════════════════════════════════════════════════════
//  S24 (v11.19, T4 krok 1, Milan): ZDRAŽOVÁNÍ A SHRINKFLACE PŘES TAXONOMII
//  cesta: Analýza účtenek → 💹 Zdražování → „🧭 Podle výrobků"
//  Dřív se cena sledovala podle zkratky z účtenky – „K EXO VLOCK" (Kaufland)
//  a „VLOCKY OVES." (Albert) byly dva výrobky s pár nákupy. Nově se položky
//  sdruží podle OBECNÉHO NÁZVU z taxonomie (ovesné vločky) a porovnává se
//  CENA ZA KG / L / KS – jde srovnat i různá balení, značky a obchody.
//  Shrinkflace napříč obchody: stejný KONKRÉTNÍ výrobek z Mapy položek
//  (různé zkratky → jeden výrobek), menší balení za stejnou cenu.
//  Položky mimo taxonomii zůstávají v původním přehledu „podle zkratek".
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
//  S26 (v11.66, Milan): GRAMÁŽ POLOŽKY – JEDEN ZDROJ PRO VŠECHNY VÝPOČTY
//  Dřív se cena za kg/l a shrinkflace počítaly jen z gramáže napsané ve ZKRATCE
//  („OREO DOUB. VAN.“ bez gramáže z výpočtů vypadlo) a každé místo si ji četlo
//  po svém. Pořadí zdrojů:
//   1) 'rucne'   – zapsal jsi ji v editoru účtenky (pole Balení)
//   2) 'obal'    – karta výrobku podle čárového kódu (Open Food Facts / komunita);
//                  stejný kód = stejné balení (GS1: jiné množství = nový kód)
//   3) 'karta'   – tvoje osobní karta položky bez kódu (Mapa položek)
//   4) 'zkratka' – z názvu na účtence, včetně multipacku „6x0,5l“
//  Vrací {m, j, kusy?, zdroj} – j: g / ml / ks / x – nebo null.
// ══════════════════════════════════════════════════════
const GRAMAZ_ZDROJ = { rucne: 'zapsal jsi', obal: 'z obalu (karta výrobku)', karta: 'z tvé karty výrobku', zkratka: 'ze zkratky na účtence' };
function _gramazOk(b) { return !!(b && b.m > 0 && isFinite(b.m) && ['g', 'ml', 'ks', 'x'].includes(b.j)); }
function gramazPolozky(it) {
  if (!it) return null;
  const s = (b, zdroj) => Object.assign({ m: b.m, j: b.j }, b.kusy ? { kusy: b.kusy } : {}, { zdroj });
  if (it.baleniZdroj === 'rucne' && _gramazOk(it.baleni)) return s(it.baleni, 'rucne');
  if (it.ean) {
    const p = (typeof eanProduktZCache === 'function') ? eanProduktZCache(it.ean) : null;
    const q = p && p.stav === 'nalezeno' && p.mnozstvi;
    if (q && q.hodnota > 0 && (q.jednotka === 'g' || q.jednotka === 'ml')) return s({ m: q.hodnota, j: q.jednotka }, 'obal');
    if (it.baleniZdroj === 'obal' && _gramazOk(it.baleni)) return s(it.baleni, 'obal');   // uloženo z karty dřív
  } else if (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.karty && typeof mapaKartaKlic === 'function' && typeof normName === 'function') {
    const k = S.uiCfg.karty[mapaKartaKlic({ klic: normName(it.name || '') })];
    const b = k && k.mnozstvi && typeof gramazZTextu === 'function' ? gramazZTextu(k.mnozstvi) : null;
    if (_gramazOk(b)) return s(b, 'karta');
  }
  //  v13.31: „0,71“ = špatně přečtené „0,7l“ (ocrObjemOprav) – balení se pozná i na starší účtence
  const zn = (typeof gramazZTextu === 'function') ? gramazZTextu(typeof ocrObjemOprav === 'function' ? ocrObjemOprav(it.name || '', it.nazevAI || it.nazev) : (it.name || '')) : null;
  if (_gramazOk(zn)) return s(zn, 'zkratka');            // multipack z názvu má přednost před starým polem
  if (_gramazOk(it.baleni)) return s(it.baleni, 'zkratka');
  return null;
}
//  Pro výpočty „za kg / za l“: {value v kg nebo l, unit, displayUnit} nebo null.
function gramazNaKgL(it) {
  const g = gramazPolozky(it); if (!g) return null;
  if (g.j === 'g') return { value: g.m / 1000, unit: 'kg', unitType: 'weight', displayUnit: 'g', zdroj: g.zdroj };
  if (g.j === 'ml') return { value: g.m / 1000, unit: 'l', unitType: 'volume', displayUnit: 'ml', zdroj: g.zdroj };
  return null;
}
Object.assign(window, { gramazPolozky, gramazNaKgL, GRAMAZ_ZDROJ });

//  Cena za jednotku jedné položky: vážené (kg/l) přímo, jinak z gramáže (gramazPolozky).
function taxJednotkovaCena(it) {
  const cena = parseFloat(it.price) || 0; if (cena <= 0) return null;
  if (it.unit === 'kg' || it.unit === 'l') return { cena, j: it.unit };
  const q = gramazPolozky(it);
  if (!q || !(q.m > 0)) return null;
  if (q.j === 'g') return { cena: cena / q.m * 1000, j: 'kg', baleni: q.m, bj: 'g', zdroj: q.zdroj };
  if (q.j === 'ml') return { cena: cena / q.m * 1000, j: 'l', baleni: q.m, bj: 'ml', zdroj: q.zdroj };
  if (q.j === 'ks') return { cena: cena / q.m, j: 'ks', baleni: q.m, bj: 'ks', zdroj: q.zdroj };
  return null;
}
window.taxJednotkovaCena = taxJednotkovaCena;
const _taxMedian = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

//  v12.06: podkategorie taxonomie, kde má smysl srovnávat podle OBECNÉHO názvu (banán = banán, rohlík = rohlík)
const TAX_OBECNE_SROVNATELNE = ['ovoce', 'zelenina', 'brambory', 'pecivo'];
//  Vývoj cen podle obecného názvu (čistá funkce).
function taxCenyVyvoj(items, D) {
  D = D || getData();
  const skup = {}; let celkem = 0, pokryto = 0;
  (items || []).forEach(it => {
    const castka = (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1);
    if (castka <= 0) return;
    celkem += castka;
    const m = (typeof rpMapaNavrh === 'function') ? rpMapaNavrh(it.name, D, it.ean) : null;
    if (!m || !m.tax) return;
    pokryto += castka;
    if (typeof rpJeZaloha === 'function' && rpJeZaloha(it.name)) return;   // v12.05: záloha za láhev není pivo
    const jc = taxJednotkovaCena(it); if (!jc) return;
    const vaz = it.unit === 'kg' || it.unit === 'l';   // S25: u kusového zboží i cena za kus
    //  v12.05 (Milan: „nelze brát pivo = pivo… nelze míchat banány a banány v čokoládě. Musíš
    //  rovnat stejné se stejným, váhu můžeš přepočítat na cenu za kg“): dřív jedna skupina na
    //  OBECNÝ název z taxonomie (Pivo, Banán). Nově:
    //   • vážené zboží (banány, jablka na kg) → obecný název, bio zvlášť – volně vážené je srovnatelné;
    //   • balené → KONKRÉTNÍ výrobek: čárový kód, výrobek z Mapy položek, jinak stejná zkratka.
    //    Různé zkratky téhož výrobku se spojí přes kód nebo Mapu položek. Cena dál za kg / l / ks.
    const _bio = /\bbio\b/i.test(it.name || '');
    const _konk = String(it.eanNazev || m.konkretni || '').trim();
    //  v12.06 (Milan: „přínos může být ve vážených věcech, pečivu a u stejného výrobku“): podle obecného
    //  názvu jen ovoce, zelenina, brambory (vážené) a pečivo (rohlík = rohlík i balený). Vážené sýry,
    //  uzeniny či maso z pultu mají každý druh jinou cenu → jako konkrétní výrobek (stejná zkratka).
    const _obecneOk = TAX_OBECNE_SROVNATELNE.includes(m.tax.podId) && (vaz || m.tax.podId === 'pecivo');
    const klic = _obecneOk ? 'v:' + m.tax.id + (_bio ? '|bio' : '')
      : it.ean ? 'e:' + it.ean : _konk ? 'k:' + ((typeof normName === 'function') ? normName(_konk) : _konk.toLowerCase())
      : 'n:' + ((typeof normName === 'function') ? normName(it.name || '') : String(it.name || '').toLowerCase());
    const _nazevBal = _konk || ((typeof nazevBezGramaze === 'function') ? nazevBezGramaze(it.name || '') : (it.name || ''));
    const g = skup[klic] || (skup[klic] = { id: m.tax.id, klic, nazev: _obecneOk ? m.tax.nazev + (_bio ? ' bio' : '') : _nazevBal, obecny: m.tax.nazev, podNazev: m.tax.podNazev, podId: m.tax.podId, oblastId: m.tax.oblastId, ikona: m.tax.ikona, vazene: vaz, nakupy: [] });
    g.nakupy.push({ datum: it.date || '', obchod: it.store || '', raw: it.name || '', cena: jc.cena, j: jc.j, cenaKs: vaz ? null : (parseFloat(it.price) || null), baleni: jc.baleni ? jc.baleni + ' ' + jc.bj : '' });
  });
  const vysl = Object.values(skup).map(g => {
    //  Jen převažující jednotka (kg × ks se nesčítá).
    const pocty = {}; g.nakupy.forEach(n => { pocty[n.j] = (pocty[n.j] || 0) + 1; });
    const j = Object.keys(pocty).sort((a, b) => pocty[b] - pocty[a])[0];
    const n = g.nakupy.filter(x => x.j === j && x.datum).sort((a, b) => a.datum.localeCompare(b.datum));
    if (n.length < 2) return null;
    const mes = {}; n.forEach(x => { (mes[x.datum.slice(0, 7)] = mes[x.datum.slice(0, 7)] || []).push(x.cena); });
    const mesice = Object.keys(mes).sort().map(k => ({ m: k, cena: _taxMedian(mes[k]) }));
    const prvni = mesice[0].cena, posledni = mesice[mesice.length - 1].cena;
    const ob = {}; n.forEach(x => { if (x.obchod) (ob[x.obchod] = ob[x.obchod] || []).push(x.cena); });
    const obchody = Object.entries(ob).map(([o, c]) => ({ obchod: o, cena: _taxMedian(c), pocet: c.length })).sort((a, b) => a.cena - b.cena);
    //  S25 (Milan): Kč/ks vedle Kč/kg – medián za první a poslední měsíc
    const mesKs = {}; n.forEach(x => { if (x.cenaKs) (mesKs[x.datum.slice(0, 7)] = mesKs[x.datum.slice(0, 7)] || []).push(x.cenaKs); });
    const kk = Object.keys(mesKs).sort();
    const prvniKs = kk.length ? _taxMedian(mesKs[kk[0]]) : null, posledniKs = kk.length ? _taxMedian(mesKs[kk[kk.length - 1]]) : null;
    return { ...g, nakupy: n, j, pocet: n.length, mesice, prvni, posledni, prvniKs, posledniKs,
      zmena: mesice.length >= 2 && prvni > 0 ? Math.round((posledni - prvni) / prvni * 100) : null,
      obchody, zkratek: new Set(n.map(x => (typeof normName === 'function') ? normName(x.raw) : x.raw)).size };
  }).filter(Boolean).sort((a, b) => (Math.abs(b.zmena || 0) - Math.abs(a.zmena || 0)) || b.pocet - a.pocet);
  return { polozky: vysl, pokryti: celkem ? Math.round(pokryto / celkem * 100) : 0 };
}
window.taxCenyVyvoj = taxCenyVyvoj;

//  Shrinkflace napříč obchody: stejný konkrétní výrobek z mapy, menší balení
//  a cena za kus skoro stejná (≤ +3 %) → skryté zdražení.
function taxShrinkflace(items, D) {
  D = D || getData();
  const sk = {};
  (items || []).forEach(it => {
    const m = (typeof rpMapaNavrh === 'function') ? rpMapaNavrh(it.name, D, it.ean) : null;
    if (!m || !m.konkretni || (typeof rpJeZaloha === 'function' && rpJeZaloha(it.name))) return;
    const jc = taxJednotkovaCena(it); if (!jc || !jc.baleni || !it.date) return;
    const k = (typeof normName === 'function') ? normName(m.konkretni) : m.konkretni.toLowerCase();
    (sk[k] = sk[k] || { nazev: m.konkretni, n: [] }).n.push({ datum: it.date, baleni: jc.baleni, bj: jc.bj, cenaKs: parseFloat(it.price) || 0, jc: jc.cena, j: jc.j, obchod: it.store || '', raw: it.name || '' });
  });
  return Object.values(sk).map(g => {
    const n = g.n.sort((a, b) => a.datum.localeCompare(b.datum));
    if (n.length < 2) return null;
    const a = n[0], b = n[n.length - 1];
    if (a.bj !== b.bj || !(b.baleni < a.baleni * 0.97)) return null;
    if (b.cenaKs > a.cenaKs * 1.03) return null;               // dražší balení = otevřené zdražení, ne shrinkflace
    return { nazev: g.nazev, pred: a, po: b, baleniZmena: Math.round((b.baleni - a.baleni) / a.baleni * 100),
      skryteZdrazeni: a.jc > 0 ? Math.round((b.jc - a.jc) / a.jc * 100) : null, zkratky: [...new Set(n.map(x => x.raw))] };
  }).filter(Boolean);
}
window.taxShrinkflace = taxShrinkflace;

function taxZdrazovaniHTML(items) {
  if (typeof taxInfo !== 'function' || (typeof taxSeznam === 'function' && !taxSeznam().length))
    return '<div class="card" style="margin-bottom:12px"><div class="card-body" style="font-size:.78rem;color:#a8aec8">🧭 Taxonomie se načítá – přehled podle výrobků se ukáže po obnovení.</div></div>';
  const D = getData();
  const v = taxCenyVyvoj(items, D), sh = taxShrinkflace(items, D);
  const fmtC = (c, j) => (c >= 100 ? Math.round(c).toLocaleString('cs-CZ') : c.toFixed(2).replace('.', ',')) + ' Kč/' + j;
  const spark = ms => { if (ms.length < 2) return ''; const mn = Math.min(...ms.map(x => x.cena)), mx = Math.max(...ms.map(x => x.cena)), r = (mx - mn) || 1;
    return `<svg viewBox="0 0 60 18" width="60" height="18" style="flex-shrink:0"><polyline fill="none" stroke="#60a5fa" stroke-width="1.6" points="${ms.map((x, i) => (i * 60 / (ms.length - 1)).toFixed(1) + ',' + (16 - (x.cena - mn) / r * 14).toFixed(1)).join(' ')}"/></svg>`; };
  const fmtKs = c => c.toFixed(2).replace('.', ',') + ' Kč/ks';
  const radky = v.polozky.slice(0, 20).map((p, pi) => {
    const nej = p.obchody.length > 1 ? p.obchody[0] : null, draz = p.obchody.length > 1 ? p.obchody[p.obchody.length - 1] : null;
    //  S25: klik = rozbalit nákupy (datum, obchod, zkratka, Kč/ks, Kč/kg) a ceny po obchodech
    const det = `<div id="taxDet${pi}" style="display:none;padding:4px 0 10px 32px">
      ${p.nakupy.slice().reverse().map(x => `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:.72rem;padding:3px 0;border-top:1px solid var(--border)">
        <span style="min-width:74px;color:#a8aec8">${escHtml(x.datum.split('-').reverse().join('. '))}</span>
        <span style="flex:1;min-width:120px;font-family:monospace;overflow-wrap:anywhere">${escHtml(x.raw)}</span>
        <span style="color:#a8aec8">${escHtml(x.obchod)}</span>
        ${x.cenaKs ? `<b style="white-space:nowrap">${fmtKs(x.cenaKs)}</b>` : ''}<span style="white-space:nowrap;color:#c9cede">${fmtC(x.cena, x.j)}</span></div>`).join('')}
      ${p.obchody.length > 1 ? `<div style="font-size:.7rem;color:#a8aec8;margin-top:5px">Medián po obchodech: ${p.obchody.map(o => escHtml(o.obchod) + ' ' + fmtC(o.cena, p.j)).join(' · ')}</div>` : ''}
    </div>`;
    return `<div onclick="var d=document.getElementById('taxDet${pi}');if(d)d.style.display=d.style.display==='none'?'block':'none'" style="cursor:pointer;display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--border)">
      ${typeof ffIkonaDlazdice === 'function' ? ffIkonaDlazdice(p, 34, 20) : `<span style="font-size:1.1rem">${escHtml(p.ikona)}</span>`}
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:.86rem;color:var(--text)">${escHtml(p.nazev.charAt(0).toLocaleUpperCase('cs') + p.nazev.slice(1))} <span style="font-weight:400;font-size:.68rem;color:#fbbf24">${escHtml(p.podNazev)}</span></div>
        ${p.prvniKs != null && p.j !== 'ks' ? `<div style="font-size:.72rem;color:#a8aec8">${fmtKs(p.prvniKs)} → <b style="color:var(--text)">${fmtKs(p.posledniKs)}</b></div>` : ''}
        <div style="font-size:.72rem;color:#a8aec8">${fmtC(p.prvni, p.j)} → <b style="color:var(--text)">${fmtC(p.posledni, p.j)}</b> · ${p.pocet} nákupů${p.zkratek > 1 ? ' · ' + p.zkratek + ' různé zkratky' : ''} <span style="color:#60a5fa">▾</span></div>
        ${nej && draz && draz.cena > nej.cena * 1.02 ? `<div style="font-size:.68rem;color:var(--income)">Nejlevněji ${escHtml(nej.obchod)} (${fmtC(nej.cena, p.j)}), o ${Math.round((1 - nej.cena / draz.cena) * 100)} % levněji než ${escHtml(draz.obchod)}</div>` : ''}
      </div>
      ${spark(p.mesice)}
      <div title="${p.zmena == null ? 'Zatím nákupy jen z 1 měsíce – změna se spočítá s dalším měsícem' : 'Změna ceny za ' + p.j + ' mezi prvním a posledním měsícem'}" style="text-align:right;min-width:52px;font-weight:800;font-size:.86rem;color:${p.zmena == null ? '#8b93ad' : p.zmena > 2 ? 'var(--expense)' : p.zmena < -2 ? 'var(--income)' : '#a8aec8'}">${p.zmena == null ? '1 měs.' : (p.zmena > 0 ? '↑' : p.zmena < 0 ? '↓' : '') + Math.abs(p.zmena) + ' %'}</div>
    </div>${det}`;
  }).join('');
  const shHTML = sh.length ? `<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.3)">
      <div style="font-weight:700;font-size:.82rem;margin-bottom:4px">📉 Shrinkflace napříč obchody</div>
      ${sh.map(x => `<div style="font-size:.76rem;padding:4px 0;line-height:1.45">${escHtml(x.nazev)}: <b>${x.pred.baleni} ${x.pred.bj} → ${x.po.baleni} ${x.po.bj}</b> (${x.baleniZmena} %) za ${x.po.cenaKs.toFixed(2).replace('.', ',')} Kč
        ${x.skryteZdrazeni != null ? `– skryté zdražení <b style="color:var(--expense)">+${x.skryteZdrazeni} %</b>` : ''}
        ${x.zkratky.length > 1 ? `<div style="font-size:.66rem;color:#8b93ad">zkratky: ${x.zkratky.map(escHtml).join(', ')}</div>` : ''}</div>`).join('')}</div>` : '';
  return `<div class="card" style="margin-bottom:12px"><div class="card-body">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
      <div style="font-weight:700;font-size:.92rem">🧭 Podle výrobků</div>
      <div style="font-size:.7rem;color:#a8aec8">taxonomie pokrývá <b style="color:${v.pokryti >= 70 ? 'var(--income)' : v.pokryti >= 40 ? '#fbbf24' : 'var(--expense)'}">${v.pokryti} %</b> útraty z účtenek</div></div>
    <div style="font-size:.72rem;color:#a8aec8;margin:4px 0 6px;line-height:1.45">Stejný výrobek z různých obchodů a pod různými zkratkami dohromady, srovnáno za kilo, litr nebo kus (u balených i cena za kus). Modrá křivka = vývoj ceny po měsících, vpravo změna mezi prvním a posledním měsícem („1 měs.“ = zatím data jen z jednoho měsíce). Klepni na výrobek pro jednotlivé nákupy. Zobrazí se výrobky aspoň se 2 nákupy, s gramáží v názvu nebo vážené, a zařazené v Mapě položek.</div>
    ${radky || '<div style="font-size:.78rem;color:#a8aec8;padding:6px 0">Zatím málo dat – potřeba aspoň 2 nákupy stejného výrobku s gramáží v názvu (nebo vážené zboží).</div>'}
    ${shHTML}
  </div></div>`;
}
window.taxZdrazovaniHTML = taxZdrazovaniHTML;

function buildPricesTab(priceChanges, allItems) {
  //  S23: řekni, co se do porovnání nedostalo a proč – ať to nevypadá, že appka položky ztratila.
  const _gs = window._rpGenericSkipped || {n:0,names:[]};
  const _genericNote = _gs.n ? '<div style="margin-bottom:12px;padding:9px 12px;border-radius:10px;background:var(--surface2);border-left:3px solid #60a5fa;font-size:.72rem;color:#a8aec8;line-height:1.55">'
    + 'ℹ️ <b style="color:#c9cede">' + _gs.n + ' položek s obecným názvem</b> (' + _gs.names.map(x=>escHtml(x)).join(', ') + ') tu není. '
    + 'Na účtence je jen oddělení, ne výrobek – nejde poznat gramáž ani cena za kilo, takže by porovnání cen lhalo. '
    + 'Do útraty se počítají dál. Když v Historii u účtenky přepíšeš název na konkrétní („Vysočina 100g"), začne se sledovat.</div>' : '';
  let html = '<div id="utab-prices-content" style="display:none">';
  //  S24 (v11.19, T4): nahoře přehled podle výrobků z taxonomie, níž původní podle zkratek.
  try { html += taxZdrazovaniHTML(allItems || []); } catch(e) { console.warn('taxZdrazovani', e); }
  html += '<div style="font-size:.72rem;color:#8b93ad;margin:4px 2px 8px">Podrobně podle zkratek z účtenek:</div>';
  html += _genericNote;
  if(!priceChanges.length) {
    html += `<div class="card"><div class="card-body"><div class="empty">
      <div class="ei">📈</div>
      <div class="et">Detektor zdražování</div>
      <div style="font-size:.76rem;color:var(--text2);margin-top:8px">
        Potřebuje stejnou položku se dvěma různými cenami/hmotnostmi na různých účtenkách.
      </div>
    </div></div></div>`;
  } else {
    // Rozdělení na kategorie
    // S17.13 (Milan): multifiltr sledovaných položek – při desítkách položek byl výpis nepřehledný
    if(!Array.isArray(window._pricePick)) window._pricePick = [];
    const _allNames = priceChanges.map(p=>p.name);
    const _pick = window._pricePick.filter(n=>_allNames.includes(n));
    const _filtered = _pick.length ? priceChanges.filter(p=>_pick.includes(p.name)) : priceChanges;

    const shrinkItems = _filtered.filter(p=>p.shrinkflation);
    const kgItems = _filtered.filter(p=>!p.shrinkflation && p.perUnitData);
    const stdItems = _filtered.filter(p=>!p.shrinkflation && !p.perUnitData);

    html += `<div style="background:var(--surface2);border-radius:10px;padding:10px 14px;margin-bottom:14px;font-size:.76rem;color:var(--text2);border:1px solid var(--border)">
      📊 Vývoj cen · <strong>${priceChanges.length} položek</strong> ·
      ${shrinkItems.length ? `<span style="color:var(--expense)">🔻 ${shrinkItems.length} shrinkflation</span> · ` : ''}
      ${kgItems.length ? `<span style="color:var(--debt)">⚖️ ${kgItems.length} sledovaných kg/l</span> · ` : ''}
      ${stdItems.length ? `<span style="color:var(--text2)">${stdItems.length} cenových změn</span>` : ''}
    </div>`;

    //  S25 (Milan): výběr sledovaných položek přímo nad kartami (dřív nahoře nad souhrnem + hledací pole)
    const _pickerHTML = `<div class="card" style="margin-bottom:12px"><div class="card-body">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <span style="font-size:.76rem;color:#c9cede;font-weight:600">🔍 Sledované položky</span>
        <select onchange="pricePickToggle(this.value);this.selectedIndex=0"
          style="flex:1;min-width:170px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:6px 9px;color:#e8eaf2;font-size:.78rem">
          <option value="">➕ Přidat položku…</option>
          ${[...priceChanges].sort((a,b)=>String(a.displayName||a.name).localeCompare(String(b.displayName||b.name),'cs'))
            .filter(p=>!_pick.includes(p.name))
            .map(p=>`<option value="${String(p.name).replace(/"/g,'&quot;')}">${String(p.displayName||p.name).slice(0,40)} (${(p.change||0)>0?'+':''}${Math.round(p.change||0)} %)</option>`).join('')}
        </select>
        ${_pick.length?`<button onclick="pricePickClear()" style="padding:5px 10px;border-radius:8px;font-size:.72rem;cursor:pointer;border:1px solid var(--border);background:transparent;color:#c9cede">✕ Zrušit vše</button>`:''}
      </div>
      <div style="font-size:.72rem;color:#a8aec8;margin-bottom:${_pick.length?'7':'0'}px">${_pick.length?`Sleduješ ${_pick.length} položek – tabulka i graf níže zobrazují jen je.`:'Bez výběru se zobrazují všechny položky a v grafu top 5 dle změny.'}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        ${_pick.map(n=>{
          const p=priceChanges.find(x=>x.name===n)||{};
          const up=(p.change||0)>0;
          return `<button onclick="pricePickToggle('${String(n).replace(/'/g,"\\'")}')" title="Odebrat ze sledování" style="padding:3px 9px;border-radius:12px;font-size:.7rem;cursor:pointer;white-space:nowrap;border:1px solid var(--income);background:rgba(74,222,128,.16);color:#e8eaf2">${String(p.displayName||n).slice(0,22)} <span style="color:${up?'var(--expense)':'var(--income)'}">${up?'↑':'↓'}${Math.abs(Math.round(p.change||0))}%</span> ✕</button>`;
        }).join('')}
      </div>
    </div></div>`;

    html += _pickerHTML;

    // ── Shrinkflation varování ──
    if(shrinkItems.length) {
      html += `<div style="padding:10px 14px;margin-bottom:14px;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.3);border-radius:10px">
        <div style="font-weight:700;color:var(--expense);margin-bottom:6px;font-size:.85rem">🔻 Shrinkflation – zmenšené balení za stejnou cenu</div>
        <div style="font-size:.74rem;color:var(--text2)">Cena zůstala podobná, ale obsah se zmenšil → reálně zdražení na kg/l.</div>
      </div>`;
    }

    const renderItem = (p, pi, highlight) => {
      const color = p.change > 0 ? 'var(--expense)' : p.change < 0 ? 'var(--income)' : 'var(--text2)';
      const arrow = p.change > 0 ? '↑' : p.change < 0 ? '↓' : '→';
      const minP = Math.min(...p.history.map(h=>h.price));
      const maxP = Math.max(...p.history.map(h=>h.price));
      const range = maxP - minP || 1;
      const allDates = (p.allHistory||p.history).map(h=>h.date).filter(Boolean);
      const firstDate = allDates[0]||'';
      const lastDate = allDates[allDates.length-1]||'';

      const timeline = p.history.map((h, i) => {
        const prev = i > 0 ? p.history[i-1].price : null;
        const diff = prev !== null ? Math.round((h.price - prev) * 100) / 100 : 0;   // S25: bez „4,00“ vs „3“ z plovoucí čárky
        const diffStr = diff !== 0 ? `<span style="font-size:.7rem;color:${diff>0?'var(--expense)':'var(--income)'}">
          ${diff>0?'↑':'↓'} ${fmtP(Math.abs(diff))} Kč</span>` : '';
        const barW = range > 0 ? Math.round((h.price - minP) / range * 80) + 10 : 50;
        const isLast = i === p.history.length - 1;
        const barColor = i===0?'var(--bank)':diff>0?'var(--expense)':'var(--income)';
        const priceColor = diff>0?'var(--expense)':diff<0?'var(--income)':'var(--text)';
        return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:${isLast?'none':'1px solid var(--border)'}">
          <div style="min-width:76px;font-size:.72rem;color:var(--text2)">${h.date||'–'}</div>
          <div style="width:100px;flex-shrink:0">
            <div style="height:5px;background:var(--surface3);border-radius:3px;overflow:hidden">
              <div style="height:100%;width:${barW}%;background:${barColor};border-radius:3px"></div>
            </div>
          </div>
          <div style="min-width:54px;text-align:right;font-weight:700;font-size:.82rem;color:${priceColor}">${fmtP(h.price)} Kč</div>
          <div style="min-width:60px;font-size:.7rem">${diffStr}</div>
          ${h.akce?`<span title="Cena aspoň o 15 % pod běžnou a hned se vrátila – akce z regálu (na účtence sleva nebyla)" style="font-size:.64rem;color:#fbbf24;border:1px solid rgba(251,191,36,.4);border-radius:6px;padding:0 5px;white-space:nowrap">🏷️ akce</span>`:''}
          ${h.store?`<div style="font-size:.68rem;color:var(--text3);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h.store}</div>`:''}
        </div>`;
      }).join('');
      //  v12.90: cenové rozpětí – nejnižší · běžná · nejvyšší, tečka = běžná cena
      const rz = p.rozp;
      const rozpeti = rz && rz.max > rz.min ? (() => {
        const pos = v => Math.round((v - rz.min) / (rz.max - rz.min) * 100);
        return `<div style="padding:8px 14px;border-bottom:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;font-size:.7rem;color:#a8aec8"><span>nejníž ${fmtP(rz.min)} Kč</span>${rz.bezna != null ? `<span style="color:#e8eaf2;font-weight:700">běžně ${fmtP(rz.bezna)} Kč</span>` : ''}<span>nejvýš ${fmtP(rz.max)} Kč</span></div>
          <div style="position:relative;height:8px;margin-top:5px;border-radius:4px;background:linear-gradient(90deg,rgba(74,222,128,.35),rgba(248,113,113,.35))">
            ${rz.bezna != null ? `<div style="position:absolute;top:-3px;left:calc(${pos(rz.bezna)}% - 7px);width:14px;height:14px;border-radius:50%;background:#e8eaf2;border:2px solid var(--surface)"></div>` : ''}
          </div>
          ${rz.akciRegal ? `<div style="font-size:.68rem;color:#fbbf24;margin-top:5px">🏷️ ${rz.akciRegal}× akce z regálu – do zdražení se nepočítá</div>` : ''}
        </div>`; })() : '';

      // Cena/kg nebo cena/l timeline
      let unitTimeline = '';
      if(p.perUnitData) {
        const ud = p.perUnitData;
        const uColor = ud.change > 0 ? 'var(--expense)' : ud.change < 0 ? 'var(--income)' : 'var(--text2)';
        const uArrow = ud.change > 0 ? '↑' : ud.change < 0 ? '↓' : '→';
        unitTimeline = `<div style="padding:8px 14px;border-top:1px solid var(--border);background:var(--surface2)">
          <div style="font-size:.72rem;font-weight:700;color:var(--text2);margin-bottom:6px">
            ⚖️ Vývoj ceny ${ud.unit}
            <span style="color:${uColor};margin-left:6px">${uArrow} ${Math.abs(ud.change)}%</span>
            <span style="color:var(--text3);font-weight:400;margin-left:4px">${fmtP(ud.first)} → ${fmtP(ud.last)} ${ud.unit}</span>
          </div>
          ${ud.history.map((h,i)=>{
            const prev = i>0?ud.history[i-1].pricePerUnit:null;
            const diff = prev!==null?Math.round((h.pricePerUnit-prev)*100)/100:0;
            return `<div style="display:flex;gap:8px;align-items:center;padding:3px 0;font-size:.76rem">
              <span style="min-width:76px;color:var(--text3)">${h.date||''}</span>
              <span style="font-weight:700;color:${diff>0?'var(--expense)':diff<0?'var(--income)':'var(--text)'}">${fmtP(h.pricePerUnit)} ${ud.unit}</span>
              ${diff!==0?`<span style="color:${diff>0?'var(--expense)':'var(--income)'};font-size:.68rem">${diff>0?'↑':'↓'} ${fmtP(Math.abs(diff))} ${ud.unit}</span>`:''}
              ${h.store?`<span style="color:var(--text3);font-size:.68rem;flex:1">${h.store}</span>`:''}
            </div>`;
          }).join('')}
        </div>`;
      }

      // Shrinkflation badge
      const shrinkBadge = p.shrinkflation ? `
        <div style="padding:6px 14px;background:rgba(248,113,113,.06);border-top:1px solid rgba(248,113,113,.2)">
          <div style="font-size:.74rem;color:var(--expense)">
            🔻 <strong>Shrinkflation:</strong> ${p.shrinkflation.label}
            ${p.perUnitData ? `· cena/kg: ${fmtP(p.perUnitData.first)} → ${fmtP(p.perUnitData.last)} Kč/kg (<strong style="color:var(--expense)">${p.perUnitData.change > 0 ? '+' : ''}${p.perUnitData.change}%</strong>)` : ''}
          </div>
        </div>` : '';

      return `<div class="card price-card" data-pn="${escHtml(String(p.displayName||p.name).toLowerCase())}" style="margin-bottom:10px;border:1px solid ${highlight?'rgba(248,113,113,.4)':'var(--border)'}">
        <div style="padding:11px 14px;border-bottom:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <div style="font-weight:700;font-size:.9rem;text-transform:capitalize">${p.displayName}</div>
              <div style="font-size:.72rem;color:var(--text2)">${p.nakupu && p.nakupu !== p.count ? p.nakupu + ' nákupů · ' : ''}${p.count} ${p.count >= 5 ? 'různých cen' : 'různé ceny'} · ${firstDate}–${lastDate}</div>
            </div>
            <div style="text-align:right">
              <div style="font-family:Syne,sans-serif;font-size:1.25rem;font-weight:800;color:${color}">${arrow} ${Math.abs(p.change)}%</div>
              <div style="font-size:.7rem;color:var(--text2)">${p.rozp && p.rozp.bezne ? 'běžná ' : ''}${fmtP(p.first)} → ${fmtP(p.last)} Kč/ks</div>
            </div>
          </div>
        </div>
        ${rozpeti}
        ${shrinkBadge}
        ${unitTimeline}
        <div style="padding:6px 14px">${timeline}</div>
      </div>`;
    };

    if(shrinkItems.length) {
      html += `<div style="font-size:.72rem;font-weight:700;color:var(--expense);text-transform:uppercase;letter-spacing:.06em;margin:12px 0 8px">🔻 Shrinkflation (${shrinkItems.length})</div>`;
      shrinkItems.forEach((p,i) => { html += renderItem(p, i, true); });
    }
    if(kgItems.length) {
      html += `<div style="font-size:.72rem;font-weight:700;color:var(--debt);text-transform:uppercase;letter-spacing:.06em;margin:12px 0 8px">⚖️ Sledování ceny/kg a ceny/l (${kgItems.length})</div>`;
      kgItems.forEach((p,i) => { html += renderItem(p, i+100, false); });
    }
    if(stdItems.length) {
      html += `<div style="font-size:.72rem;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.06em;margin:12px 0 8px">📊 Cenové změny (${stdItems.length})</div>`;
      stdItems.forEach((p,i) => { html += renderItem(p, i+200, false); });
    }
    // v8.58 (TODO-147): interaktivní graf vývoje cen pod tabulkou Zdražování
    html += buildPricesTrendChart(priceChanges);
  }
  return html + '</div>';
}

function priceHledej(q) {   // S25: filtr karet Zdražování podle názvu
  q = String(q || '').toLowerCase().trim();
  document.querySelectorAll('#utab-prices-content .price-card').forEach(el => { el.style.display = !q || (el.dataset.pn || '').includes(q) ? '' : 'none'; });
}
window.priceHledej = priceHledej;

// ── v8.58 (TODO-147): Graf vývoje cen (SVG, osy + legenda + tooltip) ──
// Compute: vybere top 5 položek s největší |změnou| a připraví body (datum→x, cena→y).
function pricesTrendChartData(priceChanges){
  // S17.15 (Milan): graf nereagoval na multifiltr Zdražování – teď kreslí vybrané položky
  // (bez výběru zůstává top 5 dle |změny|).
  const _pick = Array.isArray(window._pricePick) ? window._pricePick : [];
  let pool = (priceChanges||[]).filter(p => (p.history||[]).filter(h=>h.date&&isFinite(h.price)).length >= 2);
  if(_pick.length) pool = pool.filter(p => _pick.includes(p.name));
  const items = pool
    .sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))
    .slice(0, _pick.length ? 8 : 5);
  if(!items.length) return null;
  let minT=Infinity,maxT=-Infinity,minP=Infinity,maxP=-Infinity;
  const series = items.map(p=>{
    const pts = p.history.filter(h=>h.date&&isFinite(h.price))
      .map(h=>({t:Date.parse(h.date), price:h.price, date:h.date, store:h.store||''}))
      .filter(pt=>isFinite(pt.t)).sort((a,b)=>a.t-b.t);
    pts.forEach(pt=>{ if(pt.t<minT)minT=pt.t; if(pt.t>maxT)maxT=pt.t; if(pt.price<minP)minP=pt.price; if(pt.price>maxP)maxP=pt.price; });
    return { name:p.displayName, change:p.change, pts };
  }).filter(s=>s.pts.length>=2);
  if(!series.length || !isFinite(minT) || minT===maxT) return null;
  if(minP===maxP){ minP-=1; maxP+=1; }
  const pad=(maxP-minP)*0.12; minP=Math.max(0,minP-pad); maxP+=pad; // data nesmí přetéct osy
  return { series, minT, maxT, minP, maxP };
}
// Render: SVG s pevným viewBox (kreslí se korektně i ve skryté záložce), max-width + preserveAspectRatio.
function buildPricesTrendChart(priceChanges){
  const d = pricesTrendChartData(priceChanges);
  if(!d) return '';
  const COLS=['#60a5fa','#f472b6','#facc15','#34d399','#fb923c'];
  const W=640,H=300,L=56,R=14,T=16,B=44; // plocha grafu s paddingem, ať nic nepřetéká
  const X=t=>L+(t-d.minT)/(d.maxT-d.minT)*(W-L-R);
  const Y=p=>T+(1-(p-d.minP)/(d.maxP-d.minP))*(H-T-B);
  const fD=t=>{const x=new Date(t);return `${x.getDate()}.${x.getMonth()+1}.${String(x.getFullYear()).slice(2)}`;};
  // Osa Y: 4 gridliny s popisky v Kč
  let grid='';
  for(let i=0;i<=4;i++){
    const v=d.minP+(d.maxP-d.minP)*i/4, y=Y(v);
    grid+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="rgba(168,174,200,.18)" stroke-width="1"/>`
        +`<text x="${L-7}" y="${y+3.5}" text-anchor="end" font-size="10.5" fill="#a8aec8">${Math.round(v)}</text>`;
  }
  // Osa X: max 5 datumových popisků
  let xt='';
  for(let i=0;i<=4;i++){
    const t=d.minT+(d.maxT-d.minT)*i/4, x=X(t);
    xt+=`<text x="${x}" y="${H-B+16}" text-anchor="middle" font-size="10.5" fill="#a8aec8">${fD(t)}</text>`;
  }
  // Čáry + body s tooltipem
  let lines='';
  d.series.forEach((s,si)=>{
    const col=COLS[si%COLS.length];
    lines+=`<polyline points="${s.pts.map(pt=>`${X(pt.t).toFixed(1)},${Y(pt.price).toFixed(1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
    s.pts.forEach(pt=>{
      lines+=`<circle cx="${X(pt.t).toFixed(1)}" cy="${Y(pt.price).toFixed(1)}" r="4" fill="${col}" stroke="var(--surface,#111827)" stroke-width="1.5" style="cursor:pointer"
        onmouseenter="_pricesTip(event,'${(s.name||'').replace(/'/g,'')}','${pt.date}',${pt.price},'${(pt.store||'').replace(/'/g,'')}')" onmouseleave="_pricesTipHide()"
        ontouchstart="_pricesTip(event,'${(s.name||'').replace(/'/g,'')}','${pt.date}',${pt.price},'${(pt.store||'').replace(/'/g,'')}')"/>`;
    });
  });
  const legend=d.series.map((s,si)=>`<span style="display:inline-flex;align-items:center;gap:5px;margin-right:12px;font-size:.72rem;color:var(--text)"><span style="width:14px;height:3px;background:${COLS[si%COLS.length]};border-radius:2px;display:inline-block"></span>${s.name} <span style="color:${s.change>0?'var(--expense)':s.change<0?'var(--income)':'#a8aec8'}">${s.change>0?'+':''}${s.change}%</span></span>`).join('');
  return `<div class="card" style="margin-top:14px"><div class="card-body">
    <div style="font-weight:700;font-size:.9rem;margin-bottom:2px">📈 Vývoj cen v čase</div>
    <div style="font-size:.72rem;color:#a8aec8;margin-bottom:8px">${(Array.isArray(window._pricePick)&&window._pricePick.length)?`Vybrané položky (${d.series.length})`:`Top ${d.series.length} položek s největší změnou`} · cena za ks v Kč · najeď na bod pro detail</div>
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" style="width:100%;max-width:${W}px;height:auto;display:block">
      <text x="14" y="${T+((H-T-B)/2)}" font-size="10.5" fill="#a8aec8" transform="rotate(-90 14 ${T+((H-T-B)/2)})" text-anchor="middle">Cena (Kč/ks)</text>
      <text x="${L+(W-L-R)/2}" y="${H-6}" font-size="10.5" fill="#a8aec8" text-anchor="middle">Datum nákupu</text>
      <line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" stroke="rgba(168,174,200,.4)" stroke-width="1"/>
      <line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="rgba(168,174,200,.4)" stroke-width="1"/>
      ${grid}${xt}${lines}
    </svg>
    <div style="margin-top:8px;line-height:1.9">${legend}</div>
    <div id="pricesTipEl" style="display:none;position:fixed;z-index:999;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:7px 10px;font-size:.74rem;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.4)"></div>
  </div></div>`;
}
function _pricesTip(evt, name, date, price, store){
  const el=document.getElementById('pricesTipEl'); if(!el) return;
  el.innerHTML=`<strong style="text-transform:capitalize">${name}</strong><br>${date} · <strong>${fmtP(price)} Kč</strong>${store?`<br><span style="color:#a8aec8">${store}</span>`:''}`;
  el.style.display='block';
  const e=evt.touches?evt.touches[0]:evt;
  const x=Math.min(e.clientX+12, window.innerWidth-180), y=Math.max(8, e.clientY-52);
  el.style.left=x+'px'; el.style.top=y+'px';
  if(evt.touches) setTimeout(_pricesTipHide, 2500);
}
function _pricesTipHide(){ const el=document.getElementById('pricesTipEl'); if(el) el.style.display='none'; }


// Smaže duplikátní účtenky z S.receipts a uloží
//  S25 (Milan): účtenka a její transakce nemají přímou vazbu (starší data) → transakci
//  hledáme podle vazby receiptAddedAt (nové účtenky), jinak podle obchodu, data a částky.
function rcptNajdiTx(r, D, vynech) {
  const txs = (D || S).transactions || []; vynech = vynech || new Set();
  if (r && r.addedAt) { const t = txs.find(t => t.receiptAddedAt === r.addedAt && !vynech.has(t)); if (t) return t; }
  return txs.find(t => !vynech.has(t) && !t.receiptAddedAt && !t.rcptCast && t.type === 'expense'
    && (t.receiptStore || '') === (r.store || '') && (t.receiptDate || t.date) === r.date
    && Math.abs((t.amount || 0) - (r.total || 0)) < 0.01 && String(t.note || '').startsWith('📸')) || null;
}
window.rcptNajdiTx = rcptNajdiTx;

//  S26 (v11.73, Milan: „která se smaže – později naskenovaná?“): dřív zůstala NEJNOVĚJŠÍ kopie
//  (účtenky se řadí od nejnovější) a smazal se originál i s úpravami. Teď zůstane ta, na které je
//  víc práce (čárové kódy, úpravy, fotka dokladu); při shodě ta naskenovaná DŘÍV. Před smazáním
//  appka vypíše, co přesně smaže.
function rcptPrace(r) {
  return (r.items || []).filter(i => i && i.ean).length * 2 + (r.updatedAt ? 3 : 0) + ((r.photoKey || (r.photoKeys || []).length) ? 2 : 0);
}
function rcptDuplikatyPlan(receipts) {
  const sk = {};
  (receipts || []).forEach(r => { if (!r) return; const k = `${normalizeStoreName(r.store)}|${r.date}|${Math.round((r.total||0)*100)}|${(r.items||[]).length}`; (sk[k] = sk[k] || []).push(r); });
  const nech = [], smaz = [];
  Object.values(sk).forEach(g => {
    if (g.length < 2) { nech.push(g[0]); return; }
    const s0 = g.slice().sort((a, b) => rcptPrace(b) - rcptPrace(a) || (a.addedAt || 0) - (b.addedAt || 0));
    nech.push(s0[0]); smaz.push(...s0.slice(1));
  });
  return { nech, smaz };
}
window.rcptDuplikatyPlan = rcptDuplikatyPlan;
function removeDuplicateReceipts() {
  const { smaz } = rcptDuplikatyPlan(S.receipts || []);
  if (!smaz.length) return;
  const kdy = r => r.addedAt ? ' · naskenováno ' + new Date(r.addedAt).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  if(!confirm(`Smazat ${smaz.length} ${smaz.length === 1 ? 'kopii účtenky' : 'kopie účtenek'} i ${smaz.length === 1 ? 'její transakci' : 'jejich transakce'}?\n\n`
    + smaz.slice(0, 8).map(r => `🗑 ${r.store || ''} ${r.date || ''} · ${fmtP(r.total || 0)} Kč${kdy(r)}`).join('\n') + (smaz.length > 8 ? `\n… a ${smaz.length - 8} dalších` : '')
    + `\n\nZůstane vždy jedna – ta s víc úpravami (kódy, opravy, fotka), jinak ta naskenovaná dřív. Akce je nevratná.`)) return;
  const pryc = new Set(smaz);
  S.receipts = (S.receipts || []).filter(r => !pryc.has(r));
  //  Transakce ponechaných účtenek si „rezervujeme“, smaže se jen ta navíc.
  const drz = new Set(); S.receipts.forEach(r => { const t = rcptNajdiTx(r, S, drz); if (t) drz.add(t); });
  let txN = 0;
  smaz.forEach(r => { const t = rcptNajdiTx(r, S, drz); if (t) { S.transactions = S.transactions.filter(x => x !== t); drz.add(t); txN++; }
    if (r.photoKey && typeof archivSmaz === 'function') rpFotky(r).forEach(k => archivSmaz(k)); });
  save();
  renderUctenky();
  alert(`✅ Odstraněno ${smaz.length} ${smaz.length === 1 ? 'kopie' : 'kopií'}${txN ? ` a ${txN} ${txN === 1 ? 'transakce' : 'transakcí'}` : ''}. Zbývá ${S.receipts.length} účtenek.`);
}

// ── v12.77: SJEDNOCENÍ NÁZVŮ OBCHODŮ ─────────────────────────────────
//  Milan: „některé stejné obchody se liší v názvu, tím vytvářejí jiný obchod a przní statistiky. Nyní to
//  opravuji přepisem názvu ručně.“ Návrhy podobných názvů + ruční sloučení + seznam sloučených s možností vrátit.
//  Ukládá se do S.uiCfg.obchodAliasy (klíč základního názvu → jednotný název), účtenky se nepřepisují.
const RCPT_OBCH_SLOVA = new Set(['nakupni', 'centrum', 'obchod', 'obchodni', 'prodejna', 'potraviny', 'market', 'supermarket', 'hypermarket',
  'sro', 'spol', 'the', 'shop', 'store', 'provozovna', 'pobocka', 'filialka', 'czech', 'republic', 'ceska', 'republika']);
function _rcptObchTokeny(n) { return rcptObchodKlic(n).split(' ').filter(w => w.length >= 3 && !/^\d+$/.test(w) && !RCPT_OBCH_SLOVA.has(w)); }
//  Základní názvy obchodů z účtenek (bez vlastního sloučení) s počtem účtenek a tím, pod co teď patří.
function rcptObchodyPrehled(D) {
  const m = new Map();
  ((D && D.receipts) || []).forEach(r => { if (!r) return;
    const z = normalizeStoreName(r.store, true), k = rcptObchodKlic(z);
    const o = m.get(k) || { zakl: z, klic: k, n: 0 }; o.n++; m.set(k, o); });
  m.forEach(o => { o.kanon = normalizeStoreName(o.zakl); });
  return [...m.values()].sort((a, b) => b.n - a.n || a.zakl.localeCompare(b.zakl, 'cs'));
}
//  Návrhy: názvy, kde jsou všechna podstatná slova kratšího obsažená v delším („Řeznictví Groh Lubomír“ ⊂
//  „Nakupní Centrum Řeznictví Groh Lubomír“), nebo se z 60 % shodují. Skupina se ukáže, jen když ještě
//  není sloučená a uživatel ji neodmítl („Nejsou stejné“).
function rcptObchodyNavrhy(D) {
  const P = rcptObchodyPrehled(D), T = P.map(o => new Set(_rcptObchTokeny(o.zakl)));
  const par = P.map((_, i) => i), f = i => par[i] === i ? i : (par[i] = f(par[i]));
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = T[i], b = T[j]; if (!a.size || !b.size) continue;
    const [mn, mx] = a.size <= b.size ? [a, b] : [b, a];
    const spol = [...mn].filter(w => mx.has(w)).length;
    const pod = spol === mn.size && [...mn].some(w => w.length >= 4);
    if (pod || spol / new Set([...a, ...b]).size >= 0.6) par[f(i)] = f(j);
  }
  const ne = new Set(((D && D.uiCfg && D.uiCfg.obchodNeslucovat) || []));
  const sk = new Map(); P.forEach((o, i) => { const r = f(i); (sk.get(r) || sk.set(r, []).get(r)).push(o); });
  return [...sk.values()].filter(g => new Set(g.map(o => o.kanon)).size >= 2 && !ne.has(g.map(o => o.klic).sort().join('|')))
    .sort((a, b) => b.reduce((x, o) => x + o.n, 0) - a.reduce((x, o) => x + o.n, 0));
}
function _rcptObchMuze() { return typeof S !== 'undefined' && S && !(typeof viewingUid !== 'undefined' && viewingUid); }
function rcptObchodSlouc(klice, nazev) {
  nazev = String(nazev || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  klice = (klice || []).filter(Boolean);
  if (!_rcptObchMuze() || !nazev || klice.length < 1) return false;
  S.uiCfg = S.uiCfg || {};
  const A = Object.assign({}, S.uiCfg.obchodAliasy || {});
  const stare = new Set(klice.map(k => rcptObchodKlic(A[k] || '')).filter(Boolean));
  //  co už bylo sloučené pod některý z těchto názvů, jde pod nový název taky
  Object.keys(A).forEach(y => { const c = rcptObchodKlic(A[y]); if (klice.includes(c) || stare.has(c)) A[y] = nazev; });
  klice.forEach(k => { A[k] = nazev; });
  S.uiCfg.obchodAliasy = A;
  if (typeof save === 'function') save();
  return true;
}
function rcptObchodZrus(klic) {
  if (!_rcptObchMuze()) return;
  S.uiCfg = S.uiCfg || {};
  const A = Object.assign({}, S.uiCfg.obchodAliasy || {}); delete A[klic]; S.uiCfg.obchodAliasy = A;
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('↩️ Obchod je zase samostatně');
  if (typeof renderUctenky === 'function') renderUctenky();
}
function rcptObchodNavrhSlouc(i) {
  const g = (window._rcptObchNavrhy || [])[i]; if (!g) return;
  const nazev = document.getElementById('rcObN_' + i)?.value || '';
  if (!String(nazev).trim()) { if (typeof showToast === 'function') showToast('Napiš, pod jakým názvem je sloučit'); return; }
  if (rcptObchodSlouc(g.map(o => o.klic), nazev)) {
    if (typeof showToast === 'function') showToast(`🔀 Sloučeno pod „${String(nazev).trim()}“ – statistiky se přepočítaly`);
    renderUctenky();
  }
}
function rcptObchodNavrhOdmitni(i) {
  const g = (window._rcptObchNavrhy || [])[i]; if (!g || !_rcptObchMuze()) return;
  S.uiCfg = S.uiCfg || {};
  S.uiCfg.obchodNeslucovat = [...new Set([...(S.uiCfg.obchodNeslucovat || []), g.map(o => o.klic).sort().join('|')])];
  if (typeof save === 'function') save();
  renderUctenky();
}
function rcptObchodRucne() {
  const k = document.getElementById('rcObZ')?.value || '', nazev = document.getElementById('rcObK')?.value || '';
  if (!k || !String(nazev).trim()) { if (typeof showToast === 'function') showToast('Vyber obchod a napiš, pod jaký název patří'); return; }
  if (rcptObchodSlouc([k], nazev)) {
    if (typeof showToast === 'function') showToast(`🔀 Přiřazeno pod „${String(nazev).trim()}“`);
    renderUctenky();
  }
}
function rcptObchodSlouceniHTML(D) {
  const e = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = rcptObchodyPrehled(D), N = rcptObchodyNavrhy(D);
  window._rcptObchNavrhy = N;
  const kanony = [...new Set(P.map(o => o.kanon))].sort((a, b) => a.localeCompare(b, 'cs'));
  const A = (D && D.uiCfg && D.uiCfg.obchodAliasy) || {};
  const slouc = {}; P.forEach(o => { if (A[o.klic] && rcptObchodKlic(A[o.klic]) !== o.klic) (slouc[A[o.klic]] = slouc[A[o.klic]] || []).push(o); });
  const nSl = Object.keys(slouc).length;
  const inp = 'background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:6px 8px;font-size:.78rem;color:var(--text)';
  const navrhy = N.slice(0, 12).map((g, i) => {
    const vych = [...g].sort((a, b) => b.n - a.n)[0];
    return `<div style="border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin-bottom:8px">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px">${g.map(o => `<span style="font-size:.76rem;background:var(--surface2);border-radius:999px;padding:3px 9px">${e(o.zakl)} <span style="color:var(--text2)">· ${o.n}×</span>${o.kanon !== o.zakl ? ` <span style="color:#a78bfa">→ ${e(o.kanon)}</span>` : ''}</span>`).join('')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <span style="font-size:.74rem;color:var(--text2)">Sloučit pod názvem</span>
        <input id="rcObN_${i}" list="rcObDL" value="${e(vych.kanon)}" maxlength="60" style="flex:1 1 180px;${inp}">
        <button class="btn btn-sm btn-primary" onclick="rcptObchodNavrhSlouc(${i})">🔀 Sloučit</button>
        <button class="btn btn-sm" onclick="rcptObchodNavrhOdmitni(${i})">Nejsou stejné</button>
      </div></div>`; }).join('');
  return `<div class="card" style="margin-bottom:12px"><div class="card-header"><span class="card-title">🔀 Sjednocení názvů obchodů</span>
      <span style="font-size:.72rem;color:var(--text2)">${N.length ? `${N.length} ${N.length === 1 ? 'návrh' : N.length < 5 ? 'návrhy' : 'návrhů'}` : ''}${nSl ? `${N.length ? ' · ' : ''}${nSl} sloučen${nSl === 1 ? 'ý' : 'ých'}` : ''}</span></div>
    <div class="card-body">
      <div style="font-size:.74rem;color:var(--text2);line-height:1.5;margin-bottom:10px">Stejný obchod pod různými názvy se počítá jako víc obchodů. Sloučení platí ve všech statistikách, trendech, reportu i inflaci. Účtenky se nepřepisují – sloučení jde kdykoli vrátit. Nově naskenované účtenky se zařadí samy.</div>
      <datalist id="rcObDL">${kanony.map(k => `<option value="${e(k)}">`).join('')}</datalist>
      ${navrhy || '<div style="font-size:.76rem;color:var(--text2);margin-bottom:8px">Žádné podobné názvy jsem nenašel.</div>'}
      <details style="margin-top:4px"><summary style="cursor:pointer;font-size:.78rem;font-weight:600">✏️ Sloučit ručně${nSl ? ` · sloučené obchody (${nSl})` : ''}</summary>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0">
          <select id="rcObZ" style="flex:1 1 200px;${inp}"><option value="">Obchod z účtenek…</option>${P.map(o => `<option value="${e(o.klic)}">${e(o.zakl)} (${o.n}×)${o.kanon !== o.zakl ? ' → ' + e(o.kanon) : ''}</option>`).join('')}</select>
          <span style="font-size:.74rem;color:var(--text2)">patří pod</span>
          <input id="rcObK" list="rcObDL" maxlength="60" placeholder="Jednotný název" style="flex:1 1 160px;${inp}">
          <button class="btn btn-sm btn-primary" onclick="rcptObchodRucne()">🔀 Sloučit</button>
        </div>
        ${nSl ? Object.entries(slouc).sort((a, b) => a[0].localeCompare(b[0], 'cs')).map(([k, os]) => `<div style="font-size:.76rem;margin:6px 0"><b>${e(k)}</b> ← ${os.map(o => `<span style="white-space:nowrap">${e(o.zakl)} <button class="btn btn-sm" style="padding:0 6px;min-height:0" onclick="rcptObchodZrus('${e(o.klic)}')" aria-label="Vrátit ${e(o.zakl)}" title="Vrátit jako samostatný obchod">✕</button></span>`).join(', ')}</div>`).join('') : ''}
      </details>
    </div></div>`;
}

function buildStoresTab(storeStats, totalSpent, receipts) {
  receipts = receipts || S.receipts || [];
  let html = '<div id="utab-stores-content" style="display:none">';
  if(!Object.keys(storeStats).length) {
    html += '<div class="card"><div class="card-body"><div class="empty"><div class="et">Žádné obchody zatím</div></div></div></div>';
    return html+'</div>';
  }
  html += rcptObchodSlouceniHTML(S);   // v12.77: sjednocení názvů obchodů

  // Seskup receipty dle NORMALIZOVANÉHO názvu
  const storeReceipts = {};
  receipts.forEach((r,i) => {
    const key = normalizeStoreName(r.store);
    if(!storeReceipts[key]) storeReceipts[key] = [];
    storeReceipts[key].push({...r, _idx:i});
  });

  const D = getData();
  Object.entries(storeStats).sort((a,b)=>b[1].total-a[1].total).forEach(([store,stats], sIdx) => {
    const pct = Math.round(stats.total/totalSpent*100);
    const avg = stats.visits > 1 ? Math.round(stats.total/stats.visits) : null;
    //  S25 (Milan): ID z pořadí – dřív se diakritika měnila na „_“, takže „Můj obchod…“ a
    //  „Môj obchod…“ měly STEJNÉ ID a klik na druhý rozbalil první.
    const storeId = 'store_'+sIdx+'_'+store.replace(/[^a-z0-9]/gi,'_');
    const rcts = storeReceipts[store]||[];

    html += `<div class="card" style="margin-bottom:8px;overflow:hidden">
      <!-- Řádek obchodu -->
      <div style="padding:13px 16px;cursor:pointer;display:flex;align-items:center;gap:12px" onclick="toggleHistGroup('${storeId}')">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:1rem;color:var(--text)">${store}</div>
          <div style="font-size:.78rem;color:var(--text2);margin-top:3px">${stats.visits} ${stats.visits===1?'návštěva':stats.visits<5?'návštěvy':'návštěv'} · ${stats.count} položek</div>
          ${stats.mesta && stats.mesta.size ? `<div style="font-size:.72rem;color:#a8aec8;margin-top:2px">📍 ${escHtml([...stats.mesta].join(', '))}</div>` : ''}
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-family:Syne,sans-serif;font-size:1.25rem;font-weight:800;color:var(--expense)">${fmtB(Math.round(stats.total))}</div>
          ${avg !== null ? `<div style="font-size:.75rem;color:var(--text2)">ø ${_cNum(avg)} ${curSym()}/nákup</div>` : ''}
        </div>
        <span id="${storeId}_arrow" style="color:var(--text3);font-size:.85rem;flex-shrink:0;transition:transform .2s;margin-left:4px">▶</span>
      </div>
      <!-- Expand: progress bar + účtenky -->
      <div id="${storeId}" style="display:none">
        <div style="padding:0 16px 10px">
          <div class="trap-bar"><div class="trap-bar-fill" style="width:${pct}%;background:var(--bank)"></div></div>
          <div style="font-size:.72rem;color:var(--text3);margin-top:3px">${pct}% z celkových výdajů</div>
        </div>
        <div style="border-top:1px solid var(--border)">
          ${rcts.length === 0 ? `<div style="padding:12px 16px;font-size:.78rem;color:var(--text3)">Žádné účtenky (data ze starší verze)</div>` :
          rcts.map(r => {
            const rcptId = storeId+'_r'+r._idx;
            const catGroups = {};
            (r.items||[]).forEach(it=>{
              const cat=(D.categories||[]).find(c=>c.id===it.itemCatId);
              const k=cat?.name||'Ostatní';
              if(!catGroups[k])catGroups[k]={icon:cat?.icon||'📦',total:0};
              catGroups[k].total+=lineAmt(it);
            });
            const catParts = Object.entries(catGroups).slice(0,3).map(([n,v])=>`${v.icon} ${n} ${fmtB(Math.round(v.total))}`).join(' · ');
            return `<div style="border-bottom:1px solid var(--border)">
              <!-- Účtenka řádek (bez edit/delete - ty jsou v Historii) -->
              <div style="padding:10px 16px;display:flex;align-items:center;gap:8px;cursor:pointer"
                   onclick="toggleHistReceipt('${rcptId}')">
                <div style="flex:1;min-width:0">
                  <div style="font-size:.85rem;font-weight:600;color:var(--text)">${r.date||'–'}</div>
                  <div style="font-size:.72rem;color:var(--text2);margin-top:2px">${(r.items||[]).length} položek${catParts?' · '+catParts.slice(0,70):''}</div>
              ${(()=>{ const c=receiptCompleteness(r); if(!c||c.ok) return '';
                return `<div style="font-size:.7rem;color:var(--debt);margin-top:3px">
                  ⚠️ Součet položek ${fmtB(Math.round(c.sum))} ≠ suma na účtence ${fmtB(Math.round(c.total))}
                  (${c.chybi?'chybí':'přebývá'} ${fmtB(Math.abs(Math.round(c.diff)))})
                </div>`; })()}
                </div>
                <div style="font-weight:700;color:var(--expense);font-size:.95rem;flex-shrink:0">${fmtP(r.total||0)} Kč</div>
                <span id="${rcptId}_arrow" style="color:var(--text3);font-size:.72rem;flex-shrink:0">▶</span>
              </div>
              <!-- Položky - sloupce: Položka | Kč | Množství -->
              <div id="${rcptId}" style="display:none;padding:6px 16px 10px 32px;background:var(--surface2)">
                <div style="display:grid;grid-template-columns:1fr 80px 56px;gap:4px 8px;padding:3px 0 5px;border-bottom:1px solid var(--border);font-size:.65rem;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.04em">
                  <span>Položka</span><span style="text-align:right">Celkem</span><span style="text-align:right">Mn.</span>
                </div>
                ${(r.items||[]).map(it=>{
                  const cat=(D.categories||[]).find(c=>c.id===it.itemCatId);
                  const total = it.lineTotal!=null ? parseFloat(it.lineTotal) : (parseFloat(it.price)||0)*(parseFloat(it.qty)||1);
                  const qtyStr = (it.qty&&it.qty!==1) ? `${it.qty}\u00a0${it.unit||'ks'}` : `1\u00a0${it.unit||'ks'}`;
                  return `<div style="display:grid;grid-template-columns:1fr 80px 56px;gap:4px 8px;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.04)">
                    <div style="min-width:0">
                      <span style="font-size:.8rem;color:var(--text)">${it.name||'–'}</span>
                      ${cat?`<span style="font-size:.64rem;color:${cat.color||'var(--text3)'};margin-left:4px">${cat.icon}</span>`:''}
                      ${it.discount?`<span style="font-size:.64rem;color:var(--income);margin-left:4px">-${fmtP(it.discount)}Kč</span>`:''}
                    </div>
                    <div style="text-align:right;font-size:.8rem;font-weight:700;color:var(--expense);white-space:nowrap">${fmtP(total)}\u00a0Kč</div>
                    <div style="text-align:right;font-size:.72rem;color:var(--text3);white-space:nowrap">${qtyStr}</div>
                  </div>`;
                }).join('')||'<div style="color:var(--text3);font-size:.75rem">Žádné položky</div>'}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  });
  return html+'</div>';
}

// ── TODO-226 (S19, nahlásil Milan): KONTROLA ÚPLNOSTI ÚČTENKY ──
//  AI občas položku přehlédne (zmuchlaný nebo tmavý doklad, dva sloupce, slepený
//  řádek). Do teď to nikdo nezjistil: součet položek se nikde neporovnával
//  se sumou natištěnou na účtence, přestože OBĚ ČÍSLA jsme měli.
//  Důsledek: chybějící položka tiše vypadla z Inflace, z COICOP rozpadu
//  i z Nákupní DNA – a uživatel se to nedozvěděl.
//
//  Tolerance 1 Kč pokrývá zaokrouhlení hotovosti. Nad ni se rozdíl ukáže.
//  ⚠️ Rozdíl NEZNAMENÁ automaticky chybu AI – bývá to i vratná záloha,
//     poukázka nebo sleva na celý doklad. Proto se hlásí neutrálně
//     („chybí / přebývá"), ne jako „AI se spletla".
const RECEIPT_TOLERANCE = 1;

//  S22 (Milan): ÚČTENKA MÁ ČASTO DVĚ SPRÁVNÉ ČÁSTKY.
//    SOUČET 122,60  = součet položek
//    CELKEM 123,00  = co doopravdy odešlo z účtu (zaokrouhleno na koruny)
//  Obě jsou správně, jen odpovídají na jinou otázku. Transakce má být za to,
//  co bylo ZAPLACENO; položky sedí na SOUČET. Rozdíl do 1 Kč je zaokrouhlení
//  a NENÍ chyba – appka na něj nesmí křičet.
//  Porovnávat se proto musí proti `subtotal` (je-li natištěn), ne proti `total`.
function receiptCompleteness(r){
  //  Porovnává se proti tomu, co bylo NATIŠTĚNO (printedTotal), ne proti
  //  průběžnému r.total – ten se mění s každou úpravou položek, takže by se
  //  porovnávaly dvě čísla odvozená ze stejného zdroje a nikdy by nenesedla.
  const total = parseFloat(r && (r.printedTotal != null ? r.printedTotal : r.total)) || 0;
  const items = (r && r.items) || [];
  if(!total || !items.length) return null;          // bez jednoho z čísel nelze porovnat
  const sub = (r && r.subtotal != null && parseFloat(r.subtotal)) || null;
  const proti = sub || total;                       // s čím se porovnávají položky
  const sum = items.reduce((a,it)=>a + (typeof lineAmt==='function' ? lineAmt(it)
              : (it.lineTotal != null ? it.lineTotal : (it.price||0)*(it.qty||1))), 0);
  const diff = Math.round((proti - sum) * 100) / 100;
  const zaokrouhleni = sub ? Math.round((total - sub) * 100) / 100 : 0;
  if(Math.abs(diff) <= RECEIPT_TOLERANCE)
    return { ok:true, diff:0, sum, total, subtotal:sub, zaokrouhleni };
  return { ok:false, diff, sum, total, subtotal:sub, zaokrouhleni, chybi: diff > 0 };
}
window.receiptCompleteness = receiptCompleteness;

function buildHistoryTab(receipts) {
  receipts = receipts || S.receipts || [];
  let html = '<div id="utab-history-content" style="display:none">';

  if(!receipts.length) {
    html += '<div class="card"><div class="card-body"><div class="empty"><div class="ei">📋</div><div class="et">Žádné naskenované účtenky</div></div></div></div>';
    return html+'</div>';
  }

  // Seřadit dle data (nejnovější první)
  const _vse = S.receipts || [];
  const sorted = [...receipts].map((r,i)=>{ const j = _vse.indexOf(r); return {...r, _origIdx: j >= 0 ? j : i, _klic: rcptKlic(r)}; })
    .sort((a,b)=>(b.date||'').localeCompare(a.date||''));

  // TODO-226: souhrn nekompletních účtenek – ať je uživatel nemusí hledat proklikáváním
  const _neuplne = sorted.map(r=>({r, c:receiptCompleteness(r)})).filter(x=>x.c && !x.c.ok);
  if(_neuplne.length){
    const _celk = _neuplne.reduce((a,x)=>a+Math.abs(x.c.diff),0);
    html += `<div style="background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.3);border-radius:10px;padding:11px 13px;margin-bottom:10px;font-size:.8rem;color:#c9cede;line-height:1.65">
      ⚠️ U <strong style="color:var(--debt)">${_neuplne.length}</strong> ${_neuplne.length===1?'účtenky':'účtenek'}
      nesedí součet položek se sumou na dokladu, dohromady o <strong style="color:var(--debt)">${fmtB(Math.round(_celk))}</strong>.
      <div style="font-size:.74rem;color:#a8aec8;margin-top:4px">
        Nejčastěji to znamená, že AI položku přehlédla — otevři účtenku tlačítkem <strong style="color:#c9cede">✎</strong> a chybějící řádek doplň.
        Může jít ale i o vratnou zálohu, poukázku nebo slevu na celý doklad; pak je rozdíl v pořádku.
      </div>
    </div>`;
  }

  html += rcptTypPlatbyHromadneHTML(S);   // v12.71: starší účtenky bez typu platby

  // Unikátní názvy obchodů pro filtr
  //  v12.77: filtr podle sjednoceného názvu – sloučené obchody pod jednou položkou
  const storeNames = [...new Set(sorted.map(r=>normalizeStoreName(r.store)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'cs'));

  html += `<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
    <!-- Filtr obchodu -->
    <select id="histStoreFilter" onchange="filterHistory()" style="flex:1;min-width:120px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:var(--text2)">
      <option value="">🏪 Všechny obchody</option>
      ${storeNames.map(s=>`<option value="${escHtml(s.toLowerCase())}">${escHtml(s)}</option>`).join('')}
    </select>
    <!-- Řazení -->
    <select id="histSortOrder" onchange="filterHistory()" style="flex:0 0 auto;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:var(--text2)">
      <option value="date-desc">📅 Nejnovější</option>
      <option value="date-asc">📅 Nejstarší</option>
      <option value="total-desc">💰 Nejvyšší</option>
      <option value="total-asc">💰 Nejnižší</option>
    </select>
    <!-- v12.40 (Milan): filtr ceny – částka účtenky od / do -->
    <input id="histAmtMin" type="number" inputmode="decimal" min="0" step="any" placeholder="💰 od Kč" aria-label="Částka účtenky od" oninput="filterHistory()"
      style="flex:0 0 84px;width:84px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:var(--text2)">
    <input id="histAmtMax" type="number" inputmode="decimal" min="0" step="any" placeholder="💰 do Kč" aria-label="Částka účtenky do" oninput="filterHistory()"
      style="flex:0 0 84px;width:84px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:5px 8px;font-size:.76rem;color:var(--text2)">
    <div id="histPocet" data-celkem="${receipts.length}" style="font-size:.78rem;color:var(--text2);font-weight:500;flex-shrink:0">${receipts.length} účtenek</div>
    <div style="display:flex;gap:4px;flex-shrink:0">
      <button class="btn btn-ghost btn-sm" onclick="exportReceiptsCSV()">📊</button>
      <button class="btn btn-ghost btn-sm" style="color:var(--expense)" onclick="deleteAllReceipts()">🗑️</button>
    </div>
  </div>
  <div id="histList">`;

  const D = getData();
  //  v12.40 (Milan: „oddělovač měsíců ve formě žluté čáry s názvem měsíce, pro rychlejší orientaci“)
  const _mes = histMesice(sorted.map(r => ({ date: r.date || '', total: parseFloat(r.total) || 0 })));
  let _mesPred = null;
  sorted.forEach(r => {
    const _m = String(r.date || '').slice(0, 7);
    if (_m !== _mesPred) { _mesPred = _m; html += histOddelovacHTML(_m, _mes[_m]); }
    const idx = r._origIdx;
    const catGroups = {};
    (r.items||[]).forEach(it=>{
      const cat=(D.categories||[]).find(c=>c.id===it.itemCatId);
      const k=cat?.name||'Ostatní';
      if(!catGroups[k])catGroups[k]={icon:cat?.icon||'📦',color:cat?.color||'#6b7280',total:0};
      catGroups[k].total+=lineAmt(it);
    });
    const catTags = Object.entries(catGroups).map(([n,v])=>
      `<span style="font-size:.66rem;padding:1px 6px;background:rgba(236,72,153,.12);border:1px solid rgba(236,72,153,.35);border-radius:8px;color:var(--text2);white-space:nowrap">${v.icon} ${n} ${Math.round(v.total)} Kč</span>`
    ).join('');

    html += `<div class="card hist-row" data-store="${escHtml(normalizeStoreName(r.store).toLowerCase())}" data-date="${r.date||''}" data-total="${r.total||0}" style="margin-bottom:6px;overflow:hidden">
      <div style="padding:10px 12px">
        <!-- Horní řádek: datum + obchod + částka + akce -->
        <div style="display:flex;align-items:center;gap:8px">
          <div style="font-size:.72rem;font-weight:700;color:var(--bank);flex-shrink:0">${r.date||'–'}</div>
          <div style="font-size:.84rem;font-weight:700;color:var(--text);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.store||'Neznámý obchod'}</div>
          <div style="flex-shrink:0;text-align:right">
            <div style="font-family:Syne,sans-serif;font-size:.88rem;font-weight:800;color:var(--expense);white-space:nowrap">${(r.total||0).toLocaleString('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2})} Kč</div>
            ${receiptSavings(r)>0?`<div style="font-size:.64rem;color:var(--income);white-space:nowrap">💸 ušetřeno ${fmtP(receiptSavings(r))} Kč</div>`:''}
          </div>
          <button class="btn btn-edit btn-icon btn-sm" style="flex-shrink:0" onclick="editReceiptFromHistory(${idx},'${r._klic}')" title="Upravit">✎</button>
          <button class="btn btn-danger btn-icon btn-sm" style="flex-shrink:0" onclick="deleteReceipt(${idx},'${r._klic}')">✕</button>
        </div>
        <!-- Dolní řádek: kategorie tagy přes celou šířku -->
        ${catTags?`<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${catTags}</div>`:''}
      </div>
      <!-- Inline editor slot -->
      <div id="rcpt_hist_${idx}" style="display:none;border-top:2px solid var(--accent);padding:14px;background:var(--surface2)">
      </div>
    </div>`;
  });

  html += '</div></div>';
  return html;
}

//  Deduplikace pro zobrazení – identifikátor: obchod|datum|suma|počet položek.
//  Vrací TYTÉŽ objekty jako S.receipts (filter nekopíruje) – indexOf na ně proto platí.
function rcptUnikKlic(r) { return `${normalizeStoreName(r.store)}|${r.date}|${Math.round((r.total||0)*100)}|${(r.items||[]).length}`; }
function rcptUnikatni(receipts) {
  const _seen = new Set();
  return (receipts || []).filter(r => {
    if(!r) return false;
    const key = rcptUnikKlic(r);
    if(_seen.has(key)) return false;
    _seen.add(key); return true;
  });
}
//  S26 (v11.70, Milan: „při editaci starších účtenek se něco rozbilo – nevidím položky a cena je mimo“):
//  ✎ a ✕ v Historii nesly POZICI účtenky z doby vykreslení – a to ještě pozici v seznamu BEZ duplikátů,
//  ne v S.receipts. Nová účtenka ze skenu se zařadí na začátek (unshift) a všechny pozice se posunou,
//  Historie se ale nepřekreslila → ✎ u Albertu otevřel Kaufland a ✕ by SMAZAL JINOU účtenku.
//  Teď nese tlačítko i klíč účtenky (id, u nejstarších datum|obchod|částka) a pozice se ověří.
function rcptKlic(r, bezId) { return !r ? '' : ((r.id && !bezId) ? String(r.id) : '~' + (r.date || '') + '|' + (r.store || '') + '|' + (r.total || 0)).replace(/[\\'"<>&]/g, ''); }   // bez znaků, které by rozbily onclick
function rcptNajdiPos(idx, k) {
  const R = S.receipts || [];
  if(!k) return R[idx] ? idx : -1;
  //  stará účtenka bez id dostane id až při prvním otevření – klíč z data|obchodu|částky platí dál
  const sedi = r => !!r && (rcptKlic(r) === k || (k.charAt(0) === '~' && rcptKlic(r, true) === k));
  if(sedi(R[idx])) return idx;
  return R.findIndex(sedi);
}
window.rcptKlic = rcptKlic; window.rcptNajdiPos = rcptNajdiPos; window.rcptUnikatni = rcptUnikatni; window.rcptUnikKlic = rcptUnikKlic;

//  Přestaví jen záložku Historie (např. po přidání účtenky ze skenu, kdy je vidět záložka Skenovat –
//  dřív Historie zůstala stará: nová účtenka v ní nebyla a pozice nesedily).
function rcptHistorieObnov(zprava) {
  const h = document.getElementById('utab-history-content');
  if(h && !h.querySelector('#receiptEditForm')) {
    const tmp = document.createElement('div'); tmp.innerHTML = buildHistoryTab(rcptUnikatni(S.receipts || []));
    const nove = tmp.firstElementChild;
    if(nove) { nove.style.display = h.style.display; h.replaceWith(nove); }
  }
  if(zprava && typeof showToast === 'function') showToast(zprava);
}
window.rcptHistorieObnov = rcptHistorieObnov;

// Filtrování a řazení v historii
//  v12.40 (Milan): ŽLUTÝ ODDĚLOVAČ MĚSÍCŮ v Historii účtenek – název měsíce, počet a součet viditelných účtenek.
//  Jen při řazení podle data (u řazení podle částky by se měsíce střídaly a čára by nic neoddělovala).
const HIST_MESICE = ['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
function histMesice(rows) {
  const out = {};
  (rows || []).forEach(r => { const m = String(r.date || '').slice(0, 7); const o = out[m] || (out[m] = { n: 0, kc: 0 }); o.n++; o.kc += parseFloat(r.total) || 0; });
  return out;
}
function histOddelovacHTML(m, info) {
  const nazev = /^\d{4}-\d{2}$/.test(m) ? HIST_MESICE[+m.slice(5) - 1] + ' ' + m.slice(0, 4) : 'Bez data';
  const n = info ? info.n : 0, kc = info ? info.kc : 0;
  const slovo = n === 1 ? 'účtenka' : (n >= 2 && n <= 4) ? 'účtenky' : 'účtenek';
  return `<div class="hist-mesic" data-mesic="${m}" style="display:flex;align-items:center;gap:8px;margin:14px 2px 7px;font-size:.78rem">
    <span style="color:#fbbf24;font-weight:800;white-space:nowrap">${nazev}</span>
    <span style="flex:1;height:2px;background:#fbbf24;opacity:.55;border-radius:1px"></span>
    <span style="color:var(--text3);white-space:nowrap">${n} ${slovo} · ${kc.toLocaleString('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2})} Kč</span>
  </div>`;
}
function filterHistory() {
  const storeFilter = (document.getElementById('histStoreFilter')?.value||'').toLowerCase();
  const sortOrder = document.getElementById('histSortOrder')?.value||'date-desc';
  //  v12.40 (Milan): filtr ceny – částka účtenky od / do (prázdné = bez omezení)
  const cislo = id => { const n = parseFloat(String(document.getElementById(id)?.value || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };
  const od = cislo('histAmtMin'), d0 = cislo('histAmtMax');
  const list = document.getElementById('histList');
  if(!list) return;
  list.querySelectorAll('.hist-mesic').forEach(x => x.remove());
  const arr = [...list.querySelectorAll('.hist-row')];

  // Skryj/zobraz dle filtru
  arr.forEach(row => {
    const store = row.dataset.store||'', kc = Math.abs(parseFloat(row.dataset.total) || 0);
    const ok = (!storeFilter || store === storeFilter) && (od == null || kc >= od - 0.005) && (d0 == null || kc <= d0 + 0.005);
    row.style.display = ok ? '' : 'none';
  });

  // Řazení
  const visible = arr.filter(r=>r.style.display!=='none');
  visible.sort((a,b) => {
    const [field, dir] = sortOrder.split('-');
    const va = field==='date' ? (a.dataset.date||'') : parseFloat(a.dataset.total||0);
    const vb = field==='date' ? (b.dataset.date||'') : parseFloat(b.dataset.total||0);
    return dir==='desc' ? (vb>va?1:-1) : (va>vb?1:-1);
  });
  const podleData = sortOrder.startsWith('date');
  const mes = podleData ? histMesice(visible.map(r => ({ date: r.dataset.date, total: r.dataset.total }))) : null;
  let pred = null;
  visible.forEach(r => {
    if (podleData) {
      const m = String(r.dataset.date || '').slice(0, 7);
      if (m !== pred) { pred = m; list.insertAdjacentHTML('beforeend', histOddelovacHTML(m, mes[m])); }
    }
    list.appendChild(r);
  });
  arr.filter(r => r.style.display === 'none').forEach(r => list.appendChild(r));   // skryté na konec (mezi oddělovači by nepřekážely, ale ať je pořadí čisté)
  const p = document.getElementById('histPocet');
  if (p) { const c = +p.dataset.celkem || arr.length; p.textContent = visible.length === c ? `${c} účtenek` : `${visible.length} z ${c} účtenek`; }
}
Object.assign(window, { histMesice, histOddelovacHTML });

// ── Analýza účtenek – stav záložky ──
let _activeUctenkyTab = 'scan'; // výchozí záložka

function toggleHistGroup(id) {
  const el = document.getElementById(id);
  const arrow = document.getElementById(id+'_arrow');
  const bar = document.getElementById(id+'_bar');
  if(!el) return;
  const isOpen = el.style.display !== 'none';
  el.style.display = isOpen ? 'none' : 'block';
  if(bar) bar.style.display = isOpen ? 'none' : 'block';
  if(arrow) arrow.style.transform = isOpen ? '' : 'rotate(90deg)';
}

function toggleHistReceipt(id) {
  const el = document.getElementById(id);
  const arrow = document.getElementById(id+'_arrow');
  if(!el) return;
  const isOpen = el.style.display !== 'none';
  el.style.display = isOpen ? 'none' : 'block';
  if(arrow) arrow.style.transform = isOpen ? '' : 'rotate(90deg)';
  // Zabrání scroll eventu aby zavřel expand na mobilu
  if(!isOpen && el.parentElement) {
    el.parentElement.style.scrollSnapStop = 'always';
  }
}

//  S24 (v11.16, Milan): Free = 3 skeny měsíčně + Skenovat / Učení / Mapa položek /
//  Historie. Nástroje nad účtenkami jsou Premium (💎). Limit skenů hlídá worker
//  (AI_LIMITS.free.receipt = 3), tady je jen zobrazení a brána záložek.
const UCTENKY_PREMIUM_TABS = ['stats','compare','trend','prices','discounts','doklady','stores','polstat'];
const UCTENKY_FREE_SKENY = 3;
function uctenkyMaPremium() { return typeof hasPremiumAccess !== 'function' || hasPremiumAccess(); }
function _utDia() { return uctenkyMaPremium() ? '' : ' <span style="font-size:.62rem" title="Premium">💎</span>'; }
window.uctenkyMaPremium = uctenkyMaPremium;

//  Kolik skenů zbývá (čte aiUsage/{uid}/{YYYY-MM}.receipt – zapisuje worker; S28 v12.25 přesun
//  mimo users/, dřív users/{uid}/aiUsage – ten se čte jen v přechodném měsíci, když nový chybí).
async function uctenkyKvotaObnov() {
  const el = document.getElementById('uctenkyKvota'); if (!el) return;
  if (uctenkyMaPremium()) { el.innerHTML = ''; return; }
  let pouzito = 0;
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if (uid && t) {
      const DB = 'https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app', mes = new Date().toISOString().slice(0, 7);
      const r = await fetch(`${DB}/aiUsage/${uid}/${mes}/receipt.json?auth=${t}`);
      let v = r.ok ? await r.json() : null;
      if (v == null) { const r2 = await fetch(`${DB}/users/${uid}/aiUsage/${mes}/receipt.json?auth=${t}`); v = r2.ok ? await r2.json() : 0; }
      pouzito = v || 0;
    }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:uctenkyKvotaObnov');}
  const zbyva = Math.max(0, UCTENKY_FREE_SKENY - pouzito);
  const d = new Date(); const reset = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  el.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:${zbyva ? 'rgba(96,165,250,.08)' : 'rgba(248,113,113,.08)'};border:1px solid ${zbyva ? 'rgba(96,165,250,.3)' : 'rgba(248,113,113,.35)'};border-radius:10px;padding:9px 12px;margin-bottom:12px;font-size:.78rem;line-height:1.45">
      <span style="flex:1;min-width:200px">${zbyva ? `🆓 Zdarma ti tento měsíc zbývají <b>${zbyva} ze ${UCTENKY_FREE_SKENY}</b> skenů účtenek.` : `🆓 Tento měsíc máš <b>všechny ${UCTENKY_FREE_SKENY} skeny</b> zdarma vyčerpané – další od ${reset.getDate()}. ${reset.getMonth() + 1}.`}
        <span style="color:#a8aec8">S 💎 Premium neomezeně a se všemi nástroji (Zdražování, Srovnání s ČR, Trend…).</span></span>
      <button class="btn btn-sm" onclick="if(typeof showPaywall==='function')showPaywall()">💎 Premium</button></div>`;
}
window.uctenkyKvotaObnov = uctenkyKvotaObnov;

function switchUctenkyTab(tab, btn) {
  if (UCTENKY_PREMIUM_TABS.includes(tab) && !uctenkyMaPremium()) {
    if (btn) { if (typeof showPaywall === 'function') showPaywall(); return; }
    tab = 'scan';                        // obnovení po překreslení: zamčená záložka → Skenovat
  }
  _activeUctenkyTab = tab;
  // FIX (S12.1m): opouštíme záložku → zavři editor účtenky a vyčisti stav
  //  v11.95 (FIX-486): rozpracovaná NOVÁ účtenka ze skenu zůstává (editor zůstal v záložce Skenovat;
  //  dřív se po klepnutí na záložku tváří funkčně, ale účtenka v paměti chyběla). Editor z Historie se zavírá jako dřív.
  window._receiptEditorOpen = false;
  if (!_rpNovaUctenkaOtevrena()) window._editReceipt = null;
  ['scan','learn','mapa','vyrobky','polstat','vyziva','stats','compare','trend','prices','discounts','doklady','stores','history'].forEach(t=>{
    const c=document.getElementById('utab-'+t+'-content');
    const b=document.getElementById('utab-'+t);
    if(c)c.style.display='none';
    if(b)b.classList.remove('active');
  });
  const content=document.getElementById('utab-'+tab+'-content');
  if(content)content.style.display='block';
  //  S23 (TODO-304): náhledy dokladů se stahují z R2 až při otevření záložky,
  //  ne při každém vykreslení Analýzy účtenek.
  if(tab==='doklady' && typeof dokladyNactiNahledy==='function') { dokladyNactiNahledy(); if(typeof dokladyFiltruj==='function') dokladyFiltruj(); }
  if(tab==='doklady' && typeof dokladyPocitadlo==='function') dokladyPocitadlo();   // S25 v11.50
  if(tab==='vyziva' && typeof vyzivaKresli==='function') vyzivaKresli();   // v12.81: 🥗 Výživa
  //  S25 (v11.55): 📦 Moje výrobky – názvy, spojení se zkratkami a karty výrobků se dotáhnou při otevření
  if(tab==='vyrobky' && typeof eanMojeVyrobkyKresli==='function') {
    eanMojeVyrobkyKresli();
    Promise.all([
      typeof eanNactiMojeNazvy==='function' ? eanNactiMojeNazvy() : null,
      typeof eanNactiAliasy==='function' ? eanNactiAliasy() : null,
    ]).then(()=>eanMojeVyrobkyKresli()).catch(()=>{});
  }
  //  S24: komunitní mapa se dotáhne při otevření (když ještě není) a seznam se překreslí.
  if(tab==='mapa' && typeof loadProductMap==='function') Promise.all([
    loadProductMap(),
    typeof loadTaxonomie==='function' ? loadTaxonomie() : null,
    typeof loadTaxRozpocet==='function' ? loadTaxRozpocet() : null,
    typeof eanNactiAliasy==='function' ? eanNactiAliasy() : null,
    typeof eanNactiMojeNazvy==='function' ? eanNactiMojeNazvy() : null,
    typeof loadCoicop==='function' ? loadCoicop() : null,   // S25: číselník CZ-COICOP
    typeof loadProductDB==='function' ? loadProductDB() : null,   // S25: váhy koše ČSÚ na kartě
  ]).then(async ()=>{
    mapaUzivKresli();
    if (typeof eanNaskenovaneKresli === 'function') eanNaskenovaneKresli();   // S25
    //  v11.23: dotáhnout výrobky k čárovým kódům (český název + zařazení) a překreslit.
    if(typeof eanNactiVse==='function') { const n = await eanNactiVse(_mapaUziv.map(z=>z.ean)); if(n) mapaUzivKresli(); }
  }).catch(()=>mapaUzivKresli());
  //  S25: Statistika položek – zařazení potřebuje taxonomii, komunitní mapu a produktovou DB ČSÚ
  if(tab==='polstat' && typeof spRender==='function') {
    spRender();
    Promise.all([
      typeof loadProductMap==='function' ? loadProductMap() : null,
      typeof loadTaxonomie==='function' ? loadTaxonomie() : null,
      typeof loadProductDB==='function' ? loadProductDB() : null,
      typeof loadCoicop==='function' ? loadCoicop() : null,
    ]).then(()=>{ _mapaUziv = mapaUzivData(_mapaUzivReceipts); spRender(); }).catch(()=>spRender());
  }
  const button = btn || document.getElementById('utab-'+tab);
  if(button)button.classList.add('active');
}

// ══════════════════════════════════════════════════════
//  S24 (TODO-312 + TODO-313, PLAN-mapa-produktu F3): MAPA POLOŽEK PRO UŽIVATELE
//  cesta: Účtenky → 🗺️ Mapa položek
//  Jen uživatelovy položky (z jeho účtenek). U každé: co o ní ví komunitní
//  mapa (obecný → konkrétní název, návrh kategorie) a jak ji zařazuje on.
//  Změna tady = jeho volba (categoryMappings, zdroj 'uzivatel'), platí pro
//  DALŠÍ účtenky. Staré účtenky se nepřepisují (mapa je vyhledávací vrstva,
//  ne přepis dat – PLAN, „Dopad na stávající funkce").
// ══════════════════════════════════════════════════════
let _mapaUziv = [];                                 // agregované položky
let _mapaUzivReceipts = [];                         // účtenky bez duplicit (jako ostatní záložky)
let _mapaUzivFiltr = { stav:'vse', hledat:'', oblast:'' };
//  S25 (v11.61, TODO-333, Milan: „karta musí vypadat úplně stejně“): JEDNA karta výrobku všude.
//  Výrobek, který jen naskenuješ a na účtence ho nemáš (📦 Moje výrobky, skener), dostane stejnou
//  kartu jako položka z Mapy položek – přes „syntetickou“ položku bez nákupů. Indexy od MAPA_SYNT,
//  aby se nemíchaly s _mapaUziv (ten se přepočítává z účtenek).
const MAPA_SYNT = 100000;
let _mapaSynt = [];
function _mapaZ(i) { return i >= MAPA_SYNT ? _mapaSynt[i - MAPA_SYNT] : _mapaUziv[i]; }
function mapaSyntPolozka(ean, D) {
  const p = typeof _eanProdukty !== 'undefined' ? _eanProdukty[ean] : null;
  const nazev = (p && p.stav === 'nalezeno' && typeof eanNazevVyrobku === 'function' && eanNazevVyrobku(p, ean)) || ('Kód ' + ean);
  const mapa = typeof rpMapaNavrh === 'function' ? rpMapaNavrh(nazev, D || getData(), ean) : null;
  return { klic: 'ean_' + ean, nazev, pocet: 0, datum: '', catId: '', subcat: '', nakupy: [], ean, baleni: null,
    stav: 'nezarazeno', mapa: mapa || {}, lisiSe: false, maOsobni: false, tax: (mapa && mapa.tax) || null, synt: true };
}
//  Index karty pro kód: položka z účtenek, jinak syntetická.
function mapaKartaIndex(ean, D) {
  ean = String(ean || '').replace(/\D/g, ''); if (!ean) return -1;
  if (!_mapaUziv.length) { try { _mapaUziv = mapaUzivData(_mapaUzivReceipts.length ? _mapaUzivReceipts : ((D || getData()).receipts || []), D); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:mapaKartaIndex');} }
  //  v11.92: přednost má skupina, kde kód nesou samy položky (ne jen odvozený ze zkratky)
  let i = _mapaUziv.findIndex(z => z.klic === 'ean:' + ean);
  if (i < 0) i = _mapaUziv.findIndex(z => z.ean === ean);
  if (i >= 0) return i;
  let j = _mapaSynt.findIndex(z => z.ean === ean);
  if (j < 0) { _mapaSynt.push(mapaSyntPolozka(ean, D)); j = _mapaSynt.length - 1; }
  else _mapaSynt[j] = mapaSyntPolozka(ean, D);   // název / zařazení se mohly mezitím doplnit
  return MAPA_SYNT + j;
}
async function mapaKartaEan(ean) {
  if (typeof eanNactiProdukt === 'function') { try { await eanNactiProdukt(ean); } catch (e) {} }
  const i = mapaKartaIndex(ean);
  if (i >= 0) mapaUzivDetail(i);
}
Object.assign(window, { _mapaZ, mapaKartaIndex, mapaKartaEan, mapaSyntPolozka });
const MAPA_UZIV_LIMIT = 150;

//  Čistý výpočet (bez DOM) – testuje se zvlášť.
//  S27 (v11.92, FIX-485, Milan: „u Mileny se do karty nezapsal alias, kupoval jsem ji ve dvou obchodech“
//  a „BL Luštěninové chipsy 65g – kupoval jsem 3 různé druhy a název zůstal stejný“): skupiny se
//  tvořily podle NÁZVU z účtenky. Stejný výrobek pod dvěma zkratkami = dvě karty (karta podle kódu
//  ukázala jen jednu zkratku); tři výrobky pod jednou zkratkou = jedna karta s posledním kódem.
//  Teď: položka S KÓDEM patří do skupiny podle kódu (klíč „ean:…“), bez kódu dál podle názvu.
function mapaUzivData(receipts, D) {
  D = D || getData();
  const podle = {};
  (receipts||[]).forEach(r => (r.items||[]).forEach(it => {
    const nazev = String(it.name||'').trim();
    const kn = (typeof normName==='function') ? normName(nazev) : nazev.toLowerCase();
    if(!kn || kn.length < 2) return;
    const kodP = String(it.ean || '').replace(/\D/g, '');
    //  v12.12 (TODO-358, Milan: „název Brambory konzumní a 3 aliasy“): ručně spojená zkratka bez kódu patří
    //  do karty, ke které ji uživatel připojil (S.uiCfg.spojeni: zkratka → klíč karty).
    const k = kodP ? 'ean:' + kodP : ((typeof mapaSpojeniKam === 'function' && mapaSpojeniKam(kn)) || kn);
    const d = r.date || '';
    const z = podle[k] || (podle[k] = { klic:k, nazev, pocet:0, datum:'', catId:'', subcat:'', nakupy:[], ean:'', _eanD:'', kodZPolozky: !!kodP });
    z.pocet++;
    //  S24 (v11.09): nákupy pro kartu výrobku – obchod, cena, zkratka, kód.
    z.nakupy.push({ obchod: r.store||'', datum: d, cena: parseFloat(it.price)||0, qty: parseFloat(it.qty)||1,
                    unit: it.unit||'', raw: nazev, ean: it.ean||'', baleni: it.baleni || null,
                    mesto: r.storeCity || '', kraj: r.storeRegion || '' });   // S25: pobočka
    //  v12.08 (Milan: „ráda bych to opravil, jen nevím, ve které účtence to je“): odkaz na účtenku a položku
    //  pro „Otevřít účtenku“ a „Opravit název“ v kartě. Neviditelné pro JSON (nekopíruje se nikam).
    Object.defineProperties(z.nakupy[z.nakupy.length - 1], { _r: { value: r }, _it: { value: it } });
    if(it.baleni && d >= (z._balD||'')) { z.baleni = it.baleni; z._balD = d; }   // S25: gramáž zvlášť
    if(it.ean && d >= z._eanD) { z.ean = it.ean; z._eanD = d; }
    if(d >= z.datum) { z.datum = d; z.nazev = nazev; z.catId = it.itemCatId||''; z.subcat = it.itemSubcat||''; }
  }));
  const nk = (typeof rpNakupCat==='function') ? rpNakupCat(D) : null;
  return Object.values(podle).map(z => {
    const osobniZaznam = (typeof lookupCategoryMapping==='function') ? lookupCategoryMapping(z.nazev) : null;
    const osobni = rpOsobniVolba(osobniZaznam, D);
    //  v11.23: kód z položky nebo z vlastního spojení obchod+zkratka → výrobek → taxonomie.
    let eanZ = z.ean;
    if(!eanZ && typeof eanAliasPro === 'function') { for(const n of z.nakupy) { eanZ = eanAliasPro(n.obchod, n.raw); if(eanZ) break; } }
    const mapa = rpMapaNavrh(z.nazev, D, eanZ);
    let catId, subcat, stav;
    if(osobni) {
      catId = osobni.id; stav = 'moje';
      subcat = (osobniZaznam.subcat && (osobni.subs||[]).includes(osobniZaznam.subcat)) ? osobniZaznam.subcat : '';
    } else if(mapa && mapa.catId) {
      catId = mapa.catId; subcat = mapa.subcat; stav = 'mapa';
    } else {
      catId = z.catId; subcat = z.subcat; stav = 'odhad';
    }
    if(stav !== 'moje' && (!catId || (nk && catId === nk.id))) stav = 'nezarazeno';
    const lisiSe = !!(osobni && mapa && mapa.catId && mapa.catId !== osobni.id);
    //  Kód: z položky účtenky, jinak z vlastního spojení „obchod + zkratka → EAN".
    const ean = eanZ;
    z.nakupy.sort((a,b) => (b.datum||'').localeCompare(a.datum||''));
    const baleni = z.baleni || (typeof baleniZNazvu === 'function' ? baleniZNazvu(z.nazev) : null);
    return { ...z, ean, baleni, catId, subcat, stav, mapa, lisiSe, maOsobni: !!osobniZaznam, tax: (mapa && mapa.tax) || null, hlavniNazev: typeof mapaSpojeniNazev === 'function' ? mapaSpojeniNazev(z.klic) : '' };
  }).sort((a,b) => b.pocet - a.pocet || a.nazev.localeCompare(b.nazev, 'cs'));
}
window.mapaUzivData = mapaUzivData;

//  Statistika taxonomie nad uživatelovými položkami (čistá funkce).
function mapaUzivStatistiky(seznam) {
  const s = seznam || [];
  const obl = {}, pod = new Set(), obec = new Set(), obch = new Set();
  let vTax = 0, sKodem = 0;
  s.forEach(z => {
    if(z.tax) {
      vTax++; pod.add(z.tax.podId); obec.add(z.tax.id);
      const o = obl[z.tax.oblastId] || (obl[z.tax.oblastId] = { id:z.tax.oblastId, nazev:z.tax.oblastNazev, ikona:z.tax.ikona, pocet:0 });
      o.pocet++;
    }
    if(z.ean) sKodem++;
    (z.nakupy||[]).forEach(n => { const o = (typeof normalizeStoreName==='function') ? normalizeStoreName(n.obchod) : n.obchod; if(o) obch.add(String(o).toLowerCase()); });
  });
  return { polozek: s.length, vTax, mimo: s.length - vTax, pct: s.length ? Math.round(vTax / s.length * 100) : 0,
    oblasti: Object.values(obl).sort((a,b) => b.pocet - a.pocet), podkategorii: pod.size, obecnych: obec.size,
    obchodu: obch.size, sKodem };
}
window.mapaUzivStatistiky = mapaUzivStatistiky;

function mapaUzivFiltruj(seznam, f) {
  const q = (typeof normName==='function') ? normName(f.hledat||'') : String(f.hledat||'').toLowerCase();
  return seznam.filter(z => {
    //  S24 (T3): 'tax' / 'mimo' = v taxonomii / mimo ni; ostatní = stav rozpočtové kategorie.
    if(f.stav === 'tax') { if(!z.tax) return false; }
    else if(f.stav === 'mimo') { if(z.tax) return false; }
    else if(f.stav === 'bezkodu') { if(z.ean) return false; }
    else if(f.stav !== 'vse' && z.stav !== f.stav) return false;
    if(f.oblast && (!z.tax || z.tax.oblastId !== f.oblast)) return false;
    if(!q) return true;
    //  v11.92: skupina podle kódu má klíč „ean:…“ – hledá se i ve všech názvech z účtenek
    const kde = [z.klic, z.nazev, ...(z.nakupy || []).map(n => n.raw), z.mapa?.obecny, z.mapa?.konkretni, z.tax?.podNazev, z.tax?.oblastNazev].filter(Boolean)
      .map(t => (typeof normName==='function') ? normName(t) : String(t).toLowerCase()).join(' ');
    return kde.includes(q);
  });
}
window.mapaUzivFiltruj = mapaUzivFiltruj;

function mapaUzivPocty() {
  const p = { vse:_mapaUziv.length, tax:0, mimo:0, moje:0, bezkodu:0 };
  _mapaUziv.forEach(z => { if(z.tax) p.tax++; else p.mimo++; if(z.stav==='moje') p.moje++; if(!z.ean) p.bezkodu++; });
  return p;
}

const _mapaVelke = t => { t = String(t||''); return t.charAt(0).toLocaleUpperCase('cs') + t.slice(1); };
const _mapaKc = v => (Math.round(v*100)/100).toLocaleString('cs-CZ', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' Kč';

function buildMapaTab(receipts) {
  _mapaUzivReceipts = receipts || [];
  _mapaUziv = mapaUzivData(receipts);
  if(!['vse','tax','mimo','moje','bezkodu'].includes(_mapaUzivFiltr.stav)) _mapaUzivFiltr.stav = 'vse';
  return `<div id="utab-mapa-content" style="display:none">
    <div class="card"><div class="card-body">
      <div style="font-weight:700;font-size:.95rem;margin-bottom:4px">🗺️ Mapa položek</div>
      <div style="font-size:.76rem;color:#a8aec8;line-height:1.5;margin-bottom:12px">
        Co doopravdy kupuješ: každá položka z účtenek zařazená do <b style="color:var(--text)">taxonomie výrobků</b>. Podle ní se počítají statistiky, zdražování a inflace. Klepni na položku pro kartu s podrobnostmi.
      </div>
      ${_mapaUziv.length ? `
      <div id="mapaUzivStat">${mapaUzivStatHTML()}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 8px" id="mapaUzivFiltry">${mapaUzivFiltryHTML()}</div>
      <input id="mapaUzivHledat" type="search" placeholder="🔍 Hledat výrobek, obecný název nebo podkategorii…" value="${escHtml(_mapaUzivFiltr.hledat)}"
        oninput="mapaUzivHledej(this.value)" autocomplete="off"
        style="width:100%;box-sizing:border-box;background:var(--surface2);border:1px solid var(--border);border-radius:9px;padding:9px 11px;color:var(--text);font-size:.82rem;margin-bottom:10px">
      <div id="mapaUzivSeznam">${mapaUzivSeznamHTML()}</div>
      <div id="mapaPrerazeni" style="margin-top:14px">${mapaPrerazeniTlacitko()}</div>
      <div id="mapaUzivPrevod" style="margin-top:14px"></div>`
      : `<div class="empty"><div class="ei">🗺️</div><div class="et">Zatím žádné položky</div>
         <div style="font-size:.76rem;color:#a8aec8;margin-top:6px">Naskenuj účtenku a položky se tu objeví.</div></div>`}
    </div></div>
    ${typeof eanSpojeniHTML === 'function' ? eanSpojeniHTML() : ''}${/* v12.72: 🔗 Moje spojení kódů */''}
    </div>`;
}

function mapaUzivStatHTML() {
  const st = mapaUzivStatistiky(_mapaUziv);
  const tax = (typeof taxData === 'function' && taxData()) || null;
  const celkPod = tax ? tax.oblasti.reduce((a,o) => a + o.podkategorie.length, 0) : 0;
  const celkObec = (typeof taxSeznam === 'function') ? taxSeznam().length : 0;
  const dl = (l, v, p) => `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:9px 11px">
      <div style="font-size:.66rem;color:#a8aec8">${l}</div>
      <div style="font-size:1.15rem;font-weight:800;color:var(--text)">${v}</div>
      ${p ? `<div style="font-size:.62rem;color:#8b93ad">${p}</div>` : ''}</div>`;
  const chip = o => `<button class="tx-filt-btn${_mapaUzivFiltr.oblast===o.id?' active':''}" onclick="mapaUzivOblast('${escHtml(o.id)}')">${typeof ffIkonaOblasti === 'function' ? ffIkonaOblasti(o.id, 15) + ' ' + escHtml(o.nazev) : escHtml(o.ikona+' '+o.nazev)} <span style="opacity:.7">${o.pocet}</span></button>`;
  return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;font-size:.8rem;margin-bottom:6px">
        <span style="color:var(--text);font-weight:700">🧭 V taxonomii ${st.vTax} z ${st.polozek}</span>
        <span style="color:${st.pct>=80?'var(--income)':st.pct>=50?'#fbbf24':'#f87171'};font-weight:700">${st.pct} %</span></div>
      <div style="height:8px;border-radius:4px;background:var(--border);overflow:hidden"><div style="width:${st.pct}%;height:100%;background:linear-gradient(90deg,#60a5fa,#34d399)"></div></div>
      <div style="font-size:.68rem;color:#a8aec8;margin-top:5px">${st.mimo ? st.mimo + ' položek zatím čeká na zařazení' : 'Všechno zařazeno 🎉'}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px;margin-bottom:10px">
      ${dl('Obecné názvy', st.obecnych, celkObec ? 'z ' + celkObec + ' v taxonomii' : '')}
      ${dl('Podkategorie', st.podkategorii, celkPod ? 'z ' + celkPod : '')}
      ${dl('Oblasti', st.oblasti.length, 'z 13')}
      ${dl('Obchody', st.obchodu, '')}
      ${dl('S čárovým kódem', st.sKodem, st.polozek ? Math.round(st.sKodem/st.polozek*100) + ' %' : '')}
    </div>
    ${st.oblasti.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${_mapaUzivFiltr.oblast ? `<button class="tx-filt-btn" onclick="mapaUzivOblast('')">✕ Všechny oblasti</button>` : ''}${st.oblasti.map(chip).join('')}</div>` : ''}`;
}

function mapaUzivFiltryHTML() {
  const p = mapaUzivPocty();
  return [['vse','Vše'],['tax','🧭 V taxonomii'],['mimo','📦 Mimo taxonomii'],['bezkodu','📷 Bez kódu'],['moje','✋ Moje volby']].map(([id,t]) =>
    `<button class="tx-filt-btn${_mapaUzivFiltr.stav===id?' active':''}" onclick="mapaUzivStav('${id}')">${t} <span style="opacity:.7">${p[id]}</span></button>`).join('');
}

//  Převodní tabulka: jen podkategorie, které se v uživatelových položkách
//  opravdu vyskytují (ne všech 139). Výchozí hodnota = kategorie z taxonomie.
function mapaUzivPrevodData(seznam, D) {
  D = D || getData();
  const pods = {};
  (seznam||[]).forEach(z => {
    if(!z.tax) return;
    const p = pods[z.tax.podId] || (pods[z.tax.podId] = { podId:z.tax.podId, nazev:z.tax.podNazev, ikona:z.tax.ikona, oblastId:z.tax.oblastId, oblast:z.tax.oblastNazev, vychozi:z.tax.rozpocet, polozek:0 });
    p.polozek++;
  });
  return Object.values(pods).map(p => ({ ...p,
    vlastni: (typeof taxRozpocetUzivatel === 'function') ? taxRozpocetUzivatel(p.podId) : '',
    vychoziKat: (D.categories||[]).find(c => c.id === p.vychozi) || null,
  })).sort((a,b) => a.oblast.localeCompare(b.oblast,'cs') || b.polozek - a.polozek);
}
window.mapaUzivPrevodData = mapaUzivPrevodData;

function mapaUzivPrevodHTML() {
  const D = getData();
  const radky = mapaUzivPrevodData(_mapaUziv, D);
  if(!radky.length) return '';
  const cats = (D.categories||[]).filter(c=>c.type==='expense'||c.type==='both'||!c.type);
  const upraveno = radky.filter(r => r.vlastni).length;
  return `<details style="background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:8px 10px">
    <summary style="cursor:pointer;font-size:.8rem;font-weight:600;color:var(--text)">💼 Podkategorie → rozpočet <span style="font-weight:400;color:#a8aec8">· ${radky.length} podkategorií${upraveno ? ' · ' + upraveno + ' upraveno' : ''}</span></summary>
    <div style="font-size:.7rem;color:#a8aec8;margin:6px 0 4px">Kam se položky z dané podkategorie započítají v rozpočtu. „Výchozí" = návrh taxonomie.</div>
    ${radky.map(r => `<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--border);flex-wrap:wrap">
        <span style="flex:1;min-width:150px;font-size:.78rem;color:var(--text)">${typeof ffIkonaTax === 'function' ? rpIkTax(r, 16) + ' ' + escHtml(r.nazev) : escHtml(r.ikona+' '+r.nazev)} <span style="color:#a8aec8;font-size:.68rem">· ${r.polozek}×</span></span>
        <select data-pod="${escHtml(r.podId)}" onchange="mapaUzivPrevod(this.getAttribute('data-pod'),this.value)"
          style="background:var(--bg);border:1px solid ${r.vlastni?'var(--income)':'var(--border)'};border-radius:7px;padding:5px 4px;color:var(--text);font-size:.72rem;max-width:190px">
          <option value="">Výchozí: ${escHtml(r.vychoziKat ? (r.vychoziKat.icon||'')+' '+r.vychoziKat.name : '—')}</option>
          ${cats.map(c=>`<option value="${escHtml(c.id)}"${c.id===r.vlastni?' selected':''}>${escHtml((c.icon||'')+' '+c.name)}</option>`).join('')}
        </select>
      </div>`).join('')}
  </details>`;
}

//  Seznam: taxonomie je hlavní informace (velký titulek), rozpočet je v kartě.
function mapaUzivSeznamHTML() {
  const vyber = mapaUzivFiltruj(_mapaUziv, _mapaUzivFiltr);
  if(!vyber.length) return '<div style="font-size:.78rem;color:#a8aec8;padding:10px 0">Nic neodpovídá filtru.</div>';
  const radky = vyber.slice(0, MAPA_UZIV_LIMIT).map(z => {
    const i = _mapaUziv.indexOf(z);
    const _lk = mapaKartaLok(z);   // v11.60: název opsaný z obalu má přednost
    const titul = z.hlavniNazev || _lk.nazevObal || _lk.nazevPopisek || (z.tax ? _mapaVelke(z.tax.nazev) : z.nazev);   // v13.11: přední strana před CZ popiskem   // v12.12: hlavní název spojené karty
    const podtitul = z.tax
      ? escHtml(typeof ffIkonaDlazdice === 'function' ? [z.tax.oblastNazev, z.tax.podNazev, z.tax.nazev].join(' › ') : rpTaxRetez(z.mapa)) + (z.mapa.zdrojTax==='nazev' ? ' <span style="font-size:.64rem;color:#8b93ad">(podle názvu)</span>' : z.mapa.zdrojTax==='ean' ? ' <span style="font-size:.64rem;color:#8b93ad">(podle kódu)</span>' : '')
      : (z.mapa && (z.mapa.obecny || z.mapa.konkretni)) ? '🗺️ ' + escHtml([z.mapa.obecny, z.mapa.konkretni].filter(Boolean).join(' → '))
      : '<span style="color:#8b93ad">Zatím mimo taxonomii – zařadí ji admin v komunitní mapě.</span>';
    return `<div onclick="mapaUzivDetail(${i})" role="button" tabindex="0"
      style="display:flex;gap:10px;align-items:center;padding:10px 11px;border:1px solid var(--border);border-radius:11px;margin-bottom:6px;background:var(--surface2);cursor:pointer">
      ${rpIkDlazdice(z.tax, 38, 22, 'width:36px;height:36px;border-radius:10px;background:var(--bg);display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0')}
      <div style="flex:1;min-width:0">
        <div style="font-size:.95rem;font-weight:700;color:var(--text);overflow-wrap:anywhere">${escHtml(titul)}</div>
        <div style="font-size:.76rem;color:#c3c8dc;margin-top:1px">${podtitul}</div>
        ${z.tax ? `<div style="font-size:.68rem;color:#8b93ad;margin-top:1px;overflow-wrap:anywhere">${escHtml(z.nazev)}${z.mapa.konkretni ? ' · ' + escHtml(z.mapa.konkretni) : ''}</div>` : ''}
      </div>
      <div style="text-align:right;flex-shrink:0">
        <div style="font-size:.72rem;color:#a8aec8">${z.pocet}×</div>
        ${z.ean ? '<div title="Má čárový kód" style="font-size:.68rem;color:var(--income)">▮▮ kód</div>' : ''}
      </div>
      <span style="color:#8b93ad">›</span>
    </div>`;
  }).join('');
  const zbytek = vyber.length > MAPA_UZIV_LIMIT
    ? `<div style="font-size:.74rem;color:#a8aec8;padding:10px 0">Zobrazeno ${MAPA_UZIV_LIMIT} z ${vyber.length} – zúž výběr hledáním.</div>` : '';
  return radky + zbytek;
}

// ── KARTA VÝROBKU (S24, v11.09) ──
//  Klepnutí na položku. Identita (fotka, název, značka, gramáž, kód), zdraví
//  (Nutri-Score, NOVA, éčka, semafor živin), zařazení v taxonomii, vlastní
//  nákupy napříč obchody a až na konci rozpočet. Data o výrobku jen když má kód.
function mapaUzivCenaZaJednotku(n) {
  if(!n || !n.cena) return null;
  if(n.unit === 'kg' || n.unit === 'l') return { cena: n.cena, j: n.unit };
  if(n.qty && Math.abs(n.qty - Math.round(n.qty)) > 1e-9) return { cena: n.cena, j: 'kg' };   // S25: vážené zboží – cena je za kg
  //  S25: gramáž ze samostatného pole, jinak z názvu
  const b = n.baleni || ((typeof normQty === 'function') ? (q => q ? { m: q.hodnota, j: q.jednotka } : null)(normQty(n.raw)) : null);
  if(!b || !b.m) return null;
  if(b.j === 'g') return { cena: n.cena / b.m * 1000, j: 'kg' };
  if(b.j === 'ml') return { cena: n.cena / b.m * 1000, j: 'l' };
  return null;
}
window.mapaUzivCenaZaJednotku = mapaUzivCenaZaJednotku;

//  Poslední nákup v každém obchodě (čistá funkce).
function mapaUzivObchody(z) {
  const po = {};
  (z.nakupy||[]).forEach(n => {
    const o = ((typeof normalizeStoreName==='function') ? normalizeStoreName(n.obchod) : n.obchod) || 'Neznámý obchod';
    if(!po[o] || (n.datum||'') > (po[o].datum||'')) po[o] = { ...n, obchodNazev: o, jednotka: mapaUzivCenaZaJednotku(n) };
  });
  //  v11.82: „Frydek Mistek“ z jedné účtenky = „Frýdek Místek“ z druhé – ukázat podobu s diakritikou.
  const bez = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const mesta = {}; (z.nakupy || []).forEach(n => { if (!n.mesto) return; const k = bez(n.mesto); if (!mesta[k] || /[^\x00-\x7f]/.test(n.mesto)) mesta[k] = n.mesto; });
  Object.values(po).forEach(n => { if (n.mesto && mesta[bez(n.mesto)]) n.mesto = mesta[bez(n.mesto)]; });
  const s = Object.values(po).sort((a,b) => (a.cena||1e9) - (b.cena||1e9));
  return s;
}
window.mapaUzivObchody = mapaUzivObchody;

//  S25: štítek položky = poslední štítek, který má položka se stejným názvem na účtenkách
//  (uživatelův přepis má přednost), jinak štítek skupiny ČSÚ.
function mapaStitek(nazev, D) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const k = nn(nazev); let tag = '';
  ((D || S).receipts || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).some(r => (r.items || []).some(it => {
    if (it && it.tag && nn(it.name) === k) { tag = it.tag; return true; } return false; }));
  if (!tag && typeof productGroupLookup === 'function') { const g = productGroupLookup(nazev); if (g && g.tag) tag = g.tag; }   // v11.34: model ČSÚ
  return tag;
}
window.mapaStitek = mapaStitek;

//  S25: části karty podle návrhu produktového katalogu (čistá funkce – jen z existujících dat).
function mapaKartaKatalog(z, p, produkt, radek, gram) {
  const e = s => escHtml(String(s == null ? '' : s));
  const JAZ = { cs:'čeština', sk:'slovenština', en:'angličtina', de:'němčina', pl:'polština', hu:'maďarština', fr:'francouzština', it:'italština', es:'španělština', nl:'nizozemština', at:'němčina' };
  const fmtD = d => d ? String(d).split('-').reverse().join('. ') : '';
  // Názvy a aliasy
  const moje = z.ean && typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[z.ean] && _eanMojeNazvy[z.ean].nazev;
  const cesky = p ? (moje || (p.nazevCesky ? p.nazev : (p.nazevCs || ''))) : '';
  const zdrojCz = moje ? 'tvůj název' : p && p.nazevCesky ? 'z databáze' : p && p.nazevCs ? 'návrh AI' : '';
  const aliasy = {};
  (z.nakupy || []).forEach(n => { const k = (n.raw || '').trim(); if (!k) return;
    const a = aliasy[k] || (aliasy[k] = { raw: k, obchody: new Set(), pocet: 0 }); a.pocet++;
    if (n.obchod) a.obchody.add(n.obchod + (n.mesto ? ' (' + n.mesto + ')' : '')); });   // S25: + město pobočky
  const al = Object.values(aliasy).sort((a, b) => b.pocet - a.pocet);
  //  S25 (krok 2): názvy ZVLÁŠŤ – originál, na obalu, český z databáze, AI překlad, tvůj; nahoře ten, který appka používá
  let nazvy = '';
  const sed = t => ` <span style="color:#a8aec8">${t}</span>`;
  if (cesky) nazvy += radek('Používá se', '<b>' + e(cesky) + '</b>' + (zdrojCz ? sed('· ' + zdrojCz) : ''));
  if (p && p.nazev && !p.nazevCesky) nazvy += radek('Originální název', e(p.nazev) + (p.jazyk && JAZ[p.jazyk] ? sed('(' + JAZ[p.jazyk] + ')') : ''));
  if (p && p.nazevObal) nazvy += radek('Název na obalu', e(p.nazevObal) + sed('· 📸 fotka'));
  if (p && p.nazevCesky && p.nazev) nazvy += radek('Český z databáze', e(p.nazev));
  if (p && p.nazevCs) nazvy += radek('Překlad AI', e(p.nazevCs) + (p.nazevCsZdroj === 'foto' ? sed('· z fotky obalu') : p.nazevCsZdroj === 'admin' ? sed('· schválil admin') : ''));
  if (moje) nazvy += radek('Tvůj název', e(moje));
  if (p && (p.nazvyJine || []).length) nazvy += radek('Jiné názvy', e(p.nazvyJine.join(' · ')));
  if (al.length) nazvy += `<div style="font-size:.72rem;color:#a8aec8;margin:6px 0 3px">Názvy z účtenek (aliasy)</div>` + al.map(a =>
    `<div style="display:flex;justify-content:space-between;gap:8px;font-size:.74rem;padding:2px 0"><span style="font-family:monospace;overflow-wrap:anywhere">${e(a.raw)}</span><span style="color:#a8aec8;white-space:nowrap">${e([...a.obchody].join(', '))}${a.pocet > 1 ? ' · ' + a.pocet + '×' : ''}</span></div>`).join('');
  // Výrobek a balení
  let vyr = '';
  if (gram) vyr += radek('Množství', e(gram) + sed(p && p.mnozstvi ? '· databáze' : '· z účtenky'));
  if (p) {
    if (p.znacka) vyr += radek('Značka', e(p.znacka));
    if (p.vyrobce) vyr += radek('Výrobce', e(p.vyrobce));
    if (p.konkretni || p.obecny) vyr += radek('Druh výrobku', e(p.konkretni || p.obecny));

    if ((p.obal || []).length) vyr += radek('Obal', e(p.obal.join(', ')));
    if (p.puvod) vyr += radek('Země původu', e(p.puvod));
    if ((p.zeme || []).length) vyr += radek('Prodává se v', e(p.zeme.join(', ')));
    if ((p.kategorie || []).length) vyr += radek('Kategorie (OFF)', `<span style="font-size:.72rem">${e(p.kategorie.slice(-3).join(' › '))}</span>`);
  }
  // Identifikace a zdroje
  let zdr = '';
  if (z.ean) zdr += radek('Kód (GTIN)', `<span style="font-family:monospace">${e(z.ean)}</span> <span style="color:#a8aec8">GTIN-${String(z.ean).length}</span>`);
  if (p && p.zdroj) zdr += radek('Zdroj údajů', e(p.zdroj) + (p.kdy ? ` <span style="color:#a8aec8">· načteno ${new Date(p.kdy).toLocaleDateString('cs-CZ')}</span>` : ''));
  if (p && (p.nutriceObal || p.nutrice)) zdr += radek('Živiny', p.nutriceObal ? (typeof eanZivinyZdroj === 'function' ? eanZivinyZdroj(p.nutriceObal) : '📸 fotka obalu') : 'databáze');
  if (p && (p.slozeniObal || p.slozeni)) zdr += radek('Složení', p.slozeniObal ? '📸 fotka obalu' : (p.slozeniCesky ? 'databáze (česky)' : 'databáze (nečesky)'));
  if (z.tax) zdr += radek('Zařazení', z.mapa && z.mapa.zdrojTax === 'ean' ? 'podle čárového kódu' : z.mapa && z.mapa.zdrojTax === 'nazev' ? 'podle názvu (odhad)' : 'komunitní mapa');
  const data = (z.nakupy || []).map(n => n.datum).filter(Boolean).sort();
  if (data.length) zdr += radek('Poprvé / naposledy', `${fmtD(data[0])} · ${fmtD(data[data.length - 1])}`);
  if (produkt && produkt.stav === 'nenalezeno') zdr += radek('Databáze', '<span style="color:#fbbf24">výrobek zatím nezná</span>');
  return { nazvy, vyrobek: vyr, zdroje: zdr };
}
window.mapaKartaKatalog = mapaKartaKatalog;

//  S25: kód CZ-COICOP v zápisu ČSÚ + název nejhlubší úrovně + cesta číselníkem
function mapaCoicopHTML(code) {
  if (typeof coicopCesta !== 'function') return escHtml(String(code || ''));
  const c = coicopCesta(code); const k = coicopNorm(code);
  if (!c.length) return escHtml(k);
  const posl = c[c.length - 1];
  return `<b>${escHtml(posl.kod)}</b> ${escHtml(posl.nazev)}`
    + (c.length > 1 ? `<div style="font-size:.64rem;color:#8b93ad;line-height:1.4;margin-top:2px">${c.slice(0, -1).map(x => escHtml(x.kod + ' ' + x.nazev)).join(' › ')}</div>` : '');
}
window.mapaCoicopHTML = mapaCoicopHTML;

//  S25 (Milan): koš ČSÚ jen jednou. Stejný kód jako COICOP (nebo jeho nadřazená úroveň) →
//  jen řádek s váhou; jiný kód → celé zařazení koše. Váha ‰ = kolik z každých 1000 Kč
//  výdajů průměrné domácnosti připadá na tuto skupinu (podíl v indexu inflace).
//  S25 (Milan): v řádku COICOP oficiální váha podtřídy z koše ČSÚ + TVŮJ podíl z účtenek.
//  Váha ČSÚ (‰) je ze VŠECH výdajů domácnosti, účtenky jsou hlavně potraviny – proto se
//  srovnává uvnitř stejného oddílu: kolik % útrat za potraviny jde na tuto podtřídu
//  u průměrné domácnosti (ČSÚ) a u tebe (účtenky za zvolené období, výchozí 12 měsíců).
function mapaVahaPodtridy(kod4) {
  if (typeof _productDB === 'undefined' || !_productDB || !_productDB.groups || typeof coicopNorm !== 'function') return null;
  const k = Object.keys(_productDB.groups).find(g => coicopNorm(g) === kod4);
  return k && _productDB.groups[k].w ? _productDB.groups[k].w : null;
}
//  S28 (v12.22, FIX-500, Milan: „+1316 % proti průměru za 3 balení kapesníků nedává smysl, výpočet bude špatně“):
//  váha oddílu se sčítala přes VŠECHNY úrovně číselníku (skupina 05.1 + třída 05.11 + podtřída 05.111 …),
//  takže vycházela ~3× větší (oddíl 05: 153,7 ‰ místo 51,2 ‰) a „Váha ČSÚ“ v kartě ~3× menší.
//  Teď vlastní váha oddílu z koše ČSÚ; když chybí, součet jen podtříd (nejnižší úroveň).
function mapaVahaOddilu(odd) {
  if (typeof _productDB === 'undefined' || !_productDB || !_productDB.groups || typeof coicopNorm !== 'function') return null;
  const g = Object.entries(_productDB.groups);
  const vlastni = g.find(([k]) => coicopNorm(k) === odd);
  if (vlastni && vlastni[1].w > 0) return vlastni[1].w;
  const s = g.filter(([k]) => { const n = coicopNorm(k); return n.startsWith(odd + '.') && n.split('.').length === 4; }).reduce((a, [, x]) => a + (x.w || 0), 0);
  return s || null;
}
//  S25 (Milan): období pro „tvůj podíl" volitelné – výchozí posledních 12 měsíců (váhy ČSÚ jsou
//  roční, celý rok nezkreslí sezónnost), dál jednotlivé roky z účtenek nebo vše. Období je vidět na kartě.
let _mapaVahaObdobi = '12';
function mapaVahaRadky(D) {
  if (typeof spRadky !== 'function' || typeof _mapaUziv === 'undefined') return [];
  return spRadky(typeof _mapaUzivReceipts !== 'undefined' && _mapaUzivReceipts.length ? _mapaUzivReceipts : ((D || getData()).receipts || []), _mapaUziv, D || getData());
}
function mapaVahaRoky(r) { return [...new Set(r.map(x => String(x.mesic || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)))].sort().reverse(); }
function mapaVahaObdobiNazev(o) { return o === 'vse' ? 'celou dobu' : /^\d{4}$/.test(o) ? 'rok ' + o : o === '3' ? 'poslední 3 měsíce' : o === '6' ? 'posledních 6 měsíců' : 'posledních 12 měsíců'; }
function mapaMujPodil(kod4, D, obdobi) {   // {podtrida, oddil, pocet} v Kč z účtenek za zvolené období
  const o = obdobi || _mapaVahaObdobi;
  let r = mapaVahaRadky(D);
  r = mapaVyberObdobi(r, o);   // S25 (v11.56): 3 / 6 / 12 měsíců, rok, vše – jedno místo pro výběr období
  const odd = kod4.slice(0, 2);
  const sum = fn => r.filter(fn).reduce((a, x) => a + x.castka, 0);
  return { podtrida: sum(x => x.coicop && (x.coicop === kod4 || x.coicop.startsWith(kod4 + '.'))), oddil: sum(x => x.coicop && x.coicop.startsWith(odd + '.')) };
}
function mapaVahaObdobi(v) { _mapaVahaObdobi = v || '12'; if (typeof _mapaKartaI !== 'undefined' && _mapaKartaI >= 0 && typeof mapaUzivDetail === 'function') mapaUzivDetail(_mapaKartaI); }
window.mapaVahaObdobi = mapaVahaObdobi;
function mapaVahaHTML(code, D) {
  if (typeof coicopNorm !== 'function') return '';
  const kod4 = coicopNorm(code).split('.').slice(0, 4).join('.'); if (kod4.split('.').length < 4) return '';
  const odd = kod4.slice(0, 2);
  const w = mapaVahaPodtridy(kod4), wOdd = mapaVahaOddilu(odd), m = mapaMujPodil(kod4, D);
  if (w == null) return '';
  const f = v => (Math.round(v * 10) / 10).toLocaleString('cs-CZ');
  const kc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
  const csuPct = wOdd ? w / wOdd * 100 : null, mujPct = m && m.oddil > 0 ? m.podtrida / m.oddil * 100 : null;
  const oddN = ((typeof coicopNazev === 'function' && coicopNazev(odd)) || 'oddílu ' + odd).toLowerCase();
  const roky = mapaVahaRoky(mapaVahaRadky(D));
  const opt = [['12', 'posledních 12 měsíců'], ...roky.map(y => [y, 'rok ' + y]), ['vse', 'celá doba']];
  const sel = `<select onchange="mapaVahaObdobi(this.value)" style="font-size:.66rem;padding:1px 4px;background:#1a1f35;color:#e8eaf0;border:1px solid #2d3555;border-radius:6px">${opt.map(([v, n]) => `<option value="${v}"${v === _mapaVahaObdobi ? ' selected' : ''}>${escHtml(n)}</option>`).join('')}</select>`;
  return `<div style="font-size:.68rem;margin-top:3px;line-height:1.5" title="Váha ČSÚ: z každých 1 000 Kč všech výdajů průměrné domácnosti (stálé váhy spotřebního koše, podle nich se počítá inflace). Srovnání uvnitř oddílu: jaká část útrat za ${escHtml(oddN)} jde na tuto podtřídu – u průměrné domácnosti a u tebe.">
    <span style="color:#fbbf24">váha ČSÚ ${f(w)} ‰</span> <span style="color:#8b93ad">ze všech výdajů · podtřída ${escHtml(kod4)}</span>
    ${csuPct != null && mujPct != null ? `<br><span style="color:#8b93ad">z útrat za ${escHtml(oddN)}:</span> <span style="color:#fbbf24">průměr ${f(csuPct)} %</span> · <span style="color:#4ade80">ty ${f(mujPct)} %</span>
      <span style="color:${mujPct > csuPct * 1.25 ? '#f87171' : mujPct < csuPct * 0.8 ? '#4ade80' : '#a8aec8'}">(${mujPct >= csuPct ? '+' : ''}${Math.round((mujPct - csuPct) / csuPct * 100)} %)</span>
      <br><span style="color:#8b93ad">tvůj podíl: ${kc(m.podtrida)} z ${kc(m.oddil)} · počítá se z účtenek za ${escHtml(mapaVahaObdobiNazev(_mapaVahaObdobi))}</span>`
      : `<br><span style="color:#8b93ad">tvůj podíl: za ${escHtml(mapaVahaObdobiNazev(_mapaVahaObdobi))} nejsou účtenky z tohoto oddílu</span>`}
    <div style="margin-top:2px;color:#8b93ad">období: ${sel}</div></div>`;
}
window.mapaVahaHTML = mapaVahaHTML;

function mapaKosRadek(pg, taxKod, radek) {
  if (!pg || !pg.group) return '';
  const kod = typeof pgKodCsu === 'function' ? pgKodCsu(pg.code) : pg.code;
  const tk = taxKod && typeof coicopNorm === 'function' ? coicopNorm(taxKod) : '';
  const w = pg.w ? String(Math.round(pg.w * 100) / 100).replace('.', ',') : '';
  const vaha = w ? `<span title="Z každých 1 000 Kč výdajů průměrné domácnosti jde ${w} Kč na tuto skupinu – tak moc ovlivňuje inflaci.">${w} ‰</span>` : '';
  if (tk && (tk === kod || tk.startsWith(kod + '.'))) return vaha ? radek('Váha v koši ČSÚ', vaha + ` <span style="color:#a8aec8">· ${pg.w.toFixed(2).replace('.', ',')} Kč z každých 1 000 Kč útrat</span>`) : '';
  return radek('Spotřební koš ČSÚ', escHtml(kod + ' · ' + pg.group) + (vaha ? ` <span style="color:#a8aec8">· váha ${vaha}</span>` : ''));
}
window.mapaKosRadek = mapaKosRadek;

// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.56, Milan: „karta je obsahově dobrá, ale pokulhává vizuálně – políčka přetékají,
//  číslování je namačkané, vyšší kategorie se schovávají pod COICOP, alias je tam několikrát“)
//  PŘESTAVBA KARTY VÝROBKU (cesta: Analýza účtenek → 🗺️ Mapa položek → klepnutí na položku).
//  · bloky v rámečcích, řádky „popisek | hodnota“ v mřížce – hodnota se zalomí, nepřeteče,
//  · VÝROBEK: EAN (nebo Naskenovat), český název, název z EAN (originál), značka,
//  · ZAŘAZENÍ: oblast → kategorie → obecný název → COICOP; hierarchie, váha ČSÚ a tvůj podíl
//    v rozbalovacím panelu s přepínačem období (3/6/12 měsíců, rok, vše) a základu
//    (výdaje za potraviny / všechny výdaje) – dřív se míchaly ‰ ze všech výdajů a % z potravin,
//  · NÁZVY Z ÚČTENEK: každý název jednou (VELKÁ/malá, diakritika i gramáž sloučené).
// ══════════════════════════════════════════════════════════════════════
//  S25 (v11.58, TODO-323): vlastní SVG ikony (js/ikony.js). Bez modulu zůstanou emoji.
function rpIk(id, px, barva) { return typeof ffIkona === 'function' ? ffIkona(id, px, barva ? { barva } : null) : ''; }
function rpIkTax(tax, px) {
  if (typeof ffIkonaTax !== 'function') return escHtml(tax ? tax.ikona : '📦');
  const k = ffIkonaTax(tax); return ffIkona(k.id, px, { barva: k.barva });
}
function rpIkDlazdice(tax, box, px, zalohaStyl) {
  if (typeof ffIkonaDlazdice === 'function') return ffIkonaDlazdice(tax, box, px);
  return `<div style="${zalohaStyl}">${escHtml(tax ? tax.ikona : '📦')}</div>`;
}
window.rpIk = rpIk; window.rpIkTax = rpIkTax; window.rpIkDlazdice = rpIkDlazdice;
function mkStyl() {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function' || !document.head || document.getElementById('mkStyl')) return;
  const st = document.createElement('style'); st.id = 'mkStyl';
  st.textContent = `
    .mk-tit{font-size:.7rem;color:#60a5fa;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:16px 0 6px;display:flex;align-items:center;gap:7px}
    .mk-box{border:1px solid var(--border);border-radius:12px;background:var(--surface2);overflow:hidden}
    .mk-r{display:grid;grid-template-columns:minmax(92px,36%) minmax(0,1fr);gap:4px 12px;padding:8px 12px;font-size:.8rem;line-height:1.4;border-top:1px solid var(--border)}
    .mk-r:first-child{border-top:none}
    .mk-r>.l{color:#a8aec8}
    .mk-r>.v{color:var(--text);overflow-wrap:anywhere;min-width:0}
    .mk-sub{display:block;font-size:.68rem;color:#8b93ad;margin-top:1px}
    .mk-chip{display:inline-block;font-size:.66rem;border:1px solid #60a5fa55;color:#9cc3ff;background:#60a5fa12;border-radius:7px;padding:1px 7px;margin:2px 4px 0 0;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .mk-pozn{padding:10px 12px;font-size:.78rem;line-height:1.5;color:var(--text)}
    .mk-btn-link{background:none;border:none;color:#60a5fa;font-size:.72rem;cursor:pointer;padding:0;margin-left:6px}
    .mk-seg{display:flex;gap:4px;flex-wrap:wrap}
    .mk-seg button{flex:1;min-width:58px;font-size:.72rem;padding:5px 6px;border-radius:8px;border:1px solid var(--border);background:transparent;color:#a8aec8;cursor:pointer}
    .mk-seg button.on{background:#60a5fa22;border-color:#60a5fa88;color:var(--text);font-weight:700}
    .mk-hier{background:var(--bg);border-radius:9px;padding:8px 10px;font-size:.74rem;line-height:1.55}
    .mk-hier div{display:grid;grid-template-columns:auto 1fr;gap:6px}
    .mk-hier .kod{font-family:monospace;color:#9cc3ff;white-space:nowrap}
    .mk-cislo{background:var(--bg);border-radius:10px;padding:9px 11px;margin-top:6px}
    .mk-cislo .h{font-size:1.25rem;font-weight:800;color:var(--text)}
    .mk-cislo .p{font-size:.68rem;color:#a8aec8;line-height:1.45}
    .mk-cislo .t{font-size:.8rem;font-weight:700;color:#fbbf24;margin-bottom:2px}
    .mk-nic{color:#8b93ad;letter-spacing:.1em}
    .mk-zdroj{display:inline-block;font-size:.62rem;line-height:1.5;border-radius:5px;padding:0 5px;border:1px solid;margin-top:2px;white-space:nowrap}
    .mk-z-off{color:#93c5fd;border-color:#60a5fa55;background:#60a5fa12}
    .mk-z-komunita{color:#4ade80;border-color:#4ade8055;background:#4ade8012}
    .mk-z-ty{color:#fbbf24;border-color:#fbbf2455;background:#fbbf2412}
    .mk-z-uctenka{color:#c3c8dc;border-color:#8b93ad55}
    .mk-dlazdice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .mk-dlazdice>div{border:1px solid var(--border);border-radius:12px;padding:9px 12px;background:var(--surface2)}
    .mk-dlazdice .p{font-size:.68rem;color:#a8aec8}
    .mk-dlazdice .h{font-size:1.15rem;font-weight:800;color:var(--text)}
    details.mk-roz>summary{list-style:none;cursor:pointer}
    details.mk-roz>summary::-webkit-details-marker{display:none}
    details.mk-roz .sip{transition:transform .2s;display:inline-block}
    details.mk-roz[open] .sip{transform:rotate(180deg)}
  `;
  document.head.appendChild(st);
}
window.mkStyl = mkStyl;
const mkR = (l, v, sub) => `<div class="mk-r"><span class="l">${l}</span><span class="v">${v}${sub ? `<span class="mk-sub">${sub}</span>` : ''}</span></div>`;
//  S25 (v11.60, Milan: „karta není jednotná – u položek bez kódu chybí políčka i živiny a nejde
//  je doplnit“): každá karta má stejná políčka, prázdné = „----“. Co nejde do komunitní databáze
//  (položka bez čárového kódu, opsaná přední strana obalu, značka…), se ukládá jen uživateli do
//  S.uiCfg.karty – synchronizuje se mezi jeho zařízeními, partnerovi se nesdílí.
//  Klíč: 'e' + EAN, jinak 'n' + otisk zkratky z účtenky (FNV, bez znaků zakázaných ve Firebase).
const MK_PRAZDNE = '<span class="mk-nic">----</span>';
const MK_POLE = {
  nazevObal: ['Obal – přední strana', 100, 'název z přední strany obalu'],
  nazevPopisek: ['Obal – CZ popisek', 100, 'název z české nálepky'],
  znacka: ['Značka', 60, 'např. Orion'],
  vyrobce: ['Výrobce', 100, 'kdo výrobek vyrobil'],
  dovozce: ['Dovozce', 120, 'u zahraničního zboží z české nálepky'],
  //  v11.61 (TODO-333, Milan: „vždy musíme mít možnost přepsat a doplnit“): i balení a složení
  mnozstvi: ['Čisté množství', 20, 'např. 150 g nebo 0,5 l'],
  konkretni: ['Typ výrobku', 80, 'např. bílý jogurt'],
  obal: ['Obal', 120, 'např. plast, sklo (odděl čárkou)'],
  puvod: ['Země původu', 80, 'např. Česko'],
  zeme: ['Prodává se v', 160, 'např. Česko, Slovensko (odděl čárkou)'],
  nutriscore: ['Nutri-Score', 1, 'A až E'],
  slozeni: ['Složení', 1500, 'opiš složení z obalu'],
  alergeny: ['Alergeny', 200, 'např. mléko, lepek (odděl čárkou)'],
};
//  v11.61 (ADR-206/207): s čárovým kódem se tahle políčka ukládají ke kódu PRO VŠECHNY (worker,
//  akce 'pole') a zamknou se proti obnově z Open Food Facts. Názvy (přední strana, CZ popisek)
//  zůstávají osobní / přes návrh adminovi; bez kódu je všechno osobní (S.uiCfg.karty).
//  v11.82 (Milan): Nutri-Score jen z Open Food Facts – ručně ho upravit nejde (dřív tu omylem zůstalo).
const MK_POLE_KOMUNITA = ['znacka', 'vyrobce', 'dovozce', 'mnozstvi', 'konkretni', 'obal', 'puvod', 'zeme', 'slozeni', 'alergeny'];
const MK_POLE_OFF = ['znacka', 'vyrobce', 'obal', 'puvod', 'zeme', 'slozeni', 'alergeny'];   // prázdné → doplnit na Open Food Facts
function mapaKartaKomunitni(z, pole) {
  const p = z && z.ean && typeof _eanProdukty !== 'undefined' ? _eanProdukty[z.ean] : null;
  return !!(p && p.stav === 'nalezeno' && MK_POLE_KOMUNITA.includes(pole));
}
function mapaKartaKlic(z) {
  if (!z) return '';
  if (z.ean) return 'e' + String(z.ean).replace(/\D/g, '');
  const t = String(z.klic || z.nazev || ''); let h = 0x811c9dc5;
  for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'n' + h.toString(36);
}
function mapaKartaLok(z) {
  const k = mapaKartaKlic(z);
  const v = (k && typeof S !== 'undefined' && S.uiCfg && S.uiCfg.karty) ? S.uiCfg.karty[k] : null;
  return (v && typeof v === 'object') ? v : {};
}
function mapaKartaLokUloz(z, patch) {
  const k = mapaKartaKlic(z); if (!k || typeof S === 'undefined') return null;
  S.uiCfg = S.uiCfg || {}; S.uiCfg.karty = S.uiCfg.karty || {};
  const o = Object.assign({}, S.uiCfg.karty[k] || {}, patch || {}, { zkratka: String(z.nazev || '').slice(0, 100), kdy: Date.now() });
  Object.keys(o).forEach(x => { if (o[x] === '' || o[x] == null) delete o[x]; });
  S.uiCfg.karty[k] = o;
  if (typeof save === 'function') save();
  return o;
}
//  Ruční úprava jednoho políčka karty. Výchozí text = co karta právě ukazuje (data-hodnota).
function mapaKartaUprav(i, pole) {
  const z = _mapaZ(i); const el = document.getElementById('mkp_' + pole);
  if (!z || !el || !MK_POLE[pole] || pole === 'nutriscore') return;
  const [, max, ph] = MK_POLE[pole];
  const v = mapaKartaLok(z)[pole] || el.getAttribute('data-hodnota') || '';
  const kom = mapaKartaKomunitni(z, pole);
  const ulozit = `mapaKartaUlozPole(${i},'${pole}')`;
  const vstup = pole === 'slozeni'
    ? `<textarea class="fi" id="mkp_${pole}_in" maxlength="${max}" rows="4" placeholder="${escHtml(ph)}" style="flex:1 1 100%;font-size:.8rem">${escHtml(v)}</textarea>`
    : `<input class="fi" id="mkp_${pole}_in" maxlength="${max}" value="${escHtml(v)}" placeholder="${escHtml(ph)}" style="flex:1;min-width:140px;font-size:.8rem" onkeydown="if(event.key==='Enter')${ulozit}">`;
  el.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap">${vstup}
    <button class="btn btn-sm btn-primary" id="mkp_${pole}_bt" onclick="${ulozit}">Uložit</button></div>
    <span class="mk-sub">${kom ? 'Opiš z obalu. Uloží se ke kódu pro všechny a Open Food Facts to už nepřepíše. Prázdné = údaj nevíme.'
      : 'Opiš z obalu. Prázdné = smazat tvůj zápis. Uloží se jen tobě.'}</span>`;
  const inp = document.getElementById('mkp_' + pole + '_in'); if (inp && inp.focus) inp.focus();
}
async function mapaKartaUlozPole(i, pole) {
  const z = _mapaZ(i); if (!z || !MK_POLE[pole] || pole === 'nutriscore') return;
  const v = ((document.getElementById('mkp_' + pole + '_in') || {}).value || '').trim().slice(0, MK_POLE[pole][1]);
  if (mapaKartaKomunitni(z, pole) && typeof eanDotaz === 'function') {
    const bt = document.getElementById('mkp_' + pole + '_bt'); if (bt) { bt.disabled = true; bt.textContent = '⏳'; }
    try {
      const d = await eanDotaz({ ean: z.ean, akce: 'pole', pole, hodnota: v });
      if (d && d.produkt) _eanProdukty[z.ean] = d.produkt;
      if (mapaKartaLok(z)[pole]) mapaKartaLokUloz(z, { [pole]: '' });   // starý osobní zápis už neplatí
      if (typeof showToast === 'function') showToast(v ? '✅ Uloženo do karty pro všechny' : 'Údaj smazán');
    } catch (e) {
      if (typeof showToast === 'function') showToast('⚠️ ' + (e.message || 'Uložení selhalo'));
      if (bt) { bt.disabled = false; bt.textContent = 'Uložit'; }
      return;
    }
  } else {
    mapaKartaLokUloz(z, { [pole]: v });
    if (typeof showToast === 'function') showToast(v ? '✅ Uloženo do karty' : 'Tvůj zápis smazán');
  }
  if (typeof mapaUzivKresli === 'function' && document.getElementById('mapaUzivSeznam')) mapaUzivKresli();
  if (typeof mapaUzivDetail === 'function') mapaUzivDetail(i);
}
Object.assign(window, { mapaKartaKlic, mapaKartaLok, mapaKartaLokUloz, mapaKartaUprav, mapaKartaUlozPole, mapaKartaKomunitni });

//  v11.82: ADMIN opraví název karty výrobku (překlep při zakládání). Zapisuje přímo do community/eanProdukty
//  (pravidla DB: zápis jen admin) a zamkne ho proti přepsání z Open Food Facts (rucne.nazev).
function mapaKartaNazevEan(i) {
  const z = _mapaZ(i), el = z && document.getElementById('mkn_' + z.ean);
  const p = z && typeof _eanProdukty !== 'undefined' ? _eanProdukty[z.ean] : null;
  if (!el || !p || !(typeof isAdmin === 'function' && isAdmin())) return;
  el.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap"><input class="fi" id="mkn_in" maxlength="100" value="${escHtml(p.nazev || '')}" style="flex:1;min-width:160px;font-size:.8rem" onkeydown="if(event.key==='Enter')mapaKartaNazevEanUloz(${i})">
    <button class="btn btn-sm btn-primary" id="mkn_bt" onclick="mapaKartaNazevEanUloz(${i})">Uložit</button></div>
    <span class="mk-sub">Název karty pro všechny. Open Food Facts ho pak nepřepíše.</span>`;
  const inp = document.getElementById('mkn_in'); if (inp && inp.focus) inp.focus();
}
async function mapaKartaNazevEanUloz(i) {
  const z = _mapaZ(i); if (!z || !(typeof isAdmin === 'function' && isAdmin())) return;
  const v = ((document.getElementById('mkn_in') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  if (v.length < 2) { if (typeof showToast === 'function') showToast('Název je příliš krátký'); return; }
  const bt = document.getElementById('mkn_bt'); if (bt) { bt.disabled = true; bt.textContent = '⏳'; }
  try {
    const t = await window._currentUser.getIdToken();
    const p = _eanProdukty[z.ean] || {}, rucne = Object.assign({}, p.rucne || {}, { nazev: Date.now() });
    const r = await fetch(`${EAN_DB}/community/eanProdukty/${z.ean}.json?auth=${t}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nazev: v, rucne }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    _eanProdukty[z.ean] = Object.assign({}, p, { nazev: v, rucne });
    if (typeof showToast === 'function') showToast('✅ Název karty opraven');
  } catch (e) {
    if (typeof showToast === 'function') showToast('⚠️ Uložení selhalo: ' + (e.message || e));
    if (bt) { bt.disabled = false; bt.textContent = 'Uložit'; }
    return;
  }
  if (typeof mapaUzivDetail === 'function') mapaUzivDetail(i);
}
//  v11.82: ADMIN načte kartu hned znovu z Open Food Facts (jinak worker obnovuje po 90 dnech).
//  Worker kartu sloučí – české názvy, zařazení a ruční úpravy zůstanou (ADR-207).
async function mapaKartaObnovOff(i) {
  const z = _mapaZ(i); if (!z || !z.ean || !(typeof isAdmin === 'function' && isAdmin())) return;
  try {
    const t = await window._currentUser.getIdToken();
    await fetch(`${EAN_DB}/community/eanProdukty/${z.ean}.json?auth=${t}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kdy: 0 }) });
    const d = await eanDotaz({ ean: z.ean });
    if (d && d.produkt) _eanProdukty[z.ean] = d.produkt;
    if (typeof showToast === 'function') showToast('🔄 Načteno z Open Food Facts');
  } catch (e) { if (typeof showToast === 'function') showToast('⚠️ ' + (e.message || 'Obnova selhala')); }
  if (typeof mapaUzivDetail === 'function') mapaUzivDetail(i);
}
Object.assign(window, { mapaKartaNazevEan, mapaKartaNazevEanUloz, mapaKartaObnovOff });

//  Názvy z účtenek bez opakování: „NEW REMYS ZÁZVOR KOSTKY 100G“ = „New Remys Zázvor kostky 100g“.
//  Skupina podle normName (bez velikosti písmen, diakritiky a gramáže); ukáže se nejčitelnější
//  podoba (malá písmena a diakritika mají přednost před VERZÁLKAMI).
function mapaAliasySkupiny(z) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const sk = {};
  const citelnost = t => (/[a-zá-ž]/.test(t) ? 2 : 0) + (/[áčďéěíňóřšťúůýž]/i.test(t) ? 1 : 0);
  (z.nakupy || []).forEach((n, ni) => {
    const raw = String(n.raw || '').trim(); if (!raw) return;
    const k = nn(raw) || raw.toLowerCase();
    const g = sk[k] || (sk[k] = { klic: k, varianty: {}, obchody: new Map(), pocet: 0, nak: [] });
    g.pocet++; g.varianty[raw] = (g.varianty[raw] || 0) + 1;
    g.nak.push(ni);   // v12.08: nákupy tohoto názvu (index v z.nakupy) – datum a odkaz na účtenku
    //  v11.82 (Milan: „proč je 2× Penny Market Frýdek-Místek?“): „Frydek Mistek“ = „Frýdek Místek“ – jedna prodejna,
    //  ukáže se podoba s diakritikou.
    if (n.obchodNazev || n.obchod) { const o = (n.obchodNazev || n.obchod) + (n.mesto ? ' · ' + n.mesto : '');
      const ko = o.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const st = g.obchody.get(ko); if (!st || citelnost(o) > citelnost(st)) g.obchody.set(ko, o); }
  });
  return Object.values(sk).map(g => {
    const v = Object.keys(g.varianty).sort((a, b) => citelnost(b) - citelnost(a) || g.varianty[b] - g.varianty[a] || a.length - b.length);
    return { klic: g.klic, nazev: v[0], variant: v.length, obchody: [...g.obchody.values()], pocet: g.pocet,
             nak: g.nak.slice().sort((x, y) => String((z.nakupy[y] || {}).datum || '').localeCompare(String((z.nakupy[x] || {}).datum || ''))) };
  }).sort((a, b) => b.pocet - a.pocet);
}
window.mapaAliasySkupiny = mapaAliasySkupiny;

//  v12.08: „12. 3.“ (letošní) nebo „12. 3. 2025“
function mapaDatumKratce(d, dnes) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); if (!m) return String(d || '–');
  const rok = String((dnes || new Date()).getFullYear());
  return (+m[3]) + '. ' + (+m[2]) + '.' + (m[1] === rok ? '' : ' ' + m[1]);
}
//  Otevře účtenku nákupu v editoru (Účtenky → Historie) a zvýrazní položku.
function mapaOtevriNakup(i, ni) {
  const z = _mapaZ(i); const n = z && z.nakupy[ni]; if (!n) return;
  const idx = n._r ? (S.receipts || []).indexOf(n._r) : -1;
  mapaUzivKartaZavri();
  openReceiptInHistory(n.datum, n.obchod, idx >= 0 ? idx : undefined, n.raw);
}
//  ✏️ Opravit název: pole přímo v kartě (žádné další okno).
function mapaOpravNazevForm(i, ai) {
  const z = _mapaZ(i); const a = z && mapaAliasySkupiny(z)[ai]; const el = document.getElementById('mkNazev_' + ai);
  if (!a || !el) return;
  const nUct = new Set(a.nak.map(ni => z.nakupy[ni] && z.nakupy[ni]._r).filter(Boolean)).size;
  el.innerHTML = `<input id="mkNazevIn_${ai}" value="${escHtml(a.nazev)}" maxlength="120" style="width:100%;margin-top:6px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:7px 9px;color:var(--text);font-size:.82rem"
      onkeydown="if(event.key==='Enter'){event.preventDefault();mapaOpravNazevUloz(${i},${ai})}">
    <span style="display:block;font-size:.68rem;color:#a8aec8;margin:5px 0;line-height:1.45">Opraví se text položky na ${nUct === 1 ? '1 účtence' : nUct + ' účtenkách'} (chyba čtení nebo překlep). Když stejný název už máš, karty se spojí.</span>
    <span style="display:flex;gap:6px"><button class="btn btn-sm btn-primary" style="font-size:.74rem" onclick="mapaOpravNazevUloz(${i},${ai})">💾 Uložit</button>
      <button class="btn btn-sm" style="font-size:.74rem" onclick="mapaUzivDetail(${i})">Zrušit</button></span>`;
  const inp = document.getElementById('mkNazevIn_' + ai); if (inp) { inp.focus(); inp.select(); }
}
//  Čistá část (testuje smoke_mapa_nazev.js): přepíše název u nákupů skupiny, vrátí dotčené účtenky.
function mapaOpravNazevProvest(z, ai, novy) {
  const a = mapaAliasySkupiny(z)[ai]; novy = String(novy || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!a || !novy) return null;
  const uct = new Set(); let n = 0;
  a.nak.forEach(ni => { const x = z.nakupy[ni]; if (!x || !x._it) return;
    if (x._it.name !== novy) { x._it.name = novy; n++;
      //  Karta s kódem spojeným přes „obchod + zkratka“: spojení visí na staré zkratce → kód zapsat přímo k položce.
      if (z.ean && !x._it.ean) x._it.ean = z.ean; }
    if (x._r) uct.add(x._r); });
  return { n, uctenky: [...uct], novy };
}
function mapaOpravNazevUloz(i, ai) {
  const z = _mapaZ(i); const inp = document.getElementById('mkNazevIn_' + ai); if (!z || !inp) return;
  const v = inp.value.trim(); if (!v) { inp.focus(); return; }
  const kz = z.klic, puvodni = (mapaAliasySkupiny(z)[ai] || {}).nazev || '';
  const res = mapaOpravNazevProvest(z, ai, v); if (!res) return;
  if (!res.n) { mapaUzivDetail(i); return; }
  res.uctenky.forEach(r => { if (typeof syncReceiptToTransactions === 'function') syncReceiptToTransactions(r); });
  if (typeof save === 'function') save();
  mapaUzivKresli();
  //  Karta po opravě: položka s kódem zůstává ve své kartě, bez kódu jde pod nový název (spojí se se stejným).
  const nk = (typeof normName === 'function') ? normName(res.novy) : res.novy.toLowerCase();
  let j = _mapaUziv.findIndex(x => x.klic === kz && kz.startsWith('ean:'));
  if (j < 0) j = _mapaUziv.findIndex(x => x.klic === nk);
  const spojeno = j >= 0 && _mapaUziv[j].pocet > res.n && !kz.startsWith('ean:');
  if (typeof showToast === 'function') showToast(`✏️ „${puvodni}“ → „${res.novy}“ · ${res.n}× na ${res.uctenky.length === 1 ? '1 účtence' : res.uctenky.length + ' účtenkách'}${spojeno ? ' · karty spojeny' : ''}`);
  if (j >= 0) mapaUzivDetail(j); else mapaUzivKartaZavri();
}
Object.assign(window, { mapaDatumKratce, mapaOtevriNakup, mapaOpravNazevForm, mapaOpravNazevProvest, mapaOpravNazevUloz });

// ══════════════════════════════════════════════════════
//  v12.12 · TODO-358 · 🔗 SPOJIT S… (Milan: „není brambor jako brambor… dal bych název Brambory konzumní
//  a 3 aliasy“ · „musíme to vymyslet tak, aby se stejné výrobky spojovaly a netvořily nové karty“)
//  cesta: Analýza účtenek → 🗺️ Mapa položek → karta → 🔗 Spojit s…
//  v12.28 (Milan): tlačítko přejmenováno na „🔗 Spojit se stejným výrobkem…“ (dřív „Spojit s…“ – nebylo jasné s čím).
//  Ručně, žádná automatika (ADR-244). Zkratka bez kódu se připojí ke kartě: S.uiCfg.spojeni[normName(zkratka)]
//  = klíč karty; další účtenky se stejnou zkratkou padnou rovnou do ní. Hlavní název karty
//  S.uiCfg.spojeniNazev[klíč]. Text účtenek se nemění. Dvě karty s různými kódy spojit nejde (různé výrobky).
//  Osobní (uiCfg, synchronizuje se mezi zařízeními, partnerovi se nesdílí).
// ══════════════════════════════════════════════════════
function _mapaSpojeni() { return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.spojeni) || {}; }
function mapaSpojeniKam(kn) { const m = _mapaSpojeni(); return (kn && m[kn]) || ''; }
function mapaSpojeniNazev(klic) { return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.spojeniNazev && S.uiCfg.spojeniNazev[klic]) || ''; }
//  Čistá část (test): spojí kartu A a B, vrátí klíč karty, která zůstane. Karta s kódem zůstává vždy.
function mapaSpojitProvest(za, zb, hlavni) {
  if (!za || !zb || za.klic === zb.klic) return null;
  const ea = String(za.klic).startsWith('ean:'), eb = String(zb.klic).startsWith('ean:');
  if (ea && eb) return null;                        // dva různé kódy = dva různé výrobky
  const zustane = eb && !ea ? zb : za, pryc = zustane === za ? zb : za;
  S.uiCfg = S.uiCfg || {};
  const sp = Object.assign({}, S.uiCfg.spojeni), nz = Object.assign({}, S.uiCfg.spojeniNazev);
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  //  všechny zkratky odcházející karty (i dřív připojené) → zůstávající karta
  const klice = new Set([pryc.klic].concat((pryc.nakupy || []).filter(n => !n.ean).map(n => nn(n.raw)).filter(Boolean)));
  Object.keys(sp).forEach(k => { if (sp[k] === pryc.klic) klice.add(k); });
  klice.forEach(k => { if (k && !String(k).startsWith('ean:') && k !== zustane.klic) sp[k] = zustane.klic; });
  const h = String(hlavni || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (h) nz[zustane.klic] = h; delete nz[pryc.klic];
  S.uiCfg.spojeni = sp; S.uiCfg.spojeniNazev = nz;
  return zustane.klic;
}
function mapaOdpojitProvest(klicZkratky) {
  if (!S.uiCfg || !S.uiCfg.spojeni || !S.uiCfg.spojeni[klicZkratky]) return false;
  const cil = S.uiCfg.spojeni[klicZkratky];
  const sp = Object.assign({}, S.uiCfg.spojeni); delete sp[klicZkratky]; S.uiCfg.spojeni = sp;
  if (!Object.values(sp).includes(cil) && S.uiCfg.spojeniNazev) { const nz = Object.assign({}, S.uiCfg.spojeniNazev); delete nz[cil]; S.uiCfg.spojeniNazev = nz; }
  return true;
}
function mapaSpojitForm(i) {
  const z = _mapaZ(i), el = document.getElementById('mkSpojit'); if (!z || !el) return;
  const titul = z.hlavniNazev || (z.tax ? _mapaVelke(z.tax.nazev) : z.nazev);
  el.innerHTML = `<div class="mk-box" style="padding:10px 12px">
    <div style="font-size:.74rem;font-weight:700;color:var(--text);margin-bottom:6px">🔗 Spojit se stejným výrobkem</div>
    <label style="font-size:.68rem;color:#a8aec8">Hlavní název karty</label>
    <input id="mkSpojNazev" value="${escHtml(titul)}" maxlength="80" style="width:100%;margin:3px 0 8px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:7px 9px;color:var(--text);font-size:.82rem">
    <label style="font-size:.68rem;color:#a8aec8">Najdi kartu, která je stejný výrobek</label>
    <input id="mkSpojHledej" placeholder="např. brambory" oninput="mapaSpojitHledej(${i},this.value)" style="width:100%;margin:3px 0 4px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:7px 9px;color:var(--text);font-size:.82rem">
    <div id="mkSpojVysl"></div>
    <div style="font-size:.66rem;color:#8b93ad;margin:6px 0;line-height:1.45">Zkratky z účtenek zůstanou jako aliasy a další účtenky s nimi padnou rovnou sem. Text účtenek se nemění. Spojení zrušíš ✕ Odpojit u názvu.</div>
    <span style="display:flex;gap:6px"><button class="btn btn-sm" style="font-size:.74rem" onclick="mapaSpojitNazevUloz(${i})">💾 Uložit jen název</button>
      <button class="btn btn-sm" style="font-size:.74rem" onclick="mapaUzivDetail(${i})">Zrušit</button></span></div>`;
  mapaSpojitHledej(i, '');
  const inp = document.getElementById('mkSpojHledej'); if (inp) inp.focus();
}
function mapaSpojitKandidati(z, q, seznam) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const qq = nn(q || ''), ean = String(z.klic).startsWith('ean:');
  const podobne = nn((z.tax && z.tax.nazev) || z.nazev).split(' ')[0] || '';
  return (seznam || []).map((x, j) => [x, j]).filter(([x]) => x !== z && x.klic !== z.klic && !x.synt && !(ean && String(x.klic).startsWith('ean:')))
    .filter(([x]) => { const t = nn([x.hlavniNazev, x.nazev, x.tax && x.tax.nazev, ...(x.nakupy || []).map(n => n.raw)].filter(Boolean).join(' ')); return qq ? t.includes(qq) : (podobne && t.includes(podobne)); })
    .slice(0, 8);
}
function mapaSpojitHledej(i, q) {
  const z = _mapaZ(i), el = document.getElementById('mkSpojVysl'); if (!z || !el) return;
  const kand = mapaSpojitKandidati(z, q, _mapaUziv);
  el.innerHTML = kand.length ? kand.map(([x, j]) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--border)">
      <span style="min-width:0;font-size:.78rem"><b>${escHtml(x.hlavniNazev || x.nazev)}</b><span style="display:block;font-size:.66rem;color:#8b93ad">${x.pocet}× · ${escHtml([...new Set((x.nakupy || []).map(n => n.obchod).filter(Boolean))].slice(0, 2).join(', '))}${x.ean ? ' · ▮▮ kód' : ''}</span></span>
      <button class="btn btn-sm btn-primary" style="font-size:.72rem;flex-shrink:0" onclick="mapaSpojitUloz(${i},${j})">🔗 Spojit</button></div>`).join('')
    : `<div style="font-size:.72rem;color:#8b93ad;padding:4px 0">${q ? 'Nic nenalezeno.' : 'Napiš část názvu.'}</div>`;
}
function _mapaPoSpojeni(klic, zprava) {
  if (typeof save === 'function') save();
  mapaUzivKresli();
  const j = _mapaUziv.findIndex(x => x.klic === klic);
  if (typeof showToast === 'function') showToast(zprava);
  if (j >= 0) mapaUzivDetail(j); else mapaUzivKartaZavri();
}
function mapaSpojitUloz(i, j) {
  const za = _mapaZ(i), zb = _mapaUziv[j]; const h = (document.getElementById('mkSpojNazev') || {}).value || '';
  const k = mapaSpojitProvest(za, zb, h);
  if (!k) { if (typeof showToast === 'function') showToast('Dvě karty s různými čárovými kódy jsou různé výrobky – spojit nejdou.'); return; }
  _mapaPoSpojeni(k, '🔗 Spojeno' + (h.trim() ? ' · ' + h.trim() : ''));
}
function mapaSpojitNazevUloz(i) {
  const z = _mapaZ(i); if (!z) return; const h = String((document.getElementById('mkSpojNazev') || {}).value || '').trim().slice(0, 80);
  S.uiCfg = S.uiCfg || {}; const nz = Object.assign({}, S.uiCfg.spojeniNazev); if (h) nz[z.klic] = h; else delete nz[z.klic]; S.uiCfg.spojeniNazev = nz;
  _mapaPoSpojeni(z.klic, '💾 Název uložen');
}
function mapaOdpojit(i, klicZkratky) {
  const z = _mapaZ(i); if (!z || !mapaOdpojitProvest(klicZkratky)) return;
  _mapaPoSpojeni(z.klic, '✕ Odpojeno – zkratka má zase vlastní kartu');
}
Object.assign(window, { mapaSpojeniKam, mapaSpojeniNazev, mapaSpojitProvest, mapaOdpojitProvest, mapaSpojitForm, mapaSpojitKandidati, mapaSpojitHledej, mapaSpojitUloz, mapaSpojitNazevUloz, mapaOdpojit });

//  Rozbalovací panel COICOP: hierarchie + váha ČSÚ + tvůj podíl se STEJNÝM základem a obdobím.
//  S28 (v12.28): ① ze všech výdajů a ② uvnitř oddílu – dva SAMOSTATNÉ bloky, každý s vlastním nadpisem.
//  S28 (v12.24, Milan: „nemůžeš v jedné kartě používat 2 různé výpočty… je to špatný přístup a manipulace dat“):
//  JEDEN výpočet – podíl ze všech výdajů (ČSÚ ‰ podtřídy / 10 proti položce z účtenek ÷ všem výdajům z transakcí).
//  Základ „z výdajů za oddíl“ (v12.23 se na 500 Kč přepínal sám) zrušen: ukazoval jen složení oddílu, ne kolik
//  utrácíš – 43 Kč za čisticí věci vyšlo jednou +373 % a po koupi ledničky −93 %, i když se nákup nezměnil.
let _mapaKoicopOtevreno = false;
function mapaObdobiOd(o) {   // 'YYYY-MM' od kdy (včetně), nebo null
  if (!/^(3|6|12)$/.test(String(o))) return null;
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - Number(o) + 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
function mapaVyberObdobi(r, o) {
  const od = mapaObdobiOd(o);
  if (od) return r.filter(x => !x.mesic || x.mesic >= od);
  if (/^\d{4}$/.test(o)) return r.filter(x => String(x.mesic || '').slice(0, 4) === o);
  return r;
}
//  S28 (v12.28, Milan: „podíl by vyšel podobný za 2 měsíce stejně jako za 12 měsíců“): platí jen tehdy, když
//  účtenky i transakce pokrývají STEJNÉ měsíce. Kdo skenuje od září, měl při „12 měs.“ v čitateli 2 měsíce
//  účtenek a ve jmenovateli 12 měsíců transakcí → podíl ~6× menší. Teď se období počítá až od měsíce první
//  naskenované účtenky (odMin, 'YYYY-MM').
function mapaPrvniMesicUctenek(r) { let m = ''; (r || []).forEach(x => { if (x && /^\d{4}-\d{2}$/.test(x.mesic || '') && (!m || x.mesic < m)) m = x.mesic; }); return m; }
function mapaTxObdobi(D, o, odMin) {
  const tx = ((D || getData()).transactions || []).filter(t => t && t.date);
  const od = mapaObdobiOd(o);
  let vyb = od ? tx.filter(t => String(t.date).slice(0, 7) >= od) : /^\d{4}$/.test(o) ? tx.filter(t => String(t.date).slice(0, 4) === o) : tx;
  if (odMin) vyb = vyb.filter(t => String(t.date).slice(0, 7) >= odMin);
  return vyb;
}
//  Všechny výdaje (transakce, bez převodů a vyrovnání) za stejné období – základ „ze všech výdajů“.
function mapaVsechnyVydaje(D, o, odMin) {
  const vyb = mapaTxObdobi(D, o, odMin);
  return typeof expSum === 'function' ? expSum(vyb, D || getData()) : vyb.filter(t => t.type === 'expense').reduce((a, t) => a + (t.amount || 0), 0);
}
window.mapaVsechnyVydaje = mapaVsechnyVydaje;
//  S28 (v12.28, Milan: „pokud kupuji jednorázové položky – jídlo, kávu, benzín – nebo je rozdělím splitem, je to
//  v podstatě to samé co skenování účtenky… bude korektní u porovnání v hlavních kategoriích (oddílech)“):
//  výdaje za oddíl z TRANSAKCÍ BEZ ÚČTENKY – kategorie (a podkategorie) transakce má oddíl COICOP 1–13
//  (computeCoicopAggregates, stejně jako Komunitní přehled). Transakce z naskenované účtenky se vynechá,
//  její položky už jsou v řádcích z účtenek (jinak by se počítaly dvakrát).
function mapaJeTxUctenky(t) { return !!(t && (t.receiptItems || t.receiptAddedAt || t.receiptStore)); }
function mapaOddilZTransakci(D, o, odMin, odd) {
  const n = parseInt(odd, 10); if (!(n >= 1 && n <= 13)) return 0;
  const vyb = mapaTxObdobi(D, o, odMin).filter(t => t.type === 'expense' && !t.isBalancing && !t.splitParent
    && !(typeof isTransferTx === 'function' && isTransferTx(t)) && !mapaJeTxUctenky(t));
  if (typeof computeCoicopAggregates !== 'function') return 0;
  return (computeCoicopAggregates(vyb, D || getData()).cats || {})[n] || 0;
}
Object.assign(window, { mapaPrvniMesicUctenek, mapaOddilZTransakci });
function mapaKoicopPanelHTML(code, D, cast) {
  if (typeof coicopNorm !== 'function') return '';
  const cesta = typeof coicopCesta === 'function' ? coicopCesta(code) : [];
  const kod4 = coicopNorm(code).split('.').slice(0, 4).join('.');
  const odd = kod4.slice(0, 2);
  //  v12.23: pod 1 % na dvě desetinná místa (0,63 %, ne 0,6 %)
  const f = v => (Math.abs(v) < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10).toLocaleString('cs-CZ');
  const kc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
  const hier = cesta.length ? `<div class="mk-hier">${cesta.map((x, i) => `<div style="padding-left:${i * 6}px"><span class="kod">${i ? '↳ ' : ''}${escHtml(x.kod)}</span><span>${escHtml(x.nazev)}</span></div>`).join('')}</div>` : '';
  let srov = '';
  const w = kod4.split('.').length === 4 ? mapaVahaPodtridy(kod4) : null;
  if (w != null) {
    const o = _mapaVahaObdobi;
    const vsechnyRadky = mapaVahaRadky(D);
    const r = mapaVyberObdobi(vsechnyRadky, o);
    const odMin = mapaPrvniMesicUctenek(vsechnyRadky);   // v12.28: od první naskenované účtenky
    const odObd = mapaObdobiOd(o);
    const orez = !!(odMin && (/^\d{4}$/.test(o) ? odMin.slice(0, 4) === o && odMin > o + '-01' : (!odObd || odMin > odObd)));
    const mesN = m => { const [y, mm] = m.split('-'); return ['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'][+mm - 1] + ' ' + y; };
    const sum = fn => r.filter(fn).reduce((a, x) => a + x.castka, 0);
    const moje = sum(x => x.coicop && (x.coicop === kod4 || x.coicop.startsWith(kod4 + '.')));
    const vse = mapaVsechnyVydaje(D, o, odMin);
    const zakladTxt = 'ze všech výdajů';
    const csu = w / 10;            //  ‰ ze všech výdajů → %
    const jm = vse;
    const muj = jm > 0 ? moje / jm * 100 : null;
    const roky = mapaVahaRoky(vsechnyRadky);
    const seg = [['3', '3 měs.'], ['6', '6 měs.'], ['12', '12 měs.'], ['vse', 'vše']].map(([v, n]) => `<button type="button" class="${o === v ? 'on' : ''}" onclick="mapaVahaObdobi('${v}')">${n}</button>`).join('');
    const rokSel = roky.length ? `<select onchange="mapaVahaObdobi(this.value)" style="font-size:.7rem;padding:4px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px">
        <option value="">rok…</option>${roky.map(y => `<option value="${y}"${o === y ? ' selected' : ''}>${y}</option>`).join('')}</select>` : '';
    const barva = d => d > 25 ? '#f87171' : d < -20 ? '#4ade80' : '#a8aec8';
    const proti = d => d != null ? `<span style="font-size:.72rem;font-weight:700;color:${barva(d)}">${d >= 0 ? '+' : ''}${d} % proti průměru</span>` : '';
    const rozdil = csu && muj != null ? Math.round((muj - csu) / csu * 100) : null;
    //  ② S28 (v12.28, Milan: „vrať porovnání útraty za oddíl, pokud máme data z ČSÚ i výpočet, kterým ho oni
    //  počítají“): samostatný blok, vlastní nadpis, vlastní výpočet – žádné přepínání (v12.23) ani míchání s ①.
    //  ČSÚ = váha podtřídy / vlastní váha oddílu (FIX-500). Ty = podtřída z účtenek / tvé výdaje za oddíl,
    //  kde oddíl = položky účtenek s kódem oddílu + transakce bez účtenky, jejichž kategorie patří do oddílu.
    const wOdd = mapaVahaOddilu(odd);
    const oddN = (typeof coicopNazev === 'function' && coicopNazev(odd)) || 'oddíl ' + odd;
    const oddUct = sum(x => x.coicop && x.coicop.startsWith(odd + '.'));
    const oddTx = mapaOddilZTransakci(D, o, odMin, odd);
    const oddVse = oddUct + oddTx;
    const csuOdd = wOdd ? w / wOdd * 100 : null;
    const mujOdd = oddVse > 0 ? moje / oddVse * 100 : null;
    const rozdilOdd = csuOdd && mujOdd != null ? Math.round((mujOdd - csuOdd) / csuOdd * 100) : null;
    const blokOdd = csuOdd == null ? '' : `
      <div style="margin-top:14px;font-weight:700;font-size:.76rem">② Uvnitř oddílu ${escHtml(odd)} ${escHtml(oddN)}</div>
      <div class="mk-cislo"><div class="t">Váha ČSÚ – průměrná domácnost</div>
        <div><span class="h">${f(csuOdd)} %</span> <span class="p">z výdajů za oddíl</span></div>
        <div class="p">${f(w)} ‰ podtřídy z ${f(wOdd)} ‰ celého oddílu</div></div>
      <div class="mk-cislo"><div class="t">Tvůj podíl</div>
        <div><span class="h" style="color:#4ade80">${mujOdd != null ? f(mujOdd) + ' %' : '—'}</span> <span class="p">z výdajů za oddíl</span> ${proti(rozdilOdd)}</div>
        <div class="p">${mujOdd != null ? `${kc(moje)} z ${kc(oddVse)} · za oddíl: ${kc(oddUct)} z účtenek + ${kc(oddTx)} z transakcí bez účtenky` : `za ${escHtml(mapaVahaObdobiNazev(o))} nemáš výdaje z tohoto oddílu`}</div></div>
      <div class="p" style="font-size:.66rem;color:#8b93ad;margin-top:4px">Ukazuje složení oddílu: větší nákup jiné věci z oddílu (např. lednička) podíl sníží, i když této položky kupuješ stejně. Kolik utrácíš celkově, ukazuje ①.</div>`;
    srov = `<div style="margin-top:10px;font-weight:700;font-size:.8rem">Srovnání výdajů</div>
      <div style="font-size:.7rem;color:#a8aec8;margin:6px 0 4px">Období tvých nákupů</div>
      <div class="mk-seg">${seg}${rokSel}</div>
      ${orez ? `<div style="font-size:.66rem;color:#8b93ad;margin-top:5px">📅 Počítá se od ${escHtml(mesN(odMin))} – od první naskenované účtenky (stejné měsíce pro účtenky i transakce).</div>` : ''}
      <div style="margin-top:10px;font-weight:700;font-size:.76rem">① Ze všech výdajů</div>
      <div class="mk-cislo"><div class="t">Váha ČSÚ – průměrná domácnost</div>
        <div><span class="h">${csu != null ? f(csu) + ' %' : '—'}</span> <span class="p">${escHtml(zakladTxt)}</span></div>
        <div class="p">Stálé váhy spotřebního koše ČSÚ (podle nich se počítá inflace) · podtřída ${escHtml(kod4)} · ${f(w)} ‰ ze všech výdajů</div></div>
      <div class="mk-cislo"><div class="t">Tvůj podíl</div>
        <div><span class="h" style="color:#4ade80">${muj != null ? f(muj) + ' %' : '—'}</span> <span class="p">${escHtml(zakladTxt)}</span>
          ${proti(rozdil)}</div>
        <div class="p">${muj != null ? `${kc(moje)} z ${kc(jm)} · ${escHtml(mapaVahaObdobiNazev(o))}` : `za ${escHtml(mapaVahaObdobiNazev(o))} nemáš výdaje`} · výdaje z transakcí, položka z účtenek</div></div>${blokOdd}`;
  }
  //  v11.60 (Milan): rozbaluje se jen číselník; Srovnání výdajů je v kartě vždy vidět.
  if (cast === 'hier') return hier ? `<div style="padding:0 12px 12px">${hier}</div>` : '';
  if (cast === 'srov') return srov ? `<div style="padding:0 12px 12px;border-top:1px solid var(--border)">${srov}</div>` : '';
  if (!hier && !srov) return '';
  return `<div style="padding:0 12px 12px">${hier}${srov}</div>`;
}
window.mapaKoicopPanelHTML = mapaKoicopPanelHTML;
//  S25 (v11.57, Milan: „rozbalovací menu číselníku hned na řádku COICOP“): řádek COICOP je sám
//  rozbalovací – klepnutí na kód ukáže hierarchii číselníku a srovnání výdajů přímo pod ním.
function mapaKoicopRadekHTML(kodC, posl, D) {
  const e = t => escHtml(String(t == null ? '' : t));
  const hodnota = posl ? `<span style="font-family:monospace;font-weight:700">${e(posl.kod)}</span><span class="mk-sub">${e(posl.nazev)}</span>` : e(typeof coicopNorm === 'function' ? coicopNorm(kodC) : kodC);
  const telo = mapaKoicopPanelHTML(kodC, D, 'hier');
  const srov = mapaKoicopPanelHTML(kodC, D, 'srov');
  if (!telo) return mkR('COICOP', hodnota) + srov;
  return `<details class="mk-roz"${_mapaKoicopOtevreno ? ' open' : ''} ontoggle="_mapaKoicopOtevreno=this.open" style="border-top:1px solid var(--border)">
    <summary class="mk-r" style="border-top:none;cursor:pointer"><span class="l">COICOP</span>
      <span class="v" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span style="min-width:0">${hodnota}<span class="mk-sub" style="color:#60a5fa">číselník ČSÚ</span></span>
        <span class="sip" style="color:#60a5fa;font-size:1rem;line-height:1">⌄</span></span></summary>
    ${telo}</details>${srov}`;
}
window.mapaKoicopRadekHTML = mapaKoicopRadekHTML;

function mapaUzivKartaHTML(i, produkt) {
  const z = _mapaZ(i); if(!z) return '';
  mkStyl();
  const p = produkt && produkt.stav === 'nalezeno' ? produkt : null;
  const D = getData();
  const e = t => escHtml(String(t == null ? '' : t));
  const MK_IK = { 'Výrobek': 'vyrobek', 'Zařazení': 'zarazeni', 'Názvy z účtenek': 'uctenka', 'Balení a složení': 'slozeni', 'Moje nákupy': 'nakupy', 'Ceny v kraji': 'kraj' };
  const tit = t => `<div class="mk-tit">${MK_IK[t] ? rpIk(MK_IK[t], 17) : ''}${t}</div>`;
  const radek = (l, v) => mkR(l, v);   // pro mapaKartaKatalog (identifikace a zdroje)
  const q = p && p.mnozstvi ? p.mnozstvi : (z.baleni ? { hodnota: z.baleni.m, jednotka: z.baleni.j } : ((typeof normQty === 'function') ? normQty(z.nazev) : null));
  const gram = q ? (q.hodnota >= 1000 && (q.jednotka==='g'||q.jednotka==='ml') ? (q.hodnota/1000).toLocaleString('cs-CZ') + (q.jednotka==='g'?' kg':' l') : q.hodnota + ' ' + q.jednotka) : '';
  const lok = mapaKartaLok(z);   // v11.60: osobní údaje karty (bez kódu / opsané ručně)
  const titul = z.hlavniNazev || (p && typeof eanNazevVyrobku === 'function' ? eanNazevVyrobku(p, z.ean) : (p && p.nazev)) || lok.nazevObal || lok.nazevPopisek || z.mapa?.konkretni || (z.tax ? _mapaVelke(z.tax.nazev) : (typeof nazevBezGramaze === 'function' ? nazevBezGramaze(z.nazev) : z.nazev));
  const NB = { a:'#038141', b:'#85bb2f', c:'#fecb02', d:'#ee8100', e:'#e63e11' };
  const znacky = p ? [
    //  v11.56: Nutri-Score jen jednou – v bloku Balení a složení
    //  v12.86: NOVA jako pruh pod štítky (eanNovaPruhHTML); tady palmový olej
    typeof eanPalmaHTML === 'function' ? eanPalmaHTML(p, '3px 8px') : '',
    p.slozeni ? `<span title="Přídatné látky (éčka)" style="border:1px solid var(--border);border-radius:6px;padding:3px 8px;font-size:.72rem">${(p.aditiva||[]).length} éček</span>` : '',
    ...(p.stitky||[]).map(s => `<span style="border:1px solid #34d39966;color:var(--income);border-radius:6px;padding:3px 8px;font-size:.72rem">${e(s)}</span>`),
  ].filter(Boolean).join('') : '';

  // ── VÝROBEK ──
  const moje = z.ean && typeof _eanMojeNazvy !== 'undefined' && _eanMojeNazvy && _eanMojeNazvy[z.ean] && _eanMojeNazvy[z.ean].nazev;
  const JAZ = { cs:'čeština', sk:'slovenština', en:'angličtina', de:'němčina', pl:'polština', hu:'maďarština', fr:'francouzština', it:'italština', es:'španělština', nl:'nizozemština', at:'němčina' };
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  let vyr = '';
  vyr += z.ean
    ? `<div class="mk-r" style="align-items:center"><span class="l">EAN / GTIN</span><span class="v" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
         <span style="font-family:monospace">${e(z.ean)}</span>${z.synt ? '' : `<button class="btn btn-sm" style="font-size:.7rem" onclick="mapaUzivKartaSken(${i})">${rpIk('skenovat', 15) || '▮▮'} Změnit</button>`}</span></div>`
    : `<div class="mk-r" style="align-items:center"><span class="l">EAN / GTIN</span><span class="v" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
         <span style="color:#8b93ad;font-size:.74rem;letter-spacing:.04em">— ZATÍM NEPŘIŘAZEN</span><button class="btn btn-sm btn-primary" style="font-size:.72rem" onclick="mapaUzivKartaSken(${i})">${rpIk('skenovat', 16) || '▮▮'} Naskenovat kód</button></span></div>`;
  //  S25 (v11.57, Milan): TŘI NÁZVY – u zahraničních výrobků se liší. Z EAN (databáze),
  //  z přední strany obalu (fotka nebo opsaná ručně) a z českého popisku (fotka nálepky, nebo opsaný ručně).
  //  v11.60: všechna políčka u každé karty (i bez kódu), prázdné = „----“, každé jde doplnit.
  const ikTxt = (t, id) => { const k = rpIk(id, 15); return k && /^(📸|✎) /.test(t) ? k + ' ' + t.replace(/^(📸|✎) /, '') : t; };
  const fotoBtn = (druh, txt) => (typeof eanFotoKartaZap === 'function' && !eanFotoKartaZap()) ? '' : `<button class="mk-btn-link" style="margin:0" onclick="eanFoto('${e(z.ean)}','${druh}',mapaUzivFotoHotovo)">${ikTxt(txt, 'foto')}</button>`;
  const akce = (...b) => `<span style="display:flex;gap:12px;flex-wrap:wrap;margin-top:3px">${b.filter(Boolean).join('')}</span>`;
  const upr = (pole, ma) => `<button class="mk-btn-link" style="margin:0" onclick="mapaKartaUprav(${i},'${pole}')">${ikTxt(ma ? '✎ Opravit' : '✎ Doplnit ručně', 'upravit')}</button>`;
  //  Políčko s osobní úpravou: hodnota (nebo ----), odkud je, tlačítka
  //  v11.61 (TODO-333/ADR-207): u každého políčka je vidět, ODKUD hodnota je – 🌍 Open Food Facts,
  //  🇨🇿 komunita (zapsali lidé, Open Food Facts ji už nepřepíše), ✍️ tvůj zápis, 🧾 z účtenky.
  //  Každé jde opravit; s kódem se oprava uloží pro všechny (mapaKartaUlozPole → akce 'pole').
  const zdrojP = kl => !p ? '' : (typeof eanPoleZdroj === 'function' ? eanPoleZdroj(p, kl) : 'off');
  const CIP = { off: () => '🌍 ' + (typeof eanZdrojOff === 'function' ? eanZdrojOff(p) : 'Open Food Facts'), komunita: () => '🇨🇿 komunita', ty: () => '✍️ tvůj zápis', uctenka: () => '🧾 z účtenky' };
  const cip = zd => zd && CIP[zd] ? `<span class="mk-zdroj mk-z-${zd}">${e(CIP[zd]())}</span>` : '';
  const mnTxt = m => typeof eanMnTxt === 'function' ? eanMnTxt(m) : (m ? m.hodnota + ' ' + m.jednotka : '');
  const txt = v => v == null ? '' : Array.isArray(v) ? v.join(', ') : (typeof v === 'object' ? mnTxt(v) : String(v));
  //  Hodnota políčka: tvůj osobní zápis → karta (komunita / Open Food Facts) → účtenka.
  const hodnotaPole = pole => {
    const kl = pole === 'slozeni' ? (p && p.slozeniObal ? 'slozeniObal' : 'slozeni') : pole === 'konkretni' && p && !p.konkretni && p.obecny ? 'obecny' : pole;
    if (lok[pole] && pole !== 'nutriscore') return { t: String(lok[pole]), zd: 'ty', kl };   // v11.82: Nutri-Score jen z Open Food Facts
    const v = p ? p[kl] : null;
    if (pole === 'mnozstvi' && !(v && v.hodnota)) return gram ? { t: gram, zd: 'uctenka', kl } : { t: '', kl };
    return { t: txt(v), zd: txt(v) ? zdrojP(kl) : '', kl };
  };
  //  Co Open Food Facts uvádí jinak (políčko opravil člověk) – neztratí se, jen se ukáže.
  const offJinak = h => { const o = p && p.offPuvodni && p.offPuvodni[h.kl]; const t = txt(o); return t && t !== h.t && h.zd !== 'off' ? `<span class="mk-sub">Open Food Facts uvádí: ${e(t.length > 80 ? t.slice(0, 80) + '…' : t)}</span>` : ''; };
  const lzeUpravit = !z.ean || !!produkt;   // s kódem až po načtení karty
  //  v11.82 (Milan: „ta data neznám, radši bych je nafotil než psal; není to součástí Open Food Facts?“):
  //  prázdné políčko, které Open Food Facts umí (složení, alergeny, obal, původ…), se u výrobku s kódem
  //  doplní TAM – v jejich aplikaci se vyfotí obal a složení přečtou sami a zdarma; k nám se pak dostane
  //  při obnově karty. Ruční opis zůstává jen u výrobků bez kódu a jako oprava vyplněného údaje.
  const offOdkaz = z.ean ? `<a class="mk-btn-link" style="margin:0;text-decoration:none" href="https://world.openfoodfacts.org/product/${encodeURIComponent(z.ean)}" target="_blank" rel="noopener">🌍 Doplnit na Open Food Facts ↗</a>` : '';
  const pRadek = (pole, h, sub, ...tl) => {
    if (typeof h !== 'object' || h === null) h = { t: h || '' };
    const telo = h.html || (h.t ? e(h.t) : MK_PRAZDNE);
    const tlacitka = pole === 'nutriscore' ? (h.t ? '' : offOdkaz)
      : (!h.t && z.ean && MK_POLE_OFF.includes(pole)) ? offOdkaz : upr(pole, !!h.t);
    return `<div class="mk-r"><span class="l">${MK_POLE[pole][0]}</span><span class="v" id="mkp_${pole}" data-hodnota="${e(h.t || '')}">${telo}${h.zd ? `<span class="mk-sub">${cip(h.zd)}</span>` : ''}${sub ? `<span class="mk-sub">${sub}</span>` : ''}${offJinak(h)}${lzeUpravit ? akce(tlacitka, ...tl) : ''}</span></div>`;
  };
  if (z.ean && !produkt) vyr += mkR('Název z EAN', MK_PRAZDNE, '⏳ načítám z databáze…');
  else if (z.ean) {
    const zDb = p && p.nazev && p.zdroj !== 'fotka obalu' ? p.nazev : '';
    //  v11.82 (Milan: „při psaní mi přeskočila písmenka a už to nejde změnit“): název karty opraví admin
    //  přímo tady (pravidla DB: eanProdukty zapisuje admin); ostatní opraví svůj název v řádku CZ popisek.
    const adm = typeof isAdmin === 'function' && isAdmin();
    const admBt = adm && produkt ? akce(`<button class="mk-btn-link" style="margin:0" onclick="mapaKartaNazevEan(${i})">${ikTxt('✎ Opravit název karty (admin)', 'upravit')}</button>`,
      `<button class="mk-btn-link" style="margin:0" onclick="mapaKartaObnovOff(${i})">🔄 Načíst znovu z Open Food Facts</button>`) : '';
    vyr += zDb ? `<div class="mk-r"><span class="l">Název z EAN</span><span class="v" id="mkn_${e(z.ean)}">${e(zDb)}<span class="mk-sub">${cip(zdrojP('nazev'))}${p.jazyk && JAZ[p.jazyk] ? ' ' + JAZ[p.jazyk] : ''}</span>${admBt}</span></div>`
               : mkR('Název z EAN', MK_PRAZDNE, 'databáze kód nezná') + (adm && produkt ? `<div class="mk-r"><span class="l"></span><span class="v">${admBt}</span></div>` : '');
  } else vyr += mkR('Název z EAN', MK_PRAZDNE, 'až po naskenování čárového kódu');
  //  Obal – přední strana: tvůj opis → fotka obalu. U kódu i fotka, vždy i ruční opis (Milan).
  const obal = lok.nazevObal || (p && p.nazevObal) || '';
  //  v13.11: název karty bere nejdřív přední stranu obalu (eanNazevVyrobku) – štítek „používá se v appce“ i tady
  const _obalVAppce = obal && obal === titul ? ' · používá se v aplikaci' : '';
  vyr += pRadek('nazevObal', obal, lok.nazevObal ? '✍️ opsáno ručně' + _obalVAppce : obal ? '📸 z fotky obalu' + _obalVAppce : '',
    z.ean && produkt ? fotoBtn('obal', obal ? '📸 Vyfotit znovu' : '📸 Vyfotit') : '');   // v13.17: fotoBtn vrací '' (focení skryté)
  //  Obal – CZ popisek. S kódem: fotka popisku → tvůj (opsaný, i pro komunitu) → český z přední strany →
  //  český z databáze → návrh AI. Bez kódu: jen tvůj opis.
  if (z.ean && produkt) {
    const cz = p && p.nazevPopisek ? [p.nazevPopisek, '📸 z českého popisku']
      : moje ? [moje, '✍️ opsáno ručně']
      : p && p.nazevCs && p.nazevCsZdroj === 'foto' ? [p.nazevCs, '📸 česky z přední strany']
      : p && p.nazevCesky && p.nazev ? [p.nazev, 'český název z databáze']
      : p && p.nazevCs ? [p.nazevCs, p.nazevCsZdroj === 'admin' ? 'schválený komunitou' : 'návrh AI – ověř podle popisku'] : null;
    vyr += `<div class="mk-r"><span class="l">Obal – CZ popisek</span><span class="v" id="mk_${e(z.ean)}">${cz ? `<b>${e(cz[0])}</b><span class="mk-sub">${cz[1]}${cz[0] === titul ? ' · používá se v aplikaci' : ''}</span>` : MK_PRAZDNE}
      ${akce(`<button class="mk-btn-link" style="margin:0" onclick="eanNazevUprav('${e(z.ean)}','mk_${e(z.ean)}')">${ikTxt(cz ? '✎ Opravit' : '✎ Doplnit ručně', 'upravit')}</button>`, p && p.nazevPopisek ? '' : fotoBtn('popisek', '📸 Vyfotit popisek'))}</span></div>`;
  } else if (z.ean) vyr += mkR('Obal – CZ popisek', MK_PRAZDNE, '⏳ načítám…');
  else vyr += pRadek('nazevPopisek', lok.nazevPopisek || '', lok.nazevPopisek ? '✍️ opsáno ručně' : '');
  if (p && (p.nazvyJine || []).length) vyr += mkR('Jiné názvy', e(p.nazvyJine.join(' · ')));
  vyr += pRadek('znacka', hodnotaPole('znacka'));
  vyr += pRadek('vyrobce', hodnotaPole('vyrobce'));
  //  v11.82 (Milan: „dovozce neznáme, a když ho nezná ani Open Food Facts, je pole zbytečné“): jen když je známý
  //  (z fotky českého popisku nebo dřívějšího zápisu).
  { const h = hodnotaPole('dovozce'); if (h.t) vyr += pRadek('dovozce', h); }
  if (z.ean && produkt && produkt.stav === 'nenalezeno') vyr += mkR('Databáze', '<span style="color:#fbbf24">výrobek zatím nezná</span>');
  //  CZ název chybí úplně → rovnou pole k opsání (stejné jako ve skeneru)
  const czChybi = z.ean && produkt && !(p && (p.nazevPopisek || p.nazevCs || p.nazevCesky)) && !moje;
  const vyrPod = z.ean
    ? ((typeof eanNazvyHTML === 'function' && produkt && czChybi ? `<div style="margin-top:8px">${eanNazvyHTML(p || {}, z.ean, 'mk')}</div>` : '')
      )   // v11.57: fotky obalu jsou u řádků názvů, živiny v bloku Balení a složení
    : `<div style="font-size:.74rem;color:#a8aec8;line-height:1.5;margin-top:6px">Na účtence je jen zkratka. Políčka můžeš opsat z obalu ručně (uloží se jen tobě), nebo naskenuj čárový kód – doplní přesný název, značku, složení, Nutri-Score a živiny pro všechny a aplikace pak pozná stejný výrobek i v jiném obchodě.</div>`;

  // ── ZAŘAZENÍ ──
  let zar;
  if (z.tax) {
    const kodC = z.tax.coicop5 || z.tax.coicop;
    const cc = typeof coicopCesta === 'function' ? coicopCesta(kodC) : [];
    const posl = cc.length ? cc[cc.length - 1] : null;
    zar = mkR('Oblast', (typeof ffIkonaOblasti === 'function' ? `<span style="display:inline-flex;align-items:center;gap:7px">${ffIkonaOblasti(z.tax.oblastId, 18)}${e(z.tax.oblastNazev)}</span>` : e(z.tax.ikona + ' ' + z.tax.oblastNazev)))
      + mkR('Kategorie', typeof ffIkonaTax === 'function' ? `<span style="display:inline-flex;align-items:center;gap:7px">${rpIkTax(z.tax, 18)}${e(z.tax.podNazev)}</span>` : e(z.tax.podNazev))
      + mkR('Obecný název', '<b>' + e(z.tax.nazev) + '</b>') + (z.mapa.konkretni ? mkR('Konkrétní', e(z.mapa.konkretni)) : '')
      + mapaKoicopRadekHTML(kodC, posl, D)
      + mkR('Zdroj zařazení', z.mapa.zdrojTax === 'ty' ? '✋ druh jsi vybral ty' : z.mapa.zdrojTax === 'nazev' ? '🧭 podle názvu' : z.mapa.zdrojTax === 'ean' ? '▮▮ podle čárového kódu' : '🗺️ komunitní mapa');
  } else zar = `<div class="mk-pozn" style="color:#a8aec8">Zatím mimo taxonomii – zařadí ji admin v komunitní mapě. Pomůže, když přiřadíš čárový kód.</div>`;
  { const stit = mapaStitek(z.nazev, D);
    if (typeof loadProductDB === 'function') loadProductDB();
    const pg = typeof productGroupLookup === 'function' ? productGroupLookup(z.nazev) : null;
    if (stit) zar += mkR('Štítek', `<span style="color:var(--income);font-style:italic">${e(stit)}</span>`);
    if (!z.tax) zar += mapaKosRadek(pg, '', radek); }
  const zarPanel = '';   // v11.57: číselník se rozbaluje přímo z řádku COICOP (mapaKoicopRadekHTML)

  // ── NÁZVY Z ÚČTENEK ──
  const al = mapaAliasySkupiny(z);
  //  v12.08 (Milan: „Drubeji hamburger – rád bych to opravil, jen nevím, ve které je to účtence. Spíš najít
  //  způsob, jak to opravit rychle ručně“): u názvu data nákupů (klepnutí = otevře účtenku v editoru)
  //  a ✏️ Opravit název – přepíše text položky na účtenkách; stejný název pak sedne do jedné karty.
  const alRadek = (a, ai) => { const nk = a.nak.map(ni => [ni, z.nakupy[ni]]).filter(([, n]) => n && n._r);
    const dat = nk.slice(0, 6).map(([ni, n]) => `<button class="mk-btn-link" style="margin:0 8px 0 0;font-size:.72rem" onclick="mapaOtevriNakup(${i},${ni})" title="Otevřít účtenku${n.obchod ? ' · ' + e(n.obchod) : ''}">📅 ${e(mapaDatumKratce(n.datum))}</button>`).join('')
      + (nk.length > 6 ? `<span style="color:#8b93ad;font-size:.7rem">+${nk.length - 6}</span>` : '');
    return `<div class="mk-r" style="grid-template-columns:minmax(0,1fr)"><span class="v">${e(a.nazev)}${a.pocet > 1 ? ` <span style="color:#8b93ad;font-size:.7rem">· ${a.pocet}×</span>` : ''}
      <span style="display:block">${a.obchody.slice(0, 3).map(o => `<span class="mk-chip">🏪 ${e(o)}</span>`).join('')}</span>
      ${dat ? `<span style="display:block;margin-top:4px">${dat}</span>` : ''}
      ${nk.length && !(typeof viewingUid !== 'undefined' && viewingUid) ? `<span id="mkNazev_${ai}" style="display:block;margin-top:2px"><button class="mk-btn-link" style="margin:0;font-size:.72rem" onclick="mapaOpravNazevForm(${i},${ai})">${ikTxt('✎ Opravit název', 'upravit')}</button>${mapaSpojeniKam(a.klic) === z.klic && a.klic !== z.klic ? ` <button class="mk-btn-link" style="margin:0 0 0 10px;font-size:.72rem;color:#a8aec8" onclick="mapaOdpojit(${i},'${e(a.klic).replace(/'/g, '&#39;')}')">✕ Odpojit</button>` : ''}</span>` : ''}</span></div>`; };
  const aliasy = al.length ? al.slice(0, 3).map(alRadek).join('')
    + (al.length > 3 ? `<details class="mk-roz"><summary style="padding:8px 12px;font-size:.74rem;color:#60a5fa;border-top:1px solid var(--border)">Zobrazit všechny názvy (${al.length}) <span class="sip">⌄</span></summary>${al.slice(3).map((a, k) => alRadek(a, k + 3)).join('')}</details>` : '') : '';

  // ── BALENÍ A SLOŽENÍ ──
  //  v11.60: stejná políčka u každé karty, prázdné „----“. Živiny a složení jdou zadat ručně
  //  i bez čárového kódu (osobní karta); s kódem se ukládají ke kódu pro všechny.
  let bal = '';
  bal += pRadek('mnozstvi', hodnotaPole('mnozstvi'));
  bal += pRadek('konkretni', hodnotaPole('konkretni'));
  bal += pRadek('obal', hodnotaPole('obal'));
  bal += pRadek('puvod', hodnotaPole('puvod'));
  bal += pRadek('zeme', hodnotaPole('zeme'));
  { const h = hodnotaPole('nutriscore'), ns = String(h.t || '').toLowerCase();
    if (NB[ns]) h.html = `<span style="background:${NB[ns]};color:#fff;font-weight:800;border-radius:5px;padding:1px 7px">${ns.toUpperCase()}</span>`;
    bal += pRadek('nutriscore', h, h.t ? 'počítá Open Food Facts – ručně se neupravuje' : (z.ean ? 'Open Food Facts ho zatím nemá' : 'jen u výrobků s čárovým kódem')); }
  { const h = hodnotaPole('slozeni'), t = h.t;
    if (t) h.html = `<details class="mk-roz"><summary style="color:#c3c8dc">${e(t.slice(0, 70))}${t.length > 70 ? '… <span style="color:#60a5fa">celé</span>' : ''}</summary>${t.length > 70 ? `<div style="margin-top:4px;color:#c3c8dc">${e(t)}</div>` : ''}</details>`;
    bal += pRadek('slozeni', h); }
  { const h = hodnotaPole('alergeny');
    if (h.t) h.html = `<span style="color:#fbbf24">${e(h.t)}</span>`;
    bal += pRadek('alergeny', h); }
  //  v12.47 (S29): 3. zdroj 🥕 NutriDatabáze – výrobek bez čárového kódu nebo s kódem obchodu (2…), jehož
  //  obecný název má potvrzený pár. Ruční zápis / fotka / Open Food Facts mají přednost.
  //  v12.87: i výrobek s kódem, který tabulku živin nemá (čerstvá vejce, maso, mouka – nutriKodBezTabulky)
  const _bzK = mapaBezZivin(z);
  const zivNutri = !((p && (p.nutriceObal || p.nutrice)) || lok.nutrice) && !_bzK && z.tax && typeof nutriBezKodu === 'function'
      && (nutriBezKodu(z.ean) || (typeof nutriKodBezTabulky === 'function' && nutriKodBezTabulky(z.ean, z.tax)))
    ? nutriProTax(z.tax.id) : null;
  const zivN = (p && (p.nutriceObal || p.nutrice)) || lok.nutrice || zivNutri || null;
  const zivKlic = z.ean || mapaKartaKlic(z);   // bez kódu = osobní karta (eanZivinyForm to pozná podle „n…“)
  const zivZdroj = p && p.nutriceObal ? (typeof eanZivinyZdroj === 'function' ? eanZivinyZdroj(p.nutriceObal) : '📸 podle obalu') + (p.nutriceObal.kdy ? ' (' + new Date(p.nutriceObal.kdy).toLocaleDateString('cs-CZ') + ')' : '')
    : p && p.nutrice ? 'z databáze Open Food Facts'
    : lok.nutrice ? '✍️ zadáno ručně – jen pro tebe' + (lok.nutrice.kdy ? ' (' + new Date(lok.nutrice.kdy).toLocaleDateString('cs-CZ') + ')' : '')
    : zivNutri && typeof nutriZdrojHTML === 'function' ? nutriZdrojHTML(zivNutri) : '';
  //  S28 (v12.22, Milan: „u piva a drogerie živiny nejsou, karta nebude kompletní – hodilo by se tlačítko bez živin“)
  //  v12.87: káva a čaj automaticky ('auto') – i když Open Food Facts hodnoty zná (zrnka se nejí)
  const netyka = !!_bzK && (!zivN || _bzK === 'auto');
  const ziv = netyka
    ? `<div class="mk-box mk-pozn" style="margin-top:8px;color:#a8aec8"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>Nutriční hodnoty</span><span style="font-size:.72rem;color:#c9cede">🚫 netýká se</span></div>
        <div style="font-size:.7rem;margin-top:3px">${_bzK === 'auto'
          ? 'Káva a čaj se do živin nepočítají automaticky – tabulku mít nemusí a nápoj má skoro nulovou energii. Kupuješ-li třeba kávu s mlékem a cukrem, zruš to.'
          : 'Označeno, že výrobek živiny nemá (drogerie, pivo…).'} Karta je kompletní a do živin za měsíc se nepočítá.
        <button class="mk-btn-link" onclick="mapaBezZivinPrepni(${i})">↺ Zrušit</button></div></div>`
    : zivN
    ? `<div class="mk-box" style="margin-top:8px;padding:10px 12px"><div style="font-size:.74rem;font-weight:700;margin-bottom:6px">Nutriční hodnoty na 100 ${zivN.na === 'ml' ? 'ml' : 'g'}</div>${typeof eanNutriceHTML === 'function' ? eanNutriceHTML(zivN) : ''}
        <div style="font-size:.64rem;color:#8b93ad;margin-top:6px">${zivZdroj}
        <button class="mk-btn-link" onclick="eanZivinyForm('${e(zivKlic)}','mapaUzivFotoHotovo')">${zivNutri ? '✍️ Zadat podle obalu' : '✍️ Opravit ručně'}</button>${z.ean && typeof eanFotoZivinyZap === 'function' && eanFotoZivinyZap() ? ` <button class="mk-btn-link" onclick="eanFoto('${e(z.ean)}','ziviny',mapaUzivFotoHotovo)">📸 Vyfotit z obalu${typeof eanFotoPovolena === 'function' && !eanFotoPovolena() ? ' 💎' : ''}</button>` : ''}</div></div>`
    : `<div class="mk-box mk-pozn" style="margin-top:8px;color:#a8aec8"><div style="display:flex;justify-content:space-between;gap:8px"><span>Nutriční hodnoty na 100 g</span>${MK_PRAZDNE}</div>
        <div style="font-size:.72rem;margin-top:3px">${z.ean ? 'Živiny databáze zatím nemá.' : 'Bez čárového kódu je opíšeš z obalu ručně (uloží se jen tobě).'}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${z.ean && (typeof eanFotoZivinyZap !== 'function' || eanFotoZivinyZap()) ? `<button class="btn btn-sm btn-primary" style="font-size:.72rem" onclick="eanFoto('${e(z.ean)}','ziviny',mapaUzivFotoHotovo)">📸 Vyfotit tabulku živin${typeof eanFotoPovolena === 'function' && !eanFotoPovolena() ? ' 💎' : ''}</button>
        <button class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="eanFoto('${e(z.ean)}','ziviny',mapaUzivFotoHotovo,true)">🖼️ z galerie</button>` : ''}
        <button class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="eanZivinyForm('${e(zivKlic)}','mapaUzivFotoHotovo')">✍️ Zadat ručně</button>
        <button class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="mapaBezZivinPrepni(${i})" title="Drogerie, pivo, věci bez tabulky živin">🚫 Bez živin</button></div></div>`;

  // ── MOJE NÁKUPY ──
  const ob = mapaUzivObchody(z);
  const posl = z.nakupy[0]; const jed = mapaUzivCenaZaJednotku(posl);
  const nejl = ob.length > 1 && ob[0].cena && ob[ob.length-1].cena > ob[0].cena
    ? mkR('Nejlevněji', `<span style="color:var(--income)">${e(ob[0].obchodNazev)}, −${Math.round((1 - ob[0].cena / ob[ob.length-1].cena) * 100)} %</span>`) : '';
  //  v11.61: výrobek jen naskenovaný (bez účtenky) – přiřazení k položce přes okno skeneru
  const nakSynt = z.synt && typeof eanOtevriNaskenovany === 'function' ? `<div class="mk-box mk-pozn" style="margin-top:8px;font-size:.74rem;color:#a8aec8;line-height:1.5">Výrobek zatím nemáš na žádné účtence.
      <button class="btn btn-sm btn-primary" style="display:block;margin-top:6px;font-size:.74rem" onclick="mapaUzivKartaZavri();eanOtevriNaskenovany('${e(z.ean)}')">🔗 Přiřadit k položce z účtenky</button></div>` : '';
  const nak = nakSynt || `<div class="mk-dlazdice">
      <div><div class="p">Poslední cena</div><div class="h">${posl && posl.cena ? _mapaKc(posl.cena) : '—'}</div></div>
      <div><div class="p">Cena za ${jed ? jed.j : 'kg / l'}</div><div class="h">${jed ? _mapaKc(jed.cena) : '—'}</div></div></div>
    ${ob.length ? `<div class="mk-box" style="margin-top:8px">${ob.map(n => `<div class="mk-r"><span class="l" style="color:var(--text)">${e(n.obchodNazev)}${n.mesto ? `<span class="mk-sub">📍 ${e(n.mesto)}${n.kraj ? ', ' + e(n.kraj) : ''}</span>` : ''}</span>
        <span class="v" style="text-align:right;font-weight:700">${n.cena ? _mapaKc(n.cena) : '—'}</span></div>`).join('')}${nejl}</div>` : ''}`;

  // ── ROZPOČET (sekundární) ──
  const cats = (D.categories||[]).filter(c=>c.type==='expense'||c.type==='both'||!c.type);
  const cat = cats.find(c=>c.id===z.catId);
  const subs = cat?.subs || [];
  const mapaKat = z.lisiSe ? cats.find(c=>c.id===z.mapa.catId) : null;
  const rozp = `<details style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:9px 12px">
      <summary style="cursor:pointer;font-size:.78rem;color:var(--text)">💼 Rozpočet: ${cat ? e((cat.icon||'')+' '+cat.name) : '📦 Nezařazeno'}${z.stav==='moje' ? ' <span style="color:var(--income);font-size:.68rem">✋ moje volba</span>' : ''}</summary>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;align-items:center">
        <select onchange="mapaUzivZmen(${i},'cat',this.value)" style="background:var(--bg);border:1px solid var(--border);border-radius:7px;padding:5px 4px;color:var(--text);font-size:.74rem;max-width:190px">
          ${cat?'':'<option value="" selected>📦 Nezařazeno</option>'}${cats.map(c=>`<option value="${e(c.id)}"${c.id===z.catId?' selected':''}>${e((c.icon||'')+' '+c.name)}</option>`).join('')}</select>
        ${subs.length ? `<select onchange="mapaUzivZmen(${i},'sub',this.value)" style="background:var(--bg);border:1px solid var(--border);border-radius:7px;padding:5px 4px;color:var(--text);font-size:.74rem;max-width:150px">
          <option value="">— podkat. —</option>${subs.map(sb=>`<option value="${e(sb)}"${sb===z.subcat?' selected':''}>${e(sb)}</option>`).join('')}</select>` : ''}
        ${mapaKat ? `<button class="btn btn-sm" style="font-size:.7rem" onclick="mapaUzivPouzijMapu(${i})">🗺️ Použít návrh: ${e((mapaKat.icon||'')+' '+mapaKat.name)}</button>` : ''}
        ${z.maOsobni ? `<button class="btn btn-sm" style="font-size:.7rem;color:#a8aec8" onclick="mapaUzivZrus(${i})">✕ Zrušit moji volbu</button>` : ''}
      </div>
      <div style="font-size:.66rem;color:#8b93ad;margin-top:6px">Platí pro další účtenky; staré zůstanou, jak jsou.</div>
    </details>`;

  //  Identifikace a zdroje dat (jen to, co opravdu máme) – sbalené, je to „pro zvědavé“
  const katalog = mapaKartaKatalog(z, p, produkt, radek, gram);

  return `<div style="display:flex;gap:12px;align-items:center;padding-right:28px">
      ${p && p.foto ? `<img src="${e(p.foto)}" alt="" style="width:76px;height:76px;object-fit:contain;background:#fff;border-radius:14px;flex-shrink:0">`
        : rpIkDlazdice(z.tax, 76, 40, 'width:76px;height:76px;border-radius:14px;background:var(--surface2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:2.1rem;flex-shrink:0')}
      <div style="min-width:0;flex:1">
        <div style="font-size:1.15rem;font-weight:800;color:var(--text);overflow-wrap:anywhere;line-height:1.25">${e(titul)}</div>
        <div style="font-size:.78rem;color:#a8aec8;margin-top:3px">${[hodnotaPole('znacka').t, hodnotaPole('mnozstvi').t, z.synt ? 'zatím není na účtence' : 'koupeno ' + z.pocet + '×'].filter(Boolean).map(e).join(' · ')}</div>
      </div>
    </div>
    ${znacky ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">${znacky}</div>` : ''}
    ${p && typeof eanNovaPruhHTML === 'function' ? eanNovaPruhHTML(p.nova) : ''}
    ${tit('Výrobek')}<div class="mk-box">${vyr}</div>${vyrPod}
    ${tit('Zařazení')}<div class="mk-box">${zar}${zarPanel}</div>
    ${aliasy ? tit('Názvy z účtenek') + `<div class="mk-box">${aliasy}</div>` : ''}
    ${!(typeof viewingUid !== 'undefined' && viewingUid) && !z.synt ? `<div id="mkSpojit" style="margin:6px 0 2px"><button class="btn btn-sm" style="font-size:.74rem" onclick="mapaSpojitForm(${i})">🔗 Spojit se stejným výrobkem…</button>${z.hlavniNazev ? ` <span style="font-size:.7rem;color:#a8aec8">hlavní název: <b style="color:var(--text)">${e(z.hlavniNazev)}</b></span>` : ''}</div>` : ''}
    ${tit('Balení a složení')}<div class="mk-box">${bal}</div>${ziv}
    ${tit('Moje nákupy')}${nak}
    ${typeof cenyDoKarty === 'function' ? tit('Ceny v kraji') + '<div class="mk-box mk-pozn"><div id="mkCeny" style="font-size:.76rem;color:#a8aec8">⏳ Načítám…</div></div>' : ''}
    ${katalog.zdroje ? `<details class="mk-roz" style="margin-top:16px"><summary class="mk-tit" style="margin:0 0 6px;display:flex;justify-content:space-between"><span style="display:inline-flex;align-items:center;gap:7px">${rpIk('ean', 17)}Identifikace a zdroje dat</span> <span class="sip">⌄</span></summary><div class="mk-box">${katalog.zdroje}</div></details>` : ''}
    ${z.synt ? '' : `<div style="margin-top:14px">${rozp}</div>`}
    ${p ? `<div style="font-size:.64rem;color:#8b93ad;margin-top:12px;line-height:1.5">Údaje 🌍 jsou z Open Food Facts a sesterských databází (licence ODbL) – zapisují je dobrovolníci, mohou být neúplná. Nesedí? Oprav je přímo tady (✎) – oprava platí pro všechny a je 🇨🇿 komunitní: Open Food Facts ji při obnově už nepřepíše. <a href="https://world.openfoodfacts.org/product/${encodeURIComponent(z.ean)}" target="_blank" rel="noopener" style="color:#60a5fa">Výrobek na Open Food Facts ↗</a>${p.nazevCs && !p.nazevCesky && !p.nazevPopisek && p.nazevCsZdroj !== 'foto' ? ' · český název doplnila AI' : ''}</div>` : ''}`;
}
window.mapaUzivKartaHTML = mapaUzivKartaHTML;

let _mapaKartaI = -1;
async function mapaUzivDetail(i) {
  const z = _mapaZ(i); if(!z) return;
  _mapaKartaI = i;
  let o = document.getElementById('mapaKarta');
  if(!o) {
    o = document.createElement('div'); o.id = 'mapaKarta';
    o.style.cssText = 'position:fixed;inset:0;z-index:10040;background:rgba(8,10,20,.8);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px calc(16px + env(safe-area-inset-bottom))';
    //  S26 (v11.72, Milan: „karta se mi samovolně zavřela při pohybu s telefonem“): klepnutí vedle
    //  karty ji už nezavírá (dlaň u okraje displeje) – jen ✕ nebo tlačítko Zpět.
    document.body.appendChild(o);
  }
  const kresli = (prod) => { o.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:520px;position:relative">
      <button onclick="mapaUzivKartaZavri()" style="position:absolute;top:10px;right:12px;background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button>
      ${mapaUzivKartaHTML(i, prod)}</div>`;
    if (typeof cenyDoKarty === 'function') cenyDoKarty(i); };   // S25: sdílené ceny v kraji
  kresli(null);
  let _prod = null;
  if(z.ean && typeof eanNactiProdukt === 'function') {
    _prod = await eanNactiProdukt(z.ean);
    if(_mapaKartaI === i && document.getElementById('mapaKarta')) kresli(_prod);
  }
  //  v12.47: 🥕 živiny z NutriDatabáze se dotáhnou na pozadí (výrobek bez kódu / s kódem obchodu)
  if(z.tax && typeof nutriNactiAKresli === 'function' && nutriBezKodu(z.ean))
    nutriNactiAKresli(() => { if(_mapaKartaI === i && document.getElementById('mapaKarta')) kresli(_prod); });
}
function mapaUzivFotoHotovo() { mapaUzivKresli(); if(_mapaKartaI >= 0) mapaUzivDetail(_mapaKartaI); }
window.mapaUzivFotoHotovo = mapaUzivFotoHotovo;
//  S28 (v12.22): 🚫 Bez živin – značka v osobní kartě (S.uiCfg.karty[klíč].bezZivin), u kódu i bez kódu.
//  v12.87: vrací true (označil uživatel), 'auto' (káva a čaj – nutriBezZivinAuto) nebo false.
//  bezZivin: 0 = uživatel automatiku zrušil (např. kávový nápoj s mlékem a cukrem).
function mapaBezZivin(z) {
  if (!z || typeof mapaKartaLok !== 'function') return false;
  const v = mapaKartaLok(z).bezZivin;
  if (v === 0) return false;
  if (v) return true;
  return mapaBezZivinAuto(z) ? 'auto' : false;
}
function mapaBezZivinAuto(z) {
  if (!z || typeof nutriBezZivinAuto !== 'function') return false;
  let tax = z.tax || null;
  if (!tax && z.nazev && typeof rpMapaNavrh === 'function') { try { const m = rpMapaNavrh(z.nazev, null, z.ean); tax = m && m.tax; } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:mapaBezZivinAuto');} }
  return nutriBezZivinAuto(tax);
}
function mapaBezZivinPrepni(i) {
  const z = _mapaZ(i); if (!z) return;
  const nove = !mapaBezZivin(z);
  mapaKartaLokUloz(z, { bezZivin: nove ? 1 : (mapaBezZivinAuto(z) ? 0 : null) });
  if (typeof showToast === 'function') showToast(nove ? '🚫 Bez živin – karta je kompletní' : '↺ Živiny se zase počítají');
  mapaUzivFotoHotovo();
}
Object.assign(window, { mapaBezZivin, mapaBezZivinPrepni });
function mapaUzivKartaZavri() { _mapaKartaI = -1; const o = document.getElementById('mapaKarta'); if(o) o.remove(); }
function mapaUzivKartaSken(i) {
  const z = _mapaZ(i); if(!z || typeof eanSkenujPolozku !== 'function') return;
  const n = z.nakupy[0] || { raw: z.nazev, obchod: '' };
  mapaUzivKartaZavri();
  eanSkenujPolozku({ raw: n.raw, obchod: n.obchod, ean: z.ean, hotovo: () => { mapaUzivKresli(); mapaUzivDetail(i); } });
}

// ══════════════════════════════════════════════════════
//  S24 (v11.22, TODO-314, Milan): PŘEŘADIT STARÉ ÚČTENKY PODLE MAPY
//  cesta: Analýza účtenek → 🗺️ Mapa položek → „🔄 Přeřadit staré účtenky"
//  Taxonomie platí zpětně sama (dohledává se), ale ROZPOČTOVÁ KATEGORIE je u
//  položky staré účtenky uložená. Tohle ji na přání přepíše podle dnešního
//  zařazení: tvoje volba (učení kategorií) → komunitní mapa / taxonomie.
//  Klíčová slova a „Nákup = nevím" se NEpoužijí – to není lepší informace.
//  Mění se položky v účtenkách i jejich kopie v transakcích (receiptItems).
//  Vždy s náhledem, nikdy samo.
// ══════════════════════════════════════════════════════
//  v12.09 (Milan: „Přeřadit staré položky – chybí mi kontext, polovina věcí je správně, nejde to ani jednotlivě…
//  je to nejapné a nechápu to“). Nově:
//   • každý výrobek zvlášť (název, obchody a data, z → do, PROČ), zaškrtávání po jednom;
//   • jisté (tvoje volba, komunitní mapa, čárový kód) předem zaškrtnuté, odhad podle názvu ne;
//   • vynechá se: položka z restaurace (Švestka 0,5, Kečup – patří k útratě v restauraci), změna jen
//     podkategorie (Rohlík › Obchůdek – podkategorie bývá podle obchodu, ne podle výrobku);
//   • co při přeřazení nezaškrtneš, příště nenabídne (S.uiCfg.prerazeniNe, jde vrátit).
function _prerazeniRestaurace(catId, cats) {
  const c = (cats || []).find(x => x.id === catId);
  return !!c && (c.coicop === 11 || /restaura|kav[aá]rn|hospod|bistro|jídlo\s*&\s*pití/i.test(c.name || ''));
}
function _prerazeniKlic(nazev, na) { return ((typeof normName === 'function') ? normName(nazev) : String(nazev || '').toLowerCase()).replace(/ /g, '_') + '__' + na; }
function mapaPrerazeniNavrh(D) {
  D = D || getData();
  const zmeny = [], cats = D.categories || [];
  const ne = (D.uiCfg && D.uiCfg.prerazeniNe) || {};
  const zpracuj = (it, kde, r) => {
    if(!it || !it.name) return;
    const g = guessItemCatId(it.name, null, it.ean);
    if(!g || !g.catId || !(g.fromMemory || g.fromMap)) return;
    const stejnaKat = g.catId === (it.itemCatId || '');
    if(stejnaKat && (!g.subcat || g.subcat === (it.itemSubcat || ''))) return;
    const m = g.mapa || null;
    const zdroj = g.fromMemory ? 'moje' : m && m.zdrojTax === 'nazev' ? 'nazev' : m && m.zdrojTax === 'ean' ? 'ean' : 'mapa';
    const klic = _prerazeniKlic(it.name, g.catId);
    const vynech = stejnaKat ? 'podkategorie' : _prerazeniRestaurace(it.itemCatId, cats) ? 'restaurace' : ne[klic] ? 'skryto' : '';
    zmeny.push({ it, kde, r: r || null, nazev: it.name, z: it.itemCatId || '', na: g.catId, sub: g.subcat || '', stejnaKat,
      zdroj, slovo: zdroj === 'nazev' && m && m.tax ? m.tax.nazev : '', jiste: zdroj !== 'nazev', vynech, klic });
  };
  (D.receipts || []).forEach(r => (r.items || []).forEach(it => zpracuj(it, 'uctenka', r)));
  (D.transactions || []).forEach(t => (t.receiptItems || []).forEach(it => zpracuj(it, 'transakce')));
  return zmeny;
}
window.mapaPrerazeniNavrh = mapaPrerazeniNavrh;
//  Řádky okna: jeden výrobek (název + z → do) = jeden řádek se všemi nákupy.
function mapaPrerazeniRadky(zm) {
  const sk = {};
  (zm || []).filter(z => z.kde === 'uctenka' && !z.vynech).forEach(z => {
    const k = z.klic + '__' + z.z;
    const g = sk[k] || (sk[k] = { k, klic: z.klic, nazev: z.nazev, z: z.z, na: z.na, zdroj: z.zdroj, slovo: z.slovo, jiste: z.jiste, nakupy: [] });
    g.nakupy.push({ obchod: (z.r && z.r.store) || '', datum: (z.r && z.r.date) || '' });
  });
  return Object.values(sk).map(g => { g.nakupy.sort((a, b) => String(b.datum).localeCompare(String(a.datum))); return g; })
    .sort((a, b) => (b.jiste - a.jiste) || b.nakupy.length - a.nakupy.length || a.nazev.localeCompare(b.nazev, 'cs'));
}
window.mapaPrerazeniRadky = mapaPrerazeniRadky;

function mapaPrerazeniTlacitko() {
  if(typeof viewingUid !== 'undefined' && viewingUid) return '';
  const zm = mapaPrerazeniNavrh(S);
  const n = zm.filter(z => z.kde === 'uctenka' && !z.vynech).length;
  const skr = Object.keys((S.uiCfg && S.uiCfg.prerazeniNe) || {}).length;
  if(!n) return skr ? `<div style="font-size:.7rem;color:#8b93ad">🔄 Skryté návrhy přeřazení: ${skr} · <button class="mk-btn-link" style="margin:0;font-size:.7rem" onclick="mapaPrerazeniVratSkryte()">zobrazit znovu</button></div>` : '';
  return `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
    <span style="flex:1;min-width:200px;font-size:.78rem;line-height:1.45;color:var(--text)">🔄 <b>${n} položek ve starých účtenkách</b> je v jiné kategorii, než kam je aplikace zařazuje dnes.</span>
    <button class="btn btn-sm" onclick="mapaPrerazeniNahled()">Zkontrolovat</button></div>`;
}

let _prerazeniOkno = [];
function mapaPrerazeniNahled() {
  const D = S, zm = mapaPrerazeniNavrh(D);
  const cats = D.categories || [];
  const jm = id => { const c = cats.find(x => x.id === id); return c ? (c.icon || '') + ' ' + c.name : '📦 bez kategorie'; };
  const radky = _prerazeniOkno = mapaPrerazeniRadky(zm);
  const vyn = zm.filter(z => z.kde === 'uctenka' && (z.vynech === 'restaurace' || z.vynech === 'podkategorie'));
  const vynNazvy = [...new Set(vyn.map(z => z.nazev))];
  const PROC = { moje: ['tvoje volba', 'var(--income)', 'rgba(74,222,128,.12)'], mapa: ['komunitní mapa', '#60a5fa', 'rgba(96,165,250,.12)'],
                 ean: ['čárový kód', '#60a5fa', 'rgba(96,165,250,.12)'], nazev: ['odhad podle názvu', '#fbbf24', 'rgba(251,191,36,.12)'] };
  const den = d => typeof mapaDatumKratce === 'function' ? mapaDatumKratce(d) : d;
  const radek = (g, ix) => { const p = PROC[g.zdroj] || PROC.mapa;
    const kde = g.nakupy.slice(0, 3).map(n => escHtml([n.obchod, den(n.datum)].filter(Boolean).join(' '))).join(' · ') + (g.nakupy.length > 3 ? ` · +${g.nakupy.length - 3}` : '');
    return `<label style="display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--border);cursor:pointer">
      <input type="checkbox" class="przVyb" data-i="${ix}"${g.jiste ? ' checked' : ''} onchange="mapaPrerazeniPocet()" style="margin-top:3px;width:18px;height:18px;flex:none">
      <span style="min-width:0;font-size:.78rem;line-height:1.45">
        <b style="color:var(--text)">${escHtml(g.nazev)}</b>${g.nakupy.length > 1 ? ` <span style="color:#8b93ad">· ${g.nakupy.length}×</span>` : ''}
        <span style="display:block;font-size:.68rem;color:#8b93ad">${kde}</span>
        <span style="display:block;color:var(--text2)">${escHtml(jm(g.z))} → <b style="color:var(--income)">${escHtml(jm(g.na))}</b></span>
        <span style="display:inline-block;margin-top:3px;font-size:.64rem;padding:1px 7px;border-radius:6px;color:${p[1]};background:${p[2]}">${g.zdroj === 'nazev' && g.slovo ? 'odhad: „' + escHtml(g.slovo) + '“' : p[0]}</span>
      </span></label>`; };
  const jiste = radky.map((g, ix) => [g, ix]).filter(([g]) => g.jiste), odhad = radky.map((g, ix) => [g, ix]).filter(([g]) => !g.jiste);
  const sekce = (nadpis, pozn, arr) => arr.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;margin:12px 0 2px">${nadpis}</div>${pozn ? `<div style="font-size:.66rem;color:#8b93ad;margin-bottom:2px">${pozn}</div>` : ''}${arr.map(([g, ix]) => radek(g, ix)).join('')}` : '';
  let o = document.getElementById('mapaPrerazeniOkno');
  if(!o) { o = document.createElement('div'); o.id = 'mapaPrerazeniOkno';
    o.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(8,10,20,.85);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px';
    document.body.appendChild(o); }
  const zavri = `document.getElementById('mapaPrerazeniOkno').remove()`;
  o.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:520px">
    <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:800;font-size:1rem;color:var(--text)">🔄 Opravit kategorii u starých účtenek</div>
      <button onclick="${zavri}" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
    <div style="font-size:.74rem;color:#a8aec8;margin:6px 0 4px;line-height:1.5">Tyhle položky jsou na starších účtenkách v jiné rozpočtové kategorii, než kam je aplikace zařazuje dnes. Zaškrtnuté se přeřadí (i ve statistikách a rozpočtech), ostatní zůstanou, jak jsou. Částky ani účtenky se nemění.</div>
    ${radky.length ? '' : '<div style="font-size:.78rem;color:var(--text2);padding:10px 0">Nic k přeřazení.</div>'}
    ${sekce('✅ Jisté – tvoje volba, komunitní mapa nebo čárový kód', '', jiste)}
    ${sekce('🧭 Odhad podle názvu – zkontroluj', 'Aplikace tu jen hádá podle názvu z účtenky. Zaškrtni jen to, co sedí.', odhad)}
    ${vyn.length ? `<div style="font-size:.72rem;font-weight:700;color:#a8aec8;margin:12px 0 2px">Vynecháno automaticky</div>
      <div style="font-size:.68rem;color:#8b93ad;line-height:1.5">Položky z restaurace a změny jen podkategorie (podkategorie bývá podle obchodu, ne podle výrobku) – ${vyn.length}× (${vynNazvy.slice(0, 4).map(escHtml).join(', ')}${vynNazvy.length > 4 ? ' …' : ''})</div>` : ''}
    <div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-primary" id="przTlacitko" style="flex:1" onclick="mapaPrerazeniProvestVyber()"${radky.length ? '' : ' disabled'}>✅ Přeřadit vybrané</button>
      <button class="btn" onclick="${zavri}">Zavřít</button></div>
    ${radky.length ? '<div style="font-size:.66rem;color:#8b93ad;margin-top:8px">Co nezaškrtneš, příště už nenabídne (jde vrátit v Mapě položek).</div>' : ''}</div>`;
  mapaPrerazeniPocet();
}
function mapaPrerazeniPocet() {
  const b = document.getElementById('przTlacitko'); if(!b) return;
  const vyb = [...document.querySelectorAll('.przVyb')].filter(x => x.checked).map(x => _prerazeniOkno[+x.dataset.i]).filter(Boolean);
  const n = vyb.reduce((a, g) => a + g.nakupy.length, 0);
  b.textContent = '✅ Přeřadit vybrané (' + n + ')';
}
//  vyber = seznam řádků (z mapaPrerazeniRadky) k přeřazení; nevybrane = skrýt příště.
//  Bez parametru (starší volání) se přeřadí všechno, co se nevynechává.
function mapaPrerazeniProvest(vyber, nevybrane) {
  const zm = mapaPrerazeniNavrh(S);
  const cats = S.categories || [];
  const ano = vyber ? new Set(vyber.map(g => g.klic + '__' + g.z)) : null;
  let n = 0;
  zm.forEach(z => {
    if(z.vynech) return;
    if(ano && !ano.has(z.klic + '__' + z.z)) return;
    const c = cats.find(x => x.id === z.na); if(!c) return;
    z.it.itemCatId = z.na; z.it.itemCat = c.name; z.it.itemSubcat = z.sub || '';
    if(z.kde === 'uctenka') n++;
  });
  if((nevybrane || []).length) {
    S.uiCfg = S.uiCfg || {};
    const ne = Object.assign({}, S.uiCfg.prerazeniNe);
    nevybrane.forEach(g => { ne[g.klic] = Date.now(); });
    const kl = Object.keys(ne); if(kl.length > 400) kl.sort((a, b) => ne[a] - ne[b]).slice(0, kl.length - 400).forEach(k => delete ne[k]);
    S.uiCfg.prerazeniNe = ne;
  }
  if(typeof save === 'function') save();
  const o = document.getElementById('mapaPrerazeniOkno'); if(o) o.remove();
  if(typeof showToast === 'function') showToast('🔄 Přeřazeno ' + n + ' položek' + ((nevybrane || []).length ? ' · ' + nevybrane.length + ' skryto' : ''));
  mapaUzivKresli();
  return n;
}
function mapaPrerazeniProvestVyber() {
  const ch = [...document.querySelectorAll('.przVyb')];
  const vyb = ch.filter(x => x.checked).map(x => _prerazeniOkno[+x.dataset.i]).filter(Boolean);
  const nevyb = ch.filter(x => !x.checked).map(x => _prerazeniOkno[+x.dataset.i]).filter(Boolean);
  mapaPrerazeniProvest(vyb, nevyb);
}
function mapaPrerazeniVratSkryte() {
  if(S.uiCfg) delete S.uiCfg.prerazeniNe;
  if(typeof save === 'function') save();
  mapaUzivKresli();
}
Object.assign(window, { mapaPrerazeniNahled, mapaPrerazeniProvest, mapaPrerazeniProvestVyber, mapaPrerazeniPocet, mapaPrerazeniVratSkryte });

function mapaUzivKresli() {
  //  Přepočet stavu (mapa se mohla právě dotáhnout) bez překreslení celé stránky.
  const el = document.getElementById('mapaUzivSeznam'); if(!el) return;
  _mapaUziv = mapaUzivData(_mapaUzivReceipts);
  el.innerHTML = mapaUzivSeznamHTML();
  const st = document.getElementById('mapaUzivStat'); if(st) st.innerHTML = mapaUzivStatHTML();
  const pz = document.getElementById('mapaPrerazeni'); if(pz) pz.innerHTML = mapaPrerazeniTlacitko();
  const f = document.getElementById('mapaUzivFiltry'); if(f) f.innerHTML = mapaUzivFiltryHTML();
  const pr = document.getElementById('mapaUzivPrevod');
  if(pr) { const otevreno = pr.querySelector('details')?.open; pr.innerHTML = mapaUzivPrevodHTML(); if(otevreno) pr.querySelector('details')?.setAttribute('open',''); }
}
async function mapaUzivPrevod(podId, catId) {
  if(typeof saveTaxRozpocet !== 'function') return;
  await saveTaxRozpocet(podId, catId);
  if(typeof showToast==='function') showToast(catId ? '💼 Uloženo – platí pro další účtenky' : '💼 Vráceno na výchozí');
  mapaUzivKresli();
}
window.mapaUzivKresli = mapaUzivKresli;
window.mapaUzivPrevod = mapaUzivPrevod;

function mapaUzivStav(id) { _mapaUzivFiltr.stav = id; mapaUzivKresli(); }
function mapaUzivOblast(id) { _mapaUzivFiltr.oblast = id; mapaUzivKresli(); }
function mapaUzivHledej(v) {
  _mapaUzivFiltr.hledat = v;
  const el = document.getElementById('mapaUzivSeznam'); if(el) el.innerHTML = mapaUzivSeznamHTML();
}
function _mapaPoZmene(i) { mapaUzivKresli(); if(_mapaKartaI === i) mapaUzivDetail(i); }
//  v11.92: skupina podle kódu může mít víc názvů z účtenek – volba platí pro všechny.
function _mapaNazvySkupiny(z) {
  const nn = (typeof normName === 'function') ? normName : (t => String(t || '').toLowerCase());
  const v = new Map(); [z.nazev, ...(z.nakupy || []).map(n => n.raw)].forEach(t => { t = String(t || '').trim(); const k = nn(t); if (k && !v.has(k)) v.set(k, t); });
  return [...v.values()];
}
async function mapaUzivZmen(i, co, hodnota) {
  const z = _mapaUziv[i]; if(!z) return;
  if(co === 'cat') {
    if(!hodnota) return;
    for (const n of _mapaNazvySkupiny(z)) await saveCategoryMapping(n, hodnota, '', 'uzivatel');
  } else {
    if(!z.catId) return;
    for (const n of _mapaNazvySkupiny(z)) await saveCategoryMapping(n, z.catId, hodnota, 'uzivatel');
  }
  if(typeof showToast==='function') showToast('✋ Zapamatováno – platí pro další účtenky');
  _mapaPoZmene(i);
}
async function mapaUzivPouzijMapu(i) {
  const z = _mapaUziv[i]; if(!z || !z.mapa?.catId) return;
  for (const n of _mapaNazvySkupiny(z)) await saveCategoryMapping(n, z.mapa.catId, z.mapa.subcat||'', 'uzivatel');
  if(typeof showToast==='function') showToast('🗺️ Použit návrh mapy');
  _mapaPoZmene(i);
}
async function mapaUzivZrus(i) {
  const z = _mapaUziv[i]; if(!z) return;
  for (const n of _mapaNazvySkupiny(z)) await deleteCategoryMapping(n);
  if(typeof showToast==='function') showToast('Volba zrušena');
  _mapaPoZmene(i);
}
Object.assign(window, { mapaUzivStav, mapaUzivOblast, mapaUzivHledej, mapaUzivZmen, mapaUzivPouzijMapu, mapaUzivZrus,
  mapaUzivDetail, mapaUzivKartaZavri, mapaUzivKartaSken });

// ══════════════════════════════════════════════════════
//  S26 (v11.67, Milan): NÁKUPNÍ DNA – ŽIVINY
//  cesta: Analýza účtenek → 🧠 Učení → 🥗 Živiny v nákupu (pod Nákupní DNA)
//  Kolik energie, cukru, soli, tuku a bílkovin domácnost za měsíc NAKOUPILA –
//  z karet výrobků (čárový kód: Open Food Facts / fotka tabulky / ruční zápis,
//  bez kódu: tvoje osobní karta) a z koupeného množství (gramáž × počet kusů,
//  vážené zboží podle váhy). Počítá se jen tam, kde známe živiny I množství –
//  položka bez dat se nepočítá jako nula, jen sníží pokrytí (SKILL 82).
//  Nic nehodnotíme (filozofie appky): semafor je standardní britský štítek FSA
//  na 100 g průměrného nákupu, ne známka uživatele.
// ══════════════════════════════════════════════════════
const DNA_ZIVINY = [
  ['kcal', 'Energie', 'kcal'], ['tuky', 'Tuky', 'g'], ['nasycene', 'z toho nasycené', 'g'],
  ['cukry', 'Cukry', 'g'], ['sul', 'Sůl', 'g'], ['bilkoviny', 'Bílkoviny', 'g'], ['vlaknina', 'Vláknina', 'g'],
];
const DNA_NUTRI = { a: '#038141', b: '#85bb2f', c: '#fecb02', d: '#ee8100', e: '#e63e11' };

//  Živiny na 100 g/ml a Nutri-Score položky: karta podle kódu, jinak osobní karta.
//  v12.47 (S29): 3. zdroj 🥕 NutriDatabáze – jen položka bez čárového kódu / s kódem obchodu (nutri.js rozhodne).
function dnaKartaPolozky(it, produkt, kartaLok, nutri) {
  let n = null, ns = '';
  const p = it.ean && typeof produkt === 'function' ? produkt(it.ean) : null;
  if (p && p.stav === 'nalezeno') { n = p.nutriceObal || p.nutrice || null; ns = String(p.nutriscore || '').toLowerCase(); }
  if (!n && typeof kartaLok === 'function') { const k = kartaLok(it); if (k && k.nutrice) n = k.nutrice; }
  if (!n && typeof nutri === 'function') n = nutri(it) || null;
  return { n: (n && typeof n === 'object') ? n : null, ns: /^[a-e]$/.test(ns) ? ns : '' };
}
//  Kolik gramů (mililitrů) se koupilo: vážené = váha, balené = gramáž × kusy.
function dnaMnozstvi(it) { const x = dnaMnozstviInfo(it); return x ? x.g : null; }
//  v12.85 (Výživa fáze 3, rozhodnutí 7): { g, zdroj } – zdroj 'obvykla' = obvyklá váha kusu
function dnaMnozstviInfo(it) {
  const q = parseFloat(it.qty) || 1;
  if (typeof rpVazene === 'function' && rpVazene(it)) return { g: q * 1000, zdroj: 'vazene' };
  const g = (typeof gramazPolozky === 'function') ? gramazPolozky(it) : null;
  if (g && (g.j === 'g' || g.j === 'ml') && g.m > 0) return { g: g.m * Math.round(q) || g.m, zdroj: g.zdroj || '' };
  const o = obvyklaVaha(it);
  return o ? { g: o.g * Math.max(1, Math.round(q)), zdroj: 'obvykla', nazev: o.nazev } : null;
}
//  OBVYKLÁ VÁHA KUSU – jen když gramáž neznáme odjinud (ruční balení, obal, karta, název z účtenky
//  mají přednost). Klíč = obecný název z taxonomie. U ovoce a zeleniny NÁKUPNÍ váha (se slupkou) –
//  jedlý podíl (banán 64 %) dopočítá NutriDatabáze. Přepíšeš v 🗺️ Mapě položek → výrobek → Balení.
const OBVYKLA_VAHA = {
  'rohlík': 43, 'grahamový rohlík': 50, 'houska': 60, 'kaiserka': 60, 'bulka': 60, 'dalamánek': 60,
  'croissant': 60, 'kobliha': 70, 'koláč': 70, 'šáteček': 80, 'donut': 60, 'muffin': 80, 'preclík': 80,
  'makovka': 50, 'pita': 80, 'tortilla': 60, 'chléb': 1000,
  'raženka': 60, 'pletýnka': 60, 'vícezrnné pečivo': 60, 'loupák': 60, 'bageta': 110, 'ciabatta': 100,   // v13.31
  'banán': 180, 'jablko': 150, 'hruška': 170, 'pomeranč': 200, 'mandarinka': 80, 'kiwi': 80, 'citron': 110,
  'limetka': 60, 'avokádo': 200, 'mango': 350, 'broskev': 150, 'nektarinka': 150,
  'okurka': 350, 'paprika': 160, 'cibule': 120, 'česnek': 50, 'mrkev': 80, 'brokolice': 400, 'květák': 800,
  'cuketa': 250, 'lilek': 300,
};
function obvyklaVaha(it) {
  if (!it || !it.name) return null;
  const m = typeof rpMapaNavrh === 'function' ? rpMapaNavrh(it.name, null, it.ean) : null;
  const id = m && m.tax && String(m.tax.nazev || '').toLowerCase();   // obecný název s diakritikou (id je bez ní)
  if (m && m.tax && m.tax.podId === 'vejce') return obvyklaVahaVejce(it);
  return id && OBVYKLA_VAHA[id] ? { g: OBVYKLA_VAHA[id], nazev: id } : null;
}
//  v12.87 (Milan: vejce nemají tabulku): balení vajec = počet kusů z názvu × váha podle velikostní
//  třídy EU (S < 53 g, M 53–63, L 63–73, XL ≥ 73 → střed 48 / 58 / 68 / 78 g; bez třídy M).
//  Počet bez údaje v názvu: dražší položka (≥ 15 Kč za kus účtenky) = plato 10 ks, jinak 1 vejce.
//  Skořápku odečte NutriDatabáze jedlým podílem. Vrací váhu JEDNOHO kusu účtenky (balení).
const VEJCE_VAHA = { S: 48, M: 58, L: 68, XL: 78 };
function obvyklaVahaVejce(it) {
  const t = ' ' + String(it.name || '').toUpperCase().replace(/[^0-9A-ZÁ-Ž]+/g, ' ') + ' ';
  const tr = (t.match(/ (XL|L|M|S) /) || [])[1] || 'M';
  const ks = parseInt((t.match(/ (\d{1,2}) ?(?:KS|X) /) || t.match(/ X ?(\d{1,2}) /) || [])[1], 10);
  const cena = (typeof lineAmt === 'function' ? lineAmt(it) : parseFloat(it.price) || 0) / (parseFloat(it.qty) > 1 ? Math.round(parseFloat(it.qty)) : 1);
  const n = ks > 0 && ks <= 60 ? ks : (cena >= 15 ? 10 : 1);
  return { g: n * VEJCE_VAHA[tr], nazev: `vejce ${n} × ${VEJCE_VAHA[tr]} g (${tr})` };
}
//  Je položka jídlo / pití? Podle CZ-COICOP 01 a 02 (koš ČSÚ nebo taxonomie), nebo má živiny.
function dnaJeJidlo(it, maZiviny) {
  if (maZiviny) return true;
  const kod = (typeof cenyKodPolozky === 'function') ? cenyKodPolozky(it.name || '') : '';
  //  v12.84 (Milan: „drogerie, ubrousky, nářadí… nemohou být součástí“): pokrytí počítá jen JÍDLO
  //  A PITÍ – COICOP 01 (potraviny, nealko) a 02.1 (alkohol). Tabák (02.2/02.3), drogerie, domácnost
  //  apod. se do útraty za jídlo nezapočítávají vůbec (dřív by cigarety pokrytí snižovaly).
  return /^0?1(\.|$)|^0?2\.1(\.|$)/.test(String(kod));
}

//  Čistý výpočet (testuje tools/smoke_dna_ziviny.js).
//  v12.81: kazda(r, it, n, g, utrata) – volitelně pro každou položku jídla (n / g = null, když je neznáme);
//  🥗 Výživa z toho skládá skupiny potravin a nákupy měsíce, aby součty seděly s tímto souhrnem.
function dnaZivinyData(receipts, m, y, produkt, kartaLok, bezZivin, nutri, kazda) {
  const sum = {}; DNA_ZIVINY.forEach(([k]) => { sum[k] = 0; });
  const ns = { a: 0, b: 0, c: 0, d: 0, e: 0 }; let nsUtrata = 0;
  const prispevek = { cukry: {}, sul: {} };
  let jidloUtrata = 0, pokrytaUtrata = 0, jidloPolozek = 0, pokrytoPolozek = 0, gramu = 0, zNutri = 0;
  const chybi = {}, zObvykle = new Set();
  const seen = new Set();
  (receipts || []).forEach(r => {
    if (!r || !r.date) return;
    const d = new Date(String(r.date).slice(0, 10) + 'T12:00:00');
    if (isNaN(d) || d.getMonth() !== m || d.getFullYear() !== y) return;
    const sig = `${r.store}|${r.date}|${Math.round((r.total || 0) * 100)}|${(r.items || []).length}`;
    if (seen.has(sig)) return; seen.add(sig);                       // stejná deduplikace jako Analýza účtenek
    (r.items || []).forEach(it => {
      if (!it || !it.name) return;
      const utrata = (typeof lineAmt === 'function') ? lineAmt(it) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1);
      if (!(utrata > 0)) return;
      const { n, ns: znamka } = dnaKartaPolozky(it, produkt, kartaLok, nutri);
      //  v12.22: 🚫 bez živin (pivo) nesnižuje pokrytí. v12.87: obecná hodnota z NutriDatabáze značku
      //  nepřebije a káva / čaj ('auto') se nepočítají, ani když hodnoty známe (zrnka se nejí).
      const _bz = typeof bezZivin === 'function' ? bezZivin(it) : false;
      if (_bz && (!n || n.zdroj === 'nutri' || _bz === 'auto')) return;
      if (!dnaJeJidlo(it, !!n)) return;
      jidloUtrata += utrata; jidloPolozek++;
      if (znamka) { ns[znamka] += utrata; nsUtrata += utrata; }
      //  v12.47: NutriDatabáze udává hodnoty na 100 g JEDLÉHO podílu → koupená váha × jedlý podíl (banán 64 %)
      const mi = n ? dnaMnozstviInfo(it) : null, g0 = mi ? mi.g : null;
      const g = g0 && n.zdroj === 'nutri' && n.jedle > 0 && n.jedle < 1 ? g0 * n.jedle : g0;
      if (typeof kazda === 'function') kazda(r, it, n && g ? n : null, n && g ? g : null, utrata);
      if (!n || !g) { const k = it.name; chybi[k] = (chybi[k] || 0) + utrata; return; }
      pokrytaUtrata += utrata; pokrytoPolozek++; gramu += g;
      if (n.zdroj === 'nutri') zNutri++;
      if (mi && mi.zdroj === 'obvykla') zObvykle.add(mi.nazev);   // v12.85
      DNA_ZIVINY.forEach(([k]) => { const v = parseFloat(n[k]); if (isFinite(v) && v >= 0) sum[k] += v * g / 100; });
      ['cukry', 'sul'].forEach(k => {
        const v = parseFloat(n[k]); if (!(v > 0)) return;
        const nazev = it.eanNazev || it.name;
        prispevek[k][nazev] = (prispevek[k][nazev] || 0) + v * g / 100;
      });
    });
  });
  const top = k => Object.entries(prispevek[k]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([nazev, g]) => ({ nazev, g }));
  const na100 = {}; DNA_ZIVINY.forEach(([k]) => { na100[k] = gramu > 0 ? sum[k] / gramu * 100 : null; });
  return {
    sum, na100, gramu, jidloUtrata, pokrytaUtrata, jidloPolozek, pokrytoPolozek, zNutri, obvykla: [...zObvykle],
    pokryti: jidloUtrata > 0 ? Math.round(pokrytaUtrata / jidloUtrata * 100) : 0,
    nutri: nsUtrata > 0 ? Object.fromEntries(Object.entries(ns).map(([k, v]) => [k, Math.round(v / nsUtrata * 100)])) : null,
    topCukry: top('cukry'), topSul: top('sul'),
    chybi: Object.entries(chybi).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([nazev]) => nazev),
  };
}

function dnaZivinyHTML(d, m, y, titulek) {
  const mes = (typeof CZ_M !== 'undefined' ? CZ_M[m] : String(m + 1)) + ' ' + y;
  const fmtG = v => v >= 1000 ? (Math.round(v / 100) / 10).toLocaleString('cs-CZ') + ' kg' : Math.round(v).toLocaleString('cs-CZ') + ' g';
  //  V tabulce jen čísla, jednotka je u názvu živiny (na telefonu se 4 sloupce s jednotkami nevešly)
  const fmtV = (v, j) => j === 'kcal' ? Math.round(v).toLocaleString('cs-CZ') : (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('cs-CZ');
  const hlava = `<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">${titulek || '🥗 Živiny v nákupu'}</span>
    <span style="font-size:.68rem;color:#a8aec8">${escHtml(mes)}</span></div><div class="card-body">`;
  //  Prázdný stav vysvětlí, co chybí a jak to doplnit (SKILL 22)
  if (!d.jidloPolozek) return hlava + `<div style="font-size:.8rem;color:#c9cede;line-height:1.6">V ${escHtml(mes.toLowerCase())} zatím nemáš žádnou účtenku s jídlem nebo pitím.</div></div></div>`;
  const chybiTxt = d.chybi.length ? ` Chybí třeba u: <b style="color:#e8eaf2">${d.chybi.map(escHtml).join(', ')}</b>.` : '';
  const jak = `<div style="font-size:.74rem;color:#a8aec8;line-height:1.55;margin-top:6px">Živiny se berou z karty výrobku. Doplníš je klepnutím na 📷 u položky v editoru účtenky (čárový kód), nebo v 🗺️ Mapě položek → výrobek → Živiny (fotka tabulky nebo ručně).</div>`;
  if (d.pokryti < 20 || d.gramu <= 0) {
    return hlava + `<div style="font-size:.8rem;color:#c9cede;line-height:1.6">Živiny zatím známe jen u <b>${d.pokryti} %</b> útraty za jídlo (${d.pokrytoPolozek} z ${d.jidloPolozek} položek) – na souhrn za měsíc je to málo, vycházel by zkreslený.${chybiTxt}</div>${jak}</div></div>`;
  }
  const dni = (() => { const t = new Date(); return (t.getMonth() === m && t.getFullYear() === y) ? t.getDate() : new Date(y, m + 1, 0).getDate(); })();
  const tecka = k => {
    const u = (typeof eanSemaforUroven === 'function' && d.na100[k] != null) ? eanSemaforUroven(k, d.na100[k]) : null;
    const c = { nizka: '#34d399', stredni: '#fbbf24', vysoka: '#f87171' }[u];
    return c ? `<span title="${{ nizka: 'nízký', stredni: 'střední', vysoka: 'vysoký' }[u]} obsah na 100 g (FSA)" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c};margin-left:6px"></span>` : '';
  };
  //  v12.85: energie i v kJ – pod kcal menším písmem (4 sloupce se na telefon nevejdou vedle sebe)
  const kj = (v, k) => k !== 'kcal' || v == null ? '' : `<div style="font-size:.64rem;font-weight:400;color:#a8aec8">${Math.round(v * 4.184).toLocaleString('cs-CZ')} kJ</div>`;
  const radky = DNA_ZIVINY.map(([k, nazev, j]) => `<tr style="border-top:1px solid var(--border)">
      <td style="padding:6px 4px;color:#e8eaf2${k === 'nasycene' ? ';padding-left:12px;color:#c9cede' : ''}">${nazev} <span style="color:#a8aec8;font-size:.68rem">${j}</span></td>
      <td style="padding:6px 4px;text-align:right;font-weight:700;color:#e8eaf2;white-space:nowrap">${fmtV(d.sum[k], j)}${kj(d.sum[k], k)}</td>
      <td style="padding:6px 4px;text-align:right;color:#c9cede;white-space:nowrap">${fmtV(d.sum[k] / dni, j)}${kj(d.sum[k] / dni, k)}</td>
      <td style="padding:6px 4px;text-align:right;color:#c9cede;white-space:nowrap">${d.na100[k] == null ? '–' : fmtV(d.na100[k], j) + kj(d.na100[k], k)}<span style="display:inline-block;width:15px;text-align:right">${tecka(k)}</span></td></tr>`).join('');
  const nutri = !d.nutri ? '' : `<div style="margin-top:12px">
      <div style="font-size:.74rem;color:#c9cede;margin-bottom:5px">Nutri-Score nákupu (podle útraty)</div>
      <div style="display:flex;height:16px;border-radius:8px;overflow:hidden">${['a', 'b', 'c', 'd', 'e'].filter(k => d.nutri[k] > 0).map(k => `<div title="${k.toUpperCase()}: ${d.nutri[k]} %" style="width:${d.nutri[k]}%;background:${DNA_NUTRI[k]}"></div>`).join('')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:.72rem;margin-top:5px">${['a', 'b', 'c', 'd', 'e'].map(k => `<span style="display:flex;align-items:center;gap:4px;color:#c9cede"><span style="width:10px;height:10px;border-radius:2px;background:${DNA_NUTRI[k]}"></span>${k.toUpperCase()} ${d.nutri[k]} %</span>`).join('')}</div></div>`;
  const topBlok = (t, nadpis) => !t.length ? '' : `<div style="flex:1 1 200px;min-width:0">
      <div style="font-size:.74rem;color:#c9cede;margin-bottom:3px">${nadpis}</div>
      ${t.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:.76rem;padding:2px 0"><span style="color:#e8eaf2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(x.nazev)}</span><span style="color:#c9cede;white-space:nowrap">${fmtG(x.g)}</span></div>`).join('')}</div>`;
  return hlava + `
    <div style="font-size:.76rem;color:#c9cede;line-height:1.55;margin-bottom:8px">Co domácnost za měsíc <b>nakoupila</b> (ne snědla) – ${fmtG(d.gramu)} potravin a nápojů, u kterých známe živiny i množství.
      Pokrytí <b style="color:${d.pokryti >= 60 ? 'var(--income)' : '#fbbf24'}">${d.pokryti} %</b> útraty za jídlo (${d.pokrytoPolozek} z ${d.jidloPolozek} položek).${d.pokryti < 100 ? chybiTxt : ''}</div>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.76rem">
      <thead><tr style="color:#a8aec8;text-align:left"><th style="padding:5px 4px">Živina</th><th style="padding:5px 4px;text-align:right">Měsíc</th><th style="padding:5px 4px;text-align:right">Den</th><th style="padding:5px 4px;text-align:right">Na 100 g</th></tr></thead>
      <tbody>${radky}</tbody></table></div>
    ${nutri}
    ${(d.topCukry.length || d.topSul.length) ? `<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px">${topBlok(d.topCukry, 'Nejvíc cukru přinesly')}${topBlok(d.topSul, 'Nejvíc soli přinesly')}</div>` : ''}
    <div style="font-size:.7rem;color:#a8aec8;line-height:1.55;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
      Na den = za ${dni} ${dni === 1 ? 'den' : dni < 5 ? 'dny' : 'dní'} měsíce, za celou domácnost. Tečka u hodnoty na 100 g je britský semafor FSA (nízký / střední / vysoký obsah) – jen orientace, ne hodnocení.
      Položky bez živin nebo bez gramáže se nepočítají (nejsou nula).${d.obvykla && d.obvykla.length ? `<br>⚖️ Obvyklá váha kusu: ${d.obvykla.slice(0, 4).map(x => escHtml(x) + (OBVYKLA_VAHA[x] ? ' ' + OBVYKLA_VAHA[x] + ' g' : '')).join(', ')}${d.obvykla.length > 4 ? '…' : ''} – přesnou doplníš v 🗺️ Mapě položek → výrobek → Balení.` : ''}${d.zNutri ? `<br>🥕 ${d.zNutri} ${d.zNutri === 1 ? 'položka bez čárového kódu má' : d.zNutri < 5 ? 'položky bez čárového kódu mají' : 'položek bez čárového kódu má'} orientační hodnoty z NutriDatabáze (na jedlý podíl). ${typeof nutriCitaceHTML === 'function' ? nutriCitaceHTML() : ''}` : ''}</div>
    ${d.pokryti < 60 ? jak : ''}
  </div></div>`;
}

//  Kreslí se do #dnaZiviny až po vykreslení záložky; karty výrobků dotáhne na pozadí.
async function dnaZivinyKresli() {
  const el = document.getElementById('dnaZiviny'); if (!el) return;
  const m = S.curMonth, y = S.curYear;
  const produkt = e => (typeof eanProduktZCache === 'function') ? eanProduktZCache(e) : null;
  const kartaLok = it => (it.ean || typeof mapaKartaLok !== 'function' || typeof normName !== 'function') ? null : mapaKartaLok({ klic: normName(it.name || '') });
  const bezZivin = it => typeof mapaBezZivin === 'function' && mapaBezZivin(it.ean ? { ean: it.ean, nazev: it.name } : { klic: typeof normName === 'function' ? normName(it.name || '') : it.name, nazev: it.name });
  const nutri = it => typeof nutriProPolozku === 'function' ? nutriProPolozku(it) : null;   // v12.47: 🥕 NutriDatabáze
  const kresli = () => { const e2 = document.getElementById('dnaZiviny'); if (e2) e2.innerHTML = dnaZivinyHTML(dnaZivinyData(S.receipts || [], m, y, produkt, kartaLok, bezZivin, nutri), m, y) + (typeof chytreTalirHTML === 'function' ? chytreTalirHTML() : ''); };   // v12.58: 🍽️ Cena talíře
  kresli();
  if (typeof nutriNactiAKresli === 'function') nutriNactiAKresli(kresli);
  try {
    const eany = [];
    (S.receipts || []).forEach(r => { const d = new Date(String(r && r.date || '').slice(0, 10) + 'T12:00:00');
      if (!isNaN(d) && d.getMonth() === m && d.getFullYear() === y) (r.items || []).forEach(it => { if (it && it.ean) eany.push(it.ean); }); });
    if (eany.length && typeof eanNactiVse === 'function' && await eanNactiVse(eany)) kresli();
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:dnaZivinyKresli');}
}
Object.assign(window, { dnaZivinyData, dnaZivinyHTML, dnaZivinyKresli });

function buildLearnTab(receipts, allItems, storeStats, totalSpent) {
  if(receipts.length < 3) {
    return '<div id="utab-learn-content" style="display:none"><div class="card"><div class="card-body">'
      + '<div class="empty"><div class="ei">🧠</div><div class="et">Automatické učení</div>'
      + '<div style="font-size:.76rem;color:var(--text2);margin-top:8px">Naskenujte alespoň 3 účtenky a aplikace začne chápat vaše nákupní návyky.</div>'
      + '</div></div></div></div>';
  }

  // ── Pattern learning ──
  // 1. Kde nakupuješ
  const topStore = Object.entries(storeStats).sort((a,b)=>b[1].visits-a[1].visits)[0];
  const topStoreName = topStore?.[0]||'';
  const topStoreVisits = topStore?.[1]?.visits||0;

  // 2. Typický nákup – medián
  const sortedTotals = [...receipts].map(r=>r.total||0).sort((a,b)=>a-b);
  const medianReceipt = sortedTotals[Math.floor(sortedTotals.length/2)]||0;

  // 3. Nejčastější den nákupu
  const dayCount = {};
  const CZ_D2 = ['Neděle','Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota'];
  receipts.forEach(r=>{
    if(!r.date)return;
    const d = new Date(r.date+'T12:00:00').getDay();
    dayCount[d] = (dayCount[d]||0)+1;
  });
  const topDay = Object.entries(dayCount).sort((a,b)=>b[1]-a[1])[0];
  const topDayName = topDay ? CZ_D2[parseInt(topDay[0])] : '–';

  // 4. Predikce příštího nákupu
  const sortedDates = receipts.map(r=>r.date).filter(Boolean).sort();
  let avgInterval = 0, nextShop = '';
  if(sortedDates.length >= 2) {
    const intervals = [];
    for(let i=1;i<sortedDates.length;i++){
      const d = (new Date(sortedDates[i])-new Date(sortedDates[i-1]))/(24*60*60*1000);
      if(d>0&&d<60) intervals.push(d);
    }
    if(intervals.length) {
      avgInterval = Math.round(intervals.reduce((a,b)=>a+b,0)/intervals.length);
      const lastDate = new Date(sortedDates[sortedDates.length-1]);
      const nextDate = new Date(lastDate.getTime()+avgInterval*24*60*60*1000);
      const daysUntil = Math.round((nextDate-new Date())/(24*60*60*1000));
      nextShop = daysUntil <= 0 ? 'Dnes nebo včera' : daysUntil === 1 ? 'Zítra' : 'Za '+daysUntil+' dní';
    }
  }

  // 5. Nákupní DNA – kategorie pie chart data
  //  S26 (v11.70, Milan): podle kategorií POLOŽEK (co jsi koupil), ne podle „typu obchodu“ účtenky
  const catStats = {};
  { const _cats = getData().categories || [];
    //  v12.12: Nákupní DNA za vybraný měsíc (přepínač 📅 / ∞ Vše, stejný jako ve Statistikách)
    receipts.filter(r => rpStatObdobi() === 'all' || rpVMesici(r.date)).forEach(r => (r.items || []).forEach(it => { const c = _cats.find(x => x.id === it.itemCatId);
      const k = c ? ((c.icon ? c.icon + ' ' : '') + c.name) : 'Ostatní'; catStats[k] = (catStats[k] || 0) + lineAmt(it); })); }
  const catTotal = Object.values(catStats).reduce((a,b)=>a+b,0);
  const dnaColors = ['#4ade80','#60a5fa','#f87171','#fbbf24','#a78bfa','#34d399','#fb923c'];

  // 6. Frequent items – automatické kategorizace
  const itemFreq = {};
  allItems.forEach(it=>{
    const k=(it.name||'').trim().toLowerCase();
    if(k.length<3)return;
    if(rpIsGenericName(it.name) || rpJeZaloha(it.name))return;   // S25 (TODO-276): „Pečivo 14×“ není výrobek, ale oddělení; v12.05: ani záloha
    if(!itemFreq[k])itemFreq[k]={name:it.name,count:0,total:0,stores:new Set()};
    itemFreq[k].count++;
    itemFreq[k].total+=it.price||0;
    if(it.store)itemFreq[k].stores.add(it.store);
  });
  const frequentItems = Object.values(itemFreq).filter(v=>v.count>=2).sort((a,b)=>b.count-a.count).slice(0,6);

  let html = '<div id="utab-learn-content" style="display:none">';

  // Co aplikace ví
  html += '<div style="background:linear-gradient(135deg,rgba(96,165,250,.08),rgba(74,222,128,.05));border:1px solid rgba(96,165,250,.2);border-radius:var(--radius);padding:16px;margin-bottom:14px">'
    + '<div style="font-size:.72rem;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:.06em;margin-bottom:12px">🧠 Co se aplikace naučila</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">';

  if(topStoreName) html += '<div style="background:var(--surface2);border-radius:10px;padding:10px;border:1px solid var(--border)">'
    + '<div style="font-size:.68rem;color:var(--text2);margin-bottom:3px">Oblíbený obchod</div>'
    + '<div style="font-weight:700;font-size:.9rem">🏪 '+topStoreName+'</div>'
    + '<div style="font-size:.72rem;color:var(--text2)">'+topStoreVisits+' návštěv</div></div>';

  html += '<div style="background:var(--surface2);border-radius:10px;padding:10px;border:1px solid var(--border)">'
    + '<div style="font-size:.68rem;color:var(--text2);margin-bottom:3px">Typický nákup</div>'
    + '<div style="font-weight:700;font-size:.9rem">💰 '+fmtB(Math.round(medianReceipt))+'</div>'
    + '<div style="font-size:.72rem;color:var(--text2)">medián z '+receipts.length+' nákupů</div></div>';

  if(topDayName) html += '<div style="background:var(--surface2);border-radius:10px;padding:10px;border:1px solid var(--border)">'
    + '<div style="font-size:.68rem;color:var(--text2);margin-bottom:3px">Nejčastější den nákupu</div>'
    + '<div style="font-weight:700;font-size:.9rem">📅 '+topDayName+'</div>'
    + '<div style="font-size:.72rem;color:var(--text2)">nejvíce účtenek (celkově)</div></div>';

  if(nextShop) html += '<div style="background:rgba(74,222,128,.08);border-radius:10px;padding:10px;border:1px solid rgba(74,222,128,.2)">'
    + '<div style="font-size:.68rem;color:var(--text2);margin-bottom:3px">Předpověď příštího nákupu</div>'
    + '<div style="font-weight:700;font-size:.9rem;color:var(--income)">🛒 '+nextShop+'</div>'
    + '<div style="font-size:.72rem;color:var(--text2)">interval ~'+avgInterval+' dní · ø '+fmtB(Math.round(medianReceipt))+'</div></div>';

  html += '</div></div>';

  // Nákupní DNA – vizualizace
  html += '<div class="card" style="margin-bottom:14px"><div class="card-header" style="flex-wrap:wrap;gap:6px"><span class="card-title">🧬 Nákupní DNA</span>' + rpObdobiPrepinac() + '</div><div class="card-body">'
    + (catTotal > 0 ? '' : '<div style="font-size:.76rem;color:#a8aec8;margin-bottom:6px">Ve vybraném měsíci nejsou naskenované položky.</div>')
    + '<div style="display:flex;gap:0;height:20px;border-radius:10px;overflow:hidden;margin-bottom:10px">';
  Object.entries(catStats).sort((a,b)=>b[1]-a[1]).forEach(([cat,amt],i)=>{
    const pct = catTotal>0?Math.round(amt/catTotal*100):0;
    html += '<div title="'+cat+': '+pct+'%" style="width:'+pct+'%;background:'+dnaColors[i%dnaColors.length]+';transition:width .6s"></div>';
  });
  html += '</div><div style="display:flex;flex-wrap:wrap;gap:6px">';
  Object.entries(catStats).sort((a,b)=>b[1]-a[1]).forEach(([cat,amt],i)=>{
    const pct = catTotal>0?Math.round(amt/catTotal*100):0;
    html += '<div style="display:flex;align-items:center;gap:4px;font-size:.72rem">'
      + '<div style="width:10px;height:10px;border-radius:2px;background:'+dnaColors[i%dnaColors.length]+';flex-shrink:0"></div>'
      + '<span>'+cat+' '+pct+'%</span></div>';
  });
  html += '</div></div></div>';

  //  S26 (v11.67): 🥗 Živiny v nákupu – pod Nákupní DNA, kreslí se po vykreslení záložky
  //  v12.81 (Milan, S30): Živiny v nákupu a Cena talíře se přestěhovaly do vlastní záložky 🥗 Výživa
  html += '<div class="card" style="margin-top:14px"><div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><span style="font-size:.8rem;color:#c9cede">🥗 Živiny v nákupu a 🍽️ Cena talíře jsou nově v záložce <b>Výživa</b>.</span><button class="btn btn-sm" onclick="switchUctenkyTab(\'vyziva\',document.getElementById(\'utab-vyziva\'))">Otevřít Výživu →</button></div></div>';

  // ── S12.1d: MĚSÍČNÍ PŘEHLED OBCHODŮ – tabulka (aktuální měsíc) ──
  const CZ_M2 = ['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
  const monthReceipts = receipts.filter(r=>{
    if(!r.date) return false;
    const d = new Date(r.date+'T12:00:00');
    return d.getMonth()===S.curMonth && d.getFullYear()===S.curYear;
  });
  //  v12.07: jeden zdroj s Trendem (obchody.js) – účtenky i obchody z notifikací, sjednocené názvy
  const _obchM = (typeof obchodyMesic === 'function') ? obchodyMesic(getData(), S.curMonth, S.curYear) : null;
  if(_obchM ? Object.keys(_obchM).length : monthReceipts.length){
    if(typeof obchodBarvyPriprav === 'function') obchodBarvyPriprav(obchodNakupy(getData()));
    const storeM = _obchM || {};
    //  v12.05 (Milan: „Penny Market byl navštíven 9× s útratou 2 655 Kč“): obchod se seskupuje
    //  podle sjednoceného názvu (normalizeStoreName) – „PENNY MARKET“ a „Penny Market s.r.o.“
    //  dřív byly dva řádky a z Penny se ukázala jen část návštěv.
    if(!_obchM) monthReceipts.forEach(r=>{
      const s = normalizeStoreName(r.store||'?');
      if(!storeM[s]) storeM[s] = {visits:0, total:0, days:{}};
      storeM[s].visits++;
      storeM[s].total += (r.total||0);
      const wd = new Date(r.date+'T12:00:00').getDay();
      storeM[s].days[wd] = (storeM[s].days[wd]||0)+1;
    });
    const storeRows = Object.entries(storeM).sort((a,b)=>b[1].total-a[1].total).slice(0,8);
    html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🏪 Obchody v měsíci</span>'
      + '<span style="font-size:.68rem;color:var(--text3)">'+CZ_M2[S.curMonth]+' '+S.curYear+'</span></div><div class="card-body">'
      + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.74rem;min-width:380px">'
      + '<thead><tr style="color:#a8aec8;text-align:left">'
      + '<th style="padding:5px 6px">Obchod</th>'
      + '<th style="padding:5px 6px;text-align:right;white-space:nowrap">Návštěv</th>'
      + '<th style="padding:5px 6px;text-align:right;white-space:nowrap">Celkem</th>'
      + '<th style="padding:5px 6px;text-align:right;white-space:nowrap">Ø útrata</th>'
      + '<th style="padding:5px 6px;text-align:right;white-space:nowrap">Typický den</th>'
      + '</tr></thead><tbody>';
    storeRows.forEach(([s,v])=>{
      const topD = Object.entries(v.days).sort((a,b)=>b[1]-a[1])[0];
      const dayName = topD ? CZ_D2[parseInt(topD[0])] : '–';
      html += '<tr style="border-top:1px solid var(--border)">'
        + '<td style="padding:6px;font-weight:600;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+storeBadgeHTML(s)+s+'</td>'
        + '<td style="padding:6px;text-align:right">'+v.visits+'×</td>'
        + '<td style="padding:6px;text-align:right;font-weight:700">'+fmtB(Math.round(v.total))+'</td>'
        + '<td style="padding:6px;text-align:right;color:#a8aec8">'+fmtB(Math.round(v.total/v.visits))+'</td>'
        + '<td style="padding:6px;text-align:right;color:#a8aec8">'+dayName+'</td></tr>';
    });
    html += '</tbody></table></div></div></div>';
  }

  //  S23: karta „Ušetřeno slevami" se přestěhovala do vlastní záložky 💸 Slevy (buildDiscountsTab).

  // ── S12.1d: TREND OBCHODŮ – spojnicový graf útrat po měsících (top 4) ──
  //  v12.07: karta s přepínačem 6 / 12 měsíců / rok (obchody.js); bez modulu postaru
  if(typeof obchTrendKartaHTML === 'function'){
    html += obchTrendKartaHTML(getData());
    setTimeout(()=>{ const c = document.getElementById('storeTrendChart'); if(c && !c._nakresleno && typeof _obchTrendKresli==='function') _obchTrendKresli(); }, 60);
  }
  const storeTrend = (typeof obchTrendKartaHTML === 'function') ? {series:[]} : buildStoreTrendData(receipts);
  if(storeTrend.series.length){
    html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">📈 Trend útrat dle obchodů</span>'
      + '<span style="font-size:.68rem;color:var(--text3)">posledních 6 měsíců</span></div><div class="card-body">'
      + '<canvas id="storeTrendChart" style="width:100%;max-width:100%;height:190px"></canvas>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px">'
      + storeTrend.series.map(s=>'<span style="display:flex;align-items:center;gap:5px;font-size:.72rem;color:#c2c7da">'
          + storeBadgeHTML(s.store, s.color) + s.store + '</span>').join('')
      + '</div></div></div>';
    setTimeout(()=>drawStoreTrendChart('storeTrendChart', storeTrend), 60);
  }

  // Pravidelné položky – co kupuješ opakovaně
  if(frequentItems.length) {
    html += '<div class="card" style="margin-bottom:14px"><div class="card-header"><span class="card-title">🔄 Pravidelně nakupuješ</span></div><div class="card-body">';
    frequentItems.forEach(it=>{
      // S12.1g: dedup obchodů (case/diakritika-insensitive: „Můj obchod" = „MOJ OBCHOD")
      const seen = {}; const storeList = [];
      [...it.stores].forEach(s=>{
        const k = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
        if(!seen[k]){ seen[k] = true; storeList.push(s); }
      });
      const stores = storeList.join(', ');
      html += '<div style="display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);min-width:0">'
        + '<span style="flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:24px;padding:0 7px;border-radius:12px;background:rgba(96,165,250,.15);color:var(--bank);font-size:.76rem;font-weight:800">'+it.count+'×</span>'
        + '<div style="flex:1;min-width:0">'
        +   '<div style="font-weight:600;font-size:.84rem;overflow-wrap:anywhere">'+it.name+'</div>'
        +   (stores?'<div style="font-size:.7rem;color:#a8aec8;margin-top:2px;overflow-wrap:anywhere">'+stores+'</div>':'')
        + '</div>'
        + '<div style="flex-shrink:0;text-align:right;white-space:nowrap">'
        +   '<span style="font-weight:700;font-size:.88rem">Ø '+fmtB(Math.round(it.total/it.count))+'</span>'
        +   '<div style="font-size:.64rem;color:#a8aec8">za kus</div>'
        + '</div></div>';
    });
    html += '</div></div>';
  }

  // Tip na úspory z učení
  const expensiveStore = Object.entries(storeStats).sort((a,b)=>(b[1].total/b[1].visits)-(a[1].total/a[1].visits))[0];
  const cheapStore = Object.entries(storeStats).sort((a,b)=>(a[1].total/a[1].visits)-(b[1].total/b[1].visits))[0];
  if(expensiveStore && cheapStore && expensiveStore[0]!==cheapStore[0]) {
    const expAvg = Math.round(expensiveStore[1].total/expensiveStore[1].visits);
    const cheapAvg = Math.round(cheapStore[1].total/cheapStore[1].visits);
    html += '<div class="insight-item good"><div class="insight-icon">💡</div><div class="insight-text">'
      + 'V <strong>'+expensiveStore[0]+'</strong> utrácíte průměrně '+_cNum(expAvg)+' '+curSym()+'/nákup, '
      + 'v <strong>'+cheapStore[0]+'</strong> jen '+fmtB(cheapAvg)+'. '
      + 'Úspora '+fmtB(expAvg-cheapAvg)+' na nákup!</div></div>';
  }

  html += '</div>';
  return html;
}

function exportReceiptsCSV() {
  if(!S.receipts?.length) { alert('Žádné účtenky k exportu'); return; }
  // Hlavička
  const header = 'Datum;Obchod;Kategorie;Celkem (Kč);Počet položek;Položky (název:cena/ks:qty)\n';
  const rows = S.receipts.map(r => {
    const items = (r.items||[]).map(it=>`${it.name}:${it.price}:${it.qty||1}`).join('|');
    return [
      r.date||'',
      (r.store||'').replace(/;/g,','),
      r.category||'',
      (r.total||0).toString().replace('.',','),
      (r.items||[]).length,
      items
    ].join(';');
  }).join('\n');
  const blob = new Blob(['\uFEFF'+header+rows], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'financeflow-uctenky-'+(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10))+'.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

function deleteAllReceipts() {
  if(!confirm('Chcete opravdu odstranit všechny účtenky? Tato akce je nevratná.')) return;
  S.receipts = [];
  save();
  renderUctenky();
}

function editReceiptFromHistory(index, klic, slotPrimo) {
  const slotIdx = slotPrimo != null ? slotPrimo : index;   // v12.39: dvojitá kopie účtenky se otevře v řádku viditelné kopie
  const pos = rcptNajdiPos(index, klic);
  if(pos < 0) { rcptHistorieObnov('Účtenka se mezitím změnila – seznam jsem obnovil, zkus to znovu.'); return; }
  index = pos;
  const r = S.receipts[index];
  if(!r) return;
  //  S26 (v11.70): jen JEDEN editor v DOM. Skrytý editor ze skenu (#receiptPreview) dřív zůstával
  //  v DOM a měl stejná id (rp_items, rp_total_display…) → položky se kreslily do něj a v Historii
  //  byl editor bez položek.
  const _pv = document.getElementById('receiptPreview');
  if(_pv && _pv.querySelector('#receiptEditForm')) {
    //  v12.77 (Milan: „co znamená ‚Rozdělaná účtenka‘? Jak může být stará účtenka rozdělaná?“): hláška se netýká
    //  otevírané účtenky, ale NOVÉ neuložené účtenky v záložce Skenovat (sken nebo ruční zadání). Teď řekne
    //  kterou, a Zrušit tě do Skenovat rovnou přepne, ať ji můžeš uložit.
    if(_pv.style.display !== 'none' && _lastReceiptResult && _lastReceiptResult.historyIndex === undefined) {
      const _nr = (window._editReceipt || _lastReceiptResult.receipt || {});
      const _popis = [_nr.store || 'bez obchodu', _nr.date || 'bez data', _nr.total ? (typeof fmtB === 'function' ? fmtB(_nr.total) : _nr.total + ' Kč') : ''].filter(Boolean).join(' · ');
      if(!confirm(`V záložce 📷 Skenovat máš rozpracovanou NOVOU účtenku, která ještě není uložená:\n${_popis}\n\nOK = zahodit ji a otevřít úpravu této účtenky\nZrušit = vrátit se do Skenovat a nejdřív ji uložit`)) {
        if(typeof switchUctenkyTab === 'function') switchUctenkyTab('scan', document.getElementById('utab-scan'));
        return;
      }
      _lastReceiptResult = null; window._editReceipt = null;
    }
    _pv.innerHTML = ''; _pv.style.display = 'none';
  }
  document.querySelectorAll('[id^="rcpt_edit_"]').forEach(e => e.remove());
  //  S25 (v11.52): editor si účtenku pamatuje podle id (ne podle pozice) – stará účtenka ho dostane hned
  if(!r.id && typeof ffIdUctenky === 'function') r.id = ffIdUctenky(r);
  // FIX (S12.1m): TVRDÝ reset stavu před otevřením – po překliknutí stránek mohl
  // zůstat _receiptEditorOpen=true a osiřelé _editReceipt/_lastReceiptResult z minula,
  // což blokovalo render i nové otevření (editor „zmizel").
  window._editReceipt = null;
  window._receiptEditorOpen = false;
  window._rpScanFoto = null;   // S25: z Historie žádná čerstvá fotka není – nabídne se výběr

  // Použij dedikovaný div v buildHistoryTab
  const slot = document.getElementById('rcpt_hist_'+slotIdx);
  if(slot) {
    const isOpen = slot.style.display !== 'none' && slot.innerHTML.trim() !== '';
    // Zavři VŠECHNY ostatní otevřené editory (jen jeden editor naráz)
    document.querySelectorAll('[id^="rcpt_hist_"]').forEach(s => {
      if(s.id !== 'rcpt_hist_'+slotIdx) { s.style.display='none'; s.innerHTML=''; }
    });
    if(isOpen) { slot.style.display = 'none'; slot.innerHTML = ''; window._receiptEditorOpen = false; _lastReceiptResult = null; window._editReceipt = null; return; }   // S26 (FIX-451)
    _lastReceiptResult = {receipt: JSON.parse(JSON.stringify(r)), n: 1, historyIndex: index};
    slot.innerHTML = buildReceiptPreviewHTML(_lastReceiptResult.receipt, 1);
    if(window._editReceipt) window._editReceipt._historyIdx = index;
    slot.style.display = 'block';
    window._receiptEditorOpen = true; // chraň editor před Firebase re-renderem
    // Synchronní volání – zabrání race condition s Firebase re-render
    initReceiptEditor();
    // Záložní render přes rAF (pro případ že DOM ještě nebyl ready)
    requestAnimationFrame(() => { if(window._editReceipt && document.getElementById('rp_items')) rpRender(); });
    slot.scrollIntoView({behavior:'smooth', block:'nearest'});
    return;
  }

  // Fallback pro Obchody záložku (nemá rcpt_hist_ slot)
  const editId = 'rcpt_edit_'+index;
  const existing = document.getElementById(editId);
  if(existing) { existing.remove(); return; }
  _lastReceiptResult = {receipt: JSON.parse(JSON.stringify(r)), n: 1, historyIndex: index};
  const div = document.createElement('div');
  div.id = editId;
  div.style.cssText = 'border-top:2px solid var(--accent);background:var(--surface2);padding:14px;margin:0';
  div.innerHTML = buildReceiptPreviewHTML(_lastReceiptResult.receipt, 1);
  const btns = document.querySelectorAll('[onclick]');
  let inserted = false;
  btns.forEach(btn => {
    if(btn.getAttribute('onclick')?.includes('editReceiptFromHistory('+index+')') && !inserted) {
      const row = btn.closest('.card') || btn.parentElement;
      if(row) { row.after(div); inserted = true; }
    }
  });
  if(!inserted) document.body.appendChild(div);
  setTimeout(initReceiptEditor, 50);
}

function deleteReceipt(index, klic) {
  //  S26 (v11.70): podle klíče, ne podle pozice z doby vykreslení – jinak by se smazala JINÁ účtenka
  index = rcptNajdiPos(index, klic);
  if(index < 0) { rcptHistorieObnov('Účtenka se mezitím změnila – seznam jsem obnovil.'); return; }
  const _jm = S.receipts[index];
  if(!confirm(`Chcete účtenku ${_jm.store || ''} ${_jm.date || ''} opravdu odstranit?`))return;
  //  S23 (TODO-277c): AŽ PO POTVRZENÍ – s účtenkou zmizí i uschovaná fotka,
  //  jinak by v R2 zůstala navždy a uživatel by o ní nevěděl.
  const _r = (S.receipts || [])[index];
  if (_r && _r.photoKey && typeof archivSmaz === 'function') rpFotky(_r).forEach(k => archivSmaz(k));   // S25: všechny fotky
  //  S25: nabídnout smazání i transakce, která z účtenky vznikla (dřív zůstala v Transakcích)
  const _t = _r ? rcptNajdiTx(_r, S) : null;
  if (_t && confirm(`Smazat i transakci „${_t.name || 'účtenka'}“ ${fmtB(Math.round(_t.amount || 0))} z Transakcí?`)) S.transactions = S.transactions.filter(x => x !== _t);
  if(S.receipts)S.receipts.splice(index,1);
  save(); renderUctenky();
  switchUctenkyTab('history',document.getElementById('utab-history'));
}

// ── Fronta fotek účtenek ──
let _receiptQueue = []; // [{base64, thumb}]

// ══════════════════════════════════════════════════════
//  S23 (TODO-277b): ARCHIV FOTEK ÚČTENEK (Cloudflare R2)
//  Fotka dosud jen proletěla workerem k analýze a zmizela. Kdo si chce
//  uschovat doklad kvůli záruce (spotřebiče), potřebuje ji uloženou.
//  Ukládá se JEN na vyžádání (tlačítko „📌 Uschovat doklad"), nikdy sama:
//  fotka účtenky je citlivý doklad a většina lidí ji archivovat nepotřebuje.
//  Komprese je tvrdší než u analýzy (1200 px, JPEG 0.7) – na čtení očima
//  to stačí a do R2 jde ~150–250 kB místo 1 MB.
// ══════════════════════════════════════════════════════
const ARCHIV_MAX_PX = 1200, ARCHIV_KVALITA = 0.7, ARCHIV_STROP = 2 * 1024 * 1024;

async function archivZmensi(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.width, h = img.height;
      if (w > ARCHIV_MAX_PX || h > ARCHIV_MAX_PX) {
        if (w > h) { h = Math.round(h * ARCHIV_MAX_PX / w); w = ARCHIV_MAX_PX; }
        else { w = Math.round(w * ARCHIV_MAX_PX / h); h = ARCHIV_MAX_PX; }
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let q = ARCHIV_KVALITA, data = c.toDataURL('image/jpeg', q);
      //  Když by fotka i tak přesáhla strop workeru, ubereme kvalitu.
      while (data.length * 0.75 > ARCHIV_STROP && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      res({ base64: data.split(',')[1], mime: 'image/jpeg', px: Math.max(w, h), bajtu: Math.round(data.length * 0.75) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Fotku se nepodařilo načíst')); };
    img.src = url;
  });
}

async function archivVolej(akce, telo) {
  if (!window._currentUser) throw new Error('Nejsi přihlášený');
  const token = await window._currentUser.getIdToken();
  const wu = (typeof WORKER_URL !== 'undefined' && WORKER_URL) || 'https://misty-limit-0523.bc-milda.workers.dev';
  const r = await fetch(`${wu}/archiv/${akce}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify(telo || {}),
  });
  if (akce === 'get') { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error || ('HTTP ' + r.status));
  return d;
}
window.archivVolej = archivVolej;

//  Uschová fotku k účtence. Vrací klíč, který se uloží do záznamu účtenky.
async function archivUloz(file, receiptId) {
  const z = await archivZmensi(file);
  const d = await archivVolej('upload', { photo: z.base64, mime: z.mime, receiptId: receiptId || '' });
  return { key: d.key, bajtu: d.size, pocet: d.pocet, limit: d.limit };
}
window.archivUloz = archivUloz;

//  Smaže fotku (při smazání účtenky i ručně v archivu). Chyba se jen zaloguje –
//  kvůli nedostupné síti nesmí selhat smazání samotné účtenky.
async function archivSmaz(key) {
  if (!key) return false;
  try { await archivVolej('delete', { key }); return true; }
  catch (e) { console.warn('Archiv – fotku se nepodařilo smazat:', e.message); return false; }
}
window.archivSmaz = archivSmaz;


// FIX-058 (TODO-021): Komprese vracející OBOJÍ – Blob (pro offline IndexedDB)
// a base64 (pro online Worker). Tím se vyhneme dvojí kompresi i zbytečné konverzi
// base64↔Blob v analyzeMultiReceipt offline větvi.
// Stejné parametry jako compressReceiptImage (MAX_PX=1600, JPEG 0.85).
async function compressReceiptImageDual(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const MAX_PX = 1600;
      let w = img.width, h = img.height;
      if (w > MAX_PX || h > MAX_PX) {
        if (w > h) { h = Math.round(h * MAX_PX / w); w = MAX_PX; }
        else { w = Math.round(w * MAX_PX / h); h = MAX_PX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);

      // Blob → toBlob (asynchronní, bez base64 mezikroku) – nejefektivnější
      canvas.toBlob(blob => {
        if (!blob) { rej(new Error('Komprese selhala (toBlob vrátil null)')); return; }
        // Pro online cestu zároveň extrahujeme base64 z dataURL (z téhož canvasu)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = dataUrl.split(',')[1];
        res({
          blob,
          base64,
          thumb: dataUrl,
          width: w,
          height: h,
          sizeKB: Math.round(blob.size / 1024),
        });
      }, 'image/jpeg', 0.85);
    };
    img.onerror = () => rej(new Error('Nepodařilo se načíst obrázek'));
    img.src = url;
  });
}

async function addReceiptPhoto(file) {
  if(!file) return;
  const status = document.getElementById('receiptStatus');
  if(status) { status.style.display='block'; status.innerHTML='<div class="insight-item warn"><div class="insight-icon">⏳</div><div class="insight-text">Připravuji foto...</div></div>'; }
  try {
    // FIX-058 (TODO-021): Komprese se dělá VŽDY hned (online i offline cesta),
    // a vrací Blob i base64. Tím se vyhneme dvojí kompresi v offline větvi.
    const compressed = await compressReceiptImageDual(file);

    // ── OFFLINE VĚTEV ──────────────────────────────────────────────
    // Pokud nejsme online, uložíme JIŽ ZKOMPRIMOVANOU fotku do IndexedDB.
    // Analýza proběhne automaticky po obnovení připojení.
    if (!navigator.onLine && window.OfflineSync) {
      const offlineId = await window.OfflineSync.saveReceiptOffline(compressed.blob, {
        month: S.curMonth,
        year:  S.curYear,
      });
      if(status) {
        status.style.display='block';
        status.innerHTML=`
          <div class="insight-item warn" style="flex-direction:column;align-items:flex-start;gap:6px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:1.1rem">📵</span>
              <strong>Uloženo offline (${compressed.sizeKB} KB)</strong>
            </div>
            <div style="font-size:.78rem;color:var(--text2)">
              Fotka je uložena v telefonu (ID: ${offlineId}).<br>
              AI analýza proběhne automaticky, jakmile se připojíš k internetu.
            </div>
            <div style="font-size:.72rem;color:var(--text3)">
              ☁️ Klikni na žlutý odznak vpravo dole pro správu offline fronty.
            </div>
          </div>`;
      }
      return; // Nepokračujeme – čekáme na síť
    }
    // ── ONLINE VĚTEV – přidání do fronty pro analýzu ────────────────
    // FIX-058: Ukládáme i Blob, aby `analyzeMultiReceipt` offline větev
    // mohla použít Blob přímo bez zbytečné atob/Uint8Array konverze.
    _receiptQueue.push({
      base64: compressed.base64,
      thumb:  compressed.thumb,
      blob:   compressed.blob, // FIX-058: nově – pro offline fallback v multi-receipt
    });
    updateReceiptQueue();
    if(status) status.style.display='none';
    // Nezačínáme automaticky – uživatel klikne na tlačítko Analyzovat
  } catch(e) {
    if(status) status.innerHTML=`<div class="insight-item bad"><div class="insight-icon">❌</div><div class="insight-text">${e.message}</div></div>`;
  }
}

function updateReceiptQueue() {
  const queue = document.getElementById('receiptPhotoQueue');
  const list = document.getElementById('receiptPhotoList');
  if(!queue || !list) return;
  if(_receiptQueue.length === 0) {
    queue.style.display = 'none';
    return;
  }
  queue.style.display = 'block';
  list.innerHTML = _receiptQueue.map((p,i) => `
    <div style="position:relative;width:56px;height:72px">
      <img src="${p.thumb}" style="width:56px;height:72px;object-fit:cover;border-radius:6px;border:1px solid var(--border)">
      <button onclick="removeReceiptPhoto(${i})" style="position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;background:var(--expense);border:none;color:white;font-size:.65rem;cursor:pointer;display:flex;align-items:center;justify-content:center">✕</button>
      <div style="text-align:center;font-size:.6rem;color:var(--text3);margin-top:2px">Část ${i+1}</div>
    </div>`).join('');
  // Aktualizuj text tlačítka
  const btn = queue.querySelector('.btn-accent');
  if(btn) btn.textContent = `🧠 Analyzovat ${_receiptQueue.length} ${_receiptQueue.length===1?'foto':'fotek'} jako 1 účtenku`;
}

function removeReceiptPhoto(i) {
  _receiptQueue.splice(i, 1);
  updateReceiptQueue();
}

function clearReceiptQueue() {
  _receiptQueue = [];
  updateReceiptQueue();
  const preview = document.getElementById('receiptPreview');
  const status = document.getElementById('receiptStatus');
  if(preview) preview.style.display = 'none';
  if(status) status.style.display = 'none';
}

async function analyzeMultiReceipt() {
  if(_rpAnalyzaBezi) return;                 // S25 (v11.53): jedna analýza naráz (viz analyzeReceipt)
  _rpAnalyzaBezi = true;
  try { return await _analyzeMultiReceipt(); } finally { _rpAnalyzaBezi = false; }
}
async function _analyzeMultiReceipt() {
  if(typeof gateFeature==='function' && !gateFeature('receiptAnalyze','Analýza účtenek')) return; // S12.1p
  if(!_receiptQueue.length) return;
  const status = document.getElementById('receiptStatus');
  const preview = document.getElementById('receiptPreview');

  const token = await getAuthToken();
  if(!token) {
    if(status) { status.style.display='block'; status.innerHTML='<div class="insight-item bad"><div class="insight-icon">⚠️</div><div class="insight-text">Pro analýzu účtenek se musíte přihlásit přes <strong>Google účet</strong>.</div></div>'; }
    return;
  }

  // ── OFFLINE VĚTEV ──────────────────────────────────────────────────
  if (!navigator.onLine && window.OfflineSync) {
    const n = _receiptQueue.length;
    // FIX-058 (TODO-021): Ukládáme JIŽ ZKOMPRIMOVANÉ Bloby přímo z fronty.
    // Před fixem: base64 → atob loop → Uint8Array → Blob → compressPhoto (DRUHÁ KOMPRESE).
    // Po fixu: Blob z queue → saveReceiptOffline → compressPhoto detekuje že už je
    // zkomprimovaný a uloží 1:1 (žádná degradace kvality, žádná zbytečná CPU práce).
    let savedCount = 0;
    for (const item of _receiptQueue) {
      try {
        // FIX-058: Použij Blob z queue (nový formát). Fallback na starou base64→Blob
        // konverzi pro robustnost (pro případ že někdo přidá položku starým způsobem).
        let blob = item.blob;
        if (!blob) {
          // Legacy fallback – mělo by být vzácné
          const byteStr = atob(item.base64);
          const arr = new Uint8Array(byteStr.length);
          for (let i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
          blob = new Blob([arr], { type: 'image/jpeg' });
        }
        await window.OfflineSync.saveReceiptOffline(blob, {
          month: S.curMonth, year: S.curYear,
          multiPart: n > 1, partIndex: savedCount,
        });
        savedCount++;
      } catch(e) { console.error('Offline save error:', e); }
    }
    _receiptQueue = [];
    updateReceiptQueue();
    if(status) {
      status.style.display='block';
      status.innerHTML=`
        <div class="insight-item warn" style="flex-direction:column;align-items:flex-start;gap:6px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:1.1rem">📵</span>
            <strong>${savedCount} ${savedCount===1?'foto uloženo':'fotek uloženo'} offline</strong>
          </div>
          <div style="font-size:.78rem;color:var(--text2)">
            AI analýza proběhne automaticky po připojení k internetu.
          </div>
        </div>`;
    }
    return;
  }
  // ── ONLINE VĚTEV (původní kód) ─────────────────────────────────────

  const n = _receiptQueue.length;
  if(status) { status.style.display='block'; status.innerHTML=`<div class="insight-item warn"><div class="insight-icon">⏳</div><div class="insight-text">Claude analyzuje ${n === 1 ? 'účtenku' : n + ' části účtenky'}...</div></div>`; }
  if(preview) preview.style.display='none';
  //  S25 (v11.53, Milan): čekací okno – přesýpací hodiny, co se děje, nedá se mezitím nikam kliknout
  const ctrl = new AbortController();
  let zruseno = false, krokTimer = null;
  if(typeof ffCekaniStart==='function') {
    ffCekaniStart({
      titulek: n === 1 ? 'Analyzuji účtenku' : `Analyzuji účtenku (${n} fotky)`,
      podtitulek: 'Nezavírej aplikaci a nikam neodcházej, výsledek se otevře sám.',
      kroky: ['Připravuji ' + (n === 1 ? 'fotku' : 'fotky'), 'Posílám účtenku ke čtení', 'AI čte obchod, položky a ceny', 'Kontroluji výsledek'],
      //  v13.10: odhad podle skutečnosti – 3 fotky dlouhé účtenky čte AI i přes minutu
      odhadS: n === 1 ? 20 : 30 + 25 * (n - 1), odhadText: n === 1 ? '10–40 s' : n === 2 ? '30–80 s' : '1–2 min',
      zrusit: () => { zruseno = true; ctrl.abort(); },
    });
    ffCekaniKrok(1); krokTimer = setTimeout(() => ffCekaniKrok(2), 2000);   // fotky jsou ve frontě už zmenšené
  }

  try {
    // FIX-061 (Session 8): timeout – ochrana před viseními Worker volánímami.
    //  v13.10 (Milan: „zjisti, proč se nenačetla účtenka“ – 3 fotky dlouhé účtenky, „déle než 60 sekund“):
    //  AI vypisuje každou položku jako JSON (název, výklad, cena, množství, sleva…). U dlouhé účtenky
    //  je to tisíce tokenů a samotné psaní trvá přes minutu. Appka po 60 s spojení zavřela, i když
    //  worker pořád pracoval – limit účtenek se odečetl (kvóta se počítá před voláním), přečtení fotek
    //  se zaplatilo a výsledek se zahodil. Teď 90 s na jednu fotku + 45 s na každou další (nejvýš 4 min).
    const limitMs = Math.min(240000, 90000 + 45000 * (n - 1));
    const timeoutId = setTimeout(() => ctrl.abort(), limitMs);
    let res;
    try {
      res = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({
          type: 'receipt',
          payload: {
            images: _receiptQueue.map(p => ({imageData: p.base64, mediaType: 'image/jpeg'}))
          }
        }),
        signal: ctrl.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      if (fetchErr.name === 'AbortError') {
        throw new Error(zruseno ? 'Analýza zrušena.' : `Analýza trvala déle než ${Math.round(limitMs / 1000)} sekund. Zkuste to prosím za chvíli znovu.`);
      }
      throw fetchErr;
    }
    clearTimeout(timeoutId);
    if(krokTimer) clearTimeout(krokTimer);
    if(typeof ffCekaniKrok==='function') ffCekaniKrok(3);

    if(!res.ok) {
      const err = await res.json().catch(()=>({}));
      if(res.status===429 && typeof uctenkyKvotaObnov==='function') setTimeout(uctenkyKvotaObnov,0);   // S24 (v11.16)
      throw new Error(err?.message || err?.error || 'HTTP ' + res.status);
    }
    const data = await res.json();
    const text = data.content?.[0]?.text || '';
    if(!text) throw new Error('Prázdná odpověď od Claude');

    let receipt;
    try {
      const parsed = JSON.parse(text.replace(/```json|```/g,'').trim());
      receipt = validateReceiptJSON(parsed); // TODO-008
      rcptOpravObjemy(receipt); rcptOcrPamet(receipt);   // v13.31: 0,71 → 0,7l · v13.32: už jednou potvrzené opravy
      rcptPismenoDphHlas(rcptOdeberPismenoDph(receipt));   // v13.24
    } catch(e) {
      throw new Error('Claude nevrátil validní JSON: ' + e.message + '. Zkuste čitelnější foto.');
    }

    if(typeof ffCekaniKonec==='function') ffCekaniKonec();
    if(status) status.style.display='none';
    // S25 (Milan): fotka z právě naskenované účtenky – „📌 Uschovat tuto fotku“ ji nahraje bez nového výběru
    { const blobs = _receiptQueue.map(q => q && q.blob).filter(Boolean);   // S25: VŠECHNY fotky účtenky (dlouhá = víc fotek)
      const tok = 'sc' + Date.now(); receipt._scanTok = tok;
      window._rpScanFoto = blobs.length ? { blobs, at: Date.now(), tok } : null; }
    _receiptQueue = [];
    updateReceiptQueue();
    _lastReceiptResult = {receipt, n}; // Ulož pro případ překreslení

    if(preview) {
      preview.style.display='block';
      preview.innerHTML = buildReceiptPreviewHTML(receipt, n);
      setTimeout(() => {
        initReceiptEditor();
        // Scroll k editoru aby ho uživatel viděl
        const prev = document.getElementById('receiptPreview') || document.getElementById('rpPreviewArea');
        if(prev) prev.scrollIntoView({behavior:'smooth', block:'start'});
      }, 80);
    }
  } catch(e) {
    if(status) {
      status.style.display='block';
      status.innerHTML = zruseno
        ? `<div class="insight-item warn"><div class="insight-icon">✋</div><div class="insight-text">Analýza zrušena. Fotky zůstaly připravené, můžeš to zkusit znovu.</div></div>`
        : `<div class="insight-item bad"><div class="insight-icon">❌</div><div class="insight-text">
        <strong>Nepodařilo se analyzovat</strong><br>
        <span style="font-size:.76rem">${escHtml(e.message)}</span>
      </div></div>`;
    }
  } finally {
    if(krokTimer) clearTimeout(krokTimer);
    if(typeof ffCekaniKonec==='function') ffCekaniKonec();   // okno zmizí vždy – i po chybě
  }
}

// Uložený výsledek analýzy – přežije překreslení stránky
let _lastReceiptResult = null;

function guessReceiptCategory(receipt) {
  const text = [
    receipt.store||'',
    ...(receipt.items||[]).map(it=>it.name||'')
  ].join(' ').toLowerCase();
  const rules = [
    { cat:'Restaurace',      keys:['pizza','burger','kebab','sushi','bistro','kavárna','café','cafe','restaurant','hospoda','mcdonald','kfc','subway'] },
    { cat:'Benzín',          keys:['benzín','nafta','shell','mol','benzina','orlen','čerpací'] },
    { cat:'Drogerie',        keys:['dm ','rossmann','teta','drogerie','šampon','gel','mýdlo','zubní','toaletní','hygien','plena','pampers'] },
    { cat:'Lékárna',         keys:['lékárna','pharmacy','ibuprofen','paralen','vitamin','magistra','benu','dr.max'] },
    { cat:'Elektronika',     keys:['samsung','apple','xiaomi','datart','czc','alza','kasa','notebook','laptop','tablet'] },
    { cat:'Oblečení',        keys:['zara','h&m','reserved','deichmann','boty','tričko','oblečení'] },
    { cat:'Sport',           keys:['intersport','decathlon','fitness','squash','golf'] },
    { cat:'Domácí mazlíčci', keys:['zoocentrum','zoopark','krmivo','granule','kočka','pes','králík','morče','vitakraft','versele'] },
    { cat:'Dům & Zahrada',   keys:['hornbach','obi','ikea','bauhaus','zahrada','šroub','barva','kladivo'] },
    { cat:'Jídlo & Nákupy',  keys:['albert','lidl','kaufland','penny','tesco','billa','globus','coop','potraviny','supermarket','hypermarket','rohlík','mléko','chléb'] },
  ];
  for(const rule of rules) {
    if(rule.keys.some(k => text.includes(k))) return rule.cat;
  }
  return 'Jiné';
}

// ══════════════════════════════════════════════════════
//  v12.70 (S30, Milan 23. 11.) – EDITOR ÚČTENKY: DATUM, TYP PLATBY, NAŠEPTÁVAČ, ZAOKROUHLENÍ
//  cesta: Analýza účtenek → 📸 Skenovat (i ✍️ ručně, i ✎ v Historii) → editor účtenky
//  • „někdy se datum z účtenky nezapíše a já nechci ukládat transakci bez data“ → bez platného data
//    se neuloží (červené pole + věta), dřív se tiše vzalo dnešní datum.
//  • „chybí typ platby (platební karta, hotovost)“ → výběr pod peněženkou; nová účtenka dostane
//    naposledy použitý typ (napoprvé 💳 Platební karta), starší účtenka ten, který má její transakce.
//  • „potřebuji našeptávač pro obchod i pro názvy položek“ → obchody a položky z tvých účtenek.
//  • „někdy je na účtence zaokrouhlení na celé koruny, aplikace vždy bere vypočítanou částku“ →
//    rozdíl pod 1 Kč mezi zaplacenou částkou a součtem položek se nabídne jako položka Zaokrouhlení
//    v Poplatcích (nahoru i dolů – dolů se znaménkem mínus). Nic se nepřidává samo.
// ══════════════════════════════════════════════════════
function rcptDatumPlatne(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) return false;
  const x = new Date(d + 'T12:00:00');
  return !isNaN(x) && x.getFullYear() > 1990 && x.toISOString().slice(0, 10) === d;
}
// ── v12.78: VLASTNÍ NAŠEPTÁVAČ ─────────────────────────────────────
//  Milan: „našeptávač je strašně pomalý a dlouho naskakuje, první písmeno ok, po přidání dalšího zamrzává“.
//  Nativní <datalist> nechává filtrování a vykreslení seznamu na prohlížeči (stovky obchodů, názvů a druhů
//  u každé položky) a v Chrome po dalším písmenu tuhne. Teď: seznam se připraví jednou (bez diakritiky),
//  filtr běží až po krátké pauze v psaní (60 ms), ukáže nejvýš 8 návrhů – nejdřív ty, které tak začínají.
//  Ovládání: klepnutí, ↑ ↓ Enter, Esc. Výběr vyvolá stejné události (input + change) jako ruční psaní.
const _ffNasData = {};
let _ffNasT = null, _ffNasAkt = null, _ffNasIdx = -1, _ffNasTichy = false;
function _ffNasNorm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function ffNasZdroj(id, seznam) {
  const v = new Set(); _ffNasData[id] = [];
  (seznam || []).forEach(t => { t = String(t || '').trim(); const k = _ffNasNorm(t); if (!t || v.has(k)) return; v.add(k); _ffNasData[id].push({ t, k }); });
  return _ffNasData[id].length;
}
function ffNasFiltr(id, q, limit) {
  limit = limit || 8;
  const Z = _ffNasData[id] || [], k = _ffNasNorm(q).trim();
  if (!k) return Z.slice(0, limit).map(o => o.t);
  const a = [], b = [];
  for (const o of Z) {
    if (o.k === k) continue;                        // přesně to, co už je napsané, nenabízet
    if (o.k.startsWith(k)) { a.push(o.t); if (a.length >= limit) break; }
    else if (b.length < limit && o.k.includes(k)) b.push(o.t);
  }
  return a.concat(b).slice(0, limit);
}
function _ffNasBox() {
  let b = document.getElementById('ffNasBox');
  if (!b) { b = document.createElement('div'); b.id = 'ffNasBox'; b.setAttribute('role', 'listbox');
    b.style.cssText = 'position:fixed;z-index:99999;display:none;background:var(--surface,#141c28);border:1px solid var(--border,#2a3346);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.5);overflow:hidden;max-height:320px;overflow-y:auto';
    document.body.appendChild(b); }
  return b;
}
function ffNasInput(inp, id) {
  if (_ffNasTichy || !inp) return;
  clearTimeout(_ffNasT);
  _ffNasT = setTimeout(() => _ffNasUkaz(inp, id), 60);
}
function _ffNasUkaz(inp, id) {
  if (typeof document === 'undefined' || document.activeElement !== inp) return;
  const v = ffNasFiltr(id, inp.value, 8), b = _ffNasBox();
  _ffNasAkt = inp; _ffNasIdx = -1;
  if (!v.length) { b.style.display = 'none'; return; }
  const rc = inp.getBoundingClientRect(), dole = window.innerHeight - rc.bottom;
  b.style.left = Math.max(4, rc.left) + 'px';
  b.style.width = Math.max(200, rc.width) + 'px';
  if (dole < 200 && rc.top > dole) { b.style.top = ''; b.style.bottom = (window.innerHeight - rc.top + 2) + 'px'; }
  else { b.style.bottom = ''; b.style.top = (rc.bottom + 2) + 'px'; }
  b.innerHTML = v.map((t, i) => `<div role="option" data-i="${i}" onmousedown="event.preventDefault();ffNasVyber(${i})" style="padding:9px 12px;cursor:pointer;font-size:.84rem;color:var(--text,#e8edf5);border-bottom:1px solid var(--border,#2a3346)">${escHtml(t)}</div>`).join('');
  b._v = v; b.style.display = 'block';
}
function ffNasVyber(i) {
  const b = _ffNasBox(), inp = _ffNasAkt, t = b._v && b._v[i];
  b.style.display = 'none'; if (!inp || t == null) return;
  inp.value = t;
  _ffNasTichy = true;
  try { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } finally { _ffNasTichy = false; }
}
function ffNasKlav(e, inp) {
  const b = document.getElementById('ffNasBox'); if (!b || b.style.display === 'none' || _ffNasAkt !== inp) return;
  const n = (b._v || []).length; if (!n) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); _ffNasIdx = (_ffNasIdx + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    [...b.children].forEach((c, i) => { c.style.background = i === _ffNasIdx ? 'var(--surface3,#24324a)' : ''; });
  } else if (e.key === 'Enter' && _ffNasIdx >= 0) { e.preventDefault(); ffNasVyber(_ffNasIdx); }
  else if (e.key === 'Escape') { b.style.display = 'none'; }
}
function ffNasSkryj() { setTimeout(() => { const b = document.getElementById('ffNasBox'); if (b) b.style.display = 'none'; }, 150); }
Object.assign(window, { ffNasZdroj, ffNasFiltr, ffNasInput, ffNasVyber, ffNasKlav, ffNasSkryj });

//  Obchody z tvých účtenek – nejčastější první, každý jen jednou (podle sjednoceného názvu).
function rcptObchodyNaseptavac(D) {
  D = D || (typeof S !== 'undefined' ? S : {});
  const m = new Map();
  ((D && D.receipts) || []).forEach(r => {
    const s = String((r && r.store) || '').trim(); if (!s) return;
    const k = (typeof normalizeStoreName === 'function' ? normalizeStoreName(s) : s).toLowerCase();
    const o = m.get(k) || { n: 0, nazvy: new Map() };
    o.n++; o.nazvy.set(s, (o.nazvy.get(s) || 0) + 1); m.set(k, o);
    //  v12.77: sloučený obchod se našeptá jednotným názvem
    if (typeof normalizeStoreName === 'function' && normalizeStoreName(s) !== normalizeStoreName(s, true)) o.kanon = normalizeStoreName(s);
  });
  return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 150)
    .map(o => o.kanon || [...o.nazvy.entries()].sort((a, b) => b[1] - a[1])[0][0]);
}
//  Názvy položek z tvých účtenek (tvůj název, jinak text z účtenky). Položky z vybraného obchodu první.
function rcptNazvyNaseptavac(D, obchod) {
  D = D || (typeof S !== 'undefined' ? S : {});
  const nk = x => (typeof normalizeStoreName === 'function' ? normalizeStoreName(x || '') : String(x || '')).toLowerCase();
  const tady = obchod ? nk(obchod) : '';
  const m = new Map();
  ((D && D.receipts) || []).forEach(r => {
    const zde = !!tady && nk(r && r.store) === tady;
    ((r && r.items) || []).forEach(it => {
      const n = String((it && (it.nazev || it.name)) || '').trim();
      if (!n || n.length < 2 || /^zaokrouhl/i.test(n)) return;
      const k = n.toLowerCase(), o = m.get(k) || { n, pocet: 0, zde: 0 };
      o.pocet++; if (zde) o.zde++; m.set(k, o);
    });
  });
  return [...m.values()].sort((a, b) => b.zde - a.zde || b.pocet - a.pocet || a.n.localeCompare(b.n, 'cs')).slice(0, 400).map(o => o.n);
}
//  Typ platby: uložený na účtence → typ její transakce → (nová účtenka) naposledy použitý / karta.
function rcptTypPlatbyVychozi(r) {
  if (!r) return '';
  if (r.payType) return r.payType;
  const t = (r.addedAt && typeof rcptNajdiTx === 'function' && typeof S !== 'undefined') ? rcptNajdiTx(r, S) : null;
  if (t) return t.payType || '';   // starší účtenka – nic nevnucovat, ukáže se „neuvedeno“
  return (typeof S !== 'undefined' && S.uiCfg && S.uiCfg.rcptPayType) || 'card';
}
//  v12.95 (Milan: „napojit placení účtenky … bodovou i platební kartou zároveň“)
//  cesta: 📷 Účtenky → účtenka → ✎ (editor) → pod peněženkou ➕ Zaplaceno více způsoby
function rpDalsiHTML(r, ws) {
  const dp = Array.isArray(r.dalsiPlatby) && r.dalsiPlatby[0] ? r.dalsiPlatby[0] : null;
  const ostatni = (ws || []).filter(w => w.id !== r.wallet).sort((a, b) => (b.type === 'benefit') - (a.type === 'benefit'));
  if (!ostatni.length) return '';
  return `<div style="margin-top:6px;font-size:.78rem">
    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#c9cede"><input type="checkbox" ${dp ? 'checked' : ''} onchange="rpDalsiZmena(this.checked)"> ➕ Zaplaceno více způsoby</label>
    <div id="rp_dalsi" style="display:${dp ? 'flex' : 'none'};gap:6px;margin-top:5px">
      <select id="rp_dalsi_w" class="fi" style="font-size:.8rem;flex:1.4;min-width:0" onchange="rpDalsiZmena(true)">${ostatni.map(w => `<option value="${w.id}" ${dp && dp.wallet === w.id ? 'selected' : ''}>${w.icon || '💼'} ${escHtml(w.name)}</option>`).join('')}</select>
      <input id="rp_dalsi_a" class="fi" type="number" step="0.01" min="0" placeholder="kolik" style="font-size:.8rem;flex:1;min-width:0" value="${dp ? dp.amount : ''}" oninput="rpDalsiZmena(true)">
    </div></div>`;
}
function rpDalsiZmena(on) {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) return;
  const box = document.getElementById('rp_dalsi'); if (box) box.style.display = on ? 'flex' : 'none';
  const w = (document.getElementById('rp_dalsi_w') || {}).value || '', a = Math.round((parseFloat((document.getElementById('rp_dalsi_a') || {}).value) || 0) * 100) / 100;
  if (on && w) r.dalsiPlatby = [{ wallet: w, amount: a }]; else delete r.dalsiPlatby;
}
//  Platná druhá platba: jiná peněženka, částka > 0 a menší než celý nákup
function rpDalsiPlatne(r, hlavni, celkem) {
  const dp = r && Array.isArray(r.dalsiPlatby) && r.dalsiPlatby[0];
  if (!dp || !dp.wallet || dp.wallet === hlavni || !((S.wallets || []).some(w => w.id === dp.wallet))) return null;
  const a = Math.round((parseFloat(dp.amount) || 0) * 100) / 100;
  return a > 0 && a < (parseFloat(celkem) || 0) ? [{ wallet: dp.wallet, amount: a }] : null;
}
if (typeof window !== 'undefined') Object.assign(window, { rpDalsiHTML, rpDalsiZmena, rpDalsiPlatne });
function rcptTypPlatbyHTML(r) {
  const typy = typeof getPayTypes === 'function' ? getPayTypes(typeof getData === 'function' ? getData() : S) : [];
  if (!typy.length) return '';
  r.payType = rcptTypPlatbyVychozi(r);
  if (!r.payType) delete r.payType;
  return `<select id="rp_paytype" class="fi" style="font-size:.8rem;margin-top:6px" title="Jak se platilo" aria-label="Typ platby" onchange="rpTypPlatby(this.value)">
    <option value="" ${r.payType ? '' : 'selected'}>💳 Typ platby – neuvedeno</option>
    ${typy.map(p => `<option value="${escHtml(p.id)}" ${r.payType === p.id ? 'selected' : ''}>${p.icon || '💳'} ${escHtml(p.name)}</option>`).join('')}
  </select>`;
}
function rpTypPlatby(v) {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) return;
  if (v) r.payType = v; else delete r.payType;
  r._payTypeZmena = true;   // vědomá volba (i „neuvedeno“) – propíše se do transakce
}
//  Zaokrouhlení: zaplaceno (natištěná částka, nebo částka, kterou sis zvolil) − součet položek, když je
//  rozdíl menší než 1 Kč a účtenka ještě položku zaokrouhlení nemá. Jinak null.
function rcptJeZaokrouhleni(it) { return !!it && (it._zaokr || /^zaokrouhl/i.test(String(it.nazev || it.name || '').trim())); }
function rcptZaokrRozdil(r) {
  if (!r || !Array.isArray(r.items) || !r.items.length) return null;
  if (r.items.some(rcptJeZaokrouhleni)) return null;
  const zapl = parseFloat(r._totalLocked ? r.total : r.printedTotal);
  if (!isFinite(zapl) || zapl <= 0) return null;
  const sum = r.items.reduce((a, it) => a + lineAmt(it), 0);
  const d = Math.round((zapl - sum) * 100) / 100;
  return Math.abs(d) >= 0.01 && Math.abs(d) < 1 ? d : null;
}
//  Kam zaokrouhlení patří: kategorie Poplatky a v ní podkategorie se „zaokrouhl…“ (když ji máš).
function rcptZaokrKat(D) {
  D = D || (typeof getData === 'function' ? getData() : S);
  const cats = (D && D.categories) || [];
  const c = cats.find(x => x && /^poplatky$/i.test(String(x.name || '').trim()) && x.type !== 'income')
         || cats.find(x => x && x.id === 'cat42') || null;
  const sub = c ? ((c.subs || []).find(s => /zaokrouhl/i.test(String(s))) || '') : '';
  return { catId: c ? c.id : '', catName: c ? c.name : 'Poplatky', subcat: sub };
}
//  v13.21 (Milan: „udělej to pro ruční účtenku“): ručně zapsaná účtenka nemá natištěné „zaplaceno“,
//  takže se porovná s nejbližší celou korunou – jako u pokladny při placení hotově: do 0,49 dolů,
//  od 0,50 nahoru. Jen nabídka pod Celkem, částka se sama nemění.
function rcptZaokrRucne(r) {
  if (!r || !r.rucne || !Array.isArray(r.items) || !r.items.length || r._totalLocked) return null;
  //  zaokrouhlení přidané tímhle tlačítkem se po změně cen přepočítá; vlastní (ručně napsané) se nechá být
  const zk = r.items.filter(rcptJeZaokrouhleni);
  if (zk.length > 1 || (zk.length === 1 && !zk[0]._zaokrRucne)) return null;
  const stare = zk[0] || null;
  const s = Math.round(r.items.reduce((a, it) => a + (it === stare ? 0 : lineAmt(it)), 0) * 100) / 100;
  if (!(s > 0)) return null;
  const cil = Math.round(s), d = Math.round((cil - s) * 100) / 100;
  if (stare) return Math.abs(d - (parseFloat(stare.price) || 0)) >= 0.005 ? { d, cil, stare } : null;
  return Math.abs(d) >= 0.01 ? { d, cil } : null;
}
function rpZaokrRucneHTML(r) {
  const z = rcptZaokrRucne(r); if (!z) return '';
  if (z.stare && Math.abs(z.d) < 0.01) return `<button class="btn btn-ghost btn-sm" style="font-size:.7rem;padding:3px 9px;margin-top:5px" onclick="rpPridejZaokrouhleni()">🪙 Odebrat zaokrouhlení (položky už dávají ${fmtP(z.cil)} Kč)</button>`;
  const znak = (z.d > 0 ? '+' : '−') + fmtP(Math.abs(z.d)) + ' Kč';
  return `<button class="btn btn-ghost btn-sm" style="font-size:.7rem;padding:3px 9px;margin-top:5px" onclick="rpPridejZaokrouhleni()" title="Přidá položku Zaokrouhlení ${znak} – jako u pokladny při placení hotově">🪙 ${z.stare ? 'Upravit zaokrouhlení' : 'Zaokrouhlit'} na ${fmtP(z.cil)} Kč (${znak})</button>`;
}
function rpPridejZaokrouhleni() {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) return;
  let d = rcptZaokrRozdil(r), rucne = false;
  if (d == null) { const z = rcptZaokrRucne(r); d = z ? z.d : null; rucne = !!z;   // v13.21: ruční účtenka
    if (z && z.stare) { const i = r.items.indexOf(z.stare);
      if (Math.abs(z.d) < 0.01) r.items.splice(i, 1); else Object.assign(z.stare, { price: z.d, lineTotal: z.d });
      if (typeof rpRender === 'function') rpRender(); else rpUpdateTotal();
      if (typeof showToast === 'function') showToast(`🪙 Zaokrouhlení upraveno na ${fmtP(z.cil)} Kč`); return; } }
  if (d == null) return;
  const k = rcptZaokrKat();
  r.items.push(Object.assign({ name: 'Zaokrouhlení', price: d, qty: 1, lineTotal: d, itemCatId: k.catId, itemCat: k.catName, itemSubcat: k.subcat, _rucne: true }, rucne ? { _zaokrRucne: true } : {}));
  if (typeof rpRender === 'function') rpRender(); else rpUpdateTotal();
  if (typeof showToast === 'function') showToast(`🪙 Přidáno zaokrouhlení ${d > 0 ? '+' : '−'}${fmtP(Math.abs(d))} Kč`);
}
Object.assign(window, { rcptDatumPlatne, rcptObchodyNaseptavac, rcptNazvyNaseptavac, rcptTypPlatbyVychozi, rpTypPlatby,
  rcptZaokrRozdil, rcptZaokrKat, rpPridejZaokrouhleni, rcptJeZaokrouhleni, rcptZaokrRucne, rpZaokrRucneHTML });

// ══════════════════════════════════════════════════════
//  v12.98 · TODO-409 / ADR-306 · 🎟️ SLEVA NA CELÝ NÁKUP + 1+1 (Milan schválil variantu A)
//  cesta: Analýza účtenek → účtenka → ✎ (editor) · 💸 Slevy · rozdělení transakce účtenky podle kategorií
//  • Sleva na celý nákup (kupón, body, „nad 1 500 Kč“, % z nákupu) je SAMOSTATNÝ ŘÁDEK: nesnižuje ceny položek
//    (sledování cen, Inflace, rozpětí a Výživa zůstanou čisté), do kategorií se rozpočítá poměrem a v 💸 Slevách
//    je jako „Kupóny a slevy na nákup“. Výchozí není „na nejdražší položku“; k položce jen silný kandidát.
//  • 1+1 na dvou řádcích (druhý kus za 0 Kč, nebo řádek „Sleva 1+1“ ve výši ceny kusu) → 50 % na oba kusy.
//  • Vratné lahve beze změny.
// ══════════════════════════════════════════════════════
const RCPT_SLEVA_NAKUP_RE = /^(sleva|kup[oó]n|voucher|poukaz|bonus|v[ěe]rnostn|bod[yů]?\b|odm[eě]n|dárkov|darkov)|sleva na (n[aá]kup|[uú][čc]tenku|cel)|nad \d[\d\s]*\s*(k[čc]|,-)/i;
const RCPT_JEDNA_PLUS_RE = /\b\d\s?\+\s?\d\b|druh[ýy] (kus )?za|2\s?za\s?1|zdarma/i;
function rcptJeSlevaNakup(it) {
  if (!it) return false;
  if (it._slevaNakup === true) return true;
  if (it._slevaNakup === false) return false;
  if (!(lineAmt(it) < 0)) return false;
  const n = String(it.nazev || it.name || '').trim();
  if (rcptJeZaokrouhleni(it) || (typeof rpJeZaloha === 'function' && rpJeZaloha(n)) || RCPT_JEDNA_PLUS_RE.test(n)) return false;
  return RCPT_SLEVA_NAKUP_RE.test(n);
}
//  Kolik účtenka ušetřila slevou na celý nákup (kladné číslo).
function receiptSlevaNakup(rec) {
  if (!rec || !Array.isArray(rec.items)) return 0;
  return Math.round(rec.items.filter(rcptJeSlevaNakup).reduce((a, it) => a - lineAmt(it), 0) * 100) / 100;
}
//  1+1: dva řádky téhož výrobku, druhý za 0 Kč → oba kusy za polovinu (sleva u obou); řádek „Sleva 1+1“
//  ve výši ceny kusu → stejně. Vrací počet upravených dvojic. Součet účtenky se nemění.
function rcptJednaPlusJedna(r) {
  if (!r || !Array.isArray(r.items)) return 0;
  const nn = s => (typeof normName === 'function' ? normName(s) : String(s || '').toLowerCase()).trim();
  const kc = x => Math.round(x * 100) / 100;
  let n = 0;
  const pul = (a, b) => {
    const cena = parseFloat(a.price) || parseFloat(b.price) || 0; if (!(cena > 0)) return false;
    [a, b].forEach(x => { x.price = cena; x.qty = 1; x.discount = kc(cena / 2); x.lineTotal = kc(cena / 2); x._jednaPlusJedna = true; });
    n++; return true;
  };
  //  A) druhý kus za 0 Kč
  for (let i = 0; i < r.items.length; i++) {
    const a = r.items[i]; if (!a || a._jednaPlusJedna || !(lineAmt(a) > 0) || (parseFloat(a.qty) || 1) !== 1) continue;
    const j = r.items.findIndex((b, k) => k !== i && b && !b._jednaPlusJedna && nn(b.name) && nn(b.name) === nn(a.name) && Math.abs(lineAmt(b)) < 0.005);
    if (j >= 0) pul(a, r.items[j]);
  }
  //  B) řádek „Sleva 1+1“ / „druhý za 0“ ve výši ceny kusu → odebrat a rozložit na oba kusy téhož výrobku
  for (let i = r.items.length - 1; i >= 0; i--) {
    const s = r.items[i]; const a0 = lineAmt(s);
    if (!s || !(a0 < 0) || !RCPT_JEDNA_PLUS_RE.test(String(s.name || ''))) continue;
    const sl = -a0;
    const dva = r.items.map((x, k) => ({ x, k })).filter(o => o.k !== i && o.x && !o.x._jednaPlusJedna && Math.abs((parseFloat(o.x.price) || 0) - sl) <= 0.06 && lineAmt(o.x) > 0);
    const jeden = dva.find(o => (parseFloat(o.x.qty) || 1) >= 2);
    if (jeden) {   // jeden řádek 2 × cena
      const x = jeden.x; x.discount = kc((parseFloat(x.discount) || 0) + sl); x.lineTotal = kc(lineAmt(x) - sl); x._jednaPlusJedna = true;
      r.items.splice(i, 1); n++;
    } else if (dva.length >= 2 && nn(dva[0].x.name) === nn(dva[1].x.name)) {
      pul(dva[0].x, dva[1].x); r.items.splice(i, 1);
    }
  }
  return n;
}
//  Editor: rozdíl (položky přesahují zaplacenou částku) jako 🎟️ Sleva na nákup
function rpPridejSlevuNakup() {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) return;
  const c = typeof receiptCompleteness === 'function' ? receiptCompleteness(r) : null;
  if (!c || c.ok || c.chybi) return;
  const x = Math.round(Math.abs(c.diff) * 100) / 100;
  if (!Array.isArray(r.items)) r.items = [];
  r.items.push({ name: 'Sleva na nákup', price: -x, qty: 1, lineTotal: -x, _slevaNakup: true, _rucne: true });
  if (typeof rpRender === 'function') rpRender(); else if (typeof rpUpdateTotal === 'function') rpUpdateTotal();
  if (typeof rpRenderCheck === 'function') rpRenderCheck();
  if (typeof showToast === 'function') showToast('🎟️ Sleva na nákup −' + fmtP(x) + ' Kč – rozpočítá se do kategorií, ceny položek zůstanou');
}
Object.assign(window, { rcptJeSlevaNakup, receiptSlevaNakup, rcptJednaPlusJedna, rpPridejSlevuNakup });

//  v12.71 (Milan 24. 11.: „u starších naskenovaných účtenek můžeš přiřadit platbu kartou u všech?“)
//  cesta: Analýza účtenek → 📋 Historie → modrý řádek nahoře „U N účtenek chybí typ platby“.
//  Jednorázově a viditelně: vybereš typ (předvybraná 💳 Platební karta) a klepneš Nastavit. Mění jen
//  transakce z účtenek, které typ platby NEMAJÍ (co jsi nastavil ručně, zůstane) – i jejich části
//  po kategoriích a samotné účtenky. Když nic nechybí, řádek se neukáže.
function rcptBezTypuPlatby(D) {
  D = D || S;
  return ((D && D.transactions) || []).filter(t => t && t.receiptAddedAt && !t.rcptCast && !t.payType);
}
function rcptTypPlatbyHromadneHTML(D) {
  const bez = rcptBezTypuPlatby(D);
  const typy = typeof getPayTypes === 'function' ? getPayTypes(D) : [];
  if (!bez.length || !typy.length) return '';
  const vych = typy.some(p => p.id === 'card') ? 'card' : typy[0].id;
  const n = bez.length, sl = n === 1 ? 'účtenky' : 'účtenek';
  return `<div style="background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.35);border-radius:10px;padding:11px 13px;margin-bottom:10px;font-size:.8rem;color:#c9cede;line-height:1.6">
    💳 U <strong style="color:#e8eaf2">${n}</strong> ${sl} chybí typ platby.
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:7px">
      <span style="font-size:.76rem;color:#a8aec8">Nastavit všem:</span>
      <select id="rcptTypHrom" class="fi" style="font-size:.8rem;width:auto;min-width:170px" aria-label="Typ platby pro všechny účtenky bez typu">
        ${typy.map(p => `<option value="${escHtml(p.id)}" ${p.id === vych ? 'selected' : ''}>${p.icon || '💳'} ${escHtml(p.name)}</option>`).join('')}
      </select>
      <button class="btn btn-accent btn-sm" onclick="rcptTypPlatbyHromadne(document.getElementById('rcptTypHrom').value)">Nastavit ${n} ${sl}</button>
    </div>
    <div style="font-size:.72rem;color:#a8aec8;margin-top:4px">Týká se jen účtenek bez typu platby – co máš už nastavené, se nezmění.</div>
  </div>`;
}
//  Čistá část (testuje smoke_v1271): vrací počet změněných účtenek.
function rcptTypPlatbyNastavVse(D, typ) {
  if (!D || !typ) return 0;
  const bez = rcptBezTypuPlatby(D);
  const klice = new Set(bez.map(t => t.receiptAddedAt));
  const splity = new Set(bez.filter(t => t.splitId).map(t => t.splitId));
  bez.forEach(t => { t.payType = typ; });
  (D.transactions || []).forEach(t => { if (t && t.rcptCast && t.splitId && splity.has(t.splitId) && !t.payType) t.payType = typ; });
  (D.receipts || []).forEach(r => { if (r && klice.has(r.addedAt) && !r.payType) r.payType = typ; });
  return bez.length;
}
function rcptTypPlatbyHromadne(typ) {
  if (typeof viewingUid !== 'undefined' && viewingUid) { if (typeof showToast === 'function') showToast('Účtenky partnera upravit nejde'); return; }
  const typy = typeof getPayTypes === 'function' ? getPayTypes(S) : [];
  const p = typy.find(x => x.id === typ); if (!p) return;
  const n = rcptBezTypuPlatby(S).length; if (!n) return;
  if (typeof confirm === 'function' && !confirm(`Nastavit typ platby „${p.name}“ u ${n} ${n === 1 ? 'účtenky' : 'účtenek'} bez typu platby?`)) return;
  const zm = rcptTypPlatbyNastavVse(S, typ);
  save(); renderUctenky();
  if (typeof switchUctenkyTab === 'function') switchUctenkyTab('history', document.getElementById('utab-history'));
  if (typeof showToast === 'function') showToast(`💳 ${p.name}: nastaveno u ${zm} ${zm === 1 ? 'účtenky' : 'účtenek'}`);
}
Object.assign(window, { rcptBezTypuPlatby, rcptTypPlatbyNastavVse, rcptTypPlatbyHromadne });

function buildReceiptPreviewHTML(receipt, n) {
  // Auto-detekuj kategorii pokud není nastavena nebo je generická
  if(!receipt.category || receipt.category === 'Jiné') {
    receipt.category = guessReceiptCategory(receipt);
  }
  if(typeof rpApplyNegativeLines==='function') rpApplyNegativeLines(receipt);   // S23
  window._editReceipt = JSON.parse(JSON.stringify(receipt));
  window._rpVyber = null; window._rpPanely = new Set();   // v12.42: výběr a otevřené panely patří k jedné účtence
  //  S27 (v11.95, FIX-486): rozpracovaná NOVÁ účtenka – výsledek skenu ukazuje na živou (upravovanou)
  //  kopii. Každé obnovení editoru (překreslení po synchronizaci, návrat na záložku) ji tak postaví
  //  s úpravami, ne z původního skenu (dřív zmizely kategorie, názvy i kódy).
  if (typeof _lastReceiptResult !== 'undefined' && _lastReceiptResult && _lastReceiptResult.historyIndex === undefined && _lastReceiptResult.receipt === receipt)
    _lastReceiptResult.receipt = window._editReceipt;
  // Session 12.1: předvyplň 🏷️ tagy položek z produktové DB (ČSÚ spotřební koš) – jen kde tag chybí
  if(typeof productGroupPrefill === 'function') productGroupPrefill(window._editReceipt);
  const r = window._editReceipt;
  //  S26 (v11.64): známé výrobky (tvoje spojení obchod + zkratka, nebo jasná shoda
  //  komunity) dostanou kód hned – v editoru je ✅ místo 📷 a nic se neskenuje znovu.
  if(typeof eanAutoEditor === 'function') eanAutoEditor(r);
  //  S22: zapamatuj si, co bylo na účtence NATIŠTĚNO, než to cokoli přepíše.
  //  Bez toho není proti čemu součet položek porovnávat.
  if(r.printedTotal == null && r.total != null) r.printedTotal = r.total;

  return `<div id="receiptEditForm" onclick="event.stopPropagation()" style="background:var(--surface);border:2px solid rgba(74,222,128,.3);border-radius:14px;padding:clamp(10px,3vw,16px);margin-top:12px;box-shadow:0 4px 24px rgba(0,0,0,.3)">

    <!-- Hlavička · S26 (v11.70, Milan): Celkem NAD poli, ať mají pole celou šířku -->
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--border)">
      <div style="font-size:.78rem;color:var(--text2)">Celkem</div>
      <div style="text-align:right">
        <div id="rp_total_display" style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800;color:var(--expense);white-space:nowrap">−${fmtP(r.total||0)} Kč</div>
        <div id="rp_zaokr_r">${r.rucne ? rpZaokrRucneHTML(r) : ''}</div>
        <div id="rp_usetreno" style="font-size:.74rem;color:var(--income);margin-top:2px;${receiptSavings(r) > 0 ? '' : 'display:none'}">🏷️ ušetřeno na slevách ${fmtP(receiptSavings(r))} Kč</div>
        ${(()=>{ const nv = rcptZaokrouhleniNavrh(r);
          if(nv != null) return `<div id="rp_zaokr" style="font-size:.7rem;color:var(--text2);margin-top:4px">Na účtence je i <b>${fmtP(r.subtotal)} Kč</b>.
            <button class="btn btn-ghost btn-sm" style="font-size:.7rem;padding:2px 8px;margin-left:4px" onclick="rpZaplacenoCele()">Zaplaceno bylo ${fmtP(nv)} Kč</button></div>`;
          return (r.subtotal!=null && Math.abs((r.total||0)-r.subtotal)>0.001)
            ? `<div style="font-size:.66rem;color:var(--text3);margin-top:2px">součet ${fmtP(r.subtotal)} · zaokrouhlení ${(r.total||0)-r.subtotal>0?'+':'−'}${fmtP(Math.abs((r.total||0)-r.subtotal))}</div>` : ''; })()}
      </div>
    </div>
    ${/* v12.84 · Výživa fáze 2: „🥗 Co je v tomhle nákupu“ – sbalené pod Celkem (vyziva.js) */''}
    <div id="rp_vyz">${(()=>{ try { return typeof vyzivaUctenkaHTML==='function' && typeof _vyzDep==='function' ? vyzivaUctenkaHTML(vyzivaUctenkaData(r, _vyzDep()), !!window._vyzUctOtevreno) : ''; } catch(e){ return ''; } })()}</div>
    <div style="margin-bottom:12px">
      <div>
        <input id="rp_store" class="fi" value="${(r.store||'').replace(/"/g,'&quot;')}" placeholder="Název obchodu"
          style="font-weight:700;font-size:.95rem;margin-bottom:6px" autocomplete="off"
          oninput="rpHlavicka('store',this.value);ffNasInput(this,'obchody')" onfocus="ffNasInput(this,'obchody')" onkeydown="ffNasKlav(event,this)" onblur="ffNasSkryj()">
        ${/* v12.70 (Milan: „potřebuji našeptávač pro obchod“): obchody z tvých účtenek, nejčastější první.
             v12.78: vlastní našeptávač místo <datalist> (ten v Chrome po druhém písmenu zamrzal) */''}
        ${(ffNasZdroj('obchody', rcptObchodyNaseptavac()), '')}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <input id="rp_city" class="fi" value="${escHtml(r.storeCity||'')}" placeholder="📍 Město pobočky" title="${escHtml(r.storeAddress||'')}"
            style="font-size:.78rem;flex:1 1 130px;min-width:120px" oninput="rpPobocka('storeCity',this.value)">
          <select id="rp_region" class="fi" style="font-size:.78rem;flex:1 1 140px;min-width:130px" onchange="rpPobocka('storeRegion',this.value)">
            <option value="">— kraj —</option>${RCPT_KRAJE.concat(r.storeRegion && !RCPT_KRAJE.includes(r.storeRegion) ? [r.storeRegion] : []).map(k => `<option value="${escHtml(k)}" ${r.storeRegion === k ? 'selected' : ''}>${escHtml(k)}</option>`).join('')}</select>
        </div>
        <!--  S22 (Milan): na mobilu se datum i kategorie mačkaly vedle sebe do
              jednoho řádku a nebylo pořádně vidět ani jedno. flex-wrap je
              pod sebe zalomí, min-width drží čitelnou šířku. -->
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <input id="rp_date" class="fi" type="date" value="${r.date||''}"
            style="font-size:.8rem;flex:1 1 140px;min-width:140px${rcptDatumPlatne(r.date) ? '' : ';border:1.5px solid var(--expense)'}"
            oninput="rpHlavicka('date',this.value)">
        </div>
        ${/* v12.70 (Milan: „někdy se datum z účtenky nezapíše a já nechci ukládat transakci bez data“) */''}
        <div id="rp_date_warn" style="display:${rcptDatumPlatne(r.date) ? 'none' : 'block'};margin-top:5px;font-size:.74rem;color:var(--expense)">📅 Datum se z účtenky nepřečetlo – doplň ho, bez data se účtenka neuloží.</div>
        <div id="rp_swap_warn">${rcptDatumNavrhHTML(r)}</div>
        <!--  S26 (v11.70, Milan): místo „typu obchodu“ (nic viditelného neměnil) KATEGORIE PRO VŠECHNY
              POLOŽKY najednou – kromě těch, které si appka pamatuje z dřívějška (🧠). -->
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">
          <select id="rp_h_cat" class="fi" style="font-size:.8rem;flex:1 1 150px;min-width:140px" onchange="rpHromadneKat(this.value)" title="Kategorie pro všechny položky najednou">
            <option value="">🏷️ Kategorie všem položkám…</option>
            ${(getData().categories||[]).filter(c=>(c.type==='expense'||c.type==='both')&&!c.archived).map(c=>`<option value="${escHtml(c.id)}">${c.icon||''} ${escHtml(c.name)}</option>`).join('')}
          </select>
          <select id="rp_h_sub" class="fi" style="font-size:.8rem;flex:1 1 130px;min-width:120px;display:none" onchange="rpHromadneSub(this.value)"></select>
          <button id="rp_h_btn" class="btn btn-ghost btn-sm" style="display:none" onclick="rpHromadnePouzij()">✓ Použít na všechny položky</button>
        </div>
        <!--  S23 (Milan): „PO ÚTRATĚ 2 500 Kč UKAZUJE MAJETEK JEN −300."
              Transakce z účtenky neměla peněženku, takže ji zůstatek žádné
              peněženky neviděl – v Souhrnu výdajů byla, v majetku ne. -->
        ${(()=>{
          const ws = (typeof getWallets==='function') ? getWallets(getData()) : (S.wallets||[]);
          if(!ws.length) return '';
          if(!r.wallet || !ws.some(w=>w.id===r.wallet)) r.wallet = rpDefaultWalletId();
          return `<select id="rp_wallet" class="fi" style="font-size:.8rem;margin-top:6px" title="Z které peněženky se platilo"
            onchange="window._editReceipt.wallet=this.value">
            ${ws.map(w=>`<option value="${w.id}" ${r.wallet===w.id?'selected':''}>${w.icon||'💼'} ${w.name}${w.currency&&w.currency!=='CZK'?' ('+w.currency+')':''}</option>`).join('')}
          </select>${rpDalsiHTML(r, ws)}`;
        })()}
        ${rcptTypPlatbyHTML(r)}
        ${rpArchivBlok(r)}
        <div id="rp_future_warn" style="display:${(r.date && new Date(r.date) > new Date(new Date().setHours(23,59,59,999)))?'flex':'none'};gap:8px;align-items:center;margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--expense-bg);border:1px solid rgba(248,113,113,.3);font-size:.74rem;color:var(--expense)">
          <span>⚠️</span><span>Datum je v budoucnosti – zkontroluj, jestli analyzér nepřečetl datum špatně. Transakce by spadla mimo aktuální měsíc.</span>
        </div>
      </div>
    </div>

    <!--  S22 (Milan): KONTROLA HNED PO SKENU, ne až v Historii.
          Milan naskenoval Kaufland a rovnou viděl špatné číslo: analyzér
          přehlédl slevový řádek „Tvoje cena s −49,90". Kontrola úplnosti
          v appce byla od S19, ale běžela až v Historii – tedy až potom, co
          uživatel transakci uložil.
          Hlásí se NEUTRÁLNĚ: rozdíl nemusí být chyba AI, bývá to i vratná
          záloha na lahve nebo sleva na celý doklad.
          Částka se NEPŘEPISUJE automaticky (výhrada Milana: špatně přečtený
          total by zmařil celý výpočet) – nabídne se oprava jedním klikem. -->
    <div id="rp_check"></div>

    <!-- Položky -->
    <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:.8rem;font-weight:700;color:var(--text2)">Položky <span id="rp_pocet" style="font-size:.66rem;color:var(--text3);font-weight:400">· ${(r.items||[]).length}</span></span>
        <span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${r.rucne ? `<button class="btn btn-ghost btn-sm" onclick="rpPridatSkenem()" style="font-size:.72rem">📷 Přidat skenem</button>` : ''}<button id="rp_vyber_btn" class="btn btn-ghost btn-sm" onclick="rpVyberPrepni()" title="Vybrat víc položek a přidat jim modrý tag nebo poznámku" style="font-size:.72rem;color:#93c5fd;border-color:rgba(96,165,250,.5)">${window._rpVyber ? '✓ Hotovo' : '☑ Vybrat'}</button><button class="btn btn-ghost btn-sm" onclick="rpAddItem()" style="font-size:.72rem">➕ Přidat</button></span>
      </div>
      <div id="rp_items" style="padding-bottom:4px"></div>
    </div>

    <!-- Akce -->
    <div style="display:flex;gap:8px;margin-top:4px">
      <button class="btn btn-accent" style="flex:1" onclick="rpSave()">💾 Uložit změny</button>
      <button class="btn btn-ghost btn-sm" style="min-width:36px;color:#ef4444;border:1.5px solid #ef4444;border-radius:8px" onclick="(function(){
        // FIX: použij _historyIdx z _editReceipt jako zálohu pokud _lastReceiptResult byl vymazán (navigace)
  const histIdx = _lastReceiptResult?.historyIndex ?? window._editReceipt?._historyIdx;   // S26 (FIX-451): let, ne window.*
        _lastReceiptResult=null; window._editReceipt=null; window._receiptEditorOpen=false;   // S26 (FIX-451): zavřeno = nic nevisí
        if(histIdx !== undefined && histIdx !== null) {
          const slot = document.getElementById('rcpt_hist_'+histIdx);
          if(slot && slot.style.display !== 'none') { slot.style.display='none'; slot.innerHTML=''; return; }
          const editDiv = document.getElementById('rcpt_edit_'+histIdx);
          if(editDiv) { editDiv.remove(); return; }
        }
        const prev = document.getElementById('receiptPreview');
        const stat = document.getElementById('receiptStatus');
        if(prev) prev.style.display='none';
        if(stat) stat.style.display='none';
      })()">✕</button>
    </div>
    <div style="font-size:.7rem;color:var(--text2);text-align:center;margin-top:8px">✕ pro zavření bez uložení</div>
  </div>`;
}

// Kategorie pro položky účtenky – klíčová slova
const RP_ITEM_CATS = {
  'Jídlo & Nákupy':   ['rohlík','chléb','chleba','mléko','sýr','máslo','jogurt','vejce','maso','kuře','vepř','hovězí','ryba','zelenina','ovoce','brambor','rýže','těstovin','mouka','cukr','olej','káva','čaj','džus','čokoláda','sušenk','chipsy','müsli','med','jam','ovocn','jogobella','salám','šunka','párek','klobás','kroket'],
  'Jídlo & Pití':     ['pivo','víno','sekt','limonáda','coca','pepsi','sprite','fanta','red bull','monster','vodka','rum','whisky','gin','alko'],
  'Drogerie':         ['šampon','kondicionér','gel','mýdlo','zubní','pasta','kartáček','deo','deodorant','parfém','krém','makeup','rtěnk','kosmetik','toaletní','papír','hygien','vložk','tampon','plena','pampers'],
  'Domácí mazlíček':  ['granule','krmivo','pamlsk','kočka','pes','králík','morče','rybičk','seno','podestýlk','akvárium','vitakraft','versele','whiskas','purina','pedigree','aniland','vločky hrachov'],
  'Domácí potřeby':   ['jar','fairy','prací','aviváž','domestos','ajax','mr.muscle','wc','čistič','prostředek','sponge','houba','pytel','sáček','utěrka','alumin','fólie','pergamen'],
  'Zdraví':           ['ibuprofen','paralen','acylpyrin','vitamin','lék','tablety','kapky','sirup','náplast','obvaz','teploměr','magistra','benu'],
  'Elektronika':      ['baterie','nabíječ','kabel','sluchátk','myš','klávesnic','reproduktor','flash','sd karta','usb'],
  'Oblečení':         ['tričko','ponožk','spodní','podprsenk','kalhoty','košile','boty','tenisky','sandál','ponožky'],
};

// Mapování RP_ITEM_CATS name → catId z S.categories
function getRpCatId(itemCatName) {
  const D = getData();
  if(!D.categories) return '';
  // Přímá shoda jménem
  const direct = D.categories.find(c=>c.name===itemCatName);
  if(direct) return direct.id;
  // Fuzzy: obsahuje klíčové slovo
  const fuzzy = D.categories.find(c=>
    itemCatName.toLowerCase().includes(c.name.toLowerCase()) ||
    c.name.toLowerCase().includes(itemCatName.toLowerCase().replace('&','').trim())
  );
  return fuzzy?.id || '';
}

//  S23 (Milan): „V ANALÝZE ÚČTENEK JE 2× KATEGORIE NÁKUP – PROČ?"
//  Protože existovaly dvě různé věci se stejným jménem: skutečná kategorie
//  🛍️ Nákup (cat23, výchozí sada) a VIRTUÁLNÍ 📦 Nákup = prázdné itemCatId,
//  kterou jsem v S22 zavedl jako náhradu za „Ostatní". Položky z AI paměti
//  padaly do první, nezařazené do druhé, a editor je poctivě seskupil zvlášť.
//  Nově je Nákup JEDEN: nezařazená položka dostane rovnou id skutečné
//  kategorie. Virtuální 📦 zůstává jen jako nouzovka pro uživatele, který
//  si kategorii Nákup smazal.
function rpNakupCat(D){
  D = D || getData();
  const cats = (D.categories||[]).filter(c => c.type==='expense' || c.type==='both' || !c.type);
  return cats.find(c => c.id==='cat23' && /^n[aá]kup$/i.test((c.name||'').trim()))
      || cats.find(c => /^n[aá]kup$/i.test((c.name||'').trim()))
      || null;
}
window.rpNakupCat = rpNakupCat;

//  S24 (TODO-312, Mapa položek F3) – POŘADÍ ZAŘAZENÍ POLOŽKY:
//    1) osobní volba uživatele (categoryMappings)
//    2) komunitní mapa (community/productMap) – jen NÁVRH, předvyplní se
//    3) klíčová slova
//    4) 🛍️ Nákup
//  Osobní vrstvou je dosavadní učení kategorií, ne nový uzel productPrefs:
//  obojí by ukládalo totéž (klíč položky → kategorie) a dvě místa by se
//  rozcházela – přesně chyba, kterou F1 odstraňovala.
//  Výjimka: starý automatický záznam „→ Nákup" (bez zdroje) není rozhodnutí,
//  jen uložené „nevím". Kdyby vyhrával, komunitní mapa by se k položce nikdy
//  nedostala.
function rpOsobniVolba(cached, D) {
  if(!cached || !cached.catId) return null;
  const cat = (D.categories||[]).find(c=>c.id===cached.catId);
  if(!cat) return null;
  const nk = rpNakupCat(D);
  if(nk && cat.id===nk.id && cached.zdroj!=='uzivatel') return null;
  return cat;
}
window.rpOsobniVolba = rpOsobniVolba;

//  Návrh z komunitní mapy převedený na UŽIVATELOVU kategorii. Mapa nese id
//  kategorie z výchozí sady (cat1…cat23); vlastní kategorie admina ostatní
//  nemají, takový návrh se tiše přeskočí. Podkategorie jen když ji uživatel má.
//  S24 (T3): návrh vede přes TAXONOMII. Záznam mapy ukazuje na obecný název
//  (obecnyId) → podkategorie. Rozpočtová kategorie se bere v pořadí:
//    uživatelův převod podkategorie (taxRozpocet) → výchozí z taxonomie →
//    catId záznamu (starší záznamy bez taxonomie).
//  Když položka v mapě vůbec není, zkusí se taxonomie přímo podle názvu –
//  ale jen jistá shoda (přesně / všechna slova), ne zkratka z pokladny.
//  S24 (v11.23, Milan: „Mapa ukázala Mandle u mléčné čokolády s mandlemi"):
//  pořadí zařazení do taxonomie: komunitní mapa (admin) → ČÁROVÝ KÓD (obecný
//  název, který AI vybrala jednou pro celou komunitu podle skutečného výrobku)
//  → odhad podle názvu na účtence. Konkrétní název: z mapy, jinak český název
//  výrobku z kódu.
function rpMapaNavrh(itemName, D, ean) {
  const z = (typeof lookupProductMap === 'function') ? lookupProductMap(itemName) : null;
  //  v13.31: 🥖 druh, který sis u nebaleného zboží vybral sám, má přednost před odhadem i mapou (nutri.js)
  const uz = (!ean && typeof nebaleneDruh === 'function') ? nebaleneDruh(itemName) : null;
  let tax = uz || ((z && z.obecnyId && typeof taxInfo === 'function') ? taxInfo(z.obecnyId) : null);
  let zdrojTax = uz ? 'ty' : tax ? 'mapa' : '';
  const ep = (ean && typeof eanProduktZCache === 'function') ? eanProduktZCache(ean) : null;
  if(!tax && ep && ep.obecnyId && typeof taxInfo === 'function') { tax = taxInfo(ep.obecnyId); if(tax) zdrojTax = 'ean'; }
  if(!z && !tax && typeof taxNavrh === 'function') {
    const n = taxNavrh(itemName);
    if(n && (n.jistota === 'presne' || n.jistota === 'slova' || n.jistota === 'tvar' || n.jistota === 'past')) { tax = n.info; zdrojTax = 'nazev'; }
  }
  if(!z && !tax && !ep) return null;
  D = D || getData();
  const cats = D.categories || [];
  const prevod = (tax && typeof taxRozpocetUzivatel === 'function') ? taxRozpocetUzivatel(tax.podId) : '';
  const cat = [prevod, tax && tax.rozpocet, z && z.catId].filter(Boolean)
    .map(id => cats.find(c => c.id === id)).find(Boolean) || null;
  const subcat = (cat && z && z.subcat && (cat.subs||[]).includes(z.subcat)) ? z.subcat : '';
  return { catId: cat?cat.id:'', catName: cat?cat.name:'', subcat,
           obecny: (tax && tax.nazev) || (z && z.obecny) || '',
           konkretni: (z && z.konkretni) || (ep && typeof eanNazevVyrobku === 'function' ? eanNazevVyrobku(ep, ean) : '') || '',
           tax, zdrojTax, podlePrevodu: !!(prevod && cat && cat.id === prevod) };
}
//  Řetěz pro zobrazení: „🛒 Potraviny › Pečivo › rohlík".
function rpTaxRetez(m) {
  if(!m) return '';
  if(m.tax) return [m.tax.ikona + ' ' + m.tax.oblastNazev, m.tax.podNazev, m.tax.nazev].join(' › ');
  return [m.obecny, m.konkretni].filter(Boolean).join(' → ');
}
window.rpTaxRetez = rpTaxRetez;
window.rpMapaNavrh = rpMapaNavrh;

//  Zapíše výsledek guessItemCatId do položky editoru (jediné místo – dřív se
//  pole přiřazovala na třech místech zvlášť).
function rpPriradOdhad(it, g) {
  it.itemCat = g.catName;
  it.itemCatId = g.catId;
  it._fromMemory = !!g.fromMemory;
  it._fromMap = !!g.fromMap;
  it._mapa = g.mapa || null;
  if(g.subcat && !it.itemSubcat) it.itemSubcat = g.subcat;
}

function guessItemCatId(itemName, receiptCat, ean) {
  const D = getData();
  // 1. Osobní volba (učení kategorií)
  //  v12.80 (Milan: „rohlíky kupuješ pokaždé v jiném obchodě, pamatovat podkategorii ‚Obchůdek‘ nedává smysl –
  //  stačí kategorie Nákupy potravin“): u položek účtenky se pamatuje JEN kategorie. Podkategorie bývá podle
  //  obchodu (Supermarket / Obchůdek), ne podle výrobku – dřívější zapamatovaná podkategorie se už nepoužije.
  const cat1 = rpOsobniVolba(lookupCategoryMapping(itemName), D);
  if(cat1) return {catId: cat1.id, catName: cat1.name, subcat: '', fromMemory: true};
  // 2. Komunitní mapa – návrh
  const m = rpMapaNavrh(itemName, D, ean);
  if(m && m.catId) {
    return {catId: m.catId, catName: m.catName, subcat: m.subcat, fromMemory: false, fromMap: true, mapa: m};
  }
  // 3. Keyword match → catId
  const n = (itemName||'').toLowerCase();
  for(const [catName, keys] of Object.entries(RP_ITEM_CATS)) {
    if(keys.some(k=>n.includes(k))) {
      const catId = getRpCatId(catName);
      return {catId, catName, fromMemory: false};
    }
  }
  // 4. Fallback – S22 (Milan): dřív „Ostatní". U nákupu v potravinách tak
  //    skončily VŠECHNY položky v Ostatní a uživatel musel každou ručně
  //    přepnout. Nově se nejdřív zkusí kategorie celé účtenky (Kaufland →
  //    Jídlo & Nákupy), takže položky rovnou sednou tam, kam patří.
  //    Teprve když ani ta není, použije se obecný „Nákup" místo „Ostatní“.
  //    S23 (Milan): nezařazené položky jdou PRIMÁRNĚ do 🛍️ Nákup – ne do
  //    kategorie celé účtenky. Účtenka z Kauflandu má kategorii Jídlo & Nákupy,
  //    ale položka, kterou appka nepoznala, může být klidně prací prášek;
  //    tvrdit o ní „jídlo" je odhad vydávaný za fakt. Nákup je poctivé „nevím".
  const nk = rpNakupCat(D);
  if(nk) return {catId: nk.id, catName: nk.name, fromMemory: false};
  return {catId:'', catName:'Nákup', fromMemory: false};
}

function guessItemCategory(name, receiptCat) {
  return guessItemCatId(name, receiptCat).catName;
}

// ── TODO-008: Validace JSON odpovědí z AI ──
// Zajišťuje že AI vrátila správný formát před dalším zpracováním
//  S25: 14 krajů ČR (krátké názvy). Cokoli mimo seznam = stát/zahraničí, nebo nic.
const RCPT_KRAJE = ['Praha', 'Středočeský', 'Jihočeský', 'Plzeňský', 'Karlovarský', 'Ústecký', 'Liberecký', 'Královéhradecký', 'Pardubický', 'Vysočina', 'Jihomoravský', 'Olomoucký', 'Zlínský', 'Moravskoslezský'];
function rcptKraj(t) {
  const s = String(t || '').trim(); if (!s) return '';
  const n = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bkraj\b|\bhlavni mesto\b/g, '').trim();
  const k = n(s); if (k === 'kraj vysocina' || k === 'vysocina') return 'Vysočina';
  const hit = RCPT_KRAJE.find(x => n(x) === k || k.startsWith(n(x)));
  if (hit) return hit;
  return /^(slovensko|slovakia|polsko|poland|rakousko|austria|nemecko|germany|madarsko|hungary)$/i.test(k) ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}
function rcptPobockaNorm(r) {
  const t = (v, n) => (typeof v === 'string' && v.trim() && v.trim().toLowerCase() !== 'null') ? v.trim().slice(0, n) : '';
  const a = t(r.storeAddress, 120), c = t(r.storeCity, 60), k = rcptKraj(r.storeRegion), i = t(r.storeIco, 12).replace(/\D/g, '');
  delete r.storeAddress; delete r.storeCity; delete r.storeRegion; delete r.storeIco;   // žádné prázdné / null do Firebase
  if (a) r.storeAddress = a; if (c) r.storeCity = c; if (k) r.storeRegion = k; if (i.length === 8) r.storeIco = i;
  //  S28 (v12.32, Milan: „na účtence bylo ‚sušenky polom.hořké‘, v editoru ‚sušenky polomáčené hořké‘ – AI pozměnilo
  //  název, což vedlo k nepřiřazení známého výrobku“): name = zkratka doslova z účtenky (podle ní se pozná výrobek),
  //  výklad zkratky od AI zvlášť jako it.nazevAI – jen nápověda a záloha pro zařazení do kategorie.
  (Array.isArray(r.items) ? r.items : []).forEach(it => {
    if (!it || typeof it !== 'object') return;
    const f = typeof it.fullName === 'string' ? it.fullName.trim().slice(0, 80) : '';
    delete it.fullName;
    const nn = typeof normName === 'function' ? normName : (x => String(x || '').toLowerCase());
    if (f && f.toLowerCase() !== 'null' && nn(f) !== nn(it.name || '')) it.nazevAI = f;
  });
  return r;
}
window.RCPT_KRAJE = RCPT_KRAJE; window.rcptKraj = rcptKraj; window.rcptPobockaNorm = rcptPobockaNorm;

//  S26 (v11.70, Milan: „zaplacená cena byla 311 Kč vs 311,41“ + „ne všechny obchody zaokrouhlují,
//  je třeba si na to dávat pozor“): AI občas prohodí SOUČET a CELKEM. Zaokrouhluje se vždy na CELÉ
//  koruny – když je na účtence vedle částky s haléři i celá částka do 1 Kč, mohla být zaplacená ta.
//  Appka to ale SAMA NEMĚNÍ (karta se nezaokrouhluje, malá sleva vypadá stejně) – jen nabídne
//  tlačítko „Zaplaceno bylo 311 Kč“ a rozhodne uživatel. Vrací celou částku, nebo null.
function rcptZaokrouhleniNavrh(r) {
  if(!r) return null;
  const t = parseFloat(r.total), sb = parseFloat(r.subtotal);
  if(!isFinite(t) || !isFinite(sb) || t <= 0 || sb <= 0) return null;
  const d = Math.abs(t - sb), cele = v => Math.abs(v - Math.round(v)) < 0.005;
  if(d < 0.005 || d >= 1 || !cele(sb) || cele(t)) return null;
  return Math.round(sb);
}
function rpZaplacenoCele() {
  const r = window._editReceipt; if(!r) return;
  const c = rcptZaokrouhleniNavrh(r); if(c == null) return;
  const puv = parseFloat(r.total);
  r.subtotal = puv; r.total = c; r.printedTotal = c; r._totalLocked = true;   // součet položek ji už nepřepíše
  if(r.rounding != null) r.rounding = Math.round((c - puv) * 100) / 100;
  const el = document.getElementById('rp_total_display'); if(el) el.textContent = '−' + fmtP(c) + ' Kč';
  const b = document.getElementById('rp_zaokr'); if(b) b.innerHTML = `zaplaceno ${fmtP(c)} Kč · součet ${fmtP(puv)} · zaokrouhlení ${c - puv > 0 ? '+' : '−'}${fmtP(Math.abs(c - puv))}`;
  if(typeof rpRenderCheck === 'function') rpRenderCheck();
}
window.rcptZaokrouhleniNavrh = rcptZaokrouhleniNavrh; window.rpZaplacenoCele = rpZaplacenoCele;

//  S26 (v11.76): VRATNÉ LAHVE / ZÁLOHY. Na účtence jsou se znaménkem mínus („Láhev pivo 0,5l
//  4 × 3,00 −12,00“). Když je AI přečte kladně, součet položek přesáhne účtenku přesně o DVOJNÁSOBEK
//  vratek. Najde se skupina položek s názvem lahve/zálohy, jejichž dvojnásobek rozdíl vysvětlí – jen
//  tehdy se otočí znaménko (nic se nehádá; když to nesedí do 50 haléřů, nemění se nic).
const RCPT_VRATKA_RE = /(l[áa]hev|lahv|lah\.|\bpet\b|vratn|z[áa]loh|obal\b|vr[áa]cen|p[řr]epravk|pfand|kel[íi]mek)/i;
function rcptVratkyNavrh(r) {
  if (!r || !Array.isArray(r.items)) return [];
  const proti = parseFloat(r.subtotal != null ? r.subtotal : (r.printedTotal != null ? r.printedTotal : r.total)) || 0;
  if (!proti) return [];
  const sum = r.items.reduce((a, it) => a + lineAmt(it), 0), diff = Math.round((sum - proti) * 100) / 100;
  if (diff <= 0.05) return [];
  const kand = r.items.map((it, i) => ({ i, a: lineAmt(it) })).filter(x => x.a > 0 && RCPT_VRATKA_RE.test(r.items[x.i].name || '')).slice(0, 10);
  //  Tolerance 0,50 Kč = zaokrouhlení placené částky na koruny; vybere se nejbližší shoda.
  let best = [], bestOdch = 0.5 + 1e-9;
  for (let mask = 1; mask < (1 << kand.length); mask++) {
    let s2 = 0; const vyb = [];
    kand.forEach((x, k) => { if (mask & (1 << k)) { s2 += x.a; vyb.push(x.i); } });
    const odch = Math.abs(diff - 2 * s2);
    if (odch < bestOdch) { bestOdch = odch; best = vyb; }
  }
  return best;
}
function rcptVratkyOprav(r, idx) {
  const vyb = idx || rcptVratkyNavrh(r);
  vyb.forEach(i => { const it = r.items[i]; if (!it) return; const a = lineAmt(it);
    it.price = -Math.abs(parseFloat(it.price) || a / (parseFloat(it.qty) || 1)); it.lineTotal = -Math.abs(a); it._vratka = true; });
  return vyb.length;
}
function rpVratkyOdecti() {
  const r = window._editReceipt; if (!r) return;
  const n = rcptVratkyOprav(r);
  if (n) { rpRender(); rpUpdateTotal(); if (typeof showToast === 'function') showToast(`♻️ ${n} ${n === 1 ? 'vratná láhev odečtena' : 'vratné lahve odečteny'}`); }
}
window.rcptVratkyNavrh = rcptVratkyNavrh; window.rcptVratkyOprav = rcptVratkyOprav; window.rpVratkyOdecti = rpVratkyOdecti;

// ══════════════════════════════════════════════════════
//  v13.24, zjednodušeno v13.25 (Milan: „nejde o zbytečnou komplikaci?“): některé pokladny tisknou za položkou
//  písmeno sazby DPH a paměť ji pak nepozná. JEDINÉ pravidlo: znáš-li z tohoto obchodu stejnou zkratku BEZ
//  písmene (a s písmenem ne), použije se ta. Jinak zůstane název přesně tak, jak je na účtence.
// ══════════════════════════════════════════════════════
function rcptOdeberPismenoDph(r, D) {
  if (!r || !Array.isArray(r.items)) return 0;
  const nk = t => (typeof normKey === 'function' ? normKey(t) : String(t || '').toLowerCase().trim());
  const no = o => (typeof normalizeStoreName === 'function' ? normalizeStoreName(o || '') : String(o || '').toLowerCase().trim());
  const kand = r.items.filter(it => it && it.name && /\S\s+[A-G]$/i.test(it.name));
  if (!kand.length) return 0;
  const obchod = no(r.store), zname = new Set();
  D = D || (typeof S !== 'undefined' ? S : null) || {};
  (D.receipts || []).forEach(x => { if (x && x !== r && no(x.store) === obchod) (x.items || []).forEach(it => { if (it && it.name) zname.add(nk(it.name)); }); });
  let n = 0;
  kand.forEach(it => {
    const bez = it.name.slice(0, -1).trim();
    if (zname.has(nk(bez)) && !zname.has(nk(it.name))) { it.name = bez; n++; }
  });
  return n;
}
//  v13.31: „0,71“ → „0,7l“ hned po přečtení účtenky (helpers: ocrObjemOprav). Vrací počet opravených názvů.
function rcptOpravObjemy(r) {
  if (!r || !Array.isArray(r.items) || typeof ocrObjemOprav !== 'function') return 0;
  let n = 0;
  r.items.forEach(it => { if (!it || !it.name) return;
    const o = ocrObjemOprav(it.name, it.nazevAI || it.fullName); if (o === it.name) return;
    it.name = o; n++;
    if (it.nazevAI && typeof normKey === 'function' && normKey(it.nazevAI) === normKey(o)) delete it.nazevAI;   // výklad AI už nic nepřidává
  });
  return n;
}
window.rcptOpravObjemy = rcptOpravObjemy;
// ══════════════════════════════════════════════════════════════════════
//  v13.32 · TODO-375: VYBLEDLÁ / ŠPATNĚ ČITELNÁ ÚČTENKA (Milan 29. 12.: „spíše zeptat, nebo upozornit na nečitelnost“)
//  cesta: 🧾 Analýza účtenek → 📸 Skenovat → editor účtenky, pod názvem položky
//  „JOG.BOR0VK.15OG“ se podobá zkratce „JOG.BOROVK.150G“, kterou ze stejného obchodu znáš → aplikace se ZEPTÁ
//  „Není to…?“. Sama nic nespojí. Ano = název se opraví (a příště se stejné špatné čtení opraví samo),
//  Ne = u téhle dvojice se už nezeptá. Bez AI, jen porovnání textu s tvými účtenkami.
//  Podobnost: záměny znaků, které čtečka dělá (0/O, 1/l/I, 5/S, 8/B, 2/Z), jsou zdarma; jinak nejvýš 1 písmeno
//  ve slově do 6 znaků a 2 v delším, slova do 3 znaků přesně. Čísla (150 g × 250 g) musí sedět, cena taky (½ až 2×).
// ══════════════════════════════════════════════════════════════════════
const RCPT_ZAMENY = { '0': 'o', '1': 'l', 'i': 'l', '5': 's', '8': 'b', '2': 'z' }, RCPT_CISLA = { o: '0', l: '1', i: '1', s: '5', b: '8', z: '2' };
function _rcptZnaky(name) {
  const t = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d)[.,](?=[\doilsb])/g, '$1,').replace(/[^a-z0-9,% ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const slova = [], cisla = [];
  t.forEach(w => {
    const m = w.match(/^([\doilsbz,]*\d[\doilsbz,]*?)(kg|g|ml|l|cl|dl|ks|x|%)?$/);   // číslo s jednotkou, i se záměnou: „15og“, „2o0g“
    if (m) cisla.push(m[1].replace(/[oilsbz]/g, z => RCPT_CISLA[z]) + (m[2] || ''));
    else slova.push(w.replace(/[015820i]/g, z => RCPT_ZAMENY[z] || z));
  });
  return { slova, cisla: cisla.join(' ') };
}
function _rcptVzdal(a, b, max) {
  if (a === b) return 0; if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; let mn = i;
    for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < mn) mn = q[j]; }
    if (mn > max) return max + 1; p = q; }
  return p[b.length];
}
//  0 = totéž jen se zaměněnými znaky, 1–4 = počet jiných písmen, null = nepodobá se
function rcptPodobnost(a, b) {
  const x = _rcptZnaky(a), y = _rcptZnaky(b);
  if (!x.slova.length || x.slova.length !== y.slova.length || x.cisla !== y.cisla) return null;
  if (x.slova.join('').length < 5) return null;
  let c = 0;
  for (let i = 0; i < x.slova.length; i++) { const u = x.slova[i], v = y.slova[i], n = Math.max(u.length, v.length), max = n <= 3 ? 0 : n <= 6 ? 1 : 2, d = _rcptVzdal(u, v, max); if (d > max) return null; c += d; }
  return c <= Math.max(1, Math.floor(x.slova.join('').length / 6)) ? c : null;
}
function _rcptObchodKlic(o) { return typeof normalizeStoreName === 'function' ? normalizeStoreName(o || '') : String(o || '').toLowerCase().trim(); }
function _rcptNazevKlic(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9,%]+/g, ' ').trim(); }   // „MASLO“ = „MÁSLO“
function _rcptOcrKlic(obchod, n) { return (_rcptObchodKlic(obchod) + '|' + _rcptNazevKlic(n)).replace(/[.#$\[\]\/]/g, '_').slice(0, 160); }
//  Známé zkratky z ostatních účtenek téhož obchodu: klíč → { name, n, cena, it }
function rcptZnameZkratky(r, D) {
  const o = _rcptObchodKlic(r && r.store), M = new Map(); D = D || (typeof S !== 'undefined' ? S : {}) || {};
  (D.receipts || []).forEach(x => { if (!x || x === r || (r && r.id != null && x.id === r.id) || _rcptObchodKlic(x.store) !== o) return;
    (x.items || []).forEach(it => { if (!it || !it.name) return; const k = _rcptNazevKlic(it.name), z = M.get(k);
      if (!z) M.set(k, { name: it.name, n: 1, cena: Math.abs(parseFloat(it.price) || 0), datum: x.date || '', it });
      else { z.n++; if (String(x.date || '') >= z.datum) { z.datum = String(x.date || ''); z.cena = Math.abs(parseFloat(it.price) || 0); z.it = it; } } }); });
  return M;
}
//  Návrh „Není to…?“ pro jednu položku, nebo null.
function rcptOcrNavrh(it, r, zname, D) {
  if (!it || !it.name || it.ean || it._vratka) return null;
  const k = _rcptNazevKlic(it.name); if (zname.has(k)) return null;                  // zkratku znáš → není co řešit
  if (typeof rpIsGenericName === 'function' && rpIsGenericName(it.name)) return null;
  const ne = (((D || (typeof S !== 'undefined' ? S : {})) || {}).uiCfg || {}).ocrNe || {}, kl = _rcptOcrKlic(r.store, it.name), cena = Math.abs(parseFloat(it.price) || 0);
  let nej = null;
  zname.forEach((z, zk) => {
    if ((ne[kl] || []).includes(zk)) return;
    if (cena > 0 && z.cena > 0 && (cena / z.cena > 2 || cena / z.cena < .5)) return;
    const d = rcptPodobnost(it.name, z.name); if (d == null) return;
    if (!nej || d < nej.d || (d === nej.d && z.n > nej.n)) nej = { name: z.name, n: z.n, d, it: z.it };
  });
  return nej;
}
//  Slovo s číslicí uprostřed písmen („BOR0VK“) nebo „15OG“ = stopa špatného čtení
function rcptPodezrelyText(n) { return /[a-zá-ž]{2,}[01358][a-zá-ž]+|(^|[\s.])[a-zá-ž][01358][a-zá-ž]{3,}/i.test(String(n || '')) || /\d[oO]\s?(g|ml)\b/i.test(String(n || '')); }
//  Výsledek pro celou účtenku (drží se u rozpracované účtenky, do dat se neukládá).
let _rcptOcrMezi = null;
function rcptOcrPrehled(r, D) {
  if (!r || r.rucne || !Array.isArray(r.items)) return { navrhy: [], spatne: 0, varovat: false };
  const uc = (typeof S !== 'undefined' && S && S.uiCfg) || {};
  const podpis = (r.store || '') + '\u0001' + r.items.map(it => (it && it.name || '') + (it && it.ean ? '+' : '')).join('\u0001') + '\u0001' + Object.keys(uc.ocrNe || {}).length + ((typeof S !== 'undefined' && S && S.receipts) || []).length;
  if (_rcptOcrMezi && _rcptOcrMezi.r === r && _rcptOcrMezi.podpis === podpis) return _rcptOcrMezi.v;
  const zname = rcptZnameZkratky(r, D), navrhy = r.items.map(it => rcptOcrNavrh(it, r, zname, D));
  const spatne = r.items.filter((it, i) => it && it.name && (navrhy[i] || (!it.ean && !zname.has(_rcptNazevKlic(it.name)) && rcptPodezrelyText(it.name)))).length;
  const v = { navrhy, spatne, varovat: spatne >= 3 && spatne / r.items.length >= .25 };
  _rcptOcrMezi = { r, podpis, v }; return v;
}
function rpOcrHTML(r, i) {
  const n = rcptOcrPrehled(r).navrhy[i]; if (!n) return '';
  return `<div id="rp_ocr_${i}" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:4px;padding:7px 9px;border-radius:8px;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.45);font-size:.78rem;line-height:1.4;color:var(--text)">
    <span style="flex:1 1 160px;min-width:0">🤔 Není to <b style="overflow-wrap:anywhere">${escHtml(n.name)}</b>? <span style="color:#a8aec8;white-space:nowrap">máš ${n.n}×</span></span>
    <span style="display:flex;gap:6px"><button type="button" class="btn btn-accent btn-sm" style="min-height:34px;min-width:52px;justify-content:center" onclick="rpOcrAno(${i})">Ano</button><button type="button" class="btn btn-ghost btn-sm" style="min-height:34px;min-width:52px;justify-content:center" onclick="rpOcrNe(${i})">Ne</button></span></div>`;
}
function rpOcrVarovaniHTML(r) {
  if (!r || !r._scanTok || window._rpOcrZavreno === r) return '';                         // jen čerstvě vyfocená účtenka jde vyfotit znovu
  const P = rcptOcrPrehled(r); if (!P.varovat) return '';
  const z = P.navrhy.filter(Boolean).length, n = P.spatne, sl = n >= 5 ? `${n} názvů vypadá` : `${n} názvy vypadají`;
  return `<div id="rp_ocr_var" role="status" style="display:flex;gap:10px;align-items:flex-start;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.5);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:.8rem;line-height:1.5;color:var(--text)"><span>⚠️</span><span style="flex:1;min-width:0"><b>Účtenka je asi špatně čitelná.</b> ${sl} jako špatně přečtené.${z ? ' U položek s otázkou „Není to…?“ vyber Ano, nebo Ne.' : ''} Zkontroluj i ceny. Když je chyb hodně, vyfoť účtenku znovu na světle a narovnanou, tahle se bez uložení nezapíše.</span>
    <button type="button" onclick="window._rpOcrZavreno=rpEditor();this.parentNode.remove()" aria-label="Zavřít upozornění" style="background:none;border:none;color:#a8aec8;font-size:1rem;cursor:pointer;min-width:32px;min-height:32px">✕</button></div>`;
}
function rpOcrAno(i) {
  const r = rpEditor(), it = r && r.items && r.items[i], n = it && rcptOcrPrehled(r).navrhy[i]; if (!n) return;
  const spatne = it.name;
  it.name = n.name; delete it.nazevAI;                                                   // výklad AI byl ze špatného textu
  ['nazev', 'nazevAI'].forEach(k => { if (!it[k] && n.it && n.it[k]) it[k] = n.it[k]; });
  if (typeof mapaStitek === 'function') { const t = mapaStitek(it.name, getData()); if (t) it.tag = t; }
  if (!it._rucne) { it.itemSubcat = ''; rpPriradOdhad(it, guessItemCatId(it.name, null, it.ean)); }
  if (it.baleniZdroj !== 'rucne') { const b = typeof gramazZTextu === 'function' ? gramazZTextu(it.name) : null; if (b) it.baleni = b; else delete it.baleni; }
  if (!(typeof viewingUid !== 'undefined' && viewingUid)) { S.uiCfg = S.uiCfg || {}; const O = Object.assign({}, S.uiCfg.ocrOpravy || {}); O[_rcptOcrKlic(r.store, spatne)] = n.name;
    const kl = Object.keys(O); if (kl.length > 300) delete O[kl[0]]; S.uiCfg.ocrOpravy = O; if (typeof save === 'function') save(); }
  if (typeof eanAutoEditor === 'function') eanAutoEditor(r);
  if (typeof showToast === 'function') showToast('✅ Opraveno na ' + n.name);
  rpRender(); rpUpdateTotal();
}
function rpOcrNe(i) {
  const r = rpEditor(), it = r && r.items && r.items[i], n = it && rcptOcrPrehled(r).navrhy[i]; if (!n) return;
  if (!(typeof viewingUid !== 'undefined' && viewingUid)) { S.uiCfg = S.uiCfg || {}; const N = Object.assign({}, S.uiCfg.ocrNe || {}), kl = _rcptOcrKlic(r.store, it.name); N[kl] = [...(N[kl] || []), _rcptNazevKlic(n.name)].slice(-5);
    const k = Object.keys(N); if (k.length > 300) delete N[k[0]]; S.uiCfg.ocrNe = N; if (typeof save === 'function') save(); }
  _rcptOcrMezi = null; rpRender();
}
//  Stejné špatné čtení, které jsi už jednou potvrdil, se opraví samo.
function rcptOcrPamet(r) {
  const O = typeof S !== 'undefined' && S && S.uiCfg && S.uiCfg.ocrOpravy; if (!O || !r || !Array.isArray(r.items)) return 0;
  let n = 0; r.items.forEach(it => { if (!it || !it.name) return; const x = O[_rcptOcrKlic(r.store, it.name)]; if (x && x !== it.name) { it.name = x; delete it.nazevAI; n++; } });
  return n;
}
Object.assign(window, { rcptPodobnost, rcptZnameZkratky, rcptOcrNavrh, rcptPodezrelyText, rcptOcrPrehled, rpOcrHTML, rpOcrVarovaniHTML, rpOcrAno, rpOcrNe, rcptOcrPamet });
function rcptPismenoDphHlas(n) {
  if (n && typeof showToast === 'function') showToast(`Písmeno DPH za názvem odebráno (${n}×) – položky znáš bez něj`);
}
window.rcptOdeberPismenoDph = rcptOdeberPismenoDph; window.rcptPismenoDphHlas = rcptPismenoDphHlas;

function validateReceiptJSON(r) {
  if(!r || typeof r !== 'object') throw new Error('Odpověď není objekt');
  // store – fallback na 'Neznámý obchod'
  if(!r.store || typeof r.store !== 'string') r.store = 'Neznámý obchod';
  //  S25 (katalog krok 3): pobočka – adresa, město, kraj, IČO z hlavičky účtenky
  rcptPobockaNorm(r);
  // total – musí být číslo nebo null
  if(r.total !== null && r.total !== undefined) {
    r.total = parseFloat(r.total);
    if(isNaN(r.total)) r.total = null;
  }
  // date – základní formát YYYY-MM-DD nebo null
  if(r.date && !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) r.date = null;
  // items – musí být pole
  if(!Array.isArray(r.items)) r.items = [];
  // Validace a normalizace každé položky
  //  S26 (v11.76, Milan: „vrácené lahve jsou na účtence s mínusem, ale analyzér je sečetl“):
  //  dřív se tu bralo Math.abs(cena) a zahazoval se lineTotal i sleva. Záporná položka (vratná
  //  láhev, záloha) se tím změnila na nákup a součet přesáhl účtenku o dvojnásobek vratky.
  //  Teď zůstává znaménko (záporná = vratka) i řádková částka a sleva, jak je AI přečetla.
  r.items = r.items
    .filter(it => it && typeof it === 'object' && it.name)
    .map(it => {
      const price = parseFloat(it.price) || 0, lt = parseFloat(it.lineTotal), disc = Math.abs(parseFloat(it.discount) || 0);
      const o = {
        name: String(it.name||'').trim().slice(0,80),
        price,
        qty: Math.abs(parseFloat(it.qty)||1),
        ...(/^(kg|l)$/i.test(String(it.unit||'')) ? { unit: String(it.unit).toLowerCase() } : {}),   // S25: vážené zboží
        itemCat: it.itemCat || '',
        itemCatId: it.itemCatId || '',
      };
      if (typeof it.nazevAI === 'string' && it.nazevAI.trim()) o.nazevAI = it.nazevAI.trim().slice(0, 80);   // v12.32: výklad zkratky
      if (isFinite(lt) && lt !== 0) o.lineTotal = Math.round(lt * 100) / 100;
      if (disc) o.discount = disc;
      //  v12.65: sleva bez řádkové částky → dopočítat ji (cena × počet − sleva), ať je zaplacená částka zapsaná výslovně.
      //  Sleva 100 % (zdarma, „aktivita“) dá 0 Kč – položka zůstává, jen nic nestojí.
      if (disc && o.lineTotal == null && price > 0) o.lineTotal = Math.round((price * o.qty - Math.min(disc, price * o.qty)) * 100) / 100;
      if (price < 0 || (o.lineTotal != null && o.lineTotal < 0)) {
        o.price = -Math.abs(price || (o.lineTotal || 0) / o.qty);
        if (o.lineTotal != null) o.lineTotal = -Math.abs(o.lineTotal);
        o._vratka = true;
      }
      return o;
    })
    .filter(it => it.price !== 0 || (it.lineTotal || 0) !== 0); // přeskočit položky bez ceny (záhlaví, daňové řádky)
  if (typeof rcptVratkyOprav === 'function') rcptVratkyOprav(r);   // S26: kladně přečtené vratné lahve, když přesně vysvětlují rozdíl
  // Dopočítej total pokud chybí
  if(!r.total && r.items.length) {
    r.total = Math.round(r.items.reduce((a,it)=>a+lineAmt(it),0)*100)/100;
  }
  if(!r.total) throw new Error('Nepodařilo se rozpoznat celkovou částku');
  return r;
}

function validateAiCatJSON(j) {
  if(!j || typeof j !== 'object') throw new Error('Odpověď není objekt');
  if(!j.catId || typeof j.catId !== 'string') throw new Error('Chybí catId');
  if(!j.catName) j.catName = j.catId;
  if(!['high','mid','low'].includes(j.confidence)) j.confidence = 'mid';
  if(!j.reason) j.reason = '';
  if(!j.subcat) j.subcat = '';
  // S12.1: COICOP oddíl 1-13 (volitelný)
  j.coicop = parseInt(j.coicop);
  if(!(j.coicop >= 1 && j.coicop <= 13)) j.coicop = null;
  return j;
}


function rpItemSubcatOptions(catId) {
  const D = getData();
  const cat = (D.categories||[]).find(c=>c.id===catId);
  if(!cat || !(cat.subs||[]).length) return '';
  return `<option value="">— podkat. —</option>` +
    cat.subs.map(s=>`<option value="${s}">${s}</option>`).join('');
}

// ── ITEM STATS – Firebase agregát ──
// Ukládá se do users/{uid}/itemStats/{normKey}
// {name, count, totalSpent, avgPrice, lastDate, catId, history:[{date,price,qty}]}
async function updateItemStats(items, date) {
  if(!items?.length) return;
  const uid = window._currentUser?.uid; if(!uid) return;
  const idToken = await window._currentUser.getIdToken?.();
  if(!idToken) return;

  const patches = [];
  const processed = new Set();

  for(const it of items) {
    const rawName = (it.name||'').toLowerCase().trim();
    const key = normName(it.name) || rawName
      .replace(/\d+\s*(g|kg|ml|l|ks|cm|mm)\b/g,'')
      .replace(/[^a-záčďéěíňóřšťúůýž0-9\s]/g,'')
      .replace(/\s+/g,' ').trim().slice(0,30);
    if(key.length < 2 || processed.has(key)) continue;
    processed.add(key);

    const price = parseFloat(it.price)||0;
    const qty = parseFloat(it.qty)||1;
    if(price <= 0) continue;

    const fireKey = key.replace(/[.#$/\[\]]/g,'_');

    patches.push(
      fetch(`https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/itemStats/${fireKey}.json?auth=${idToken}`)
        .then(r=>r.ok?r.json():null)
        .then(existing => {
          const updated = {
            name: it.name||key,
            count: (existing?.count||0) + 1,
            totalSpent: Math.round(((existing?.totalSpent||0) + price*qty)*100)/100,
            avgPrice: 0,
            lastDate: date||(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)),
            catId: it.itemCatId||existing?.catId||'',
            subcat: it.subcat||it.itemSubcat||existing?.subcat||'',
          };
          updated.avgPrice = Math.round(updated.totalSpent/updated.count*100)/100;
          // Historie posledních 24 záznamů (pro trend grafu)
          const hist = [...(existing?.history||[]), {date:date||(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)), price, qty}].slice(-24);
          updated.history = hist;
          return fetch(
            `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/itemStats/${fireKey}.json?auth=${idToken}`,
            {method:'PUT', body:JSON.stringify(updated)}
          );
        })
    );
  }
  try { await Promise.all(patches); } catch(e){ console.warn('updateItemStats failed:', e); }
}

// ══════════════════════════════════════════════════════
//  S27 (v11.93, Milan: „chtěl bych vyzkoušet název z kódu pod položkou“)
//  cesta: Analýza účtenek → editor účtenky → položka s kódem (✅)
//  Pod zkratkou z účtenky se ukáže název výrobku, ke kterému kód patří (dřív jen v bublině ✅,
//  na telefonu nevidět). Když kód se zkratkou nesedí (jiná gramáž, žádné společné slovo),
//  řádek je žlutý s důvodem – omyl při skenu je vidět hned (bod C, jen upozornění, nic se nemění).
// ══════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
//  S27 (v11.95, FIX-486, Milan: „chtěl jsem změnit kategorii tlačítkem Použít na všechny položky,
//  nic se nestalo; přepsal jsem název, položka zmizela a objevila se chyba … reading 'items'“)
//  Editor nové účtenky zůstal na obrazovce, ale rozpracovaná účtenka (window._editReceipt) byla
//  pryč – vynuloval ji přepínač záložek (i klepnutí na už otevřenou 📸 Skenovat) nebo ochrana
//  editoru z Historie s visícím příznakem. Tlačítka pak tiše nic nedělala, překreslení ukázalo
//  „Žádné položky“ a ➕ Přidat spadlo. Teď: (1) přepínač ani ochrana rozpracovanou novou účtenku
//  nemažou, (2) když přesto chybí a editor ze skenu je na obrazovce, vezme se zpět z výsledku skenu
//  (ten ukazuje na upravovanou kopii), (3) tlačítka editoru bez účtenky nespadnou.
// ══════════════════════════════════════════════════════
//  Je otevřený editor NOVÉ účtenky ze skenu (ne z Historie)?
function _rpNovaUctenkaOtevrena() {
  return typeof _lastReceiptResult !== 'undefined' && !!_lastReceiptResult && _lastReceiptResult.historyIndex === undefined && _rpNovyEditorVDom();
}
function _rpNovyEditorVDom() {
  const pv = typeof document !== 'undefined' ? document.getElementById('receiptPreview') : null;
  return !!(pv && pv.querySelector && pv.querySelector('#receiptEditForm'));
}
function rpEditor() {
  if (!window._editReceipt && typeof _lastReceiptResult !== 'undefined' && _lastReceiptResult
      && _lastReceiptResult.historyIndex === undefined && _lastReceiptResult.receipt && _rpNovyEditorVDom()) {
    window._editReceipt = _lastReceiptResult.receipt;
  }
  return window._editReceipt || null;
}
function rpHlavicka(pole, v) {
  const r = rpEditor(); if (!r) return;
  r[pole] = v;
  if (pole === 'store') rpUpdateTotal(); else if (pole === 'date' && typeof rpCheckFutureDate === 'function') rpCheckFutureDate();
}
Object.assign(window, { rpEditor, rpHlavicka });

function rpKodNazev(it) {
  if (!it || !it.ean) return '';
  const p = typeof eanProduktZCache === 'function' ? eanProduktZCache(it.ean) : null;
  const n = p && p.stav === 'nalezeno' && typeof eanNazevVyrobku === 'function' ? eanNazevVyrobku(p, it.ean) : '';
  return String(n || it.eanNazev || '').trim();
}
function _rpSlova(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z]+/).filter(w => w.length >= 3);
}
function _rpGramaz(t) {
  const b = typeof baleniZNazvu === 'function' ? baleniZNazvu(t) : null;
  return b && (b.j === 'g' || b.j === 'ml') && b.m > 0 ? b : null;
}
//  Sedí kód se zkratkou? {ok:true} | {ok:false, proc}. Bez názvu výrobku se nesoudí (ok).
//  Gramáž: jen stejná jednotka, rozdíl nad 15 % (multipack „4X0,5L“ projde i jako 1 kus).
//  Slova: aspoň jedno slovo (3+ písmena) zkratky začíná stejnými 3 písmeny jako slovo výrobku/značky.
function rpKodSedi(raw, nazev, produkt) {
  if (!raw || !nazev) return { ok: true };
  const gR = _rpGramaz(raw);
  let gP = null;
  const q = produkt && produkt.mnozstvi;
  if (q && q.hodnota > 0 && (q.jednotka === 'g' || q.jednotka === 'ml')) gP = { m: q.hodnota, j: q.jednotka };
  if (!gP) gP = _rpGramaz(nazev);
  if (gR && gP && gR.j === gP.j) {
    const multi = typeof gramazZTextu === 'function' ? gramazZTextu(raw) : null;
    const sedi = x => x && Math.abs(x.m - gP.m) / Math.max(x.m, gP.m) <= 0.15;
    if (!sedi(gR) && !(multi && multi.kusy && Math.abs(multi.m / multi.kusy - gP.m) / gP.m <= 0.15) && !sedi(multi))
      return { ok: false, proc: `gramáž ${fmtP(gR.m)} ${gR.j} ≠ ${fmtP(gP.m)} ${gP.j}` };
  }
  const sR = _rpSlova(raw), sP = _rpSlova(nazev + ' ' + ((produkt && produkt.znacka) || ''));
  if (sR.length && sP.length && !sR.some(a => sP.some(b => a.slice(0, 3) === b.slice(0, 3))))
    return { ok: false, proc: 'název nesedí se zkratkou' };
  return { ok: true };
}
//  v13.24: nový sken nahradil starý kód (v13.17 – bere se jako oprava). Byl-li to jiný druh, jedno klepnutí nechá oba.
function rpNahrazenoHTML(it, i) {
  const n = window._eanNahrazeno;
  if (!n || n.i !== i || !it || String(it.ean || '') !== n.novy) return '';
  return `<button onclick="eanNechOba()" style="background:none;border:none;padding:2px 0 2px 2px;font-size:.66rem;line-height:1.35;color:#93c5fd;text-align:left;cursor:pointer;text-decoration:underline;white-space:normal">↩ Starý kód${n.nazev ? ' (' + escHtml(n.nazev) + ')' : ''} byl nahrazen. Je to jiný druh? Nechat oba</button>`;
}
function rpKodRadekHTML(it, i) {
  //  v11.94: zkratka vede k víc výrobkům → místo jednoho řádku výběr druhu
  const r = window._editReceipt;
  const klic = it && it.name && r && typeof eanAliasKlic === 'function' ? eanAliasKlic(r.store || '', it.name) : '';
  if (_rpDruhKlic(it)) {
    //  výběr je pod celým řádkem (rpDruhyPodRadkem) – v úzkém sloupci názvu jen krátká poznámka
    const vyb = it.ean ? _rpDruhNazev(String(it.ean), eanDruhy(klic)) : '';
    return `<div id="rp_kn_${i}" style="font-size:.66rem;line-height:1.3;padding-left:2px;color:${vyb ? 'var(--income)' : '#fbbf24'}">${vyb ? '▮▮ ' + escHtml(vyb) : '🔀 Který druh? ↓'}</div>`;
  }
  //  v12.32: bez kódu ukáže výklad zkratky od AI (šedě) – název v poli zůstává doslova z účtenky
  if (it && !it.ean && it.nazevAI) return `<div id="rp_kn_${i}" style="font-size:.66rem;color:#a8aec8;line-height:1.3;padding-left:2px" title="Výklad zkratky od AI – do názvu se nepřebírá">≈ ${escHtml(it.nazevAI)}</div>`;
  if (!it || !it.ean) return '';
  const nazev = rpKodNazev(it);
  if (!nazev) {
    //  zkusilo se a nic → kód bez názvu (výrobek zatím nikdo nezapsal / offline); jinak se teprve načítá
    const zkuseno = typeof _rpKodZkuseno !== 'undefined' && _rpKodZkuseno.has(it.ean) && !_rpKodNacitam;
    return `<div id="rp_kn_${i}" style="font-size:.66rem;color:#a8aec8;line-height:1.3;padding-left:2px">▮▮ kód ${escHtml(it.ean)}${zkuseno ? ' · název výrobku zatím neznáme' : ' · název se načítá…'}</div>`;
  }
  const p = typeof eanProduktZCache === 'function' ? eanProduktZCache(it.ean) : null;
  const k = rpKodSedi(it.name, nazev, p && p.stav === 'nalezeno' ? p : null);
  return `<div id="rp_kn_${i}" title="${escHtml('Kód ' + it.ean + (k.ok ? '' : ' – zkontroluj, jestli patří k této položce. Klepni na ✅ pro změnu.'))}"
    style="font-size:.66rem;line-height:1.3;padding-left:2px;color:${k.ok ? 'var(--income)' : '#fbbf24'};overflow-wrap:anywhere">${k.ok ? '▮▮' : '⚠️'} ${escHtml(nazev)}${k.ok ? '' : ' · ' + escHtml(k.proc)}</div>`;
}
//  Každý kód se zkusí načíst jen JEDNOU za relaci – offline / bez přihlášení se jinak
//  eanNactiVse hlásí „něco požádáno“, editor se překreslí a zkouší to dokola (zamrznutí).
// ══════════════════════════════════════════════════════
//  S27 (v11.94, Milan): VÝBĚR DRUHU NA ŘÁDKU POLOŽKY
//  cesta: Analýza účtenek → editor účtenky → položka, jejíž zkratka vede k víc výrobkům
//  „Který druh?“ s plnými názvy z karet (kódů), ▾ rozbalí kód, gramáž, počet nákupů
//  a „✕ Odebrat ze zkratky“ (omyl). 📷 Jiný přidá další druh, Nevím nechá položku bez kódu.
//  Jádro (seznam druhů, odebrání) je v ean-sken.js (eanDruhy…).
// ══════════════════════════════════════════════════════
function _rpDruhNazev(e, d) {
  const p = typeof eanProduktZCache === 'function' ? eanProduktZCache(e) : null;
  return (p && p.stav === 'nalezeno' && typeof eanNazevVyrobku === 'function' && eanNazevVyrobku(p, e)) || (d && d[e] && d[e].n) || ('Kód ' + e);
}
//  Klíč zkratky položky, když vede k víc výrobkům (a vybraný kód patří mezi ně), jinak ''.
//  v12.79 (Milan: „jedna zkratka má 2–3 druhy – jogurt jahoda, mango, smetana – má se objevit výběr druhu“):
//  u obchodů sloučených v 🔀 Sjednocení názvů se druhy hledají i pod ostatními variantami názvu obchodu
//  (dřív jen pod názvem z této účtenky → u lehce jiného názvu se výběr druhu neukázal).
function _rpDruhKlicVse(it) {
  const r = window._editReceipt;
  if (!it || !it.name || !r || typeof eanAliasKlic !== 'function') return '';
  const vlastni = eanAliasKlic(r.store || '', it.name);
  const vice = k => k && typeof eanJeViceDruhu === 'function' && eanJeViceDruhu(k);
  if (vice(vlastni)) return vlastni;
  const sestry = typeof eanObchodySestry === 'function' ? eanObchodySestry(r.store || '') : [];
  for (const o of sestry) { const k = eanAliasKlic(o, it.name); if (vice(k)) return k; }
  return vlastni;
}
function _rpDruhKlic(it) {
  const klic = _rpDruhKlicVse(it);
  return klic && typeof eanJeViceDruhu === 'function' && eanJeViceDruhu(klic) && (!it.ean || eanDruhyKody(klic).includes(String(it.ean))) ? klic : '';
}
//  Výběr pod řádkem položky – široký na celý telefon (řádek se posouvá do strany, výběr ne).
function rpDruhyPodRadkem(it, i) {
  const klic = _rpDruhKlic(it); if (!klic) return '';
  return `<div style="width:calc(100vw - 84px);max-width:370px;box-sizing:border-box;padding:2px 2px 8px;border-bottom:1px solid var(--border)">${rpDruhyHTML(it, i, klic)}</div>`;
}
function rpDruhyHTML(it, i, klic) {
  const d = eanDruhy(klic), kody = eanDruhyKody(klic).sort((a, b) => ((d[a] && d[a].kdy) || 0) - ((d[b] && d[b].kdy) || 0));
  const vybrany = it.ean && kody.includes(String(it.ean));
  const btn = 'font-size:.68rem;padding:5px 7px;border-radius:7px;cursor:pointer;color:var(--text)';
  let h = `<div id="rp_druhy_${i}" style="padding-left:2px"><div style="font-size:.66rem;color:${vybrany ? '#a8aec8' : '#fbbf24'};line-height:1.3">🔀 ${vybrany ? 'Druh' : 'Který druh?'} · zkratka vede k ${kody.length} výrobkům</div>`;
  kody.forEach(e => {
    const sel = String(it.ean || '') === e, op = window._rpDruhOtevren === i + '|' + e;
    h += `<div style="display:flex;gap:4px;margin-top:3px">
      <button onclick="rpDruhVyber(${i},'${e}')" style="${btn};flex:1;text-align:left;background:${sel ? '#34d39922' : 'var(--surface2)'};border:1px solid ${sel ? '#34d39988' : 'var(--border)'};white-space:normal;line-height:1.3">${sel ? '✓ ' : ''}${escHtml(_rpDruhNazev(e, d))}</button>
      <button onclick="rpDruhRozbal(${i},'${e}')" aria-label="Podrobnosti" title="Kód, gramáž, počet nákupů" style="${btn};background:var(--surface2);border:1px solid var(--border);width:28px">${op ? '▴' : '▾'}</button></div>`;
    if (op) {
      const p = typeof eanProduktZCache === 'function' ? eanProduktZCache(e) : null;
      const q = p && p.mnozstvi && p.mnozstvi.hodnota ? ` · ${fmtP(p.mnozstvi.hodnota)} ${escHtml(p.mnozstvi.jednotka || '')}` : '';
      const n = typeof eanDruhNakupu === 'function' ? eanDruhNakupu(klic, e) : 0;
      const kom = typeof _eanKomunita !== 'undefined' && _eanKomunita[klic] ? (+_eanKomunita[klic][e] || 0) : 0;   // v13.25
      h += `<div style="font-size:.64rem;color:#a8aec8;padding:4px 6px;line-height:1.5">kód ${e}${q} · koupeno ${n}×${kom ? ' · komunita potvrdila ' + kom + '×' : ''}${p && p.znacka ? ' · ' + escHtml(p.znacka) : ''}
        <button onclick="rpDruhOdeber(${i},'${e}')" style="background:none;border:none;color:var(--expense);cursor:pointer;font-size:.66rem;padding:0 0 0 6px">✕ Odebrat ze zkratky</button></div>`;
    }
  });
  h += `<div style="display:flex;gap:4px;margin-top:3px">
    <button onclick="eanSkenuj(${i},true)" style="${btn};background:var(--surface2);border:1px solid var(--border)">📷 Jiný</button>
    <button onclick="rpDruhNevim(${i})" style="${btn};background:${vybrany ? 'var(--surface2)' : '#fbbf2422'};border:1px solid var(--border);color:#a8aec8">Nevím</button></div></div>`;
  return h;
}
function rpDruhVyber(i, e) {
  const r = window._editReceipt, it = r && r.items && r.items[i]; if (!it) return;
  const klic = _rpDruhKlicVse(it);   // v12.79: i sloučené varianty názvu obchodu
  it.ean = String(e); it.eanNazev = _rpDruhNazev(String(e), eanDruhy(klic)).slice(0, 100);
  //  v13.25: vědomá volba = potvrzení druhu (nabídl-li ho komunita, uloží se i k tvým druhům)
  if (typeof eanDruhPridej === 'function') eanDruhPridej(klic, it.ean, it.eanNazev);
  if (typeof eanHlasDruhu === 'function') eanHlasDruhu(klic, it.ean, r.store || '', it.name);
  if (typeof eanGramazZKarty === 'function') eanGramazZKarty(it);
  rpRender();
}
function rpDruhNevim(i) {
  const r = window._editReceipt, it = r && r.items && r.items[i]; if (!it) return;
  delete it.ean; delete it.eanNazev; rpRender();
}
function rpDruhRozbal(i, e) {
  const k = i + '|' + e; window._rpDruhOtevren = window._rpDruhOtevren === k ? null : k; rpRender();
}
async function rpDruhOdeber(i, e) {
  const r = window._editReceipt, it = r && r.items && r.items[i]; if (!it) return;
  const klic = _rpDruhKlicVse(it); const nazev = _rpDruhNazev(e, eanDruhy(klic));   // v12.79
  if (typeof confirm === 'function' && !confirm(`Odebrat „${nazev}“ ze zkratky „${it.name}“?\n\nKód zmizí i z tvých účtenek s touto zkratkou a aplikace ho k ní už sama nenabídne.`)) return;
  const zbylo = eanDruhOdeber(klic, e);
  //  rozpracovaná účtenka je kopie – i v ní kód pryč
  (r.items || []).forEach(x => { if (x && String(x.ean || '') === String(e) && eanAliasKlic(r.store || '', x.name || '') === klic) { delete x.ean; delete x.eanNazev; } });
  window._rpDruhOtevren = null;
  const al = typeof _eanAliasy !== 'undefined' && _eanAliasy ? _eanAliasy[klic] : null;
  try {
    //  v13.25: každý druh má svůj hlas → odebraný ho ztrácí vždy, nejen když byl první
    if (typeof eanHlasOdeber === 'function') await eanHlasOdeber(klic, e);
    if (zbylo === 1) {
      //  zbyl jeden druh → zkratka se vrací k automatice: tvé spojení a hlas komunity na zbylý kód
      const zb = eanDruhyKody(klic)[0];
      (r.items || []).forEach(x => { if (x && !x.ean && eanAliasKlic(r.store || '', x.name || '') === klic) { x.ean = zb; x.eanNazev = _rpDruhNazev(zb, eanDruhy(klic)).slice(0, 100); } });
      if (typeof eanDotaz === 'function') await eanDotaz({ ean: zb, potvrdit: true, klic, obchod: r.store || '', raw: it.name || '' });
      if (typeof _eanAliasy !== 'undefined' && _eanAliasy) _eanAliasy[klic] = { ean: zb, kdy: Date.now() };
    } else if (al && String(al.ean) === String(e)) {
      delete _eanAliasy[klic];
    }
  } catch (err) { if(typeof ffChyba==='function')ffChyba(err,'receipts:rpDruhOdeber'); /* offline – odmítnutí platí lokálně, komunita se srovná příště */ }
  if (typeof save === 'function') save();
  rpRender();
  if (typeof showToast === 'function') showToast(zbylo === 1 ? '✕ Odebráno – zkratka vede zase k jednomu výrobku a doplní se sama' : '✕ Odebráno ze zkratky');
}
Object.assign(window, { rpDruhyHTML, rpDruhyPodRadkem, rpDruhVyber, rpDruhNevim, rpDruhRozbal, rpDruhOdeber });

let _rpKodNacitam = false;
const _rpKodZkuseno = new Set();
function rpKodNazvyNacti(r) {
  if (_rpKodNacitam || typeof eanNactiVse !== 'function' || typeof eanProduktZCache !== 'function') return;
  const kody = ((r && r.items) || []).filter(it => it && it.ean && !it.eanNazev).map(it => String(it.ean));
  //  v11.94: i druhy zkratek (výběr ukazuje plné názvy)
  if (typeof eanDruhyKody === 'function' && typeof eanAliasKlic === 'function') ((r && r.items) || []).forEach(it => { if (it && it.name) eanDruhyKody(eanAliasKlic(r.store || '', it.name)).forEach(e => kody.push(e)); });
  const chybi = [...new Set(kody.filter(e => !eanProduktZCache(e) && !_rpKodZkuseno.has(e)))];
  if (!chybi.length) return;
  chybi.forEach(e => _rpKodZkuseno.add(e));
  _rpKodNacitam = true;
  eanNactiVse(chybi).then(() => {
    _rpKodNacitam = false;
    if (window._editReceipt === r) rpRender();   // jednou: podruhé už nic nechybí (kódy jsou ve _rpKodZkuseno)
  }).catch(() => { _rpKodNacitam = false; });
}

// ══════════════════════════════════════════════════════
//  S27 (v11.93, bod F): RUČNÍ ÚČTENKA SKENEM
//  cesta: Analýza účtenek → ✍️ Zapsat účtenku ručně → 📷 Přidat skenem
//  Naskenuješ kód → vznikne položka s názvem výrobku (cenu dopíšeš – Milan: bez automatické ceny).
//  Použije se prázdná položka, jinak se přidá nová. Kategorie se odhadne podle názvu a kódu.
//  Spojení „obchod + zkratka“ se tu nezakládá (zkratka z účtenky neexistuje).
// ══════════════════════════════════════════════════════
function rpPridatSkenem() {
  const r = window._editReceipt; if (!r || typeof eanSkenujPolozku !== 'function') return;
  if (!Array.isArray(r.items)) r.items = [];
  let i = r.items.findIndex(it => it && !String(it.name || '').trim() && !it.ean && !(parseFloat(it.price) || 0));
  if (i < 0) {
    r.items.push(rpNovaPolozka(r));   // v13.20
    i = r.items.length - 1;
  }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  rpRender();
  eanSkenujPolozku({ raw: '', obchod: r.store || '', ean: '', i, hotovo: (ean, p) => rpPoSkenu(i, ean, p) });
}
function rpPoSkenu(i, ean, p) {
  const r = window._editReceipt; const it = r && r.items && r.items[i]; if (!it) return;
  if (!String(it.name || '').trim()) {
    const n = it.eanNazev || (p && typeof eanNazevVyrobku === 'function' ? eanNazevVyrobku(p, ean) : '') || ('Kód ' + ean);
    it.name = String(n).slice(0, 80);
    const nk = typeof rpNakupCat === 'function' ? rpNakupCat() : null;
    if ((!it.itemCatId || (nk && it.itemCatId === nk.id)) && typeof rpPriradOdhad === 'function' && typeof guessItemCatId === 'function')
      rpPriradOdhad(it, guessItemCatId(it.name, null, ean));
  }
  rpRender(); rpUpdateTotal();
  setTimeout(() => { const e = document.getElementById('rp_price_' + i); if (e && e.focus) { e.focus(); if (e.select) e.select(); } }, 80);
}
Object.assign(window, { rpKodSedi, rpKodNazev, rpKodRadekHTML, rpPridatSkenem, rpPoSkenu });

function rpAutoAssignCategories() {
  const r = window._editReceipt; if(!r?.items) return;
  r.items.forEach(it => {
    if(!it.itemCatId) { // nepřepisuj ruční přiřazení
      rpPriradOdhad(it, guessItemCatId(it.name, null, it.ean));
    }
  });
}

//  S26 (v11.66): pole Balení v editoru. Prázdné = zpět na automatiku (obal / zkratka),
//  samotné číslo převezme jednotku z automatiky (jinak g).
function rpBaleniZmen(i, txt) {
  const r = window._editReceipt; const it = r && r.items && r.items[i]; if (!it) return;
  const t = String(txt || '').trim();
  if (!t) {
    if (it.baleniZdroj === 'rucne') { delete it.baleniZdroj; const z = gramazZTextu(it.name || ''); if (z) it.baleni = z; else delete it.baleni; }
  } else {
    let b = /^\d+(?:[.,]\d+)?$/.test(t) ? null : gramazZTextu(t);
    if (!b && /^\d+(?:[.,]\d+)?$/.test(t)) { const auto = (delete it.baleniZdroj, gramazPolozky(it)); b = { m: parseFloat(t.replace(',', '.')), j: auto && auto.j !== 'x' ? auto.j : 'g' }; }
    if (!b || !(b.m > 0)) { if (typeof showToast === 'function') showToast('Napiš balení s jednotkou, např. 500 g, 1,5 l nebo 6x0,5 l'); rpRender(); return; }
    it.baleni = b; it.baleniZdroj = 'rucne';
  }
  rpRender();
}
window.rpBaleniZmen = rpBaleniZmen;

//  v11.97 (FIX-487): překreslení, které se kvůli psaní v poli odložilo, dohnat, až fokus opustí
//  pole editoru (klávesnice „Hotovo“, klepnutí jinam). Při klepnutí počkat na puštění prstu, ať se
//  tlačítko nevymění pod prstem dřív, než se klepnutí zpracuje.
let _rpPrstDole = false;
function _rpPrekreslitPozdeji() {
  window._rpCekaPrekresleni = true;
  if (window._rpHlidaFokus || typeof document === 'undefined' || !document.addEventListener) return;
  window._rpHlidaFokus = true;
  document.addEventListener('pointerdown', () => { _rpPrstDole = true; }, true);
  document.addEventListener('pointerup', () => { _rpPrstDole = false; if (window._rpCekaPrekresleni) setTimeout(_rpDohnatPrekresleni, 0); }, true);
  document.addEventListener('pointercancel', () => { _rpPrstDole = false; }, true);
  document.addEventListener('focusout', e => {
    if (!window._rpCekaPrekresleni || !e.target || !e.target.closest || !e.target.closest('#rp_items')) return;
    setTimeout(_rpDohnatPrekresleni, 0);
  }, true);
}
function _rpDohnatPrekresleni() {
  if (!window._rpCekaPrekresleni || _rpPrstDole) return;
  const a = document.activeElement;
  if (a && a !== document.body && a.closest && a.closest('#rp_items')) return;   // pořád v editoru → později
  rpRender();
}

//  ══════════════════════════════════════════════════════
//  v12.42 (S28, TODO-374): NOVÝ EDITOR ÚČTENKY – obsluha karty položky, výběru a celého nákupu.
//  Data položky: it.nazev (tvůj název; prázdné = návrh AI it.nazevAI), it.name (doslova z účtenky – páruje se
//  podle něj), it.discount (sleva v Kč; lineTotal = cena × počet − sleva), it.tagy [] (modré tagy položky),
//  it.poznamka. Celý nákup: r.tagy [] a r.poznamka → transakce tagyNakup / poznamkaNakup.
//  ══════════════════════════════════════════════════════
const RP_DRUH_NAPOVEDA = 'Druh zboží – co to je, obecně (Čokoláda, Pečivo, Benzín). Podle druhu se porovnávají ceny mezi obchody a počítá tvoje inflace. Modrý #tag je jen tvoje třídění (proč nebo pro koho).';
function _rpUvolni() { const a = document.activeElement; if (a && a.blur && a.closest && a.closest('#receiptEditForm')) a.blur(); }   // jinak by překreslení čekalo na odchod z pole
function _rpIt(i) { const r = rpEditor(); return r && r.items ? r.items[i] : null; }
function _rpTagy(v) { return typeof parseTags === 'function' ? parseTags(String(v || '')) : String(v || '').split(/[\s,]+/).map(t => t.replace(/^#+/, '').trim().toLowerCase()).filter(t => t && t.length <= 30); }
//  v12.43 (S29, návrh D1/D2): částka položky vždy na dvě desetinná místa a s „Kč“ (Milan: „u částky 35 a 29
//  chybí Kč, nevěděl jsem, co to je za číslo“) a sleva v procentech = sleva ÷ cena před slevou.
function rpKc(x) { return new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(parseFloat(x) || 0) + '\u00a0Kč'; }
function rpSlevaPct(zaplaceno, sleva) {
  const d = parseFloat(sleva) || 0, plna = (parseFloat(zaplaceno) || 0) + d;
  return d > 0 && plna > 0 ? Math.round(d / plna * 100) : 0;
}
function rpItemNazev(i, v) {
  const it = _rpIt(i); if (!it) return;
  _rpUvolni();
  v = String(v || '').trim().slice(0, 120);
  //  v12.70: RUČNÍ účtenka – co napíšeš do názvu, je zároveň „text z účtenky“ (podle něj se položka příště
  //  pozná, má kategorii z paměti a počítá se ve statistikách). Dřív zůstal prázdný a položka byla „bez názvu“.
  const _r = typeof rpEditor === 'function' ? rpEditor() : null;
  if (_r && _r.rucne && v && !String(it.name || '').trim()) {
    it.name = v; delete it.nazev;
    const _nk = typeof rpNakupCat === 'function' ? rpNakupCat() : null;   // jen výchozí Nákup – tvoji volbu (i „všem položkám“) nepřepisuje
    if (!it._rucne && !it._hromadne && (!it.itemCatId || (_nk && it.itemCatId === _nk.id)) && typeof guessItemCatId === 'function') rpPriradOdhad(it, guessItemCatId(v, null, it.ean));
    //  v13.20: nová položka s „Kategorií všem položkám“ – přednost má jen 🧠 tvoje dřívější volba pro tenhle výrobek
    else if (it._hromNova && typeof guessItemCatId === 'function') { const g = guessItemCatId(v, null, it.ean);
      if (g && g.fromMemory && g.catId) { const jina = g.catId !== it.itemCatId; rpPriradOdhad(it, g); if (jina) it.itemSubcat = g.subcat || ''; } }
    rpRender(); return;
  }
  //  v12.43: bez návrhu AI pole ukazuje text z účtenky – stejný text není „tvůj název“
  if (!v || v === (it.nazevAI || '') || (!it.nazevAI && v === String(it.name || '').trim())) delete it.nazev; else it.nazev = v;
  rpRender();
}
function rpItemNazevAI(i) { const it = _rpIt(i); if (!it) return; delete it.nazev; rpRender(); }
function rpSlevaOtevri(i) {
  const it = _rpIt(i); if (!it) return; it._slevaOtevrena = true; rpRender();
  setTimeout(() => { const e = document.getElementById('rp_disc_' + i); if (e) e.focus(); }, 30);
}
function rpItemSleva(i, v) {
  const it = _rpIt(i); if (!it) return;
  const stara = parseFloat(it.discount) || 0;
  let d = Math.abs(parseFloat(String(v || '').replace(',', '.')) || 0);
  const zaklad = Math.round((lineAmt(it) + stara) * 100) / 100;   // cena před slevou
  if (d > Math.abs(zaklad)) d = Math.abs(zaklad);
  d = Math.round(d * 100) / 100;
  if (d > 0) it.discount = d; else { delete it.discount; delete it._slevaOtevrena; }
  it.lineTotal = Math.round((zaklad - d) * 100) / 100;
  rpUpdateTotal(); rpRender();
}
function rpItemPanel(i) {
  const p = window._rpPanely || (window._rpPanely = new Set());
  if (p.has(i)) p.delete(i); else p.add(i);
  rpRender();
  if (p.has(i)) setTimeout(() => { const e = document.getElementById('rp_itag_' + i); if (e) e.focus(); }, 30);
}
function rpItemTagPridej(i, v) {
  const it = _rpIt(i); if (!it) return;
  _rpUvolni();
  const nove = _rpTagy(v); if (!nove.length) return;
  it.tagy = [...new Set([...(Array.isArray(it.tagy) ? it.tagy : []), ...nove])];
  (window._rpPanely || (window._rpPanely = new Set())).add(i);
  rpRender();
}
function rpItemTagOdeber(i, k) {
  const it = _rpIt(i); if (!it || !Array.isArray(it.tagy)) return;
  it.tagy.splice(k, 1); if (!it.tagy.length) delete it.tagy;
  rpRender();
}
function rpItemPozn(i, v) {
  const it = _rpIt(i); if (!it) return;
  v = String(v || '').trim().slice(0, 300);
  if (v) it.poznamka = v; else delete it.poznamka;
}
//  Režim „Vybrat“: zaškrtnout víc položek a přidat jim jeden modrý tag nebo poznámku najednou (návrh C2).
function rpVyberPrepni() {
  window._rpVyber = window._rpVyber ? null : new Set();
  const b = document.getElementById('rp_vyber_btn'); if (b) b.textContent = window._rpVyber ? '✓ Hotovo' : '☑ Vybrat';
  rpRender();
}
function rpVyberPolozku(i, on) { if (!window._rpVyber) return; if (on) window._rpVyber.add(i); else window._rpVyber.delete(i); rpRender(); }
function rpVyberVse() {
  const r = rpEditor(); if (!r || !window._rpVyber) return;
  if (window._rpVyber.size === r.items.length) window._rpVyber.clear(); else r.items.forEach((x, i) => window._rpVyber.add(i));
  rpRender();
}
function rpVyberPouzij() {
  const r = rpEditor(); const v = window._rpVyber; if (!r || !v || !v.size) return;
  const tagy = _rpTagy(document.getElementById('rp_vtag')?.value);
  const pozn = String(document.getElementById('rp_vpozn')?.value || '').trim().slice(0, 300);
  if (!tagy.length && !pozn) { if (typeof showToast === 'function') showToast('Napiš modrý tag nebo poznámku'); return; }
  const n = v.size;
  v.forEach(i => { const it = r.items[i]; if (!it) return;
    if (tagy.length) it.tagy = [...new Set([...(Array.isArray(it.tagy) ? it.tagy : []), ...tagy])];
    if (pozn) it.poznamka = pozn; });
  window._rpVyber = null;
  const b = document.getElementById('rp_vyber_btn'); if (b) b.textContent = '☑ Vybrat';
  rpRender();
  if (typeof showToast === 'function') showToast(`✓ Přidáno k ${n} ${n === 1 ? 'položce' : 'položkám'}`);
}
//  Celý nákup (návrh C4): modré tagy a poznámka platí pro celou účtenku.
function rpNakupTag(v) { const r = rpEditor(); if (!r) return; _rpUvolni(); const nove = _rpTagy(v); if (!nove.length) return;
  r.tagy = [...new Set([...(Array.isArray(r.tagy) ? r.tagy : []), ...nove])]; rpRender(); }
function rpNakupTagOdeber(k) { const r = rpEditor(); if (!r || !Array.isArray(r.tagy)) return; r.tagy.splice(k, 1); if (!r.tagy.length) delete r.tagy; rpRender(); }
function rpNakupPozn(v) { const r = rpEditor(); if (!r) return; v = String(v || '').trim().slice(0, 500); if (v) r.poznamka = v; else delete r.poznamka; }
//  Kam se účtenka zapíše: stejné skupiny jako rcptRozdelTx (kategorie + podkategorie položky).
function rpKamSkupiny(r, D) {
  D = D || getData(); const m = new Map();
  (r.items || []).forEach(it => { const k = (it.itemCatId || '') + '|' + (it.itemSubcat || '');
    const o = m.get(k) || { catId: it.itemCatId || '', sub: it.itemSubcat || '', kc: 0, n: 0 }; o.kc += lineAmt(it); o.n++; m.set(k, o); });
  return [...m.values()].map(o => { const c = (D.categories || []).find(x => x.id === o.catId);
    return { ...o, kc: Math.round(o.kc * 100) / 100, nazev: (c ? c.name : 'Nákup') + (o.sub ? ' › ' + o.sub : ''), barva: (c && c.color) || '#6b7280', ikona: (c && c.icon) || '📦' }; })
    .sort((a, b) => b.kc - a.kc);
}
function rpKamHTML(r, D) {
  D = D || getData();
  const sk = rpKamSkupiny(r, D);
  const w = (S.wallets || []).find(x => x.id === r.wallet);
  const sl = typeof receiptSavings === 'function' ? receiptSavings(r) : 0;
  const tagyPol = {};
  (r.items || []).forEach(it => (Array.isArray(it.tagy) ? it.tagy : []).forEach(t => { tagyPol[t] = (tagyPol[t] || 0) + lineAmt(it); }));
  return `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="font-size:.8rem">Transakce${w ? ' · ' + escHtml(w.name) : ''}</span>
      <b style="color:var(--expense);font-size:.88rem;white-space:nowrap">−${fmtP(r.total || 0)} Kč</b></div>
    ${sk.length > 1 ? `<div style="font-size:.72rem;color:#a8aec8">rozdělená na ${sk.length} ${sk.length < 5 ? 'části' : 'částí'} podle kategorií položek:</div>` : ''}
    ${sk.map(o => `<div style="display:flex;align-items:center;gap:8px;font-size:.8rem"><span style="width:4px;height:20px;border-radius:2px;background:${o.barva};flex-shrink:0"></span>
      <span style="flex:1;min-width:0">${o.ikona} ${escHtml(o.nazev)} <span style="color:#8b93ad;font-size:.7rem">· ${o.n} pol.</span></span><b style="white-space:nowrap">${fmtP(o.kc)}</b></div>`).join('')}
    ${sk.length > 1 ? '<div style="font-size:.7rem;color:#8b93ad;line-height:1.45">Statistiky, rozpočty a reporty počítají každou část ve své kategorii. Peněženka odečte celou částku jednou.</div>' : ''}
    ${Object.keys(tagyPol).length ? Object.entries(tagyPol).map(([t, kc]) => `<div style="display:flex;justify-content:space-between;font-size:.76rem;color:#93c5fd"><span>#${escHtml(t)} v Tagy</span><span>${fmtP(kc)} Kč</span></div>`).join('') : ''}
    ${(Array.isArray(r.tagy) ? r.tagy : []).map(t => `<div style="display:flex;justify-content:space-between;font-size:.76rem;color:#93c5fd"><span>#${escHtml(t)} v Tagy (celý nákup)</span><span>${fmtP(r.total || 0)} Kč</span></div>`).join('')}
    ${sl > 0 ? `<div style="display:flex;justify-content:space-between;font-size:.76rem;color:var(--income);border-top:1px solid var(--border);padding-top:5px"><span>ušetřeno na slevách</span><span>${fmtP(sl)} Kč</span></div>` : ''}`;
}
function rpNakupHTML(r, D) {
  const nadpis = t => `<div style="font-size:.68rem;font-weight:700;color:#a8aec8;letter-spacing:.05em;margin:12px 0 6px">${t}</div>`;
  const pol = (r.items || []).map((it, i) => ({ it, i })).filter(({ it }) => (Array.isArray(it.tagy) && it.tagy.length) || it.poznamka);
  const v = window._rpVyber;
  let h = '';
  if (pol.length) {
    h += nadpis('TAGY A POZNÁMKY U POLOŽEK') + `<div style="display:flex;flex-direction:column;gap:5px;background:var(--surface2);border-radius:10px;padding:8px 10px">` +
      pol.map(({ it }) => `<div style="font-size:.76rem;line-height:1.4"><b style="color:var(--text)">${escHtml(it.nazev || it.nazevAI || it.name || '')}</b>
        ${(Array.isArray(it.tagy) ? it.tagy : []).map(t => `<span style="color:#93c5fd"> #${escHtml(t)}</span>`).join('')}${it.poznamka ? `<span style="color:#c9cede"> · 📝 ${escHtml(it.poznamka)}</span>` : ''}</div>`).join('') + '</div>';
  }
  h += `<div style="border-top:1px solid var(--border);margin-top:12px;padding-top:4px">` + nadpis('CELÝ NÁKUP · MODRÉ TAGY') +
    `<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:6px 8px">
      ${(Array.isArray(r.tagy) ? r.tagy : []).map((t, k) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:.76rem;padding:3px 4px 3px 9px;border-radius:12px;background:rgba(96,165,250,.16);border:1px solid #60a5fa;color:#93c5fd">#${escHtml(t)}<button onclick="rpNakupTagOdeber(${k})" aria-label="Odebrat tag" style="background:none;border:none;color:#93c5fd;cursor:pointer;font-size:.8rem;padding:0 3px">✕</button></span>`).join('')}
      <input id="rp_ntag" placeholder="+ tag celého nákupu (např. chalupa)" aria-label="Modrý tag celého nákupu" onchange="rpNakupTag(this.value)"
        style="flex:1;min-width:120px;background:transparent;border:none;color:var(--text);font-size:.8rem;padding:5px 2px" autocomplete="off">
    </div>` + nadpis('POZNÁMKA K CELÉMU NÁKUPU') +
    `<textarea id="rp_npozn" rows="2" aria-label="Poznámka k celému nákupu" placeholder="např. nákup na oslavu" onchange="rpNakupPozn(this.value)"
      style="width:100%;box-sizing:border-box;background:var(--surface2);border:1px solid var(--border);border-radius:10px;color:var(--text);font:inherit;font-size:.84rem;padding:8px 10px;resize:vertical">${escHtml(r.poznamka || '')}</textarea>` +
    nadpis('KAM SE ÚČTENKA ZAPÍŠE') + `<div id="rp_kam" style="display:flex;flex-direction:column;gap:6px;background:var(--surface2);border-radius:10px;padding:10px 12px">${rpKamHTML(r, D)}</div></div>`;
  if (v) {
    h += `<div id="rp_vyber_panel" style="position:sticky;bottom:0;z-index:5;margin-top:12px;background:var(--surface);border:1px solid #60a5fa;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 -8px 24px rgba(0,0,0,.4)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:.84rem">Pro ${v.size} ${v.size === 1 ? 'vybranou položku' : v.size >= 2 && v.size <= 4 ? 'vybrané položky' : 'vybraných položek'}</b>
        <button class="btn btn-ghost btn-sm" onclick="rpVyberVse()" style="font-size:.72rem">${v.size === (r.items || []).length ? 'Zrušit výběr' : 'Vybrat vše'}</button></div>
      <input id="rp_vtag" placeholder="Modrý tag, např. mamka" aria-label="Modrý tag pro vybrané položky" style="background:var(--surface2);border:1px solid var(--border);border-radius:9px;color:#93c5fd;font-size:.84rem;padding:8px 10px" autocomplete="off">
      <input id="rp_vpozn" placeholder="📝 Poznámka k vybraným" aria-label="Poznámka k vybraným položkám" style="background:var(--surface2);border:1px solid var(--border);border-radius:9px;color:var(--text);font-size:.84rem;padding:8px 10px" autocomplete="off">
      <div style="display:flex;gap:8px"><button class="btn btn-accent" style="flex:1" ${v.size ? '' : 'disabled'} onclick="rpVyberPouzij()">Přidat k ${v.size} ${v.size === 1 ? 'položce' : 'položkám'}</button>
        <button class="btn btn-ghost" onclick="rpVyberPrepni()">Zrušit</button></div>
    </div>`;
  }
  return h;
}
Object.assign(window, { rpItemNazev, rpItemNazevAI, rpSlevaOtevri, rpItemSleva, rpItemPanel, rpItemTagPridej, rpItemTagOdeber, rpItemPozn,
  rpVyberPrepni, rpVyberPolozku, rpVyberVse, rpVyberPouzij, rpNakupTag, rpNakupTagOdeber, rpNakupPozn, rpKamSkupiny, rpKamHTML, rpNakupHTML });

//  v12.85 (Výživa fáze 3): ikona tlačítka kódu u položky. ✅ = kód přiřazen, 🥕 = nebalené zboží
//  (pečivo, ovoce, zelenina, vážené z pultu) s živinami z NutriDatabáze, 📷 = vyfoť kód z obalu.
//  Klepnutí vždy otevře focení kódu (i u 🥕 – kdyby to přece jen bylo balené).
function rpKodIkona(it) {
  if (it && it.ean) return { ikona: '✅', bg: '#34d39922', bd: '#34d39966', aria: 'Kód přiřazen',
    title: 'Kód ' + it.ean + (it.eanNazev ? ' · ' + it.eanNazev : '') + ' – klepni pro změnu' };
  //  v13.25 (Milan: „pokud má jeden název víc druhů, místo foťáku zelená fajfka a dole výběr druhu“)
  if (it && _rpDruhKlic(it)) return { ikona: '✅', bg: '#34d39922', bd: '#34d39966', aria: 'Víc druhů – vyber níže', dalsi: true,
    title: 'Tahle zkratka má víc druhů – vyber níže. Klepnutím sem vyfotíš další druh.' };
  let neb = false; try { neb = typeof nutriNebalene === 'function' && nutriNebalene(it); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:rpKodIkona');}
  if (neb) return { ikona: '🥕', bg: 'rgba(251,146,60,.12)', bd: 'rgba(251,146,60,.45)', aria: 'Nebalené – živiny z NutriDatabáze',
    title: 'Nebalené zboží – živiny z NutriDatabáze (ÚZEI), kód není potřeba. Klepni, pokud má výrobek přece jen čárový kód.' };
  const druh = it && typeof nebaleneDruh === 'function' ? nebaleneDruh(it.name) : null;   // v13.31: druh vybraný ručně, živiny k němu zatím nejsou
  if (druh) return { ikona: '🥖', bg: 'rgba(251,146,60,.12)', bd: 'rgba(251,146,60,.45)', aria: 'Nebalené: ' + druh.nazev,
    title: 'Nebalené: ' + druh.nazev + ' (vybral jsi ty). Živiny k tomuto druhu zatím nejsou napojené. Klepni pro změnu.' };
  return { ikona: '📷', bg: 'var(--surface2)', bd: 'var(--border)', aria: 'Vyfotit čárový kód', title: 'Vyfotit čárový kód z obalu' };
}
//  Po dotažení NutriDatabáze / taxonomie obnoví jen ikony (bez překreslení položek – kurzor nezmizí).
function rpKodIkonyObnov() {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r || typeof document === 'undefined') return;
  (r.items || []).forEach((it, i) => { const b = document.getElementById('rp_kod_' + i); if (!b) return; const k = rpKodIkona(it);
    if (b.textContent === k.ikona) return;
    b.textContent = k.ikona; b.title = k.title; b.setAttribute('aria-label', k.aria); b.style.background = k.bg; b.style.border = '1px solid ' + k.bd; });
}

function rpRender() {
  const el = document.getElementById('rp_items'); if(!el) return;
  // FIX: Nepřekreslovat pokud je fokusovaný input (způsobuje blikání a ztrátu hodnoty na mobilu)
  const focused = document.activeElement;
  // FIX: Blokuj re-render jen pro TEXT inputy (zabraňuje ztrátě kurzoru při psaní).
  // SELECT a ostatní prvky NEVYLUČUJ – jinak se nevykreslí subkat po změně kategorie.
  //  v12.42: zaškrtávátko výběru (Vybrat) není textové pole – dřív se výběr kvůli němu nepřekreslil
  const isTextInput = focused && (focused.tagName==='INPUT' && !['number','checkbox','radio','button'].includes(focused.type)) && focused.closest('#rp_items');
  if(isTextInput) { _rpPrekreslitPozdeji(); return; }
  //  v11.97 (FIX-487, Milan: „při úpravě zeleného tagu mi občas uskočí kurzor“): přechod z pole
  //  (Balení, Název) do jiného spustí „change“ ještě PŘED fokusem nového pole – aktivní je chvíli
  //  <body>. Překreslení v tu chvíli zahodilo právě klepnuté pole (tag) → kurzor zmizel a klávesnice
  //  skočila. Proto počkat jeden tik: když se mezitím fokus usadí v textovém poli editoru, překreslí
  //  se až po odchodu z polí (viz _rpPrekreslitPozdeji).
  if ((!focused || focused === document.body) && typeof window !== 'undefined' && window.event && window.event.type === 'change' && !rpRender._tik) {
    setTimeout(() => { rpRender._tik = true; try { const a = document.activeElement;
      if (a && a !== document.body && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.closest && a.closest('#rp_items')) _rpPrekreslitPozdeji(); else rpRender();
    } finally { rpRender._tik = false; } }, 0);
    return;
  }
  window._rpCekaPrekresleni = false;
  const r = rpEditor();   // v11.95 (FIX-486): rozpracovaná účtenka se nesmí ztratit
  if(!r?.items?.length) {
    el.innerHTML = '<div style="font-size:.78rem;color:var(--text2);padding:8px 0">Žádné položky · klikněte Přidat</div>';
    return;
  }

  const D = getData();
  // Sestavení option listu z uživatelských kategorií
  const userCats = (D.categories||[]).filter(c=>(c.type==='expense'||c.type==='both')&&(!c.archived||r.items.some(it=>it.itemCatId===c.id)));   // v13.23: bez archivovaných
  const catOptions = userCats.map(c=>`<option value="${c.id}" data-name="${c.name}">${c.icon} ${c.name}</option>`).join('');
  //  S23: virtuální 📦 Nákup se nabízí JEN když skutečná kategorie Nákup chybí.
  const _nk = rpNakupCat(D);
  const catOptionsAll = (_nk ? '' : `<option value="">📦 Nákup</option>`) + catOptions;
  //  Starší účtenky mají nezařazené položky s prázdným id → převést na skutečný
  //  Nákup, jinak by se dál kreslily jako druhá skupina. Uloží se s účtenkou.
  if(_nk) r.items.forEach(it => { if(!it.itemCatId){ it.itemCatId = _nk.id; it.itemCat = _nk.name; } });

  // Seskup položky dle itemCatId/itemCat pro přehlednost
  const groups = {};
  r.items.forEach((it, i) => {
    const key = it.itemCatId || '__other__';
    const label = it.itemCat || 'Nákup';
    if(!groups[key]) groups[key] = {label, items:[], catId:it.itemCatId||''};
    groups[key].items.push({it, i});
  });

  //  ══════════════════════════════════════════════════════
  //  v12.42 (S28, TODO-374 – NOVÝ EDITOR ÚČTENKY, varianta B, návrh C1–C4 na plátně „Editor účtenky – návrh“).
  //  Milan: „varianta B úprava stávajícího je lepší, protože zachovává známý koncept, k tomu přidáme slevu
  //  z B4 a musí zůstat i názvy – z účtenky a upravené AI (uživatelem) a z EANu (karty)“; „modře otaguju
  //  vybrané položky nebo k nim přidám poznámku, nebo dám poznámku obecnou za celý nákup“; zelený tag
  //  = „Druh“ (potvrdil 8. 11.); tag položky se v Tagy počítá jen částkou položky; poznámka jde najít.
  //  Řádek položky je teď KARTA (pod sebou, bez posouvání do stran – dřív min-width 726 px):
  //    1) Název (it.nazev = tvůj, jinak návrh AI it.nazevAI) + částka (u slevy pod ní přeškrtnutá původní),
  //    2) „z účtenky: “ = it.name – doslova z účtenky, podle něj se páruje (paměť kategorií, kódy, ceny),
  //       proto zůstává zvlášť a jen se v něm opravují překlepy čtení; ▮▮ karta výrobku z kódu,
  //    3) kategorie / podkategorie, 4) ks × cena, balení, „+ sleva“, 5) zelený pruh slevy (jen se slevou),
  //    6) Druh + 📷/✅ kód + ⭐ téma + # modrý tag a poznámka + ✕, 7) modré tagy a poznámka položky.
  //  Id polí (rp_name_, rp_cat_, rp_subcat_, rp_qty_, rp_price_, rp_bal_, rp_tag_) se nemění – posluchače níž.
  //  ══════════════════════════════════════════════════════
  const _vyber = window._rpVyber || null;   // Set indexů v režimu „Vybrat“, jinak null
  const _panely = window._rpPanely || (window._rpPanely = new Set());
  const _esc = x => escHtml(String(x == null ? '' : x));
  const _pole = 'background:var(--surface2);border:1px solid var(--border);border-radius:8px;color:var(--text)';
  let html = '';
  let _poradi = 0;   // v12.43: číslo položky v kroužku (pořadí na obrazovce)
  //  v12.70 (Milan: „Celkem 218,40, ale Nákupy potravin 288,40 – po opravě částky se mezisoučet nepřepočítal“):
  //  mezisoučet skupiny se kreslil jen při překreslení, změna ceny/počtu přepsala Celkem a řádek položky,
  //  ale hlavičku skupiny ne. Hlavička teď nese indexy svých položek a rpUpdateTotal ji přepočítá taky.
  const _rucneNazvy = r.rucne && typeof rcptNazvyNaseptavac === 'function';
  for(const [key, group] of Object.entries(groups)) {
    const cat = userCats.find(c=>c.id===key);
    if(cat) group.label = cat.name;
    const icon = cat?.icon || '📦';
    const color = cat?.color || '#6b7280';
    const catTotal = group.items.reduce((a,{it})=>a+lineAmt(it),0);
    const catSleva = group.items.reduce((a,{it})=>a+(parseFloat(it.discount)||0),0);
    html += `
      <div class="rp-polozky" style="margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:2px solid ${color};margin-bottom:2px">
          <span style="font-size:.95rem">${icon}</span>
          <span style="font-weight:700;font-size:.92rem;flex:1;color:var(--text)">${_esc(group.label)}</span>
          <span class="rp-skup-sleva" data-rp-skup="${group.items.map(x => x.i).join(',')}" style="font-size:.7rem;color:var(--income)${catSleva > 0 ? '' : ';display:none'}">−${fmtP(catSleva)}</span>
          <span class="rp-skup-sum" data-rp-skup="${group.items.map(x => x.i).join(',')}" style="font-size:.8rem;color:var(--expense);font-weight:700">${fmtP(catTotal)} Kč</span>
        </div>`;
    group.items.forEach(({it, i}) => {
      //  S24: 🗺️ = návrh z komunitní mapy. Jen předvyplněno – potvrdit stačí
      //  nechat, změnit = změnit kategorii (tím vznikne vlastní volba).
      const _mp = it._fromMap && it._mapa;
      const fromMem = it._fromMemory ? `<span title="Tvoje volba z dřívějška" style="font-size:.6rem;color:var(--income)">🧠</span>`
        : _mp ? `<span title="${escHtml((it._mapa.zdrojTax==='ty' ? 'Druh jsi vybral ty' : it._mapa.zdrojTax==='nazev' ? 'Podle názvu v taxonomii' : 'Návrh z komunitní Mapy položek') + ': ' + rpTaxRetez(it._mapa) + (it._mapa.konkretni && it._mapa.tax ? ' · ' + it._mapa.konkretni : '') + '. Když nesedí, změň kategorii – zapamatuje se jako tvoje volba.')}" style="font-size:.66rem;color:#60a5fa">${it._mapa.zdrojTax==='nazev'?'🧭':'🗺️'}</span>` : '';
      const vaz = rpVazene(it);
      const disc = parseFloat(it.discount) || 0;
      const kc = lineAmt(it);
      const puvodne = disc > 0 ? Math.round((kc + disc) * 100) / 100 : null;
      const nazev = it.nazev || it.nazevAI || '';
      const nazevUkaz = nazev || it.name || '';   // v12.43: bez názvu se ukáže text z účtenky v plné barvě (dřív šedý placeholder)
      const cislo = ++_poradi;
      const pct = rpSlevaPct(kc, disc);
      const puvod = it.nazev ? `<span style="color:#fbbf24">upraveno tebou</span>${it.nazevAI ? ` · <button onclick="rpItemNazevAI(${i})" style="background:none;border:none;padding:0;color:#a8aec8;font-size:inherit;text-decoration:underline;cursor:pointer">vrátit návrh AI</button>` : ''}`
        : it.nazevAI ? '<span style="color:#a8aec8">navrhla AI · klepni a uprav</span>' : '<span style="color:#a8aec8">název z účtenky · klepni a pojmenuj po svém</span>';
      const kodRadek = (!it.ean && it.nazevAI && !_rpDruhKlic(it)) ? '' : rpKodRadekHTML(it, i);   // výklad AI už je v Názvu
      const tagy = Array.isArray(it.tagy) ? it.tagy : [];
      const maPanel = tagy.length || it.poznamka || _panely.has(i);
      const g = vaz ? null : gramazPolozky(it);
      const balTit = g ? ('Balení ' + (typeof baleniTextCely === 'function' ? baleniTextCely(g) : '') + ' – ' + (GRAMAZ_ZDROJ[g.zdroj] || '') + '. Přepiš, když nesedí (např. 500 g, 1,5 l, 6x0,5 l); prázdné = automaticky.')
                       : 'Balení (gramáž) – např. 500 g, 1,5 l, 6x0,5 l. Bez něj se nespočítá cena za kg ani shrinkflace.';
      const vybrano = _vyber && _vyber.has(i);
      html += `
        <div id="rp_item_${i}" class="rp-karta${vybrano ? ' rp-vybrana' : ''}">
          <div class="rp-k-num">
            ${_vyber ? `<input type="checkbox" id="rp_vyb_${i}" ${vybrano ? 'checked' : ''} onchange="rpVyberPolozku(${i},this.checked)" aria-label="Vybrat položku" style="width:22px;height:22px;accent-color:#60a5fa;flex-shrink:0">` : ''}
            <span class="rp-k-cislo" title="Pořadí položky">${cislo}</span>
          </div>
          <div class="rp-k-nazev">
            <input id="rp_nazev_${i}" value="${_esc(nazevUkaz)}" placeholder="Název položky" aria-label="Název položky"${_rucneNazvy ? ` oninput="ffNasInput(this,'nazvy')" onfocus="ffNasInput(this,'nazvy')" onkeydown="ffNasKlav(event,this)" onblur="ffNasSkryj()"` : ''}
              onchange="rpItemNazev(${i},this.value)" style="background:transparent;border:none;border-bottom:1px dotted #4b5674;border-radius:0;color:#fff;font-weight:700;padding:5px 0;font-size:.92rem;width:100%;box-sizing:border-box"
              autocomplete="off" autocorrect="off" spellcheck="false">
            ${puvod ? `<span style="font-size:.66rem">${puvod}</span>` : ''}
          </div>
          <div class="rp-k-suma">
            <div id="rp_sum_${i}" title="Celkem za položku${disc > 0 ? ' (po slevě ' + fmtP(disc) + ' Kč)' : ''}" style="font-size:.98rem;font-weight:700;white-space:nowrap;color:${kc < 0 ? 'var(--income)' : 'var(--text)'}">${kc < 0 && !rcptJeZaokrouhleni(it) ? '♻️ ' : ''}${rpKc(kc)}</div>
            ${puvodne != null ? `<div style="display:flex;gap:6px;align-items:center;justify-content:flex-end;margin-top:2px"><span id="rp_puv_${i}" title="Cena před slevou" style="font-size:.8rem;color:#a8aec8;text-decoration:line-through;white-space:nowrap">${rpKc(puvodne)}</span><span id="rp_pct_${i}" title="Sleva ÷ cena před slevou" style="font-size:.72rem;font-weight:700;padding:1px 7px;border-radius:9px;background:#14532d;color:#86efac;white-space:nowrap${pct > 0 ? '' : ';display:none'}">−${pct}\u00a0%</span></div>` : ''}
          </div>
          <div class="rp-k-nazvy" style="display:flex;flex-direction:column;gap:3px;background:rgba(0,0,0,.18);border-radius:8px;padding:6px 8px">
            <label style="display:flex;align-items:center;gap:6px;font-size:.7rem;color:#a8aec8">
              <span style="white-space:nowrap">🧾 z účtenky:</span>
              <input id="rp_name_${i}" value="${(it.name||'').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}" placeholder="text řádku z účtenky"
                title="${rpIsGenericName(it.name)?'Obecný název (oddělení, ne výrobek) – do sledování cen se nepočítá.':'Text řádku přesně z účtenky – podle něj aplikace pozná výrobek příště. Oprav jen překlep ve čtení.'}"
                style="flex:1;min-width:0;background:transparent;border:none;border-bottom:1px ${rpIsGenericName(it.name)?'dashed #60a5fa':'dotted #4b5674'};color:var(--text);font-size:.74rem;font-weight:600;letter-spacing:.02em;padding:2px 0"
                autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
            </label>
            ${kodRadek}${rpNahrazenoHTML(it, i)}${rpOcrHTML(r, i)}
          </div>
          <div class="rp-k-kat" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 18px;gap:6px;align-items:center">
            <select id="rp_cat_${i}" aria-label="Kategorie" style="${_pole};border:1.5px solid ${it.itemCatId?color:'var(--border)'};padding:8px 6px;font-size:.78rem;min-width:0">
              ${catOptionsAll.replace(`value="${it.itemCatId||''}"`,`value="${it.itemCatId||''}" selected`)}
            </select>
            <select id="rp_subcat_${i}" aria-label="Podkategorie" style="${_pole};border:1.5px solid ${it.itemCatId?color+'99':'var(--border)'};padding:8px 6px;font-size:.78rem;min-width:0${!it.itemCatId?';opacity:.4':''}">
              ${rpItemSubcatOptions(it.itemCatId||'').replace(`value="${it.itemSubcat||''}"`,`value="${it.itemSubcat||''}" selected`)}
            </select>
            <span style="text-align:center">${fromMem}</span>
          </div>
          <div class="rp-k-mnoz" style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;font-size:.74rem;color:#a8aec8">
            <input id="rp_qty_${i}" type="number" value="${it.qty||1}" min="${vaz ? '0.001' : '1'}" step="${vaz ? 'any' : '1'}" aria-label="Množství"
              style="${_pole};width:64px;padding:7px 8px;font-size:.84rem;text-align:right" inputmode="decimal">
            <span>${vaz ? escHtml(rpVazJed(it)) : 'ks'} ×</span>
            <input id="rp_price_${i}" type="number" value="${vaz ? (kc ? Math.round(kc * 100) / 100 : '') : (parseFloat(it.price) ? it.price : '')}" placeholder="0" step="0.01" aria-label="${vaz ? 'Částka za položku' : 'Cena za kus'}"
              title="${vaz ? 'Částka za položku, jak je na účtence' : 'Cena za kus'}"
              style="${_pole};width:78px;padding:7px 8px;font-size:.84rem;text-align:right" inputmode="decimal">
            <span>Kč${vaz ? ` <span id="rp_pkg_${i}" style="font-size:.66rem;white-space:nowrap">${fmtP(it.price||0)}/${escHtml(rpVazJed(it))}</span>` : ''}</span>
            ${disc > 0 || it._slevaOtevrena ? '' : `<button class="rp-sleva-tel" onclick="rpSlevaOtevri(${i})" title="Přidat slevu k položce" style="background:none;border:1px dashed rgba(74,222,128,.45);border-radius:14px;color:var(--income);font-size:.7rem;padding:4px 9px;cursor:pointer">+ sleva</button>`}
            ${vaz ? '' : `<span style="display:inline-flex;align-items:center;gap:5px;margin-left:auto"><span>balení</span><input id="rp_bal_${i}" type="text" value="${g ? escHtml(baleniText(g)) : ''}" placeholder="g / ml" title="${escHtml(balTit)}" aria-label="Balení"
              style="${_pole};width:66px;padding:7px 4px;font-size:.76rem;text-align:center" autocomplete="off" inputmode="text"></span>`}
          </div>
          ${disc > 0 || it._slevaOtevrena ? '' : `<div class="rp-k-sleva rp-sleva-pc"><button onclick="rpSlevaOtevri(${i})" title="Přidat slevu k položce" style="background:none;border:1px dashed rgba(74,222,128,.45);border-radius:14px;color:var(--income);font-size:.7rem;padding:4px 9px;cursor:pointer">+ sleva</button></div>`}
          ${disc > 0 || it._slevaOtevrena ? `<div class="rp-k-sleva" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:.76rem;color:var(--income);background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3);border-radius:9px;padding:5px 8px">
            <span>🏷️</span><label for="rp_disc_${i}">Sleva</label>
            <input id="rp_disc_${i}" type="number" min="0" step="0.01" value="${disc > 0 ? disc : ''}" placeholder="0" inputmode="decimal" onchange="rpItemSleva(${i},this.value)"
              style="background:var(--surface2);border:1px solid rgba(74,222,128,.35);border-radius:7px;color:var(--income);width:74px;padding:5px 8px;font-size:.84rem;text-align:right">
            <span>Kč</span><span style="flex:1"></span>
            <span style="color:#a8aec8;white-space:nowrap">ušetřeno <b id="rp_uset_${i}" style="color:var(--text)">${rpKc(disc)}</b></span>
          </div>` : ''}
          <div class="rp-k-dolni">
            <label class="rp-k-druh" title="${escHtml(RP_DRUH_NAPOVEDA)}" style="display:flex;align-items:center;gap:6px;background:var(--surface2);border:1px solid rgba(74,222,128,.35);border-radius:8px;padding:0 0 0 9px">
              <span style="font-size:.7rem;font-weight:700;color:var(--income);white-space:nowrap">Druh</span>
              <input id="rp_tag_${i}" type="text" value="${escHtml(it.tag||'')}" placeholder="např. Čokoláda" aria-label="Druh zboží" autocomplete="off"
                oninput="ffNasInput(this,'druhy')" onfocus="ffNasInput(this,'druhy')" onkeydown="ffNasKlav(event,this)" onblur="ffNasSkryj()" style="flex:1;min-width:0;width:100%;background:transparent;border:none;color:var(--income);font-size:.86rem;font-style:italic;padding:8px 6px 8px 0">
            </label>
            <div class="rp-k-akce">
            ${/* S24 (TODO-308): čárový kód z obalu → co to doopravdy je + spojení mezi obchody */''}
            ${(()=>{ const k = rpKodIkona(it);   /* v12.85: 🥕 u nebalených s hodnotami z NutriDatabáze */
              return `<button id="rp_kod_${i}" onclick="eanSkenuj(${i}${k.dalsi ? ',true' : ''})" title="${escHtml(k.title)}" aria-label="${escHtml(k.aria)}"
              style="background:${k.bg};border:1px solid ${k.bd};border-radius:8px;cursor:pointer;font-size:.86rem;width:34px;height:36px;flex-shrink:0;color:var(--text)">${k.ikona}</button>`; })()}
            ${typeof rpTemaTlacitko === 'function' ? rpTemaTlacitko(it, i) : ''}${/* S28 (v12.20): ⭐ sledované téma */''}
            <button onclick="rpItemPanel(${i})" title="Modrý tag a poznámka k položce" aria-label="Modrý tag a poznámka k položce"
              style="background:${maPanel?'rgba(96,165,250,.18)':'var(--surface2)'};border:1px solid ${maPanel?'#60a5fa':'var(--border)'};border-radius:8px;cursor:pointer;color:#93c5fd;font-weight:800;font-size:.95rem;width:34px;height:36px;flex-shrink:0">#</button>
            <button onclick="rpRemoveItem(${i})" aria-label="Odebrat položku" style="background:none;border:none;color:var(--expense);cursor:pointer;font-size:1rem;width:26px;height:36px;flex-shrink:0">✕</button>
            </div>
          </div>
          ${maPanel ? `<div class="rp-k-panel" style="display:flex;flex-direction:column;gap:6px;border-left:3px solid #60a5fa;padding:2px 0 2px 9px">
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
              ${tagy.map((t, k) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:.74rem;padding:3px 4px 3px 9px;border-radius:12px;background:rgba(96,165,250,.16);border:1px solid #60a5fa;color:#93c5fd">#${_esc(t)}<button onclick="rpItemTagOdeber(${i},${k})" aria-label="Odebrat tag" style="background:none;border:none;color:#93c5fd;cursor:pointer;font-size:.8rem;padding:0 3px">✕</button></span>`).join('')}
              <input id="rp_itag_${i}" placeholder="+ modrý tag" aria-label="Přidat modrý tag k položce" onchange="rpItemTagPridej(${i},this.value)"
                style="background:transparent;border:1px dashed #4b5674;border-radius:12px;color:#93c5fd;font-size:.76rem;padding:4px 9px;width:110px" autocomplete="off">
            </div>
            <input id="rp_ipozn_${i}" value="${_esc(it.poznamka || '')}" placeholder="📝 Poznámka k položce" aria-label="Poznámka k položce" onchange="rpItemPozn(${i},this.value)"
              style="${_pole};padding:7px 9px;font-size:.8rem" autocomplete="off">
          </div>` : ''}
        </div>${rpDruhyPodRadkem(it, i)}${typeof rpTemaPodRadkem === 'function' ? rpTemaPodRadkem(it, i) : ''}`;
    });
    html += '</div>';
  }
  //  S24 (v11.09): skenování kódu bylo „zapadlé" – bez vysvětlení nikdo netušil,
  //  k čemu 📷 u položky je. Tip se ukazuje, dokud ho uživatel nezavře.
  let _eanTip = '';
  try { if(!localStorage.getItem('ff_eanTipSkryt') && !r.items.some(x=>x.ean)) _eanTip =
    '<div style="display:flex;gap:8px;align-items:flex-start;background:#60a5fa14;border:1px solid #60a5fa44;border-radius:9px;padding:8px 10px;margin-bottom:8px;font-size:.74rem;line-height:1.45;color:var(--text);max-width:600px">'
    + '<span>📷</span><span style="flex:1"><b>Tip:</b> klepni na 📷 u položky a vyfoť čárový kód z obalu. Aplikace zjistí přesný název, značku, složení a Nutri-Score a pozná stejný výrobek i v jiných obchodech.</span>'
    + '<button onclick="try{localStorage.setItem(\'ff_eanTipSkryt\',\'1\')}catch(e){};this.parentNode.remove()" style="background:none;border:1px solid var(--border);border-radius:6px;color:#a8aec8;font-size:.68rem;padding:2px 7px;cursor:pointer">Rozumím</button></div>'; } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:rpRender');}
  _eanTip = rpOcrVarovaniHTML(r) + _eanTip;   // v13.32: špatně čitelná účtenka
  el.innerHTML = _eanTip + html + rpNakupHTML(r, D);   // v12.42: bez min-width – karta se vejde na šířku telefonu
  //  S27 (v11.93): názvy výrobků k položkám s kódem, které ještě nejsou načtené → načíst a překreslit
  rpKodNazvyNacti(r);

  // Event listenery
  r.items.forEach((it, i) => {
    const nameEl  = document.getElementById('rp_name_'+i);
    const catEl   = document.getElementById('rp_cat_'+i);
    const qtyEl   = document.getElementById('rp_qty_'+i);
    const priceEl = document.getElementById('rp_price_'+i);
    const balEl   = document.getElementById('rp_bal_'+i);
    if(balEl) balEl.addEventListener('change', () => rpBaleniZmen(i, balEl.value));   // S26 (v11.66)

    if(nameEl) {
      nameEl.addEventListener('input',  () => { r.items[i].name = nameEl.value; });
      nameEl.addEventListener('change', () => {
        r.items[i].name = nameEl.value;
        // Auto-přiřaď kategorii pokud položka nemá přiřazenou
        if(!r.items[i].itemCatId) {
          rpPriradOdhad(r.items[i], guessItemCatId(nameEl.value));
          rpRender();
        }
      });
    }
    // Tag listener
    const tagEl = document.getElementById('rp_tag_'+i);
    if(tagEl) {
      tagEl.addEventListener('change', () => {
        r.items[i].tag = tagEl.value.trim();
        // Ulož tag mapování do community Firebase
        if(r.items[i].name && tagEl.value.trim()) {
          saveItemTagMapping(r.items[i].name, tagEl.value.trim());
        }
        //  v13.31: Druh přesně podle seznamu nebalených (Rohlík, Houska, Banán…) = napojení na živiny pro všechny obchody
        if(typeof nebaleneZDruhu === 'function' && nebaleneZDruhu(r.items[i], tagEl.value) && typeof rpKodIkonyObnov === 'function') { rpKodIkonyObnov(); if(typeof vyzivaUctenkaObnovPozdeji === 'function') vyzivaUctenkaObnovPozdeji(); }
      });
    }
    if(catEl) {
      catEl.addEventListener('change', () => {
        const selectedId = catEl.value;
        const D2 = getData();
        const selectedCat = D2.categories?.find(c=>c.id===selectedId);
        r.items[i].itemCatId = selectedId;
        r.items[i].itemCat = selectedCat?.name || 'Nákup';
        r.items[i]._fromMemory = false;
        r.items[i]._fromMap = false;
        r.items[i]._rucne = true;    // S24: rozhodl uživatel → uloží se jako jeho volba
        r.items[i].itemSubcat = ''; // reset subcat při změně kategorie
        if(r.items[i].name && selectedId) {
          saveCategoryMapping(r.items[i].name, selectedId, '', 'uzivatel');
        }
        catEl.blur(); // FIX: uvolni fokus → rpRender() nebude blokován
        rpRender();
      });
    }
    const subcatEl = document.getElementById('rp_subcat_'+i);
    if(subcatEl) {
      subcatEl.addEventListener('change', () => {
        r.items[i].itemSubcat = subcatEl.value;
        //  v12.80: podkategorie platí jen pro tuto účtenku – appka si u výrobku pamatuje jen kategorii
        //  (podkategorie bývá podle obchodu: Supermarket / Obchůdek). Dřív (S24) se pamatovala i podkategorie.
        r.items[i]._rucne = true; r.items[i]._fromMap = false;
        //  v12.82 (Milan): „Kam se účtenka zapíše“ se po změně podkategorie hned přepočítá
        const kam = document.getElementById('rp_kam'); if (kam && typeof rpKamHTML === 'function') kam.innerHTML = rpKamHTML(r);
      });
    }
    //  S25: vážené zboží – částka za položku (z účtenky) zůstává, cena za kg se dopočítá
    const vaz = rpVazene(it);
    const pkg = () => { const e = document.getElementById('rp_pkg_'+i); if (e) e.textContent = fmtP(r.items[i].price||0) + '/' + rpVazJed(r.items[i]); };
    if(qtyEl && vaz) {
      const q = () => { const v = parseFloat(String(qtyEl.value).replace(',', '.')); if (!(v > 0)) return;
        const tot = lineAmt(r.items[i]); r.items[i].qty = v; r.items[i].lineTotal = tot; r.items[i].price = Math.round(tot / v * 100) / 100; pkg(); rpUpdateTotal(); };
      qtyEl.addEventListener('input', q); qtyEl.addEventListener('change', q);
    }
    if(priceEl && vaz) {
      const p = () => { const v = parseFloat(String(priceEl.value).replace(',', '.')); if (!(v >= 0)) return;
        const q = parseFloat(r.items[i].qty) || 1; r.items[i].lineTotal = Math.round(v * 100) / 100; r.items[i].price = Math.round(v / q * 100) / 100; pkg(); rpUpdateTotal(); };
      priceEl.addEventListener('input', p); priceEl.addEventListener('change', p);
    }
    //  S26 (v11.76): když položka nese řádkovou částku z účtenky (lineTotal), změna počtu/ceny ji přepočítá
    //  (cena × počet − sleva) – dřív se změna do součtu vůbec nepromítla.
    const prepocti = () => { const x = r.items[i]; if (x.lineTotal != null) x.lineTotal = Math.round(((parseFloat(x.price) || 0) * (parseFloat(x.qty) || 1) - (parseFloat(x.discount) || 0)) * 100) / 100; rpUpdateTotal(); };
    if(qtyEl && !vaz) {
      qtyEl.addEventListener('input',  () => { r.items[i].qty = parseFloat(qtyEl.value)||1; prepocti(); });
      qtyEl.addEventListener('change', () => { r.items[i].qty = parseFloat(qtyEl.value)||1; prepocti(); });
    }
    if(priceEl && !vaz) {
      priceEl.addEventListener('input',  () => { r.items[i].price = parseFloat(priceEl.value)||0; prepocti(); });
      priceEl.addEventListener('change', () => { r.items[i].price = parseFloat(priceEl.value)||0; prepocti(); });
    }
  });

  // Datalist pro tag suggestions (z community + uživatelovy historické tagy)
  const existingTags = [...new Set((window._editReceipt?.items||[]).map(it=>it.tag).filter(Boolean))];
  const communityTagSuggestions = window._communityTagSuggestions || [];
  //  v12.71: i štítky z modelu ČSÚ (Luštěniny, Pečivo, Sladkosti…), ať jde Druh vybrat, ne jen psát
  const csuTagy = (typeof _productDB !== 'undefined' && _productDB && _productDB.tags) ? Object.values(_productDB.tags) : [];
  const zakladni = ['Kafe','Jogurt','Pečivo','Maso','Zelenina','Ovoce','Nápoje','Svačina','Drogerie','Kosmetika','Léky','Čistění'];
  const allTagSuggestions = [...new Set([...existingTags, ...communityTagSuggestions, ...zakladni, ...(typeof nebaleneNazvy === 'function' ? nebaleneNazvy() : []), ...csuTagy].filter(Boolean).map(t => String(t)))];
  if (_rucneNazvy) ffNasZdroj('nazvy', rcptNazvyNaseptavac(null, r.store));   // v12.70; v12.78 vlastní našeptávač
  { const pc = document.getElementById('rp_pocet'); if (pc) pc.textContent = '· ' + r.items.length; }   // v12.70: počet se po ➕/✕ neobnovoval
  ffNasZdroj('druhy', allTagSuggestions);   // v12.78: vlastní našeptávač místo <datalist>

  rpUpdateTotal();
}

// Uložení tag mapování do community Firebase
async function saveItemTagMapping(itemName, tag) {
  if(!itemName || !tag) return;
  // Klíč: lowercase, bez diakritiky, bez speciálních znaků, max 30 znaků
  //  S23 (PLAN F1): jednotný klíč – tagy položek jsou základ „obecného názvu"
  //  v budoucí Mapě produktů, takže musí sedět s ostatními místy.
  const key = normName(itemName) || itemName.toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\d+\s*(g|kg|ml|l|ks)\b/g,'')
    .replace(/[^a-z0-9\s]/g,'')
    .replace(/\s+/g,'_').trim().replace(/_+$/,'').slice(0,30);
  if(!key || key.length < 2) return;
  const tagKey = tag.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9\s]/gi,'').replace(/\s+/g,'_').toLowerCase().slice(0,20);
  if(!tagKey) return;

  //  S28 (v12.26, Milan: „+1 na položku u uživatele, hlasy se sčítají komunitně“): dřív každá změna
  //  štítku přičetla +1 (i opakovaně u téže položky). Teď JEDEN hlas na uživatele a položku:
  //  community/itemTagVotes/{položka}/{uid} = štítek. Změna štítku hlas jen přepíše; počty sčítá admin.
  const fbKey = String(key).replace(/[.#$\[\]\/]/g, '_');
  try {
    const uid = window._currentUser?.uid; if(!uid) return;
    const idToken = await window._currentUser.getIdToken?.();
    await fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/community/itemTagVotes/${encodeURIComponent(fbKey)}/${uid}.json?auth=${idToken}`,
      {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(tagKey)}
    );
  } catch(e) { console.warn('saveItemTagMapping failed:', e?.message); }
}

// Oddělené handlery – zachovány pro zpětnou kompatibilitu
function rpPobocka(pole, v) {   // S25: město / kraj pobočky v editoru (prázdné = smazat, žádné '' do Firebase)
  const r = window._editReceipt; if (!r) return;
  v = String(v || '').trim().slice(0, 60);
  if (v) r[pole] = v; else delete r[pole];
}
window.rpPobocka = rpPobocka;
// Session 10: varování když je datum účtenky v budoucnosti (špatně přečtené AI)
//  S26 (v11.70): kategorie a podkategorie pro všechny položky jedním klepnutím.
//  Položky s 🧠 (tvoje dřívější volba, appka si je pamatuje) zůstanou, jak jsou.
//  Hromadná volba se do paměti neukládá – je to hrubé nastavení, ne rozhodnutí o konkrétním výrobku.
//  v13.20 (Milan: „nastavím kategorii a podkategorii, dám Přidat položku a ta je ‚Nákup‘ místo
//  předvyplněného ‚Nákup potravin‘“): volba „Kategorie všem položkám“ platí i pro NOVÉ položky
//  (➕ Přidat položku, 📷 Přidat skenem) a pro prázdné řádky, které ještě nic nemají.
function rpHromadneVolba(r) {
  const h = r && r._hromKat; if (!h || !h.id) return null;
  const cat = (getData().categories || []).find(c => c && c.id === h.id);
  return cat ? { cat, sub: h.sub || '' } : null;
}
function rpNovaPolozka(r) {
  const v = rpHromadneVolba(r);
  if (v) return { name: '', price: 0, qty: 1, itemCatId: v.cat.id, itemCat: v.cat.name, itemSubcat: v.sub, _hromadne: true, _hromNova: true };
  const nk = typeof rpNakupCat === 'function' ? rpNakupCat() : null;
  return { name: '', price: 0, qty: 1, itemCatId: (nk && nk.id) || '', itemCat: (nk && nk.name) || 'Nákup' };
}
function _rpPrazdnaVychozi(it) {
  if (!it || String(it.name || '').trim() || it.ean || (parseFloat(it.price) || 0) || it._rucne || it._fromMemory) return false;
  const nk = typeof rpNakupCat === 'function' ? rpNakupCat() : null;
  return !it.itemCatId || (nk && it.itemCatId === nk.id) || it._hromNova;
}
function rpHromadneUlozVolbu(catId, sub) {
  const r = typeof rpEditor === 'function' ? rpEditor() : window._editReceipt; if (!r) return;
  r._hromKat = catId ? { id: catId, sub: sub || '' } : null;
  const v = rpHromadneVolba(r);
  let zmena = false;
  (r.items || []).forEach(it => { if (!_rpPrazdnaVychozi(it)) return; const n = rpNovaPolozka(r);
    it.itemCatId = n.itemCatId; it.itemCat = n.itemCat; it.itemSubcat = n.itemSubcat || '';
    if (v) { it._hromadne = true; it._hromNova = true; } else { delete it._hromadne; delete it._hromNova; } zmena = true; });
  if (zmena && typeof rpRender === 'function') rpRender();
}
function rpHromadneSub(sub) { rpHromadneUlozVolbu((document.getElementById('rp_h_cat') || {}).value || '', sub); }
window.rpHromadneSub = rpHromadneSub; window.rpNovaPolozka = rpNovaPolozka;
function rpHromadneKat(catId) {
  rpHromadneUlozVolbu(catId, '');
  const sub = document.getElementById('rp_h_sub'), btn = document.getElementById('rp_h_btn');
  const opts = catId ? rpItemSubcatOptions(catId) : '';
  if(sub) { sub.innerHTML = opts; sub.style.display = opts ? '' : 'none'; }
  if(btn) btn.style.display = catId ? '' : 'none';
}
function rpHromadnePouzij() {
  const r = rpEditor(); if(!r || !Array.isArray(r.items)) { if(typeof showToast === 'function') showToast('⚠️ Rozpracovaná účtenka se nenašla – naskenuj ji prosím znovu'); return; }   // v11.95
  const catId = (document.getElementById('rp_h_cat') || {}).value || '';
  const sub = (document.getElementById('rp_h_sub') || {}).value || '';
  const cat = (getData().categories || []).find(c => c.id === catId); if(!cat) return;
  let n = 0, nechano = 0;
  r.items.forEach(it => {
    //  v12.82 (Milan: rohlík s 🧠 nedostal podkategorii): paměť drží jen KATEGORII (v12.80), takže
    //  položka s 🧠 ve stejné kategorii podkategorii dostane; jiná kategorie z paměti zůstává.
    if(it._fromMemory) {
      if(it.itemCatId === cat.id) { if(sub && !it.itemSubcat) { it.itemSubcat = sub; n++; } }
      else nechano++;
      return;
    }
    it.itemCatId = cat.id; it.itemCat = cat.name; it.itemSubcat = sub;
    it._fromMap = false; it._rucne = false; it._hromadne = true; n++;
  });
  rpRender();
  if(typeof showToast === 'function') showToast(`${cat.icon || ''} ${cat.name}${sub ? ' › ' + sub : ''} u ${n} položek` + (nechano ? ` · ${nechano} s 🧠 ponecháno` : ''));
}
window.rpHromadneKat = rpHromadneKat; window.rpHromadnePouzij = rpHromadnePouzij;

//  S27 (v11.87, Milan): „na účtence bylo 1/10/2026 a AI zapsalo 10. ledna 2026“. Zápis d/m/rrrr
//  vs. m/d/rrrr si AI občas splete. Když prohozený den a měsíc dává datum blízko skenu (a původní je
//  v budoucnu nebo víc než 45 dní zpět), appka NABÍDNE prohození – nemění samo (jako u zaokrouhlení).
function rcptDatumProhozene(datum, ted) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(datum || '')); if (!m) return null;
  const y = +m[1], mes = +m[2], den = +m[3];
  if (den > 12 || den === mes) return null;
  const nove = `${y}-${String(den).padStart(2, '0')}-${String(mes).padStart(2, '0')}`;
  const t = ted instanceof Date ? ted : new Date(ted || Date.now());
  const dnes = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const odDni = d => (Date.parse(dnes + 'T00:00:00Z') - Date.parse(d + 'T00:00:00Z')) / 864e5;
  const puv = odDni(datum), nov = odDni(nove);
  if (!(nov >= 0 && nov <= 45)) return null;            // prohozené musí být nedávno (ne v budoucnu)
  return (puv < 0 || puv > 45) ? nove : null;            // původní je v budoucnu nebo moc staré
}
function rcptDatumNavrhHTML(r) {
  const n = r ? rcptDatumProhozene(r.date, r.addedAt || Date.now()) : null;
  if (!n) return '';
  const cz = d => { const [y, mm, dd] = d.split('-'); return `${+dd}. ${+mm}. ${y}`; };
  return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;padding:8px 10px;border-radius:10px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35);font-size:.76rem;color:#fbbf24">
    📅 Přečteno ${cz(r.date)} – nebylo to <b>${cz(n)}</b>? (den a měsíc se na účtenkách píšou různě)
    <button class="btn btn-sm" style="font-size:.72rem" onclick="rcptDatumProhod()">↔ Prohodit na ${cz(n)}</button></div>`;
}
function rcptDatumProhod() {
  const r = window._editReceipt; if (!r) return;
  const n = rcptDatumProhozene(r.date, r.addedAt || Date.now()); if (!n) return;
  r.date = n; const i = document.getElementById('rp_date'); if (i) i.value = n;
  rpCheckFutureDate();
  if (typeof showToast === 'function') showToast('📅 Datum opraveno');
}
window.rcptDatumProhozene = rcptDatumProhozene; window.rcptDatumProhod = rcptDatumProhod;
function rpCheckFutureDate(){
  { const sw=document.getElementById('rp_swap_warn'); if(sw) sw.innerHTML=rcptDatumNavrhHTML(window._editReceipt); }
  { const ok = rcptDatumPlatne(window._editReceipt?.date);   // v12.70: chybějící datum vidět hned
    const dw = document.getElementById('rp_date_warn'); if (dw) dw.style.display = ok ? 'none' : 'block';
    const di = document.getElementById('rp_date'); if (di) di.style.border = ok ? '' : '1.5px solid var(--expense)'; }
  const warn=document.getElementById('rp_future_warn'); if(!warn) return;
  const v=window._editReceipt?.date;
  const isFuture = v && new Date(v) > new Date(new Date().setHours(23,59,59,999));
  warn.style.display = isFuture ? 'flex' : 'none';
}

//  S22 (Milan): DŘÍV TU BYL TICHÝ PŘEPIS NATIŠTĚNÉ ČÁSTKY.
//  Funkce nastavovala r.total = součet položek. I kdyby analyzér přečetl
//  „CELKEM 1 490,99" správně, první úprava kterékoli položky to číslo přepsala
//  součtem – a rozpor, který měla odhalit kontrola úplnosti, zmizel.
//  Nově se natištěná částka drží zvlášť v `printedTotal` a nikdy se nepřepisuje;
//  a když si uživatel částku výslovně zvolil (tlačítko „Použít částku
//  z účtenky"), drží ji zámek `_totalLocked` a součet položek ji nepřebije.
function rpUpdateTotal() {
  const r = window._editReceipt; if(!r) return;
  const sum = Math.round((r.items||[]).reduce((a,it)=>a+lineAmt(it),0)*100)/100;
  if(!r._totalLocked) r.total = sum;
  (r.items || []).forEach((it, i) => { const e = document.getElementById('rp_sum_' + i); if (!e) return; const a = lineAmt(it);
    e.textContent = (a < 0 && !rcptJeZaokrouhleni(it) ? (typeof rcptJeSlevaNakup === 'function' && rcptJeSlevaNakup(it) ? '🎟️ ' : '♻️ ') : '') + rpKc(a); e.style.color = a < 0 ? 'var(--income)' : 'var(--text)'; });
  //  v12.70: mezisoučty skupin (kategorií) – dřív zůstávaly na hodnotě z posledního překreslení
  if (typeof document !== 'undefined' && document.querySelectorAll) document.querySelectorAll('#rp_items [data-rp-skup]').forEach(e => {
    const ix = String(e.dataset.rpSkup || '').split(',').map(Number).filter(i => r.items && r.items[i]);
    if (e.classList.contains('rp-skup-sum')) e.textContent = fmtP(ix.reduce((a, i) => a + lineAmt(r.items[i]), 0)) + ' Kč';
    else { const sl = ix.reduce((a, i) => a + (parseFloat(r.items[i].discount) || 0), 0); e.textContent = '−' + fmtP(sl); e.style.display = sl > 0 ? '' : 'none'; }
  });
  const el = document.getElementById('rp_total_display');
  if(el) el.textContent = '−' + fmtP(r.total||0) + ' Kč';
  { const zr = document.getElementById('rp_zaokr_r'); if (zr) zr.innerHTML = r.rucne ? rpZaokrRucneHTML(r) : ''; }   // v13.21
  //  v12.42: sleva u položky (zaplaceno, přeškrtnutá původní cena), „ušetřeno“ a Kam se účtenka zapíše
  (r.items || []).forEach((it, i) => { const a = lineAmt(it), d = parseFloat(it.discount) || 0;
    const z = document.getElementById('rp_uset_' + i); if (z) z.textContent = rpKc(d);
    const pv = document.getElementById('rp_puv_' + i); if (pv && d > 0) pv.textContent = rpKc(Math.round((a + d) * 100) / 100);
    const pc = document.getElementById('rp_pct_' + i); if (pc) { const p = rpSlevaPct(a, d); pc.textContent = '−' + p + '\u00a0%'; pc.style.display = p > 0 ? '' : 'none'; } });
  const us = document.getElementById('rp_usetreno'); if (us) { const sl = receiptSavings(r); us.style.display = sl > 0 ? '' : 'none'; us.textContent = '🏷️ ušetřeno na slevách ' + fmtP(sl) + ' Kč'; }
  const kam = document.getElementById('rp_kam'); if (kam && typeof rpKamHTML === 'function') kam.innerHTML = rpKamHTML(r);
  if(typeof vyzivaUctenkaObnovPozdeji==='function') vyzivaUctenkaObnovPozdeji();   // v12.84: 🥗 Co je v tomhle nákupu
  if(typeof rpRenderCheck==='function') rpRenderCheck();
}

function rpAddItem() {
  if(!rpEditor()) { if(typeof showToast === 'function') showToast('⚠️ Rozpracovaná účtenka se nenašla – naskenuj ji prosím znovu'); return; }   // v11.95
  if(!window._editReceipt.items) window._editReceipt.items = [];
  window._editReceipt.items.push(rpNovaPolozka(window._editReceipt));   // v13.20: s „Kategorií všem položkám“
  rpRender();
  // Focus na nový input
  setTimeout(()=>{
    const last = document.getElementById('rp_item_'+(window._editReceipt.items.length-1));
    if(last) last.querySelector('input')?.focus();
  }, 50);
}

function rpRemoveItem(i) {
  if(!rpEditor()) return;   // v11.95
  window._editReceipt.items.splice(i,1);
  window._rpPanely = new Set(); if (window._rpVyber) window._rpVyber = new Set();   // v12.42: indexy se posunuly
  rpRender();
}

// Sdílený katalog položek
// Sdílený katalog – jen názvy položek ze skenování
let _itemCatalog = [];

async function loadItemCatalog() {
  try {
    const snap = await _get(_ref(_db, 'catalog/items'));
    if(snap.exists()) {
      // Katalog je objekt {key: {name:...}} – seřaď abecedně
      //  v12.10: stejný výrobek jen jednou (dřív víc klíčů pro jeden název)
      const _cit = t => (/[a-zá-ž]/.test(t) ? 2 : 0) + (/[áčďéěíňóřšťúůýž]/i.test(t) ? 1 : 0);
      const _sk = new Map();
      Object.values(snap.val()).map(v => typeof v === 'string' ? {name:v} : v).filter(v => v && v.name).forEach(v => {
        const k = (typeof normName === 'function' ? normName(v.name) : v.name.toLowerCase()) || v.name;
        const st = _sk.get(k); if(!st || _cit(v.name) > _cit(st.name)) _sk.set(k, { name: v.name });
      });
      _itemCatalog = [..._sk.values()].sort((a,b) => a.name.localeCompare(b.name, 'cs'));
    }
  } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:loadItemCatalog');}
}


function rpHideCatalog(i) {
  const el = document.getElementById('rp_catalog_'+i);
  if(el) el.style.display='none';
}

async function publishToCatalog(items) {
  // Přispěj do sdíleného katalogu – pouze názvy ze skenování
  if(!items?.length) return;
  try {
    const updates = {};
    items.forEach(it => {
      if(!it.name || it.name.length < 2 || it.name.length > 60) return;
      //  v12.10: stejný klíč jako hlídač cen (publishPricesToCatalog) a zapisuje se JEN název –
      //  dřív jiný klíč (s diakritikou a gramáží) a přepis celého záznamu → druhý řádek „cena neznámá“.
      const key = (typeof nakupNormKey === 'function') ? nakupNormKey(it.name) : (typeof normName === 'function' ? normName(it.name) : '');
      if(!key || key.length < 2) return;
      updates['catalog/items/'+key+'/name'] = it.name;
    });
    if(Object.keys(updates).length > 0) {
      await _update(_ref(_db), updates);
      loadItemCatalog(); // obnov lokální cache
    }
  } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:publishToCatalog');}
}

//  Blok „doklad" v editoru účtenky: buď je fotka uschovaná (zobrazit/odstranit),
//  nebo jde vybrat. Nahrává se výhradně kliknutím uživatele.
//  S25 (Milan): fotky ke čerstvě naskenované účtence se uschovají JEDNÍM klepnutím (všechny,
//  bez otevírání alba), nebo samy při uložení, když je zapnuté automatické uschovávání.
//  Album se otevírá jen u účtenek z Historie, kde fotka ze skenu už není.
function rpFotky(r) { return r ? (Array.isArray(r.photoKeys) && r.photoKeys.length ? r.photoKeys : (r.photoKey ? [r.photoKey] : [])) : []; }
window.rpFotky = rpFotky;
function rpScanPro(r) { const s = window._rpScanFoto; return !!(s && r && r._scanTok && s.tok === r._scanTok && (s.blobs || []).length); }
function rpAutoDoklad() { return !!((S.uiCfg || {}).autoDoklad); }
function rpAutoDokladNastav(on) { S.uiCfg = S.uiCfg || {}; S.uiCfg.autoDoklad = !!on; save();
  if (typeof showToast === 'function') showToast(on ? '📎 Fotky nových účtenek se budou uschovávat samy' : 'Automatické uschovávání vypnuto');
  if (typeof rpRender === 'function' && window._editReceipt) rpRender(); }
window.rpAutoDokladNastav = rpAutoDokladNastav;

function rpArchivBlok(r) {
  const keys = rpFotky(r);
  if (keys.length) {
    return `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;padding:7px 9px;border-radius:9px;background:var(--surface2)">
      <span style="font-size:.76rem;color:#c9cede">📎 Doklad uschovaný${keys.length > 1 ? ` (${keys.length} fotky)` : ''}</span>
      <button type="button" class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="rpArchivZobraz()">👁️ Zobrazit</button>
      <button type="button" class="btn btn-ghost btn-sm" style="font-size:.72rem;color:var(--expense)" onclick="rpArchivOdstran()">🗑️ Odstranit</button>
    </div>`;
  }
  const auto = rpAutoDoklad();
  const prepinac = `<label style="display:flex;align-items:center;gap:6px;font-size:.7rem;color:#a8aec8;margin-top:6px;cursor:pointer"><input type="checkbox" ${auto ? 'checked' : ''} onchange="rpAutoDokladNastav(this.checked)"> uschovávat fotky účtenek automaticky</label>`;
  if (rpScanPro(r)) {
    const n = window._rpScanFoto.blobs.length;
    return `<div style="margin-top:6px">
      ${auto ? `<div style="font-size:.74rem;color:#c9cede">📎 ${n > 1 ? n + ' fotky se uschovají' : 'Fotka se uschová'} při uložení účtenky</div>`
             : `<button type="button" class="btn btn-ghost btn-sm" style="font-size:.72rem" onclick="rpArchivUlozScan()">📌 Uschovat ${n > 1 ? 'fotky účtenky (' + n + ')' : 'fotku účtenky'}</button>
                <span style="font-size:.68rem;color:#a8aec8;margin-left:7px">kvůli záruce – uloží se zmenšené</span>`}
      ${prepinac}
      <div id="rp_archiv_stav" style="font-size:.72rem;color:#a8aec8;margin-top:4px"></div>
    </div>`;
  }
  return `<div style="margin-top:6px">
    <label class="btn btn-ghost btn-sm" style="font-size:.72rem;cursor:pointer;display:inline-flex;align-items:center;gap:5px">
      📌 Přidat fotku dokladu<input type="file" accept="image/*" multiple style="display:none" onchange="rpArchivNahraj([...this.files])"></label>
    <span style="font-size:.68rem;color:#a8aec8;margin-left:7px">kvůli záruce – uloží se zmenšená fotka</span>
    ${prepinac}
    <div id="rp_archiv_stav" style="font-size:.72rem;color:#a8aec8;margin-top:4px"></div>
  </div>`;
}
window.rpArchivBlok = rpArchivBlok;

//  S25: nahraje 1..N fotek k účtence (klíče do photoKeys, photoKey = první kvůli Dokladům a starým verzím)
async function archivUlozVse(files, receiptId) {
  const keys = []; let bajtu = 0, posl = null;
  for (const f of files) { const v = await archivUloz(f, receiptId || ''); keys.push(v.key); bajtu += v.bajtu || 0; posl = v; }
  return { keys, bajtu, pocet: posl && posl.pocet, limit: posl && posl.limit };
}
function rpPripojFotky(r, v) {
  const keys = rpFotky(r).concat(v.keys);
  r.photoKeys = keys; r.photoKey = keys[0]; r.photoAt = Date.now(); r.photoBytes = (r.photoBytes || 0) + v.bajtu;
}
function _rpJakoSoubor(b) { return b instanceof File ? b : new File([b], 'uctenka.jpg', { type: b.type || 'image/jpeg' }); }

async function rpArchivNahraj(files) {
  const r = window._editReceipt; files = (Array.isArray(files) ? files : [files]).filter(Boolean);
  if (!r || !files.length) return;
  const stav = document.getElementById('rp_archiv_stav');
  if (stav) stav.textContent = files.length > 1 ? `⏳ Ukládám ${files.length} fotky…` : '⏳ Ukládám doklad…';
  try {
    const v = await archivUlozVse(files, r.id);
    rpPripojFotky(r, v);
    // už uložená účtenka (úprava z Historie) dostane klíče hned – nečeká na „Uložit“ v editoru
    const ul = (S.receipts || []).find(x => x && r.id && x.id === r.id);
    if (ul) { ul.photoKeys = r.photoKeys; ul.photoKey = r.photoKey; ul.photoAt = r.photoAt; ul.photoBytes = r.photoBytes; save(); }
    if (typeof rpRender === 'function') rpRender();
    if (typeof showToast === 'function') showToast(`📎 Uschováno ${v.keys.length > 1 ? v.keys.length + ' fotek' : ''} (${Math.round(v.bajtu/1024)} kB · ${v.pocet}/${v.limit})`);
  } catch (e) {
    if (stav) stav.textContent = '⚠️ ' + e.message;
  }
}
window.rpArchivNahraj = rpArchivNahraj;
function rpArchivUlozScan() {
  const r = window._editReceipt; if (!rpScanPro(r)) return;
  return rpArchivNahraj(window._rpScanFoto.blobs.map(_rpJakoSoubor));
}
window.rpArchivUlozScan = rpArchivUlozScan;

//  Automatické uschování při uložení účtenky (addReceiptAsTx) – na pozadí, chyba nic nezastaví.
async function rpArchivAuto(ulozena, scanTok) {
  try {
    const s = window._rpScanFoto;
    if (!rpAutoDoklad() || !ulozena || rpFotky(ulozena).length || !s || s.tok !== scanTok) return;
    const v = await archivUlozVse(s.blobs.map(_rpJakoSoubor), ulozena.id);
    //  S25 (v11.48, Milan: „účtenka se neuložila, i když mám automatické uschovávání“):
    //  během nahrávání proběhla synchronizace a S.receipts obsahuje NOVÉ objekty – klíče fotek
    //  se zapsaly do starého (odpojeného) objektu a save() je neuložil. Fotka ležela v úložišti
    //  bez odkazu. Nově se účtenka hledá v aktuálních datech podle id.
    const aktualni = (S.receipts || []).find(x => x && ulozena.id && x.id === ulozena.id) || ulozena;
    rpPripojFotky(aktualni, v); save();
    if (typeof showToast === 'function') showToast(`📎 Fotk${v.keys.length > 1 ? 'y účtenky uschovány' : 'a účtenky uschována'}`);
  } catch (e) { console.warn('Automatické uschování dokladu:', e.message); }
}
window.rpArchivAuto = rpArchivAuto;

//  Prohlížeč dokladu – všechny fotky pod sebou v okně (window.open pro víc fotek blokuje prohlížeč)
async function archivProhlizec(keys) {
  if (!keys || !keys.length) return;
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.92);overflow-y:auto;overscroll-behavior:contain;padding:14px;text-align:center';
  ov.innerHTML = `<button type="button" class="btn btn-ghost" style="position:sticky;top:0;float:right;background:var(--surface)" onclick="this.closest('div').remove()">✕ Zavřít</button>
    <div id="arch-prohl" style="clear:both;color:#c9cede;font-size:.8rem;padding-top:8px">⏳ Načítám ${keys.length > 1 ? keys.length + ' fotky' : 'doklad'}…</div>`;
  document.body.appendChild(ov);
  const box = ov.querySelector('#arch-prohl'); const urls = [];
  try {
    for (const k of keys) urls.push(URL.createObjectURL(await archivVolej('get', { key: k })));
    box.innerHTML = urls.map(u => `<img src="${u}" alt="doklad" style="max-width:100%;border-radius:8px;margin:0 auto 12px;display:block">`).join('');
  } catch (e) { box.textContent = 'Doklad se nepodařilo načíst: ' + e.message; }
  new MutationObserver((m, o) => { if (!document.body.contains(ov)) { urls.forEach(u => URL.revokeObjectURL(u)); o.disconnect(); } }).observe(document.body, { childList: true });
}
window.archivProhlizec = archivProhlizec;
async function archivSmazVse(r) { for (const k of rpFotky(r)) await archivSmaz(k); delete r.photoKeys; delete r.photoKey; delete r.photoAt; delete r.photoBytes; }

async function rpArchivZobraz() { const r = window._editReceipt; if (r) archivProhlizec(rpFotky(r)); }
window.rpArchivZobraz = rpArchivZobraz;

async function rpArchivOdstran() {
  const r = window._editReceipt; if (!r || !rpFotky(r).length) return;
  if (!confirm('Odstranit uschovaný doklad? Účtenka zůstane.')) return;
  await archivSmazVse(r);
  const ul = (S.receipts || []).find(x => x && r.id && x.id === r.id);
  if (ul) { delete ul.photoKeys; delete ul.photoKey; delete ul.photoAt; delete ul.photoBytes; save(); }
  if (typeof rpRender === 'function') rpRender();
  if (typeof showToast === 'function') showToast('Doklad odstraněn');
}
window.rpArchivOdstran = rpArchivOdstran;

function rpSave() {
  const r = rpEditor();   // v11.95 (FIX-486)
  if(!r) { if(typeof showToast === 'function') showToast('⚠️ Rozpracovaná účtenka se nenašla – nic se neuložilo. Naskenuj ji prosím znovu.'); return; }
  //  v12.70 (Milan): bez data se neukládá – dřív transakce dostala tiše dnešní datum
  if(!rcptDatumPlatne(r.date)) {
    if(typeof rpCheckFutureDate === 'function') rpCheckFutureDate();
    const di = document.getElementById('rp_date');
    if(di) { if(di.scrollIntoView) di.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { di.focus(); } catch(e) {} }
    if(typeof showToast === 'function') showToast('📅 Doplň datum nákupu – bez data se účtenka neuloží');
    return;
  }
  if(r.payType && typeof S !== 'undefined' && !(typeof viewingUid !== 'undefined' && viewingUid)) { S.uiCfg = S.uiCfg || {}; S.uiCfg.rcptPayType = r.payType; }   // v12.70: příště předvyplnit
  if(typeof rcptJednaPlusJedna === 'function') rcptJednaPlusJedna(r);   // v12.98 (TODO-409): 1+1 → 50 % na oba kusy
  publishToCatalog(r.items||[]);
  // Aktualizuj i cenový katalog pro hlídač
  if(r.items?.length && typeof publishPricesToCatalog === 'function') {
    publishPricesToCatalog(r.items, r.store, r.date);
  }

  // Pokud editujeme existující účtenku z historie, přepiš ji
  const histIdx = (_lastReceiptResult?.historyIndex) ?? (window._editReceipt?._historyIdx);
  //  S25 (v11.52, audit přepisů): pořadí účtenek se může během úprav změnit (synchronizace,
  //  smazání na jiném zařízení). Zápis podle POZICE by pak přepsal JINOU účtenku (a její fotky
  //  by se vmíchaly do téhle). Hledá se proto podle id. Když účtenka mezitím zmizela (smazaná
  //  jinde), úprava ji vrátí – nepřepíše cizí ani nezaloží novou s transakcemi navíc.
  //  Úprava se zapisuje DO existujícího objektu (odkazy držené jinde dál platí).
  if(histIdx !== undefined) {
    if(!Array.isArray(S.receipts)) S.receipts = [];
    let i = -1;
    if(r.id) i = S.receipts.findIndex(x => x && x.id === r.id);
    else if(S.receipts[histIdx] && !S.receipts[histIdx].id) i = histIdx;   // jen úplně stará účtenka bez id
    const cil = i >= 0 ? S.receipts[i] : null;
    const stare = cil ? { date: cil.date, store: cil.store } : null;   // v12.33: pro starší transakce bez pevné vazby
    const upr = Object.assign({}, r, { updatedAt: Date.now() }); delete upr._historyIdx;
    if(cil) Object.assign(cil, upr); else S.receipts.push(upr);
    // FIX (Úkol 3): re-sync tagy + receiptItems do propojených transakcí (v12.33: podle pevné vazby, pak data+obchodu)
    const _nTx = syncReceiptToTransactions(cil || upr, stare);
    delete (cil || upr)._payTypeZmena;   // v12.70: jen pomocný příznak pro tento zápis
    //  v12.35: kolik částí podle kategorií položek transakce má
    const _rod = (cil || upr).addedAt ? (S.transactions || []).find(t => t && t.rcptSplit && t.receiptAddedAt === (cil || upr).addedAt) : null;
    const _nCast = _rod && typeof rcptCastiTx === 'function' ? rcptCastiTx(S, _rod).length : 0;
    save();
    _lastReceiptResult = null;
    const preview = document.getElementById('receiptPreview');
    const status = document.getElementById('receiptStatus');
    if(preview) { preview.style.display = 'none'; preview.innerHTML = ''; }
    //  v12.33: hlášení podle skutečnosti – dřív „promítnuto do transakcí“, i když se žádná nenašla
    if(status) { status.style.display='block'; status.innerHTML= _nTx
      ? '<div class="insight-item good"><div class="insight-icon">✅</div><div class="insight-text">Účtenka byla upravena (změny promítnuty i do transakce – datum, obchod, položky, částka' + (_nCast ? `; rozdělená na ${_nCast} ${_nCast < 5 ? "části" : "částí"} podle kategorií položek` : '') + ').</div></div>'
      : '<div class="insight-item warn"><div class="insight-icon">⚠️</div><div class="insight-text">Účtenka je uložená, ale <b>nenašel jsem k ní transakci</b> – do rozpočtů a reportů se nepočítá. Nejspíš je pod původním datem – najdi ji v Transakcích (obchod a částka, i v jiných měsících) a oprav jí datum ručně.</div></div>'; }
    window._receiptEditorOpen = false; // editor uzavřen → povol re-render
    renderUctenky();
    return;
  }

  // Nová účtenka
  addReceiptAsTx(r);
}

function initReceiptEditor() {
  // FIX: guard – pokud form neexistuje v DOM (slot byl destroyed re-renderem), abort
  if(!document.getElementById('receiptEditForm') && !window._editReceipt) {
    console.warn('[initReceiptEditor] form not found, aborting');
    return;
  }
  loadItemCatalog();
  rpAutoAssignCategories(); // auto-přiřaď kategorie položkám
  rpRender();
}

function handleReceiptDrop(e) {
  e.preventDefault();
  document.getElementById('receiptDropZone').style.borderColor='var(--border)';
  const file=e.dataTransfer.files[0];
  if(file&&file.type.startsWith('image/'))addReceiptPhoto(file);
}

//  S25 (v11.53): jedna analýza naráz – pojistka hned na začátku (dvojí ťuknutí přijde dřív,
//  než se stihne otevřít čekací okno → dřív odešly dva dotazy a spotřebovaly dvě analýzy).
let _rpAnalyzaBezi = false;
async function analyzeReceipt(file) {
  if(_rpAnalyzaBezi) return;
  _rpAnalyzaBezi = true;
  try { return await _analyzeReceipt(file); } finally { _rpAnalyzaBezi = false; }
}
async function _analyzeReceipt(file) {
  if(typeof gateFeature==='function' && !gateFeature('receiptAnalyze','Analýza účtenek')) return; // S12.1p
  if(!file) return;
  const status = document.getElementById('receiptStatus');
  const preview = document.getElementById('receiptPreview');

  const token = await getAuthToken();
  if(!token) {
    if(status) { status.style.display='block'; status.innerHTML='<div class="insight-item bad"><div class="insight-icon">⚠️</div><div class="insight-text">Pro analýzu účtenek se musíte přihlásit přes <strong>Google účet</strong>.</div></div>'; }
    return;
  }

  if(status) { status.style.display='block'; status.innerHTML='<div class="insight-item warn"><div class="insight-icon">⏳</div><div class="insight-text">Claude analyzuje účtenku...</div></div>'; }
  if(preview) preview.style.display='none';
  //  S25 (v11.53, Milan): čekací okno – přesýpací hodiny, co se děje, nedá se mezitím nikam kliknout
  const ctrl = new AbortController();
  let zruseno = false, krokTimer = null;
  if(typeof ffCekaniStart==='function') ffCekaniStart({
    titulek: 'Analyzuji účtenku',
    podtitulek: 'Nezavírej aplikaci a nikam neodcházej, výsledek se otevře sám.',
    kroky: ['Připravuji fotku', 'Posílám účtenku ke čtení', 'AI čte obchod, položky a ceny', 'Kontroluji výsledek'],
    odhadS: 20, odhadText: '10–40 s',
    zrusit: () => { zruseno = true; ctrl.abort(); },
  });

  try {
    // Zmenš obrázek pokud je větší než 4MB (Claude limit je 5MB)
    const base64 = await new Promise((res, rej) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        // Cílová velikost: max 1600px na delší straně
        const MAX_PX = 1600;
        let w = img.width, h = img.height;
        if(w > MAX_PX || h > MAX_PX) {
          if(w > h) { h = Math.round(h * MAX_PX / w); w = MAX_PX; }
          else { w = Math.round(w * MAX_PX / h); h = MAX_PX; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        // Komprimuj jako JPEG kvalita 0.85
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        res(dataUrl.split(',')[1]);
      };
      img.onerror = () => rej(new Error('Nepodařilo se načíst obrázek'));
      img.src = objectUrl;
    });
    if(zruseno) throw new Error('Analýza zrušena.');
    if(typeof ffCekaniKrok==='function'){ ffCekaniKrok(1); krokTimer = setTimeout(() => ffCekaniKrok(2), 2000); }

    // FIX-061 (Session 8): timeout – pokud Worker nereaguje, neblokovat UI navěky.
    // AbortController odpojí fetch a vyhodí chybu, kterou catch zachytí jako "timeout".
    //  v13.10: 90 s (dřív 60 s) – dlouhou účtenku na jedné fotce AI vypisuje i přes minutu
    const timeoutId = setTimeout(() => ctrl.abort(), 90000);
    let response;
    try {
      response = await fetch(WORKER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          type: 'receipt',
          payload: { imageData: base64, mediaType: 'image/jpeg' }
        }),
        signal: ctrl.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      if (fetchErr.name === 'AbortError') {
        throw new Error(zruseno ? 'Analýza zrušena.' : 'Analýza trvala déle než 90 sekund. Zkuste foto znovu nebo později.');
      }
      throw fetchErr;
    }
    clearTimeout(timeoutId);
    if(krokTimer) clearTimeout(krokTimer);
    if(typeof ffCekaniKrok==='function') ffCekaniKrok(3);

    if(!response.ok) {
      const err = await response.json().catch(()=>({}));
      //  S24 (v11.16): worker při vyčerpaném limitu vrací 429 + čitelnou zprávu (dřív se ukázalo jen „rate_limit").
      if(response.status===429 && typeof uctenkyKvotaObnov==='function') setTimeout(uctenkyKvotaObnov,0);
      throw new Error(err?.message||err?.error||'HTTP '+response.status);
    }
    const data = await response.json();
    const text = data.content?.[0]?.text||'';
    if(!text) throw new Error('Prázdná odpověď od Claude');
    let receipt;
    try {
      receipt = JSON.parse(text.replace(/```json|```/g,'').trim());
    } catch(parseErr) {
      throw new Error('Claude nevrátil validní JSON. Zkuste čitelnější foto účtenky.');
    }
    if(!receipt.store && !receipt.total) throw new Error('Účtenka nebyla rozpoznána. Ujistěte se že foto je ostré a dobře osvětlené.');
    if (typeof rcptPobockaNorm === 'function') rcptPobockaNorm(receipt);   // S25: pobočka (město, kraj)
    rcptOpravObjemy(receipt); rcptOcrPamet(receipt);   // v13.31: 0,71 → 0,7l · v13.32: už jednou potvrzené opravy
    rcptPismenoDphHlas(rcptOdeberPismenoDph(receipt));   // v13.24

    if(typeof ffCekaniKonec==='function') ffCekaniKonec();
    if(status) status.style.display='none';
    { const tok = 'sc' + Date.now(); receipt._scanTok = tok; window._rpScanFoto = file ? { blobs: [file], at: Date.now(), tok } : null; }   // S25
    _lastReceiptResult = {receipt, n:1};
    if(preview) {
      preview.style.display='block';
      preview.innerHTML = buildReceiptPreviewHTML(receipt, 1); setTimeout(initReceiptEditor, 50);
    }
  } catch(e) {
    if(status) {
      status.style.display='block';
      status.innerHTML = zruseno
        ? `<div class="insight-item warn"><div class="insight-icon">✋</div><div class="insight-text">Analýza zrušena. Fotku můžeš poslat znovu.</div></div>`
        : `<div class="insight-item bad"><div class="insight-icon">❌</div><div class="insight-text">
        <strong>Nepodařilo se analyzovat účtenku</strong><br>
        <span style="font-size:.76rem">${escHtml(e.message)}</span><br>
        <span style="font-size:.72rem;color:var(--text3)">Tip: Ujistěte se že jste přihlášeni přes Google a foto je čitelné.</span>
      </div></div>`;
    }
  } finally {
    if(krokTimer) clearTimeout(krokTimer);
    if(typeof ffCekaniKonec==='function') ffCekaniKonec();   // okno zmizí vždy – i po chybě
  }
}

// ══════════════════════════════════════════════════════
//  S27 (v11.92, Milan: „je možné přidat účtenku i ručně? zatím tuto možnost nevidím“)
//  cesta: Analýza účtenek → 📸 Skenovat → ✍️ Zapsat účtenku ručně
//  Otevře stejný editor jako po skenu, jen prázdný: obchod, datum, položky (➕ Přidat položku),
//  kategorie, čárové kódy (📷 u položky), peněženka. Uložení = stejná cesta jako po skenu
//  (jedna účtenka, jedna transakce). AI se nevolá → nepočítá se do limitu skenů.
//  Celkem = součet položek (printedTotal zůstává prázdné, kontrola součtu nemá s čím porovnat).
// ══════════════════════════════════════════════════════
function rcptRucniUctenka(dnes) {
  const d = dnes ? new Date(dnes) : new Date();
  const den = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const nk = typeof rpNakupCat === 'function' ? rpNakupCat() : null;
  return { store: '', date: den, total: null, rucne: true, category: '',
    items: [{ name: '', price: 0, qty: 1, itemCatId: (nk && nk.id) || '', itemCat: (nk && nk.name) || 'Nákup' }] };
}
function rcptRucne() {
  const preview = document.getElementById('receiptPreview'), status = document.getElementById('receiptStatus');
  if (!preview) return;
  if (preview.style.display !== 'none' && preview.querySelector('#receiptEditForm') && typeof confirm === 'function'
      && !confirm('Rozpracovanou účtenku zahodit a začít ruční zápis?')) return;
  const receipt = rcptRucniUctenka();
  window._rpScanFoto = null;
  _lastReceiptResult = { receipt, n: 1 };
  if (status) status.style.display = 'none';
  preview.style.display = 'block';
  preview.innerHTML = buildReceiptPreviewHTML(receipt, 1);
  setTimeout(() => {
    initReceiptEditor();
    const st = document.getElementById('rp_store'); if (st) { st.focus(); if (st.scrollIntoView) st.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }, 50);
}
Object.assign(window, { rcptRucne, rcptRucniUctenka });

// ══════════════════════════════════════════════════════
//  JEDNA ÚČTENKA = JEDNA TRANSAKCE  (oprava S22, Milan)
//
//  Co se stalo: v6.88 (S9) byla funkce přepsána na „multi-transakce: každá
//  skupina položek stejné kategorie = samostatná transakce". Zadání TODO-014
//  ale znělo jinak – šlo o KATEGORIZACI (učení obchodník→kategorie pro importy,
//  bankovní výpisy, AI rádce a účtenky). Dělení nákupu na víc transakcí si
//  nikdo nepřál, přišlo to jako vedlejší produkt: přes kategorie na položkách
//  se to dalo udělat snadno, tak to vzniklo.
//
//  Roky to nevadilo, protože bez naučených přiřazení spadly položky do jedné
//  skupiny a transakce byla jedna. Jakmile se učení rozběhlo, vyrobil jeden
//  nákup v Kauflandu sedm řádků – a celková zaplacená částka, tedy to hlavní,
//  co člověk chce vidět, nebyla nikde.
//
//  Nyní: JEDNA transakce za celou účtenku, ve výši toho, co bylo skutečně
//  zaplaceno. Kategorie se NEZTRÁCEJÍ – žijí dál na položkách v `receiptItems`
//  a statistiky i Inflace z nich čtou stejně jako dřív. Učení mapování zůstává
//  beze změny: ukládá se za každou položku i za obchod.
// ══════════════════════════════════════════════════════
//  S23: výchozí peněženka pro účtenku – stejná logika jako u ruční transakce
//  (Nastavení → výchozí peněženka, jinak první aktivní).
function rpDefaultWalletId(){
  const ws = (typeof getWallets==='function') ? getWallets(getData()) : (S.wallets||[]);
  if(!ws.length) return '';
  const pref = (typeof _settings!=='undefined' && _settings && _settings.defWallet) || '';
  return ws.some(w=>w.id===pref) ? pref : ws[0].id;
}
window.rpDefaultWalletId = rpDefaultWalletId;

//  S23: JEDNORÁZOVÁ OPRAVA starších transakcí z účtenek bez peněženky.
//  Doplní se JEN když je peněženka jediná – pak není o čem rozhodovat.
//  Při více peněženkách appka neví, čím se platilo, a hádat nebude (SKILL 31);
//  doplní se při nejbližším uložení účtenky z editoru.
function rpFixReceiptTxWallets(){
  const ws = (typeof getWallets==='function') ? getWallets(getData(), true) : (S.wallets||[]);
  if(ws.length !== 1 || !Array.isArray(S.transactions)) return 0;
  let n = 0;
  S.transactions.forEach(t => {
    if(t && !t.wallet && !t.rcptCast && (t.receiptItems || t.receiptStore) && t.type==='expense'){ t.wallet = ws[0].id; n++; }   // v12.35: části rozdělené účtenky peněženku nemají
  });
  return n;
}
window.rpFixReceiptTxWallets = rpFixReceiptTxWallets;

function addReceiptAsTx(receipt) {
  const D = getData();
  if(!S.transactions) S.transactions=[];
  if(!S.receipts) S.receipts=[];

  const items = receipt.items||[];
  const date = receipt.date||(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  const store = receipt.store||'Nákup';

  //  Položky s dopočítanou řádkovou cenou (lineTotal má přednost – nese slevu).
  const polozky = items.map(it => ({
    ...it,
    lineTotal: (it.lineTotal != null && isFinite(it.lineTotal))
      ? (parseFloat(it.lineTotal)||0)
      : (parseFloat(it.price)||0) * (parseFloat(it.qty)||1),
  }));

  //  Kategorie transakce = ta, ve které je nejvíc peněz. Zbytek zůstává
  //  na položkách, takže se nic neztratí, jen se to nerozseká na víc řádků.
  const podleKat = {};
  polozky.forEach(it => {
    const k = it.itemCatId || '';
    if(!podleKat[k]) podleKat[k] = 0;
    podleKat[k] += it.lineTotal;
  });
  let hlavniCatId = '';
  let nejvic = -1;
  Object.keys(podleKat).forEach(k => { if(k && podleKat[k] > nejvic){ nejvic = podleKat[k]; hlavniCatId = k; } });

  //  Bez položek (nebo bez kategorií u nich) se sáhne po naučeném mapování
  //  obchodu a teprve pak po rozumném výchozím nastavení.
  if(!hlavniCatId){
    const cached = lookupCategoryMapping(store);
    const cat = cached ? D.categories?.find(c=>c.id===cached.catId) : null;
    const fallbackCat = cat
      || D.categories?.find(c=>c.name.includes('Jídlo')||c.name.includes('Nákup'))
      || D.categories?.[0];
    hlavniCatId = fallbackCat?.id || '';
  }

  //  ČÁSTKA = co bylo SKUTEČNĚ ZAPLACENO. U hotovostních účtenek se liší od
  //  součtu položek o zaokrouhlení na koruny (SOUČET 122,60 · CELKEM 123,00) –
  //  a z účtu odešlo to druhé. Součet položek je záloha, když částka chybí.
  const soucetPolozek = Math.round(polozky.reduce((a,it)=>a+it.lineTotal, 0)*100)/100;
  const castka = (receipt.total != null && isFinite(receipt.total) && receipt.total > 0)
    ? Math.round(receipt.total*100)/100
    : soucetPolozek;

  const nazvy = polozky.map(it=>it.name).filter(Boolean).join(', ');
  const _addedAt = Date.now();   // S25: vazba účtenka ↔ transakce (receiptAddedAt = addedAt účtenky)
  S.transactions.push({
    id: genTxId(),
    receiptAddedAt: _addedAt,
    name: store,
    amount: castka, amt: castka,
    type: 'expense',
    wallet: (receipt.wallet && (S.wallets||[]).some(w=>w.id===receipt.wallet)) ? receipt.wallet
      : ((typeof rpDefaultWalletId==='function' && rpDefaultWalletId()) || undefined),
    date, catId: hlavniCatId, category: hlavniCatId,
    ...(receipt.payType ? { payType: receipt.payType } : {}),   // v12.70: typ platby z editoru (karta, hotovost…)
    subcat: polozky.find(it=>it.itemSubcat)?.itemSubcat || '',
    tags: [...new Set(polozky.map(it=>it.tag).filter(Boolean))].join(', '),   // v12.54: čárka – druh může mít víc slov
    note: polozky.length
      ? `📸 Naskenováno · ${polozky.length} pol.: ${nazvy.slice(0,60)}${nazvy.length>60?'…':''}`
      : `📸 Naskenováno`,
    //  Kategorie a ceny JEDNOTLIVÝCH položek – odsud čtou statistiky, Inflace
    //  i Detektor. Rozpad se neztrácí, jen nezakládá vlastní transakce.
    receiptItems: polozky.map(it=>({
      name: it.name, price: it.price, qty: it.qty, unit: it.unit||'ks',
      lineTotal: it.lineTotal, tag: it.tag||'', discount: parseFloat(it.discount)||0,
      itemCatId: it.itemCatId||'', itemSubcat: it.itemSubcat||'',
      ...(Array.isArray(it.temata) && it.temata.length ? { temata: it.temata.slice() } : {}),       // S28 (v12.20): ⭐ téma
      ...(Array.isArray(it.temataNe) && it.temataNe.length ? { temataNe: it.temataNe.slice() } : {}),
      ...(it.ean ? { ean: it.ean } : {}),     // S24 (TODO-308)
      ...(it.baleni ? { baleni: it.baleni } : {}),   // S25: gramáž zvlášť
      ...(it.baleniZdroj ? { baleniZdroj: it.baleniZdroj } : {}),   // S26: odkud gramáž je (ruční má přednost)
      ...(it.nazev ? { nazev: it.nazev } : {}),   // v12.42: tvůj název položky (it.name zůstává doslova z účtenky)
      ...(Array.isArray(it.tagy) && it.tagy.length ? { tagy: it.tagy.slice() } : {}),   // v12.42: modré tagy položky
      ...(it.poznamka ? { poznamka: it.poznamka } : {}),   // v12.42: poznámka k položce
    })),
    receiptDate: receipt.date || '',
    ...(Array.isArray(receipt.tagy) && receipt.tagy.length ? { tagyNakup: receipt.tagy.slice() } : {}),   // v12.42: modré tagy celého nákupu
    ...(receipt.poznamka ? { poznamkaNakup: String(receipt.poznamka) } : {}),                            // v12.42: poznámka k celému nákupu
    receiptStore: receipt.store || '',
    //  Zaokrouhlení si držíme zvlášť, ať je při zpětné kontrole jasné, proč
    //  částka nesedí na součet položek na haléř.
    receiptRounding: (receipt.subtotal != null && isFinite(receipt.subtotal))
      ? Math.round((castka - receipt.subtotal)*100)/100 : 0,
  });
  let addedCount = 1;

  //  UČENÍ MAPOVÁNÍ (TODO-014). S24 (TODO-312): pamatuje se jen ROZHODNUTÍ –
  //  ruční změna (_rucne) nebo potvrzení dřívější volby (_fromMemory).
  //  Dřív se ukládalo všechno, i odhad z klíčových slov a „nevím" = Nákup;
  //  takový záznam pak navždy přebíjel komunitní mapu, i když ji admin opravil.
  //  Návrh z mapy, který uživatel nechal být, se neukládá – položka se dál
  //  řídí mapou a dostane i její pozdější opravy.
  polozky.forEach(it => {
    if(!it.name || !it.itemCatId) return;
    //  v12.80: jen kategorie, podkategorie položky se nepamatuje (bývá podle obchodu)
    if(it._rucne) saveCategoryMapping(it.name, it.itemCatId, '', 'uzivatel');
    else if(it._fromMemory) saveCategoryMapping(it.name, it.itemCatId, '');
  });
  if(store && hlavniCatId) saveCategoryMapping(store, hlavniCatId, '');

  //  S25 (v11.48): účtenka dostane stálé id – synchronizace z Firebase nahrazuje objekty v S,
  //  takže pozdější zápis (uschovaná fotka) musí účtenku najít podle id, ne podle odkazu.
  S.receipts.unshift({...receipt, id: receipt.id || ('rc' + _addedAt.toString(36) + Math.random().toString(36).slice(2, 6)), addedAt:_addedAt});
  // S25: automatické uschování fotek ze skenu (Analýza účtenek → editor → „uschovávat automaticky“)
  { const _ul = S.receipts[0], _tok = _ul._scanTok; delete _ul._scanTok; delete _ul._payTypeZmena;
    if (_tok && typeof rpArchivAuto === 'function') rpArchivAuto(_ul, _tok);
    if (typeof cenyOdeslat === 'function') cenyOdeslat(_ul); }   // S25: anonymní ceny po krajích (lze vypnout v Nastavení)
  if(receipt.items?.length && typeof publishPricesToCatalog === 'function') {
    publishPricesToCatalog(receipt.items, store, date);
  }
  if(S.receipts.length>5000) S.receipts=S.receipts.slice(0,5000);

  // TODO-014+: Aktualizuj itemStats v Firebase
  updateItemStats(items, date).catch(e=>console.warn('itemStats update failed:', e));

  const savePromise = save();
  _lastReceiptResult = null;
  const preview = document.getElementById('receiptPreview');
  const status = document.getElementById('receiptStatus');
  //  S26 (v11.70): editor vyprázdnit, ne jen skrýt – jinak v DOM zůstanou jeho id a příští editor z Historie kreslí položky do něj
  if(preview) { preview.style.display='none'; preview.innerHTML=''; }
  if(typeof window !== 'undefined') window._editReceipt = null;
  //  S26 (v11.70, Milan: „OXALIS účtenku nikde v historii nevidím“): datum ve zprávě – účtenka se
  //  zařadí podle data na účtence, a když ho AI přečte jinak, je hned vidět kam.
  const _d = date ? new Date(date + 'T12:00:00') : null, _dnes = new Date();
  const _dTxt = _d && !isNaN(_d) ? `${_d.getDate()}. ${_d.getMonth()+1}. ${_d.getFullYear()}` : '';
  const _dJinde = _d && !isNaN(_d) && (_d.getMonth() !== _dnes.getMonth() || _d.getFullYear() !== _dnes.getFullYear());
  if(status) { status.style.display='block'; status.innerHTML=`<div class="insight-item good"><div class="insight-icon">✅</div><div class="insight-text">Přidána <strong>1 transakce</strong> za ${fmtP(castka)} Kč${_dTxt ? ` s datem <strong>${_dTxt}</strong>` : ''}${polozky.length?` · ${polozky.length} položek s kategoriemi`:''}. Uloženo do AI paměti.${_dJinde ? `<div style="margin-top:4px;color:var(--debt)">📅 Je v jiném měsíci než dnes – v Transakcích je pod měsícem ${typeof CZ_M!=='undefined' ? CZ_M[_d.getMonth()] : ''} ${_d.getFullYear()}. Datum špatně? Oprav ho v Historii tlačítkem ✎.</div>` : ''}</div></div>`; }
  if(typeof rcptHistorieObnov === 'function') rcptHistorieObnov();
  return savePromise;
}

// S12.1j: součet slev na účtence (z it.discount extrahovaných AI analýzou)
function receiptSavings(rec){
  if(!rec || !Array.isArray(rec.items)) return 0;
  //  v12.98 (TODO-409): + 🎟️ sleva na celý nákup (samostatný řádek)
  return rec.items.reduce((a,it)=>a+(parseFloat(it&&it.discount)||0),0) + (typeof receiptSlevaNakup==='function' ? receiptSlevaNakup(rec) : 0);
}

// ══════════════════════════════════════════════════════
//  S12.1d: TREND OBCHODŮ (Nákupní DNA)
//  „Logo" obchodu = barevný badge s iniciálou; známé CZ
//  řetězce mají firemní barvu. Spojnicový graf top 4
//  obchodů za 6 měsíců – osy, mřížka, legenda, touch tooltip.
// ══════════════════════════════════════════════════════
const STORE_BRAND_COLORS = {
  'lidl':'#0050aa','kaufland':'#e10915','albert':'#00963f','billa':'#fdd900',
  'tesco':'#00539f','penny':'#cd1414','globus':'#f77f00','coop':'#f58220',
  'dm':'#1a3c8b','rossmann':'#c8102e','teta':'#e6007e','ikea':'#0058a3',
  'alza':'#11a44c','datart':'#e2001a','lekarna':'#2e8b57','benzina':'#00b050',
  'orlen':'#e30613','shell':'#fbce07','omv':'#003a7d','mol':'#e30613',
};
function storeBrandColor(store){
  const n = String(store||'').toLowerCase();
  for(const k in STORE_BRAND_COLORS){ if(n.includes(k)) return STORE_BRAND_COLORS[k]; }
  let h = 0; for(let i=0;i<n.length;i++) h = (h*31 + n.charCodeAt(i)) >>> 0;
  return ['#60a5fa','#fbbf24','#a78bfa','#34d399','#fb923c','#f87171','#4ade80'][h % 7];
}
function storeBadgeHTML(store, color){
  const c = color || (typeof obchodBarva === 'function' ? obchodBarva(store) : storeBrandColor(store));   // v12.07: zapamatovaná barva obchodu – stejná v tabulce i grafu
  const ini = String(store||'?').trim().charAt(0).toUpperCase() || '?';
  return '<span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:'+c+';color:#fff;font-size:.58rem;font-weight:800;margin-right:5px;flex-shrink:0;vertical-align:-3px">'+ini+'</span>';
}

// Top 4 obchody dle celkové útraty → série útrat za posledních 6 měsíců
function buildStoreTrendData(receipts){
  const now = new Date();
  const months = [];
  for(let i=5;i>=0;i--){
    let m = now.getMonth()-i, y = now.getFullYear(); while(m<0){m+=12;y--;}
    months.push({m, y, label: (m+1)+'/'+String(y).slice(2)});
  }
  // S12.1g: dedup názvů (case/diakritika: „Můj obchod" = „MOJ OBCHOD"), řazení dle POČTU
  // návštěv (ne útraty) – jednorázové velké faktury (vodárny apod.) graf nezaplevelí.
  //  v12.05: klíč = sjednocený název obchodu (normalizeStoreName), stejně jako „Obchody v měsíci“
  const normKey = s => normalizeStoreName(s||'?').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const agg = {}; // key → {name, visits, total, byMonth:{m-y: sum}}
  receipts.forEach(rr=>{
    if(!rr.date) return;
    const k = normKey(rr.store);
    if(!agg[k]) agg[k] = {name: normalizeStoreName(rr.store||'?'), visits:0, total:0, byMonth:{}};
    agg[k].visits++; agg[k].total += (rr.total||0);
    const d = new Date(rr.date+'T12:00:00');
    const mk = d.getMonth()+'-'+d.getFullYear();
    agg[k].byMonth[mk] = (agg[k].byMonth[mk]||0) + (rr.total||0);
  });
  const top = Object.values(agg)
    .sort((a,b)=>b.total-a.total)                   // řadit dle celkové sumy
    .slice(0,4);
  //  v12.05 (Milan: „bylo by fajn mít i jiné barvy než červenou“): Penny, Kaufland, MOL i Albert
  //  mají firemní červenou → čáry nešly rozlišit. Barva značky jen u prvního, další dostane
  //  volnou barvu z palety (graf i legenda berou barvu ze série).
  const PALETA = ['#60a5fa','#fbbf24','#a78bfa','#34d399','#fb923c','#f472b6','#22d3ee','#4ade80'];
  const pouzite = [];
  const _blizko = (a, b) => { const h = x => [1,3,5].map(i => parseInt(x.slice(i, i+2), 16));
    try { const [p, q] = [h(a), h(b)]; return Math.abs(p[0]-q[0]) + Math.abs(p[1]-q[1]) + Math.abs(p[2]-q[2]) < 120; } catch(e) { return a === b; } };
  const series = top.map(a=>{
    const values = months.map(({m,y})=>Math.round(a.byMonth[m+'-'+y]||0));
    return {store: a.name, values};
  }).filter(s=>s.values.some(v=>v>0)).map(s=>{
    let c = storeBrandColor(s.store);
    if (!/^#[0-9a-f]{6}$/i.test(c) || pouzite.some(u => _blizko(u, c))) c = PALETA.find(x => !pouzite.some(u => _blizko(u, x))) || c;
    pouzite.push(c);
    return Object.assign(s, {color: c});
  });
  return {months, series};
}

function drawStoreTrendChart(id, data){
  const canvas = document.getElementById(id); if(!canvas) return;
  const draw = ()=>{
    const cw = canvas.clientWidth || canvas.parentElement?.clientWidth || 0;
    if(!cw){ requestAnimationFrame(draw); return; } // skrytý tab má clientWidth=0
    const dpr = window.devicePixelRatio||1, H = 190;
    canvas.width = cw*dpr; canvas.height = H*dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr,dpr);
    const pad = {l:52, r:10, t:12, b:24};
    const W = cw, n = data.months.length;
    const maxV = Math.max(...data.series.flatMap(s=>s.values), 1);
    const x = i => pad.l + (n<=1?0:(W-pad.l-pad.r)*i/(n-1));
    const y = v => pad.t + (H-pad.t-pad.b)*(1 - v/maxV);
    ctx.clearRect(0,0,W,H);
    // mřížka + Y popisky (Kč)
    ctx.font = '9.5px Instrument Sans'; ctx.fillStyle = '#a8aec8'; ctx.textAlign = 'right';
    for(let g=0; g<=3; g++){
      const v = Math.round(maxV*g/3), yy = y(v);
      ctx.strokeStyle = 'rgba(168,174,200,.14)'; ctx.beginPath();
      ctx.moveTo(pad.l, yy); ctx.lineTo(W-pad.r, yy); ctx.stroke();
      ctx.fillText(_cNum(v), pad.l-7, yy+3);
    }
    // X popisky (měsíce)
    ctx.textAlign = 'center';
    data.months.forEach((mo,i)=>ctx.fillText(mo.label, x(i), H-7));
    // čáry + badge s iniciálou obchodu na každém průsečíku (S12.1g)
    data.series.forEach(s=>{
      ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.beginPath();
      s.values.forEach((v,i)=>{ i===0?ctx.moveTo(x(i),y(v)):ctx.lineTo(x(i),y(v)); });
      ctx.stroke();
    });
    // badge kreslit až PO všech čarách, ať je nepřekrývají
    data.series.forEach(s=>{
      const ini = String(s.store||'?').trim().charAt(0).toUpperCase();
      s.values.forEach((v,i)=>{
        if(v <= 0) return;                       // nulové měsíce bez badge (jen čára)
        const px2 = x(i), py2 = y(v);
        ctx.beginPath(); ctx.arc(px2, py2, 7, 0, Math.PI*2);
        ctx.fillStyle = s.color; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(15,17,28,.9)'; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px Instrument Sans';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ini, px2, py2 + 0.5);
      });
    });
    ctx.textBaseline = 'alphabetic';
    // tooltip (myš + dotyk přes attachChartTouch)
    canvas.onmousemove = function(e){
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX-rect.left;
      let idx = 0, best = 1e9;
      for(let i=0;i<n;i++){ const d=Math.abs(mx-x(i)); if(d<best){best=d; idx=i;} }
      draw();
      requestAnimationFrame(()=>{
        const ctx2 = canvas.getContext('2d');
        //  v12.11 (Milan: „špatné zobrazení při kliknutí do grafu na značku obchodu“): draw() už měřítko dpr
        //  nastavilo, druhé scale(dpr) ho zdvojnásobilo – na telefonu (dpr 3) byla bublina 3× větší a mimo graf.
        ctx2.save(); ctx2.setTransform(dpr,0,0,dpr,0,0);
        ctx2.strokeStyle = 'rgba(232,234,242,.45)'; ctx2.setLineDash([3,3]);
        ctx2.beginPath(); ctx2.moveTo(x(idx), pad.t); ctx2.lineTo(x(idx), H-pad.b); ctx2.stroke(); ctx2.setLineDash([]);
        const lines = data.series.map(s=>({t:s.store.slice(0,14)+': '+fmtB(s.values[idx]), c:s.color, v:s.values[idx]}))
          .filter(l=>l.v>0);
        if(!lines.length){ ctx2.restore(); return; }
        const bw = 152, bh = 18+lines.length*14;
        let bx = x(idx)+10; if(bx+bw > W-pad.r) bx = x(idx)-bw-10;
        ctx2.fillStyle = 'rgba(20,23,38,.95)'; ctx2.strokeStyle = 'rgba(168,174,200,.3)';
        ctx2.beginPath();
        (ctx2.roundRect ? ctx2.roundRect(bx, pad.t, bw, bh, 7) : ctx2.rect(bx, pad.t, bw, bh));
        ctx2.fill(); ctx2.stroke();
        ctx2.textAlign = 'left'; ctx2.font = '10px Instrument Sans';
        ctx2.fillStyle = '#e8eaf2'; ctx2.fillText(data.months[idx].label, bx+9, pad.t+13);
        lines.forEach((l,li)=>{
          ctx2.fillStyle = l.c; ctx2.fillRect(bx+9, pad.t+20+li*14, 8, 8);
          ctx2.fillStyle = '#c2c7da'; ctx2.fillText(l.t, bx+22, pad.t+28+li*14);
        });
        ctx2.restore();
      });
    };
    canvas.onmouseleave = function(){ draw(); };
    canvas._nakresleno = true;
    // S12.1g: dotyk napřímo (touch-action:pan-y = svislý scroll zůstává, tah prstem = scrub)
    if(!canvas._touchBound){
      canvas._touchBound = true;
      canvas.style.touchAction = 'pan-x pan-y pinch-zoom';
      const fire = (ev)=>{
        const t = ev.touches && ev.touches[0]; if(!t) return;
        if(typeof canvas.onmousemove === 'function') canvas.onmousemove({clientX:t.clientX, clientY:t.clientY});
      };
      canvas.addEventListener('touchstart', fire, {passive:true});
      canvas.addEventListener('touchmove',  fire, {passive:true});
    }
  };
  //  v12.11: viditelný graf kreslit hned (dřív vždy až v dalším snímku → krátce prázdná plocha)
  if (canvas.clientWidth) draw(); else requestAnimationFrame(draw);
}

// ══════════════════════════════════════════════════════

// Otevři konkrétní účtenku v Historii podle data+obchodu (z transakce s 📷)
//  v12.08: volitelně přímo index účtenky (z karty výrobku) a název položky, která se v editoru zvýrazní.
//  v12.39 (Milan: „transakce z 2. 10. za 196,30 Kč – dal jsem upravit, ale nebyla nalezena v historii“):
//  Historie ukazuje každou účtenku JEN JEDNOU (rcptUnikatni – stejný obchod, den, částka a počet položek).
//  Transakce ale mohla patřit k druhé, skryté kopii → řádek rcpt_hist_<pozice> v Historii nebyl a appka
//  jen hlásila „nenalezena“. Teď: 1) skrytá kopie se otevře v řádku viditelné kopie (upravuje se ta,
//  ke které transakce patří), 2) na pomalém telefonu se na vykreslení Historie počká (až ~1,5 s),
//  3) když účtenka v Historii opravdu není, zavolá se naNenalezeno (transakce se otevře ve formuláři).
function rcptSlotPro(idx) {
  if(document.getElementById('rcpt_hist_' + idx)) return idx;
  const R = S.receipts || [], r = R[idx]; if(!r) return -1;
  const k = rcptUnikKlic(r);
  const j = R.findIndex(x => x && rcptUnikKlic(x) === k);
  return (j >= 0 && document.getElementById('rcpt_hist_' + j)) ? j : -1;
}
function openReceiptInHistory(date, store, primoIdx, polozka, naNenalezeno) {
  // Najdi index PŘEDEM
  const idx = primoIdx != null && (S.receipts||[])[primoIdx] ? primoIdx : (S.receipts||[]).findIndex(r =>
    (r.date||'')===date && (r.store||'').toLowerCase()===(store||'').toLowerCase());
  showPage('uctenky');
  // Nastav aktivní tab na history PŘED renderem
  if(typeof _activeUctenkyTab !== 'undefined') _activeUctenkyTab = 'history';
  setTimeout(() => {
    const histBtn = document.getElementById('utab-history');
    if(histBtn) switchUctenkyTab('history', histBtn);
    let pokus = 0;
    const otevri = () => {
      if(idx < 0) { if(typeof naNenalezeno === 'function') naNenalezeno(); return; }
      const slotIdx = rcptSlotPro(idx);
      if(slotIdx < 0) {
        if(++pokus < 8) { setTimeout(otevri, 180); return; }   // Historie se ještě kreslí
        if(typeof naNenalezeno === 'function') naNenalezeno();
        else if(typeof showToast==='function') showToast('Účtenka nebyla v historii nalezena');
        return;
      }
      // Otevři editor té účtenky (v řádku její viditelné kopie, je-li sama skrytá)
      editReceiptFromHistory(idx, typeof rcptKlic === 'function' ? rcptKlic(S.receipts[idx]) : undefined, slotIdx);
      setTimeout(()=>{ const s2=document.getElementById('rcpt_hist_'+slotIdx); if(!s2) return;
        //  v12.08: položka z karty výrobku – najít ji v editoru, zvýraznit a posunout na ni
        const pol = polozka ? [...s2.querySelectorAll('input')].find(x => x.value === polozka) : null;
        if(pol) { pol.scrollIntoView({behavior:'smooth', block:'center'}); pol.style.outline = '2px solid #fbbf24'; pol.style.outlineOffset = '1px'; }
        else s2.scrollIntoView({behavior:'smooth', block:'center'}); }, 150);
    };
    setTimeout(otevri, 250);
  }, 200);
}
window.openReceiptInHistory = openReceiptInHistory;
//  S28 (v12.34, Milan: „editace v Transakci byla přesměrována na účtenku z obchodu a nyní edituješ přímo
//  v transakcích… dole vidíš modré tagy, které jsou ve skutečnosti zelené štítky“): transakce naskenované
//  účtenky se upravuje VŽDY v editoru účtenky (položky, kategorie i podkategorie položek, zelené štítky).
//  Formulář transakce by její zelené štítky uložil jako modré tagy a kategorii položek by nepoznal.
//  Účtenka se hledá podle pevné vazby (receiptAddedAt), u starších podle data a obchodu.
function rcptJeTxUctenky(t) {
  if (!t) return false;
  if (t.rcptCast || t.rcptSplit) return true;   // v12.35: rozdělená transakce účtenky (rodič i části)
  return !t.splitParent && !!((Array.isArray(t.receiptItems) && t.receiptItems.length) || t.receiptAddedAt);
}
function openReceiptForTx(id) {
  let t = (S.transactions || []).find(x => x && x.id == id); if (!t) return false;
  if (t.rcptCast) t = rcptRodicTx(S, t) || t;   // v12.35: část rozdělené účtenky → účtenka jejího rodiče
  const R = S.receipts || [];
  let i = t.receiptAddedAt ? R.findIndex(r => r && r.addedAt === t.receiptAddedAt) : -1;
  if (i < 0 && typeof rcptNajdiTx === 'function') i = R.findIndex(r => r && rcptNajdiTx(r, S) === t);
  if (i < 0) i = R.findIndex(r => r && (r.date || '') === (t.receiptDate || '') && String(r.store || '').toLowerCase() === String(t.receiptStore || '').toLowerCase());
  if (i < 0) return false;
  //  v12.39: účtenka v Historii není → otevře se formulář transakce (dřív jen hláška a nešlo nic upravit)
  openReceiptInHistory(R[i].date, R[i].store, i, undefined, () => {
    if (typeof showPage === 'function') showPage('transakce');
    if (typeof showToast === 'function') showToast('Účtenku k této platbě jsem v Historii nenašel – otevírám transakci');
    if (typeof editTx === 'function') setTimeout(() => editTx(t.id, true), 120);
  });
  return true;
}
Object.assign(window, { rcptJeTxUctenky, openReceiptForTx, rcptSlotPro });

// Re-sync tagů + receiptItems z editované účtenky do propojených transakcí
// (transakce mají receiptDate + receiptStore z addReceiptAsTx)
function syncReceiptToTransactions(r, stare) {
  if(!r || !S.transactions) return 0;
  //  S28 (v12.33, Milan: „jak to, že se mi v transakcích nezobrazuje transakce z naskenované účtenky 1. 10. 2026?“):
  //  transakce se k účtence hledala JEN podle data a obchodu. Když se v editoru datum nebo obchod opravily
  //  (↔ Prohodit den a měsíc, překlep v názvu obchodu), už se nenašla – účtenka měla nové datum, transakce
  //  zůstala se starým (třeba v lednu místo v říjnu) a dál se jí nic nepropsalo, přestože editor hlásil
  //  „změny promítnuty i do transakcí“. Teď: 1) pevná vazba receiptAddedAt = addedAt účtenky (od S25),
  //  2) u starších transakcí datum + obchod PŘED úpravou (stare), 3) nakonec nové datum + obchod.
  //  Datum a obchod se do transakce propíšou.
  const lc = x => String(x || '').toLowerCase();
  let linked = r.addedAt ? S.transactions.filter(t => t && !t.rcptCast && t.receiptAddedAt === r.addedAt) : [];
  //  záloha podle data a obchodu: jen transakce bez pevné vazby (nebo účtenka bez addedAt) – ne transakce JINÉ účtenky
  //  v12.35: ani části rozdělené účtenky – ty skládá rcptRozdelTx z rodiče
  const volna = t => t && !t.rcptCast && (!t.receiptAddedAt || !r.addedAt);
  if(!linked.length && stare) linked = S.transactions.filter(t => volna(t) && t.receiptDate === stare.date && lc(t.receiptStore) === lc(stare.store));
  if(!linked.length) linked = S.transactions.filter(t => volna(t) && t.receiptDate === r.date && lc(t.receiptStore) === lc(r.store));
  if(!linked.length) return 0;
  linked.forEach(t => {
    const stObchod = t.receiptStore || '';
    if(r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) {
      //  v12.40 (Milan: „transakce byla 29. 9., ale vidím ji 2. 10., i když účtenka hovoří jasně“): datum
      //  transakce jde s účtenkou VŽDY – doklad je pravda. Dřív jen když t.date = staré datum účtenky, takže
      //  jednou rozjeté datum už se nikdy nesrovnalo.
      t.date = r.date;
      t.receiptDate = r.date;
    }
    if(r.store) {
      if(!t.name || t.name === stObchod) t.name = r.store;   // název transakce = obchod, pokud nebyl přepsán
      t.receiptStore = r.store;
    }
    if(r.addedAt && !t.receiptAddedAt) t.receiptAddedAt = r.addedAt;   // starší transakce dostane pevnou vazbu
  });
  //  FIX (audit S22): DVĚ VADY, OBĚ DŮSLEDEK PŘECHODU NA JEDNU TRANSAKCI (v10.73).
  //
  //  1) Filtr `it.itemCatId === t.catId` pocházel z doby, kdy každá transakce
  //     nesla JEN položky své kategorie. Dnes je transakce jedna a nese
  //     všechny – po editaci účtenky by si tedy ponechala jen položky hlavní
  //     kategorie a zbytek rozpadu by zmizel. U Kauflandu se čtyřiceti
  //     položkami by po jedné úpravě zbyly třeba dvě.
  //
  //  2) Přestavěné položky zahazovaly `itemCatId` a `itemSubcat`. Od v10.73
  //     na nich kategorie ŽIJÍ – editace účtenky by je smazala a rozpad by
  //     zůstal beze smyslu.
  //
  //  Nově: jedna účtenka = jedna transakce, takže se přenášejí VŠECHNY položky
  //  se VŠEMI poli. Přenáší se i částka, jinak by se transakce po úpravě
  //  účtenky rozešla s tím, co je na dokladu.
  linked.forEach(t => {
    const itemsForTx = (r.items||[]);
    const tagSet = [...new Set(itemsForTx.map(it=>it.tag).filter(Boolean))];
    t.tags = tagSet.join(', ');         // v12.54: čárka (víceslovné druhy) · i prázdné – smazaný tag musí zmizet
    t.receiptItems = itemsForTx.map(it=>({
      name: it.name, price: it.price, qty: it.qty, unit: it.unit||'ks',
      lineTotal: (it.lineTotal != null && isFinite(it.lineTotal))
        ? it.lineTotal : (parseFloat(it.price)||0)*(parseFloat(it.qty)||1),
      tag: it.tag||'', discount: parseFloat(it.discount)||0,
      itemCatId: it.itemCatId||'', itemSubcat: it.itemSubcat||'',
      ...(Array.isArray(it.temata) && it.temata.length ? { temata: it.temata.slice() } : {}),       // S28 (v12.20): ⭐ téma
      ...(Array.isArray(it.temataNe) && it.temataNe.length ? { temataNe: it.temataNe.slice() } : {}),
      ...(it.ean ? { ean: it.ean } : {}),     // S24 (TODO-308)
      ...(it.baleni ? { baleni: it.baleni } : {}),   // S25: gramáž zvlášť
      ...(it.baleniZdroj ? { baleniZdroj: it.baleniZdroj } : {}),   // S26: odkud gramáž je (ruční má přednost)
      ...(it.nazev ? { nazev: it.nazev } : {}),   // v12.42: tvůj název položky (it.name zůstává doslova z účtenky)
      ...(Array.isArray(it.tagy) && it.tagy.length ? { tagy: it.tagy.slice() } : {}),   // v12.42: modré tagy položky
      ...(it.poznamka ? { poznamka: it.poznamka } : {}),   // v12.42: poznámka k položce
    }));
    //  v12.42: modré tagy a poznámka CELÉHO nákupu (smazané v editoru musí zmizet i z transakce)
    if (Array.isArray(r.tagy) && r.tagy.length) t.tagyNakup = r.tagy.slice(); else delete t.tagyNakup;
    if (r.poznamka) t.poznamkaNakup = String(r.poznamka); else delete t.poznamkaNakup;
    //  S23: peněženka – uživatelova volba v editoru, jinak doplnit chybějící.
    if(r.wallet && (S.wallets||[]).some(w=>w.id===r.wallet)) t.wallet = r.wallet;
    else if(!t.wallet && typeof rpDefaultWalletId==='function'){ const dw = rpDefaultWalletId(); if(dw) t.wallet = dw; }
    //  v12.95: ➕ část nákupu zaplacená jinou peněženkou (🎁 Edenred…) – drží ji transakce účtenky (rodič)
    if (typeof rpDalsiPlatne === 'function') { const dp = rpDalsiPlatne(r, t.wallet, r.total != null && isFinite(r.total) && r.total > 0 ? r.total : t.amount); if (dp) t.dalsiPlatby = dp; else delete t.dalsiPlatby; }
    //  v12.70: typ platby z editoru (prázdná volba nic nemaže – „neuvedeno“ u starší účtenky nic nevnucuje)
    if(r.payType) t.payType = r.payType; else if(r._payTypeZmena) delete t.payType;
    if(r.total != null && isFinite(r.total) && r.total > 0){
      const nova = Math.round(r.total*100)/100;
      t.amount = nova; t.amt = nova;
    }
    //  v12.35: kategorie a podkategorie položek → části transakce (rozdělení podle kategorií)
    if (typeof rcptRozdelTx === 'function') rcptRozdelTx(S, t);
  });
  return linked.length;
}
window.syncReceiptToTransactions = syncReceiptToTransactions;

// ══════════════════════════════════════════════════════
//  S28 (v12.35, Milan: „v editu účtenky může být více kategorií i podkategorií a Statistiky a další funkce
//  s tím musí počítat… proč se to nepřenese do Transakcí?“ → „ano, proveď… u starých i nových účtenek“).
//  ROZDĚLENÍ TRANSAKCE ÚČTENKY PODLE KATEGORIÍ POLOŽEK. Transakce účtenky měla jednu kategorii (tu
//  s nejvíc penězi) a rozpočty, Statistiky, reporty a limity četly jen ji – potraviny z účtenky s dárky se
//  počítaly do Dárků. Teď se transakce rozdělí stejně jako ruční ✂️ Rozdělit: rodič (splitParent) drží
//  zaplacenou částku, peněženku, vazbu na účtenku a tankování, části (rcptCast) nesou kategorii +
//  podkategorii a položky své skupiny. Rozdělené platby už všechny součty počítají správně (rodič se
//  vylučuje, části počítají), peněženka se odečte jednou (části peněženku nemají).
//   • skupina = kategorie + podkategorie položky; položka bez kategorie jde podle kategorie transakce,
//   • částka = zaplaceno (zaokrouhlení, vratné obaly a slevy rozpočítané poměrem k položkám, haléře sedí),
//     skupina bez kladné částky (jen vratná záloha) jde do největší,
//   • jedna skupina = žádné rozdělení, transakce dostane kategorii a podkategorii položek,
//   • id částí jsou odvozená z rodiče a skupiny → stejná na telefonu i na počítači, přepočet se neopakuje,
//   • přepočítává se při uložení účtenky a při každém uložení dat (staré účtenky, změny kategorií položek
//     v Mapě položek, oprava data), části bez rodiče se smažou.
//  Ruční rozdělení (bez rcptSplit) se nemění. Úprava a mazání jde přes účtenku (✎ / 📷 u části).
// ══════════════════════════════════════════════════════
const RCPT_CAST_POLE = ['payType', 'projectId', 'currency'];   // drží rodič, části je mají vždy stejné
const RCPT_CAST_START = ['priority', 'temata', 'temataNe'];      // část je dostane při vzniku, pak jsou její (hodnocení, ⭐ téma)
const _rcptKc2 = x => Math.round((parseFloat(x) || 0) * 100) / 100;
const _rcptItKc = it => (it && it.lineTotal != null && isFinite(it.lineTotal)) ? (parseFloat(it.lineTotal) || 0) : ((parseFloat(it && it.price) || 0) * (parseFloat(it && it.qty) || 1));
function _rcptHash(s) { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
function rcptCastiTx(D, p, index) {
  if (!p || !p.splitId) return [];
  if (index) return index[p.splitId] || [];
  return ((D && D.transactions) || []).filter(x => x && x.splitId === p.splitId && !x.splitParent);
}
function rcptRodicTx(D, t) {
  if (!t || !t.rcptCast || !t.splitId) return null;
  return ((D && D.transactions) || []).find(x => x && x.splitParent && x.splitId === t.splitId) || null;
}
//  Transakce účtenky, kterou appka smí rozdělit: výdaj s položkami, nebo už rozdělený rodič účtenky.
function rcptJeRozdelitelna(t) {
  if (!t || t.type !== 'expense' || t.rcptCast || t.isBalancing) return false;
  if (t.splitParent || t.splitId) return !!(t.rcptSplit && t.splitParent);   // ruční rozdělení se nemění
  return Array.isArray(t.receiptItems) && t.receiptItems.length > 0;
}
//  Rozdělí (nebo sjednotí) jednu transakci účtenky. Vrací true, když se něco změnilo.
function rcptRozdelTx(D, p, index) {
  D = D || (typeof S !== 'undefined' ? S : null);
  if (!D || !Array.isArray(D.transactions) || !rcptJeRozdelitelna(p)) return false;
  const pred = JSON.stringify(p);
  const casti = p.rcptSplit ? rcptCastiTx(D, p, index) : [];
  const predCasti = casti.map(c => JSON.stringify(c)).join('\n');
  //  položky: rodič (právě promítnutá účtenka nebo nerozdělená transakce), jinak jeho části v pořadí účtenky
  const bez = it => { const o = Object.assign({}, it); delete o.ri; return o; };
  let pol = (Array.isArray(p.receiptItems) && p.receiptItems.length)
    ? p.receiptItems.filter(Boolean).map(bez)
    : casti.reduce((a, c) => a.concat((c.receiptItems || []).filter(Boolean)), []).sort((a, b) => (a.ri || 0) - (b.ri || 0)).map(bez);
  if (!pol.length) return false;
  const zakl = p.catId || p.category || '', zaklSub = p.subcat || '';
  const mapa = new Map();
  const slevyNakup = [];
  pol.forEach((it, i) => {
    //  v12.98 (ADR-306): sleva na celý nákup nemá vlastní skupinu – částky skupin jdou poměrem ze zaplaceného
    if (typeof rcptJeSlevaNakup === 'function' && rcptJeSlevaNakup(it)) { slevyNakup.push(Object.assign(it, { ri: i })); return; }
    const c = it.itemCatId || zakl, s = it.itemCatId ? (it.itemSubcat || '') : zaklSub;
    const k = c + '|' + s;
    if (!mapa.has(k)) mapa.set(k, { k, catId: c, subcat: s, pol: [], kc: 0 });
    const g = mapa.get(k); g.pol.push(Object.assign(it, { ri: i })); g.kc += _rcptItKc(it);
  });
  let sk = [...mapa.values()].sort((a, b) => b.kc - a.kc);
  if (slevyNakup.length) { if (sk.length) sk[0].pol = sk[0].pol.concat(slevyNakup); else sk = [{ k: zakl + '|' + zaklSub, catId: zakl, subcat: zaklSub, pol: slevyNakup, kc: 0 }]; }
  const celkem = _rcptKc2(p.amount || p.amt);
  const czkP = typeof txCZK === 'function' ? txCZK(p, D) : celkem;
  const cizi = Math.abs(czkP - celkem) > 0.005;
  //  skupiny bez kladné částky (vratná záloha, samostatná sleva) a drobky, které by vyšly na 0 Kč → do největší
  const slouc = () => {
    for (let opak = 0; opak < 50 && sk.length > 1; opak++) {
      const soucet = sk.reduce((a, g) => a + g.kc, 0);
      const mala = sk.slice(1).find(g => !(g.kc > 0.004) || !(soucet > 0) || _rcptKc2(celkem * g.kc / soucet) < 0.01);
      if (!mala) break;
      sk[0].pol = sk[0].pol.concat(mala.pol); sk[0].kc += mala.kc; sk = sk.filter(g => g !== mala);
    }
  };
  slouc();
  const soucet = sk.reduce((a, g) => a + g.kc, 0);
  const tagy = list => [...new Set(list.map(it => it.tag).filter(Boolean))].join(', ');   // v12.54: čárka – druh může mít víc slov
  if (sk.length < 2 || !(celkem > 0) || !(soucet > 0) || !(sk[0].kc > 0)) {
    //  JEDNA SKUPINA (nebo nejde poměrem rozdělit): transakce bez rozdělení s položkami a kategorií položek
    if (p.rcptSplit) {
      const ids = new Set(casti.map(c => c.id));
      D.transactions = D.transactions.filter(t => !ids.has(t.id));
      delete p.splitId; delete p.splitParent; delete p.rcptSplit;
    }
    p.receiptItems = pol.map(bez);
    p.tags = tagy(pol);
    if (sk.length === 1 && sk[0].catId) {
      //  kategorie položek; podkategorie transakce zůstane, když ji položky nemají (ručně zadaná)
      const g = sk[0];
      if (p.catId !== g.catId) { p.catId = g.catId; p.category = g.catId; p.subcat = g.subcat; }
      else if (g.subcat && (p.subcat || '') !== g.subcat) p.subcat = g.subcat;
    }
    return JSON.stringify(p) !== pred || casti.length > 0;
  }
  //  ROZDĚLENÍ: částky poměrem, zbytek haléřů na největší skupinu
  let zb = celkem, zbC = _rcptKc2(czkP);
  sk.forEach((g, i) => { if (!i) return; g.amt = _rcptKc2(celkem * g.kc / soucet); zb -= g.amt; if (cizi) { g.czk = _rcptKc2(czkP * g.kc / soucet); zbC -= g.czk; } });
  sk[0].amt = _rcptKc2(zb); if (cizi) sk[0].czk = _rcptKc2(zbC);
  const splitId = p.splitId || ('rsplit_' + String(p.id).replace(/[^A-Za-z0-9_-]/g, ''));
  p.splitId = splitId; p.splitParent = true; p.rcptSplit = true;
  delete p.receiptItems; p.tags = '';
  const stare = {}; casti.forEach(c => { stare[c.id] = c; });
  const nove = new Set();
  sk.forEach(g => {
    const id = String(p.id) + 'c' + _rcptHash(g.k);
    nove.add(id);
    let c = stare[id];
    if (!c) {
      c = { id, note: '' };
      RCPT_CAST_START.forEach(k => { if (p[k] != null && p[k] !== '') c[k] = JSON.parse(JSON.stringify(p[k])); });
      D.transactions.push(c);
    }
    Object.assign(c, {
      name: p.name || p.receiptStore || 'Nákup', amount: g.amt, amt: g.amt, type: 'expense', date: p.date,
      catId: g.catId, category: g.catId, subcat: g.subcat, tags: tagy(g.pol),
      receiptItems: g.pol, receiptStore: p.receiptStore || '', receiptDate: p.receiptDate || '',
      splitId, splitParent: false, rcptCast: true,
    });
    delete c.wallet;   // peněženku drží jen rodič – zůstatek se odečte jednou
    RCPT_CAST_POLE.forEach(k => { if (p[k] != null && p[k] !== '') c[k] = JSON.parse(JSON.stringify(p[k])); else delete c[k]; });
    if (cizi) c.amtCZK = g.czk; else delete c.amtCZK;
  });
  const pryc = casti.filter(c => !nove.has(c.id));
  if (pryc.length) { const ids = new Set(pryc.map(c => c.id)); D.transactions = D.transactions.filter(t => !ids.has(t.id)); }
  const poCasti = D.transactions.filter(x => x && x.splitId === splitId && !x.splitParent).map(c => JSON.stringify(c)).join('\n');
  return JSON.stringify(p) !== pred || poCasti !== predCasti;
}
//  Všechny transakce účtenek (staré i nové). Idempotentní – volá se při každém uložení dat a po spuštění.
function rcptRozdelVse(D) {
  D = D || (typeof S !== 'undefined' ? S : null);
  if (!D || !Array.isArray(D.transactions)) return 0;
  if (typeof viewingUid !== 'undefined' && viewingUid) return 0;
  const index = {};
  D.transactions.forEach(t => { if (t && t.splitId && !t.splitParent) (index[t.splitId] = index[t.splitId] || []).push(t); });
  let n = 0;
  D.transactions.slice().forEach(t => { if (rcptJeRozdelitelna(t) && rcptRozdelTx(D, t, index)) n++; });
  //  části, jejichž rodič zmizel (smazaná transakce nebo účtenka), nesmí zůstat ve výdajích
  const rodice = new Set(D.transactions.filter(t => t && t.splitParent && t.splitId).map(t => t.splitId));
  const pocet = D.transactions.length;
  D.transactions = D.transactions.filter(t => !(t && t.rcptCast && !rodice.has(t.splitId)));
  return n + (pocet - D.transactions.length);
}
Object.assign(window, { rcptRozdelTx, rcptRozdelVse, rcptRodicTx, rcptCastiTx, rcptJeRozdelitelna });
//  S28 (v12.33): oprava už rozpojených dvojic. Účtenka, které se v editoru změnilo datum nebo obchod, měla
//  transakci dál se starým datem (Milan: účtenka Lidl 1. 10. 2026 v Transakcích chyběla). Transakce s pevnou
//  vazbou (receiptAddedAt) dostane datum a obchod účtenky – jen když si datum transakce nikdo nezměnil sám
//  (t.date = t.receiptDate). Idempotentní, volá se při ukládání (save).
function rcptOpravVazby(D) {
  D = D || (typeof S !== 'undefined' ? S : null);
  if (!D || !Array.isArray(D.receipts) || !Array.isArray(D.transactions)) return 0;
  if (typeof viewingUid !== 'undefined' && viewingUid) return 0;
  const podle = {};
  D.receipts.forEach(r => { if (r && r.addedAt) podle[r.addedAt] = r; });
  let n = 0;
  //  v12.40 (Milan: účtenka z 29. 9. 2026 – transakce v Transakcích 2. 10.): 1) datum transakce = datum účtenky
  //  VŽDY (dřív jen když transakce měla pořád staré datum účtenky – jednou rozjeté se už nesrovnalo);
  //  2) transakce, jejíž účtenka chybí (vazba vede na neexistující účtenku nebo žádná není), se znovu napojí
  //  na účtenku ze STEJNÉHO obchodu se STEJNOU částkou do ±7 dní, ke které žádná transakce nepatří – jen když
  //  je taková účtenka jediná. Pak dostane její datum, obchod a položky (syncReceiptToTransactions).
  D.transactions.forEach(t => {
    const r = t && !t.rcptCast && t.receiptAddedAt ? podle[t.receiptAddedAt] : null;
    if (!r || !r.date || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return;
    if (t.date !== r.date || t.receiptDate !== r.date) { t.date = r.date; t.receiptDate = r.date; n++; }
    if (r.store && t.receiptStore !== r.store) { if (!t.name || t.name === t.receiptStore) t.name = r.store; t.receiptStore = r.store; n++; }
  });
  const ns = x => typeof normalizeStoreName === 'function' ? normalizeStoreName(x) : String(x || '').toLowerCase().trim();
  const dny = (a, b) => Math.abs((Date.parse(String(a) + 'T12:00:00') - Date.parse(String(b) + 'T12:00:00')) / 864e5);
  const suma = r => r.total != null && isFinite(r.total) ? +r.total : (r.items || []).reduce((a, it) => a + (parseFloat(it.lineTotal) || 0), 0);
  const navazane = new Set(D.transactions.filter(t => t && !t.rcptCast && t.receiptAddedAt && podle[t.receiptAddedAt]).map(t => t.receiptAddedAt));
  const znovu = [];
  D.transactions.forEach(t => {
    if (!t || t.rcptCast || t.type !== 'expense' || (t.receiptAddedAt && podle[t.receiptAddedAt])) return;
    if (!t.receiptAddedAt && !t.receiptStore && !t.receiptDate) return;   // ruční transakce bez stopy účtenky se nepáruje
    const obchod = ns(t.receiptStore || t.name), kc = parseFloat(t.amount || t.amt) || 0;
    if (!obchod || !kc) return;
    const kand = D.receipts.filter(r => r && r.addedAt && !navazane.has(r.addedAt) && /^\d{4}-\d{2}-\d{2}$/.test(r.date || '')
      && ns(r.store) === obchod && Math.abs(suma(r) - kc) <= 0.01 && dny(r.date, t.date) <= 7);
    if (kand.length !== 1) return;
    const r = kand[0];
    t.receiptAddedAt = r.addedAt; t.date = r.date; t.receiptDate = r.date; if (r.store) t.receiptStore = r.store;
    navazane.add(r.addedAt); znovu.push(r); n++;
  });
  if (znovu.length && typeof syncReceiptToTransactions === 'function' && D === S) znovu.forEach(r => { try { syncReceiptToTransactions(r); } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'receipts:rcptOpravVazby');} });
  return n;
}
window.rcptOpravVazby = rcptOpravVazby;

// S17.13 (Milan): multifiltr položek v záložce Zdražování
function pricePickToggle(n){
  if(!Array.isArray(window._pricePick)) window._pricePick=[];
  const i=window._pricePick.indexOf(n);
  if(i>=0) window._pricePick.splice(i,1); else window._pricePick.push(n);
  if(typeof renderUctenky==='function') renderUctenky();
  const t=document.getElementById('utab-prices'); if(t && typeof switchUctenkyTab==='function') switchUctenkyTab('prices',t);
}
function pricePickClear(){
  window._pricePick=[];
  if(typeof renderUctenky==='function') renderUctenky();
  const t=document.getElementById('utab-prices'); if(t && typeof switchUctenkyTab==='function') switchUctenkyTab('prices',t);
}

// S17.16 (Milan): přepnutí seznamu položek mezi TOP 15 a kompletním výpisem.
// „Vše od začátku" zároveň přepne období na „vše", aby seznam opravdu pokryl celou historii.
function toggleItemStatsAll() {
  window._itemStatsShowAll = !window._itemStatsShowAll;
  if(window._itemStatsShowAll) _itemStatsPeriod = 'vše';
  // popisek tlačítka je v hlavičce karty → nutný plný re-render (renderUctenky obnoví i záložku)
  if(typeof renderUctenky === 'function') renderUctenky();
  else if(typeof _itemStatsRerender === 'function') _itemStatsRerender();
}

// S17.35 (FIX-219, Milan): otevření Analýzy účtenek rovnou na konkrétní záložce.
// PROBLÉM: odkaz z Detektoru úspor volal showPage() a hned switchUctenkyTab(), jenže
// showPage jen zobrazí stránku – obsah záložek vykresluje až renderUctenky() v renderPage,
// který proběhne AŽ POTOM. Přepnutí tedy pracovalo s prázdným DOM a stránka zůstala prázdná,
// dokud uživatel neklikl na ikonu záložky ručně.
function openUctenkyTab(tab) {
  if (typeof showPage === 'function') showPage('uctenky', null);
  if (typeof _activeUctenkyTab !== 'undefined') _activeUctenkyTab = tab;  // renderUctenky ji obnoví
  setTimeout(() => {
    const btn = document.getElementById('utab-' + tab);
    if (typeof switchUctenkyTab === 'function') switchUctenkyTab(tab, btn);
  }, 60);
}

// ══════════════════════════════════════════════════════
//  S22 (Milan): KONTROLA ÚČTENKY HNED PO SKENU + OPRAVA JEDNÍM KLIKEM
//
//  Milan naskenoval Kaufland a rovnou viděl špatné číslo (1 540,88 místo
//  1 490,99): analyzér přehlédl slevový řádek „Tvoje cena s −49,90".
//  Kontrola úplnosti v appce byla od S19 (TODO-226), ale běžela až v Historii
//  – tedy až POTOM, co uživatel transakci uložil. Tady se ukáže okamžitě.
//
//  Částka se NIKDY nepřepisuje sama (výhrada Milana: špatně přečtený total by
//  zmařil celý výpočet). Nabídne se oprava a rozhodne uživatel – ten má
//  účtenku v ruce a ví, co je správně.
// ══════════════════════════════════════════════════════
function rpRenderCheck(){
  const el = document.getElementById('rp_check'); if(!el) return;
  const r = window._editReceipt; if(!r){ el.innerHTML=''; return; }
  const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
  //  v12.70 (Milan: „pokud rozpoznáš rozdíl v desetinách → bude to zaokrouhlení, ručně přidávám položku Poplatky“)
  const zk = typeof rcptZaokrRozdil === 'function' ? rcptZaokrRozdil(r) : null;
  if(zk != null && (!c || c.ok)) {
    const kat = rcptZaokrKat(), zapl = parseFloat(r._totalLocked ? r.total : r.printedTotal);
    const znak = (zk > 0 ? '+' : '−') + fmtP(Math.abs(zk)) + ' Kč';
    el.innerHTML = `<div style="display:flex;gap:9px;align-items:flex-start;margin-bottom:10px;padding:9px 11px;border-radius:9px;background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.35)">
      <span style="flex-shrink:0">🪙</span>
      <div style="flex:1;min-width:0;font-size:.76rem;color:#e8eaf2;line-height:1.5">
        Na účtence je zaplaceno <b>${fmtP(zapl)} Kč</b>, položky dávají <b>${fmtP(Math.round((zapl - zk) * 100) / 100)} Kč</b>.
        Rozdíl <b>${znak}</b> je nejspíš zaokrouhlení na celé koruny.
        <div style="margin-top:7px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button class="btn btn-accent btn-sm" style="font-size:.72rem" onclick="rpPridejZaokrouhleni()">➕ Přidat Zaokrouhlení ${znak}</button>
          <span style="font-size:.68rem;color:#a8aec8">do ${escHtml(kat.catName)}${kat.subcat ? ' › ' + escHtml(kat.subcat) : ''}</span>
        </div>
      </div></div>`;
    return;
  }
  if(!c || c.ok){ el.innerHTML=''; return; }

  const rozdil = Math.abs(c.diff);
  const chybi = c.chybi;   // true = položky nedosahují sumy → něco se nezapočítalo
  el.innerHTML = `
    <div style="display:flex;gap:9px;align-items:flex-start;margin-bottom:10px;padding:9px 11px;border-radius:9px;
                background:var(--debt-bg,rgba(251,191,36,.12));border:1px solid rgba(251,191,36,.35)">
      <span style="flex-shrink:0">⚠️</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:.76rem;color:#e8eaf2;line-height:1.5">
          Součet položek <b>${fmtP(c.sum)} Kč</b> ${chybi?'nedosahuje':'přesahuje'}
          částku na účtence <b>${fmtP(c.subtotal||c.total)} Kč</b> — rozdíl <b>${fmtP(rozdil)} Kč</b>.
        </div>
        <div style="font-size:.68rem;color:#a8aec8;line-height:1.5;margin-top:4px">
          ${chybi ? 'Nejspíš analyzéru unikla položka, nebo je na účtence záloha na lahve.'
                  : 'Nejspíš analyzér nezapočítal slevu, nebo přečetl nějakou cenu dvakrát.'}
          Projdi položky níž — aplikace sama nic nepřepisuje.
        </div>
        ${(()=>{
          //  S23 (Milan): Kaufland i po novém skenu slevu nezachytil. Prompt
          //  můžu ladit donekonečna, ale čtení z fotky nikdy nebude stoprocentní –
          //  takže musí jít chyba opravit TAK, ABY SE SLEVA ZAPOČÍTALA, ne jen
          //  aby seděl součet. „Doplnit rozdíl jako položku" součet srovná, ale
          //  do „Ušetřeno slevami" ani do ceny položky se nic nedostane.
          if(chybi) return '';
          const vr = rcptVratkyNavrh(r);
          if(vr.length) return `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3)">
            <div style="font-size:.74rem;color:#e8eaf2;line-height:1.5;margin-bottom:6px">♻️ Rozdíl přesně odpovídá <b>vráceným lahvím</b>, které jsou na účtence s mínusem, ale přečetly se jako nákup:
              <b>${vr.map(i => (r.items[i].name||'').replace(/</g,'&lt;') + ' ' + fmtP(lineAmt(r.items[i])) + ' Kč').join(', ')}</b>.</div>
            <button class="btn btn-accent btn-sm" style="font-size:.72rem" onclick="rpVratkyOdecti()">♻️ Odečíst vrácené lahve</button></div>`;
          const kand = rpDiscountCandidates(r, rozdil);
          //  v12.98 (TODO-409): bez silného kandidáta je výchozí 🎟️ sleva na celý nákup (kupón, body, „nad 1 500 Kč“)
          const slevaNakupBtn = `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3)">
            <div style="font-size:.72rem;color:#e8eaf2;line-height:1.5;margin-bottom:6px">🎟️ Je to <b>sleva na celý nákup</b> (kupón, body, „nad 1 500 Kč“, % z nákupu)? Přidá se jako samostatný řádek – ceny položek zůstanou, do kategorií se rozpočítá poměrem.</div>
            <button class="btn btn-accent btn-sm" style="font-size:.72rem" onclick="rpPridejSlevuNakup()">🎟️ Sleva na nákup −${fmtP(rozdil)} Kč</button></div>`;
          if(!kand.length) return slevaNakupBtn;
          const silny = kand[0].silny;
          if(!silny) return slevaNakupBtn + `<div style="margin-top:6px;font-size:.7rem;color:#a8aec8">nebo k jedné položce:</div>` + (()=>{
          return `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3)">
            <div style="font-size:.72rem;color:#e8eaf2;line-height:1.5;margin-bottom:6px">
              ${silny ? `💡 Rozdíl <b>${fmtP(rozdil)} Kč</b> odpovídá ceně jednoho kusu u „<b>${kand[0].name}</b>" — vypadá to na slevu typu „Tvoje cena" / 1+1.`
                      : `💡 Je rozdíl <b>${fmtP(rozdil)} Kč</b> sleva? Vyber položku, ke které patří <span style="color:#a8aec8">(nabízím jen položky dražší než rozdíl – větší sleva být nemůže)</span>:`}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <select id="rp_disc_item" class="fi" style="font-size:.74rem;flex:1 1 170px;min-width:150px;padding:6px 8px">
                ${kand.map(k=>`<option value="${k.i}">${k.silny?'⭐ ':''}${(k.name||'bez názvu').replace(/</g,'&lt;')} · ${fmtP(k.amt)} Kč</option>`).join('')}
              </select>
              <button class="btn btn-accent btn-sm" style="font-size:.72rem" onclick="rpApplyDiffAsDiscount()">Započítat jako slevu</button>
            </div>
          </div>`;
          })();
          return `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3)">
            <div style="font-size:.72rem;color:#e8eaf2;line-height:1.5;margin-bottom:6px">💡 Rozdíl <b>${fmtP(rozdil)} Kč</b> odpovídá ceně jednoho kusu u „<b>${kand[0].name}</b>" — vypadá to na slevu typu „Tvoje cena" / 1+1.</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <select id="rp_disc_item" class="fi" style="font-size:.74rem;flex:1 1 170px;min-width:150px;padding:6px 8px">
                ${kand.map(k=>`<option value="${k.i}">${k.silny?'⭐ ':''}${(k.name||'bez názvu').replace(/</g,'&lt;')} · ${fmtP(k.amt)} Kč</option>`).join('')}
              </select>
              <button class="btn btn-accent btn-sm" style="font-size:.72rem" onclick="rpApplyDiffAsDiscount()">Započítat jako slevu</button>
            </div>
          </div>` + slevaNakupBtn;
        })()}
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px">
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem" onclick="rpUseReceiptTotal()">
            Použít částku z účtenky</button>
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem" onclick="rpAddDiffItem()">
            Doplnit rozdíl jako položku</button>
          <button class="btn btn-ghost btn-sm" style="font-size:.7rem" onclick="rrOtevri()">
            🚩 Nahlásit špatné čtení</button>
        </div>
        <div id="rp_report"></div>
      </div>
    </div>`;
}

//  Přepíše celkovou částku tak, jak je natištěná na účtence. Položky nechá být –
//  ty se opravují ručně níž. Účtenka může mít SOUČET i CELKEM; bere se to,
//  co bylo zaplaceno.
function rpUseReceiptTotal(){
  const r = window._editReceipt; if(!r) return;
  const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
  if(!c) return;
  r.total = c.total;
  r._totalLocked = true;      // ať ji součet položek zase nepřepíše
  if(typeof rpUpdateTotal==='function') rpUpdateTotal();
  const d = document.getElementById('rp_total_display');
  if(d) d.textContent = '−' + fmtP(r.total||0) + ' Kč';
  rpRenderCheck();
  if(typeof showToast==='function') showToast('Použita částka z účtenky');
}

//  Doplní chybějící rozdíl jako jednu položku, ať sedí součet. Použitelné,
//  když uživatel vidí, co analyzéru uniklo, ale nechce to vypisovat po kusech.
function rpAddDiffItem(){
  const r = window._editReceipt; if(!r) return;
  const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
  if(!c) return;
  if(!Array.isArray(r.items)) r.items = [];
  const g = (typeof guessItemCatId==='function') ? guessItemCatId('', r.category) : {catId:'',catName:'Nákup'};
  r.items.push({
    name: c.chybi ? 'Nezachycená položka' : 'Sleva / oprava',
    price: c.diff, qty: 1, lineTotal: c.diff,
    itemCatId: g.catId, itemCat: g.catName,
  });
  if(typeof rpRender==='function') rpRender();
  rpRenderCheck();
  if(typeof showToast==='function') showToast('Rozdíl doplněn jako položka — uprav jí název');
}

//  Komu rozdíl nejspíš patří. Silný kandidát = položka s 2+ kusy, jejíž
//  jednotková cena se rovná rozdílu (na haléře) – přesně tvar kauflandské
//  „OYAKATA 2 × 49,90 … Tvoje cena s −49,90". Ostatní se jen nabídnou.
function rpDiscountCandidates(r, rozdil){
  const out = [];
  ((r && r.items) || []).forEach((it, i) => {
    const amt = lineAmt(it);
    if(!(amt > rozdil + 0.005)) return;               // sleva nemůže být větší než řádek
    const price = parseFloat(it.price) || 0, qty = parseFloat(it.qty) || 1;
    const bezSlevy = !(parseFloat(it.discount) > 0);
    const silny = bezSlevy && qty >= 2 && Math.abs(price - rozdil) <= 0.06;
    out.push({ i, name: it.name || '', amt, silny, bezSlevy });
  });
  out.sort((a,b) => (b.silny - a.silny) || (b.bezSlevy - a.bezSlevy) || (b.amt - a.amt));
  return out;
}

function rpApplyDiffAsDiscount(){
  const r = window._editReceipt; if(!r) return;
  const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
  if(!c || c.ok || c.chybi) return;
  const idx = parseInt(document.getElementById('rp_disc_item')?.value, 10);
  const it = r.items && r.items[idx]; if(!it) return;
  let rozdil = Math.abs(c.diff);
  //  Silný kandidát: sleva = cena kusu (49,90), ne rozdíl po zaokrouhlení (49,89).
  const _pr = parseFloat(it.price) || 0;
  if((parseFloat(it.qty)||1) >= 2 && Math.abs(_pr - rozdil) <= 0.06) rozdil = _pr;
  const nova = Math.round((lineAmt(it) - rozdil) * 100) / 100;
  if(nova < 0) return;
  it.discount = Math.round(((parseFloat(it.discount)||0) + rozdil) * 100) / 100;
  it.lineTotal = nova;
  it._discountManual = true;
  if(typeof rpRender==='function') rpRender();
  if(typeof rpUpdateTotal==='function') rpUpdateTotal();
  rpRenderCheck();
  if(typeof showToast==='function') showToast('Sleva ' + fmtP(rozdil) + ' Kč započítána u „' + (it.name||'položky') + '"');
}
window.rpDiscountCandidates = rpDiscountCandidates;
window.rpApplyDiffAsDiscount = rpApplyDiffAsDiscount;

//  S23: POJISTKA PROTI PŘEHLÉDNUTÉ SLEVĚ. Worker od v10.84 vrací i pole
//  `negativeLines` = VŠECHNY záporné řádky, které na účtence viděl, s indexem
//  položky, ke které patří. Když analyzér slevu vidí, ale do položky ji
//  nepromítne (přesně kauflandský případ), appka ji doplní sama – ovšem JEN
//  tehdy, když tím součet položek dojde PŘESNĚ na natištěnou částku. To není
//  hádání: obě čísla jsou z účtenky a sedí na haléř. Jinak se nic nemění.
function rpApplyNegativeLines(receipt){
  if(!receipt || receipt._negApplied || !Array.isArray(receipt.negativeLines) || !Array.isArray(receipt.items)) return 0;
  receipt._negApplied = true;
  const proti = parseFloat(receipt.subtotal != null ? receipt.subtotal : receipt.total) || 0;
  if(!proti) return 0;
  const soucet = () => receipt.items.reduce((a,it)=>a+lineAmt(it),0);
  let diff = Math.round((soucet() - proti)*100)/100;
  if(diff <= RECEIPT_TOLERANCE) return 0;                      // nic nepřesahuje
  const cekajici = receipt.negativeLines
    .map(n => ({ i: parseInt(n && n.itemIndex, 10), a: Math.abs(parseFloat(n && n.amount) || 0) }))
    .filter(n => n.a > 0 && receipt.items[n.i] && !(parseFloat(receipt.items[n.i].discount) > 0));
  const celkem = Math.round(cekajici.reduce((a,n)=>a+n.a,0)*100)/100;
  if(!cekajici.length || Math.abs(celkem - diff) > 0.5) return 0;   // nesedí (víc než haléřové zaokrouhlení) → nesahat
  cekajici.forEach(n => {
    const it = receipt.items[n.i];
    const nova = Math.round((lineAmt(it) - n.a)*100)/100;
    if(nova < 0) return;
    it.discount = n.a; it.lineTotal = nova; it._discountAuto = true;
  });
  return cekajici.length;
}
window.rpApplyNegativeLines = rpApplyNegativeLines;

window.rpRenderCheck = rpRenderCheck;
window.rpUseReceiptTotal = rpUseReceiptTotal;
window.rpAddDiffItem = rpAddDiffItem;

// ══════════════════════════════════════════════════════════════════════
//  S22 (Milan): NAHLÁŠENÍ ŠPATNĚ PŘEČTENÉ ÚČTENKY
//
//  Formulář v „O aplikaci" na tohle nestačil: uživatel musí slovy popsat,
//  co viděl, a stejně chybí to jediné, z čeho jde prompt opravit – FOTKA
//  a JSON, který z ní analyzér vyrobil. Milanův Kaufland (přehlédnutá sleva
//  „Tvoje cena s −49,90") by se z textového popisu ladil roky.
//
//  SOUKROMÍ: účtenka není neutrální obrázek. Je na ní adresa prodejny, čas
//  nákupu, konec čísla karty a co člověk jedl. Proto se NIC neodesílá bez
//  výslovného odklepnutí a uživatel dopředu vidí, co přesně odejde. Snímek
//  je volitelný – hlášení bez něj dává pořád smysl (čísla a názvy položek
//  odhalí většinu chyb).
//
//  Ukládá se do /receipt_reports/{uid}/{id} – uživatel píše jen do svého
//  podstromu, čte jen admin (stejný vzor jako coicop_corrections).
// ══════════════════════════════════════════════════════════════════════
const RCPT_REPORT_MAX_KB = 400;     // strop na snímek, ať se nenahrávají 5MB fotky

//  Zmenší fotku na rozumný rozměr. Účtenka se čte i na 1000 px na šířku
//  a 5MB originál by z mobilních dat udělal problém.
function rrZmensiSnimek(dataUrl, maxSirka){
  return new Promise((resolve)=>{
    try{
      const img = new Image();
      img.onload = ()=>{
        try{
          const w = Math.min(maxSirka || 1000, img.width || maxSirka || 1000);
          const h = Math.round((img.height||1) * (w / (img.width||1)));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', 0.7));
        }catch(e){ resolve(null); }
      };
      img.onerror = ()=>resolve(null);
      img.src = dataUrl;
    }catch(e){ resolve(null); }
  });
}

function rrOtevri(){
  const r = window._editReceipt; if(!r){ if(typeof showToast==='function') showToast('Není co nahlásit'); return; }
  const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
  const maSnimek = !!(r.imageData || r.image || (Array.isArray(r.images) && r.images.length));
  const el = document.getElementById('rp_report'); if(!el) return;
  el.innerHTML = `
    <div style="margin-top:10px;padding:11px 12px;border-radius:10px;background:var(--surface3);border:1px solid var(--border)">
      <div style="font-family:Syne,sans-serif;font-weight:800;font-size:.86rem;color:#e8eaf2;margin-bottom:6px">
        🚩 Nahlásit špatné čtení</div>
      <div style="font-size:.74rem;color:#a8aec8;line-height:1.55">
        Odešle se: název obchodu, datum, částka na účtence i spočítaná, počet položek
        a jejich <b>názvy a ceny</b>. Díky tomu půjde opravit, proč to analyzér přečetl špatně.
      </div>
      ${maSnimek ? `
      <label style="display:flex;gap:8px;align-items:flex-start;margin-top:9px;cursor:pointer">
        <input type="checkbox" id="rr_foto" style="margin-top:2px;accent-color:#8b7cf6">
        <span style="font-size:.74rem;color:#c9cede;line-height:1.5">
          Přiložit i <b>fotku účtenky</b> — pomůže nejvíc, ale je na ní adresa prodejny,
          čas nákupu a co jsi kupoval. Bez ní hlášení funguje taky.
        </span>
      </label>` : `
      <div style="font-size:.7rem;color:#8b91a8;margin-top:8px">Fotka k téhle účtence není uložená, odejdou jen údaje výše.</div>`}
      <textarea id="rr_pozn" rows="2" placeholder="Co je špatně? (nepovinné)"
        style="width:100%;margin-top:9px;padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:#e8eaf2;font-size:.8rem;font-family:inherit;resize:vertical"></textarea>
      <div style="display:flex;gap:8px;margin-top:9px">
        <button class="btn btn-accent btn-sm" onclick="rrOdeslat()">Odeslat hlášení</button>
        <button class="btn btn-ghost btn-sm" onclick="document.getElementById('rp_report').innerHTML=''">Zrušit</button>
      </div>
    </div>`;
}

async function rrOdeslat(){
  const r = window._editReceipt; if(!r) return;
  const btn = document.querySelector('#rp_report .btn-accent');
  if(btn){ btn.disabled = true; btn.textContent = 'Odesílám…'; }
  try{
    const c = (typeof receiptCompleteness==='function') ? receiptCompleteness(r) : null;
    const chciFoto = !!(document.getElementById('rr_foto') || {}).checked;
    const pozn = ((document.getElementById('rr_pozn')||{}).value || '').trim();

    let snimek = null;
    if(chciFoto){
      const zdroj = r.imageData || r.image || (Array.isArray(r.images) ? r.images[0] : null);
      if(zdroj) snimek = await rrZmensiSnimek(zdroj, 1000);
      //  Když je i po zmenšení moc velký, radši ho nepošli než aby zápis spadl.
      if(snimek && snimek.length > RCPT_REPORT_MAX_KB * 1024) snimek = null;
    }

    const zaznam = {
      date: r.date || (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10)),
      store: r.store || '',
      printedTotal: (r.printedTotal != null ? r.printedTotal : (r.total || 0)),
      itemsSum: c ? c.sum : null,
      subtotal: r.subtotal != null ? r.subtotal : null,
      rozdil: c ? c.diff : null,
      pocetPolozek: (r.items||[]).length,
      polozky: (r.items||[]).slice(0,80).map(it=>({
        name: it.name||'', qty: it.qty||1, price: it.price||0,
        lineTotal: (it.lineTotal!=null?it.lineTotal:null), discount: it.discount||0,
      })),
      poznamka: pozn,
      maSnimek: !!snimek,
      appVerze: (document.title||'').replace('FinanceFlow ',''),
      nahlaseno: Date.now(),
    };
    if(snimek) zaznam.snimek = snimek;

    //  Stejný vzor jako updateItemStats() níž v souboru.
    const uid = window._currentUser?.uid;
    const token = uid ? await window._currentUser.getIdToken?.() : null;
    if(!uid || !token) throw new Error('nepřihlášen');

    const res = await fetch(
      `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/receipt_reports/${uid}/${Date.now()}.json?auth=${token}`,
      { method:'PUT', body: JSON.stringify(zaznam) });
    if(!res.ok) throw new Error('HTTP '+res.status);

    const el = document.getElementById('rp_report');
    if(el) el.innerHTML = `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;
      background:rgba(74,222,128,.12);border:1px solid rgba(74,222,128,.35);font-size:.78rem;color:#c9cede;line-height:1.5">
      ✅ Díky. Hlášení odešlo${zaznam.maSnimek?' i s fotkou':''} — pomůže opravit čtení účtenek z tohohle obchodu.</div>`;
  }catch(e){
    console.warn('[report] selhalo', e);
    if(btn){ btn.disabled = false; btn.textContent = 'Odeslat hlášení'; }
    if(typeof showToast==='function') showToast('Hlášení se nepodařilo odeslat');
  }
}

window.rrOtevri = rrOtevri;
window.rrOdeslat = rrOdeslat;
