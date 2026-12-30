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
