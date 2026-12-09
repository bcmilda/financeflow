# Session 30 · FinanceFlow · shrnutí (průběžné)

> **Konec session 2026-12-04 · v12.95** – pokračování v sekci „Dodatek v12.89 → v12.95“ na konci souboru.

> 2026-11-24 až 2026-11-28 (session pokračuje) · appka **v12.69 → v12.88** (19 verzí) · worker **v12.86** (⚠️ nasadit – v12.85 kJ, v12.86 palmový olej + složky, kv 3) · pravidla DB **v12.61** (beze změny)
> **59 JS modulů** (nový `vyziva.js`) · testy: 263 sad `tools/smoke_*` + `check_tdz` – **od v12.88 všechny prochází** (`bash tools/spust_testy.sh`).
> Ze session se nepushuje: Milan nahrává sám ze složek `outputs/vX.YY/` (soubory jednotlivě, ne zip). Lokální commit na každou verzi.

---

## Co přibylo

| Oblast | Verze | Hlavní body |
|---|---|---|
| ✅ **🧾 Editor účtenky** | v12.70–v12.71, v12.80, v12.82 | Bez data se neuloží; typ platby (i hromadně u starších); zaokrouhlení pod 1 Kč; mezisoučty se přepočítají; paměť položky jen KATEGORIE (podkategorii volíš sám); „✓ Použít na všechny“ doplní podkategorii i položkám s 🧠; „Kam se účtenka zapíše“ se přepočítá hned. |
| ✅ **📥 Import a Doručené** | v12.72–v12.74, v12.80 | Excel .xlsx konečně načte (ZIP), sloupce Peněženka a Typ platby, česká čísla; platba šablony z notifikace ±7 dní; podkategorie v Doručených; obchodník z notifikace se pamatuje (Vánoční stromek už není „obchod“). |
| ✅ **🔭 Megagraf výplatnice** | v12.75 | Řazení celých skládaných sloupců (Σ), doplňkový graf se stejným pořadím měsíců. |
| ✅ **📊 Predikce** | v12.76 | Pevné / pravidelné / občasné výdaje; kominík se rozpočítá na sledované měsíce; pevné platby bez sezónnosti; kategorie = součet podkategorií; 0,3 s místo 15 s. |
| ✅ **🏪 Obchody** | v12.77–v12.79 | Sjednocení názvů obchodů (aliasy, účtenky se nepřepisují); čárové kódy a druhy platí i u sloučených obchodů; vlastní rychlý našeptávač. |
| ✅ **Drobnosti v12.80** | v12.80 | Druh zase zelený (chyba z v12.78); Mysli ≠ myš; záruka do konkrétního data; srovnání dvou potravin jako tabulka; 🧮 Kalkulačky v samostatném okně. |
| ✅ **🥗 Výživa** | v12.81, v12.84–v12.87 | Nová záložka v Analýze účtenek (souhrn, živiny, skupiny, nákupy měsíce, cena talíře – jen zvolený měsíc); blok „Co je v tomhle nákupu“ v editoru; kJ + kcal všude; 🥕 u nebalených; obvyklá váha kusu; NOVA pruh, palmový olej, ultrazpracované %; vejce a čerstvé zboží s kódem bez tabulky z NutriDatabáze; káva a čaj automaticky bez živin. Plán `doc/PLAN-VYZIVA.md`. |
| ✅ **📊 Měsíční report** | v12.82–v12.83 | Bar rozpočtového zdraví podle čerpání, „% příjmu“; Souhrn výdajů s pevným prvním sloupcem, rozdíl v Kč místo +30 805 %. |
| ✅ **⭐ Témata, 💎 Aktiva** | v12.82 | Sledované téma u části ručně rozdělené platby; osiřelé aktivum z přesunů (2× DIP) se vynuluje a jde smazat. |
| ✅ **Všechny stránky** | v12.85 | Šipky měsíce drží stránku na místě (kotva). |

## Rozhodnutí Milana v S30
- **Osa života:** nechat současnou (TODO-396 uzavřeno).
- **Kalkulačky:** otevírat v samostatném okně (hotovo v12.80).
- **Finanční deník:** samostatná appka v novém projektu; tady se upravuje stávající Deník.
- **Hypotetické výdaje:** stačí Přání a cíle – nic nového.
- **Google Play:** účet obchodníka (prodej Premium = komerční).
- **Výživa:** vlastní záložka, jen měsíc, bez odhadu celku, kJ i kcal, obvyklá váha jen bez gramáže, složení později po kouscích (čeká na tabulku éček).
- **Paměť položky:** jen kategorie, ne podkategorie.

## Nasazení
- Pravidla DB beze změny (v12.61).
- **Worker v12.86 nasadit** (v12.85 kJ, v12.86 palmový olej + složky, kv 3). Bez nasazení appka funguje, jen kJ dopočte a palmový olej nevidí.
- Zbytek GitHub: každá verze ve složce `outputs/vX.YY/`.

## Otevřené (čeká na Milana)
- TODO-400 Výživa fáze 5 – tabulka éček a seznam problematických složek.
- TODO-402 Landing – screenshoty z mobilu pro rámečky telefonu.
- TODO-404 Inbox – Revolut 20 € nezachycen (screenshot karty 4 v Inboxu).
- TODO-364 `legal.html` – jméno / IČO, adresa, podmínky předplatného.
- TODO-405 Reset hesla z vlastní domény (DNS).
- TODO-408 Nasadit worker v12.86.
- Nabídnuto: TODO-403 převodník měn bez SKK, TODO-406 kalkulačka neočekávaného výdaje, TODO-407 obnova ze zálohy.

## Dodatek v12.88 – testy
- ✅ Nový spouštěč `tools/spust_testy.sh` (celá sada v ploché složce). **Všech 263 sad prochází** (dřív hlášených 37 padajících: 34 špatné spuštění, 3 zastaralé testy).
- 🐛 FIX-553: Finanční radar → Do výplaty na mobilu – pravidlo z v12.67 chybělo ve `styles.css`, doplněno.


---

# Dodatek v12.89 → v12.95 (2026-12-01 až 2026-12-04) · konec Session 30 **(Session 30)**

> Celkem S30: **v12.69 → v12.95** (26 verzí) · **60 JS modulů** (nový `i18n.js`) · **270 sad** `tools/smoke_*` + `check_tdz` – všechny prochází (`bash tools/spust_testy.sh`) · worker **v12.86** (⚠️ nasadit) · pravidla DB **v12.92** (zápis do `leads` zavřený – ⚠️ nasadit).

## Co přibylo

| Oblast | Verze | Hlavní body |
|---|---|---|
| ✅ **🏠 Dashboard, 🧮 Kalkulačky** | v12.89 | Skrytí dluhů a aktiv v Čistém majetku se pamatuje v účtu; nová kalkulačka 💥 Nečekaný výdaj (rezerva × kreditka × splátky, i v hodinách práce). |
| ✅ **💹 Zdražování, 📈 Inflace, 💸 Slevy, 🎯 Radar** | v12.90 | Zdražení z BĚŽNÉ ceny (akce z regálu ho neoklame), rozpětí nejníž · běžně · nejvýš; karta 🏷️ Akce z regálu; Radar → 🛍️ Drobné nákupy a placení kartou; převodník měn bez SKK. |
| ✅ **🌍 Angličtina, úvodní nastavení** | v12.91 | `i18n.js` – kostra (≈ 1 150 textů, slovník + MutationObserver), slovenština zrušena; úvodní nastavení Hotovo / Nechat na později; ☁️ Obnovit ze souboru; `tools/demo_data.js` pro review účet Google Play. |
| ✅ **Google Play – soulad** | v12.92 + mimo appku | `lepsi-uver.html` zrušena (zprostředkování úvěru) → 🧮 Kalkulačky → 📉 Nižší sazba; zápis do `leads` zavřený; odkaz na APK Inboxu skrytý v appce z Play; `legal.html` (provozovatel, zpracovatelé, mikrofon, Premium), `smazani-uctu.html#smazani-dat`; `tools/play_grafika.py` (ikona 512, grafika 1024×500); listing a deklarace v `doc/google-play-listing.md`. |
| ✅ **⚠️ Podezřelé** | v12.93–v12.94 | Podobná částka (stejná kategorie, stejný / vedlejší den, do 2 % a max. 150 Kč); shoda v % se semaforem 🔴 ≥ 90 · 🟠 70–89 · 🟡 < 70; podkategorie jako indikátor (jiná −15, stejná +5). |
| ✅ **🥗 Výživa** | v12.93 | Položka s ručně zvolenou kategorií bez obecného názvu dostane obecný název z textu účtenky; taxonomie 1.6 (pecen → chléb). |
| ✅ **💸 Do výplaty** | v12.94 | Volné = příjem − utraceno − známé platby − **odloženo** (přesuny z účtu a hotovosti do úspor, investic, na kreditku a zpět) + **schodek z minulých cyklů**; rozpis 🧮; upozornění 💳, když peněženky ukazují méně; 🟡 Pozor i při projekci v mínusu; uzavřený cyklus „🔴 uzavřen v mínusu“. |
| ✅ **🔁 Opakovaná platba, 📷 karta výrobku** | v12.94 | 🔁 i u Přesunu (peněženky, investice, spoření); Druh v kartě výrobku navrhne podle názvu a účtenky (Kešu → kešu, „ořechy“ → druhy podkategorie). |
| ✅ **👛 Peněženky a karty** | v12.95 | 🎁 Benefitní karta / stravenky; ➕ Zaplaceno více způsoby (transakce i účtenka, `t.dalsiPlatby`); 💳 kreditka – limit, poplatek hned při čerpání, lhůta od každého čerpání (FIFO), upozornění na Dashboardu, splátka v Budoucích platbách; 👶 Spoření pro děti zvlášť (mimo majetek). |

## Rozhodnutí Milana (druhá půlka S30)
- **Google Play:** Finanční funkce = „Jiné“, Inzertní ID = Ne, cílová skupina 18+; leady neexistují → stránka zrušena a odkaz vede do Kalkulaček; review účet má vlastní e-mail s aliasem a jen vymyšlená data (import ze souboru).
- **Jazyky:** angličtina jako kostra, slovenština pryč; ukázková data jen jako soubor k importu.
- **Slevy na účtence:** varianta A – sleva na celý nákup (kupón, body, „nad 1 500 Kč“, % z nákupu) jako samostatný řádek; 1+1 = 50 % na oba kusy; vratné lahve beze změny. **Implementace čeká (TODO-409).**
- **Kreditka:** platí z ní jen převodem na běžný účet; poplatek 1 % se strhává hned po čerpání a od čerpání běží lhůta 45 dní (hotovo v12.95).
- **Benefity (Edenred):** jako peněženka-karta + platba více způsoby (hotovo v12.95).
- **Spoření pro dítě = výdaj**, zobrazit zvlášť a nepočítat do vlastního majetku (hotovo v12.95).
- **Opakovaná platba** = vždy nová šablona, funguje správně; přidat i u přesunů (hotovo v12.94).
- **Podezřelé:** minimum stejná kategorie + den + částka, shoda v % se semaforem, podkategorie jako indikátor (hotovo).
- „Výdaje rostou 519 %“ v Radaru **ponechat** (zavádějící jen 1 měsíc).
- **Plánovaný výdaj** (vím, že koupím, nevím kdy a za kolik) – Milan promýšlí (TODO-412).
- **Musím / Potřebuji / Chci** – zatím jen návrh (TODO-410).

## Nasazení (Milan)
- GitHub: v12.89 → v12.95 ze složek `outputs/vX.YY/` + `legal.html`, `smazani-uctu.html`; **smazat `lepsi-uver.html`**.
- **Firebase rules v12.92** (`leads` jen čtení) – nasadit.
- **Worker v12.86** – nasadit (TODO-408).

## Otevřené (čeká na Milana)
- TODO-413 Google Play: 12+ testerů na 14 dní, screenshoty z telefonu, potvrdit odstavec Premium v `legal.html`.
- TODO-415 NutriDatabáze: potvrdit návrhy v Adminu (paprika, chléb…), namapovat granátové jablko.
- TODO-411 🔍 Sesouhlasit s bankou – nabídnuto, bez odpovědi.
- TODO-412 Plánovaný výdaj · TODO-410 Musím / Potřebuji / Chci – promýšlí.
- Z plánu S29 (otázky 3–6) dál bez odpovědi: odměna za vlastní misi, bonus za partnera, Stripe × body, Čistý náklad Kč/km (TODO-390).
- TODO-400 éčka · TODO-402 screenshoty pro landing · TODO-404 Revolut v Inboxu · TODO-405 DNS reset hesla.
- Vlastní data: Milan hledá rozdíl zůstatku běžného účtu proti bance (po v12.94 je vidět rozpis Do výplaty).

## Příští session
Plán `doc/PLAN-SESSION-31.md`.

---

# Session 30 · pokračování (2026-12-05 až 2026-12-09) · v12.96 → v13.06

## Verze
| Verze | Co |
|---|---|
| v12.96 | Nové logo „Finanční zdraví“ (zlaté srdce-mince s EKG), ikony, og.jpg, grafika pro Google Play |
| v12.97 | Nákupní seznam podle výrobku (všechny názvy z Mapy položek – Kofila), Detektor: předplatné jen přehled, Alza ročně, benzín = zdražení a dopad |
| v12.98 | Do výplaty: výplata ≠ cashback, karty Odloženo / Schodek z minula / Na účtech, strop zůstatkem; předplatné podle kategorie; sleva na celý nákup + 1+1 (TODO-409); kreditka podle výpisu (výpis 5., splatnost 20., úrok, automatická platba) |
| v12.99 | AI čítač u všech volání + admin karta spotřeby AI po měsících; AI zařazení výrobku nejvýš 1× za 30 dní; kalendář – částka ve dni se vejde |
| v13.00 | Měsíční limity ean_ai (20 / 100 / admin 300) a coicop (10 / 30 / 60); seznam názvů v prompt cache |
| v13.01 | Čtení fotky obalu / tabulky živin jen 💎 Premium (Free 0, ručně bez limitu) |
| v13.02 | Chat Free 5 / Premium 40, AI komentář reportu Premium 5 |
| v13.03 | Chat posílá 6 posledních zpráv; audit A1 (id při importu), A2 (PIN a Zpět), A3 (splátka 2×), A6 (Sentry bez e-mailu) |
| v13.04 | Tarify (A11 podle Milana): u Premium „Základ bez předplatného“ místo „Přejít na Free“, dole „✓ Pokračovat v Premium“ |
| v13.05 | Rychlá kontrola AI jen tlačítkem; A10 štítek pod částkou, splátka kreditky = přesun; Dluhy skryty bez částky; A16 Firebase obaly; A17 SMS kurz ČNB |
| v13.06 | A10 filtr peněženky = podíl u platby více způsoby; upozornění „⚡ spotřebuje 1 AI volání“ |

Worker: v13.02 (Milan nasadil 2026-12-09; v13.03–v13.04 worker nemění). Všechny commity jen lokálně, push dělá Milan.

## Náklady API (SKILL 143) – odhad, Sonnet 4.6 (3 $ / 15 $ za milion tokenů), kurz 23,5 Kč
| Volání | Spouští | Kč za volání | Limit Free / trial / Premium / admin |
|---|---|---|---|
| Výpis (text, dávka do 15 stran) | uživatel | 0,4 Kč (1 str.) – 5 Kč (15 str.) | 2 / 5 / 5 / 9999 |
| Výpis PDF (dokument) | uživatel | 2–6 Kč | 2 / 5 / 5 / 9999 |
| Chat | uživatel (+ denní tip při otevření AI rádce!) | 0,25–0,6 Kč | 5 / 40 / 40 / 9999 |
| AI komentář reportu | uživatel, 1× měsíc (cache) | ~1 Kč | 0 / 5 / 5 / 9999 |
| Účtenka | uživatel | 0,7–1 Kč | 3 / 50 / 50 / 9999 |
| Zařazení výrobku (ean_ai) | **appka sama**, 1× za komunitu, pokus 1× / 30 dní | 0,5 Kč, z cache 0,07 Kč | 20 / 100 / 100 / 300 |
| Fotka obalu | uživatel | 0,6 Kč, z cache 0,2 Kč | 0 / 30 / 100 / 9999 |
| Fotka tabulky živin | uživatel | ~0,2 Kč | (společný limit s fotkou obalu) |
| Rádce | uživatel | ~0,5 Kč | 1 / 5 / 5 / 9999 |
| Import z URL | uživatel | ~0,2 Kč | 5 / 15 / 15 / 9999 |
| COICOP (dávka 20 názvů) | **appka sama**, 1× za komunitu na název | ~0,2 Kč | 10 / 30 / 30 / 60 |
| Cenový alert | appka při slevě | ~0,1 Kč | 5 / 15 / 15 / 9999 |
NutriDatabáze (/nutri, /nutri-upresni) AI nevolá. Skutečná útrata: Claude Console (Billing / Usage), po typech: 🛡️ Admin → 🌍 Komunitní aktivita & spotřeba AI (měří se až od workeru v12.99).

## Audit S30 – stav
**Opraveno:** A1, A2, A3, A6 (v13.03), A11 (v13.04 – tlačítka tarifů); A14 rozhodnuto (Úspory (Bank) zůstává); A8 neopravovat (jen USA); A12 zatím neřešit.
**Zbývá:**
- 🟠 A4 výkon s dlouhou historií (index transakcí v `getActual`) – největší přínos
- 🟠 A5 HTML v datech se vykoná (escHtml na 15 stránkách, jméno a fotka partnera) + běhový test
- 🟡 A9 základ příjmu v prvních 3 měsících
- 🟡 A10 drobnosti v12.95 (filtr peněženky, splátka kreditky v Příštím měsíci, štítek „Nezaplaceno“)
- 🟡 A13 rozdělit administrační modul (1,2 MB pro každého)
- ⚪ A15–A23 (tiché catch, kurzy v SMS importu, přístupnost, úklid repa, CSP…)
- A7 (Milan): verze do Gitu, sjednotit nasazení

## Další fronta
- Denní tip AI rádce při otevření stránky bere zprávu z limitu chatu (Free 5) → návrh: jen na tlačítko „💡 Rychlá kontrola“ (nerozhodnuto)
- Chat zůstává na Sonnetu (Milan); zařazení výrobku podle kategorie OFF – **Milan nechce**
- **Příští session nejdřív: A5 (ošetření textu) a 🏷️ pojmenování čísel účtů (Milan chce).** Karta „Kolik jsem ušetřil“; worker vrací slevu na celý nákup zvlášť
- Graf příjmy × výdaje (dva grafy nad sebou, výdaje schodovitě) – odloženo („jen můj návrh“)
- Kreditka: ověřit model na fotce výpisu od Milana

## Úkoly pro Milana
- ✅ worker v13.02 nasazen, ✅ kořenový `taxonomie.json` smazán, ✅ grafika a snímky Play nahrány, ✅ API klíč jen pro FinanceFlow
- Nahrát v13.03 a v13.04; pravidla v12.92 (ověřit, že jsou nasazená)
- Firebase konzole: anonymní přihlášení zatím zapnuté (appka ho nevolá – rozhodnout), App Check = samostatný úkol (vyžaduje reCAPTCHA a kód v appce, jinak zapnutí appku zablokuje)
- Console Anthropic: 30 dní ≈ 4 $, limit 50 $/měsíc – útrata byla malá, kredit byl jen nízký

### Dodatek v13.05 (2026-12-09)
- Rychlá kontrola AI rádce jen tlačítkem (dřív sama 1× denně = 1 zpráva z limitu chatu).
- A10: štítek Zaplaceno / Nezaplaceno pod částkou; splátka kreditky v Příštím měsíci mezi „Spoření a přesuny“ (Milan). Filtr peněženky u platby více způsoby – zbývá (vysvětleno, čeká na Milana).
- Dashboard: „Dluhy skryty“ bez částky (Milan). A16 Firebase obaly bez nekonečné smyčky. A17 SMS import kurzem ČNB dne.
- **Příští session (Milan):** A5 ošetření textu, 🏷️ pojmenování čísel účtů, A13 rozdělit administrační modul (souhlas), A22 dokumentace, A15 tiché chyby, A4 index transakcí, A9 (návrh „🌱 sbírám data“), App Check.
- Milan: API kredit doplnit (Console hlásí „credit balance is too low“ – limit 50 $ není kredit).

### Dodatek v13.06 (2026-12-09) + plán příští session
- v13.06: A10 filtr peněženky = jen podíl peněženky u platby více způsoby (řádek „z … celkem“, součty dne i seznamu); tlačítko AI kontroly s upozorněním „⚡ spotřebuje 1 AI volání“.
- **Rozhodnutí Milana:** A4 index transakcí ✔ · A9 = štítek „🌱 Sbírám data – měsíc X ze 3“ + skutečně přijatý příjem; navíc promyslet **„cestu nováčka“ (journey)** – samostatná stránka v menu s průběhem sběru a vyhodnocení dat, proklik z Dashboardu · A18 přístupnost NEdělat · A23 až po A5 · A8, A12 nedělat.
- **Rychlá kontrola zdarma:** připravit tip bez AI (pravidla z dat: největší nárůst kategorie proti průměru, překročený limit, blízká splatnost) a AI nechat jen na tlačítko.
- **⛽ Tankování – hlavní bod příští session (Milan):** počátek vozidla = **datum koupě + stav tachometru** (Milan: 63 030 km). První tankování v seznamu = počátek (cena a litry známe, km ne); km a spotřebu dává až další tankování (metoda plná–plná, Milan ji tak vedl v Excelu). Navázat na TODO-390: „Čistý náklad Kč/km“ dělí všechna tankování, ale km jen od prvního tachometru → sjednotit základ. Otázka pro Milana: má se náklad za první (počáteční) tankování počítat do Ceny za km, nebo jen do Zaplaceno celkem?
- **Pořadí příští session:** ⛽ Tankování → A5 → 🏷️ pojmenování čísel účtů → A4 → A9 + cesta nováčka → A13 → A15, A21, A22 → App Check → tip zdarma.

## Konec Session 30 (2026-12-09)
- Celkem v pokračování **v12.96 → v13.06** (11 verzí) · 60 JS modulů · **282 sad** testů + pravidla 154/154 · worker **v13.02** (nasazen) · pravidla DB v12.92.
- Dokumentace: CLAUDE.md (sekce „Session 30 · pokračování“), todo.md TODO-417–428, decisions.md ADR-313–318, bugs.md FIX-561–578, features.md, architecture.md, CLAUDE_SKILLS.md SKILL 143.
- **Plán další session: `doc/PLAN-SESSION-31.md` → „Aktualizace 2026-12-09“.**
