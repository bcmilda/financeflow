# FinanceFlow – Features

> **Zdrojový soubor (základ):** `features_consolidated_2026-05-15_s6.md` (konsolidace Sessions 1–6)
> **Aplikované patche Session 7:** sekce features ze souboru `patch-session7-COMBINED(1).md` – Session 7.0 (2026-04-25) + Session 7.1 (2026-04-30)
> **Procedura:** Aplikace S7 combined patche. Nová data označena `**(Session 7.0)**` / `**(Session 7.1)**`.
> **Datum poslední aktualizace:** 2026-05-15
>
> Konsolidovaný dokument ze **7 sessions (vč. 7.1)**. Každý záznam označen zdrojovou session: `**(Session N)**`.
> Doplnění z Milanova merge jsou označena `**(Merge Session 1-4)**`.
> Tento dokument popisuje **aktuální stav** funkcí. Plánované úkoly s detaily jsou v `todo.md`.
> Poslední aktualizace: 2026-05-15 (Session 7.0 + 7.1 patch).
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru nová sekce „Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69“. Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.

---

## 📋 TL;DR – Stav funkcí

| Kategorie | Hotovo | Rozpracováno | Plánováno |
|---|---|---|---|
| Základní finance (free) | 12 | 0 | 0 |
| Premium analytics | 10 | 1 | 0 |
| Grafy | 4 záložky | Box plot přesun | 1 |
| AI funkce | 3 | 0 | 1 |
| Import / Export | 4 | 1 (PDF velké) | 2 |
| Offline | 2 (účtenky + transakce⚠️) | 0 | 1 (SW) |
| Bezpečnost | 3 | 0 | 0 |
| Komunita | 3 | 0 | 1 |
| Admin | 8 | 0 | 0 |
| Vizualizace | 1 (Bubble chart) | 1 (Gradient⚠️) | 1 (Chord) |
| Nové sekce S7.1 | 4 (Plány, Budoucí, Aktiva, Poradce) | 1 (Měsíční report periody) | 0 |
| Platby / Monetizace | 0 | 0 | 1 (rozhodnutí) |
| **Celkem** | **~50 funkcí** | **4** | **10+** |

---

## ⚠️ Změny stavu napříč sessions (co se mezi sessions změnilo)

| # | Funkce | Původní stav | Aktuální stav |
|---|---|---|---|
| 1 | **PIN pad** | S3: 🚧 Rozpracováno 50 % | ✅ **Funguje** – S3 „50 %" byl způsoben očekáváním full-screen systémového PIN padu, což **webová appka nemůže technicky poskytnout**. Aplikační overlay je maximum dosažitelné. Viz `explanations.md` sekce 1. |
| 2 | **Nákupní seznam** | S3: ✅ Hotovo | ⚠️ **Nutno ověřit** – viz `todo.md` TODO-047 |
| 3 | **Analýza účtenek** | S1: BETA | ✅ Hotovo, produkčně nasazené |
| 4 | **Email notifikace** | S3: 🚧 70 % hotovo (blokuje Resend doména) | ✅ **Funguje (Session 6)** – Worker v5, Resend, emaily dorazí na bc.milda@gmail.com. Viz `bugs.md` FIX-046, `decisions.md` ADR-026 |
| 5 | **Grafy – záložky** | S2: 3 záložky (Obecné/Měsíční/Roční) | ✅ 4 záložky (+ Všechny roky) |
| 6 | **Grafy – renderování** | S3: ✅ Po refaktoru v6.36 | ✅ **Opraveno (Session 6)** – FIX-042–045, potvrzeno Milanem. Viz `bugs.md` |
| 7 | **COICOP engine** | S1: ✅ Hotovo | ⚠️ **Plánovaný rework** – viz `todo.md` TODO-048 |
| 8 | **Offline režim** | S1: Plánováno (Service Worker) | ✅ Účtenky přes IndexedDB hotové (Session 4), Service Worker stále chybí |
| 9 | **Predikce tabulka** | S5: nefunkční (`computeYearForecast` chyběla) | ✅ **Opraveno (Session 6)** – funkce přidána do `helpers.js` |
| 10 | **Sentry monitoring** | S6: neexistoval | ✅ **Nasazeno (Session 6)** – async loader, error tracking. Viz `decisions.md` ADR-025 |
| 11 | **Offline transakce** | S4: IndexedDB engine existuje, ale `save()` ho nevolal | ✅ **Implementováno (Session 6)** – offline větev v `save()` v `app.js`. ⚠️ Čeká na ověření uživatelem |
| 12 | **GitHub Pages** | S5: nefungovalo | ✅ **Funkční (Session 6)** – `bcmilda.github.io/financeflow` z větve `dev`. Viz `decisions.md` ADR-011 |
| 13 | **PDF import** | S6: ✅ text extraction | ✅ **Stabilizováno (Session 7.0)** – chunking 15 stránek/dávka, JSON parsing fix |
| 14 | **Donut chart / Dashboard** | S1–S6: koláčový donut | ✅ **Nahrazen Bubble chartem (Session 7.0/7.1)** – 4 varianty A/B/C/D. ⚠️ OPEN-026, OPEN-027 |
| 15 | **Přání a cíle (nakup.js)** | S7.0: plánováno | ✅ **Implementováno (Session 7.1)** – progress bar, deadline, goal_deposits. ✅ záložka funguje po nahrání správného `nakup.js` (deployment fix, 2026-05-19) |
| 16 | **Měsíční report – záložky period** | S7.0: plánováno | 🚧 **Částečně (Session 7.1)** – záložky existují, přepočet dat nefunguje (OPEN-028) |
| 17 | **Budoucí platby** | S7.0: plánováno | ✅ **Implementováno (Session 7.1)** – `budouci.js`, horizont 30–365 dní |
| 18 | **Report pro finančního poradce** | S7.0: plánováno | ✅ **Implementováno (Session 7.1)** – `advisor.js`, AI doporučení, print CSS |
| 19 | **Finanční aktiva** | S7.1: nové | ✅ **Implementováno (Session 7.1)** – `assets.js`, Net Worth = aktiva + peněženky − dluhy |

---

## ✅ HOTOVÉ FUNKCE – Základní (Free tier) **(Session 3 klasifikace)**

### 💰 Transakce a přehledy
- **Dashboard** – přehled měsíce (příjmy, výdaje, saldo, zůstatek, top kategorie) **(S1+S2+S3)**
- **Přidání / editace / smazání transakce** – příjem / výdaj / převod **(S1+S2+S3)**
- **Filtrování** – kategorie, podkategorie, typ platby, peněženka, tag, fulltext **(S1+S2)**
- **Řazení** – datum, částka, název **(S2)**
- **Tagy** – autocomplete, záložka Tagy s distribucí a filtrací **(S1+S2+S3)**
- **Split transakce** – rozdělení do kategorií, zlatý rámeček, accordion, badge `✂️ SPLIT · N×` **(S1+S2)**
- **Převody mezi peněženkami** (Transfer typ) **(S2)**
- **Opakované šablony** – automatické generování transakcí (výplata, nájem) **(S1+S2+S3)**
- **Navigace mezi měsíci** (← →) **(S2)**

### 🏦 Správa financí
- **Peněženky** – více peněženek s různými měnami, bankovní účet / hotovost / spoření **(S1+S2+S3)**
- **Kategorie** – vlastní s ikonou, barvou, podkategoriemi, OECD limitem **(S1+S2+S3)**
- **Typy plateb** – hotovost, karta, převod, QR, … **(S2+S3)**
- **Bank** – přehled vývoje úspor, počáteční zůstatek **(S1+S2)**

### 🔐 Uživatelský systém
- **Google přihlášení** (Firebase Auth) **(S2+S3)**
- **Lokální režim** – bez účtu, data v localStorage **(S1+S2+S3)**
- **Profil uživatele** – jméno, foto z Google **(S2)**
- **PIN ochrana při přihlášení** ✅ **(funguje, technické omezení objasněno)**
  - **Co funguje:** Aplikační PIN overlay se zobrazuje po načtení dat (~800 ms delay po `loadSettings`)
  - **Soubory:** `settings.js`, `app.js`, `index.html`
  - **⚠️ Co NENÍ možné:** Full-screen systémový PIN pad **jako na fotce z Wallet appky** (s číselníkem vzhledu OS).
    Webová aplikace **nemůže** zobrazit systémový PIN telefonu – je to omezení prohlížeče, ne nedostatek implementace.
    To, co máme, je maximum, co webová appka na toto téma může nabídnout.
  - **Pokud PIN nevyskakuje:** Zkontroluj, zda byl nahrán aktuální `app.js` (bez něj nefunguje delay)
  - **🔗 Cross-reference:** `explanations.md` sekce 1 – proč webová appka nemůže zobrazit systémový PIN

### 📱 Mobilní a PWA
- **Responzivní design** – mobil / tablet / desktop **(S2)**
- **PWA manifest.json** – instalovatelná na mobil **(S1+S2+S3)**

---

## ✅ HOTOVÉ FUNKCE – Premium (Trial / placené)

### 📊 Grafy a analýzy
Graf systém po refaktoru v6.36 má **4 záložky** se sdíleným filtrem kategorie/podkategorie/typu:
- **Obecné** – Příjmy, Výdaje, Saldo, Půjčky, Predikce (area chart 12 měsíců) **(S2+S3)**
- **Měsíční** – denní sloupce, kumulativní křivka, medián, statistiky **(S2+S3)**
- **Roční** – tabulka s barevným kódováním, bar chart **(S1+S2+S3)**
- **Všechny roky** – heatmap tabulka, roční srovnání **(S3)**

> ⚠️ **Známý bug:** Canvas se při prvním načtení nezobrazuje správně – viz `bugs.md` OPEN-002.

### 📈 Finanční analýzy a predikce
- **Finanční zdraví / skóre 0–100** – **4 složky × 25 bodů = 100 bodů** **(S1)**:
  1. Příjmy / výdaje
  2. Zadluženost
  3. Úspory
  4. Trend
  _(Pozn.: S2 zmiňovala jen 3 složky, ale 4. složka **trend** v implementaci zůstala – rozpor vyřešen)_
- **Souhrn výdajů** – pie chart + tabulka per kategorie **(S1)**
- **Statistiky** – pokročilé měsíční statistiky, percentily **(S1+S3)**
- **Měsíční report** – predikční tabulka 12 měsíců, sezónní koeficienty, YTD **(S1+S2)**
- **Finanční radar** – spider chart 6 dimenzí finančního zdraví, predikce problémů **(S1+S2+S3)**
- **Finanční obraz** – DTI/DSTI, dluhový stres, simulace, trend za 6 měsíců **(S1+S2+S3)**
- **Net Worth** – čistý majetek (peněženky) **(S2)**
- **Simulace života** – „co kdyby" scénáře, spoření + inflace **(S2+S3)**

### 🧮 Výpočty a kalkulace (detaily v `formulas.md`, pokud existuje)
- **DSTI a DTI** – bankovní hodnocení dle ČNB limitů **(S1+S2)**
- **Predikce výdajů** – historický průměr × sezónní koeficient + narozeninový bonus **(S1+S2)**
- **Predikce v2** **(Session 3)** – `computePersonalSeason()`, `detectTrend()`, `computeYearForecast()`
  - Personal season blend 80/20 (vlastní + globální)
  - Min 4 měsíce pro trend detekci
  - Outlier removal (>3× medián)
- **Predikce tabulka** – Předpoklad YTD + Odhad roku + odchylka **(S3)**
- **Annuitní splátky, splátkový kalendář** **(S1)**
- **RPSN** – Newton-Raphson, 200 iterací, clamp proti divergenci **(S1)**

### 💳 Půjčky a dluhy
- **Správa půjček** – 5 typů (hypotéka, auto, osobní, spotřebitelský, od kamaráda) **(S1+S2+S3)**
- **Splátkový kalendář** s detailem **(S2)**
- **Progress bar** průběhu splácení **(S3)**
- **Simulace splacení** – různé strategie **(S2)**
- **Simulace dluh vs. investování** (DVI analýza) **(S2)**
- **Dluhový stres index** **(S2)**
- **Konsolidace půjček** **(S2)**
- **Kolik stojí odkládání splacení** **(S2)**

### 📅 Plánování
- **Projekty** – sledování (Dovolená, Rekonstrukce, …) s rozpočtem, přiřazování transakcí, DTI/DSTI per projekt **(S1+S2+S3)**
- **Narozeniny a přání** – dny do narozenin, dárkové upomínky, wishlist **(S1+S2+S3)**
- **Hlídač přání** – extrakce produktu z URL (Heureka, Alza, Mall) přes Claude **(S1+S2)**
- **Simulace budoucnosti** – spoření + inflace **(S2)**

### 🧠 Detektor úspor
- **6 kategorií:** předplatná, bankovní poplatky, pojištění, telefon/internet, limity, refinancování **(S1)**
- **Jaro-Winkler** algoritmus pro detekci **(S3)**
- **Detekce předplatných z reálných transakcí** (ne ze seed dat) **(S2)**
- ⚠️ **Rozpracované:** načítání komunitních dat zpět do aplikace **(S2)**

### 👨‍👩‍👧 Rodina & Sdílení
- **Sdílení dat s partnerem** – toggle per sekce (výdaje, půjčky, projekty, …) **(S1+S2+S3)**
- **Rodinný souhrn 💎** – přehled dat partnerů, agregace **(S1+S2+S3)**
- **Read-only pohled** na partnerova data **(S1)**
- **Real-time sdílení** – přepínání pohledů **(S3)**

---

## ✅ HOTOVÉ FUNKCE – AI a automatizace

### 🤖 AI Rádce
- Konverzační chat s Claude Sonnet přes Cloudflare Worker **(S1+S2+S3)**
- Personalizované rady s finančními daty uživatele **(S3)**

### 📸 Analýza účtenek
- **Skenování 1–4 fotek najednou**, fronta, manuální spuštění **(S1)**
- **Podpora více fotek** – sloučení do jednoho JSON **(S2)**
- **Claude Vision** – foto → strukturovaná data **(S3)**
- **Editace bez blikání** – `addEventListener` mimo `innerHTML` **(S1)**
- **Auto-detekce kategorie** (`guessReceiptCategory`) **(S1)**
- **Kategorie per položku** – skupiny dle `itemCat`, zlatý rámeček **(S1)**
- **Sdílený katalog položek** (Firebase `catalog/items/`) **(S1+S2)**
- **Editace starých účtenek** z Historie **(S1)**

#### Záložky v analýze účtenek
- **Zdražování** – deduplikace cen, slider časového rozmezí **(S1)**
- **Srovnání ČR** – COICOP engine přímo z účtenek **(S1)**
- **Trend** – vývoj výdajů v čase per COICOP skupina **(S1)**
- **Obchody** – statistiky per obchod **(S1)** — ⚠️ porovnání cen mezi obchody **není** implementováno **(S1 rozpracované)**

---

## ✅ HOTOVÉ FUNKCE – COICOP & Srovnání ČR

> ⚠️ **Plánovaný rework** – viz `todo.md` TODO-048. Uživatel není s aktuální implementací spokojen. Zejména vzhled progres baru u Komunitního přehledu potřebuje úpravu.

- **13 skupin CZ-COICOP 2024** s průměry ČSÚ a barevnými kuličkami **(S1)**
- **Keyword engine** – mapování názvů transakcí na COICOP skupiny (keyword → category → fallback) **(S1+S2)**
- **OECD spotřební jednotky** – dospělí + děti 0–13 + děti 14+, přepočet průměrů ČSÚ **(S1+S2)**
- **Completeness score** – 🟢≥80 % / 🟡≥50 % / 🔴<50 %, detekce chybějících kategorií **(S1)**
- **Srovnání ČR** – single bar Vy vs ČSÚ průměr per skupina **(S1+S2)**
- **Měsíční trend COICOP** – sloupcový graf 6 měsíců + mini bary per skupina **(S1)**
- **Komunitní přehled** – anonymní agregovaná data uživatelů vs ČSÚ **(S1+S3)**
  - ⚠️ Potřeba upravit vzhled progres baru (viz `todo.md` TODO-048)
- **COICOP auto-učení** – user corrections do Firebase (`coicop_corrections/{uid}/{kw}`)
  - **(S1)** Označeno jako rozpracované („aplikace zatím nepíše corrections automaticky")
  - Od té doby pravděpodobně doimplementováno

---

## ✅ HOTOVÉ FUNKCE – Import / Export

### Import dat **(S1+S2+S3)**
- **CSV import** – auto-detekce formátu Fio / Air Bank / ČSOB / KB / Raiffeisenbank / šablona
- **XLSX / XLS import** – bez externích knihoven (ZIP/XML parser)
- **PDF import** – přes Cloudflare Worker, Claude extrahuje transakce
- **JSON import** – záloha dat **(S3)**
- **Mapování kategorií Varianta C** – neznámé kategorie k namapování před importem **(S1)**
- **Detekce duplikátů** – skóre 0–100, datum + částka ±0.01 + název prvních 10 znaků **(S1+S2)**
- **Editor importu** – dvousloupcový (importovaná vs existující) **(S2)**
- **Historie importů** **(S1+S2)**
- **Stažení šablony CSV** **(S1+S2)**

### Export dat **(S2)**
- **Export CSV** transakcí
- **Export JSON** – kompletní záloha dat

### Známá omezení importu
- ~~⚠️ Velké PDF (>200 transakcí) selhávají na `max_tokens`~~ ✅ **Vyřešeno (Session 6)** – pdf.js text extraction + chunking. Viz `bugs.md` FIX-046
- ⚠️ `.xlsm` soubory s makry nepodporovány – viz `bugs.md` OPEN-013
- ⚠️ Velké PDF (>10 MB) selžou na Worker size limitu – viz `bugs.md` OPEN-004
- ⚠️ Skenovaná PDF bez textu nejsou podporována (OCR není implementováno)

---

## ✅ HOTOVÉ FUNKCE – Offline režim **(Session 4)**

> Nově implementováno v Session 4 přes IndexedDB (`offline-sync.js`).

### Co funguje offline ✅
- **Focení a ukládání účtenek**
- **Prohlížení dat z cache**
- **Dashboard a grafy**
- **Zadávání transakcí** – API `saveTxOffline()` **připraveno**, ale integrace do `transactions.js` zatím chybí (viz `todo.md` TODO-002)

### Co nefunguje offline ❌
- **AI analýza účtenek** (vyžaduje Cloudflare Worker)
- **AI Rádce** (vyžaduje Worker)
- **Sdílení s partnerem** (Firebase Realtime)

### Architektura **(S4 FEATURE-01)**
- **IndexedDB** – pojme stovky MB fotek jako Blob objekty
- **3 tabulky:** `pending_receipts`, `pending_tx`, `sync_log`
- **Stavový automat:** `pending → processing → done / error`
- **Retry:** Až 4 pokusy při selhání sync

### Komprese fotek
- Max rozlišení: 1200×1600 px
- Formát: JPEG, kvalita 82 %
- Úspora: 70–85 % (3 MB → 400–600 KB)

### Životní cyklus offline účtenky
1. Uživatel vyfotí účtenku bez internetu
2. `addReceiptPhoto()` detekuje `!navigator.onLine` → `OfflineSync.saveReceiptOffline()`
3. Komprese → IndexedDB s `status: 'pending'`
4. UI: „Uloženo offline – AI analýza proběhne po připojení"
5. Žlutý badge vpravo dole ukazuje počet čekajících položek
6. `window.addEventListener('online')` spustí `runSync()` po 1.5 s
7. `runSync()` odešle fotky na Worker
8. Badge zmizí po úspěšné sync

### Veřejné API (`window.OfflineSync`)
| Metoda | Popis |
|--------|-------|
| `init()` | Inicializace IndexedDB, auto-sync při startu |
| `saveReceiptOffline(file, ctx)` | Uloží fotku offline |
| `saveTxOffline(txData)` | Uloží transakci offline |
| `runSync()` | Manuální / auto spuštění sync |
| `isOnline()` | Wrapper pro `navigator.onLine` |
| `showOfflineQueue()` | Modal s přehledem offline fronty |

---

## ✅ HOTOVÉ FUNKCE – Premium systém

- **Free / Trial (30 dní) / Premium** stavy **(S2)**
- **Automatický 30denní trial** pro nové uživatele **(S2)**
- **Paywall** s výpisem prémiových funkcí (99 Kč/měs, 699 Kč/rok) **(S2)**
- **Premium lock overlay** na uzamčených sekcích **(S2)**

> ⚠️ **Platební brána není implementována** – otevřené rozhodnutí GoPay vs Stripe/Paddle (viz `todo.md` TODO-022).

---

## ✅ HOTOVÉ FUNKCE – Nové v Session 3 (v6.37 → v6.41)

- **Nastavení (Wallet-style)** – PIN, téma (dark/light/auto ⚠️), mazání dat, export JSON, FAQ
  - ⚠️ Auto téma vizuálně shodné s Světlým – viz `bugs.md` OPEN-020
- **Sdílení & Referral** – unikátní kód, bodový systém (+50 / +100 / +300), QR, WhatsApp sdílení
- **SMS / Notifikace import** – parser bankovních notifikací (debug textové pole)
  - Podporované banky: **Revolut, George, KB, ČSOB, Air Bank, mBank, Google Pay, Apple Pay, PayPal**
- **Detektor duplikátů** – Jaro-Winkler, 3 typy (přesný / opožděný / podobný), merge akce
- **Nákupní seznam** – autocomplete z Firebase, hlídač cen, email alert ⚠️ nutno ověřit (viz `todo.md` TODO-047)
- **Kalendář** – čtvercový Po–Ne, denní saldo, intenzita barev, klik → detail
- **Kontaktní formulář** – Firebase uložení + Resend Worker
  - Typy: bug / feature / podpora / premium
  - ⚠️ Doručení emailů nefunguje (viz `bugs.md` OPEN-001)
- **Komunita** – anonymní publikování výdajů pro srovnání

---

## ✅ HOTOVÉ FUNKCE – Admin panel

- **Záložka Uživatelé** – celkem / premium / trial / free **(S1)**
- **Záložka Keyword engine** – CRUD tabulka COICOP pravidel + Firebase overrides **(S1+S2)**
- **Záložka User corrections** – co uživatelé opravují, povýšení na globální pravidlo **(S1)**
- **Záložka Low confidence** – transakce s confidence <50 %, rychlé přidání pravidla **(S1)**
- **Záložka Statistiky mapování** – % pokrytí, distribuce 13 skupin **(S1)**
- **Záložka Leady** – tabulka, search, Excel export, copy all **(S1)**
- **Záložka Support zprávy** – jen Admin UID **(S3)**
- **Affiliate sledování** – `?ref=` parametr → Firebase **(S1+S2)**
- **Changelog verzí** v „O aplikaci" **(S2)**
- **Sentry monitoring** – async error tracking, `setUser` po přihlášení **(Session 6)**
- **Verze v O aplikaci** – banner opraven na aktuální verzi **(Session 6)**

> ~~🔴 **Známý problém:** `loadLowConf()` a `loadMappingStats()` vracejí 403~~
> ✅ **Vyřešeno (Session 6)** – Firebase Rules admin read přístup nasazen. Viz `decisions.md` ADR-027, `bugs.md` FIX-047.

---

## ✅ HOTOVÉ FUNKCE – Aplikace / UI

- **Privacy Policy** (CZ + EN, přepínač jazyků) **(S2)**
- **Podmínky používání** (CZ + EN) **(S2)**
- **Našeptávač emailových domén** (`@gmail.com`, `@seznam.cz`, …) **(S2)**
- **Hodnocení aplikace** – odkaz na Google Play (placeholder) **(S2)**
- **Téma** – dark / light / **auto** ⚠️ **(S3)**
  - Auto téma: viz `bugs.md` OPEN-020
- **Jazyk** – CS primární, SK/EN infrastruktura **(S1+S2)** – překlady nekompletní
- **Složení domácnosti** (OECD) – live výpočet ekvivalentu **(S1)**

---

## ✅ HOTOVÉ FUNKCE – Infrastruktura a workflow

### Hosting a deploy
- **Firebase Hosting** – `https://financeflow-a249c.web.app` **(S2)**
- **GitHub CI/CD** – merge do `main` → automatický deploy **(S2)**
- **Dev větev** pro testování **(S2)**

### Verzovací systém **(Session 4 FEATURE-02)**
Memory Rules pro Claude Code zajišťují 4 povinné kroky při každé změně verze:
1. Aktualizace `<title>` v `index.html` (**řádek 6**)
2. Aktualizace verze v sekci „O aplikaci" v UI
3. Přidání changelog záznamu do `admin.js`: `[Section > Subsection] Popis`
4. Aktualizace cache-busting hashů změněných `.js` souborů (SHA256, prvních 8 znaků)

#### Příklady changelog záznamů
```
[Grafy > Obecné] Opraven prázdný canvas při prvním načtení
[Admin > Low confidence] Přepnuto na REST API místo Firebase SDK
[Účtenky > Offline] Přidána IndexedDB fronta pro offline fotky
[Nastavení > Téma] Opraveno Auto téma – nevolá se rekurzivně
```

---

## ✅ HOTOVÉ FUNKCE – Nové v Session 7.0 (v6.49)

- **PDF import – text extraction** – pdf.js 3.11.174, chunking 15 stránek/dávka, merge výsledků **(Session 7.0)**
  - Worker typ: `bank_statement_text` (vedle stávajícího `bank_statement`)
  - JSON parsing fix: `indexOf('{')` + `lastIndexOf('}')` místo lazy regex
  - ⚠️ Skenovaná PDF bez textu nepodporována (OCR chybí)
  - 🔗 Viz: `architecture.md` sekce 17, FIX-046, ADR-032
- **Bubble chart vizualizace výdajů** – nahrazuje donut chart v dashboardu **(Session 7.0/7.1)**
  - A) Cluster – velké kategorie + satelity
  - B) Drill-down – L1 kategorie → L2 podkategorie → L3 sdílené tagy
  - C) Gradient – linearGradient z barev rodičů pro sdílené subkategorie
  - D) Treemap – HTML grid layout
  - `SHARED_NAMES` Set pro sdílené podkategorie (gradient okraj + 🔗 + drill)
  - ⚠️ OPEN-026: bubliny pod lištu | ⚠️ OPEN-027: Gradient bez sdílených dat
  - 🔗 Viz: `architecture.md` sekce 16, ADR-030, ADR-037
- **Firebase Rules – referrals + referral_clicks** – opravena chyba `initReferral Permission denied` **(Session 7.0)**
  - 🔗 Viz: FIX-047

---

## ✅ HOTOVÉ FUNKCE – Nové v Session 7.1 (v6.49–v6.50)

### 🎯 Plány a cíle **(Session 7.1)**
- Záložka v Nákupním seznamu: 🛒 Nákupní seznam | 🎯 Plány a cíle
- Progress bar, deadline, motivační stav (🎉/🟢/🔵/🟡/🔴)
- Firebase: `goal_deposits/{id}` – vklady do cílů
- Virtuální peněženka (`renderVirtualWallet`) v sekci Peněženky
- ⚠️ Záložka se aktuálně nezobrazuje – viz OPEN-029, TODO-072
- 🔗 Viz: TODO-056, ADR-034

### 🗓️ Budoucí platby **(Session 7.1)**
- Nová sekce `budouci.js`, nav item 🗓️
- Agreguje: šablony + narozeniny + přání/cíle (`isGoal`) + dluhy
- Konfigurovatelný horizont: 30 / 60 / 90 / 180 / 365 dní
- Urgency styly: Today / Tomorrow / <7 days
- 🔗 Viz: TODO-058

### 💎 Finanční aktiva **(Session 7.1)**
- Nová sekce `assets.js`, 5 typů: nemovitosti / investice / vozidla / spoření / ostatní
- `computeAssetsNetWorth(D)` → `{totalAssets, totalWallets, netWorth, byType}`
- Net Worth = aktiva + peněženky − dluhy
- ⚠️ **NIKDY nepřejmenovávat** `computeAssetsNetWorth()` – kolize s `computeNetWorth()` z `premium.js`
- 🔗 Viz: TODO-059, ADR-035, ADR-036

### 📋 Report pro finančního poradce **(Session 7.1)**
- Záložka 📋 Poradce v měsíčním reportu (`advisor.js`)
- Karty: Finanční zdraví / Cashflow / Zadlužení (DSTI+DTI) / Rezerva / Net Worth
- Cashflow graf 12M (canvas), Struktura výdajů (horizontal bar canvas)
- AI doporučení: Worker typ `advisor_report`, max 4 prioritizovaná
- Print CSS: `window.print()` tlačítko
- ⚠️ `renderAdvisor()` je async – volat přes `setTimeout(..., 30)` po `el.innerHTML`
- 🔗 Viz: TODO-059, ADR-038

### 🚧 Měsíční report – záložky period **(Session 7.1)**
- Záložky 7D / 1M / 3M / 6M / 12M + 📋 Poradce přidány do `renderReport()`
- `helpers.js`: `getTxByRange()`, `getMonthsInRange()`
- ⚠️ Přepočet dat dle periody nefunguje – viz OPEN-028, TODO-067
- 🔗 Viz: TODO-057

---

## 🔄 ROZPRACOVANÉ FUNKCE

### Detektor úspor – komunitní předplatná **(S2)**
- ✅ Základní detekce funguje, ukládá do Firebase
- ❌ Načítání komunitních dat zpět do aplikace

### Grafy – propojení filtrů **(S2)**
- ✅ Filtr je sdílený mezi záložkami
- ❌ Chybí reaktivní překreslení při změně záložky

### Box plot grafy **(S3)**
- ✅ Roční záložka (ale špatné umístění)
- ❌ Všechny roky – přesunout sem
- ❌ Měsíční – 12 box plotů
- **Status:** 30 % hotovo
- **🔗 Cross-reference:** `todo.md` TODO-009

### Import z banky – automatický **(S3)**
- ✅ Parser (`sms-import.js`) – testování přes textové pole
- ❌ Android NotificationListener – samostatná Android appka
- **Status:** 20 % hotovo
- **🔗 Cross-reference:** `todo.md` TODO-024

### Import PDF – velké soubory **(S2)**
- ✅ Funguje pro ~200 transakcí
- ❌ Dělení na části pro větší výpisy
- **🔗 Cross-reference:** `bugs.md` OPEN-003, `todo.md` TODO-005

### Lokalizace EN / SK **(S1+S2)**
- ✅ Infrastruktura (`_settings.lang`)
- ❌ Překlady v UI, přeložené chybové hlášky
- **🔗 Cross-reference:** `todo.md` TODO-028

### Offline integrace transakcí **(S4 → S6)**
- ✅ API `saveTxOffline()` existuje **(S4)**
- ✅ **(Session 6 update):** Offline větev přidána do `save()` v `app.js`
- ⚠️ Čeká na ověření uživatelem v reálném provozu
- **🔗 Cross-reference:** `todo.md` TODO-002, `decisions.md` ADR-028

### Bubble chart – Gradient varianta **(Session 7.1)**
- ✅ Záložka C implementována
- ⚠️ V reálných datech nejsou sdílené podkategorie → `SHARED_NAMES` prázdná
- ❌ Chybí fallback UI nebo demo mode
- **🔗 Cross-reference:** OPEN-027, TODO-069

### Měsíční report – záložky period **(Session 7.1)**
- ✅ UI záložek přidáno (7D/1M/3M/6M/12M/Poradce)
- ❌ `computeHealthScores()` ignoruje `rMonth/rYear`, bere `S.curMonth/S.curYear` hardcoded
- **Status:** UI hotové, datová logika chybí
- **🔗 Cross-reference:** OPEN-028, TODO-067, TODO-065

### Plány a cíle – záložka se nezobrazuje **(Session 7.1)**
- ✅ `nakup.js` má správný kód pro záložky
- ❌ Záložka `🎯 Plány a cíle` se v UI nezobrazuje
- **Debug checklist:** `id="nakupTabs"` v HTML? `modalGoal` + `modalGoalDeposit` přítomny? `nakup.js?v=todo056` v script tazích?
- **🔗 Cross-reference:** OPEN-029, TODO-072

---

## ⬜ PLÁNOVANÉ FUNKCE

> Detailní popis úkolů, priorit a cross-references je v `todo.md`. Zde jen krátký přehled:

### Monetizace
- **Platební brána** – GoPay vs Stripe/Paddle (otevřené rozhodnutí) → `todo.md` TODO-022

### AI & Automation
- **AI mapování kategorií** – pamatuje si volby → `todo.md` TODO-014
- **Automatická pravidla** – auto-kategorizace („Shell" → Doprava/Benzín) → `todo.md` TODO-033
- **Email týdenní report** – cron přes Cloudflare Scheduled Triggers → `todo.md` TODO-032

### Offline & Performance
- **Service Worker** – plný offline + push notifikace → `todo.md` TODO-019
- **Bundling** (Vite/esbuild) – 25 JS souborů do jednoho → `todo.md` TODO-035

### Vizualizace **(Session 7.0/7.1)**
- **Chord diagram** – propojení kategorií (Statistiky nebo Report poradce) → TODO-054, ADR-031
- **Treemap v 12M záložce reportu** – základ `bTreemap()` hotový v `ui.js` → `todo.md` TODO-062
- **Tooltip při hover na bublinu** – prototyp v `ff-grafy-final.html` → `todo.md` TODO-070
- ~~**Progres schema fin. zdraví v reportu**~~ ✅ VYŘEŠENO S7.1 – `renderHealthProgressSchema()` + `drawHealthRing()` v `advisor.js`. → `todo.md` TODO-071

### Opravy S7.1 **(Session 7.1 – otevřené)**
- **Měsíční report – přepočet dat dle periody** → TODO-067, OPEN-028
- **Bubble chart – bubliny pod lištu** → TODO-068, OPEN-026
- **Sdílené tagy v Gradient variantě** → TODO-069, OPEN-027
- **Plány a cíle – záložka se nezobrazuje** → TODO-072, OPEN-029
- **Bank sekce – NaN/0 při prázdném měsíci** → TODO-064, OPEN-030

### Integrace
- **Android NotificationListenerService** – zachycení bankovních notifikací → `todo.md` TODO-024
- **Fio API** / **Open Banking** – automatický import → `todo.md` TODO-025/026
- **Google Pay notifikace** → `todo.md` TODO-044

### Platform
- **Google Play** (TWA wrapper) → `todo.md` TODO-027
- **Vlastní doména** → `todo.md` TODO-040

### Export & notifikace
- **PDF / XLSX export** → `todo.md` TODO-031
- **Web Push notifikace** → `todo.md` TODO-030

### Rozšíření
- **Nové kategorie** (Auto, Předplatné, Sebevzdělání, ...) → `todo.md` TODO-012
- **Kontrola duplikátů v Transakcích** → `todo.md` TODO-013
- **Více měn** (EUR, USD, GBP) → `todo.md` TODO-029
- **Landing page** → `todo.md` TODO-010

---

## 🔧 Verzování a systém **(Merge Session 1-4)**

- **Verzovací systém** – Claude Code Memory Rules pro konzistentní changelog **(Session 4)**
- **Cache-busting** – SHA256 hashe prvních 8 znaků pro všechny změněné `.js` soubory **(Session 4)**

---

## 📊 Statistiky funkčnosti **(Merge Session 1-4)**

| Oblast | Hotovo | V práci | Plánováno |
|--------|--------|---------|-----------|
| Základní finance | 13 | 0 | 0 |
| Grafy | 4 záložky | 1 | 1 |
| AI funkce | 4 (+ advisor) | 0 | 1 |
| Sdílení | 3 | 0 | 0 |
| Import | 5 | 0 | 2 |
| Bezpečnost | 3 | 0 | 0 |
| Email | 1 | 0 | 0 |
| Platby | 0 | 0 | 1 |
| Offline | 2 | 0 | 1 (SW) |
| Admin | 8 | 0 | 0 |
| Komunita | 3 | 0 | 1 |
| Monitoring | 1 | 0 | 0 |
| Vizualizace | 3 (Cluster/Drill/Treemap) | 1 (Gradient⚠️) | 2 (Chord/Tooltip) |
| Nové S7.1 | 3 (Budoucí/Aktiva/Poradce) | 2 (Plány⚠️/Report periody) | 0 |
| **Celkem** | **~53** | **4** | **8** |

**(Session 7.0 update):** PDF import stabilizován ✅, Bubble chart 4 varianty ✅, Firebase Rules referrals ✅.
**(Session 7.1 update):** Nové sekce Plány a cíle ⚠️, Budoucí platby ✅, Finanční aktiva ✅, Report poradce ✅. Měsíční report záložky 🚧.

---

## 🔗 Cross-reference mapa

| Téma | Kde hledat další info |
|---|---|
| Otevřené bugy funkcí | `bugs.md` sekce OPEN-001 až OPEN-030 |
| Konkrétní úkoly / priority | `todo.md` sekce P1–P4, TODO-056 až TODO-072 |
| Architektonická rozhodnutí | `decisions.md` sekce ADR-001 až ADR-040 |
| Struktura souborů | `architecture.md` sekce 2 |
| Datový model | `architecture.md` sekce 4 |
| Firebase Rules | `architecture.md` sekce 8 |
| Cloudflare Worker | `architecture.md` sekce 7 |
| Bezpečnost + security incidents | `context.md` + `architecture.md` sekce 7 (API klíče) |
| Sentry integrace | `architecture.md` sekce 14, `decisions.md` ADR-025 |
| PDF import systém | `architecture.md` sekce 17 |
| Bubble chart systém | `architecture.md` sekce 16, `decisions.md` ADR-030, ADR-037 |
| Nové soubory S7.1 | `architecture.md` sekce 3 (budouci.js, assets.js, advisor.js) |

---

## Funkce Session 8–10 (v6.65 → v7.31)

### Finanční radar **(Session 10)**
- Včasné varování: růst výdajů, kritické zatížení splátkami, předplatné ke kontrole, nízké odkládání.
- Predikce: zůstatek konce měsíce, výhled 3 měsíce, kvartální projekce.
- Denní graf „Měsíc den po dni": kumulativní výdaje, čára příjmu (reálný měsíční), ideální tempo, predikce zbytku, denní sloupce; interaktivní hover; i pro minulé měsíce.
- Volné peníze: „Můžeš ještě utratit do konce měsíce" (po rezervě na budoucí platby).
- „Kam směřuju": 4 sloupce (Příjem / Plánovaný výdej / Budoucí platby / Cashflow).
- Nadcházející platby: 3 sloupce = 3 měsíce (suma per měsíc), opakující se platby viditelné.
- Trend výdajů po týdnech od výplaty (Kč/den) + tabulka.

### Predikce **(Session 10)**
- 3 kumulativní křivky: YTD (skutečnost) / Předpoklad (skutečnost + predikce) / Odhad roku.
- Záložka Sezonalita: reálná sezonalita (z dat) vs pevný model aplikace.
- Záložka Spending Pace: aktuální tempo vs historický průměr ke stejnému dni; verdikt.
- Tlačítko „Skrýt prázdné podkategorie".

### Komunita / COICOP **(Session 10)**
- 13 oddílů CZ-COICOP 2024, tříúrovňový rozklikávací strom.
- Přepínač osoba / domácnost + OECD přepočet.
- Rodinný souhrn (sčítání výdajů partnerů v režimu Domácnost).

### Finanční obraz **(Session 10)**
- FFR (Financial Freedom Ratio), inflace životního stylu, Income Diversification (HHI), Wealth Momentum, Asset Allocation donut.

### Sdílení & Partneři **(Session 10)**
- Read-only model: partneři se vidí navzájem, každý zapisuje vlastní data.

### Analýza účtenek **(Session 9–10)**
- Item-level kategorizace, split na více transakcí dle kategorií.
- itemStats (Firebase): cena/kg, shrinkflation, historie cen.
- Banner „Datum v budoucnosti – zkontroluj".

### Skóre finančního zdraví **(Session 10)**
- Deterministický výpočet, sjednoceno na `computeHealthScores().overall` (4 komponenty + bonus konzistence).

### Monetizace **(Session 10, připraveno/blokováno)**
- Premium systém + donate UI připraveny; Stripe Payment Links + webhook navrženy (ADR-053), blokováno (IČO/OSVČ). Zámky zatím vypnuté.

---

*Konsolidováno: 2026-04-16 | Doplněno z Milan merge S1-4: 2026-05-15 | Session 6 patch: 2026-05-15 | Session 7.0+7.1 patch: 2026-05-15 | Session 8–10 doplnění: 2026-06-01 | Sessions: 1 → 10 | Autor: Milan Migdal*
*Poznámka ke konsolidaci: Claude consolidated merge S1-4 jako základ + Merge Session 1-4 + patch_s6.md (Session 6) + patch-session7-COMBINED(1).md (Sessions 7.0 + 7.1) + Session 8–10 doplnění (Summary_s9, Summary_s10).*


---

## Session 11 – nové funkce (v7.50 → v7.69)

### Landing page v4 **(Session 11, v7.51)**
- Outcome-framing místo feature-listu. Sekce: hero s receipt-breakdown WOW mockup (bankovní výpis → detailní položky), nepřítel „finanční slepota" (10–20 % příjmů mizí), user journey Den 1→3→10→30, banka-vs-FinanceFlow srovnání, founder story (trust), FOMO pricing (zakládající 49 Kč, 347/500 míst), viral score card (82/100, lepší než 71 % lidí v ČR), testimonials (Petr/Ostrava, Jana/Brno, Martin/Praha – placeholder).
- **Fonty:** Syne + Plus Jakarta Sans. **Barvy:** #080c12 (pozadí), #7dd34f (accent).
- **Soubor:** `index.html` (landing), `app.html` (původní index.html přejmenován)

### Affiliate + Partner pairing sjednoceno **(Session 11, v7.62/v7.68)**
- Jeden `?ref=KÓD` odkaz v sekci Sdílení → affiliate tracking + partnerské párování.
- `pairPartners(ownerUid, myUid)`: bidirektivní přidání do `users/{uid}/partners/`, +50 bodů (dedup v `partner_bonus/{owner}_{me}`).
- ADR-058. `share.js`.

### Receipt datový model lineTotal + discount **(Session 11, v7.62)**
- Pole `lineTotal` (skutečně zaplacená cena řádku) a `discount` přidána do AI promptu a datového modelu.
- Helper `lineAmt(it)` – zpětně kompatibilní zdroj ceny položky.
- ADR-059. `worker.js` + `receipts.js`.

### Receipt items v transakcích (Split styl) **(Session 11, v7.64)**
- Transakce ze skenované účtenky zobrazí badge **📷 N pol. ▾** – klik rozbalí položky (grid Položka|Kč|Mn.) stejně jako Split.
- Tlačítko **📷** v listu transakcí otevře konkrétní účtenku v Historii (`openReceiptInHistory(date, store)`).
- `buildTxRow()` v `ui.js`. `openReceiptInHistory()` v `receipts.js`.

### Sync receipt edits → transakce **(Session 11, v7.68)**
- Editace účtenky v Historii (rpSave) nyní synchronizuje tagy + receiptItems do propojených transakcí.
- Funkce `syncReceiptToTransactions(r)` – matchuje transakce podle `receiptDate` + `receiptStore`.
- `receipts.js`.

### Grafy: sdílené filtry Roční↔Vsechny + kompaktní UI **(Session 11, v7.60)**
- `grafFilterWrap` (kategorie, podkategorie, typ) sdílen pro záložky Měsíční, Roční i Všechny roky.
- Přepnutí mezi Roční a Všechny roky zachová výběr filtru.
- Duplikátní nav `grafMonthNav`/`grafYearNav` odstraněn – karty mají vlastní navigaci.
- Legenda měsíčního grafu přesunuta do HTML `#mesicniLegend` (0.82rem, čitelné).
- `charts.js` + `app.html`.

### Virtuální peněženka v převodech **(Session 11, v7.68)**
- „Převod mezi peněženkami" → optgroup **🎯 Virtuální peněženka – cíle** v dropdown „Do peněženky".
- Převod do cíle = výdaj z peněženky (v `S.transactions`) + vklad do `goal_deposits/{id}`.
- `premium.js`: `renderTransferDropdowns()` + `doTransfer()`.

### GA4 analytika **(Session 11, v7.63)**
- Tag `G-F2Z8DK4RR0` na landing page (`index.html`) a appce (`app.html`).
- App: `send_page_view:false` + manuální `page_view` event v `showPage()` (helpers.js) pro každý přechod.
- ADR-057.

### Grafy: Obchody tab přepracován **(Session 11, v7.64)**
- Odstraněna ✎/✕ tlačítka (editace patří do Historie).
- Items grid Položka | Kč (lineAmt) | Mn. (qty+unit). Sleva badge u zvýhodněných položek.
- `receipts.js`.

---

*Aktualizace Session 11: 2026-06-09*

---

# SESSION 12.1 (v7.70 -> v7.94)

### Runway „Do výplaty" **(v7.71, v7.75, v7.76)**
Radar přepínač Měsíc/Do výplaty; cyklus výplata→výplata, denní limit, stacked týdenní graf, minReserve 🛡️, projekce konce cyklu, srovnání s minulým cyklem, víkend/všední tempo.

### Produktová databáze ČSÚ **(v7.72)**
product-groups.json (402 COICOP skupin, 427 reprezentantů, 1066 keywords); productGroupLookup → {code, tag, group}; prefill hook v náhledu účtenky.

### COICOP správa **(v7.73, v7.74)**
Admin „Podkategorie bez COICOP" + assignSubCoicop; volba „0 – mimo COICOP"; AI auto-kategorizace vrací coicop chip.

### Onboarding průvodce **(v7.76)**
renderOnboardingCard – 5 kroků, ff_onboardHide.

### Email + heslo přihlášení **(v7.79, v7.80)**
Google OAuth + Email/heslo (přepínač Přihlásit/Registrovat), 22 českých chybových hlášek, reset hesla, zobrazit/skrýt heslo. „Pokračovat bez účtu" odstraněno z UI.

### Nákupní DNA – obchody **(v7.78, v7.81, v7.82)**
Tabulka „Obchody v měsíci" + spojnicový graf „Trend útrat dle obchodů" (storeBrandColor 20 CZ řetězců, badge s iniciálou na průsečíku, dotyk). Dedup obchodů (NFD). Řazení dle sumy, min 1 návštěva.

### Transfery = pohyb majetku **(v7.83, v7.84, v7.87)**
isTransferTx; přesuny vyloučeny ze statistik, započítány do zůstatků peněženek. Šablona typu ↔️ Přesun (opakovaná platba na spoření) – pár transakcí s transferId. V budoucích platbách neutrální barva.

### Mobilní transakce – karty **(v7.84, v7.90)**
Tap na řádek → editace; akční tlačítka 🗑/✂️ v modalu. Mobilní karta (≤820px): kompletní částka, podkategorie, zůstatek, tagy, bez tlačítek. Účtenkové řádky rozbalují položky, split rozbaluje děti.

### Průběžný zůstatek peněženky **(v7.85)**
„(644 035 Kč)" pod částkou transakce (Wallet styl), chronologicky per peněženka.

### Klikací projekt v transakci **(v7.85)**
📁 badge → openProjectDetail.

### Zobrazení slev **(v7.85)**
receiptSavings z it.discount (detekce z S10): „💸 ušetřeno" na účtence + karta „Ušetřeno slevami" (měsíc/rok/celkem + 6M průběh).

### Finanční aktiva dle likvidity + track record **(v7.86)**
Viz ADR-063. Graf vývoje hodnoty (osy, čára vloženo, tooltip), zisk/ztráta ▲/▼ v % i Kč.

### Uvítací hláška **(v7.89)**
/welcomeMessage – modal jednou při prvním spuštění; admin editor v Oznámení + náhled; verze hlášky umožní zobrazit znovu.

### Tier systém + zámky **(v7.91, v7.92)**
Free/Premium/Pro (viz ADR-062). Zámky: AI Rádce, Analýza účtenek, Nákupní seznam, Sdílení/rodina, PDF import = Premium; CSV/Excel zdarma; Import z banky (SMS) = admin.

### Zabezpečení **(v7.79)**
firebase.json: 5 bezpečnostních HTTP hlaviček + ignore rozšířen (database_rules.json, *.yml, dev HTML). Playwright starter kit.

### Predikce + Dashboard vylepšení **(v7.93, v7.94)**
Treemap tooltipy + 3 vrstvy; Tempo verdikt pod grafem; predikční tabulka nowrap + legenda barev; sezonalita osa Y po 10%; Radar „Kam směřuju" přepracovaná logika (žádný překryv sloupců) + čára skutečného stavu.

---

---

*Aktualizace Session 12.1: 2026-06-14 | v7.70 → v7.94 | FIX-129-146, TODO-122-136, ADR-060-064*


---

## Session 13 (v8.10 -> v8.24)

### Velky refaktor cilu - reverz a mena (v8.10->v8.11)
Vklad do cile pamatuje puvod -> smazani cile/vkladu/splneni smaze parovy vydaj -> penize zpet (zadne dvoji odecteni). Menovy prepocet (toCZK), prevod z cile zpet, hlidani cilove castky, splneni (goalMarkDone), zalozky Aktivni/Splneno. Virtualni penezenka v Cistem majetku.

### Sjednoceny modal Prani/Cil (v8.12)
Oba typy maji vsechna pole, lisi se popisky. Klikaci sada 20 ikon (WISH_ICONS). Worker URL import cte cenu z JSON-LD a meta tagu.

### Slouceny komunitni bar Ja vs komunita (v8.17/19)
Dva bary slouceny do jednoho: modra=prumer, zelena=ty (pod prumerem), cervena=prebytek. COICOP divize s oficialnimi nazvy.

### Bezove (sepia) tema (v8.18)
Teply ton setrny k ocim. 4. moznost v Nastaveni (2x2: Tmave/Bezove/Svetle/Auto).

### Skore aktivity uzivatele (v8.18)
Admin detail: bar Neaktivni-Prumerny-Aktivni z poctu transakci + cerstvosti. Bez nove telemetrie.

### Tabulka transakci - sloupce Typ platby + Penezenka (v8.18)
Jen web/desktop (grid 7->9). Na mobilu jen filtry.

### Systemova kategorie Virtualni presun (v8.16)
Pro ne-admina gold ohraniceni + skryta tlacitka. Admin ma plnou kontrolu.

### Uvitaci hlaska - emoji palety (v8.16)
Klikaci sada 28 emotikonu pro ikonu i text.

### Export transakci do CSV (v8.20)
Nastaveni -> Data -> Export transakci (CSV). Modal s vyberem obdobi a typu. JSON zaloha zvlast.

### Vyhledavani napric mesici (v8.20)
Prepinac Hledat ve vsech mesicich.

### Mesicni checklist na dashboardu (v8.20)
Opakuje se kazdy mesic: pridej vyplatu + 20 transakci. Resetuje se zmenou mesice.

### Stranka napovedy (v8.20)
napoveda.html pro financeflow.cz.

### API tracking - tokeny + naklady (v8.21)
Worker uklada tokeny + odhad nakladu v Kc per user/typ. Admin detail: Spotreba AI. Admin Statistiky: Komunitni aktivita.

### Oznaceni sdilenych podkategorii (v8.23)
Podkategorie sdilena se samostatnou kategorii ma zlaty ramecek + sipku + tooltip.

### Verzovaci hlavicka souboru (v8.24)
Kazdy zmeneny soubor ma na zacatku // FinanceFlow vX.XX soubor datum.

---

*Aktualizace Session 13: 2026-06-20 | v8.10 -> v8.24*


---

## Presuny, frekvence vyplaty, dashboard (v8.25-v8.27)

### Typ kategorie Presun (v8.25)
Novy typ transfer vedle Prijem/Vydaj/Oboji. Transakce se nepocitaji jako vydaj (nesnizi majetek), penezenka se upravi. Vychozi: Investice, Trading, Financni rezerva, Sporeni, Fondy, Penzijko.

### Frekvence vyplaty (v8.26)
Mesicne / 14denne / tydne / 2x mesicne / nepravidelne. Runway do vyplaty respektuje frekvenci. Nepravidelny rezim pocita cyklus z prumerneho odstupu realnych prijmu.

### Dashboard karta Moje uspory a investice (v8.27)
Kolik penez smeruje do Investic a Rezervy/Sporeni (kumulativne + tento mesic) + rozpad podle kategorie. Pocitano z transfer-transakci.

---

*Doplnek: v8.25-v8.27*


---

## Session 14 (v8.28 → v8.57)

### Propojení Transakce → Finanční aktiva podle podkategorie **(v8.49, ADR-076)**
Přesun do přesunové kategorie (typ `transfer`) se propisuje do aktiva pojmenovaného podle PODKATEGORIE (ETF, Akcie, DIP, Podílové fondy…). Klíč `catId::subcat`. Vklady v cizí měně (EUR/GBP) → CZK dle ČNB. Baseline model: `value = baseline + (invested − investedAtBaseline)`. Adopce ručních aktiv stejného jména. Ochrana smazaných (`noSyncKeys`). Tlačítko „🔄 Přepojit" + diagnostický alert.
- **🔗 Cross-reference:** ADR-076, FIX-160, TODO-143

### Finanční aktiva — 4 sekce + Net Worth 5 karet **(v8.54, ADR-077)**
Sekce: 👛 Peněženky (ze správy peněženek) · 🛟 Finanční rezerva (likvidní — spoření, spořicí účet) · 📈 Střednědobá a investiční · 🏠 Fyzická a dlouhodobá. Net Worth = 5 responzivních karet (Peněženky, Fin. rezerva, Střednědobá, Fyzická, Závazky).
- **🔗 Cross-reference:** ADR-077, assets.js `assetBuildLiquiditySections`, `assetLiqTotals`

### Likvidita u přesunových kategorií **(v8.54)**
Každá přesunová kategorie má volitelný stupeň likvidity (`liq`), nastavitelný v editaci kategorie. Řídí zařazení do sekce Finančních aktiv. Bez nastavení = automatika z názvu.
- **🔗 Cross-reference:** ADR-077

### Historie hodnoty aktiva — vklady z transakcí + graf **(v8.57, ADR-078)**
Historie zobrazuje vklady z transakcí (📥 read-only, bez X) i ruční ocenění (📊, mazatelné). Graf vývoje hodnoty se ukáže, pokud `ocenění + vklady ≥ 2`. Helper `assetDepositEvents(asset)`.
- **🔗 Cross-reference:** ADR-078

### Kurzy měn — záložka + živé ČNB **(v8.35–v8.36)**
Modul `kurzy.js` + Worker endpoint `/cnb` (parser denního kurzovního lístku ČNB). 30 měn, hvězdička připne nahoru (localStorage). Živé kurzy napájejí `_FX_RATES` (přepočty aktiv, peněženek, cílů). Převodník u zadávání transakce. Cache: klient `no-store`, Worker edge 30 min + `no-cache`.

### COICOP detailní DNA — fáze 1–4 **(v8.37–v8.40)**
Modul `coicop.js`. Rozpad výdajů dle COICOP (13 divizí, podtřídy, třídy) z `product-groups.json` (402 tříd) přes `productGroupLookup`. Karty s porovnáním ČR. Tag filtr v „Nejčastěji nakupované položky".
- **🔗 Cross-reference:** ADR-005, FIX-170, TODO-131 ✅

### Excel filtr Období v Transakcích **(v8.41)**
Tlačítko „📅 Období" + ikona 🔽 u sloupce DATUM. Panel: výběr roku (vč. „Všechny roky") + zaškrtávací měsíce → filtr přes více měsíců i „leden napříč roky". Navigace měsíce filtr zruší.

### Swipe-to-edit na mobilních zařízeních **(v8.48–v8.51, ADR-075)**
Účtenkové transakce: swipe doleva → „Upravit" → otevře naskenovanou účtenku. Normální: tap edituje. Na webu (myš) viditelná tlačítka ✂✎✕📷. Detekce `pointer: coarse`.
- **🔗 Cross-reference:** ADR-075, FIX-163, FIX-165

### Funkční GDPR cookies **(v8.44)**
GA4 consent mode (výchozí `denied`), grant jen při souhlasu. Přepínač v Oznámení→Soukromí. Cookie banner na landing page.
- **🔗 Cross-reference:** FIX-172, TODO-137 ✅

### Admin záložka Růst **(v8.43)**
6 souhrnných karet, SVG sloupcový graf registrací (12 měs.), tabulka posledních 30 dní, expirované předplatné.

### Sticky hlavička tabulky transakcí **(v8.53)**
Hlavička sloupců (Datum/Kategorie/…) zůstává při scrollování. Oprava: `#txCard{overflow:visible}`.
- **🔗 Cross-reference:** FIX-164

### Peněženky — cizí měna ve vlastním sloupci **(v8.55)**
Cizí měna a CZK hodnota mají pevné sloupce s `flex-shrink:0` → čísla zarovnaná pod sebou. Písmo `tabular-nums`.

---

*Aktualizace Session 14: 2026-06-29 | v8.28 → v8.57*

---

## Session 15 (2026-07-02 → 2026-07-06, v8.57 → v8.74)

> Nové a aktualizované funkce ze Session 15 (chronologicky).

- **Zafixovaný kurz transakce (v8.58)** – pole "Skutečně v Kč" pod Částkou u cizoměnové peněženky, editovatelné, nikdy se nepřepočítává.
- **Přesun mezi měnami (v8.59)** – editovatelná cílová částka s křížovým kurzem ČNB.
- **Základní měna uživatele CZK/EUR/USD/GBP/PLN (v8.60–61)** – Nastavení → Lokalizace, přepočet živým ČNB kurzem napříč celou appkou.
- **Zaškrtávací nákupní seznam (v8.62)** – `inCart`, ztlumení, řazení dolů, lišta "V košíku X z Y".
- **Graf Finanční simulace života – přepis (v8.62)** – hex barvy, DPR škálování, legenda nahoře, tooltip.
- **Automatické rozdělení limitů kategorií (v8.63–64, v8.70)** – ČSÚ COICOP pro nováčky / skutečné výdaje pro historii; tlačítko na stránce Kategorie.
- **Grafy Finančního obrazu – Inflace životního stylu + Wealth Momentum (v8.66–67)** – zrcadlový graf příjmy◀▶výdaje, sloupcový graf sald s Ø linkou, interaktivní tooltipy (dotyk i myš).
- **Statistiky → Vše jako roční tabulka (v8.67)** – sloupce = roky, rozbalitelné podkategorie, sticky první sloupec.
- **TWA ikony pro Google Play (v8.69)** – play-store-icon-512 (ostré rohy), icon-192/512 (zaoblené), maskable (bezpečná zóna 72 %), apple-touch-icon-180, feature-graphic-1024×500.
- **3 vlastní koncepty ikon (mimo release)** – "Tok" (proudy peněz), "Mince v proudu" (Kč symbol), "Puls růstu" (sparkline) – ukázka kreativních směrů, nenasazeno.
- **Rezerva vs. Investice – oddělené vlajky kategorie (v8.70–72)** – 🛟 isSaving / 📈 isInvest, seskupené KAM v modalu Přesun, propojeno do score enginu.
- **Karta půjčky – Přeplatíš/Doplatíš/Zbývá doba (v8.71)** – nový řádek s úroky, datem konce, dobou splácení.
- **Modal Přidat půjčku – přejmenováno a přepočteno (v8.71)** – "Půjčeno – jistina", plán ze Zbývá (funguje i pro rozjeté úvěry), "Celý úvěr vás vyjde na".
- **Avalanche vs. Sněhová koule (v8.71, rozšířeno v8.74)** – slider extra splátky + horizont, graf úroků, graf počtu půjček, tabulka toku peněz.
- **Grafy Dluh vs. Investice + Simulace budoucnosti – přepis (v8.71)** – hex barvy, DPR, osy, legenda, tooltip.
- **Excel FinanceFlow_Vypocty_Skore.xlsx (v8.68, rozšířeno v8.72)** – 4 listy: Limity kategorií, Finanční obraz, Finanční radar, Dluhový stres index – interaktivní výpočty s Milanovými reálnými čísly.
- **Nastavení → Převodní měna (v8.72–73)** – převodník se předvolí na zvolenou měnu; měny 1:1 s Kurzy měn (~33 měn z živých ČNB kurzů).
- **Modal Přesun – reorganizace (v8.72)** – Název/Částka/Datum nahoře jako u ostatních typů, Typ platby + peněženky/KAM pod nimi.
- **Dashboard 5. složka Rozpočet + plné škály (v8.74)** – viz TODO-159.
- **Sumář tabulky Měsíc po měsíci ve Finančním obraze (v8.74)** – řádek Σ za období + Ø/měs.

---

*Aktualizace Session 15: 2026-07-06 | v8.57 → v8.74 | FIX-174–191 · ADR-079–085 · TODO-144–159*


---

# 📦 SESSION 16 (v8.74 → v8.90) — aktualizace 2026-07-12

## 🗓️ Kalendář (přestavěn) **(Session 16)**
Přepínač 💰Finanční / 🗓️Pracovní. Finanční: poznámky dnů (modrá tečka, 🔔 flag připraven pro push), týdenní a víkendové statistiky. Pracovní: typy dnů (směna/dovolená/nemoc/volno), podtypy směn 🌅R/🌇O/🌙N, hodiny + přesčasy, fond dovolené; **kopírování úseku směn** (3 kliky, vzor vč. volných dnů, „opakovat do konce měsíce" pro rotace). Data: `S.calNotes`, `S.workCal`.

## 🧠 Dluhový stres index — 10 metrik **(Session 16)**
DSTI 20 · Emergency 15 · DTI 15 · Interest Cost 10 · Debt Quality (objem drahého dluhu) 10 · Počet půjček 8 · Vážený úrok 7 · Likvidita 5 · Trend splácení 5 · Debt Velocity 5 (Σ100). Prahy laditelné Excelem `FinanceFlow_StresIndex_Konfigurace.xlsx` (list „Bodování po rozmezích" = body pro konkrétní hodnoty, formule navázané na váhy). Výpočet extrahován: `computeStressIndex(D)` (render/Deník/testy).

## 🖼️ Finanční obraz (rozšířen) **(Session 16)**
„🧭 Kam směřuju – 6 měsíců": predikce výdajů z enginu Predikce (`predictCat`), graf příjem/výdaje/budoucí platby + cashflow čára, trajektorie dluhu (rovnoměrné umořování). „💶 Od výplaty k výplatě": historie 6 cyklů, tabulka 1.–5. týden (barvy vs. stejný týden předchozího cyklu, Δ výdajů, Ø týden). Metriky: Momentum místo Úspor, trend „3v3" (Ø posl. 3 vs. předch. 3), řádek Trend v Měsíc po měsíci.

## 📖 DENÍK (nová stránka, zatím ADMIN) **(Session 16)**
Starodávná kniha (kožená vazba, pergamen, inkousty, Georgia). Dvoustrana: 📜 Predikce (neměnný snímek: příjem 12M, predikce výdajů, budoucí platby, dluh/hotovost/skóre/stres k datu zápisu, predikovaná denní křivka = Ø tvar 6 měsíců) vs. ✒️ Skutečnost (živě z transakcí, % odchylky, tempo vs. predikce, živý stres s rozdílem). Spodní list: graf den po dni (příjem/výdaje/predikce) + řádek aktuálního payday cyklu. Úložiště: `S.diary` (Firebase). Koncept: predikce jsou neměnné fakty, skutečnost se dopočítává → zpětné úpravy dat se propíšou samy.

## 📊 Grafy **(Session 16)**
Multi-select filtry (checkboxy: kategorie/podkategorie/typ, chips s počty), typ 🔁Přesuny. Správnost: povinné filtry splitParent/isBalancing, `txCZK` všude (FIX-194). Měsíční dle norem (tooltipy, osa po 2 dnech, podbarvení); spodní graf = „Tempo výdajů" (tento vs. minulý vs. Ø6M). Roční + Všechny roky: tooltipy (kvartily; roční součty s % vs. předchozí rok), čitelné osy.

## 📋 Měsíční report **(Session 16)**
Zdraví kategorií jako dlaždice (responzivně 1–3 sloupce, částka/plán přímo v baru, trend oranžově s tooltipem srovnání).

## ⚡ Architektura & kvalita **(Session 16)**
**Diff-write (v8.88, ADR-062/086):** zápis jen změn (~1 KB), transakce per-id, lazy migrace + záloha `dataBackupV1`, rules v2 validace. **Smoke-testy** `tests/smoke.js` (3 profily + invarianty). **Postupné vykreslování** seznamu transakcí (chunk 120 + IntersectionObserver). **Bezpečnost:** XSS sanitizace na vstupu, landing GDPR consent + cookie lišta, admin shallow, SW offline fallback dle cesty. **Skóre 0–310 raw.** Typografie: standard + T1/T2/T4 (0 písma pod .62rem, jednotné canvas osy).

---

## Session 17 (v9.00–v9.42)

### Nové karty
- **🗂️ Report** (`report.js`, Premium/Pro) — matice roků po sektorech dle COICOP oddílů ČSÚ + sektor Splátky. Barevné hlavičky sektorů, zelené mezisoučty, mřížka podílů. Taby: Přehled · Tento měsíc · Kumulace roku · Roky **(S17)**
- **🧮 Inflace** (`inflace.js`, Premium/Pro) — vlastní inflace z účtenek: YoY index + první→poslední cena + jejich rozdíl (vážené podílem na výdajích), inflace podle obchodu, sloupec Za kg/l s detekcí shrinkflace, srovnání položky napříč obchody (běžná vs. akční cena), multifiltr **(S17)**
- **🎯 Měsíční review** (`review.js`) — hodnocení útrat 1–5 „Stálo to za to?" ve třech pohledech: Sumarizace (skupiny z položek účtenek) · Top 10 · Vše (admin, se srovnáním přístupů) **(S17)**

### Analýzy
- **Sezónnost po kategoriích** — tabulka pod grafem Sezonalita, % nad nejlevnějším měsícem, heatmap **(S17)**
- **Přesnost predikce** — 4. záložka grafu predikce, tracking měsíc po měsíci, Ø odchylka (MAPE), automatické snímky **(S17)**
- **Ušlý zisk** — Finanční obraz: per-peněženka úrok, referenční sazba spořáku, operační rezerva **(S17)**
- **Graf vývoje nákupů** — čárový, multifiltr položek, přepínač Měsíčně/Kumulativně **(S17)**

### Finanční obraz
- Graf „Kam směřuju" — aktuální měsíc, popisky hodnot, cashflow v rámečku, čára Rezerva **(S17)**
- **Slovní vyhodnocení výhledu na 6 měsíců** (3 varianty dle výsledku) **(S17)**
- Graf cyklů — profil utrácení po týdnech/dnech, mediánové sloupce, zelená křivka „zbývá z výplaty" **(S17)**
- Dluhový stres index — kompaktní gauge + faktory jako karty **(S17)**

### Pracovní kalendář
- **Hodinová mzda** — efektivní hodinovka i základní sazba (vážené hodiny), příplatky víkend/svátek/noční/přesčas, české svátky vč. Velikonoc **(S17)**
- **Přesčas jako samostatný typ dne** s výběrem směny **(S17)**

### Detektor úspor
- 🍺 Alkohol & tabák · 🛒 Častý nákup (top 5 opakovaných položek z účtenek) **(S17)**
- Práh refinancování 7 % · informativní prázdný stav **(S17)**

### Monetizace
- **Stripe platby** — webhook (ověření podpisu, 3 události), zakládající cena 99/990 pro prvních 100, Payment Links, Customer Portal **(S17)**
- **Audit plateb** (admin) — klasifikace účtů, kontrolní součet proti Stripe, obsazenost zakládajících míst **(S17)**
- **Banování účtu** a odebrání Premia adminem **(S17)**
- **Připomenutí konce trialu** na Dashboardu **(S17)**

### Ostatní
- Menu reorganizováno do 11 sekcí **(S17)**
- Povinná peněženka a typ platby u transakcí **(S17)**
- Budoucí platby — stav zaplaceno/nezaplaceno odvozený z transakcí **(S17)**
- Šablony — typ Dluh/Splátka, tlačítko v panelu Transakce **(S17)**
- Landing page — nový název „Váš osobní finanční radar", ceník Free/149/299 **(S17)**

---

## Session 18 (v9.42–v9.78) **(2026-08-03)**

### Životní mapa (Deník)
- Milníky s datem, ikonou a poznámkou — **neovlivňují bodování skóre**, jen kontext
- **Etapy** jako druhé, dlouhé záznamy (začátek–konec) + srovnání průměrných výdajů mezi etapami
- **Automatický milník** „Začal jsem sledovat výdaje" — vzniká sám po 5. transakci
- Proužek „Kde jsi na cestě" v Deníku, čte z `computeObrazSubmetrics()`

### Finanční obraz v2 — 9 sekcí (viz ADR-101)
- **Cesta finančního zdraví** — vodopád příspěvků, Monthly Score, N-měsíční Momentum Score
- **Hlavní metriky** — Příjmy/Výdaje/Momentum/Dluhy s barevnými hodnotami a podmetrikami (Income Momentum, Expense Control, Income Capture/Resilience, Debt Momentum)
- **Kam směřuju** — projekce 6 měsíců dopředu
- **Pokročilé metriky** — Lifestyle (Růst životního stylu, tabulka ukazatelů baseline vs. aktuální, Kam růst přistál, Reálný růst příjmu, Rezerva vydrží), Nezávislost a stabilita (FFR, Likvidita jako samostatná karta, Diverzifikace příjmů), Majetek (Wealth Momentum, Čisté jmění)
- **Měsíc po měsíci** — tabulka s Exp. Ratio a Skóre po měsících
- **Od výplaty k výplatě** — historie cyklů se součty
- **Ušlý zisk** — mobilní oprava přetékání

### Měsíční report v2 — 14 sekcí
1 Přehled · 2 Výpočet výdajového zdraví · 3 Na co si dát pozor · 4 Co se nejvíc změnilo · 5 Souhrn výdajů (seřazený, podbarvený, rozklikávací) · 6 Rozpočtové zdraví · 7 Úsporové zdraví · 8 Celkové finanční zdraví (se srovnávací tabulkou) · 9 Vývoj skóre · 10 Stav bohatství · 11 Z účtenek (kumuluje při 2–12M) · 12 Milníky · 13 Výhled (vč. Skutečného salda) · 14 Stálo to za to — výsledky.

### Report (`report.js`)
- Sektor = kategorie, řádek = podkategorie (ADR-102), sloupec „vs. loni" proti stejnému období
- Zrušeny placeholder taby, obsah přesunut do Grafů

### Grafy
- Heatmapa Kategorie × měsíce, matice jedné kategorie (měsíce × roky)
- Sloupce s červenou linkou průměru + kumulace, s tooltipy
- Bublinové grafy: opraveno přetékání (bViewBox), lepší využití plochy

### Recenze v aplikaci (nové, TODO-210)
- Hodnocení 1–5 hvězdiček + text, přímo v „O aplikaci"
- Veřejný souhrn (průměr + počet), texty čte jen admin panel (nová záložka ⭐ Recenze)

### Nástroje pro vývoj
- `tools/check_tdz.js` — kontrola proměnných použitých před deklarací (acorn parser)

---

## Session 19 — nové funkce (v9.79–v9.98) **(2026-08-21)**

### 📅 Příští měsíc — `pristi.js` (38. modul) · Free
Karta odpovídá na otázku, kterou aplikace dosud neuměla: **„vyjdu do 15., než přijde výplata?"**
Horizont je záměrně **jen příští měsíc** — delší výhled řeší „Kam směřuju".

**Tři úrovně jistoty:** 🟢 jisté (šablona nebo splátka s datem) · 🟡 pravděpodobné
(pravidelný příjem podle historie 6 měsíců, `stabilityWeight ≥ 0,5`) · ⚪ nejisté
(nepravidelný příjem) — **do plánu se nezapočítávají**, zobrazují se zvlášť s poznámkou
„kdyby všechno vyšlo".

**Dvě tabulky s daty** (Příjmy, Výdaje) + **průběžný zůstatek den po dni**.
Přepínač **kalendářní měsíc ↔ od výplaty k výplatě** (kotva z reálného hlavního příjmu).
**Ruční úprava kteréhokoli řádku** (✎ přepsat, ✕ vyřadit) i **vlastní zápis**
příjmu či výdaje. Ukládá se do `S.pristiCfg['YYYY-MM']`, synchronizuje se.
**Kalibrace:** u proběhlého měsíce se ukáže odhad vedle skutečnosti.

Poznámky u řádků ukazují **celý výpočet** — např. `170 298 Kč ÷ 6 měs. = 28 383 Kč ·
6× v 6 z 6 měsíců · obvykle 5. dne`.

**Rollback:** `PRISTI_ENABLED = false` na 1. řádku modulu.

### 🛡️ Automatické zálohy dat
Denní snímek do `users/{uid}/backups/{YYYY-MM-DD}`, drží se **posledních 5**.
Nastavení → Data → ☁️ Automatické zálohy: seznam s datem, velikostí a verzí,
tlačítko „Zálohovat teď", obnova po potvrzení. Před obnovou se současný stav uloží
pod klíč `pred-obnovou` — omylem spuštěná obnova není jednosměrka.
Do S19 aplikace **neměla žádnou automatickou zálohu**.

### 💱 Kurzové ztráty
**Přepínač měny** u transakce (pole „Typ měny" vedle Částky) — pokrývá případ
**česká karta, nákup v eurech**. Zaplatíš 20 €, banka strhne 594 Kč; v poli
„Skutečně v Kč" přepíšeš předvyplněný kurz ČNB podle výpisu.

Aplikace pak spočítá, **kolik tě směna stála navíc**: u každé cizoměnové transakce
řádek `kurz +111 Kč (+22,9 %)`, v Detektoru nález s **rozpadem podle způsobu platby**
(karta +2,1 % · bankomat +8,4 % · přepážka +11,2 %) a rozbalovací tabulka po transakcích
s kurzem banky, kurzem ČNB a rozdílem.

Referenční kurz se bere **k datu transakce** (Worker `/cnb?date=`), ne k datu zápisu.

### 💶 Základní měna napříč aplikací
143 míst převedeno na `fmtB()` — Predikce, Měsíční report, Finanční radar, Finanční obraz,
Deník, čtvrtletní a týdenní tabulky, Detektor. **20 vstupních polí** (rozpočet projektu,
jistina a splátka dluhu, cena přání, cíle, hodnota aktiva, částka šablony) nyní
převádí na obou stranách. Popisky se přepisují symbolem základní měny.

### 📊 Evidence aktivity v admin panelu
`users/{uid}/activity` — čas posledního použití, počet spuštění, značka aktivního dne,
verze aplikace, PWA vs. prohlížeč, aktivace (dny od registrace k první transakci).
Z denních značek se dopočítá: aktivní dny za 30 a 90 dní, aktuální série.
Filtry *Aktivní / Usínající / Bez evidence*, řazení *Naposledy aktivní*,
*Nejvíc aktivních dní*, *Nejvíc přivedených*.

### 🔗 Referral — skutečný počet přivedených
Admin čte `referrals/{kód}/conversions` (zdroj pravdy), ne zrcadlo v profilu uživatele.
Dlaždice „Přivedl" a věta „přes odkaz se registrovalo X lidí z Y kliků, tedy Z %".
Když se zrcadlo liší, admin řekne „N registrací čeká na připsání bodů".

### ⭐ Měsíční review — fáze 2 a 3
**Souhrn v Deníku:** kolik Kč připadá na hodnocení 1–2 a 4–5, šest měsíců vývoje,
nejčastěji váhané a nejlépe hodnocené skupiny. Průměry **vážené částkou**, ne počtem.
Text mluví o budoucnosti: *„kdybys polovinu poslal jinam, máš za rok X navíc —
ne proto, že by ty výdaje byly špatné, ale protože jsi u nich sám váhal."*

**Vzorce:** den v týdnu, způsob platby, druh nákupu, velikost útraty.
Ukáže se jen při 5+ útratách v koši a rozdílu 0,6+ bodu — jinak jde o šum.

### 🗺️ Osa života (Deník)
Vodorovná osa s událostmi jako body a etapami jako pruhy, pod ní tři finanční křivky
(příjmy, výdaje, kumulovaný tok). Historie se **neořezává** — přizpůsobuje se hustota
(měsíce → čtvrtletí → roky).

### 📁 Karta Projektu — přepracovaná
**Čas vedle peněz:** pruh rozpočtu se značkou „dnes" a věta o tempu
(*„za 77 % doby projektu jsi utratil 80 % rozpočtu, při tomhle tempu skončíš na X"*).
Pruh je zároveň **rozpadem podle kategorií**. Přibyla „Největší položka" a „zbývá na den".
**Příjmy a Bilance se zobrazí jen když projekt příjem opravdu má** — u dotace na
rekonstrukci nebo vrácené půjčky dávají smysl, u dovolené je to totéž číslo dvakrát.
**Graf kumulativní útraty** s čárou rozpočtu (od 4 transakcí) a **srovnání s podobnými
projekty** (od 2 ukončených téhož typu). Transakce **od nejstarší** — příběh projektu.
Rozpad podle měn a tagy u transakcí.

---

## Session 19 — druhá vlna (v9.99–v10.03) **(2026-08-24)**

### 💶 Základní měna dokončena
Zbylých šest modulů (`review.js`, `inflace.js`, `report.js`, `stats.js`, `premium.js`,
`receipts.js`). Celkem **11 modulů, 20 vstupních polí, ~180 zobrazovacích míst**.
Pravidlo dle ADR-109: v tabulkách holá čísla, symbol jednou v popisku.

### 🎯 Finanční skóre začíná od nuly
Nový uživatel už nedostane 70/100 „Dobré" před první transakcí. Skóre se počítá
z **dosažitelného** maxima a každá složka nese nápovědu, čím ji odemknout
(„Nastav limit aspoň u jedné kategorie"). Bez měřitelných dat se místo čísla
zobrazí, co doplnit.

### 🔍 Detektor: rozsah místo jednoho čísla
```
✅ 420 Kč doložitelných – poplatky, úroky a kurzy ze skutečných čísel
🔎 1 456 Kč odhadem – kolik ušetříš, záleží na tom, čeho se vzdáš
```
Každá útrata se počítá jen v jednom nálezu.

### 📸 Kontrola úplnosti účtenky
Když součet položek nesedí se sumou na dokladu, ukáže se to u účtenky i jako
souhrn nad seznamem. Doplnění řeší existující editor (tlačítko ✎).

### 🌍 Komunitní benchmark používá medián
Jeden uživatel s hypotékou 40 000 už neposune „průměrné bydlení" všem.

### 📈 Růst životního stylu — vysvětlený rozdíl
Popisek říká, že **Expense Ratio měří úroveň** (funguje od 1. měsíce), zatímco
**verdikt měří tempo** (potřebuje 6 měsíců) — proto jedno číslo půl roku chybí.

---

# Session 21 – nové a změněné funkce (v10.28 – v10.50)

## 👤 Můj účet (nová stránka)
Klik na jméno v sidebaru. Avatar a jméno k úpravě · e-mail a ID uživatele
s kopírováním · předplatné s proklikem na tarify · počet účtenek, transakcí
a měsíců s daty · referral · vymazání dat a smazání účtu.

Účtenky jsou **odkazem**, ne druhým seznamem. Není tu Tutoriál, Nastavení,
„Co partner uvidí" ani Moje domácnost — to jsou jiné sekce.

## 🏠 Domácnost jako skupina
Založíš domácnost, pošleš pozvánku. Kdo ji otevře, propojí se se **všemi členy**,
ne jen se zvoucím. Až 6 členů, počítadlo X/6. Zakladatel může skupinu uzavřít
(tím přestanou platit všechny rozeslané pozvánky), odejít smí každý sám.

## 🔗 Pozvánka propojující obě strany
Jedno kliknutí = oboustranné propojení. Odkaz jde odeslat systémovým sdílením
(WhatsApp, Signal, Messenger) nebo zkopírovat. Platí do zneplatnění.
Ruční propojení přes ID zůstává, ale propojí jen jednu stranu.

## ⚖️ Tři úrovně sdílení transakcí
**Nesdílím** · **Souhrny** (kolik padlo na kategorie, ne co kdo koupil) ·
**Podrobné** (jako dosud). U každé je napsané, co partner uvidí.

## 🎚 Přepínač rozsahu v Rodinném souhrnu
*Domácnost / konkrétní člen* — řídí dlaždice, graf trendu i žebříček najednou.
Popisky se přizpůsobí.

## 📊 Tabulka v Transakcích
Souhrn měsíc po měsíci napříč všemi daty: počet záznamů, příjmy, výdaje, saldo,
plus celkový počet, měsíců s daty a průměr na měsíc. Řazení kliknutím na hlavičku.

## 📦 Archivace místo mazání
Použitou peněženku ani kategorii nejde smazat — archivuje se. Zmizí z nabídek,
ale transakce si podrží měnu i historii. Prázdné jde smazat úplně.
Archivované mají vlastní sekci s tlačítkem Vrátit.

## 🔮 Simulace života – přestavěný výpočet
Všechna čísla v dnešních penězích. Nové pole „Úrok dluhu" předvyplněné z reálných
dluhů. Třetí scénář je podmíněný: s dluhem „Splatím dluh dřív", bez dluhu
„Odejdu o 5 let dřív".

## 📆 Den výplaty 1–31
U dnů nad 28 vysvětlivka „(v kratším měsíci poslední)".

## 👋 Onboarding v checklistu
Co se přeskočí, objeví se v průvodci na Přehledu. Druhý krok: dotaz na půjčku,
který odemyká složku S2 ve Finančním skóre.

## 🔓 Sdílení a Rodinný souhrn zdarma
Za diamantem zůstává jen to, co stojí peníze: AI Rádce, AI sken účtenky,
import z PDF, poradce v reportu.

---

---

# Session 21 · druhá část (v10.51 – v10.59)

## 🧾 Výplatnice (nová záložka v Kalendáři)

Evidence výplatních pásek měsíc po měsíci. Vzniklo z Milanova postřehu, že
zaměstnavatel může zvednout základ a zároveň snížit prémie — výsledek dole
vypadá stejně, ale změnilo se, z čeho je složený.

**Zadávání** — šablona podle vlastní pásky, každý měsíc jen čísla. Prázdné pole
u nepovinné položky znamená „neproběhlo", ne nulu.

**Import** — víc měsíců najednou. Každou pásku přepočítá a porovná s hrubou
mzdou, čistým příjmem a dobírkou; měsíc, který nesedí, nenaimportuje.

**Z čeho se skládá hrubá mzda** — skládané pruhy za 24 měsíců, rozdělené na
pevnou složku, za čas a za výkon.

**Podíl pevné složky** — kolik z výplaty je jisté, s vývojem a změnou v pb.

**Srážky za období** — součet po položkách, bez průchozích.

**🔍 Detektor přesunu** — u každé změny tarifu ukáže, o kolik vzrostl základ,
co se ve stejnou dobu stalo s prémiemi a jaký je čistý výsledek. Porovnává
tarif (na hodinách nezávislý) a jen pravidelné prémie.

## ⏱ Hodinová sazba v pracovním kalendáři
Pod polem s čistou výplatou, přepočítává se při psaní. Z fondu konkrétního
měsíce, ne z paušálu — mezi únorem a prosincem je rozdíl 15 %.

## 📄 GDPR export (admin)
Kompletní přehled podle čl. 15 včetně tarifu, auditu plateb a komunitních
záznamů, které v uživatelské záloze nejsou. S účelem, příjemci a dobou uchování.

## 🪦 Náhrobky smazaných účtů (admin)
Kdo si smazal účet, kdy, a upozornění při opakovaném zakládání téhož e-mailu.
Jen uid, datum a hash — žádná data.

## 💳 Zrušení předplatného při smazání účtu
Dřív Stripe účtoval dál i poté, co uživatel z appky zmizel.

## 👤 Datum založení účtu
Na stránce Můj účet, včetně „před X dny".

---

---

# Session 22 (2026-09-12 až 2026-09-16) · v10.59 → v10.82

> Nové funkce ze Session 22.

## ⚖️ Finanční skóre v2 **(Session 22)**
Pět složek s vahami 30/25/20/15/10, počítané 0–100 na vlastní škále; kotvy
s lineární interpolací místo schodovitých tabulek. Nezměřitelná složka vypadne
z výpočtu i s vahou. Pod prahem pokrytí 50 % se známka neukáže. Zobrazení
zůstává na škále 0–310.

## 🖼️ Finanční obraz v1 **(Session 22)**
Čtyři složky (reálný růst příjmu, dopad životního stylu, Net Worth Momentum,
koncentrační riziko) s vahami 30/25/30/15. Základ 100, rozsah 0–200
s **teploměrovou stupnicí**, která přizná i hodnotu nad pásmem. Stupnice se
kreslí i bez dat, jen prázdná. Bonus za přesčasy 0–15, nikdy záporný.

## 📝 Deníkové poznámky k výdajům **(Session 22)**
Kliknutí na výdaj v Deníku otevře vlastní stránku, kam se zapisuje opakovaně.
Každý zápis má čas, jde upravit i smazat. Zápisy se partnerovi neposílají.

## 💪 Přesčasy v měsíčním checklistu **(Session 22)**
Otázka „Měl jsi tento měsíc přesčas?" s rychlými volbami. Když appka odpověď
zná z výplatnice, neptá se — jen oznámí „(z výplatnice)".

## ⚖️ Simulátory vah v admin panelu **(Session 22)**
Záložka Skóre s přepínačem mezi konfigurací skóre a Obrazu. Posuvníky vah,
editovatelné kotvy, živý přepočet na skutečných datech i na čtyřech modelových
profilech. Bez ukládání — generuje blok k přepsání do `helpers.js`.

## 🚩 Nahlášení špatně přečtené účtenky **(Session 22)**
Tlačítko u upozornění na rozpor. Odešle obchod, datum, obě částky a názvy
s cenami položek. **Fotka jen po výslovném zaškrtnutí** — u zaškrtávátka stojí,
co je na účtence vidět. Admin rozhraní řadí hlášení podle velikosti rozdílu.

## 📈 Oficiální inflace z ČSÚ **(Session 22)**
Routa `/inflace` ve Workeru, sada CEN0101E, meziroční index včetně oddílů
COICOP. Cache 7 dní.

## ✅ Kontrola účtenky hned po skenu **(Session 22)**
Když součet položek nesedí na částku na dokladu, appka to řekne neutrálně
a nabídne opravu jedním klikem — nikdy nepřepisuje sama.

---

# Session 24 (2026-09-26 až 2026-10-03) · v11.04 → v11.26

## 🗺️ Mapa položek pro uživatele **(Session 24, v11.05 / v11.09)**
`cesta: Analýza účtenek → 🗺️ Mapa položek` – položky z vlastních účtenek s řetězem taxonomie (oblast › podkategorie ›
obecný název), statistika pokrytí, filtry (oblast, bez kódu, mimo taxonomii, moje volby), hledání. Karta výrobku po klepnutí:
fotka, český název se zdrojem, značka, gramáž, Nutri-Score, NOVA, éčka, štítky, moje nákupy po obchodech, semafor živin
(FSA), složení a alergeny, rozpočtová kategorie. Sekce „💼 Podkategorie → rozpočet". „🔄 Přeřadit staré účtenky podle mapy" s náhledem (v11.22).

## ▮▮ Čárové kódy (EAN) **(Session 24, v11.06 → v11.25)**
- 📷 u položky v editoru účtenky (živá kamera i fotka kódu), spojení obchod + zkratka → EAN pro komunitu.
- `cesta: Analýza účtenek → 📸 Skenovat → 📷 Skenovat čárový kód` – samostatné skenování, pak přiřazení k položce z účtenky (v11.25).
- Český název výrobku: název z kódu + „Česky" se zdrojem, ✎ Opravit/Doplnit (v11.24).
- 📸 Vyfotit obal (neznámý výrobek, chybí název/zařazení) a 📸 Vyfotit tabulku živin („podle českého obalu") – fotka se neukládá; Free 3/měs.
- Odkaz na přidání do Open Food Facts u neznámého výrobku.

## 🧭 Taxonomie výrobků **(Session 24, v11.07)**
`data/taxonomie.json` – 13 oblastí, 139 podkategorií, 902 obecných názvů, COICOP podle spotřebního koše ČSÚ 2026,
výchozí rozpočtová kategorie. Admin Mapa: výběr obecného názvu přes našeptávač, „💡 Návrh", „🔄 Převést na taxonomii".

## ⛽ Vozidla a tankování **(Session 24, v11.11 / v11.14 / v11.17)**
`cesta: Měřidla → 🚗 Vozidla a tankování`. Blok „⛽ Tankování" v transakci Auto › Palivo (vozidlo, litry, tachometr,
cena u stojanu kvůli kuponům, palivo, plná nádrž; předvyplnění z poznámky „20l 83448"). Karta vozidla: klouzavá spotřeba,
cena za km, průměrná cena, ušetřeno na kuponech. „📊 Detail": tabulka tankování s řádkem Celkem, grafy. „🤝 Příspěvky na cestu"
(příjem s peněženkou, čistý náklad), propojené oboustranně s Transakcemi.

## 📟 Energie a voda **(Session 24, v11.12 → v11.21)**
`cesta: Měřidla → 📟 Energie a voda`. Měřidla (elektřina, plyn, voda, teplo; dvoutarif VT/NT), odečty, vyúčtování,
odhad vyúčtování dopředu a doporučená záloha. „📊 Detail spotřeby": statistika, graf po měsících, tabulka odečtů,
zálohy od data (měřený rok), vyhodnocení čtvrtletí/pololetí/rok, doplatky a přeplatky. Blok 📟 v transakci (měřidlo,
záloha/doplatek/přeplatek, odečet k datu platby). Úkol „📟 Zapiš stav měřidel" v měsíčním checklistu.

## 🤖 AI zařazení vlastních kategorií do COICOP **(Session 24, v11.13)**
`cesta: Nastavení → Kategorie` – banner a značka „🤖 odhad", potvrzení/změna. Admin → Adopce kategorií → schvalování.

## ⭐ Hlavní zdroj příjmů **(Session 24, v11.15)**
`cesta: Nastavení → Kategorie → ✎ příjmové kategorie`. Výplata pro Radar a Příští měsíc se hledá v označených kategoriích.

## 💳 Karty útraty v Reportu **(Session 24, v11.18 / v11.21)**
`cesta: Měsíční report → 💳 Kam šly peníze` – Bydlení, Doprava, Předplatné, Nákupy, Zábava, Jídlo a pití (+ Ostatní),
srovnání se stejně dlouhým předchozím obdobím, účtenky rozdělené po položkách, ruční karta u kategorie.

## 📄 Měsíční report na skutečných datech **(Session 24, v11.27)**
`cesta: Report (🗂️) → 📄 Měsíční report` – Free 2 strany, Premium 4 strany podle návrhu v4; „📄 Uložit jako PDF / tisk". Postřehy a doporučení zatím spočítané pravidly. Druhá záložka „📊 Matice kategorií" (Premium).

## 🆓 Účtenky pro Free **(Session 24, v11.16)**
3 skeny měsíčně + ukazatel „zbývá X ze 3", nástroje nad účtenkami s 💎.

## 🧭 Zdražování, inflace a statistiky přes taxonomii (T4) **(Session 24, v11.19 / v11.26)**
Zdražování → „🧭 Podle výrobků" (cena za kg/l/ks, nejlevnější obchod) + shrinkflace napříč obchody. Inflace → „🧭 Co tě
zdražuje nejvíc" (po podkategoriích podle dopadu). Statistiky → „🧭 Za co utrácíš".

## Ostatní **(Session 24)**
- Menu Měřidla (Vozidla + Energie a voda) s ilustracemi v kartách (v11.22).
- Péče o sebe (cat47), výběr z bankomatu jako přesun s nápovědou (v11.16).
- Hlavní menu na mobilu se zavře klepnutím vedle (v11.18).
- Vymazat data: záloha Výplatnice, Tankování a Energie do JSON (v11.21).

---

# Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61

> Nové a změněné funkce ze Session 25. Kontext v `Summary_s25.md`. Na začátku dodatek v11.28–v11.30.

## Dodatek v11.28–v11.30 (2026-10-04 až 05) **(Session 25)**
- **Nový výběr kategorie** (v11.28) · `cesta: + Přidat transakci → Kategorie`
  - nahoře 6 nejčastějších za 90 dní, pod tím rozbalovací skupiny
  - 2 sloupce, na šířku 3
  - skupiny jsou jen zobrazení, data se nemění
- **Zůstatek peněženky ke dni** (v11.28, ADR-183) · `cesta: Peněženky → upravit`
- **Import výpisu:** peněženka výpisu a výběry z bankomatu jako přesun do Hotovosti (v11.28)
- **Měsíční report:**
  - zůstatek den po dni (v11.28)
  - **✉️ Poslat e-mailem jako PDF**, automaticky 4. den v měsíci (v11.28, ADR-184)
- **📌 Uschovat fotky účtenky (N)** a automatické uschování (v11.28, ADR-185)
- **Proklik z Predikce** do Transakcí vyfiltrovaných na kategorii a měsíc (v11.29)
- **Detail vozidla:** čitelnější písmo a širší okno (v11.29)
- **Čárové kódy** (v11.30):
  - přiřazení k položce přes seznam účtenek
  - ✕ Odebrat chybné přiřazení
  - kód i ze souboru
  - ✕ Zavřít ve skeneru

## 📐 Statistika položek – nový modul **(Session 25, v11.35, Premium)**
`cesta: Analýza účtenek → 📐 Statistika položek` (`js/statistika-polozek.js`). Každá položka z účtenek zařazená podle
CZ-COICOP, taxonomie, obchodu, štítku a kategorie rozpočtu.
- **Filtry:**
  - období, COICOP (všechny úrovně číselníku), oblast, podkategorie
  - obchod, kraj a město pobočky, štítek, kategorie
  - jen s čárovým kódem, hledání
- **Výstupy:**
  - útrata, počty, průměr na nákup
  - „Útrata podle“ libovolné dimenze s podílem
  - vývoj po měsících
  - tabulka položek: Ø cena, Ø za kg/l, nejlevnější obchod. Klik otevře kartu výrobku.

## 📚 Číselník CZ-COICOP 2018 a 5. úroveň **(Session 25, v11.36 / v11.41)**
- **Číselník:** `data/coicop2018.json` (871 kódů, 5 úrovní).
- **Karta výrobku:** kód v zápisu ČSÚ, název nejhlubší úrovně, cesta číselníkem a váha ČSÚ v ‰.
- **Taxonomie v1.2:** 470 názvů potravin s kódem 5. úrovně.
- **Zdražování:** výběr „🔍 Sledované položky“ přímo nad kartami (v11.41).

## ⚖️ Gramáž, 📍 pobočka, 📊 ceny po krajích **(Session 25, v11.37–v11.39)**
- **Balení** jako samostatné pole: titulek karty bez gramáže, cena za kg/l z balení (v11.37).
- **Pobočka** z hlavičky účtenky (v11.38):
  - `cesta: editor účtenky → 📍 Město pobočky + kraj` – u starších účtenek ručně
  - 🏪 Obchody ukazují města poboček
- **Sdílené ceny po krajích** (v11.39, ADR-189):
  - `cesta: Mapa položek → výrobek → Ceny v kraji` – průměr po obchodech za poslední měsíc, 🏆 nejlevněji, rozpětí, počet lidí, „ty jsi platil o X víc“
  - od 3 lidí
  - vypnutí: `Nastavení → Data & Soukromí → Sdílet ceny z účtenek`

## 🗺️ Karta výrobku – vývoj v S25 **(Session 25, v11.32 → v11.57)**
- **v11.34 · Rozšířená karta:**
  - Názvy a aliasy
  - Výrobek a balení (výrobce, země, obal)
  - Identifikace a zdroje dat
  - chybějící živiny s tlačítkem fotky
- **v11.40:** barevné nadpisy, „Váha v koši ČSÚ“ s vysvětlením ‰.
- **v11.42:** volba období pro tvůj podíl (12 měsíců / roky / celá doba).
- **v11.43 · Ruční nutriční hodnoty** na 100 g / 100 ml:
  - kJ → kcal
  - kontroly „z toho ≤ celkem“, součet ≤ 100 g, energie ≤ 900 kcal
  - upozornění na nesoulad 4/4/9 kcal
  - záloha předchozích hodnot ve workeru
- **v11.56 · Přestavba v2:**
  - bloky Výrobek, Zařazení, Názvy z účtenek, Balení a složení, Moje nákupy, Ceny v kraji, Identifikace (sbalená), Rozpočet
  - mřížka popisek | hodnota
  - **Zařazení:** oblast → kategorie → obecný název → COICOP
  - panel COICOP: hierarchie a srovnání výdajů za období 3/6/12 měsíců / rok / vše, se základem potraviny nebo všechny výdaje
  - **Názvy z účtenek** každý jen jednou, s obchody a počtem nákupů
- **v11.57:**
  - **tři názvy**: Název z EAN · Obal – přední strana · Obal – CZ popisek + Dovozce (ADR-202)
  - **📸 Vyfotit český popisek** (worker druh `popisek`)
  - panel COICOP rozbalitelný přímo z řádku COICOP
  - tlačítka živin jen v bloku Balení a složení

## 📦 Moje výrobky a čárové kódy **(Session 25, v11.48–v11.55)**
- **🎯 Nejspíš** (v11.48) – při přiřazení kódu nahoře položky seřazené podle značky, názvu, gramáže a druhu.
- **📦 Moje výrobky** (v11.49) – všechny výrobky podle kódu:
  - kolikrát a kde koupeno, poslední cena
  - co chybí: neznámý / bez živin / bez českého názvu / nepřiřazený
  - filtry a hledání
  - samostatné skeny se pamatují až 300
- **✍️ Zapsat název / založit kartu výrobku** u neznámého kódu (v11.50) – název, značka, balení, druh.
- **K vyřízení** (v11.51) – `cesta: 📸 Skenovat` – jen kódy bez názvu nebo nepřiřazené, s ✍️ Zapiš název / 🔗 Přiřadit.
- **„📝 zatím jen zkratka z účtenky“** (v11.54):
  - výrazné pole „🇨🇿 Český název výrobku (opiš z obalu)“
  - ✓ Přiřazeno u hotových
- **Samostatná záložka** `Analýza účtenek → 📦 Moje výrobky` (v11.55, ADR-201):
  - zkratka se do názvu nepřebírá (ADR-200)
  - odkaz „přiřadit i k jiné položce“ zrušen

## ⏳ Čekací okno při analýze účtenky **(Session 25, v11.53, Milan)**
`cesta: Analýza účtenek → 📸 Skenovat → Analyzovat`:
- přesýpací hodiny, kroky, uběhlý čas, průběh
- pod oknem nejde nic zmáčknout
- po 20 s Zrušit
- Zpět okno nezavře
- dvojí ťuknutí nespustí dvě analýzy

## 🔄 Synchronizace bez přepisování **(Session 25, v11.52)**
Pro uživatele:
- Změny z telefonu a PC se slučují po záznamech.
- Rozepsaný formulář, editor, karta ani okno se nepřekreslí. Změny odjinud počkají, toast to oznámí.
- Offline nic neztratí ani po restartu.
- Při zavření nebo přepnutí appky se čekající uložení odešle hned.
- Detaily: ADR-195 až ADR-198, FIX-432 až FIX-438.

## 📎 Doklady a úložiště **(Session 25, v11.46–v11.50)**
- **Konec záruky** na Dashboardu (≤ 60 dní) (v11.46).
- **🔎 Najít fotky bez účtenky** (v11.49).
- **Úložiště podle tarifu** (v11.50):
  - počítadlo „X z Y fotek · MB · zbývá“
  - **Admin → 💾 Úložiště**: R2 10 GB, fotky po uživatelích

## 📄 Měsíční report – AI komentář **(Session 25, v11.47, Premium)**
`cesta: Report → 📄 Měsíční report`:
- shrnutí, hodnocení, 3 postřehy, doporučení, komentář k výhledu
- ověřená čísla (ADR-192)
- uzavřený měsíc se okomentuje sám, běžící přes „✨ Napsat AI komentář“
- je i v e-mailovém reportu

## Účtenky – další změny **(Session 25)**
- **Duplicitní účtenky** (v11.32): „Zobrazit“ a smazání i s transakcí; smazání v Historii nabídne smazat transakci.
- **Zelený štítek** (v11.33 → v11.34): paměť uživatele + model ČSÚ (ADR-186).
- **Vážené zboží** (v11.34): v poli částka za položku, cena za kg pod tím.
- **Zdražování → podle výrobků** (v11.40):
  - cena za kus nad cenou za kg/l
  - rozbalení jednotlivých nákupů a medián po obchodech
- **Naskenované výrobky se pamatují** (v11.40).

## Kalendář → Pracovní **(Session 25, v11.33, Milan)**
- **📋 Kopírovat úsek:** vložit jednou / do konce měsíce / do konce roku, ↩ Vrátit poslední vložení.
- **Dovolená v hodinách** (`Hodin dovolené / rok`).
- **Čistá výplata pro každý měsíc** (`workCal.salaryM`).

## Ostatní **(Session 25)**
- **Smazání účtu i z Firebase Auth** a stránka `financeflow.cz/smazani-uctu.html` (v11.45, ADR-191).
- **Landing page:** hamburger menu na mobilu a tabletu (v11.44).
- **Inflace / Detektor / Pravidelně nakupuješ:** bez obecných názvů oddělení (v11.46).
- **Finanční obraz:** karty bez dat řeknou, co chybí (v11.46).
- **Tlačítko Zpět na telefonu** (v11.51, ADR-194).

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

## 🎨 Vlastní ikony **(Session 25, v11.58)**
SVG sada (13 oblastí, 12 podkategorií, ikony karty výrobku a akcí). Ikona se k položce přiřadí sama podle taxonomie.
- `cesta: Analýza účtenek → 🗺️ Mapa položek`: dlaždice u položek, filtry oblastí, Podkategorie → rozpočet.
- Karta výrobku: dlaždice, nadpisy bloků, Oblast/Kategorie, tlačítka.
- 📦 Moje výrobky: výrobek bez fotky má ikonu podle druhu.
- 💹 Zdražování → Podle výrobků a 🧭 Za co utrácíš.

## 📄 Měsíční report – skóre a zarovnání **(Session 25, v11.59)**
`cesta: Měsíční report → 9 · Vývoj finančního skóre`
- Neměřený měsíc: „–“, „zatím nelze určit“, kolik % skóre jde změřit a co chybí.
- Měřený měsíc: „ve hře X z 310“, když se část nedá změřit.
- Patička říká, za který měsíc skóre je.

`→ 11 · Z účtenek`: čísla stojí v jednom sloupci.

## 🗂️ Jednotná karta výrobku **(Session 25, v11.60)**
`cesta: Analýza účtenek → 🗺️ Mapa položek → výrobek`
- **Stejná políčka s kódem i bez:**
  - Název z EAN, Obal – přední strana, Obal – CZ popisek, Značka, Výrobce, Dovozce,
  - Čisté množství, Typ výrobku, Obal, Země původu, Prodává se v, Nutri-Score, Složení, Alergeny, Nutriční hodnoty.
  - Prázdné = „----“.
- **✎ Doplnit ručně** a **✍️ Zadat ručně** (živiny se složením) jdou i bez kódu. Uloží se do osobní karty a název opsaný z obalu se ukáže i v seznamu.
- **Přední strana obalu** jde vyfotit, nebo opsat.
- **Zařazení → COICOP:** rozbaluje se jen číselník ČSÚ, Srovnání výdajů je vidět vždy. „Váha ČSÚ – průměrná domácnost“ a „Tvůj podíl“ mají žlutý, větší nadpis.

## Dodatek v11.61 (2026-10-10) **(Session 25)**

### Karta výrobku: oprava každého políčka a štítek zdroje **(Session 25, v11.61)**
**Cesta:** Analýza účtenek → 🗺️ Mapa položek → karta výrobku → Výrobek / Balení a složení.
- **Upravitelná políčka (✎ Opravit / Doplnit ručně):** značka, výrobce, dovozce, čisté množství, typ výrobku, obal, země původu, prodává se v, Nutri-Score, složení, alergeny.
- **Kam se oprava uloží:** s kódem pro všechny, bez kódu jen tobě. Prázdná hodnota u kódu = „údaj nevíme“ a Open Food Facts ho nevrátí.
- **Štítek u každého údaje:** 🌍 Open Food Facts, 🇨🇿 komunita, ✍️ tvůj zápis, 🧾 z účtenky. U opraveného údaje z OFF je pod ním „Open Food Facts uvádí: …“.

### Jedna karta všude **(Session 25, v11.61)**
**Cesta:** Analýza účtenek → 📦 Moje výrobky (i 📷 K vyřízení) → klepnutí na výrobek.
- Otevře stejnou kartu jako Mapa položek.
- Výrobek, který ještě není na účtence, má místo nákupů „🔗 Přiřadit k položce z účtenky“.
- Po samostatném skenu je tlačítko „📇 Otevřít celou kartu výrobku“.

---

# Session 26 (2026-10-10 až 2026-10-16) · v11.62 → v11.83 **(Session 26)**

> ⚠️ **(Session 26 update) k „Karta výrobku: oprava každého políčka“ (v11.61):** od v11.82 Nutri-Score ručně upravit nejde, prázdná pole s kódem mají „🌍 Doplnit na Open Food Facts“ a Dovozce se ukáže jen, když je známý (ADR-220).

## 🧾 Výplatnice **(Session 26, v11.77–v11.83)**
`cesta: Kalendář → 🧾 Výplatnice`
- **📥 Import / 🤖 AI:** 4 kroky (vyfotit pásku → „📋 Zkopírovat pokyn“ → ChatGPT / Claude / Gemini → vložit odpověď nebo 📂 nahrát soubor .json / .txt, i víc najednou). Neznámé položky se přidají do šablony, odvody se opisují z pásky, nesedící měsíc se nenaimportuje. Nezdaněné připočty (stravenkový paušál).
- **Karta měsíce = celá páska:** hlavička (fond, odpracováno, tarif, PPÚ), každá položka s kódem a barvou složky, ZP / SP v %, daň před slevami, slevy, odvody v % z hrubé, každá srážka, dobírka, srovnání s minulým měsícem.
- **🔭 Megagraf** (hned pod kartou měsíce, na mobilu přes celou šířku): 30 řad (Kč, hodiny, %, Kč/h), klepnutí H → V → vypnout (nejvýš 6), sloupce / skládané / čáry, období 12 m / 24 m / vše, 6 rychlých pohledů, pás událostí ⏱ 🏖 🩺 🎁, výpis měsíce klepnutím, tabulka.
- **❓ Zeptej se svých výplat:** 7 otázek (přesčas a odvody, kolikrát přesčas, čistého za hodinu přesčasu, dovolená a paragraf, je 734 Kč konstanta, nejlepší měsíc, víkendy a noci) – text + tabulka + přepnutí megagrafu.
- **📊 Z čeho se skládá hrubá mzda:** osa v Kč, průměr, filtr šesti složek (pevná, příplatky, přesčas, prémie, odměny, ostatní), tabulka s průměrem a součtem.
- **📈 Prémie, příplatky a přesčas:** prémie sloupce, příplatky So+Ne / noční / svátek a přesčas čáry.
- **💪 Přivýdělek nad rámec:** přesčas, svátek, noční, So+Ne, odměny po rocích; čistá část přesně, kumulativně od začátku roku.
- **🛡️ Podíl pevné složky:** stupnice 60–90 %, mřížka, průměr, hodnoty u min / max / posledního.
- **🏛️ Daně a odvody:** filtr ZP / SP / daň / hrubá / čistá / přesčas, přesčas → odvody z něj, „Z 1 000 Kč zůstane“ (+ je to konstanta?), tabulka.
- **🧾 Roční zúčtování daně:** výběr roku, přeplatek / nedoplatek a odkud je, rozpis, jiný zaměstnavatel / odpočty / děti, termíny (15. 2., výplata za březen), upozornění na daňové přiznání po termínu.
- **🎁 Mimořádné odměny** po letech, **✂️ Srážky** po měsících (graf + tabulka).

## 🗓️ Pracovní kalendář **(Session 26, v11.75–v11.81)**
`cesta: Kalendář → Práce`
- Směna 12 h − 1 h přestávka = 11 h (Odpracováno, dovolená, **přesčas**).
- **Sumář:** „14 směn + 1 přesčasová směna“, dlaždice **🩺 Paragraf** (snižuje mzdu, dávka od ČSSZ), Zůstatek dovolené z pásek + kalendáře.
- **💰 Hodinová mzda → 📈 Odhad výplaty za měsíc** z výplatnice + hodin kalendáře s rozpisem, srovnání s páskou, kdy přijde.
- **🧪 Simulovat přesčasy:** klepnutí na volný den (denní / noční / zrušit) → o kolik víc na účet, nic se neukládá.
- Typ dne 🩺 Paragraf.

## 🧾 Účtenky a doklady **(Session 26)**
`cesta: Analýza účtenek`
- Editor: Celkem nad poli, pevné sloupce, **sloupec Celkem za položku**, hromadná kategorie, zaokrouhlení jako nabídka, **♻️ vratné lahve**, záporná cena povolena.
- Historie a Doklady vždy na správnou účtenku; 📎 Doklady filtr záruky, řazení, hledání.
- Nákupní DNA podle kategorií položek, 🥗 živiny v nákupu.

## 📷 Čárové kódy a karta výrobku **(Session 26)**
- Automatické přiřazení známých výrobků a komunity (jasně vedoucí kód), doplnění starších nákupů, Inflace s názvem výrobku.
- Admin: 🆕 nové karty od uživatelů, 🔒 zámek zkratka → kód, ✎ oprava názvu karty z EAN, 🔄 načíst znovu z Open Food Facts (i v kartě).
- Karta: pruhy % denní dávky u energie / bílkovin / sacharidů / vlákniny, Nutri-Score jen z OFF, prázdná pole → Open Food Facts, Dovozce jen známý, prodejny bez duplicit, obnova po 90 dnech i při otevření.
- Skener: kód z fotky bez pádu, ostření, 🔍 Přiblížit, 🔅 Ztmavit.

## Další **(Session 26)**
- **⚠️ Podezřelé páry za všechny měsíce** (`Transakce → lišta → 🔎 Všechny měsíce`), „Není duplikát“ natrvalo, ochrana transakcí účtenky.
- **💾 Uložit změny?** u všech oken s Uložit; „🔄 Ukázat změny“.
- **Měsíční report** v novém vzhledu (karty se sloupci, kalendář útraty, logo).
- **Osa života:** barevné poznámky, rozsah, filtr, posuvník.
- **Import:** šablona se znaménkem.

---

# Session 26 · pokračování (2026-10-16 až 2026-10-18) · v11.84 → v11.89 **(Session 26)**

## 📟 Energie a voda – karta měřidla **(Session 26, v11.84)**
`cesta: Měřidla → 📟 Energie a voda → karta měřidla`
- Vše v kartě (žádné okno): 📟 Zapsat odečet, 🧾 Zapsat vyúčtování, 📋 Odečty a vyúčtování, 📊 Detail spotřeby, ⚙️.
- **Odečet:** „Elektroměr má: jeden tarif / ☀️ VT + 🌙 NT“, VT – vysoký tarif (T1), NT – nízký tarif (T2); dotaz při přepsání dne a při poklesu („nejsou VT a NT prohozené?“).
- **📋 Víc odečtů najednou:** řádky „datum; VT; NT“, 🤖 pokyn pro AI ke screenshotu z aplikace dodavatele.
- **📋 Odečty a vyúčtování:** stav + přírůstek, ✎ upravit, 🗑 smazat.
- **Aktuální období:** spotřebováno do posledního odečtu (VT / NT), odhad za celé období s pruhem, „loni za stejné dny“; ⚙️ Fakturační období začíná.
- Odhad zbytku období podle loňska (jinak průměru).

- **(v11.85)** ⚙️ Tarif (jeden / VT + NT) hned pod Druhem, jen u elektřiny; Druh uloženého měřidla jako text; plyn v m³; zima plynu podle loňských odečtů, varování bez nich.

- **(v11.86)** Transakce: štítky aktivních filtrů s ✕, „⚙️ Filtr (N)“, nadpis „všechny měsíce“ (`cesta: Transakce`). Měřidla: ⚙️ → 🔄 Měsíční záloha → „Zapisovat do transakcí: ano“ = opakovaná platba a každý měsíc transakce s vazbou; doplatek / přeplatek hned po uložení vyúčtování.

- **(v11.87)** Megagraf: ⛶ Celá obrazovka, osy tlačítky, Od ledna, Kumulativně. Podezřelé: 🧾 položka účtenky = transakce. Účtenky: návrh prohození dne a měsíce. Vozidla: sloupec Ušetřeno, graf ceny bez překryvu.

- **(v11.88)** Vozidla: „📷 Účtenky z benzínky → tankování“ (litry, Kč za palivo, sleva z účtenky; doplnit vozidlo + tachometr), v úpravě transakce „📷 Doplnit z účtenky“. Výplatnice: stránky 🧾 Výplatnice | 🔭 Megagraf, řazení ↓ / ↑, otázky „Kolik dovolené mi zbývá?“ a „Seřaď hrubou mzdu“.

- **(v11.89)** 📲 Notifikace z telefonu (`cesta: Import z banky (BETA) → 📲`): propojení telefonu kódem, 📥 Doručené (přidat / spojit s účtenkou / zahodit / zapsat ručně), „Účtenka převezme platbu z notifikace“. Android appka FinanceFlow Inbox v repu financeflow-native.

---

# Session 27 (2026-10-19 až 2026-10-24) · v11.90 → v12.10 **(Session 27)**

## 🧮 Kalkulačky **(Session 27, v11.90–v11.91)**
`cesta: menu → Nástroje → 🧮 Kalkulačky`
- Rozklikávací karty s hlavním výsledkem z dat; uvnitř políčka z dat (↺), vějíř Monte Carlo (medián, 50 %, 90 %), tabulka a „Jak to počítám“.
- **🛟 Rezerva** – na kolik měsíců vystačí úspory, pravděpodobnost 3 / 6 měsíců.
- **🚬 Cena zlozvyku** – kategorie i položky účtenek (slova pivo, víno, cigarety…), hodiny práce, „kdyby se investovalo“.
- **📅 Do výplaty** – „s X % vyjdeš, v nejhorších 10 % chybí Y Kč“.

## 🧾 Účtenky **(Session 27)**
- **✍️ Ruční účtenka** (v11.92) – `cesta: Analýza účtenek → 📸 Skenovat → ✍️ Zapsat účtenku ručně`; 📷 Přidat skenem kódu (v11.93, bez ceny).
- **Název výrobku z kódu pod položkou** + žlutá kontrola kódu proti zkratce (v11.93).
- **Jedna zkratka → víc druhů** (v11.94) – výběr „Který druh?“ pod řádkem položky.
- **Větší pole tagu**, kurzor neuskočí (v11.97).

## 🗺️ Mapa položek **(Session 27)**
- Karta podle čárového kódu (v11.92, FIX-485).
- **Názvy z účtenek:** 📅 data nákupů → otevře účtenku v editoru a zvýrazní položku; ✎ Opravit název → karty se spojí (v12.09).
- **🔄 Opravit kategorii u starých účtenek** – po výrobcích se zaškrtnutím a důvodem (v12.09).
- **Pasti v zařazení** – makový hřeben, smetanový krém, drůbeží hamburger, nektarinky koš (v12.09).

## 🔎 Zeptej se svých dat **(Session 27, v11.96)**
`cesta: menu → AI Asistent → 🤖 AI Rádce → 🔎 Zeptej se svých dat`
- Otázka vlastními slovy (káva, pečivo, jak často do obchodu…), hlavní číslo, přepínání Období / Měřit / Výstup / Rozpad, „Co jsem započítal“.

## 💰 Majetek, skóre, dluhy **(Session 27)**
- **Čistý majetek ke konci vybraného měsíce** + upozornění na mínus v hotovosti (v11.98).
- **Rezerva ve skóre:** hotovost, účet, spořicí, jiné peněženky, rezervní aktiva a cíle ÷ Ø výdajů 6 měsíců (v11.99–v12.00).
- **📜 Změny půjčky** (mimořádná splátka, nová splátka, nový úrok, navýšení, konsolidace) a **Zbývá · ke dni** (v12.01) – `cesta: 💸 Dluhy → půjčka → Upravit`.
- **Splátka z Opakované platby snižuje Zbývá**, **Splátkový kalendář od začátku s 📍 Dnes a Odplaceno** (v12.02).

## 🔁 Transakce a duplicity **(Session 27)**
- Zůstatek v závorce sedí s Peněženkami (v11.90).
- Tlačítka duplikátu v řádku platí pro ten řádek, filtr Podezřelé se sám vypne (v12.03–v12.04).

## 📲 Doručené **(Session 27, v11.91, v12.06)**
`cesta: Import z banky (BETA) → 📲 Notifikace z telefonu`
- ⬇️ Stáhnout appku pro Android (APK z `financeflow-inbox`), postup v pěti krocích.
- Tatáž platba 2× = jedna položka, banka podle aplikace, čistý název obchodníka, 📈 Investice a ↔️ Přesun, karta / účet → peněženka.

## 💹 Ceny a obchody **(Session 27)**
- **Stejné se stejným** v Zdražování → 🧭 Podle výrobků, zálohy mimo ceny, palivo v Inflaci za litr (v12.05–v12.06).
- **🏪 Trend nákupů po obchodech** (v12.07): Analýza účtenek → Trend útrat dle obchodů (6 / 12 měsíců / rok), Report strana 3, Grafy → 🏪 Obchody (rok, porovnání let, tabulka).
- **Jednotky:** palivo l, vážené kg / l, Ø za jednotku (v12.08).

## ⛽ Vozidla **(Session 27, v12.05)**
- Z účtenky jen skutečné palivo, ✏️ úprava a 🗑 odebrání tankování, ⚠️ nereálná cena za litr, kontrola tachometru.

## 📊 Grafy a Výplatnice **(Session 27)**
- Grafy → Denní: přepínání měsíců (v12.06).
- 🔭 Megagraf: „Seřadit podle řady“ u více řad (v12.08).

## 🛒 Nákupní seznam **(Session 27, v12.10)**
`cesta: Nákupy → ➕ Přidat do nákupního seznamu → Název produktu`
- Našeptávač bez dvojic, jen poslední cena, dlouhý název se zalomí. Hlídač ceny vždy na záznam s cenou.

## Dodatek Session 27 · v12.11–v12.12 **(Session 27)**
- **📅 Analýza účtenek od vybraného měsíce** (v12.11–v12.12): Statistiky s přepínačem 📅 měsíc | ∞ Vše (Za co utrácíš, souhrn, Výdaje dle kategorie, Co nakupuješ), Nejčastější položky a Vývoj nákupů 1M–12M do vybraného měsíce, Trend, Slevy, Statistika položek, Srovnání ČR za rok, 🧬 Nákupní DNA s přepínačem, Trend obchodů podle roku nahoře. Bez probliknutí při přepnutí měsíce.
- **🔗 Spojit s…** (v12.12) – `cesta: Analýza účtenek → 🗺️ Mapa položek → karta`: hlavní název, najít kartu, 🔗 Spojit, ✕ Odpojit u aliasu.
- **📄 Report → strana 🏪 Obchody** (v12.12): obchody měsíce, 3 největší a 3 nejmenší nákupy, srovnání s minulým měsícem, trend od ledna.
- **💱 Převodník** (v12.11) – `cesta: Kurzy měn`: částka, z / do, ⇅ Prohodit, kurz ČNB.
- **🎂 Narozeniny, svátky a výročí** (v12.11) – `cesta: Narozeniny & přání → + Přidat`: druh, rok → věk („40 let“, „bude 41 let“), druh i na Dashboardu a v Budoucích platbách.


---

# Session 28 (2026-10-26 až 2026-11-06) · v12.13 → v12.38 **(Session 28)**

## 👛 Peněženky a převody
- **Přesun mezi měnami kurzem ČNB** (v12.13) – `cesta: Peněženky → 🔄 Převod`, i šablony přesunu; zůstatky hned.
- **Smazání převodu maže celý pár** (v12.30) – `cesta: Transakce → převod → ✕`.

## 📲 Doručené (v12.15)
- `cesta: Import z banky → 📲 Doručené`: příchozí platba jako příjem, zapamatované karty a účty (🧠, ✕ zapomenout), typ platby předvyplněný.

## 📟 Energie a voda
- **📅 Rozpis záloh, 💡 srovnání záloh se spotřebou a návrh zálohy, přepínač měřidel** (v12.17) – `cesta: Majetek → 📟 Energie a voda`.
- **Záloha ze šablony: ne / jen připomínat / zapisovat** (v12.29), štítek „⚙️ zapíše se samo“ místo „auto“.
- **Plyn: Cena za m³ + ceník v Kč/kWh s koeficientem** (v12.37) – `cesta: plynoměr → ⚙️ Nastavení`; detail ≈ Kč/kWh a kWh.

## 🔄 Opakované šablony
- **První splatnost** čtvrtletní / roční / týdenní (v12.19), **zápis v den splatnosti** (v12.26), **formulář jako Transakce** (podkategorie, typ platby, tagy, v12.27).

## 🧾 Účtenky
- **⭐ Sledovaná témata** (v12.20) – `cesta: Statistiky → ⭐ Sledovaná témata`, ⭐ u položky / platby, AI paměť.
- **Oprava přiřazeného kódu, výběr položky bez limitu, druhá cesta po skenu** (v12.21).
- **Karta výrobku – srovnání s ČSÚ ① celkem ② uvnitř oddílu, od první účtenky** (v12.22–v12.28), 🚫 Bez živin.
- **Známé položky po skenu** (spojení obchod + zkratka, historie, v12.28), **název doslova + šedý výklad** (v12.32).
- **Transakce jde s opravenou účtenkou** (datum, obchod, v12.33), **úprava transakce z účtenky jen v editoru účtenky** (v12.34).
- **✂️ Transakce účtenky rozdělená podle kategorií položek** (v12.35) – `cesta: Transakce → řádek účtenky (📷 ✂️ N× ▾)`; část 📷 otevře editor; filtr kategorie ukáže i část.
- **🧭 Za co utrácíš → rozklik po měsících** (v12.19, TODO-372).

## ✂️ Rozdělení transakce (v12.34)
- Části s kategorií i podkategorií rozdělované platby, části nejsou duplikáty; smazání rozdělené platby maže i části (v12.35).

## 💳 Půjčky
- **Zbývá jen o jistinu, smazání / úprava splátky se promítne** (v12.30).
- **💸 Poplatky a pojištění → skutečné RPSN** (v12.37) – `cesta: Dluhy → ➕ / ✎ půjčka`.

## 📄 Report, predikce, skóre
- Výhled příjmů (šablony + vážený průměr), jeden limit kategorie, splátky s rozpisem (v12.31–v12.34); šablony podle frekvence a rozpisu záloh, čtvrtletní a roční platby ve výhledu (v12.36); odhad nepravidelných výdajů (v12.36); bonus soustavnosti bez běžícího měsíce (v12.37).

## 🇨🇿 Inflace a 👥 Komunita
- **Tvoje inflace vs. průměrná roční míra ČSÚ** (v12.36–v12.38).
- **Komunita přepočtená na tvou domácnost**, popisek „průměr lidí, kteří za to utrácejí · n z k“ (v12.38).

## 🤖 AI rádce (v12.37)
- **Dnešní tip** jednou denně (uložený), přejmenováno z „AI poradce“.

## 🧾 Výplatnice (v12.38)
- Dopočet zálohy na daň s 23 % nad 3× průměrnou mzdu.


---

# Session 28 · dodatek (2026-11-07 až 2026-11-08) · v12.39 → v12.42 **(Session 28)**

## 🧾 Nový editor účtenky (v12.42)
- Položka jako karta (bez posouvání do stran): **Název** (návrh AI / tvůj, „vrátit návrh AI“), **🧾 z účtenky** (doslova), **▮▮ karta výrobku**, kategorie a podkategorie, ks × cena, balení.
- **Sleva** jen u zlevněné položky (zaplaceno + přeškrtnutá původní cena), „+ sleva“, nahoře „ušetřeno na slevách“.
- Zelené pole **Druh** s nápovědou.
- **# modrý tag a poznámka** u položky, **☑ Vybrat** víc položek najednou.
- **Celý nákup:** modré tagy, poznámka, **Kam se účtenka zapíše** (části podle kategorií, tagy, ušetřeno).
- Tagy: tag položky jen částkou položky. Hledání a filtr tagu v Transakcích vidí položky i poznámku nákupu.

## 📋 Transakce (v12.39–v12.41)
- Swipe se zámkem směru, **filtr ceny** (od / do), ⚠️ a „Není duplikát“ na mobilu, přesnější „Položka účtenky“.
- **Rozdělenou platbu jde upravit**: ✎ Upravit platbu, ✂️ Upravit rozdělení, ↩ Zrušit rozdělení; části jdou s platbou.
- Platba v cizí měně zpětně kurzem ČNB toho dne.

## 📲 Doručené (v12.39–v12.40)
- Revolut „Vám posílá 20 €“ = příjem; ✎ Zapsat ručně otevře předvyplněný formulář.
- Cizí měna kurzem ČNB ke dni, částka v měně platby (eurová peněženka dostane eura).

## 📋 Historie účtenek (v12.40)
- Filtr ceny a žlutý oddělovač měsíců s počtem a součtem.
- Datum transakce = datum účtenky, rozpojené transakce se znovu napojí.

---

# Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69 **(Session 29)**

## 🧭 Průvodce (v12.45–v12.46)
- `cesta: Přehled → 🧭 Průvodce` – 8 oddílů, 33 kapitol, hledání, Otevřít, Zpět do návodu; Dashboard → Začínáme.

## 🧾 Účtenky
- **Editor – doladění D1/D2** (v12.43), **sleva bez řádkové částky** (v12.65).
- **Skener:** výběr kamery, zvýraznění, ZXing, ruční zadání (v12.53), číslice pod čarami přes Tesseract (v12.63).
- **🥕 NutriDatabáze** (v12.47, v12.63) – živiny nebalených potravin, upřesnění podle názvu.
- **📐 Statistika položek:** Nákupů × Ks, KPI Kusů (v12.69).
- **🍽️ Cena talíře** (v12.58, v12.69) – `cesta: Účtenky → 🧬 DNA nákupu → Živiny`: Kč/1 000 kcal, Kč/100 g bílkovin, Kč/kg, složení energie, cukry/tuky/sůl/vláknina na 1 000 kcal, Odkud to v košíku je, Srovnání potravin.
- **📈 Inflace** (v12.49): Tvoje inflace po měsících, Podezřelá cena, přepínač akcí, Pohyb cen; **🏷️ Skutečné slevy** (v12.58).

## 💸 Transakce
- 🔗 Propojit už při zápisu, 🔁 Opakovaná platba u běžné transakce (v12.43); šablony týdenní/čtvrtletní/roční se zapisují samy (v12.44).
- ⚠️ Podezřelé: 5 dní, druhá transakce páru, jasné dialogy, smaže se vždy kopie (v12.50, v12.62, v12.66); swipe → Upravit všude (v12.66).
- 🔍 Filtr: „❔ ?“ a podkategorie bez kategorie (v12.67); víceslovné tagy, „＋ další tag“ (v12.54, v12.63).

## 🎯 Finanční radar
- Do výplaty: stav, graf den po dni, týdny (v12.50), cyklus podle ⭐ hlavního zdroje, 5 stejných karet (v12.63, v12.67).
- Měsíc: jeden příjem, čekání 6 dní, čára „vč. ostatních“, ostrý a vyšší graf (v12.63, v12.67).

## 📖 Deník (v12.51–v12.69)
- Predikce × skutečnost po kategoriích (i v Reportu), Deník pro všechny.
- Kniha: desky s PINem, záložky, listování za prstem, dvoustrana na PC, 10 listů (Měsíc s kalendářem, Týden, Útraty a zápisky, Čísla, Úkolníček, Dlužníček, Vybarvování, Obálky, Vyhodnocení, Kronika I–IV), tisk A5, zámek, vzhled, diktování, Roční ohlédnutí.

## 📍 Tracker (v12.48) · 🧮 Kalkulačky (v12.58–v12.69)
- Tracker: čára dnů, koule Dnes, detail.
- Kalkulačky: dlaždice (Rezerva, Cena zlozvyku, Do výplaty, Co kdyby zdražilo s posuvníkem a grafem, Skutečná hodinová mzda s grafem).

## Ostatní
- Příští měsíc: váha stability, Od výplaty k výplatě (v12.54). Komunita: průměr 12 měsíců, seznam chybějícího COICOP (v12.54, v12.63).
- Kalendář: příplatek Odpolední, simulace (v12.62); Výplatnice → Historie kompaktně (v12.67).
- Admin: Item Tagy automaticky (v12.62), NutriDatabáze (v12.47). Report: Stálo to za to po položkách (v12.62).
- Grafy: ostré a s přiblížením (v12.52), na PC nižší (v12.69).

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

| Oblast | Funkce | Verze | Cesta v appce |
|---|---|---|---|
| Účtenky | Datum povinné, typ platby, zaokrouhlení, mezisoučty | v12.70 | Analýza účtenek → editor |
| Účtenky | Typ platby hromadně u starších | v12.71 | Analýza účtenek → Historie |
| Import | Excel .xlsx, Peněženka, Typ platby, česká čísla | v12.74 | Import dat → CSV / Excel |
| Doručené | Platba šablony ±7 dní, podkategorie, obchodník z notifikace | v12.72–v12.73, v12.80 | Import z banky → Doručené |
| Výplatnice | Řazení celých sloupců, doplňkový graf | v12.75 | Kalendář → Výplatnice → Megagraf |
| Predikce | Pevné / pravidelné / občasné, rychlost | v12.76 | Predikce, Příští měsíc, Obraz |
| Obchody | Sjednocení názvů obchodů | v12.77 | Analýza účtenek → Obchody |
| Účtenky | Rychlý našeptávač, druhy a EAN u sloučených obchodů | v12.78–v12.79 | editor účtenky |
| Doklady | Záruka do konkrétního data | v12.80 | Doklady → Záruky |
| Kalkulačky | Otevírání v okně | v12.80 | Kalkulačky |
| 🥗 Výživa | Záložka (souhrn, živiny, skupiny, nákupy, cena talíře) | v12.81 | Analýza účtenek → 🥗 Výživa |
| 🥗 Výživa | Co je v tomhle nákupu | v12.84 | editor účtenky pod Celkem |
| 🥗 Výživa | kJ + kcal, 🥕 nebalené, obvyklá váha | v12.85 | Výživa, Mapa položek, editor |
| 🥗 Výživa | NOVA pruh, palmový olej, ultrazpracované % | v12.86 | Mapa položek → výrobek, skener, Výživa |
| 🥗 Výživa | Vejce a čerstvé s kódem z NutriDatabáze, káva a čaj bez živin | v12.87 | Výživa, Mapa položek |
| Report | Bar podle čerpání, Souhrn výdajů sticky + Kč | v12.82–v12.83 | Měsíční report |
| Témata | Téma u části rozdělené platby | v12.82 | Transakce → ✂️ Rozdělit |
| Aktiva | Osiřelé aktivum z přesunů – smazání | v12.82 | Finanční aktiva |
| Všechny stránky | Stránka drží místo při změně měsíce | v12.85 | šipky ‹ › |

**(Session 30 update, v12.89 → v12.95):**

| Oblast | Funkce | Verze | Cesta v appce |
|---|---|---|---|
| Dashboard | Skrytí dluhů a aktiv se pamatuje v účtu | v12.89 | Dashboard → 💰 Čistý majetek |
| Kalkulačky | 💥 Nečekaný výdaj | v12.89 | Kalkulačky |
| Účtenky | Zdražování z běžné ceny, rozpětí, 🏷️ Akce z regálu | v12.90 | Analýza účtenek → Zdražování, Inflace, Slevy |
| Radar | 🛍️ Drobné nákupy a placení kartou | v12.90 | Finanční radar → Měsíc |
| Jazyk | English (kostra), bez slovenštiny | v12.91 | Nastavení → Lokalizace → Jazyk |
| Úvod | Úvodní nastavení Hotovo / Nechat na později | v12.91 | při spuštění, Nastavení → Lokalizace |
| Zálohy | 📂 Obnovit ze souboru | v12.91 | Nastavení → ☁️ Automatické zálohy |
| Kalkulačky | 📉 Nižší sazba (místo lepsi-uver.html) | v12.92 | Kalkulačky, Půjčky → 📉 |
| Podezřelé | Podobná částka, shoda v % se semaforem | v12.93 | Transakce → ⚠️ Podezřelé |
| Podezřelé | Podkategorie jako indikátor | v12.94 | Transakce → ⚠️ Podezřelé |
| Radar | Do výplaty: odloženo, schodek z minula, rozpis 🧮, kontrola peněženek | v12.94 | Finanční radar → 💸 Do výplaty |
| Transakce | 🔁 Opakovaná platba u Přesunu | v12.94 | Transakce → + → Přesun |
| Skener | Druh podle názvu výrobku a účtenky | v12.94 | 📷 Skener → ✍️ Založit kartu výrobku |
| Peněženky | Peněženky a karty, 🎁 Benefitní karta | v12.95 | Peněženky a karty → + Přidat |
| Transakce | ➕ Zaplaceno více způsoby | v12.95 | Transakce → + → Výdaj; účtenka → ✎ |
| Peněženky | 💳 Kreditka: limit, poplatek, splatnost, upozornění | v12.95 | Peněženky a karty → ✎ kreditka; Dashboard; Budoucí platby |
| Aktiva | 👶 Spoření pro děti | v12.95 | Dashboard → 💎 Moje úspory a investice; Finanční aktiva |

## Session 30 · pokračování (v12.96 → v13.06) **(Session 30)**

| Oblast | Funkce | Verze | Cesta v appce |
|---|---|---|---|
| Vzhled | Nové logo „Finanční zdraví“, ikony, og.jpg, grafika Google Play | v12.96 | ikona appky, O aplikaci |
| Nákupy | Nákupní seznam a hlídání slev podle výrobku (všechny názvy) | v12.97 | 🛒 Nákupní seznam |
| Detektor | Předplatné jen přehled, Alza ročně, ⛽ zdražení paliva a dopad | v12.97–v12.98 | Detektor úspor |
| Radar | Do výplaty: karty Odloženo, Schodek z minula, Na účtech; strop zůstatkem | v12.98 | Finanční radar → 💸 Do výplaty |
| Peněženky | 💳 Kreditka podle výpisu: výpis, splatnost, úrok, automatická platba | v12.98 | Peněženky a karty → ✎ kreditka |
| Účtenky | 🎟️ Sleva na celý nákup, akce 1+1 | v12.98 | editor účtenky → rozdíl; Analýza účtenek → Slevy |
| Admin | 🌍 Spotřeba AI po měsících a typech volání (Kč, tokeny) | v12.99 | 🛡️ Admin → Komunitní aktivita & spotřeba AI |
| AI | Měsíční limity zařazení výrobku a COICOP; fotky obalu jen 💎; chat 5 / 40; AI report Premium 5 | v13.00–v13.02 | worker |
| AI rádce | 💡 Rychlá kontrola financí jen tlačítkem | v13.05 | 🤖 AI rádce |
| Tarify | „✓ Pokračovat v Premium“ | v13.04 | 💎 Tarify |
