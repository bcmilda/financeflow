# Celkový audit FinanceFlow · v12.95 · 5. 12. 2026

> Stav kódu **v12.95** (u Clauda), na webu běží **v12.92**, na GitHubu (`dev`) **v12.88**. Nic se neopravovalo – jen zjištění, ověření a návrh pořadí oprav. Výjimka: z testů v12.93 a v12.94 jsem odstranil tvoje skutečné částky (bod A20), dřív než se dostanou do veřejného repa.
> Závažnost: 🔴 ztráta dat nebo obejití ochrany · 🟠 špatné číslo či vážná vada v častém případě · 🟡 vada v méně častém případě nebo matoucí chování · ⚪ drobnost, údržba.

## Shrnutí (pro telefon)

**Celkově:** appka je rozsáhlá a uvnitř stabilní. 47 stránek × 3 měsíce × telefon i PC + prázdný účet = **0 chyb v konzoli a 0× NaN / undefined**, všech 33 oken se otevře bez chyby, součty kategorií sedí na celkové příjmy a výdaje, 270 sad testů prochází. Slabá místa jsou tam, kam testy nevidí: **hromadný import, tlačítko Zpět, spojení dvou zdrojů dat a výkon s dlouhou historií.**

| # | Závažnost | Nález | Cesta v appce | Pracnost |
|---|---|---|---|---|
| A1 | 🔴 | Import z banky a Import dat dávají transakcím stejná id → po synchronizaci část importu zmizí (ze 120 řádků jen 38 různých id) | Import dat · Import z banky | malá |
| A2 | 🔴 | PIN při spuštění jde zavřít tlačítkem **Zpět** a appka je pak otevřená; data jsou vidět 0,8 s ještě před PINem | start appky | malá |
| A3 | 🟠 | Splátka půjčky se počítá **dvakrát**, když je k půjčce šablona Dluh/Splátka (Budoucí platby, Do výplaty, Radar, Příští měsíc…) | Budoucí platby a další | malá |
| A4 | 🟠 | S delší historií se appka zpomaluje: při ~4 000 transakcích první načtení 20 s, Měsíční report 15 s, Predikce 160 s (střední telefon) | celá appka | střední |
| A5 | 🟠 | Text s HTML v názvech (transakce, kategorie, peněženka, dluh, obchod, jméno partnera) se na 15 stránkách vykoná jako kód – nebezpečné při sdílení s partnerem a v domácnosti | Sdílení & partneři, Rodina | střední |
| A6 | 🟠 | Zásady soukromí píšou, že Sentry nedostává e-mail – kód ho posílá | legal.html × app.js | velmi malá |
| A7 | 🟠 | Verze nejsou v Gitu: GitHub v12.88, web v12.92, u Clauda v12.95; větev `main` z března | GitHub, nasazení | Milan |
| A8 | 🟡 | V časovém pásmu západně od Prahy (USA) spadne platba z 1. dne do předchozího měsíce a datum se ukáže o den dřív | celá appka | střední |
| A9 | 🟡 | Základ příjmu v prvních 3 měsících = 1/3 a 2/3 výplaty → zkreslené limity a skóre u nových uživatelů (testeři Google Play) | Měsíční report, Finanční zdraví, Skóre | velmi malá |
| A10 | 🟡 | Drobnosti z v12.95: filtr peněženky ukazuje celou částku placenou více způsoby; splátka kreditky jako výdaj v Příštím měsíci; štítek „Nezaplaceno“ přetéká na telefonu | Transakce, Příští měsíc, Budoucí platby | malá |
| A11 | 🟡 | „Zobrazit tarify →“ v Můj účet otevře Nastavení, kde tarify nejsou | Můj účet | velmi malá |
| A12 | 🟡 | V angličtině zůstává česky aspoň polovina textů | Nastavení → Jazyk | rozhodnutí |
| A13 | 🟡 | Každý uživatel stahuje 5,85 MB JS najednou, z toho administrační modul 1,2 MB; ten obsahuje i běžné funkce (rozdělení platby, tagy, filtry) | načítání | střední |
| A14 | 🟡 | Dashboard má dvě různá čísla „kolik mám“ (Úspory (Bank) × Hrubý majetek) a Celkový dluh je vždy dnešní i u minulého měsíce | Dashboard | rozhodnutí |
| A15–A23 | ⚪ | Tiché `catch`, pevné kurzy v importu SMS, přístupnost, nepořádek v hostingu a repu, osobní údaje v testech, mrtvý kód, dokumentace, CSP | – | – |

**Doporučené pořadí:** v12.96 = A1, A2, A3, A6, A9, A10, A11 (vše malé) + plánovaná sleva na nákup (TODO-409) → v12.97 = A4 výkon → v12.98 = A5 escapování → pak A13 a A8. Na tobě: A7, A20, rozhodnutí A12 a A14.

---

## 0 · Jak jsem auditoval

- **Kód:** 58 modulů strojově (acorn) – metriky, kolize funkcí, id prvků bez prvku, obsluhy kliknutí bez funkce, mrtvý kód, vzory chyb. Administrační modul jen přes běh v prohlížeči (je chráněný proti čtení z příkazové řádky).
- **Běh v Chromiu (Playwright):** appka přímo ze souborů, lokální režim, **vymyšlená data**:
  - 15 měsíců, 518 transakcí, 20 účtenek;
  - 6 peněženek (CZK, EUR, kreditka, Edenred);
  - dluh se splátkovým kalendářem a šablonou Dluh/Splátka;
  - rozdělená platba, přesuny, penzijko, spoření pro dítě, platby více způsoby.
- **Kontroly:**
  - 47 stránek × 3 měsíce (prosinec 2026, listopad 2026, prázdný leden 2025) × telefon 390 px i PC 1350 px;
  - prázdný nový účet;
  - 33 oken;
  - angličtina;
  - časová pásma New York a Tokio;
  - výkon se 4× zpomaleným procesorem (střední telefon), i s 8 lety dat (3 956 transakcí).
- **Bezpečnost:**
  - test pravidel: 154 případů ✓;
  - vložené HTML do dat;
  - hlavičky hostingu;
  - veřejné repo a jeho historie (hledání klíčů).
- **Neověřeno:** živá databáze a worker (worker jen podle kódu a auditu S29), Firebase konzole, skutečný telefon.

---

## 1 · Celkový obraz

### Rozsah
- **Moduly:** 59 modulů se načítá + `js/smoke.js` (test, nenačítá se).
- **Řádky kódu:** zhruba **80 000 řádků JS** (67 577 bez administračního modulu + 12 430 v něm).
- **Funkce:** 9 886 funkcí, z toho 2 961 globálních.
- **Menu:** 47 stránek v 11 oddílech: Přehled, Majetek, Měřidla, Plánování, AI Asistent, Analýzy, Nástroje, Rodina, Správa, Import dat, Beta.
- **Načítání:** 5,85 MB JS (gzip 1,85 MB), `app.html` 196 kB, CSS 80 kB, data 296 kB.
- **Testy:** 270 sad, všechny prochází.
- **Dokumentace:** 37 souborů, 1,5 MB.
- **Největší funkce:** `renderObraz` 941 řádků, `renderReport` 826, `renderDetektor` 680, `renderRadar` 615.

### Co je dobré (ověřeno)
- **Stabilní vykreslení:** 282 vykreslení stránek + prázdný účet = 0 chyb, 0 NaN / undefined / [object Object], žádná stránka nepřeteče do strany (kromě A10).
- **Součty sedí:** výdaje měsíce = součet výdajů kategorií a příjmy = součet příjmových kategorií, a to ve všech 15 měsících. Rozdělené platby a přesuny se nepočítají dvakrát.
- **Žádná tichá kolize funkcí:** 2 836 funkcí porovnáno za běhu, žádnou nic nepřepsalo. Nic se nepoužívá před deklarací.
- **Okna a nový účet:** všech 33 oken bez parametrů se otevře bez chyby. Prázdný účet ukáže úvodní kroky „Začínáme“ bez chyb.
- **Bezpečnost:**
  - nálezy B1–B10 z auditu S29 jsou opravené, pravidla mají 154/154 testů;
  - komunitní data (karty výrobků, ceny, katalog) se vypisují ošetřeně;
  - v historii repa (24 + 124 commitů) nejsou API klíče.
- **Soukromí a offline:** Google Analytics běží v režimu souhlasu (výchozí „zamítnuto“). Offline start funguje přes service worker.

### Verze a nasazení
| Místo | Verze |
|---|---|
| U Clauda (výstupy v12.89–v12.95) | **v12.95** |
| financeflow.cz | **v12.92** (soubor `lepsi-uver.html` už na webu není) |
| GitHub `dev` | **v12.88** |
| GitHub `main` (workflow „live“) | merge z **27. 3. 2026** |

Worker v12.86 a pravidla v12.92 podle dokumentace na nasazení čekají.

---

## 2 · Nálezy podrobně

### 🔴 A1 · Import: stejná id transakcí → po synchronizaci část importu zmizí
- **Cesta:** Import dat (CSV / XLSX / PDF výpis) a Import z banky (vložené SMS / notifikace).
- **Ověřeno v Chromiu:**
  - import 120 řádků → **jen 38 různých id**;
  - import 12 SMS → 9 různých id.
- **Proč:**
  - `genTxId()` = `Date.now() × 16 + náhoda 0–15`. V jedné milisekundě tak vznikne nejvýš 16 různých id a import projde stovky řádků za pár milisekund.
  - Synchronizace ukládá transakce podle id (`data/transactions/{id}`, mapa v `_dwTxObj`). Ze stejných id přežije jen poslední.
- **Dopad:** importované transakce se ukážou, ale po novém načtení nebo na druhém zařízení část z nich chybí. Zůstatky peněženek pak nesedí na banku.
  - Mohlo se ti to už stát u importu Excelu (v12.72). Může to přispívat k rozdílu zůstatku KB.
- **Návrh:**
  - id přes `uid()` (náhodná část 36⁴) nebo počítadlo;
  - pojistka v `_dwTxObj`: duplicitní id přejmenovat, ne přepsat.
  - Ztracené transakce vrátí nový import stejného výpisu – kontrola duplicit pustí jen ty chybějící.
- **Kód:** `import.js` (`importNaTransakce`, `confirmImportInner`), `sms-import.js` (`smsImportSelected`). Inbox má pojistku jen pro dvojici přesunu.

### 🔴 A2 · PIN při spuštění jde obejít tlačítkem Zpět
- **Cesta:** start appky s nastaveným PINem (Nastavení → PIN).
- **Ověřeno v Chromiu:**
  - Escape ani klepnutí na pozadí okno nezavřou.
  - **Krok Zpět (Android „Zpět“) ho zavře** a pod ním je otevřený Dashboard s daty.
  - Navíc se PIN ukazuje až 800 ms po vykreslení, takže data jsou chvíli vidět.
- **Proč:** okno PINu je běžné okno, a tlačítko Zpět zavírá otevřená okna (ADR-194).
- **Návrh:**
  - okno PINu vyjmout z mechanismu Zpět;
  - při `popstate` PIN znovu otevřít;
  - obsah stránky zakrýt už před vykreslením, odkrýt až po ověření.

### 🟠 A3 · Splátka půjčky dvakrát
- **Cesta:** Budoucí platby (16. 12. dvakrát −3 150 Kč: 🔄 „Splátka: Spotřebitelský úvěr“ a 🏦 „Splátka – Spotřebitelský úvěr“).
  - Stejně Finanční radar, Příští měsíc (16. 1. obě položky).
  - Kvůli stejnému zdroji i známé platby v Do výplaty, Kam směřuju, 30/60/90 dní a plán Predikce.
- **Proč:** `budouciGetAll` přidá výskyt šablony typu Dluh/Splátka (`s.debtId`) **i** nezaplacenou splátku z kalendáře půjčky. Nic je nespáruje.
- **Návrh:** když existuje šablona se stejným `debtId`, splátku z kalendáře ve stejném měsíci vynechat, nebo naopak.

### 🟠 A4 · Výkon s delší historií
- **Měřeno se 4× zpomaleným procesorem (střední telefon):**

| | 15 měsíců (518 tx) | 8 let (3 956 tx) |
|---|---|---|
| Přihlášení + první vykreslení | 1,5 s | **19,9 s** |
| Dashboard | 0,4 s | **7,8 s** |
| Měsíční report | 0,5 s | **15,1 s** |
| Statistiky | 0,1 s | 2,9 s |
| Predikce | 3,9 s | **161 s** |

- **Bez zpomalení (rychlé PC):** přihlášení 4,6 s, Predikce 33 s.
- **Proč (profiler):**
  - `getActual` (helpers.js) bere **94 % času Predikce** a 82 % prvního načtení.
  - Při každém volání prochází všechny transakce, u každé znovu čte datum a pokaždé znovu skládá seznam rozdělených plateb.
  - Volá se pro každou kategorii × měsíc × podkategorii.
- **Návrh:** index transakcí podle měsíce a kategorie, vytvořený jednou na verzi dat; množinu rozdělených plateb spočítat jednou.
  - Stejná čísla, výpočet řádově rychlejší. Největší přínos pro dlouhodobé uživatele.

### 🟠 A5 · HTML v datech se vykoná jako kód
- **Ověřeno v Chromiu:** do názvu transakce, poznámky, kategorie, peněženky, dluhu a obchodu účtenky jsem vložil `<img onerror=…>`. Kód se spustil na 15 stránkách: Dashboard, Transakce, Měsíční report, Souhrn, Predikce, Půjčky, Analýza účtenek, Finanční obraz, Grafy, Budoucí platby, Statistiky, Kategorie, Finanční aktiva, Peněženky, Nastavení.
- **Proč to vadí:**
  - U vlastních dat jde jen o „útok sám na sebe“.
  - Při **sdílení s partnerem a v domácnosti** se ale vykreslují cizí data stejnými funkcemi (`getData()` vrací data partnera).
  - Jméno a fotka člena (`displayName`, `photoURL`) jdou do postranního menu bez ošetření, a to každému členovi domácnosti.
  - Kdo má přístup k cizímu účtu partnera, může tak spustit kód v prohlížeči druhého člověka a číst jeho data.
- **Návrh:**
  - `escHtml` u názvů v řádku transakce, kategorií, peněženek, dluhů, obchodů a u jména a fotky partnera;
  - test, který vloží tenhle text do všech polí a projde všechny stránky (harness z auditu).

### 🟠 A6 · Sentry dostává e-mail, zásady tvrdí opak
- **Cesta:** `legal.html` → 4. Komu data předáváme: „Sentry – Hlášení chyb (bez jména a e-mailu)“.
- **Kód:** `app.js` po přihlášení `Sentry.setUser({ id: user.uid, email: user.email })`.
- **Návrh:** posílat jen `id` (stačí na dohledání chyby), nebo upravit zásady. Doporučuji první.

### 🟠 A7 · Verze mimo Git
- **Stav:** na GitHubu chybí v12.89–v12.95, na webu běží v12.92. Workflow „live“ nasazuje z `main`, která je z března. Web se tedy nasazuje jinou cestou než z repa.
- **Riziko:**
  - jediná kopie verzí je ve výstupech chatu a na tvém PC;
  - není jasné, co přesně běží na webu;
  - příští session začne ze starého stavu GitHubu.
- **Návrh:**
  - nahrát v12.89 → v12.95 na `dev` a smazat `lepsi-uver.html`;
  - dohodnout jednu cestu nasazení (např. web vždy z `dev` po otestování, nebo `main` = produkce s merge);
  - pak se dá v každé session ověřit, že web = GitHub.

### 🟡 A8 · Datum v jiném časovém pásmu
- **Ověřeno (New York):** platba z 1. 10. spadla do **září** a `fmtD('2026-10-01')` ukázal **„30. 9.“**. V Tokiu je vše v pořádku.
- **Proč:** `new Date('RRRR-MM-DD')` čte datum jako půlnoc UTC (131 míst v kódu, hlavně `getTx` a `fmtD`).
- **Kdy to vadí:**
  - když telefon přepne pásmo na dovolené v Americe;
  - u recenzenta Google Play v USA;
  - až bude appka v angličtině pro cizince.
- **Návrh:** jedna funkce pro čtení data bez času (místní půlnoc) a použít ji v `getTx`, `fmtD` a dalších.

### 🟡 A9 · Základ příjmu u nového uživatele
- **Ověřeno:** výplata 42 500 Kč od září → základ příjmu v říjnu **14 167**, v listopadu **28 333**, od prosince 42 500 Kč.
- **Proč:** `computeBaseIncome` dělí součet 3 měsíců vždy třemi, i když historie má jen 1–2 měsíce. Záložní větev dělí správně počtem měsíců s příjmem.
- **Dopad:** limity kategorií v % příjmu, Finanční zdraví a skóre a záznam v komunitním přehledu jsou první 3 měsíce zkreslené. Týká se hlavně testerů Google Play.
- **Návrh:** dělit počtem měsíců, které už mají data (jako záložní větev).

### 🟡 A10 · Drobnosti z v12.94–v12.95
1. **Transakce → filtr peněženky Edenred:** nákup „Penny“ zaplacený Edenred 400 + KB 212 ukazuje v souhrnu filtru **−612 Kč**. Pro Edenred má být −400 (štítek ➕ 🎁 Edenred 400 je správně).
2. **Příští měsíc:** „Splátka kreditky“ (4. 1., −3 030 Kč) se počítá mezi výdaje. Je to ale splacení dluhu, výdaje se započítaly při nákupu → má jít mezi přesuny.
3. **Budoucí platby na telefonu:** štítek „Nezaplaceno“ přetéká 44 px za okraj obrazovky (stránka jde posunout do strany). U splátky kreditky se dlouhá poznámka zalomí uprostřed data („4.“ / „1.“).

### 🟡 A11 · „Zobrazit tarify →“ nevede k tarifům
- **Cesta:** Můj účet → Předplatné → Zobrazit tarify →. Otevře Nastavení a hledá kotvu `tiersAnchor`, která neexistuje (sekce zmizela s TODO-233).
- **Návrh:** volat `showPaywall()` (okno s tarify).

### 🟡 A12 · Angličtina
- **Měřeno:** s angličtinou má **aspoň 50 %** viditelných textů českou diakritiku. Skutečný podíl je vyšší, české texty bez diakritiky se nepočítaly.
- **Nejhorší:** Detektor 89 %, Kalkulačky 85 %, Příští měsíc 84 %, Finanční obraz 74 %, Sdílení 73 %.
- **Rozhodnutí pro tebe:** kostra byla záměr (ADR-305). Pro recenzenta Google a anglické uživatele ale appka vypadá napůl přeložená. Buď doplnit hlavní stránky, nebo angličtinu označit jako „beta“.

### 🟡 A13 · Načítání a administrační modul
- **Jak se dnes načítá:** všech 59 skriptů synchronně, 5,85 MB (gzip 1,85 MB).
- **Administrační modul:**
  - stahuje ho každý uživatel, má 1,21 MB (21 % JS);
  - obsahuje Verze (VERZE_LOG) a admin panel;
  - obsahuje ale i běžné funkce: rozdělení platby (`openSplitModal`, `saveSplit`…), tagy v okně transakce, rozšířený filtr transakcí (`toggleAdvFilter`, `clearTxFilters`).
- **Návrh:**
  - běžné funkce přesunout do `transactions.js`;
  - admin panel a VERZE_LOG načítat jen adminovi (nebo až při otevření Verze);
  - ostatní skripty s `defer`.

### 🟡 A14 · Dvě čísla „kolik mám“ na Dashboardu
- **Úspory (Bank)** = počáteční stav + všechny příjmy − výdaje do zobrazeného měsíce (v testu 218 877 Kč).
- **Hrubý majetek** = součet zůstatků peněženek (v testu ≈ 201 850 Kč).
- **Celkový dluh** v horních kartách je vždy dnešní, i když prohlížíš minulý měsíc. Hrubý majetek je „ke dni“.
- **Rozhodnutí pro tebe:** Úspory (Bank) přejmenovat (např. „Saldo od začátku“), nebo nahradit majetkem. Dluh ukazovat „ke dni“ jako Čistý majetek.

### ⚪ Drobnosti a údržba
- **A15 Tiché chyby:** 279 prázdných `catch {}`. Chyba se spolkne a nikdo se o ní nedozví – tak se půl roku schovávala chyba I7 (Finanční obraz bez osobní inflace). Návrh: v `catch` aspoň zapsat do konzole / Sentry.
- **A16 Firebase obaly:** `_ref`, `_get`, `_set`… volají `window._ref`, který je bez Firebase ta samá funkce → nekonečné volání („Maximum call stack size exceeded“) místo srozumitelné hlášky. Nastane, když se SDK Firebase nenačte (blokátor, výpadek CDN).
- **A17 Import z banky (SMS):** cizí měnu přepočítává pevně (EUR 25, USD 23, GBP 29), zatímco Doručené a transakce berou kurz ČNB dne (ADR-273).
- **A18 Přístupnost:** 153 z 1 071 tlačítek je jen symbol (✎ ✕ ✓ + −) bez popisku a 22 ze 49 polí nemá popisek. Čtečka obrazovky je nepojmenuje a Google Play to hlásí v předběžné zprávě.
- **A19 Hosting:** `public: "."` nasazuje i to, co na web nepatří: `ai_memory/` (obrázky a nastavení Obsidianu), `Playwrite/`, `skills/`, `.agents` a podobné složky, `js/smoke.js`, `report-nahled-v3.html`. Ověřeno na webu: `financeflow.cz/Playwrite/playwright.config.js` se opravdu stáhne. Repo je veřejné, takže nejde o tajemství, ale o nepořádek. Návrh: doplnit `ignore`, nebo složky z repa vyklidit.
- **A20 Osobní údaje v repu:**
  - Testy z v12.93 a v12.94 obsahovaly tvoje skutečné částky (výplata, listopad / říjen) a číslo účtu protistrany se jménem. **Opraveno teď** (vymyšlená čísla, testy dál prochází), na GitHubu ještě nebyly.
  - Ve v12.96 přepsat i komentář v `duplicates.js` (částky výplaty).
  - Testy Inboxu, které už na GitHubu jsou (`tools/smoke_inbox_kb.js`, `tools/smoke_inbox_v2.js`), obsahují dvě skutečně vypadající čísla účtů KB (předčíslí 43- a 27-). Čísla sem schválně nepíšu. **Ověř, jestli jsou tvoje.** Pokud ano, nahradím je vymyšlenými.
- **A21 Mrtvý kód a názvy:**
  - zhruba 41 funkcí, na které nic neukazuje (např. `checkPinOnStart`, `deleteProject`, `saveSettings`, `renderDashVirtualWallet`; část může volat admin panel);
  - úvodní kroky pořád píšou „Runway“ místo „Do výplaty“.
- **A22 Dokumentace:**
  - `todo.md` má 395 úkolů (2 631 řádků) a u zhruba 2/3 z řádku nejde poznat stav;
  - `bugs.md` má 3 117 řádků, `CLAUDE.md` přes 700.
  - Návrh: jeden krátký soubor „Otevřené úkoly“ (stav, priorita, odkaz) a staré sekce uzavřít.
- **A23 Webové zabezpečení:**
  - bez hlavičky CSP a bez kontrolních součtů (SRI) u skriptů z CDN (Google Analytics, Sentry, pdf.js);
  - Firebase SDK 10.12 (2024);
  - CSP by kvůli 868 obsluhám `onclick` v HTML stejně musela povolit inline skripty, takže ochrana proti A5 stojí jen na ošetření textu.

---

## 3 · Stav dřívějších auditů
- **Výpočty S29:**
  - zbývá TODO-390 (Vozidla – Čistý náklad Kč/km nadsazený);
  - K4 – komunitní agregát od 1 uživatele;
  - V2 nechceš.
- **Bezpečnost S29:**
  - B1–B10 opravené;
  - zbývá body za doporučení × Stripe a bonus za partnera (nikdy nefungoval);
  - **ověřit ve Firebase konzoli** vypnuté anonymní přihlášení a App Check.
- **Známé neopravené (`bugs.md`):** TODO-383 (export CSV rozdělené účtenky bez peněženky), TODO-368 (stará rezerva v `obrazDopadStylu`), TODO-365 (ověření na skutečných datech).

## 4 · Testy – co chybí
Testy kontrolují jednotlivé funkce vyříznuté z modulů (v `vm`). Nálezy A1–A3, A5 a A10 jsou ale **na spojích**: import → synchronizace, okno → tlačítko Zpět, šablona × kalendář půjčky, sdílená data → vykreslení. Proto testy prošly.

**Návrh:** přidat do `tools/` běhový test v Chromiu (harness z tohoto auditu):
- všechny stránky × měsíce × telefon a PC;
- hromadný import a kontrola unikátních id;
- vložené HTML do dat;
- PIN a Zpět;
- měření doby vykreslení s velkými daty a hlídaný limit.

## 5 · Návrh pořadí
1. **v12.96 (malé, velký dopad):**
   - A1 id při importu (+ pojistka v synchronizaci)
   - A2 PIN
   - A3 splátka 2×
   - A6 Sentry
   - A9 základ příjmu
   - A10 drobnosti v12.95
   - A11 tarify
   - komentář v `duplicates.js`
   - TODO-409 sleva na nákup
2. **v12.97:** A4 výkon (index transakcí). Největší rozdíl pro uživatele s historií.
3. **v12.98:** A5 ošetření textu + běhový test s vloženým HTML.
4. **Potom:** A13 rozdělit administrační modul, A8 časová pásma, A15 tiché chyby.
5. **Ty:**
   - A7 nahrát verze na GitHub a sjednotit nasazení
   - A20 čísla účtů v testech Inboxu
   - rozhodnout A12 (angličtina) a A14 (Úspory (Bank))
   - ve Firebase konzoli ověřit anonymní přihlášení a App Check
