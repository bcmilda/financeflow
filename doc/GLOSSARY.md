# FinanceFlow – Glossary (Slovníček)

> Abecední přehled termínů, zkratek a interních pojmů používaných v projektu FinanceFlow.
> Cíl: Claude i autor okamžitě najdou definici bez hledání v kódu nebo jiných .md souborech.
> Poslední aktualizace: 2026-04-16.
> **Doplnění Session 25** (2026-10-09): na konci souboru nová sekce „Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61“ včetně dodatku v11.28–v11.30. Přehled v `doc/Summary_s25.md`.
> **Doplnění Session 29** (2026-11-23): na konci souboru nová sekce „Session 29 (2026-11-12 až 2026-11-23) · v12.43 → v12.69“. Přehled v `doc/Summary_s29.md`, plán `doc/PLAN-SESSION-30.md`.
> **Doplnění Session 30 (průběžně)** (2026-11-28): na konci souboru sekce „Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav)“. Přehled v `doc/Summary_s30.md`.

---

## A

**`admin.js`** – JS modul pro admin panel (jen Admin UID). Obsahuje changelog, keyword engine, leady, support zprávy, statistiky mapování.

**Admin UID** – Unikátní identifikátor admina ve Firebase: `LNEC8VNB2QPwIv6WWQ9lqgR4O5v1`. Používá se ve Firebase Security Rules pro omezení přístupu.

**ADR** – Architecture Decision Record. Formální záznam architektonického rozhodnutí (viz `decisions.md`). Číslování: ADR-001 až ADR-015.

**`amt`** – Starší alias pro `amount` v transakcích. Vždy čti `t.amount || t.amt || 0` kvůli zpětné kompatibilitě. Viz `decisions.md` „Ukládat obojí amount + amt".

**Annuitní splátka** – Konstantní měsíční splátka dluhu. Vzorec: `payment = principal × [r(1+r)^n] / [(1+r)^n - 1]`. Viz `formulas.md` sekce 3.

## B

**`baseIncome`** – Průměr stabilních příjmů za poslední 3 měsíce. Funkce `computeBaseIncome(D)` v `projects.js`. Fallback (v6.40): průměr všech příjmů pokud žádná `stable` kategorie neexistuje.

**Blend 80/20** – Vzorec pro sezónní predikci: `personalSeason[m] × 0.8 + SEASON[m].mult × 0.2`. 80 % vlastní historie + 20 % globální ČR průměr. Viz `formulas.md` sekce 4.5.

**Box plot** – Krabicový graf (Q1, medián, Q3, min, max). Aktuálně ve špatné záložce grafů — viz `todo.md` TODO-009.

## C

**Cache busting** – Technika proti browser cache: za každý `<script src>` se přidává `?v=XXXXXXXX` (prvních 8 znaků SHA256 hashe souboru). Po každé změně JS souboru nutno přepočítat.

**`calcOECD(a, c013, c14)`** – Funkce v `admin.js` pro výpočet OECD spotřebních jednotek. Viz sekce OECD.

**COICOP** – Classification of Individual Consumption by Purpose. Evropský standard klasifikace výdajů domácností. FinanceFlow používá CZ-COICOP 2024 s 13 skupinami. Viz `formulas.md` sekce 5.

**Completeness score** – Přesnost srovnání s ČR: `počet COICOP skupin s výdaji > 0 / 13 × 100`. 🟢≥80 % / 🟡≥50 % / 🔴<50 %.

**`computePersonalSeason()`** – Funkce v `helpers.js` pro výpočet personalizovaných sezónních koeficientů. Vyžaduje min. 2 roky dat. Viz `formulas.md` sekce 4.2.

**`confidence`** – Úroveň jistoty COICOP mapování: 70 (keyword), 50 (kategorie), 30 (podkategorie), 0 (fallback).

**`curPage`** – Globální proměnná uchovávající název aktuální stránky (např. `'prehled'`, `'transakce'`, `'grafy'`).

**ČNB** – Česká národní banka. Stanovuje limity pro DTI (<700 %) a DSTI (<35 %). Viz `formulas.md` sekce 2.

**ČSÚ** – Český statistický úřad. Zdroj průměrných výdajů domácností per COICOP skupina. Data z roku 2024.

## D

**`_db`** – Globální reference na Firebase Realtime Database instanci. Nastavuje se v `firebase.js` jako `window._db = db`.

**`detectTrend()`** – Funkce v `helpers.js` pro detekci trendu výdajů. Min. 4 měsíce dat, outlier removal >3× medián. Výstup: `'up'` / `'down'` / `'stable'`.

**DSTI** – Debt-Service-To-Income ratio. `měsíční_splátky / měsíční_příjem × 100`. ČNB limit: max 50 % (od 2023). Bezpečné: <35 %.

**DTI** – Debt-To-Income ratio. `celkový_dluh / roční_příjem × 100`. ČNB doporučení: max 900 %. Bezpečné: <700 %.

**DVI** – Debt vs. Investment analýza. Simulace: co kdyby peníze na splácení šly místo toho do investic.

## E

**EmailJS** – Alternativní email provider (emailjs.com). Free 200/měsíc, nevyžaduje vlastní doménu. Kandidát na náhradu Resend. Viz `explanations.md` sekce 2.

## F

**`firebase.js`** – Poslední JS modul v pořadí načítání (`type="module"`). Inicializuje Firebase SDK, `onAuthStateChanged`. **Musí být vždy poslední** — viz `decisions.md` ADR-010.

**Firebase Realtime Database** – NoSQL databáze (europe-west1). Ukládá data uživatelů pod `/users/{uid}/data/`. Viz `architecture.md` sekce 4.

**`fmt(n)`** – Utility funkce pro formátování čísla s mezerami: `1234567 → "1 234 567"`.

## G

**`getData()`** – Vrací `S` (vlastní data) nebo `partnerData[viewingUid].data` (partnerova data).

**`getHistAvg()`** – Historický průměr výdajů kategorie ze všech minulých měsíců. Viz `formulas.md` sekce 4.1.

**GoPay** – Český platební provider. Kandidát pro monetizaci (alternativa: Stripe/Paddle). Rozhodnutí otevřené — viz `todo.md` TODO-022.

## H

**`healthPct` / `healthAmt`** – Limit kategorie: % z baseIncome nebo absolutní částka. Používá se v detektoru úspor a rozpočtovém zdraví.

**`helpers.js`** – JS modul s utility funkcemi: `showPage()`, `renderPage()`, predikce, formátování, `computePersonalSeason`, `detectTrend`, `computeYearForecast`.

## I

**IndexedDB** – Klient-side databáze (bez limitu localStorage). Používá se pro offline účtenky (`offline-sync.js`). Tři tabulky: `pending_receipts`, `pending_tx`, `sync_log`.

**IQR** – Mezikvartilové rozpětí (Q3 − Q1). Používá se v box plot grafech.

## J

**Jaro-Winkler** – Algoritmus pro porovnávání řetězců (prefix weighting). Implementace v `duplicates.js`. Práh: ≥0.92 = přesný duplikát, ≥0.80 = podobný. Viz `formulas.md` sekce 10.3.

## K

**KB** – Komerční banka. CSV export: kódování `windows-1250`, header na řádku 16 (přeskočí metadata).

**Keyword engine** – COICOP mapovací engine: název transakce → klíčové slovo → COICOP skupina. Viz `formulas.md` sekce 5.

## L

**`localStorage`** – Úložiště v prohlížeči pro lokální režim (bez Google účtu) a PIN hash.

## M

**`mapToCOICOP(tx)`** – Hlavní funkce COICOP mapování. Vrací `{coicopId: number, confidence: 0|30|50|70}`.

**Memory Rules** – Pravidla uložená v Claude Code pro automatickou aktualizaci verze (4 povinné kroky). Viz `architecture.md` sekce 11.

## N

**Net Worth** – Čistý majetek: `suma(peněženky) - suma(dluhy)`. Funkce `computeNetWorth(D)` v `premium.js`.

## O

**OECD** – Organization for Economic Co-operation and Development. FinanceFlow používá OECD-modified scale pro spotřební jednotky: `1.dospělý=1.0, další=0.5, dítě 14+=0.5, dítě 0–13=0.3`.

**`OfflineSync`** – Globální objekt (`window.OfflineSync`) z `offline-sync.js`. API: `init()`, `saveReceiptOffline()`, `saveTxOffline()`, `runSync()`, `isOnline()`, `showOfflineQueue()`.

**`onUserSignedIn(user)`** – Callback v `app.js` volaný z `firebase.js` po úspěšném přihlášení. Načítá profil, partnery, renderuje stránku.

**Outlier removal** – Odstranění extrémních hodnot (>3× medián) z dat před výpočtem trendu. Ochrana proti jednorázovým výdajům (servis auta za 19 342 Kč).

## P

**`predictCat()`** – Hlavní predikční funkce: `baseAvg × seasMult × trendMult + bdayBoost`. Viz `formulas.md` sekce 4.5.

**PSD2** – Payment Services Directive 2. EU regulace pro Open Banking (automatický import transakcí). Vyžaduje licenci — viz `todo.md` TODO-026.

**PWA** – Progressive Web App. FinanceFlow má `manifest.json` a ikony, ale Service Worker pro plný offline chybí (viz `todo.md` TODO-019).

## R

**`rAF`** – `requestAnimationFrame`. Používá se pro delay před renderováním grafů (CSS `display:none → block` jinak vrací `clientWidth = 0`). Viz `explanations.md` sekce 6 (plánováno).

**Resend** – Email provider používaný pro kontaktní formulář. Free tier omezení: `from` jen `onboarding@resend.dev`, `to` jen registrovaný email. Viz `explanations.md` sekce 2.

**RPSN** – Roční procentní sazba nákladů. Newton-Raphson iterace (200×, clamp against divergence). Viz `formulas.md` sekce 3.

## S

**`S`** – Globální in-memory stav aplikace. Objekt obsahující `transactions`, `debts`, `categories`, `bank`, `wallets`, `projects`, `receipts`, atd. Viz `architecture.md` sekce 4.

**`save()`** – Hlavní ukládací funkce: `setTimeout(1200ms) → saveToFirebase()` nebo `saveLocal()`.

**`saveTx()`** – Funkce v `debts.js` pro uložení transakce. Ukládá obojí `{amount: amt, amt}` kvůli kompatibilitě.

**SEASON** – Globální objekt sezónních koeficientů (0–11 → multiplikátor). Leden 0.85, Prosinec 1.35. Viz `formulas.md` sekce 4.3.

**`showPage(name)`** – Navigační funkce v `helpers.js`. Přepíná CSS třídu `active` na stránkách a volá `renderPage()` s `rAF` delay.

**Smart month detection** – Auto-přechod na poslední měsíc s daty (max 3 měsíce zpět). Viz `formulas.md` sekce 20.

**SPA** – Single Page Application. FinanceFlow je SPA s CSS class `active` routingem místo URL hash routeru. Viz `decisions.md`.

**`splitId` / `splitParent`** – Pole pro split transakce. `splitParent: true` = hlavní, `false` = podtransakce. Anti double-counting filtr: `!t.splitId || t.splitParent`.

**`stable`** – Vlastnost kategorie (`stable: true`). Označuje stabilní příjem (výplata). Používá se pro výpočet `baseIncome`.

## T

**TWA** – Trusted Web Activity. Wrapper pro zabalení PWA do nativní Android aplikace (Google Play). Viz `todo.md` TODO-027.

## U

**UID** – User Identifier. Firebase Auth generuje unikátní UID pro každého uživatele.

## V

**`viewingUid`** – Globální proměnná. `null` = vlastní data, `uid` = prohlížení partnerových dat.

## W

**Worker** – Cloudflare Worker (`misty-limit-0523`). Proxy pro Claude API (chat, receipt, bank_statement, wish_url, price_alert, contact_form). Ověřuje Firebase token, rate limiting 60 req/hod. Viz `architecture.md` sekce 7.

---

*Vytvořeno: 2026-04-16 | Autor: Milan Migdal*

---

# Session 25 (2026-10-05 až 2026-10-10) · v11.30 → v11.61

> Nové pojmy ze Session 25 (abecedně).

**Alias (výrobku)** – dvojice obchod + zkratka z účtenky, která patří k jednomu čárovému kódu. Spojuje stejný výrobek koupený
jinde pod jinou zkratkou (ADR-200).

**Balení (`baleni`)** – gramáž položky jako samostatné pole `{m, j}` (např. `{m: 42, j: 'g'}`), oddělené od názvu (ADR-188).

**Bariéra (`syncPing`)** – zápis `users/{uid}/syncPing` po připojení. Až po něm se čtou data ze serveru, takže čtení vidí
i zápisy odeslané před odpojením.

**Čekací okno** – překryv přes celou obrazovku během dlouhé akce (analýza účtenky): přesýpací hodiny, kroky, čas, Zrušit
(`ffCekaniStart`, ADR-199).

**Ceny v kraji** – blok karty výrobku se sdílenými cenami ostatních (souhrny `community/ceny`, od 3 lidí, ADR-189).

**COICOP 5. úroveň** – položka přílohy potravin ČSÚ (např. `01.1.1.3.1` Chléb a pečivo). V appce jen u potravin a nápojů (ADR-187).

**CZ popisek (`nazevPopisek`)** – název z české nálepky na zahraničním výrobku. Třetí ze tří názvů výrobku, má přednost
před ostatními kromě vlastního (ADR-202).

**K vyřízení** – seznam v 📸 Skenovat: čárové kódy bez názvu nebo nepřiřazené k položce.

**Moje výrobky (📦)** – záložka Analýzy účtenek s katalogem výrobků podle čárového kódu (ADR-201).

**Ozvěna** – vlastní zápis, který Firebase pošle zpátky jako změnu. Pozná se kanonickým porovnáním a nic nedělá (FIX-432).

**Rozpracováno (`ffRozpracovano`)** – stav, kdy uživatel píše, má otevřený editor, kartu nebo okno. Synchronizace pak
odloží překreslení (ADR-196).

**Stálé id účtenky (`ffIdUctenky`)** – deterministické id ze základních údajů účtenky, stejné na všech zařízeních (ADR-198).

**Statistika položek (📐)** – modul `statistika-polozek.js`: položky účtenek filtrované a seskupené podle COICOP,
taxonomie, obchodu, kraje, štítku a kategorie.

**Tří-cestné slučování (`_ff3`)** – sloučení změny „tady“ a „jinde“ proti společnému základu, po záznamech (ADR-195).

**Základ (`_zaklad`, seed)** – poslední stav potvrzený serverem, proti kterému se slučuje. Ukládá se i do offline snímku.

**Zkratka z účtenky** – text řádku z pokladny („Smet.jogurt bílý 1kg KK“). Není to název výrobku a do názvu se nepřebírá (ADR-200).

## Dodatek v11.58–v11.60 (2026-10-09 večer) **(Session 25)**

**ffIkona / ffIkonaTax** – vykreslení vlastní SVG ikony; ikona položky podle taxonomie (podkategorie → oblast → Nezařazené).

**Osobní karta výrobku (`S.uiCfg.karty`)** – údaje karty, které má jen uživatel: položka bez kódu, opsaná přední strana obalu, vlastní značka. Klíč `e…` (EAN) nebo `n…` (otisk zkratky).

**„----“** – prázdné políčko karty výrobku; vedle je vždy možnost ho doplnit.

**Neměřený měsíc (skóre)** – pod 50 % měřitelného skóre se číslo ani známka neukazují („–“, „zatím nelze určit“).

## Dodatek v11.61 (2026-10-10) **(Session 25)**

- **Zámek políčka (`rucne`)** – políčko karty výrobku, které upravil člověk. Open Food Facts ho při obnově nepřepíše (ADR-207).
- **Štítek zdroje** – 🌍 Open Food Facts / 🇨🇿 komunita / ✍️ tvůj zápis / 🧾 z účtenky u každého údaje karty.
- **„Open Food Facts uvádí“** – hodnota z OFF, kterou člověk opravil (`offPuvodni`). Ukazuje se pod opravenou hodnotou.
- **Syntetická položka** – karta pro výrobek, který ještě není na žádné účtence (`_mapaSynt`, ADR-208).

---

# Session 26 · pokračování (2026-10-16 až 2026-10-18) · v11.84 → v11.89

- **Panel v kartě (měřidla)** – formulář / seznam / detail otevřený přímo v kartě měřidla místo vyskakovacího okna (`_merPanel`, ADR-223).
- **VT / NT (T1 / T2)** – vysoký a nízký tarif elektřiny; u měřidla volba Tarif (jen elektřina).
- **Fakturační období** – období vyúčtování od dodavatele (`m.obdobiOd`); karta ukazuje spotřebováno, odhad za celé období a srovnání s loňskem.
- **Odhad podle loňska** – dny bez odečtu = loňská spotřeba ve stejný den × poměr letos / loni (ADR-224).
- **Záloha jako opakovaná platba** – šablona `mer-<id>` s vazbou `energie`, z níž vznikají transakce zálohy (ADR-226).
- **Štítky filtrů (Transakce)** – aktivní filtry jako štítky s ✕ pod nadpisem (ADR-227).
- **🧾 Položka účtenky (Podezřelé)** – transakce, jejíž částka se rovná položce účtenky ze stejného / vedlejšího dne.
- **Tankování z účtenky** – položka paliva z účtenky jako `t.tank` s `kc` (jen palivo) a `zUctenky` (ADR-229).
- **Stránka Megagraf** – druhá stránka Výplatnice (🧾 Výplatnice | 🔭 Megagraf), řazení ↓ / ↑, Od ledna, Kumulativně.
- **📲 Notifikace z telefonu / 📥 Doručené / FinanceFlow Inbox** – návrhy plateb z Android appky (`users/{uid}/inbox`), pozastaveno (ADR-231).
- **`zNotifikace`** – vazba transakce na notifikaci z telefonu; „Účtenka převezme platbu“ ji přenese na transakci účtenky.
- **Kalkulačky** – plánovaná jedna stránka s kartami a pásmy Monte Carlo (TODO-356).

## Session 27 **(Session 27)**
- **Kalkulačky** – stránka 🧮 s kartami Rezerva, Cena zlozvyku, Do výplaty; výsledek jako pásmo Monte Carlo (ADR-235).
- **Vějíř (Monte Carlo)** – medián, polovina případů (25–75 %) a 9 z 10 případů (5–95 %) z 2 000 simulací.
- **Druh zkratky** – jeden z víc čárových kódů, ke kterým vede stejná zkratka z účtenky (`S.uiCfg.eanDruhy`, ADR-237).
- **Zbývá · ke dni** – zbytek půjčky zadaný k datu; splátky do toho dne už v něm jsou (ADR-234).
- **📜 Změny půjčky** – mimořádná splátka, nová splátka, nový úrok, navýšení, konsolidace (`d.zmeny`).
- **Stejné se stejným** – Zdražování srovnává podle obecného názvu jen ovoce, zeleninu, brambory a pečivo, jinak konkrétní výrobek (ADR-241).
- **Záloha za obal** – vratná láhev, PET, přepravka; v útratě ano, ve sledování cen ne (`rpJeZaloha`).
- **Barva obchodu** – barva přidělená obchodu jednou a stejná ve všech kartách (`S.uiCfg.barvyObchodu`).
- **Past (zařazení)** – známý text z účtenky, který by se podle jednoho slova zařadil špatně; zapsaný v `taxonomie.json` → `pasti` a v `smoke_pasti.js` (ADR-245).
- **Rozpočet „-“** – podkategorie taxonomie bez výchozí rozpočtové kategorie (taška, záloha, poplatek).
- **Přeřazení starých účtenek** – oprava uložené rozpočtové kategorie položek podle dnešní mapy, po výrobcích s důvodem (ADR-246).
- **Seřadit podle řady** – volba řady, podle které Megagraf řadí měsíce.
- **Množ.** – sloupec množství v seznamu položek s jednotkou podle položek (l / kg / ks).

## Dodatek Session 27 · v12.11–v12.12 (2026-10-25 až 2026-10-26) **(Session 27)**
- **Vybraný měsíc / ∞ Vše** – přepínač období ve Statistikách a Nákupní DNA (ADR-248).
- **Spojení karet (🔗 Spojit s…)** – ruční připojení zkratky bez kódu ke kartě výrobku; **hlavní název** = název spojené karty (ADR-249).
- **Strana Obchody (report)** – 4. strana Měsíčního reportu s obchody měsíce a 3 největšími / nejmenšími nákupy (ADR-250).
- **Převodník** – přepočet částky mezi měnami kurzem ČNB (Kurzy měn).
- **Druh (narozeniny)** – narozeniny / svátek / výročí; **rok** → věk / počet let (ADR-251).

---

## Session 29 **(Session 29)**
- **Průvodce** – návod v appce, kapitoly s Otevřít a Navazuje (ADR-276).
- **NutriDatabáze** – živiny nebalených potravin z ÚZEI (verze 11.26); **pár** = obecný název → potravina; **trh** / **modelová receptura** = druh záznamu v databázi (ADR-277, ADR-288).
- **Tracker** – jak často něco děláš; **výstupek** = záznam dne, **koule Dnes** (ADR-278).
- **Podezřelá cena** – cena 2,5× jiná než obvykle, do inflace se nepočítá (ADR-279).
- **Hlavní zdroj ⭐** – příjem, podle kterého začíná cyklus Do výplaty (ADR-287).
- **Kniha (Deník)** – desky, záložky, listy, dvoustrana; **Útraty a zápisky**, **Kronika** (kapitoly I–IV) (ADR-292).
- **Chytré pohledy** – Skutečné slevy, Co kdyby zdražilo, Cena talíře, Skutečná hodinová mzda.
- **Dlaždice (Kalkulačky)** – rozklikávací karta kalkulačky (ADR-293).
- **Nákupů × Ks** – počet řádků účtenek × součet kusů (ADR-294).

---

# Session 30 (2026-11-24 až …) · v12.70 → v12.87 (průběžný stav) **(Session 30)**

| Pojem | Význam |
|---|---|
| **Výživa** | záložka Analýzy účtenek (v12.81) – živiny nakoupeného jídla za měsíc |
| **Pokrytí (Výživa)** | podíl útraty za jídlo a pití, u kterého appka zná živiny i množství |
| **Obvyklá váha kusu** | `OBVYKLA_VAHA` – váha kusu podle obecného názvu, jen když gramáž chybí |
| **NOVA** | míra průmyslového zpracování 1–4 (Open Food Facts), pruh na kartě výrobku |
| **kv** | verze schématu karty výrobku ve workeru (3 = palma + složky) |
| **Alias obchodu** | `S.uiCfg.obchodAliasy` – sjednocený název obchodu |
| **Osiřelé aktivum** | aktivum z přesunů, ke kterému už nepatří žádná transakce (`osirele`) |
| **Kotva měsíce** | `ffKotva*` – stránka drží kartu na místě při změně měsíce |
| **Bez živin 'auto'** | káva a čaj se do živin nepočítají automaticky |
| **Odloženo** | Do výplaty: peníze přesunuté z účtu a hotovosti do úspor, investic, na kreditku nebo na cíl (snižují Volné) |
| **Schodek z minula** | Do výplaty: o kolik víc se v minulých cyklech utratilo, než přišlo, a ještě to nepokryl přebytek |
| **Zaplaceno více způsoby** | `t.dalsiPlatby` – část platby z jiné peněženky (Edenred + karta) |
| **Benefitní karta** | peněženka typu `benefit` (Edenred, Pluxee, Up, stravenky) |
| **Čerpání (kreditka)** | přesun z kreditky jinam; poplatek hned, od data běží lhůta bez úroku |
| **Podobná částka** | pravidlo Podezřelých `podobna` – do 2 % a 150 Kč |
| **Spoření pro děti** | výdaj s podkategorií „Dětské spoření (– jméno)“, ukázaný zvlášť mimo vlastní majetek |
